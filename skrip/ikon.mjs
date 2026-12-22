/** Menggambar lambang aplikasi: kartu berwarna uang kertas di dalam kantong dompet. Jalankan: node skrip/ikon.mjs */
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const kartu = (y, warna, sisi) => `<rect x="${sisi}" y="${y}" width="${512 - 2 * sisi}" height="300" rx="36" fill="${warna}"/><rect x="${sisi + 30}" y="${y + 3}" width="${452 - 2 * sisi}" height="5" rx="2.5" fill="#fff" fill-opacity=".55"/>`;
const c = 256, y = 262;
const isi = `<rect width="512" height="512" fill="#C6E3FF"/>${kartu(56, '#7DBDFF', 46)}${kartu(122, '#6FDC97', 46)}${kartu(188, '#FF97BB', 46)}
<path d="M0 ${y}H${c - 118}C${c - 88} ${y} ${c - 84} ${y + 58} ${c} ${y + 58}C${c + 84} ${y + 58} ${c + 88} ${y} ${c + 118} ${y}H512V512H0Z" fill="#FFD03A"/>
<path d="M-88 ${y + 28}H${c - 130}C${c - 102} ${y + 28} ${c - 94} ${y + 88} ${c} ${y + 88}C${c + 94} ${y + 88} ${c + 102} ${y + 28} ${c + 130} ${y + 28}H600" fill="none" stroke="#D98200" stroke-width="11" stroke-dasharray="30 24" stroke-linecap="round"/>`;
const bulat = r => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><clipPath id="k"><rect width="512" height="512" rx="${r}"/></clipPath><g clip-path="url(#k)">${isi}</g></svg>`;
// Ikon maskable dipotong bulat atau kotak oleh Android, jadi gambarnya dikecilkan supaya kartunya tetap di dalam batas aman.
const penuh = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#C6E3FF"/><rect y="400" width="512" height="112" fill="#FFD03A"/><g transform="translate(51 51) scale(.8)"><rect x="-64" y="262" width="640" height="330" fill="#FFD03A"/><rect x="138" y="240" width="236" height="60" fill="#FF97BB"/>${isi.replace('<rect width="512" height="512" fill="#C6E3FF"/>', '')}</g></svg>`;
const simpan = (nama, svg, ukuran) => { writeFileSync('/tmp/ikon.svg', svg); execFileSync('rsvg-convert', ['-w', ukuran, '-h', ukuran, '/tmp/ikon.svg', '-o', 'ikon/' + nama]); };
writeFileSync('ikon/ikon.svg', bulat(112));
simpan('ikon-192.png', bulat(112), 192); simpan('ikon-512.png', bulat(112), 512); simpan('ikon-maskable-512.png', penuh, 512); simpan('ikon-180.png', bulat(0), 180);
