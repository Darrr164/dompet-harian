/* Dibuat oleh skrip/susun.mjs, jangan diubah langsung. Menyimpan semua file aplikasi supaya tetap terbuka tanpa internet. */
const VERSI = 'dompet-199bf287a4b6';
const BERKAS = ["./","gaya.css","manifest.webmanifest","huruf/plus-jakarta-sans.woff2","huruf/gabarito.woff2","ikon/ikon-180.png","ikon/ikon-192.png","ikon/ikon-512.png","ikon/ikon-maskable-512.png","ikon/ikon.svg","js/bahasa-en.js","js/bahasa.js","js/contoh.js","js/data.js","js/format.js","js/hitung.js","js/impor.js","js/inti.js","js/layar/beranda.js","js/layar/catat.js","js/layar/investasi.js","js/layar/lainnya.js","js/layar/rekening.js","js/layar/riwayat.js","js/layar/umum.js","js/main.js","js/pasar.js","js/pustaka/hooks.js","js/pustaka/htm.js","js/pustaka/preact.js","js/pustaka/ui.js","js/pustaka/uqr.js","js/sinkron.js","js/tebak.js","js/tema.js","js/ui.js","js/versi.js"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => Promise.all(BERKAS.map(b => fetch(new Request(b, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(b + ' ' + r.status); return c.put(b, r); })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('dompet-') && n !== VERSI).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'pakai') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const kunci = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(VERSI).then(c => c.match(kunci, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
