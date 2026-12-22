/** Komponen yang dipakai di banyak halaman. */
import { html, useState, useEffect, useLayoutEffect, useRef } from './pustaka/ui.js';
import { st, tutupDialog, tutupToast, kembali } from './inti.js';
import { satuanRingkas, fmt, angka, des, MINUS, ringkas, rp, selisihHari } from './format.js';
import { tr } from './bahasa.js';

export const IKON = {
  makan: 'M7 3v6.5a2.5 2.500 0 0 0 5 0V3M9.500 3v18M17.500 21V3c-2.200 1.200-3.200 4-3.200 7.500h3.200', bus: 'M5 5.500h14v11.500H5zM5 11.500h14M7.500 17v3M16.500 17v3M8 14.300h.01M16 14.300h.01', tas: 'M6 8h12l1 12.500H5zM9 10.500V7a3 3 0 0 1 6 0v3.500',
  buku: 'M4 5.200c3-1 5.600-.5 8 1.100 2.400-1.600 5-2.100 8-1.100v13.300c-3-1-5.600-.5-8 1.100-2.400-1.600-5-2.100-8-1.100zM12 6.300v13.300', tiket: 'M4 7h16v3.200a2 2 0 0 0 0 3.600V17H4v-3.200a2 2 0 0 0 0-3.600zM14 7v2M14 11v2M14 15v2', struk: 'M6 3.500h12v17l-2.400-1.500-1.800 1.500L12 19l-1.800 1.500L8.400 19 6 20.500zM9 8.500h6M9 12.500h6',
  rumah: 'M4 11.200 12 4l8 7.200V20h-5.500v-5h-5v5H4z', hati: 'M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.300a4.300 4.300 0 0 1 7.500 2.500C19.500 15.400 12 20 12 20z', hadiah: 'M4.500 11h15v9.500h-15zM3.500 7.500h17V11h-17zM12 7.500v13M12 7.500c-1.500-4-6.500-4-5.500-1 .4 1 3 1 5.500 1zM12 7.500c1.500-4 6.500-4 5.500-1-.4 1-3 1-5.500 1z',
  tren: 'M3.500 17 9.500 11l4 4 7-8M15.500 7h5v5', titik: 'M5.200 12a.9.9 0 1 0 1.800 0 .9.9 0 1 0-1.800 0M11.100 12a.9.9 0 1 0 1.800 0 .9.9 0 1 0-1.800 0M17 12a.9.9 0 1 0 1.800 0 .9.9 0 1 0-1.800 0', koper: 'M4 8h16v11.500H4zM9 8V5h6v3M4 13h16', dompet: 'M4 8h13.500a2.500 2.500 0 0 1 2.500 2.500V19H6a2 2 0 0 1-2-2zM4 8l11-4v4M16 13.500h.01', pena: 'M4 20l1-4.500L15.500 5 19 8.500 8.500 19zM13.500 7l3.500 3.500',
  hewan: 'M12 12.500c-3 0-5 2.500-5 4.700 0 1.600 1.300 2.300 2.600 2.300 1 0 1.600-.5 2.400-.5s1.400.5 2.400.5c1.300 0 2.600-.7 2.600-2.300 0-2.200-2-4.700-5-4.700zM5.500 10.500v1M9 5.500v2M15 5.500v2M18.500 10.500v1', bola: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 8l3.800 2.800-1.400 4.400H9.600l-1.400-4.400zM12 3.500V8M20 10l-4.200.8M17 18.500l-2.600-3.300M7 18.500l2.600-3.300M4 10l4.200.8', daun: 'M5 19c0-9 5-14 14.500-14 0 9.500-5 14.500-12 14.500M5 19.500c2-5 5-8 9-10',
  tukar: 'M5 9h13l-3.500-3.500M19 15H6l3.500 3.500', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', tutup: 'M6 6l12 12M18 6 6 18', kiri: 'M15 5l-7 7 7 7', kanan: 'M9 5l7 7-7 7', atas: 'M5 15l7-7 7 7', bawah: 'M5 9l7 7 7-7', bars: 'M5 20v-7M12 20V5M19 20v-10', menu: 'M4 6.500h16M4 12h16M4 17.500h16', atur: 'M4 7h9M18 7h2M4 17h2M11 17h9M13.100 7a2.400 2.400 0 1 0 4.800 0 2.400 2.400 0 1 0-4.800 0M6.100 17a2.400 2.400 0 1 0 4.800 0 2.400 2.400 0 1 0-4.800 0',
  segar: 'M19.500 11.500a7.500 7.500 0 0 0-13.200-4.300L4.500 9.300M4.500 4.800v4.500H9M4.500 12.500a7.500 7.500 0 0 0 13.200 4.300l1.800-2.100M19.500 19.200v-4.500H15', cari: 'M4.500 11a6.500 6.500 0 1 0 13 0 6.500 6.500 0 1 0-13 0M16 16l4 4', hapus: 'M9 5.500h11v13H9L3.500 12zM12 9.500l5 5M17 9.500l-5 5', sampah: 'M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5',
  unduh: 'M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4.500 20h15', unggah: 'M12 15.500v-11M7.500 9 12 4.500 16.500 9M4.500 20h15', sinkron: 'M7 18.500a4 4 0 0 1-.6-7.900 5.600 5.600 0 0 1 10.900-1.100 4.500 4.500 0 0 1-.8 9zM12 11.500v5M9.800 14.500l2.200 2.200 2.200-2.200', sasaran: 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M8.500 12a3.500 3.500 0 1 0 7 0 3.500 3.500 0 1 0-7 0M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3', kunci: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2', bulan: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z',
  info: 'M3.500 12a8.500 8.500 0 1 0 17 0 8.500 8.500 0 1 0-17 0M12 11v5M12 8h.01', kalkulator: 'M6 3.500h12v17H6zM9 7.500h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01', bintang: 'M12 4l2.400 5 5.500.7-4 3.800 1 5.500-4.900-2.700L7.100 19l1-5.500-4-3.800 5.500-.7z', pai: 'M12 3.500a8.500 8.500 0 1 0 8.500 8.500H12zM15.500 3.900a8.500 8.500 0 0 1 4.600 4.600h-4.600z', hp: 'M7.500 3h9v18h-9zM11 18h2', cek: 'M5 12.500l4.500 4.500L19 7.500', garis: 'M4 5v14.500h16M7.500 15l3.500-4 3 2.500 4.500-6', geser: 'M5 8h14M5 16h14M9 5.500v5M15 13.500v5'
};
export const IKON_KAT = ['makan', 'bus', 'tas', 'buku', 'tiket', 'struk', 'rumah', 'hati', 'hadiah', 'tren', 'koper', 'dompet', 'pena', 'hewan', 'bola', 'daun', 'titik'];
export const Ikon = ({ n, u = 24, t = 1.8, isi }) => html`<svg aria-hidden="true" width=${u} height=${u} viewBox="0 0 24 24" fill=${isi ? 'currentColor' : 'none'} stroke="currentColor" stroke-width=${t} stroke-linecap="round" stroke-linejoin="round"><path d=${IKON[n] || IKON.titik} /></svg>`;

/** Warna tiap lambang. Satu kategori selalu memakai warna yang sama di daftar, pilihan, dan grafik. */
const WARNA_IKON = { makan: 'jeruk', bus: 'telang', tas: 'cenil', buku: 'ubi', tiket: 'mangga', struk: 'toska', rumah: 'pandan', hati: 'semangka', hadiah: 'lemon', tren: 'daun', koper: 'pandan', dompet: 'mangga', pena: 'ubi', hewan: 'jeruk', bola: 'toska', daun: 'daun', tukar: 'telang' };
export const warnaIkon = n => 'var(--' + (WARNA_IKON[n] || 'awan') + ')';
/** Lambang di atas bulatan berwarna. */
export const Lk = ({ n, w, u = 22 }) => html`<span class="lk" style=${{ '--c': w ? 'var(--' + w + ')' : warnaIkon(n) }}><${Ikon} n=${n} u=${u} t=${1.9} /></span>`;

export function pakaiLebar(awal = 358) {
  const ref = useRef(null), [w, setW] = useState(awal);
  useLayoutEffect(() => { const e = ref.current; if (!e) return; const ukur = () => { if (e.clientWidth) setW(e.clientWidth); }; ukur(); const r = new ResizeObserver(ukur); r.observe(e); return () => r.disconnect(); }, []);
  return [ref, w];
}

/* ---------- Dompet: kartu di dalam kantong ---------- */
const LANGKAH = 48, TINGGI_KANTONG = 162;
/** Bentuk kantong dengan lekukan di tengah dan jahitan di dalamnya, digambar menurut lebarnya. */
function Kantong({ w }) {
  const h = TINGGI_KANTONG, c = w / 2;
  const luar = `M0 12C0 5 5 0 12 0H${c - 57}C${c - 43} 0 ${c - 41} 24 ${c} 24C${c + 41} 24 ${c + 43} 0 ${c + 57} 0H${w - 12}C${w - 5} 0 ${w} 5 ${w} 12V${h - 30}C${w} ${h - 13} ${w - 13} ${h} ${w - 30} ${h}H30C13 ${h} 0 ${h - 13} 0 ${h - 30}Z`;
  const jahit = `M9 15C9 11 11 9 15 9H${c - 61}C${c - 48} 9 ${c - 45} 33 ${c} 33C${c + 45} 33 ${c + 48} 9 ${c + 61} 9H${w - 15}C${w - 11} 9 ${w - 9} 11 ${w - 9} 15V${h - 32}C${w - 9} ${h - 18} ${w - 18} ${h - 9} ${w - 32} ${h - 9}H32C18 ${h - 9} 9 ${h - 18} 9 ${h - 32}Z`;
  return html`<svg class="bentuk" aria-hidden="true" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d=${luar} style="fill:var(--mangga)" /><path d=${jahit} fill="none" style="stroke:var(--benang)" stroke-width="2.4" stroke-dasharray="8 7" stroke-linecap="round" /></svg>`;
}
/**
 * kartu: [{ id, nama, kecil, nilai, warna, isi, tinggi }]. "isi" adalah baris di dalam kartu yang sedang terbuka.
 * angkat: id kartu yang ditarik sedikit ke atas. kosong: tulisan untuk dompet yang belum berisi.
 */
export function Dompet({ kartu, label, buka, angkat, loncat, keluar, pilih, kosong, judul, saldo, bawah, aksi }) {
  const [ref, w] = pakaiLebar();
  let y = 0;
  const letak = kartu.map(k => { const t = y, isi = buka === k.id ? k.tinggi || 0 : 0; y += LANGKAH + isi; return { k, t, isi }; }), tinggiKartu = kartu.length ? y : 96;
  return html`<section class="dompet" ref=${ref} aria-label=${label} style=${{ height: tinggiKartu + TINGGI_KANTONG + 'px' }}>
    ${!kartu.length && html`<button class="dompet-kosong" style=${{ top: 0 }} onClick=${kosong.aksi}><${Ikon} n="plus" u=${22} t=${2.2} />${kosong.teks}</button>`}
    ${letak.map(({ k, t, isi }) => html`<div key=${k.id} class=${'kartu' + (loncat === k.id ? ' loncat' : '')} style=${{ top: t + 'px', height: LANGKAH + isi + 74 + 'px', '--w': k.warna, transform: angkat === k.id ? 'translateY(-10px)' : null }}>
      <button class="kartu-kepala" onClick=${() => pilih(k.id)} aria-pressed=${k.isi === undefined ? String(angkat === k.id) : null} aria-expanded=${k.isi === undefined ? null : String(buka === k.id)}><span class="nm">${k.nama}${k.kecil && html`<small>${k.kecil}</small>`}</span><span class="nl">${k.nilai}</span></button>
      ${buka === k.id && k.isi}
    </div>`)}
    ${loncat && letak.filter(({ k }) => k.id === loncat).map(({ t }) => html`<i key="koin" class=${'koin' + (keluar ? ' keluar' : '')} style=${{ top: t + 9 + 'px' }}></i>`)}
    <div class="kantong"><${Kantong} w=${w} /><div class="kantong-isi"><div><span class="lb">${judul}</span><strong>${saldo}</strong>${bawah && html`<span class="bw">${bawah}</span>`}</div>${aksi}</div></div>
  </section>`;
}

/* ---------- Isian ---------- */
export const Pilih = ({ label, daftar, nilai, ubah }) => html`<div class=${daftar.length > 5 ? 'pilih banyak' : 'pilih'} role="group" aria-label=${label}>${daftar.map(d => { const [v, t] = Array.isArray(d) ? d : [d, d]; return html`<button type="button" key=${v} aria-pressed=${String(v === nilai)} onClick=${() => ubah(v)}>${t}</button>`; })}</div>`;
export const Isian = ({ label, children, ...at }) => html`<label class="isian" ...${at}><span>${label}</span>${children}</label>`;
/** Isian rupiah dengan titik ribuan. minus: nilainya boleh negatif, misalnya utang kartu kredit. */
export function InputUang({ nilai, ubah, minus, ...at }) {
  const teks = nilai == null ? '' : (nilai < 0 ? MINUS : '') + fmt(Math.abs(nilai));
  const [sela, setSela] = useState(null); // tanda minus yang baru diketik, sebelum angkanya ada
  const baca = e => {
    const v = e.target.value, n = Math.min(angka(v.replace(/\D/g, '')), 1e13), neg = minus && /^\s*[-\u2212]/.test(v);
    if (!/\d/.test(v)) { setSela(neg ? MINUS : null); ubah(null); if (!neg) e.target.value = ''; } else { setSela(null); ubah(neg ? -n : n); e.target.value = (neg ? MINUS : '') + fmt(n); }
  };
  return html`<input class="kolom" inputmode=${minus ? 'text' : 'numeric'} autocomplete="off" placeholder="0" ...${at} value=${sela || teks} onInput=${baca} />`;
}
/** Tombol yang dikunci selama pekerjaannya berjalan. */
export function Kerja({ aksi, saat, class: kelas = 'utama', children, ...at }) {
  const [sibuk, setSibuk] = useState(false), hidup = useRef(true);
  useEffect(() => () => { hidup.current = false; }, []);
  return html`<button type="button" class=${kelas} ...${at} disabled=${sibuk || at.disabled} onClick=${async () => { setSibuk(true); try { await aksi(); } finally { if (hidup.current) setSibuk(false); } }}>${sibuk && saat ? saat : children}</button>`;
}

/* ---------- Kerangka halaman ---------- */
export const Atas = ({ judul, balik, children }) => html`<header class="atas">${balik && html`<button class="ikon kembali" aria-label=${tr('Kembali')} onClick=${() => kembali(balik)}><${Ikon} n="kiri" t=${2} /></button>`}<h1>${judul}</h1>${children}</header>`;

let pemicu = null; // tombol yang membuka dialog, supaya fokusnya kembali ke sana setelah ditutup
export function WadahDialog() {
  const ref = useRef(null), d = st.dialog;
  useLayoutEffect(() => {
    const e = ref.current;
    if (!d) { if (pemicu && pemicu.isConnected) pemicu.focus({ preventScroll: true }); pemicu = null; return; }
    if (!e.open) { pemicu = document.activeElement; e.showModal(); }
    e.scrollTop = 0;
    // Di HP papan ketik jangan muncul sendiri. Di laptop isian pertama langsung siap diketik.
    (!matchMedia('(pointer: coarse)').matches && e.querySelector('[data-fokus]') || e).focus({ preventScroll: true });
  }, [d && d.kunci]);
  if (!d) return null;
  return html`<dialog class="dlg" tabindex="-1" ref=${ref} aria-labelledby="dlg-judul" onCancel=${e => { e.preventDefault(); tutupDialog(); }} onClick=${e => { if (e.target === ref.current) tutupDialog(); }}><${d.Isi} key=${d.kunci} ...${d.props} /></dialog>`;
}
export const Dialog = ({ judul, children }) => html`<div class="dlg-isi"><header><h2 id="dlg-judul">${judul}</h2><button type="button" class="ikon" aria-label=${tr('Tutup')} onClick=${() => tutupDialog()}><${Ikon} n="tutup" t=${2} /></button></header>${children}</div>`;
export const Toast = () => html`<div aria-live="polite">${st.toast && html`<div class="toast"><span>${st.toast.teks}</span>${st.toast.aksi && html`<button type="button" onClick=${() => { const f = st.toast.aksi.fn; tutupToast(); f(); }}>${st.toast.aksi.label}</button>`}</div>`}</div>`;
export const Potong = ({ isi }) => isi.map(p => typeof p === 'string' ? p : html`<b>${p.b}</b>`);

/* ---------- Grafik ---------- */
function skala(maks) {
  if (maks <= 0) return [0, 1];
  const p = Math.pow(10, Math.floor(Math.log10(maks))), langkah = [.25, .5, 1, 2, 5].map(x => x * p).find(x => maks / x <= 4) || 5 * p, t = [];
  for (let i = 0; i < maks + langkah * .999; i += langkah) t.push(i);
  return t;
}
/** Kolom per bulan atau per tahun. seri: [{ nama, warna, nilai: [] }]. Nilai negatif boleh kalau hanya satu seri. */
export function Kolom({ label, seri, tinggi = 190, format = ringkas, lengkap = rp, nama, atasnya, pilih }) {
  const [ref, W] = pakaiLebar(320), [aktif, setAktif] = useState(null), semua = seri.flatMap(s => s.nilai);
  const atas = skala(Math.max(0, ...semua)), bawah = Math.min(0, ...semua) < 0 ? skala(-Math.min(...semua)).slice(1).map(x => -x) : [];
  const y1 = atas[atas.length - 1], y0 = bawah.length ? bawah[bawah.length - 1] : 0, sumbu = atasnya ? 0 : 46, T = 18, B = atasnya && bawah.length ? 38 : 22, H = tinggi;
  const y = v => T + (y1 - v) / (y1 - y0) * (H - T - B), band = (W - sumbu) / label.length, lebar = Math.min(24, (band * .72 - 2 * (seri.length - 1)) / seri.length), tiap = Math.ceil(label.length / Math.floor((W - sumbu) / 34));
  const batang = (v, x, s) => { const t = Math.abs(y(v) - y(0)), r = Math.min(4, t, lebar / 2), a = v > 0 ? -1 : 1; return t < .5 ? null : html`<path d=${'M' + x + ',' + y(0) + 'v' + a * (t - r) + 'q0,' + a * r + ',' + r + ',' + a * r + 'h' + (lebar - 2 * r) + 'q' + r + ',0,' + r + ',' + -a * r + 'v' + -a * (t - r) + 'z'} style=${{ fill: v < 0 && s.negatif || s.warna }} />`; };
  const ket = i => label[i].panjang + ': ' + seri.map(q => (seri.length > 1 ? q.nama + ' ' : '') + lengkap(q.nilai[i] || 0)).join(', ');
  return html`<figure class="grafik" ref=${ref}><svg height=${H} viewBox="0 0 ${W} ${H}" role="group" aria-label=${nama}>
    ${!atasnya && [...bawah, ...atas].map(v => html`<g key=${v}><line x1=${sumbu} x2=${W} y1=${y(v)} y2=${y(v)} style="stroke:var(--garis)" /><text x=${sumbu - 8} y=${y(v) + 4} text-anchor="end">${format(v)}</text></g>`)}
    <line x1=${sumbu} x2=${W} y1=${y(0)} y2=${y(0)} style="stroke:var(--garis2)" />
    ${label.map((l, i) => { const x0 = sumbu + band * i, isi = lebar * seri.length + 2 * (seri.length - 1); return html`<g key=${l.panjang}>
      <rect class="sasaran" x=${x0} y="0" width=${band} height=${H} rx="6" tabindex="0" role=${pilih ? 'button' : 'img'} aria-label=${ket(i)} onPointerEnter=${() => setAktif(i)} onPointerLeave=${() => setAktif(null)} onFocus=${() => setAktif(i)} onBlur=${() => setAktif(null)} onClick=${() => pilih ? pilih(i) : setAktif(i)} onKeyDown=${e => { if (pilih && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pilih(i); } }} />
      <g style="pointer-events:none">${seri.map((s, j) => { const v = s.nilai[i] || 0, x = x0 + (band - isi) / 2 + j * (lebar + 2); return html`<g key=${j}>${batang(v, x, s)}${atasnya && v ? html`<text x=${x + lebar / 2} y=${v > 0 ? y(v) - 5 : y(v) + 14} text-anchor="middle">${format(v)}</text>` : null}</g>`; })}
      ${i % tiap === (label.length - 1) % tiap && html`<text x=${x0 + band / 2} y=${H - 4} text-anchor="middle">${l.pendek}</text>`}</g></g>`; })}
  </svg><figcaption class="kecil redup" style="min-height:20px">${aktif != null && label[aktif] ? ket(aktif) : ''}</figcaption></figure>`;
}
/** Angka sumbu yang bulat, dengan desimal secukupnya supaya tiap garis bantu punya tulisan berbeda. */
function sumbuBulat(lo, hi) {
  const kasar = (hi - lo) / 4, p = 10 ** Math.floor(Math.log10(kasar)), langkah = [1, 2, 2.5, 5, 10].find(m => m * p >= kasar) * p, satuan = satuanRingkas().find(s => Math.max(Math.abs(lo), Math.abs(hi)) >= s[0]) || [1, ''];
  const n = [], koma = Math.min(3, Math.max(0, Math.ceil(-Math.log10(langkah / satuan[0]) - 1e-9 + (langkah / p === 2.5 ? 1 : 0)))); // 2,5 butuh satu angka lagi di belakang koma
  for (let v = Math.ceil(lo / langkah) * langkah; v <= hi; v += langkah) n.push({ v, teks: des(v / satuan[0], koma) + satuan[1] });
  return n;
}
/** Garis nilai dari waktu ke waktu. data: [{ t: tanggal, ... }], garis: [{ kunci, warna, nama }]. Jarak mendatarnya mengikuti tanggal. */
export function Garis({ data, garis, tinggi = 180, nama, label }) {
  const [ref, W] = pakaiLebar(320), [aktif, setAktif] = useState(null), H = tinggi, L = 50;
  const semua = data.flatMap(d => garis.map(g => d[g.kunci])), a = Math.min(...semua), b = Math.max(...semua), jarak = (b - a) * .12 || Math.abs(b) * .05 || 1, lo = a - jarak, hi = b + jarak;
  const rentang = selisihHari(data[0].t, data[data.length - 1].t) || 1, letak = data.map(d => L + 6 + selisihHari(data[0].t, d.t) / rentang * (W - L - 14)), X = i => letak[i], Y = n => 12 + (hi - n) / (hi - lo) * (H - 38), jejak = k => data.map((x, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(x[k]).toFixed(1)).join('');
  const dekat = e => { const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; setAktif(letak.reduce((m, p, i) => Math.abs(p - x) < Math.abs(letak[m] - x) ? i : m, 0)); };
  const d = data[aktif == null ? data.length - 1 : aktif];
  return html`<figure class="grafik" ref=${ref}><svg height=${H} viewBox="0 0 ${W} ${H}" role="img" aria-label=${nama} onPointerMove=${dekat} onPointerDown=${dekat} onPointerLeave=${() => setAktif(null)}>
    ${sumbuBulat(lo, hi).map(({ v, teks }) => html`<g key=${v}><line x1=${L} x2=${W} y1=${Y(v)} y2=${Y(v)} style="stroke:var(--garis)" /><text x=${L - 8} y=${Y(v) + 4} text-anchor="end">${teks}</text></g>`)}
    ${garis.map(g => html`<path key=${g.kunci} d=${jejak(g.kunci)} fill="none" stroke-width="2.2" stroke-linejoin="round" style=${{ stroke: g.warna }} />`)}
    ${garis.map(g => html`<circle key=${g.kunci} cx=${X(data.indexOf(d))} cy=${Y(d[g.kunci])} r="4" stroke-width="2" style=${{ fill: g.warna, stroke: 'var(--lembar)' }} />`)}
    <text x=${L} y=${H - 4}>${label(data[0].t)}</text><text x=${W} y=${H - 4} text-anchor="end">${label(data[data.length - 1].t)}</text>
  </svg><figcaption class="kecil redup">${label(d.t)}: ${garis.map(g => g.nama + ' ' + rp(d[g.kunci])).join(', ')}</figcaption></figure>`;
}
