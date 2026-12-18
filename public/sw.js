// Service worker: aplikasi bisa dipasang (PWA) dan berkas statis (JS, CSS, gambar, ikon) dibuka dari cache perangkat, jadi tanpa jeda.
// Data halaman selalu diambil dari server.
const CACHE = 'spip-static-v3';
const STATIC = /^\/(_next\/static\/|icons\/|logos\/|bg\/|vendor\/)/;
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/bg/asto-m.jpg', '/logos/kpp.png'])).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && STATIC.test(u.pathname)) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(r);
      const net = fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (r.mode !== 'navigate') return;
  e.respondWith(
    fetch(r).catch(() => new Response(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;background:#031c1a;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px"><div><h2>Tidak ada koneksi</h2><p>Sambungkan HP ke internet lalu buka kembali aplikasi.</p></div>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    )),
  );
});
