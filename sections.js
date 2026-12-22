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


  /* ---------- the request by INN. Three steps: the form → the code from the letter → «принят».
     The look-up by INN is paid on the customer's side, so the request goes through a gate (server/lead_gate.py): a temporary
     mailbox is refused, one mailbox gets one INN, and nothing is paid for until the mailbox is confirmed by the code (or by the
     link of the same letter). The page checks what it can at once; the gate repeats every check on its side.
     Contract (one address, urlencoded POST, JSON back): action=start → {ok, rid, resend_in} | {ok:false, error};
     action=confirm (rid, code) → {ok} | code_wrong (+left) | code_expired | attempts; action=resend (rid) → {ok, resend_in}.
     Version 2 of the contract adds what the gate uses against bots (a gate that does not know these fields ignores them):
     action=hello → {ok, tok, salt, bits} — a one-time token bound to the visitor's address and a small puzzle; start then
     carries tok and pow (the answer), fp (a key of the device), ev (how many real key presses and taps the form saw), wd
     (an automated browser says so itself) and smart-token (SmartCaptcha, when HP_CONFIG.captchaKey is set).
     An empty HP_CONFIG.leadEndpoint is the demo mode: the same steps without a server, nothing is sent, any six digits pass.
     Deep links for still pictures: ?inn=&mail=&code=1 — the step of the code; &sent=1 — «принят»; ?confirmed=1 — the
     return from the link of the letter ---------- */
  (function lead() {
    var card = $('#leadCard'), form = $('#leadForm'), inn = $('#inn'), badge = $('#innB'), mail = $('#mail'), agree = $('#agree'), ads = $('#agreeAds'), sent = $('#sent');
    if (!form) return;
    var btn = $('.btn', form), trap = form.querySelector('[name="company_extra"]'), nameF = form.querySelector('[name="name"]');
    var cform = $('#codeForm'), code = $('#code'), cbtn = $('.btn', cform), again = $('#codeAgain'), back = $('#codeBack');
    var API = CFG.leadEndpoint || '', DEMO = !API;
    /* with JavaScript the form checks itself (the control digit of an INN is beyond a pattern) and sends by fetch */
    form.noValidate = true; cform.noValidate = true;
    if (API) form.action = API;
    if (CFG.policyUrl) $$('[data-pol]').forEach(function (a) { a.href = CFG.policyUrl; });
    if (CFG.consentUrl) $$('[data-consent]').forEach(function (a) { a.href = CFG.consentUrl; });
    $('#codeDemo').hidden = !DEMO;
    var BAD = 'Проверьте цифры ИНН', MAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
    var TEXT = { temp: 'Временная почта не\u00A0подойдёт\u00A0— укажите корпоративную', mail: 'Проверьте адрес почты', taken: 'На\u00A0эту почту уже запрошен PDF по\u00A0другому ИНН',
      agree: 'Нужно ваше согласие', send: 'Не\u00A0удалось отправить', rate: 'Слишком много попыток\u00A0— попробуйте позже', robot: 'Не\u00A0удалось пройти проверку\u00A0— попробуйте ещё раз', again: 'Отправить код ещё раз' };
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

    /* temporary mailboxes. The list is the gate's own (tempmail.txt, 11 thousand domains); it is fetched when the form is first
       touched, and a domain or any parent of it in the list is refused as soon as the field is left. No list (an old cache, a
       failed fetch) — no check here: the gate refuses the same on its side */
    var TEMP = null, tempAsked = false;
    function tempLoad() {
      if (tempAsked) return; tempAsked = true;
      fetch('tempmail.txt').then(function (r) { return r.ok ? r.text() : ''; })
        .then(function (t) { var m = {}; t.split('\n').forEach(function (d) { if (d) m[d.trim()] = 1; }); TEMP = m; if (document.activeElement !== mail) mailCheck(); })
        .catch(function () {});
    }
    function isTemp(email) {
      if (!TEMP) return false;
      var p = (email.split('@')[1] || '').toLowerCase().replace(/\.$/, '').split('.');
      for (var i = 0; i < p.length - 1; i++) if (TEMP[p.slice(i).join('.')]) return true;
      return false;
    }
    /* public mail services (gmail, mail.ru…): the form asks for a mailbox on the company's own domain. The list is the gate's own
       (COMMON_DOMAINS in lead_gate.py, a test of the gate keeps the two equal); the gate refuses the same on its side */
    var PUBLIC = 'gmail.com googlemail.com yandex.ru ya.ru yandex.com yandex.by yandex.kz yandex.ua yandex.uz narod.ru yandex.com.tr mail.ru bk.ru inbox.ru list.ru internet.ru xmail.ru vk.com rambler.ru lenta.ru ro.ru autorambler.ru myrambler.ru rambler.ua gmx.com gmx.de gmx.net mail.com zoho.com qip.ru ukr.net nm.ru hotmail.ru i.ua meta.ua bigmir.net mail.kz inbox.lv inbox.lt mail.ee outlook.com hotmail.com live.com live.ru msn.com icloud.com me.com mac.com hotmail.co.uk hotmail.fr hotmail.de outlook.de outlook.fr live.co.uk live.de yahoo.com ymail.com rocketmail.com aol.com yahoo.co.uk yahoo.fr yahoo.de yahoo.co.jp proton.me protonmail.com pm.me tutanota.com tuta.io tuta.com tutamail.com protonmail.ch zohomail.com zohomail.eu fastmail.com duck.com privaterelay.appleid.com web.de t-online.de gmx.at gmx.ch gmx.fr gmx.us seznam.cz wp.pl o2.pl interia.pl onet.pl libero.it laposte.net orange.fr free.fr qq.com 163.com 126.com naver.com';
    var PUB = {}; PUBLIC.split(' ').forEach(function (d) { PUB[d] = 1; });
    function mailDomain(email) { return (email.split('@')[1] || '').toLowerCase().replace(/\.$/, ''); }
    function isPublic(email) { return PUB[mailDomain(email)] === 1; }
    function pubText(email) { return 'Нужна корпоративная почта, не\u00A0' + mailDomain(email); }
    function mailCheck() {
      var v = mail.value.trim(); if (!MAIL_RE.test(v)) return true;
      if (isPublic(v)) { err('mailE', mail, pubText(v)); return false; }
      if (isTemp(v)) { err('mailE', mail, TEXT.temp); return false; }
      return true;
    }
    /* the moment the visitor first touched the form: the gate drops a request filled faster than a person can */
    var tSeen = 0;
    form.addEventListener('focusin', function () { if (!tSeen) tSeen = performance.now(); tempLoad(); });
    mail.addEventListener('input', function () { err('mailE', mail, ''); });
    /* a remark that appears when the field is left must not move what is being pressed at that moment: on a phone a remark of
       two lines moved the button 50 px from under the finger and the press missed it. While a press is going on, the remark
       waits for its end (the click and the submit that follow the mouseup have been handled by then) */
    var pressed = false, waiting = null;
    function pressEnd() { pressed = false; var w = waiting; waiting = null; if (w) w(); }
    document.addEventListener('mousedown', function () { pressed = true; }, true);
    document.addEventListener('mouseup', function () { setTimeout(pressEnd, 0); }, true);
    window.addEventListener('blur', pressEnd);
    mail.addEventListener('blur', function () { if (pressed) waiting = mailCheck; else mailCheck(); });
    if (q.has('mail')) tempLoad();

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

    /* ---- the gate, and its stand-in for the demo mode ---- */
    function post(f) {
      var body = new URLSearchParams(); Object.keys(f).forEach(function (k) { body.set(k, f[k]); });
      /* a urlencoded body is a «simple» request: no preflight, the answer only needs Access-Control-Allow-Origin */
      return fetch(API, { method: 'POST', body: body, headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { if (!j) throw new Error('lead ' + r.status); return j; }); });
    }
    /* the demo mode: the same answers without a server. «One mailbox — one INN» is kept for the tab (sessionStorage), so the
       rule can be seen on the demo link as well */
    function demo(f) {
      var KEY = 'hp_demo_lead', st = {}, out;
      try { st = JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch (e) {}
      var keep = function () { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
      if (f.action === 'start') {
        var m = f.email.toLowerCase();
        out = isPublic(m) ? { ok: false, error: 'email_public' } : isTemp(m) ? { ok: false, error: 'email_temp' } : st[m] && st[m] !== f.inn ? { ok: false, error: 'email_taken' } : { ok: true, rid: 'demo', ttl: 600, resend_in: 60 };
        if (out.ok) { st['?'] = [m, f.inn]; keep(); }
      } else if (f.action === 'confirm') {
        out = /^\d{6}$/.test(f.code) ? { ok: true } : { ok: false, error: 'code_wrong', left: 4 };
        if (out.ok && st['?']) { st[st['?'][0]] = st['?'][1]; delete st['?']; keep(); }
      } else out = { ok: true, resend_in: 60 };
      console.info('[HyperPartner demo] lead ' + f.action + ' (demo mode, not sent):', new URLSearchParams(f).toString());
      return new Promise(function (res) { setTimeout(function () { res(out); }, reduce ? 0 : 600); });
    }
    var call = function (f) { return DEMO ? demo(f) : post(f); };

    /* ---- what the gate learns about the sender (contract v2) ---- */
    /* real key presses, taps and pastes inside the form: a script that posts the fields has none */
    var seen = 0;
    ['keydown', 'pointerdown', 'paste'].forEach(function (n) { form.addEventListener(n, function (e) { if (e.isTrusted && seen < 999) seen++; }, true); });
    /* a key of the device — a short hash of what the browser says about itself (no canvas, no fonts): the gate limits how many
       requests one device may confirm a day whatever mailboxes it uses */
    function deviceKey() {
      var n = navigator, s = [n.userAgent, n.language, (n.languages || []).join(','), n.platform, n.hardwareConcurrency, n.deviceMemory, screen.width + 'x' + screen.height + 'x' + screen.colorDepth,
        new Date().getTimezoneOffset(), n.maxTouchPoints].join('|'), h = 0x811c9dc5;
      for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
      return ('0000000' + h.toString(16)).slice(-8) + ('000' + (s.length % 4096).toString(16)).slice(-3);
    }
    /* hello: when the form is first touched the gate gives a one-time token (bound to the visitor's address, short-lived) and a
       puzzle — the number n for which SHA-256(salt + ':' + n) begins with `bits` zero bits. A person never notices it (under a
       second while the fields are filled); a script has to run this code for every single request */
    var hello = null;
    function solve(salt, bits) {
      if (!bits || !window.crypto || !crypto.subtle || !window.TextEncoder) return Promise.resolve('');
      var enc = new TextEncoder(), n = 0, full = bits >> 3, rest = bits & 7;
      var good = function (buf) { var v = new Uint8Array(buf); for (var i = 0; i < full; i++) if (v[i]) return false; return !rest || (v[full] >> (8 - rest)) === 0; };
      var step = function () {
        var batch = []; for (var i = 0; i < 256; i++) batch.push(crypto.subtle.digest('SHA-256', enc.encode(salt + ':' + (n + i))));
        return Promise.all(batch).then(function (r) { for (var i = 0; i < r.length; i++) if (good(r[i])) return String(n + i); n += 256; return n > 6e6 ? '' : step(); });
      };
      return step();
    }
    function helloAsk() {
      if (DEMO) return Promise.resolve(null);
      if (!hello) hello = post({ action: 'hello' }).then(function (j) {
        if (!j.ok || !j.tok) return null;
        return solve(j.salt || '', j.bits | 0).then(function (n) { return { tok: j.tok, pow: n }; });
      }).catch(function () { return null; });
      return hello;
    }
    /* SmartCaptcha of Yandex in its invisible mode — only when HP_CONFIG.captchaKey is set. Its script is the page's only
       request to another host and is loaded when the form is first touched; a challenge is shown only to a visitor Yandex
       doubts. Any failure here gives an empty token: whether a request may pass without it is the gate's decision */
    var cap = null;
    function captchaLoad() {
      if (!CFG.captchaKey || DEMO || cap) return;
      cap = new Promise(function (res) {
        var box = document.createElement('div'); box.id = 'hpCaptcha'; form.appendChild(box);
        window.hpCaptchaReady = function () {
          try { var id = window.smartCaptcha.render(box, { sitekey: CFG.captchaKey, invisible: true, hideShield: true, callback: function (tk) { if (cap.done) cap.done(tk); } }); res(id); }
          catch (e) { res(null); }
        };
        var s = document.createElement('script'); s.src = 'https://smartcaptcha.yandexcloud.net/captcha.js?render=onload&onload=hpCaptchaReady'; s.defer = true;
        s.onerror = function () { res(null); }; document.head.appendChild(s);
      });
    }
    function captchaToken() {
      if (!cap) return Promise.resolve('');
      return cap.then(function (id) {
        if (id == null || !window.smartCaptcha) return '';
        return new Promise(function (res) {
          var over = setTimeout(function () { cap.done = null; res(''); }, 60000);
          cap.done = function (tk) { clearTimeout(over); cap.done = null; res(tk || ''); };
          try { window.smartCaptcha.execute(id); } catch (e) { clearTimeout(over); res(''); }
        });
      });
    }
    form.addEventListener('focusin', function () { helloAsk(); captchaLoad(); });
    /* what goes with start; a hello that is late gets three seconds, then the request goes without it */
    function signals() {
      var late = new Promise(function (res) { setTimeout(function () { res(null); }, 3000); });
      return Promise.all([Promise.race([helloAsk(), late]), captchaToken()]).then(function (r) {
        var f = { fp: deviceKey(), ev: String(seen), wd: navigator.webdriver ? '1' : '0' };
        if (r[0]) { f.tok = r[0].tok; f.pow = r[0].pow; }
        if (r[1]) f['smart-token'] = r[1];
        hello = null;                                                /* the token is for one request */
        return f;
      });
    }

    /* ---- the steps ---- */
    var cur = null, tick = null;
    function show(state) { card.dataset.state = state; }
    /* «ещё раз» opens when the gate allows the next letter */
    function cooldown(sec) {
      clearInterval(tick); var left = Math.max(0, sec | 0);
      var paint = function () { again.disabled = left > 0; again.textContent = left > 0 ? TEXT.again + ' через' + NB + Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2) : TEXT.again; };
      paint(); if (left > 0) tick = setInterval(function () { left--; paint(); if (left <= 0) clearInterval(tick); }, 1000);
    }
    function toCode(j) {
      cur.rid = j.rid; $('#codeTo').textContent = cur.email; code.value = ''; err('codeE', code, '');
      show('code'); cooldown(j.resend_in == null ? 60 : j.resend_in);
      setTimeout(function () { code.focus({ preventScroll: true }); }, reduce ? 0 : 350);
    }
    function done(num, email) {
      clearInterval(tick); show('sent');
      sent.innerHTML = '<h3 tabindex="-1">' + (num ? 'Запрос по' + NB + 'ИНН ' + esc(num) + ' принят' : 'Запрос подтверждён') + '</h3><p>Собираем сведения из' + NB + 'открытых источников и' + NB + 'готовим пять идей автоматизации</p>' +
        '<p>Страницу можно закрыть: PDF придёт на' + NB + (email ? '<b>' + esc(email) + '</b>' : 'вашу почту') + ' в' + NB + 'течение рабочего дня</p><button type="button" id="another">Отправить другой ИНН</button>';
      $('h3', sent).focus({ preventScroll: true });
      $('#another').addEventListener('click', function () { show('ask'); inn.value = ''; upd(); inn.focus(); });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); if (btn.disabled) return;
      var c = upd(), s = inn.value, email = mail.value.trim(), okMail = MAIL_RE.test(email), pub = okMail && isPublic(email), temp = okMail && !pub && isTemp(email), okAgree = agree.checked;
      err('innE', inn, c.valid ? '' : s.length === 10 || s.length === 12 ? BAD : 'Введите 10 цифр ИНН');
      err('mailE', mail, !okMail ? TEXT.mail : pub ? pubText(email) : temp ? TEXT.temp : '');
      err('agreeE', agree, okAgree ? '' : TEXT.agree);
      err('sendE', null, '');
      /* the first field with a remark gets the focus: the keyboard and a screen reader start where the fix is */
      var first = !c.valid ? inn : !okMail || pub || temp ? mail : !okAgree ? agree : null; if (first) { first.focus(); return; }
      btn.disabled = true;
      /* the fields of the gate; name is kept for the customer's old /submit (it mails name and e-mail); consent_ads — 1 when the
         visitor has also agreed to advertising; company_extra is the trap for bots; t — how long the form was being filled */
      var f = { action: 'start', name: 'ИНН ' + s, email: email, consent: '1', consent_ads: ads.checked ? '1' : '0', inn: s, doc: docId(), page: location.origin + location.pathname,
        company_extra: trap ? trap.value : '', t: String(tSeen ? Math.round(performance.now() - tSeen) : 0) };
      q.forEach(function (v, k) { if (k.indexOf('utm_') === 0 || k === 'yclid') f[k] = v; });
      if (nameF) nameF.value = f.name;
      cur = { inn: s, email: email };
      var send = function (again) {
        return signals().then(function (sg) { Object.keys(sg).forEach(function (k) { f[k] = sg[k]; }); return call(f); }).then(function (j) {
          /* the token has gone stale or was spent (the form stood open for long): a fresh one, once */
          if (!j.ok && j.error === 'token' && !again) return send(true);
          btn.disabled = false;
          if (j.ok) { goal('hp_lead_start'); toCode(j); return; }
          var m = { email_temp: ['mailE', mail, TEXT.temp], email_public: ['mailE', mail, pubText(email)], email_bad: ['mailE', mail, TEXT.mail], email_taken: ['mailE', mail, TEXT.taken], inn_bad: ['innE', inn, BAD], consent: ['agreeE', agree, TEXT.agree] }[j.error];
          if (m) { err(m[0], m[1], m[2]); m[1].focus(); } else err('sendE', null, j.error === 'rate' ? TEXT.rate : j.error === 'captcha' ? TEXT.robot : TEXT.send);
        });
      };
      send(false).catch(function () { btn.disabled = false; err('sendE', null, TEXT.send); });
    });
    /* the code: digits only; the sixth digit sends it */
    function verify() {
      if (cbtn.disabled || !cur) return;
      if (code.value.length !== 6) { err('codeE', code, 'Введите шесть цифр из' + NB + 'письма'); code.focus(); return; }
      cbtn.disabled = true;
      call({ action: 'confirm', rid: cur.rid, code: code.value }).then(function (j) {
        cbtn.disabled = false;
        if (j.ok) { goal('hp_lead_sent'); done(cur.inn, cur.email); return; }
        if (j.error === 'code_wrong') { err('codeE', code, 'Код не' + NB + 'подошёл' + (j.left ? '. Осталось попыток: ' + j.left : '')); code.select(); }
        else if (j.error === 'code_expired') err('codeE', code, 'Срок кода истёк' + NB + '— запросите новый');
        else { clearInterval(tick); show('ask'); err('sendE', null, 'Попытки закончились' + NB + '— отправьте запрос ещё раз'); btn.focus(); }
      }, function () { cbtn.disabled = false; err('codeE', code, 'Не' + NB + 'удалось проверить код'); });
    }
    code.addEventListener('input', function () { code.value = code.value.replace(/\D/g, '').slice(0, 6); err('codeE', code, ''); if (code.value.length === 6) verify(); });
    cform.addEventListener('submit', function (e) { e.preventDefault(); verify(); });
    again.addEventListener('click', function () {
      if (again.disabled || !cur) return; again.disabled = true;
      call({ action: 'resend', rid: cur.rid }).then(function (j) {
        if (j.ok) { err('codeE', code, ''); code.value = ''; code.focus(); cooldown(j.resend_in == null ? 60 : j.resend_in); }
        else { err('codeE', code, j.error === 'code_expired' ? 'Срок запроса истёк' + NB + '— отправьте форму ещё раз' : 'Новый код можно запросить позже'); cooldown(60); }
      }, function () { err('codeE', code, TEXT.send); cooldown(10); });
    });
    back.addEventListener('click', function () { clearInterval(tick); show('ask'); mail.focus(); });

    /* deep links for still pictures and the return from the link of the letter */
    if (q.has('inn')) { inn.value = q.get('inn'); upd(); }
    if (q.has('mail')) mail.value = q.get('mail');
    if (q.get('code') === '1' && q.has('inn')) { cur = { inn: inn.value, email: q.get('mail') || 'name@company.ru' }; toCode({ rid: 'demo', resend_in: 42 }); }
    if (q.get('sent') === '1' && q.has('inn')) done(inn.value, q.get('mail') || 'name@company.ru');
    if (q.get('confirmed') === '1') { goal('hp_lead_sent'); done('', ''); }
  })();
})();
