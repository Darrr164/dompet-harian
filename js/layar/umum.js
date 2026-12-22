/** Baris catatan, pemilih kategori dan rekening, serta dialog ubah catatan. */
import { html, useState } from '../pustaka/ui.js';
import * as D from '../data.js';
import { rangkum, ikutSaldo } from '../hitung.js';
import { rp, nmHariDekat, jam, terbilang, tglPendek, hariIni } from '../format.js';
import { st, ubah, pergi, tutupDialog, bukaDialog, toast, coba } from '../inti.js';
import { Lk, Dialog, Pilih, Isian, InputUang, Kerja } from '../ui.js';
import { tr, nanti } from '../bahasa.js';

const NAMA_J = [['k', nanti('Keluar#jenis')], ['m', nanti('Masuk')], ['t', nanti('Transfer')]];
/** Jenis catatan beserta namanya, untuk pilihan. */
export const daftarJ = transfer => NAMA_J.slice(0, transfer ? 3 : 2).map(([j, n]) => [j, tr(n)]);
export const warnaRek = r => D.WARNA_REK[r && r.w] || D.WARNA_REK.awan;
export const judulTx = x => x.c || (x.j === 't' ? tr('Transfer') : D.namaKat(x.k));
const ikonTx = x => x.j === 't' ? 'tukar' : (D.ambil(x.k) || {}).ik || 'titik';
/** Tanda jumlah. Kalau dilihat dari satu rekening, transfer masuk ke rekening itu bertanda tambah. */
export function jumlahTx(x, dari) { const masuk = x.j === 'm' || (x.j === 't' && dari && x.ke === dari), keluar = x.j === 'k' || (x.j === 't' && dari && x.r === dari); return { teks: (masuk ? '+' : keluar ? '\u2212' : '') + rp(x.n), masuk }; }
export const jalurRek = x => x.j === 't' ? tr('{namaRek} ke {namaRek2}', { namaRek: D.namaRek(x.r), namaRek2: D.namaRek(x.ke) }) : D.namaRek(x.r);

/** Nama rekening di atas warna kartunya. */
export const Cap = ({ id }) => { const n = D.namaRek(id); return n ? html`<i class="cap" style=${{ '--c': warnaRek(D.ambil(id)) }}>${n}</i>` : null; };
export function BarisTx({ x, dari, akhir }) {
  const n = jumlahTx(x, dari), kat = x.c && x.j !== 't' ? D.namaKat(x.k) : '';
  return html`<button type="button" class=${'tx' + (akhir ? ' akhir' : '')} onClick=${() => bukaDialog(UbahTx, { x })}><${Lk} n=${ikonTx(x)} /><span class="tengah"><b>${judulTx(x)}</b><small>${jam(x.t)}${dari && x.j !== 't' ? '' : html` <${Cap} id=${x.r} />${x.j === 't' ? html` ${tr('ke')} <${Cap} id=${x.ke} />` : null}`}${kat ? ' ' + kat : ''}</small></span><span class=${'nl' + (n.masuk ? ' naik' : '')}>${n.teks}</span></button>`;
}
/** Catatan dikelompokkan per hari, yang terbaru di atas. */
export function DaftarTx({ daftar, dari }) {
  const per = new Map();
  for (const x of daftar) { const h = x.t.slice(0, 10); if (!per.has(h)) per.set(h, []); per.get(h).push(x); }
  return [...per].map(([h, isi]) => { const keluar = rangkum(isi).keluar; return html`<div key=${h}><div class="hari"><b>${nmHariDekat(h)}</b>${keluar > 0 && !dari && html`<span>${rp(keluar)}</span>`}</div>${isi.map((x, i) => html`<${BarisTx} key=${x.id} x=${x} dari=${dari} akhir=${i === isi.length - 1} />`)}</div>`; });
}

/** Bentuk tabel untuk layar lebar. */
export const TabelTx = ({ daftar, dari }) => html`<div class="tabel-wadah"><table class="tabel catatan"><thead><tr><th scope="col" style="width:30%">${tr('Catatan#tabel')}</th><th scope="col">${tr('Waktu')}</th><th scope="col">${tr('Kategori')}</th><th scope="col">${tr('Rekening')}</th><th scope="col">${tr('Jumlah')}</th></tr></thead><tbody>
  ${daftar.map(x => { const n = jumlahTx(x, dari); return html`<tr key=${x.id} onClick=${() => bukaDialog(UbahTx, { x })}><th scope="row"><button type="button"><${Lk} n=${ikonTx(x)} u=${18} /><span>${judulTx(x)}</span></button></th><td>${tglPendek(x.t)}${x.t.slice(0, 4) === hariIni().slice(0, 4) ? '' : ' ' + x.t.slice(0, 4)}, ${jam(x.t)}</td><td>${x.j === 't' ? tr('Transfer') : D.namaKat(x.k)}</td><td>${!x.r ? tr('Tanpa rekening') : html`<${Cap} id=${x.r} />${x.j === 't' ? html` ${tr('ke')} <${Cap} id=${x.ke} />` : null}`}</td><td class=${n.masuk ? 'naik' : ''}>${n.teks}</td></tr>`; })}</tbody></table></div>`;

/** "Makan & minum" cukup ditulis "Makan" di bawah lambangnya, supaya tidak terpotong. */
const namaPendek = n => n.length > 12 && n.includes(' & ') ? n.split(' & ')[0] : n;
export const TombolKat = ({ k, aktif, pilih }) => html`<button type="button" aria-label=${D.nmKat(k)} aria-pressed=${String(aktif)} onClick=${pilih}><${Lk} n=${k.ik} u=${25} /><b>${namaPendek(D.nmKat(k))}</b></button>`;
export const PilihKategori = ({ j, nilai, pilih }) => html`<${Dialog} judul=${tr('Pilih kategori')}><div class="petak" style="margin:0">${D.daftarKat(j).map(k => html`<${TombolKat} key=${k.id} k=${k} aktif=${k.id === nilai} pilih=${() => { pilih(k.id); tutupDialog(); }} />`)}</div>
  <button type="button" class="kedua" onClick=${() => pergi('/kategori')}>${tr('Atur kategori')}</button></${Dialog}>`;
export const KartuRek = ({ r, kiri, kanan, aksi, label }) => html`<button type="button" class="kartu-pilih" aria-label=${label} style=${{ '--w': warnaRek(r) }} onClick=${aksi}><b>${kiri || r.nama}</b><span>${kanan}</span></button>`;
export const PilihRekening = ({ judul, tanpa, kecuali, pilih }) => html`<${Dialog} judul=${judul}><div class="formulir" style="gap:10px">${D.daftarRek().filter(r => r.id !== kecuali).map(r => html`<${KartuRek} key=${r.id} r=${r} kanan=${rp(D.saldo().get(r.id))} aksi=${() => { pilih(r.id); tutupDialog(); }} />`)}</div>
  ${tanpa && html`<button type="button" class="kedua" onClick=${() => { pilih(null); tutupDialog(); }}>${tr('Tanpa rekening')}</button>`}</${Dialog}>`;

/** Penjelasan untuk catatan yang tidak mengubah saldo karena terjadi sebelum saldo rekeningnya diisi. */
export function sebelumSaldo(x) {
  const r = [x.r, x.j === 't' && x.ke].map(id => id && D.ambil(id)).filter(r => r && !ikutSaldo(r, x.t)).map(r => r.nama);
  return r.length ? tr('Saldo {r} tetap, karena ini terjadi sebelum saldonya diisi.', { r: r.join(' ' + tr('dan') + ' ') }) : '';
}
export function hapusTx(x) {
  coba(async () => { await D.buang(x.id); toast(tr('{judulTx} {rp} dihapus.', { judulTx: judulTx(x), rp: rp(x.n) }), { label: tr('Urungkan'), fn: () => coba(() => D.tulis(x)) }); });
}
const opsiRek = (nilai, tanpa) => { const d = D.daftarRek(), hilang = nilai && !d.some(r => r.id === nilai); return [d.map(r => html`<option key=${r.id} value=${r.id}>${r.nama}</option>`), hilang && html`<option value=${nilai}>${tr('Rekening yang dihapus')}</option>`, tanpa && html`<option value="">${tr('Tanpa rekening')}</option>`]; };
export const opsiKat = (j, nilai) => { const d = D.daftarKat(j), hilang = nilai && !d.some(k => k.id === nilai); return [!nilai && html`<option value="">${tr('Pilih kategori#opsi')}</option>`, d.map(k => html`<option key=${k.id} value=${k.id}>${D.nmKat(k)}</option>`), hilang && html`<option value=${nilai}>${D.namaKat(nilai)}</option>`]; };
/** Dua pilihan rekening untuk transfer. Memilih rekening yang sama di kedua sisi menukar keduanya. */
export const tukarSama = (f, p) => { const g = Object.assign({}, f, p); if (g.r && g.r === g.ke) { if (p.r) g.ke = f.r; else g.r = f.ke; } return g; };

export function UbahTx({ x }) {
  const [f, setF] = useState({ j: x.j, n: x.n, k: x.k || '', r: x.r || '', ke: x.ke || '', c: x.c, t: x.t.slice(0, 16) }), [galat, setGalat] = useState('');
  const set = p => { setGalat(''); setF(g => tukarSama(g, p)); }, rek = D.daftarRek(), punya = rek.length > 0 || x.r, lewat = sebelumSaldo(x);
  const gantiJ = j => { const lain = id => (rek.find(r => r.id !== id) || {}).id || ''; let { r, ke } = f; if (j === 't') { if (f.j === 'm') { ke = f.r || lain(); r = lain(ke); } else { r = f.r || lain(); ke = lain(r); } } else if (f.j === 't' && j === 'm') r = f.ke; set({ j, k: j === x.j ? x.k || '' : '', r, ke }); };
  const simpan = async () => {
    try {
      const t = f.t === x.t.slice(0, 16) ? x.t : f.t; // detiknya dipertahankan kalau waktunya tidak diubah
      const y = D.rapikanTx({ id: x.id, j: f.j, n: f.n, k: f.k, r: f.r, ke: f.ke, c: f.c, t });
      await D.tulis(y); await tutupDialog(); toast(tr('Perubahan disimpan.'));
    } catch (e) { setGalat(e.message); }
  };
  return html`<${Dialog} judul=${tr('Ubah catatan')}>
    <${Pilih} label=${tr('Jenis catatan')} daftar=${daftarJ(rek.length > 1 || x.j === 't')} nilai=${f.j} ubah=${gantiJ} />
    <${Isian} label=${tr('Nominal')}><${InputUang} data-fokus nilai=${f.n} ubah=${n => set({ n: n || 0 })} /><//><p class="terbilang" style="text-align:left;margin-top:-8px">${terbilang(f.n)}</p>
    ${f.j !== 't' && html`<${Isian} label=${tr('Kategori')}><select class="kolom" value=${f.k} onChange=${e => set({ k: e.target.value })}>${opsiKat(f.j, f.k)}</select><//>`}
    ${punya && html`<div class=${f.j === 't' ? 'berdua' : ''}><${Isian} label=${f.j === 't' ? tr('Dari rekening') : f.j === 'm' ? tr('Masuk ke rekening') : tr('Dari rekening')}><select class="kolom" value=${f.r} onChange=${e => set({ r: e.target.value })}>${opsiRek(f.r, f.j !== 't')}</select><//>
      ${f.j === 't' && html`<${Isian} label=${tr('Ke rekening')}><select class="kolom" value=${f.ke} onChange=${e => set({ ke: e.target.value })}>${opsiRek(f.ke)}</select><//>`}</div>`}
    <${Isian} label=${tr('Catatan')}><input class="kolom" value=${f.c} maxlength="300" onInput=${e => set({ c: e.target.value })} /><//>
    <${Isian} label=${tr('Tanggal dan jam')}><input class="kolom" type="datetime-local" value=${f.t} onInput=${e => set({ t: e.target.value })} /><//>
    ${lewat && html`<p class="kecil redup">${lewat}</p>`}${galat && html`<p class="keliru" role="alert">${galat}</p>`}
    <${Kerja} aksi=${simpan}>${tr('Simpan perubahan')}<//>
    <div class="jajar"><button type="button" class="kedua" onClick=${() => { ubah({ awalCatat: { j: x.j, n: x.n, k: x.k, r: x.r, ke: x.ke, c: x.c } }); pergi('/catat'); }}>${tr('Catat lagi')}</button><button type="button" class="kedua bahaya" onClick=${async () => { await tutupDialog(); hapusTx(x); }}>${tr('Hapus')}</button></div>
  <//>`;
}
export { st };
