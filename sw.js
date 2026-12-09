// Funciona sem internet: abre a última versão guardada; com internet, busca a nova primeiro.
const V = 'financas-2128a2bc4052';
const FONTES = 'financas-fontes';
const BASE = ['./', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V && k !== FONTES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function comPrazo(p, ms) {
  return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('prazo')), ms))]);
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === self.location.origin) {
    if (r.mode === 'navigate') {
      e.respondWith(comPrazo(fetch(r, { cache: 'no-store' }), 5000)
        .then(res => {
          if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put('./', cp)); }
          return res;
        })
        .catch(() => caches.match('./')));
      return;
    }
    e.respondWith(caches.match(r).then(m => m || fetch(r)));
    return;
  }
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(FONTES).then(c => c.match(r).then(m => m || fetch(r).then(res => {
      c.put(r, res.clone()); return res;
    }))));
  }
});
