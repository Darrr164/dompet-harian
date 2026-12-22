/** Mengatur rekening: menambah, mengganti nama dan warna, menyetel saldo, dan mengurutkan kartunya. */
import { html, useState } from '../pustaka/ui.js';
import * as D from '../data.js';
import { rp, rpTanda, fmt, nmTgl, jam, blnIni } from '../format.js';
import { st, ubah, pergi, tutupDialog, bukaDialog, toast, coba } from '../inti.js';
import { Ikon, Dialog, Isian, InputUang, Kerja, Atas, Pilih } from '../ui.js';
import { warnaRek } from './umum.js';
import { tr } from '../bahasa.js';

let nomor = 0;
const barisBaru = (nama = '', jenis = '') => ({ id: ++nomor, nama, jenis, awal: null });
export function TambahRek() {
  const [d, setD] = useState([barisBaru()]), [galat, setGalat] = useState(''), ada = n => d.some(b => b.nama.trim().toLowerCase() === n.toLowerCase()) || D.daftarRek().some(r => r.nama.toLowerCase() === n.toLowerCase());
  const set = (id, p) => { setGalat(''); setD(l => l.map(b => b.id === id ? Object.assign({}, b, p) : b)); }, utang = b => (b.jenis || D.tebakJenisRek(b.nama)) === 'utang';
  const usul = (n, j) => setD(l => { const b = barisBaru(n, j), i = l.findIndex(x => !x.nama.trim() && x.awal == null), g = i < 0 ? l.concat(b) : l.map((x, k) => k === i ? b : x); setTimeout(() => { const e = document.getElementById('saldo-' + b.id); if (e) e.focus(); }, 30); return g; });
  const simpan = async () => {
    const isi = d.filter(b => b.nama.trim() || b.awal != null);
    if (!isi.length) return setGalat(tr('Isi nama rekeningnya dulu.'));
    try { const r = await D.tambahRek(isi.map(b => ({ nama: b.nama, jenis: b.jenis || undefined, awal: utang(b) ? -Math.abs(b.awal || 0) : b.awal || 0 }))); await tutupDialog(); toast(r.length > 1 ? tr('{length} rekening ditambahkan.', { length: r.length }) : tr('{nama} ditambahkan.', { nama: r[0].nama })); } catch (e) { setGalat(e.message); }
  };
  return html`<${Dialog} judul=${tr('Tambah rekening')}><p class="redup">${tr('Ketuk namanya atau ketik sendiri, lalu isi saldonya saat ini. Yang terjadi sebelum ini dianggap sudah termasuk di saldo itu.')}</p>
    <div class="cip">${D.USUL_REK.map(([n, j, umum]) => [umum ? tr(n) : n, j]).filter(([n]) => !ada(n)).map(([n, j]) => html`<button type="button" key=${n} onClick=${() => usul(n, j)}>${n}</button>`)}</div>
    ${d.map((b, i) => html`<div key=${b.id} style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 44px;gap:8px"><input class="kolom" data-fokus=${i ? null : ''} aria-label=${tr('Nama rekening')} placeholder=${tr('Nama rekening')} maxlength="30" value=${b.nama} onInput=${e => set(b.id, { nama: e.target.value, jenis: '' })} />
      <${InputUang} id=${'saldo-' + b.id} aria-label=${utang(b) ? tr('Sisa utang sekarang') : tr('Saldo sekarang')} placeholder=${utang(b) ? tr('Sisa utang') : tr('Saldo')} nilai=${b.awal} ubah=${n => set(b.id, { awal: n })} />
      <button type="button" class="ikon" aria-label=${tr('Buang baris ini')} onClick=${() => setD(l => l.length > 1 ? l.filter(x => x.id !== b.id) : [barisBaru()])}><${Ikon} n="tutup" /></button></div>`)}
    <button type="button" class="tautan" style="margin:-6px 0" onClick=${() => setD(l => l.concat(barisBaru()))}>${tr('Tambah baris')}</button>
    ${galat && html`<p class="keliru" role="alert">${galat}</p>`}<${Kerja} aksi=${simpan}>${tr('Simpan rekening')}<//>
  <//>`;
}

export function UbahRek({ id }) {
  const r = D.ambil(id), n0 = r ? D.saldo().get(id) : 0, [f, setF] = useState(r ? { nama: r.nama, saldo: n0, jenis: r.jenis, w: r.w } : {}), [galat, setGalat] = useState('');
  if (!r) return html`<${Dialog} judul=${tr('Rekening')}><p>${tr('Rekening ini sudah tidak ada.')}</p><//>`;
  const set = p => { setGalat(''); setF(g => Object.assign({}, g, p)); }, utang = f.jenis === 'utang', saldo = f.saldo == null ? null : utang ? -Math.abs(f.saldo) : f.saldo, beda = saldo == null ? 0 : saldo - n0;
  const milik = D.daftarTx().filter(x => x.t.slice(0, 7) === blnIni() && (x.r === id || (x.j === 't' && x.ke === id))), masuk = milik.filter(x => x.j === 'm' || (x.j === 't' && x.ke === id)).reduce((s, x) => s + x.n, 0), keluar = milik.filter(x => x.r === id && x.j !== 'm').reduce((s, x) => s + x.n, 0);
  const simpan = async () => { try { if (saldo == null) throw new Error(tr('Isi saldonya, atau 0 kalau memang kosong.')); await D.ubahRek(id, { nama: f.nama, jenis: f.jenis, w: f.w, saldo: beda ? saldo : null }); await tutupDialog(); toast(tr('Perubahan disimpan.')); } catch (e) { setGalat(e.message); } };
  const hapus = async () => { const lama = r; await tutupDialog(); await coba(() => D.buang(id)); if (st.buka === id) ubah({ buka: null }); toast(tr('{nama} dihapus. Catatannya tetap ada.', { nama: r.nama }), { label: tr('Urungkan'), fn: () => coba(() => D.tulis(lama)) }); };
  return html`<${Dialog} judul=${r.nama}><dl class="angka"><div><dt>${tr('Masuk bulan ini')}</dt><dd>${rp(masuk)}</dd></div><div><dt>${tr('Keluar bulan ini#rekening')}</dt><dd>${rp(keluar)}</dd></div></dl>
    <${Isian} label=${utang ? tr('Sisa utang sekarang') : tr('Saldo sekarang')}><${InputUang} minus=${!utang} nilai=${utang && f.saldo != null ? Math.abs(f.saldo) : f.saldo} ubah=${n => set({ saldo: n })} /><//>
    <p class="kecil redup" style="margin-top:-6px">${beda ? tr('Selisih {rpTanda}. Saldonya disetel ke angka ini tanpa mencatat pemasukan atau pengeluaran. Kalau ada transaksi yang terlewat, lebih baik catat transaksinya.', { rpTanda: rpTanda(beda) }) : tr('Dihitung sejak saldonya diisi pada {nmTgl} {jam}. Kalau berbeda dari saldo yang sebenarnya, ganti angkanya.', { nmTgl: nmTgl(r.per), jam: jam(r.per) })}</p>
    <${Isian} label=${tr('Nama')}><input class="kolom" maxlength="30" value=${f.nama} onInput=${e => set({ nama: e.target.value })} /><//>
    <${Isian} label=${tr('Jenis')}><select class="kolom" value=${f.jenis} onChange=${e => set({ jenis: e.target.value })}>${Object.entries(D.JENIS_REK).map(([k, t]) => html`<option key=${k} value=${k}>${k === 'utang' ? tr('Utang, misalnya kartu kredit') : tr(t)}</option>`)}</select><//>
    <div class="isian"><span id="lb-warna">${tr('Warna kartu')}</span><div class="warna" role="group" aria-labelledby="lb-warna">${Object.entries(D.WARNA_REK).map(([k, w]) => html`<button type="button" key=${k} aria-label=${tr(D.NAMA_WARNA[k])} aria-pressed=${String(f.w === k)} style=${{ '--w': w }} onClick=${() => set({ w: k })} />`)}</div></div>
    ${galat && html`<p class="keliru" role="alert">${galat}</p>`}<${Kerja} aksi=${simpan}>${tr('Simpan perubahan')}<//>
    <div class="jajar">${D.daftarRek().length > 1 && html`<button type="button" class="kedua" onClick=${() => { ubah({ awalCatat: { j: 't', r: id } }); pergi('/catat'); }}>${tr('Transfer')}</button>`}<button type="button" class="kedua" onClick=${() => { ubah({ saring: { r: id } }); pergi('/riwayat'); }}>${tr('Lihat catatannya')}</button><button type="button" class="kedua bahaya" onClick=${hapus}>${tr('Hapus')}</button></div>
  <//>`;
}

export function HalRekening() {
  const d = D.daftarRek(), s = D.saldo();
  return html`<main class="hal"><${Atas} judul=${tr('Rekening#daftar')} balik="/lainnya"><button type="button" class="ikon" aria-label=${tr('Tambah rekening')} onClick=${() => bukaDialog(TambahRek)}><${Ikon} n="plus" t=${2} /></button><//>
    <div class="isi tengah-hal"><section class="kotak">${!d.length && html`<p class="kosong">${tr('Belum ada rekening. Tambahkan bank, e-wallet, atau uang tunaimu beserta saldonya sekarang.')}</p>`}
      ${d.map((r, i) => html`<div class="baris" key=${r.id}><button type="button" style="flex:1;min-width:0;display:flex;align-items:center;gap:12px;min-height:44px" onClick=${() => bukaDialog(UbahRek, { id: r.id })}><i style=${{ width: '34px', height: '24px', borderRadius: '6px', background: warnaRek(r), flex: 'none' }}></i><span class="tengah"><b>${r.nama}</b><small>${tr(D.JENIS_REK[r.jenis] || 'Bank')}</small></span><b>${rp(s.get(r.id))}</b></button>
        <button type="button" class="ikon" aria-label=${tr('Naikkan {nama}', { nama: r.nama })} disabled=${!i} onClick=${() => coba(() => D.geserRek(r.id, -1))}><${Ikon} n="atas" u=${20} /></button><button type="button" class="ikon" style="margin-left:-12px" aria-label=${tr('Turunkan {nama}', { nama: r.nama })} disabled=${i === d.length - 1} onClick=${() => coba(() => D.geserRek(r.id, 1))}><${Ikon} n="bawah" u=${20} /></button></div>`)}
      <button type="button" class="kedua penuh" style="margin-top:12px" onClick=${() => bukaDialog(TambahRek)}>${tr('Tambah rekening')}</button></section></div></main>`;
}
export { fmt, Pilih };
