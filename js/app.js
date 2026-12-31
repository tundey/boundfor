import { firebaseConfig } from './config.js';
import * as K from './calc.js';
import * as L from './lookup.js';
import { majorName, hasMajor } from './majors.js';
import { majorField } from './combo.js';
import { workbook } from './xlsx.js';
import { lock, unlock, isLocked } from './lock.js';
import * as I from './install.js';
import * as Fund from './scholarships.js';
import { CHANGES as LOG } from './changes.js';
const FIRST_YEAR = 2026, OWNER = 'Tundey Akinsanya', year = new Date().getFullYear();
document.getElementById('foot').innerHTML = `BoundFor © ${year > FIRST_YEAR ? FIRST_YEAR + '–' + year : FIRST_YEAR} <a href="mailto:tundey@gmail.com">${OWNER}</a> <a class="pv" id="news" href="#whats-new" hidden>What’s new</a> <a class="pv" href="#privacy">Privacy</a>`;
if (firebaseConfig) I.startWorker();
// ?preview=parent, maya, jordan or jackson opens the live site with a sample family. No account, nothing saved. The older ?preview=student still opens Maya, and ?preview=avery opens Jackson.
const look = firebaseConfig && ['parent', 'maya', 'jordan', 'jackson', 'student', 'avery'].find(r => r === new URLSearchParams(location.search).get('preview'));
const source = await (firebaseConfig && !look ? import('./store-firebase.js') : import('./store-demo.js')).catch(e => {
  document.getElementById('page').innerHTML = '<p class="loading">BoundFor could not reach Firebase. Check your connection and reload the page.</p>'; throw e; });
// Changes need a connection. Without this check a save would wait silently until one returned.
const CHANGES = /^(save|create|update|delete|link|claim|unlink|newCode|add|remove|import)/;
const store = Object.fromEntries(Object.entries(source).map(([k, f]) => [k, source.demo || !CHANGES.test(k) ? f : async (...a) => {
  if (!navigator.onLine) throw new Error('You are offline. Reconnect to save this.');
  if (k === 'importAll') return f(...a);
  let t; const slow = new Promise((_, no) => t = setTimeout(() => no(new Error('Your connection is slow. This will finish saving once it recovers.')), 15000));
  try { return await Promise.race([f(...a), slow]); } finally { clearTimeout(t); }
}]));

const $ = (s, r = document) => r.querySelector(s), page = $('#page'), nav = $('#nav');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const stamp = t => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });   // a moment, in the reader's time zone
const day = d => d ? new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
// Times are saved in UTC. The browser shows them in the timezone of whoever is looking.
const moment = t => t ? new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) : '';
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const place = x => [x.city, x.state].filter(Boolean).join(', ');
const first = s => s.name.split(' ')[0];
// The 2-letter code is what gets saved. It matches College Scorecard and decides in-state tuition.
const STATES = 'AL Alabama|AK Alaska|AS American Samoa|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FM Federated States of Micronesia|FL Florida|GA Georgia|GU Guam|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MH Marshall Islands|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|MP Northern Mariana Islands|OH Ohio|OK Oklahoma|OR Oregon|PW Palau|PA Pennsylvania|PR Puerto Rico|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|VI U.S. Virgin Islands|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming'.split('|').map(x => [x.slice(0, 2), x.slice(3)]);

let user, me, admin = false, students = [], settings = {}, compare = {};
const growth = () => Number(settings.growth ?? 3);
const own = () => students.find(s => s.studentUid === user.uid);
// visiting marks a record an administrator opened from Records. It is not one of their own students.
const visiting = () => students.find(s => s.visiting), adminOnly = () => me?.role === 'admin';
const isStudent = () => me.role === 'student' && !visiting();
async function loadStudents() {
  const list = await store.listStudents(), v = visiting(); if (!v || list.some(s => s.id === v.id)) return list;
  const now = await store.getStudent(v.id); return now ? [...list, { ...now, visiting: true }] : list;
}

/* ---------- small shared pieces ---------- */
let toastTimer;
function toast(t) { $('#toast').textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').textContent = '', 3800); }
function problem(e) {
  if (e?.code === 'permission-denied') return 'You do not have access to do that.';
  if (e?.code === 'unavailable') return 'You seem to be offline. Nothing was saved.';
  return e?.message || 'Something went wrong. Nothing was saved.';
}
const starPath = (x, y, r) => { const a = r * .18; return `M${x} ${y - r}Q${x + a} ${y - a} ${x + r} ${y}Q${x + a} ${y + a} ${x} ${y + r}Q${x - a} ${y + a} ${x - r} ${y}Q${x - a} ${y - a} ${x} ${y - r}Z`; };
// One stop on the path for each college: filled for an offer, ring while waiting.
function pathArt(list = []) {
  const P = t => { const u = 1 - t, b = (a, c, d, e) => u * u * u * a + 3 * u * u * t * c + 3 * u * t * t * d + t * t * t * e; return [b(20, 190, 300, 478), b(262, 226, 150, 52)]; };
  const n = Math.min(list.length, 8);
  return `<svg class="path" viewBox="0 0 560 240" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path class="draw" pathLength="1" d="M20 262C190 226 300 150 478 52" fill="none" stroke="#ff6b4a" stroke-width="16"/>
  ${list.slice(0, n).map((c, i) => { const [x, y] = P(.2 + .66 * (n === 1 ? .5 : i / (n - 1))); return `<circle cx="${x}" cy="${y}" r="10" fill="${K.hasOffer(c) ? '#fff' : '#262650'}" stroke="#fff" stroke-width="4"/>`; }).join('')}
  <path d="${starPath(500, 40, 32)}" fill="#ff6b4a"/></svg>`;
}
const chip = c => `<span class="st ${esc(c.status)}">${esc(K.STATUS[c.status] || c.status)}</span>`;
const bar = b => { const top = Math.max(b.cost, b.awards) || 1; const w = (k, v) => v ? `<i class="${k}" style="width:${100 * v / top}%"></i>` : '';
  return `<div class="bar" role="img" aria-label="${money(b.awards)} of ${money(b.cost)} covered">${w('merit', b.merit)}${w('athletic', b.athletic)}${w('grant', b.grants)}${w('external', b.external)}${w('rest', b.left)}</div>`; };
const KEY = `<p class="key"><span><i class="merit"></i>School merit</span><span><i class="athletic"></i>School athletic</span><span><i class="grant"></i>Grants</span><span><i class="external"></i>External</span><span><i class="rest"></i>Left to pay</span></p>`;
const stateOptions = v => '<option value="">Choose</option>' + STATES.map(([code, name]) => opt(code, name, v)).join('');
const opt = (v, t, now) => `<option value="${v}"${v === now ? ' selected' : ''}>${t}</option>`;

// Opens a form in a dialog. onSave gets the form's values; anything it throws is shown in place.
function form({ title, body, save = 'Save', onSave, danger, onDanger, ready }) {
  const d = document.createElement('dialog');
  d.innerHTML = `<form novalidate><h2>${esc(title)}</h2>${body}<p class="err" role="alert"></p><div class="actions">${danger ? `<button type="button" class="danger">${esc(danger)}</button>` : ''}<button type="button" class="cancel">Cancel</button>${save ? `<button class="go">${esc(save)}</button>` : ''}</div></form>`;
  document.body.append(d); d.showModal();
  const f = $('form', d), err = $('.err', d), close = () => { d.close(); d.remove(); };
  d.addEventListener('cancel', e => { e.preventDefault(); close(); }); $('.cancel', d).onclick = close;
  const run = async (fn, b) => { err.textContent = ''; b.disabled = true; try { if (await fn() !== false) close(); } catch (e) { console.error(e); err.textContent = problem(e); err.scrollIntoView({ block: 'nearest' }); } b.disabled = false; };
  f.onsubmit = e => { e.preventDefault(); if (!save) return; const bad = [...f.elements].find(x => !x.checkValidity());
    if (bad) { err.textContent = `${bad.closest('label')?.firstChild.textContent.trim() || 'A field'}: ${bad.validationMessage}`; bad.focus(); return; }
    run(() => onSave(Object.fromEntries(new FormData(f)), f), $('.go', d)); };
  if (danger) $('.danger', d).onclick = e => run(onDanger, e.target);
  ready?.(f, close); return d;
}
const ask = (title, text, yes, fn) => form({ title, body: `<p>${text}</p>`, save: yes, onSave: fn });
let turn = 0;   // when two saves overlap, only the latest one redraws, so nothing typed meanwhile is lost
async function reload(msg) { const mine = ++turn, list = await loadStudents(); if (mine === turn) { students = list; await route(); } if (msg) toast(msg); }

/* ---------- navigation ---------- */
// The picture on the person's own Google account, over their initials. It is never saved, and the initials show if it cannot load.
function face() {
  const words = (me.name || '').trim().split(/\s+/), letters = [words[0], words.length > 1 ? words.at(-1) : ''].map(w => [...(w || '')][0] || '').join('').toUpperCase();
  let pic = ''; try { const u = new URL(user.photoURL); if (u.protocol === 'https:' && u.hostname.endsWith('.googleusercontent.com')) pic = u.href; } catch { /* no picture */ }
  return `<span class="face" aria-hidden="true">${esc(letters)}${pic ? `<img src="${esc(pic)}" alt="" width="32" height="32" referrerpolicy="no-referrer">` : ''}</span>`;
}
// The logo's navy letters need a light version in dark mode. CSS shows the right one.
const LOGO = (attrs = '') => `<img class="day" src="img/logo.svg" alt="BoundFor"${attrs}><img class="night" src="img/logo-light.svg" alt="BoundFor"${attrs}>`;
const MODES = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];
function drawNav(view) {
  if (!me) { nav.innerHTML = ''; return; }
  const links = [...(adminOnly() ? [['records', 'Records']] : [['dashboard', 'Dashboard'], ['compare', 'Compare'], ['scholarships', 'Scholarships']]), ...(admin ? [['admin', `Admin${backupDue() ? '<span class="dot"></span><span class="sr">, backup due</span>' : ''}`]] : [])];
  nav.innerHTML = `${store.demo ? '<div class="preview"><span>You are looking around with a made-up family and sample numbers. Nothing is saved.</span> <button class="text leave">Create my account</button></div>' : ''}<div class="wrap"><a class="logo" href="#dashboard" aria-label="BoundFor dashboard">${LOGO()}</a>
  <nav aria-label="Main">${links.map(([h, t]) => `<a href="#${h}"${h === view ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  <div class="menu"><button aria-expanded="false" aria-haspopup="true" aria-label="${esc(me.name)}, account menu">${face()}<span class="myname">${esc(me.name)}</span><span class="myfirst">${esc(first(me))}</span><svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 1.500l5 5 5-5"/></svg></button><div hidden><p class="small muted">${esc(user.email)}</p><section class="modes" aria-label="Colors">Colors<span>${MODES.map(([k, n]) => `<button data-mode-pick="${k}" aria-pressed="${k === window.colors.get()}"${k === 'auto' ? ' title="Same as this device"' : ''}>${n}</button>`).join('')}</span></section><a class="btn" href="#profile"${view === 'profile' ? ' aria-current="page"' : ''}>Edit profile</a>${seesNews() ? '<a class="btn" href="#whats-new">What’s new</a>' : ''}${I.installed() ? '' : '<button class="inst">Install app</button>'}<button class="out">${look ? 'Leave preview' : 'Log out'}</button></div></div></div>`;
  pinNav();
  const pic = $('.face img', nav); if (pic) pic.onerror = () => pic.remove();
  const b = $('.menu>button', nav), m = $('.menu div', nav);
  b.onclick = () => { m.hidden = !m.hidden; b.setAttribute('aria-expanded', !m.hidden); };
  nav.querySelectorAll('[data-mode-pick]').forEach(x => x.onclick = () => { window.colors.set(x.dataset.modePick); nav.querySelectorAll('[data-mode-pick]').forEach(y => y.setAttribute('aria-pressed', y === x)); });
  if ($('.inst', nav)) $('.inst', nav).onclick = () => { m.hidden = true; installApp(); };
  $('.out', nav).onclick = () => look ? leave() : store.signOut();
  if ($('.leave', nav)) $('.leave', nav).onclick = leave;
}
// College names on Compare sit right under the pinned menu, including the sample-family bar when it shows.
function pinNav() { const n = $('.names'); if (n) n.style.top = nav.offsetHeight + 'px'; }
addEventListener('resize', pinNav);
// Out of the sample family: to Google sign-in on the live site, or to the sign-up form in the demo build.
const leave = () => { if (look) location.href = location.pathname; else { store.signIn('new'); scrollTo(0, 0); } };
const lookAround = as => { if (store.demo) store.signIn(as); else location.href = location.pathname + '?preview=' + as; };
const LOOK = `<div class="look"><h2>Look around first</h2><p>Try BoundFor with a sample family. You don’t need an account, and nothing is saved.</p><ul class="who">${[['parent', 'Sam, a parent', 'Follows all three students'], ['maya', 'Maya, a student', 'Choosing between three offers'], ['jordan', 'Jordan, a student', 'Accepted an offer, with steps left to do'], ['jackson', 'Jackson, a student', 'All set for college'], ...(firebaseConfig ? [] : [['admin', 'Casey, an administrator', 'Not a parent or student. Shown only in this preview']])].map(([k, n, t]) => `<li><button type="button" data-as="${k}">${n}<small>${t}</small></button></li>`).join('')}</ul></div>`;
addEventListener('click', e => { const m = $('.menu div'); if (m && !m.hidden && !e.target.closest('.menu')) m.hidden = true; });
addEventListener('keydown', e => { const m = $('.menu div'); if (e.key === 'Escape' && m) m.hidden = true; });

async function installApp() {
  const steps = await I.install(); if (!steps) return;
  const d = form({ title: 'Install BoundFor', save: '', body: `<p>${store.demo && !look ? 'The live app can be installed like this. This preview cannot.' : 'BoundFor opens from its own icon, like any other app.'}</p><ol class="steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>` });
  $('.cancel', d).textContent = 'Done';
}
addEventListener('appinstalled', () => { toast('BoundFor is installed'); drawNav((location.hash.slice(1) || 'dashboard').split('-')[0]); });
const showOffline = () => { $('#offline').hidden = navigator.onLine || store.demo; };
addEventListener('online', showOffline); addEventListener('offline', showOffline); showOffline();
// Publishing to GitHub Pages replaces __BUILD__ with a fingerprint of the site and saves the same text in version.txt.
// An app left open compares the two when it comes back into view, and offers a reload if they differ.
const BUILD = '__BUILD__', stamped = !BUILD.startsWith('__');
let checked = Date.now(), later = 0;
async function checkUpdate() {
  if (document.hidden || !navigator.onLine || Date.now() < later || !$('#update').hidden) return;
  if (stamped) {
    if (Date.now() - checked < 60000) return;
    checked = Date.now();
    try { const r = await fetch('version.txt?check=' + checked, { cache: 'no-store' }), now = r.ok ? (await r.text()).trim() : ''; if (!/^[0-9a-f]{12}$/.test(now) || now === BUILD) return; } catch { return; }
  } else if (firebaseConfig || !user) return;   // the preview shows a sample of the message
  $('#update').innerHTML = '<span>New version available</span><button id="upnow">Reload</button><button class="text" id="uplater">Later</button>'; $('#update').hidden = false;
  $('#upnow').onclick = () => location.reload();
  $('#uplater').onclick = () => { $('#update').hidden = true; later = Date.now() + 4 * 36e5; };
}
document.addEventListener('visibilitychange', checkUpdate); addEventListener('online', checkUpdate); setInterval(checkUpdate, 15 * 6e4);
// An installed app can stay open for days, so get the family's latest changes when it comes back into view.
let hiddenAt = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (store.demo || !me || !navigator.onLine || Date.now() - hiddenAt < 60000 || $('dialog') || /^#(profile|admin|records)/.test(location.hash) || adminOnly() && !visiting()) return;
  try { await reload(); } catch (e) { console.warn(e); }
});

// No account without a name and state.
const needsSetup = () => !me || !me.name?.trim() || (adminOnly() ? !admin : !me.state) || (isStudent() && !own());
// The change log is only for people signed in to their own account, not visitors looking around the sample family.
const seesNews = () => !!user && !needsSetup() && !look;
let last;
async function route() {
  if (me) store.seen();
  $('#news').hidden = !seesNews();
  if (look && location.hash === '#whats-new') history.replaceState(null, '', '#dashboard');
  const info = location.hash === '#privacy' ? privacyPage : location.hash === '#whats-new' && seesNews() ? newsPage : null;   // privacy is open to everyone, signed in or not
  if (info) { const h = location.hash.slice(1); if (me) drawNav(h); else nav.innerHTML = ''; info(); if (last !== h) scrollTo(0, 0); last = h; return; }
  if (!user) return login();
  if (!/^#(student|college|scholarships)-/.test(location.hash) && visiting()) students = students.filter(s => !s.visiting);
  if (needsSetup()) return welcome();
  const h = location.hash.slice(1) || 'dashboard', [, kind, id] = h.match(/^(student|college|scholarships)-(.+)$/) || [];
  let view = kind || h; if (['admin', 'records'].includes(view) && !admin) view = 'dashboard';
  if (adminOnly() && (['dashboard', 'compare', 'print'].includes(view) || h === 'scholarships')) view = 'records';
  if (['student', 'scholarships'].includes(view) && id && admin && !students.some(s => s.id === id)) {
    page.innerHTML = '<p class="loading">Opening the record</p>'; let s = null; try { s = await store.getStudent(id); } catch (x) { toast(problem(x)); }
    if (location.hash.slice(1) !== h) return; if (!s) return go('records'); students = [...students.filter(x => !x.visiting), { ...s, visiting: true }];
  }
  drawNav(['student', 'college', 'records', 'scholarships'].includes(view) && (view === 'records' || visiting()) ? (adminOnly() ? 'records' : 'admin') : ['student', 'college'].includes(view) ? 'dashboard' : view === 'print' ? 'compare' : view);
  if (view === 'student' && students.some(s => s.id === id)) studentPage(students.find(s => s.id === id));
  else if (view === 'college' && students.some(s => s.colleges.some(c => c.id === id))) { const s = students.find(s => s.colleges.some(c => c.id === id)); collegePage(s, s.colleges.find(c => c.id === id)); }
  else if (view === 'scholarships') scholarshipsPage(id);
  else if (view === 'compare') comparePage();
  else if (view === 'print') printPage();
  else if (view === 'profile') profilePage();
  else if (view === 'admin') await adminPage();
  else if (view === 'records' || adminOnly()) await recordsPage();
  else isStudent() ? studentPage(own()) : parentPage();
  if (last !== h) { scrollTo(0, 0); if (last) page.focus({ preventScroll: true }); last = h; }
  if (showKid) { const li = page.querySelector(`[data-kid="${CSS.escape(showKid)}"]`); showKid = ''; if (li) { li.scrollIntoView({ block: 'center' }); li.classList.add('here'); $('button, a', li)?.focus({ preventScroll: true }); } }
}
addEventListener('hashchange', route);
const go = h => location.hash.slice(1) === h ? route() : location.hash = h;

/* ---------- privacy ---------- */
// Keep this true. Change it, and the date, whenever the app stores or sends something new.
const PRIVACY = `<p class="muted">Last updated December 31, 2026</p>
  <h2>What BoundFor keeps</h2><ul><li><b>About you:</b> your name, city, state, whether you are a parent or student, the email on your Google account, and when you last logged in and last used BoundFor.</li><li><b>About each student:</b> name, city, state, email if entered, graduation year, intended major, and whether to show men’s or women’s teams.</li><li><b>What your family enters:</b> colleges, application results, costs, scholarships, aid, deadlines, notes, and contacts such as coaches.</li><li><b>Scholarship details, only if you choose to add them:</b> GPA, SAT and ACT scores, activities, ethnicity and citizenship. Every one is optional. BoundFor also keeps who agreed to add them, the date, and the scholarships you track.</li></ul>
  <p>It never sees your Google password. It does not ask for family income, immigration documents, Social Security numbers, or bank or card details, so please leave those out of notes.</p>
  <h2>How scholarship details are used</h2><p>They are used only to show which scholarships may fit. The matching happens in your browser, against BoundFor’s own list. The details are not sent to scholarship providers, search engines or AI services, and are not used for anything else.</p><p>Scholarship links open the scholarship provider’s own website, which has its own privacy policy. BoundFor is not affiliated with these providers. BoundFor does not send it your details. Whatever you enter there goes to the provider.</p><p>To remove the details, open Scholarships, choose “Edit details”, then “Remove details”. Your colleges and other records stay.</p>
  <h2>Who can see your data</h2><ul><li><b>Your family:</b> the student, and each parent linked with the student’s code. Any of them can also change it. Anyone who has the code can link, so share it only with family.</li><li><b>Administrators:</b> ${OWNER}, who runs BoundFor, and anyone he adds as an administrator. They can open, change and delete every record, including scholarship details, to run the app, fix problems and answer requests.</li></ul>
  <p>Other families cannot see your data. There are no ads and no tracking, and your data is not sold.</p>
  <h2>Where your data is stored</h2><ul><li><b>Google Firebase</b> stores the records and handles sign-in.</li><li><b>Your own device</b> keeps a copy so you can look at it offline. Logging out removes it. Your light or dark choice is kept there too.</li><li><b>Your Google picture</b>, if you have one, shows next to your name in the menu. It loads from Google each time. Only you see it, and BoundFor does not save it.</li><li><b>GitHub</b> hosts the website, but not your records.</li><li><b>College Scorecard and Wikipedia</b> are asked about a college when you add or refresh it. They get the college’s name, not yours.</li></ul>
  <p>Like any website, these services can see the internet address of the device you use.</p>
  <h2>Export or delete your data</h2><p>You can do both on your Profile page. “Export my data” downloads an Excel file, with any scholarship details in it. “Delete my account” removes your profile and sign-in. A student’s whole record goes with their account. A parent’s students stay if someone else is linked to them.</p>
  <p>The administrator’s backup files are locked with a password. They may hold a copy for a while after you delete. Write to ask for that to be removed too. If you can’t sign in, write and an administrator will delete your data for you.</p>
  <h2>Who BoundFor is for</h2><p>BoundFor is for high school students and their parents or guardians, and everyone confirms that when signing up. It is not for children under 13. New families join by invitation. The invitation code is not kept on your profile.</p>
  <h2>Questions</h2><p>Write to ${OWNER} at <a href="mailto:tundey@gmail.com">tundey@gmail.com</a>. If this page changes, the date at the top changes too.</p>`;
const infoPage = (title, html) => { page.innerHTML = `<div class="wrap"><section>${me ? '' : `<a class="logo" href="#dashboard">${LOGO(' style="height:34px;margin-bottom:26px"')}</a>`}<h1>${title}</h1><div class="prose">${html}</div><p style="margin-top:28px"><a class="btn" href="#dashboard">${me ? 'Back to dashboard' : user ? 'Back to sign-up' : 'Back to sign-in'}</a></p></section></div>`; };
const privacyPage = () => infoPage('Privacy', PRIVACY);
/* ---------- what's new ---------- */
const NEWS = `<p class="muted">What has changed in BoundFor, newest first.</p>${LOG.map(([d, items]) => `<h2><time datetime="${d}">${new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</time></h2><ul class="news">${items.map(([kind, text]) => `<li><b>${kind}</b> <span>${esc(text)}</span></li>`).join('')}</ul>`).join('')}`;
const newsPage = () => infoPage('What’s new', NEWS);
// Opened over the sign-up form, so nothing typed there is lost.
function infoDialog(title, html) { const d = form({ title, save: '', body: `<div class="prose">${html}</div>` }); $('.cancel', d).textContent = 'Close'; d.scrollTop = 0; $('.cancel', d).focus({ preventScroll: true }); }
document.addEventListener('click', e => { const a = $('#setup') && e.target.closest?.('a[href="#privacy"]'); if (!a) return; e.preventDefault(); infoDialog('Privacy', PRIVACY); });

/* ---------- sign in and first visit ---------- */
function login() {
  nav.innerHTML = ''; last = null;
  const G = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.500 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M47 24.600c0-1.600-.2-3.100-.4-4.600H24v9h12.900c-.6 3-2.200 5.500-4.700 7.200l7.700 6C44.400 38 47 31.800 47 24.600z"/><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 010-9.200l-8-6.200a24 24 0 000 21.600l8-6.200z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>';
  page.innerHTML = `<div class="door"><div class="in">${LOGO()}<h1>Every offer, every cost, one decision</h1><p>Track applications and scholarships, see what is left to pay at each college, and decide together.</p>
  <button class="google">${G}Sign in with Google</button><p class="small muted">${store.demo ? 'In this preview, the Google button opens the sign-up form a new user sees.' : 'Only you and the family members you link can see your colleges and costs. The site administrator can also access records to manage the app.'} <a href="#privacy">Privacy</a></p><p class="small muted">New families need an invitation code.</p><p class="err" role="alert"></p>${LOOK}${I.installed() ? '' : '<button class="text inst">Install the app</button>'}</div>
  <div class="art"><svg viewBox="0 0 600 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="draw" pathLength="1" d="M-20 780C120 560 300 480 452 210" fill="none" stroke="#ff6b4a" stroke-width="54"/>${[[128, 603], [239, 495], [343, 380]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="17" fill="${i > 0 ? '#fff' : '#262650'}" stroke="#fff" stroke-width="7"/>`).join('')}<path d="${starPath(486, 146, 92)}" fill="#ff6b4a"/></svg></div></div>`;
  if ($('.inst', page)) $('.inst', page).onclick = installApp;
  store.redirectError?.().then(e => { const box = $('.door .err'); if (e && box) box.textContent = problem(e); });
  $('.google', page).onclick = async () => { try { await store.signIn('new'); } catch (e) { console.error(e); $('.door .err').textContent = problem(e); } };
  page.querySelectorAll('[data-as]').forEach(b => b.onclick = () => lookAround(b.dataset.as));
}

const sideField = v => `<label>Show ratings for<select name="side" required>${opt('', 'Choose', v || '')}${opt('w', "Women's soccer and track", v)}${opt('m', "Men's soccer and track", v)}</select></label>`;
// hint is shown in grey. On sign-up it is the Google name, as an example only: it still has to be entered.
const personFields = (p, hint = 'First and last name') => `<label>Name<input name="name" required pattern=".*\\S.*" title="Enter a name" maxlength="80" autocomplete="name" placeholder="${esc(hint)}" value="${esc(p.name)}"></label><label>City<input name="city" required pattern=".*\\S.*" title="Enter a city" maxlength="60" value="${esc(p.city)}"></label><label>State<select name="state" required>${stateOptions(p.state || HOME_STATE)}</select></label>`;
const majorText = s => s.major === 'undecided' ? 'undecided major' : majorName(s.major);
// For high school students: this year and the next four, starting no earlier than 2027.
// A year already saved stays on the list, so a student who has graduated can still be edited.
const FIRST_CLASS = 2027, HOME_STATE = 'MD';
const yearField = v => { const saved = Number(v) || 0, year = new Date().getFullYear(), from = Math.max(FIRST_CLASS, year), years = Array.from({ length: Math.max(1, year + 5 - from) }, (_, i) => from + i), list = saved && !years.includes(saved) ? [...years, saved].sort() : years;
  return `<label>High school graduation year<select name="gradYear" required>${list.map(y => opt(y, y, saved || from)).join('')}</select></label>`; };

// An invitation link carries its code as ?invite=. It is kept for this tab until sign-up is finished.
function invited() { try { const q = K.cleanCode(new URLSearchParams(location.search).get('invite')); if (q) sessionStorage.setItem('bf-invite', q); return q || sessionStorage.getItem('bf-invite') || ''; } catch { return K.cleanCode(new URLSearchParams(location.search).get('invite')); } }
function forgetInvite() { try { sessionStorage.removeItem('bf-invite'); } catch { /* only a convenience */ } if (new URLSearchParams(location.search).has('invite')) history.replaceState(null, '', location.pathname + location.hash); }
invited();
function welcome() {
  drawNavBare();
  // A new person needs a code. Someone whose profile is already saved, or an administrator, does not.
  const role = me?.role || '', needs = !me && !admin, sent = invited();
  page.innerHTML = `<div class="wrap"><section><h1>Set up your account</h1></section><section><form id="setup" class="fields" novalidate>
  <label class="wide" id="codebox">${needs ? 'Invitation code' : 'Student code'} <small>${needs ? 'New families need an invitation. If your family already uses BoundFor, enter the student code instead.' : 'Only if a parent already created your record. It brings in everything they entered.'}</small><input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="ABCD-2345" style="max-width:240px" value="${esc(needs && sent ? K.showCode(sent) : '')}"><small id="codesay" role="status">${needs && store.sampleInvite ? `In this preview, use ${K.showCode(store.sampleInvite)}` : ''}</small></label>
  <fieldset class="wide" style="border:0;padding:0;margin:0"><legend class="lab" style="margin-bottom:8px">I am a</legend><div class="chips"><label><input type="radio" name="role" value="parent"${role === 'parent' ? ' checked' : ''}>Parent</label><label><input type="radio" name="role" value="student"${role === 'student' ? ' checked' : ''}>Student</label>${admin ? '<label><input type="radio" name="role" value="admin">Administrator only</label>' : ''}</div></fieldset>
  ${personFields(me || {}, user.displayName || undefined)}<label>Email<input placeholder="${esc(user.email)}" readonly aria-label="Email, from your Google account: ${esc(user.email)}"></label>
  <div class="wide fields" id="stu" hidden>${sideField()}${majorField()}${yearField('')}</div>
  <label class="check wide"><input type="checkbox" name="hs">I’m a high school student, or the parent or guardian of one.</label>
  <p class="err wide" role="alert"></p><p class="small muted wide">See <a href="#privacy">what BoundFor keeps and who can see it</a>.</p><div class="actions wide"><button class="go">Create account</button></div></form></section><section>${LOOK}</section></div>`;
  page.querySelectorAll('[data-as]').forEach(b => b.onclick = () => lookAround(b.dataset.as));
  const f = $('#setup'), stu = $('#stu'), box = $('#codebox'), say = $('#codesay'), hint = say.textContent; let found = null, asked = '';
  const sync = () => { const boss = f.role.value === 'admin'; for (const k of ['city', 'state', 'hs']) f[k].closest('label').hidden = boss; f.city.required = f.state.required = !boss;
    const kid = f.role.value === 'student', joins = found?.kind === 'student' || (!needs && f.code.value); stu.hidden = !kid || joins; f.side.required = kid && !joins; box.hidden = !needs && !kid; };
  // Looks the code up once it is complete, so the form can show only what that person needs.
  const look = async () => { const code = K.cleanCode(f.code.value); if (code === asked) return found; asked = code; found = null;
    if (code.length === 8) { const r = await store.checkCode(code).catch(x => ({ error: problem(x) })); if (asked !== code) return found; found = r; }
    say.textContent = !found ? hint : found.error || (found.kind === 'student' ? 'This links you to your family’s student.' : 'Invitation accepted.'); say.className = found?.error ? 'bad' : found ? 'good' : ''; sync(); return found; };
  f.onchange = f.oninput = e => { sync(); if (!e || e.target === f.code) look(); }; sync(); look();
  f.onsubmit = async e => { e.preventDefault(); const err = $('.err', f); err.textContent = '';
    const boss = f.role.value === 'admin'; if (!f.role.value) { err.textContent = `Choose parent${admin ? ', student or administrator' : ' or student'}.`; return; }
    if (!user.email) { err.textContent = 'Your Google account did not share an email address. Log out and sign in with an account that has one.'; return; }
    if (!box.hidden && f.code.value.trim() && !found) { const b = $('.go', f); b.disabled = true; asked = ''; await look(); b.disabled = false; }   // the code decides which fields are needed
    const need = [['name', 'name'], ['city', 'city'], ['state', 'state']].filter(([k]) => !f[k].value.trim() && !(boss && k !== 'name'));
    if (need.length) { const w = need.map(([, t]) => t); err.textContent = `Enter your ${w.length > 1 ? w.slice(0, -1).join(', ') + ' and ' + w.at(-1) : w[0]}.`; f[need[0][0]].focus(); return; }
    const bad = [...f.elements].find(x => !x.checkValidity()); if (bad) { err.textContent = `${bad.closest('label').firstChild.textContent.trim()}: ${bad.validationMessage}`; bad.focus(); return; }
    const v = Object.fromEntries(new FormData(f)), b = $('.go', f); if (box.hidden) v.code = '';
    if (needs && !me && !v.code.trim()) { err.textContent = 'Enter your invitation code, or your family’s student code.'; f.code.focus(); return; }
    if (!boss && !f.hs.checked) { err.textContent = 'Check the box to confirm this is for a high school student.'; f.hs.focus(); return; }
    b.disabled = true;
    try {
      let code = null; if (v.code.trim()) { code = found || { error: 'A code has eight letters and numbers.' }; if (code.error) { f.code.focus(); throw new Error(code.error); } }
      if (f.side.required && !v.side) { f.side.focus(); throw new Error('Choose whether to show men’s or women’s teams.'); }
      const p = { role: v.role, name: v.name.trim(), city: boss ? '' : v.city.trim(), state: boss ? '' : v.state };
      if (needs && !me) await store.register(p, code); else await store.saveProfile(p);
      me = await store.getProfile();   // saved from here on, so trying again does not need the code twice
      if (code?.kind === 'student' && v.role === 'parent') await store.linkByCode(code.code, p.name);
      if (v.role === 'student' && !own()) code?.kind === 'student' ? await store.claimByCode(code.code) : await store.createStudent({ ...p, email: user.email, side: v.side, major: v.major, gradYear: v.gradYear }, true);
      students = await loadStudents(); forgetInvite(); go('dashboard');
    } catch (x) { console.error(x); err.textContent = problem(x); b.disabled = false; } };
}
function drawNavBare() { nav.innerHTML = `<div class="wrap"><span class="logo" style="margin-right:auto">${LOGO()}</span><button class="text">Log out</button></div>`; $('button', nav).onclick = () => me || students.length ? store.signOut() : store.discard(); }

/* ---------- dashboards ---------- */
function headline(s) {
  const yes = s.colleges.find(c => c.status === 'accepted'), offers = s.colleges.filter(K.isOpenOffer).length;
  if (yes) return `${first(s)} is ${setFor(s) ? 'all set' : 'bound'} for ${yes.name}`;
  if (offers > 1) return `${first(s)} has ${offers} offers to choose from`;
  if (offers === 1) return `${first(s)} has an offer`;
  return s.colleges.some(c => ['applied', 'waitlisted'].includes(c.status)) ? `${first(s)} is waiting to hear back` : s.colleges.length ? `${first(s)} is getting ready to apply` : `Where is ${first(s)} bound?`;
}
const setFor = s => K.allSet(s, schoolOf, today());
const deciding = () => students.find(s => !setFor(s)) || students[0];
const moveLine = c => { const d = c.steps?.moveIn; return d ? `<b>Move-in day:</b> ${day(d)}${d >= today() ? ` (${K.awayText(K.dayGap(today(), d))})` : ''}` : ''; };
const factsOf = s => { const o = s.colleges.filter(K.hasOffer).length, a = s.scholarships.reduce((t, x) => t + K.awardTotal(x), 0);
  return `<ul class="facts"><li><b>${s.colleges.filter(c => c.status !== 'planning').length}</b> applied</li><li><b>${o}</b> offered</li><li><b>${money(a)}</b> in scholarships</li></ul>`; };

// An accepted offer comes before all set, so nothing shows until the first yes.
function yesLine() {
  const yes = students.filter(s => s.colleges.some(c => c.status === 'accepted')).length, set = students.filter(setFor).length;
  return !yes ? '' : ` ${plural(yes, 'offer')} accepted${set ? `, and ${plural(set, 'student')} ${set === 1 ? 'is' : 'are'} all set` : ''}.`;
}
function parentPage() {
  page.innerHTML = `<div class="band"><div class="wrap">${pathArt(students.flatMap(s => s.colleges))}<h1>${students.length ? 'Your students' : 'Add your first student'}</h1>
  <p>${students.length ? `${plural(students.length, 'student')}, ${plural(students.reduce((t, s) => t + s.colleges.filter(c => c.status !== 'planning').length, 0), 'application')} and ${plural(students.reduce((t, s) => t + s.colleges.filter(K.hasOffer).length, 0), 'offer')} so far.${yesLine()}` : 'Create an account for your student, or link to one that already exists.'}</p>
  <div class="actions"><button class="go" id="new">Create a student</button><button id="link">Link with a code</button>${students.some(s => ahead(s, s.colleges).length) ? '<button id="cal">Add deadlines to calendar</button>' : ''}</div></div></div>
  <div class="wrap">${[...students].sort((a, b) => !!setFor(a) - !!setFor(b)).map(s => { const list = order(s.colleges.filter(K.isOpenOffer), s), done = setFor(s);
    if (done) { const b = K.yearBreakdown(done, s.scholarships); return `<section><div class="head"><div><h2>${esc(headline(s))}</h2><p class="muted">${esc(s.name)}, ${esc(place(s))}${s.gradYear ? ', class of ' + esc(s.gradYear) : ''}${majorText(s) ? ', ' + esc(majorText(s)) : ''}</p></div><a class="btn" href="#student-${esc(s.id)}">Open ${esc(first(s))}’s dashboard</a></div>
      <p style="margin-top:12px">Every step is done.${K.hasCosts(done) ? ` <b>${money(b.left)}</b> left to pay freshman year.` : ''}</p>${moveLine(done) ? `<p style="margin-top:6px">${moveLine(done)}</p>` : ''}</section>`; }
    return `<section><div class="head"><div><h2>${esc(headline(s))}</h2><p class="muted">${esc(s.name)}, ${esc(place(s))}${s.gradYear ? ', class of ' + esc(s.gradYear) : ''}${majorText(s) ? ', ' + esc(majorText(s)) : ''}</p></div><a class="btn" href="#student-${esc(s.id)}">Open ${esc(first(s))}’s dashboard</a></div>
    ${factsOf(s)}${nextLine(s)}${stepsLine(s)}${list.length ? `<div class="folds"><details data-fold="offers-${esc(s.id)}"${folds.has('offers-' + s.id) ? ' open' : ''}><summary>Offers (${list.length})</summary><ul class="rows">${list.map(c => collegeRow(s, c)).join('')}</ul></details></div>` : `<p class="muted" style="margin-top:16px">No offers yet. Offers show here with what is left to pay.</p>`}
    <p class="small muted" style="margin-top:12px">Student code <b>${K.showCode(s.code)}</b>. Another parent can use it to link to ${esc(first(s))}.</p></section>`; }).join('')}${students.some(s => s.colleges.length) ? `<section class="barkey">${KEY}</section>` : ''}</div>`;
  wireFolds(); $('#new').onclick = () => studentForm(); $('#link').onclick = linkForm; if ($('#cal')) $('#cal').onclick = () => calendarForm(students.map(s => [s, s.colleges]));
}
const order = (list, s) => { const rank = { accepted: 0, offered: 1, waitlisted: 2, applied: 3, planning: 4, declined: 5, denied: 6 };
  return [...list].sort((a, b) => rank[a.status] - rank[b.status] || K.yearBreakdown(a, s.scholarships).left - K.yearBreakdown(b, s.scholarships).left || a.name.localeCompare(b.name)); };
function collegeRow(s, c) {
  const b = K.yearBreakdown(c, s.scholarships), known = K.hasCosts(c);
  return `<li class="row"><div><h3><a href="#college-${esc(c.id)}">${esc(c.name)}</a></h3><span class="muted small">${esc(place(c))}</span></div>
  <div class="when">${chip(c)}<div class="muted small">${c.dateOffered && K.hasOffer(c) ? 'Offered ' + day(c.dateOffered) : c.dateApplied ? 'Applied ' + day(c.dateApplied) : ''}</div></div>
  <div class="cost">${known ? bar(b) + `<span class="small muted">${money(b.cost)} freshman year${{ in: ' in-state', out: ' out-of-state' }[K.tuitionRate(c, s.state)] || ''}, ${money(b.awards)} covered</span>` : '<span class="small muted">No costs entered yet</span>'}</div>
  <div class="left">${known ? `<b>${money(b.left)}</b><span class="small muted">left to pay</span>` : `<a href="#college-${esc(c.id)}">Add costs</a>`}</div></li>`;
}

// The four-year cost table, on the college page and in the finished view.
function yearsTable(s, c) {
  const four = K.fourYears(c, s.scholarships, growth());
  return `<div class="scroll"><table class="years${four.total.loans ? ' five' : ''}"><thead><tr><th>Year</th><th>Cost</th><th>Awards</th><th>Left to pay</th>${four.total.loans ? '<th>Loans</th>' : ''}</tr></thead><tbody>${four.years.map((y, i) => `<tr><td>${['Freshman', 'Sophomore', 'Junior', 'Senior'][i]}</td><td>${money(y.cost)}</td><td class="minus">${money(y.awards)}</td><td>${money(y.left)}</td>${four.total.loans ? `<td>${money(y.loans)}</td>` : ''}</tr>`).join('')}<tr class="sum"><td>Total</td><td>${money(four.total.cost)}</td><td>${money(four.total.awards)}</td><td class="big">${money(four.total.left)}</td>${four.total.loans ? `<td>${money(four.total.loans)}</td>` : ''}</tr></tbody></table></div>`;
}
// Shown in place of the colleges and checklist once every step is done. Unticking a step or undoing the acceptance brings those back.
function finishedView(s, c) {
  const { all } = K.awardsFor(c, s.scholarships), rest = order(s.colleges.filter(x => x.id !== c.id), s), n = stepsOf(s, c).length;
  return `<section><div class="head"><div><h2>The four-year plan</h2><p class="muted small">Assumes costs rise ${growth()}% a year and every award is renewed as entered.</p></div><a class="btn" href="#college-${esc(c.id)}">Open college page</a></div>${K.hasCosts(c) ? yearsTable(s, c) : '<p class="muted">No costs entered yet. Add them on the college page.</p>'}</section>
  <section><h2 style="margin-bottom:10px">Scholarships</h2>${all.length ? awardTable(all) : '<p class="muted">None entered.</p>'}${(c.aid || []).length ? '<p class="small muted" style="margin-top:10px">Grants, loans and work-study from the award letter are on the college page.</p>' : ''}</section>
  ${(c.contacts || []).length ? contactSection(c, 'Contacts') : ''}${ahead(s, [c]).length ? timeline(s, [c], true) : ''}
  <section class="folds"><details data-fold="steps"${folds.has('steps') ? ' open' : ''}><summary>Completed steps (${n})</summary>${stepsSection(s, c, true)}</details>
  <details data-fold="rest"${folds.has('rest') ? ' open' : ''}><summary>Other colleges (${rest.length})</summary>${rest.length ? `<ul class="rows">${rest.map(x => collegeRow(s, x)).join('')}</ul>` : ''}<div class="actions" style="margin-top:14px"><button id="add">Add a college</button></div></details></section>`;
}
const folds = new Set();   // which folded sections are open, kept while the page redraws
const wireFolds = () => page.querySelectorAll('[data-fold]').forEach(d => d.ontoggle = () => { d.open ? folds.add(d.dataset.fold) : folds.delete(d.dataset.fold); });
function moveForm(s, c) {
  const now = c.steps?.moveIn || '', save = d => store.updateCollege(s.id, c.id, x => ({ steps: { ...x.steps, moveIn: d } }));
  form({ title: 'Move-in day', body: `<label>Date<input type="date" name="d" required value="${esc(now)}"></label><p class="small muted">${esc(c.name)} sends this with housing details. It also shows in the calendar file.</p>`, onSave: async v => { await save(v.d); await reload('Move-in day saved'); },
    danger: now && 'Remove date', onDanger: async () => { await save(''); await reload('Move-in day removed'); } });
}

// Who can see a student. Parents find it on the student's dashboard, students on their own Profile page.
const familyAccess = s => `<div style="max-width:560px"><h2 style="margin-bottom:14px">Family access</h2><p class="muted small">${isStudent() ? 'Your student code' : 'Student code'}</p><p class="code">${K.showCode(s.code)}</p><p class="small muted" style="margin:10px 0">A parent signs in, picks “Link with a code” and enters this. Share it only with family.</p>
  <div class="actions"><button id="copy">Copy code</button><button id="fresh" class="text">Replace code</button></div>
  <ul class="rows" style="margin-top:14px">${s.parentUids.map(u => `<li style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding:4px 0"><span>${esc(s.parentNames?.[u] || 'Parent')}</span>${u === user.uid || s.visiting || K.canManage(s, user.uid) ? `<button class="text" data-drop="${esc(u)}">Remove</button>` : ''}</li>`).join('') || '<li class="muted small">No parents linked yet.</li>'}</ul>
  ${isStudent() ? '' : `<div class="actions" style="margin-top:10px"><button id="edit">Edit ${esc(first(s))}’s details</button></div>`}</div>`;
function wireFamily(s) {
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(K.showCode(s.code)); toast('Code copied'); } catch { toast('Your code is ' + K.showCode(s.code)); } };
  $('#fresh').onclick = () => ask('Replace this code?', 'The old code stops working right away. Parents already linked keep their access.', 'Replace code', async () => { await store.newCode(s); await reload('Code replaced'); });
  page.querySelectorAll('[data-drop]').forEach(b => b.onclick = () => { const u = b.dataset.drop, self = u === user.uid; ask(self ? 'Remove yourself?' : 'Remove this parent?', self ? `You will no longer see ${esc(s.name)}. You can link again with the student code.${s.createdBy === u ? ' You created this record, so while you are not linked only the student can delete it.' : ''}` : `${esc(s.parentNames?.[u] || 'This parent')} will no longer see ${esc(s.name)}. Replace the student code too if they should not link again.`, 'Remove', async () => { await store.unlinkParent(s.id, u); if (self) go('dashboard'); await reload('Parent removed'); }); });
}

function studentPage(s) {
  const done = setFor(s);
  const ext = s.scholarships.filter(x => x.source === 'external');
  page.innerHTML = `<div class="band"><div class="wrap">${pathArt(order(s.colleges, s).reverse())}${isStudent() ? '' : `<a class="back" href="#${s.visiting ? 'records' : 'dashboard'}">${s.visiting ? 'All records' : 'All students'}</a>`}<h1>${esc(headline(s))}</h1><p>Intended major: ${hasMajor(s) ? esc(majorName(s.major)) : s.major === 'undecided' ? 'undecided' : 'not chosen yet'} <button class="text" id="major">${s.major ? 'Change' : 'Choose'}</button></p>${done && moveLine(done) ? `<p class="movein">${moveLine(done)}</p>` : ''}${factsOf(s)}
  <div class="actions">${done ? `<button class="go" id="movein">${done.steps?.moveIn ? 'Change' : 'Set'} move-in day</button>` : '<button class="go" id="add">Add a college</button>'}<button id="award">Add a scholarship</button></div>${isStudent() && !s.parentUids.length ? '<p style="margin-top:14px">No parent is linked yet. Share the code on your <a href="#profile">Profile page</a>.</p>' : ''}</div></div>
  <div class="wrap">${NOTE_VISIT(s)}${done ? finishedView(s, done) : `${stepsSection(s, s.colleges.find(c => c.status === 'accepted'))}${s.colleges.length ? timeline(s, s.colleges) : ''}<section${s.colleges.length ? ' class="folds"' : ''}>${s.colleges.length ? '' : '<div class="head"><h2>Colleges</h2></div>'}
  ${s.colleges.length ? `<details data-fold="colleges-${esc(s.id)}"${folds.has('colleges-' + s.id) ? ' open' : ''}><summary><h2>Colleges (${s.colleges.length})</h2></summary><div style="margin-bottom:18px">${KEY}</div><ul class="rows">${order(s.colleges, s).map(c => collegeRow(s, c)).join('')}</ul></details>` : `<div class="empty"><h3>No colleges yet</h3><p>Add the first application. Location, published costs and team ratings fill in for you.</p></div>`}</section>`}
  ${done && isStudent() ? '' : `<section><div class="${done || isStudent() ? '' : 'cols'}">${done ? '' : `<div><div class="head"><div><h2>External scholarships</h2><p class="muted small">These count toward every college that has made an offer.</p></div><a class="btn" href="#scholarships-${esc(s.id)}">Find scholarships</a></div>${ext.length ? awardTable(ext) : '<p class="muted">None yet. Add awards from clubs, foundations and employers here.</p>'}</div>`}${isStudent() ? '' : familyAccess(s)}</div></section>`}</div>`;
  wireSteps(s, s.colleges.find(c => c.status === 'accepted')); showToday(); if ($('#cal')) $('#cal').onclick = () => calendarForm([[s, done ? [done] : s.colleges]]);
  if (done) { $('#movein').onclick = () => moveForm(s, done); if ($('#dates')) $('#dates').onclick = () => datesForm(s, done); wireContacts(s, done); }
  wireFolds();
  if ($('#stateaid')) $('#stateaid').onclick = async e => { e.target.disabled = true; try { await store.saveStateAid(s.id, !s.aidDone); await reload('Deadlines saved'); } catch (x) { toast(problem(x)); e.target.disabled = false; } };
  $('#major').onclick = () => form({ title: 'Intended major', body: majorField(s.major) + '<p class="small muted">College pages and Compare show what is published for this major.</p>', onSave: async v => { await store.updateStudent(s.id, { ...s, major: v.major }); await reload('Major saved'); } });
  $('#add').onclick = () => collegeForm(s); $('#award').onclick = () => awardForm(s); wireAwards(s);
  if ($('#edit')) $('#edit').onclick = () => studentForm(s);
  if (!isStudent()) wireFamily(s);
}

let showKid = '';   // the student to scroll to when Profile opens from Edit details
function studentForm(s) {
  form({ title: s ? `Edit ${s.name}` : 'Create a student', save: s ? 'Save changes' : 'Create student',
    body: `<div class="fields">${personFields(s || { state: me.state, city: me.city })}<label><span>Email <small>Optional</small></span><input name="email" type="email" placeholder="name@example.com" value="${esc(s?.email)}"></label>${sideField(s?.side)}${majorField(s?.major)}${yearField(s?.gradYear)}</div>${s ? '' : '<p class="small muted">Your student can sign in later and use their code to connect to this account.</p>'}${s ? '<div><button type="button" class="text" id="todelete">Delete this student</button></div>' : ''}`,
    ready: (f, close) => { if (s) $('#todelete', f).onclick = () => { close(); if (s.visiting) return deleteForm(s); showKid = s.id; go('profile'); }; },
    onSave: async v => { if (s) { await store.updateStudent(s.id, v); return reload('Changes saved'); } const id = await store.createStudent({ ...v, by: me.name }, false); students = await loadStudents(); go('student-' + id); toast('Student created'); } });
}
function deleteForm(s) {
  form({ title: `Delete ${s.name}?`, save: 'Delete student', body: `<p>This removes every college and scholarship for ${esc(s.name)}, and any scholarship details such as GPA, for everyone linked. It cannot be undone.</p><label>Type ${esc(s.name)} to confirm<input name="n" autocomplete="off"></label>`,
      onSave: async v => { if (v.n.trim() !== s.name) throw new Error('The name does not match.'); await store.deleteStudent(s); const home = s.visiting || location.hash === '#records' ? 'records' : 'dashboard'; students = students.filter(x => x.id !== s.id); go(home); await reload('Student deleted'); } });
}
function linkForm() {
  form({ title: 'Link to a student', save: 'Link student', body: '<label>Student code <small>Eight letters and numbers from the student’s Profile page, or another parent’s dashboard</small><input name="code" required autocomplete="off" placeholder="ABCD-2345"></label>',
    onSave: async v => { const id = await store.linkByCode(v.code, me.name); students = await loadStudents(); go('student-' + id); toast('Student linked'); } });
}

/* ---------- colleges ---------- */
const NUMS = ['tuition', 'housing', 'dining', 'books', 'other'];
const moneyField = (n, t, v, note = '') => `<label>${t}${note ? ` <small>${note}</small>` : ''}<span class="money"><input name="${n}" type="number" min="0" max="500000" step="1" inputmode="numeric" value="${v ? Math.round(v) : ''}"></span></label>`;

function collegeForm(s) {
  form({ title: 'Add a college', save: '', body: `<label>College name<input name="q" autocomplete="off" placeholder="Try Maryland or UCLA"></label><ul class="hits"></ul><p class="note" id="msg"></p><div class="actions" style="justify-content:flex-start"><button type="button" class="text" id="all">Search all US colleges</button><button type="button" class="text" id="hand">Enter it by hand</button></div>`,
    ready: (f, close) => {
      const ul = $('.hits', f), msg = $('#msg', f); let hits = [];
      const show = list => { hits = list; ul.innerHTML = list.map((h, i) => `<li><button type="button" data-i="${i}"><span>${esc(h.name)}<small>${esc(place(h))}</small></span><small>${esc(h.division)}</small></button></li>`).join(''); };
      f.q.oninput = () => { show(L.searchDirectory(f.q.value)); msg.textContent = !hits.length && f.q.value.trim().length > 2 ? 'No match in the athletics directory. Search all US colleges, or enter it by hand.' : ''; };
      $('#all', f).onclick = async e => { if (f.q.value.trim().length < 3) { msg.textContent = 'Type at least three letters first.'; return; } e.target.disabled = true; msg.textContent = 'Searching'; try { show(await L.searchAll(f.q.value.trim(), settings.scorecardKey)); msg.textContent = hits.length ? '' : 'No college matched that name.'; } catch (x) { msg.textContent = x.message; } e.target.disabled = false; };
      $('#hand', f).onclick = () => { close(); collegeEdit(s, { name: f.q.value.trim(), status: 'applied', dateApplied: '', costs: {}, combined: true }); };
      ul.onclick = async e => { const b = e.target.closest('button'); if (!b) return; const h = hits[b.dataset.i];
        if (s.colleges.some(c => c.schoolId && String(c.schoolId) === String(h.schoolId))) { msg.textContent = `${h.name} is already on the list.`; return; }
        ul.querySelectorAll('button').forEach(x => x.disabled = true); msg.textContent = `Looking up ${h.name}`;
        const d = await L.details(h, settings.scorecardKey), instate = d.isPublic && s.state === d.state; close();
        collegeEdit(s, { ...fromLookup(d, instate), status: 'applied', dateApplied: '' }, d.notes, d); };
      f.q.focus();
    } });
}
const fromLookup = (d, instate) => ({ schoolId: d.schoolId, name: d.name, city: d.city, state: d.state, isPublic: d.isPublic ?? null, rate: d.isPublic == null ? '' : !d.isPublic ? 'same' : instate ? 'in' : 'out', tuitionIn: d.tuitionIn ?? null, tuitionOut: d.tuitionOut ?? null, combined: true, academicScore: d.academicScore ?? null,
  measures: d.measures || null, programs: d.programs || null, usNews: d.usNews || null, usNewsList: d.usNewsList || '', usNewsSource: d.usNewsSource || '', netPrice: d.netPrice ?? null, calcUrl: d.calcUrl || '',
  costs: { tuition: (instate ? d.tuitionIn : d.tuitionOut ?? d.tuitionIn) || 0, housing: d.room || 0, dining: 0, books: d.books || 0, other: d.other || 0 }, costSource: d.tuitionIn != null ? 'College Scorecard' : '' });

function collegeEdit(s, c, notes = [], found) {
  const k = c.costs || {}, o = c.override || {};
  form({ title: c.id ? `Edit ${c.name}` : c.name ? `Add ${c.name}` : 'Add a college', save: c.id ? 'Save changes' : 'Add college',
    body: `${notes.length ? `<p class="note">${notes.map(esc).join(' ')}</p>` : ''}<div class="fields"><label class="wide">College<input name="name" required maxlength="120" value="${esc(c.name)}"></label>
    <label>City<input name="city" maxlength="60" value="${esc(c.city)}"></label><label>State<select name="state">${stateOptions(c.state)}</select></label>
    <label>Status<select name="status">${Object.entries(K.STATUS).map(([v, t]) => opt(v, t, c.status)).join('')}</select></label><label>Date applied<input type="date" name="dateApplied" value="${esc(c.dateApplied)}"></label><label id="od">Date offered<input type="date" name="dateOffered" value="${esc(c.dateOffered)}"></label></div>
    <div><h3>Freshman year costs</h3><p class="small muted">${c.costSource ? `Published costs from ${esc(c.costSource)}, usually a year or two behind. Replace them with the figures in the award letter.` : 'Use the figures in the award letter or on the school website.'}</p></div>
    <div class="fields"><label>Tuition rate<select name="rate">${opt('', 'Not sure', K.tuitionRate(c, s.state))}${Object.entries(K.RATES).map(([v, t]) => opt(v, t, K.tuitionRate(c, s.state))).join('')}</select></label>${moneyField('tuition', 'Tuition and fees', k.tuition)}${moneyField('housing', '<span id="hl">Housing and dining</span>', k.housing)}<div id="din">${moneyField('dining', 'Dining', k.dining)}</div>${moneyField('books', 'Books and supplies', k.books)}${moneyField('other', 'Travel and personal', k.other)}
    <label class="check wide"><input type="checkbox" name="split"${c.combined === false ? ' checked' : ''}>Enter housing and dining separately</label></div>
    <details><summary><b>Ratings</b> <span class="small muted">filled in for you, change only if you disagree</span></summary><div class="fields" style="margin-top:14px"><label>Academic rating, 0 to 100<input type="number" min="0" max="100" name="academicScore" value="${c.academicScore ?? ''}"></label><label>U.S. News rank<input type="number" min="1" max="999" name="usNews" value="${c.usNews ?? ''}"></label>
    <label>Soccer rating, 0 to 100 <small>Leave blank to use last season</small><input type="number" min="0" max="100" name="soccerScore" value="${o.soccerScore ?? ''}"></label><label>Track rating, 0 to 100 <small>Leave blank to use last season</small><input type="number" min="0" max="100" name="trackScore" value="${o.trackScore ?? ''}"></label></div></details>`,
    ready: f => { const sync = () => { $('#din', f).hidden = !f.split.checked; $('#hl', f).textContent = f.split.checked ? 'Housing' : 'Housing and dining'; const off = ['offered', 'accepted', 'declined'].includes(f.status.value); $('#od', f).hidden = !off; if (off && !f.dateOffered.value && f.status.value !== c.status) f.dateOffered.value = today(); }; f.onchange = e => { const pub = { in: c.tuitionIn, out: c.tuitionOut }[f.rate.value]; if (e.target.name === 'rate' && pub) f.tuition.value = Math.round(pub); if (e.target.name === 'split' && !f.split.checked && f.dining.value) { f.housing.value = (+f.housing.value || 0) + (+f.dining.value); f.dining.value = ''; } sync(); }; sync(); },
    onSave: async v => {
      const split = !!v.split, n = x => x === '' || x == null ? null : Number(x), costs = Object.fromEntries(NUMS.map(x => [x, n(v[x]) || 0]));
      if (!split) costs.dining = 0;
      // Remembers what each changed cost was before, so the college page can mark it. Putting the old figure back clears the mark.
      const edited = {}, sameRate = v.rate === K.tuitionRate(c, s.state);
      for (const x of NUMS) { const old = Math.round(k[x] || 0), prior = c.edited?.[x];
        if (costs[x] === old && sameRate) { if (prior != null) edited[x] = prior; continue; }
        const was = Math.round((x === 'tuition' && { in: c.tuitionIn, out: c.tuitionOut }[v.rate]) || (prior ?? old));
        if (costs[x] !== was && (was || c.costSource || c.edited)) edited[x] = was; }
      const next = { ...c, name: v.name.trim(), city: v.city.trim(), state: v.state, status: v.status, dateApplied: v.dateApplied, dateOffered: ['offered', 'accepted', 'declined'].includes(v.status) ? v.dateOffered : '', costs, edited: Object.keys(edited).length ? edited : null, rate: v.rate, combined: !split,
        academicScore: n(v.academicScore), usNews: n(v.usNews), override: { soccerScore: n(v.soccerScore), trackScore: n(v.trackScore) } };
      if (next.usNews !== (c.usNews ?? null)) { next.usNewsSource = 'entered by your family'; }
      if (c.costSource && NUMS.some(x => costs[x] !== Math.round((x === 'tuition' && { in: c.tuitionIn, out: c.tuitionOut }[v.rate]) || k[x] || 0))) next.costSource = '';
      const [id] = await saveWithOneYes(s, next); await reload(c.id ? 'Changes saved' : 'College added'); if (!c.id) go('college-' + id);
    },
    danger: c.id && 'Delete college', onDanger: () => { ask(`Delete ${esc(c.name)}?`, 'This also removes the scholarships from this college. It cannot be undone.', 'Delete college', async () => { await store.deleteCollege(s, c.id); go(isStudent() ? 'dashboard' : 'student-' + s.id); await reload('College deleted'); }); } });
}
// A student can accept one college. Accepting another moves the first back to Offered.
const saveWithOneYes = (s, c) => store.saveColleges(s.id, [c, ...(c.status === 'accepted' ? s.colleges.filter(x => x.id !== c.id && x.status === 'accepted').map(x => ({ ...x, status: 'offered' })) : [])]);

const rating = (name, val, tier, score, detail) => `<div class="rate"><div class="top"><h3>${name}</h3><span class="val">${esc(tier || val)}</span></div>${score != null ? `<div class="meter" role="img" aria-label="${score} out of 100"><i style="width:${score}%"></i></div>` : ''}<p class="small muted">${detail}</p></div>`;
const prog = (s, c, sport) => K.program(c.schoolId ? L.school(c.schoolId) : null, sport, s.side, L.teams(), c.override || {});
// Published facts about the student's major at one college.
const majorInfo = (s, c) => hasMajor(s) ? K.majorAt(s.major, c.programs, c.schoolId && L.school(c.schoolId)) : null;
const majorRank = m => m.rank ? `No. ${m.rank} in ${K.AREAS[m.area]}, U.S. News 2027` : '';
const majorWord = m => m.rank ? 'No. ' + m.rank : m.own ? 'Offered' : m.looked ? 'Not listed' : 'No data yet';
const payText = p => p?.p ? `Typical pay ${p.y} year${p.y === 1 ? '' : 's'} after finishing: ${money(p.p)}` : 'Pay not reported';
function majorLines(m) {
  const out = [majorRank(m)];
  if (m.own) out.push(m.own.n != null ? `${m.own.n.toLocaleString('en-US')} bachelor’s degrees a year` : 'Offers this bachelor’s degree', payText(m.own), m.own.d ? `Typical federal debt ${money(m.own.d)}` : '');
  else if (m.looked) out.push('No bachelor’s degree in this field is reported', m.related.length ? 'Closest: ' + m.related.map(r => majorName(r.c) || r.t).join('; ') : '');
  return out.filter(Boolean).map(esc).join('. ') + (out.some(Boolean) ? '.' : '');
}
function majorBlock(s, c) {
  const m = majorInfo(s, c);
  if (!m) return `<div class="rate"><h3>Major</h3><p class="small muted">${s.major === 'undecided' ? `${esc(first(s))} is undecided. Choose a major on the dashboard to see rankings and graduate pay for it here.` : 'Choose a major on the dashboard to see rankings and graduate pay for it here.'}</p></div>`;
  return `<div class="rate"><div class="top"><h3>${esc(majorName(s.major))}</h3><span class="val">${majorWord(m)}</span></div><p class="small muted">${majorLines(m)}</p>${!m.looked && c.schoolId ? '<div><button id="progs">Look up this major</button></div>' : !m.looked ? '<p class="small muted">Major data needs a college picked from search, not entered by hand.</p>' : ''}</div>`;
}
// Deadlines on one line: past on the left, today in the middle, still to come on the right.
const andList = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0] || '';
const schoolOf = c => c.schoolId && L.school(c.schoolId);
const stateName = k => STATES.find(([v]) => v === k)?.[1] || k;
const dueOf = (s, list) => [...list.flatMap(c => K.deadlines(s, c, schoolOf(c), today())), ...(list === s.colleges ? [...K.stateAid(s, today(), stateName(s.state)), ...Fund.awardDates(s, today())] : [])];
const ahead = (s, list) => dueOf(s, list).filter(x => !x.done && x.date >= today());
// Saves deadlines as a calendar file, one event a day. A parent may have several students, so titles and deadlines start with the student's name.
function calendarForm(sets) {
  const names = sets.map(([s]) => first(s)), who = s => names.filter(n => n === first(s)).length > 1 ? s.name : first(s), site = store.demo ? '' : location.origin + location.pathname;
  const all = sets.flatMap(([s, list]) => ahead(s, list).map(x => ({ date: x.date, who: who(s), college: x.college, source: x.source, text: `${isStudent() ? '' : who(s) + ': '}${x.name}${x.college.name ? ', ' + x.college.name : ''}` })));
  const scope = sets.map(([s, list]) => s.id + (list === s.colleges ? '' : '-' + list[0].id)).sort().join('-');   // the same page replaces its own events, not another page's
  const events = [...new Set(all.map(x => x.date))].sort().map(date => {
    const due = all.filter(x => x.date === date).sort((a, b) => a.text.localeCompare(b.text)), many = due.length > 1, c = due[0].college;
    return { id: `${scope}-${date}`, date, due: many ? due.map(x => x.text) : [], title: many ? `${isStudent() ? '' : andList([...new Set(due.map(x => x.who))]) + ': '}${due.length} deadlines` : due[0].text,
      note: `${many ? due.map(x => '- ' + x.text).join('\n') + '\n\nCheck each date with the college or scholarship provider.' : `Check the date with ${c.name || (due[0].source === 'award' ? 'the scholarship provider' : 'your state aid office')}.`}${site ? `\n${site}#${!many && c.id ? 'college-' + c.id : 'dashboard'}` : ''}` }; });
  form({ title: 'Add deadlines to your calendar', save: 'Download calendar file', body: `<ul class="callist">${events.map(e => `<li><time datetime="${e.date}">${day(e.date)}</time><div>${esc(e.title)}${e.due.length ? `<ul>${e.due.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div></li>`).join('')}</ul>
    <label>Remind me<select name="r">${[['7,1', '1 week before and 1 day before'], ['7', '1 week before'], ['3', '3 days before'], ['1', '1 day before'], ['', 'No reminders']].map(([v, t]) => opt(v, t, '7,1')).join('')}</select></label>
    <div class="small muted howto"><p><b>Apple or Outlook:</b> open the file and add the events. Outlook keeps only the first reminder.</p><p><b>Google:</b> on a computer, open Google Calendar, then Settings, then Import &amp; export. Google may skip these reminders, so turn on notifications for that calendar first.</p><p>Deadlines on the same day share one event, listed in its description. This is a copy, so if a date changes here, delete the old event and download the file again.</p></div>`,
    onSave: async v => download(`boundfor-deadlines-${today()}.ics`, K.calendarFile(events, v.r ? v.r.split(',').map(Number) : []), 'text/calendar') });
}
function nextLine(s) {
  const n = K.nextUp(dueOf(s, s.colleges), today()); if (!n) return '';
  return `<p style="margin-top:12px"><b>Next deadline:</b> ${esc(n.name)}, ${n.college.id ? `<a href="#college-${esc(n.college.id)}">${esc(n.college.name)}</a>, ` : ''}${day(n.date)} (${K.awayText(K.dayGap(today(), n.date))})</p>`;
}
// What is left to do once an offer is accepted.
const stepsOf = (s, c) => K.nextSteps(s, c, schoolOf(c), today());
function stepsLine(s) {
  const c = s.colleges.find(c => c.status === 'accepted'), l = c ? stepsOf(s, c) : [], n = l.filter(x => x.done).length;
  return l.length ? `<p style="margin-top:6px"><b>Next steps:</b> ${n === l.length ? 'all done' : `${n} of ${l.length} done`}, <a href="#student-${esc(s.id)}">see the list</a></p>` : '';
}
function stepsSection(s, c, single) {
  const l = c ? stepsOf(s, c) : [], n = l.filter(x => x.done).length; if (!l.length) return '';
  const when = x => { if (x.auto) return x.open.length ? x.open.map(o => `<a href="#college-${esc(o.id)}">${esc(o.name)}</a>`).join('') : ''; if (!x.date) return x.done ? '' : '<span>No date yet</span>'; const gap = K.dayGap(today(), x.date);
    return x.done ? `<span>${day(x.date)}</span>` : `<span class="${gap < 0 ? 'late' : gap <= 14 ? 'near' : ''}">${gap < 0 ? 'Was due' : 'Due'} ${day(x.date)}, ${K.awayText(gap)}${x.usual ? '. Usual date, check your offer' : ''}</span>`; };
  return `<section class="nextup"><div class="head"><div><h2>Next steps${single ? '' : ` at ${esc(c.name)}`}</h2><p>${n === l.length ? 'All done' : `${n} of ${l.length} done`}</p></div><button id="steps">Edit steps</button></div>
  <ul class="todo">${l.map(x => `<li class="${x.done ? 'fin' : ''}"><label class="check"><input type="checkbox" data-step="${esc(x.key)}"${x.done ? ' checked' : ''}${x.auto ? ' disabled' : ''}><span>${esc(x.name)}${x.hint && !x.done ? `<small>${esc(x.hint)}</small>` : ''}</span></label><div class="small">${when(x)}</div></li>`).join('')}</ul></section>`;
}
function wireSteps(s, c) {
  if (!$('#steps')) return;
  $('#steps').onclick = () => stepsForm(s, c);
  page.querySelectorAll('[data-step]').forEach(b => b.onchange = async () => { const on = b.checked, key = b.dataset.step, x = stepsOf(s, c).find(x => x.key === key); b.disabled = true;
    try { await store.updateCollege(s.id, c.id, now => K.tickStep(now, x, on)); await reload(on ? 'Step done' : 'Step reopened');
      if (on && setFor(students.find(x => x.id === s.id) || s)) { folds.clear(); scrollTo(0, 0); route(); toast(`${first(s)} is all set for ${c.name}`); return; }
      page.querySelector(`[data-step="${CSS.escape(key)}"]`)?.focus({ preventScroll: true }); }
    catch (e) { toast(problem(e)); b.checked = !on; b.disabled = false; } });
}
function stepsForm(s, c) {
  const st = c.steps || {}, seen = stepsOf(s, { ...c, steps: { ...st, skip: {} } }).filter(x => !x.auto);
  const line = x => `<div class="drow" data-k="${esc(x.key)}" data-own="${x.own ? 1 : ''}">${x.own ? `<label>Step<input name="n" maxlength="60" value="${esc(x.name)}"></label>` : `<div class="lab">${esc(x.name)}${x.usual ? '<small>Usual date</small>' : ''}</div>`}<label>Due date<input type="date" name="d" value="${esc(x.date)}"></label><label class="check"><input type="checkbox" name="f"${st.skip?.[x.key] ? ' checked' : ''}>${x.own ? 'Remove' : 'Not needed'}</label></div>`;
  form({ title: `Next steps at ${c.name}`, body: `<p class="small muted">Dates you add also show with the deadlines and in the calendar file.</p><div class="dlist">${seen.map(line).join('')}</div><div><button type="button" id="more">Add a step</button></div>`,
    ready: f => { $('#more', f).onclick = () => { $('.dlist', f).insertAdjacentHTML('beforeend', line({ key: 'x' + Math.random().toString(36).slice(2, 9), name: '', date: '', own: 1 })); $('.drow:last-child input', f).focus(); }; },
    onSave: async (v, f) => { const dates = { ...st.dates }, skip = {}, own = [], moved = {};
      for (const r of f.querySelectorAll('.drow')) { const k = r.dataset.k, d = $('[name=d]', r).value, off = $('[name=f]', r).checked, x = seen.find(x => x.key === k);
        if (r.dataset.own) { const n = $('[name=n]', r).value.trim(); if (off || !n && !d) continue; if (!n) throw new Error('Name each step you add.'); own.push({ id: k, name: n, date: d, done: !!x?.done }); continue; }
        if (off) skip[k] = true; if (d === x.date) continue; if (x.linked) moved[x.linked] = d; else dates[k] = d; }
      await store.updateCollege(s.id, c.id, now => ({ steps: { ...now.steps, done: now.steps?.done || {}, dates, skip, own }, ...(Object.keys(moved).length ? { dates: { ...now.dates, own: now.dates.own.map(o => o.id in moved ? { ...o, date: moved[o.id] } : o).filter(o => o.date) } } : {}) }));
      await reload('Steps saved'); } });
}
function timeline(s, colleges, single) {
  const now = today(), all = dueOf(s, colleges), groups = K.byDate(all), next = K.nextUp(all, now);
  const has = k => all.some(x => x.source === k), from = [has('published') && 'Common App’s 2026–27 list', has('aid') && 'college aid pages in December 2026', has('state') && 'Federal Student Aid’s 2027–28 state list', has('award') && 'scholarship providers'].filter(Boolean), year = K.entryYear(s, now);
  const stop = ([d, items]) => { const gap = K.dayGap(now, d), open = items.some(x => !x.done);
    return `<li class="${gap < 0 ? 'past' : 'ahead'}${gap >= 0 && open && gap <= 14 ? ' soon' : ''}${open ? '' : ' alldone'}"><time datetime="${esc(d)}">${day(d)}</time><i></i><span class="gap">${K.awayText(gap)}</span>${items.map(x => `<p class="${x.done ? 'fin' : ''}">${x.done ? '<span class="tick" aria-hidden="true">✓</span><span class="sr">Done: </span>' : ''}${esc(x.name)}${single ? '' : x.college.id ? `<a href="#college-${esc(x.college.id)}">${esc(x.college.name)}</a>` : x.source === 'award' ? `<a href="#scholarships-${esc(s.id)}">Scholarship</a>` : `<button class="text" id="stateaid">${x.done ? 'Mark as not done' : 'Mark as done'}</button>`}</p>`).join('')}</li>`; };
  const here = `<li class="now" aria-current="date"><time datetime="${now}">Today</time><i></i><strong>${day(now)}</strong>${next ? '' : '<span class="gap">Nothing due ahead</span>'}</li>`;
  const note = !all.some(x => x.source !== 'award') ? (all.length ? 'Scholarship dates come from the scholarship providers. ' : '') + (year !== K.DATES_FOR ? `Published dates for the class of ${year} are not out yet. Add dates from the college website.` : single ? 'No published dates for this college. Add them from its website.' : 'Dates show here as you add colleges.')
    : `Dates come from ${from.length ? andList(from) : 'your family'}. ${all.some(x => x.key === 'reply') ? 'May 1 is the usual date to reply and pay the deposit. Your offer letter has the exact one. ' : ''}Check each one with the college${has('award') ? ' or scholarship provider' : ''}.`;
  // Colleges with no aid date to show, and the CSS Profile outage while it matters.
  const live = colleges.filter(c => ['planning', 'applied', 'waitlisted', 'offered', 'accepted'].includes(c.status) && (c.status === 'accepted' || !s.colleges.some(o => o.status === 'accepted'))), css = live.filter(c => K.usesCSS(schoolOf(c)));
  const gone = year === K.DATES_FOR && !setFor(s) ? live.filter(c => !all.some(x => x.college.id === c.id && (/^aid/.test(x.key) || /financial aid|fafsa|css profile/i.test(x.name)))) : [];
  const cssGone = gone.filter(c => css.includes(c));
  const missing = !gone.length ? '' : single ? `<p class="small muted">No aid date on file for this college${cssGone.length ? ', which uses the CSS Profile as well as the FAFSA' : ''}. Look on its financial aid page and add it with Edit deadlines.</p>`
    : `<p class="small muted">No aid date on file for ${esc(andList(gone.map(c => c.name)))}.${cssGone.length ? ` ${esc(andList(cssGone.map(c => c.name)))} also ${cssGone.length > 1 ? 'use' : 'uses'} the CSS Profile.` : ''} Look on each college’s website, then open the college here to add the date.</p>`;
  const outage = css.length && year === K.DATES_FOR && now < '2027-03-01' ? `<p class="note small" style="margin-top:10px">The CSS Profile went offline in November 2026. College Board expects it back by January 15, 2027, and some colleges are moving their dates. Ask ${esc(andList(css.map(c => c.name)))} what to send. The FAFSA is not affected.</p>` : '';
  return `<section class="due"><div class="head"><div><h2>Deadlines</h2>${next ? `<p>Next: ${esc(next.name)}${single || !next.college.name ? '' : ' at ' + esc(next.college.name)}, <b>${K.awayText(K.dayGap(now, next.date))}</b></p>` : ''}</div><div class="actions">${single ? '<button id="dates">Edit deadlines</button>' : ''}${all.some(x => !x.done && x.date >= now) ? '<button id="cal">Add to calendar</button>' : ''}</div></div>
  <div class="track" tabindex="0" role="region" aria-label="Deadlines, oldest to newest"><ol>${groups.filter(([d]) => d < now).map(stop).join('')}${here}${groups.filter(([d]) => d >= now).map(stop).join('')}</ol></div><p class="small muted">${note}</p>${missing}${outage}</section>`;
}
// Puts today in the middle of the line when the line is wider than the screen.
function showToday() { const t = $('.track'), n = $('.now', t || document); if (t && n) t.scrollLeft = n.offsetLeft - (t.clientWidth - n.offsetWidth) / 2; }
addEventListener('resize', showToday);
function datesForm(s, c) {
  const list = K.deadlines(s, c, c.schoolId && L.school(c.schoolId), today()).filter(x => x.source !== 'step'), made = c.dates?.own || [];
  const line = x => `<div class="drow" data-k="${esc(x.key)}" data-own="${x.own ? 1 : ''}">${x.own ? `<label>Deadline<input name="n" list="kinds" maxlength="60" value="${esc(x.name)}"></label>` : `<div class="lab">${esc(x.name)}<small>${x.source === 'usual' ? 'Usual date' : x.source === 'published' ? 'Common App' : x.source === 'aid' ? 'From college aid pages' : 'Changed by your family'}</small></div>`}<label>Date<input type="date" name="d" value="${esc(x.date)}"></label><label class="check"><input type="checkbox" name="f"${x.done ? ' checked' : ''}${x.auto ? ' disabled' : ''}>Done</label></div>`;
  const auto = x => c.status !== 'planning' && x.key !== 'reply' && !/^aid/.test(x.key) || x.key === 'reply' && c.status === 'accepted';
  form({ title: `Deadlines at ${c.name}`, body: `<p class="small muted">Clear a date to remove it from the line.${c.status === 'accepted' ? ' Dates for next steps are under Edit steps.' : ''}</p><div class="dlist">${list.filter(x => !made.some(o => o.id === x.key)).map(x => line({ ...x, auto: auto(x) })).join('')}${made.map(o => line({ key: o.id, name: o.name, date: o.date, done: o.done, own: 1 })).join('')}</div><datalist id="kinds">${['Financial aid priority date', 'Scholarship application', 'Honors college application', 'Housing application', 'Enrollment deposit', 'Accept scholarship', 'Orientation sign-up', 'Final transcript'].map(k => `<option value="${k}">`).join('')}</datalist><div><button type="button" id="more">Add a deadline</button></div>`,
    ready: f => { const more = () => { $('.dlist', f).insertAdjacentHTML('beforeend', line({ key: 'x' + Math.random().toString(36).slice(2, 9), name: '', date: '', own: 1 })); }; $('#more', f).onclick = () => { more(); $('.drow:last-child input', f).focus(); }; if (!list.length) more(); },
    onSave: async (v, f) => { const dates = { set: { ...c.dates?.set }, done: { ...c.dates?.done }, own: [] };
      for (const r of f.querySelectorAll('.drow')) { const k = r.dataset.k, d = $('[name=d]', r).value, fin = $('[name=f]', r).checked;
        if (r.dataset.own) { const n = $('[name=n]', r).value.trim(); if (!n && !d) continue; if (!n) throw new Error('Name each deadline you add.'); if (d) dates.own.push({ id: k, name: n, date: d, done: fin }); continue; }
        if (d !== list.find(x => x.key === k).date) dates.set[k] = d; if (!$('[name=f]', r).disabled) dates.done[k] = fin; }
      await store.saveColleges(s.id, [{ ...c, dates }]); await reload('Deadlines saved'); } });
}

const rankText = c => c.usNews ? `No. ${c.usNews}${c.usNewsList ? ' among ' + esc(c.usNewsList) : ''}, U.S. News${c.usNewsSource === 'U.S. News 2027' ? ' 2027' : c.usNewsSource ? ` (${esc(c.usNewsSource)})` : ''}` : '';

function collegePage(s, c) {
  const b = K.yearBreakdown(c, s.scholarships), four = K.fourYears(c, s.scholarships, growth()), a = K.awardsFor(c, s.scholarships), known = K.hasCosts(c), k = c.costs || {};
  const ext = s.scholarships.filter(x => x.source === 'external'), open = K.isOpenOffer(c), who = s.side === 'm' ? "Men's" : "Women's", soc = prog(s, c, 'soccer'), tr = prog(s, c, 'track');
  const line = (t, v, key) => { const was = key ? c.edited?.[key] : null; return !v && was == null ? '' : was == null ? `<tr><td>${t}</td><td>${money(v)}</td></tr>` : `<tr><td>${t}<br><span class="small muted">${was ? `Changed by your family, was ${money(was)}` : 'Entered by your family'}</span></td><td><span class="changed">${money(v)}</span></td></tr>`; }, off = (cls, t, v) => v ? `<tr><td><i class="sw ${cls}"></i>${t}</td><td class="minus">−${money(v)}</td></tr>` : '';
  const sport = p => [p.status, p.score != null && `${p.score} out of 100`, p.detail].filter(Boolean).map(esc).join('. ') + '.';
  const m = c.measures || {}, pct = v => Math.round(v * 100) + '%';
  page.innerHTML = `<div class="band"><div class="wrap">${pathArt([c])}<a class="back" href="#${isStudent() ? 'dashboard' : 'student-' + esc(s.id)}">${esc(first(s))}’s colleges</a><h1>${esc(c.name)}</h1><p>${esc(place(c))}</p><div class="actions">${chip(c)}${c.dateOffered && K.hasOffer(c) ? `<span>Offered ${day(c.dateOffered)}</span>` : c.dateApplied ? `<span>Applied ${day(c.dateApplied)}</span>` : ''}</div>
  <div class="actions">${c.status === 'offered' ? `<button class="go" data-to="accepted">Accept this offer</button><button data-to="declined">Turn it down</button>` : c.status === 'planning' ? '<button class="go" id="sent">Mark as applied</button>' : ['applied', 'waitlisted'].includes(c.status) ? `<button class="go" id="offer">Record an offer</button>${s.colleges.some(o => o.status === 'accepted') ? '<button data-to="declined">Withdraw</button>' : ''}` : c.status === 'accepted' ? '<button data-to="offered">Undo acceptance</button>' : ''}<button id="edit">Edit college</button></div></div></div>
  <div class="wrap">${NOTE_VISIT(s)}${stepsSection(s, c, true)}<section><div class="cols"><div><div class="head"><h2>Freshman year</h2>${known ? KEY : ''}</div>${known ? `${bar(b)}<table style="margin-top:14px"><tbody>${line(`Tuition and fees<br><span class="small muted">${K.RATES[K.tuitionRate(c, s.state)] || 'In-state or out-of-state not set'}</span>`, k.tuition, 'tuition')}${line(c.combined === false ? 'Housing' : 'Housing and dining', k.housing, 'housing')}${line('Dining', k.dining, c.combined === false && 'dining')}${line('Books and supplies', k.books, 'books')}${line('Travel and personal', k.other, 'other')}
  <tr class="sum"><td>Total cost of attendance</td><td>${money(b.cost)}</td></tr>${off('merit', 'Merit scholarships from the school', b.merit)}${off('athletic', 'Athletic scholarships from the school', b.athletic)}${off('grant', 'Grants', b.grants)}${off('external', 'External scholarships', b.external)}
  <tr class="sum"><td>Left to pay</td><td class="big">${money(b.left)}</td></tr>${b.loans || b.work ? `${line('Loans offered<br><span class="small muted">Repaid later, with interest</span>', b.loans)}${line('Work-study offered<br><span class="small muted">Earned during the year, not guaranteed</span>', b.work)}<tr class="sum"><td>From savings and income<br><span class="small muted" style="font-weight:400">If you use all of the above</span></td><td>${money(b.cash)}</td></tr>` : ''}</tbody></table>${b.extra ? `<p class="note" style="margin-top:12px">Scholarships and grants are ${money(b.extra)} more than the cost. Ask the school how it handles the difference.</p>` : ''}<p class="small muted" style="margin-top:10px">${c.costSource ? `Published costs from ${esc(c.costSource)}. The award letter will have exact figures.` : c.edited ? 'Highlighted costs were changed by your family. The others stay as they were at the time.' : 'Costs entered by your family.'}</p>` : '<div class="empty"><h3>No costs yet</h3><p>Add tuition, housing and dining to see what is left to pay.</p><button class="go" id="addcost">Add costs</button></div>'}</div>
  <div><h2 style="margin-bottom:18px">School ratings</h2>${rating('Academics', 'Not rated', K.academicTier(c.academicScore), c.academicScore, [c.academicScore != null && `${c.academicScore} out of 100`, rankText(c), m.grad != null && `${pct(m.grad)} graduate`, m.admit != null && `${pct(m.admit)} admitted`].filter(Boolean).join('. ') || 'Add a rating with Edit college')}${majorBlock(s, c)}
  ${rating(`${who} soccer`, soc.has ? 'Not ranked' : 'None', soc.tier, soc.score, sport(soc))}${rating(`${who} track and field`, tr.has ? 'Not ranked' : 'None', tr.tier, tr.score, sport(tr))}</div></div></section>
  ${timeline(s, [c], true)}
  ${contactSection(c)}
  <section><div class="head"><h2>Scholarships at ${esc(c.name)}</h2><div class="actions"><button id="award">Add a scholarship</button></div></div>${a.school.length ? awardTable(a.school) : '<p class="muted">None from this school yet.</p>'}
  <h3 style="margin:26px 0 6px">External scholarships</h3>${ext.length ? `<p class="small muted">${open ? 'Included in what is left to pay here.' : 'These will count here once this college makes an offer.'}</p>${awardTable(ext)}` : '<p class="muted">None yet.</p>'}</section>
  ${aidSection(c)}${priceSection(s, c, b)}
  ${known ? `<section><h2>All four years</h2><p class="muted small" style="margin:6px 0 12px">Assumes costs rise ${growth()}% a year and every award is renewed as entered.${four.total.loans ? ` Loans offered come to <b>${money(four.total.loans)}</b> before interest.` : ''}</p>${yearsTable(s, c)}</section>` : ''}</div>`;
  wireSteps(s, c); showToday(); if ($('#dates')) $('#dates').onclick = () => datesForm(s, c); if ($('#cal')) $('#cal').onclick = () => calendarForm([[s, [c]]]);
  if ($('#sent')) $('#sent').onclick = () => form({ title: `Applied to ${c.name}`, save: 'Mark as applied', body: `<label>Date applied<input type="date" name="d" required max="${today()}" value="${today()}"></label>`, onSave: async v => { await store.saveColleges(s.id, [{ ...c, status: 'applied', dateApplied: v.d }]); await reload('Application recorded'); } });
  wireContacts(s, c);
  $('#aid').onclick = () => aidForm(s, c); page.querySelectorAll('[data-aid]').forEach(b => b.onclick = () => aidForm(s, c, c.aid.find(x => x.id === b.dataset.aid)));
  if ($('#price')) $('#price').onclick = async e => { e.target.disabled = true; try { const r = await L.details({ schoolId: c.schoolId, name: c.name }, settings.scorecardKey); if (r.error) throw r.error; if (!r.found) throw new Error('College Scorecard does not list this college.'); await store.updateCollege(s.id, c.id, now => L.refreshPatch(now, r, s.state)); await reload('Typical prices added'); } catch (x) { toast(problem(x)); e.target.disabled = false; } };
  if ($('#progs')) $('#progs').onclick = async e => { e.target.disabled = true; try { const p = await L.programs(c.schoolId, settings.scorecardKey); if (!p.length) throw new Error('College Scorecard lists no bachelor’s degrees for this college.'); await store.saveColleges(s.id, [{ ...c, programs: p }]); await reload('Major data added'); } catch (x) { toast(problem(x)); e.target.disabled = false; } };
  $('#edit').onclick = () => collegeEdit(s, c); if ($('#addcost')) $('#addcost').onclick = () => collegeEdit(s, c); $('#award').onclick = () => awardForm(s, { collegeId: c.id }); wireAwards(s);
  if ($('#offer')) $('#offer').onclick = () => form({ title: `Offer from ${c.name}`, save: 'Record offer', body: `<label>Date offered<input type="date" name="d" required max="${today()}" value="${today()}"></label>`, onSave: async v => { await store.saveColleges(s.id, [{ ...c, status: 'offered', dateOffered: v.d }]); await reload('Offer recorded'); } });
  page.querySelectorAll('[data-to]').forEach(b => b.onclick = async () => { const to = b.dataset.to, old = s.colleges.find(x => x.status === 'accepted' && x.id !== c.id), run = async () => { await saveWithOneYes(s, { ...c, status: to }); await reload({ accepted: `${first(s)} is bound for ${c.name}`, declined: c.status === 'offered' ? 'Offer turned down' : 'Application withdrawn', offered: 'Moved back to Offered' }[to]); };
    if (to === 'accepted' && old) ask('Switch schools?', `${esc(first(s))} already accepted ${esc(old.name)}. That offer will move back to Offered.`, 'Accept this offer', run); else try { await run(); } catch (e) { toast(problem(e)); } });
}

/* ---------- recruiting contacts ---------- */
const AREAS = ['Soccer', 'Track and field', 'Admissions', 'Financial aid', 'Other'];
const dial = t => String(t).replace(/(?!^\+)[^0-9,;]/g, '');
function contactSection(c, title = 'Recruiting contacts') {
  const list = c.contacts || [];
  return `<section><div class="head"><div><h2>${title}</h2>${list.length ? '' : '<p class="muted small">Optional. Keep coaches and admissions staff here so the family can find them.</p>'}</div><button id="person">Add a contact</button></div>${list.length ? `<ul class="people">${list.map(x => `<li><div class="top"><h3>${esc(x.name || x.area)}</h3><button class="text" data-person="${esc(x.id)}" aria-label="Edit ${esc(x.name || x.area)}">Edit</button></div>
    <p class="muted small">${esc([x.title, x.name || x.title ? x.area : ''].filter(Boolean).join(', '))}</p>${x.email ? `<p><a href="mailto:${esc(x.email)}">${esc(x.email)}</a></p>` : ''}${x.phone ? `<p><a href="tel:${esc(dial(x.phone))}">${esc(x.phone)}</a></p>` : ''}${x.last ? `<p class="small">Last contact ${day(x.last)}</p>` : ''}${x.note ? `<p class="small noted">${esc(x.note)}</p>` : ''}</li>`).join('')}</ul>` : ''}</section>`;
}
function wireContacts(s, c) { if ($('#person')) $('#person').onclick = () => contactForm(s, c); page.querySelectorAll('[data-person]').forEach(b => b.onclick = () => contactForm(s, c, c.contacts.find(x => x.id === b.dataset.person))); }
function contactForm(s, c, x = {}) {
  form({ title: x.id ? 'Edit contact' : `Contact at ${c.name}`, save: x.id ? 'Save changes' : 'Add contact', body: `<p class="small muted">Fill in what you have. A name, email or phone number is enough.</p><div class="fields"><label>Name<input name="name" maxlength="80" autocomplete="off" value="${esc(x.name)}"></label><label>For<select name="area">${AREAS.map(a => opt(a, a, x.area)).join('')}</select></label>
    <label>Job title<input name="title" maxlength="80" list="jobs" autocomplete="off" value="${esc(x.title)}"></label><label>Email<input name="email" type="email" maxlength="120" autocomplete="off" value="${esc(x.email)}"></label><label>Phone<input name="phone" type="tel" maxlength="40" autocomplete="off" value="${esc(x.phone)}"></label><label>Last contact<input name="last" type="date" value="${esc(x.last)}"></label>
    <label class="wide">Notes<textarea name="note" rows="3" maxlength="1000">${esc(x.note)}</textarea></label></div><datalist id="jobs">${['Head coach', 'Assistant coach', 'Recruiting coordinator', 'Sprints coach', 'Admissions counselor', 'Financial aid counselor'].map(j => `<option value="${j}">`).join('')}</datalist>`,
    onSave: async v => { const item = { id: x.id || 'p' + Math.random().toString(36).slice(2, 10), ...Object.fromEntries(Object.entries(v).map(([k, t]) => [k, t.trim()])) };
      if (!item.name && !item.email && !item.phone) throw new Error('Add a name, email or phone number.');
      await store.saveColleges(s.id, [{ ...c, contacts: x.id ? c.contacts.map(p => p.id === x.id ? item : p) : [...(c.contacts || []), item] }]); await reload(x.id ? 'Changes saved' : 'Contact added'); },
    danger: x.id && 'Delete contact', onDanger: async () => { await store.saveColleges(s.id, [{ ...c, contacts: c.contacts.filter(p => p.id !== x.id) }]); await reload('Contact deleted'); } });
}

/* ---------- grants, loans and work-study ---------- */
function aidSection(c) {
  const list = c.aid || [], order = ['grant', 'loan', 'work'];
  return `<section><div class="head"><div><h2>Grants, loans and work-study</h2><p class="muted small">From the award letter. Only grants lower what is left to pay.</p></div><button id="aid">Add from award letter</button></div>${list.length ? `<table class="list"><thead><tr><th>Name</th><th>Type</th><th>Each year</th><th>Total</th><th><span class="sr">Edit</span></th></tr></thead><tbody>${[...list].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)).map(x => { const y = K.awardYears(x); return `<tr><td><b>${esc(x.name)}</b></td><td>${esc(K.AID[x.kind])}</td><td>${y.every(v => v === y[0]) ? money(y[0]) + ' a year' : y.map(money).join(', ')}</td><td><b>${money(K.awardTotal(x))}</b></td><td><button class="text" data-aid="${esc(x.id)}" aria-label="Edit ${esc(x.name)}">Edit</button></td></tr>`; }).join('')}</tbody></table>` : '<p class="muted">None yet. When the award letter arrives, add each line here.</p>'}</section>`;
}
const AID_NAMES = { grant: ['Federal Pell Grant', 'Federal SEOG grant', 'State grant', 'College grant'], loan: ['Federal subsidized loan', 'Federal unsubsidized loan', 'Parent PLUS loan', 'State loan', 'Private loan'], work: ['Federal work-study', 'Campus job'] };
const AID_HELP = { grant: 'Never repaid, so it lowers what is left to pay.', loan: 'Repaid with interest. It does not lower the price.', work: 'Paid to the student as they work. It does not lower the bill.' };
function aidForm(s, c, x = {}) {
  let again = false;
  form({ title: x.id ? 'Edit aid' : `Aid from ${c.name}`, save: x.id ? 'Save changes' : 'Save', body: `<div class="fields"><label>Type<select name="kind">${Object.entries(K.AID).map(([k, t]) => opt(k, t, x.kind || 'grant')).join('')}</select></label><label>Name on the letter<input name="name" required maxlength="80" list="aidn" autocomplete="off" value="${esc(x.name)}"></label><p class="small muted wide" id="ah"></p><datalist id="aidn"></datalist></div>
    <div><h3>Amount each year</h3><p class="small muted">Award letters usually cover one year. Need-based aid is decided again each year, so add later years only if the college has promised them.</p></div><div class="fields four">${['Freshman', 'Sophomore', 'Junior', 'Senior'].map((t, i) => moneyField('y' + i, t, x.years?.[i])).join('')}</div><div class="actions" style="justify-content:space-between"><button type="button" class="text" id="same">Use freshman amount for all years</button>${x.id ? '' : '<label class="check"><input type="checkbox" id="again">Add another after this</label>'}</div>`,
    ready: f => { const kind = () => { $('#ah', f).textContent = AID_HELP[f.kind.value]; $('#aidn', f).innerHTML = AID_NAMES[f.kind.value].map(n => `<option value="${n}">`).join(''); }; f.kind.onchange = kind; kind(); $('#same', f).onclick = () => { for (const i of [1, 2, 3]) f['y' + i].value = f.y0.value; }; if ($('#again', f)) $('#again', f).onchange = e => again = e.target.checked; },
    onSave: async v => { const years = [0, 1, 2, 3].map(i => Number(v['y' + i]) || 0); if (!years.some(Boolean)) throw new Error('Enter an amount for at least one year.');
      const item = { id: x.id || 'a' + Math.random().toString(36).slice(2, 10), kind: v.kind, name: v.name.trim(), years }, aid = x.id ? c.aid.map(a => a.id === x.id ? item : a) : [...(c.aid || []), item];
      await store.saveColleges(s.id, [{ ...c, aid }]); await reload(x.id ? 'Changes saved' : `${item.name} added`); if (again) setTimeout(() => { const st = students.find(z => z.id === s.id); aidForm(st, st.colleges.find(z => z.id === c.id)); }); },
    danger: x.id && 'Delete', onDanger: async () => { await store.saveColleges(s.id, [{ ...c, aid: c.aid.filter(a => a.id !== x.id) }]); await reload('Deleted'); } });
}
function priceSection(s, c, b) {
  const p = c.netPrice, has = p?.some(v => v != null), top = Math.max(b.cost, ...(p || [])) || 1, out = K.tuitionRate(c, s.state) === 'out';
  const link = c.calcUrl ? `<a class="btn" href="${esc(L.safeUrl(c.calcUrl))}" target="_blank" rel="noopener">Open the college’s net price calculator</a>` : '<a class="btn" href="https://collegecost.ed.gov/net-price" target="_blank" rel="noopener">Find the college’s net price calculator</a>';
  return `<section><h2>What families typically pay</h2><p class="muted small" style="margin:6px 0 14px">Average price for one year after grants and scholarships, for students who received federal aid. An estimate only, and not used in the totals above.</p>
  ${has ? `${c.isPublic && out ? `<p class="note" style="margin-bottom:14px">These figures are for in-state students. ${esc(first(s))} would pay out-of-state tuition, so expect a higher price.</p>` : ''}<dl class="prices">${L.INCOMES.map(([, t], i) => `<div><dt>${t}</dt><dd class="meter"><i style="width:${p[i] != null ? 100 * Math.max(0, p[i]) / top : 0}%"></i></dd><dd><b>${p[i] != null ? money(Math.max(0, p[i])) : 'Not reported'}</b></dd></div>`).join('')}</dl><p class="small muted" style="margin:8px 0 16px">Yearly family income on the left. Source: College Scorecard${c.isPublic ? ', in-state students' : ''}.</p>`
    : p ? '<p style="margin-bottom:14px">Not reported for this college.</p>' : c.schoolId ? '<p style="margin-bottom:14px">Not looked up yet.</p>' : '<p style="margin-bottom:14px">Not available for colleges entered by hand.</p>'}
  <div class="actions">${link}${!p && c.schoolId ? '<button id="price">Look up typical prices</button>' : ''}</div><p class="small muted" style="margin-top:10px">The calculator uses your own finances, so it gives a closer estimate. BoundFor does not ask for or save your income.</p></section>`;
}

/* ---------- scholarships ---------- */
const awardTable = list => `<table class="list"><thead><tr><th>Name</th><th>Type</th><th>Each year</th><th>Total</th><th><span class="sr">Edit</span></th></tr></thead><tbody>${list.map(x => { const y = K.awardYears(x); return `<tr><td><b>${esc(x.name)}</b></td><td>${x.type === 'athletic' ? 'Athletic' : 'Merit'}</td><td>${y.every(v => v === y[0]) ? money(y[0]) + ' a year' : y.map(money).join(', ')}</td><td><b>${money(K.awardTotal(x))}</b></td><td><button class="text" data-award="${esc(x.id)}" aria-label="Edit ${esc(x.name)}">Edit</button></td></tr>`; }).join('')}</tbody></table>`;
const wireAwards = s => page.querySelectorAll('[data-award]').forEach(b => b.onclick = () => awardForm(s, s.scholarships.find(x => x.id === b.dataset.award)));
function awardForm(s, x = {}) {
  const from = x.source === 'external' ? 'external' : x.collegeId || (s.colleges.length ? '' : 'external');
  form({ title: x.id ? 'Edit scholarship' : 'Add a scholarship', save: x.id ? 'Save changes' : 'Add scholarship', body: `<div class="fields"><label class="wide">Scholarship name<input name="name" required maxlength="120" value="${esc(x.name)}"></label>
    <label>From<select name="from" required>${opt('', 'Choose', from)}${opt('external', 'External source', from)}${s.colleges.map(c => opt(esc(c.id), esc(c.name), from)).join('')}</select></label><label>Type<select name="type">${opt('merit', 'Merit', x.type)}${opt('athletic', 'Athletic', x.type)}</select></label></div>
    <div><h3>Amount each year</h3><p class="small muted">Enter 0 for years it does not cover.</p></div><div class="fields four">${['Freshman', 'Sophomore', 'Junior', 'Senior'].map((t, i) => moneyField('y' + i, t, x.years?.[i])).join('')}</div><div class="actions" style="justify-content:space-between"><button type="button" class="text" id="same">Use freshman amount for all years</button><p>Total <b class="big" id="sum" style="font-size:22px"></b></p></div>`,
    ready: f => { const ys = [0, 1, 2, 3].map(i => f['y' + i]), sum = () => $('#sum', f).textContent = money(ys.reduce((t, e) => t + (+e.value || 0), 0)); f.oninput = sum; sum(); $('#same', f).onclick = () => { ys.forEach(e => e.value = ys[0].value); sum(); }; },
    onSave: async v => { const years = [0, 1, 2, 3].map(i => Number(v['y' + i]) || 0); if (!years.some(Boolean)) throw new Error('Enter an amount for at least one year.'); const e = v.from === 'external';
      await store.saveScholarship(s.id, { id: x.id, name: v.name.trim(), type: v.type, source: e ? 'external' : 'school', collegeId: e ? '' : v.from, years }); await reload(x.id ? 'Changes saved' : 'Scholarship added'); },
    danger: x.id && 'Delete scholarship', onDanger: async () => { await store.deleteScholarship(s.id, x.id); await reload('Scholarship deleted'); } });
}

/* ---------- finding scholarships ---------- */
// Matching happens here in the browser. Nothing about the student leaves it except what the family saves to their own record.
const showNeed = () => settings.needAwards !== false;   // an administrator's choice, for every family
let looking = '';   // the student shown, kept while a parent moves between pages
function scholarshipsPage(id) {
  if (id && students.some(s => s.id === id)) looking = id;
  const s = isStudent() ? own() : students.find(x => x.id === looking) || deciding();
  if (!s) { page.innerHTML = '<div class="wrap"><section><h1>Scholarships</h1></section><section><div class="empty"><h3>Add a student first</h3><p>Scholarships are matched to one student at a time.</p><a class="btn go" href="#dashboard">Go to dashboard</a></div></section></div>'; return; }
  looking = s.id;
  const m = s.match, mine = Fund.tracked(s, today()), g = m ? Fund.matchAll(s, today(), stateName, showNeed()) : null, kids = students.filter(x => !x.visiting);
  const facts = m && [m.gpa && `${m.gpa} GPA`, m.gpaW && `${m.gpaW} weighted`, m.sat && `SAT ${m.sat}`, m.act && `ACT ${m.act}`, majorText(s), stateName(s.state), s.gradYear && `class of ${s.gradYear}`].filter(Boolean).join(', ');
  const fold = (key, title, list, note) => list.length ? `<details data-fold="${key}"${folds.has(key) ? ' open' : ''}><summary>${title} (${list.length})</summary><p class="small muted" style="margin-bottom:12px">${note}</p><ul class="finds">${list.map(r => findRow(s, r)).join('')}</ul></details>` : '';
  page.innerHTML = `<div class="wrap">${NOTE_VISIT(s)}<section>${s.visiting ? `<a class="back" href="#student-${esc(s.id)}">Back to ${esc(first(s))}’s record</a>` : ''}<h1>${isStudent() ? 'Scholarships' : `Scholarships for ${esc(first(s))}`}</h1><p class="small muted" id="fresh" style="margin-top:6px">Scholarship list last refreshed ${stamp(Fund.CHECKED)}</p>${!isStudent() && !s.visiting && kids.length > 1 ? `<div class="tabs" style="margin-top:18px">${kids.map(x => `<a class="btn${x.id === s.id ? ' go' : ''}" href="#scholarships-${esc(x.id)}"${x.id === s.id ? ' aria-current="true"' : ''}>${esc(first(x))}</a>`).join('')}</div>` : ''}
    ${m ? `<div class="head" style="margin:18px 0 0"><p class="muted">Matched on ${esc(facts)}.</p><button id="details">Edit details</button></div>` : ''}</section>
  ${m ? '' : `<section><div class="empty"><h2>See which scholarships fit</h2><p>Add ${isStudent() ? 'your' : `${esc(first(s))}’s`} GPA and a few other details, and BoundFor compares them with a list of ${Fund.LIST.filter(x => showNeed() || !Fund.needsNeed(x)).length} scholarships. It shows why each one fits and when it is due.</p><p class="small muted">Every detail is optional. They stay in ${isStudent() ? 'your' : 'this student’s'} record and are not sent to scholarship providers.</p><button class="go" id="start">Get started</button></div></section>`}
  ${mine.length ? `<section><div class="head"><div><h2>Tracked scholarships</h2><p class="muted small">These dates also show with the deadlines on the dashboard and in the calendar file.</p></div></div><ul class="tracks">${mine.map(trackRow).join('')}</ul></section>` : ''}
  ${m ? `<section><div class="head"><div><h2>Matches (${g.fit.length})</h2><p class="muted small">These fit the details entered. Check the amber labels yourself. The scholarship provider makes the final decision.</p></div></div>${g.fit.length ? `<ul class="finds">${g.fit.map(r => findRow(s, r)).join('')}</ul>` : '<p class="muted">Nothing on the list fits yet. Look at the ones below that need another detail.</p>'}</section>
  ${g.ask.length || g.no.length || g.closed.length ? `<section class="folds">${fold('sch-ask', 'Need another detail', g.ask, 'These could fit. Add the missing detail, or check the rule on the provider’s site.')}${fold('sch-no', 'Do not fit', g.no, 'At least one rule does not match the details entered.')}${fold('sch-closed', 'Closed for this class', g.closed, 'The deadline has passed for this graduation year.')}</section>` : ''}
  <section><p class="small muted">BoundFor is not affiliated with these scholarship providers. Rules and dates can change, so read the provider’s page before applying. Be wary of any scholarship that charges a fee to apply. High school counselors and local foundations know about awards that are not listed here.${showNeed() ? '' : ' Scholarships that require financial need are left out. BoundFor’s administrator chose this for every family.'}</p></section>` : ''}</div>`;
  wireFolds();
  if ($('#start')) $('#start').onclick = () => agreeForm(s); if ($('#details')) $('#details').onclick = () => detailsForm(s, m.agreed);
  const act = async (el, fn, msg) => { el.disabled = true; const y = scrollY; try { await fn(); await reload(msg); scrollTo(0, y); return true; } catch (x) { toast(problem(x)); el.disabled = false; } };
  const on = (key, fn) => page.querySelectorAll(`[data-${key}]`).forEach(b => fn(b, b.dataset[key], mine.find(t => t.id === b.dataset[key])));
  on('track', (b, k) => b.onclick = () => act(b, () => store.saveTracked(s.id, k, { name: Fund.LIST.find(x => x.id === k).name, status: 'plan' }), 'Added to tracked scholarships'));
  on('untrack', (b, k, t) => b.onclick = () => ask('Stop tracking this scholarship?', `${esc(t.name)} and its deadline will leave the dashboard.`, 'Remove', async () => { await store.deleteTracked(s.id, k); await reload('No longer tracked'); }));
  on('state', (b, k, t) => b.onchange = async () => { const v = b.value; if (!await act(b, () => store.saveTracked(s.id, k, { ...s.tracked[k], status: v }), 'Status saved')) { b.value = t.status; return; }
    if (v === 'won') awardForm(students.find(x => x.id === s.id) || s, { name: t.name, source: 'external' }); });   // the amount counts toward costs once it is entered
  on('when', (b, k, t) => b.onclick = () => form({ title: 'Deadline', body: `<label>Date<input type="date" name="d" required value="${esc(t.due)}"></label><p class="small muted">Use the date on the provider’s page for ${esc(t.name)}.</p>`, onSave: async v => { await store.saveTracked(s.id, k, { ...s.tracked[k], date: v.d }); await reload('Deadline saved'); },
    danger: t.own && t.x && 'Use the listed date', onDanger: async () => { const { date, ...rest } = s.tracked[k]; await store.saveTracked(s.id, k, rest); await reload('Deadline saved'); } }));
}
const siteLink = (url, name) => !url ? esc(name) : `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}<span class="sr">, opens the provider’s site</span></a>`;
const sayDue = (due, expected, closed) => { if (!due) return closed ? 'Only for younger students' : 'Date not posted yet'; const gap = K.dayGap(today(), due); return closed ? `Closed ${day(due)}` : expected ? `Around ${day(due)}` : `Due ${day(due)}, <span class="${gap >= 0 && gap <= 14 ? 'near' : ''}">${K.awayText(gap)}</span>`; };
function findRow(s, r) {
  const { x } = r, old = r.expected && !x.unsure;   // old: worked out from an earlier class, so notes about that round no longer apply
  return `<li><div class="what"><h3>${siteLink(x.url, x.name)}</h3><p class="small muted">${esc(x.by)}</p><p><b>${esc(x.amount)}</b></p>
    ${r.group === 'no' ? `<p class="small">${r.no.map(esc).join('. ')}.</p>` : r.group === 'closed' ? '' : `<ul class="why" aria-label="Why it fits">${r.why.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${r.ask.length ? `<p class="small"><b>Missing:</b> ${esc(andList(r.ask))}</p>` : ''}${r.flags.length ? `<ul class="flags" aria-label="Check these yourself">${r.flags.map(f => `<li>${f.kind === 'money' ? '<b>Money:</b> ' : ''}${esc(f.text)}</li>`).join('')}</ul>` : ''}${x.note && !old ? `<p class="small muted">${esc(x.note)}</p>` : ''}`}</div>
    <div class="do"><p class="due2">${sayDue(r.due, r.expected, r.closed)}</p>${old && r.due ? '<p class="small muted">Expected, from the last round</p>' : ''}${r.opens ? `<p class="small muted">Opens ${day(r.opens)}</p>` : ''}${['fit', 'ask'].includes(r.group) ? s.tracked?.[x.id] ? '<p class="small"><b>Tracked</b></p>' : `<button data-track="${x.id}" aria-label="Track ${esc(x.name)}">${r.due ? 'Track deadline' : 'Track'}</button>` : ''}</div></li>`;
}
const trackRow = t => `<li><div><b>${t.x ? siteLink(t.x.url, t.name) : esc(t.name)}</b><p class="small muted">${t.status === 'plan' && t.due && t.due < today() ? `Was due ${day(t.due)}` : t.status !== 'plan' && t.due ? `Deadline ${day(t.due)}` : sayDue(t.due, t.expected)} <button class="text" data-when="${esc(t.id)}" aria-label="${t.due ? 'Change' : 'Add'} the date for ${esc(t.name)}">${t.due ? 'Change' : 'Add date'}</button></p></div>
  <select data-state="${esc(t.id)}" aria-label="Status of ${esc(t.name)}">${Object.entries(Fund.TRACK).map(([k, n]) => opt(k, n, t.status)).join('')}</select><button class="text" data-untrack="${esc(t.id)}" aria-label="Stop tracking ${esc(t.name)}">Remove</button></li>`;
// Shown once per student, before anything can be entered. Nothing is saved until the details are.
function agreeForm(s) {
  const kid = isStudent();
  form({ title: 'Before you add these details', save: 'Agree and continue', body: `<p>BoundFor can keep ${kid ? 'your' : `${esc(first(s))}’s`} GPA, test scores, activities, ethnicity and citizenship. Every one is optional.</p>
    <ul class="losing"><li><b>Why:</b> only to show which scholarships may fit.</li><li><b>Who can see them:</b> ${kid ? 'you and each parent linked to you' : `${esc(first(s))} and each linked parent`}, and BoundFor’s administrators.</li><li><b>Where they go:</b> into ${kid ? 'your' : 'this student’s'} BoundFor record. They are not sent to scholarship providers or any search service.</li><li><b>Changing your mind:</b> you can edit or remove them at any time.</li></ul>
    <p class="small muted">BoundFor does not ask about family income. Scholarships with an income rule are labeled instead.${kid ? ' If you are under 18, check with a parent first.' : ''} The <a href="#privacy" target="_blank">Privacy page</a> has more.</p>
    <label class="check"><input type="checkbox" name="ok"><span>${kid ? 'I agree to BoundFor keeping these details.' : `I agree to BoundFor keeping these details${s.visiting ? ', and the family has said yes' : ` as ${esc(first(s))}’s parent or guardian`}.`}</span></label>`,
    onSave: async v => { if (!v.ok) throw new Error('Check the box to continue.'); setTimeout(() => detailsForm(s, { by: me.name, on: today() })); } });
}
function detailsForm(s, agreed) {
  const m = s.match || {}, n = (k, t, note, min, max, step) => `<label title="${note}">${t}<input type="number" name="${k}" title="${note}" min="${min}" max="${max}" step="${step}" inputmode="decimal" value="${esc(m[k] ?? '')}"></label>`;
  const picks = (k, title, note, list) => `<fieldset class="picks"><legend class="lab">${title}<small>${note}</small></legend><div class="chips">${Object.entries(list).map(([v, t]) => `<label><input type="checkbox" name="${k}" value="${v}"${(m[k] || []).includes(v) ? ' checked' : ''}>${t}</label>`).join('')}</div></fieldset>`;
  const d = form({ title: 'Scholarship details', save: 'Save details', body: `<p class="small muted">Fill in only what you want to. Major, state and graduation year come from ${isStudent() ? 'your profile' : `${esc(first(s))}’s details`}.</p>
    <div class="fields four">${n('gpa', 'GPA, unweighted', 'From 0 to 4.0', 0, 4, .01)}${n('gpaW', 'GPA, weighted', 'From 0 to 6.0, if the school gives one', 0, 6, .01)}${n('sat', 'SAT', 'From 400 to 1600', 400, 1600, 10)}${n('act', 'ACT', 'From 1 to 36', 1, 36, 1)}</div>
    ${picks('acts', 'Activities', 'Choose any that fit', Fund.ACTS)}
    ${picks('eth', 'Ethnicity', 'Optional. Some scholarships ask for it', Fund.ETH)}
    <label class="cit">Citizenship<small>Optional. Many scholarships ask for it</small><select name="cit">${opt('', 'Prefer not to say', m.cit || '')}${Object.entries(Fund.CIT).map(([k, t]) => opt(k, t, m.cit)).join('')}</select></label>`,
    onSave: async (v, f) => { const all = new FormData(f), val = k => v[k] === '' ? '' : Number(v[k]);
      await store.saveMatch(s.id, { gpa: val('gpa'), gpaW: val('gpaW'), sat: val('sat'), act: val('act'), acts: all.getAll('acts'), eth: all.getAll('eth'), cit: v.cit, agreed: agreed || { by: me.name, on: today() } }); await reload('Details saved'); },
    danger: s.match && 'Remove details', onDanger: () => { ask('Remove scholarship details?', `This deletes ${isStudent() ? 'your' : `${esc(first(s))}’s`} GPA, test scores, activities, ethnicity and citizenship from BoundFor, and the matches go away. Tracked scholarships stay. This can’t be undone.`, 'Remove details',
      async () => { await store.deleteMatch(s.id); d.close(); d.remove(); await reload('Details removed'); }); return false; } });
}

/* ---------- compare ---------- */
function comparePage() {
  const s = students.find(x => x.id === compare.sid) || deciding();
  if (!s || !s.colleges.length) { page.innerHTML = `<div class="wrap"><section><h1>Compare colleges</h1></section><section><div class="empty"><h3>Nothing to compare yet</h3><p>Add at least two colleges and they will line up here.</p><a class="btn go" href="#${s ? 'student-' + esc(s.id) : 'dashboard'}">Go to ${s ? 'colleges' : 'dashboard'}</a></div></section></div>`; return; }
  if (compare.sid !== s.id) compare = { sid: s.id, ids: new Set(order(s.colleges, s).slice(0, 4).map(c => c.id)) };
  const list = order(s.colleges, s).filter(c => compare.ids.has(c.id)), who = s.side === 'm' ? "Men's" : "Women's";
  const D = list.map(c => ({ c, b: K.yearBreakdown(c, s.scholarships), f: K.fourYears(c, s.scholarships, growth()).total, known: K.hasCosts(c), soc: prog(s, c, 'soccer'), tr: prog(s, c, 'track'), m: majorInfo(s, c) }));
  const row = (name, val, cell, low, word) => { const v = D.map(val), ok = v.filter(x => x != null), top = ok.length > 1 && new Set(ok).size > 1 ? (low ? Math.min : Math.max)(...ok) : null;
    return `<tr><th scope="row">${name}</th>${D.map((d, i) => `<td${v[i] != null && v[i] === top ? ' class="best"' : ''}>${cell(d)}${v[i] != null && v[i] === top ? `<em>${word}</em>` : ''}</td>`).join('')}</tr>`; };
  const none = () => null, fig = (a, b = '') => `<span class="fig">${a}</span>${b ? `<span class="small muted">${b}</span>` : ''}`, sport = p => { const say = l => esc(l.filter(Boolean).join('. ')), pts = p.score != null && p.score + ' out of 100';   // phones get the short form
    return fig(esc(p.tier || (p.has ? 'Not ranked' : 'None'))) + `<span class="small muted lg">${say([pts, p.has && p.status, p.has && p.detail])}</span><span class="small muted sm">${say([pts || p.has && p.status.replace('NCAA Division', 'Division')])}</span>`; };
  page.innerHTML = `<div class="wrap"><section><h1>Compare colleges</h1>${students.length > 1 ? `<div class="tabs" style="margin-top:18px">${students.map(x => `<button data-s="${esc(x.id)}" class="${x.id === s.id ? 'go' : ''}" aria-pressed="${x.id === s.id}">${esc(first(x))}</button>`).join('')}</div>` : ''}
  <div class="chips" style="margin-top:16px" role="group" aria-label="Colleges to compare">${order(s.colleges, s).map(c => `<label><input type="checkbox" value="${esc(c.id)}"${compare.ids.has(c.id) ? ' checked' : ''}>${esc(c.name)}</label>`).join('')}</div>${list.length ? '<div class="actions" style="margin-top:16px"><a class="btn" href="#print">Printable version</a></div>' : ''}</section>
  <section>${list.length ? `<div class="cmpwrap${list.length > 2 ? ' many' : ''}" style="--n:${list.length}"><div class="names" aria-hidden="true"><div>${D.map(d => `<a href="#college-${esc(d.c.id)}" tabindex="-1">${esc(d.c.name)}</a>`).join('')}</div></div><div class="scroll" tabindex="0" role="region" aria-label="Comparison"><table class="cmp"><thead><tr><th><span class="sr">Feature</span></th>${D.map(d => `<th scope="col"><a href="#college-${esc(d.c.id)}">${esc(d.c.name)}</a></th>`).join('')}</tr></thead><tbody>
  ${row('Status', none, d => chip(d.c))}${row('Location', none, d => esc(place(d.c)) || 'Not entered')}
  ${row('Total cost, freshman year', d => d.known ? d.b.cost : null, d => d.known ? fig(money(d.b.cost), K.RATES[K.tuitionRate(d.c, s.state)] || 'Tuition rate not set') : 'Not entered', true, 'Lowest cost')}
  ${row('Out of pocket, freshman year', d => d.known ? d.b.left : null, d => d.known ? fig(money(d.b.left), `after ${money(d.b.awards)} in <span class="lg">scholarships and grants</span><span class="sm">awards</span>`) + bar(d.b) : 'Not entered', true, 'Least to pay')}
  ${row('Out of pocket, four years', d => d.known ? d.f.left : null, d => d.known ? fig(money(d.f.left)) : 'Not entered', true, 'Least to pay')}
  ${D.some(d => d.b.loans || d.b.work) ? row('Loans and work-study, freshman year', none, d => d.b.loans || d.b.work ? `${d.b.loans ? fig(money(d.b.loans), 'in loans, repaid later') : ''}${d.b.work ? `<span class="small muted" style="display:block">${money(d.b.work)} in work-study</span>` : ''}` : 'None entered') : ''}
  ${row('Academics', d => d.c.academicScore ?? null, d => { const pts = d.c.academicScore != null && d.c.academicScore + ' out of 100', two = (pts, r) => [pts, r].filter(Boolean).join('. '); return fig(K.academicTier(d.c.academicScore) || 'Not rated') + `<span class="small muted lg">${two(pts, rankText(d.c))}</span><span class="small muted sm">${two(pts, d.c.usNews && `No. ${d.c.usNews}, U.S. News`)}</span>`; }, false, 'Highest rated')}
  ${hasMajor(s) ? row(esc(majorName(s.major)), d => d.m.rank, d => fig(majorWord(d.m), d.m.own ? esc(d.m.own.n != null ? `${d.m.own.n.toLocaleString('en-US')} degrees a year` : 'Bachelor’s offered') : d.m.related.length ? 'Closest: ' + esc(d.m.related.map(r => majorName(r.c) || r.t).join('; ')) : ''), true, 'Highest ranked') + row('Typical pay, same major', d => d.m.own?.p ?? null, d => d.m.own?.p ? fig(money(d.m.own.p), `${d.m.own.y} years after finishing`) : 'Not reported', false, 'Highest pay') : ''}
  ${row(who + ' soccer', d => d.soc.score, d => sport(d.soc), false, 'Highest rated')}${row(who + ' track and field', d => d.tr.score, d => sport(d.tr), false, 'Highest rated')}</tbody></table></div></div>
  <div style="margin-top:18px;display:grid;gap:8px">${KEY}${list.some(c => !K.isOpenOffer(c)) ? '<p class="small muted">External scholarships are not counted for colleges that have not made an offer.</p>' : ''}</div>` : '<p class="muted">Choose the colleges you want to see.</p>'}</section></div>`;
  const box = $('.cmpwrap .scroll'), names = $('.names'); if (box) { pinNav(); box.onscroll = () => names.scrollLeft = box.scrollLeft; }
  page.querySelectorAll('.chips input').forEach(i => i.onchange = () => { const y = scrollY; i.checked ? compare.ids.add(i.value) : compare.ids.delete(i.value); comparePage(); scrollTo(0, y); page.querySelector(`.chips input[value="${CSS.escape(i.value)}"]`)?.focus(); });
  page.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { compare = {}; const id = b.dataset.s, st = students.find(x => x.id === id); compare = { sid: id, ids: new Set(order(st.colleges, st).slice(0, 4).map(c => c.id)) }; comparePage(); });
}

/* ---------- printable comparison ---------- */
const PRINT_MAX = 6, prints = { shade: true, awards: false, school: true, sport: true };   // more columns than this get too narrow to read on paper
function printPage() {
  const s = students.find(x => x.id === compare.sid) || deciding(); if (!s || !s.colleges.length) return go('compare');
  if (compare.sid !== s.id) compare = { sid: s.id, ids: new Set(order(s.colleges, s).slice(0, 4).map(c => c.id)) };
  const all = order(s.colleges, s).filter(c => compare.ids.has(c.id)), list = all.slice(0, PRINT_MAX); if (!list.length) return go('compare');
  const who = s.side === 'm' ? 'Men’s' : 'Women’s';
  const D = list.map(c => ({ c, k: c.costs || {}, b: K.yearBreakdown(c, s.scholarships), f: K.fourYears(c, s.scholarships, growth()).total, a: K.awardsFor(c, s.scholarships), known: K.hasCosts(c), m: majorInfo(s, c) }));
  // low and high name the value to compare. The best one is shaded, the same as on Compare, unless every college ties.
  const row = (name, cell, cls = '', { low, high } = {}) => { const v = D.map(low || high || (() => null)), ok = v.filter(x => x != null), top = prints.shade && ok.length > 1 && new Set(ok).size > 1 ? (low ? Math.min : Math.max)(...ok) : null;
    return `<tr class="${cls}"><th scope="row">${name}</th>${D.map((d, i) => `<td${top != null && v[i] === top ? ' class="best"' : ''}>${cell(d) || '<span class="nil">None</span>'}${top != null && v[i] === top ? '<span class="sr">Best in this row</span>' : ''}</td>`).join('')}</tr>`; };
  const group = t => `<tr class="grp"><th colspan="${list.length + 1}" scope="colgroup">${t}</th></tr>`, cost = f => d => d.known ? f(d) : 'Not entered', some = f => D.some(f), minus = v => v ? '−' + money(v) : '', sub = t => t ? `<small>${t}</small>` : '';
  const sport = p => esc(p.tier || (p.has ? 'Not ranked' : 'No team')) + sub([p.score != null && `${p.score} out of 100`, p.has && p.status && esc(p.status.replace('NCAA Division', 'Division'))].filter(Boolean).join('</small><small>'));
  const total = y => K.awardYears({ years: y }).reduce((t, v) => t + v, 0);
  const awards = d => [...d.a.school, ...d.a.external].map(x => `${esc(x.name)}<small>${x.source === 'external' ? 'External' : x.type === 'athletic' ? 'Athletic' : 'Merit'}, ${money(total(x.years))}</small>`).concat((d.c.aid || []).map(x => `${esc(x.name)}<small>${K.AID[x.kind]}, ${money(total(x.years))}</small>`)).map(t => `<div>${t}</div>`).join('');
  page.innerHTML = `<div class="wrap noprint"><section><a class="back" href="#compare">Back to Compare</a><h1>Printable comparison</h1>
    <div class="chips" style="margin-top:16px" role="group" aria-label="What to include">${[['shade', 'Shade the best'], ['awards', 'List of awards'], ['school', 'Academics and major'], ['sport', 'Soccer and track']].map(([k, t]) => `<label><input type="checkbox" data-p="${k}"${prints[k] ? ' checked' : ''}>${t}</label>`).join('')}</div>
    <p class="small muted" style="margin-top:12px">For a request for more aid, you may want to leave out the ratings.${all.length > PRINT_MAX ? ` <b>Only the first ${PRINT_MAX} colleges fit.</b> Uncheck some on Compare to choose which.` : ''}</p>
    <div class="actions" style="margin-top:14px"><button class="go" id="doprint">Print or save as PDF</button><span class="small muted" id="fits"></span></div></section></div>
  <div class="sheetbox" tabindex="0" role="region" aria-label="Page preview"><article class="sheet${list.length > 3 ? ' tight' : ''}"><header><div><h2>${esc(s.name)}: college comparison</h2><p>${[s.gradYear && `Class of ${esc(s.gradYear)}`, hasMajor(s) && esc(majorName(s.major)), esc(place(s))].filter(Boolean).join(', ')}. Prepared ${day(today())}.</p></div><img src="img/logo.svg" alt="BoundFor"></header>
  <table><thead><tr><td></td>${D.map(d => `<th scope="col">${esc(d.c.name)}<small>${esc(place(d.c))}</small><small>${esc(K.STATUS[d.c.status])}${d.c.status === 'offered' && d.c.dateOffered ? ' ' + day(d.c.dateOffered) : ''}</small></th>`).join('')}</tr></thead><tbody>
  ${group('Freshman year')}${row('Tuition and fees', cost(d => money(d.k.tuition || 0) + sub({ in: 'In-state', out: 'Out-of-state', same: 'Same for all states' }[K.tuitionRate(d.c, s.state)])))}${row('Room and meals', cost(d => money((+d.k.housing || 0) + (+d.k.dining || 0))))}${row('Books and other', cost(d => money((+d.k.books || 0) + (+d.k.other || 0))))}${row('Total cost', cost(d => money(d.b.cost)), 'sum', { low: d => d.known ? d.b.cost : null })}
  ${some(d => d.b.merit) ? row('Merit awards', d => minus(d.b.merit)) : ''}${some(d => d.b.athletic) ? row('Athletic awards', d => minus(d.b.athletic)) : ''}${some(d => d.b.grants) ? row('Grants', d => minus(d.b.grants)) : ''}${some(d => d.b.external) ? row('External awards', d => minus(d.b.external)) : ''}
  ${row('Left to pay', cost(d => money(d.b.left)), 'sum left', { low: d => d.known ? d.b.left : null })}${some(d => d.b.loans) ? row('Loans offered', d => d.b.loans ? money(d.b.loans) : '') : ''}${some(d => d.b.work) ? row('Work-study', d => d.b.work ? money(d.b.work) : '') : ''}
  ${group('All four years')}${row('Total cost', cost(d => money(d.f.cost)))}${row('Awards', cost(d => minus(d.f.awards)))}${row('Left to pay', cost(d => money(d.f.left)), 'sum left', { low: d => d.known ? d.f.left : null })}
  ${prints.awards ? group('Awards') + row('Four-year amounts', awards, 'awd') : ''}
  ${prints.school ? group('Academics') + row('Overall', d => esc(K.academicTier(d.c.academicScore) || 'Not rated') + sub([d.c.academicScore != null && `${d.c.academicScore} out of 100`, d.c.usNews && `No. ${d.c.usNews}, U.S. News`].filter(Boolean).join('</small><small>')), '', { high: d => d.c.academicScore ?? null }) + (hasMajor(s) ? row(esc(majorName(s.major)), d => majorWord(d.m), '', { low: d => d.m.rank ?? null }) + (some(d => d.m.own?.p) ? row('Typical pay', d => d.m.own?.p ? money(d.m.own.p) + sub(`${d.m.own.y} years after`) : 'Not reported', '', { high: d => d.m.own?.p ?? null }) : '') : '') : ''}
  ${prints.sport ? group('Athletics') + row(who + ' soccer', d => sport(prog(s, d.c, 'soccer')), '', { high: d => prog(s, d.c, 'soccer').score ?? null }) + row(who + ' track and field', d => sport(prog(s, d.c, 'track')), '', { high: d => prog(s, d.c, 'track').score ?? null }) : ''}</tbody></table>
  <p class="fine">${prints.shade && list.length > 1 ? 'Shading marks the best figure in a row. ' : ''}Four-year figures assume costs rise ${growth()}% a year and every award is renewed as entered. ${some(d => d.b.loans) ? 'Loans must be repaid and are not taken off the price. ' : ''}${list.some(c => !K.isOpenOffer(c)) && s.scholarships.some(x => x.source === 'external') ? 'External scholarships count only where the college has made an offer. ' : ''}Costs are published or entered by the family. The college’s award letter has the exact figures.${prints.school && some(d => d.m.own?.p) ? ' Typical pay is for graduates of the same major.' : ''}</p></article></div>`;
  const cs = getComputedStyle($('.sheet')), tall = $('.sheet').clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  $('#fits').textContent = tall <= 9.9 * 96 ? 'Fits on one letter-size page' : `Takes about ${Math.ceil(tall / (9.9 * 96))} pages. Leave something out above to shorten it`;
  $('.sheet').insertAdjacentHTML('afterbegin', `<style>@page{size:letter portrait;margin:.45in}</style>`);
  page.querySelectorAll('[data-p]').forEach(i => i.onchange = () => { const y = scrollY; prints[i.dataset.p] = i.checked; printPage(); scrollTo(0, y); page.querySelector(`[data-p=${i.dataset.p}]`).focus(); });
  $('#doprint').onclick = () => { const was = document.title; let began = false; addEventListener('beforeprint', () => { began = true; }, { once: true }); addEventListener('afterprint', () => { document.title = was; }, { once: true });
    document.title = `${first(s)} college comparison`;   // becomes the PDF's file name
    print(); setTimeout(() => { if (!began) { document.title = was; toast(firebaseConfig ? 'Printing did not open. Try your browser’s Print command' : 'Printing works on the live site, not in this preview'); } }, 800); };
}

/* ---------- profile ---------- */
// Why this parent cannot delete a student, or nothing when they can.
function whyNot(s) {
  if (K.canDelete(s, user.uid)) return '';
  const maker = s.parentUids.includes(s.createdBy) && (s.parentNames?.[s.createdBy] || 'the parent who created this record'), kid = s.studentUid && first(s);
  if (maker) return `Only ${s.parentNames?.[s.createdBy] ? maker + ', who created this record,' : maker}${kid ? ` or ${kid}` : ''} can delete it.`;
  if (kid) return `Only ${kid} can delete it, by deleting their own account.`;
  return 'The parent who created this record is no longer linked. You can delete it if you become the only parent linked.';
}
function profilePage() {
  const s = isStudent() && own(), kids = isStudent() ? [] : students, swap = !admin || s ? '' : adminOnly() ? 'parent' : students.length ? '' : 'admin';
  page.innerHTML = `<div class="wrap"><section><h1>Your profile</h1>${me.lastLogin ? `<p class="muted" id="last">Last login: ${esc(moment(me.lastLogin))}</p>` : ''}</section><section><form id="pf" class="fields" novalidate style="max-width:680px">${adminOnly() ? `<label>Name<input name="name" required pattern=".*\\S.*" title="Enter a name" maxlength="80" autocomplete="name" value="${esc(me.name)}"></label>` : personFields(me)}<label>Email<input value="${esc(user.email)}" readonly></label>${s ? sideField(s.side) + majorField(s.major) + yearField(s.gradYear) : ''}<p class="err wide" role="alert"></p><div class="actions wide"><button class="go">Save changes</button></div></form></section>
  ${s ? `<section>${familyAccess(s)}</section>` : ''}
  <section class="zone"><div><h2>Export my data</h2><p class="muted small">${isStudent() ? 'Downloads a copy of your profile and everything in your record.' : adminOnly() ? 'Downloads a copy of your own profile.' : 'Downloads a copy of your profile and everything for each student linked to you.'} It’s an Excel file, which Numbers and Google Sheets can open too.</p></div><button id="mine">Export my data</button></section>
  ${kids.length ? `<section id="kids"><h2>Delete a student</h2><p class="muted small" style="margin:4px 0 10px">Removes every college, cost, scholarship and scholarship detail, for everyone linked. This cannot be undone.</p><ul class="wipes">${kids.map(x => { const no = whyNot(x); return `<li data-kid="${esc(x.id)}"><div>${esc(x.name)}${no ? `<p class="small muted">${esc(no)} To remove only yourself, use Family access on <a href="#student-${esc(x.id)}">${esc(first(x))}’s dashboard</a>.</p>` : ''}</div>${no ? '' : `<button class="danger" data-wipe="${esc(x.id)}" aria-label="Delete ${esc(x.name)}">Delete</button>`}</li>`; }).join('')}</ul></section>` : ''}
  ${swap ? `<section class="zone"><div><h2>${swap === 'admin' ? 'Administrator only' : 'Also a parent?'}</h2><p class="muted small">${swap === 'admin' ? 'You have no students linked. If you only run BoundFor, switch to an account without the parent pages.' : 'Switch to an account with a dashboard for your own students. You stay an administrator.'}</p></div><button id="swap">${swap === 'admin' ? 'Switch to administrator only' : 'Add the parent pages'}</button></section>` : ''}
  <section class="zone"><div><h2>Delete my account</h2><p class="muted small">${isStudent() ? 'Removes your sign-in and everything in your record, for everyone linked.' : adminOnly() ? 'Removes your sign-in, profile and administrator access.' : 'Removes your sign-in and your link to each student.'} This cannot be undone.</p></div><button class="danger" id="bye">Delete my account</button></section></div>`;
  if (s) wireFamily(s);
  if (swap) $('#swap').onclick = async e => { e.target.disabled = true; try { const next = { ...me, role: swap }; await store.saveProfile(next); me = next; history.replaceState(null, '', '#dashboard'); await reload(swap === 'admin' ? 'Switched to administrator only' : ''); } catch (x) { toast(problem(x)); e.target.disabled = false; } };
  $('#mine').onclick = exportMine; page.querySelectorAll('[data-wipe]').forEach(b => b.onclick = () => deleteForm(students.find(x => x.id === b.dataset.wipe)));
  $('#bye').onclick = () => accountForm().catch(x => toast(problem(x)));
  const f = $('#pf'); f.onsubmit = async e => { e.preventDefault(); const err = $('.err', f), bad = [...f.elements].find(x => !x.checkValidity()); err.textContent = '';
    if (bad) { err.textContent = `${bad.closest('label').firstChild.textContent.trim()}: ${bad.validationMessage}`; bad.focus(); return; }
    const v = Object.fromEntries(new FormData(f)); try { me = { ...me, name: v.name.trim(), city: (v.city || '').trim(), state: v.state || '' }; await store.saveProfile(me); if (s) await store.updateStudent(s.id, { ...s, ...v }); await reload('Changes saved'); } catch (x) { err.textContent = problem(x); } };
}

// Everything saved for this person as an Excel file, one tab for each kind of record.
// Student codes are left out, because anyone with a code can join the family.
function mySheets() {
  const solo = isStudent(), who = s => solo ? '' : s.name, YEARS = ['Freshman', 'Sophomore', 'Junior', 'Senior'], name = { t: 'Student' };
  const M = t => ({ t, k: 'money' }), D = t => ({ t, k: 'date' }), N = t => ({ t, k: 'num' }), T = (t, w) => ({ t, w }), P = t => ({ t, k: 'pct' }), each = fn => students.flatMap(s => s.colleges.flatMap(c => fn(s, c)));
  const people = [...(solo ? [] : [[me.name, adminOnly() ? 'Administrator' : 'Parent', user.email, me.city, stateName(me.state), '', '', '', '', moment(me.lastLogin), moment(new Date())]]), ...students.map(s => [s.name, 'Student', s.email || (solo ? user.email : ''), s.city, stateName(s.state), s.gradYear, majorName(s.major) || 'Undecided', s.side === 'm' ? 'Men’s' : s.side === 'w' ? 'Women’s' : '', s.parentUids.map(u => s.parentNames?.[u] || 'Parent').join(', '), ...(solo ? [moment(me.lastLogin), moment(new Date())] : [])])];
  const team = p => [p.tier || (p.has ? 'Not ranked' : 'No team'), p.score, [p.has && p.status, p.has && p.detail].filter(Boolean).join('. ')];
  const colleges = students.flatMap(s => order(s.colleges, s).map(c => { const known = K.hasCosts(c), k = known ? c.costs : {}, b = known ? K.yearBreakdown(c, s.scholarships) : {}, f = known ? K.fourYears(c, s.scholarships, growth()).total : {}, m = c.measures || {};
    return [who(s), c.name, c.city, stateName(c.state), K.STATUS[c.status], c.dateApplied, c.dateOffered, { in: 'In-state', out: 'Out-of-state', same: 'Same for all states' }[K.tuitionRate(c, s.state)], k.tuition, known ? (+k.housing || 0) + (+k.dining || 0) : '', k.books, k.other, b.cost, b.merit, b.athletic, b.grants, b.external, b.left, b.loans, b.work, f.cost, f.awards, f.left, c.costSource,
      c.academicScore, c.usNews && `No. ${c.usNews}${c.usNewsList ? ' among ' + c.usNewsList : ''}`, m.grad, m.admit, majorInfo(s, c).own?.p, ...team(prog(s, c, 'soccer')), ...team(prog(s, c, 'track')), ...L.INCOMES.map((_, i) => c.netPrice?.[i]), c.calcUrl]; }));
  const awards = students.flatMap(s => [...s.scholarships.map(x => [who(s), x.name, x.type === 'athletic' ? 'Athletic scholarship' : 'Merit scholarship', x.source === 'external' ? 'External source' : s.colleges.find(c => c.id === x.collegeId)?.name, ...K.awardYears(x), K.awardTotal(x)]),
    ...s.colleges.flatMap(c => (c.aid || []).map(x => [who(s), x.name, K.AID[x.kind], c.name, ...K.awardYears(x), K.awardTotal(x)]))]);
  return [
    { name: 'People', rows: people, cols: [T('Name'), T('Role'), T('Email'), T('City'), T('State'), { t: 'High school graduation', k: 'year' }, T('Intended major'), T('Ratings shown'), T('Linked parents'), T('Your last login', 28), T('Your last use', 28)] },
    { name: 'Colleges', rows: colleges, freeze: solo ? 1 : 2, cols: [name, T('College', 44), T('City'), T('State'), T('Status'), D('Date applied'), D('Date offered'), T('Tuition rate', 18), M('Tuition and fees'), M('Housing and dining'), M('Books and supplies'), M('Travel and personal'), M('Total cost, freshman year'), M('Merit scholarships'), M('Athletic scholarships'), M('Grants'), M('External scholarships'), M('Left to pay, freshman year'), M('Loans offered'), M('Work-study offered'), M('Total cost, four years'), M('Awards, four years'), M('Left to pay, four years'), T('Source of costs'),
      N('Academic rating, of 100'), T('U.S. News rank'), P('Graduation rate'), P('Admission rate'), M('Typical pay, same major'), T('Soccer', 13), N('Soccer rating, of 100'), T('Soccer details', 40), T('Track and field', 13), N('Track rating, of 100'), T('Track details', 40), ...L.INCOMES.map(([, n]) => ({ t: `Typical price, income ${n[0].toLowerCase() + n.slice(1)}`, k: 'money', w: 17 })), T('Net price calculator', 34)] },
    { name: 'Scholarships and aid', rows: awards, freeze: solo ? 1 : 2, cols: [name, T('Award', 32), T('Type', 21), T('From', 44), ...YEARS.map(M), M('Four-year total')] },
    { name: 'Scholarship details', rows: students.filter(s => s.match).map(({ match: m, ...s }) => [who(s), m.gpa, m.gpaW, m.sat, m.act, (m.acts || []).map(k => Fund.ACTS[k]).join(', '), (m.eth || []).map(k => Fund.ETH[k]).join(', '), Fund.CIT[m.cit], m.agreed?.by, m.agreed?.on]), cols: [name, N('GPA, unweighted'), N('GPA, weighted'), N('SAT'), N('ACT'), T('Activities', 40), T('Ethnicity', 34), T('Citizenship', 20), T('Agreed by'), D('Agreed on')] },
    { name: 'Scholarships tracked', rows: students.flatMap(s => Fund.tracked(s, today()).map(t => [who(s), t.name, Fund.TRACK[t.status], t.due, t.expected ? 'Yes' : '', t.x?.url])), freeze: solo ? 1 : 2, cols: [name, T('Scholarship', 44), T('Status', 20), D('Deadline'), T('Expected date only'), T('Website', 44)] },
    { name: 'Deadlines', rows: students.flatMap(s => dueOf(s, s.colleges).sort((a, b) => a.date.localeCompare(b.date)).map(d => [who(s), d.date, d.name, d.college.name, d.done ? 'Yes' : 'No'])), cols: [name, D('Date'), T('Deadline', 34), T('College', 44), T('Done')] },
    { name: 'Next steps', rows: each((s, c) => stepsOf(s, c).map(t => [who(s), c.name, t.name, t.date, t.done ? 'Yes' : 'No'])), cols: [name, T('College', 44), T('Step', 38), D('Due'), T('Done')] },
    { name: 'Contacts', rows: each((s, c) => (c.contacts || []).map(p => [who(s), c.name, p.name, p.area, p.title, p.email, p.phone, p.last, p.note])), cols: [name, T('College', 44), T('Name'), T('For'), T('Job title'), T('Email'), T('Phone'), D('Last contact'), T('Notes', 48)] },
  ];
}
const exportMine = () => download(`boundfor-my-data-${today()}.xlsx`, workbook(mySheets()), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
async function accountForm() {
  if (admin && (await store.listAdmins()).length < 2) return ask('Add another administrator first', 'You are the only administrator. Without one, nobody can manage settings or backups. Add someone on the Admin page, then delete your account.', 'Go to Admin', async () => go('admin'));
  const plan = K.planLeave(students, user.uid), out = plan.filter(p => p.action === 'delete').map(p => p.student), stay = plan.filter(p => p.action === 'leave').map(p => p.student);
  const lose = [...new Set(out.flatMap(s => s.parentUids.filter(u => u !== user.uid).map(u => s.parentNames?.[u] || 'A linked parent')))], what = 'colleges, costs, scholarships, scholarship details, deadlines and contacts';
  const lines = [isStudent() ? `Your ${what}.${lose.length ? ` <b>${esc(andList(lose))}</b> will no longer see them.` : ''}` : out.length ? `Every record for <b>${esc(andList(out.map(s => s.name)))}</b>, because nobody else is linked: ${what}.` : '', 'Your profile and sign-in, and the copy saved on this device.', admin ? 'Your administrator access.' : ''].filter(Boolean);
  form({ title: 'Delete your account?', save: 'Delete my account', body: `<p>This deletes:</p><ul class="losing">${lines.map(t => `<li>${t}</li>`).join('')}</ul>${stay.length ? `<p><b>${esc(andList(stay.map(s => s.name)))}</b> will stay for the others who are linked. You will no longer see ${stay.length > 1 ? 'them' : esc(first(stay[0]))}.</p>` : ''}
    <p>It cannot be undone.${store.demo ? '' : ' Google will ask you to sign in once more.'} You may want a copy first.</p><div><button type="button" id="copyfirst">Export my data</button></div><label>Type ${esc(me.name)} to confirm<input name="n" autocomplete="off"></label>`,
    ready: f => { $('#copyfirst', f).onclick = exportMine; f.n.focus(); },
    onSave: async v => { if (v.n.trim().toLowerCase() !== me.name.trim().toLowerCase()) throw new Error('The name does not match.'); await store.deleteAccount(K.planLeave); if (store.demo) { history.replaceState(null, '', '#dashboard'); toast('Your account was deleted'); } } });
}

/* ---------- records, for administrators ---------- */
const NOTE_VISIT = s => s.visiting ? '<p class="note" style="margin-top:20px">You opened this record as an administrator. Anything you change here changes it for the family.</p>' : '';
async function recordsPage() {
  page.innerHTML = '<p class="loading">Loading records</p>';
  const [{ people, students: kids }, admins] = await Promise.all([store.listRecords(), store.listAdmins()]); if (location.hash !== '#records' && !adminOnly()) return;
  const az = (a, b) => (a.name || '').localeCompare(b.name || ''), linked = p => kids.filter(s => s.studentUid === p.id || (s.parentUids || []).includes(p.id)), boss = p => admins.includes((p.email || '').toLowerCase());
  people.sort(az); kids.sort(az);
  const who = s => { const l = [...s.parentUids.map(u => s.parentNames?.[u] || people.find(p => p.id === u)?.name || 'A parent'), ...(s.studentUid ? ['the student'] : [])]; return l.length ? 'Linked: ' + andList(l) : 'Nobody is linked'; };
  const row = (attrs, find, name, lines, buttons) => `<li ${attrs} data-find="${esc(find.join(' ').toLowerCase())}"><div>${esc(name)}${lines.filter(Boolean).map(t => `<p class="small muted">${esc(t)}</p>`).join('')}</div><div class="actions">${buttons}</div></li>`;
  page.innerHTML = `<div class="wrap"><section>${adminOnly() ? '' : '<a class="back" href="#admin">Back to Admin</a>'}<h1>Records</h1><p class="muted">${plural(kids.length, 'student')} and ${plural(people.length, 'account')}</p>
    <label style="max-width:460px;margin-top:16px">Find a name or email<input type="search" id="find" autocomplete="off" placeholder="Name, email or city"></label></section>
  <section><h2>Students</h2><ul class="wipes recs">${kids.map(s => row(`data-kid="${esc(s.id)}"`, [s.name, s.email, s.city, ...Object.values(s.parentNames || {}), ...people.filter(p => linked(p).includes(s)).map(p => p.email)], s.name, [[place(s), s.gradYear && 'class of ' + s.gradYear, s.email].filter(Boolean).join(', '), who(s)], `<a class="btn" href="#student-${esc(s.id)}" aria-label="Open ${esc(s.name)}">Open</a><button class="danger" data-delkid="${esc(s.id)}" aria-label="Delete ${esc(s.name)}">Delete</button>`)).join('')}</ul><p class="muted none" hidden>No students match.</p></section>
  <section><h2>Accounts</h2><p class="small muted" style="margin:4px 0 10px">Everyone who has signed up.</p><ul class="wipes recs">${people.map(p => { const l = linked(p), mine = p.id === user.uid; return row('', [p.name, p.email, p.city, ...l.map(s => s.name)], p.name || 'No name', [[{ parent: 'Parent', student: 'Student', admin: 'Administrator only' }[p.role], boss(p) && p.role !== 'admin' && 'administrator', p.email, place(p)].filter(Boolean).join(', '), p.role === 'admin' ? '' : l.length ? 'Linked to ' + andList(l.map(s => s.name)) : 'No students linked', `Last active: ${moment(p.lastActive) || 'not recorded yet'}`, `Last login: ${moment(p.lastLogin) || 'not recorded yet'}`], mine ? '<span class="muted small">You</span>' : `<button data-editp="${esc(p.id)}" aria-label="Edit ${esc(p.name)}">Edit</button><button class="danger" data-delp="${esc(p.id)}" aria-label="Delete ${esc(p.name)}">Delete</button>`); }).join('')}</ul><p class="muted none" hidden>No accounts match.</p></section></div>`;
  $('#find').oninput = e => { const words = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); page.querySelectorAll('.recs').forEach(ul => { let n = 0; for (const li of ul.children) { li.hidden = !words.every(w => li.dataset.find.includes(w)); if (!li.hidden) n++; } ul.nextElementSibling.hidden = n > 0; }); };
  const on = (key, fn) => page.querySelectorAll(`[data-${key}]`).forEach(b => b.onclick = () => fn(b.dataset[key]));
  on('delkid', async id => { try { const s = await store.getStudent(id); s ? deleteForm(s) : await recordsPage(); } catch (x) { toast(problem(x)); } });
  on('editp', id => { const p = people.find(p => p.id === id); form({ title: `Edit ${p.name}`, save: 'Save changes', body: `<div class="fields">${p.role === 'admin' ? `<label>Name<input name="name" required maxlength="80" value="${esc(p.name)}"></label>` : personFields(p)}</div><p class="small muted">Their email comes from Google and cannot be changed here.${p.role === 'student' ? ' Open the student to change colleges, major or graduation year.' : ''}</p>`,
    onSave: async v => { if (!v.name.trim()) throw new Error('Enter a name.'); await store.savePerson(id, { name: v.name.trim(), city: (v.city || '').trim(), state: v.state || '' }); await recordsPage(); toast('Changes saved'); } }); });
  on('delp', id => { const p = people.find(p => p.id === id);
    if (boss(p)) return ask('Remove their administrator access first', `${esc(p.name)} is an administrator. Remove them under Administrators on the Admin page, then delete the account here.`, 'Go to Admin', async () => go('admin'));
    const plan = K.planLeave(linked(p), id), out = plan.filter(x => x.action === 'delete').map(x => x.student.name), stay = plan.filter(x => x.action === 'leave').map(x => x.student.name);
    form({ title: `Delete ${p.name}’s account?`, save: 'Delete account', body: `<p>This deletes their profile${out.length ? ` and every record for <b>${esc(andList(out))}</b>` : ''}.${stay.length ? ` <b>${esc(andList(stay))}</b> will stay for the others who are linked.` : ''} It cannot be undone.</p><label>Type ${esc(p.name)} to confirm<input name="n" autocomplete="off"></label>`,
      onSave: async v => { if (v.n.trim().toLowerCase() !== (p.name || '').trim().toLowerCase()) throw new Error('The name does not match.'); await store.deletePerson(K.planLeave, id, linked(p)); await recordsPage();
        const d = form({ title: 'Records deleted', save: '', body: `<p>One step is left. Their Google sign-in, which is only an email address, can be removed only in Firebase.</p><p>Open the list of sign-ins, search for <b>${esc(p.email)}</b>, and delete it from the menu at the end of the row.</p><p><a class="btn" href="${esc(store.signInsPage)}" target="_blank" rel="noopener">Open Firebase sign-ins</a></p><p class="small muted">If they asked for everything to be removed, delete old backup files too.</p>` }); $('.cancel', d).textContent = 'Done'; } }); });
}

/* ---------- admin ---------- */
function download(name, text, type) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast(store.demo ? 'Downloads work on the live site, not in this preview' : 'Download started');
}
// Nothing is backed up by itself, so administrators are reminded after a month.
const BACKUP_DAYS = 30, backupAge = () => settings.lastBackup ? K.dayGap(settings.lastBackup, today()) : null;
const backupDue = () => { const n = backupAge(); return n == null || n >= BACKUP_DAYS; };
function backupNote() {
  const n = backupAge(), when = n == null ? '' : `Last backup exported ${day(settings.lastBackup)}, ${n < 1 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'}.`;
  return backupDue() ? `<div class="note backup"><p><b>${n == null ? 'No backup has been exported yet.' : 'It’s time for a new backup.'}</b> ${when} Without one, records deleted by mistake cannot be brought back.</p><button id="dx2">Export backup (JSON)</button></div>` : `<p class="small muted" style="margin-top:8px">${when} The next one is due in ${plural(BACKUP_DAYS - n, 'day')}.</p>`;
}
function backupForm() {
  form({ title: 'Export a backup', save: 'Export backup', body: `<p>The file holds every family’s records, so it is locked with a password you choose here.</p>
    <label>Password <small>At least 12 characters</small><input name="p" type="password" minlength="12" maxlength="200" required autocomplete="new-password"></label><label>Password again<input name="q" type="password" required autocomplete="new-password"></label>
    <div class="actions" style="justify-content:flex-start"><button type="button" id="made">Make one for me</button><label class="check"><input type="checkbox" id="see">Show password</label></div>
    <p class="note"><b>Save the password in your password manager.</b> BoundFor does not keep it. If you lose it, nobody can open this backup.</p>`,
    ready: f => { const see = v => { $('#see', f).checked = v; f.p.type = f.q.type = v ? 'text' : 'password'; }; $('#see', f).onchange = e => see(e.target.checked);
      $('#made', f).onclick = () => { f.p.value = f.q.value = [K.makeCode(), K.makeCode()].join('').match(/.{4}/g).join('-'); see(true); f.p.focus(); f.p.select(); }; },
    onSave: async v => { if (v.p !== v.q) throw new Error('The two passwords do not match.');
      const box = await lock(await store.exportAll(), v.p); download(`boundfor-backup-${today()}.json`, JSON.stringify(box, null, 1), 'application/json');
      await store.saveSettings({ lastBackup: today() }); settings.lastBackup = today(); drawNav('admin'); await adminPage(); } });
}
function restoreForm() {
  let d = null;   // the chosen file, once it has been read
  form({ title: 'Import a backup', save: 'Import', body: '<p>Use a backup exported from this page.</p><label>File<input type="file" name="f" accept=".json" required></label><label id="pw" hidden>Password for this backup<input name="p" type="password" autocomplete="off"></label>',
    ready: f => { f.f.onchange = async () => { d = null; try { d = JSON.parse(await f.f.files[0].text()); } catch { /* reported on Import */ } $('#pw', f).hidden = !isLocked(d); if (isLocked(d)) f.p.focus(); }; },
    onSave: async v => { if (!d) throw new Error('That file is not a BoundFor backup.');
      if (isLocked(d) && !v.p) throw new Error('Enter the password for this backup.');
      const b = isLocked(d) ? await unlock(d, v.p) : d;
      if (b.app !== 'BoundFor' || !Array.isArray(b.students) || b.students.some(s => !s.id || !s.name || !/^[A-Z0-9]{8}$/.test(s.code) || !Array.isArray(s.parentUids))) throw new Error('That file is not a complete BoundFor backup.');
      if (b.settings) b.settings = { ...b.settings, lastBackup: settings.lastBackup || '' };   // when the last backup was made is not something to restore
      await store.importAll(b); settings = await store.getSettings(); if (b.ranks) await L.loadDirectory(b.ranks); await reload(`Imported ${plural(b.students.length, 'student')}`); } });
}
async function adminPage() {
  const [admins, invites] = await Promise.all([store.listAdmins(), store.listInvites()]);
  page.innerHTML = `<div class="wrap admin"><section><h1>Admin</h1>${backupNote()}</section>
  <section class="cols"><div><h2>Settings</h2><form id="set" class="fields" style="margin-top:16px" novalidate><label class="wide">College Scorecard key <small>Free from <a href="https://api.data.gov/signup/" target="_blank" rel="noopener">api.data.gov</a>. Without one, a shared key allows only a few lookups an hour.</small><input name="scorecardKey" autocomplete="off" value="${esc(settings.scorecardKey)}"></label><label>Yearly cost increase, %<input name="growth" type="number" min="0" max="15" step="0.1" value="${growth()}"></label><p class="err wide"></p><div class="actions wide"><button class="go">Save settings</button></div></form></div>
  <div><h2>Administrators</h2><p class="small muted" style="margin:6px 0 10px">Administrators can see and change every family’s records.</p><ul class="rows">${admins.map(a => `<li style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-top:1px solid var(--line);padding:4px 0"><span style="overflow-wrap:anywhere">${esc(a)}</span>${a === user.email.toLowerCase() ? '<span class="muted small">You</span>' : `<button class="text" data-ad="${esc(a)}">Remove</button>`}</li>`).join('')}</ul><div class="actions" style="margin-top:12px"><button id="addad">Add an administrator</button></div></div></section>
  <section><div class="head"><div><h2>Families’ records</h2><p class="small muted">Find, open, change or delete anyone’s record.</p></div><a class="btn" href="#records">Open records</a></div></section>
  <section><div class="head"><div><h2>Invitations</h2><p class="small muted">A new family needs one to sign up. After that, they add family members with the student code.</p></div><button id="ask">Create an invitation</button></div>${invites.length ? `<ul class="wipes">${invites.map(i => { const gone = i.expires < new Date().toISOString(); return `<li><div><b>${K.showCode(i.id)}</b>${i.note ? ` for ${esc(i.note.replace(/^for /i, ''))}` : ''}<p class="small muted">${i.left < 1 ? 'Used' : gone ? 'Expired ' + day(i.expires.slice(0, 10)) : `${i.places > 1 ? `${i.left} of ${i.places} places left` : 'Not used yet'}. Expires ${day(i.expires.slice(0, 10))}`}</p></div><div class="actions" style="flex-wrap:nowrap">${i.left > 0 && !gone ? `<button data-copy="${esc(i.id)}">Copy link</button>` : ''}<button class="text" data-uninvite="${esc(i.id)}">${i.left > 0 && !gone ? 'Cancel' : 'Remove'}</button></div></li>`; }).join('')}</ul>` : '<p class="muted">None yet.</p>'}</section>
  ${awardsAdmin()}
  <section><h2>College data</h2><p style="margin:8px 0 14px">Looks up every college again for all families: location, published costs, typical prices, academic measures, majors and U.S. News rank. ${settings.refreshed ? `Last refreshed ${day(settings.refreshed)}.` : ''}</p><div class="actions"><button id="rf">Refresh all colleges</button></div></section>
  <section><h2>Rankings</h2><p style="margin:8px 0 14px">Soccer ratings use the NCAA RPI for fall 2026 (75%) and win record (25%). Track ratings use the final FloTrack 2026 outdoor team rankings and the 2026 NCAA outdoor championship finish. U.S. News 2027 ranks by major cover business, computer science, economics, engineering, nursing and psychology, and only some schools. Update them after each season: download the file, change the numbers and import it. ${settings.ranksDate ? `Last imported ${day(settings.ranksDate)}.` : ''}</p><div class="actions"><button id="rx">Download rankings (CSV)</button><button id="ri">Import rankings (CSV)</button></div></section>
  <section><h2>All data</h2><p style="margin:8px 0 14px">The backup holds every family’s records and is locked with a password. Importing a backup adds its records and replaces any that share the same id. Nothing else is deleted.</p><div class="actions"><button id="dx">Export backup (JSON)</button><button id="di">Import backup (JSON)</button></div></section></div>`;
  $('#set').onsubmit = async e => { e.preventDefault(); const f = e.target, g = f.growth; if (!g.checkValidity() || g.value === '') { $('.err', f).textContent = 'Yearly cost increase should be between 0 and 15.'; return; } try { const v = { scorecardKey: f.scorecardKey.value.trim(), growth: Number(g.value) }; await store.saveSettings(v); Object.assign(settings, v); $('.err', f).textContent = ''; toast('Settings saved'); } catch (x) { $('.err', f).textContent = problem(x); } };
  const linkTo = code => location.origin + location.pathname + '?invite=' + code;
  const copyLink = async code => { try { await navigator.clipboard.writeText(linkTo(code)); toast('Invitation link copied'); } catch { form({ title: 'Invitation link', save: '', body: `<label>Copy this link<input readonly value="${esc(linkTo(code))}"></label>`, ready: f => $('input', f).select() }); } };
  $('#ask').onclick = () => form({ title: 'Create an invitation', save: 'Create invitation', body: `<label>Who is it for? <small>Optional, to help you keep track</small><input name="note" maxlength="60" autocomplete="off"></label><div class="fields"><label>How many families can use it<select name="places">${[1, 5, 10, 25, 50].map(n => opt(n, n === 1 ? '1 family' : n + ' families', 1)).join('')}</select></label><label>Works for<select name="days">${[[7, '7 days'], [30, '30 days'], [90, '90 days']].map(([n, t]) => opt(n, t, 30)).join('')}</select></label></div>`,
    onSave: async v => { const code = await store.createInvite({ note: v.note.trim(), places: Number(v.places), days: Number(v.days) }); await adminPage(); toast(`Invitation ${K.showCode(code)} created`); } });
  page.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => copyLink(b.dataset.copy));
  page.querySelectorAll('[data-uninvite]').forEach(b => b.onclick = async () => { b.disabled = true; try { await store.deleteInvite(b.dataset.uninvite); await adminPage(); toast('Invitation removed'); } catch (x) { toast(problem(x)); b.disabled = false; } });
  $('#addad').onclick = () => form({ title: 'Add an administrator', save: 'Add administrator', body: '<label>Google account email<input name="e" type="email" required></label><p class="small muted">They will be able to see, change and delete every record. When they first sign in, they can choose “Administrator only” if they aren’t a parent or student.</p>', onSave: async v => { await store.addAdmin(v.e); await adminPage(); toast('Administrator added'); } });
  page.querySelectorAll('[data-ad]').forEach(b => b.onclick = () => ask('Remove this administrator?', esc(b.dataset.ad), 'Remove', async () => { await store.removeAdmin(b.dataset.ad); await adminPage(); toast('Administrator removed'); }));
  const act = (id, fn) => $(id).onclick = async e => { e.target.disabled = true; try { await fn(); } catch (x) { console.error(x); toast(problem(x)); } e.target.disabled = false; };
  act('#rx', async () => download('boundfor-rankings.csv', L.ranksCSV(), 'text/csv'));
  $('#dx').onclick = backupForm; if ($('#dx2')) $('#dx2').onclick = backupForm;
  $('#di').onclick = restoreForm;
  act('#rf', refreshAll); wireAwardsAdmin();
  const fileForm = (title, note, accept, read) => form({ title, save: 'Import', body: `<p>${note}</p><label>File<input type="file" name="f" accept="${accept}" required></label>`, onSave: async (v, f) => { const t = await f.f.files[0].text(); await read(t); } });
  $('#ri').onclick = () => fileForm('Import rankings', 'This replaces all current rankings.', '.csv', async t => { const { ranks, count } = L.readRanksCSV(t); await store.saveRanks(ranks); await L.loadDirectory(ranks); await store.saveSettings({ ranksDate: today() }); settings.ranksDate = today(); await adminPage(); toast(`Rankings imported for ${count} schools`); });
}

/* ---------- the shared scholarship list, for administrators ---------- */
function awardsAdmin() {
  const n = Fund.LIST.filter(Fund.needsNeed).length;
  return `<section id="awards"><h2>Scholarships</h2><p class="small muted">${plural(Fund.LIST.length, 'scholarship')} on the list every family is matched with. Last refreshed ${stamp(Fund.CHECKED)}.</p>
  <label class="check" style="min-height:44px"><input type="checkbox" id="neednow"${showNeed() ? ' checked' : ''}><span>Include scholarships that require financial need</span></label><p class="small muted" style="padding-left:30px">${showNeed() ? `${n} on the list require it. Turn this off to hide them from every family.` : `${n} are hidden from every family.`} Ones that only consider need stay on the list, with a label. Families keep any they already track.</p></section>`;
}
function wireAwardsAdmin() {
  $('#neednow').onchange = async e => { const on = e.target.checked, v = { needAwards: on }; e.target.disabled = true;
    try { await store.saveSettings(v); Object.assign(settings, v); const y = scrollY; await adminPage(); scrollTo(0, y); toast(on ? 'Need-based scholarships included' : 'Need-based scholarships hidden'); $('#neednow').focus({ preventScroll: true }); }
    catch (x) { toast(problem(x)); e.target.checked = !on; e.target.disabled = false; } };
}

async function refreshAll() {
  const all = (await store.exportAll()).students.flatMap(s => s.colleges.map(c => ({ c, s }))), jobs = new Map();
  for (const x of all) if (x.c.schoolId) jobs.set(String(x.c.schoolId), [...(jobs.get(String(x.c.schoolId)) || []), x]);
  const hand = all.filter(x => !x.c.schoolId).length, n = jobs.size;
  if (!n) { toast('There are no colleges to refresh yet'); return; }
  let state = 'ready', stop = false;
  const d = form({ title: 'Refresh all colleges', save: 'Refresh', body: `<div class="rfsay"><p>This looks up ${plural(n, 'college')} and updates ${n === 1 ? 'it' : 'them'} for every family.</p><p style="margin-top:10px"><b>Kept as they are:</b> costs entered from an award letter, ratings a family changed, statuses, scholarships, aid, contacts and deadlines.</p>${hand ? `<p style="margin-top:10px">${plural(hand, 'college')} entered by hand will be skipped.</p>` : ''}${!settings.scorecardKey && !store.demo && n > 5 ? '<p class="note" style="margin-top:12px">No College Scorecard key is saved, so this may stop partway. Add your free key above first.</p>' : ''}</div>`,
    onSave: async () => {
      if (state === 'done') return true;
      state = 'busy'; const say = $('.rfsay', d); let i = 0, changed = 0, same = 0, halted = ''; const missed = [];
      $('.cancel', d).textContent = 'Stop';
      for (const [id, list] of jobs) {
        if (stop || !d.isConnected) break;
        const name = list[0].c.name; i++;
        say.innerHTML = `<p aria-live="polite">Looking up ${esc(name)}</p><div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${i}" style="margin-top:12px"><i style="width:${100 * i / n}%"></i></div><p class="small muted">${i} of ${n}</p>`;
        if (store.demo) { await new Promise(r => setTimeout(r, 350)); same += list.length; continue; }
        const r = await L.details({ schoolId: id, name }, settings.scorecardKey);
        if (r.error?.halt) { halted = r.error.message; i--; break; }
        if (!r.found) missed.push(name);
        for (const { c, s } of list) await store.updateCollege(s.id, c.id, now => L.refreshPatch(now, r, s.state)) ? changed++ : same++;
      }
      state = 'done'; const whole = i === n && !halted && !stop;
      if (whole && !store.demo) { await store.saveSettings({ refreshed: today() }); settings.refreshed = today(); }
      if (changed) students = await loadStudents();
      if (!d.isConnected) { toast(`Refresh stopped after ${i} of ${n} colleges`); return true; }
      say.innerHTML = store.demo ? `<p><b>Preview only.</b> The live app would have looked up ${plural(n, 'college')} here. Nothing was changed.</p>`
        : `<p><b>${whole ? 'Refresh finished.' : `Stopped after ${i} of ${n}.`}</b> ${plural(changed, 'saved college')} updated, ${same} already up to date.</p>${halted ? `<p class="note" style="margin-top:12px">${esc(halted)} Colleges already looked up were saved. Run it again later for the rest.</p>` : ''}${missed.length ? `<p style="margin-top:10px">Not found in College Scorecard: ${esc(missed.join(', '))}.</p>` : ''}`;
      $('.cancel', d).hidden = true; $('.go', d).textContent = 'Done'; if (whole) adminPage(); return false;
    } });
  $('.cancel', d).addEventListener('click', () => { stop = true; });
}

/* ---------- start ---------- */
document.addEventListener('visibilitychange', () => { if (!document.hidden && me) store.seen(); });   // coming back to an open app counts as using it
if (look) await store.signIn(look);
try { if (sessionStorage.getItem('bf-deleted')) { sessionStorage.removeItem('bf-deleted'); toast('Your account was deleted'); } } catch { /* only a message */ }
store.onUser(async u => {
  user = u; me = null; students = []; admin = false; compare = {};
  if (!u) return route();
  page.innerHTML = '<p class="loading">Opening your dashboard</p>';
  try {
    let ranks; [me, admin, students, settings, ranks] = await Promise.all([store.getProfile(), store.isAdmin(), store.listStudents(), store.getSettings(), store.getRanks()]);
    if (look) admin = false;   // the Admin page is not part of the visitor preview
    await L.loadDirectory(ranks); await route();
  } catch (e) { console.error(e); page.innerHTML = `<div class="wrap"><section><h1>Your data did not load</h1><p style="margin:14px 0">${esc(problem(e))}</p><button onclick="location.reload()">Reload</button></section></div>`; }
});
