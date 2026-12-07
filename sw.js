/* Stock V67 - offline comme PMS. Corrige V66 : install ne plante plus si un fichier manque */
const CACHE = 'stock-v67-offline-v2';
const CORE = ['./', './index.html', './manifest.json', './icon-stockage.png'];
const RUNTIME = [
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jsbarcode/3.11.6/JsBarcode.all.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
];
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      // Ajout un par un : si l'icone ou une lib manque, l'install ne plante plus
      for (const f of [...CORE, ...RUNTIME]) { try { await c.add(f); } catch (err) { console.log('SW Stock: fichier ignore', f); } }
    }).then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const isNav = e.request.mode === 'navigate';
  if (e.request.method !== 'GET') return;
  // Donnees Firebase : ne jamais les mettre en cache, laisser Firestore / IndexedDB gerer l'offline.
  if (url.hostname.includes('firestore.googleapis.com') || (url.hostname.includes('firebase') && url.pathname.includes('firestore'))) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(e.request).then(res => {
        if (res.ok && (url.origin === location.origin || RUNTIME.includes(url.href.split('?')[0]) || url.href.startsWith('https://www.gstatic.com/firebasejs/') || url.href.startsWith('https://cdnjs.cloudflare.com/'))) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
        }
        return res;
      }).catch(() => {
        if (isNav) return caches.match('./index.html');
        return caches.match(e.request, { ignoreSearch: true });
      });
    })
  );
});
