/** Semua hitungan keuangan dan investasi. Fungsinya murni: menerima catatan, mengembalikan angka. */
import { geserBulan, geserHari, jmlHari, nmBulanSaja, nmPendek, nmTgl, tglPendek, nmBulan, as, fmt, rp, rpTanda, pct, ringkas, des, polos, perLembar } from './format.js';
import { tr, nanti } from './bahasa.js';

export const JENIS = { k: nanti('Pengeluaran'), m: nanti('Pemasukan'), t: nanti('Transfer') };
export const ASET = ['Saham', 'Saham AS', 'Emas', 'Obligasi'];
export const jenisSaham = a => a === 'Saham' || a === 'Saham AS';
export const asetKode = k => as(k) ? 'Saham AS' : 'Saham';

/* ---------- Rekening ---------- */
/** Catatan sebelum saldo awal diisi dianggap sudah termasuk di saldo itu, jadi tidak dihitung lagi. */
export const ikutSaldo = (rek, t) => !!rek && (!rek.per || t >= rek.per);
export function saldoRekening(rek, tx) {
  const peta = new Map(rek.map(r => [r.id, r])), saldo = new Map(rek.map(r => [r.id, r.awal || 0]));
  for (const x of tx) {
    if (x.r && ikutSaldo(peta.get(x.r), x.t)) saldo.set(x.r, saldo.get(x.r) + (x.j === 'm' ? x.n : -x.n));
    if (x.j === 't' && x.ke && ikutSaldo(peta.get(x.ke), x.t)) saldo.set(x.ke, saldo.get(x.ke) + x.n);
  }
  return saldo;
}

/* ---------- Rekap bulan ---------- */
export function rangkum(daftar) {
  const o = { masuk: 0, keluar: 0, n: 0, kat: {}, katMasuk: {} };
  for (const x of daftar) {
    if (x.j === 't') continue; // pindah antar rekening sendiri, bukan pemasukan atau pengeluaran
    const k = x.j === 'm' ? o.katMasuk : o.kat;
    o.n++; o[x.j === 'm' ? 'masuk' : 'keluar'] += x.n; k[x.k] = (k[x.k] || 0) + x.n;
  }
  return o;
}
export function perBulan(tx) {
  const peta = {};
  for (const x of tx) { const b = x.t.slice(0, 7); (peta[b] || (peta[b] = [])).push(x); }
  return peta;
}
export function rekapBulan(tx) {
  const peta = perBulan(tx);
  return Object.keys(peta).sort().map(b => Object.assign(rangkum(peta[b]), { b, d: Math.min(...peta[b].filter(x => x.j !== 't').map(x => +x.t.slice(8, 10)), 31) })).filter(m => m.n);
}
/** Tanggal mulai mencatat bila bulan pertama tidak utuh, selain itu 1. */
export const mulaiCatat = (rekap, b) => rekap.length && rekap[0].b === b && rekap[0].d > 3 ? rekap[0].d : 1;
const rentang = (n, b) => (n > 1 ? '1\u2060\u2013\u2060' : '') + n + '\u00a0' + nmPendek(b);
/** Bulan berjalan dibandingkan dengan tanggal yang sama bulan lalu, supaya adil. */
export function banding(tx, b, kini) {
  const berjalan = b === kini.slice(0, 7), lalu = geserBulan(b, -1), hari = +kini.slice(8, 10), batas = berjalan ? Math.min(hari, jmlHari(lalu)) : 31, peta = perBulan(tx), txLalu = peta[lalu] || [];
  return {
    b, lalu, berjalan, batas, hari, tx: peta[b] || [],
    ini: rangkum(peta[b] || []), dulu: rangkum(txLalu.filter(x => +x.t.slice(8, 10) <= batas)), penuh: rangkum(txLalu), adaLalu: txLalu.some(x => x.j !== 't'),
    labelIni: berjalan ? rentang(hari, b) : nmPendek(b),
    labelLalu: berjalan && batas < jmlHari(lalu) ? rentang(batas, lalu) : nmPendek(lalu) + (lalu.slice(0, 4) !== b.slice(0, 4) ? ' ' + lalu.slice(0, 4) : '')
  };
}
/** Kalimat "yang menonjol" untuk satu bulan. Setiap kalimat adalah potongan teks; { b } berarti ditebalkan. */
export function temuan(v, kategori, rekap, nmKat = k => k.nama) {
  const s = [], nama = k => { const c = kategori.find(c => c.id === k); return c ? nmKat(c) : tr('Tanpa kategori'); }, sisaHari = jmlHari(v.b) - v.hari, keluar = v.tx.filter(x => x.j === 'k');
  kategori.filter(k => k.j === 'k' && k.a).map(k => ({ k: nmKat(k), a: k.a, p: v.ini.kat[k.id] || 0 })).filter(k => k.p >= .8 * k.a).sort((a, b) => b.p / b.a - a.p / a.a).slice(0, 2)
    .forEach(k => s.push([{ b: k.k }, k.p > k.a ? ' ' + tr('melewati anggaran sebesar {rp}.', { rp: rp(k.p - k.a) }) : ' ' + tr('sudah {pct} dari anggaran, sisa {rp}{pilih}', { pct: pct(k.p / k.a, 0), rp: rp(k.a - k.p), pilih: v.berjalan && sisaHari ? ' ' + tr('untuk {sisaHari} hari.', { sisaHari }) : '.' })]));
  if (v.dulu.keluar && mulaiCatat(rekap, v.lalu) === 1) {
    const naik = Object.keys(v.ini.kat).map(k => [k, v.ini.kat[k] - (v.dulu.kat[k] || 0)]).sort((a, b) => b[1] - a[1])[0];
    if (naik && naik[1] >= 25000) s.push([tr('Kenaikan terbesar ada di') + ' ', { b: nama(naik[0]) }, tr(': {rpTanda} dibanding {labelLalu}.', { rpTanda: rpTanda(naik[1]), labelLalu: v.labelLalu })]);
  }
  // Perkiraan memakai pola sisa bulan lalu, jadi biaya sekali sebulan seperti kos tidak terhitung berulang.
  const sisaLalu = v.penuh.keluar - v.dulu.keluar, hariCatat = v.hari - mulaiCatat(rekap, v.b) + 1;
  if (v.berjalan && v.ini.keluar && sisaLalu > 0 && mulaiCatat(rekap, v.lalu) <= v.hari + 1) s.push([tr('Kalau sisa bulan ini seperti {nmBulanSaja}, total {nmBulanSaja2} sekitar', { nmBulanSaja: nmBulanSaja(v.lalu), nmBulanSaja2: nmBulanSaja(v.b) }) + ' ', { b: 'Rp' + ringkas(v.ini.keluar + sisaLalu) }, '.']);
  else if (v.berjalan && hariCatat >= 5 && v.ini.keluar) s.push([tr('Rata-rata pengeluaran') + ' ', { b: rp(v.ini.keluar / hariCatat) }, ' ' + tr('per hari.')]);
  if (v.ini.masuk) {
    const sisa = v.ini.masuk - v.ini.keluar;
    s.push(sisa >= 0 ? [{ b: pct(sisa / v.ini.masuk, 0) }, ' ' + (v.berjalan ? tr('dari pemasukan bulan ini belum terpakai.') : tr('dari pemasukan {bulan} belum terpakai.', { bulan: nmPendek(v.b) }))] : [tr('Pengeluaran melebihi pemasukan sebesar') + ' ', { b: rp(-sisa) }, '.']);
  }
  if (keluar.length > 2) { const m = keluar.reduce((a, b) => b.n > a.n ? b : a); s.push([tr('Pengeluaran terbesar:') + ' ', { b: (m.c || nama(m.k)) + ' ' + rp(m.n) }, ' ' + tr('pada {tglPendek}.', { tglPendek: tglPendek(m.t) })]); }
  return s.slice(0, 5);
}
/** Deret bulan sampai bulan ini. n = 0 berarti sejak catatan pertama. */
export function deretBulan(rekap, n, akhir) {
  const awal = rekap.length ? rekap[0].b : akhir, r = [];
  for (let b = akhir; (n ? r.length < n : b >= awal) && r.length < 120; b = geserBulan(b, -1)) r.unshift(b);
  return r;
}

/* ---------- Posisi investasi ---------- */
/** Obligasi dicatat dalam nominal, harganya persen dari nominal (100 = par). */
export const nilaiKotor = (aset, jumlah, harga) => aset === 'Obligasi' ? jumlah * harga / 100 : jumlah * harga;
/** Posisi per instrumen dengan metode harga rata-rata. */
export function hitungPosisi(catatan) {
  const pos = {};
  catatan.slice().sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0).forEach(r => {
    const k = r.aset + '|' + r.kode, p = pos[k] || (pos[k] = { aset: r.aset, kode: r.kode, jumlah: 0, modal: 0, modalAsal: 0, realisasi: 0, kupon: null, tempo: null });
    const kurs = r.kurs || 1, biaya = r.biaya || 0, nilai = nilaiKotor(r.aset, r.jumlah, r.harga) * kurs;
    if (r.aksi === 'Beli') {
      p.jumlah += r.jumlah; p.modal += nilai + biaya; p.modalAsal += (nilai + biaya) / kurs; // dolar untuk saham AS, rupiah untuk yang lain
    } else {
      const porsi = p.jumlah > 0 ? Math.min(1, r.jumlah / p.jumlah) : 0;
      p.realisasi += nilai - biaya - p.modal * porsi;
      p.modal -= p.modal * porsi; p.modalAsal -= p.modalAsal * porsi; p.jumlah = Math.max(0, p.jumlah - r.jumlah);
      if (p.jumlah < 1e-6) { p.jumlah = 0; p.modal = 0; p.modalAsal = 0; }
    }
    if (r.kupon != null) p.kupon = r.kupon;
    if (r.tempo) p.tempo = r.tempo;
  });
  return Object.values(pos);
}
/**
 * Portofolio lengkap. pasar: { pasar: [...], dividen: [...] } dari Google Script (boleh kosong), manual: { 'Emas|EMAS': harga }.
 * Tanpa harga, nilainya memakai modal.
 */
export function portofolio(catatan, pasar, manual, atur, hariIni) {
  const semua = hitungPosisi(catatan), aktif = semua.filter(p => p.jumlah > 0), peta = {};
  (pasar.pasar || []).forEach(r => { peta[r.aset + '|' + r.kode] = r; });
  const dolar = peta['Kurs|USDIDR'] || {}, milik = dividenKu(catatan, pasar.dividen || [], atur, dolar.harga || 0, hariIni);
  const posisi = aktif.map(p => {
    const k = p.aset + '|' + p.kode, r = peta[k] || {}, us = p.aset === 'Saham AS', kurs = us ? dolar.harga || p.modal / p.modalAsal : 1, tangan = manual[k] || null;
    const harga = tangan || (p.aset === 'Obligasi' ? 100 : r.harga) || null, nilai = harga ? nilaiKotor(p.aset, p.jumlah, harga) * kurs : p.modal;
    const kemarin = !tangan && r.kemarin && r.harga ? nilaiKotor(p.aset, p.jumlah, r.kemarin) * (us ? dolar.kemarin || kurs : 1) : null;
    const o = {
      aset: p.aset, kode: p.kode, nama: r.nama || polos(p.kode), jumlah: p.jumlah, modal: p.modal, modalAsal: p.modalAsal, rata: p.modalAsal / p.jumlah * (p.aset === 'Obligasi' ? 100 : 1),
      harga, manual: tangan, nilai, untung: nilai - p.modal, untungKurs: us && harga ? p.modalAsal * kurs - p.modal : null, hariIni: kemarin == null ? null : nilai - kemarin, kurs,
      realisasi: p.realisasi, kupon: p.kupon, tempo: p.tempo, tanpaHarga: !harga, dividen: milik.filter(d => d.kode === p.kode)
    };
    // Harga impas setelah dividen hanya jelas selama belum ada yang dijual.
    if (jenisSaham(p.aset) && !catatan.some(c => c.aksi === 'Jual' && c.kode === p.kode)) o.impas = (p.modalAsal - o.dividen.reduce((s, d) => s + (d.sudah ? d.asal : 0), 0)) / p.jumlah;
    return o;
  }).sort((a, b) => ASET.indexOf(a.aset) - ASET.indexOf(b.aset) || b.nilai - a.nilai);
  const jumlah = k => posisi.reduce((s, p) => s + (p[k] || 0), 0), div = sudah => milik.reduce((s, d) => s + (d.sudah === sudah ? d.bersih : 0), 0);
  return {
    posisi, semua,
    total: { nilai: jumlah('nilai'), modal: jumlah('modal'), hariIni: posisi.some(p => p.hariIni != null) ? jumlah('hariIni') : null, kurs: jumlah('untungKurs'), realisasi: semua.reduce((s, p) => s + p.realisasi, 0), dividen: div(true), dividenNanti: div(false) },
    per: Object.fromEntries(ASET.map(a => [a, posisi.filter(p => p.aset === a).reduce((s, p) => s + p.nilai, 0)]))
  };
}

/* ---------- Dividen ---------- */
const harianNy = typeof Intl !== 'undefined' && new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
/** Hari dagang saham AS berganti pukul 21.00 waktu New York, saat sesi malamnya mulai. */
const hariDagang = c => as(c.kode) ? harianNy.format(new Date(new Date(c.t).getTime() + 3 * 36e5)) : c.t.slice(0, 10);
/** KSEI tetap memuat jadwal lama setelah emiten mengubahnya. Jumlah yang sama dalam 60 hari dihitung sekali, memakai yang terakhir. */
export const tanpaKembar = semua => semua.filter(d => as(d.kode) || !semua.some(e => e.kode === d.kode && e.n === d.n && e.record > d.record && e.record <= geserHari(d.record, 60)));
/** Dividen yang menjadi hakmu: lembar yang dimiliki pada cum date, setelah pajak. "asal" dalam mata uang sahamnya, "bersih" dalam rupiah. */
export function dividenKu(catatan, semua, atur, kurs, hariIni) {
  const saham = catatan.filter(c => jenisSaham(c.aset)), lembar = (kode, tgl) => saham.reduce((s, c) => s + (c.kode === kode && hariDagang(c) <= tgl ? (c.aksi === 'Beli' ? c.jumlah : -c.jumlah) : 0), 0);
  return tanpaKembar(semua.filter(d => d.n && saham.some(c => c.kode === d.kode)))
    .map(d => ({ kode: d.kode, n: d.n, cum: d.cum, bayar: d.bayar, lembar: lembar(d.kode, d.cum), sudah: !!d.bayar && d.bayar <= hariIni }))
    .filter(d => d.lembar > 1e-6)
    .map(d => { const asal = d.lembar * d.n * (1 - (as(d.kode) ? atur.pajakDividenAs : atur.pajakDividen)); return Object.assign(d, { asal, bersih: Math.round(asal * (as(d.kode) ? kurs : 1)) }); })
    .sort((a, b) => a.cum < b.cum ? 1 : -1);
}

/* ---------- Rencana trading ---------- */
/** Jumlah beli, dana, rugi, dan untung dalam rupiah, sudah termasuk biaya. Saham BEI per lot, saham AS boleh pecahan sampai 4 desimal. */
export function hitungRencana(r, atur, kursKini) {
  const us = as(r.kode), kurs = us ? r.kurs || kursKini : 1, beli = r.entry * (1 + (us ? atur.biayaBeliAs : atur.biayaBeli)), jual = x => x * (1 - (us ? atur.biayaJualAs : atur.biayaJual));
  const risiko = (beli - jual(r.cut)) * kurs, n = us ? Math.floor(r.batas / risiko * 1e4) / 1e4 : Math.floor(r.batas / (100 * risiko)) * 100; // lembar
  const rugi = n * risiko, untung = n * (jual(r.target) - beli) * kurs;
  return { n, lot: n / 100, satuLot: 100 * risiko, dana: n * beli * kurs, danaUsd: n * beli, rugi, untung, rasio: untung / rugi, impas: rugi / (rugi + untung), kurs };
}
export function cekRencana(r, atur, kurs) {
  const us = as(r.kode);
  if (!r.entry || !r.cut) return tr('Isi harga entry dan cut loss-nya dulu.');
  if (r.cut >= r.entry) return tr('Cut loss harus di bawah harga entry.');
  if (!r.target) return tr('Isi targetnya dulu.');
  if (r.target <= r.entry) return tr('Target harus di atas harga entry.');
  if (!r.batas) return tr('Isi batas ruginya dulu.');
  if (us && !(r.kurs || kurs)) return tr('Kurs dolar belum tersedia. Perbarui harga dulu.');
  const x = hitungRencana(r, atur, kurs);
  if (!us && x.lot < 1) return tr('Batas rugi itu belum cukup untuk 1 lot. Dengan jarak cut loss ini, 1 lot berisiko {rp}.', { rp: rp(Math.ceil(x.satuLot)) });
  return x.n ? '' : tr('Batas rugi itu terlalu kecil untuk jarak cut loss ini.');
}
/** Dividen yang cum date-nya sudah lewat sejak rencana dibuat. Harga biasanya sudah turun sebesar itu. */
export function dividenLewat(r, saham) { const d = saham && saham.div; return d && d.lalu && r.t && d.lalu.cum >= r.t.slice(0, 10) ? d.lalu : null; }
/** saham: harga terakhirnya, radarAs: keadaan sesi AS. */
export function statusRencana(r, saham, radarAs, hariIni) {
  const p = saham && saham.harga, us = as(r.kode), a = radarAs || {};
  if (!p) return { teks: tr('Harga belum tersedia') };
  // Titik terendah dan tertinggi sesi hanya berlaku untuk rencana yang dibuat sebelum sesi itu mulai.
  const lama = !r.t || (us ? !!a.mulai && r.t < a.mulai : r.t.slice(0, 10) < hariIni), saat = us && !a.buka ? tr('Sesi terakhir') : tr('Hari ini#kena'), lewat = dividenLewat(r, saham);
  if (p <= r.cut) return { teks: lewat && p + lewat.n > r.cut ? tr('Di bawah cut loss, tapi masih di atasnya kalau dividen {perLembar} dihitung', { perLembar: perLembar(r.kode, lewat.n) }) : tr('Harga di cut loss atau di bawahnya'), arah: -1, kena: true };
  if (p >= r.target) return { teks: tr('Harga sudah mencapai target'), arah: 1, kena: true };
  if (lama && saham.loHari && saham.loHari <= r.cut) return { teks: tr('{saat} sempat menyentuh cut loss', { saat }), arah: -1, kena: true };
  if (lama && saham.hiHari && saham.hiHari >= r.target) return { teks: tr('{saat} sempat menyentuh target', { saat }), arah: 1, kena: true };
  const d = p / r.entry - 1;
  return { teks: !d ? tr('Tepat di harga entry') : d > 0 ? tr('{pct} di atas entry', { pct: pct(d) }) : tr('{pct} di bawah entry', { pct: pct(-d) }), arah: 0 };
}
/** Volume dibanding rata-rata pada porsi jam bursa yang sama. */
export const laju = (x, porsi) => x.vol && x.rata ? x.vol / x.rata / (porsi || 1) : null;
export function kalimatTren(p) {
  if (!p.harga || !p.ma50 || !p.ma200) return null;
  const a = p.harga > p.ma50, b = p.harga > p.ma200;
  return a && b ? tr('Harga di atas rata-rata 50 dan 200 hari: tren jangka pendek dan panjangnya sedang naik.') : !a && !b ? tr('Harga di bawah rata-rata 50 dan 200 hari: tren jangka pendek dan panjangnya sedang turun.')
    : a ? tr('Harga di atas rata-rata 50 hari tetapi di bawah rata-rata 200 hari: mulai membaik dalam jangka pendek, tren panjangnya masih turun.') : tr('Harga di bawah rata-rata 50 hari tetapi di atas rata-rata 200 hari: sedang melemah dalam jangka pendek, tren panjangnya masih naik.');
}

/* ---------- Porsi dan simulasi ---------- */
/** Membagi dana baru supaya mendekati target porsi yang diisi sendiri. */
export function bagiDana(per, target, dana) {
  const T = ASET.reduce((s, a) => s + per[a], 0), kurang = ASET.map(a => Math.max(0, target[a] / 100 * (T + dana) - per[a])), s = kurang.reduce((p, q) => p + q, 0);
  return s ? ASET.map((a, i) => ({ a, n: dana * kurang[i] / s, jadi: (per[a] + dana * kurang[i] / s) / (T + dana) })).filter(x => x.n >= 1) : [];
}
/* Posisi akhir tahun: IHSG, S&P 500, emas (USD/oz), USD/IDR, ICBI (total return). Sumber: Google Finance IDX:COMPOSITE dan INDEXSP:.INX (S&P 500 2019: davemanuel.com),
   StatMuse Money untuk emas, kurs tengah Bank Indonesia, PHEI/IBPA untuk ICBI (2020 dihitung dari return 2021 sebesar 5,91%). Diambil 22 Desember 2026. */
export const AKHIR_TAHUN = [
  [2017, 6355.65, 2673.61, 1302.55, 13548, 243.085], [2018, 6194.5, 2506.85, 1282.82, 14481, 241.0615], [2019, 6299.54, 3230.78, 1517.39, 13901, 274.53], [2020, 5979.07, 3756.07, 1896.49, 14105, 314.24],
  [2021, 6581.48, 4766.18, 1828.39, 14269, 332.8078], [2022, 6850.62, 3839.5, 1823.54, 15731, 344.7816], [2023, 7272.8, 4769.83, 2062.96, 15416, 374.614], [2024, 7079.91, 5881.63, 2623.84, 16162, 392.6628], [2025, 8646.94, 6845.5, 4315.13, 16782, 441.4269]];
/** Perubahan per tahun tiap aset dalam rupiah. Tahun berjalan ikut kalau harga pasarnya ada dan masih satu tahun setelah data terakhir. */
export function historis(pasar, hariIni) {
  const cari = k => ((pasar.pasar || []).find(p => p.kode === k) || {}).harga, d = AKHIR_TAHUN.slice(), th = +hariIni.slice(0, 4), kini = [cari('IHSG'), cari('SP500'), pasar.emasUsd, cari('USDIDR'), cari('ICBI')];
  if (th === d[d.length - 1][0] + 1 && kini.every(n => n > 0)) d.push([th, ...kini]);
  return d.slice(1).map((b, i) => { const a = d[i]; return { tahun: b[0], Saham: b[1] / a[1] - 1, 'Saham AS': b[2] * b[4] / (a[2] * a[4]) - 1, Emas: b[3] * b[4] / (a[3] * a[4]) - 1, Obligasi: b[5] / a[5] - 1 }; });
}
export function simulasi(H, bobot, hariIni) {
  const berjalan = +hariIni.slice(0, 4), r = H.map(x => ({ t: x.tahun, n: ASET.reduce((q, a) => q + bobot[a] / 100 * x[a], 0) })), tumbuh = r.reduce((p, x) => p * (1 + x.n), 1);
  // Lama dalam tahun. Tahun berjalan dihitung sebagian, dan hanya kalau angkanya sudah ada.
  const lama = H.length - (H[H.length - 1].tahun === berjalan ? 1 - (Date.parse(hariIni + 'T00:00Z') - Date.UTC(berjalan, 0, 1)) / 31536e6 : 0);
  return { r, tumbuh, perTahun: Math.pow(tumbuh, 1 / lama) - 1, baik: r.reduce((a, b) => b.n > a.n ? b : a), buruk: r.reduce((a, b) => b.n < a.n ? b : a), nama: x => x.t + (x.t === berjalan ? ' ' + tr('(berjalan)') : ''), awal: H[0].tahun - 1 };
}
export const satuan = p => p.aset === 'Saham' ? tr('{des} lot', { des: des(p.jumlah / 100, 2) }) : p.aset === 'Saham AS' ? tr('{des} lembar', { des: des(p.jumlah, 8) }) : p.aset === 'Emas' ? tr('{des} gram', { des: des(p.jumlah, 4) }) : tr('Nominal {rp}', { rp: rp(p.jumlah) });
export const jumlahBeli = (r, x) => as(r.kode) ? tr('{des} lembar', { des: des(x.n, 4) }) : tr('{fmt} lot', { fmt: fmt(x.lot) });
export { nmBulan, nmTgl };
