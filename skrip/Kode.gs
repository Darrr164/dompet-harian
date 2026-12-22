/**
 * Dompet Harian, bagian Google Script.
 *
 * Tugasnya hanya dua: mengambil harga pasar untuk aplikasi, dan menyimpan salinan catatanmu yang sudah dikunci di perangkatmu.
 * Kode ini tidak punya halaman dan tidak pernah membaca tab catatan keuangan. Semua permintaan harus membawa tanda masuk yang
 * diturunkan dari kata sandimu. Yang disimpan di sini hanya sidik jarinya, bukan kata sandinya.
 * @OnlyCurrentDoc
 */

const ZONA = 'Asia/Jakarta';
const TAB = { pasar: 'Pasar', radar: 'Radar', radarAs: 'Radar AS', div: 'Dividen', divAs: 'Dividen AS', salinan: 'Cadangan' };
const TAB_PASAR = ['Pasar', 'Radar', 'Radar AS', 'Dividen', 'Dividen AS'];
const GRAM_PER_OZ = 31.1034768;
const FORMAT_RP = '"Rp"#,##0';
const BARIS_PASAR = { IHSG: 4, ICBI: 5, EMAS: 6, USDIDR: 7, SP500: 8, NASDAQ: 9 }; // saham mulai baris 10
const PENANDA = 'Aplikasi'; // di kolom Pantau tab Pasar: baris yang ditambahkan dari sini
const KSEI = 'https://www.ksei.co.id/api/';
const KSEI_CUM = '2026-09-09'; // sejak tanggal ini kalender cum date KSEI lengkap, sebelumnya dihitung dari tanggal pencatatan
// Libur bursa BEI selama masa yang cum date-nya masih dihitung sendiri. Tidak perlu diperpanjang.
const LIBUR_BURSA = ('2025-12-25 2025-12-26 2025-12-31 2026-01-01 2026-01-16 2026-02-16 2026-02-17 2026-03-18 2026-03-19 2026-03-20 2026-03-23 ' +
  '2026-03-24 2026-04-03 2026-05-01 2026-05-14 2026-05-15 2026-05-27 2026-05-28 2026-06-01 2026-06-16 2026-08-17 2026-08-25').split(' ');
// Isi awal tab Radar: LQ45 sejak 18 November 2026. Selanjutnya cukup diubah di kolom A tab itu.
const LQ45 = ('AADI ADMR ADRO AKRA AMMN AMRT ANTM ASII BBCA BBNI BBRI BBTN BMRI BRPT BUMI CPIN CUAN DEWA EMTK ERAA ESSA EXCL GGRM ' +
  'GOTO HRTA ICBP INCO INDF INDY INKP ISAT ITMG JPFA KLBF MBMA MDKA MEDC PGAS PTBA PWON SMGR TLKM UNTR UNVR WIFI').split(' ');
// Kode saham AS disimpan sebagai "US:AAPL", karena beberapa kodenya sama dengan kode BEI, misalnya MAIN dan ACES.
const KODE_AS = /^US:[A-Z]{1,5}(\.[A-Z]{1,2})?$/;
// Bursa AS yang dicoba berurutan untuk sebuah kode, dengan sebutan Google Finance.
const BURSA_AS = ['NASDAQ', 'NYSE', 'NYSEARCA', 'NYSEAMERICAN', 'BATS', 'OTCMKTS'];
// Isi awal tab Radar AS: 30 saham Dow Jones per 20 Desember 2026.
const DOW30 = ('NASDAQ:AAPL NASDAQ:AMGN NASDAQ:AMZN NYSE:AXP NYSE:BA NYSE:CAT NYSE:CRM NASDAQ:CSCO NYSE:CVX NYSE:DIS NASDAQ:GOOGL NYSE:GS NYSE:HD NASDAQ:HON NYSE:IBM ' +
  'NYSE:JNJ NYSE:JPM NYSE:KO NYSE:MCD NYSE:MMM NYSE:MRK NASDAQ:MSFT NYSE:NKE NASDAQ:NVDA NYSE:PG NYSE:SHW NYSE:TRV NYSE:UNH NYSE:V NASDAQ:WMT').split(' ');
const ALPHA_VANTAGE = 'https://www.alphavantage.co/query?function=DIVIDENDS&symbol=';

/* ------------------------------------------------------------------ */
/* Pintu masuk                                                        */
/* ------------------------------------------------------------------ */

function doGet() { return ContentService.createTextOutput('Ini alamat data untuk aplikasi Dompet Harian. Tempel alamat ini di aplikasinya, pada menu Sinkron.'); }

function doPost(e) {
  let r;
  try { r = Object.assign({ ok: true }, layani_(JSON.parse((e && e.postData && e.postData.contents) || '{}'))); }
  catch (x) { r = { ok: false, galat: pesan_(x), jenis: x && x.jenis || null }; if (!r.jenis) console.warn(r.galat); }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

const LAYANAN = {
  ambil: p => ambilSalinan_(p), simpan: p => simpanSalinan_(p), ganti: p => gantiSandi_(p), versi: () => ({ versi: daftarVersi_() }),
  pasar: p => dataPasar_(ikut_(p.ikut), !!p.segar), saham: p => ({ saham: satuSaham_(p.kode) }),
  dividen: () => cicilDividen_(), dividenAs: p => cicilDividenAs_(ikut_(p.ikut)), kunciAv: p => simpanKunciAv_(p.kunci)
};

function layani_(p) {
  const m = masuk_();
  if (p.a === 'sapa') return { siap: !!m, garam: m ? m.garam : null };
  if (p.a === 'klaim') return klaim_(p);
  if (!m || typeof p.t !== 'string' || sidik_(p.t) !== m.sidik) {
    Utilities.sleep(900); // memperlambat tebakan
    const x = new Error('Kata sandinya tidak cocok.');
    x.jenis = 'token';
    throw x;
  }
  if (!Object.prototype.hasOwnProperty.call(LAYANAN, p.a)) throw new Error('Permintaan ini tidak dikenal. Muat ulang aplikasinya supaya memakai versi terbaru.');
  return LAYANAN[p.a](p);
}

/* ------------------------------------------------------------------ */
/* Tanda masuk dan salinan terkunci                                   */
/* ------------------------------------------------------------------ */

function masuk_() { return JSON.parse(PropertiesService.getScriptProperties().getProperty('masuk') || 'null'); }

function sidik_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'dompet-harian ' + t, Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}

function simpanMasuk_(t, garam) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(t || '') || !/^[A-Za-z0-9_-]{22}$/.test(garam || '')) throw new Error('Tanda masuknya tidak utuh. Muat ulang aplikasinya, lalu coba lagi.');
  PropertiesService.getScriptProperties().setProperty('masuk', JSON.stringify({ sidik: sidik_(t), garam: garam }));
}

/** Perangkat pertama menentukan kata sandinya. Setelah itu hanya bisa diganti dari perangkat yang sudah masuk. */
function klaim_(p) {
  return kunci_(() => {
    if (masuk_()) throw new Error('Alamat ini sudah punya kata sandi. Muat ulang aplikasinya, lalu masukkan kata sandi itu.');
    simpanMasuk_(p.t, p.garam);
    return {};
  });
}

/**
 * Kalau kata sandinya lupa: jalankan fungsi ini sekali dari editor Apps Script. Salinan yang lama dihapus karena memang tidak bisa dibuka lagi,
 * lalu sambungkan ulang dari perangkat yang catatannya masih ada, dengan kata sandi baru.
 */
function aturUlangKataSandi() {
  kunci_(() => {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB.salinan);
    if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getMaxColumns()).clearContent();
    PropertiesService.getScriptProperties().deleteProperty('masuk');
  });
}

const PER_SEL = 45000; // satu sel Sheets memuat paling banyak 50.000 huruf

function tabSalinan_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(TAB.salinan);
  if (!sh) { sh = ss.insertSheet(TAB.salinan, ss.getSheets().length); sh.hideSheet(); }
  if (!sh.getLastRow()) sh.getRange(1, 1, 1, 4).setValues([['Versi', 'Waktu', 'Panjang', 'Salinan terkunci dari aplikasi Dompet Harian. Isinya hanya bisa dibuka dengan kata sandimu, jadi jangan diubah atau diurutkan.']]);
  return sh;
}
/** Nomor versi terbaru, 0 kalau belum ada salinan. */
function versiAkhir_(sh) { const n = sh ? sh.getLastRow() : 0; return n > 1 ? Number(sh.getRange(n, 1).getValue()) || 0 : 0; }

/** Satu baris dibaca sekaligus, supaya nomor versi dan isinya pasti dari penyimpanan yang sama. */
function bacaSalinan_(sh, baris) {
  const r = sh.getRange(baris, 1, 1, Math.max(sh.getLastColumn(), 4)).getValues()[0], isi = r.slice(3).map(s => String(s).slice(1)).join('');
  if (isi.length !== Number(r[2])) throw new Error('Salinan di tab Cadangan berubah atau terpotong. Pakai salinan yang lebih lama, atau sambungkan ulang dari perangkat yang datanya lengkap.');
  return { rev: Number(r[0]), data: isi };
}

/** Tanpa "versi": yang terbaru, dan isinya hanya dikirim kalau berbeda dari yang sudah dipunyai perangkat itu. */
function ambilSalinan_(p) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB.salinan), rev = versiAkhir_(sh);
  if (p.versi) {
    const i = daftarVersi_().findIndex(v => v.rev === p.versi);
    if (i < 0) throw new Error('Salinan itu sudah tidak ada.');
    return bacaSalinan_(sh, i + 2);
  }
  return rev && rev !== p.rev ? bacaSalinan_(sh, sh.getLastRow()) : { rev: rev, data: null };
}

function daftarVersi_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB.salinan), n = sh ? sh.getLastRow() - 1 : 0;
  return n < 1 ? [] : sh.getRange(2, 1, n, 3).getValues().map(r => ({ rev: Number(r[0]) || 0, t: tanggal_(r[1]) ? iso_(r[1]) : null, n: Number(r[2]) || 0 }));
}

function tambahSalinan_(sh, data, akhir) {
  if (typeof data !== 'string' || !/^[A-Za-z0-9_-]{20,}$/.test(data) || data.length > 4e6) throw new Error('Salinannya tidak utuh atau terlalu besar.');
  const rev = Math.max(Date.now(), akhir + 1), potong = [], baris = sh.getLastRow() + 1;
  for (let i = 0; i < data.length; i += PER_SEL) potong.push('d' + data.slice(i, i + PER_SEL)); // huruf d menjaga supaya Sheets tidak menganggapnya angka atau rumus
  if (baris > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  if (potong.length + 3 > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), potong.length + 3 - sh.getMaxColumns());
  sh.getRange(baris, 1, 1, 3 + potong.length).setValues([[rev, new Date(), data.length].concat(potong)]);
  return rev;
}

/** Perangkat yang belum melihat versi terbaru diminta menggabungkan dulu, supaya tidak ada catatan yang tertimpa. */
function simpanSalinan_(p) {
  return kunci_(() => {
    const sh = tabSalinan_(), akhir = versiAkhir_(sh);
    if (p.rev !== akhir) return { bentrok: true };
    const rev = tambahSalinan_(sh, p.data, akhir);
    rampingkan_(sh);
    return { rev: rev };
  });
}

function gantiSandi_(p) {
  return kunci_(() => {
    const sh = tabSalinan_(), akhir = versiAkhir_(sh);
    if (p.rev !== akhir) return { bentrok: true };
    const lama = sh.getLastRow() - 1, rev = tambahSalinan_(sh, p.data, akhir);
    simpanMasuk_(p.tBaru, p.garam);
    if (lama > 0) sh.deleteRows(2, lama); // salinan lama memakai kunci yang lama
    return { rev: rev };
  });
}

/** Yang disimpan: 10 versi terakhir, versi terakhir tiap hari selama 30 hari, dan versi terakhir tiap bulan selama setahun. */
function rampingkan_(sh) {
  const v = daftarVersi_(), kini = iso_(new Date()).slice(0, 10), sebulan = geserHari_(kini, -30), setahun = geserHari_(kini, -365), hari = {}, bulan = {};
  for (let i = v.length - 1; i >= 0; i--) {
    const t = (v[i].t || '').slice(0, 10), b = t.slice(0, 7);
    const simpan = i >= v.length - 10 || (t >= sebulan && !hari[t]) || (t >= setahun && !bulan[b]);
    hari[t] = bulan[b] = true;
    if (!simpan) sh.deleteRow(i + 2);
  }
}

/* ------------------------------------------------------------------ */
/* Harga pasar                                                        */
/* ------------------------------------------------------------------ */

/** Hanya saham yang perlu dicari harganya. Jenisnya ikut dibaca, karena EMAS juga kode sebuah saham di BEI. */
function ikut_(daftar) {
  return (Array.isArray(daftar) ? daftar : []).slice(0, 200).filter(k => /^Saham( AS)?\|/.test(k)).map(k => kode_(k.split('|')[1])).filter((k, i, d) => (as_(k) ? KODE_AS.test(k) : /^[A-Z]{4}$/.test(k)) && d.indexOf(k) === i);
}

function dataPasar_(ikut, segar) {
  pastikanTabPasar_();
  let pasar = bacaPasar_(), galat = [];
  const kurang = ikut.filter(k => !pasar.some(p => p.kode === k && p.aset === asetKode_(k)));
  if (kurang.length || segar) selagiSenggang_(() => { kurang.forEach(k => pastikanPasar_(asetKode_(k), k)); if (segar) rapikanPasar_(ikut); });
  if (segar) { const s = segarkanPasar_(); pasar = s.pasar; galat = s.galat; } else if (kurang.length) pasar = bacaPasar_();

  const kini = iso_(new Date()).slice(0, 10), info = infoDividen_(), dividen = bacaDividen_(), ringkas = ringkasDividen_(dividen.concat(bacaDividenAs_()), info.lengkap), radar = bacaRadar_(), radarAs = bacaRadarAs_();
  // Yang dikirim hanya indeks, emas, kurs, dan saham yang diminta.
  pasar = pasar.filter(p => /^Saham/.test(p.aset) ? ikut.includes(p.kode) : p.aset !== 'Obligasi');
  pasar.filter(p => p.aset === 'Saham AS' && !radarAs.berjalan).forEach(p => { p.vol = p.volSesi; });
  pasar.concat(radar.daftar, radarAs.daftar).forEach(p => { p.div = ringkas[p.kode] || null; });
  const waktu = tab_(TAB.pasar).getRange('B1').getValue();
  return {
    segar: tanggal_(waktu) ? iso_(waktu) : null, ms: tanggal_(waktu) ? waktu.getTime() : 0, pasar: pasar, emasUsd: angka_(tab_(TAB.pasar).getRange('E1').getValue()), radar: radar, radarAs: radarAs,
    dividen: dividen.filter(d => d.cum >= kini).reverse().sort((a, b) => a.cum < b.cum ? -1 : a.cum > b.cum ? 1 : 0), info: info, infoAs: infoDividenAs_(ikut), galat: galat
  };
}

/** Harga, tren, dan dividen satu saham, misalnya saat menyusun rencana. */
function satuSaham_(kode) {
  pastikanTabPasar_();
  return kunci_(() => {
    const k = kode_(kode);
    cekSaham_(k);
    dicatatPakai_([k]);
    const r = bacaPasar_().find(p => p.aset === asetKode_(k) && p.kode === k);
    if (as_(k)) r.vol = r.volSesi;
    r.div = ringkasDividen_(as_(k) ? bacaDividenAs_() : bacaDividen_(), infoDividen_().lengkap)[k] || null;
    return r;
  });
}

function dicatatPakai_(kode) {
  const props = PropertiesService.getScriptProperties(), kini = iso_(new Date()).slice(0, 10), pakai = JSON.parse(props.getProperty('pakai') || '{}');
  if (kode.every(k => pakai[k] === kini)) return pakai;
  kode.forEach(k => { pakai[k] = kini; });
  Object.keys(pakai).forEach(k => { if (pakai[k] < geserHari_(kini, -60)) delete pakai[k]; });
  props.setProperty('pakai', JSON.stringify(pakai));
  return pakai;
}

/** Membuang baris buatan sini yang sudah seminggu tidak diminta perangkat mana pun. Baris lain tidak disentuh. */
function rapikanPasar_(ikut) {
  const pakai = dicatatPakai_(ikut), batas = geserHari_(iso_(new Date()).slice(0, 10), -7), sh = tab_(TAB.pasar), awal = BARIS_PASAR.NASDAQ + 1, n = sh.getLastRow() - awal + 1;
  if (n < 1) return;
  const v = sh.getRange(awal, 1, n, 19).getValues();
  let buang = 0;
  for (let i = n - 1; i >= 0; i--) {
    const k = String(v[i][0]);
    if (v[i][18] !== PENANDA || v[i][17] !== '' || ikut.includes(k)) continue;
    if (!pakai[k]) { pakai[k] = iso_(new Date()).slice(0, 10); buang++; } else if (pakai[k] < batas) { sh.deleteRow(awal + i); delete pakai[k]; buang++; }
  }
  if (buang) PropertiesService.getScriptProperties().setProperty('pakai', JSON.stringify(pakai));
}

/** Mengambil harga terbaru. Mengembalikan daftar sumber yang gagal, bukan menggagalkan semuanya. */
function segarkanPasar_() {
  const sh = tab_(TAB.pasar), galat = [], cache = CacheService.getScriptCache(), sendiri = !cache.get('segar');
  try {
    if (sendiri) {
      cache.put('segar', '1', 60); // penyegaran kedua yang datang bersamaan cukup menunggu hasil yang pertama
      const usd = ambil_('https://api.gold-api.com/price/XAU', teks => Number(JSON.parse(teks).price));
      if (usd > 0) sh.getRange('E1').setValue(usd); else galat.push('harga emas dunia');

      if (!cache.get('icbi')) {
        const v = ambil_('https://www.phei.co.id/Data/Indeks', bacaIcbi_);
        if (v) {
          const r = BARIS_PASAR.ICBI;
          sh.getRange(r, 5, 1, 2).setValues([[v.akhir, v.kemarin]]);
          sh.getRange(r, 13, 1, 2).setValues([[v.ytd, v.setahun]]);
          cache.put('icbi', '1', 3 * 3600);
        } else galat.push('indeks obligasi ICBI');
      }
      const kini = new Date(), ny = menit_(waktuNy_(kini)), picuAs = tab_(TAB.radarAs).getRange('K1'), lama = picuAs.getValue();
      sh.getRange('B1').setValue(kini); // memicu hitung ulang rumus di tab Pasar dan Radar
      // Radar AS dihitung ulang selama jam bursa AS. Di luar itu cukup sejam sekali, supaya penyegaran tetap ringan.
      if (!tanggal_(lama) || kini.getTime() - lama.getTime() > 36e5 || (ny >= 570 && ny < 990)) picuAs.setValue(kini);
      SpreadsheetApp.flush();
    }
    const belum = p => p.filter(r => r.aset === 'Emas' || (/^Saham/.test(r.aset) && r.simbol) || ['IHSG', 'SP500'].includes(r.kode)).some(r => !r.harga || r.b1 == null);
    let pasar = bacaPasar_();
    for (let i = 0; i < 6 && belum(pasar); i++) { Utilities.sleep(700); pasar = bacaPasar_(); }
    if (!(pasar.find(r => r.kode === 'IHSG') || {}).harga) galat.push('harga saham dari Google Finance');
    return { pasar, galat };
  } finally { if (sendiri) cache.remove('segar'); }
}

function ambil_(url, baca, kepala) {
  const tanpaKunci = teks => String(teks).replace(/apikey=[^&\s]*/g, 'apikey=...'), nama = tanpaKunci(url); // kunci API tidak ikut masuk log
  try {
    const r = UrlFetchApp.fetch(url, { headers: kepala || {}, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) { console.warn(nama + ' menjawab ' + r.getResponseCode()); return null; }
    return baca(r.getContentText()) || null;
  } catch (e) { console.warn(nama + ': ' + tanpaKunci(e)); return null; }
}

/** Baris ICBI di halaman PHEI: kemarin, terakhir, ubah, %ubah, ubah YTD, %YTD, ubah YoY, %YoY. */
function bacaIcbi_(html) {
  const polos = html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  const m = /Indonesia Composite Bond Index \(ICBI\)((?:\s+-?[\d.,]+){8})/.exec(polos);
  if (!m) return null;
  const a = m[1].trim().split(' ').map(s => Number(s.replace(/\./g, '').replace(',', '.')));
  if (a.some(isNaN) || a[1] < 100 || a[1] > 5000) return null;
  return { kemarin: a[0], akhir: a[1], ytd: a[5] / 100, setahun: a[7] / 100 };
}

/** Memastikan instrumen punya baris di tab Pasar, lalu mengembalikan nomor barisnya. */
function pastikanPasar_(aset, kode) {
  if (aset === 'Emas') return BARIS_PASAR.EMAS;
  const sh = tab_(TAB.pasar), akhir = Math.max(sh.getLastRow(), BARIS_PASAR.NASDAQ);
  const v = sh.getRange(4, 1, akhir - 3, 4).getValues();
  const i = v.findIndex(r => r[0] === kode && r[3] === aset);
  if (i >= 0) return i + 4;
  const baris = akhir + 1;
  if (baris > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  const as = aset === 'Saham AS', simbol = as ? cariBursa_(sh, baris, kode.slice(3)) : aset === 'Saham' ? 'IDX:' + kode : '';
  sh.getRange(baris, 1, 1, 4).setValues([[kode, simbol, as ? kode.slice(3) : kode, aset]]);
  sh.getRange(baris, 19).setValue(PENANDA);
  if (simbol) {
    // Rumus disalin dari baris indeks supaya aman untuk pengaturan bahasa Sheets apa pun.
    const asal = as ? BARIS_PASAR.SP500 : BARIS_PASAR.IHSG;
    [[BARIS_PASAR.IHSG, 3, 1], [asal, 5, 7], [asal, 17, 1], [asal, 21, as ? 5 : 4]].forEach(k =>
      sh.getRange(k[0], k[1], 1, k[2]).copyTo(sh.getRange(baris, k[1], 1, k[2]), SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false));
  }
  return baris;
}

/** Bursa AS tempat sebuah kode tercatat. Tanpa nama bursa, Google bisa mengembalikan emiten dari negara lain. */
function cariBursa_(sh, baris, kode) {
  const calon = BURSA_AS.map(b => b + ':' + kode), sel = sh.getRange(baris, 5, 1, calon.length);
  sel.setFormulas([calon.map(c => '=IFERROR(GOOGLEFINANCE("' + c + '"))')]);
  let i = -1;
  for (let n = 0; n < 3 && i < 0; n++) {
    if (n) Utilities.sleep(1200);
    SpreadsheetApp.flush();
    i = sel.getValues()[0].findIndex(h => angka_(h) > 0);
  }
  sel.clearContent();
  return i < 0 ? '' : calon[i];
}

/** Baris saham di tab Pasar, dibuat kalau belum ada. Kode yang tidak punya harga di Google Finance ditolak. */
function cekSaham_(kode) {
  const k = kode_(kode), as = as_(k);
  if (as && !KODE_AS.test(k)) throw new Error('Kode saham AS terdiri dari 1 sampai 5 huruf, misalnya AAPL.');
  if (!as && !/^[A-Z]{4}$/.test(k)) throw new Error('Kode saham BEI terdiri dari 4 huruf, misalnya BBCA.');
  const sh = tab_(TAB.pasar), akhir = sh.getLastRow();
  if (!sh.getRange('B1').getValue()) sh.getRange('B1').setValue(new Date());
  const baris = pastikanPasar_(asetKode_(k), k), ada = () => angka_(sh.getRange(baris, 5).getValue());
  SpreadsheetApp.flush();
  if (!ada()) {
    Utilities.sleep(1500);
    if (!ada()) {
      if (baris > akhir) sh.deleteRow(baris);
      throw new Error('Harga untuk ' + k.replace('US:', '') + ' tidak ditemukan di ' + (as ? 'bursa AS' : 'Google Finance') + '. Cek lagi kodenya.');
    }
  }
  return baris;
}

function bacaPasar_() {
  const sh = tab_(TAB.pasar);
  return sh.getRange(4, 1, Math.max(sh.getLastRow() - 3, 4), 25).getValues().filter(r => r[0]).map(r => ({
    kode: String(r[0]), simbol: String(r[1]), nama: String(r[2] || r[0]), aset: String(r[3]),
    harga: angka_(r[4]), kemarin: angka_(r[5]), hari: angka_(r[6]), hi: angka_(r[7]), lo: angka_(r[8]), pe: angka_(r[9]),
    b1: angka_(r[10]), b3: angka_(r[11]), ytd: angka_(r[12]), t1: angka_(r[13]), ma50: angka_(r[14]), ma200: angka_(r[15]),
    vol: angka_(r[20]), rata: angka_(r[21]), loHari: angka_(r[22]), hiHari: angka_(r[23]), volSesi: angka_(r[24])
  })).map(p => p.harga ? Object.assign(p, { hi: p.hi && Math.max(p.hi, p.harga), lo: p.lo && Math.min(p.lo, p.harga) }) : p); // rekor hari ini belum ada di riwayat harian
}

function bacaRadar_() {
  const sh = tab_(TAB.radar), v = sh.getRange(4, 1, Math.max(sh.getLastRow() - 3, 1), 9).getValues(), t = sh.getRange('E1').getValue();
  const waktu = tanggal_(t) ? iso_(t) : null;
  return {
    t: waktu, porsi: waktu ? porsiSesi_(waktu) : null,
    daftar: v.map(r => ({
      kode: kodeBersih_(r[0]), nama: String(r[1]), harga: angka_(r[2]), hari: angka_(r[3]), vol: angka_(r[4]), rata: angka_(r[5]), dariHi: angka_(r[8])
    })).filter(r => /^[A-Z]{4}$/.test(r.kode))
  };
}

/** Bagian jam bursa reguler yang sudah berjalan: Senin-Kamis 09.00-12.00 dan 13.30-15.50, Jumat 09.00-11.30 dan 14.00-15.50. */
function porsiSesi_(waktu) {
  const jumat = new Date(waktu.slice(0, 10) + 'T00:00Z').getUTCDay() === 5, menit = Number(waktu.slice(11, 13)) * 60 + Number(waktu.slice(14, 16));
  const sesi = jumat ? [[540, 690], [840, 950]] : [[540, 720], [810, 950]], lama = s => s[1] - s[0];
  const jalan = sesi.reduce((s, x) => s + Math.max(0, Math.min(menit, x[1]) - x[0]), 0);
  return Math.min(1, jalan / (lama(sesi[0]) + lama(sesi[1])));
}

/**
 * Radar saham AS. Yang dipakai adalah volume sesi terakhir yang sudah lengkap. Kalau sesi terbaru belum masuk riwayat, volume
 * berjalan dibandingkan dengan porsi jam bursanya, asalkan angkanya masuk akal: di luar sesi reguler, "volume" dari Google Finance
 * hanya berisi perdagangan di luar sesi itu yang sangat kecil.
 */
function bacaRadarAs_() {
  const sh = tab_(TAB.radarAs), v = sh.getRange(4, 1, Math.max(sh.getLastRow() - 3, 1), 10).getValues(), kepala = sh.getRange('E1:H1').getValues()[0];
  const daftar = v.map(r => ({
    kode: kode_('US:' + r[0]), simbol: String(r[0]), aset: 'Saham AS', nama: String(r[1]), harga: angka_(r[2]), hari: angka_(r[3]),
    vol: angka_(r[4]), rata: angka_(r[5]), dariHi: angka_(r[8]), jalan: angka_(r[9])
  })).filter(r => KODE_AS.test(r.kode));
  // Dua sel di baris 1 berisi waktu New York, jadi dibaca sebagai teks tanpa mengubah jamnya.
  const t = tanggal_(kepala[0]) ? iso_(kepala[0]) : null, sesi = tanggal_(kepala[3]) ? iso_(kepala[3]).slice(0, 10) : null;
  const ny = waktuNy_(new Date()), hari = t ? t.slice(0, 10) : null, m = t ? menit_(t) : 0;
  // Yang dimaksud buka adalah sesi reguler 09.30-16.00. Sejak 6 Desember 2026 ada juga sesi malam di sana, tetapi harga di Google Finance tidak mengikutinya.
  const buka = hari === ny.slice(0, 10) && m >= 570 && menit_(ny) < 960 && menit_(ny) - m < 30;
  const porsi = Math.min(1, (m - 570) / 390), kali = daftar.filter(r => r.jalan && r.rata).map(r => r.jalan / (r.rata * porsi)).sort((a, b) => a - b);
  const berjalan = !!hari && !!sesi && hari > sesi && m >= 575 && kali[Math.floor(kali.length / 2)] > 0.3;
  if (berjalan) daftar.forEach(r => { r.vol = r.jalan; });
  const wib = jam => iso_(dariNy_((hari || ny.slice(0, 10)) + 'T' + jam));
  return {
    t: t ? iso_(dariNy_(t)) : null, hari: hari, buka: buka, jam: [wib('09:30').slice(11), wib('16:00').slice(11)], mulai: wib('09:30'),
    sesi: berjalan ? hari : sesi, berjalan: berjalan, porsi: berjalan ? porsi : 1, daftar: daftar
  };
}

/** Waktu New York sebagai teks ISO, dan sebaliknya. Musim panas di sana ikut diperhitungkan. */
function waktuNy_(d) { return Utilities.formatDate(d, 'America/New_York', "yyyy-MM-dd'T'HH:mm"); }

function dariNy_(s) { return Utilities.parseDate(s.replace('T', ' '), 'America/New_York', 'yyyy-MM-dd HH:mm'); }

function menit_(t) { return Number(t.slice(11, 13)) * 60 + Number(t.slice(14, 16)); }

/* ------------------------------------------------------------------ */
/* Dividen dari kalender KSEI                                         */
/* ------------------------------------------------------------------ */

/** Memuat jadwal dividen KSEI sedikit demi sedikit, supaya satu panggilan tidak terlalu lama. */
function cicilDividen_() {
  const cache = CacheService.getScriptCache();
  if (cache.get('ksei')) return { jml: 0, sisa: 0, sibuk: true };
  pastikanTabPasar_();
  cache.put('ksei', 'jalan', 120);
  let r;
  try { r = muatDividen_(25000); } finally { cache.remove('ksei'); }
  if (r.gagal) cache.put('ksei', 'tunda', 1800); // situsnya sedang bermasalah, jadi diberi jeda setengah jam
  return r;
}

/**
 * Mengambil jadwal aksi korporasi KSEI yang baru atau berubah, setahun ke belakang dan dua bulan ke depan.
 * Cum date diambil langsung dari KSEI. Untuk riwayat sebelum KSEI_CUM, cum date dihitung dari tanggal pencatatan.
 */
function muatDividen_(batasMs) {
  const props = PropertiesService.getScriptProperties(), mulai = Date.now();
  const hariIni = iso_(new Date()).slice(0, 10), bIni = hariIni.slice(0, 7), awal = geserHari_(hariIni, -370), tgl = k => k.slice(4);
  const dimuat = JSON.parse(props.getProperty('ksei') || '{}'), lengkap = (props.getProperty('kseiBulan') || '').split(',');
  const target = {}, dicek = []; // kunci target: 'cum/2026-12-30' atau 'rec/2026-04-22'
  let gagal = 0, beruntun = 0;
  for (let b = awal.slice(0, 7); b <= geserBulan_(bIni, 2); b = geserBulan_(b, 1)) {
    if (lengkap.includes(b) && b < geserBulan_(bIni, -1)) continue;
    const isi = bulanKsei_(b);
    if (!isi) { gagal++; continue; }
    Object.keys(isi.cum).filter(t => t >= awal && t >= KSEI_CUM).forEach(t => { target['cum/' + t] = isi.cum[t]; });
    Object.keys(isi.rec).filter(t => t >= awal && t < geserHari_(KSEI_CUM, 2)).forEach(t => { target['rec/' + t] = isi.rec[t]; });
    dicek.push(b);
  }
  const bulanGagal = gagal;

  // Yang akan datang didahulukan, lalu mundur dari yang terbaru.
  const perlu = Object.keys(target).filter(k => dimuat[k] !== target[k]).sort((a, b) => tgl(a) >= hariIni && tgl(b) >= hariIni ? (tgl(a) < tgl(b) ? -1 : 1) : tgl(a) < tgl(b) ? 1 : -1);
  const baru = {};
  let jml = 0;
  for (const k of perlu) {
    if (beruntun >= 3 || (jml >= 5 && Date.now() - mulai > batasMs)) break;
    const data = ambilKsei_('corporate_actions?locale=id&filter%5Bca_date%5D=' + tgl(k)), cum = k.startsWith('cum');
    if (!data) { gagal++; beruntun++; continue; }
    beruntun = 0;
    baru[k] = bacaKsei_(data, tgl(k), cum).map(d => Object.assign(d, { cum: cum ? tgl(k) : cumDate_(tgl(k)) }));
    dimuat[k] = target[k];
    jml++;
    Utilities.sleep(400); // tidak terburu-buru, supaya tidak membebani situsnya
  }
  // Jadwal mendatang yang sudah hilang dari kalender KSEI ikut dibuang.
  const batal = d => d.cum >= hariIni && dicek.includes(d.cum.slice(0, 7)) && !target['cum/' + d.cum];
  if (jml || bacaDividen_().some(batal)) kunci_(() => tulisDividen_(baru, batal));

  // Kalau kalender bulanannya saja gagal dibaca, sisa yang lama dipertahankan supaya tetap dilanjutkan nanti.
  const simpan = {}, sisa = Math.max(perlu.length - jml, bulanGagal ? Number(props.getProperty('kseiSisa') || 0) : 0);
  Object.keys(dimuat).filter(k => tgl(k) >= awal && (target[k] || !dicek.includes(tgl(k).slice(0, 7)))).forEach(k => { simpan[k] = dimuat[k]; });
  const selesai = dicek.filter(b => Object.keys(target).every(k => tgl(k).slice(0, 7) !== b || dimuat[k] === target[k]));
  const beres = lengkap.concat(selesai).filter((b, i, d) => b >= awal.slice(0, 7) && d.indexOf(b) === i);
  props.setProperties({ ksei: JSON.stringify(simpan), kseiBulan: beres.join(','), kseiSisa: String(sisa) });
  if ([0, 1, 2].every(n => dicek.includes(geserBulan_(bIni, n))) && !perlu.some(k => tgl(k) >= hariIni && dimuat[k] !== target[k])) props.setProperty('kseiCek', iso_(new Date()));
  let utuh = true;
  for (let b = awal.slice(0, 7); b <= bIni; b = geserBulan_(b, 1)) utuh = utuh && beres.includes(b);
  if (utuh) props.setProperty('kseiLengkap', '1');
  return { jml: jml, sisa: sisa, gagal: beruntun >= 3 || (gagal > 0 && !jml) };
}

/** Kalender satu bulan: jumlah acara per cum date dan per tanggal pencatatan. Disimpan 6 jam supaya tidak diambil berulang. */
function bulanKsei_(b) {
  const cache = CacheService.getScriptCache(), ada = cache.get('kalender-' + b);
  if (ada) return JSON.parse(ada);
  const data = ambilKsei_('corporate_action_calendars?locale=id&month=' + Number(b.slice(5)));
  if (!data) return null;
  const isi = { cum: {}, rec: {} };
  data.filter(d => String(d.date).slice(0, 7) === b).forEach(d => {
    if (Number(d.cum_date_count)) isi.cum[d.date] = Number(d.cum_date_count);
    if (Number(d.record_date_count)) isi.rec[d.date] = Number(d.record_date_count);
  });
  cache.put('kalender-' + b, JSON.stringify(isi), 21600);
  return isi;
}

function infoDividen_() {
  const p = PropertiesService.getScriptProperties().getProperties();
  return { cek: p.kseiCek || null, sisa: Number(p.kseiSisa || 0), lengkap: p.kseiLengkap === '1', tunda: CacheService.getScriptCache().get('ksei') === 'tunda' };
}

/** Mengambil data dari situs KSEI, dicoba sekali lagi kalau gagal. */
function ambilKsei_(alamat) {
  const coba = () => ambil_(KSEI + alamat, teks => JSON.parse(teks).data, { Accept: 'application/json' });
  let data = coba();
  if (!data) { Utilities.sleep(2500); data = coba(); }
  return data;
}

/**
 * Dividen tunai saham pada satu tanggal. Daftar KSEI mencampur cum date, pencatatan, dan pembayaran,
 * jadi yang tanggal pencatatannya masih sesudah tanggal itu berarti sedang cum date.
 */
function bacaKsei_(data, t, cum) {
  const tgl = s => s ? String(s).slice(0, 10) : null;
  return data.filter(d => d.type_of_ca === 'CASH DIVIDEND' && /^[A-Z]{4}$/.test(d.security_code)).map(d => {
    const ket = String(d.description || '').replace(/\s+/g, ' ').trim();
    return { kode: d.security_code, nama: String(d.security_name || ''), n: bacaRupiah_(ket), record: tgl(d.record_date), bayar: tgl(d.distribution_date || d.effective_date), ket: ket };
  }).filter((d, i, semua) => (cum ? d.record > t : d.record === t) && semua.findIndex(e => e.kode === d.kode && e.n === d.n && e.record === d.record) === i);
}

/** "Rp 29,35 (dua puluh ...)", "Rp10.457,67,-", "Rp 3.000,-", atau "Rp.2.0349" menjadi angka. */
function bacaRupiah_(ket) {
  const m = /(?:Rp|IDR)\s*\.?\s*(\d[\d.,]*)/i.exec(ket);
  if (!m) return null;
  let s = m[1].replace(/[.,]+$/, '');
  const koma = s.lastIndexOf(','), titik = s.lastIndexOf('.');
  if (koma >= 0 && titik >= 0) s = koma > titik ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (koma >= 0) s = s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return Number(s) > 0 ? Number(s) : null;
}

/** Cum date pasar reguler untuk riwayat lama: dua hari bursa sebelum tanggal pencatatan. */
function cumDate_(record) {
  let t = record;
  for (let n = 0; n < 2;) { t = geserHari_(t, -1); if (new Date(t + 'T00:00Z').getUTCDay() % 6 && !LIBUR_BURSA.includes(t)) n++; }
  return t;
}

function tulisDividen_(baru, batal) {
  const sh = tab_(TAB.div), kini = iso_(new Date()).slice(0, 10), tgl = s => s ? dariIso_(s + 'T00:00') : '';
  const semua = bacaDividen_().filter(d => !baru['cum/' + d.cum] && !baru['rec/' + d.record] && !batal(d)).concat(...Object.values(baru))
    .sort((a, b) => a.record < b.record ? 1 : a.record > b.record ? -1 : a.kode < b.kode ? -1 : 1);
  const lama = sh.getLastRow() - 3;
  if (lama > 0) sh.getRange(4, 1, lama, 9).clearContent();
  if (!semua.length) return 0;
  if (semua.length + 3 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), semua.length + 103 - sh.getMaxRows());
  // Harga dan imbal hasil hanya untuk yang akan datang. Rumusnya satu argumen, jadi aman untuk bahasa Sheets apa pun.
  sh.getRange(4, 1, semua.length, 9).setValues(semua.map((d, i) => [d.kode, teks_(d.nama), d.n || '', tgl(d.cum), tgl(d.record), tgl(d.bayar),
    d.cum >= kini ? '=IFERROR(GOOGLEFINANCE("IDX:"&A' + (i + 4) + '))' : '', d.cum >= kini ? '=IFERROR(C' + (i + 4) + '/G' + (i + 4) + ')' : '', teks_(d.ket)]));
  return semua.length;
}

function bacaDividen_() {
  const sh = tab_(TAB.div), n = sh.getLastRow() - 3, tgl = d => tanggal_(d) ? iso_(d).slice(0, 10) : null;
  if (n < 1) return [];
  return sh.getRange(4, 1, n, 9).getValues().filter(r => r[0] && tanggal_(r[3]) && tanggal_(r[4])).map(r => ({
    kode: String(r[0]), nama: String(r[1]), n: angka_(r[2]), cum: tgl(r[3]), record: tgl(r[4]), bayar: tgl(r[5]), harga: angka_(r[6]), ket: String(r[8])
  }));
}

/** KSEI tetap memuat jadwal lama setelah emiten mengubahnya. Jumlah yang sama dalam 60 hari dihitung sekali, memakai yang terakhir. */
function tanpaKembar_(semua) {
  return semua.filter(d => as_(d.kode) || !semua.some(e => e.kode === d.kode && e.n === d.n && e.record > d.record && e.record <= geserHari_(d.record, 60)));
}

/** Per kode saham: jumlah 12 bulan terakhir (kosong selama riwayatnya belum lengkap), yang terakhir, dan yang akan datang paling dekat. */
function ringkasDividen_(semua, lengkap) {
  const kini = iso_(new Date()).slice(0, 10), setahun = geserHari_(kini, -365), peta = {};
  tanpaKembar_(semua.filter(d => d.n)).forEach(d => {
    const o = peta[d.kode] || (peta[d.kode] = { d12: 0, lalu: null, nanti: null }), x = { n: d.n, cum: d.cum, bayar: d.bayar };
    if (d.cum >= kini) { if (!o.nanti || d.cum < o.nanti.cum) o.nanti = x; return; }
    if (d.cum > setahun) o.d12 += d.n;
    if (!o.lalu || d.cum > o.lalu.cum) o.lalu = x;
  });
  if (!lengkap) Object.keys(peta).forEach(k => { if (!as_(k)) peta[k].d12 = null; });
  return peta;
}

/* ------------------------------------------------------------------ */
/* Dividen saham AS dari Alpha Vantage, setelah kuncinya disimpan     */
/* ------------------------------------------------------------------ */

/** Menyimpan kunci API gratis milik pengguna di properti script, bukan di Sheets, setelah dicoba sekali. */
function simpanKunciAv_(teks) {
  const kunciApi = String(teks || '').trim();
  if (!/^[A-Za-z0-9]{8,40}$/.test(kunciApi)) throw new Error('Kuncinya hanya berisi huruf dan angka, biasanya 16 karakter. Salin ulang dari Alpha Vantage.');
  const r = ambilAv_('KO', kunciApi);
  if (!r.data) throw new Error(r.batas ? 'Alpha Vantage menolak permintaan ini. Cek lagi kuncinya, atau coba besok kalau jatah hariannya sudah habis.' : 'Alpha Vantage sedang tidak merespons. Coba lagi nanti.');
  PropertiesService.getScriptProperties().setProperty('kunciAv', kunciApi);
  CacheService.getScriptCache().remove('av');
  return {};
}

/** Memuat dividen saham AS yang kamu miliki, rencanakan, atau pantau. Setiap saham dicek ulang seminggu sekali. */
function cicilDividenAs_(ikut) {
  const cache = CacheService.getScriptCache(), kunciApi = PropertiesService.getScriptProperties().getProperty('kunciAv');
  if (!kunciApi || cache.get('av')) return { jml: 0, sisa: 0, sibuk: true };
  pastikanTabPasar_();
  cache.put('av', 'jalan', 120);
  let r;
  try { r = muatDividenAs_(ikut.filter(as_), kunciApi, 20000); } finally { cache.remove('av'); }
  if (r.gagal) cache.put('av', 'tunda', r.gagal === 'batas' ? 21600 : 1800);
  return r;
}

function cekAv_() { return JSON.parse(PropertiesService.getScriptProperties().getProperty('avCek') || '{}'); }

function muatDividenAs_(ikut, kunciApi, batasMs) {
  const mulai = Date.now(), hariIni = iso_(new Date()).slice(0, 10), awal = geserHari_(hariIni, -5 * 365), cek = cekAv_(), perlu = perluAv_(ikut, cek), baru = {}, nama = {};
  let jml = 0, gagal = null;
  bacaPasar_().forEach(p => { nama[p.kode] = p.nama; });
  for (const k of perlu) {
    if (jml && Date.now() - mulai > batasMs) break;
    const r = ambilAv_(k.slice(3).replace('.', '-'), kunciApi);
    if (!r.data) { gagal = r.batas ? 'batas' : 'putus'; break; }
    baru[k] = r.data.filter(d => d.ex >= awal).map(d => Object.assign(d, { kode: k, nama: nama[k] || k.slice(3) }));
    cek[k] = hariIni;
    jml++;
  }
  if (jml) kunci_(() => tulisDividenAs_(baru));
  Object.keys(cek).forEach(k => { if (cek[k] < geserHari_(hariIni, -60)) delete cek[k]; });
  PropertiesService.getScriptProperties().setProperty('avCek', JSON.stringify(cek));
  return { jml: jml, sisa: perlu.length - jml, gagal: gagal };
}

function infoDividenAs_(ikut) {
  const cek = cekAv_(), as = ikut.filter(as_);
  return { kunci: !!PropertiesService.getScriptProperties().getProperty('kunciAv'), ikut: as, perlu: perluAv_(as, cek).length, cek: as.map(k => cek[k]).filter(Boolean).sort().pop() || null, tunda: CacheService.getScriptCache().get('av') === 'tunda' };
}

/** Riwayat dan jadwal dividen satu saham. "batas" berarti kuncinya ditolak atau jatahnya habis. */
function ambilAv_(simbol, kunciApi) {
  let d;
  for (let n = 0; n < 2; n++) {
    Utilities.sleep(1300); // paket gratis dibatasi sekitar satu permintaan per detik
    d = ambil_(ALPHA_VANTAGE + encodeURIComponent(simbol) + '&apikey=' + encodeURIComponent(kunciApi), JSON.parse);
    if (!d || !/per second|sparingly/i.test(d.Information || d.Note || '')) break;
  }
  if (!d) return { putus: true };
  if (d.Information || d.Note || d['Error Message']) return { batas: true };
  const tgl = s => /^\d{4}-\d\d-\d\d$/.test(s) ? s : null;
  return { data: (d.data || []).map(x => ({ ex: tgl(x.ex_dividend_date), record: tgl(x.record_date), bayar: tgl(x.payment_date), n: Number(x.amount) })).filter(x => x.ex && x.n > 0) };
}

function perluAv_(ikut, cek) {
  const batas = geserHari_(iso_(new Date()).slice(0, 10), -7);
  return ikut.filter(k => !cek[k] || cek[k] <= batas).sort((a, b) => (cek[a] || '') < (cek[b] || '') ? -1 : (cek[a] || '') > (cek[b] || '') ? 1 : 0);
}

function tulisDividenAs_(baru) {
  const sh = tab_(TAB.divAs), tgl = s => s ? dariIso_(s + 'T00:00') : '', lama = sh.getLastRow() - 3;
  const semua = bacaDividenAs_().filter(d => !baru[d.kode]).concat(...Object.values(baru)).sort((a, b) => a.ex < b.ex ? 1 : a.ex > b.ex ? -1 : a.kode < b.kode ? -1 : 1);
  if (lama > 0) sh.getRange(4, 1, lama, 6).clearContent();
  if (!semua.length) return 0;
  if (semua.length + 3 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), semua.length + 103 - sh.getMaxRows());
  sh.getRange(4, 1, semua.length, 6).setValues(semua.map(d => [d.kode, teks_(d.nama), d.n, tgl(d.ex), tgl(d.record), tgl(d.bayar)]));
  return semua.length;
}

/** "cum" adalah sehari sebelum ex-date, supaya hitungannya sama dengan saham BEI. */
function bacaDividenAs_() {
  const sh = tab_(TAB.divAs), n = sh.getLastRow() - 3, tgl = d => tanggal_(d) ? iso_(d).slice(0, 10) : null;
  if (n < 1) return [];
  return sh.getRange(4, 1, n, 6).getValues().filter(r => as_(r[0]) && tanggal_(r[3])).map(r => ({
    kode: String(r[0]), nama: String(r[1]), n: angka_(r[2]), ex: tgl(r[3]), cum: geserHari_(tgl(r[3]), -1), record: tgl(r[4]), bayar: tgl(r[5])
  }));
}

/* ------------------------------------------------------------------ */
/* Tab pasar                                                          */
/* ------------------------------------------------------------------ */

/** Membuat tab pasar yang belum ada atau dikosongkan. Tab lain di Sheets ini tidak disentuh. */
function pastikanTabPasar_() {
  const cache = CacheService.getScriptCache();
  const perlu = () => { const ss = SpreadsheetApp.getActiveSpreadsheet(); return TAB_PASAR.some(n => { const sh = ss.getSheetByName(n); return !sh || sh.getLastRow() === 0; }); };
  if (cache.get('tabPasar') && TAB_PASAR.every(n => SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n))) return;
  if (perlu()) kunci_(() => { if (perlu()) siapkanPasar_(); });
  cache.put('tabPasar', '1', 21600);
}

function siapkanPasar_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(ZONA);
  ss.setSpreadsheetLocale('en_US'); // rumus di bawah ditulis dengan pemisah koma
  try { buatPasar_(ss); buatRadar_(ss); buatDividen_(ss); tambahKolom_(ss); tambahAs_(ss); buatRadarAs_(ss); buatDividenAs_(ss); } finally { ss.setSpreadsheetLocale('id_ID'); }
}

/** Mengembalikan tab hanya bila masih kosong dan perlu diisi. */
function tabBaru_(ss, nama, judul, lebar, barisJudul) {
  const sh = ss.getSheetByName(nama) || ss.insertSheet(nama), b = barisJudul || 1;
  if (sh.getLastRow() > 0) return null;
  sh.getRange(b, 1, 1, judul.length).setValues([judul]).setFontWeight('bold')
    .setBackground('#17202b').setFontColor('#ffffff').setVerticalAlignment('middle').setWrap(true);
  sh.setFrozenRows(b);
  lebar.forEach((w, i) => sh.setColumnWidth(i + 1, w));
  return sh;
}

function buatPasar_(ss) {
  const sh = tabBaru_(ss, TAB.pasar, ['Kode', 'Simbol', 'Nama', 'Aset', 'Harga', 'Penutupan sebelumnya', 'Hari ini', 'Tertinggi 52 minggu', 'Terendah 52 minggu', 'P/E',
    '1 bulan', '3 bulan', 'Sejak awal tahun', '1 tahun', 'Rata-rata 50 hari', 'Rata-rata 200 hari', 'Grafik 1 tahun', 'Harga manual', 'Pantau', 'Sumber'],
  [90, 140, 230, 90, 110, 110, 80, 110, 110, 70, 80, 80, 90, 80, 110, 110, 160, 110, 70, 380], 3);
  if (!sh) return;
  sh.setFrozenColumns(1);
  sh.getRange('A1:E1').setValues([['Disegarkan', '', '', 'Emas USD/oz', '']]);
  sh.getRange('B1').setNumberFormat('dd mmm yyyy, hh:mm').setHorizontalAlignment('left');
  sh.getRange('E1').setNumberFormat('#,##0.00').setNote('Sumber: gold-api.com, diisi otomatis setiap kali harga disegarkan.');
  sh.getRange('A4:D7').setValues([
    ['IHSG', 'IDX:COMPOSITE', 'IHSG', 'Indeks'], ['ICBI', '', 'Indeks obligasi Indonesia (ICBI)', 'Indeks'],
    ['EMAS', 'NYSEARCA:GLD', 'Emas per gram', 'Emas'], ['USDIDR', 'CURRENCY:USDIDR', 'Dolar AS ke rupiah', 'Kurs']]);
  sh.getRange('T4:T7').setValues([
    ['Google Finance, tertunda sekitar 10 menit.'],
    ['PHEI, https://www.phei.co.id/Data/Indeks, harian. Termasuk kupon (total return).'],
    ['Harga spot gold-api.com x kurs USD/IDR / 31,1035 gram. Riwayatnya dari ETF emas GLD x kurs.'],
    ['Google Finance.']]);

  const r = BARIS_PASAR.IHSG, urut = '"select Col1,Col2 where Col2 is not null order by Col1 desc label Col1 \'\',Col2 \'\'",1';
  // Tanggalnya diambil dari B1, bukan TODAY(), supaya riwayat harga tidak ikut dihitung ulang setiap kali ada catatan yang disimpan.
  const riwayat = s => 'QUERY(GOOGLEFINANCE(' + s + ',"close",INT($B$1)-370,INT($B$1),"DAILY"),' + urut + ')';
  const gf = a => rumusGf_(r, a);
  sh.getRange(r, 3).setFormula('=IF($A4="IHSG","Indeks Harga Saham Gabungan",IFERROR(GOOGLEFINANCE($B4,"name"),$A4))');
  sh.getRange(r, 5, 1, 2).setFormulas([[gf('price'), gf('closeyest')]]);
  sh.getRange('G4:G7').setFormulas([4, 5, 6, 7].map(b => ['=IFERROR(IF(F' + b + '>0,E' + b + '/F' + b + '-1,""),"")']));
  sh.getRange(r, 8, 1, 3).setFormulas([[gf('high52'), gf('low52'), gf('pe')]]);
  const ukuran = harga => 'HSTACK(' + harga + '/lalu(INT($B$1)-30)-1,' + harga + '/lalu(INT($B$1)-91)-1,' + harga + '/lalu(DATE(YEAR($B$1),1,1))-1,' + harga + '/lalu(INT($B$1)-365)-1,';
  sh.getRange(r, 11).setFormula('=IFERROR(LET(d,' + riwayat('$B4') + ',t,INDEX(d,,1),h,INDEX(d,,2),lalu,LAMBDA(x,XLOOKUP(x,t,h,,-1)),' +
    ukuran('$E4') + 'IF(COUNT(h)>=50,AVERAGE(ARRAY_CONSTRAIN(h,50,1)),""),IF(COUNT(h)>=200,AVERAGE(ARRAY_CONSTRAIN(h,200,1)),""))),"")');
  sh.getRange(r, 17).setFormula('=IFERROR(SPARKLINE(INDEX(GOOGLEFINANCE($B4,"close",INT($B$1)-365,INT($B$1),"WEEKLY"),,2)),"")');

  sh.getRange('E7').setFormula('=IFERROR(IF($B$1>0,GOOGLEFINANCE($B7),""),"")');
  sh.getRange('F7').setFormula('=IFERROR(INDEX(' + 'QUERY(GOOGLEFINANCE($B7,"close",INT($B$1)-10,INT($B$1),"DAILY"),' + urut + '),1,2),"")');
  sh.getRange('K7').setFormula('=IFERROR(LET(d,' + riwayat('$B7') + ',t,INDEX(d,,1),h,INDEX(d,,2),lalu,LAMBDA(x,XLOOKUP(x,t,h,,-1)),' +
    ukuran('$E7') + 'AVERAGE(ARRAY_CONSTRAIN(h,50,1)),AVERAGE(ARRAY_CONSTRAIN(h,200,1)))),"")');
  sh.getRange('H7:I7').setFormulas([['=IFERROR(MAX($E7,INDEX(' + riwayat('$B7') + ',,2)),"")', '=IFERROR(MIN($E7,INDEX(' + riwayat('$B7') + ',,2)),"")']]);

  // Emas per gram dalam rupiah dari ETF GLD x kurs. Satu lembar GLD berisi sekitar 0,0916 oz (Des 2026), susut 0,4% per tahun.
  const seri = 'g,' + riwayat('$B6') + ',u,' + riwayat('$B7') + ',t,INDEX(g,,1),h,MAP(t,INDEX(g,,2),LAMBDA(a,b,b*XLOOKUP(a,INDEX(u,,1),INDEX(u,,2),INDEX(u,ROWS(u),2),-1)/(0.0916*(1-0.004*(a-DATE(2026,12,21))/365))/' + GRAM_PER_OZ + ')),';
  sh.getRange('E6').setFormula('=IFERROR(IF($E$1>0,$E$1*$E$7/' + GRAM_PER_OZ + ',""),"")');
  sh.getRange('F6').setFormula('=IFERROR(LET(' + seri + 'INDEX(h,1,1)),"")');
  sh.getRange('H6:I6').setFormulas([['=IFERROR(LET(' + seri + 'MAX($E6,h)),"")', '=IFERROR(LET(' + seri + 'MIN($E6,h)),"")']]);
  sh.getRange('K6').setFormula('=IFERROR(LET(' + seri + 'lalu,LAMBDA(x,XLOOKUP(x,t,h,,-1)),' +
    ukuran('$E6') + 'AVERAGE(ARRAY_CONSTRAIN(h,50,1)),AVERAGE(ARRAY_CONSTRAIN(h,200,1)))),"")');

  const n = sh.getMaxRows() - 3;
  sh.getRange(4, 5, n, 2).setNumberFormat('#,##0.##');
  sh.getRange(4, 7, n, 1).setNumberFormat('0.0%');
  sh.getRange(4, 8, n, 2).setNumberFormat('#,##0.##');
  sh.getRange(4, 10, n, 1).setNumberFormat('0.0');
  sh.getRange(4, 11, n, 4).setNumberFormat('0.0%');
  sh.getRange(4, 15, n, 2).setNumberFormat('#,##0.##');
  sh.getRange(4, 18, n, 1).setNumberFormat('#,##0.##').setBackground('#fff4cc');
  sh.getRange('R3').setNote('Isi untuk menimpa harga pasar, misalnya harga buyback emas Antam. Untuk obligasi, isi dalam persen dari nominal.');
  sh.getRange('S3').setNote('Aplikasi: baris yang ditambahkan aplikasi untuk saham yang kamu miliki, rencanakan, atau pantau. Dibuang lagi kalau seminggu tidak dipakai.');
}

/** Rumus harga di tab Pasar. $B$1 ikut dibaca supaya terhitung ulang setiap harga disegarkan. */
function rumusGf_(baris, atribut) { return '=IFERROR(IF($B$1>0,GOOGLEFINANCE($B' + baris + ',"' + atribut + '"),""),"")'; }

/** Kolom yang ditambahkan setelah versi pertama. Aman diulang. */
function tambahKolom_(ss) {
  const p = ss.getSheetByName(TAB.pasar), r = BARIS_PASAR.IHSG;
  if (!p.getRange('U3').getValue()) {
    p.getRange('U3:X3').setValues([['Volume', 'Rata-rata volume', 'Terendah hari ini', 'Tertinggi hari ini']]).setFontWeight('bold')
      .setBackground('#17202b').setFontColor('#ffffff').setVerticalAlignment('middle').setWrap(true);
    p.getRange(r, 21, 1, 4).setFormulas([[rumusGf_(r, 'volume'), rumusGf_(r, 'volumeavg'), rumusGf_(r, 'low'), rumusGf_(r, 'high')]]);
    p.getRange(4, 4, Math.max(p.getLastRow() - 3, 1), 1).getValues().forEach((v, i) => {
      if (v[0] === 'Saham') p.getRange(r, 21, 1, 4).copyTo(p.getRange(4 + i, 21, 1, 4), SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false);
    });
    p.getRange(4, 21, p.getMaxRows() - 3, 4).setNumberFormat('#,##0.##');
    [130, 130, 110, 110].forEach((w, i) => p.setColumnWidth(21 + i, w));
  }
}

/** Isi rumus: tanggal (kolom 1) atau volume (kolom 2) hari bursa terakhir yang sudah masuk riwayat Google Finance. */
function rumusSesi_(simbol, pemicu, kolom) {
  return 'IFERROR(IF(' + pemicu + '>0,INDEX(QUERY(GOOGLEFINANCE(' + simbol + ',"volume",INT(' + pemicu + ')-8,INT(' + pemicu + '),"DAILY"),"select Col1,Col2 where Col2 is not null order by Col1 desc label Col1 \'\',Col2 \'\'",1),1,' + kolom + '),""),"")';
}

/** Indeks AS dan kolom volume sesi di tab Pasar. Setiap langkah dicek dulu, jadi aman diulang. */
function tambahAs_(ss) {
  const TEMPEL = SpreadsheetApp.CopyPasteType, FORMAT_DESIMAL = '#,##0.##';
  const p = ss.getSheetByName(TAB.pasar), ihsg = BARIS_PASAR.IHSG, sp = BARIS_PASAR.SP500;
  if (p.getRange(sp, 1).getValue() !== 'SP500') {
    p.insertRowsBefore(sp, 2);
    p.getRange(sp, 1, 2, 4).setValues([['SP500', 'INDEXSP:.INX', 'S&P 500', 'Indeks'], ['NASDAQ', 'INDEXNASDAQ:.IXIC', 'Nasdaq Composite', 'Indeks']]);
    [sp, sp + 1].forEach(b => {
      p.getRange(ihsg, 1, 1, 24).copyTo(p.getRange(b, 1, 1, 24), TEMPEL.PASTE_FORMAT, false);
      [[5, 7], [17, 1], [21, 4]].forEach(k => p.getRange(ihsg, k[0], 1, k[1]).copyTo(p.getRange(b, k[0], 1, k[1]), TEMPEL.PASTE_FORMULA, false));
      p.getRange(b, 20).setValue('Google Finance.');
    });
  }
  if (!p.getRange('Y3').getValue()) {
    p.getRange('X3').copyTo(p.getRange('Y3'), TEMPEL.PASTE_FORMAT, false);
    p.getRange('Y3').setValue('Volume sesi terakhir').setNote('Hanya untuk saham AS: volume hari bursa terakhir yang sudah lengkap. Di luar jam sesi reguler, kolom Volume hanya berisi sebagian kecil perdagangan.');
    p.getRange(4, 25, p.getMaxRows() - 3, 1).setNumberFormat(FORMAT_DESIMAL);
    p.getRange(sp, 25).setFormula('=' + rumusSesi_('$B' + sp, '$B$1', 2));
    p.setColumnWidth(25, 130);
  }
}

/** Volume dibagi rata-ratanya, dan volume dikali harga. N() dipakai karena Sheets menghitung sel kosong sebagai nol. */
function rasioRadar_(b) { return '=IF(N(E' + b + ')>0,IFERROR(E' + b + '/F' + b + ',""),"")'; }

function nilaiRadar_(b) { return '=IF(N(E' + b + ')>0,IFERROR(E' + b + '*C' + b + ',""),"")'; }

function buatRadar_(ss) {
  const sh = tabBaru_(ss, TAB.radar, ['Kode', 'Nama', 'Harga', 'Hari ini', 'Volume', 'Rata-rata volume', 'Kali rata-rata', 'Nilai transaksi', 'Dari tertinggi 52 minggu'],
    [80, 270, 100, 120, 140, 140, 110, 170, 140], 3);
  if (!sh) return;
  const gf = (b, a) => 'IFERROR(IF(Pasar!$B$1>0,GOOGLEFINANCE("IDX:"&$A' + b + ',"' + a + '"),""),"")', isi = (b, f) => '=IF($A' + b + '="","",' + f + ')', rumus = [];
  sh.getRange('A1').setValue('Radar volume').setFontWeight('bold').setFontSize(13);
  sh.getRange('D1').setValue('Transaksi terakhir');
  sh.getRange('E1').setFormula('=IFERROR(IF(Pasar!$B$1>0,GOOGLEFINANCE("IDX:BBCA","tradetime"),""),"")').setNumberFormat('dd mmm yyyy, hh:mm').setHorizontalAlignment('left');
  sh.getRange('A2').setValue('Ubah atau tambah kode saham di kolom A, sampai baris 103. Awalnya berisi LQ45 per 18 November 2026. Kolom lain terisi sendiri.').setFontColor('#5b6673');
  for (let b = 4; b <= 103; b++) {
    rumus.push([isi(b, gf(b, 'name')), isi(b, gf(b, 'price')), isi(b, 'IFERROR(IF(Pasar!$B$1>0,GOOGLEFINANCE("IDX:"&$A' + b + ',"changepct")/100,""),"")'), isi(b, gf(b, 'volume')), isi(b, gf(b, 'volumeavg')),
      rasioRadar_(b), nilaiRadar_(b), isi(b, 'IF(N(C' + b + ')>0,IFERROR(C' + b + '/GOOGLEFINANCE("IDX:"&$A' + b + ',"high52")-1,""),"")')]);
  }
  sh.getRange(4, 2, rumus.length, 8).setFormulas(rumus);
  sh.getRange(4, 1, LQ45.length, 1).setValues(LQ45.map(k => [k]));
  sh.getRange('C4:C').setNumberFormat('#,##0.##');
  sh.getRange('D4:D').setNumberFormat('0.0%');
  sh.getRange('E4:F').setNumberFormat('#,##0');
  sh.getRange('G4:G').setNumberFormat('0.0"x"');
  sh.getRange('H4:H').setNumberFormat(FORMAT_RP);
  sh.getRange('I4:I').setNumberFormat('0%');
  sh.getRange('H3').setNote('Volume dikali harga terakhir, jadi perkiraan.');
}

function buatRadarAs_(ss) {
  const sh = tabBaru_(ss, TAB.radarAs, ['Kode', 'Nama', 'Harga (US$)', 'Hari ini', 'Volume sesi terakhir', 'Rata-rata volume', 'Kali rata-rata', 'Nilai transaksi (US$)', 'Dari tertinggi 52 minggu', 'Volume berjalan'],
    [140, 250, 110, 120, 150, 140, 110, 170, 140, 140], 3);
  if (!sh) return;
  const gf = (b, a) => 'IFERROR(IF($K$1>0,GOOGLEFINANCE($A' + b + ',"' + a + '"),""),"")', isi = (b, f) => '=IF($A' + b + '="","",' + f + ')', rumus = [];
  sh.getRange('A1').setValue('Radar saham AS').setFontWeight('bold').setFontSize(13);
  sh.getRange('D1').setValue('Transaksi terakhir, jam New York').setWrap(true);
  sh.getRange('E1').setFormula('=IFERROR(IF($K$1>0,GOOGLEFINANCE("NASDAQ:AAPL","tradetime"),""),"")').setNumberFormat('dd mmm yyyy, hh:mm').setHorizontalAlignment('left');
  sh.getRange('G1').setValue('Sesi lengkap terakhir').setWrap(true);
  sh.getRange('H1').setFormula('=' + rumusSesi_('"NASDAQ:AAPL"', '$K$1', 1)).setNumberFormat('dd mmm yyyy').setHorizontalAlignment('left');
  sh.getRange('J1').setValue('Disegarkan');
  sh.getRange('K1').setNumberFormat('dd mmm yyyy, hh:mm').setHorizontalAlignment('left');
  sh.setColumnWidth(11, 150);
  sh.getRange('A2').setValue('Ubah atau tambah kode saham AS di kolom A, sampai baris 103, lengkap dengan bursanya seperti NASDAQ:TSLA atau NYSE:KO. Awalnya berisi 30 saham Dow Jones per 20 Desember 2026.').setFontColor('#5b6673');
  for (let b = 4; b <= 103; b++) {
    rumus.push([isi(b, gf(b, 'name')), isi(b, gf(b, 'price')), isi(b, 'IFERROR(IF($K$1>0,GOOGLEFINANCE($A' + b + ',"changepct")/100,""),"")'), isi(b, rumusSesi_('$A' + b, '$K$1', 2)), isi(b, gf(b, 'volumeavg')),
      rasioRadar_(b), nilaiRadar_(b), isi(b, 'IF(N(C' + b + ')>0,IFERROR(C' + b + '/GOOGLEFINANCE($A' + b + ',"high52")-1,""),"")'), isi(b, gf(b, 'volume'))]);
  }
  sh.getRange(4, 2, rumus.length, 9).setFormulas(rumus);
  sh.getRange(4, 1, DOW30.length, 1).setValues(DOW30.map(k => [k]));
  sh.getRange('C4:C').setNumberFormat('#,##0.00');
  sh.getRange('D4:D').setNumberFormat('0.0%');
  sh.getRange('E4:F').setNumberFormat('#,##0');
  sh.getRange('G4:G').setNumberFormat('0.0"x"');
  sh.getRange('H4:H').setNumberFormat('"US$"#,##0');
  sh.getRange('I4:I').setNumberFormat('0%');
  sh.getRange('J4:J').setNumberFormat('#,##0');
  sh.getRange('H3').setNote('Volume dikali harga terakhir, jadi perkiraan.');
  sh.getRange('J3').setNote('Hanya bermakna selama sesi reguler bursa AS. Di luar jam itu isinya hanya sebagian kecil perdagangan.');
}

function buatDividen_(ss) {
  const sh = tabBaru_(ss, TAB.div, ['Kode', 'Nama', 'Dividen per lembar', 'Cum date', 'Tanggal pencatatan', 'Tanggal bayar', 'Harga', 'Imbal hasil', 'Keterangan KSEI'],
    [80, 270, 110, 110, 110, 110, 90, 90, 560], 3);
  if (!sh) return;
  sh.getRange('A1').setValue('Dividen tunai').setFontWeight('bold').setFontSize(13);
  sh.getRange('A2').setValue('Terisi otomatis sekali sehari dari jadwal aksi korporasi KSEI, https://www.ksei.co.id/id/dukungan-layanan/jadwal/jadwal-aksi-korporasi. Belum disesuaikan untuk stock split.').setFontColor('#5b6673');
  sh.getRange('C4:C').setNumberFormat('#,##0.####');
  sh.getRange('D4:F').setNumberFormat('dd mmm yyyy').setHorizontalAlignment('left');
  sh.getRange('G4:G').setNumberFormat('#,##0.##');
  sh.getRange('H4:H').setNumberFormat('0.0%');
  sh.getRange('D3').setNote('Hari terakhir membeli di pasar reguler untuk ikut mendapat dividen, dari KSEI. Yang sebelum 9 September 2026 dihitung dua hari bursa sebelum tanggal pencatatan.');
}

function buatDividenAs_(ss) {
  const sh = tabBaru_(ss, TAB.divAs, ['Kode', 'Nama', 'Dividen per lembar (US$)', 'Ex-date', 'Tanggal pencatatan', 'Tanggal bayar'], [100, 270, 130, 110, 110, 110], 3);
  if (!sh) return;
  sh.getRange('A1').setValue('Dividen saham AS').setFontWeight('bold').setFontSize(13);
  sh.getRange('A2').setValue('Terisi otomatis dari Alpha Vantage untuk saham AS yang kamu miliki, rencanakan, atau pantau, setelah kunci API-nya disimpan di aplikasi. Belum disesuaikan untuk stock split.').setFontColor('#5b6673');
  sh.getRange('C4:C').setNumberFormat('#,##0.00##');
  sh.getRange('D4:F').setNumberFormat('dd mmm yyyy').setHorizontalAlignment('left');
  sh.getRange('D3').setNote('Mulai tanggal ini pembeli tidak lagi mendapat dividennya, jadi saham harus sudah dibeli paling lambat hari bursa sebelumnya.');
}

/* ------------------------------------------------------------------ */
/* Pembantu                                                           */
/* ------------------------------------------------------------------ */

/** Satu penulisan pada satu waktu. Isinya sampai di Sheets dulu sebelum kuncinya dilepas. */
function kunci_(fn) {
  const k = LockService.getScriptLock(), sudah = k.hasLock();
  if (!sudah && !k.tryLock(20000)) throw new Error('Google Sheets sedang dipakai proses lain. Coba lagi sebentar lagi.');
  try { const hasil = fn(); SpreadsheetApp.flush(); return hasil; } finally { if (!sudah) k.releaseLock(); }
}

function tab_(nama) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nama);
  if (!sh) throw new Error('Tab "' + nama + '" tidak ditemukan. Coba perbarui harga sekali lagi supaya dibuat ulang.');
  return sh;
}

/** Pekerjaan kecil saat membaca. Dilewati kalau Sheets sedang ditulis proses lain, karena akan dicoba lagi pada pembacaan berikutnya. */
function selagiSenggang_(fn) {
  const k = LockService.getScriptLock();
  if (!k.tryLock(3000)) return;
  try { fn(); SpreadsheetApp.flush(); } finally { k.releaseLock(); }
}

/** Awalan ' menjaga catatan seperti "=2 kopi" atau "+62..." tetap berupa teks. */
function teks_(s) { return /^[=+\-@']/.test(s) ? "'" + s : s; }

function kodeBersih_(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20); }

function as_(kode) { return /^US:/.test(kode); }

function asetKode_(kode) { return as_(kode) ? 'Saham AS' : 'Saham'; }

function kode_(s) {
  const t = String(s || '').toUpperCase().trim();
  return as_(t) ? 'US:' + t.replace(/^.*:/, '').replace(/-/g, '.').replace(/[^A-Z.]/g, '') : kodeBersih_(t);
}

function angka_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  const s = v.replace(/[^\d.,-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  return s && isFinite(s) ? Number(s) : null;
}

function tanggal_(d) { return Object.prototype.toString.call(d) === '[object Date]' && !isNaN(d.getTime()); }

let geser_ = null;
function offset_() {
  if (geser_ == null) {
    const z = Utilities.formatDate(new Date(), ZONA, 'Z');
    geser_ = (z.charAt(0) === '-' ? -1 : 1) * (Number(z.slice(1, 3)) * 60 + Number(z.slice(3, 5))) * 60000;
  }
  return geser_;
}

/** Date ke 'yyyy-MM-ddTHH:mm' waktu Jakarta, dan sebaliknya (detiknya boleh ada). */
function iso_(d) { return new Date(d.getTime() + offset_()).toISOString().slice(0, 16); }

function dariIso_(s) {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::(\d\d))?/.exec(s || '');
  if (!m) throw new Error('Tanggalnya tidak terbaca.');
  return new Date(Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6] || 0) - offset_());
}

function geserHari_(t, n) { return new Date(Date.UTC(Number(t.slice(0, 4)), Number(t.slice(5, 7)) - 1, Number(t.slice(8, 10)) + n)).toISOString().slice(0, 10); }

function geserBulan_(b, n) { return new Date(Date.UTC(Number(b.slice(0, 4)), Number(b.slice(5, 7)) - 1 + n, 1)).toISOString().slice(0, 7); }

function pesan_(e) { return String(e && e.message || e).replace(/^(Exception|Error): /, ''); }
