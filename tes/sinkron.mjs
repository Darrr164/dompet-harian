/* Kunci data: hasilnya bisa dibuka lagi, dan tidak bisa dibuka dengan kata sandi lain atau setelah diubah. */
globalThis.addEventListener = () => {}; globalThis.document = { addEventListener() {}, hidden: false }; globalThis.location = { hostname: 'localhost', origin: 'http://localhost', pathname: '/', hash: '' }; globalThis.requestAnimationFrame = f => setTimeout(f);
const S = await import('../js/sinkron.js');
let gagal = 0; const cek = (n, ok) => { console.log((ok ? 'lulus ' : 'GAGAL ') + n); if (!ok) gagal++; };
const garam = crypto.getRandomValues(new Uint8Array(16)), data = Array.from({ length: 3000 }, (_, i) => ({ id: 'x' + i, s: 'tx', c: 'Kopi susu gula aren', n: i, u: i + 1 }));
const t0 = performance.now(), a = await S.kunciDari('kucing makan bakso malam', garam); console.log('menurunkan kunci', Math.round(performance.now() - t0) + ' ms');
const b = await S.kunciDari(' kucing makan bakso malam ', garam), c = await S.kunciDari('kucing makan bakso siang', garam);
cek('sandi sama, tanda masuk sama', a.token === b.token && a.token.length === 43); cek('sandi beda, tanda masuk beda', a.token !== c.token);
const k = await S.kunciData(data, a.aes); console.log('3000 catatan menjadi', Math.round(k.length / 1024) + ' KB');
cek('dibuka dengan sandi yang sama', JSON.stringify(await S.bukaKunci(k, b.aes)) === JSON.stringify(data));
cek('tidak terbuka dengan sandi lain', await S.bukaKunci(k, c.aes).then(() => false, () => true));
const rusak = S.dariB64(k); rusak[200] ^= 1; cek('yang diubah satu bit ditolak', await S.bukaKunci(S.b64(rusak), a.aes).then(() => false, () => true));
cek('dua kali dikunci, hasilnya berbeda', k !== await S.kunciData(data, a.aes)); cek('isi asli tidak terlihat', !Buffer.from(S.dariB64(k)).toString('latin1').includes('Kopi'));
cek('alamat', S.alamatSah('https://script.google.com/macros/s/AKfycbCONTOHcontohCONTOHcontoh123/exec') && !S.alamatSah('https://contoh.com/macros/s/AKfycbCONTOHcontohCONTOHcontoh123/exec'));
process.exitCode = gagal ? 1 : 0;
