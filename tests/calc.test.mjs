// Run with: node --test tests/calc.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import * as K from '../js/calc.js'; import * as L from '../js/lookup.js'; import { readFile } from 'node:fs/promises';
import * as M from '../js/scholarships.js';
globalThis.fetch = async u => { if (u === 'data/directory.json') return { ok: true, json: async () => JSON.parse(await readFile(new URL('../data/directory.json', import.meta.url))) }; throw new Error('offline'); };
const col = { id: 'a', status: 'offered', costs: { tuition: 30000, housing: 10000, dining: 5000, books: 1000, other: 2000 } };
const aw = [{ source: 'school', collegeId: 'a', type: 'merit', years: [5000, 5000, 5000, 5000] }, { source: 'school', collegeId: 'a', type: 'athletic', years: [10000, 0, 0, 0] },
  { source: 'school', collegeId: 'b', type: 'merit', years: [9999, 0, 0, 0] }, { source: 'external', type: 'merit', years: [2000, 2000, 0, 0] }];
test('freshman breakdown', () => assert.deepEqual(K.yearBreakdown(col, aw), { cost: 48000, merit: 5000, athletic: 10000, external: 2000, grants: 0, awards: 17000, left: 31000, extra: 0, loans: 0, work: 0, cash: 31000 }));
test('external awards wait for an offer', () => { for (const [s, e] of [['applied', 0], ['waitlisted', 0], ['denied', 0], ['offered', 2000], ['accepted', 2000]]) assert.equal(K.yearBreakdown({ ...col, status: s }, aw).external, e); });
test('four years with growth', () => { const f = K.fourYears(col, aw, 10); assert.deepEqual(f.years.map(y => y.cost), [48000, 52800, 58080, 63888]); assert.equal(f.total.left, 31000 + 45800 + 53080 + 58888); });
test('awards above cost never go negative', () => { const b = K.yearBreakdown({ ...col, costs: { tuition: 10000 } }, aw); assert.equal(b.left, 0); assert.equal(b.extra, 7000); });
test('award totals', () => assert.equal(K.awardTotal(aw[3]), 4000));
test('codes', () => { const c = K.makeCode(); assert.match(c, /^[A-HJKMNP-Z2-9]{8}$/); assert.equal(K.cleanCode(K.showCode(c).toLowerCase()), c); });
test('csv round trip', () => { const r = [['a', 'b "q", c'], ['line\nbreak', '1']]; assert.deepEqual(K.parseCSV(K.toCSV(r)), r); assert.equal(K.toCSV([['=1+1']]), "'=1+1"); });
test('rankings match the published tables', async () => {
  await L.loadDirectory(); assert.deepEqual(L.teams(), { sm: 213, sw: 349 });
  const md = L.school(163286), m = K.program(md, 'soccer', 'm', L.teams()), w = K.program(md, 'soccer', 'w', L.teams());
  assert.match(m.detail, /No\. 10 of 213 in RPI, 12-6-1/); assert.match(w.detail, /No\. 130 of 349 in RPI, 5-10-3/); assert.ok(m.score > w.score);
  const ga = L.school(139959); assert.equal(K.program(ga, 'track', 'w', L.teams()).score, 100); assert.equal(K.program(ga, 'track', 'm', L.teams()).score, 99);
  assert.equal(K.program(ga, 'soccer', 'm', L.teams()).status, "No men's team listed");
  assert.equal(K.program(ga, 'soccer', 'm', L.teams(), { soccerScore: 80 }).tier, 'Strong'); });
test('search', async () => { await L.loadDirectory(); for (const [q, id] of [['maryland', 163286], ['ucla', 110662], ['clemson', 217882], ['howard', 131520], ['university of miami', 135726], ['nc state', 199193], ['north carolina', 199120], ['penn st', 214777]]) assert.equal(L.searchDirectory(q)[0]?.schoolId, id, q + ' gave ' + L.searchDirectory(q)[0]?.name); });
test('rankings file round trip', async () => { await L.loadDirectory(); const { ranks, count } = L.readRanksCSV(L.ranksCSV()); assert.ok(count > 350); for (const id of Object.keys(ranks)) assert.deepEqual(ranks[id], JSON.parse(JSON.stringify(L.school(id).r)), id); assert.throws(() => L.readRanksCSV('id,school\n1,x'), /missing/); });
test('U.S. News rank from an article', () => { assert.equal(L.readRank('| USNWR_NU = 44 (tie)\n| Forbes = 30').usNews, 44); assert.equal(L.readRank('|USNWR_LA=12').usNewsList, 'liberal arts colleges'); assert.equal(L.readRank('| USNWR_NU = \n| Forbes = 9'), null); assert.ok(L.sameSchool('University of Maryland, College Park', 'University of Maryland, College Park')); assert.ok(!L.sameSchool('Boston College', 'Boston University')); });
test('lookup says what it could not find', async () => { await L.loadDirectory(); const d = await L.details({ schoolId: 163286, name: 'University of Maryland, College Park' }); assert.equal(d.usNews, 49); assert.match(d.notes[0], /by hand/); });
test('scorecard fields', () => { const r = L.readScorecard({ 'school.name': 'X', 'school.ownership': 1, 'latest.cost.tuition.in_state': 11000, 'latest.cost.tuition.out_of_state': 40000, 'latest.cost.roomboard.oncampus': 14000, 'latest.completion.completion_rate_4yr_150nt': .9, 'latest.student.retention_rate.four_year.full_time': .95, 'latest.admissions.sat_scores.average.overall': 1400, 'latest.admissions.admission_rate.overall': .45 }); assert.equal(r.room, 14000); assert.equal(r.academicScore, 86); assert.equal(K.academicScore({ admit: .1 }), null); });
test('programs read flat or nested answers, bachelor\'s only', () => {
  const nested = { 'latest.programs.cip_4_digit': [{ code: '1107', title: 'Computer Science.', credential: { level: 3 }, counts: { ipeds_awards2: 400 }, earnings: { '4_yr': { overall_median_earnings: 99000 } }, debt: { staff_grad_plus: { all: { eval_inst: { median: 18000 } } } } }, { code: '1107', title: 'Computer Science.', credential: { level: 5 }, counts: { ipeds_awards2: 900 } }] };
  const flat = { 'latest.programs.cip_4_digit': [{ code: '0301', title: 'X.', 'credential.level': 3, 'counts.ipeds_awards2': 12, 'earnings.5_yr.overall_median_earnings': 50000 }] };
  assert.deepEqual(L.readPrograms(nested), [{ c: '1107', t: 'Computer Science', n: 400, p: 99000, y: 4, d: 18000 }]);
  assert.deepEqual(L.readPrograms(flat), [{ c: '0301', t: 'X', n: 12, p: 50000, y: 5, d: null }]); assert.deepEqual(L.readPrograms(undefined), []); });
test('major at a college', async () => { await L.loadDirectory(); const cl = L.school(217882);
  assert.equal(K.majorAt('5138', null, cl).rank, 19); assert.equal(K.majorAt('5138', null, cl).looked, false); assert.equal(K.majorAt('5401', [], cl).rank, null);
  const m = K.majorAt('1107', [{ c: '1101', t: 'Info', n: 5 }, { c: '2301', n: 9 }], cl); assert.equal(m.own, null); assert.deepEqual(m.related.map(r => r.c), ['1101']);
  assert.equal(K.majorArea('1419'), 'eng'); assert.equal(K.majorArea('4506'), 'eco'); assert.equal(K.majorArea('4005'), null); });
test('tuition rate', () => { const r = (c, h) => K.tuitionRate(c, h); assert.equal(r({ isPublic: true, state: 'MD' }, 'MD'), 'in'); assert.equal(r({ isPublic: true, state: 'SC' }, 'MD'), 'out'); assert.equal(r({ isPublic: false, state: 'MD' }, 'MD'), 'same'); assert.equal(r({ isPublic: null, state: 'MD' }, 'MD'), ''); assert.equal(r({ isPublic: true, state: 'SC', rate: 'in' }, 'MD'), 'in'); });
test('deadlines', async () => { await L.loadDirectory(); const T = '2026-12-25', duke = L.school(198419), st = c => ({ gradYear: '2027', colleges: [c] }), d = (c, s = duke, g = '2027') => K.deadlines({ ...st(c), gradYear: g }, c, s, T).filter(x => !/^aid/.test(x.key)).map(x => [x.key, x.date, x.done]);
  assert.deepEqual(d({ status: 'planning' }), [['ED', '2026-11-02', false], ['RD', '2027-01-04', false]]);
  assert.deepEqual(d({ status: 'applied', dateApplied: '2026-11-30' }), [['RD', '2027-01-04', true]]);
  assert.deepEqual(d({ status: 'offered', dateApplied: '2026-10-30' }), [['ED', '2026-11-02', true], ['reply', '2027-05-01', false]]);
  assert.deepEqual(d({ status: 'denied' }), []); assert.deepEqual(d({ status: 'planning' }, duke, '2028'), []);
  assert.deepEqual(d({ status: 'planning', dates: { set: { ED: '', RD: '2027-01-06' }, own: [{ id: 'a', name: 'Aid', date: '2027-02-01' }] } }), [['RD', '2027-01-06', false], ['a', '2027-02-01', false]]);
  const a = { id: '1', status: 'accepted' }, o = { id: '2', status: 'offered' }, s = { gradYear: '2027', colleges: [a, o] }; assert.equal(K.deadlines(s, o, null, T).length, 0); assert.equal(K.deadlines(s, a, null, T)[0].done, true);
  assert.equal(K.nextUp(K.deadlines(st({ status: 'planning' }), { status: 'planning' }, duke, T), T).key, 'RD'); assert.equal(K.dayGap(T, '2027-01-04'), 10); assert.equal(K.awayText(-1), 'yesterday'); assert.equal(K.entryYear({}, '2026-12-25'), 2027); assert.equal(K.entryYear({}, '2027-03-01'), 2027); });
test('refresh keeps what the family entered', () => {
  const m = { grad: .8, retention: .9, sat: 1200, admit: .5 }, m2 = { ...m, grad: .9 }, base = { state: 'MD', city: 'X', isPublic: true, rate: 'in', combined: true, measures: m, academicScore: K.academicScore(m), costSource: 'College Scorecard', costs: { tuition: 10000, housing: 12000, dining: 0, books: 1000, other: 2000 }, usNews: 50, usNewsList: 'a', usNewsSource: 'Wikipedia', tuitionIn: 10000, tuitionOut: 30000 };
  const d = { found: true, city: 'X', state: 'MD', isPublic: true, tuitionIn: 11000, tuitionOut: 31000, room: 13000, books: 1000, other: 2000, measures: m2, academicScore: K.academicScore(m2), usNews: 48, usNewsList: 'a', usNewsSource: 'Wikipedia', programs: [{ c: '1107' }] };
  const p = L.refreshPatch(base, d, 'MD'); assert.equal(p.costs.tuition, 11000); assert.equal(p.costs.housing, 13000); assert.equal(p.academicScore, K.academicScore(m2)); assert.equal(p.usNews, 48); assert.equal(L.refreshPatch({ ...base, rate: 'out' }, d, 'MD').costs.tuition, 31000);
  const q = L.refreshPatch({ ...base, costSource: '', academicScore: 99, usNewsSource: 'entered by your family', status: 'offered' }, d, 'MD'); for (const k of ['costs', 'academicScore', 'usNews', 'status', 'name']) assert.ok(!(k in q), k); assert.equal(q.tuitionIn, 11000);
  assert.equal(L.refreshPatch({ ...base, ...p }, d, 'MD'), null); assert.equal(L.refreshPatch(base, { found: false }, 'MD'), null); });
test('grants lower the price, loans and work-study do not', () => { const c = { ...col, aid: [{ kind: 'grant', years: [4000, 0, 0, 0] }, { kind: 'loan', years: [5500, 6500, 7500, 7500] }, { kind: 'work', years: [2000, 0, 0, 0] }] }, b = K.yearBreakdown(c, aw);
  assert.equal(b.left, 27000); assert.equal(b.awards, 21000); assert.equal(b.cash, 19500); const f = K.fourYears(c, aw).total; assert.equal(f.loans, 27000); assert.equal(f.left, K.fourYears(col, aw).total.left - 4000); });
test('typical prices and calculator link', () => { const P = 'latest.cost.net_price.', r = o => L.readScorecard({ 'school.name': 'X', ...o });
  assert.deepEqual(r({ 'school.ownership': 1, [P + 'public.by_income_level.0-30000']: 9000, [P + 'public.by_income_level.110001-plus']: 25000, [P + 'private.by_income_level.0-30000']: 1 }).netPrice, [9000, null, null, null, 25000]);
  assert.deepEqual(r({ 'school.ownership': 2, [P + 'private.by_income_level.48001-75000']: 20000 }).netPrice, [null, null, 20000, null, null]); assert.deepEqual(r({}).netPrice, []);
  assert.equal(L.safeUrl('www.umd.edu/npc'), 'https://www.umd.edu/npc'); assert.equal(L.safeUrl('http://a.edu/x'), 'http://a.edu/x'); for (const u of ['', null, 'javascript:alert(1)', 'NULL', 'none']) assert.ok(!/^javascript/i.test(L.safeUrl(u)) && (L.safeUrl(u) === '' || /^https?:/.test(L.safeUrl(u))), String(u)); });

test('financial aid dates', async () => { await L.loadDirectory(); const T = '2026-12-26', duke = L.school(198419), aid = (c, sc = duke, y = '2027') => K.deadlines({ gradYear: y, colleges: [c] }, c, sc, T).filter(x => /^aid/.test(x.key)).map(x => [x.name, x.date]);
  assert.deepEqual(aid({ id: '1', status: 'planning' }), [['FAFSA and CSS Profile', '2027-02-01']]); assert.deepEqual(aid({ id: '1', status: 'applied', dateApplied: '2026-10-30' }), [['FAFSA and CSS Profile', '2026-11-02']]);
  assert.deepEqual(aid({ id: '1', status: 'planning' }, duke, '2028'), []); assert.deepEqual(aid({ id: '1', status: 'denied' }), []); assert.deepEqual(aid({ id: '1', status: 'planning' }, null), []);
  assert.deepEqual(aid({ id: '1', status: 'planning', dates: { own: [{ id: 'z', name: 'FAFSA due', date: '2027-01-01' }] } }), []); assert.deepEqual(aid({ id: '1', status: 'planning', dates: { set: { aid: '2027-02-09' } } }), [['FAFSA and CSS Profile', '2027-02-09']]);
  const syr = { ad: [['F', { RD: '1/5' }], ['C', { RD: '1/15' }]] }; assert.deepEqual(aid({ id: '1', status: 'planning' }, syr), [['FAFSA', '2027-01-05'], ['CSS Profile', '2027-01-15']]);
  const st = (state, cs) => K.stateAid({ state, gradYear: '2027', colleges: [{ state: cs, status: 'planning' }] }, T, 'X').map(x => x.date); assert.deepEqual(st('MD', 'MD'), ['2027-03-01']); assert.deepEqual(st('MD', 'VA'), []); assert.deepEqual(st('NY', 'NY'), []); });

test('calendar file', () => { const f = K.calendarFile([{ id: 'a-b-RD', title: 'Maya: Regular decision, Büro; University of a Very Long Name That Has To Be Folded Somewhere', date: '2027-12-31', note: 'One\nTwo' }], [7, 1], new Date('2026-12-26T05:00:00Z'));
  assert.ok(f.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75)); const u = f.replace(/\r\n /g, ''); assert.match(u, /SUMMARY:Maya: Regular decision\\, Büro\\; University/); assert.match(u, /DTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101/);
  assert.match(u, /TRIGGER:-P6DT15H/); assert.match(u, /TRIGGER:-PT15H/); assert.match(u, /DESCRIPTION:One\\nTwo/); assert.match(u, /DTSTAMP:20261226T050000Z/); });

test('next steps after accepting', () => { const T = '2026-12-26', yes = { id: '1', name: 'A', status: 'accepted' }, other = { id: '2', name: 'B', status: 'offered' }, st = (c, more = {}) => ({ gradYear: '2027', colleges: [c, other], scholarships: [], ...more }), keys = (c, more, sc) => K.nextSteps(st(c, more), c, sc, T).map(x => x.key);
  assert.deepEqual(keys({ ...yes, status: 'offered' }), []); assert.deepEqual(keys(yes), ['deposit', 'awards', 'housing', 'orientation', 'health', 'transcript', 'scores', 'others']); assert.ok(!keys(yes, { colleges: [yes] }).includes('others'));
  const run = { scholarships: [{ type: 'athletic', collegeId: '1' }] }; assert.ok(keys(yes, run, { d: 'NCAA Division I' }).includes('ncaa')); assert.ok(keys(yes, run, { d: 'NCAA Division II' }).includes('ncaa')); assert.ok(!keys(yes, run, { d: 'NCAA Division III' }).includes('ncaa')); assert.ok(!keys(yes, run, { d: 'NAIA Division I' }).includes('ncaa'));
  const get = (c, k, sc) => K.nextSteps(st(c), c, sc, T).find(x => x.key === k); assert.equal(get(yes, 'deposit').date, '2027-05-01'); assert.equal(get({ ...yes, dateApplied: '2026-10-30' }, 'deposit', { dl: ['11/1', 0, 0, 0, 0, '1/4'] }).date, ''); assert.equal(get(yes, 'others').done, false);
  assert.equal(K.nextSteps(st(yes, { colleges: [yes, { ...other, status: 'declined' }] }), yes, null, T).at(-1).done, true);
  const own = { ...yes, dates: { own: [{ id: 'h', name: 'Housing application', date: '2027-02-15', done: false }] } }, h = get(own, 'housing'); assert.deepEqual([h.linked, h.date], ['h', '2027-02-15']);
  assert.equal(K.deadlines(st(own), own, null, T).filter(x => /Housing/.test(x.name)).length, 1); assert.equal(K.tickStep(own, h, true).dates.own[0].done, true);
  const ticked = { ...yes, ...K.tickStep(yes, get(yes, 'deposit'), true) }; assert.equal(get(ticked, 'deposit').done, true); assert.equal(K.deadlines(st(ticked), ticked, null, T).find(x => x.key === 'step-deposit').done, true);
  assert.ok(!keys({ ...yes, steps: { skip: { scores: true } } }).includes('scores')); const mine = { ...yes, steps: { own: [{ id: 'z', name: 'Get ID card', date: '2027-06-01', done: false }] } }; assert.equal(get({ ...mine, ...K.tickStep(mine, get(mine, 'z'), true) }, 'z').done, true); });

test('all set once every step is done', () => { const T = '2026-12-26', keys = ['deposit', 'awards', 'housing', 'orientation', 'health', 'transcript', 'scores'], c = { id: '1', status: 'accepted', steps: { done: Object.fromEntries(keys.map(k => [k, true])), moveIn: '2027-08-25' } }, s = (c, ...more) => ({ gradYear: '2027', scholarships: [], colleges: [c, ...more] }), set = x => !!K.allSet(x, () => null, T);
  assert.equal(set(s(c)), true); assert.equal(set(s(c, { id: '2', status: 'offered' })), false); assert.equal(set(s(c, { id: '2', status: 'declined' })), true); assert.equal(set(s({ ...c, ...K.tickStep(c, { key: 'housing' }, false) })), false); assert.equal(set(s({ ...c, status: 'offered' })), false); assert.equal(set({ colleges: [] }), false);
  assert.equal(K.tickStep(c, { key: 'housing' }, false).steps.moveIn, '2027-08-25'); assert.deepEqual(K.deadlines(s(c), c, null, T).filter(x => x.key === 'movein').map(x => [x.date, x.done]), [['2027-08-25', false]]); assert.equal(K.deadlines(s(c), c, null, '2027-09-01').find(x => x.key === 'movein').done, true); });

test('deleting an account', () => { const p = (o, uid) => { const [x] = K.planLeave([{ parentUids: [], studentUid: null, createdBy: 'a', ...o }], uid); return [x.action, x.next || '']; };
  assert.deepEqual(p({ parentUids: ['a', 'b'], studentUid: 'kid' }, 'kid'), ['delete', '']); assert.deepEqual(p({ parentUids: ['a'] }, 'a'), ['delete', '']); assert.deepEqual(p({ parentUids: ['a', 'b'] }, 'a'), ['leave', 'b']); assert.deepEqual(p({ parentUids: ['a', 'b'] }, 'b'), ['leave', '']); assert.deepEqual(p({ parentUids: ['a'], studentUid: 'kid' }, 'a'), ['leave', '']); });

test('who can delete a student', () => { const s = (o = {}) => ({ parentUids: ['a', 'b'], studentUid: null, createdBy: 'a', ...o }); assert.equal(K.canDelete(s(), 'a'), true); assert.equal(K.canDelete(s(), 'b'), false); assert.equal(K.canDelete(s({ parentUids: ['b'] }), 'b'), true); assert.equal(K.canDelete(s({ parentUids: ['b'], studentUid: 'k' }), 'b'), false); assert.equal(K.canDelete(s({ studentUid: 'k' }), 'k'), true); });

test('locked backups', async () => { const { lock, unlock, isLocked } = await import('../js/lock.js'), data = { app: 'BoundFor', students: [{ name: 'Zoë Lee', n: 'x'.repeat(90000) }] }, box = JSON.parse(JSON.stringify(await lock(data, 'correct horse battery')));
  assert.equal(isLocked(box), true); assert.equal(isLocked(data), false); assert.ok(!JSON.stringify(box).includes('students')); assert.deepEqual(await unlock(box, 'correct horse battery'), data);
  await assert.rejects(unlock(box, 'wrong horse battery'), /does not open/); await assert.rejects(unlock({ ...box, data: 'AAAA' + box.data.slice(4) }, 'correct horse battery'), /does not open/); await assert.rejects(unlock({ ...box, salt: '%' }, 'correct horse battery'), /damaged/);
  assert.notEqual((await lock(data, 'correct horse battery')).data, box.data); });

/* ---------- scholarships ---------- */
// The matching tests use a fixed copy of some entries, so refreshing the live list never breaks them. The live list has its own check below.
const LIVE = [...M.LIST]; M.LIST.splice(0, M.LIST.length, ...JSON.parse(await readFile(new URL('./scholarships.sample.json', import.meta.url))));
const kidOf = (match, o = {}) => ({ state: 'MD', major: '5138', gradYear: '2027', colleges: [], match, ...o }), NOW = '2026-12-31', one = (id, s, now = NOW) => M.match(M.LIST.find(x => x.id === id), s, now);
test('every scholarship entry is usable', () => {
  assert.ok(LIVE.length); assert.equal(new Set(LIVE.map(x => x.id)).size, LIVE.length); assert.ok(!isNaN(new Date(M.CHECKED)));
  for (const x of LIVE) { assert.match(x.id, /^[a-z0-9]+$/); assert.match(x.url, /^https:\/\//); assert.ok(x.name && x.by && x.amount && x.cls); assert.match(x.due, /^(\d{4}-\d\d-\d\d)?$/); if (x.majors) assert.ok(x.majorText); if (x.cit) assert.ok(['us', 'pr'].includes(x.cit)); for (const k of x.likes || []) assert.ok(M.ACTS[k]); for (const k of x.eth || []) assert.ok(M.ETH[k]); }
});
test('a scholarship fits, needs a detail, or does not fit', () => {
  assert.equal(one('gereagan', kidOf({ gpa: 3, cit: 'us' })).group, 'fit'); assert.equal(one('gereagan', kidOf({ gpa: 2.99, cit: 'us' })).group, 'no');
  assert.deepEqual(one('gereagan', kidOf({ gpa: '', cit: '' })).ask, ['GPA', 'citizenship']); assert.equal(one('gereagan', kidOf({ gpa: 4, cit: 'pr' })).group, 'no');
  assert.equal(one('central', kidOf({ gpa: 3, cit: 'pr' }, { state: 'VA' })).group, 'no'); assert.equal(one('swe', kidOf({}, { major: '1107' })).group, 'fit'); assert.equal(one('swe', kidOf({})).group, 'no');
  assert.deepEqual(one('swe', kidOf({}, { major: 'undecided' })).ask, ['intended major']);
  assert.equal(one('aicf', kidOf({ gpa: 3, eth: [] })).group, 'ask'); assert.equal(one('aicf', kidOf({ gpa: 3, eth: ['aian', 'white'] })).group, 'fit'); assert.equal(one('aicf', kidOf({ gpa: 3, eth: ['asian'] })).group, 'no');
  assert.equal(one('hsf', kidOf({ gpa: 3, cit: 'other' })).group, 'fit');
});
test('income is only a label, never a reason to hide', () => { const r = one('mdaccess', kidOf({})); assert.equal(r.group, 'fit'); assert.ok(r.flags.some(f => f.kind === 'money')); });
test('test scores and weighted GPAs', () => {
  const young = m => kidOf({ cit: 'us', ...m }, { gradYear: '2028' });
  assert.equal(one('afrotc', young({ gpa: 3.5, act: 28 })).group, 'fit'); assert.equal(one('afrotc', young({ gpa: 3.5, sat: 1300 })).group, 'no'); assert.equal(one('afrotc', young({ gpa: 3.5 })).group, 'ask');
  assert.equal(one('gates', young({ gpa: 3.1 })).group, 'ask'); assert.equal(one('gates', young({ gpa: 3.1, gpaW: 3.4 })).group, 'fit'); assert.equal(one('gates', young({ gpa: 3.1, gpaW: 3.2 })).group, 'no');
});
test('dates follow the graduation year', () => {
  const d = (id, year, now = NOW) => { const { due, closed, expected } = M.dateFor(M.LIST.find(x => x.id === id), year, now); return [due, closed, expected]; };
  assert.deepEqual(d('cocacola', 2027), ['2026-09-30', true, false]); assert.deepEqual(d('cocacola', 2028), ['2027-09-30', false, true]);
  assert.deepEqual(d('gereagan', 2027), ['2027-01-07', false, false]); assert.equal(d('gereagan', 2027, '2027-01-08')[1], true); assert.deepEqual(d('gereagan', 2028), ['2028-01-07', false, true]);
  assert.deepEqual(d('jfkessay', 2028), ['2027-01-11', false, false]); assert.deepEqual(d('jfkessay', 2028, '2027-02-01'), ['2028-01-11', false, true]); assert.equal(d('jfkessay', 2027, '2027-02-01')[1], true);
  assert.equal(d('horatio', 2027)[1], true); assert.deepEqual(d('horatio', 2028), ['2027-03-01', false, false]); assert.deepEqual(d('dominion', 2027), ['2027-03-12', false, true]);
});
test('tracked scholarships become deadlines', () => {
  const s = kidOf({}, { tracked: { gereagan: { name: 'x', status: 'plan' }, central: { name: 'x', status: 'applied', date: '2027-02-20' }, howard: { name: 'x', status: 'plan' }, sme: { name: 'x', status: 'lost' }, gone: { name: 'Old award', status: 'plan', date: '2027-01-20' } } });
  assert.deepEqual(M.awardDates(s, NOW).map(x => [x.key, x.date, x.done]), [['sch-gereagan', '2027-01-07', false], ['sch-gone', '2027-01-20', false], ['sch-central', '2027-02-20', true]]);
});
test('need-based scholarships can be hidden', () => {
  const s = kidOf({ gpa: 3.9, cit: 'us' }), ids = g => Object.values(g).flat().map(r => r.x.id), all = ids(M.matchAll(s, NOW)), cut = ids(M.matchAll(s, NOW, undefined, false));
  for (const id of ['amazon', 'jrf', 'apia', 'mdaccess', 'gates', 'cooke', 'ronbrown', 'horatio']) { assert.ok(all.includes(id)); assert.ok(!cut.includes(id)); }
  assert.ok(cut.includes('hsf')); assert.equal(all.length - cut.length, 8);
});
test('what’s new has real dates, newest first', async () => { const { CHANGES } = await import('../js/changes.js'), dates = CHANGES.map(([d]) => d);
  assert.deepEqual(dates, [...new Set(dates)].sort().reverse());
  for (const [d, items] of CHANGES) { assert.equal(new Date(d + 'T12:00Z').toISOString().slice(0, 10), d); assert.ok(items.length); for (const [k, t] of items) { assert.ok(['New', 'Improved', 'Fixed', 'Removed'].includes(k)); assert.ok(t); } } });
