// All money and rating math lives here. No page or database code, so it can be tested alone.

export const STATUS = {
  planning: 'Planning', applied: 'Applied', waitlisted: 'Waitlisted', offered: 'Offered',
  accepted: 'Accepted', declined: 'Turned down', denied: 'Not admitted'
};
export const hasOffer = c => ['offered', 'accepted', 'declined'].includes(c.status);
export const isOpenOffer = c => c.status === 'offered' || c.status === 'accepted';

const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
export const COST_KEYS = ['tuition', 'housing', 'dining', 'books', 'other'];
export const totalCost = c => COST_KEYS.reduce((t, k) => t + num(c.costs?.[k]), 0);
// Which tuition rate a college's costs use: 'in', 'out', 'same' (private) or '' when unknown.
export const RATES = { in: 'In-state tuition', out: 'Out-of-state tuition', same: 'Same tuition for all states' };
export function tuitionRate(c, homeState) {
  if (c.rate) return c.rate;
  if (c.isPublic === true) return c.state && homeState ? (c.state === homeState ? 'in' : 'out') : '';
  return c.isPublic === false ? 'same' : '';
}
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

// Aid from the award letter, saved on the college: [{ id, kind, name, years }].
// Grants are never repaid, so they lower the price. Loans and work-study only help pay it.
export const AID = { grant: 'Grant', loan: 'Loan', work: 'Work-study' };
const aidSum = (college, kind, year) => (college.aid || []).filter(a => a.kind === kind).reduce((t, a) => t + awardYears(a)[year], 0);

// One year of costs. year is 0 for freshman year. growth is a percent, e.g. 3.
export function yearBreakdown(college, scholarships, year = 0, growth = 0) {
  const { school, external } = awardsFor(college, scholarships);
  const sum = (list, type) => list.filter(s => !type || s.type === type)
    .reduce((t, s) => t + awardYears(s)[year], 0);
  const cost = Math.round(totalCost(college) * Math.pow(1 + num(growth) / 100, year));
  const merit = sum(school, 'merit'), athletic = sum(school, 'athletic'), ext = sum(external);
  const grants = aidSum(college, 'grant', year), loans = aidSum(college, 'loan', year), work = aidSum(college, 'work', year);
  const awards = merit + athletic + ext + grants, left = Math.max(0, cost - awards);
  return { cost, merit, athletic, external: ext, grants, awards, left, extra: Math.max(0, awards - cost),
    loans, work, cash: Math.max(0, left - loans - work) };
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

/* ---------- deadlines ---------- */
export const PLANS = [['ED', 'Early decision'], ['ED2', 'Early decision II'], ['EA', 'Early action'], ['EA2', 'Early action II'], ['REA', 'Restrictive early action'], ['RD', 'Regular decision']];
export const DATES_FOR = 2027;                          // the published dates are for students starting college this fall
export const dayGap = (from, to) => Math.round((Date.parse(to + 'T12:00Z') - Date.parse(from + 'T12:00Z')) / 864e5);
export const entryYear = (s, today) => Number(s.gradYear) || Number(today.slice(0, 4)) + (Number(today.slice(5, 7)) >= 8 ? 1 : 0);
const iso = (md, year) => { const [m, d] = md.split('/').map(Number); return `${m >= 8 ? year - 1 : year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };

// Every deadline for one college. college.dates holds the family's changes:
//   set  { RD: '2027-01-05' } moves a published date, '' hides it
//   done { RD: true }         ticks one off
//   own  [{ id, name, date, done }] dates the family added
export function deadlines(student, college, school, today) {
  if (['denied', 'declined'].includes(college.status)) return [];
  const { set = {}, done = {}, own = [] } = college.dates || {}, year = entryYear(student, today), out = [], current = year === DATES_FOR;
  const add = (key, name, date, isDone, source) => { const d = key in set ? set[key] : date; if (d) out.push({ key, name, date: d, done: !!isDone, source: key in set ? 'family' : source, college }); };
  let apply = PLANS.map(([key, name], i) => ({ key, name, date: key in set ? set[key] : year === DATES_FOR && school?.dl?.[i] ? iso(school.dl[i], year) : '' })).filter(p => p.date).sort((a, b) => a.date.localeCompare(b.date));
  const sent = college.status !== 'planning';
  // Once the application is in, keep only the round it was sent for: the first deadline on or after that day.
  if (sent && college.dateApplied && apply.length) apply = [apply.find(p => p.date >= college.dateApplied) || apply.at(-1)];
  // Aid forms follow the round the student is in. A plan with no round of its own uses the regular date.
  const round = (sent ? apply[0] : apply.find(p => p.date >= today) || apply.at(-1))?.key;
  for (const p of apply) add(p.key, p.name, p.date, sent || done[p.key], 'published');
  const taken = student.colleges?.some(c => c.status === 'accepted' && c.id !== college.id);
  if (!taken && !hasOwnAid(college)) for (const [i, [forms, dates]] of (school?.ad || [['F', {}]]).entries()) {
    const key = 'aid' + (i || ''), md = dates[round] || dates.RD; add(key, FORMS[forms], current && md ? iso(md, year) : '', done[key], 'aid'); }
  if (isOpenOffer(college) && !taken) add('reply', 'Reply to offer', `${year}-05-01`, college.status === 'accepted' || done.reply, 'usual');
  if (college.status === 'accepted' && college.steps?.moveIn) out.push({ key: 'movein', name: 'Move-in day', date: college.steps.moveIn, done: college.steps.moveIn < today, source: 'step', college });
  for (const x of nextSteps(student, college, school, today)) if (x.date && !x.linked) out.push({ key: 'step-' + x.key, name: x.short, date: x.date, done: x.done, source: 'step', college });
  for (const o of own) if (o.date) out.push({ key: o.id, name: o.name, date: o.date, done: !!o.done, source: 'family', college });
  return out;
}
/* ---------- after saying yes ---------- */
// college.steps holds the family's changes: { done: { key: true }, dates: { key: '2027-05-01' }, skip: { key: true }, own: [{ id, name, date, done }] }
// A deadline the family already added, such as "Housing application", is used for the matching step instead of repeating it.
const STEPS = [['deposit', 'Pay the enrollment deposit', 'Enrollment deposit', 'This holds the place', /deposit/i],
  ['awards', 'Accept scholarships and financial aid', 'Accept scholarships and aid', 'Usually in the college’s student portal', /accept.*(scholarship|aid|award)/i],
  ['housing', 'Apply for housing', 'Housing application', 'Some colleges assign rooms in the order people apply', /housing/i],
  ['orientation', 'Sign up for orientation', 'Orientation sign-up', '', /orientation/i],
  ['health', 'Send health and vaccine records', 'Health and vaccine records', '', /health|vaccin|immuniz/i],
  ['transcript', 'Send the final transcript', 'Final transcript', 'The high school sends it after graduation', /transcript/i],
  ['scores', 'Send AP, IB or college course credit', 'AP, IB or college credit', '', /\bAP\b|\bIB\b|college credit/],
  ['ncaa', 'Finish NCAA eligibility', 'NCAA eligibility', 'For athletes, at the NCAA Eligibility Center', /ncaa|eligibility/i]];
export function nextSteps(student, college, school, today) {
  if (college.status !== 'accepted') return [];
  const { done = {}, dates = {}, skip = {}, own = [] } = college.steps || {}, mine = college.dates?.own || [], year = entryYear(student, today);
  const athlete = (student.scholarships || []).some(x => x.type === 'athletic' && x.collegeId === college.id) && /^NCAA Division I/.test(school?.d || 'NCAA Division I') && !/III/.test(school?.d || '');
  const sent = college.dateApplied && PLANS.map(([key], i) => ({ key, date: school?.dl?.[i] ? iso(school.dl[i], year) : '' })).filter(p => p.date >= college.dateApplied && p.date).sort((a, b) => a.date.localeCompare(b.date))[0]?.key;
  const list = STEPS.filter(([key]) => !skip[key] && (key !== 'ncaa' || athlete)).map(([key, name, short, hint, like]) => {
    const link = mine.find(o => like.test(o.name)), usual = key === 'deposit' && !(key in dates) && !/^ED/.test(sent || '') ? `${year}-05-01` : '';   // early decision deposits are due sooner
    return link ? { key, name, short, hint, date: link.date, done: !!link.done, linked: link.id } : { key, name, short, hint, date: dates[key] || usual, done: !!done[key], usual: !!usual }; });
  const others = (student.colleges || []).filter(c => c.id !== college.id && ['offered', 'waitlisted', 'applied', 'declined'].includes(c.status)), open = others.filter(c => c.status !== 'declined');
  if (others.length) list.push({ key: 'others', name: 'Turn down the other colleges', hint: open.length ? 'This frees the place for another student' : '', date: '', done: !open.length, auto: true, open });
  return [...list, ...own.map(o => ({ key: o.id, name: o.name, short: o.name, hint: '', date: o.date || '', done: !!o.done, own: true }))];
}
// The college a student is all set for: accepted, with every step done. Null while anything is left.
export function allSet(student, schoolOf, today) {
  const c = (student.colleges || []).find(c => c.status === 'accepted'), l = c ? nextSteps(student, c, schoolOf(c), today) : [];
  return l.length && l.every(x => x.done) ? c : null;
}
// What to save when a step is ticked. Works from the latest copy, so two people can tick at once.
export function tickStep(college, step, done) {
  if (step.linked) return { dates: { ...college.dates, own: (college.dates?.own || []).map(o => o.id === step.linked ? { ...o, done } : o) } };
  const st = college.steps || {};
  return { steps: step.own ? { ...st, own: (st.own || []).map(o => o.id === step.key ? { ...o, done } : o) } : { ...st, done: { ...st.done, [step.key]: done } } };
}

// What deleting an account does to each student. A student's own record goes with them. A parent only leaves,
// unless nobody else is linked. next is the parent who takes over as creator.
export function planLeave(students, uid) {
  return students.map(s => {
    const others = (s.parentUids || []).filter(u => u !== uid);
    if (s.studentUid === uid || (!others.length && !s.studentUid)) return { student: s, action: 'delete' };
    return { student: s, action: 'leave', next: s.createdBy === uid && others.length ? others[0] : '' };
  });
}

export const FORMS = { F: 'FAFSA', C: 'CSS Profile', FC: 'FAFSA and CSS Profile', O: 'Financial aid forms' };
const hasOwnAid = c => (c.dates?.own || []).some(o => o.date && /financial aid|fafsa|css profile/i.test(o.name));
export const usesCSS = school => !!school && (!!school.css || (school.ad || []).some(([f]) => f.includes('C')));
// State grants: the 2027-28 FAFSA date for each state that publishes a firm one. p marks a priority date.
const STATE_AID = { AR: '3/1', AZ: '4/1p', CA: '3/2', CT: '2/15p', DE: '5/15', FL: '5/15', ID: '3/1', IN: '4/15', IA: '7/1', KS: '4/1p', LA: '2/1p', ME: '5/1', MD: '3/1', MA: '5/1p', MI: '7/1p', MS: '4/30', MO: '2/1p', NC: '6/1p', OR: '3/1', PA: '5/1', TX: '1/15p', WV: '3/1' };
// Shown once per student, when a college in their own state is still in play.
export function stateAid(student, today, stateName) {
  const md = STATE_AID[student.state], year = entryYear(student, today);
  if (!md || year !== DATES_FOR || !student.colleges.some(c => c.state === student.state && !['denied', 'declined'].includes(c.status))) return [];
  const [m, d] = md.replace('p', '').split('/');   // some of these fall in summer, so the year is always the entry year
  return [{ key: 'state', name: `FAFSA for ${stateName} state aid`, date: `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`, done: !!student.aidDone, source: 'state', college: { id: '', name: '' } }];
}

/* ---------- calendar file ---------- */
const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
// Lines may hold 75 bytes. Longer ones continue on the next line after a space.
const fold = line => { const out = []; let cur = '', size = 0; for (const ch of line) { const n = new TextEncoder().encode(ch).length; if (size + n > 74) { out.push(cur); cur = ' '; size = 1; } cur += ch; size += n; } return [...out, cur].join('\r\n'); };
// events [{ id, title, date, note }]. remind is days before, each at 9 in the morning.
export function calendarFile(events, remind = [7, 1], now = new Date()) {
  const plain = d => d.replaceAll('-', ''), next = d => new Date(Date.parse(d + 'T12:00Z') + 864e5).toISOString().slice(0, 10), stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BoundFor//Deadlines//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:BoundFor deadlines'];
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${e.id}@boundfor`, `DTSTAMP:${stamp}`, `SEQUENCE:${Math.floor((now - Date.UTC(2026, 0, 1)) / 6e4)}`, `DTSTART;VALUE=DATE:${plain(e.date)}`, `DTEND;VALUE=DATE:${plain(next(e.date))}`, `SUMMARY:${icsText(e.title)}`, `DESCRIPTION:${icsText(e.note)}`, 'TRANSP:TRANSPARENT');
    for (const n of remind) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(e.title)}`, `TRIGGER:-P${n > 1 ? n - 1 + 'D' : ''}T15H`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  return [...lines, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
export const byDate = list => { const m = new Map(); [...list].sort((a, b) => a.date.localeCompare(b.date) || a.college.name.localeCompare(b.college.name)).forEach(x => m.set(x.date, [...(m.get(x.date) || []), x])); return [...m]; };
export const nextUp = (list, today) => list.filter(x => !x.done && x.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0] || null;
export const awayText = n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`;

/* ---------- who may delete ---------- */
// The student, or the parent who created the record.
export const canManage = (s, uid) => s.studentUid === uid || s.createdBy === uid;
// Deleting is also open to the last parent linked, when the student has no sign-in. The database rules say the same.
export const canDelete = (s, uid) => canManage(s, uid) || (s.parentUids.length === 1 && s.parentUids[0] === uid && !s.studentUid);

/* ---------- sprint marks ---------- */
// A track team's fastest times last season. Colleges run the 60m indoors and rarely the 55m.
export const SPRINTS = [['i55', 'Indoor 55m', 5.8, 11], ['i60', 'Indoor 60m', 6.2, 12], ['i200', 'Indoor 200m', 19, 40], ['o100', 'Outdoor 100m', 9.5, 18], ['o200', 'Outdoor 200m', 19, 40]];
export function readMark(key, value) {
  const v = String(value ?? '').trim(); if (!v) return null;
  const [, name, low, high] = SPRINTS.find(s => s[0] === key), n = Number(v);
  if (!/^\d{1,2}(\.\d{1,3})?$/.test(v) || n < low || n > high) throw new Error(`${name}: enter seconds such as ${key.endsWith('200') ? '21.45' : key === 'o100' ? '10.62' : '6.89'}.`);
  return n;
}
// A family's own entries win over marks an administrator loaded for the school.
export function sprintMarks(college, school, side) {
  const own = college.sprints?.[side], has = o => o && SPRINTS.some(([k]) => o[k]);
  return has(own) ? { ...own, by: 'family' } : has(school?.r?.sp?.[side]) ? { season: '', ...school.r.sp[side], by: 'admin' } : null;
}

// The student's own best times beside a team's top times. A gap above zero means the student is slower.
export const hasBests = s => SPRINTS.some(([k]) => s.bests?.[k]);
export const sprintGaps = (bests, marks) => SPRINTS.filter(([k]) => bests?.[k] || marks?.[k]).map(([key, name]) => { const own = bests?.[key] || null, team = marks?.[key] || null;
  return { key, name, own, team, gap: own && team ? Math.round((own - team) * 100) / 100 : null }; });
export const gapText = g => g == null ? '' : g === 0 ? 'Even' : (g > 0 ? '+' : '−') + Math.abs(g).toFixed(2);

/* ---------- majors ---------- */
// U.S. News ranks six undergraduate areas. A major maps to the area that covers it.
export const AREAS = { biz: 'business', cs: 'computer science', eco: 'economics', eng: 'engineering', nur: 'nursing', psy: 'psychology' };
export function majorArea(code = '') {
  if (code === '4506') return 'eco'; if (code === '5138') return 'nur';
  return { 11: 'cs', 14: 'eng', 42: 'psy', 52: 'biz' }[code.slice(0, 2)] || null;
}
// What is known about one major at one college. programs is the saved list of bachelor's
// degrees: c code, t title, n graduates a year, p typical pay, y years after graduating, d debt.
export function majorAt(code, programs, school) {
  const area = majorArea(code), rank = area && school?.r?.mj?.[area] || null;
  const looked = Array.isArray(programs) && programs.length > 0;
  const own = looked ? programs.find(p => p.c === code) || null : null;
  const related = looked && !own ? programs.filter(p => p.c.slice(0, 2) === code.slice(0, 2)).sort((a, b) => (b.n || 0) - (a.n || 0)).slice(0, 3) : [];
  return { looked, own, related, area, rank };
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
    if (/^[=+@\t]|^-(?![\d.]+$)/.test(s)) s = "'" + s;                  // keep spreadsheets from running it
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
