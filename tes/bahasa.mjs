/** Kamus Inggris harus memuat semua teks yang dipakai, dan isiannya harus sama. node tes/bahasa.mjs */
import { readFileSync, readdirSync } from 'node:fs';
import { EN, SERVER } from '../js/bahasa-en.js';
import { KATEGORI_AWAL } from '../js/data.js';
import { ASET } from '../js/hitung.js';

const akar = new URL('../js/', import.meta.url), berkas = [...readdirSync(akar).filter(f => /\.js$/.test(f) && f !== 'bahasa.js' && f !== 'bahasa-en.js'), ...readdirSync(new URL('layar/', akar)).map(f => 'layar/' + f)];
const kunci = new Map(), tambah = (k, dari) => { if (!kunci.has(k)) kunci.set(k, dari); };
for (const f of berkas) for (const m of readFileSync(new URL(f, akar), 'utf8').matchAll(/\b(?:tr|nanti)\('((?:[^'\\]|\\.)*)'(?!\s*\+)/g)) tambah(JSON.parse('"' + m[1].replace(/\\'/g, "'").replace(/"/g, '\\"') + '"'), f);
KATEGORI_AWAL.forEach(k => tambah(k.nama + '#kat', 'kategori bawaan'));
const ikon = /IKON_KAT = \[([^\]]*)\]/.exec(readFileSync(new URL('ui.js', akar), 'utf8'))[1].match(/\w+/g);
ikon.forEach(n => tambah(n + '#ikon', 'lambang')); [...ASET, 'Beli', 'Jual'].forEach(a => tambah(a, 'kunci data')); SERVER.forEach(k => tambah(k, 'Google Script'));

const isian = s => [...new Set([...s.matchAll(/\{(\w+)/g)].map(m => m[1]))].sort().join(), kurang = [...kunci].filter(([k]) => EN[k] === undefined), lebih = Object.keys(EN).filter(k => !kunci.has(k)), beda = Object.keys(EN).filter(k => isian(k) !== isian(EN[k]));
const galat = [...kurang.map(([k, f]) => 'belum diterjemahkan (' + f + '): ' + k), ...lebih.map(k => 'tidak dipakai lagi: ' + k), ...beda.map(k => 'isiannya berbeda: ' + k)];
if (process.argv[2] === 'kurang') { let f0; kurang.forEach(([k, f]) => { if (f !== f0) console.log('## ' + (f0 = f)); console.log(k); }); } else galat.slice(0, 60).forEach(g => console.log('GAGAL ' + g));
// Pesan di Google Script harus dikenali semua.
const kode = readFileSync(new URL('../skrip/Kode.gs', import.meta.url), 'utf8'), pesan = [...kode.matchAll(/new Error\('((?:[^'\\]|\\.)*)'\)/g)].map(m => m[1]).filter(p => !SERVER.includes(p));
pesan.forEach(p => { galat.push(p); console.log('GAGAL pesan Google Script belum ada di SERVER: ' + p); });
console.log('bahasa: ' + kunci.size + ' teks, ' + galat.length + ' masalah');
process.exitCode = galat.length ? 1 : 0;
