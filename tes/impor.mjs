import * as D from '../js/data.js';
import { rencanakanImpor, simpanImpor, bacaWaktu, bacaTabel } from '../js/impor.js';
let lulus = 0, gagal = 0; const sama = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) lulus++; else { gagal++; console.log('GAGAL', n, JSON.stringify(a), 'harusnya', JSON.stringify(b)); } };
sama('waktu', ['22 Des 2026, 08:41', '22/12/2026 8.41.05', '2026-12-22 08:41', '5 May 2026', '31 Agu 2026', 'kemarin', '45/13/2026'].map(s => bacaWaktu(s)), ['2026-12-22T08:41:00', '2026-12-22T08:41:05', '2026-12-22T08:41:00', '2026-05-05T12:00:00', '2026-08-31T12:00:00', null, null]);
sama('csv berkutip', bacaTabel('a,b\n"x, ""y""",2\n'), [['a', 'b'], ['x, "y"', '2']]);
await D.bukaData(null);
const T = '\t';
let h = rencanakanImpor(['Nama\tSaldo awal\tPer tanggal\tSaldo sekarang\t\tTotal\tRp3.000', 'BCA\tRp3.250.000\t22 Des 2026, 08:00\tRp3.200.000', 'Kartu kredit\t-Rp425.000\t22 Des 2026, 08:00\t-Rp425.000'].join('\n')); await simpanImpor(h);
sama('rekening', [h.n, D.daftarRek().map(r => [r.nama, r.awal, r.jenis, r.per])], [2, [['BCA', 3250000, 'bank', '2026-12-22T08:00:00'], ['Kartu kredit', -425000, 'utang', '2026-12-22T08:00:00']]]);
const tx = ['Waktu\tJenis\tKategori\tNominal\tCatatan\tRekening\tKe rekening\tID', '22 Des 2026, 08:41\tPengeluaran\tMakan & minum\tRp18.000\tKopi susu\tbca\t\tabcd-1234', '22 Des 2026, 09:00\tPengeluaran\tKucing\tRp50.000\t\tGoPay\t\tabcd-1235', '22 Des 2026, 10:00\tTransfer\t\tRp100.000\t\tBCA\tGoPay\tabcd-1236', '21 Des 2026, 10:00\tPemasukan\tUang saku\tRp2.500.000\t\tBCA\t\tabcd-1237', 'rusak\tPengeluaran\tx\tRp1\t\t\t\t'].join('\n');
h = rencanakanImpor(tx); await simpanImpor(h);
sama('transaksi', [h.n, h.lewati, h.rekBaru, h.katBaru], [4, 1, ['GoPay'], ['Kucing']]); sama('saldo BCA', D.saldo().get(D.daftarRek()[0].id), 3250000 - 18000 - 100000); sama('saldo GoPay', D.saldo().get(D.daftarRek().find(r => r.nama === 'GoPay').id), 50000);
const n = D.daftarTx().length; h = rencanakanImpor(tx); await simpanImpor(h); sama('impor ulang tidak menggandakan', [D.daftarTx().length, h.rekBaru.length, h.katBaru.length], [n, 0, 0]);
const csv = '\ufeffTanggal,Jam,Jenis,Kategori,Nominal,Catatan,Rekening,Ke rekening\r\n2026-12-20,07:35,Pengeluaran,"Makan & minum",12500,"Bubur, ayam","BCA",""\r\n2026-12-20,07:35,Pengeluaran,"Makan & minum",12500,"Bubur, ayam","BCA",""\r\n';
h = rencanakanImpor(csv); await simpanImpor(h); sama('csv, dua baris yang sama tetap dua', [h.n, D.daftarTx().filter(x => x.c === 'Bubur, ayam').length], [2, 2]);
h = rencanakanImpor(['Waktu\tAksi\tAset\tKode\tJumlah\tSatuan\tHarga\tKurs\tBiaya\tKupon per tahun\tJatuh tempo\tCatatan\tID', '1 Jun 2026, 10:00\tBeli\tSaham\tBBCA\t400\tlembar\t6.350\t\tRp3.810\t\t\t\ti1', '1 Jun 2026, 10:00\tBeli\tSaham AS\tAAPL\t0,391\tlembar\t255,5\t17.850\t\t\t\t\ti2', '1 Jun 2026, 10:00\tBeli\tObligasi\tORI027T3\t3.000.000\tnominal Rp\t100\t\t\t6,65%\t15 Feb 2028\t\ti3', '1 Jun 2026, 10:00\tBeli\tEmas\tEMAS\t1,5\tgram\t2.010.000\t\t\t\t\t\ti4'].join('\n')); await simpanImpor(h);
sama('investasi', D.daftarInv().map(x => [x.kode, x.jumlah, x.harga, x.kurs, x.biaya, x.kupon, x.tempo]), [['BBCA', 400, 6350, undefined, 3810, undefined, undefined], ['US:AAPL', .391, 255.5, 17850, 0, undefined, undefined], ['ORI027T3', 3000000, 100, undefined, 0, .0665, '2028-02-15'], ['EMAS', 1.5, 2010000, undefined, 0, undefined, undefined]].map(r => r.map(x => x === undefined ? null : x)));
try { rencanakanImpor('halo\tdunia\n1\t2'); gagal++; } catch (e) { sama('kolom asing', /tidak dikenali/.test(e.message), true); }
console.log('impor: ' + lulus + ' lulus, ' + gagal + ' gagal'); process.exitCode = gagal ? 1 : 0;
