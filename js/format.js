/** Angka, uang, dan tanggal dengan kebiasaan Indonesia. Tidak menyentuh layar, jadi bisa dites langsung. */

const bulat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const pecah = {};
export const MINUS = '\u2212';
export const fmt = n => bulat.format(n);
export const des = (n, d = 2) => (pecah[d] || (pecah[d] = new Intl.NumberFormat('id-ID', { maximumFractionDigits: d }))).format(n);
export const rp = n => (Math.round(n) < 0 ? MINUS : '') + 'Rp' + fmt(Math.abs(Math.round(n)));
export const rpTanda = n => (Math.round(n) > 0 ? '+' : '') + rp(n);
export const pct = (n, d = 1) => (n < 0 ? MINUS : '') + des(Math.abs(n) * 100, d) + '%';
export const pctTanda = (n, d = 1) => (n > 0 ? '+' : '') + pct(n, d);
export function ringkas(n) {
  const a = Math.abs(n), t = n < 0 ? MINUS : '';
  for (const [b, s] of [[1e12, ' T'], [1e9, ' M'], [1e6, ' jt'], [1e3, ' rb']]) if (a >= b) return t + des(a / b, a / b < 10 ? 1 : 0) + s;
  return t + fmt(a);
}

/** Membaca angka ketikan Indonesia: "1.250.000", "0,5", "0.5". */
export function angka(s) {
  s = String(s).replace(/[^\d.,]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  return s && isFinite(s) ? Number(s) : 0;
}
/** Angka yang boleh pecahan: lembar, gram, dan dolar. Satu titik dibaca sebagai desimal: "0.391", "0,391", "1.234,50". */
export function pecahan(s) {
  s = String(s).replace(/[^\d.,]/g, '');
  const i = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  if (i >= 0) s = s.split(s[i]).length === 2 ? s.slice(0, i).replace(/[.,]/g, '') + '.' + s.slice(i + 1) : s.replace(/[.,]/g, '');
  return s && isFinite(s) ? Number(s) : 0;
}
/** Kebalikan dari pecahan(): tanpa titik ribuan, supaya terbaca lagi dengan benar. */
export const isiPecahan = n => n.toFixed(8).replace(/\.?0+$/, '').replace('.', ',');

export function terbilang(n) {
  const s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'], b = Math.floor;
  const f = x => x < 12 ? s[x] : x < 20 ? f(x - 10) + ' belas' : x < 100 ? f(b(x / 10)) + ' puluh ' + f(x % 10) :
    x < 200 ? 'seratus ' + f(x - 100) : x < 1000 ? f(b(x / 100)) + ' ratus ' + f(x % 100) : x < 2000 ? 'seribu ' + f(x - 1000) :
    x < 1e6 ? f(b(x / 1e3)) + ' ribu ' + f(x % 1e3) : x < 1e9 ? f(b(x / 1e6)) + ' juta ' + f(x % 1e6) :
    x < 1e12 ? f(b(x / 1e9)) + ' miliar ' + f(x % 1e9) : f(b(x / 1e12)) + ' triliun ' + f(x % 1e12);
  return n > 0 ? (f(n) + ' rupiah').replace(/\s+/g, ' ').trim() : '';
}

/* Dolar untuk saham AS. Kodenya disimpan sebagai "US:AAPL" karena beberapa kode AS sama dengan kode BEI. */
export const as = k => /^US:/.test(k);
export const polos = k => String(k || '').replace(/^US:/, '');
export const usd = (n, d = 2) => (n < 0 ? MINUS : '') + 'US$' + new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: d }).format(Math.abs(n));
export const usdRingkas = n => 'US$' + (n >= 1e9 ? des(n / 1e9, 1) + ' miliar' : des(n / 1e6, n < 1e7 ? 1 : 0) + ' juta');
export const uang = (kode, n) => as(kode) ? usd(n) : rp(n);
export const angkaHarga = (kode, n) => as(kode) ? des(n, 2) : fmt(n);
export const rpLembar = n => 'Rp' + des(n, n < 100 ? 2 : 0); // dividen per lembar bisa pecahan rupiah
export const perLembar = (kode, n) => as(kode) ? usd(n, 4) : rpLembar(n);

/* Waktu disimpan sebagai jam dinding di perangkat, misalnya "2026-12-22T08:41:05", jadi bisa dibandingkan sebagai teks. */
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const dua = n => ('0' + n).slice(-2);
export const dinding = d => d.getFullYear() + '-' + dua(d.getMonth() + 1) + '-' + dua(d.getDate()) + 'T' + dua(d.getHours()) + ':' + dua(d.getMinutes()) + ':' + dua(d.getSeconds());
export const kini = () => dinding(new Date());
export const hariIni = () => kini().slice(0, 10);
export const blnIni = () => kini().slice(0, 7);
const utc = t => new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +(t.slice(8, 10) || 1)));
export const geserBulan = (b, n) => { const d = utc(b + '-01'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
export const geserHari = (t, n) => { const d = utc(t); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const jmlHari = b => new Date(Date.UTC(+b.slice(0, 4), +b.slice(5, 7), 0)).getUTCDate();
export const selisihHari = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const hariKe = t => utc(t).getUTCDay();
export const nmBulan = b => BULAN[+b.slice(5, 7) - 1] + ' ' + b.slice(0, 4);
export const nmBulanSaja = b => BULAN[+b.slice(5, 7) - 1];
export const nmPendek = b => BULAN[+b.slice(5, 7) - 1].slice(0, 3);
export const nmTgl = t => +t.slice(8, 10) + ' ' + nmPendek(t) + ' ' + t.slice(0, 4);
export const tglPendek = t => +t.slice(8, 10) + ' ' + nmPendek(t);
export const nmHari = t => HARI[hariKe(t)] + ', ' + tglPendek(t);
export const jam = t => t.slice(11, 16).replace(':', '.');
/** "Hari ini", "Kemarin", atau "Senin, 21 Des", ditambah tahun kalau bukan tahun ini. */
export function nmHariDekat(t, acuan = hariIni()) {
  const d = selisihHari(t.slice(0, 10), acuan);
  return d === 0 ? 'Hari ini' : d === 1 ? 'Kemarin' : nmHari(t) + (t.slice(0, 4) !== acuan.slice(0, 4) ? ' ' + t.slice(0, 4) : '');
}
export const besar1 = s => s ? s[0].toUpperCase() + s.slice(1) : s;
