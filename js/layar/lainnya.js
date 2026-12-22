/** Menu lainnya: kategori, sinkron, cadangan dan impor, biaya investasi, tampilan, dan cara memasang. */
import { html, useState, useRef, useEffect } from '../pustaka/ui.js';
import * as D from '../data.js';
import { rp, des, angka, nmTgl, nmHariDekat, jam, dinding, hariIni } from '../format.js';
import { st, ubah, pergi, toast, coba, bukaDialog, tutupDialog } from '../inti.js';
import { Ikon, Lk, Atas, Isian, InputUang, Kerja, Pilih, Dialog, IKON_KAT } from '../ui.js';
import { sapa, sambungkan, sinkronkan, putuskan, gantiSandi, tautanPasangan, alamatSah, daftarSalinan, kembalikanSalinan } from '../sinkron.js';
import { rencanakanImpor, simpanImpor } from '../impor.js';
import { unduhBerkas, csvTx } from './riwayat.js';
import { muatPasar, muatDividen } from '../pasar.js';
import { encode } from '../pustaka/uqr.js';
import { VERSI } from '../versi.js';
import { tr, nanti, bahasa, pasangBahasa } from '../bahasa.js';

const saatIni = ms => { const t = dinding(new Date(ms)); return t.slice(0, 10) === hariIni() ? tr('pukul {jam}', { jam: jam(t) }) : nmTgl(t) + ' ' + jam(t); };
export const teksSinkron = () => { const s = st.sinkron; return st.contoh ? tr('Dimatikan di data contoh') : !s.sambung ? tr('Belum disambungkan') : s.jalan ? tr('Menyamakan\u2026') : s.perluSandi ? tr('Kata sandinya berubah') : s.galat ? s.putus ? tr('Menunggu internet') : tr('Bermasalah') : s.terakhir ? tr('Sama sejak {saatIni}', { saatIni: saatIni(s.terakhir) }) : tr('Tersambung'); };
const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const Hal = ({ judul, children, balik = '/lainnya' }) => html`<main class="hal"><${Atas} judul=${judul} balik=${balik} /><div class="isi tengah-hal" style="padding-bottom:16px">${children}</div></main>`;

export function Lainnya() {
  const baris = (href, ik, nama, ket, w) => html`<a class="baris" href=${'#' + href}><${Lk} n=${ik} w=${w} /><span class="tengah"><b>${nama}</b><small>${ket}</small></span><${Ikon} n="kanan" u=${18} /></a>`, rek = D.daftarRek().length, ag = D.daftarKat('k').filter(k => k.a).length;
  return html`<main class="hal"><${Atas} judul=${tr('Lainnya')} /><div class="isi tengah-hal"><section class="kotak">
      ${baris('/rekening', 'dompet', tr('Rekening#daftar'), rek ? tr('{rek} rekening, {rp}', { rek, rp: rp(D.kas()) }) : tr('Bank, e-wallet, dan uang tunai'), 'mangga')}${baris('/kategori', 'struk', tr('Kategori dan anggaran'), ag ? tr('{ag} kategori punya anggaran', { ag }) : tr('Nama, lambang, dan batas per bulan'), 'cenil')}${baris('/sinkron', 'sinkron', tr('Sinkron dan harga pasar'), teksSinkron(), 'telang')}${baris('/cadangan', 'unduh', tr('Cadangan dan impor'), tr('Unduh, pulihkan, atau pindahkan dari Google Sheets'), 'pandan')}${baris('/biaya', 'kalkulator', tr('Biaya dan pajak investasi'), tr('Dipakai di rencana, dividen, dan kupon'), 'ubi')}</section>
    <section class="kotak"><h2>${tr('Bahasa dan tampilan')}</h2><div class="formulir" style="gap:10px;margin:12px 0 4px"><${Pilih} label=${tr('Bahasa')} daftar=${[['en', 'English'], ['id', 'Indonesia']]} nilai=${bahasa()} ubah=${gantiBahasa} /><${Pilih} label=${tr('Tema')} daftar=${[['terang', tr('Terang')], ['gelap', tr('Gelap')], ['', tr('Otomatis')]]} nilai=${st.tema || ''} ubah=${pasangTema} /></div></section>
    <${Pasang} /><p class="kecil redup" style="text-align:center">${tr('Dompet Harian {VERSI}. Catatanmu disimpan di perangkat ini.', { VERSI })}${st.luring ? ' ' + tr('Aplikasinya siap dipakai tanpa internet.') : ''}</p></div></main>`;
}
/** Bahasa tampilan perangkat ini. Catatan yang sudah ada tidak diterjemahkan. */
export function gantiBahasa(b) {
  pasangBahasa(b); document.documentElement.lang = b;
  try { localStorage.setItem('bahasa', b); } catch (e) { /* penyimpanan kecil ini boleh tidak ada */ }
  if (st.contoh) import('../contoh.js').then(c => c.isiContoh(true).then(() => ubah({ pasar: c.pasarContoh() }))); else ubah({});
}
export function pasangTema(tema) { ubah({ tema }); if (tema) document.documentElement.dataset.tema = tema; else delete document.documentElement.dataset.tema; const gelap = tema ? tema === 'gelap' : matchMedia('(prefers-color-scheme: dark)').matches; document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', gelap ? '#101B33' : '#FFFFFF')); try { localStorage.setItem('tema', tema); } catch (e) { /* penyimpanan kecil ini boleh tidak ada */ } }
function Pasang() {
  if (terpasang() || st.contoh) return null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), hp = /android/i.test(navigator.userAgent);
  return html`<section class="kotak"><h2>${tr('Pasang di perangkat ini')}</h2><p class="redup" style="margin-top:4px">${st.pasangApp ? tr('Aplikasinya terbuka di jendelanya sendiri dan tetap jalan tanpa internet.') : ios ? tr('Di Safari, ketuk tombol Bagikan, lalu Tambahkan ke Layar Utama.') : hp ? tr('Di Chrome, buka menu titik tiga, lalu pilih Instal aplikasi atau Tambahkan ke Layar utama.') : tr('Di Chrome atau Edge, klik ikon pasang di ujung kanan kotak alamat. Kalau tidak ada, buka menunya dan pilih Instal.')}</p>${st.pasangApp && html`<button type="button" class="utama penuh" style="margin-top:14px" onClick=${async () => { const p = st.pasangApp; ubah({ pasangApp: null }); await p.prompt(); }}>${tr('Pasang')}</button>`}</section>`;
}

/* ---------- Kategori ---------- */
export function HalKategori() {
  const bagian = (j, judul) => html`<section class="kotak"><h2 style="margin-bottom:4px">${judul}</h2>
    ${D.daftarKat(j).map(k => html`<button type="button" class="baris" key=${k.id} onClick=${() => bukaDialog(UbahKategori, { k })}><${Lk} n=${k.ik} /><span class="tengah"><b>${D.nmKat(k)}</b>${k.a > 0 && html`<small>${tr('Anggaran {rp} sebulan', { rp: rp(k.a) })}</small>`}</span><${Ikon} n="kanan" u=${18} /></button>`)}
    <button type="button" class="kedua penuh" style="margin-top:14px" onClick=${() => bukaDialog(UbahKategori, { k: { j, nama: '', ik: 'titik', a: 0 } })}>${tr('Tambah kategori')}</button></section>`;
  return html`<${Hal} judul=${tr('Kategori dan anggaran')}>${bagian('k', tr('Pengeluaran'))}${bagian('m', tr('Pemasukan'))}<//>`;
}
function UbahKategori({ k }) {
  const [f, setF] = useState({ nama: k.id ? D.nmKat(k) : k.nama, ik: k.ik, a: k.a || null }), [galat, setGalat] = useState(''), set = p => { setGalat(''); setF(g => Object.assign({}, g, p)); };
  const jalankan = async fn => { try { await fn(); } catch (e) { setGalat(e.message); } };
  const simpan = () => jalankan(async () => {
    if (!f.nama.trim()) throw new Error(tr('Isi nama kategorinya dulu.'));
    const isi = Object.assign({}, k, f, { nama: k.id ? D.namaSimpan(k, f.nama) : f.nama, a: f.a || 0 }), semua = D.daftarKat();
    await D.simpanKategori(k.id ? semua.map(x => x.id === k.id ? isi : x) : semua.concat(isi)); await tutupDialog(); toast(k.id ? tr('Perubahan disimpan.') : tr('Kategori {nama} ditambahkan.', { nama: f.nama.trim() }));
  });
  const hapus = () => jalankan(async () => { await D.simpanKategori(D.daftarKat().filter(x => x.id !== k.id)); await tutupDialog(); toast(tr('Kategori {nama} dihapus. Catatannya tetap ada.', { nama: D.nmKat(k) }), { label: tr('Urungkan'), fn: () => coba(() => D.tulis(k)) }); });
  return html`<${Dialog} judul=${k.id ? tr('Ubah kategori') : tr('Tambah kategori')}><${Isian} label=${tr('Nama')}><input class="kolom" data-fokus maxlength="40" value=${f.nama} onInput=${e => set({ nama: e.target.value })} /><//>
    ${k.j === 'k' && html`<${Isian} label=${tr('Anggaran per bulan (Rp)')}><${InputUang} placeholder=${tr('Kosong berarti tidak dibatasi')} nilai=${f.a} ubah=${a => set({ a })} /><//>`}
    <div class="isian"><span id="label-lambang">${tr('Lambang')}</span><div class="lambang" role="group" aria-labelledby="label-lambang">${IKON_KAT.map(n => html`<button type="button" key=${n} aria-label=${tr(n + '#ikon')} aria-pressed=${String(n === f.ik)} onClick=${() => set({ ik: n })}><${Lk} n=${n} /></button>`)}</div></div>
    ${galat && html`<p class="keliru" role="alert">${galat}</p>`}<${Kerja} aksi=${simpan}>${k.id ? tr('Simpan perubahan') : tr('Tambah')}<//>${k.id && html`<button type="button" class="kedua bahaya" onClick=${hapus}>${tr('Hapus kategori')}</button>`}<//>`;
}

/* ---------- Sinkron ---------- */
export function HalSinkron({ awal }) {
  const s = st.sinkron;
  if (st.contoh) return html`<${Hal} judul=${tr('Sinkron dan harga pasar')}><section class="kotak"><p>${tr('Sinkron dimatikan di data contoh, supaya angka contoh ini tidak tercampur dengan catatanmu.')}</p></section><//>`;
  if (s.sambung && !awal) return html`<${Hal} judul=${tr('Sinkron dan harga pasar')}><${Tersambung} /><//>`;
  return html`<${Hal} judul=${tr('Sinkron dan harga pasar')}><${Sambung} awal=${awal} /><//>`;
}
function Sambung({ awal }) {
  const [alamat, setAlamat] = useState(awal || ''), [tahap, setTahap] = useState(null), [sandi, setSandi] = useState(''), [ulang, setUlang] = useState(''), [galat, setGalat] = useState(''), [lihat, setLihat] = useState(false);
  const cek = async () => { setGalat(''); try { const h = await sapa(alamat.trim()); setTahap(h.siap ? 'masuk' : 'baru'); } catch (e) { setGalat(e.message); } };
  useEffect(() => { if (awal) cek(); }, []);
  const jalan = async () => { setGalat(''); if (tahap === 'baru' && sandi.trim() !== ulang.trim()) return setGalat(tr('Kedua kata sandinya belum sama.')); try { const r = await sambungkan(alamat.trim(), sandi); setSandi(''); setUlang(''); toast(r.baru ? tr('Tersambung. Data di perangkat ini sudah disalin.') : tr('Tersambung. Datanya sudah disamakan.')); pergi('/sinkron', true); muatPasar(true, true).then(muatDividen); } catch (e) { setGalat(e.message); } };
  const kotakSandi = (label, nilai, set, baru) => html`<${Isian} label=${label}><input class="kolom" type=${lihat ? 'text' : 'password'} autocomplete=${baru ? 'new-password' : 'current-password'} value=${nilai} onInput=${e => { setGalat(''); set(e.target.value); }} /><//>`;
  return html`<section class="kotak"><h2>${tr('Satu data di HP dan laptop')}</h2><p class="redup" style="margin-top:4px">${tr('Google Script milikmu menyimpan salinan yang sudah dikunci dan mengambilkan harga pasar. Tanpa ini pun aplikasinya tetap jalan, hanya datanya tinggal di satu perangkat.')}</p></section>
    <section class="kotak"><form class="formulir" onSubmit=${e => { e.preventDefault(); if (tahap) jalan(); else cek(); }}>
      <${Isian} label=${tr('Alamat Google Script')}><input class="kolom" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://script.google.com/macros/s/.../exec" value=${alamat} onInput=${e => { setGalat(''); setTahap(null); setAlamat(e.target.value); }} /><//>
      ${tahap === 'baru' && html`<p>${tr('Buat satu kata sandi untuk mengunci salinannya. Tiga atau empat kata acak sudah kuat dan gampang diingat.')} <b>${tr('Simpan baik-baik')}</b>${tr(': tanpa kata sandi ini, salinannya tidak bisa dibuka siapa pun, termasuk Google.')}</p>${kotakSandi(tr('Kata sandi baru'), sandi, setSandi, true)}${kotakSandi(tr('Ketik sekali lagi'), ulang, setUlang, true)}`}
      ${tahap === 'masuk' && html`<p>${tr('Alamat ini sudah dipakai. Masukkan kata sandi yang kamu buat di perangkat pertama.')}</p>${kotakSandi(tr('Kata sandi'), sandi, setSandi)}`}
      ${tahap && html`<label class="centang"><input type="checkbox" checked=${lihat} onChange=${e => setLihat(e.target.checked)} /><span>${tr('Tampilkan kata sandinya')}</span></label>`}${galat && html`<p class="keliru" role="alert">${galat}</p>`}
      ${tahap ? html`<${Kerja} saat=${tr('Menyambungkan')} aksi=${jalan}>${tahap === 'baru' ? tr('Kunci dan sambungkan') : tr('Sambungkan')}<//>` : html`<${Kerja} saat=${tr('Memeriksa')} disabled=${!alamatSah(alamat.trim())} aksi=${cek}>${tr('Lanjut')}<//>`}</form></section>
    <section class="kotak"><h2>${tr('Dari perangkat lain')}</h2><p class="redup" style="margin-top:4px">${tr('Kalau sudah tersambung di HP atau laptop lain, buka halaman ini di sana, lalu pindai kode QR-nya. Alamatnya terisi sendiri.')}</p></section>`;
}
function Tersambung() {
  const s = st.sinkron, [buka, setBuka] = useState(false);
  return html`<section class="kotak"><div class="baris-judul"><h2>${teksSinkron()}</h2><span class=${s.galat && !s.putus ? 'turun' : 'naik'}><${Ikon} n=${s.galat ? 'info' : 'cek'} t=${2.2} /></span></div><p class="redup" style="margin-top:4px">${s.galat || tr('Perubahan di sini dikirim beberapa detik setelah disimpan. Perubahan dari perangkat lain diambil saat aplikasi dibuka.')}</p>
      ${s.perluSandi ? html`<button type="button" class="utama penuh" style="margin-top:14px" onClick=${async () => { const a = s.alamat; await putuskan(); ubah({ alamatLama: a }); }}>${tr('Masukkan kata sandi baru')}</button>` : html`<${Kerja} class="kedua penuh" saat=${tr('Menyamakan')} style="margin-top:14px" aksi=${() => sinkronkan()}>${tr('Samakan sekarang')}<//>`}</section>
    <section class="kotak"><h2>${tr('Sambungkan perangkat lain')}</h2><p class="redup" style="margin-top:4px">${tr('Pindai kode ini dengan kamera HP, atau buka tautannya di laptop. Setelah itu tinggal masukkan kata sandimu.')}</p>
      ${buka ? html`<${Qr} teks=${tautanPasangan()} /><button type="button" class="kedua penuh" onClick=${() => coba(async () => { await navigator.clipboard.writeText(tautanPasangan()); toast(tr('Tautannya disalin.')); })}>${tr('Salin tautan')}</button>` : html`<button type="button" class="kedua penuh" style="margin-top:14px" onClick=${() => setBuka(true)}>${tr('Tampilkan kode QR')}</button>`}</section>
    <section class="kotak"><h2>${tr('Salinan harian')}</h2><p class="redup" style="margin-top:4px">${tr('Google Script menyimpan salinan tiap hari selama 30 hari. Berguna kalau ada catatan yang tidak sengaja terhapus.')}</p><button type="button" class="kedua penuh" style="margin-top:14px" onClick=${() => bukaDialog(SalinanLama)}>${tr('Lihat salinan')}</button></section>
    <section class="kotak"><h2>${tr('Keamanan')}</h2><p class="redup" style="margin-top:4px">${tr('Kunci datanya hanya ada di perangkat yang kamu sambungkan. Kalau ada perangkat yang hilang, ganti kata sandinya dari sini.')}</p><div class="jajar" style="margin-top:14px"><button type="button" class="kedua" onClick=${() => bukaDialog(GantiSandi)}>${tr('Ganti kata sandi')}</button><button type="button" class="kedua" onClick=${() => bukaDialog(Putus)}>${tr('Putuskan perangkat ini')}</button></div></section>`;
}
function Qr({ teks }) {
  const q = encode(teks, { ecc: 'M', border: 0 }); let d = '';
  for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.data[y][x]) d += 'M' + x + ' ' + y + 'h1v1h-1z';
  return html`<div class="qr"><svg viewBox="0 0 ${q.size} ${q.size}" shape-rendering="crispEdges" role="img" aria-label=${tr('Kode QR untuk menyambungkan perangkat lain')}><path d=${d} fill="#000000" /></svg></div>`;
}
function SalinanLama() {
  const [d, setD] = useState(null), [galat, setGalat] = useState('');
  useEffect(() => { daftarSalinan().then(setD, e => setGalat(e.message)); }, []);
  const pilih = v => coba(async () => { const n = await kembalikanSalinan(v.rev); await tutupDialog(); toast(n ? tr('{n} catatan dimunculkan lagi.', { n }) : tr('Tidak ada yang hilang sejak salinan itu.')); });
  return html`<${Dialog} judul=${tr('Salinan harian')}><p class="redup">${tr('Pilih salinan dari sebelum catatannya terhapus. Yang hilang muncul lagi, sedangkan yang lebih baru tidak diubah.')}</p>${galat ? html`<p class="keliru" role="alert">${galat}</p>` : !d ? html`<p role="status">${tr('Mengambil daftarnya\u2026')}</p>` : !d.length ? html`<p>${tr('Belum ada salinan.')}</p>` : html`<div>${d.map(v => html`<button type="button" class="baris" key=${v.rev} onClick=${() => pilih(v)}><span class="tengah"><b>${nmHariDekat(v.t)}</b><small>${tr('Pukul {jam}', { jam: jam(v.t) })}</small></span><${Ikon} n="kanan" u=${18} /></button>`)}</div>`}<//>`;
}
function GantiSandi() {
  const [a, setA] = useState(''), [b, setB] = useState(''), [galat, setGalat] = useState('');
  return html`<${Dialog} judul=${tr('Ganti kata sandi')}><p class="redup">${tr('Setelah diganti, perangkat lain akan meminta kata sandi yang baru.')}</p><${Isian} label=${tr('Kata sandi baru')}><input class="kolom" type="password" autocomplete="new-password" value=${a} onInput=${e => { setGalat(''); setA(e.target.value); }} /><//><${Isian} label=${tr('Ketik sekali lagi')}><input class="kolom" type="password" autocomplete="new-password" value=${b} onInput=${e => { setGalat(''); setB(e.target.value); }} /><//>${galat && html`<p class="keliru" role="alert">${galat}</p>`}
    <${Kerja} saat=${tr('Mengganti')} aksi=${async () => { if (a.trim() !== b.trim()) return setGalat(tr('Kedua kata sandinya belum sama.')); try { await gantiSandi(a); await tutupDialog(); toast(tr('Kata sandinya sudah diganti.')); } catch (e) { setGalat(e.message); } }}>${tr('Ganti kata sandi')}<//><//>`;
}
const Putus = () => html`<${Dialog} judul=${tr('Putuskan perangkat ini?')}><p>${tr('Catatan di perangkat ini tetap ada, tetapi tidak lagi disamakan dengan perangkat lain, dan harga pasarnya berhenti diperbarui.')}</p><${Kerja} aksi=${async () => { await tutupDialog(); await putuskan(); toast(tr('Perangkat ini sudah diputuskan.')); }}>${tr('Putuskan')}<//><//>`;

/* ---------- Cadangan dan impor ---------- */
export function HalCadangan() {
  const [teks, setTeks] = useState(''), [hasil, setHasil] = useState(null), [galat, setGalat] = useState(''), berkas = useRef(null), n = D.daftarTx().length;
  const unduh = async () => { unduhBerkas('dompet-harian-' + hariIni() + '.json', D.eksporCadangan(), 'application/json', tr('Cadangan diunduh.')); await D.simpanAlat('cadangan', Date.now()); ubah({ cadanganTerakhir: Date.now() }); };
  const baca = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const isi = await f.text(); if (/\.csv$/i.test(f.name) || !/^\s*\{/.test(isi)) { setTeks(isi); periksa(isi); return; } coba(async () => { const k = await D.pulihkanCadangan(isi); toast(k ? tr('{k} catatan dipulihkan.', { k }) : tr('Semua isi cadangan ini sudah ada di sini.')); }); };
  const periksa = isi => { setGalat(''); try { setHasil(rencanakanImpor(isi)); } catch (e) { setHasil(null); setGalat(e.message); } };
  const jumlah = h => h.jenis === 'rek' ? tr('{n} rekening', h) : h.jenis === 'inv' ? tr('{n} catatan beli dan jual', h) : tr('{n} catatan', h);
  return html`<${Hal} judul=${tr('Cadangan dan impor')}><section class="kotak"><h2>${tr('Cadangan')}</h2><p class="redup" style="margin-top:4px">${tr('Satu file berisi semua catatanmu. File ini tidak dikunci, jadi simpan di tempat yang aman.')}</p><div class="jajar" style="margin-top:14px"><button type="button" class="kedua" onClick=${() => coba(unduh)}>${tr('Unduh cadangan')}</button><button type="button" class="kedua" onClick=${() => berkas.current.click()}>${tr('Pulihkan dari file')}</button></div><input ref=${berkas} type="file" accept=".json,.csv,application/json,text/csv" hidden onChange=${baca} />
      ${n > 0 && html`<button type="button" class="tautan" onClick=${() => unduhBerkas(tr('catatan-{hariIni}.csv', { hariIni: hariIni() }), csvTx(D.daftarTx().slice().reverse()), 'text/csv;charset=utf-8', tr('{n} catatan diunduh.', { n }))}>${tr('Unduh semua catatan sebagai CSV')}</button>`}</section>
    <section class="kotak"><h2>${tr('Pindahkan dari Google Sheets')}</h2><p class="redup" style="margin-top:4px">${tr('Buka Sheets lamamu, pilih seluruh isi satu tab termasuk judulnya, salin, lalu tempel di sini. Mulai dari tab Rekening, lalu Transaksi, lalu Investasi. Mengulang impor yang sama tidak menggandakan catatan.')}</p>
      <div class="formulir" style="margin-top:14px"><${Isian} label=${tr('Isi tab yang disalin')}><textarea class="kolom" spellcheck="false" value=${teks} onInput=${e => { setTeks(e.target.value); setHasil(null); setGalat(''); }}></textarea><//>${galat && html`<p class="keliru" role="alert">${galat}</p>`}
        ${hasil ? html`<p role="status"><b>${jumlah(hasil)}</b> ${tr('siap dimasukkan.{pilih}{pilih2}{pilih3}', { pilih: hasil.rekBaru.length && hasil.jenis !== 'rek' ? ' ' + tr('Rekening baru: {rekBaru}.', { rekBaru: hasil.rekBaru.join(', ') }) : '', pilih2: hasil.katBaru.length ? ' ' + tr('Kategori baru: {katBaru}.', { katBaru: hasil.katBaru.join(', ') }) : '', pilih3: hasil.lewati ? ' ' + tr('{lewati} baris dilewati karena tidak terbaca.', { lewati: hasil.lewati }) : '' })}</p><${Kerja} saat=${tr('Memasukkan')} aksi=${() => coba(async () => { await simpanImpor(hasil); toast(tr('{x} dimasukkan.', { x: jumlah(hasil) })); setTeks(''); setHasil(null); })}>${tr('Masukkan')}<//>` : html`<button type="button" class="utama" disabled=${!teks.trim()} onClick=${() => periksa(teks)}>${tr('Periksa isinya')}</button>`}</div></section>
    <section class="kotak"><h2>${tr('Hapus semuanya')}</h2><p class="redup" style="margin-top:4px">${tr('Mengosongkan perangkat ini. {pilih}', { pilih: st.sinkron.sambung ? tr('Salinan di Google dan perangkat lain tidak ikut terhapus.') : tr('Datanya tidak bisa dikembalikan tanpa file cadangan.') })}</p><button type="button" class="kedua bahaya penuh" style="margin-top:14px" onClick=${() => bukaDialog(HapusSemua)}>${tr('Hapus data di perangkat ini')}</button></section><//>`;
}
function HapusSemua() {
  const [s, setS] = useState('');
  return html`<${Dialog} judul=${tr('Hapus data di perangkat ini?')}><p>${tr('{length} catatan, {length2} rekening, dan {length3} catatan investasi akan hilang dari sini.', { length: D.daftarTx().length, length2: D.daftarRek().length, length3: D.daftarInv().length })}</p><${Isian} label=${tr('Ketik HAPUS untuk melanjutkan')}><input class="kolom" autocomplete="off" value=${s} onInput=${e => setS(e.target.value)} /><//><button type="button" class="kedua bahaya" disabled=${s.trim().toUpperCase() !== tr('HAPUS')} onClick=${async () => { await tutupDialog(); await putuskan(); await D.kosongkan(); ubah({ pasar: {}, buka: null }); toast(tr('Data di perangkat ini sudah dihapus.')); pergi('/', true); }}>${tr('Hapus sekarang')}</button><//>`;
}

/* ---------- Biaya dan pajak ---------- */
const BIAYA = [['biayaBeli', nanti('Biaya beli saham Indonesia')], ['biayaJual', nanti('Biaya jual saham Indonesia')], ['biayaBeliAs', nanti('Biaya beli saham AS')], ['biayaJualAs', nanti('Biaya jual saham AS')], ['pajakDividen', nanti('Pajak dividen saham Indonesia')], ['pajakDividenAs', nanti('Pajak dividen saham AS')], ['pajakKupon', nanti('Pajak kupon obligasi')]];
export function HalBiaya() {
  const [f, setF] = useState(() => Object.fromEntries(BIAYA.map(([k]) => [k, des(D.atur()[k] * 100, 4)])));
  const simpan = () => coba(async () => { const v = Object.fromEntries(BIAYA.map(([k]) => [k, angka(f[k]) / 100])); if (Object.values(v).some(n => n > 1)) throw new Error(tr('Persentasenya tidak boleh lebih dari 100.')); await D.simpanBiaya(v); toast(tr('Biaya dan pajak disimpan.')); pergi('/lainnya', true); });
  return html`<${Hal} judul=${tr('Biaya dan pajak investasi')}><section class="kotak"><p class="redup">${tr('Angka awalnya umum dipakai sekuritas. Sesuaikan dengan brokermu.')}</p><div class="formulir" style="margin-top:14px">${BIAYA.map(([k, n]) => html`<label key=${k} class="baris-judul"><span>${n}</span><span style="display:flex;align-items:center;gap:8px"><input class="kolom" style="width:92px;text-align:right" inputmode="decimal" value=${f[k]} onInput=${e => setF(Object.assign({}, f, { [k]: e.target.value }))} />%</span></label>`)}</div></section><p class="kecil redup">${tr('Pajak dividen saham AS 15% berlaku kalau formulir W\u20118BEN sudah diisi di broker, 30% kalau belum. Kewajiban pajak di Indonesia tidak dihitung di sini.')}</p><${Kerja} aksi=${simpan}>${tr('Simpan')}<//><//>`;
}
