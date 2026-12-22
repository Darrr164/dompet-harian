/** Keadaan layar, perpindahan halaman, dialog, dan pesan singkat. Data keuangannya sendiri ada di data.js. */
export const st = { hal: '', bagian: [], dialog: null, toast: null, buka: null, loncat: null, awalCatat: null, pasar: {}, muatPasar: false, galatPasar: '', sinkron: { sambung: false }, lebar: false, versiBaru: null, pasangApp: null, contoh: false };

let lukis = () => {}, jadwal = 0;
export const pasangLukis = fn => { lukis = fn; };
/** Menggambar ulang pada bingkai berikutnya. Beberapa perubahan yang berdekatan cukup digambar sekali. */
export const gambar = () => { if (!jadwal) jadwal = requestAnimationFrame(() => { jadwal = 0; lukis(); }); };
export const ubah = p => { Object.assign(st, p); gambar(); };

/* Halaman memakai alamat setelah tanda pagar, misalnya #/investasi/radar, jadi tombol kembali di HP bekerja seperti biasa. */
let jejak = 0;
export function bacaRute() { const b = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent); st.hal = b[0] || ''; st.bagian = b.slice(1); }
export const pergi = (ke, ganti) => { if (st.dialog) return tutupDialog().then(() => pergi(ke, ganti)); if ('#' + ke === location.hash) return gambar(); if (ganti) { history.replaceState(null, '', '#' + ke); bacaRute(); gambar(); } else { jejak++; location.hash = ke; } };
export const kembali = (cadangan = '/') => { if (jejak > 0) { jejak--; history.back(); } else pergi(cadangan, true); };
addEventListener('hashchange', () => { bacaRute(); st.dialog = null; scrollTo(0, 0); gambar(); });

/* Dialog ikut masuk riwayat browser, jadi tombol kembali menutup dialognya dulu, bukan aplikasinya. */
let tunggu = null;
export function bukaDialog(Isi, props) { const baru = !st.dialog; st.dialog = { Isi, props: props || {}, kunci: Date.now() + Math.random() }; if (baru) history.pushState({ dialog: 1 }, ''); gambar(); }
export function tutupDialog() { if (!st.dialog) return Promise.resolve(); return new Promise(ok => { tunggu = ok; history.back(); }); }
addEventListener('popstate', () => { if (st.dialog) { st.dialog = null; gambar(); } if (tunggu) { const f = tunggu; tunggu = null; setTimeout(f); } });

let jamToast;
/** Pesan singkat di bawah layar, boleh dengan satu tombol, misalnya Urungkan. */
export function toast(teks, aksi) { clearTimeout(jamToast); ubah({ toast: { teks, aksi } }); jamToast = setTimeout(() => ubah({ toast: null }), aksi ? 7000 : 4500); }
export const tutupToast = () => { clearTimeout(jamToast); ubah({ toast: null }); };
/** Menjalankan sesuatu dan menampilkan galatnya sebagai pesan. Mengembalikan undefined kalau gagal. */
export async function coba(fn) { try { return await fn(); } catch (e) { toast(e.message || String(e)); } }
