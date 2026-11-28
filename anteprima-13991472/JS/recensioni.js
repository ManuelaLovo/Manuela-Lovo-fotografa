(function () {
  'use strict';
  // Blocco recensioni, come sul sito Di Nucci (richiesta di Simone, 12/11/2026).
  // - Le schede scorrono da sole in un nastro continuo, se non stanno tutte nella riga.
  // - Computer: animazione CSS. Si ferma mentre il blocco ha il fuoco, mentre si tiene
  //   premuto il mouse e mentre una recensione e' aperta.
  // - Telefono: il nastro si trascina col dito e intanto avanza da solo; tenendo premuto
  //   due secondi si ferma.
  // - «Leggi tutta» compare solo se il testo e' tagliato e apre la recensione intera in un
  //   riquadro sotto la scheda. Si chiude con la X, con Esc o toccando fuori.
  // Le schede e i testi interi stanno gia' nell'HTML: senza script resta una riga da scorrere a mano.

  var boxes = Array.prototype.slice.call(document.querySelectorAll('.recensioni-google'));
  if (!boxes.length) return;

  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = window.matchMedia('(max-width: 780px)');
  var SPEED = 60;          // pixel al secondo
  var LONG_PRESS = 2000;   // millisecondi

  // ---------- riquadro della recensione intera (uno per pagina) ----------
  var reader = document.createElement('div');
  reader.className = 'recensioni-google-reader';
  reader.id = 'recensioni-google-reader';
  reader.hidden = true;
  reader.setAttribute('aria-live', 'polite');
  var closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'recensioni-google-chiudi';
  closeBtn.setAttribute('aria-label', en ? 'Close the full review' : 'Chiudi la recensione intera');
  closeBtn.textContent = '×';
  var readerBody = document.createElement('div');
  readerBody.className = 'recensioni-google-reader-corpo';
  reader.appendChild(closeBtn);
  reader.appendChild(readerBody);
  document.body.appendChild(reader);

  var openState = null; // { box, card, btn }

  function placeReader(card) {
    var r = card.getBoundingClientRect();
    var gutter = 12;
    var width = Math.min(r.width, window.innerWidth - gutter * 2);
    var left = Math.min(Math.max(r.left, gutter), window.innerWidth - width - gutter);
    reader.style.top = (r.bottom + window.pageYOffset + 8) + 'px';
    reader.style.left = (left + window.pageXOffset) + 'px';
    reader.style.width = width + 'px';
  }

  function openReader(box, card, btn) {
    if (openState) openState.btn.setAttribute('aria-expanded', 'false');
    readerBody.innerHTML = '';
    ['.recensioni-google-top', '.recensioni-google-testo'].forEach(function (sel) {
      var el = card.querySelector(sel);
      if (el) readerBody.appendChild(el.cloneNode(true));
    });
    openState = { box: box, card: card, btn: btn };
    btn.setAttribute('aria-expanded', 'true');
    box.classList.add('is-paused', 'has-open-review');
    placeReader(card);
    reader.hidden = false;
    closeBtn.focus({ preventScroll: true });
  }

  function closeReader(restoreFocus) {
    if (!openState) return;
    var s = openState;
    openState = null;
    reader.hidden = true;
    s.btn.setAttribute('aria-expanded', 'false');
    s.box.classList.remove('has-open-review');
    if (restoreFocus && s.btn.isConnected) s.btn.focus({ preventScroll: true });
    window.setTimeout(function () {
      if (!openState && !s.box.contains(document.activeElement)) s.box.classList.remove('is-paused');
    }, 350);
  }

  closeBtn.addEventListener('click', function (e) { closeReader(e.detail === 0); });
  document.addEventListener('pointerdown', function (e) {
    if (!openState || reader.contains(e.target)) return;
    if (e.target.closest && e.target.closest('.recensioni-google-apri')) return;
    closeReader(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openState) closeReader(true);
  });

  // ---------- un blocco recensioni ----------
  function setup(box) {
    var track = box.querySelector('.recensioni-google-track');
    if (!track) return;
    var originals = Array.prototype.slice.call(track.querySelectorAll('.recensioni-google-card'));
    if (!originals.length) return;

    // Le schede entrano in un nastro interno: il contenitore taglia, il nastro scorre.
    var belt = document.createElement('div');
    belt.className = 'recensioni-google-nastro';
    originals.forEach(function (card) { belt.appendChild(card); });
    track.appendChild(belt);
    box.classList.add('recensioni-google--pronto');

    originals.forEach(function (card) {
      var btn = card.querySelector('.recensioni-google-apri');
      if (!btn) return;
      btn.setAttribute('aria-controls', 'recensioni-google-reader');
      btn.setAttribute('aria-expanded', 'false');
    });

    var clones = [];
    var looping = false;
    var frame = null, last;
    var resumeTimer = null, pressTimer = null, guardTimer = null;
    var pointerId = null, pointerActive = false, longPress = false, suppressClick = false;

    function updateOverflow() {
      Array.prototype.forEach.call(belt.querySelectorAll('.recensioni-google-card'), function (card) {
        var text = card.querySelector('.recensioni-google-testo');
        var btn = card.querySelector('.recensioni-google-apri');
        if (text && btn) btn.hidden = text.scrollHeight <= text.clientHeight + 1;
      });
    }

    function naturalWidth() {
      var w = 0;
      originals.forEach(function (card) { w += card.offsetWidth + 16; });
      return w;
    }

    function setLoop(on) {
      if (on === looping) return;
      looping = on;
      if (on) {
        originals.forEach(function (card) {
          var clone = card.cloneNode(true);
          clone.setAttribute('aria-hidden', 'true');
          clone.setAttribute('data-clone', '');
          Array.prototype.forEach.call(clone.querySelectorAll('a, button'), function (c) { c.tabIndex = -1; });
          belt.appendChild(clone);
          clones.push(clone);
        });
      } else {
        clones.forEach(function (c) { c.remove(); });
        clones = [];
        track.scrollLeft = 0;
      }
      box.classList.toggle('is-loop', on);
    }

    function refresh() {
      // Il nastro gira solo se le schede non stanno tutte nella riga.
      var need = !reduced && naturalWidth() - 16 > track.clientWidth + 4;
      setLoop(need);
      if (looping) belt.style.setProperty('--recensioni-durata', Math.max(20, Math.round(naturalWidth() / SPEED)) + 's');
      updateOverflow();
      if (openState && openState.box === box) placeReader(openState.card);
      restartAuto();
    }

    // --- telefono: avanzamento automatico spostando lo scorrimento ---
    function normalize() {
      if (!looping || !mobile.matches) return;
      var half = belt.scrollWidth / 2;
      if (!half) return;
      while (track.scrollLeft >= half) track.scrollLeft -= half;
    }

    function tick(ts) {
      if (last === undefined) last = ts;
      var dt = Math.min(ts - last, 64);
      last = ts;
      if (looping && mobile.matches && !document.hidden && !pointerActive && !box.classList.contains('is-paused')) {
        track.scrollLeft += SPEED * (dt / 1000);
        normalize();
      }
      frame = window.requestAnimationFrame(tick);
    }

    function restartAuto() {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null; last = undefined;
      if (!looping || !mobile.matches || reduced) return;
      frame = window.requestAnimationFrame(tick);
    }

    function pause() {
      window.clearTimeout(resumeTimer);
      box.classList.add('is-paused');
    }

    function resume(delay, force) {
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(function () {
        if (box.classList.contains('has-open-review')) return;
        if (!force && box.contains(document.activeElement)) return;
        box.classList.remove('is-paused');
      }, delay === undefined ? 900 : delay);
    }

    track.addEventListener('click', function (e) {
      var btn = e.target.closest('.recensioni-google-apri');
      if (!btn) return;
      openReader(box, btn.closest('.recensioni-google-card'), btn);
    });

    box.addEventListener('focusin', function () {
      if (mobile.matches && pointerActive) return;
      pause();
    });
    box.addEventListener('focusout', function (e) {
      if (box.contains(e.relatedTarget)) return;
      resume();
    });

    track.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary) return;
      if (!mobile.matches || e.pointerType === 'mouse') { pause(); return; }
      window.clearTimeout(pressTimer);
      window.clearTimeout(guardTimer);
      suppressClick = false;
      pointerId = e.pointerId;
      pointerActive = true;
      longPress = false;
      var x = e.clientX, y = e.clientY;
      track.onpointermove = function (ev) {
        if (ev.pointerId !== pointerId) return;
        if (Math.sqrt(Math.pow(ev.clientX - x, 2) + Math.pow(ev.clientY - y, 2)) > 10) window.clearTimeout(pressTimer);
      };
      pressTimer = window.setTimeout(function () {
        if (!pointerActive) return;
        longPress = true;
        suppressClick = true;
        pause();
      }, LONG_PRESS);
    });

    function finishPointer(e) {
      if (!mobile.matches || e.pointerType === 'mouse') { resume(300); return; }
      if (e.pointerId !== pointerId) return;
      window.clearTimeout(pressTimer);
      track.onpointermove = null;
      pointerActive = false;
      pointerId = null;
      normalize();
      if (longPress) {
        resume(120, true);
        guardTimer = window.setTimeout(function () { suppressClick = false; }, 500);
      }
      longPress = false;
    }
    track.addEventListener('pointerup', finishPointer);
    track.addEventListener('pointercancel', finishPointer);
    track.addEventListener('click', function (e) {
      if (!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(refresh, 150);
    }, { passive: true });
    if (mobile.addEventListener) mobile.addEventListener('change', function () { track.scrollLeft = 0; refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    refresh();
  }

  boxes.forEach(setup);
}());
