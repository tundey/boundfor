// Preview mode: sample family held in memory. Same functions as store-firebase.js.
import { makeCode, cleanCode } from './calc.js';
const id = () => Math.random().toString(36).slice(2, 12);
const clone = x => JSON.parse(JSON.stringify(x));
const costs = (tuition, room, books, other) => ({ tuition, housing: room, dining: 0, books, other });
const col = (cid, schoolId, name, city, state, status, dateApplied, dateOffered, isPublic, c, academicScore, extra = {}) => ({
  id: cid, schoolId, name, city, state, status, dateApplied, dateOffered, isPublic, combined: true, costs: c, academicScore, ...extra });
const award = (name, source, type, years, collegeId = '') => ({ id: id(), name, source, type, years, collegeId });

// Aid from an award letter: grants lower the price, while loans and work-study are only listed. These are the federal loan limits by year.
const aid = (kind, name, years) => ({ id: id(), kind, name, years }), flat = n => [n, n, n, n];
const loan = () => aid('loan', 'Federal student loan', [5500, 6500, 7500, 7500]), work = n => aid('work', 'Federal work-study', flat(n)), grant = (name, n) => aid('grant', name, flat(n));
const pell = () => grant('Federal Pell Grant', 3200);   // part of the $7,395 maximum for 2026-27, the same at every college

const db = {
  users: { p1: { role: 'parent', name: 'Sam Ellis', city: 'Columbia', state: 'MD', email: 'sample@boundfor.app' }, p2: { role: 'parent', name: 'Robin Ellis', city: 'Columbia', state: 'MD', email: 'robin@example.com' },
    s1: { role: 'student', name: 'Maya Ellis', city: 'Columbia', state: 'MD', email: 'maya@example.com' }, s3: { role: 'student', name: 'Jackson Ellis', city: 'Columbia', state: 'MD', email: 'jackson@example.com' },
    p9: { role: 'parent', name: 'Chris Lee', city: 'Bowie', state: 'MD', email: 'chris.lee@example.com' }, a1: { role: 'admin', name: 'Casey Morgan', city: '', state: '', email: 'casey@example.com' } },
  admins: ['sample@boundfor.app', 'casey@example.com'], settings: { growth: 3, year: '2027-28', lastBackup: new Date(Date.now() - 34 * 864e5).toLocaleDateString('en-CA') }, ranks: null,
  students: [
    { id: 'maya', name: 'Maya Ellis', email: 'maya@example.com', city: 'Columbia', state: 'MD', side: 'w', major: '5138', gradYear: '2027', code: 'MAYA7K3Q', parentUids: ['p1', 'p2'], parentNames: { p1: 'Sam Ellis', p2: 'Robin Ellis' }, studentUid: 's1', createdBy: 'p1',
      // Jordan has no scholarship details, so the first-time notice can be seen there.
      match: { gpa: 3.7, gpaW: 4.2, sat: 1280, act: '', acts: ['service', 'lead', 'sport'], eth: [], cit: 'us', agreed: { by: 'Sam Ellis', on: '2026-12-28' } },
      tracked: { gereagan: { name: 'GE-Reagan Foundation Scholarship', status: 'plan' }, mdsenate: { name: 'Maryland Senatorial Scholarship', status: 'plan' } },
      colleges: [
        col('c1', 163286, 'University of Maryland, College Park', 'College Park', 'MD', 'offered', '2026-10-28', '2026-12-11', true, costs(11900, 15800, 1250, 3200), 86, { netPrice: [9800, 11200, 15600, 21900, 28400], aid: [pell(), grant('College grant', 4000), grant('State grant', 2000), loan(), work(2000)], programs: [{ c: '5122', t: 'Public Health', n: 310, p: 56000, y: 4, d: 17500 }, { c: '5100', t: 'Health Sciences', n: 120, p: 54000, y: 4, d: 18000 }] }),
        col('c2', 217882, 'Clemson University', 'Clemson', 'SC', 'offered', '2026-10-12', '2026-12-04', true, costs(40100, 14600, 1400, 4100), 82, { contacts: [{ id: 'k1', name: 'Alex Morgan-Reed', area: 'Track and field', title: 'Sprints coach', email: 'coach@example.com', phone: '(555) 010-0142', last: '2026-12-08', note: 'Asked for indoor times after the January meet.' }, { id: 'k2', name: 'Jamie Cole', area: 'Admissions', title: 'Admissions counselor', email: 'admissions@example.com', phone: '', last: '', note: '' }], netPrice: [15300, 16900, 20100, 24200, 26800], aid: [pell(), loan()], dates: { own: [{ id: 'h', name: 'Housing application', date: '2027-02-15', done: false }] }, programs: [{ c: '5138', t: 'Nursing', n: 190, p: 78000, y: 4, d: 21000 }] }),
        col('c3', 198419, 'Duke University', 'Durham', 'NC', 'planning', '', '', false, costs(73900, 20100, 1000, 3300), 96, { usNews: 8, usNewsList: 'national universities', usNewsSource: 'U.S. News 2027' }),
        col('c4', 164076, 'Towson University', 'Towson', 'MD', 'offered', '2026-10-05', '2026-11-20', true, costs(12100, 15300, 1200, 3400), 64, { aid: [pell(), grant('College grant', 2500), loan(), work(1800)], netPrice: [12400, 13800, 17500, 22600, 25900], programs: [{ c: '5138', t: 'Nursing', n: 240, p: 81000, y: 4, d: 20500 }] }),
        col('c5', 211291, 'Bucknell University', 'Lewisburg', 'PA', 'applied', '2026-11-14', '', false, costs(69800, 17700, 900, 2300), 84, { programs: [{ c: '2601', t: 'Biology', n: 60, p: null, y: 4, d: null }] })],
      scholarships: [award('Presidential Scholarship', 'school', 'merit', [5000, 5000, 5000, 5000], 'c1'), award('Track and field award', 'school', 'athletic', [18000, 18000, 20000, 20000], 'c2'),
        award('Palmetto merit award', 'school', 'merit', [7500, 7500, 7500, 7500], 'c2'), award('Honors College scholarship', 'school', 'merit', [8000, 8000, 8000, 8000], 'c4'), award('Soccer award', 'school', 'athletic', [6000, 6000, 6000, 6000], 'c4'),
        award('Community Foundation Scholars', 'external', 'merit', [2500, 2500, 2500, 2500]), award('Regional Track Club award', 'external', 'athletic', [1500, 0, 0, 0]), award('Future Nurses scholarship', 'external', 'merit', [1000, 1000, 1000, 1000])] },
    { id: 'jordan', name: 'Jordan Ellis', email: 'jordan@example.com', city: 'Columbia', state: 'MD', side: 'm', major: '1107', gradYear: '2027', code: 'JRDN4W8P', parentUids: ['p1', 'p2'], parentNames: { p1: 'Sam Ellis', p2: 'Robin Ellis' }, studentUid: null, createdBy: 'p2',
      colleges: [
        col('c6', 199193, 'North Carolina State University at Raleigh', 'Raleigh', 'NC', 'accepted', '2026-10-15', '2026-12-09', true, costs(33700, 14300, 1100, 3600), 82, { aid: [pell(), grant('College grant', 3500), loan(), work(2200)], dates: { own: [{ id: 'j1', name: 'Housing application', date: '2027-02-15', done: false }] }, programs: [{ c: '1107', t: 'Computer Science', n: 420, p: 104000, y: 4, d: 19500 }],  usNews: 73, usNewsList: 'national universities', usNewsSource: 'U.S. News 2027' }),
        col('c7', 232186, 'George Mason University', 'Fairfax', 'VA', 'offered', '2026-10-20', '2026-12-01', true, costs(39600, 14900, 1300, 4300), 67, { aid: [pell(), grant('College grant', 2500), loan()], programs: [{ c: '1107', t: 'Computer Science', n: 510, p: 96000, y: 4, d: 20000 }] })],
      scholarships: [award('Goodnight merit award', 'school', 'merit', [12000, 12000, 12000, 12000], 'c6'), award('Track and field award', 'school', 'athletic', [8000, 8000, 10000, 10000], 'c6'),
        award('Soccer award', 'school', 'athletic', [9000, 9000, 9000, 9000], 'c7'), award('Dean’s merit award', 'school', 'merit', [7000, 7000, 7000, 7000], 'c7'),
        award('Rotary youth scholarship', 'external', 'merit', [2000, 0, 0, 0]), award('Young Coders scholarship', 'external', 'merit', [1500, 1500, 0, 0]), award('County soccer league award', 'external', 'athletic', [1000, 0, 0, 0])] },
    // Jackson has finished everything, so the dashboard shows its final state.
    { id: 'jackson', name: 'Jackson Ellis', email: 'jackson@example.com', city: 'Columbia', state: 'MD', side: 'm', major: '2601', gradYear: '2027', code: 'JACK5T9N', parentUids: ['p1', 'p2'], parentNames: { p1: 'Sam Ellis', p2: 'Robin Ellis' }, studentUid: 's3', createdBy: 'p1', aidDone: true,
      colleges: [
        col('c8', 163268, 'University of Maryland, Baltimore County', 'Baltimore', 'MD', 'accepted', '2026-10-24', '2026-12-02', true, costs(13200, 14700, 1200, 3300), 74, { steps: { moveIn: '2027-08-25', done: { deposit: true, awards: true, housing: true, orientation: true, health: true, transcript: true, scores: true, ncaa: true }, dates: { deposit: '2026-12-15', housing: '2026-12-18' }, skip: {}, own: [] },
          aid: [pell(), grant('College grant', 3000), grant('State grant', 2000), loan(), work(2000)], contacts: [{ id: 'k3', name: 'Taylor Brooks', area: 'Admissions', title: 'Admissions counselor', email: 'admissions@example.com', phone: '', last: '2026-12-15', note: 'Confirmed the deposit arrived.' }, { id: 'k4', name: 'Morgan Lee', area: 'Other', title: 'Housing office', email: 'housing@example.com', phone: '(555) 010-0177', last: '', note: '' }], programs: [{ c: '2601', t: 'Biology', n: 330, p: 52000, y: 4, d: 19000 }] }),
        col('c9', 163851, 'Salisbury University', 'Salisbury', 'MD', 'declined', '2026-10-24', '2026-12-05', true, costs(10800, 13900, 1200, 3300), 60, { aid: [pell(), grant('State grant', 2000), loan()] })],
      scholarships: [award('Merit scholarship', 'school', 'merit', [6000, 6000, 6000, 6000], 'c8'), award('Track and field award', 'school', 'athletic', [4000, 4000, 5000, 5000], 'c8'), award('Dean’s scholarship', 'school', 'merit', [4000, 4000, 4000, 4000], 'c9'),
        award('Library volunteer award', 'external', 'merit', [1000, 0, 0, 0]), award('Credit union scholarship', 'external', 'merit', [1500, 1500, 1500, 1500]), award('High school booster club award', 'external', 'athletic', [500, 0, 0, 0])] },
    // A second family, which only administrators can open.
    { id: 'dana', name: 'Dana Lee', email: '', city: 'Bowie', state: 'MD', side: 'w', major: 'undecided', gradYear: '2028', code: 'DANA3H6W', parentUids: ['p9'], parentNames: { p9: 'Chris Lee' }, studentUid: null, createdBy: 'p9',
      colleges: [col('c10', 164076, 'Towson University', 'Towson', 'MD', 'planning', '', '', true, costs(12100, 15300, 1200, 3400), 64)], scholarships: [] }]
};
const SAMPLE = clone(db.students);
for (const [u, hours] of [['p1', 20], ['p2', 75], ['s1', 6], ['s3', 200], ['p9', 410], ['a1', 30]]) if (db.users[u]) Object.assign(db.users[u], { lastLogin: new Date(Date.now() - hours * 36e5).toISOString(), lastActive: new Date(Date.now() - hours * 9e5).toISOString() });
export function seen() { if (user && db.users[user.uid]) db.users[user.uid].lastActive = new Date().toISOString(); }
const PEOPLE = { parent: ['p1', 'Sam Ellis'], maya: ['s1', 'Maya Ellis'], jordan: ['s2', 'Jordan Ellis'], jackson: ['s3', 'Jackson Ellis'], admin: ['a1', 'Casey Morgan'] };
const gone = new Set();   // people who deleted their account
let user = null, tell = () => {};
export const demo = true;
export const onUser = fn => { tell = fn; fn(user); };
export async function signIn(as = 'parent') {
  if (as === 'student') as = 'maya';
  if (as === 'avery') as = 'jackson';
  const [uid, displayName] = PEOPLE[as] || ['n' + id(), 'New Person'];
  user = { uid, email: uid[0] === 's' ? as + '@example.com' : uid === 'p1' ? 'sample@boundfor.app' : uid === 'a1' ? 'casey@example.com' : 'you@example.com', displayName };
  // Someone who deleted their account comes back when they are previewed again.
  if (PEOPLE[as] && !db.users[uid]) for (const o of SAMPLE) { const now = db.students.find(s => s.id === o.id);
    if (as === o.id && !now) db.students.push(clone(o));
    else if (as === 'parent' && now && o.parentUids.includes(uid) && gone.has(uid) && !now.parentUids.includes(uid)) { now.parentUids.unshift(uid); now.parentNames[uid] = displayName; } }
  gone.delete(uid);
  const s = db.students.find(s => s.id === as); if (s) s.studentUid = uid;   // Jordan has no sign-in until someone previews as him, so his code can be tried on the sign-up form
  if (as !== 'new') db.users[user.uid] ??= { role: as === 'parent' || as === 'admin' ? as : 'student', name: user.displayName, city: as === 'admin' ? '' : 'Columbia', state: as === 'admin' ? '' : 'MD', email: user.email };
  if (db.users[uid]) db.users[uid].lastLogin = new Date().toISOString();
  if (as === 'admin' && !db.admins.includes(user.email)) db.admins.push(user.email);
  tell(user);
}
export const signOut = async () => { user = null; tell(null); };
export const getProfile = async () => db.users[user.uid] ? { ...db.users[user.uid], uid: user.uid } : null;
export const sampleInvite = 'TRYAPP27';
const invites = [{ id: sampleInvite, left: 10, places: 10, note: 'For trying the preview', expires: new Date(Date.now() + 30 * 864e5).toISOString() }];
export async function checkCode(raw) {
  const code = cleanCode(raw); if (code.length !== 8) return { error: 'A code has eight letters and numbers.' };
  if (db.students.some(s => s.code === code)) return { code, kind: 'student' };
  const i = invites.find(i => i.id === code);
  return !i ? { error: 'That code does not match an invitation or a student. Check it with the person who gave it to you.' } : i.left < 1 ? { error: 'That invitation has already been used. Ask for a new one.' } : { code, kind: 'invite' };
}
export async function register(p, { code, kind }) { await saveProfile(p); if (kind === 'invite') invites.find(i => i.id === code).left--; }
export const listInvites = async () => clone(invites).sort((a, b) => b.expires.localeCompare(a.expires));
export async function createInvite({ places, days, note }) { const code = makeCode(); invites.push({ id: code, left: places, places, note, expires: new Date(Date.now() + days * 864e5).toISOString() }); return code; }
export const deleteInvite = async code => { invites.splice(invites.findIndex(i => i.id === code), 1); };
export const discard = () => signOut();
export const saveProfile = async p => { db.users[user.uid] = { ...p, email: user.email, lastLogin: p.lastLogin || new Date().toISOString() }; };
export const isAdmin = async () => db.admins.includes(user.email);
export const listStudents = async () => clone(db.students.filter(s => s.parentUids.includes(user.uid) || s.studentUid === user.uid)).sort((a, b) => a.name.localeCompare(b.name));
export const listRecords = async () => clone({ people: Object.entries(db.users).map(([id, u]) => ({ id, ...u })), students: db.students });
export const getStudent = async sid => { const s = db.students.find(s => s.id === sid); return s ? clone(s) : null; };
export const savePerson = async (uid, p) => { Object.assign(db.users[uid], { name: p.name, city: p.city, state: p.state }); };
export async function deletePerson(plan, uid, linked) {
  for (const { student: s, action, next } of plan(linked, uid)) { if (action === 'delete') await deleteStudent(s); else { await unlinkParent(s.id, uid); if (next) get(s.id).createdBy = next; } }
  delete db.users[uid]; gone.add(uid);
}
export const signInsPage = 'https://console.firebase.google.com/';
const get = sid => db.students.find(s => s.id === sid);
const pick = s => ({ name: s.name, email: s.email || '', city: s.city, state: s.state, side: s.side, major: s.major || '', gradYear: s.gradYear || '' });
export async function createStudent(s, asStudent) {
  const n = { id: id(), ...pick(s), code: makeCode(), parentUids: asStudent ? [] : [user.uid], parentNames: asStudent ? {} : { [user.uid]: s.by }, studentUid: asStudent ? user.uid : null, createdBy: user.uid, colleges: [], scholarships: [] };
  db.students.push(n); return n.id;
}
export const saveStateAid = async (sid, done) => { get(sid).aidDone = done; };
export const updateStudent = async (sid, s) => { Object.assign(get(sid), pick(s)); };
export const saveMatch = async (sid, m) => { get(sid).match = clone(m); };
export const deleteMatch = async sid => { delete get(sid).match; };
export const saveTracked = async (sid, key, x) => { (get(sid).tracked ??= {})[key] = clone(x); };
export const deleteTracked = async (sid, key) => { delete get(sid).tracked?.[key]; };
const byCode = raw => { const s = db.students.find(s => s.code === cleanCode(raw)); if (!s) throw new Error('No student has that code. Check it with your family and try again.'); return s; };
export async function linkByCode(raw, name) { const s = byCode(raw); if (!s.parentUids.includes(user.uid)) s.parentUids.push(user.uid); s.parentNames[user.uid] = name; return s.id; }
export async function claimByCode(raw) { const s = byCode(raw); if (s.studentUid) throw new Error('That student already has a sign-in. Ask your family to check the code.'); s.studentUid = user.uid; return s.id; }
export const unlinkParent = async (sid, uid) => { const s = get(sid); s.parentUids = s.parentUids.filter(u => u !== uid); delete s.parentNames[uid]; };
export const newCode = async s => { get(s.id).code = makeCode(); };
export async function deleteAccount(plan) {
  for (const { student: s, action, next } of plan(await listStudents(), user.uid)) {
    if (action === 'delete') await deleteStudent(s); else { await unlinkParent(s.id, user.uid); if (next) get(s.id).createdBy = next; } }
  delete db.users[user.uid]; gone.add(user.uid); await signOut();
}
export const deleteStudent = async s => { db.students = db.students.filter(x => x.id !== s.id); };
const put = (list, x) => { x = clone(x); if (!x.id) x.id = id(); const i = list.findIndex(y => y.id === x.id); i < 0 ? list.push(x) : list[i] = x; return x.id; };
export const saveColleges = async (sid, l) => l.map(c => put(get(sid).colleges, c));
export const updateCollege = async (sid, cid, change) => { const c = get(sid).colleges.find(x => x.id === cid), p = change(c); if (p) Object.assign(c, p); return !!p; };
export const deleteCollege = async (s, cid) => { const x = get(s.id); x.colleges = x.colleges.filter(c => c.id !== cid); x.scholarships = x.scholarships.filter(a => a.collegeId !== cid); };
export const saveScholarship = async (sid, x) => { put(get(sid).scholarships, x); };
export const deleteScholarship = async (sid, aid) => { const s = get(sid); s.scholarships = s.scholarships.filter(a => a.id !== aid); };
export const getSettings = async () => ({ ...db.settings });
export const saveSettings = async s => { Object.assign(db.settings, s); };
export const getRanks = async () => db.ranks;
export const saveRanks = async r => { db.ranks = r; };
export const listAdmins = async () => [...db.admins];
export const addAdmin = async e => { e = e.trim().toLowerCase(); if (!db.admins.includes(e)) db.admins.push(e); };
export const removeAdmin = async e => { db.admins = db.admins.filter(x => x !== e); };
export const exportAll = async () => clone({ app: 'BoundFor', version: 1, exported: new Date().toISOString(), settings: db.settings, ranks: db.ranks, users: Object.entries(db.users).map(([k, u]) => ({ id: k, ...u })), students: db.students });
export const importAll = async d => { for (const s of d.students) { const i = db.students.findIndex(x => x.id === s.id); i < 0 ? db.students.push(clone(s)) : db.students[i] = clone(s); } if (d.settings) Object.assign(db.settings, d.settings); if (d.ranks) db.ranks = d.ranks; };
