(function () {
  'use strict';

  // Promuove data-lazy-src a src per le immagini della vecchia galleria
  // (placeholder SVG + data-lazy-src, senza lo script Jetpack/WP Rocket originale
  // che avrebbe dovuto gestirle). Usa IntersectionObserver per un caricamento
  // lazy reale; se non disponibile, carica tutto subito.
  function init() {
    var images = Array.prototype.slice.call(document.querySelectorAll('img[data-lazy-src]'));
    if (!images.length) return;

    function promote(img) {
      var src = img.getAttribute('data-lazy-src');
      if (src) img.setAttribute('src', src);
      var srcset = img.getAttribute('data-lazy-srcset');
      if (srcset) img.setAttribute('srcset', srcset);
      img.removeAttribute('data-lazy-src');
      img.removeAttribute('data-lazy-srcset');
    }

    if (!('IntersectionObserver' in window)) {
      images.forEach(promote);
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        promote(entry.target);
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '200px 0px' });

    images.forEach(function (img) { observer.observe(img); });
  }

  // Lo script è deferred e posizionato in fondo al body: sui documenti più
  // pesanti l'evento DOMContentLoaded può già essere passato quando questo
  // script viene eseguito. Se il documento è già pronto, avvia subito;
  // altrimenti attendi l'evento come fallback.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Gallerie del sistema location: ogni gruppo cresce in proporzione alla sua
  // larghezza, cosi' la riga riempie sempre il contenitore. Senza questo, lo
  // script delle gallerie del vecchio tema restringe le righe una seconda volta
  // e le foto restano strette, attaccate a sinistra.
  var groups = document.querySelectorAll('.lake-wedding-portfolio .gallery-group, #pg-20-2 .tiled-gallery .gallery-group');
  Array.prototype.forEach.call(groups, function (group) {
    var w = parseFloat(group.style.width);
    if (w > 0) group.style.flex = w + ' 1 0px';
  });
  // Una foto non si mostra mai piu' grande del suo file (Simone, giovedi' 26 novembre 2026: niente foto sgranate). Nelle gallerie e
  // nelle foto accanto al testo, la foto che non ha un file piu' grande resta alla sua misura vera, centrata. La foto in cima ha
  // le sue regole nei fogli.
  function nonIngrandire(img) {
    if (!img.naturalWidth || img.classList.contains('lake-wedding-hero-image')) return;
    if (/^data:/.test(img.currentSrc || img.src)) return;
    // solo se la foto sarebbe ingrandita di 1,1 volte o piu': sotto, le righe delle gallerie restano piene
    img.style.maxWidth = '';
    img.style.display = '';
    if (img.getBoundingClientRect().width < img.naturalWidth * 1.09) return;
    img.style.maxWidth = img.naturalWidth + 'px';
    img.style.display = 'block';
    img.style.marginLeft = 'auto';
    img.style.marginRight = 'auto';
  }
  var foto = document.querySelectorAll('.tiled-gallery img, .lake-editorial-media img, img.lake-editorial-image');
  Array.prototype.forEach.call(foto, function (img) {
    img.addEventListener('load', function () { nonIngrandire(img); });
    if (img.complete) nonIngrandire(img);
  });
  // se la finestra cambia larghezza (telefono girato, finestra allargata) la misura si ricontrolla
  var attesa;
  window.addEventListener('resize', function () {
    clearTimeout(attesa);
    attesa = setTimeout(function () { Array.prototype.forEach.call(foto, nonIngrandire); }, 200);
  });
}());
