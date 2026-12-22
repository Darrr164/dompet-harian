/** Beranda: dompet berisi kartu rekening, pengeluaran bulan ini, dan catatan terakhir. */
import { html, useState } from '../pustaka/ui.js';
import * as D from '../data.js';
import { banding } from '../hitung.js';
import { rp, kini, blnIni, nmBulan } from '../format.js';
import { st, ubah, pergi, bukaDialog, coba, toast } from '../inti.js';
import { Ikon, Lk, Dompet, Atas } from '../ui.js';
import { DaftarTx, TabelTx, jalurRek, warnaRek } from './umum.js';
import { TambahRek, UbahRek } from './rekening.js';
import { CatatCepat } from './catat.js';
import { KategoriBar } from './riwayat.js';
import { tr } from '../bahasa.js';

export function DompetRekening() {
  const rek = D.daftarRek(), s = D.saldo(), r = D.ambil(st.buka), transfer = () => { ubah({ awalCatat: { j: 't' } }); pergi('/catat'); };
  return html`<${Dompet} label=${tr('Saldo rekening')} kartu=${rek.map(q => ({ id: q.id, nama: q.nama, nilai: rp(s.get(q.id)), warna: warnaRek(q) }))} angkat=${r && r.id} loncat=${st.loncat} keluar=${st.loncatKeluar} pilih=${id => ubah({ buka: st.buka === id ? null : id })}
    kosong=${{ teks: tr('Tambah rekening pertamamu'), aksi: () => bukaDialog(TambahRek) }} judul=${r ? r.nama : tr('Semua rekening')} saldo=${rp(r ? s.get(r.id) : D.kas())}
    aksi=${r ? html`<button type="button" class="bundar" aria-label=${tr('Atur {nama}', { nama: r.nama })} onClick=${() => bukaDialog(UbahRek, { id: r.id })}><${Ikon} n="atur" t=${2} /></button>` : rek.length > 1 && html`<button type="button" class="bundar" aria-label=${tr('Transfer antar rekening')} onClick=${transfer}><${Ikon} n="tukar" t=${2} /></button>`} />`;
}
export function kalimatBanding(v) {
  const beda = v.ini.keluar - v.dulu.keluar;
  if (!v.adaLalu || !v.dulu.keluar) return tr('Belum ada pengeluaran {nmBulan} untuk dibandingkan.', { nmBulan: nmBulan(v.lalu) });
  if (!beda) return tr('Sama dengan {labelLalu}.', { labelLalu: v.labelLalu });
  return [html`<b class=${beda > 0 ? 'turun' : 'naik'}>${beda > 0 ? tr('{rp} lebih boros', { rp: rp(beda) }) : tr('{rp} lebih hemat', { rp: rp(-beda) })}</b>`, ' ' + tr('dari {labelLalu}', { labelLalu: v.labelLalu })];
}
export function BulanIni({ v }) {
  const maks = Math.max(v.ini.keluar, v.dulu.keluar, 1);
  return html`<a class="bulan-ini" href="#/riwayat/ringkasan" onClick=${() => ubah({ bulan: null })}><div><h2>${tr('Keluar bulan ini')}</h2><strong>${rp(v.ini.keluar)}</strong></div>
    ${v.adaLalu && html`<div class="dua-bar" aria-hidden="true"><i style=${{ width: v.ini.keluar / maks * 100 + '%' }}></i><i style=${{ width: v.dulu.keluar / maks * 100 + '%' }}></i></div>`}<p class="kecil redup">${kalimatBanding(v)}</p></a>`;
}
function Mulai() {
  return html`<section class="kotak"><h2>${tr('Mulai dari saldo tiap rekening')}</h2><p class="redup" style="margin-top:4px">${tr('Isi bank, e-wallet, dan uang tunaimu beserta saldonya sekarang. Setelah itu cukup catat yang keluar dan masuk.')}</p>
    <button type="button" class="utama penuh" style="margin:14px 0 6px" onClick=${() => bukaDialog(TambahRek)}>${tr('Tambah rekening')}</button>
    <a class="baris" href="#/sinkron"><${Lk} n="hp" w="telang" /><span class="tengah"><b>${tr('Sudah pakai di perangkat lain?')}</b><small>${tr('Sambungkan, lalu datanya muncul di sini')}</small></span><${Ikon} n="kanan" u=${20} /></a>
    <a class="baris" href="#/cadangan"><${Lk} n="unggah" w="pandan" /><span class="tengah"><b>${tr('Pindahkan dari Google Sheets')}</b><small>${tr('Atau pulihkan dari file cadangan')}</small></span><${Ikon} n="kanan" u=${20} /></a></section>`;
}
/** Ajakan yang muncul seperlunya: memasang aplikasi, atau menyimpan cadangan selama datanya baru ada di satu perangkat. */
export function Ajakan() {
  if (st.pasangApp && !st.tundaPasang) return html`<div class="pesan"><b>${tr('Pasang di perangkat ini')}</b><span class="redup">${tr('Supaya terbuka seperti aplikasi, juga tanpa internet.')}</span><span><button type="button" class="tautan" onClick=${async () => { const p = st.pasangApp; ubah({ pasangApp: null }); await p.prompt(); }}>${tr('Pasang')}</button><button type="button" class="tautan" style="margin-left:24px" onClick=${() => { ubah({ tundaPasang: true }); D.simpanAlat('tundaPasang', Date.now()); }}>${tr('Nanti saja')}</button></span></div>`;
  if (!st.contoh && !st.sinkron.sambung && D.daftarTx().length >= 25 && !(st.cadanganTerakhir > Date.now() - 14 * 864e5)) return html`<div class="pesan"><b>${tr('Datamu baru ada di perangkat ini')}</b><span class="redup">${tr('Sambungkan sinkron supaya aman kalau perangkatnya hilang, atau unduh cadangannya.')}</span><a class="tautan" href="#/sinkron">${tr('Atur sinkron')}</a></div>`;
  return null;
}
function TabelCatatan() {
  const [q, setQ] = useState(''), r = D.ambil(st.buka), kunci = q.trim().toLowerCase(), b = blnIni();
  const semua = D.daftarTx().filter(x => (kunci || r || x.t.slice(0, 7) === b) && (!r || x.r === r.id || x.ke === r.id) && (!kunci || [x.c, x.j === 't' ? tr('Transfer') : D.namaKat(x.k), jalurRek(x), x.n].join(' ').toLowerCase().includes(kunci))).reverse(), daftar = semua.slice(0, 40);
  return html`<section class="kotak polos"><div class="baris-judul" style="margin-bottom:6px"><h2>${kunci ? tr('{length} catatan ditemukan', { length: semua.length }) : r ? tr('Catatan {nama}', { nama: r.nama }) : tr('Catatan {nmBulan}#bulan', { nmBulan: nmBulan(b) })}</h2><label style="width:260px;max-width:50%"><span class="sr">${tr('Cari catatan')}</span><input class="kolom" style="height:44px" type="search" placeholder=${tr('Cari di semua catatan')} value=${q} onInput=${e => setQ(e.target.value)} /></label></div>
    ${!daftar.length ? html`<p class="kosong">${kunci ? tr('Tidak ada yang cocok.') : tr('Belum ada catatan. Yang kamu simpan akan muncul di sini.')}</p>` : html`<${TabelTx} daftar=${daftar} dari=${r && r.id} />`}
    ${semua.length > 40 && html`<a class="tautan" href="#/riwayat">${tr('Lihat semuanya di Riwayat')}</a>`}</section>`;
}
export function Beranda() {
  const rek = D.daftarRek(), tx = D.daftarTx(), v = banding(tx, blnIni(), kini()), r = D.ambil(st.buka), kosong = !rek.length && !tx.length;
  const milik = r ? tx.filter(x => x.r === r.id || x.ke === r.id) : tx, akhir = milik.slice(-14).reverse();
  if (st.lebar) return html`<main class="hal beranda"><h1 class="sr">${tr('Beranda')}</h1><div class="dua"><div class="isi"><${DompetRekening} />${!kosong && html`<${BulanIni} v=${v} />`}${v.ini.keluar > 0 && html`<section class="kotak"><h2>${tr('Per kategori')}</h2><${KategoriBar} v=${v} maks=${6} /></section>`}<${Ajakan} /></div>
    <div class="isi">${kosong && html`<${Mulai} />`}<${CatatCepat} />${!kosong && html`<${TabelCatatan} />`}</div></div></main>`;
  return html`<main class="hal beranda"><${Atas} judul="Dompet Harian"><a class="ikon" href="#/lainnya" aria-label=${tr('Pengaturan')}><${Ikon} n="atur" /></a><//>
    <div class="isi" style="padding-bottom:18px"><${DompetRekening} /><${Ajakan} />${kosong ? html`<${Mulai} />` : html`<${BulanIni} v=${v} />`}</div>
    ${!kosong && html`<section class="lembar" aria-label=${tr('Catatan terakhir')}>${r && html`<div class="baris-judul" style="margin-bottom:10px"><h2>${tr('Terakhir dari {nama}', { nama: r.nama })}</h2><button type="button" class="tautan" onClick=${() => ubah({ buka: null })}>${tr('Lihat semua')}</button></div>`}
      ${akhir.length ? html`<${DaftarTx} daftar=${akhir} dari=${r && r.id} />` : html`<p class="kosong">${r ? tr('Belum ada catatan untuk rekening ini.') : tr('Belum ada catatan. Ketuk tombol tambah di bawah untuk mulai.')}</p>`}
      ${milik.length > akhir.length && html`<button type="button" class="tautan" style="margin-top:8px" onClick=${() => { ubah({ saring: r ? { r: r.id } : {} }); pergi('/riwayat'); }}>${tr('Semua catatan ({length})', { length: milik.length })}</button>`}</section>`}
  </main>`;
}
export { coba, toast };
