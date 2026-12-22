/**
 * Bahasa tampilan. Teks di kode ditulis dalam bahasa Indonesia, dan teks itu juga yang dicari di kamus Inggris (bahasa-en.js).
 * Tanda pagar di ujung, misalnya "Catatan#tabel", membedakan kata yang sama dengan arti berbeda dan tidak ikut ditampilkan.
 */
import { EN, SERVER } from './bahasa-en.js';

let kini = 'id';
export const bahasa = () => kini;
export const inggris = () => kini === 'en';
export const pasangBahasa = b => { kini = b === 'id' ? 'id' : 'en'; };
/** Menandai teks di daftar tetap. Terjemahannya baru diambil saat digambar, lewat tr(). */
export const nanti = s => s;
/** Teks yang belum ada di kamus. Dipakai tes. */
export const belumAda = new Set();

/** {x} diganti isinya. {x:satu|banyak} memilih kata menurut jumlahnya, misalnya "{n} {n:day|days}". */
export function tr(kunci, isi = {}) {
  let s = kunci;
  if (kini === 'en') { if (EN[kunci] === undefined) belumAda.add(kunci); else s = EN[kunci]; }
  if (s === kunci) s = s.replace(/#[a-z]+$/, '');
  return s.replace(/\{(\w+)(?::([^{}|]*)\|([^{}]*))?\}/g, (m, x, satu, banyak) => banyak === undefined ? (isi[x] === undefined ? m : isi[x] === null || isi[x] === false ? '' : isi[x]) : String(isi[x]) === '1' ? satu : banyak);
}
/** Terjemahan Inggris sebuah kunci, apa pun bahasa tampilannya. */
export const keInggris = kunci => EN[kunci] || kunci.replace(/#[a-z]+$/, '');

/* Pesan dari Google Script selalu berbahasa Indonesia. Bagian yang berubah-ubah, misalnya kode saham, dikenali dari pola {x}. */
const pola = SERVER.map(k => [new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, '(?<$1>.+?)') + '$'), k]);
export function trServer(pesan) {
  const p = kini === 'en' && pola.find(([re]) => re.test(pesan));
  return p ? tr(p[1], p[0].exec(pesan).groups) : pesan;
}
