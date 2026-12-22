import * as D from '../js/data.js';
import * as H from '../js/hitung.js';
import { geserBulan, geserHari, rp, terbilang, pecahan, angka, ringkas, kini, dinding } from '../js/format.js';
let lulus = 0; const gagal = [];
const sama = (nama, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) lulus++; else { gagal.push(nama); console.log('GAGAL', nama, JSON.stringify(a), 'harusnya', JSON.stringify(b)); } };
const dekat = (nama, a, b, t = 1e-6) => { if (Math.abs(a - b) <= t * Math.max(1, Math.abs(b))) lulus++; else { gagal.push(nama); console.log('GAGAL', nama, a, 'harusnya', b); } };
const salah = async (nama, fn, pola) => { try { await fn(); gagal.push(nama); console.log('GAGAL', nama, 'tidak ada galat'); } catch (e) { if (pola.test(e.message)) lulus++; else { gagal.push(nama); console.log('GAGAL', nama, e.message); } } };

sama('rupiah', [rp(1250000), rp(-425000), terbilang(25000), pecahan('0.391'), pecahan('1.234,50'), angka('1.250.000'), ringkas(16891675)], ['Rp1.250.000', '\u2212Rp425.000', 'dua puluh lima ribu rupiah', .391, 1234.5, 1250000, '17 jt']);
sama('bulan', [geserBulan('2026-01', -1), geserBulan('2026-12', 1), geserHari('2026-03-01', -1)], ['2025-12', '2027-01', '2026-02-28']);

/* Rekening dan saldo */
await D.bukaData(null);
sama('kategori bawaan', [D.daftarKat('k').length, D.daftarKat('m').length, D.bawaan().length], [11, 6, 0]);
const [bca, gopay, tunai, kk] = await D.tambahRek([{ nama: ' BCA ', awal: 3250000 }, { nama: 'GoPay', awal: 64000 }, { nama: 'Tunai', awal: 150000 }, { nama: 'Kartu kredit', awal: -425000 }]);
sama('jenis dan warna', [bca.jenis, gopay.jenis, tunai.jenis, kk.jenis, bca.w, gopay.w, tunai.w, kk.w], ['bank', 'dompet', 'tunai', 'utang', 'telang', 'jeruk', 'lemon', 'cenil']);
sama('kas', D.kas(), 3039000);
await salah('nama kembar', () => D.tambahRek([{ nama: 'bca' }]), /sudah ada/);
await salah('nama kosong', () => D.tambahRek([{ nama: '  ' }]), /Isi nama/);
const kopi = await D.simpanTx({ j: 'k', n: 18000, k: 'k-makan', c: 'Kopi susu', r: gopay.id });
sama('beli kopi', D.saldo().get(gopay.id), 46000);
await D.simpanTx({ j: 'k', n: 50000, k: 'k-hibur', c: 'Lama', r: gopay.id, t: '2020-01-01T08:00' });
sama('sebelum saldo awal tidak dihitung', D.saldo().get(gopay.id), 46000);
await D.simpanTx({ j: 't', n: 100000, r: bca.id, ke: gopay.id });
sama('transfer', [D.saldo().get(bca.id), D.saldo().get(gopay.id), D.kas()], [3150000, 146000, 3021000]);
await D.simpanTx(Object.assign({}, kopi, { n: 20000 }));
sama('ubah nominal', D.saldo().get(gopay.id), 144000);
await D.buang(kopi.id);
sama('hapus', D.saldo().get(gopay.id), 164000);
await D.ubahRek(gopay.id, { saldo: 200000, nama: 'Gopay' });
sama('setel saldo', [D.saldo().get(gopay.id), D.namaRek(gopay.id)], [200000, 'Gopay']);
await salah('transfer ke diri sendiri', () => D.simpanTx({ j: 't', n: 1, r: bca.id, ke: bca.id }), /harus berbeda/);
await salah('tanpa kategori', () => D.simpanTx({ j: 'k', n: 1000 }), /kategori/);
await salah('tanpa nominal', () => D.simpanTx({ j: 'k', n: 0, k: 'k-makan' }), /nominal/);

/* 800 langkah acak: saldo turunan harus sama dengan buku yang dihitung terpisah */
{
  await D.bukaData(null);
  const rek = await D.tambahRek(['A', 'B', 'C'].map(nama => ({ nama, awal: 1e6 }))), buku = Object.fromEntries(rek.map(r => [r.id, 1e6])), hidup = [];
  let biji = 7; const acak = n => (biji = (biji * 48271) % 2147483647) % n;
  const efek = (x, t) => { if (x.j === 'm') buku[x.r] += t * x.n; else buku[x.r] -= t * x.n; if (x.j === 't') buku[x.ke] += t * x.n; };
  let cocok = true;
  for (let i = 0; i < 800; i++) {
    const p = acak(10);
    if (p < 6 || !hidup.length) { const j = 'kmt'[acak(3)], r = rek[acak(3)].id, ke = rek[(rek.findIndex(q => q.id === r) + 1 + acak(2)) % 3].id, x = await D.simpanTx({ j, n: 1 + acak(90000), k: j === 'm' ? 'm-lain' : 'k-lain', r, ke }); efek(x, 1); hidup.push(x); }
    else if (p < 8) { const x = hidup.splice(acak(hidup.length), 1)[0]; await D.buang(x.id); efek(x, -1); }
    else { const n = acak(hidup.length), x = hidup[n], y = await D.simpanTx(Object.assign({}, x, { n: 1 + acak(90000) })); efek(x, -1); efek(y, 1); hidup[n] = y; }
    if (rek.some(r => D.saldo().get(r.id) !== buku[r.id])) { cocok = false; break; }
  }
  sama('800 langkah acak', cocok, true);
}

/* Perbandingan bulan */
{
  const tx = [['2026-12-01', 1100000, 'k-tinggal'], ['2026-12-05', 624500, 'k-makan'], ['2026-12-22', 28000, 'k-makan'], ['2026-11-01', 1100000, 'k-tinggal'], ['2026-11-22', 812000, 'k-makan'], ['2026-11-28', 300000, 'k-hibur']].map(([t, n, k], i) => ({ id: 't' + i, j: 'k', t: t + 'T10:00:00', n, k, c: '' })).concat({ id: 'm', j: 'm', t: '2026-12-02T09:00:00', n: 2500000, k: 'm-saku', c: '' }, { id: 'tr', j: 't', t: '2026-12-03T09:00:00', n: 9e6, c: '' });
  const v = H.banding(tx, '2026-12', '2026-12-22T20:00:00');
  sama('banding sampai tanggal yang sama', [v.ini.keluar, v.dulu.keluar, v.penuh.keluar, v.ini.masuk], [1752500, 1912000, 2212000, 2500000]);
  const w = H.banding(tx, '2026-11', '2026-12-22T20:00:00');
  sama('bulan lalu utuh', [w.ini.keluar, w.berjalan], [2212000, false]);
  const r = H.rekapBulan(tx), s = H.temuan(v, D.KATEGORI_AWAL.map(k => k.id === 'k-makan' ? { ...k, a: 700000 } : k), r).map(k => k.map(p => p.b || p).join(''));
  sama('temuan anggaran', s[0], 'Makan & minum sudah 93% dari anggaran, sisa Rp47.500 untuk 9 hari.');
  sama('deret bulan', H.deretBulan(r, 0, '2026-12').length, 2);
}

/* Investasi: angka yang sama dengan rancangan */
{
  await D.bukaData(null);
  const t = '2026-06-01T10:00:00';
  await D.simpanInv({ aksi: 'Beli', aset: 'Saham', kode: 'bbca', jumlah: 400, harga: 6350, t }); await D.simpanInv({ aksi: 'Beli', aset: 'Saham', kode: 'TLKM', jumlah: 600, harga: 2050, t });
  await D.simpanInv({ aksi: 'Beli', aset: 'Saham AS', kode: 'aapl', jumlah: .5, harga: 2774500 / 17000 / .5, kurs: 17000, t }); await D.simpanInv({ aksi: 'Beli', aset: 'Emas', jumlah: 1.5, harga: 2010000, t }); await D.simpanInv({ aksi: 'Beli', aset: 'Obligasi', kode: 'ORI027T3', jumlah: 3e6, harga: 100, kupon: .0665, tempo: '2028-02-15', t });
  const pasar = { segar: 'x', pasar: [{ aset: 'Saham', kode: 'BBCA', harga: 5975, kemarin: 6000 }, { aset: 'Saham', kode: 'TLKM', harga: 2160, kemarin: 2140 }, { aset: 'Saham AS', kode: 'US:AAPL', harga: 343.12, kemarin: 340.9 }, { aset: 'Emas', kode: 'EMAS', harga: 2129360, kemarin: 2118000 }, { aset: 'Kurs', kode: 'USDIDR', harga: 18420, kemarin: 18420 }], dividen: [{ kode: 'BBCA', n: 50, cum: '2026-11-10', record: '2026-11-12', bayar: '2026-12-01' }, { kode: 'BBCA', n: 60, cum: '2026-05-10', record: '2026-05-12', bayar: '2026-05-20' }, { kode: 'TLKM', n: 20, cum: '2026-12-28', record: '2026-12-30', bayar: '2027-01-15' }] };
  const p = D.porto(pasar, '2026-12-22');
  sama('nilai', Math.round(p.total.nilai), 13040175); sama('modal', Math.round(p.total.modal), 12559500); sama('per aset', H.ASET.map(a => Math.round(p.per[a])), [3686000, 3160135, 3194040, 3000000]);
  sama('hari ini', Math.round(p.total.hariIni), -10000 + 12000 + 20446 + 17040); sama('dividen', [p.total.dividen, p.total.dividenNanti], [18000, 10800]);
  dekat('impas setelah dividen', p.posisi.find(x => x.kode === 'BBCA').impas, 6350 - 45);
  await salah('jual melebihi', () => D.simpanInv({ aksi: 'Jual', aset: 'Saham', kode: 'BBCA', jumlah: 500, harga: 6000 }), /melebihi yang tercatat \(4 lot\)/);
  const [bank] = await D.tambahRek([{ nama: 'Bank', awal: 0, per: '2026-01-01T00:00:00' }]);
  await D.simpanInv({ id: 'jual1', aksi: 'Jual', aset: 'Saham', kode: 'BBCA', jumlah: 200, harga: 6500, biaya: 3250, catatKas: true, r: bank.id });
  const q = D.porto(pasar, '2026-12-22');
  sama('realisasi', Math.round(q.total.realisasi), 200 * 6500 - 3250 - 1270000); sama('uang hasil jual masuk rekening', D.saldo().get(bank.id), 1296750); sama('catatannya', D.ambil('inv-jual1').c, 'Jual 2 lot BBCA');
  await D.hapusInv('jual1'); sama('dihapus bersama', [D.saldo().get(bank.id), D.ambil('inv-jual1')], [0, undefined]);
  await D.simpanHargaManual('Emas', 'EMAS', 2000000); sama('harga manual', Math.round(D.porto(pasar, '2026-12-22').per.Emas), 3000000); await D.simpanHargaManual('Emas', 'EMAS', 0); sama('harga manual dilepas', Math.round(D.porto(pasar, '2026-12-22').per.Emas), 3194040);
  sama('tanpa harga memakai modal', Math.round(D.porto({}, '2026-12-22').total.nilai), Math.round(D.porto({}, '2026-12-22').total.modal));
  await salah('target', () => D.simpanTarget({ Saham: 50 }), /tepat 100/); await D.simpanTarget({ Saham: 40, 'Saham AS': 20, Emas: 20, Obligasi: 20 });
  const b = H.bagiDana(p.per, D.target(), 2000000); dekat('bagi dana habis', b.reduce((s, x) => s + x.n, 0), 2000000); sama('dana ke yang kurang', [b[0].a, b[0].n > 1.99e6], ['Saham', true]);
  sama('kode dipakai', D.kodeDipakai().sort(), ['Emas|EMAS', 'Obligasi|ORI027T3', 'Saham AS|US:AAPL', 'Saham|BBCA', 'Saham|TLKM']);

  /* Rencana: ruginya tidak boleh melewati batas */
  await D.simpanRencana({ kode: 'BBCA', entry: 6000, cut: 5800, target: 6500, batas: 100000 }, 18420);
  const r = D.daftarRencana()[0], x = H.hitungRencana(r, D.atur(), 18420); sama('lot rencana', x.lot, 4); sama('rugi di bawah batas', x.rugi <= 100000 && x.rugi + x.satuLot > 100000, true);
  await salah('cut di atas entry', () => D.simpanRencana({ kode: 'BBCA', entry: 5000, cut: 5100, target: 6000, batas: 1e5 }), /di bawah harga entry/); await salah('kode salah', () => D.simpanRencana({ kode: 'BB', entry: 1, cut: 1, target: 1, batas: 1 }), /4 huruf/);
  sama('status', [H.statusRencana(r, { harga: 5975 }, null, '2026-12-22').teks, H.statusRencana(r, { harga: 5800 }, null, '2026-12-22').kena, H.statusRencana(r, { harga: 6600 }, null, '2026-12-22').arah], ['0,4% di bawah entry', true, 1]);
  const S = H.simulasi(H.historis({}, '2026-12-22'), { Saham: 25, 'Saham AS': 25, Emas: 25, Obligasi: 25 }, '2026-12-22'); sama('simulasi tahun', [S.baik.t, S.buruk.t, S.r.length], [2025, 2018, 8]);
}

/* Dua perangkat yang berubah sendiri-sendiri lalu digabung */
{
  await D.bukaData(null); await D.tambahRek([{ nama: 'BCA', awal: 1000 }]); const a1 = await D.simpanTx({ j: 'k', n: 10, k: 'k-makan', c: 'dari HP' }), petaA = D.db.peta, A = JSON.parse(JSON.stringify(D.bawaan()));
  await D.bukaData(null); await D.tambahRek([{ nama: 'bca', awal: 2000 }]); await D.simpanTx({ j: 'k', n: 20, k: 'k-makan', c: 'dari laptop', r: D.daftarRek()[0].id });
  sama('rekening kembar disatukan', await D.satukanRekening(A), 1);
  const masihAda = await D.gabung(A); sama('laptop masih punya yang baru', masihAda, true); sama('gabungan', [D.daftarRek().length, D.daftarTx().length, D.namaRek(D.daftarTx().find(x => x.c === 'dari laptop').r)], [1, 2, 'BCA']);
  const B = JSON.parse(JSON.stringify(D.bawaan())), petaB = D.db.peta;
  D.db.peta = petaA; await D.gabung(B); sama('kedua sisi sama', D.bawaan().map(r => r.id).sort(), [...petaB.values()].filter(r => r.u > 0).map(r => r.id).sort()); sama('tidak ada yang perlu dikirim lagi', await D.gabung(B), false);
  await D.buang(a1.id); const C = JSON.parse(JSON.stringify(D.bawaan())); D.db.peta = petaB; await D.gabung(C); sama('hapus ikut tersalin', D.ambil(a1.id), undefined);
  const teks = D.eksporCadangan(); await D.bukaData(null); sama('pulihkan', [await D.pulihkanCadangan(teks) > 0, D.daftarTx().length, D.daftarRek().length], [true, 1, 1]); await D.buang(D.daftarTx()[0].id); await D.pulihkanCadangan(teks); sama('yang terhapus kembali', D.daftarTx().length, 1);
  await salah('bukan cadangan', () => D.pulihkanCadangan('{"a":1}'), /bukan cadangan/);
}
/* Kategori */
{
  await D.bukaData(null); const d = D.daftarKat().map(k => ({ ...k })); d.find(k => k.id === 'k-makan').nama = 'Makan'; d.splice(d.findIndex(k => k.id === 'k-hibur'), 1); d.push({ j: 'k', nama: 'Kucing', ik: 'hati', a: 50000 });
  await D.simpanKategori(d); sama('kategori', [D.namaKat('k-makan'), D.daftarKat('k').length, D.daftarKat('k').some(k => k.nama === 'Kucing'), D.ambil('k-hibur')], ['Makan', 11, true, undefined]);
  await salah('kategori kembar', () => D.simpanKategori([{ j: 'k', nama: 'a' }, { j: 'k', nama: 'A' }, { j: 'm', nama: 'b' }]), /nama yang sama/);
}
console.log('hitung: ' + lulus + ' lulus, ' + gagal.length + ' gagal'); process.exitCode = gagal.length ? 1 : 0;
