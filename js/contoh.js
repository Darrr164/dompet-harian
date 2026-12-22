/** Data contoh untuk melihat-lihat. Disimpan di tempat terpisah, jadi tidak pernah tercampur dengan catatanmu. */
import * as D from './data.js';
import { hariIni, geserHari, geserBulan, blnIni, kini, dinding } from './format.js';
import { tr, bahasa } from './bahasa.js';

/** Diisi ulang kalau bahasanya diganti, supaya nama catatannya ikut berganti. */
export async function isiContoh(ulang) {
  if (!ulang && D.daftarRek().length && await D.ambilAlat('bahasa') === bahasa()) return;
  await D.kosongkan(); await D.simpanAlat('bahasa', bahasa());
  const h = hariIni(), b = blnIni(), jam = kini().slice(11), semua = [], rek = {}, awal = geserBulan(b, -7) + '-01T00:00:00';
  [['bca', 'BCA', 'bank', 'telang', 3250000], ['jago', 'Jago', 'bank', 'jeruk', 812500], ['gopay', 'GoPay', 'dompet', 'pandan', 64000], ['tunai', tr('Tunai'), 'tunai', 'lemon', 150000], ['kk', tr('Kartu kredit'), 'utang', 'cenil', -425000]].forEach(([id, nama, jenis, w, saldo], i) => { rek[id] = { id: 'rek-' + id, s: 'rek', nama, jenis, w, o: i + 1, awal: 0, per: awal, saldo }; });
  let n = 0; const tx = (t, j, nominal, k, c, r, ke) => { if (t <= h + 'T' + jam) semua.push({ id: 'c' + (++n), s: 'tx', j, t, n: nominal, k: k || undefined, c, r: 'rek-' + r, ke: ke ? 'rek-' + ke : undefined }); };
  const hari = (d, w) => geserHari(h, -d) + 'T' + w + ':00';
  tx(h + 'T' + (jam < '08:41:00' ? '00:01:00' : '08:41:00'), 'k', 18000, 'k-makan', tr('Kopi susu#contoh'), 'gopay'); tx(h + 'T' + (jam < '10:15:00' ? '00:02:00' : '10:15:00'), 'k', 10000, 'k-didik', tr('Fotokopi modul#contoh'), 'tunai');
  tx(hari(1, '19:05'), 'k', 22000, 'k-makan', tr('Ayam geprek#contoh'), 'gopay'); tx(hari(1, '12:58'), 'k', 14500, 'k-transport', tr('Gojek ke kampus#contoh'), 'gopay'); tx(hari(1, '07:50'), 't', 100000, null, '', 'bca', 'gopay');
  tx(hari(2, '16:22'), 'k', 20000, 'k-makan', tr('Es teh dan camilan#contoh'), 'gopay'); tx(hari(2, '07:35'), 'k', 12500, 'k-makan', tr('Bubur ayam#contoh'), 'tunai'); tx(hari(3, '15:10'), 'k', 20000, 'k-transport', tr('Isi bensin#contoh'), 'tunai'); tx(hari(3, '12:30'), 'k', 23000, 'k-makan', tr('Nasi padang#contoh'), 'tunai'); tx(hari(4, '20:48'), 'k', 22000, 'k-transport', tr('Gojek pulang#contoh'), 'gopay'); tx(hari(4, '12:10'), 'k', 17500, 'k-makan', tr('Makan siang kantin#contoh'), 'gopay');
  let biji = 11; const acak = (a, z) => a + (biji = (biji * 48271) % 2147483647) % (z - a);
  const JAJAN = [[tr('Kopi susu#contoh'), 'k-makan', 18], [tr('Nasi padang#contoh'), 'k-makan', 23], [tr('Ayam geprek#contoh'), 'k-makan', 22], [tr('Warteg#contoh'), 'k-makan', 16], [tr('Gojek ke kampus#contoh'), 'k-transport', 14.5], [tr('Isi bensin#contoh'), 'k-transport', 25], [tr('Mie ayam#contoh'), 'k-makan', 17], [tr('Fotokopi#contoh'), 'k-didik', 8], [tr('Indomaret#contoh'), 'k-belanja', 32], [tr('Nonton#contoh'), 'k-hibur', 50]];
  for (let m = 0; m < 7; m++) {
    const bl = geserBulan(b, -m), d = (x, w) => bl + '-' + ('0' + x).slice(-2) + 'T' + w + ':00';
    tx(d(1, '09:02'), 'm', 2500000, 'm-saku', tr('Uang saku#contoh'), 'bca'); tx(d(1, '10:20'), 'k', 1100000, 'k-tinggal', tr('Kos#contoh'), 'bca'); tx(d(5, '19:11'), 'k', 94000, 'k-tagihan', tr('Paket data#contoh'), 'jago'); if (m % 2 === 0) tx(d(12, '16:20'), 'm', 1050000, 'm-proyek', tr('Proyek desain#contoh'), 'jago'); tx(d(14, '13:05'), 'k', m ? acak(60, 160) * 1000 : 189000, 'k-didik', tr('Buku statistika#contoh'), 'kk'); if (m) tx(d(20, '10:00'), 't', 200000, null, tr('Bayar kartu#contoh'), 'bca', 'kk');
    for (let x = 2; x <= 28; x++) { const t = d(x, ('0' + acak(8, 21)).slice(-2) + ':' + ('0' + acak(0, 59)).slice(-2)); if (t >= hari(4, '00:00')) break; for (let i = acak(0, 3) + (m === 1 ? 1 : 0); i > 0; i--) { const [c, k, r] = JAJAN[acak(0, JAJAN.length)]; tx(t, 'k', Math.round(r * acak(85, 125) / 50) * 500, k, c, ['gopay', 'tunai', 'jago', 'gopay'][acak(0, 4)]); } if (x % 9 === 0) tx(d(x, '07:30'), 't', 250000, null, '', 'bca', x % 2 ? 'gopay' : 'tunai'); }
  }
  // Saldo awalnya dihitung mundur, supaya saldo sekarang bulat dan enak dilihat.
  Object.values(rek).forEach(r => { r.awal = r.saldo - semua.reduce((s, x) => s + (x.r === r.id ? (x.j === 'm' ? x.n : -x.n) : 0) + (x.ke === r.id ? x.n : 0), 0); delete r.saldo; });
  const beli = geserBulan(b, -6) + '-10T10:00:00', inv = (id, aset, kode, jumlah, harga, lain) => Object.assign({ id: 'ci-' + id, s: 'inv', t: beli, aksi: 'Beli', aset, kode, jumlah, harga, biaya: 0, c: '' }, lain);
  await D.tulis([...Object.values(rek), ...semua.map(x => JSON.parse(JSON.stringify(x))), inv(1, 'Saham', 'BBCA', 400, 6350), inv(2, 'Saham', 'TLKM', 600, 2050), inv(3, 'Saham AS', 'US:AAPL', .5, 326.4117647, { kurs: 17000 }), inv(4, 'Emas', 'EMAS', 1.5, 2010000), inv(5, 'Obligasi', 'ORI027T3', 3000000, 100, { kupon: .0665, tempo: '2028-02-15' }),
    { id: 'ren-c1', s: 'ren', t: kini(), kode: 'TLKM', entry: 2140, cut: 2060, target: 2400, batas: 100000, c: tr('Tunggu di dekat harga support#contoh') }, { id: 'atur-target', s: 'atur', Saham: 30, 'Saham AS': 20, Emas: 25, Obligasi: 25 }, { id: 'pantau-ASII', s: 'pantau', kode: 'ASII' }, Object.assign({}, D.ambil('k-makan'), { a: 750000 }),
    ...Array.from({ length: 60 }, (_, i) => { const x = 60 - i, w = 1 - x * .0006 + Math.sin(i / 5) * .008; return { id: 'nilai-' + geserHari(h, -x), s: 'nilai', t: geserHari(h, -x), nilai: Math.round(13040175 * w), modal: 12559500, kas: 3500000 + i * 6000, per: {} }; })]);
}
/** Harga contoh, dibuat mirip jawaban Google Script. Bukan harga sebenarnya. */
export function pasarContoh() {
  const t = kini().slice(0, 16), s = (kode, nama, aset, harga, kemarin, lain) => Object.assign({ kode, nama, aset, harga, kemarin, hari: harga / kemarin - 1, hi: harga * 1.18, lo: harga * .82, b1: .021, b3: -.034, ytd: .087, t1: .112, ma50: harga * .98, ma200: harga * 1.02, vol: 82e6, rata: 95e6, pe: /^Saham/.test(aset) ? 14.2 : null }, lain);
  const div = (n, cum, bayar, d12) => ({ d12, lalu: { n, cum: geserHari(hariIni(), -80), bayar: geserHari(hariIni(), -60) }, nanti: cum && { n, cum, bayar } }), nanti = geserHari(hariIni(), 9);
  const radar = [['ASII', 'Astra International', 5150, 5000, 2.9], ['BBRI', 'Bank Rakyat Indonesia', 3910, 3880, 2.3], ['ANTM', 'Aneka Tambang', 3040, 2950, 2.1], ['ICBP', 'Indofood CBP', 8625, 8700, 1.4], ['PGAS', 'Perusahaan Gas Negara', 1785, 1770, 1.2], ['UNTR', 'United Tractors', 27900, 28100, .9], ['KLBF', 'Kalbe Farma', 1290, 1285, .7]].map(([kode, nama, harga, kemarin, x]) => ({ kode, nama, harga, hari: harga / kemarin - 1, vol: 60e6 * x, rata: 60e6, dariHi: -.12, div: div(40, null, null, harga * .04) }));
  return { segar: t, ms: Date.now(), ke: 1, emasUsd: 3595, galat: [], pasar: [s('IHSG', 'Indeks Harga Saham Gabungan', 'Indeks', 8120.4, 8094.1), s('ICBI', 'Indeks obligasi Indonesia (ICBI)', 'Indeks', 459.2, 459), s('EMAS', 'Emas per gram', 'Emas', 2129360, 2118000), s('USDIDR', 'Dolar AS ke rupiah', 'Kurs', 18420, 18420), s('SP500', 'S&P 500', 'Indeks', 7205.3, 7188.9), s('NASDAQ', 'Nasdaq Composite', 'Indeks', 24310.6, 24190.2),
    s('BBCA', 'Bank Central Asia', 'Saham', 5975, 6000, { div: div(55, nanti, geserHari(nanti, 20), 300) }), s('TLKM', 'Telkom Indonesia', 'Saham', 2160, 2140), s('ASII', 'Astra International', 'Saham', 5150, 5000), s('US:AAPL', 'Apple Inc', 'Saham AS', 343.12, 340.9, { simbol: 'NASDAQ:AAPL' })],
    radar: { t, porsi: 1, daftar: radar }, radarAs: { t, hari: hariIni(), buka: false, jam: ['21:30', '04:00'], mulai: t, sesi: hariIni(), berjalan: false, porsi: 1, daftar: [] },
    dividen: [{ kode: 'BBCA', nama: 'Bank Central Asia', n: 55, cum: nanti, record: geserHari(nanti, 2), bayar: geserHari(nanti, 20), harga: 5975, ket: tr('Contoh dividen interim#contoh') }], info: { cek: t, sisa: 0, lengkap: true, tunda: false }, infoAs: { kunci: false, ikut: ['US:AAPL'], perlu: 0, cek: null, tunda: false } };
}
export { dinding };
