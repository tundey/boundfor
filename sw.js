// Lets BoundFor be installed and opened without a connection.
// Our own files: newest version from the network, saved copy if the network fails or is slow.
// Student records are not handled here. Firestore keeps its own saved copy.
const CACHE = 'boundfor-1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/calc.js', 'js/config.js', 'js/install.js', 'js/lookup.js', 'js/majors.js',
  'js/store-firebase.js', 'data/directory.json', 'fonts/red-hat-display.woff2', 'fonts/red-hat-text.woff2', 'img/logo.svg', 'img/favicon.svg', 'img/icon-192.png'];
const SDK = 'https://www.gstatic.com/firebasejs/';

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const save = async (req, res) => { if (res.ok) await (await caches.open(CACHE)).put(req, res.clone()); return res; };
async function fresh(req) {
  const saved = await caches.match(req, { ignoreSearch: req.mode === 'navigate' }) || (req.mode === 'navigate' ? await caches.match('index.html') : undefined);
  const net = fetch(req).then(r => save(req, r));
  if (!saved) return net;
  net.catch(() => {});
  return Promise.race([net.catch(() => saved), new Promise(r => setTimeout(r, 4000, saved))]);
}
self.addEventListener('fetch', e => {
  const { request: req } = e, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.href.startsWith(SDK)) e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => save(req, r))));   // versioned, never changes
  else if (url.origin === location.origin && !url.pathname.startsWith('/__/')) e.respondWith(fresh(req));                // /__/ is Google sign-in
});
