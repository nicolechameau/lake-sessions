// À chaque mise à jour : changer CACHE ici et ?v= dans index.html.
// Hors ligne : réseau d'abord (3 s au plus), sinon la dernière copie gardée sur le téléphone.
const CACHE = 'lake-sessions-11';
const FICHIERS = ['./', 'fonts.css', 'leaflet.css', 'leaflet.js', 'direct.js', 'donnees.chiffre.json', 'meteo.js', 'programme.js', 'tarn.jpg', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('lake-sessions-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const garde = await c.match(e.request, { ignoreSearch: true });
    const reseau = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!garde) return reseau;
    const attente = new Promise(r => setTimeout(r, 3000, garde));
    return Promise.race([reseau.catch(() => garde), attente]);
  })());
});
