/* HyperPartner demo v21 — the page under the scene: the belt of sources, what enters the
   screen, and the request by INN. Carried over from v20 app.js (minis, lead); the scene itself lives in module.js, this file
   only takes from it what the request needs (window.HP_SCENE: the open document, nb, the goal of Metrika, reduce).
   Deep links for still pictures: ?inn=<digits>&mail=<address>&sent=1; ?static=1 shows everything at once. */
(function () {
  'use strict';
  var CFG = window.HP_CONFIG || {}, SC = window.HP_SCENE || {}, NB = ' ';
  var q = new URLSearchParams(location.search);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = !!SC.reduce || window.matchMedia('(prefers-reduced-motion: reduce)').matches, STATIC = q.get('static') === '1';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var goal = SC.goal || function () {};
  var docId = SC.docId || function () { return ''; };

  /* ---------- the belt of sources, what enters the screen (v23: the dotted scenes of the steps are gone — the steps carry
     contour drawings in index.html, drawn in by sections.css when their plate is seen) ---------- */
  (function reveal() {
    /* the belt runs by half its width: its list is doubled, the copy is not read twice by a screen reader */
    var belt = $('#belt');
    if (belt) belt.insertAdjacentHTML('beforeend', belt.innerHTML.replace(/<li>/g, '<li aria-hidden="true">'));
    /* a block rises into its place when it enters the screen. The hidden start is set only here (class rv-on), so without
       this script nothing stays invisible */
    var show = function (n) { n.classList.add('seen'); };
    if (reduce || STATIC || !window.IntersectionObserver) { $$('.rv').forEach(show); return; }
    document.documentElement.classList.add('rv-on');
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { show(x.target); io.unobserve(x.target); } });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    $$('.rv').forEach(function (n) { io.observe(n); });
    /* v24 (TASK-UI-V24-B п. A): the endless cycle of a drawing runs only while its plate is on the screen (sections.css
       «the drawings live»): off the screen it is paused, so three SVG with a glow do not repaint for nobody */
    var live = new IntersectionObserver(function (en) {
      en.forEach(function (x) { x.target.classList.toggle('live', x.isIntersecting); });
    });
    $$('.step').forEach(function (n) { live.observe(n); });
  })();


  /* ---------- the request by INN (the logic of v20, the same as in v15 and v16) ---------- */
  (function lead() {
    var card = $('#leadCard'), form = $('#leadForm'), inn = $('#inn'), badge = $('#innB'), mail = $('#mail'), agree = $('#agree'), ads = $('#agreeAds'), sent = $('#sent');
    if (!form) return;
    var btn = $('.btn', form), trap = form.querySelector('[name="company_extra"]'), nameF = form.querySelector('[name="name"]');
    /* with JavaScript the form checks itself (the control digit of an INN is beyond a pattern) and sends by fetch */
    form.noValidate = true;
    if (CFG.leadEndpoint) form.action = CFG.leadEndpoint;
    if (CFG.policyUrl) $$('[data-pol]').forEach(function (a) { a.href = CFG.policyUrl; });
    if (CFG.consentUrl) $$('[data-consent]').forEach(function (a) { a.href = CFG.consentUrl; });
    var BAD = 'Проверьте цифры ИНН';
    function innCheck(v) {
      var s = v.replace(/\D/g, ''); if (s.length !== 10 && s.length !== 12) return { valid: false };
      var n = s.split('').map(Number), cd = function (c) { return c.reduce(function (a, k, i) { return a + k * n[i]; }, 0) % 11 % 10; };
      if (s.length === 10) return { valid: cd([2, 4, 10, 3, 5, 9, 4, 6, 8]) === n[9], type: 'компании' };
      return { valid: cd([7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === n[10] && cd([3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === n[11], type: 'ИП' };
    }
    function err(id, node, text) {
      $('#' + id).textContent = text;
      if (node) { if (text) node.setAttribute('aria-invalid', 'true'); else node.removeAttribute('aria-invalid'); }
    }
    /* the field answers while the digits are typed: how many of ten are in, then whether the control digit agrees */
    function upd() {
      var s = inn.value = inn.value.replace(/\D/g, '').slice(0, 12), c = innCheck(s);
      badge.className = 'inn-b' + (c.valid ? ' ok' : s.length === 12 || (s.length === 10 && document.activeElement !== inn) ? ' bad' : '');
      badge.textContent = !s.length ? '' : c.valid ? 'ИНН ' + c.type : s.length === 12 ? 'ошибка в цифрах' : s.length === 11 ? 'у ИП 12 цифр' : s.length === 10 ? '' : s.length + ' из 10';
      if (c.valid) err('innE', inn, '');
      return c;
    }
    inn.addEventListener('input', upd);
    /* ten digits with a wrong control digit may still become an entrepreneur's twelve: the remark waits for blur */
    inn.addEventListener('blur', function () { var s = inn.value, c = innCheck(s); if (s.length === 10 && !c.valid) { badge.className = 'inn-b bad'; badge.textContent = 'ошибка в цифрах'; } });
    mail.addEventListener('input', function () { err('mailE', mail, ''); });
    /* the two consents (the customer's lawyers, 11.12.2026): nothing is ticked beforehand; the consent to advertising can be
       given only after the consent to the processing — without it the second box is closed and empty. A tap on the closed
       box points at the first one (no words: the first box answers with a ring) */
    function syncAds() {
      var on = agree.checked;
      ads.disabled = !on; if (!on) ads.checked = false;
      ads.parentNode.classList.toggle('off', !on);
    }
    agree.addEventListener('change', function () { err('agreeE', agree, ''); syncAds(); });
    ads.parentNode.addEventListener('click', function (e) {
      if (!ads.disabled || reduce) return;
      e.preventDefault(); agree.classList.remove('ask'); void agree.offsetWidth; agree.classList.add('ask');
    });
    /* a page restored by the browser (back, a soft reload) may bring old ticks with it: the rule is applied again */
    window.addEventListener('pageshow', syncAds);
    syncAds();
    function done(num, email) {
      card.dataset.state = 'sent';
      sent.innerHTML = '<h3 tabindex="-1">Запрос по' + NB + 'ИНН ' + esc(num) + ' принят</h3><p>Собираем сведения из' + NB + 'открытых источников и' + NB + 'готовим пять идей автоматизации.</p>' +
        '<p>Страницу можно закрыть: PDF придёт на' + NB + '<b>' + esc(email) + '</b></p><button type="button" id="another">Отправить другой ИНН</button>';
      $('h3', sent).focus({ preventScroll: true });
      $('#another').addEventListener('click', function () { card.dataset.state = 'ask'; inn.value = ''; upd(); inn.focus(); });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); if (btn.disabled) return;
      var c = upd(), s = inn.value, email = mail.value.trim(), okMail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), okAgree = agree.checked;
      err('innE', inn, c.valid ? '' : s.length === 10 || s.length === 12 ? BAD : 'Введите 10 цифр ИНН');
      err('mailE', mail, okMail ? '' : 'Проверьте адрес почты');
      err('agreeE', agree, okAgree ? '' : 'Нужно ваше согласие');
      err('sendE', null, '');
      /* the first field with a remark gets the focus: the keyboard and a screen reader start where the fix is */
      var first = !c.valid ? inn : !okMail ? mail : !okAgree ? agree : null; if (first) { first.focus(); return; }
      btn.disabled = true; var t0 = Date.now();
      var ok = function () { setTimeout(function () { btn.disabled = false; goal('hp_lead_sent'); done(s, email); }, Math.max(0, (reduce ? 0 : 600) - (Date.now() - t0))); };
      var fail = function () { btn.disabled = false; err('sendE', null, 'Не удалось отправить'); };
      /* the body of the customer's /submit (lead_form.py): urlencoded name, email, consent; company_extra is its trap for bots;
         consent_ads — 1 when the visitor has also agreed to advertising, 0 otherwise */
      var body = new URLSearchParams();
      body.set('name', 'ИНН ' + s); body.set('email', email); body.set('consent', '1'); body.set('consent_ads', ads.checked ? '1' : '0'); body.set('inn', s); body.set('doc', docId()); body.set('page', location.href.split('#')[0]);
      q.forEach(function (v, k) { if (k.indexOf('utm_') === 0 || k === 'yclid') body.set(k, v); });
      body.set('company_extra', trap ? trap.value : '');
      if (nameF) nameF.value = 'ИНН ' + s;
      if (!CFG.leadEndpoint) { console.info('[HyperPartner demo] lead (demo mode, not sent):', body.toString()); ok(); return; }
      /* a urlencoded body is a «simple» request: no preflight, the answer only needs Access-Control-Allow-Origin */
      fetch(CFG.leadEndpoint, { method: 'POST', body: body, headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { if (!r.ok || !j || j.ok !== true) throw new Error('lead ' + r.status); }); })
        .then(ok, fail);
    });
    /* deep links for still pictures: ?inn=digits&mail=address&sent=1 */
    if (q.has('inn')) { inn.value = q.get('inn'); upd(); }
    if (q.has('mail')) mail.value = q.get('mail');
    if (q.get('sent') === '1' && q.has('inn')) done(inn.value, q.get('mail') || 'name@company.ru');
  })();
})();
