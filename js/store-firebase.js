// Everything that talks to Firebase. store-demo.js offers the same functions for preview mode.
import { firebaseConfig } from './config.js';
import { makeCode, cleanCode } from './calc.js';
import { installed, isApple } from './install.js';
const V = 'https://www.gstatic.com/firebasejs/13.5.1/';
const [{ initializeApp }, A, S] = await Promise.all([
  import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-firestore.js')]);

const app = initializeApp(firebaseConfig), auth = A.getAuth(app);
// Keeps a saved copy on the device so dashboards open without a connection.
let db; try { db = S.initializeFirestore(app, { localCache: S.persistentLocalCache({ tabManager: S.persistentMultipleTabManager() }) }); } catch { db = S.getFirestore(app); }
if (firebaseConfig.emulator) { A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); S.connectFirestoreEmulator(db, '127.0.0.1', 8080); }  // local testing only
const { doc, collection, getDoc, getDocs, query, where, writeBatch, setDoc, updateDoc, deleteDoc, arrayUnion, arrayRemove, serverTimestamp } = S;
const me = () => auth.currentUser;
const rows = snap => snap.docs.map(d => ({ ...d.data(), id: d.id }));
const iso = t => t?.toDate ? t.toDate().toISOString() : typeof t === 'string' ? t : '';   // saved times are UTC
const strip = ({ id, colleges, scholarships, ...rest }) => JSON.parse(JSON.stringify(rest));

export const demo = false;
export const onUser = fn => A.onAuthStateChanged(auth, fn);
export const redirectError = () => A.getRedirectResult(auth).then(() => null, e => e);
const sameHost = firebaseConfig.authDomain === location.host;   // full-page sign-in works only from this address
export async function signIn() {
  const g = new A.GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' });
  if (sameHost && isApple() && installed()) return A.signInWithRedirect(auth, g);   // installed iPhone apps handle pop-ups badly
  try { await A.signInWithPopup(auth, g); }
  catch (e) {
    if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) return;
    if (sameHost && ['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code)) return A.signInWithRedirect(auth, g);
    if (e.code === 'auth/popup-blocked') throw new Error('Your browser blocked the Google window. Allow pop-ups for this site and try again.');
    if (e.code === 'auth/unauthorized-domain') throw new Error('This web address is not on the Firebase list of authorized domains yet.');
    throw e;
  }
}
export async function signOut() {   // also removes the saved copy, in case the device is shared
  await A.signOut(auth);
  try { await S.terminate(db); await S.clearIndexedDbPersistence(db); } catch (e) { console.warn(e); }
  location.replace(location.pathname);
}
const offlineOK = (p, fallback) => p.catch(e => { if (e.code === 'unavailable') return fallback; throw e; });

export async function getProfile() {
  const ref = doc(db, 'users', me().uid), d = await getDoc(ref); if (!d.exists()) return null;
  // Google records when this person last signed in. A copy goes on their profile, because administrators cannot read Google's.
  const at = new Date(me().metadata.lastSignInTime || NaN), had = iso(d.data().lastLogin), newer = !isNaN(at) && at.toISOString() > had;
  if (newer) updateDoc(ref, { lastLogin: at }).catch(e => console.warn('Last login was not saved', e));   // never holds up opening the app
  return { ...d.data(), uid: me().uid, lastLogin: newer ? at.toISOString() : had, lastActive: iso(d.data().lastActive) };
}
// Notes that this person is using the app, at most once every 15 minutes. The time comes from Google's clock, in UTC.
let seenAt = 0, seenWho = '';
export function seen() {
  const uid = me()?.uid; if (!uid || (uid === seenWho && Date.now() - seenAt < 15 * 6e4)) return;
  seenAt = Date.now(); seenWho = uid;
  updateDoc(doc(db, 'users', uid), { lastActive: serverTimestamp() }).catch(e => console.warn('Last active was not saved', e));
}
// What a sign-up code is for: 'student' (a family already here) or 'invite' (a new family).
export async function checkCode(raw) {
  const code = cleanCode(raw); if (code.length !== 8) return { error: 'A code has eight letters and numbers.' };
  const [s, i] = await Promise.all(['codes', 'invites'].map(k => getDoc(doc(db, k, code))));
  if (s.exists()) return { code, kind: 'student' };
  if (!i.exists()) return { error: 'That code does not match an invitation or a student. Check it with the person who gave it to you.' };
  if (i.data().left < 1) return { error: 'That invitation has already been used. Ask for a new one.' };
  if (i.data().expires.toMillis() < Date.now()) return { error: 'That invitation has expired. Ask for a new one.' };
  return { code, kind: 'invite' };
}
// Creates the profile and uses up the invitation together. The code is then dropped from the profile.
export async function register(p, { code, kind }) {
  const mine = doc(db, 'users', me().uid), ticket = doc(db, 'invites', code);
  await S.runTransaction(db, async t => {
    const left = kind === 'invite' ? (await t.get(ticket)).data()?.left : 0;
    t.set(mine, { role: p.role, name: p.name, city: p.city, state: p.state, email: me().email, invite: code });
    if (kind === 'invite') t.update(ticket, { left: left - 1 });
  });
  await updateDoc(mine, { invite: S.deleteField() }).catch(e => console.warn(e));
}
export const listInvites = async () => rows(await getDocs(collection(db, 'invites'))).map(i => ({ ...i, expires: i.expires.toDate().toISOString() })).sort((a, b) => b.expires.localeCompare(a.expires));
export async function createInvite({ places, days, note }) {
  const code = makeCode(); await setDoc(doc(db, 'invites', code), { left: places, places, note, expires: new Date(Date.now() + days * 864e5) }); return code;
}
export const deleteInvite = code => deleteDoc(doc(db, 'invites', code));
// Someone who signed in but never registered leaves nothing behind when they log out.
export async function discard() { try { await A.deleteUser(me()); } catch (e) { console.warn(e); } return signOut(); }
export const saveProfile = p => setDoc(doc(db, 'users', me().uid), { role: p.role, name: p.name, city: p.city, state: p.state, email: me().email }, { merge: true });
export async function isAdmin() { try { return (await getDoc(doc(db, 'admins', me().email.toLowerCase()))).exists(); } catch { return false; } }

export async function listStudents() {
  const field = [where('parentUids', 'array-contains', me().uid), where('studentUid', '==', me().uid)];
  const found = new Map();
  for (const snap of await Promise.all(field.map(w => getDocs(query(collection(db, 'students'), w))))) rows(snap).forEach(s => found.set(s.id, s));
  const list = [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
  await Promise.all(list.map(async s => {
    [s.colleges, s.scholarships] = (await Promise.all(['colleges', 'scholarships'].map(k => getDocs(collection(db, 'students', s.id, k))))).map(rows);
  }));
  return list;
}

// Administrators only: every student and account, without the colleges, and one full record at a time.
export async function listRecords() { const [people, students] = await Promise.all(['users', 'students'].map(async k => rows(await getDocs(collection(db, k))))); people.forEach(p => { p.lastLogin = iso(p.lastLogin); p.lastActive = iso(p.lastActive); }); return { people, students }; }
export async function getStudent(id) {
  const d = await getDoc(doc(db, 'students', id)); if (!d.exists()) return null;
  const s = { ...d.data(), id }; [s.colleges, s.scholarships] = (await Promise.all(['colleges', 'scholarships'].map(k => getDocs(collection(db, 'students', id, k))))).map(rows); return s;
}
export const savePerson = (id, p) => updateDoc(doc(db, 'users', id), { name: p.name, city: p.city, state: p.state });
const leave = (s, uid, next) => updateDoc(doc(db, 'students', s.id), { parentUids: arrayRemove(uid), ['parentNames.' + uid]: S.deleteField(), ...(next ? { createdBy: next } : {}) });
// Deletes someone's data for them. Their Google sign-in can be removed only in the Firebase console.
export async function deletePerson(plan, id, linked) {
  for (const { student: s, action, next } of plan(linked, id)) { if (action === 'delete') { const full = await getStudent(s.id); if (full) await deleteStudent(full); } else await leave(s, id, next); }
  await deleteDoc(doc(db, 'users', id));
}
export const signInsPage = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/users`;
const info = s => ({ name: s.name, email: s.email || '', city: s.city, state: s.state, side: s.side, major: s.major || '', gradYear: s.gradYear || '' });
export async function createStudent(s, asStudent) {
  const ref = doc(collection(db, 'students')), code = makeCode(), b = writeBatch(db);
  b.set(ref, { ...info(s), code, parentUids: asStudent ? [] : [me().uid], parentNames: asStudent ? {} : { [me().uid]: s.by }, studentUid: asStudent ? me().uid : null, createdBy: me().uid, created: serverTimestamp() });
  b.set(doc(db, 'codes', code), { studentId: ref.id });
  await b.commit(); return ref.id;
}
export const saveStateAid = (id, done) => updateDoc(doc(db, 'students', id), { aidDone: done });
export const updateStudent = (id, s) => updateDoc(doc(db, 'students', id), info(s));
// Details for matching scholarships, and the scholarships a family tracks. Both are kept on the student, so they are deleted, backed up and protected with it.
export const saveMatch = (id, match) => updateDoc(doc(db, 'students', id), { match });
export const deleteMatch = id => updateDoc(doc(db, 'students', id), { match: S.deleteField() });
export const saveTracked = (id, key, entry) => updateDoc(doc(db, 'students', id), { ['tracked.' + key]: entry });
export const deleteTracked = (id, key) => updateDoc(doc(db, 'students', id), { ['tracked.' + key]: S.deleteField() });

async function studentIdFor(raw) {
  const code = cleanCode(raw), d = code.length === 8 && await getDoc(doc(db, 'codes', code));
  if (!d || !d.exists()) throw new Error('No student has that code. Check it with your family and try again.');
  return { code, id: d.data().studentId };
}
export async function linkByCode(raw, name) {
  const { code, id } = await studentIdFor(raw);
  await updateDoc(doc(db, 'students', id), { parentUids: arrayUnion(me().uid), ['parentNames.' + me().uid]: name, linkCode: code });
  return id;
}
export async function claimByCode(raw) {
  const { code, id } = await studentIdFor(raw);
  try { await updateDoc(doc(db, 'students', id), { studentUid: me().uid, linkCode: code }); }
  catch (e) { throw e.code === 'permission-denied' ? new Error('That student already has a sign-in. Ask your family to check the code.') : e; }
  return id;
}
export const unlinkParent = (id, uid) => updateDoc(doc(db, 'students', id), { parentUids: arrayRemove(uid), ['parentNames.' + uid]: S.deleteField() });
export async function newCode(s) {
  const code = makeCode(), b = writeBatch(db);
  b.update(doc(db, 'students', s.id), { code }); b.set(doc(db, 'codes', code), { studentId: s.id }); b.delete(doc(db, 'codes', s.code));
  await b.commit();
}
// Deletes the signed-in person's account. planLeave in calc.js decides what happens to each student.
export async function deleteAccount(plan) {
  if (!firebaseConfig.emulator) {   // Firebase asks for a recent sign-in. This comes first, so stopping here changes nothing
    try { await A.reauthenticateWithPopup(me(), new A.GoogleAuthProvider()); }
    catch (e) {
      const why = { 'auth/popup-closed-by-user': 'The Google window was closed. Nothing was deleted.', 'auth/cancelled-popup-request': 'The Google window was closed. Nothing was deleted.', 'auth/user-mismatch': `Choose ${me().email} in the Google window. Nothing was deleted.`, 'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again. Nothing was deleted.' }[e.code];
      throw why ? new Error(why) : e;
    }
  }
  const uid = me().uid, email = me().email.toLowerCase();
  for (const { student: s, action, next } of plan(await listStudents(), uid)) {
    if (action === 'delete') await deleteStudent(s);
    else await leave(s, uid, next);
  }
  await deleteDoc(doc(db, 'users', uid));
  if (await isAdmin()) await deleteDoc(doc(db, 'admins', email));
  await A.deleteUser(me());
  try { sessionStorage.setItem('bf-deleted', '1'); } catch { /* only a message */ }
  try { await S.terminate(db); await S.clearIndexedDbPersistence(db); } catch (e) { console.warn(e); }
  location.replace(location.pathname);
}
export async function deleteStudent(s) {
  const b = writeBatch(db);
  s.colleges.forEach(c => b.delete(doc(db, 'students', s.id, 'colleges', c.id)));
  s.scholarships.forEach(c => b.delete(doc(db, 'students', s.id, 'scholarships', c.id)));
  b.delete(doc(db, 'codes', s.code)); b.delete(doc(db, 'students', s.id));
  await b.commit();
}

export async function saveColleges(sid, list) {
  const b = writeBatch(db), ids = list.map(c => {
    const ref = c.id ? doc(db, 'students', sid, 'colleges', c.id) : doc(collection(db, 'students', sid, 'colleges'));
    b.set(ref, strip(c)); return ref.id;
  });
  await b.commit(); return ids;
}
// Reads the newest copy and changes only the given fields, so a family's edits made meanwhile are kept.
export const updateCollege = (sid, cid, change) => S.runTransaction(db, async t => {
  const ref = doc(db, 'students', sid, 'colleges', cid), d = await t.get(ref); if (!d.exists()) return false;
  const patch = change(d.data()); if (!patch) return false;
  t.update(ref, JSON.parse(JSON.stringify(patch))); return true;
});
export async function deleteCollege(s, id) {
  const b = writeBatch(db); b.delete(doc(db, 'students', s.id, 'colleges', id));
  s.scholarships.filter(x => x.collegeId === id).forEach(x => b.delete(doc(db, 'students', s.id, 'scholarships', x.id)));
  await b.commit();
}
export async function saveScholarship(sid, x) {
  const ref = x.id ? doc(db, 'students', sid, 'scholarships', x.id) : doc(collection(db, 'students', sid, 'scholarships'));
  await setDoc(ref, strip(x));
}
export const deleteScholarship = (sid, id) => deleteDoc(doc(db, 'students', sid, 'scholarships', id));

export const getSettings = () => offlineOK(getDoc(doc(db, 'config', 'app')).then(d => d.exists() ? d.data() : {}), {});
export const saveSettings = s => setDoc(doc(db, 'config', 'app'), s, { merge: true });
export const getRanks = () => offlineOK(getDoc(doc(db, 'config', 'ranks')).then(d => d.exists() ? JSON.parse(d.data().json) : null), null);
export const saveRanks = r => r ? setDoc(doc(db, 'config', 'ranks'), { json: JSON.stringify(r), updated: serverTimestamp() }) : deleteDoc(doc(db, 'config', 'ranks'));
export const listAdmins = async () => (await getDocs(collection(db, 'admins'))).docs.map(d => d.id);
export const addAdmin = email => setDoc(doc(db, 'admins', email.trim().toLowerCase()), { addedBy: me().email });
export const removeAdmin = email => deleteDoc(doc(db, 'admins', email));

const plainDates = o => JSON.parse(JSON.stringify(o, (k, v) => v && v.seconds !== undefined && v.nanoseconds !== undefined ? new Date(v.seconds * 1000).toISOString() : v));
export async function exportAll() {
  const [users, students] = await Promise.all(['users', 'students'].map(async k => rows(await getDocs(collection(db, k)))));
  await Promise.all(students.map(async s => { for (const k of ['colleges', 'scholarships']) s[k] = rows(await getDocs(collection(db, 'students', s.id, k))); }));
  return plainDates({ app: 'BoundFor', version: 1, exported: new Date().toISOString(), settings: await getSettings(), ranks: await getRanks(), users, students });
}
export async function importAll(data) {
  const ops = [];
  if (data.settings) ops.push([doc(db, 'config', 'app'), data.settings]);
  for (const u of data.users || []) ops.push([doc(db, 'users', u.id), { ...strip(u), ...Object.fromEntries(['lastLogin', 'lastActive'].filter(k => u[k]).map(k => [k, new Date(u[k])])) }]);
  for (const s of data.students) {
    ops.push([doc(db, 'students', s.id), strip(s)], [doc(db, 'codes', s.code), { studentId: s.id }]);
    for (const k of ['colleges', 'scholarships']) for (const x of s[k] || []) ops.push([doc(db, 'students', s.id, k, x.id), strip(x)]);
  }
  for (let i = 0; i < ops.length; i += 400) { const b = writeBatch(db); ops.slice(i, i + 400).forEach(([r, d]) => b.set(r, d)); await b.commit(); }
  if (data.ranks) await saveRanks(data.ranks);
}
