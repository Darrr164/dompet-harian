/**
 * Membaca satu kalimat catatan seperti "ayam geprek 25rb gopay" atau "transfer 100k bca to gopay yesterday" menjadi isian transaksi.
 * Bahasa Indonesia dan Inggris selalu dipahami dua-duanya, apa pun bahasa tampilannya.
 */
import { geserHari, hariKe, besar1 } from './format.js';

const KALI = { rb: 1e3, ribu: 1e3, rebu: 1e3, k: 1e3, thousand: 1e3, jt: 1e6, juta: 1e6, m: 1e6, mn: 1e6, mil: 1e6, million: 1e6, miliar: 1e9, milyar: 1e9, bn: 1e9, billion: 1e9 };
const GAUL = { seceng: 1e3, goceng: 5e3, ceban: 1e4, noban: 2e4, goban: 5e4, gocap: 5e4, sejuta: 1e6 };
const BLN = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, ags: 8, agt: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
const HR = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'], HR_EN = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const NAMA_BULAN = '(januari|jan|februari|feb|maret|mar|april|apr|mei|juni|jun|juli|jul|agustus|agu|ags|agt|september|sept|sep|oktober|okt|november|nov|desember|des)';
const BULAN_EN = '(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)';
const ANGKA_KATA = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11 };
const KATA_BILANGAN = '(?:satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|belas|puluh|seratus|ratus|seribu|ribu|sejuta|juta|setengah)';
const ANGKA_EN = Object.fromEntries(['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'].map((w, i) => [w, i + 1]).concat(['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'].map((w, i) => [w, (i + 2) * 10])));
const BILANGAN_EN = '(?:' + Object.keys(ANGKA_EN).reverse().join('|') + '|hundred|thousand|million|half|and|an|a)';

/** Sebutan lain untuk rekening yang umum. Kuncinya nama rekening dengan huruf kecil. */
const ALIAS = {
  gopay: ['go-pay', 'go pay'], shopeepay: ['spay', 'shopee pay'], ovo: [], dana: [], linkaja: ['link aja'], jago: ['bank jago'], seabank: ['sea bank'], mandiri: ['livin'], bri: ['brimo'], bca: ['bank bca', 'm-bca'], bni: ['bank bni'],
  tunai: ['tunai', 'cash', 'kontan', 'uang tunai'], 'kartu kredit': ['cc', 'credit card', 'kredit'], 'credit card': ['cc', 'kartu kredit', 'kredit'], paylater: ['pay later', 'spaylater']
};
/** Kata kunci bawaan per kategori. Kalau kamu sudah pernah mencatat kata itu, kebiasaanmu yang dipakai lebih dulu. */
const KUNCI = {
  'k-makan': 'kopi|ngopi|teh|ayam|geprek|nasi|nasgor|padang|bubur|soto|bakso|mie|mi|indomie|sate|gado|pecel|warteg|kantin|makan|minum|sarapan|jajan|cemilan|camilan|snack|roti|kue|es|jus|boba|susu|buah|gorengan|martabak|seblak|pizza|burger|kfc|mcd|starbucks|gofood|grabfood|shopeefood|dimsum|lontong|batagor|siomay|cilok|ramen|sushi|bebek|lele|ikan|steak|donat|coklat|aqua|food|coffee|latte|cappuccino|espresso|matcha|tea|breakfast|brunch|lunch|dinner|supper|meal|noodle|rice|chicken|bread|toast|cake|cookie|juice|fruit|drink|milk|soup|porridge|fish|beef|egg|chocolate|icecream|pasta|salad|sandwich|fries|curry|satay|dumpling|donut|restaurant|cafe|canteen|bakery',
  'k-transport': 'gojek|goride|gocar|grab|grabbike|grabcar|maxim|ojek|ojol|angkot|bus|damri|kereta|krl|mrt|lrt|whoosh|travel|bensin|pertalite|pertamax|parkir|tol|etoll|e-toll|taksi|bluebird|bengkel|ban|oli|pesawat|transport|taxi|cab|uber|train|ride|fare|fuel|petrol|gasoline|parking|toll|flight|ferry|mechanic|tire',
  'k-belanja': 'belanja|indomaret|alfamart|shopee|tokopedia|lazada|baju|kaos|celana|jaket|sepatu|sandal|tas|sabun|sampo|shampo|shampoo|deterjen|skincare|odol|tisu|superindo|borma|yogya|supermarket|minimarket|charger|kabel|parfum|shopping|groceries|grocery|clothes|clothing|shirt|tshirt|pants|jeans|shoes|sneakers|bag|jacket|dress|socks|hat|umbrella|soap|makeup|cosmetics|toothpaste|detergent|tissue',
  'k-tagihan': 'listrik|token|pln|pulsa|kuota|paket|data|wifi|indihome|internet|pdam|spotify|netflix|youtube|icloud|langganan|iuran|cicilan|pajak|admin|asuransi|electricity|bill|subscription|insurance|installment|tax|credit',
  'k-tinggal': 'kos|kost|kosan|kontrakan|sewa|laundry|galon|gas|rent|dorm|apartment|housing',
  'k-didik': 'fotokopi|fotocopy|fotokopian|print|ngeprint|jilid|buku|modul|ukt|spp|kuliah|kursus|les|pulpen|pensil|binder|praktikum|sertifikat|seminar|wisuda|education|book|textbook|notebook|photocopy|photocopies|copies|printing|tuition|course|class|pen|pencil|stationery|certificate|workshop|exam',
  'k-sehat': 'obat|apotek|dokter|klinik|vitamin|periksa|masker|gigi|bpjs|gym|health|medicine|meds|pharmacy|doctor|dentist|clinic|hospital|checkup|glasses',
  'k-hibur': 'nonton|bioskop|cgv|xxi|konser|game|steam|karaoke|liburan|wisata|hotel|futsal|badminton|bulutangkis|billiard|bowling|komik|novel|entertainment|movie|cinema|concert|holiday|vacation|trip|museum|comic|swimming',
  'k-sosial': 'kado|hadiah|sedekah|infaq|infak|zakat|donasi|patungan|traktir|kondangan|sumbangan|arisan|kolekte|gift|present|donation|charity|wedding|birthday|treat|offering',
  'k-invest': 'investasi|saham|reksadana|emas|obligasi|sbn|investment|stock|gold|bond',
  'm-gaji': 'gaji|gajian|honor|upah|salary|paycheck|payroll|wage',
  'm-saku': 'saku|kiriman|ortu|mama|papa|ibu|ayah|bunda|orangtua|allowance|pocket|parents|mom|mum|dad',
  'm-proyek': 'proyek|project|freelance|jasa|klien|fee|komisi|desain|client|commission|design|gig|tutoring',
  'm-invest': 'dividen|kupon|bunga|saham|obligasi|dividend|coupon|interest|bond|stock',
  'm-hadiah': 'bonus|hadiah|thr|cashback|refund|menang|lomba|beasiswa|prize|gift|scholarship|award|won|reimbursement'
};
const PETA_KUNCI = Object.entries(KUNCI).flatMap(([id, kata]) => kata.split('|').map(k => [k, id]));
const kataDari = s => String(s).toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(k => k.length > 1 && !/^\d+$/.test(k));

/** Mengingat kategori yang biasa kamu pilih untuk tiap kata, dari catatan yang sudah ada. */
export function buatIngatan(tx) {
  const o = { k: { utuh: {}, kata: {} }, m: { utuh: {}, kata: {} } }, tambah = (peta, kunci, k) => { const p = peta[kunci] || (peta[kunci] = Object.create(null)); p[k] = (p[k] || 0) + 1; };
  for (const x of tx) {
    if (x.j === 't' || !x.c) continue;
    const kata = kataDari(x.c);
    if (!kata.length) continue;
    tambah(o[x.j].utuh, '=' + kata.join(' '), x.k);
    new Set(kata).forEach(w => tambah(o[x.j].kata, '=' + w, x.k));
  }
  return o;
}
const terbanyak = p => Object.keys(p).sort((a, b) => p[b] - p[a])[0];
export function tebakKategori(catatan, j, kategori, ingatan) {
  const kata = kataDari(catatan), ada = id => kategori.some(k => k.id === id && k.j === j), ing = ingatan && ingatan[j];
  if (!kata.length || j === 't') return null;
  if (ing) {
    const utuh = ing.utuh['=' + kata.join(' ')], pilih = utuh && terbanyak(utuh);
    if (pilih && ada(pilih)) return pilih;
    const skor = {};
    kata.forEach(w => { const p = ing.kata['=' + w]; if (!p) return; const n = Object.values(p).reduce((a, b) => a + b, 0); for (const k in p) if (ada(k)) skor[k] = (skor[k] || 0) + p[k] / n * Math.min(1, .4 + n * .3); });
    const atas = terbanyak(skor);
    if (atas && skor[atas] >= .6) return atas;
  }
  const nama = kategori.find(k => k.j === j && kataDari(k.nama).some(w => w.length > 3 && kata.includes(w)));
  const bawaan = PETA_KUNCI.find(([w, id]) => id[0] === j && ada(id) && kata.some(x => x === w || (x.length > 4 && x === w + 's')));
  return bawaan ? bawaan[1] : nama ? nama.id : null;
}

function bacaBilangan(teks) { // "dua puluh lima ribu" menjadi 25000
  let total = 0, bagian = 0, satuan = 0;
  for (const w of teks.toLowerCase().trim().split(/\s+/)) {
    if (w === 'setengah') satuan = .5;
    else if (ANGKA_KATA[w]) satuan += ANGKA_KATA[w];
    else if (w === 'belas') satuan += 10;
    else if (w === 'puluh') { bagian += satuan * 10; satuan = 0; }
    else if (w === 'seratus') bagian += 100;
    else if (w === 'ratus') { bagian += satuan * 100; satuan = 0; }
    else { const kali = /juta/.test(w) ? 1e6 : 1e3, n = /^se/.test(w) ? 1 : bagian + satuan || 1; total += n * kali; bagian = satuan = 0; }
  }
  return Math.round(total + bagian + satuan);
}
function bacaInggris(teks) { // "two hundred and fifty thousand" menjadi 250000
  let total = 0, n = 0;
  for (const w of teks.toLowerCase().trim().split(/[\s-]+/)) {
    if (ANGKA_EN[w]) n += ANGKA_EN[w];
    else if (w === 'half') n = .5;
    else if (w === 'hundred') n = (n || 1) * 100;
    else if (w === 'thousand' || w === 'million') { total += (n || 1) * KALI[w]; n = 0; }
  }
  return Math.round(total + n);
}
const pola = nama => nama.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*');

/** Jam yang wajar untuk "kemarin siang" atau "tadi pagi". */
const BAGIAN = { pagi: '08:00', siang: '12:30', sore: '16:00', malam: '19:30', malem: '19:30', morning: '08:00', noon: '12:00', afternoon: '14:00', evening: '18:30', night: '20:00', tonight: '20:00', breakfast: '08:00', brunch: '10:30', lunch: '12:30', dinner: '19:00', supper: '19:00' };
const SAAT_EN = '(?: (morning|noon|afternoon|evening|night))?(?=\\s)';

/**
 * dasar: { rek, kat, ingatan, hariIni: 'yyyy-mm-dd', jenis: jenis yang sudah dipilih sendiri atau null, inggris: "2m" dibaca 2 juta }.
 * Hasil: { j, n, c, k, r, ke, tgl, jam, kira }. Yang tidak disebut bernilai null. "kira" berarti jamnya hanya perkiraan dari kata seperti "siang".
 */
export function tebak(teks, dasar) {
  const { rek = [], kat = [], ingatan = null, hariIni, jenis = null, inggris = false } = dasar, h = { j: jenis || 'k', n: 0, c: '', k: null, r: null, ke: null, tgl: null, jam: null, kira: false };
  let s = ' ' + String(teks || '').replace(/\s+/g, ' ').trim() + ' ';
  const ambil = (re, fn) => { const m = re.exec(s); if (m && fn(m) !== false) s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); };

  /* Tanggal dan jam. Tanggal tanpa tahun berarti yang terakhir lewat. */
  const lampau = (tgl, bln) => {
    let y = +hariIni.slice(0, 4), b = bln || +hariIni.slice(5, 7);
    for (let i = 0; i < 24; i++) {
      const t = y + '-' + ('0' + b).slice(-2) + '-' + ('0' + tgl).slice(-2), nyata = new Date(t + 'T00:00Z');
      if (!isNaN(nyata) && nyata.getUTCDate() === tgl && t <= hariIni) return t;
      if (bln) y--; else if (--b < 1) { b = 12; y--; }
    }
    return null;
  };
  const bulanKe = nama => nama ? BLN[nama.toLowerCase().slice(0, 3)] : 0;
  const setTgl = t => { if (!t || h.tgl) return false; h.tgl = t; };
  ambil(new RegExp('\\s(' + HR.join('|') + "|jum'at|ahad) (?:lalu|kemarin|kemaren)(?=\\s)", 'i'), m => { const w = m[1].toLowerCase().replace("'", '').replace('ahad', 'minggu'), d = (hariKe(hariIni) - HR.indexOf(w) + 7) % 7 || 7; return setTgl(geserHari(hariIni, -d)); });
  const lalu = (hari, w) => { if (setTgl(geserHari(hariIni, -hari)) === false) return false; if (w) { h.jam = BAGIAN[w.toLowerCase()]; h.kira = true; } };
  if (!/\s(?:hotel|inap|menginap|nginap|penginapan|villa|homestay)\s/i.test(s)) ambil(/\s(?:semalam|semalem|tadi mal[ae]m)(?=\s)/i, () => lalu(1, 'malam')); // "hotel semalam" berarti satu malam
  ambil(/\s(?:kemarin lusa|kemaren lusa|lusa kemarin)(?: (pagi|siang|sore|malam|malem))?(?=\s)/i, m => lalu(2, m[1]));
  ambil(/\s(?:kemarin|kemaren|kmrn|kmren)(?: (pagi|siang|sore|malam|malem))?(?=\s)/i, m => lalu(1, m[1]));
  ambil(/\stadi (pagi|siang|sore)(?=\s)/i, m => { h.jam = BAGIAN[m[1].toLowerCase()]; h.kira = true; });
  ambil(/\s(?:tadi|barusan)(?=\s)/i, () => {});
  ambil(/\s(\d{1,3}) hari (?:yang |yg )?lalu(?=\s)/i, m => setTgl(geserHari(hariIni, -m[1])));
  ambil(new RegExp('\\s(?:tgl|tanggal)\\.? ?(\\d{1,2})(?: ' + NAMA_BULAN + ')?(?=\\s)', 'i'), m => setTgl(lampau(+m[1], bulanKe(m[2]))));
  ambil(new RegExp('\\s(\\d{1,2}) ' + NAMA_BULAN + '(?=\\s)', 'i'), m => setTgl(lampau(+m[1], bulanKe(m[2]))));
  ambil(/\shari ini(?=\s)/i, () => {});
  ambil(/\s(?:jam|pukul|jm) ?(\d{1,2})(?:[.:](\d{2}))?(?: (pagi|siang|sore|malam|malem))?(?=\s)/i, m => {
    let j = +m[1]; const mnt = +(m[2] || 0), w = (m[3] || '').toLowerCase();
    if (j > 23 || mnt > 59) return false;
    if (j < 12 && (/sore|mal[ae]m/.test(w) || (w === 'siang' && j < 6))) j += 12;
    h.jam = ('0' + j).slice(-2) + ':' + ('0' + mnt).slice(-2); h.kira = false;
  });
  /* Tanggal dan jam dalam bahasa Inggris. */
  ambil(/\slast night(?=\s)/i, () => lalu(1, 'night'));
  ambil(new RegExp('\\s(?:the )?day before yesterday' + SAAT_EN, 'i'), m => lalu(2, m[1]));
  ambil(new RegExp('\\syesterday' + SAAT_EN, 'i'), m => lalu(1, m[1]));
  ambil(/\s(?:this )?(morning|afternoon|evening|tonight)(?=\s)/i, m => { if (!/^\s(?:this |tonight)/i.test(m[0])) return false; h.jam = BAGIAN[m[1].toLowerCase()]; h.kira = true; });
  ambil(/\s(?:just now|earlier today|today)(?=\s)/i, () => {});
  ambil(/\s(\d{1,3}|an?|one|two|three) (day|week)s? ago(?=\s)/i, m => setTgl(geserHari(hariIni, -(+m[1] || ANGKA_EN[m[1].toLowerCase()] || 1) * (/week/i.test(m[2]) ? 7 : 1))));
  ambil(/\s(?:last|on) (sun|mon|tue|wed|thu|fri|sat)(?:day|sday|nesday|rsday|urday|s|rs)?(?=\s)/i, m => { const d = (hariKe(hariIni) - HR_EN.indexOf(m[1].toLowerCase()) + 7) % 7; return setTgl(geserHari(hariIni, -(d || (/last/i.test(m[0]) ? 7 : 0)))); });
  ambil(new RegExp('\\s(?:on )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ' + BULAN_EN + '(?=\\s)', 'i'), m => setTgl(lampau(+m[1], bulanKe(m[2]))));
  ambil(new RegExp('\\s(?:on )?' + BULAN_EN + ' (?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?=\\s)', 'i'), m => setTgl(lampau(+m[2], bulanKe(m[1]))));
  ambil(/\s(?:on )?the (\d{1,2})(?:st|nd|rd|th)(?=\s)/i, m => setTgl(lampau(+m[1])));
  ambil(/\s(?:at )?(\d{1,2})(?:[.:](\d{2}))? ?(am|pm)(?=\s)/i, m => { const j = +m[1] % 12 + (/pm/i.test(m[3]) ? 12 : 0), mnt = +(m[2] || 0); if (+m[1] > 12 || !+m[1] || mnt > 59) return false; h.jam = ('0' + j).slice(-2) + ':' + ('0' + mnt).slice(-2); h.kira = false; });
  ambil(/\sat (\d{1,2})[.:](\d{2})(?=\s)/i, m => { if (+m[1] > 23 || +m[2] > 59) return false; h.jam = ('0' + m[1]).slice(-2) + ':' + m[2]; h.kira = false; });
  const kataWaktu = /\s(sarapan|pagi|siang|sore|malam|malem|breakfast|brunch|lunch|dinner|supper)(?=\s)/i.exec(s); // "makan siang kemarin"
  if (h.tgl && h.tgl !== hariIni && !h.jam && kataWaktu) { h.jam = BAGIAN[kataWaktu[1].toLowerCase()] || BAGIAN.pagi; h.kira = true; }

  /* Nominal. Beberapa nominal dijumlahkan, "2x15rb" dan "3 kopi @18rb" dikalikan. */
  s = s.replace(/\sat (?=(?:rp\.? ?)?(?:\d[\d.,]*\s?(?:k|rb|ribu|thousand|m|mn|million|jt|juta)|\d[\d.,]{3,})(?=\s))/gi, ' @'); // "3 donuts at 8k" sama dengan "3 donat @8rb"
  const tanda = /\s\+(?=\s?(?:rp|\d))/i.test(s), lemah = [], buang = [];
  let jumlah = [];
  const re = /(rp\.?\s?|idr\s?)?(\d[\d.,]*\d|\d)\s?(rb|ribu|rebu|k|thousand|jt|juta|miliar|milyar|million|mil|mn|m|billion|bn)?(?![\p{L}\d])/giu;
  for (let m; (m = re.exec(s));) {
    let sat = (m[3] || '').toLowerCase(), panjang = m[0].length;
    if (sat === 'm' && !inggris) { if (!/\sm$/i.test(m[0])) continue; sat = ''; panjang -= 2; } // "kain 2 m" berarti dua meter
    const depan = s[m.index - 1] || ' ', sebelum = s.slice(0, m.index), sesudah = s.slice(m.index + panjang);
    const kaliDepan = /(?:^|\s)(\d{1,3})\s?[x\u00d7*]\s?$/i.exec(sebelum), kaliBelakang = /^\s?[x\u00d7*]\s?(\d{1,3})(?=[\s,.]|$)/i.exec(sesudah);
    if (/[\p{L}\d.,-]/u.test(depan) && !kaliDepan) continue; // bagian dari kata, misalnya ORI027
    if (!m[1] && !sat && /^\s?[x\u00d7*]\s?(?:rp|\d)/i.test(sesudah) && !kaliBelakang) continue; // pengali "2x" dibaca bersama harganya
    if (!m[1] && !sat && /^%/.test(sesudah)) continue;
    let t = m[2].replace(/[.,]+$/, '');
    if (sat && /^(jt|juta|mil|m|bn|bil)/.test(sat) && (t.match(/[.,]/g) || []).length === 1) t = t.replace(',', '.');
    else t = t.replace(/\.(?=\d{3}(\D|$))/g, '').replace(/,(?=\d{3}(\D|$))/g, sat ? '.' : '').replace(',', '.');
    let n = Number(t) * (KALI[sat] || 1);
    if (!isFinite(n) || n <= 0) continue;
    const kuat = !!(m[1] || sat || n >= 1000), kali = kaliDepan ? +kaliDepan[1] : kaliBelakang ? +kaliBelakang[1] : 1;
    (kuat ? jumlah : lemah).push({ n: n * kali, asli: n, kali, at: depan === '@', m: sat === 'm', dari: m.index, ke: m.index + panjang });
  }
  // "cable 5m 20k" adalah lima meter, sedangkan "rent 1m 200k" satu juta dua ratus ribu.
  if (jumlah.some(x => x.m) && jumlah.some(x => !x.m)) jumlah = jumlah.filter(x => !x.m || jumlah.some(y => !y.m && y.asli >= 1e5 && y.dari - x.ke <= 1 && y.dari > x.dari));
  // Pengali di belakang ikut terbaca sebagai angka kecil, jadi yang seperti itu dibuang dari daftar angka lemah.
  const pengali = i => /[x\u00d7*]\s?$/i.test(s.slice(0, lemah[i].dari)) || /^\s?[x\u00d7*]/i.test(s.slice(lemah[i].ke));
  const kecil = lemah.filter((_, i) => !(jumlah.length && pengali(i)));
  if (jumlah.length) {
    const banyak = kecil.length && jumlah.length === 1 && jumlah[0].at ? kecil[0].asli : 1;
    h.n = jumlah.reduce((a, x) => a + x.n, 0) * banyak; buang.push(...jumlah);
  } else if (kecil.length) { const x = kecil[kecil.length - 1]; h.n = x.n * 1000; buang.push(x); } // "kopi 18" dibaca 18 ribu
  buang.sort((a, b) => b.dari - a.dari).forEach(x => { s = s.slice(0, x.dari - (x.at ? 1 : 0)) + ' ' + s.slice(x.ke); });
  if (!h.n) ambil(new RegExp('\\s((?:' + KATA_BILANGAN + '\\s)+)', 'i'), m => { if (!/ribu|juta/i.test(m[1])) return false; h.n = bacaBilangan(m[1]); });
  if (!h.n) ambil(new RegExp('\\s((?:' + BILANGAN_EN + '[\\s-]+)+)', 'i'), m => { if (!/thousand|million/i.test(m[1])) return false; h.n = bacaInggris(m[1]); });
  if (!h.n) ambil(new RegExp('\\s(' + Object.keys(GAUL).join('|') + ')(?=\\s)', 'i'), m => { h.n = GAUL[m[1].toLowerCase()]; });
  h.n = Math.min(Math.round(h.n), 1e13);
  s = (s.replace(/\s[+](?=\s)/g, ' ').replace(/\s(?:rp|idr)\.?(?=\s)/gi, ' ') + ' ').replace(/\s+/g, ' ');

  /* Rekening yang disebut, beserta arahnya. "tarik tunai" adalah kata kerja, bukan nama rekening. */
  s = s.replace(/\s(tarik|setor) tunai(?=\s)/i, ' $1_tunai').replace(/\scash (withdrawal|deposit)(?=\s)/i, ' $1').replace(/\s(withdraw|withdrew|deposit|deposited) (?:some )?cash(?=\s)/i, ' $1_cash');
  const sebut = [];
  rek.flatMap(r => [r.nama, ...(ALIAS[r.nama.toLowerCase()] || (r.jenis === 'tunai' ? ALIAS.tunai : []))].map(n => ({ r, n }))).sort((a, b) => b.n.length - a.n.length).forEach(({ r, n }) => {
    const m = new RegExp('\\s(?:(dari|pakai|pake|pk|via|lewat|by|ke|di|from|with|using|on|in|to|into)\\s(?:my\\s)?)?(' + pola(n) + ')(?=[\\s,.;)])', 'i').exec(s);
    if (!m || sebut.some(x => x.r === r)) return;
    sebut.push({ r, di: m.index, arah: /^(ke|to|into)$/i.test(m[1] || '') ? 'ke' : /^(dari|pakai|pake|pk|via|lewat|by|from|with|using)$/i.test(m[1] || '') ? 'dari' : '' });
    s = s.slice(0, m.index) + ' '.repeat(m[0].length) + s.slice(m.index + m[0].length);
  });
  sebut.sort((a, b) => a.di - b.di);
  s = s.replace(/\s+/g, ' ');

  /* Jenis: pindah antar rekening sendiri, uang masuk, atau uang keluar. */
  const ada = re => re.test(s), tunai = rek.find(r => r.jenis === 'tunai'), utang = sebut.find(x => x.r.jenis === 'utang');
  const pindah = ada(/\s(transfer|tf|trf|trsf|pindah|pindahin|pindahkan|topup|top up|isi saldo|geser|move|moved)(?=\s)/i), tarik = ada(/\s(?:tarik|withdraw|withdrew|withdrawal)(?:_tunai|_cash)?(?=\s)/i), setor = ada(/\s(?:setor|deposit|deposited)(?:_tunai|_cash)?(?=\s)/i);
  if (!jenis || jenis === 't') {
    let dari = sebut.find(x => x.arah === 'dari'), ke = sebut.find(x => x.arah === 'ke' && x !== dari);
    if (sebut.length > 1 && utang && ada(/\s(bayar|lunasi|lunasin|cicil|nyicil|pay|paid|settle|settled)(?=\s)/i)) { ke = utang; dari = sebut.find(x => x !== utang); }
    if (sebut.length > 1 && (pindah || tarik || setor || ke || jenis === 't')) {
      if (!ke) ke = sebut.find(x => x !== dari && (dari || x !== sebut[0]));
      if (!dari) dari = sebut.find(x => x !== ke);
      h.j = 't'; h.r = dari.r.id; h.ke = ke.r.id;
    } else if (tarik && tunai && sebut.length === 1 && sebut[0].r !== tunai) { h.j = 't'; h.r = sebut[0].r.id; h.ke = tunai.id; }
    else if (setor && tunai && sebut.length === 1 && sebut[0].r !== tunai) { h.j = 't'; h.r = tunai.id; h.ke = sebut[0].r.id; }
    else if (/\s(topup|top up|isi saldo)(?=\s)/i.test(s) && sebut.length === 1 && rek.length > 1) { h.j = 't'; h.ke = sebut[0].r.id; }
    else if (jenis === 't' && sebut.length === 1) { if (sebut[0].arah === 'ke') h.ke = sebut[0].r.id; else h.r = sebut[0].r.id; }
  }
  if (h.j !== 't') {
    if (!jenis && (tanda || /^\s(?:uang )?(masuk|terima|dapat|dapet|gaji|gajian|saku|uang saku|kiriman|bonus|cashback|refund|dividen|kupon|thr|beasiswa|income|received?|earned|salary|paycheck|wages?|allowance|pocket money|dividends?|scholarship|prize|sold|reimbursement)(?=\s)/i.test(s))) h.j = 'm';
    if (sebut.length) h.r = (sebut.find(x => x.arah) || sebut[0]).r.id;
    if (h.j === 'm') s = s.replace(/^\s(?:uang masuk|masuk|terima|dapat|dapet|income|received?|earned)(?=\s)/i, ' ');
  } else s = s.replace(/\s(?:transfer|tf|trf|trsf|pindah|pindahin|pindahkan|geser|move|moved)(?=\s)/gi, ' ');

  h.c = besar1(s.replace(/_/g, ' ').replace(/\s+/g, ' ').replace(/^[\s,.;:@+-]+|[\s,.;:@+-]+$/g, '').replace(/^(?:spent|spend|paid)(?: (?:for|on))? (?=\S)|^(?:for|on) (?=\S)/i, '').replace(/(?:(?:^|\s)(?:dari|pakai|pake|pk|via|lewat|by|ke|di|from|with|using|on|in|to|into|at|for|and|paid))+$/i, '').trim()).slice(0, 300);
  h.k = tebakKategori(h.c, h.j, kat, ingatan);
  return h;
}
