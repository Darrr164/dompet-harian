/** Mencatat: dengan papan angka, atau cukup mengetik "kopi 18rb gopay". */
import { html, useState, useMemo, useRef, useEffect } from '../pustaka/ui.js';
import * as D from '../data.js';
import { tebak } from '../tebak.js';
import { rp, fmt, terbilang, kini, hariIni, nmHariDekat, jam } from '../format.js';
import { st, ubah, pergi, kembali, bukaDialog, toast, coba, gambar } from '../inti.js';
import { Ikon, Lk, Pilih, Isian, InputUang } from '../ui.js';
import { daftarJ, TombolKat, PilihKategori, PilihRekening, KartuRek, sebelumSaldo, judulTx, opsiKat, tukarSama, warnaRek } from './umum.js';
import { tr, nanti, inggris } from '../bahasa.js';

const KOSONG = { teks: '', jenis: null, manual: {}, n: 0, k: null, r: null, ke: null, w: null };
/** Warnanya mengikuti uang kertas aslinya: ungu, hijau, biru, merah. */
const UANG = [[1e4, nanti('10rb'), 'var(--ubi)'], [2e4, nanti('20rb'), 'var(--pandan)'], [5e4, nanti('50rb'), 'var(--telang)'], [1e5, nanti('100rb'), 'var(--cenil)']];
const dariAwal = a => !a ? KOSONG : a.teks != null ? Object.assign({}, KOSONG, { teks: a.teks }) : Object.assign({}, KOSONG, { teks: a.c || '', jenis: a.j, n: a.n || 0, k: a.k || null, r: a.r || null, ke: a.ke || null, manual: { n: !!a.n, k: !!a.k, r: a.r !== undefined, ke: !!a.ke } });

/** Waktu yang disebut di kalimatnya. Perkiraan seperti "tadi pagi" tidak boleh melewati jam sekarang. */
const waktuDari = h => { if (!h.tgl && !h.jam) return null; const w = (h.tgl || hariIni()) + 'T' + (h.jam || kini().slice(11, 16)); return h.kira && w > kini().slice(0, 16) ? null : w; };
/**
 * Isian catat. Yang diketik dibaca menjadi nominal, kategori, dan rekening; yang dipilih sendiri selalu menang,
 * sampai kalimatnya menyebut hal yang baru.
 */
export function pakaiCatat() {
  const [f, setF] = useState(() => { const a = st.awalCatat; st.awalCatat = null; return dariAwal(a); }), baca = g => tebak(g.teks, { rek: D.daftarRek(), kat: D.daftarKat(), ingatan: D.ingatan(), hariIni: hariIni(), jenis: g.jenis, inggris: inggris() });
  const h = useMemo(() => baca(f), [f.teks, f.jenis, D.db.versi]), rek = D.daftarRek(), ada = id => !!id && rek.some(r => r.id === id), j = f.jenis || h.j, akhir = D.rekTerakhir(j), m = f.manual;
  let r = m.r ? (ada(f.r) ? f.r : null) : ada(h.r) ? h.r : akhir.r, ke = null;
  if (j === 't') {
    ke = m.ke && ada(f.ke) ? f.ke : ada(h.ke) ? h.ke : akhir.ke;
    if (!r || (r === ke && !m.r && !ada(h.r))) r = (rek.find(q => q.id !== ke && q.jenis !== 'utang') || rek.find(q => q.id !== ke) || {}).id || null;
    if (!ke || ke === r) ke = (rek.find(q => q.id !== r) || {}).id || null;
  }
  const milikJ = id => { const k = id && D.ambil(id); return !!k && k.j === j; };
  const v = { j, n: m.n ? f.n : h.n, k: j === 't' ? null : m.k && milikJ(f.k) ? f.k : h.k, r, ke, c: h.c, w: m.w ? f.w : waktuDari(h) };
  const set = (p, manual) => setF(g => Object.assign({}, g, p, { manual: Object.assign({}, g.manual, manual) }));
  return {
    f, v, rek, lengkap: v.n > 0 && (j === 't' ? !!(r && ke) : !!v.k), isi: f.teks || v.n,
    teks: teks => setF(g => { const a = baca(g), b = baca(Object.assign({}, g, { teks })), l = Object.assign({}, g.manual); if (b.n && b.n !== a.n) l.n = false; if (b.r && b.r !== a.r) l.r = false; if (b.ke && b.ke !== a.ke) l.ke = false; if ((b.tgl || b.jam) && (b.tgl !== a.tgl || b.jam !== a.jam)) l.w = false; return Object.assign({}, g, { teks, manual: l }); }),
    jenis: x => set({ jenis: x }, { k: false, r: x === 't' || j === 't' ? false : m.r, ke: false }),
    n: n => set({ n: Math.min(Math.max(n || 0, 0), 1e13) }, { n: true }), k: k => set({ k }, { k: true }), r: x => { const g = tukarSama({ r, ke }, { r: x }); set(g, { r: true, ke: j === 't' }); }, ke: x => { const g = tukarSama({ r, ke }, { ke: x }); set(g, { r: true, ke: true }); }, w: w => set({ w }, { w: !!w }),
    kosongkan: () => setF(KOSONG)
  };
}
/** Menyimpan isi formulir. Mengembalikan catatannya, atau melempar pesan yang bisa ditampilkan. */
async function simpanDari(c) {
  const { j, n, k, r, ke, c: ket, w } = c.v, x = await D.simpanTx({ j, n, k, r, ke, c: ket, t: w || kini() }), lewat = sebelumSaldo(x), nama = j === 't' ? tr('{namaRek} ke {namaRek2}', { namaRek: D.namaRek(r), namaRek2: D.namaRek(ke) }) : D.namaRek(r);
  toast(tr('{judulTx} {rp} dicatat{pilih}.{pilih2}', { judulTx: judulTx(x), rp: rp(n), pilih: !nama ? '' : j === 't' ? ', ' + nama : ' ' + (j === 'm' ? tr('ke') : tr('dari')) + ' ' + nama, pilih2: lewat ? ' ' + lewat : '' }), { label: tr('Urungkan'), fn: () => coba(() => D.buang(x.id)) });
  ubah({ loncat: j === 't' ? ke : r, loncatKeluar: j === 'k' }); setTimeout(() => ubah({ loncat: null }), 1200);
  return x;
}
const setelah = (r, v, masuk) => { if (!r) return ''; const n = rp(D.saldo().get(r.id) + (masuk ? 1 : -1) * v.n); return v.n ? tr('jadi {n}', { n }) : n; };
const teksWaktu = w => w ? nmHariDekat(w) + ', ' + jam(w) : tr('Sekarang');

/** Halaman catat di HP. Di laptop dipakai juga lewat alamat #/catat. */
export function Catat() {
  const c = pakaiCatat(), { v, rek } = c, [galat, setGalat] = useState(''), [ketik, setKetik] = useState(false), [ubahW, setUbahW] = useState(false), kotak = useRef(null), sentuh = matchMedia('(pointer: coarse)').matches;
  const simpan = async () => { try { await simpanDari(c); setGalat(''); if (document.activeElement) document.activeElement.blur(); kembali('/'); } catch (e) { setGalat(e.message); } };
  const tekan = d => { setGalat(''); c.n(d === 'hapus' ? Math.floor(v.n / 10) : Number(String(v.n || '') + d)); };
  useEffect(() => { if (!sentuh && kotak.current) kotak.current.focus(); }, []);
  useEffect(() => {
    const f = e => { if (st.dialog || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; if (/^\d$/.test(e.key)) tekan(e.key); else if (e.key === 'Backspace') tekan('hapus'); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') simpan(); else if (e.key === 'Escape') kembali('/'); };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  });
  const sering = D.katSering(v.j), tampil = sering.length <= 8 ? sering : sering.slice(0, 7), dipilih = v.k && !tampil.some(k => k.id === v.k) && D.ambil(v.k);
  if (dipilih) tampil[tampil.length - 1] = dipilih;
  const dari = D.ambil(v.r), ke = D.ambil(v.ke), jenis = daftarJ(rek.length > 1), teksN = fmt(v.n), awal = !v.n && !c.f.teks;
  return html`<main class=${'catat' + (ketik && sentuh ? ' mengetik' : '')} data-j=${v.j}>
    <div class="catat-kepala"><h1 class="sr">${tr('Catat')}</h1>
    <div class="catat-atas"><button type="button" class="ikon" aria-label=${tr('Tutup')} onClick=${() => kembali('/')}><${Ikon} n="tutup" t=${2} /></button><${Pilih} label=${tr('Jenis catatan')} daftar=${jenis} nilai=${v.j} ubah=${j => { setGalat(''); c.jenis(j); }} /></div>
    <form onSubmit=${e => { e.preventDefault(); if (c.lengkap) simpan(); else if (sentuh) kotak.current.blur(); else setGalat(!v.n ? tr('Nominalnya belum terbaca.') : tr('Pilih kategorinya dulu.')); }}><label><span class="sr">${tr('Ketik catatannya')}</span><input ref=${kotak} class="ketik" value=${c.f.teks} autocomplete="off" autocapitalize="off" enterkeyhint=${c.lengkap ? 'done' : 'next'} maxlength="300" placeholder=${{ k: tr('Ketik di sini, misalnya kopi 18rb'), m: tr('Misalnya uang saku 2jt'), t: tr('Misalnya 100rb bca ke gopay') }[v.j]} onInput=${e => { setGalat(''); c.teks(e.target.value); }} onFocus=${() => setKetik(true)} onBlur=${() => setTimeout(() => setKetik(false), 120)} /></label></form>
    <div class=${'nominal' + (teksN.length > 9 ? ' panjang' : '')}><span>Rp</span><output aria-live="polite">${teksN}</output></div>
    <p class="terbilang">${terbilang(v.n) || (awal ? tr('ketik angkanya atau ketuk uangnya') : '')}</p></div>
    <div class="catat-isi">
    ${v.j !== 't' && html`<div class="petak" role="group" aria-label=${tr('Kategori')}>${tampil.map(k => html`<${TombolKat} key=${k.id} k=${k} aktif=${k.id === v.k} pilih=${() => { setGalat(''); c.k(k.id); }} />`)}
      ${sering.length > 8 && html`<button type="button" onClick=${() => bukaDialog(PilihKategori, { j: v.j, nilai: v.k, pilih: c.k })}><${Lk} n="menu" w="awan" u=${25} /><b>${tr('Semua')}</b></button>`}</div>`}
    ${v.j === 't' ? html`<div class="dua-kartu"><${KartuRek} r=${dari} kiri=${tr('Dari {nama}', { nama: dari ? dari.nama : '' })} kanan=${setelah(dari, v, false)} aksi=${() => bukaDialog(PilihRekening, { judul: tr('Dari rekening'), pilih: c.r })} />
        <button type="button" class="ikon" aria-label=${tr('Tukar arah')} onClick=${() => c.r(v.ke)}><${Ikon} n="tukar" t=${2} /></button>
        <${KartuRek} r=${ke} kiri=${tr('Ke {nama}', { nama: ke ? ke.nama : '' })} kanan=${setelah(ke, v, true)} aksi=${() => bukaDialog(PilihRekening, { judul: tr('Ke rekening'), pilih: c.ke })} /></div>`
      : rek.length > 0 ? (dari ? html`<${KartuRek} r=${dari} label=${tr('Ganti rekening, sekarang {nama}', { nama: dari.nama })} kiri=${v.j === 'm' ? tr('Ke {nama}', { nama: dari.nama }) : tr('Dari {nama}', { nama: dari.nama })} kanan=${setelah(dari, v, v.j === 'm')} aksi=${() => bukaDialog(PilihRekening, { judul: v.j === 'm' ? tr('Masuk ke rekening') : tr('Dari rekening'), tanpa: true, pilih: c.r })} />`
        : html`<button type="button" class="kedua penuh" style="margin-top:14px" onClick=${() => bukaDialog(PilihRekening, { judul: tr('Pilih rekening'), tanpa: true, pilih: c.r })}>${tr('Tanpa rekening, ketuk untuk memilih')}</button>`) : null}
    <div class=${'waktu' + (v.w ? ' terisi' : '')}>${ubahW ? html`<label class="penuh"><span class="sr">${tr('Tanggal dan jam')}</span><input class="kolom" type="datetime-local" value=${v.w || kini().slice(0, 16)} onInput=${e => c.w(e.target.value)} /></label>` : html`<span>${teksWaktu(v.w)}</span>`}<button type="button" class="tautan" style="padding-left:14px" onClick=${() => { if (ubahW) c.w(null); setUbahW(!ubahW); }}>${ubahW ? tr('Sekarang') : tr('Ubah waktu')}</button></div>
    <div class="papan" role="group" aria-label=${tr('Papan angka')}>${['1', '2', '3', 0, '4', '5', '6', 1, '7', '8', '9', 2, '000', '0', 'hapus', 3].map(d => typeof d === 'number'
      ? html`<button type="button" key=${'u' + d} class="uang" style=${{ '--w': UANG[d][2] }} aria-label=${tr('Tambah {rp}', { rp: rp(UANG[d][0]) })} onClick=${() => { setGalat(''); c.n(v.n + UANG[d][0]); }}>${tr(UANG[d][1])}</button>`
      : d === 'hapus' ? html`<button type="button" key=${d} aria-label=${tr('Hapus satu angka')} onClick=${() => tekan(d)}><${Ikon} n="hapus" u=${26} /></button>` : html`<button type="button" key=${d} class=${d === '000' ? 'ribu' : ''} onClick=${() => tekan(d)}>${d}</button>`)}</div>
    ${galat && html`<p class="keliru" role="alert">${galat}</p>`}
    <button type="button" class="utama" onPointerDown=${e => { if (ketik) e.preventDefault(); }} onClick=${simpan}>${{ k: tr('Simpan pengeluaran'), m: tr('Simpan pemasukan'), t: tr('Simpan transfer') }[v.j]}</button>
  </div></main>`;
}

/** Baris catat cepat di laptop: satu kalimat, lalu Enter. Isiannya boleh juga diubah satu per satu. */
export function CatatCepat() {
  const c = pakaiCatat(), { v, rek } = c, [galat, setGalat] = useState(''), kotak = useRef(null);
  const simpan = async () => { try { await simpanDari(c); c.kosongkan(); setGalat(''); kotak.current.focus(); } catch (e) { setGalat(e.message); } };
  useEffect(() => { const f = e => { if (st.dialog || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.key === 'n' || e.key === '/') { e.preventDefault(); kotak.current.focus(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const opsi = (nilai, tanpa) => [rek.map(r => html`<option key=${r.id} value=${r.id}>${r.nama}</option>`), tanpa && html`<option value="">${tr('Tanpa rekening')}</option>`];
  return html`<section class="kotak" aria-label=${tr('Catat transaksi')}><form class="cepat" onSubmit=${e => { e.preventDefault(); simpan(); }}>
    <div class="cepat-baris"><label style="flex:1"><span class="sr">${tr('Ketik catatannya')}</span><input ref=${kotak} class="ketik" value=${c.f.teks} autocomplete="off" maxlength="300" placeholder=${tr('Ketik lalu Enter, misalnya kopi 18rb gopay')} onInput=${e => { setGalat(''); c.teks(e.target.value); }} /></label><button class="utama" type="submit">${tr('Simpan')}</button></div>
    <div class="cepat-isi">
      <${Isian} label=${tr('Jenis')}><select class="kolom" value=${v.j} onChange=${e => c.jenis(e.target.value)}>${daftarJ(rek.length > 1).map(([j, n]) => html`<option key=${j} value=${j}>${n}</option>`)}</select><//>
      <${Isian} label=${tr('Nominal')}><${InputUang} nilai=${v.n || null} ubah=${n => { setGalat(''); c.n(n || 0); }} /><//>
      ${v.j === 't' ? html`<${Isian} label=${tr('Dari')}><select class="kolom" value=${v.r || ''} onChange=${e => c.r(e.target.value)}>${opsi(v.r)}</select><//><${Isian} label=${tr('Ke')}><select class="kolom" value=${v.ke || ''} onChange=${e => c.ke(e.target.value)}>${opsi(v.ke)}</select><//>`
        : html`<${Isian} label=${tr('Kategori')}><select class="kolom" value=${v.k || ''} onChange=${e => { setGalat(''); c.k(e.target.value); }}>${opsiKat(v.j, v.k)}</select><//><${Isian} label=${tr('Rekening')}><select class="kolom" value=${v.r || ''} disabled=${!rek.length} onChange=${e => c.r(e.target.value || null)}>${opsi(v.r, true)}</select><//>`}
      <${Isian} label=${tr('Waktu')}><input class="kolom" type="datetime-local" value=${v.w || kini().slice(0, 16)} onInput=${e => c.w(e.target.value)} /><//>
    </div>
    ${galat && html`<p class="keliru" role="alert">${galat}</p>`}
  </form></section>`;
}
export { warnaRek, gambar, pergi };
