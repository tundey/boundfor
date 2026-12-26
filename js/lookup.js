// Finds school details.
//  data/directory.json  location, division, soccer and track teams, last season's rankings
//  College Scorecard    published costs and academic measures (US Department of Education)
//  Wikipedia            the school's U.S. News rank, when the article lists one
import { academicScore, tuitionRate, teamCounts, toCSV, parseCSV, SPRINTS, readMark } from './calc.js';
function sprintCol(who, k) { return `${who}_${k[0] === 'i' ? 'indoor' : 'outdoor'}_${k.slice(1)}m`; }

let schools = [], byId = new Map(), counts = { sm: 0, sw: 0 };
const RANK_COLS = ['id', 'school', 'mens_soccer_rpi', 'mens_soccer_record', 'womens_soccer_rpi', 'womens_soccer_record',
  'mens_track_power', 'womens_track_power', 'mens_track_ncaa_finish', 'mens_track_ncaa_points',
  'womens_track_ncaa_finish', 'womens_track_ncaa_points', 'us_news_rank',
  'us_news_business', 'us_news_computer_science', 'us_news_economics', 'us_news_engineering', 'us_news_nursing', 'us_news_psychology',
  ...['mens', 'womens'].flatMap(w => SPRINTS.map(([k]) => sprintCol(w, k)))];
const AREA_COLS = { biz: 'us_news_business', cs: 'us_news_computer_science', eco: 'us_news_economics', eng: 'us_news_engineering', nur: 'us_news_nursing', psy: 'us_news_psychology' };

export async function loadDirectory(savedRanks) {
  if (!schools.length) {
    const res = await fetch('data/directory.json');
    if (!res.ok) throw new Error('The school directory did not load.');
    schools = await res.json();
    byId = new Map(schools.map(s => [String(s.id), s]));
  }
  if (savedRanks) {
    for (const s of schools) s.r = savedRanks[s.id] || undefined;
  }
  counts = teamCounts(schools);
}
export const school = id => byId.get(String(id));
export const teams = () => counts;

const words = s => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
export function searchDirectory(q) {
  const t = words(q).split(' ').filter(Boolean);
  if (!t.length) return [];
  const full = words(q), hits = [];
  for (const s of schools) {
    const name = words(s.n), alias = words(s.a || ''), hay = `${name} ${alias} ${words(s.c || '')}`;
    if (!t.every(w => hay.includes(' ' + w) || hay.startsWith(w))) continue;
    let score = 0;
    if (alias === full || name === full) score += 100;
    if (name.startsWith(full) || name.startsWith('university of ' + full) || name.startsWith('the university of ' + full)) score += 30;
    if (t.every(w => name.includes(w))) score += 10;
    if (s.d === 'NCAA Division I') score += 8; else if (/^NCAA/.test(s.d)) score += 4;
    hits.push([score - name.length / 50, s]);
  }
  return hits.sort((a, b) => b[0] - a[0]).slice(0, 8)
    .map(([, s]) => ({ schoolId: s.id, name: tidy(s.n), city: s.c, state: s.s, division: s.d }));
}
export const tidy = n => n.replace(/-Main Campus| Main Campus/g, '').replace(/ & /g, '&').replace(/^The /, '')
  .replace(/^(University of (?:California|North Carolina|Wisconsin|Nebraska|Nevada|Massachusetts|Missouri|Michigan|Minnesota|Maryland|South Carolina|Texas|Tennessee|Illinois)|Purdue University|Indiana University|Rutgers University|California State University|Texas A&M University|Southern Illinois University|Miami University|Arizona State University|Colorado State University)-/, '$1, ');

// Average price after grants, by family income. Public colleges report in-state students only.
export const INCOMES = [['0-30000', 'Up to $30,000'], ['30001-48000', '$30,001 to $48,000'], ['48001-75000', '$48,001 to $75,000'], ['75001-110000', '$75,001 to $110,000'], ['110001-plus', 'Over $110,000']];
const NET = 'latest.cost.net_price';
export function safeUrl(u) {
  u = String(u || '').trim(); if (!u || u === 'NULL') return '';
  try { const x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u.replace(/^\/+/, '')); return x.hostname.includes('.') ? x.href : ''; } catch { return ''; }
}
const API = 'https://api.data.gov/ed/collegescorecard/v1/schools';
const F = ['id', 'school.name', 'school.city', 'school.state', 'school.ownership',
  'latest.cost.tuition.in_state', 'latest.cost.tuition.out_of_state', 'latest.cost.roomboard.oncampus',
  'latest.cost.roomboard.offcampus', 'latest.cost.booksupply', 'latest.cost.otherexpense.oncampus',
  'latest.completion.completion_rate_4yr_150nt', 'latest.student.retention_rate.four_year.full_time',
  'latest.admissions.sat_scores.average.overall', 'latest.admissions.admission_rate.overall', 'school.price_calculator_url',
  ...['public', 'private'].flatMap(t => INCOMES.map(([k]) => `${NET}.${t}.by_income_level.${k}`))];

// Every bachelor's degree a college awards, with what is reported about its graduates.
const PROG = 'latest.programs.cip_4_digit';
const dig = (o, path) => o?.[path] ?? path.split('.').reduce((v, k) => v?.[k], o);   // flat or nested answers both work
export function readPrograms(row) {
  const list = dig(row, PROG); if (!Array.isArray(list)) return [];
  const n = v => typeof v === 'number' && v >= 0 ? v : null, out = new Map();
  for (const x of list) {
    if (Number(dig(x, 'credential.level')) !== 3) continue;
    const c = String(dig(x, 'code') ?? '').replace('.', '').padStart(4, '0'), pay = [['4_yr', 4], ['5_yr', 5], ['1_yr', 1]].map(([k, y]) => [n(dig(x, `earnings.${k}.overall_median_earnings`)), y]).find(([v]) => v) || [null, null];
    const row = { c, t: String(dig(x, 'title') || '').replace(/\.$/, ''), n: n(dig(x, 'counts.ipeds_awards2')) ?? n(dig(x, 'counts.ipeds_awards1')), p: pay[0], y: pay[1], d: n(dig(x, 'debt.staff_grad_plus.all.eval_inst.median')) };
    if (!out.has(c) || (row.n || 0) > (out.get(c).n || 0)) out.set(c, row);
  }
  return [...out.values()];
}
export async function programs(schoolId, key) {
  const rows = await scorecard({ id: schoolId, [PROG + '.credential.level']: 3, fields: 'id,' + PROG }, key);
  return readPrograms(rows[0]);
}

async function scorecard(params, key) {
  const url = API + '?' + new URLSearchParams({ api_key: key || 'DEMO_KEY', fields: F.join(','), ...params });
  let res;
  const halt = m => Object.assign(new Error(m), { halt: true });   // every other lookup would fail the same way
  try { res = await fetch(url); } catch { throw halt('College Scorecard could not be reached.'); }
  if (res.status === 429) throw halt(key ? 'College Scorecard has reached its hourly request limit.' : 'College Scorecard has reached its request limit. Add your own free key on the Admin page.');
  if (res.status === 403 || res.status === 401) throw halt('College Scorecard did not accept the key on the Admin page.');
  if (!res.ok) throw new Error('College Scorecard returned an error (' + res.status + ').');
  return (await res.json()).results || [];
}
export async function searchAll(q, key) {
  const rows = await scorecard({ 'school.name': q, per_page: 12 }, key);
  return rows.map(r => ({ schoolId: r.id, name: tidy(r['school.name']), city: r['school.city'], state: r['school.state'], division: school(r.id)?.d || '' }));
}

export function readScorecard(r) {
  const n = k => typeof r[k] === 'number' ? r[k] : null;
  const room = n('latest.cost.roomboard.oncampus') ?? n('latest.cost.roomboard.offcampus');
  const m = { grad: n('latest.completion.completion_rate_4yr_150nt'), retention: n('latest.student.retention_rate.four_year.full_time'),
    sat: n('latest.admissions.sat_scores.average.overall'), admit: n('latest.admissions.admission_rate.overall') };
  const kind = r['school.ownership'] === 1 ? 'public' : 'private', prices = INCOMES.map(([k]) => n(`${NET}.${kind}.by_income_level.${k}`) ?? null);
  return {
    netPrice: prices.some(v => v != null) ? prices : [], calcUrl: safeUrl(r['school.price_calculator_url']),
    name: tidy(r['school.name'] || ''), city: r['school.city'], state: r['school.state'], isPublic: r['school.ownership'] === 1,
    tuitionIn: n('latest.cost.tuition.in_state'), tuitionOut: n('latest.cost.tuition.out_of_state'),
    room, books: n('latest.cost.booksupply'), other: n('latest.cost.otherexpense.oncampus'),
    measures: m, academicScore: academicScore(m)
  };
}

export function readRank(text) {
  for (const [k, list] of [['USNWR_NU', 'national universities'], ['USNWR_LA', 'liberal arts colleges'], ['USNWR_Reg', 'regional schools']]) {
    const m = text.match(new RegExp('\\|\\s*' + k + '\\s*=\\s*(?:\\{\\{[^}]*\\}\\}\\s*)?(\\d{1,3})\\b', 'i'));
    if (m) return { usNews: Number(m[1]), usNewsList: list, usNewsSource: 'Wikipedia' };
  }
  return null;
}
const plain = s => words(s).split(' ').filter(w => !['the', 'of', 'at', 'and', 'in', 'main', 'campus'].includes(w));
export const sameSchool = (a, b) => {
  const x = new Set(plain(a)), y = new Set(plain(b)), [s, l] = x.size < y.size ? [x, y] : [y, x];
  return s.size > 1 && [...s].every(w => l.has(w));
};
async function wikipediaRank(name) {
  const q = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: name, gsrlimit: 1, prop: 'revisions',
    rvprop: 'content', rvslots: 'main', format: 'json', formatversion: 2, origin: '*' });
  const res = await fetch('https://en.wikipedia.org/w/api.php?' + q);
  const page = (await res.json()).query?.pages?.[0];
  if (!page || !sameSchool(page.title, name)) return null;
  return readRank(page.revisions[0].slots.main.content);
}

// Returns what was found and a list of plain-language notes about anything that was not.
export async function details(pick, key) {
  const out = { ...pick, measures: null, academicScore: null }, notes = [], row = school(pick.schoolId);
  const seeded = row?.r?.un;
  const [card, rank, progs] = await Promise.allSettled([scorecard({ id: pick.schoolId }, key), seeded ? null : wikipediaRank(pick.name), programs(pick.schoolId, key)]);
  if (progs.status === 'fulfilled' && progs.value.length) out.programs = progs.value;
  if (card.status === 'fulfilled' && card.value[0]) {
    Object.assign(out, readScorecard(card.value[0]));
    out.name = pick.name;
    if (out.tuitionIn == null) notes.push('No published costs were found. Enter them from the award letter or the school website.');
  } else notes.push((card.reason?.message || 'This school is not in College Scorecard.') + ' Enter the costs by hand for now.');
  if (seeded) Object.assign(out, { usNews: seeded, usNewsList: 'national universities', usNewsSource: 'U.S. News 2027' });
  else if (rank.status === 'fulfilled' && rank.value) Object.assign(out, rank.value);
  const error = card.reason || progs.reason || null;
  return { ...out, notes, error, found: card.status === 'fulfilled' && !!card.value[0] };
}

// Same text whatever order the fields come back in from the database.
const steady = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);

// What a refresh should change on a saved college. Published facts are replaced. Anything the
// family entered or changed is left alone. Returns null when nothing is different.
export function refreshPatch(c, d, homeState) {
  const p = {}, put = (k, v) => { if (v != null && steady(v) !== steady(c[k] ?? null)) p[k] = v; };
  if (d.found) {
    put('city', d.city); put('state', d.state); put('isPublic', d.isPublic); put('tuitionIn', d.tuitionIn); put('tuitionOut', d.tuitionOut);
    if (c.academicScore == null || c.academicScore === academicScore(c.measures || {})) put('academicScore', d.academicScore);
    put('measures', d.measures); put('netPrice', d.netPrice); put('calcUrl', d.calcUrl || null);
    if (c.costSource === 'College Scorecard' && c.combined !== false && d.tuitionIn != null) {
      const rate = tuitionRate({ ...c, isPublic: d.isPublic, state: d.state }, homeState), old = c.costs || {};
      put('costs', { tuition: rate === 'in' ? d.tuitionIn : d.tuitionOut ?? d.tuitionIn, housing: d.room ?? old.housing ?? 0, dining: 0, books: d.books ?? old.books ?? 0, other: d.other ?? old.other ?? 0 });
    }
  }
  if (d.programs?.length) put('programs', d.programs);
  if (d.usNews && !/family/.test(c.usNewsSource || '')) { put('usNews', d.usNews); put('usNewsList', d.usNewsList); put('usNewsSource', d.usNewsSource); }
  return Object.keys(p).length ? p : null;
}

/* ---------- rankings file for the Admin page ---------- */
export function ranksCSV() {
  const rows = [RANK_COLS];
  for (const s of schools) if (s.r || s.d === 'NCAA Division I') {
    const r = s.r || {};
    rows.push([s.id, s.n, r.sm?.[0], r.sm?.[1] && ' ' + r.sm[1], r.sw?.[0], r.sw?.[1] && ' ' + r.sw[1], r.tm, r.tw, r.cm?.[0], r.cm?.[1], r.cw?.[0], r.cw?.[1], r.un, ...Object.keys(AREA_COLS).map(a => r.mj?.[a]), ...['m', 'w'].flatMap(x => SPRINTS.map(([k]) => r.sp?.[x]?.[k]))]);
  }
  return toCSV(rows);
}
export function readRanksCSV(text) {
  const [head, ...rows] = parseCSV(text), at = head.map(h => h.trim().toLowerCase());
  const missing = RANK_COLS.filter(c => c !== 'school' && !at.includes(c));
  if (missing.length) throw new Error('The file is missing these columns: ' + missing.join(', ') + '.');
  const ranks = {}; let count = 0;
  rows.forEach((row, i) => {
    const g = k => (row[at.indexOf(k)] || '').trim();
    const n = k => { const v = g(k); if (!v) return null; if (!/^\d+$/.test(v) || +v < 1) throw new Error(`Row ${i + 2}: ${k} should be a whole number, not "${v}".`); return +v; };
    const rec = k => { const v = g(k); if (v && !/^\d+-\d+(-\d+)?$/.test(v)) throw new Error(`Row ${i + 2}: ${k} should look like 12-6-1, not "${v}".`); return v; };
    const id = g('id'); if (!school(id)) throw new Error(`Row ${i + 2}: school id "${id}" is not in the directory.`);
    const r = {}, sm = n('mens_soccer_rpi'), sw = n('womens_soccer_rpi'), cm = n('mens_track_ncaa_finish'), cw = n('womens_track_ncaa_finish');
    const rm = rec('mens_soccer_record'), rw = rec('womens_soccer_record');
    if (sm) r.sm = [sm, rm]; if (sw) r.sw = [sw, rw];
    const tm = n('mens_track_power'), tw = n('womens_track_power'), un = n('us_news_rank');
    if (tm) r.tm = tm; if (tw) r.tw = tw; if (un) r.un = un;
    if (cm) r.cm = [cm, n('mens_track_ncaa_points') || 0]; if (cw) r.cw = [cw, n('womens_track_ncaa_points') || 0];
    for (const [a, col] of Object.entries(AREA_COLS)) { const v = n(col); if (v) (r.mj ??= {})[a] = v; }
    for (const [x, who] of [['m', 'mens'], ['w', 'womens']]) for (const [k] of SPRINTS) { let v; try { v = readMark(k, g(sprintCol(who, k))); } catch (e) { throw new Error(`Row ${i + 2}: ${e.message}`); } if (v) ((r.sp ??= {})[x] ??= {})[k] = v; }
    if (Object.keys(r).length) { ranks[id] = r; count++; }
  });
  if (!count) throw new Error('No rankings were found in that file.');
  return { ranks, count };
}
