/** Memindahkan catatan dari Google Sheets lama atau file CSV: isi tabnya disalin lalu ditempel. */
import * as D from './data.js';
import { angka, pecahan } from './format.js';
import { ASET } from './hitung.js';
import { tr } from './bahasa.js';

/** Memisahkan tabel yang ditempel. Google Sheets memakai tab, CSV memakai koma atau titik koma dengan tanda kutip. */
export function bacaTabel(teks) {
  const s = String(teks).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'), awal = s.split('\n', 1)[0], p = awal.includes('\t') || /\t/.test(s) ? '\t' : (awal.match(/;/g) || []).length > (awal.match(/,/g) || []).length ? ';' : ',', baris = [];
  let sel = '', kutip = false, b = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (kutip) { if (c === '"') { if (s[i + 1] === '"') { sel += '"'; i++; } else kutip = false; } else sel += c; }
    else if (c === '"' && !sel) kutip = true;
    else if (c === p) { b.push(sel); sel = ''; }
    else if (c === '\n') { b.push(sel); baris.push(b); b = []; sel = ''; }
    else sel += c;
  }
  if (sel || b.length) { b.push(sel); baris.push(b); }
  return baris.map(r => r.map(x => x.trim())).filter(r => r.some(x => x));
}
const BLN = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, ags: 8, agt: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 }, dua = n => ('0' + n).slice(-2);
/** "22 Des 2026, 08:41", "22/12/2026 8.41.05", atau "2026-12-22 08:41" menjadi jam dinding. Tanpa jam dianggap pukul 12 siang. */
export function bacaWaktu(s, tanpaJam) {
  s = String(s || '').trim();
  let y, m, d, sisa, k = /^(\d{4})-(\d{1,2})-(\d{1,2})(.*)$/.exec(s);
  if (k) { y = +k[1]; m = +k[2]; d = +k[3]; sisa = k[4]; }
  else if ((k = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(.*)$/.exec(s))) { d = +k[1]; m = +k[2]; y = +k[3]; sisa = k[4]; }
  else if ((k = /^(\d{1,2})[ -]([a-z]{3})[a-z]*\.?[ -](\d{4})(.*)$/i.exec(s))) { d = +k[1]; m = BLN[k[2].toLowerCase()]; y = +k[3]; sisa = k[4]; }
  if (!m || m > 12 || d < 1 || d > 31 || y < 1990 || y > 2200) return null;
  const w = /(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?/.exec(sisa || ''), tgl = y + '-' + dua(m) + '-' + dua(d);
  return tanpaJam ? tgl : tgl + 'T' + (w && +w[1] < 24 ? dua(w[1]) + ':' + w[2] + ':' + (w[3] || '00') : '12:00:00');
}
const sidik = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const nominal = s => (/^\s*[-\u2212(]|Rp\s*[-\u2212]/.test(s) ? -1 : 1) * Math.round(angka(String(s).replace(/,\d{1,2}$/, '')));

/* Judul kolom dan jenis dalam bahasa Inggris, dari CSV yang diunduh saat tampilannya berbahasa Inggris. */
const JUDUL = { date: 'tanggal', time: 'jam', type: 'jenis', category: 'kategori', amount: 'nominal', note: 'catatan', account: 'rekening', 'to account': 'ke rekening' }, JENIS = { pengeluaran: 'k', expense: 'k', pemasukan: 'm', income: 'm', transfer: 't' };

/** Menyusun rencana impor tanpa menyimpannya, supaya bisa dilihat dulu. */
export function rencanakanImpor(teks) {
  const t = bacaTabel(teks);
  if (!t.length) throw new Error(tr('Tempel isi tabnya dulu.'));
  const kepala = t[0].map(x => JUDUL[x.toLowerCase()] || x.toLowerCase()), ke = n => kepala.indexOf(n), jenis = ke('saldo awal') >= 0 ? 'rek' : ke('aksi') >= 0 && ke('aset') >= 0 ? 'inv' : ke('nominal') >= 0 && ke('jenis') >= 0 ? 'tx' : null;
  let isi = t.slice(1), kolom = ke;
  if (!jenis) {
    const URUT = ['waktu', 'jenis', 'kategori', 'nominal', 'catatan', 'rekening', 'ke rekening', 'id']; // tab Transaksi yang ditempel tanpa judulnya
    if (!bacaWaktu(t[0][0]) || !JENIS[(t[0][1] || '').toLowerCase()]) throw new Error(tr('Kolomnya tidak dikenali. Salin seluruh tab Transaksi, Rekening, atau Investasi, termasuk baris judulnya.'));
    isi = t; kolom = n => URUT.indexOf(n);
  }
  const rek = D.daftarRek().slice(), kat = D.daftarKat().slice(), baru = [], hitung = {}, hasil = { jenis: jenis || 'tx', n: 0, lewati: 0, rekBaru: [], katBaru: [], catatan: baru }, sel = (r, n) => { const i = kolom(n); return i < 0 ? '' : r[i] || ''; };
  const unik = kunci => { hitung[kunci] = (hitung[kunci] || 0) + 1; return 'imp-' + sidik(kunci + '|' + hitung[kunci]); };
  const cariRek = nama => { const n = nama.replace(/\s+/g, ' ').trim(); if (!n || n === '-') return ''; let r = rek.find(q => q.nama.toLowerCase() === n.toLowerCase()); if (!r) { const w = Object.keys(D.WARNA_REK); r = { id: 'rek-' + sidik('rek|' + n.toLowerCase()), s: 'rek', nama: n.slice(0, 30), jenis: D.tebakJenisRek(n), w: w[rek.length % w.length], awal: 0, per: '', o: rek.length + 1 }; rek.push(r); baru.push(r); hasil.rekBaru.push(r.nama); } return r.id; };
  const cariKat = (j, nama) => { const n = nama.trim() || 'Lainnya'; let k = kat.find(q => q.j === j && D.samaKat(q, n)); if (!k) { k = { id: j + '-' + sidik('kat|' + n.toLowerCase()), s: 'kat', j, nama: n.slice(0, 40), ik: 'titik', a: 0, o: 50 + kat.length }; kat.push(k); baru.push(k); hasil.katBaru.push(k.nama); } return k.id; };
  for (const r of isi) {
    if (hasil.jenis === 'rek') {
      const nama = sel(r, 'nama'), per = bacaWaktu(sel(r, 'per tanggal'));
      if (!nama || /^total$/i.test(nama)) { hasil.lewati++; continue; }
      const id = cariRek(nama), ada = D.ambil(id), lama = baru.find(x => x.id === id), isiRek = { awal: nominal(sel(r, 'saldo awal')), per: per || '' };
      if (lama) Object.assign(lama, isiRek); else baru.push(Object.assign({}, ada, isiRek));
    } else if (hasil.jenis === 'inv') {
      const w = bacaWaktu(sel(r, 'waktu')), aset = ASET.find(a => a.toLowerCase() === sel(r, 'aset').toLowerCase()), us = aset === 'Saham AS', jumlah = /[.,]\d{3}$/.test(sel(r, 'jumlah')) && !us && aset !== 'Emas' ? angka(sel(r, 'jumlah')) : angka(sel(r, 'jumlah')), harga = us ? pecahan(sel(r, 'harga')) : angka(sel(r, 'harga')), kurs = angka(sel(r, 'kurs'));
      if (!w || !aset || !(jumlah > 0) || !(harga > 0) || (us && !(kurs > 0))) { hasil.lewati++; continue; }
      const x = { id: sel(r, 'id') || unik(['inv', w, sel(r, 'aksi'), aset, sel(r, 'kode'), jumlah, harga].join('|')), s: 'inv', t: w, aksi: /^jual$/i.test(sel(r, 'aksi')) ? 'Jual' : 'Beli', aset, kode: D.rapikanKode(aset, sel(r, 'kode')), jumlah, harga, biaya: Math.abs(nominal(sel(r, 'biaya'))), c: sel(r, 'catatan') }, kupon = angka(sel(r, 'kupon per tahun')) / 100, tempo = bacaWaktu(sel(r, 'jatuh tempo'), true);
      if (us) x.kurs = kurs; if (kupon > 0) x.kupon = kupon; if (tempo) x.tempo = tempo;
      baru.push(x);
    } else {
      const j = JENIS[sel(r, 'jenis').toLowerCase()], w = kolom('tanggal') >= 0 ? bacaWaktu(sel(r, 'tanggal') + ' ' + sel(r, 'jam')) : bacaWaktu(sel(r, 'waktu')), n = Math.abs(nominal(sel(r, 'nominal')));
      if (!j || !w || !n) { hasil.lewati++; continue; }
      const x = { id: sel(r, 'id') || unik(['tx', w, j, sel(r, 'kategori'), n, sel(r, 'catatan'), sel(r, 'rekening'), sel(r, 'ke rekening')].join('|')), s: 'tx', j, t: w, n, c: sel(r, 'catatan') }, dari = cariRek(sel(r, 'rekening')), tuju = j === 't' ? cariRek(sel(r, 'ke rekening')) : '';
      if (dari) x.r = dari; if (tuju) x.ke = tuju; if (j !== 't') x.k = cariKat(j, sel(r, 'kategori'));
      baru.push(x);
    }
    hasil.n++;
  }
  if (!hasil.n) throw new Error(tr('Tidak ada baris yang bisa dibaca.'));
  return hasil;
}
export const simpanImpor = h => D.tulis(h.catatan);
