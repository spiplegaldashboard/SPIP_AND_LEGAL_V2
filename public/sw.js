// Service worker sederhana agar aplikasi bisa dipasang (PWA). Data selalu diambil dari server, tidak disimpan offline.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.mode !== 'navigate') return;
  e.respondWith(
    fetch(e.request).catch(() => new Response(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;background:#06201e;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px"><div><h2>Tidak ada koneksi</h2><p>Sambungkan HP ke internet lalu buka kembali aplikasi.</p></div>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    )),
  );
});
