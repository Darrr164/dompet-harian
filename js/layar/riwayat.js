/** Riwayat: semua catatan dengan pencarian, dan ringkasan per bulan. */
import { html, useState } from '../pustaka/ui.js';
import * as D from '../data.js';
import { banding, rangkum, temuan, deretBulan, mulaiCatat } from '../hitung.js';
import { rp, rpTanda, fmt, kini, blnIni, geserBulan, nmBulan, nmPendek, MINUS, pct } from '../format.js';
import { st, ubah, pergi, toast } from '../inti.js';
import { Ikon, Lk, warnaIkon, Atas, Pilih, Isian, Kolom, Potong } from '../ui.js';
import { DaftarTx, TabelTx, daftarJ } from './umum.js';
import { kalimatBanding } from './beranda.js';
import { tr } from '../bahasa.js';

/** Batang per kategori, dibandingkan dengan rentang yang sama bulan lalu. */
export function KategoriBar({ v, maks }) {
  const [semua, setSemua] = useState(false), nama = [...new Set([...Object.keys(v.ini.kat), ...Object.keys(v.dulu.kat)])].sort((a, b) => (v.ini.kat[b] || 0) - (v.ini.kat[a] || 0) || (v.dulu.kat[b] || 0) - (v.dulu.kat[a] || 0));
  const atas = Math.max(1, ...nama.map(k => Math.max(v.ini.kat[k] || 0, v.dulu.kat[k] || 0))), tampil = semua ? nama : nama.slice(0, maks);
  if (!nama.length) return html`<p class="kosong">${tr('Belum ada pengeluaran bulan ini. Setelah kamu mencatat, perbandingannya muncul di sini.')}</p>`;
  return html`${v.adaLalu && html`<p class="kecil redup" style="margin:2px 0 4px">${tr('Batang tebal {labelIni}, batang tipis {labelLalu}.', { labelIni: v.labelIni, labelLalu: v.labelLalu })}</p>`}
    ${tampil.map(k => { const a = v.ini.kat[k] || 0, b = v.dulu.kat[k] || 0, ag = (D.ambil(k) || {}).a, beda = a - b; return html`<button type="button" class="kat" key=${k} onClick=${() => { ubah({ saring: { k, b: v.b } }); pergi('/riwayat'); }} style=${{ '--c': warnaIkon((D.ambil(k) || {}).ik), '--c2': 'color-mix(in srgb, ' + warnaIkon((D.ambil(k) || {}).ik) + ' 45%, var(--lembar))' }}>
      <${Lk} n=${(D.ambil(k) || {}).ik || 'titik'} /><span class="kat-atas"><span>${D.namaKat(k)}</span><b>${rp(a)}</b></span><span class="dua-bar"><i style=${{ width: a / atas * 100 + '%', visibility: a ? null : 'hidden' }}></i>${v.adaLalu && html`<i style=${{ width: b / atas * 100 + '%', visibility: b ? null : 'hidden' }}></i>`}</span>
      ${(v.adaLalu || ag) && html`<span class="kat-bawah"><span>${!v.adaLalu ? '' : !beda ? tr('Sama dengan {labelLalu}', { labelLalu: v.labelLalu }) : !b ? tr('Tidak ada pada {labelLalu}', { labelLalu: v.labelLalu }) : tr('{rpTanda} dari {labelLalu}', { rpTanda: rpTanda(beda), labelLalu: v.labelLalu })}</span>${ag ? html`<span class=${a > ag ? 'turun' : ''}>${a > ag ? tr('Lewat {rp}', { rp: rp(a - ag) }) : tr('Sisa {rp}', { rp: rp(ag - a) })}</span>` : null}</span>`}</button>`; })}
    ${nama.length > maks && html`<button type="button" class="tautan" onClick=${() => setSemua(!semua)}>${semua ? tr('Tampilkan {maks} terbesar', { maks }) : tr('Tampilkan semua ({length})', { length: nama.length })}</button>`}`;
}

export function unduhBerkas(nama, isi, jenis, pesan) { if (window.PRATINJAU) return toast(tr('File belum bisa diunduh dari pratinjau ini.')); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([isi], { type: jenis })); a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); toast(pesan); }
export function csvTx(tx) {
  const kutip = s => '"' + String(s || '').replace(/"/g, '""') + '"', jenis = { k: tr('Pengeluaran'), m: tr('Pemasukan'), t: tr('Transfer') };
  return '\ufeff' + [tr('Tanggal,Jam,Jenis,Kategori,Nominal,Catatan,Rekening,Ke rekening'), ...tx.map(x => [x.t.slice(0, 10), x.t.slice(11, 16), jenis[x.j], kutip(x.j === 't' ? '' : D.namaKat(x.k)), x.n, kutip(x.c), kutip(D.namaRek(x.r)), kutip(x.j === 't' ? D.namaRek(x.ke) : '')].join(','))].join('\r\n');
}

const PER = 60;
function Catatan() {
  const f = st.saring || {}, [banyak, setBanyak] = useState(PER), set = p => { setBanyak(PER); ubah({ saring: Object.assign({}, f, p) }); }, q = (f.q || '').trim().toLowerCase();
  const daftar = D.daftarTx().filter(x => (!f.j || x.j === f.j) && (!f.k || x.k === f.k) && (!f.r || (f.r === '-' ? !x.r : x.r === f.r || x.ke === f.r)) && (!f.b || x.t.slice(0, 7) === f.b) &&
    (!q || [x.c, x.j === 't' ? tr('Transfer') : D.namaKat(x.k), D.namaRek(x.r), D.namaRek(x.ke), x.n].join(' ').toLowerCase().includes(q))).reverse(), r = rangkum(daftar), tersaring = q || f.j || f.k || f.r || f.b;
  const bulan = [...new Set(D.daftarTx().map(x => x.t.slice(0, 7)))].reverse(), pil = (label, nilai, ubahNilai, isi) => html`<label><span class="sr">${label}</span><select class=${nilai ? 'aktif' : ''} value=${nilai || ''} onChange=${e => ubahNilai(e.target.value)}>${isi}</select></label>`;
  return html`<section class="lembar"><label><span class="sr">${tr('Cari catatan')}</span><input class="kolom" type="search" placeholder=${tr('Cari kopi, bensin, atau nama rekening')} value=${f.q || ''} onInput=${e => set({ q: e.target.value })} /></label>
    <div class="cip geser-datar" style="flex-wrap:nowrap;margin-top:10px">
      ${pil(tr('Bulan'), f.b, b => set({ b }), html`<option value="">${tr('Semua waktu')}</option>${bulan.map(b => html`<option key=${b} value=${b}>${nmBulan(b)}</option>`)}`)}
      ${pil(tr('Jenis'), f.j, j => set({ j, k: '' }), html`<option value="">${tr('Semua jenis')}</option>${daftarJ(true).map(([j, n]) => html`<option key=${j} value=${j}>${n}</option>`)}`)}
      ${pil(tr('Kategori'), f.k, k => set({ k }), html`<option value="">${tr('Semua kategori')}</option>${D.daftarKat().filter(k => !f.j || k.j === f.j).map(k => html`<option key=${k.id} value=${k.id}>${D.nmKat(k)}${k.j === 'm' ? ' ' + tr('(masuk)') : ''}</option>`)}`)}
      ${D.daftarRek().length > 0 && pil(tr('Rekening'), f.r, r => set({ r }), html`<option value="">${tr('Semua rekening')}</option>${D.daftarRek().map(r => html`<option key=${r.id} value=${r.id}>${r.nama}</option>`)}<option value="-">${tr('Tanpa rekening')}</option>`)}</div>
    ${daftar.length > 0 && html`<p class="kecil redup" style="margin-top:12px" aria-live="polite">${tr('{length} catatan{pilih}{pilih2}', { length: daftar.length, pilih: r.keluar ? tr(', keluar {rp}', { rp: rp(r.keluar) }) : '', pilih2: r.masuk ? tr(', masuk {rp}', { rp: rp(r.masuk) }) : '' })}</p><div style="display:flex;gap:22px;margin:-6px 0 2px"><button type="button" class="tautan" onClick=${() => unduhBerkas(tr('catatan-{t}-sampai-{t2}.csv', { t: daftar[daftar.length - 1].t.slice(0, 10), t2: daftar[0].t.slice(0, 10) }), csvTx(daftar), 'text/csv;charset=utf-8', tr('{length} catatan diunduh.', { length: daftar.length }))}>${tr('Unduh CSV')}</button>${tersaring && html`<button type="button" class="tautan" onClick=${() => ubah({ saring: {} })}>${tr('Hapus saringan')}</button>`}</div>`}
    ${daftar.length ? html`<${st.lebar ? TabelTx : DaftarTx} daftar=${daftar.slice(0, banyak)} dari=${f.r && f.r !== '-' ? f.r : null} />` : html`<p class="kosong">${tersaring ? html`${tr('Tidak ada catatan yang cocok.')} <button type="button" class="tautan" onClick=${() => ubah({ saring: {} })}>${tr('Hapus saringan')}</button>` : tr('Belum ada catatan. Yang kamu simpan akan muncul di sini.')}</p>`}
    ${daftar.length > banyak && html`<button type="button" class="kedua penuh" style="margin-top:14px" onClick=${() => setBanyak(banyak + 2 * PER)}>${tr('Tampilkan lebih banyak')}</button>`}</section>`;
}

function Ringkasan() {
  const rekap = D.rekap(), b = st.bulan || blnIni(), v = banding(D.daftarTx(), b, kini()), [n, setN] = useState(6), [kat, setKat] = useState(null), keBulan = x => ubah({ bulan: x === blnIni() ? null : x });
  if (!rekap.length) return html`<section class="lembar"><p class="kosong">${tr('Belum ada catatan. Setelah kamu mencatat, ringkasan dan tren bulanannya muncul di sini.')}</p></section>`;
  const deret = deretBulan(rekap, n, blnIni()), data = deret.map(x => rekap.find(m => m.b === x) || { b: x, masuk: 0, keluar: 0, n: 0, kat: {} }), label = deret.map(x => ({ pendek: nmPendek(x), panjang: nmBulan(x) })), penuh = data.filter(m => m.n && m.b !== blnIni() && mulaiCatat(rekap, m.b) === 1), rata = f => penuh.reduce((s, m) => s + f(m), 0) / penuh.length;
  const pilihanKat = [...new Set(rekap.flatMap(m => Object.keys(m.kat)))].sort((a, c) => rekap.reduce((s, m) => s + (m.kat[c] || 0) - (m.kat[a] || 0), 0)), k = pilihanKat.includes(kat) ? kat : pilihanKat[0], s = temuan(v, D.daftarKat(), rekap, D.nmKat);
  const baris = (nama, a, c, hasil) => html`<tr class=${hasil ? 'hasil' : ''}><th scope="row">${nama}</th><td>${rp(a)}</td><td>${v.adaLalu ? rp(c) : '\u2013'}</td></tr>`;
  const kiri = html`<section class="kotak"><div class="bulan"><button type="button" class="ikon" aria-label=${tr('Bulan sebelumnya')} disabled=${b <= rekap[0].b} onClick=${() => keBulan(geserBulan(b, -1))}><${Ikon} n="kiri" t=${2} /></button><h2 aria-live="polite">${nmBulan(b)}</h2><button type="button" class="ikon" aria-label=${tr('Bulan berikutnya')} disabled=${b >= blnIni()} onClick=${() => keBulan(geserBulan(b, 1))}><${Ikon} n="kanan" t=${2} /></button></div>
      <table class="tabel"><thead><tr><th scope="col"><span class="sr">${tr('Jenis')}</span></th><th scope="col">${v.labelIni}</th><th scope="col">${v.labelLalu}</th></tr></thead><tbody>${baris(tr('Masuk'), v.ini.masuk, v.dulu.masuk)}${baris(tr('Keluar'), v.ini.keluar, v.dulu.keluar)}${baris(tr('Selisih'), v.ini.masuk - v.ini.keluar, v.dulu.masuk - v.dulu.keluar, true)}</tbody></table>
      <p style="margin-top:8px">${kalimatBanding(v)}${v.dulu.keluar > 0 && v.ini.keluar !== v.dulu.keluar ? ' (' + pct(Math.abs(v.ini.keluar / v.dulu.keluar - 1), 0) + ').' : ''}${v.berjalan && v.penuh.keluar > v.dulu.keluar ? ' ' + tr('Sebulan penuh {nmPendek}: {rp}.', { nmPendek: nmPendek(v.lalu), rp: rp(v.penuh.keluar) }) : ''}</p></section>
    <section class="kotak"><h2>${tr('Pengeluaran per kategori')}</h2><${KategoriBar} v=${v} maks=${6} /></section>`;
  const kanan = html`${s.length > 0 && html`<section class="kotak"><h2>${tr('Yang menonjol')}</h2><ul class="temuan">${s.map((t, i) => html`<li key=${i}><${Potong} isi=${t} /></li>`)}</ul></section>`}
    <section class="kotak"><h2>${tr('Masuk dan keluar per bulan')}</h2><div style="margin:10px 0"><${Pilih} label=${tr('Rentang')} daftar=${[[6, tr('6 bulan')], [12, tr('12 bulan')], [0, tr('Semua')]]} nilai=${n} ubah=${setN} /></div>
      <div class="legenda"><span><i style="--c:var(--batang-masuk)"></i>${tr('Masuk')}</span><span><i style="--c:var(--batang-keluar)"></i>${tr('Keluar')}</span></div>
      <${Kolom} nama=${tr('Masuk dan keluar per bulan')} label=${label} seri=${[{ nama: tr('Masuk'), warna: 'var(--batang-masuk)', nilai: data.map(m => m.masuk) }, { nama: tr('Keluar'), warna: 'var(--batang-keluar)', nilai: data.map(m => m.keluar) }]} pilih=${i => { keBulan(deret[i]); scrollTo(0, 0); }} />
      ${penuh.length > 0 && html`<p>${tr('Rata-rata keluar')} <b>${rp(rata(m => m.keluar))}</b> ${tr('per bulan, tanpa bulan yang sedang berjalan.')}</p>`}
      <div class="tabel-wadah" style="margin-top:8px"><table class="tabel"><thead><tr><th scope="col">${tr('Bulan')}</th><th scope="col">${tr('Masuk')}</th><th scope="col">${tr('Keluar')}</th><th scope="col">${tr('Selisih')}</th></tr></thead><tbody>${data.filter(m => m.n).reverse().map(m => html`<tr key=${m.b}><th scope="row"><button type="button" class="tautan" onClick=${() => { keBulan(m.b); scrollTo(0, 0); }}>${nmPendek(m.b)} ${m.b.slice(0, 4)}</button></th><td>${fmt(m.masuk)}</td><td>${fmt(m.keluar)}</td><td class=${m.masuk < m.keluar ? 'turun' : ''}>${fmt(m.masuk - m.keluar).replace('-', MINUS)}</td></tr>`)}</tbody></table></div></section>
    ${k && html`<section class="kotak"><h2>${tr('Tren satu kategori')}</h2><${Isian} label=${tr('Kategori')} style="margin-top:8px"><select class="kolom" value=${k} onChange=${e => setKat(e.target.value)}>${pilihanKat.map(x => html`<option key=${x} value=${x}>${D.namaKat(x)}</option>`)}</select><//>
      <${Kolom} tinggi=${165} nama=${tr('Tren {namaKat}', { namaKat: D.namaKat(k) })} label=${label} seri=${[{ nama: D.namaKat(k), warna: warnaIkon((D.ambil(k) || {}).ik), nilai: data.map(m => m.kat[k] || 0) }]} />${penuh.length > 0 && html`<p>${tr('Rata-rata')} <b>${rp(rata(m => m.kat[k] || 0))}</b> ${tr('per bulan.')}</p>`}</section>`}`;
  return st.lebar ? html`<div class="dua"><div class="isi">${kiri}</div><div class="isi">${kanan}</div></div>` : html`${kiri}${kanan}`;
}

export function Riwayat() {
  const ringkasan = st.bagian[0] === 'ringkasan';
  return html`<main class="hal"><${Atas} judul=${tr('Riwayat')} /><div class="isi" style="padding-bottom:14px"><div style=${st.lebar ? 'width:358px' : ''} class=${st.lebar ? 'isi' : ''}><${Pilih} label=${tr('Tampilan riwayat')} daftar=${[['', tr('Catatan#daftar')], ['ringkasan', tr('Ringkasan')]]} nilai=${ringkasan ? 'ringkasan' : ''} ubah=${v => pergi('/riwayat' + (v ? '/' + v : ''), true)} /></div>${ringkasan && html`<${Ringkasan} />`}</div>${!ringkasan && html`<${Catatan} />`}</main>`;
}
