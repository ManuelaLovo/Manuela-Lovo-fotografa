// Modulo della pagina Contatti: invio con EmailJS al posto del vecchio WordPress (che non risponde piu').
// Le tre chiavi qui sotto sono PUBBLICHE, fatte per stare nella pagina. La chiave privata non va mai qui.
(function () {
  'use strict';
  var CFG = window.MODULO_EMAILJS || {
    publicKey: 'Wuq3YTulGYdB3rZq1', // EmailJS > Account > General > Public Key
    serviceId: 'service_pkvaqsn', // EmailJS > Email Services > Service ID
    templateId: 'template_9iu5q9e' // EmailJS > Email Templates > Template ID
  };
  var form = document.querySelector('form.wpcf7-form');
  if (!form) return;
  var esito = form.querySelector('.wpcf7-response-output');
  var pulsante = form.querySelector('input[type="submit"]');
  var consenso = form.elements['informativa-privacy'];
  var inCorso = false;

  // Campo trappola per i robot: le persone non lo vedono
  var trappola = document.createElement('input');
  trappola.type = 'text'; trappola.name = 'sito_web'; trappola.tabIndex = -1; trappola.autocomplete = 'off';
  trappola.setAttribute('aria-hidden', 'true');
  trappola.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;';
  form.appendChild(trappola);

  esito.removeAttribute('aria-hidden');
  esito.setAttribute('role', 'status');
  function mostra(testo, ok) {
    esito.classList.remove('wpcf7-display-none');
    esito.style.cssText = 'display:block;margin:16px 0 0;padding:12px;border:2px solid ' + (ok ? '#398f14' : '#c0392b') + ';';
    esito.textContent = testo;
  }
  function valore(nome) { return form.elements[nome].value.trim(); }
  function errore() { mostra('Invio non riuscito. Chiamami o scrivimi su WhatsApp al 347 479 9390.', false); }

  // In cattura sul documento: arriva prima del vecchio codice di WordPress e lo ferma
  document.addEventListener('submit', function (e) {
    if (e.target !== form) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (inCorso) return;
    var email = form.elements['your-email'];
    if (!valore('your-name')) { mostra('Scrivi il tuo nome.', false); form.elements['your-name'].focus(); return; }
    if (!valore('your-email') || !email.checkValidity()) { mostra('Scrivi un indirizzo e-mail valido.', false); email.focus(); return; }
    if (!consenso.checked) { mostra('Per inviare il messaggio devi accettare l\'informativa sulla privacy.', false); consenso.focus(); return; }
    if (trappola.value) { mostra('Messaggio inviato, grazie.', true); return; }
    if (!CFG.publicKey || !CFG.serviceId || !CFG.templateId) { console.error('EmailJS non configurato (JS/modulo-contatti.js)'); errore(); return; }
    inCorso = true;
    pulsante.disabled = true;
    mostra('Invio in corso...', true);
    fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: CFG.serviceId, template_id: CFG.templateId, user_id: CFG.publicKey,
        template_params: {
          nome: valore('your-name'), email: valore('your-email'), telefono: valore('your-tel') || 'non indicato',
          messaggio: valore('your-message') || 'nessun messaggio',
          data: new Date().toLocaleString('it-IT', { timeZone: 'Europe/Rome' })
        }
      })
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(r.status + ' ' + t); });
      form.reset();
      mostra('Messaggio inviato, grazie.', true);
    }).catch(function (err) { console.error('EmailJS', err); errore(); })
      .then(function () { inCorso = false; pulsante.disabled = false; });
  }, true);
})();
