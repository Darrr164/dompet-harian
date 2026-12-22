/** Harga pasar, radar volume, dan dividen dari Google Script. Yang terakhir diambil disimpan, jadi tetap terbaca tanpa internet. */
import * as D from './data.js';
import { st, ubah, toast } from './inti.js';
import { panggil } from './sinkron.js';
import { as, hariIni, tglPendek, jamTeks } from './format.js';
import { asetKode, laju as hitungLaju } from './hitung.js';
import { tr } from './bahasa.js';

let nomor = 0;
/** Hanya kode saham yang dikirim. Emas dan obligasi tidak perlu dicari harganya satu per satu. */
const ikut = () => D.kodeDipakai().filter(k => k.startsWith('Saham'));
export const umurHarga = () => st.pasar.ms ? (Date.now() - st.pasar.ms) / 6e4 : Infinity; // menit
export async function bacaSimpananPasar() { const p = await D.ambilAlat('pasar'); if (p) ubah({ pasar: p }); }
async function terima(r) { r.ke = ++nomor + Date.now(); ubah({ pasar: r }); await D.simpanAlat('pasar', r); await catatHariIni(); }
/** Satu titik per hari untuk grafik perkembangan, hanya kalau semua asetnya sudah punya harga. */
export async function catatHariIni() { const p = D.porto(st.pasar, hariIni()); if (p.posisi.length && !p.posisi.some(x => x.tanpaHarga) && umurHarga() < 24 * 60) await D.catatNilai(hariIni(), p); }
let jalan = null;
export function muatPasar(segar = true, sunyi) {
  if (st.contoh) { if (!sunyi) toast(tr('Harga di data contoh tidak diperbarui.')); return Promise.resolve(); }
  if (!st.sinkron.sambung || jalan) return jalan || Promise.resolve();
  ubah({ muatPasar: true });
  jalan = (async () => {
    try { await terima(await panggil('pasar', { ikut: ikut(), segar }, 90000)); ubah({ galatPasar: '' }); }
    catch (e) { ubah({ galatPasar: e.message }); if (!sunyi) toast(e.message); }
    finally { jalan = null; ubah({ muatPasar: false }); }
  })();
  return jalan;
}
/** Jadwal dividen dicek sekali sehari. Pemuatan pertama dicicil supaya Google Script tidak kehabisan waktu. */
let div = false;
export async function muatDividen() {
  const i = st.pasar.info;
  if (div || st.contoh || !st.sinkron.sambung || !i) return;
  div = true;
  try {
    const cicil = async (aksi, kali) => { for (let n = 0; n < kali; n++) { const r = await panggil(aksi, { ikut: ikut() }, 90000); if (r.sibuk) break; if (r.jml) { ubah({ dividenJalan: r.sisa }); await terima(await panggil('pasar', { ikut: ikut(), segar: false }, 90000)); } if (!r.sisa || r.gagal) break; } };
    if (!i.tunda && !(i.lengkap && !i.sisa && i.cek && i.cek.slice(0, 10) === hariIni())) await cicil('dividen', 40);
    const a = st.pasar.infoAs;
    if (a && a.kunci && !a.tunda && a.perlu) await cicil('dividenAs', 5);
  } catch (e) { /* dicoba lagi saat halaman investasi dibuka berikutnya */ } finally { div = false; ubah({ dividenJalan: null }); }
}
/** Dipanggil saat halaman investasi terbuka. Harga yang lebih tua dari 5 menit diambil ulang. */
export async function segarkanKalauPerlu() { if (st.contoh || !st.sinkron.sambung || document.hidden) return; if (umurHarga() >= 5) await muatPasar(true, true); muatDividen(); }

const daftarRadar = kode => ((as(kode) ? st.pasar.radarAs : st.pasar.radar) || {}).daftar || [];
/** Data satu saham dari harga pasar atau daftar radar. */
export function infoSaham(kode) {
  const a = asetKode(kode), p = (st.pasar.pasar || []).find(x => x.aset === a && x.kode === kode), q = daftarRadar(kode).find(x => x.kode === kode);
  return p || (q && Object.assign({ aset: a, hi: q.dariHi == null ? null : q.harga / (1 + q.dariHi) }, q)) || (st.cariSaham && st.cariSaham[kode]) || null;
}
export const kurs = () => ((st.pasar.pasar || []).find(p => p.kode === 'USDIDR') || {}).harga || null;
export const laju = x => hitungLaju(x, ((as(x.kode) ? st.pasar.radarAs : st.pasar.radar) || {}).porsi);
/** Mencari harga saham yang belum ada di daftar, misalnya saat membuat rencana. */
export async function cariSaham(kode) { if (st.contoh) throw new Error(tr('Di data contoh, pakai kode yang sudah ada, misalnya BBCA atau ASII.')); const r = await panggil('saham', { kode }, 60000); st.cariSaham = Object.assign({}, st.cariSaham, { [kode]: r.saham }); ubah({}); return r.saham; }
/** Jam sesi reguler AS dalam waktu perangkat ini, dan dari sesi mana harganya. Perdagangan di luar jam itu tidak ada di Google Finance. */
export function statusAs() {
  const a = st.pasar.radarAs;
  if (!a || !a.jam) return '';
  const j = tr('{jam} WIB', { jam: a.jam.map(jamTeks).join('\u2060\u2013\u2060') });
  return a.buka ? tr('Sesi reguler AS sedang berjalan, {j}.', { j }) : tr('Harga saham AS {pilih}. Jam sesinya {j}, dan perdagangan di luar jam itu tidak ikut di sini.', { pilih: a.hari ? tr('dari sesi reguler {tglPendek}', { tglPendek: tglPendek(a.hari) }) : tr('mengikuti sesi reguler'), j });
}
