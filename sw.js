// Lets BoundFor be installed and opened without a connection.
// Our own files: newest version from the network, saved copy if the network fails or is slow.
// Student records are not handled here. Firestore keeps its own saved copy.
const CACHE = 'boundfor-46';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/calc.js', 'js/combo.js', 'js/xlsx.js', 'js/lock.js', 'js/config.js', 'js/install.js', 'js/changes.js', 'js/lookup.js', 'js/majors.js', 'js/scholarships.js',
  'js/store-firebase.js', 'js/store-demo.js', 'data/directory.json', 'fonts/red-hat-display.woff2', 'fonts/red-hat-text.woff2', 'img/logo.svg', 'img/logo-light.svg', 'img/favicon.svg', 'img/icon-192.png'];
const SDK = 'https://www.gstatic.com/firebasejs/';

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('boundfor-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// Other sites on the same github.io address share this storage, so look only in our own cache.
const saved = async (req, opt) => (await caches.open(CACHE)).match(req, opt);
const save = async (req, res) => { if (res.ok) await (await caches.open(CACHE)).put(req, res.clone()); return res; };
async function fresh(req) {
  const old = await saved(req, { ignoreSearch: req.mode === 'navigate' }) || (req.mode === 'navigate' ? await saved('index.html') : undefined);
  // GitHub Pages lets browsers keep files for ten minutes. no-cache checks for a newer one, so files never mix versions.
  const net = fetch(req, { cache: 'no-cache' }).then(r => save(req, r));
  if (!old) return net;
  net.catch(() => {});
  return Promise.race([net.catch(() => old), new Promise(r => setTimeout(r, 4000, old))]);
}
self.addEventListener('fetch', e => {
  const { request: req } = e, url = new URL(req.url);
  if (req.method !== 'GET' || url.searchParams.has('check')) return;   // the check for a new version always asks the site
  if (url.href.startsWith(SDK)) e.respondWith(saved(req).then(hit => hit || fetch(req).then(r => save(req, r))));   // versioned, never changes
  else if (url.origin === location.origin) e.respondWith(fresh(req));
});
