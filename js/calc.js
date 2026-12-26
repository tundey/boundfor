// All money and rating math lives here. No page or database code, so it can be tested alone.

export const STATUS = {
  applied: 'Applied', waitlisted: 'Waitlisted', offered: 'Offered',
  accepted: 'Accepted', declined: 'Turned down', denied: 'Not admitted'
};
export const hasOffer = c => ['offered', 'accepted', 'declined'].includes(c.status);
export const isOpenOffer = c => c.status === 'offered' || c.status === 'accepted';

const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
export const COST_KEYS = ['tuition', 'housing', 'dining', 'books', 'other'];
export const totalCost = c => COST_KEYS.reduce((t, k) => t + num(c.costs?.[k]), 0);
export const hasCosts = c => totalCost(c) > 0;

export const awardYears = s => [0, 1, 2, 3].map(i => num(s.years?.[i]));
export const awardTotal = s => awardYears(s).reduce((a, b) => a + b, 0);

// School awards belong to one college. External awards follow the student to any college
// that has made an offer.
export function awardsFor(college, scholarships) {
  const school = scholarships.filter(s => s.source === 'school' && s.collegeId === college.id);
  const external = isOpenOffer(college) ? scholarships.filter(s => s.source === 'external') : [];
  return { school, external, all: [...school, ...external] };
}

// One year of costs. year is 0 for freshman year. growth is a percent, e.g. 3.
export function yearBreakdown(college, scholarships, year = 0, growth = 0) {
  const { school, external } = awardsFor(college, scholarships);
  const sum = (list, type) => list.filter(s => !type || s.type === type)
    .reduce((t, s) => t + awardYears(s)[year], 0);
  const cost = Math.round(totalCost(college) * Math.pow(1 + num(growth) / 100, year));
  const merit = sum(school, 'merit'), athletic = sum(school, 'athletic'), ext = sum(external);
  const awards = merit + athletic + ext;
  return { cost, merit, athletic, external: ext, awards,
    left: Math.max(0, cost - awards), extra: Math.max(0, awards - cost) };
}
export function fourYears(college, scholarships, growth = 0) {
  const years = [0, 1, 2, 3].map(y => yearBreakdown(college, scholarships, y, growth));
  const total = {};
  for (const k of Object.keys(years[0])) total[k] = years.reduce((t, y) => t + y[k], 0);
  return { years, total };
}

/* ---------- ratings ---------- */
export const tier = s => s == null ? null : s >= 85 ? 'Elite' : s >= 70 ? 'Strong' : s >= 45 ? 'Competitive' : 'Rebuilding';

export function academicScore(m = {}) {
  const parts = [
    [m.grad, .45], [m.retention, .25],
    [m.sat ? Math.min(1, Math.max(0, (m.sat - 800) / 750)) : null, .20],
    [m.admit != null ? 1 - m.admit : null, .10]
  ].filter(([v]) => v != null);
  const weight = parts.reduce((t, [, w]) => t + w, 0);
  if (weight < .45) return null;                       // too little data to be fair
  return Math.round(100 * parts.reduce((t, [v, w]) => t + v * w, 0) / weight);
}
export const academicTier = s => s == null ? null : s >= 85 ? 'Excellent' : s >= 70 ? 'Very good' : s >= 55 ? 'Good' : 'Fair';

export function winRate(record) {
  const [w, l, t = 0] = String(record || '').split('-').map(Number);
  const games = w + l + t;
  return games > 0 ? (w + t / 2) / games : null;
}
// Soccer: 75% where the team finished in the RPI power ranking, 25% last season's results.
export function soccerScore(rank, record, teams) {
  if (!rank || !teams) return null;
  const place = teams > 1 ? 1 - (rank - 1) / (teams - 1) : 1, win = winRate(record);
  return Math.round(100 * (win == null ? place : .75 * place + .25 * win));
}
// Track: half national power ranking, half finish at last season's NCAA championships.
export function trackScore(power, finish) {
  if (!power && !finish) return null;
  const f = r => r ? Math.max(60, 100 - (r - 1) * 1.2) : 60;
  return Math.round((f(power) + f(finish)) / 2);
}

export function teamCounts(schools) {
  const max = k => schools.reduce((m, s) => Math.max(m, s.r?.[k]?.[0] || 0), 0);
  return { sm: max('sm'), sw: max('sw') };
}
// sport: 'soccer' | 'track'. side: 'm' | 'w'. school is a directory row and may be undefined.
export function program(school, sport, side, counts, override = {}) {
  const who = side === 'm' ? "men's" : "women's";
  const forced = override[sport + 'Score'];
  const manual = forced !== undefined && forced !== null && forced !== '';
  if (!school && !manual) return { status: 'Not found', score: null, tier: null, detail: 'Add a rating with Edit college' };
  const r = school?.r || {}, idx = (sport === 'soccer' ? 0 : 2) + (side === 'm' ? 0 : 1);
  const has = !!school?.p?.[idx];
  let score = null, detail = '';
  if (sport === 'soccer') {
    const x = r['s' + side];
    if (x) { score = soccerScore(x[0], x[1], counts['s' + side]); detail = `No. ${x[0]} of ${counts['s' + side]} in RPI, ${x[1]} last season`; }
  } else {
    const p = r['t' + side], c = r['c' + side];
    score = trackScore(p, c?.[0]);
    detail = [p && `No. ${p} in the power ranking`, c && `placed ${c[0]} at NCAAs with ${c[1]} points`].filter(Boolean).join(', ');
    detail = detail.charAt(0).toUpperCase() + detail.slice(1);
  }
  let status = has ? school.d : `No ${who} team listed`;
  if (has && score == null) detail = sport === 'soccer' ? 'No national ranking loaded for this team' : 'Outside the national team rankings';
  if (manual) { score = Number(forced); detail = 'Rating entered by your family'; if (!has) status = 'Entered by hand'; }
  return { status, has, score, tier: tier(score), detail };
}

/* ---------- codes and csv ---------- */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';       // no I, L, O, 0 or 1
export function makeCode() {
  const b = crypto.getRandomValues(new Uint32Array(8));
  return [...b].map(n => LETTERS[n % LETTERS.length]).join('');
}
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const showCode = c => c ? c.slice(0, 4) + '-' + c.slice(4) : '';

export function toCSV(rows) {
  return rows.map(r => r.map(v => {
    let s = v == null ? '' : String(v);
    if (/^[=+@\t]/.test(s)) s = "'" + s;                  // keep spreadsheets from running it
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\r\n');
}
export function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}
