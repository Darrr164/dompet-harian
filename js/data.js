/**
 * Semua catatan disimpan di perangkat ini, di IndexedDB, dan dibaca sekaligus ke memori saat aplikasi dibuka.
 * Setiap catatan punya id, s (jenisnya), dan u (kapan terakhir diubah). Yang dihapus menyisakan penanda x supaya perangkat lain ikut menghapusnya.
 */
import { kini, dinding, as, polos, rp, des, fmt } from './format.js';
import { ASET, hitungPosisi, nilaiKotor, saldoRekening, rekapBulan, portofolio, jenisSaham, asetKode, cekRencana } from './hitung.js';
import { buatIngatan } from './tebak.js';
import { tr, nanti, keInggris } from './bahasa.js';

const kat = (id, nama, ik, o) => ({ id, s: 'kat', j: id[0], nama, ik, a: 0, o, u: 0 });
/** Kategori bawaan punya id tetap, jadi dua perangkat yang disambungkan tidak menghasilkan kategori kembar. */
export const KATEGORI_AWAL = [
  kat('k-makan', 'Makan & minum', 'makan', 1), kat('k-transport', 'Transportasi', 'bus', 2), kat('k-belanja', 'Belanja', 'tas', 3), kat('k-didik', 'Pendidikan', 'buku', 4),
  kat('k-hibur', 'Hiburan', 'tiket', 5), kat('k-tagihan', 'Tagihan & langganan', 'struk', 6), kat('k-tinggal', 'Tempat tinggal', 'rumah', 7), kat('k-sehat', 'Kesehatan', 'hati', 8),
  kat('k-sosial', 'Sosial & hadiah', 'hadiah', 9), kat('k-invest', 'Investasi', 'tren', 10), kat('k-lain', 'Lainnya', 'titik', 11),
  kat('m-gaji', 'Gaji', 'koper', 1), kat('m-saku', 'Uang saku', 'dompet', 2), kat('m-proyek', 'Proyek & freelance', 'pena', 3), kat('m-invest', 'Hasil investasi', 'tren', 4), kat('m-hadiah', 'Hadiah & bonus', 'hadiah', 5), kat('m-lain', 'Lainnya', 'titik', 6)];
/* Angka awal: pajak kupon dan dividen 10%, biaya saham BEI 0,15% dan 0,25%. Saham AS: pajak dividen 15% menurut perjanjian pajak AS-Indonesia, biaya 0,3% seperti tarif Ajaib dan Gotrade per Desember 2026. */
export const ATUR_AWAL = { pajakKupon: .1, pajakDividen: .1, biayaBeli: .0015, biayaJual: .0025, pajakDividenAs: .15, biayaBeliAs: .003, biayaJualAs: .003 };
/* Warna kartu mengikuti uang kertas rupiah. Semuanya cukup gelap untuk tulisan putih. */
/** Warna kartu, dinamai dari jajanan pasar. Nilainya ada di gaya.css. */
export const WARNA_REK = Object.fromEntries(['telang', 'jeruk', 'pandan', 'lemon', 'cenil', 'ubi', 'toska', 'semangka', 'daun', 'awan'].map(w => [w, 'var(--' + w + ')']));
export const NAMA_WARNA = { telang: nanti('Biru telang'), jeruk: nanti('Jingga'), pandan: nanti('Hijau pandan'), lemon: nanti('Kuning lemon'), cenil: nanti('Merah muda'), ubi: nanti('Ungu ubi'), toska: nanti('Toska'), semangka: nanti('Merah semangka'), daun: nanti('Hijau daun'), awan: nanti('Abu-abu') };
const URUT_WARNA = ['telang', 'jeruk', 'pandan', 'ubi', 'toska', 'semangka', 'daun'];
export const JENIS_REK = { bank: nanti('Bank'), dompet: nanti('E-wallet'), tunai: nanti('Uang tunai'), utang: nanti('Utang') };
export const USUL_REK = [['BCA', 'bank'], ['Mandiri', 'bank'], ['BRI', 'bank'], ['BNI', 'bank'], ['Jago', 'bank'], ['SeaBank', 'bank'], ['GoPay', 'dompet'], ['OVO', 'dompet'], ['DANA', 'dompet'], ['ShopeePay', 'dompet'], [nanti('Tunai'), 'tunai', 1], [nanti('Kartu kredit'), 'utang', 1], ['Paylater', 'utang']];

/* ---------- Penyimpanan ---------- */
export const db = { peta: new Map(), versi: 0, nama: null };
let gudang = null, saluran = null, cap = 0;
const pendengar = new Set();
export const dengar = fn => { pendengar.add(fn); return () => pendengar.delete(fn); };
const janji = r => new Promise((ok, gagal) => { r.onsuccess = () => ok(r.result); r.onerror = () => gagal(r.error); });
const selesai = t => new Promise((ok, gagal) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => gagal(t.error || new Error(tr('Penyimpanan perangkat menolak menulis.'))); });
const berubah = (asal, daftar) => { db.versi++; pendengar.forEach(fn => fn(asal, daftar)); };
const isiBawaan = () => { for (const k of KATEGORI_AWAL) if (!db.peta.has(k.id)) db.peta.set(k.id, k); };
/** Penanda hapus yang sudah lebih dari 400 hari tidak dibawa lagi. */
const basi = r => r.x && r.u < Date.now() - 400 * 864e5;

/** nama = null berarti hanya di memori, dipakai untuk tes. */
export async function bukaData(nama = 'dompet-harian') {
  db.nama = nama; db.peta = new Map(); gudang = null;
  if (nama) {
    const r = indexedDB.open(nama, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('data', { keyPath: 'id' }); r.result.createObjectStore('alat'); };
    r.onblocked = () => {};
    gudang = await janji(r);
    gudang.onversionchange = () => gudang.close();
    for (const x of await janji(gudang.transaction('data').objectStore('data').getAll())) { if (!basi(x)) db.peta.set(x.id, x); cap = Math.max(cap, x.u || 0); }
    if (typeof BroadcastChannel !== 'undefined') {
      if (saluran) saluran.close();
      saluran = new BroadcastChannel(nama);
      saluran.onmessage = async e => { // jendela lain dari aplikasi yang sama baru saja menyimpan
        const t = gudang.transaction('data').objectStore('data'), isi = await Promise.all(e.data.map(id => janji(t.get(id))));
        isi.forEach(x => { if (x) { db.peta.set(x.id, x); cap = Math.max(cap, x.u || 0); } });
        berubah('jendela', isi.filter(Boolean));
      };
    }
  }
  isiBawaan(); berubah('muat', []);
}
/** Nilai khusus perangkat ini: tema, sambungan sinkron, harga pasar terakhir. Tidak ikut disinkronkan. */
const alatMemori = new Map();
export const ambilAlat = async k => gudang ? janji(gudang.transaction('alat').objectStore('alat').get(k)) : alatMemori.get(k);
export async function simpanAlat(k, v) {
  if (!gudang) { if (v === undefined) alatMemori.delete(k); else alatMemori.set(k, v); return; }
  const t = gudang.transaction('alat', 'readwrite'), o = t.objectStore('alat');
  if (v === undefined) o.delete(k); else o.put(v, k);
  await selesai(t);
}

const stempel = () => (cap = Math.max(Date.now(), cap + 1));
/** Menulis catatan. Kalau penyimpanannya gagal, keadaan sebelumnya dikembalikan. */
export async function tulis(daftar, asal = 'sini') {
  daftar = [].concat(daftar);
  if (!daftar.length) return daftar;
  if (asal === 'sini') daftar = daftar.map(r => Object.assign({}, r, { u: stempel() })); else daftar.forEach(r => { cap = Math.max(cap, r.u || 0); });
  const lama = daftar.map(r => [r.id, db.peta.get(r.id)]);
  daftar.forEach(r => db.peta.set(r.id, r));
  berubah(asal, daftar);
  if (gudang) try {
    const t = gudang.transaction('data', 'readwrite'), o = t.objectStore('data');
    daftar.forEach(r => o.put(r));
    await selesai(t);
    if (saluran) saluran.postMessage(daftar.map(r => r.id));
  } catch (e) {
    lama.forEach(([id, r]) => { if (r) db.peta.set(id, r); else db.peta.delete(id); });
    isiBawaan(); berubah('batal', daftar);
    throw new Error(tr('Belum tersimpan, penyimpanan perangkat ini penuh atau ditolak browser. {x}', { x: e && e.message || '' }));
  }
  return daftar;
}
export const buang = ids => tulis([].concat(ids).map(id => db.peta.get(id)).filter(r => r && !r.x).map(r => ({ id: r.id, s: r.s, x: 1 })));
export const ambil = id => { const r = db.peta.get(id); return r && !r.x ? r : undefined; };
export const idBaru = () => { const a = crypto.getRandomValues(new Uint8Array(9)); return Array.from(a, b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('') + Date.now().toString(36).slice(-4); };

/* ---------- Turunan. Dihitung sekali untuk tiap perubahan data. ---------- */
const simpanan = {};
const sekali = (nama, fn) => { const s = simpanan[nama]; if (s && s.v === db.versi && s.p === db.peta) return s.n; const n = fn(); simpanan[nama] = { v: db.versi, p: db.peta, n }; return n; };
const kelompok = () => sekali('kelompok', () => { const o = {}; for (const r of db.peta.values()) if (!r.x) (o[r.s] || (o[r.s] = [])).push(r); return o; });
export const semua = s => kelompok()[s] || [];
const urut = (a, b) => (a.o || 0) - (b.o || 0) || (a.id < b.id ? -1 : 1);
export const daftarTx = () => sekali('tx', () => semua('tx').slice().sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : a.u - b.u));
export const daftarRek = () => sekali('rek', () => semua('rek').slice().sort(urut));
export const daftarKat = j => sekali('kat' + (j || ''), () => semua('kat').filter(k => !j || k.j === j).sort(urut));
export const daftarInv = () => sekali('inv', () => semua('inv').slice().sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : a.u - b.u));
export const daftarRencana = () => sekali('ren', () => semua('ren').slice().sort((a, b) => a.t < b.t ? 1 : -1));
export const daftarPantau = () => sekali('pantau', () => semua('pantau').map(p => p.kode).sort());
export const daftarNilai = () => sekali('nilai', () => semua('nilai').slice().sort((a, b) => a.t < b.t ? -1 : 1));
export const hargaManual = () => sekali('manual', () => Object.fromEntries(semua('harga').map(h => [h.aset + '|' + h.kode, h.n])));
export const saldo = () => sekali('saldo', () => saldoRekening(daftarRek(), daftarTx()));
export const kas = () => sekali('kas', () => [...saldo().values()].reduce((s, n) => s + n, 0));
export const rekap = () => sekali('rekap', () => rekapBulan(daftarTx()));
export const ingatan = () => sekali('ingatan', () => buatIngatan(daftarTx()));
export const atur = () => sekali('atur', () => Object.assign({}, ATUR_AWAL, ambil('atur-biaya')));
export const target = () => sekali('target', () => { const t = ambil('atur-target') || {}; return Object.fromEntries(ASET.map(a => [a, t[a] || 0])); });
export const porto = (pasar, hariIni) => { const k = 'porto' + (pasar.segar || '') + (pasar.ke || 0) + hariIni; return sekali(k, () => portofolio(daftarInv(), pasar, hargaManual(), atur(), hariIni)); };
const NAMA_BAWAAN = Object.fromEntries(KATEGORI_AWAL.map(k => [k.id, k.nama]));
/** Nama kategori untuk ditampilkan. Yang bawaan dan belum diganti namanya mengikuti bahasa tampilan. */
export const nmKat = k => NAMA_BAWAAN[k.id] === k.nama ? tr(k.nama + '#kat') : k.nama;
/** Kebalikannya: nama bawaan yang tidak diubah tetap disimpan apa adanya, supaya masih ikut berganti bahasa. */
export const namaSimpan = (k, nama) => k.nama && nama.trim() === nmKat(k) ? k.nama : nama;
/** Apakah nama itu menyebut kategori ini, dalam bahasa mana pun. Dipakai saat membaca CSV. */
export const samaKat = (k, nama) => { const n = nama.toLowerCase(); return k.nama.toLowerCase() === n || (NAMA_BAWAAN[k.id] === k.nama && keInggris(k.nama + '#kat').toLowerCase() === n); };
export const namaKat = id => { const k = db.peta.get(id); return k && k.nama ? nmKat(k) : tr('Tanpa kategori'); };
export const namaRek = id => { const r = db.peta.get(id); return r && !r.x ? r.nama : id ? tr('Rekening yang dihapus') : ''; };
/** Kategori diurutkan dari yang paling sering dipakai 90 hari terakhir, yang belum pernah dipakai mengikuti urutan biasa. */
export const katSering = j => sekali('sering' + j, () => {
  const batas = dinding(new Date(Date.now() - 90 * 864e5)), n = {};
  daftarTx().forEach(x => { if (x.j === j && x.t >= batas) n[x.k] = (n[x.k] || 0) + 1; });
  return daftarKat(j).slice().sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0) || urut(a, b));
});
/** Rekening yang terakhir dipakai untuk jenis catatan ini, supaya biasanya tidak perlu dipilih lagi. */
export const rekTerakhir = j => sekali('rekTerakhir' + j, () => {
  const rek = daftarRek(), ada = id => rek.some(r => r.id === id), biasa = rek.filter(r => r.jenis !== 'utang');
  const x = daftarTx().filter(x => x.j === j && ada(x.r) && (j !== 't' || ada(x.ke))).sort((a, b) => b.u - a.u)[0];
  return x ? { r: x.r, ke: x.ke || null } : { r: (biasa[0] || rek[0] || {}).id || null, ke: (biasa[1] || rek[1] || {}).id || null };
});

/* ---------- Menyimpan ---------- */
const NOMINAL_MAKS = 1e13;
/** Merapikan dan memeriksa satu transaksi. Melempar pesan yang bisa langsung ditampilkan. */
export function rapikanTx(p) {
  const n = Math.round(Number(p.n)), x = { id: p.id || idBaru(), s: 'tx', j: p.j, t: p.t || kini(), n, c: String(p.c || '').trim().slice(0, 300) };
  if (!['k', 'm', 't'].includes(p.j)) throw new Error(tr('Pilih jenis catatannya dulu.'));
  if (!(n > 0) || n > NOMINAL_MAKS) throw new Error(tr('Isi nominalnya dulu.'));
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(x.t)) throw new Error(tr('Tanggalnya belum lengkap.'));
  if (x.t.length === 16) x.t += ':00';
  if (p.j === 't') {
    if (!p.r || !p.ke) throw new Error(tr('Pilih rekening asal dan tujuannya.'));
    if (p.r === p.ke) throw new Error(tr('Rekening asal dan tujuannya harus berbeda.'));
    x.r = p.r; x.ke = p.ke;
  } else {
    if (!p.k) throw new Error(tr('Pilih kategorinya dulu.'));
    x.k = p.k; if (p.r) x.r = p.r;
  }
  return x;
}
export const simpanTx = async p => (await tulis(rapikanTx(p)))[0];

export function namaRekeningBaru(nama, kecuali) {
  const n = String(nama || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!n) throw new Error(tr('Isi nama rekeningnya dulu.'));
  const kembar = daftarRek().find(r => r.nama.toLowerCase() === n.toLowerCase() && r.id !== kecuali);
  if (kembar) throw new Error(tr('Rekening {nama} sudah ada.', { nama: kembar.nama }));
  return n;
}
export function tebakJenisRek(nama) {
  const n = nama.toLowerCase(), u = USUL_REK.find(x => x[0].toLowerCase() === n);
  return u ? u[1] : /kredit|credit|pay ?later|h?utang|pinjam|loan|debt/.test(n) ? 'utang' : /tunai|cash|celengan|dompet|wallet|piggy/.test(n) ? 'tunai' : /pay|ovo|dana|flip|link ?aja/.test(n) ? 'dompet' : 'bank';
}
/** Rekening baru, boleh beberapa sekaligus: [{ nama, jenis, awal }]. Saldonya berlaku mulai sekarang. */
export async function tambahRek(daftar) {
  const per = kini(), ada = daftarRek(), baru = [];
  daftar.forEach(d => {
    const nama = namaRekeningBaru(d.nama), jenis = d.jenis || tebakJenisRek(nama);
    if (baru.some(r => r.nama.toLowerCase() === nama.toLowerCase())) throw new Error(tr('Ada dua rekening bernama {nama}.', { nama }));
    const dipakai = ada.concat(baru).map(r => r.w), w = d.w || (jenis === 'utang' ? 'cenil' : jenis === 'tunai' ? 'lemon' : URUT_WARNA.find(c => !dipakai.includes(c)) || URUT_WARNA[(ada.length + baru.length) % URUT_WARNA.length]);
    baru.push({ id: 'rek-' + idBaru(), s: 'rek', nama, jenis, w, awal: Math.round(d.awal || 0), per: d.per || per, o: ada.length + baru.length + 1 });
  });
  return tulis(baru);
}
/** Mengubah nama, jenis, atau warna. Kalau "saldo" diisi, saldonya disetel ke angka itu per sekarang tanpa mencatat pemasukan atau pengeluaran. */
export async function ubahRek(id, p) {
  const r = Object.assign({}, ambil(id));
  if (!r.id) throw new Error(tr('Rekening ini sudah tidak ada.'));
  if (p.nama != null) r.nama = namaRekeningBaru(p.nama, id);
  if (p.jenis) r.jenis = p.jenis;
  if (p.w) r.w = p.w;
  if (p.saldo != null) {
    // Catatan yang disimpan pada detik yang sama sudah termasuk di saldo barunya, jadi awalnya digeser satu detik.
    const t = kini(), sama = daftarTx().some(x => x.t === t && (x.r === id || x.ke === id));
    r.awal = Math.round(p.saldo); r.per = sama ? dinding(new Date(Date.now() + 1000)) : t;
  }
  return tulis(r);
}
export const geserRek = (id, arah) => { const d = daftarRek().slice(), i = d.findIndex(r => r.id === id), j = i + arah; if (i < 0 || j < 0 || j >= d.length) return Promise.resolve([]); [d[i], d[j]] = [d[j], d[i]]; return tulis(d.map((r, n) => Object.assign({}, r, { o: n + 1 })).filter((r, n) => r.o !== (db.peta.get(r.id) || {}).o)); };

/** Menyimpan daftar kategori hasil suntingan. Yang tidak ada lagi di daftar dihapus; transaksinya tetap ada. */
export async function simpanKategori(daftar) {
  const bersih = daftar.map(d => Object.assign({}, d, { nama: String(d.nama || '').trim().slice(0, 40), a: Math.max(0, Math.round(d.a || 0)) })).filter(d => d.nama);
  for (const [j, nm] of [['k', tr('pengeluaran')], ['m', tr('pemasukan')]]) {
    const nama = bersih.filter(d => d.j === j).map(d => d.nama.toLowerCase());
    if (!nama.length) throw new Error(tr('Sisakan minimal satu kategori {nm}.', { nm }));
    if (new Set(nama).size !== nama.length) throw new Error(tr('Ada dua kategori {nm} dengan nama yang sama.', { nm }));
  }
  const urut = { k: 0, m: 0 }, ubah = bersih.map(d => ({ id: d.id || d.j + '-' + idBaru(), s: 'kat', j: d.j, nama: d.nama, ik: d.ik || 'titik', a: d.a, o: ++urut[d.j] })).filter(k => { const l = ambil(k.id); return !l || ['nama', 'ik', 'a', 'o'].some(f => l[f] !== k[f]); });
  const hapus = daftarKat().filter(k => !bersih.some(d => d.id === k.id)).map(k => ({ id: k.id, s: 'kat', x: 1 }));
  return tulis(ubah.concat(hapus));
}

const KODE_AS = /^US:[A-Z]{1,5}(\.[A-Z]{1,2})?$/;
export const rapikanKode = (aset, s) => { const t = String(s || '').toUpperCase().trim(); return aset === 'Emas' ? 'EMAS' : aset === 'Saham AS' ? 'US:' + t.replace(/^.*:/, '').replace(/-/g, '.').replace(/[^A-Z.]/g, '') : t.replace(/[^A-Z0-9-]/g, '').slice(0, 20); };
export function cekKodeSaham(kode) {
  if (as(kode) ? !KODE_AS.test(kode) : !/^[A-Z]{4}$/.test(kode)) throw new Error(as(kode) ? tr('Kode saham AS terdiri dari 1 sampai 5 huruf, misalnya AAPL.') : tr('Kode saham BEI terdiri dari 4 huruf, misalnya BBCA.'));
  return kode;
}
/** Catatan beli atau jual. Kalau catatKas benar, uangnya ikut dicatat sebagai pengeluaran atau pemasukan. */
export async function simpanInv(p) {
  const us = p.aset === 'Saham AS', kurs = us ? Number(p.kurs) : null, kode = rapikanKode(p.aset, p.kode), id = p.id || idBaru();
  const x = { id, s: 'inv', t: (p.t || kini()).length === 16 ? p.t + ':00' : p.t || kini(), aksi: p.aksi === 'Jual' ? 'Jual' : 'Beli', aset: p.aset, kode, jumlah: Number(p.jumlah), harga: Number(p.harga), biaya: Math.max(0, Math.round((Number(p.biaya) || 0) * (kurs || 1))), c: String(p.c || '').trim().slice(0, 300) };
  if (!ASET.includes(x.aset)) throw new Error(tr('Pilih jenis asetnya dulu.'));
  if (x.aset === 'Saham' && !/^[A-Z]{4}(-[A-Z]{1,2})?$/.test(kode)) throw new Error(tr('Kode saham BEI terdiri dari 4 huruf, misalnya BBCA.'));
  if (us) { cekKodeSaham(kode); if (!(kurs >= 1000 && kurs <= 100000)) throw new Error(tr('Isi kursnya dalam rupiah per dolar, misalnya 18.000.')); x.kurs = kurs; }
  if (!kode) throw new Error(tr('Isi seri obligasinya, misalnya ORI027T3.'));
  if (!(x.jumlah > 0)) throw new Error(tr('Isi jumlahnya dengan angka lebih dari 0.'));
  if (!(x.harga > 0)) throw new Error(tr('Isi harganya dengan angka lebih dari 0.'));
  if (x.aset === 'Obligasi') { if (p.kupon > 0) x.kupon = Number(p.kupon); if (p.tempo) x.tempo = p.tempo; }
  if (x.aksi === 'Jual') {
    const pos = hitungPosisi(daftarInv().filter(c => c.id !== id)).find(q => q.aset === x.aset && q.kode === kode), punya = pos ? pos.jumlah : 0;
    if (x.jumlah > punya + 1e-6) throw new Error(tr('Jumlah jual melebihi yang tercatat ({pilih}).', { pilih: x.aset === 'Saham' ? tr('{des} lot', { des: des(punya / 100) }) : x.aset === 'Emas' ? tr('{des} gram', { des: des(punya, 4) }) : us ? tr('{des} lembar', { des: des(punya, 8) }) : rp(punya) }));
  }
  const daftar = [x];
  if (p.catatKas) {
    const beli = x.aksi === 'Beli', kotor = nilaiKotor(x.aset, x.jumlah, x.harga) * (kurs || 1);
    const banyak = x.aset === 'Saham' ? tr('{des} lot {kode}', { des: des(x.jumlah / 100, 2), kode }) : us ? tr('{des} lembar {polos}', { des: des(x.jumlah, 8), polos: polos(kode) }) : x.aset === 'Emas' ? tr('{des} gram emas', { des: des(x.jumlah, 4) }) : kode;
    const k = beli ? 'k-invest' : 'm-invest', ganti = beli ? 'k-lain' : 'm-lain';
    daftar.push(rapikanTx({ id: 'inv-' + id, j: beli ? 'k' : 'm', k: ambil(k) ? k : ambil(ganti) ? ganti : (daftarKat(beli ? 'k' : 'm')[0] || {}).id, n: beli ? kotor + x.biaya : kotor - x.biaya, c: tr(x.aksi) + ' ' + banyak, t: x.t, r: p.r }));
  }
  return tulis(daftar);
}
export const hapusInv = id => buang([id, 'inv-' + id]);
export async function simpanTarget(t) {
  const v = ASET.map(a => Math.round(Number(t[a]) || 0));
  if (v.some(n => n < 0) || v.reduce((s, n) => s + n, 0) !== 100) throw new Error(tr('Jumlah target harus tepat 100%.'));
  return tulis(Object.assign({ id: 'atur-target', s: 'atur' }, Object.fromEntries(ASET.map((a, i) => [a, v[i]]))));
}
export const simpanBiaya = b => tulis(Object.assign({ id: 'atur-biaya', s: 'atur' }, atur(), b));
/** Harga manual menimpa harga pasar. 0 berarti kembali memakai harga pasar. */
export const simpanHargaManual = (aset, kode, n) => n > 0 ? tulis({ id: 'harga-' + aset + '|' + kode, s: 'harga', aset, kode, n }) : buang('harga-' + aset + '|' + kode);
export const pantau = (kode, ya) => ya ? tulis({ id: 'pantau-' + cekKodeSaham(kode), s: 'pantau', kode }) : buang('pantau-' + kode);
export async function simpanRencana(p, kurs) {
  const r = { id: p.id || 'ren-' + idBaru(), s: 'ren', t: (ambil(p.id) || {}).t || kini(), kode: cekKodeSaham(p.kode), entry: Number(p.entry), cut: Number(p.cut), target: Number(p.target), batas: Math.round(Number(p.batas)), c: String(p.c || '').trim().slice(0, 300) };
  if (as(r.kode)) r.kurs = kurs;
  const salah = cekRencana(r, atur(), kurs);
  if (salah) throw new Error(salah);
  return tulis(r);
}
/** Nilai portofolio dan kas hari ini, untuk grafik perkembangan. Ditulis hanya kalau berubah. */
export async function catatNilai(hari, p) {
  const id = 'nilai-' + hari, lama = ambil(id), bulat = n => Math.round(n), x = { id, s: 'nilai', t: hari, nilai: bulat(p.total.nilai), modal: bulat(p.total.modal), kas: bulat(kas()), per: Object.fromEntries(ASET.map(a => [a, bulat(p.per[a])])) };
  if (lama && lama.nilai === x.nilai && lama.modal === x.modal && lama.kas === x.kas) return;
  await tulis(x);
}
/** Semua kode yang perlu harga: yang dimiliki, direncanakan, dan dipantau. */
export const kodeDipakai = () => [...new Set(hitungPosisi(daftarInv()).filter(p => p.jumlah > 0).map(p => p.aset + '|' + p.kode).concat(daftarRencana().map(r => asetKode(r.kode) + '|' + r.kode), daftarPantau().map(k => asetKode(k) + '|' + k)))];

/* ---------- Menggabungkan dengan perangkat lain, cadangan, dan impor ---------- */
const baku = r => JSON.stringify(Object.keys(r).sort().map(k => [k, r[k]]));
const lebihBaru = (a, b) => a.u > b.u || (a.u === b.u && baku(a) > baku(b));
/** Yang dibawa ke perangkat lain: semua yang pernah disentuh. Kategori bawaan yang belum diubah tidak perlu dibawa. */
export const bawaan = () => [...db.peta.values()].filter(r => r.u > 0 && !basi(r));
/** Memakai versi terbaru dari tiap catatan. Mengembalikan true kalau perangkat ini masih punya yang belum ada di sana. */
export async function gabung(lain) {
  const sana = new Map(lain.map(r => [r.id, r])), masuk = lain.filter(r => { const s = db.peta.get(r.id); return !basi(r) && (!s || lebihBaru(r, s)); });
  if (masuk.length) await tulis(masuk, 'sinkron');
  return bawaan().some(r => { const s = sana.get(r.id); return !s || lebihBaru(r, s); });
}
/** Saat pertama disambungkan, rekening dengan nama yang sama di kedua perangkat dijadikan satu. Yang dipakai adalah yang sudah ada di sana. */
export async function satukanRekening(lain) {
  const sana = lain.filter(r => r.s === 'rek' && !r.x), ganti = {};
  daftarRek().forEach(r => { const s = sana.find(q => q.id !== r.id && q.nama.toLowerCase() === r.nama.toLowerCase()); if (s && !lain.some(q => q.id === r.id)) ganti[r.id] = s.id; });
  if (!Object.keys(ganti).length) return 0;
  await tulis(daftarTx().filter(x => ganti[x.r] || ganti[x.ke]).map(x => { const y = Object.assign({}, x); if (ganti[x.r]) y.r = ganti[x.r]; if (ganti[x.ke]) y.ke = ganti[x.ke]; return y; }));
  await buang(Object.keys(ganti));
  return Object.keys(ganti).length;
}
export const eksporCadangan = () => JSON.stringify({ aplikasi: 'dompet-harian', versi: 1, dibuat: kini(), data: bawaan() });
/** Memulihkan cadangan tanpa menghapus yang ada: yang hilang atau terhapus dikembalikan, yang lebih baru di sini dibiarkan. */
export async function pulihkanCadangan(teks) {
  let isi;
  try { isi = JSON.parse(teks); } catch (e) { throw new Error(tr('File ini bukan cadangan Dompet Harian.')); }
  if (!isi || isi.aplikasi !== 'dompet-harian' || !Array.isArray(isi.data)) throw new Error(tr('File ini bukan cadangan Dompet Harian.'));
  const data = isi.data.filter(r => r && typeof r.id === 'string' && typeof r.s === 'string' && r.u > 0), kembali = data.filter(r => { const s = db.peta.get(r.id); return !r.x && (!s || s.x); });
  const baru = data.filter(r => { const s = db.peta.get(r.id); return s && !s.x && !r.x && r.u > s.u; });
  await tulis(kembali); await tulis(baru, 'pulih');
  return kembali.length + baru.length;
}
export async function kosongkan() {
  const nama = db.nama;
  if (gudang) { const t = gudang.transaction(['data', 'alat'], 'readwrite'); t.objectStore('data').clear(); t.objectStore('alat').clear(); await selesai(t); }
  db.peta = new Map(); isiBawaan(); berubah('kosong', []);
  return nama;
}
export { jenisSaham, fmt };
