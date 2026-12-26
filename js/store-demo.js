// Preview mode: sample family held in memory. Same functions as store-firebase.js.
import { makeCode, cleanCode } from './calc.js';
const id = () => Math.random().toString(36).slice(2, 12);
const clone = x => JSON.parse(JSON.stringify(x));
const costs = (tuition, room, books, other) => ({ tuition, housing: room, dining: 0, books, other });
const col = (cid, schoolId, name, city, state, status, dateApplied, dateOffered, isPublic, c, academicScore, extra = {}) => ({
  id: cid, schoolId, name, city, state, status, dateApplied, dateOffered, isPublic, combined: true, costs: c, academicScore, ...extra });
const award = (name, source, type, years, collegeId = '') => ({ id: id(), name, source, type, years, collegeId });

const db = {
  users: {}, admins: ['sample@boundfor.app'], settings: { growth: 3, year: '2027-28' }, ranks: null,
  students: [
    { id: 'maya', name: 'Maya Ellis', email: 'maya@example.com', city: 'Columbia', state: 'MD', side: 'w', gradYear: '2027', code: 'MAYA7K3Q', parentUids: ['p1', 'p2'], parentNames: { p1: 'Sam Ellis', p2: 'Robin Ellis' }, studentUid: 's1',
      colleges: [
        col('c1', 163286, 'University of Maryland, College Park', 'College Park', 'MD', 'offered', '2026-10-28', '2026-12-11', true, costs(11900, 15800, 1250, 3200), 86),
        col('c2', 217882, 'Clemson University', 'Clemson', 'SC', 'offered', '2026-10-12', '2026-12-04', true, costs(40100, 14600, 1400, 4100), 82),
        col('c3', 198419, 'Duke University', 'Durham', 'NC', 'applied', '2026-11-30', '', false, costs(73900, 20100, 1000, 3300), 96, { usNews: 8, usNewsList: 'national universities', usNewsSource: 'U.S. News 2027' }),
        col('c4', 164076, 'Towson University', 'Towson', 'MD', 'offered', '2026-10-05', '2026-11-20', true, costs(12100, 15300, 1200, 3400), 64),
        col('c5', 211291, 'Bucknell University', 'Lewisburg', 'PA', 'applied', '2026-11-14', '', false, costs(69800, 17700, 900, 2300), 84)],
      scholarships: [award('Presidential Scholarship', 'school', 'merit', [5000, 5000, 5000, 5000], 'c1'), award('Track and field award', 'school', 'athletic', [18000, 18000, 20000, 20000], 'c2'),
        award('Palmetto merit award', 'school', 'merit', [7500, 7500, 7500, 7500], 'c2'), award('Honors College grant', 'school', 'merit', [8000, 8000, 8000, 8000], 'c4'), award('Soccer award', 'school', 'athletic', [6000, 6000, 6000, 6000], 'c4'),
        award('Community Foundation Scholars', 'external', 'merit', [2500, 2500, 2500, 2500]), award('Regional Track Club award', 'external', 'athletic', [1500, 0, 0, 0])] },
    { id: 'jordan', name: 'Jordan Ellis', email: 'jordan@example.com', city: 'Columbia', state: 'MD', side: 'm', gradYear: '2027', code: 'JRDN4W8P', parentUids: ['p1'], parentNames: { p1: 'Sam Ellis' }, studentUid: null,
      colleges: [
        col('c6', 199193, 'North Carolina State University at Raleigh', 'Raleigh', 'NC', 'accepted', '2026-10-15', '2026-12-09', true, costs(33700, 14300, 1100, 3600), 82, { usNews: 73, usNewsList: 'national universities', usNewsSource: 'U.S. News 2027' }),
        col('c7', 232186, 'George Mason University', 'Fairfax', 'VA', 'offered', '2026-10-20', '2026-12-01', true, costs(39600, 14900, 1300, 4300), 67)],
      scholarships: [award('Goodnight merit award', 'school', 'merit', [12000, 12000, 12000, 12000], 'c6'), award('Soccer award', 'school', 'athletic', [9000, 9000, 9000, 9000], 'c7'), award('Rotary youth scholarship', 'external', 'merit', [2000, 0, 0, 0])] }]
};
let user = null, tell = () => {};
export const demo = true;
export const onUser = fn => { tell = fn; fn(user); };
export async function signIn(as = 'parent') {
  const p = as === 'parent';
  user = { uid: p ? 'p1' : as === 'student' ? 's1' : 'n' + id(), email: 'sample@boundfor.app', displayName: p ? 'Sam Ellis' : as === 'student' ? 'Maya Ellis' : 'New Person' };
  if (as !== 'new') db.users[user.uid] ??= { role: as, name: user.displayName, city: 'Columbia', state: 'MD', email: user.email };
  tell(user);
}
export const signOut = async () => { user = null; tell(null); };
export const getProfile = async () => db.users[user.uid] ? { ...db.users[user.uid], uid: user.uid } : null;
export const saveProfile = async p => { db.users[user.uid] = { ...p, email: user.email }; };
export const isAdmin = async () => db.admins.includes(user.email);
export const listStudents = async () => clone(db.students.filter(s => s.parentUids.includes(user.uid) || s.studentUid === user.uid)).sort((a, b) => a.name.localeCompare(b.name));
const get = sid => db.students.find(s => s.id === sid);
const pick = s => ({ name: s.name, email: s.email || '', city: s.city, state: s.state, side: s.side, gradYear: s.gradYear || '' });
export async function createStudent(s, asStudent) {
  const n = { id: id(), ...pick(s), code: makeCode(), parentUids: asStudent ? [] : [user.uid], parentNames: asStudent ? {} : { [user.uid]: s.by }, studentUid: asStudent ? user.uid : null, colleges: [], scholarships: [] };
  db.students.push(n); return n.id;
}
export const updateStudent = async (sid, s) => { Object.assign(get(sid), pick(s)); };
const byCode = raw => { const s = db.students.find(s => s.code === cleanCode(raw)); if (!s) throw new Error('No student has that code. Check it with your family and try again.'); return s; };
export async function linkByCode(raw, name) { const s = byCode(raw); if (!s.parentUids.includes(user.uid)) s.parentUids.push(user.uid); s.parentNames[user.uid] = name; return s.id; }
export async function claimByCode(raw) { const s = byCode(raw); if (s.studentUid) throw new Error('That student already has a sign-in. Ask your family to check the code.'); s.studentUid = user.uid; return s.id; }
export const unlinkParent = async (sid, uid) => { const s = get(sid); s.parentUids = s.parentUids.filter(u => u !== uid); delete s.parentNames[uid]; };
export const newCode = async s => { get(s.id).code = makeCode(); };
export const deleteStudent = async s => { db.students = db.students.filter(x => x.id !== s.id); };
const put = (list, x) => { x = clone(x); if (!x.id) x.id = id(); const i = list.findIndex(y => y.id === x.id); i < 0 ? list.push(x) : list[i] = x; return x.id; };
export const saveColleges = async (sid, l) => l.map(c => put(get(sid).colleges, c));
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
