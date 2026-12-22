/* Dijalankan sebelum halaman digambar, supaya tampilan gelap tidak sempat berkedip putih. */
(function () {
  var t = 'terang';
  try { var s = localStorage.getItem('tema'); if (s !== null) t = s; } catch (e) { /* pakai yang terang */ }
  if (t) document.documentElement.dataset.tema = t; else delete document.documentElement.dataset.tema;
  if (t ? t === 'gelap' : matchMedia('(prefers-color-scheme: dark)').matches) document.querySelector('meta[name=theme-color]').setAttribute('content', '#101B33');
})();
