/* HyperPartner demo module v14 — the block under the scene: a PDF with growth points by a company INN (10 digits, an
   entrepreneur's — 12; the control digit is checked while it is typed) and an e-mail. An empty HP_CONFIG.leadEndpoint is
   the demo mode: nothing is sent. The form itself (look A) is in index.html, so it is seen and filled without JavaScript;
   this file improves it and, for ?lead=b|c, moves the same fields into its own look (the customer picks one by pictures).
   Deep links for still pictures: ?inn=<digits>&mail=<address>&sent=1. Loaded after module.js (helpers in window.HP_SCENE). */
(function () {
  'use strict';
  var CFG = window.HP_CONFIG || {}, SC = window.HP_SCENE, esc = window.HP_PAPER.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var q = new URLSearchParams(location.search);
  var NB = ' ', nb = SC.nb, goal = SC.goal, reduce = SC.reduce, phone = SC.phone, ICON = { ok: SC.okIcon };
  function D() { return { id: SC.docId() }; }
  /* module nb() binds short prepositions; the block's texts also have «без», «для», «при», «что» — they must not hang at a line end */
  function t(s) { return nb(s).replace(/(^|[\s(«])(без|для|при|под|над|про|что|или)\s+(?=\S)/gi, '$1$2' + NB); }

  /* ---------- three looks of the block: A is the markup of index.html, B and C are built here around the same nodes ---------- */
  var V = /^[abc]$/.test(q.get('lead') || '') ? q.get('lead') : 'a';
  /* line icons of one stroke: the stroke does not scale with the icon size (vector-effect in lead.css) */
  var IC = {
    src: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
    vac: '<rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M9 7V5.5c0-.8.7-1.5 1.5-1.5h3c.8 0 1.5.7 1.5 1.5V7M3.5 12.5h17"/>',
    rev: '<path d="M4.5 5h15v10.5H10l-4.5 4v-4h-1z"/><path d="M8.5 9h7M8.5 12h4.5"/>',
    rep: '<path d="M4 20h16M7 16.5v-4M12 16.5V7M17 16.5v-7"/>',
    match: '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/><path d="M9.5 7H14a3 3 0 0 1 3 3v4.5M14.5 17H10a3 3 0 0 1-3-3V9.5"/>',
    pdf: '<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4M9 12h6M9 15.5h6"/>',
    arr: '<path d="M4 12h15M14 7l5 5-5 5"/>'
  };
  function ic(k) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
  var H = 'Получите PDF с точками роста вашей компании';
  function head(p) { return '<div class="ld-head"><h2 class="ld-h" id="leadH">' + t(H) + '</h2>' + (p ? '<p class="ld-p">' + t(p) + '</p>' : '') + '</div>'; }

  /* B — the path and one line: three steps with arrows, then one wide input panel. The phrase is shorter here:
     the steps already tell where the data comes from, the same sense twice on one screen is not wanted */
  function viewB() {
    var steps = [['src', 'Вакансии, отзывы, отчётность', 'Всё берётся только из открытых источников'], ['match', 'Сопоставление с отраслью', 'Сверяем находки с процессами вашей отрасли'], ['pdf', 'PDF с пятью идеями', 'Что автоматизировать именно в вашей компании']];
    return head('Укажите ИНН — остальное цифровые сотрудники найдут сами.') +
      '<div class="lb-path">' + steps.map(function (s, i) {
        return (i ? '<i class="lb-arr" aria-hidden="true">' + ic('arr') + '</i>' : '') + '<div class="lb-step"><i class="lb-ic">' + ic(s[0]) + '</i><div><b>' + t(s[1]) + '</b><span>' + t(s[2]) + '</span></div></div>';
      }).join('') + '</div><i data-slot></i>';
  }
  /* C — tiles: the heading, three sources (what is taken from each), the result, and the form tile on the full height */
  function viewC() {
    var src = [['vac', 'Вакансии', 'На какую ручную работу вы нанимаете людей'], ['rev', 'Отзывы', 'Где процессы дают сбой'], ['rep', 'Отчётность', 'Масштаб и динамика компании']];
    return '<div class="tile lc-t"><h2 class="ld-h" id="leadH">' + t(H) + '</h2><p class="ld-p">' + t('Цифровые сотрудники соберут сведения из открытых источников') + '</p></div>' +
      src.map(function (s) { return '<div class="tile lc-s">' + ic(s[0]) + '<div><b class="lc-w">' + s[1] + '</b><span class="lc-c">' + t(s[2]) + '</span></div></div>'; }).join('') +
      '<div class="tile lc-res"><b class="lc-n">5</b><span class="lc-rt"><b>идей автоматизации</b><span>' + t('В PDF — именно для вашей компании') + '</span></span></div><i data-slot></i>';
  }
  function el(cls) { var d = document.createElement('div'); d.className = cls; return d; }
  function build() {
    var lead = $('#lead'), card = $('.lead-card', lead);
    lead.classList.add('lead-' + V);
    if (V === 'a') return;
    /* the form and its state leave the card whole (the same nodes: names, attributes, typed text stay), the card gets the look */
    var r = $('.lead-r', card), form = $('#leadForm', r);
    r.parentNode.removeChild(r);
    card.innerHTML = V === 'b' ? viewB() : viewC();
    if (V === 'b') {
      /* one row: the INN, the e-mail, the button and the message at it; under the panel — the consent and the promise */
      var panel = el('lb-panel'), under = el('lb-under');
      [$('.lf-inn', form), $('.lf-mail', form), $('.btn', form), $('.lf-msg', form)].forEach(function (n) { panel.appendChild(n); });
      [$('.chk', form), $('.safe', form)].forEach(function (n) { under.appendChild(n); });
      form.insertBefore(under, form.firstChild); form.insertBefore(panel, under);
    } else r.className += ' tile lc-f';
    var slot = $('[data-slot]', card); slot.parentNode.replaceChild(r, slot);
  }

  /* ---------- the analyst form: a company INN is 10 digits (an entrepreneur's — 12), the control digit is checked while typing ---------- */
  function innCheck(v) {
    var s = v.replace(/\D/g, '');
    if (s.length !== 10 && s.length !== 12) return { valid: false, type: '' };
    var n = s.split('').map(Number), cd = function (c) { return c.reduce(function (a, k, i) { return a + k * n[i]; }, 0) % 11 % 10; };
    if (s.length === 10) return { valid: cd([2, 4, 10, 3, 5, 9, 4, 6, 8]) === n[9], type: 'компании' };
    return { valid: cd([7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === n[10] && cd([3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === n[11], type: 'ИП' };
  }
  function bindLead() {
    var lead = $('#lead'), card = $('.lead-card', lead), form = $('#leadForm'), inn = $('#inn'), badge = $('#innB'), mail = $('#mail'), agree = $('#agree'), mon = $('#mon');
    var btn = $('.btn', form), trap = form.querySelector('[name="company_extra"]'), nameF = form.querySelector('[name="name"]');
    /* the remarks are one line on a 320 px phone: each has a reserved line under its field, a longer text would push the form */
    var BAD = 'Проверьте цифры ИНН';
    /* with JavaScript the form checks itself (the INN control digit is beyond a pattern) and sends by fetch */
    form.noValidate = true;
    if (CFG.leadEndpoint) form.action = CFG.leadEndpoint;
    if (CFG.policyUrl) [].forEach.call(document.querySelectorAll('[data-pol]'), function (a) { a.href = CFG.policyUrl; });
    function err(id, input, text) {
      $('#' + id).textContent = text;
      if (input) { input.classList.toggle('bad', !!text); if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
    }
    /* the field answers while the digits are typed: how many of ten are in, then — whether the control digit agrees */
    function upd() {
      var s = inn.value.replace(/\D/g, '').slice(0, 12);
      if (inn.value !== s) inn.value = s;
      var c = innCheck(s);
      badge.className = 'inn-b' + (c.valid ? ' ok' : s.length === 12 ? ' bad' : '') + (s.length ? '' : ' off');
      if (!s.length) badge.textContent = '';
      else if (c.valid) badge.innerHTML = ICON.ok + 'ИНН ' + c.type;
      else if (s.length === 12) badge.textContent = 'ошибка в цифрах';
      else if (s.length === 11) badge.textContent = 'у ИП 12 цифр';      /* an entrepreneur on the way to his twelve digits */
      else badge.textContent = s.length + ' из 10';
      /* ten digits with a wrong control digit may still become an entrepreneur's twelve: the remark waits for blur or submit */
      err('innE', inn, s.length === 12 && !c.valid ? BAD : '');
      return c;
    }
    inn.addEventListener('input', upd);
    inn.addEventListener('blur', function () { var s = inn.value, c = innCheck(s); if (s.length === 10 && !c.valid) { badge.className = 'inn-b bad'; badge.textContent = 'ошибка в цифрах'; err('innE', inn, BAD); } });
    mail.addEventListener('input', function () { if (mail.classList.contains('bad') && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail.value.trim())) err('mailE', mail, ''); });
    agree.addEventListener('change', function () { if (agree.checked) err('agreeE', agree, ''); });

    /* after the start the form gives its place to the state of the request: what goes on now and what waits.
       Where the PDF goes is said by the note under the card, so the two do not repeat each other */
    function monitor(num, email) {
      lead.dataset.state = 'sent';
      /* «по ИНН» stays together, the number may go to the next line: on a phone «Запрос по ИНН / 7726056782 принят» */
      mon.innerHTML = '<h3 tabindex="-1">Запрос по' + NB + 'ИНН ' + esc(num) + ' принят</h3><ul class="mon-l">' +
        '<li class="now"><i class="ci"></i><span>' + t('Собираем сведения из открытых источников') + '</span></li>' +
        '<li class="wait"><i class="ci"></i><span>' + t('Готовим пять идей автоматизации') + '</span></li></ul>' +
        '<div class="mon-f"><button type="button" class="mon-again" id="monAgain">Отправить другой ИНН</button></div>';
      toast(true, email);
    }
    /* the note after sending: in the flow right under the card, so it never covers the state of the request or the
       «another INN» button; it stays until it is closed (its cross or Esc) — role=alert, nothing hides it by a timer */
    var note = null;
    function toast(on, email) {
      if (on) {
        if (!note) {
          note = document.createElement('div'); note.id = 'leadToast'; note.className = 'toast'; note.setAttribute('role', 'alert');
          card.parentNode.insertBefore(note, card.nextSibling);
          note.addEventListener('click', function (e) { if (e.target.closest('.toast-x')) toast(false); });
        }
        note.hidden = false;
        note.innerHTML = '<i class="toast-i">' + ICON.ok + '</i><p><b>Спасибо за' + NB + 'запрос</b><span>' +
          t('Страницу можно закрыть: PDF придёт на ') + '<b class="toast-m">' + esc(email) + '</b></span></p>' +
          '<button type="button" class="toast-x" aria-label="Закрыть уведомление"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>';
        note.classList.remove('on'); void note.offsetWidth; note.classList.add('on');
      } else if (note && !note.hidden) {
        var back = note.contains(document.activeElement);
        note.hidden = true; note.classList.remove('on');
        if (back) { var a = $('#monAgain'); if (a) a.focus(); }
      }
    }
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && note && !note.hidden) toast(false); });
    mon.addEventListener('click', function (e) { if (!e.target.closest('#monAgain')) return; toast(false); lead.dataset.state = 'ask'; inn.value = ''; upd(); inn.focus(); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (btn.disabled) return;
      var c = upd(), s = inn.value, email = mail.value.trim(), okMail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), okAgree = agree.checked;
      err('innE', inn, c.valid ? '' : s.length === 10 || s.length === 12 ? BAD : 'Введите 10 цифр ИНН');
      err('mailE', mail, okMail ? '' : 'Проверьте адрес почты');
      err('agreeE', agree, okAgree ? '' : 'Нужно ваше согласие');
      err('sendE', null, '');
      /* on a phone the remark under the INN gives way to the badge in its reserved row: the badge says it too */
      if (!c.valid) { badge.className = 'inn-b bad'; badge.textContent = s.length === 10 || s.length === 12 ? 'ошибка в цифрах' : s.length === 11 ? 'у ИП 12 цифр' : s.length ? s.length + ' из 10' : 'нужно 10 цифр'; }
      /* the first field with a remark gets the focus: the keyboard and a screen reader start where the fix is */
      var first = !c.valid ? inn : !okMail ? mail : !okAgree ? agree : null;
      if (first) { first.focus(); return; }
      btn.disabled = true;
      var t0 = Date.now();
      function ok() { setTimeout(function () { btn.disabled = false; goal('hp_lead_sent'); monitor(s, email); var h = $('h3', mon); if (h) h.focus({ preventScroll: true }); }, Math.max(0, (reduce ? 0 : 600) - (Date.now() - t0))); }
      function fail() { btn.disabled = false; err('sendE', null, 'Не удалось отправить'); }
      /* the body of the customer's /submit (lead_form.py): urlencoded name, email, consent; company_extra is its trap for bots */
      var body = new URLSearchParams();
      body.set('name', 'ИНН ' + s); body.set('email', email); body.set('consent', '1'); body.set('inn', s);
      body.set('doc', D().id); body.set('page', location.href.split('#')[0]);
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
    if (q.get('sent') === '1') { lead.dataset.state = 'sent'; monitor(inn.value, mail.value); }
  }

  /* the header button and the scene's link lead to the card (the facts about the company stand above it) */
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-lead]'); if (!g) return;
    e.preventDefault();
    var card = $('#lead .lead-card');
    window.scrollTo({ top: Math.max(0, card.getBoundingClientRect().top + window.scrollY - 24), behavior: reduce ? 'auto' : 'smooth' });
    if (!phone()) $('#inn').focus({ preventScroll: true });
  });
  build();
  bindLead();
})();
