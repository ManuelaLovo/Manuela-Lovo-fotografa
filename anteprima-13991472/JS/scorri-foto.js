(function () {
  'use strict';
  // Foto in scorrimento (css/scorri-foto.css). Il dito scorre da solo; qui ci sono le frecce e la tastiera
  // (freccia destra e sinistra, Inizio, Fine) e le foto vicine si caricano un attimo prima di vederle.
  var fermo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  Array.prototype.forEach.call(document.querySelectorAll('[data-scorri-foto]'), function (box) {
    var nastro = box.querySelector('.scorri-foto-nastro');
    if (!nastro) return;
    var foto = Array.prototype.slice.call(nastro.children);

    var fermate = foto.filter(function (f) { return f.hasAttribute('data-fermata'); });
    function inizio(f) { return f.offsetLeft - foto[0].offsetLeft; }
    function fine() { return nastro.scrollWidth - nastro.clientWidth; }
    function vai(x) { nastro.scrollTo({ left: x, behavior: fermo ? 'auto' : 'smooth' }); }
    function muovi(verso) {
      var ora = nastro.scrollLeft, larga = nastro.clientWidth, x, p;
      if (fermate.length) { // solo i punti dove le foto si vedono intere
        p = fermate.map(inizio).filter(function (q) { return verso > 0 ? q > ora + 4 : q < ora - 4; });
        x = verso > 0 ? Math.min.apply(null, p.concat(fine())) : Math.max.apply(null, p.concat(0));
      } else if (verso > 0) { // avanti di quanto si vede: si riparte dalla prima foto rimasta tagliata
        p = foto.filter(function (f) { return inizio(f) + f.offsetWidth > ora + larga + 6 && inizio(f) > ora + 4; }).map(inizio);
        x = Math.min.apply(null, p.concat(fine()));
      } else {
        p = foto.map(inizio).filter(function (q) { return q >= ora - larga && q < ora - 4; });
        x = ora - larga <= 0 ? 0 : Math.min.apply(null, p.concat(ora));
      }
      vai(Math.max(0, Math.min(x, fine())));
    }
    function freccia(classe, nome, d, verso) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'scorri-foto-freccia ' + classe;
      b.setAttribute('aria-label', nome);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>';
      b.addEventListener('click', function () { muovi(verso); });
      box.appendChild(b);
      return b;
    }
    var prima = freccia('scorri-foto-prima', 'Foto precedenti', 'M15 4l-8 8 8 8', -1);
    var dopo = freccia('scorri-foto-dopo', 'Foto successive', 'M9 4l8 8-8 8', 1);

    function aggiorna() {
      var ora = nastro.scrollLeft, larga = nastro.clientWidth;
      prima.setAttribute('aria-disabled', String(ora <= 2));
      dopo.setAttribute('aria-disabled', String(ora >= nastro.scrollWidth - larga - 2));
      if (!vicino) return;
      foto.forEach(function (f) {
        if (f.offsetLeft - foto[0].offsetLeft > ora + larga * 3) return;
        var img = f.tagName === 'IMG' ? f : f.querySelector('img');
        if (img && img.loading === 'lazy') img.loading = 'eager';
      });
    }
    var vicino = !('IntersectionObserver' in window);
    if (!vicino) {
      var occhio = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting) return;
        vicino = true; occhio.disconnect(); aggiorna();
      }, { rootMargin: '600px 0px' });
      occhio.observe(box);
    }
    nastro.addEventListener('scroll', aggiorna, { passive: true });
    window.addEventListener('resize', aggiorna);
    nastro.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      // con il riquadro grande della foto aperto le frecce sono sue
      if (document.querySelector('.jp-carousel-wrap') && getComputedStyle(document.querySelector('.jp-carousel-wrap')).display !== 'none') return;
      if (e.key === 'ArrowRight') muovi(1);
      else if (e.key === 'ArrowLeft') muovi(-1);
      else if (e.key === 'Home') vai(0);
      else if (e.key === 'End') vai(nastro.scrollWidth);
      else return;
      e.preventDefault();
    });
    aggiorna();
  });
})();
