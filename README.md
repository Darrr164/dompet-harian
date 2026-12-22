# Dompet Harian

Catatan uang harian dan investasi yang jalan di HP dan laptop, juga tanpa internet. Datanya disimpan di perangkatmu. Google Script hanya dipakai untuk mengambil harga pasar dan menyimpan salinan yang sudah dikunci, supaya HP dan laptop isinya sama.

## Memasang di HP dan laptop

1. Buka alamat aplikasinya di Chrome.
2. HP Android: menu titik tiga, lalu **Instal aplikasi**. iPhone: buka di Safari, tombol Bagikan, lalu **Tambahkan ke Layar Utama**. Laptop: ikon pasang di ujung kanan kotak alamat.
3. Perangkat kedua cukup disambungkan dari menu **More**, lalu **Sync and market prices**, lalu pindai kode QR dari perangkat pertama.

Tampilannya berbahasa Inggris saat pertama dibuka. Gantinya di menu **More**, bagian **Language and look**. Catatan boleh diketik dalam bahasa Inggris atau Indonesia, apa pun bahasa tampilannya.

## Apa disimpan di mana

| Data | Tempat | Siapa yang bisa membaca |
| --- | --- | --- |
| Catatan, saldo, investasi | Penyimpanan browser di perangkatmu | Yang membuka perangkatmu |
| Salinan untuk sinkron | Tab tersembunyi **Cadangan** di Google Sheets | Hanya yang tahu kata sandimu. Isinya dikunci dengan AES-256 sebelum dikirim |
| Harga pasar dan jadwal dividen | Tab Pasar, Radar, Radar AS, Dividen, Dividen AS | Yang punya akses ke Sheets itu |
| File di repositori ini | GitHub Pages | Siapa pun. Isinya kode aplikasi saja, tanpa data keuangan |

Kata sandi tidak pernah dikirim ke mana pun dan tidak bisa dipulihkan. Kalau lupa tetapi datanya masih ada di salah satu perangkat, jalankan fungsi `aturUlangKataSandi` sekali dari editor Apps Script, lalu sambungkan ulang perangkat itu dengan kata sandi baru.

## Memasang Google Script

1. Di Google Sheets: **Ekstensi**, lalu **Apps Script**. Ganti isinya dengan `skrip/Kode.gs`.
2. **Deploy**, **New deployment**, jenis **Web app**. *Execute as*: **Me**. *Who has access*: **Anyone**. Pilihan itu perlu karena aplikasinya memanggil alamat ini tanpa masuk akun Google. Yang tidak membawa tanda masuk dari kata sandimu ditolak, kecuali pertanyaan apakah alamatnya sudah punya kata sandi.
3. Salin alamat yang berakhiran `/exec` ke menu **Sync and market prices**.

Kode itu tidak punya halaman dan tidak membaca tab lain di Sheets yang sama.

## Mengubah aplikasinya

Tidak ada proses build. Ubah filenya, lalu jalankan `node skrip/susun.mjs` supaya daftar file untuk mode tanpa internet ikut diperbarui. Aplikasi yang sudah terpasang menawarkan versi baru saat dibuka berikutnya.

Teks tampilan ditulis dalam bahasa Indonesia di kodenya, dibungkus `tr('...')`, dan terjemahannya ada di `js/bahasa-en.js`.

```
npm test               # semuanya sekaligus
node tes/tebak.mjs     # membaca ketikan seperti "kopi 18rb gopay" atau "coffee 18k gopay"
node tes/hitung.mjs    # saldo, rekap, portofolio, rencana, penggabungan dua perangkat
node tes/sinkron.mjs   # penguncian salinan
node tes/impor.mjs     # memindahkan catatan dari Google Sheets
node tes/bahasa.mjs    # kamus Inggris lengkap dan isiannya cocok
```

Tambahkan `?contoh` di belakang alamat untuk melihat aplikasinya dengan data contoh.

Huruf Gabarito dan Plus Jakarta Sans memakai lisensi SIL Open Font License (lihat folder `huruf`). Preact, htm, dan uqr ada di `js/pustaka` beserta lisensinya.
