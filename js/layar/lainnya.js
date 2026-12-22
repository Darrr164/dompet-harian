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

const saatIni = ms => { const t = dinding(new Date(ms)); return (t.slice(0, 10) === hariIni() ? 'pukul ' : nmTgl(t) + ' ') + jam(t); };
export const teksSinkron = () => { const s = st.sinkron; return st.contoh ? 'Dimatikan di data contoh' : !s.sambung ? 'Belum disambungkan' : s.jalan ? 'Menyamakan\u2026' : s.perluSandi ? 'Kata sandinya berubah' : s.galat ? s.putus ? 'Menunggu internet' : 'Bermasalah' : s.terakhir ? 'Sama sejak ' + saatIni(s.terakhir) : 'Tersambung'; };
const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const Hal = ({ judul, children, balik = '/lainnya' }) => html`<main class="hal"><${Atas} judul=${judul} balik=${balik} /><div class="isi tengah-hal" style="padding-bottom:16px">${children}</div></main>`;

export function Lainnya() {
  const baris = (href, ik, nama, ket, w) => html`<a class="baris" href=${'#' + href}><${Lk} n=${ik} w=${w} /><span class="tengah"><b>${nama}</b><small>${ket}</small></span><${Ikon} n="kanan" u=${18} /></a>`, rek = D.daftarRek().length, ag = D.daftarKat('k').filter(k => k.a).length;
  return html`<main class="hal"><${Atas} judul="Lainnya" /><div class="isi tengah-hal"><section class="kotak">
      ${baris('/rekening', 'dompet', 'Rekening', rek ? rek + ' rekening, ' + rp(D.kas()) : 'Bank, e-wallet, dan uang tunai', 'mangga')}${baris('/kategori', 'struk', 'Kategori dan anggaran', ag ? ag + ' kategori punya anggaran' : 'Nama, lambang, dan batas per bulan', 'cenil')}${baris('/sinkron', 'sinkron', 'Sinkron dan harga pasar', teksSinkron(), 'telang')}${baris('/cadangan', 'unduh', 'Cadangan dan impor', 'Unduh, pulihkan, atau pindahkan dari Google Sheets', 'pandan')}${baris('/biaya', 'kalkulator', 'Biaya dan pajak investasi', 'Dipakai di rencana, dividen, dan kupon', 'ubi')}</section>
    <section class="kotak"><h2>Tampilan</h2><div style="margin:12px 0 4px"><${Pilih} label="Tampilan" daftar=${[['terang', 'Terang'], ['gelap', 'Gelap'], ['', 'Otomatis']]} nilai=${st.tema || ''} ubah=${pasangTema} /></div></section>
    <${Pasang} /><p class="kecil redup" style="text-align:center">Dompet Harian ${VERSI}. Catatanmu disimpan di perangkat ini.</p></div></main>`;
}
export function pasangTema(tema) { ubah({ tema }); if (tema) document.documentElement.dataset.tema = tema; else delete document.documentElement.dataset.tema; const gelap = tema ? tema === 'gelap' : matchMedia('(prefers-color-scheme: dark)').matches; document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', gelap ? '#101B33' : '#FFFFFF')); try { localStorage.setItem('tema', tema); } catch (e) { /* penyimpanan kecil ini boleh tidak ada */ } }
function Pasang() {
  if (terpasang() || st.contoh) return null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), hp = /android/i.test(navigator.userAgent);
  return html`<section class="kotak"><h2>Pasang di perangkat ini</h2><p class="redup" style="margin-top:4px">${st.pasangApp ? 'Aplikasinya terbuka di jendelanya sendiri dan tetap jalan tanpa internet.' : ios ? 'Di Safari, ketuk tombol Bagikan, lalu Tambahkan ke Layar Utama.' : hp ? 'Di Chrome, buka menu titik tiga, lalu pilih Instal aplikasi atau Tambahkan ke Layar utama.' : 'Di Chrome atau Edge, klik ikon pasang di ujung kanan kotak alamat. Kalau tidak ada, buka menunya dan pilih Instal.'}</p>${st.pasangApp && html`<button type="button" class="utama penuh" style="margin-top:14px" onClick=${async () => { const p = st.pasangApp; ubah({ pasangApp: null }); await p.prompt(); }}>Pasang</button>`}</section>`;
}

/* ---------- Kategori ---------- */
export function HalKategori() {
  const bagian = (j, judul) => html`<section class="kotak"><h2 style="margin-bottom:4px">${judul}</h2>
    ${D.daftarKat(j).map(k => html`<button type="button" class="baris" key=${k.id} onClick=${() => bukaDialog(UbahKategori, { k })}><${Lk} n=${k.ik} /><span class="tengah"><b>${k.nama}</b>${k.a > 0 && html`<small>Anggaran ${rp(k.a)} sebulan</small>`}</span><${Ikon} n="kanan" u=${18} /></button>`)}
    <button type="button" class="kedua penuh" style="margin-top:14px" onClick=${() => bukaDialog(UbahKategori, { k: { j, nama: '', ik: 'titik', a: 0 } })}>Tambah kategori</button></section>`;
  return html`<${Hal} judul="Kategori dan anggaran">${bagian('k', 'Pengeluaran')}${bagian('m', 'Pemasukan')}<//>`;
}
function UbahKategori({ k }) {
  const [f, setF] = useState({ nama: k.nama, ik: k.ik, a: k.a || null }), [galat, setGalat] = useState(''), set = p => { setGalat(''); setF(g => Object.assign({}, g, p)); };
  const jalankan = async fn => { try { await fn(); } catch (e) { setGalat(e.message); } };
  const simpan = () => jalankan(async () => {
    if (!f.nama.trim()) throw new Error('Isi nama kategorinya dulu.');
    const isi = Object.assign({}, k, f, { a: f.a || 0 }), semua = D.daftarKat();
    await D.simpanKategori(k.id ? semua.map(x => x.id === k.id ? isi : x) : semua.concat(isi)); await tutupDialog(); toast(k.id ? 'Perubahan disimpan.' : 'Kategori ' + f.nama.trim() + ' ditambahkan.');
  });
  const hapus = () => jalankan(async () => { await D.simpanKategori(D.daftarKat().filter(x => x.id !== k.id)); await tutupDialog(); toast('Kategori ' + k.nama + ' dihapus. Catatannya tetap ada.', { label: 'Urungkan', fn: () => coba(() => D.tulis(k)) }); });
  return html`<${Dialog} judul=${k.id ? 'Ubah kategori' : 'Tambah kategori'}><${Isian} label="Nama"><input class="kolom" data-fokus maxlength="40" value=${f.nama} onInput=${e => set({ nama: e.target.value })} /><//>
    ${k.j === 'k' && html`<${Isian} label="Anggaran per bulan (Rp)"><${InputUang} placeholder="Kosong berarti tidak dibatasi" nilai=${f.a} ubah=${a => set({ a })} /><//>`}
    <div class="isian"><span id="label-lambang">Lambang</span><div class="lambang" role="group" aria-labelledby="label-lambang">${IKON_KAT.map(n => html`<button type="button" key=${n} aria-label=${n} aria-pressed=${String(n === f.ik)} onClick=${() => set({ ik: n })}><${Lk} n=${n} /></button>`)}</div></div>
    ${galat && html`<p class="keliru" role="alert">${galat}</p>`}<${Kerja} aksi=${simpan}>${k.id ? 'Simpan perubahan' : 'Tambah'}<//>${k.id && html`<button type="button" class="kedua bahaya" onClick=${hapus}>Hapus kategori</button>`}<//>`;
}

/* ---------- Sinkron ---------- */
export function HalSinkron({ awal }) {
  const s = st.sinkron;
  if (st.contoh) return html`<${Hal} judul="Sinkron dan harga pasar"><section class="kotak"><p>Sinkron dimatikan di data contoh, supaya angka contoh ini tidak tercampur dengan catatanmu.</p></section><//>`;
  if (s.sambung && !awal) return html`<${Hal} judul="Sinkron dan harga pasar"><${Tersambung} /><//>`;
  return html`<${Hal} judul="Sinkron dan harga pasar"><${Sambung} awal=${awal} /><//>`;
}
function Sambung({ awal }) {
  const [alamat, setAlamat] = useState(awal || ''), [tahap, setTahap] = useState(null), [sandi, setSandi] = useState(''), [ulang, setUlang] = useState(''), [galat, setGalat] = useState(''), [lihat, setLihat] = useState(false);
  const cek = async () => { setGalat(''); try { const h = await sapa(alamat.trim()); setTahap(h.siap ? 'masuk' : 'baru'); } catch (e) { setGalat(e.message); } };
  useEffect(() => { if (awal) cek(); }, []);
  const jalan = async () => { setGalat(''); if (tahap === 'baru' && sandi.trim() !== ulang.trim()) return setGalat('Kedua kata sandinya belum sama.'); try { const r = await sambungkan(alamat.trim(), sandi); setSandi(''); setUlang(''); toast(r.baru ? 'Tersambung. Data di perangkat ini sudah disalin.' : 'Tersambung. Datanya sudah disamakan.'); pergi('/sinkron', true); muatPasar(true, true).then(muatDividen); } catch (e) { setGalat(e.message); } };
  const kotakSandi = (label, nilai, set, baru) => html`<${Isian} label=${label}><input class="kolom" type=${lihat ? 'text' : 'password'} autocomplete=${baru ? 'new-password' : 'current-password'} value=${nilai} onInput=${e => { setGalat(''); set(e.target.value); }} /><//>`;
  return html`<section class="kotak"><h2>Satu data di HP dan laptop</h2><p class="redup" style="margin-top:4px">Google Script milikmu menyimpan salinan yang sudah dikunci dan mengambilkan harga pasar. Tanpa ini pun aplikasinya tetap jalan, hanya datanya tinggal di satu perangkat.</p></section>
    <section class="kotak"><form class="formulir" onSubmit=${e => { e.preventDefault(); if (tahap) jalan(); else cek(); }}>
      <${Isian} label="Alamat Google Script"><input class="kolom" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://script.google.com/macros/s/.../exec" value=${alamat} onInput=${e => { setGalat(''); setTahap(null); setAlamat(e.target.value); }} /><//>
      ${tahap === 'baru' && html`<p>Buat satu kata sandi untuk mengunci salinannya. Tiga atau empat kata acak sudah kuat dan gampang diingat. <b>Simpan baik-baik</b>: tanpa kata sandi ini, salinannya tidak bisa dibuka siapa pun, termasuk Google.</p>${kotakSandi('Kata sandi baru', sandi, setSandi, true)}${kotakSandi('Ketik sekali lagi', ulang, setUlang, true)}`}
      ${tahap === 'masuk' && html`<p>Alamat ini sudah dipakai. Masukkan kata sandi yang kamu buat di perangkat pertama.</p>${kotakSandi('Kata sandi', sandi, setSandi)}`}
      ${tahap && html`<label class="centang"><input type="checkbox" checked=${lihat} onChange=${e => setLihat(e.target.checked)} /><span>Tampilkan kata sandinya</span></label>`}${galat && html`<p class="keliru" role="alert">${galat}</p>`}
      ${tahap ? html`<${Kerja} saat="Menyambungkan" aksi=${jalan}>${tahap === 'baru' ? 'Kunci dan sambungkan' : 'Sambungkan'}<//>` : html`<${Kerja} saat="Memeriksa" disabled=${!alamatSah(alamat.trim())} aksi=${cek}>Lanjut<//>`}</form></section>
    <section class="kotak"><h2>Dari perangkat lain</h2><p class="redup" style="margin-top:4px">Kalau sudah tersambung di HP atau laptop lain, buka halaman ini di sana, lalu pindai kode QR-nya. Alamatnya terisi sendiri.</p></section>`;
}
function Tersambung() {
  const s = st.sinkron, [buka, setBuka] = useState(false);
  return html`<section class="kotak"><div class="baris-judul"><h2>${teksSinkron()}</h2><span class=${s.galat && !s.putus ? 'turun' : 'naik'}><${Ikon} n=${s.galat ? 'info' : 'cek'} t=${2.2} /></span></div><p class="redup" style="margin-top:4px">${s.galat || 'Perubahan di sini dikirim beberapa detik setelah disimpan. Perubahan dari perangkat lain diambil saat aplikasi dibuka.'}</p>
      ${s.perluSandi ? html`<button type="button" class="utama penuh" style="margin-top:14px" onClick=${async () => { const a = s.alamat; await putuskan(); ubah({ alamatLama: a }); }}>Masukkan kata sandi baru</button>` : html`<${Kerja} class="kedua penuh" saat="Menyamakan" style="margin-top:14px" aksi=${() => sinkronkan()}>Samakan sekarang<//>`}</section>
    <section class="kotak"><h2>Sambungkan perangkat lain</h2><p class="redup" style="margin-top:4px">Pindai kode ini dengan kamera HP, atau buka tautannya di laptop. Setelah itu tinggal masukkan kata sandimu.</p>
      ${buka ? html`<${Qr} teks=${tautanPasangan()} /><button type="button" class="kedua penuh" onClick=${() => coba(async () => { await navigator.clipboard.writeText(tautanPasangan()); toast('Tautannya disalin.'); })}>Salin tautan</button>` : html`<button type="button" class="kedua penuh" style="margin-top:14px" onClick=${() => setBuka(true)}>Tampilkan kode QR</button>`}</section>
    <section class="kotak"><h2>Salinan harian</h2><p class="redup" style="margin-top:4px">Google Script menyimpan salinan tiap hari selama 30 hari. Berguna kalau ada catatan yang tidak sengaja terhapus.</p><button type="button" class="kedua penuh" style="margin-top:14px" onClick=${() => bukaDialog(SalinanLama)}>Lihat salinan</button></section>
    <section class="kotak"><h2>Keamanan</h2><p class="redup" style="margin-top:4px">Kunci datanya hanya ada di perangkat yang kamu sambungkan. Kalau ada perangkat yang hilang, ganti kata sandinya dari sini.</p><div class="jajar" style="margin-top:14px"><button type="button" class="kedua" onClick=${() => bukaDialog(GantiSandi)}>Ganti kata sandi</button><button type="button" class="kedua" onClick=${() => bukaDialog(Putus)}>Putuskan perangkat ini</button></div></section>`;
}
function Qr({ teks }) {
  const q = encode(teks, { ecc: 'M', border: 0 }); let d = '';
  for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.data[y][x]) d += 'M' + x + ' ' + y + 'h1v1h-1z';
  return html`<div class="qr"><svg viewBox="0 0 ${q.size} ${q.size}" shape-rendering="crispEdges" role="img" aria-label="Kode QR untuk menyambungkan perangkat lain"><path d=${d} fill="#000000" /></svg></div>`;
}
function SalinanLama() {
  const [d, setD] = useState(null), [galat, setGalat] = useState('');
  useEffect(() => { daftarSalinan().then(setD, e => setGalat(e.message)); }, []);
  const pilih = v => coba(async () => { const n = await kembalikanSalinan(v.rev); await tutupDialog(); toast(n ? n + ' catatan dimunculkan lagi.' : 'Tidak ada yang hilang sejak salinan itu.'); });
  return html`<${Dialog} judul="Salinan harian"><p class="redup">Pilih salinan dari sebelum catatannya terhapus. Yang hilang muncul lagi, sedangkan yang lebih baru tidak diubah.</p>${galat ? html`<p class="keliru" role="alert">${galat}</p>` : !d ? html`<p role="status">Mengambil daftarnya\u2026</p>` : !d.length ? html`<p>Belum ada salinan.</p>` : html`<div>${d.map(v => html`<button type="button" class="baris" key=${v.rev} onClick=${() => pilih(v)}><span class="tengah"><b>${nmHariDekat(v.t)}</b><small>Pukul ${jam(v.t)}</small></span><${Ikon} n="kanan" u=${18} /></button>`)}</div>`}<//>`;
}
function GantiSandi() {
  const [a, setA] = useState(''), [b, setB] = useState(''), [galat, setGalat] = useState('');
  return html`<${Dialog} judul="Ganti kata sandi"><p class="redup">Setelah diganti, perangkat lain akan meminta kata sandi yang baru.</p><${Isian} label="Kata sandi baru"><input class="kolom" type="password" autocomplete="new-password" value=${a} onInput=${e => { setGalat(''); setA(e.target.value); }} /><//><${Isian} label="Ketik sekali lagi"><input class="kolom" type="password" autocomplete="new-password" value=${b} onInput=${e => { setGalat(''); setB(e.target.value); }} /><//>${galat && html`<p class="keliru" role="alert">${galat}</p>`}
    <${Kerja} saat="Mengganti" aksi=${async () => { if (a.trim() !== b.trim()) return setGalat('Kedua kata sandinya belum sama.'); try { await gantiSandi(a); await tutupDialog(); toast('Kata sandinya sudah diganti.'); } catch (e) { setGalat(e.message); } }}>Ganti kata sandi<//><//>`;
}
const Putus = () => html`<${Dialog} judul="Putuskan perangkat ini?"><p>Catatan di perangkat ini tetap ada, tetapi tidak lagi disamakan dengan perangkat lain, dan harga pasarnya berhenti diperbarui.</p><${Kerja} aksi=${async () => { await tutupDialog(); await putuskan(); toast('Perangkat ini sudah diputuskan.'); }}>Putuskan<//><//>`;

/* ---------- Cadangan dan impor ---------- */
export function HalCadangan() {
  const [teks, setTeks] = useState(''), [hasil, setHasil] = useState(null), [galat, setGalat] = useState(''), berkas = useRef(null), n = D.daftarTx().length;
  const unduh = async () => { unduhBerkas('dompet-harian-' + hariIni() + '.json', D.eksporCadangan(), 'application/json', 'Cadangan diunduh.'); await D.simpanAlat('cadangan', Date.now()); ubah({ cadanganTerakhir: Date.now() }); };
  const baca = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const isi = await f.text(); if (/\.csv$/i.test(f.name) || !/^\s*\{/.test(isi)) { setTeks(isi); periksa(isi); return; } coba(async () => { const k = await D.pulihkanCadangan(isi); toast(k ? k + ' catatan dipulihkan.' : 'Semua isi cadangan ini sudah ada di sini.'); }); };
  const periksa = isi => { setGalat(''); try { setHasil(rencanakanImpor(isi)); } catch (e) { setHasil(null); setGalat(e.message); } };
  const NAMA = { tx: 'catatan', rek: 'rekening', inv: 'catatan beli dan jual' };
  return html`<${Hal} judul="Cadangan dan impor"><section class="kotak"><h2>Cadangan</h2><p class="redup" style="margin-top:4px">Satu file berisi semua catatanmu. File ini tidak dikunci, jadi simpan di tempat yang aman.</p><div class="jajar" style="margin-top:14px"><button type="button" class="kedua" onClick=${() => coba(unduh)}>Unduh cadangan</button><button type="button" class="kedua" onClick=${() => berkas.current.click()}>Pulihkan dari file</button></div><input ref=${berkas} type="file" accept=".json,.csv,application/json,text/csv" hidden onChange=${baca} />
      ${n > 0 && html`<button type="button" class="tautan" onClick=${() => unduhBerkas('catatan-' + hariIni() + '.csv', csvTx(D.daftarTx().slice().reverse()), 'text/csv;charset=utf-8', n + ' catatan diunduh.')}>Unduh semua catatan sebagai CSV</button>`}</section>
    <section class="kotak"><h2>Pindahkan dari Google Sheets</h2><p class="redup" style="margin-top:4px">Buka Sheets lamamu, pilih seluruh isi satu tab termasuk judulnya, salin, lalu tempel di sini. Mulai dari tab Rekening, lalu Transaksi, lalu Investasi. Mengulang impor yang sama tidak menggandakan catatan.</p>
      <div class="formulir" style="margin-top:14px"><${Isian} label="Isi tab yang disalin"><textarea class="kolom" spellcheck="false" value=${teks} onInput=${e => { setTeks(e.target.value); setHasil(null); setGalat(''); }}></textarea><//>${galat && html`<p class="keliru" role="alert">${galat}</p>`}
        ${hasil ? html`<p role="status"><b>${hasil.n} ${NAMA[hasil.jenis]}</b> siap dimasukkan.${hasil.rekBaru.length && hasil.jenis !== 'rek' ? ' Rekening baru: ' + hasil.rekBaru.join(', ') + '.' : ''}${hasil.katBaru.length ? ' Kategori baru: ' + hasil.katBaru.join(', ') + '.' : ''}${hasil.lewati ? ' ' + hasil.lewati + ' baris dilewati karena tidak terbaca.' : ''}</p><${Kerja} saat="Memasukkan" aksi=${() => coba(async () => { await simpanImpor(hasil); toast(hasil.n + ' ' + NAMA[hasil.jenis] + ' dimasukkan.'); setTeks(''); setHasil(null); })}>Masukkan<//>` : html`<button type="button" class="utama" disabled=${!teks.trim()} onClick=${() => periksa(teks)}>Periksa isinya</button>`}</div></section>
    <section class="kotak"><h2>Hapus semuanya</h2><p class="redup" style="margin-top:4px">Mengosongkan perangkat ini. ${st.sinkron.sambung ? 'Salinan di Google dan perangkat lain tidak ikut terhapus.' : 'Datanya tidak bisa dikembalikan tanpa file cadangan.'}</p><button type="button" class="kedua bahaya penuh" style="margin-top:14px" onClick=${() => bukaDialog(HapusSemua)}>Hapus data di perangkat ini</button></section><//>`;
}
function HapusSemua() {
  const [s, setS] = useState('');
  return html`<${Dialog} judul="Hapus data di perangkat ini?"><p>${D.daftarTx().length} catatan, ${D.daftarRek().length} rekening, dan ${D.daftarInv().length} catatan investasi akan hilang dari sini.</p><${Isian} label="Ketik HAPUS untuk melanjutkan"><input class="kolom" autocomplete="off" value=${s} onInput=${e => setS(e.target.value)} /><//><button type="button" class="kedua bahaya" disabled=${s.trim().toUpperCase() !== 'HAPUS'} onClick=${async () => { await tutupDialog(); await putuskan(); await D.kosongkan(); ubah({ pasar: {}, buka: null }); toast('Data di perangkat ini sudah dihapus.'); pergi('/', true); }}>Hapus sekarang</button><//>`;
}

/* ---------- Biaya dan pajak ---------- */
const BIAYA = [['biayaBeli', 'Biaya beli saham Indonesia'], ['biayaJual', 'Biaya jual saham Indonesia'], ['biayaBeliAs', 'Biaya beli saham AS'], ['biayaJualAs', 'Biaya jual saham AS'], ['pajakDividen', 'Pajak dividen saham Indonesia'], ['pajakDividenAs', 'Pajak dividen saham AS'], ['pajakKupon', 'Pajak kupon obligasi']];
export function HalBiaya() {
  const [f, setF] = useState(() => Object.fromEntries(BIAYA.map(([k]) => [k, des(D.atur()[k] * 100, 4)])));
  const simpan = () => coba(async () => { const v = Object.fromEntries(BIAYA.map(([k]) => [k, angka(f[k]) / 100])); if (Object.values(v).some(n => n > 1)) throw new Error('Persentasenya tidak boleh lebih dari 100.'); await D.simpanBiaya(v); toast('Biaya dan pajak disimpan.'); pergi('/lainnya', true); });
  return html`<${Hal} judul="Biaya dan pajak investasi"><section class="kotak"><p class="redup">Angka awalnya umum dipakai sekuritas. Sesuaikan dengan brokermu.</p><div class="formulir" style="margin-top:14px">${BIAYA.map(([k, n]) => html`<label key=${k} class="baris-judul"><span>${n}</span><span style="display:flex;align-items:center;gap:8px"><input class="kolom" style="width:92px;text-align:right" inputmode="decimal" value=${f[k]} onInput=${e => setF(Object.assign({}, f, { [k]: e.target.value }))} />%</span></label>`)}</div></section><p class="kecil redup">Pajak dividen saham AS 15% berlaku kalau formulir W‑8BEN sudah diisi di broker, 30% kalau belum. Kewajiban pajak di Indonesia tidak dihitung di sini.</p><${Kerja} aksi=${simpan}>Simpan<//><//>`;
}
