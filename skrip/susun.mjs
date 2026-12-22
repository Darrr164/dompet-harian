/** Menyusun daftar file untuk mode tanpa internet. Jalankan setiap kali ada file yang berubah: node skrip/susun.mjs */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const isi = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? isi(p) : [p]; });
const js = isi('js').filter(f => f.endsWith('.js')).sort();
const modul = js.filter(f => f !== 'js/main.js' && f !== 'js/tema.js' && f !== 'js/contoh.js');
const h = readFileSync('index.html', 'utf8').replace(/<!-- muat -->[\s\S]*<!-- \/muat -->/, '<!-- muat -->\n' + modul.map(f => `<link rel="modulepreload" href="${f}">`).join('\n') + '\n<!-- /muat -->');
writeFileSync('index.html', h);

const berkas = ['index.html', 'gaya.css', 'manifest.webmanifest', 'huruf/plus-jakarta-sans.woff2', 'huruf/gabarito.woff2', ...isi('ikon').sort(), ...js], sidik = createHash('sha256');
berkas.forEach(f => sidik.update(f).update(readFileSync(f)));
const versi = sidik.digest('hex').slice(0, 12);
writeFileSync('sw.js', `/* Dibuat oleh skrip/susun.mjs, jangan diubah langsung. Menyimpan semua file aplikasi supaya tetap terbuka tanpa internet. */
const VERSI = 'dompet-${versi}';
const BERKAS = ${JSON.stringify(['./', ...berkas.filter(f => f !== 'index.html')])};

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
`);
const ukuran = berkas.reduce((s, f) => s + statSync(f).size, 0);
console.log(versi + ', ' + berkas.length + ' file, ' + Math.round(ukuran / 1024) + ' KB');
