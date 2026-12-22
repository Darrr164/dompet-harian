/**
 * Menyamakan data antarperangkat lewat Google Script milikmu sendiri. Isinya dikunci di sini sebelum dikirim, jadi yang tersimpan di Google
 * tidak bisa dibaca tanpa kata sandinya. Kata sandi itu sendiri tidak pernah dikirim: dari sana diturunkan kunci data dan tanda masuk yang terpisah.
 */
import * as D from './data.js';
import { st, ubah } from './inti.js';
import { tr, trServer } from './bahasa.js';

const enc = new TextEncoder(), dec = new TextDecoder(), PUTARAN = 600000;
export const b64 = b => { const a = new Uint8Array(b); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const dariB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

export async function kunciDari(sandi, garam) {
  const dasar = await crypto.subtle.importKey('raw', enc.encode(sandi.normalize('NFKC').trim()), 'PBKDF2', false, ['deriveBits']);
  const bit = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: garam, iterations: PUTARAN }, dasar, 256), induk = await crypto.subtle.importKey('raw', bit, 'HKDF', false, ['deriveKey', 'deriveBits']);
  const turun = info => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: enc.encode('dompet-harian ' + info) });
  return { aes: await crypto.subtle.deriveKey(turun('data'), induk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), token: b64(await crypto.subtle.deriveBits(turun('masuk'), induk, 256)) };
}
const alirkan = async (isi, aliran) => new Uint8Array(await new Response(new Blob([isi]).stream().pipeThrough(aliran)).arrayBuffer());
/** Susunannya: satu byte versi (1 dipadatkan, 0 tidak), 12 byte angka acak, lalu isi yang dikunci dengan AES-GCM. */
export async function kunciData(daftar, aes) {
  let isi = enc.encode(JSON.stringify(daftar)), padat = 0;
  if (typeof CompressionStream !== 'undefined') { isi = await alirkan(isi, new CompressionStream('gzip')); padat = 1; }
  const iv = crypto.getRandomValues(new Uint8Array(12)), kepala = new Uint8Array([padat]), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: kepala }, aes, isi)), semua = new Uint8Array(13 + ct.length);
  semua.set(kepala); semua.set(iv, 1); semua.set(ct, 13);
  return b64(semua);
}
export async function bukaKunci(teks, aes) {
  const a = dariB64(teks);
  let isi = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(1, 13), additionalData: a.slice(0, 1) }, aes, a.slice(13)));
  if (a[0] === 1) isi = await alirkan(isi, new DecompressionStream('gzip'));
  return JSON.parse(dec.decode(isi));
}

/* ---------- Memanggil Google Script ---------- */
let cfg = null; // { alamat, aes, token, rev, maksU }
export const alamatSah = a => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/.test(a) || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/exec$/.test(a));
export class Galat extends Error { constructor(pesan, jenis) { super(pesan); this.jenis = jenis; } }
/** Dikirim sebagai teks biasa tanpa cookie, supaya tidak bergantung pada akun Google yang sedang masuk di browser. */
async function kirim(alamat, isi, batas = 60000) {
  if (navigator.onLine === false) throw new Galat(tr('Sedang tidak ada internet.'), 'putus');
  const henti = new AbortController(), jam = setTimeout(() => henti.abort(), batas);
  let r;
  try { r = await (await fetch(alamat, { method: 'POST', body: JSON.stringify(isi), credentials: 'omit', redirect: 'follow', cache: 'no-store', signal: henti.signal })).text(); } catch (e) { throw new Galat(henti.signal.aborted ? tr('Google Script terlalu lama menjawab.') : tr('Google Script belum bisa dihubungi.'), 'putus'); } finally { clearTimeout(jam); }
  try { r = JSON.parse(r); } catch (e) { throw new Galat(tr('Alamat ini tidak menjawab seperti Google Script Dompet Harian. Cek lagi alamat dan izin aksesnya.'), 'alamat'); }
  if (!r.ok) throw new Galat(r.galat ? trServer(r.galat) : tr('Google Script menolak permintaannya.'), r.jenis);
  return r;
}
export const panggil = (aksi, isi, batas) => cfg ? kirim(cfg.alamat, Object.assign({ a: aksi, t: cfg.token }, isi), batas) : Promise.reject(new Galat(tr('Google Script belum disambungkan.'), 'belum'));

/* ---------- Sinkron ---------- */
const maksU = d => d.reduce((m, r) => Math.max(m, r.u), 0), simpanCfg = () => D.simpanAlat('sinkron', cfg);
let jalan = null, ulang = false, jadwal = 0;
const keadaan = p => ubah({ sinkron: Object.assign({}, st.sinkron, p) });
async function sekali() {
  for (let i = 0; i < 6; i++) {
    const r = await panggil('ambil', { rev: cfg.rev });
    let perlu;
    if (r.data) { let lain; try { lain = await bukaKunci(r.data, cfg.aes); } catch (e) { throw new Galat(tr('Salinan di Google tidak bisa dibuka dengan kata sandi ini.'), 'token'); } perlu = await D.gabung(lain); }
    else perlu = r.rev !== (cfg.rev || 0) || maksU(D.bawaan()) > (cfg.maksU || 0); // versinya beda tetapi kosong berarti tab salinannya terhapus, jadi dikirim lagi
    if (!perlu) { cfg.rev = r.rev; cfg.maksU = maksU(D.bawaan()); return; }
    const potret = D.bawaan(), m = maksU(potret), w = await panggil('simpan', { rev: r.rev, data: await kunciData(potret, cfg.aes) });
    if (w.bentrok) continue; // perangkat lain menyimpan lebih dulu, jadi digabung lagi dengan yang terbaru
    cfg.rev = w.rev; cfg.maksU = m;
    if (maksU(D.bawaan()) <= m) return;
  }
}
/** Menyamakan sekarang. Panggilan yang datang selagi berjalan cukup diulang sekali sesudahnya. */
export function sinkronkan() {
  if (!cfg) return Promise.resolve(false);
  if (jalan) { ulang = true; return jalan; }
  clearTimeout(jadwal); keadaan({ jalan: true });
  jalan = (async () => {
    try { do { ulang = false; await sekali(); } while (ulang); await simpanCfg(); keadaan({ jalan: false, terakhir: Date.now(), galat: '', perluSandi: false }); await D.simpanAlat('sinkronTerakhir', Date.now()); return true; }
    catch (e) { keadaan({ jalan: false, galat: e.message, putus: e.jenis === 'putus', perluSandi: e.jenis === 'token' }); return false; }
    finally { jalan = null; }
  })();
  return jalan;
}
export const sinkronNanti = (ms = 4000) => { if (!cfg) return; clearTimeout(jadwal); jadwal = setTimeout(sinkronkan, ms); };
export async function siapkanSinkron() {
  cfg = await D.ambilAlat('sinkron') || null;
  ubah({ sinkron: { sambung: !!cfg, alamat: cfg && cfg.alamat, terakhir: await D.ambilAlat('sinkronTerakhir') || null, galat: '' } });
  D.dengar(asal => { if (asal === 'sini' || asal === 'pulih') sinkronNanti(); });
  addEventListener('online', () => sinkronNanti(500));
  document.addEventListener('visibilitychange', () => { if (!cfg) return; if (document.hidden ? maksU(D.bawaan()) > cfg.maksU : Date.now() - (st.sinkron.terakhir || 0) > 60000) sinkronkan(); });
  setInterval(() => { if (!document.hidden) sinkronkan(); }, 5 * 60000);
  if (cfg) sinkronkan();
}

/** Menanyakan apakah alamatnya sudah punya kata sandi. */
export async function sapa(alamat) { if (!alamatSah(alamat)) throw new Galat(tr('Alamatnya harus diawali https://script.google.com/macros/s/ dan diakhiri /exec.')); return kirim(alamat, { a: 'sapa' }, 30000); }
export function cekSandi(s) { if (s.trim().length < 10) throw new Galat(tr('Pakai minimal 10 karakter, misalnya tiga atau empat kata acak.')); }
export async function sambungkan(alamat, sandi) {
  const h = await sapa(alamat);
  let garam = h.garam && dariB64(h.garam), baru = !h.siap;
  if (baru) { cekSandi(sandi); garam = crypto.getRandomValues(new Uint8Array(16)); }
  const k = await kunciDari(sandi, garam);
  if (baru) await kirim(alamat, { a: 'klaim', t: k.token, garam: b64(garam) });
  const r = await kirim(alamat, { a: 'ambil', t: k.token, rev: 0 }).catch(e => { throw e.jenis === 'token' ? new Galat(tr('Kata sandinya tidak cocok dengan yang dipakai di perangkat lain.'), 'token') : e; });
  const lebih = cfg; cfg = { alamat, aes: k.aes, token: k.token, rev: 0, maksU: 0 };
  try { if (r.data) { const lain = await bukaKunci(r.data, k.aes); await D.satukanRekening(lain); await D.gabung(lain); } } catch (e) { cfg = lebih; throw e; }
  await simpanCfg(); keadaan({ sambung: true, alamat });
  if (!await sinkronkan()) throw new Galat(st.sinkron.galat);
  return { baru };
}
export async function gantiSandi(sandi) {
  cekSandi(sandi); await sinkronkan();
  const garam = crypto.getRandomValues(new Uint8Array(16)), k = await kunciDari(sandi, garam), potret = D.bawaan(), r = await panggil('ganti', { tBaru: k.token, garam: b64(garam), rev: cfg.rev, data: await kunciData(potret, k.aes) });
  if (r.bentrok) throw new Galat(tr('Perangkat lain baru saja menyimpan. Coba sekali lagi.'));
  Object.assign(cfg, { aes: k.aes, token: k.token, rev: r.rev, maksU: maksU(potret) }); await simpanCfg(); keadaan({ perluSandi: false, galat: '' });
}
/** Salinan harian yang masih disimpan, yang terbaru di atas. */
export const daftarSalinan = async () => (await panggil('versi')).versi.filter(v => v.t).reverse();
/** Memunculkan lagi catatan yang terhapus setelah salinan itu dibuat. Yang sudah diubah sesudahnya tidak ditimpa. */
export async function kembalikanSalinan(rev) { const r = await panggil('ambil', { versi: rev }); return D.pulihkanCadangan(JSON.stringify({ aplikasi: 'dompet-harian', data: await bukaKunci(r.data, cfg.aes) })); }
export async function putuskan() { clearTimeout(jadwal); cfg = null; await D.simpanAlat('sinkron', undefined); await D.simpanAlat('sinkronTerakhir', undefined); ubah({ sinkron: { sambung: false } }); }
export const tautanPasangan = () => location.origin + location.pathname + '#/sambung/' + b64(enc.encode(cfg.alamat));
export const bacaTautan = s => { try { const a = dec.decode(dariB64(s)); return alamatSah(a) ? a : ''; } catch (e) { return ''; } };
