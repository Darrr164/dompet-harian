import { html, render } from './pustaka/ui.js';
import * as D from './data.js';
import { st, ubah, gambar, pasangLukis, bacaRute, pergi, toast } from './inti.js';
import { Ikon, WadahDialog, Toast } from './ui.js';
import { siapkanSinkron, bacaTautan } from './sinkron.js';
import { bacaSimpananPasar, catatHariIni } from './pasar.js';
import { Beranda } from './layar/beranda.js';
import { Catat } from './layar/catat.js';
import { Riwayat } from './layar/riwayat.js';
import { Investasi } from './layar/investasi.js';
import { HalRekening } from './layar/rekening.js';
import { Lainnya, HalKategori, HalSinkron, HalCadangan, HalBiaya, pasangTema } from './layar/lainnya.js';
import { tr, nanti, pasangBahasa } from './bahasa.js';

const HAL = { '': Beranda, catat: Catat, riwayat: Riwayat, investasi: Investasi, lainnya: Lainnya, rekening: HalRekening, kategori: HalKategori, sinkron: HalSinkron, cadangan: HalCadangan, biaya: HalBiaya, sambung: HalSinkron };
const NAV = [['', nanti('Beranda'), 'rumah'], ['riwayat', nanti('Riwayat'), 'bars'], ['catat', nanti('Catat'), 'plus'], ['investasi', nanti('Investasi'), 'tren'], ['lainnya', nanti('Lainnya'), 'menu']], INDUK = { rekening: 'lainnya', kategori: 'lainnya', sinkron: 'lainnya', cadangan: 'lainnya', biaya: 'lainnya', sambung: 'lainnya' };

function Kepala() {
  const aktif = INDUK[st.hal] || st.hal, tautan = h => html`<a href=${'#/' + h} aria-current=${aktif === h ? 'page' : null}>${tr(NAV.find(n => n[0] === h)[1])}</a>`;
  return html`<header class="kepala"><nav aria-label=${tr('Halaman')}><strong>Dompet Harian</strong>${tautan('')}${tautan('riwayat')}${tautan('investasi')}<a class="ujung" href="#/lainnya" aria-current=${aktif === 'lainnya' ? 'page' : null}>${tr('Lainnya')}</a></nav></header>`;
}
const NavBawah = () => html`<nav class="nav" aria-label=${tr('Halaman')}>${NAV.map(([h, nama, ik]) => { const aktif = (INDUK[st.hal] || st.hal) === h; return h === 'catat' ? html`<a key=${h} class="tambah" href="#/catat" aria-label=${tr('Catat transaksi')}><span><${Ikon} n="plus" u=${28} t=${2.4} /></span></a>` : html`<a key=${h} href=${'#/' + h} aria-current=${aktif ? 'page' : null}><i><${Ikon} n=${ik} isi=${aktif && h === ''} t=${aktif ? 2.3 : 1.8} /></i>${tr(nama)}</a>`; })}</nav>`;
function Aplikasi() {
  const Isi = HAL[st.hal] || Beranda, awal = st.hal === 'sambung' ? bacaTautan(st.bagian[0] || '') : st.hal === 'sinkron' && !st.sinkron.sambung ? st.alamatLama : '';
  return html`${st.hal !== 'catat' && html`<${Kepala} />`}${st.contoh && st.hal !== 'catat' && html`<aside class="kecil" aria-label=${tr('Mode contoh')} style="text-align:center;padding:8px 16px;background:var(--lapis2);font-weight:600">${tr('Ini data contoh, bukan catatanmu.')}</aside>`}<${Isi} key=${st.hal === '' ? 'beranda' : st.hal} awal=${awal} />${st.hal !== 'catat' && html`<${NavBawah} />`}<${WadahDialog} /><${Toast} />`;
}

const akar = document.getElementById('aplikasi');
const lebar = matchMedia('(min-width: 960px)');
lebar.addEventListener('change', () => ubah({ lebar: lebar.matches }));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!st.tema) pasangTema(''); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ubah({ pasangApp: e }); });
addEventListener('appinstalled', () => ubah({ pasangApp: null }));

/** Versi baru diunduh di latar belakang dan baru dipakai setelah kamu memuat ulang, supaya isian yang sedang diketik tidak hilang. */
async function pasangPekerja() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol) || window.TANPA_PEKERJA) return;
  const r = await navigator.serviceWorker.register('sw.js').catch(() => null);
  if (!r) return;
  navigator.serviceWorker.ready.then(() => ubah({ luring: true }));
  const tawarkan = w => { if (w && navigator.serviceWorker.controller) toast(tr('Versi baru sudah siap.'), { label: tr('Muat ulang'), fn: () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('pakai'); } }); };
  if (r.waiting) tawarkan(r.waiting);
  r.addEventListener('updatefound', () => { const w = r.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') tawarkan(w); }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
}

async function mulai() {
  const p = new URLSearchParams(location.search), contoh = p.has('contoh') || window.CONTOH;
  let tema = 'terang', bhs = 'en'; try { const t = localStorage.getItem('tema'); if (t !== null) tema = t; bhs = localStorage.getItem('bahasa') || bhs; } catch (e) { /* pakai yang terang dan bahasa Inggris */ }
  pasangBahasa(bhs); document.documentElement.lang = bhs === 'id' ? 'id' : 'en';
  bacaRute(); Object.assign(st, { lebar: lebar.matches, contoh: !!contoh }); pasangTema(tema);
  try { await D.bukaData(contoh ? window.CONTOH_MEMORI ? null : 'dompet-contoh' : 'dompet-harian'); } catch (e) { akar.textContent = tr('Penyimpanan di browser ini tidak bisa dibuka, jadi catatanmu tidak akan tersimpan. Coba di jendela biasa, bukan jendela penyamaran.'); return; }
  D.dengar(gambar);
  if (contoh) { const c = await import('./contoh.js'); await c.isiContoh(); if (window.CONTOH_DATA) await D.tulis(window.CONTOH_DATA, 'pulih'); Object.assign(st, { pasar: c.pasarContoh(), sinkron: { sambung: true } }); }
  else {
    await bacaSimpananPasar(); await siapkanSinkron(); ubah({ cadanganTerakhir: await D.ambilAlat('cadangan') || 0, tundaPasang: await D.ambilAlat('tundaPasang') || 0 }); catatHariIni().catch(() => {});
    // Meminta browser tidak membersihkan data ini saat penyimpanan perangkat menipis.
    if (navigator.storage && navigator.storage.persist) D.dengar(asal => { if (asal === 'sini') navigator.storage.persist().catch(() => {}); });
  }
  const bagi = [p.get('judul'), p.get('teks')].filter(Boolean).join(' ').trim(); // teks yang dibagikan dari aplikasi lain
  if (bagi) { st.awalCatat = { teks: bagi.slice(0, 300) }; history.replaceState(null, '', location.pathname + '#/catat'); bacaRute(); }
  // Baru digambar setelah datanya siap, supaya isian awal tiap halaman tidak dihitung dari data kosong.
  pasangLukis(() => render(html`<${Aplikasi} />`, akar)); gambar(); pasangPekerja().catch(() => {});
}
mulai();
export { pergi };
