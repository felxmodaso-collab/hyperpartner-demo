/* HyperPartner demo module v14 — the scene (the form under it lives in lead.js).

   The path of a document is shown as it is: «Входящий документ» → «Деперсонализация данных» → «Цифровой сотрудник».
     stage 1 (2 s)   — the depersonalisation of data, NOT the robot: a line on the sheet names the process and blinks,
                       a scanner line passes the sheet and the data of people get a dark mask «ОБЕЗЛИЧЕНО» as it reaches them;
                       nothing else is marked on the sheet meanwhile. The robot waits: its lane says it has not received the document.
     hand-off         — the masks are in place, the plate says so and leaves; then in one movement the sheet glides to the left
                        (0,68 s, decelerating) while the robot's card comes in.
     stage 2          — the robot's run takes its stated time (the clock of its lane counts from the end of the glide, so the
                        glide is never counted as its work): the sheet steps back, the places it checks come forward
                        one by one, the card of the same check appears on the right (for the mail — a value flies into its
                        1С field); then the result comes under the last check.
   The robot's card names what it is connected to; the result names the source of the conclusion and shows its record.
   The person's lane runs in real time from the moment the document arrived, and his named cursor reads the sheet itself —
   slowly, the place his current step is about: when the robot is done, the person is still on the first lines.
   Twelve seconds after the robot's finish the person's lane and cursor stop where they are (WCAG 2.2.2: nothing moves
   by itself longer than five seconds without a way to stop it); «Повторить» and another tab start everything again.
   Motion is transform, opacity and clip-path only: a part of the robot's card takes its place in one step and is revealed. */
(function () {
  'use strict';
  var CFG = window.HP_CONFIG || {}, DOCS = window.HP_DOCS, PAPER = window.HP_PAPER, FORMS = window.HP_FORMS, TERMS = window.HP_TERMS;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var q = new URLSearchParams(location.search);
  var frozen = q.get('static') === '1';                       /* still pictures for checks: no clocks, no autostart */
  var reduce = frozen || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) document.documentElement.classList.add('static');
  var phoneMQ = window.matchMedia('(max-width: 1099px)');
  function phone() { return phoneMQ.matches; }
  /* a phone proper: one stage on one screen — the document in a window, the robot's card slides up over it */
  var smallMQ = window.matchMedia('(max-width: 699px)');
  function small() { return smallMQ.matches; }
  var esc = PAPER.esc;

  /* ---------- timings of the scene, ms. One place for every number of the choreography; the CSS durations that go with
     them are named next to each one, so the two are changed together ---------- */
  var TM = {
    MASK: 2000,          /* stage 1 whole: the scanner line passes the sheet in MASK − HOLD */
    HOLD: 500,           /* the plate names the process before the scanner line starts */
    HUD_DONE: 480,       /* after MASK: the plate says «обезличены» when the last mask has closed (its wipe is .42 s in module.css) */
    FLOW_DONE: 560,      /* after MASK: the step of the path is ticked and its time is shown */
    HAND: 1300,          /* from the end of stage 1 to the hand-off: a pause, so the two steps never read as one */
    HUD_OUT: 300,        /* before the hand-off: the plate leaves before the sheet moves (its fade is .3 s, .hud in module.css) */
    MOVE_DESK: 700,      /* the glide of the sheet on a desktop (.68 s, .scene[data-lay="duo"] .sheet-scroll); the robot's clock starts after it */
    MOVE_TAB: 250,       /* a tablet: the sheet does not move, the card is simply there */
    MOVE_PHONE: 800,     /* a phone: the robot's card slides up over the document (.7 s in phone.css) */
    LEAD: 250,           /* a check: from the start of the robot's clock to the first check */
    TAIL: 80,            /* a check: the last one is answered this much before the result */
    ANSWER: 0.62,        /* a check is answered at this part of its slot */
    MAIL_LEAD: 400,      /* the mail: from the start of the robot's clock to the first fragment */
    MAIL_TAIL: 520,      /* the mail: room at the end for the fields from the client's card and the posting */
    FLY: 130,            /* the mail: a fragment lights, then its value flies */
    FLY_MS: 380,         /* the mail: the flight of a value */
    SEEN: 160,           /* the mail: a fragment returns to the calm sheet this much after its slot */
    DIR: 480,            /* the mail: the fields from the client's card light this much before the end */
    DIR_FILL: 160,       /* the mail: and are filled this much later */
    POST: 170,           /* the mail: the order is posted this much before the end */
    ONEC_OPEN: 650,      /* the mail: the 1С window opens in the card this much after the hand-off */
    ROW_IN: 400,         /* a check comes into the card */
    ONEC_IN: 520,        /* the 1С window comes into the card */
    RES_IN: 600,         /* the result comes under the last check */
    RES_SCROLL: 680,     /* a phone: the card is scrolled to the result when it has come in */
    HUM_TICK: 250,       /* the person's clock is redrawn */
    HUM_FREEZE: 12000,   /* after the robot's finish: the person's lane and cursor stop (WCAG 2.2.2) */
    AUTOSTART: 800,      /* the scene is in sight: the run starts after this pause */
    RESIZE: 80,          /* a new width is laid out after this pause */
    /* the person's cursor: quick hands, long looks */
    HOP_RETRY: 700, FIRST_GO: 320, GO_MIN: 240, GO_MAX: 620, GO_BASE: 190, GO_PER_PX: 0.9,
    AIM: [200, 420], DRAG_MIN: 300, DRAG_MAX: 760, DRAG_BASE: 240, DRAG_PER_PX: 1.7, LOOK: [1000, 2300]
  };
  var EASE = 'cubic-bezier(.22,1,.36,1)';                     /* = --ease in module.css */

  function svg(d) { return '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  var ICON = { ok: svg('<path d="M4.5 10.5l3.6 3.5 7.4-8"/>') };

  var el = {
    tabs: $('#tabs'), scene: $('#scene'),
    hN: $('#hN'), hS: $('#hS'), hT: $('#hT'), hB: $('#hB'), bS: $('#bS'), bT: $('#bT'), bB: $('#bB'), again: $('#again'),
    colDoc: $('#colDoc'), scroll: $('#sheetScroll'), sheetBox: $('#sheetBox'), sheet: $('#sheet'), doc: $('#doc'), beam: $('#beam'),
    flow: $('#flow'), hud: $('#hud'), hudT: $('#hudT'), hudS: $('#hudS'), cur: $('#cur'), curT: $('#curT'), sel: $('#sel'),
    stage: $('#stage'), engine: $('#engine'), peek: $('#ePeek'), peekT: $('#ePeekT'), eAcc: $('#eAcc'), eSt: $('#eSt'), log: $('#log'), res: $('#res'), onecBox: $('#onecBox'), onec: $('#onec'), flies: $('#flies')
  };
  var st = { doc: 0, phase: 'idle', run: 0, tm: [], anims: [], hTimer: 0, raf: 0, t0: 0, mail: false, played: false,
    humFrozen: false, hop: null, hopWait: false, lines: null, tw: 0 };

  /* ---------- helpers ---------- */
  var NB = ' ';
  /* typography of a rendered string: a number keeps its unit and its digit groups, a short preposition is not left at a line end */
  function nb(s) {
    return String(s).replace(/(\d) (?=\d)/g, '$1' + NB).replace(/(\d) (₽|%|с(?=$|[\s.,)]))/g, '$1' + NB + '$2').replace(/ —/g, NB + '—')
      .replace(/№ /g, '№' + NB).replace(/(^|[\s(«])(в|во|у|к|с|со|и|а|на|по|до|из|от|за|не|о|об|п\.)\s+(?=\S)/gi, '$1$2' + NB);
  }
  function fmt1(n) { return n.toFixed(1).replace('.', ','); }
  function fmtMS(sec) { sec = Math.floor(sec); return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
  function goal(name, params) { if (CFG.metrikaId && typeof window.ym === 'function') window.ym(CFG.metrikaId, 'reachGoal', name, params); }
  function D() { return DOCS[st.doc]; }
  function minutes(n) { return n + NB + (n % 10 === 1 && n % 100 !== 11 ? 'минуты' : 'минут'); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  /* a step of the run: dropped when the document is switched or the run is restarted */
  function at(ms, fn) { var run = st.run; st.tm.push(setTimeout(function () { if (run === st.run) fn(); }, ms)); }
  function stop() {
    st.run++;
    st.tm.forEach(clearTimeout); st.tm = [];
    st.anims.forEach(function (a) { a.cancel(); }); st.anims = [];
    cancelAnimationFrame(st.raf); clearInterval(st.hTimer); st.hTimer = 0;
    st.humFrozen = false; st.hop = null; st.hopWait = false;
    el.flies.innerHTML = '';
  }
  function keyEls(k) { return $$('[data-k="' + k + '"]', el.doc); }

  /* ---------- layout: the sheet keeps its own width and is scaled to its place; the 1С window is zoomed to the card.
     All reads first, then all writes (twice: the sheet and the robot's card are measured without the old sizes).
     keepH — the stage never gets lower than it is (a refit after the fonts have loaded must not move the page) ---------- */
  function fit(keepH) {
    var two = !phone();
    /* reads */
    var cw = el.colDoc.clientWidth, keep = el.colDoc.scrollTop, narrow = !two && cw < 640;
    var ob = st.mail ? el.onecBox.clientWidth : 0, stw = two ? el.stage.clientWidth : 0;
    var pad = two ? parseFloat(getComputedStyle(el.scene).paddingBottom) || 0 : 0;
    var oldMin = parseFloat(el.stage.style.minHeight) || 0;
    /* writes: a phone lays the sheet out again for the narrow column (a little wider than it, so a table keeps its columns) */
    if (st.mail) fitOnec(two, ob);
    el.sheet.classList.toggle('narrow', narrow);
    el.sheet.style.width = narrow ? Math.round(cw / 0.9) + 'px' : '';
    el.sheetBox.style.height = '0px';                          /* the robot's card is measured without the old sheet */
    el.stage.style.minHeight = '';
    /* the robot's card grows while it works: it is measured as it will be in the end (class measure shows all its parts) */
    el.engine.classList.add('measure');
    /* reads */
    var sw = el.sheet.offsetWidth, sh = el.sheet.offsetHeight, eh = el.engine.offsetHeight;
    /* writes */
    el.engine.classList.remove('measure');
    /* a desktop: the sheet takes the final height of the robot's card, but its type never goes below nine tenths */
    var s = two ? Math.min(1.12, cw / sw, Math.max(0.9, eh / sh)) : Math.min(1.12, cw / sw);
    var bw = Math.floor(sw * s), bh = Math.floor(sh * s);
    el.sheet.style.transform = 'scale(' + s.toFixed(4) + ')';
    el.sheetBox.style.width = bw + 'px';
    el.sheetBox.style.height = bh + 'px';
    if (two) {
      /* the stage keeps the height of the taller of the two from the start: nothing under the scene moves while the card grows.
         Before the hand-off the sheet stands alone in the middle of the stage (--cx), a little larger (--ck, as far as the
         bottom margin of the scene lets it) */
      var minH = Math.max(eh, bh);
      if (keepH) minH = Math.max(minH, oldMin);
      el.stage.style.minHeight = minH + 'px';
      el.stage.style.setProperty('--cx', ((stw - cw) / 2).toFixed(1) + 'px');
      el.stage.style.setProperty('--ck', Math.min(1.05, 1 + Math.max(0, pad - 14 + Math.max(0, eh - bh)) / bh).toFixed(4));
    }
    st.lines = null;                                           /* the lines of the sheet are measured again when needed */
    fitMasks();
    el.colDoc.scrollTop = keep;
  }
  /* the 1С window keeps the width its form needs and is zoomed to the width of the card — never smaller than that */
  function fitOnec(two, bw) {
    var o = el.onec, nar = !two && bw < 520, w0 = nar ? 440 : 560;
    o.classList.toggle('nar', nar);                            /* a phone: captions over the fields, a shorter table */
    o.style.width = w0 + 'px';
    o.style.zoom = Math.min(1, bw / w0).toFixed(4);
  }

  /* ---------- the path of the document: the incoming document, the depersonalisation of data, the digital employee ---------- */
  function setFlow(step) {
    $$('li', el.flow).forEach(function (li) { var s = +li.dataset.s; li.className = s < step ? 'done' : s === step ? 'on' : ''; });
  }
  /* a mask is exactly as wide as the fragment it covers, so it never lies on the neighbouring words;
     on a short fragment the word is set tighter and then, if needed, smaller (not below three quarters).
     Reads and writes in batches: one layout for all the masks, not one per mask */
  function fitMasks() {
    var list = $$('.pii', el.doc).map(function (p) { return { p: p, e: p.querySelector('.rd em') }; });
    list.forEach(function (o) { o.e.className = ''; o.e.style.fontSize = ''; });
    list.forEach(function (o) { o.have = o.p.offsetWidth + 8; o.w = o.e.offsetWidth; });
    var tight = list.filter(function (o) { return o.w > o.have; });
    tight.forEach(function (o) { o.e.className = 'tight'; });
    tight.forEach(function (o) { o.w = o.e.offsetWidth; o.fs = parseFloat(getComputedStyle(o.e).fontSize); });
    tight.forEach(function (o) { if (o.w > o.have) o.e.style.fontSize = (o.fs * Math.max(0.75, o.have / o.w)).toFixed(2) + 'px'; });
  }
  function maskAll() { $$('.pii', el.doc).forEach(function (n) { n.classList.add('masked'); }); }
  /* the scanner line of the depersonalisation passes the sheet in M ms; a fragment is covered when the line reaches it.
     Nothing else happens on the sheet meanwhile: the robot's highlights begin only after the hand-off */
  /* a phone: the document is longer than its window — it follows the scanner line, so every mask closes in sight */
  function followScan(M, hold) {
    var c = el.colDoc, max = Math.max(0, el.sheetBox.offsetHeight - c.clientHeight + 10), t0 = performance.now() + hold, run = st.run;
    (function f(now) {
      if (run !== st.run) return;                              /* another run: the loop ends by itself */
      var p = Math.min(1, Math.max(0, (now - t0) / M));
      c.scrollTop = max * p;
      if (p < 1) requestAnimationFrame(f);
    })(performance.now());
  }
  /* a phone: a place of the document comes to the strip that stays seen over the robot's card */
  function docTo(node) {
    if (!node) return;
    var c = el.colDoc, top = node.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop - 12;
    c.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
  }
  function findingEl(d) { var k = d.checks ? d.checks[d.checks.length - 1].k[0] : d.parse[2].k; return keyEls(k)[0]; }
  function runMask(M, hold) {
    if (small()) followScan(M, hold);
    var r0 = el.sheet.getBoundingClientRect(), H = el.sheet.offsetHeight, k = H / r0.height;
    var ys = $$('.pii', el.doc).map(function (node) { var r = node.getBoundingClientRect(); return { node: node, y: (r.top + r.height / 2 - r0.top) * k }; });
    st.anims.push(el.beam.animate([{ opacity: 1, transform: 'translateY(-96px)' }, { opacity: 1, transform: 'translateY(' + (H - 96) + 'px)' }], { duration: M, delay: hold, easing: 'linear' }));
    ys.forEach(function (o) { at(hold + Math.min(M - 80, Math.max(0, o.y / H * M)) + 120, function () { o.node.classList.add('masked'); }); });
  }

  /* what is covered in this very document: a mail has no handwritten signatures, a draft contract — no phones */
  function pdKinds() {
    var l = $$('.pii', el.doc).map(function (n) { return n.dataset.l; }).join(' '), k = [];
    if (/ФИО/.test(l)) k.push('ФИО');
    if (/mail/i.test(l)) k.push('e-mail');
    if (/Телефон/.test(l)) k.push('телефоны');
    if (/Подпись/.test(l)) k.push('подписи');
    return k.length ? 'Закрываем ' + (k.length > 1 ? k.slice(0, -1).join(', ') + ' и ' + k[k.length - 1] : k[0]) : TERMS.hudSub;
  }
  /* how long the depersonalisation took: shown at its step when it is done */
  function stageTime() { var s = $('[data-s="2"] small', el.flow); if (s) s.textContent = fmt1(TM.MASK / 1000) + NB + 'с'; }
  /* the line on the sheet: it names the process and blinks while the scanner passes, then says that it is done and leaves */
  function hud(state) {
    el.hud.className = 'hud' + (state ? ' ' + state : '');
    if (state === 'on') { el.hudT.textContent = TERMS.hud; el.hudS.textContent = pdKinds(); }
    if (state === 'on done') { el.hudT.textContent = TERMS.hudDone; el.hudS.textContent = ''; }
  }

  /* ---------- the person on the sheet: his named cursor works on the place his current step is about.
     ?hum=off (or HP_CONFIG.human = 'off') leaves the person only in his lane ---------- */
  var HUM = (q.get('hum') || CFG.human || 'cursor') === 'cursor';
  function humStep() { var d = D(), n = d.hum.length; return Math.min(n - 1, Math.max(0, Math.floor((performance.now() - st.t0) / 1000 / (d.min * 60) * n))); }
  function humEls(d, i) {
    var out = [];
    ((d.humK && d.humK[i]) || []).forEach(function (k) { out = out.concat($$('[data-k="' + k + '"],[data-hk="' + k + '"]', el.doc)); });
    return out.length ? out : [el.doc];
  }
  /* a run of text a person would pick inside a place: a number first (an INN, an account, a date, a sum), then two or three words */
  var RUN = /\d[\d\s.,\/-]{3,}\d|[A-Za-zА-Яа-яЁё«»№-]+(?:\s+[A-Za-zА-Яа-яЁё«»№.-]+){1,2}/g;
  function humRuns(els) {
    var nums = [], words = [], any = null;
    els.forEach(function (node) {
      var w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null), t, m;
      while ((t = w.nextNode())) {
        if (!t.nodeValue.trim() || t.parentNode.closest('.pii, small')) continue;
        if (!any) any = { t: t, a: 0, b: Math.min(t.nodeValue.length, 28) };
        /* a short requisite (a number of a certificate, of a contract, a name) is picked whole */
        var v = t.nodeValue, lead = v.length - v.replace(/^\s+/, '').length, tr = v.trim();
        if (tr.length <= 36) { (/\d{2}/.test(tr) ? nums : words).push({ t: t, a: lead, b: lead + tr.length }); continue; }
        RUN.lastIndex = 0;
        while ((m = RUN.exec(t.nodeValue))) (/\d{3}/.test(m[0]) ? nums : words).push({ t: t, a: m.index, b: m.index + m[0].length });
      }
    });
    var out = nums.concat(words.filter(function (r) { return r.b - r.a <= 28; }));
    return out.length ? out : any ? [any] : [];
  }
  /* the sheet's box: where it stands on the screen and how its own pixels relate to the screen's (before the hand-off the
     whole column is scaled a little — the cursor lives in the box's own pixels) */
  function boxRect() {
    var b = el.sheetBox.getBoundingClientRect(), w = el.sheetBox.offsetWidth;
    return { left: b.left, top: b.top, k: b.width ? w / b.width : 1, w: w, h: el.sheetBox.offsetHeight };
  }
  /* where the run stands on the sheet, in the coordinates of the sheet's box */
  function runRect(run, B) {
    var rg = document.createRange();
    rg.setStart(run.t, run.a); rg.setEnd(run.t, Math.min(run.b, run.t.nodeValue.length));
    /* a run that wraps: its widest line is taken (the number itself, not the word before it) */
    var r = Array.prototype.slice.call(rg.getClientRects()).sort(function (p, q) { return q.width - p.width; })[0];
    return r && r.width > 3 ? { x: (r.left - B.left) * B.k, y: (r.top - B.top) * B.k, w: r.width * B.k, h: r.height * B.k } : null;
  }
  /* every line of text on the sheet (and the masks, signatures and stamps), in the box's pixels: the label of the person's
     cursor is put only where it crosses none of them. Measured once per layout */
  function textRects(B) {
    if (st.lines) return st.lines;
    var out = [], rg = document.createRange(), w = document.createTreeWalker(el.doc, NodeFilter.SHOW_TEXT, null), t;
    function add(r) { if (r.width > 1 && r.height > 1) out.push([(r.left - B.left) * B.k, (r.top - B.top) * B.k, (r.right - B.left) * B.k, (r.bottom - B.top) * B.k]); }
    while ((t = w.nextNode())) {
      if (!t.nodeValue.trim()) continue;
      rg.selectNodeContents(t);
      Array.prototype.forEach.call(rg.getClientRects(), add);
    }
    $$('.pii .rd, .sig, .stamp', el.doc).forEach(function (n) { add(n.getBoundingClientRect()); });
    return (st.lines = out);
  }
  /* the label with his role: next to the arrow, over or under it, sliding along it — the first place where it lies on no
     line of the sheet; if there is none, only his avatar is shown (a full label would hide what is written) */
  var LBL_H = 30, LBL_MINI = 30, LBL_PAD = 3;
  function labelSpot(x, y, B) {
    var rs = textRects(B);
    if (!st.tw) { el.cur.classList.remove('mini'); st.tw = el.curT.offsetWidth; }
    function free(L, T, w) {
      for (var i = 0; i < rs.length; i++) { var r = rs[i]; if (r[0] < L + w + LBL_PAD && r[2] > L - LBL_PAD && r[1] < T + LBL_H + LBL_PAD && r[3] > T - LBL_PAD) return false; }
      return true;
    }
    function find(w) {
      var dys = [24, -34, 40, -50];
      for (var j = 0; j < dys.length; j++) {
        var T = clamp(y + dys[j], 2, B.h - LBL_H - 2);
        for (var L = x + 12; L >= x - w - 6; L -= 12) { var L2 = clamp(L, 2, B.w - w - 2); if (free(L2, T, w)) return { dx: L2 - x, dy: T - y }; }
      }
      return null;
    }
    var p = find(st.tw);
    if (p) { p.mini = false; return p; }
    p = find(LBL_MINI) || { dx: 12, dy: 24 }; p.mini = true; return p;
  }
  /* the cursor goes to a point of the sheet's box in ms; its label goes where it hides no text */
  function curXY(x, y, ms, ease, B) {
    B = B || boxRect();
    x = clamp(x, 2, B.w - 14); y = clamp(y, 2, B.h - 30);
    var p = labelSpot(x, y, B), lm = ms ? Math.max(ms, 250) : 0;
    el.cur.classList.toggle('mini', p.mini);
    el.curT.style.transitionDuration = '400ms,' + lm + 'ms';
    el.curT.style.transitionTimingFunction = 'ease,' + (ease || 'linear');
    el.curT.style.transform = 'translate(' + p.dx.toFixed(1) + 'px,' + p.dy.toFixed(1) + 'px)';
    el.cur.style.transitionDuration = ms + 'ms';
    el.cur.style.transitionTimingFunction = ease || 'linear';
    el.cur.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
    st.cx = x; st.cy = y;
  }
  /* the selection he drags with the mouse: placed at the beginning of the run, then grows to its width in ms —
     by scaleX from its left edge, so the layout of the page never changes while he selects */
  function selShow(r, ms) {
    var s = el.sel.style, at0 = 'translate(' + r.x.toFixed(1) + 'px,' + (r.y - 1).toFixed(1) + 'px) ';
    s.transitionDuration = '0ms,0ms'; s.opacity = 1;
    s.width = r.w.toFixed(1) + 'px'; s.height = (r.h + 2).toFixed(1) + 'px';
    s.transform = at0 + 'scaleX(0)';
    void el.sel.offsetWidth;
    s.transitionDuration = ms + 'ms,150ms'; s.transform = at0 + 'scaleX(1)';
  }
  function selHide() { el.sel.style.transitionDuration = '0ms,150ms'; el.sel.style.opacity = 0; }
  /* a still picture: he stands with the first requisite of his step selected */
  function humPlace() {
    if (!HUM || small()) return;
    var B = boxRect(), run = humRuns(humEls(D(), humStep()))[0], r = run && runRect(run, B);
    el.cur.classList.add('on');
    if (!r) { curXY(40, 40, 0, null, B); return; }
    selShow(r, 0); curXY(r.x + r.w + 1, r.y + r.h * 0.6, 0, null, B);
  }
  /* he works as a person does: quick hands, long looks. A quick move to a requisite, he drags a selection over it
     (to compare it with his 1С), holds while he looks there, then goes to the next one. He stops when the lane stops
     (st.humFrozen) with his last requisite selected; while the browser tab is hidden he waits (st.hopWait) */
  var FAST = 'cubic-bezier(.16,.84,.3,1)', DRAG = 'cubic-bezier(.4,0,.3,1)';
  function rnd(a) { return a[0] + Math.random() * (a[1] - a[0]); }
  function humStart() {
    if (!HUM || small()) return;
    var n = 0, first = true;
    st.hop = function hop() {
      if (st.humFrozen) return;
      if (document.hidden) { st.hopWait = true; return; }
      var B = boxRect(), list = humRuns(humEls(D(), humStep()));
      var run = list.length && list[n++ % list.length], r = run && runRect(run, B);
      if (!r) { at(TM.HOP_RETRY, hop); return; }
      selHide();                                                   /* a click elsewhere drops the old selection */
      var go = 0;
      if (first) { first = false; curXY(r.x - 26, r.y + r.h + 22, 0, null, B); el.cur.classList.add('on'); go = TM.FIRST_GO; }   /* he appears next to what he reads */
      else go = clamp(TM.GO_BASE + Math.hypot(r.x - st.cx, r.y - st.cy) * TM.GO_PER_PX, TM.GO_MIN, TM.GO_MAX);
      at(first ? 0 : 30, function () { curXY(r.x - 1, r.y + r.h * 0.55, go, FAST); });                         /* a quick move to its beginning */
      at(go + rnd(TM.AIM), function () {                                                                         /* he aims */
        var drag = clamp(TM.DRAG_BASE + r.w * TM.DRAG_PER_PX, TM.DRAG_MIN, TM.DRAG_MAX);
        selShow(r, drag);
        curXY(r.x + r.w + 1, r.y + r.h * 0.6, drag, DRAG);                                                       /* drags the selection */
        at(drag + rnd(TM.LOOK), hop);                                                                            /* looks into his 1С, then the next one */
      });
    };
    st.hop();
  }

  /* ---------- the document after the hand-off: the sheet steps back, the checked places come forward ---------- */
  /* a place comes forward and stays */
  function light(keys, err) {
    keys.forEach(function (k) { keyEls(k).forEach(function (e) { e.classList.add('lit', err ? 'err' : 'ok'); }); });
  }

  /* a checked place returns to the calm sheet when the next check begins; only the finding stays framed */
  function seen(keys) {
    keys.forEach(function (k) { keyEls(k).forEach(function (e) { e.classList.remove('lit', 'ok'); }); });
  }

  /* ---------- the race ---------- */
  function resetRace(d) {
    el.hN.textContent = d.role;
    el.hS.textContent = ''; el.hS.className = '';
    el.hT.innerHTML = '<small><span class="w">вручную </span>около ' + d.min + NB + 'мин</small>';
    el.hB.style.transform = 'scaleX(0)';
    el.bS.textContent = ''; el.bS.className = '';
    el.bT.innerHTML = '';
    el.bB.style.transform = 'scaleX(0)';
  }
  /* the person's lane runs in real time from the moment the document arrived and never hurries; its bar starts from nothing */
  function humTick() {
    var d = D(), total = d.min * 60, e = Math.min(total, (performance.now() - st.t0) / 1000);
    var n = d.hum.length, i = Math.min(n - 1, Math.floor(e / total * n));
    el.hS.textContent = e >= total ? 'готово' : d.hum[i];
    el.hT.innerHTML = fmtMS(e) + ' <small>из' + NB + fmtMS(total) + '</small>';
    el.hB.style.transform = 'scaleX(' + (e / total).toFixed(4) + ')';
    if (e >= total) { clearInterval(st.hTimer); st.hTimer = 0; }
  }
  function humRun() { if (!st.hTimer && !st.humFrozen && !frozen) st.hTimer = setInterval(humTick, TM.HUM_TICK); }
  /* the lane and the cursor stop where they are: his clock keeps its value, the bar stands, the cursor stays on his selection */
  function humFreeze() {
    if (st.humFrozen) return;
    humTick();
    st.humFrozen = true; clearInterval(st.hTimer); st.hTimer = 0;
    if (el.hS.textContent !== 'готово') el.hS.textContent = 'ещё проверяет вручную';
  }
  /* the whole way of the document, seconds: the filter, the hand-off, the robot's own work */
  function whole(d) { return (TM.MASK + TM.HAND + st.mv) / 1000 + d.time; }
  /* the robot's own time: its clock starts when it gets the document — while it waits, nothing is counted for it */
  function total(d) { return d.time; }
  function botTick() {
    if (st.phase !== 'run') return;
    var t = (performance.now() - st.t0 - TM.MASK - TM.HAND - st.mv) / 1000;
    if (t >= 0) el.bT.textContent = fmt1(Math.min(total(D()), t)) + NB + 'с';
    st.raf = requestAnimationFrame(botTick);
  }

  /* ---------- the robot's card: what it is connected to, the checks, the result with its source ---------- */
  function actsHTML(d) { return '<ul class="r-acts">' + d.res.acts.map(function (a) { return '<li>' + ICON.ok + '<span>' + esc(nb(a)) + '</span></li>'; }).join('') + '</ul>'; }
  /* the phrase is a line of its own and the number stands under it, at every width */
  function resultHTML(d) {
    var r = d.res, big = r.big || fmt1(total(d)) + ' с';
    return '<div class="r-card' + (d.checks ? '' : ' ok') + '"><p class="r-h">' + esc(nb(r.t)) + ' <b class="r-big">' + esc(nb(big)) + '</b></p><p class="r-cap">' + esc(nb(r.cap)) + '</p>' +
      (r.cmp ? '<div class="r-src"><p>Источник: ' + esc(nb(r.src)) + '</p><dl class="r-cmp">' + r.cmp.map(function (c, i) { return '<div' + (i ? ' class="bad"' : '') + '><dt>' + esc(nb(c[0])) + '</dt><dd>' + esc(nb(c[1])) + '</dd></div>'; }).join('') + '</dl></div>' : '') +
      /* the way to the form is named as the button in the header: one name for one action */
      actsHTML(d) + '<a class="r-go" href="#lead" data-lead><span>' + nb('Получить PDF по ИНН') + '</span>' +
      '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3.5v12M5 11l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>';
  }
  function buildEngine(d) {
    el.eAcc.innerHTML = '<span>Источники:</span>' + d.acc.map(function (a) { return '<i>' + esc(a) + '</i>'; }).join('');
    el.log.innerHTML = (d.checks || []).map(function (c) {
      return '<li><b>' + esc(nb(c.l[0])) + '</b><span class="st"><i class="sp"></i><em>' + (c.err ? '' : ICON.ok) + esc(nb(c.l[1])) + '</em></span></li>';
    }).join('');
    el.res.innerHTML = resultHTML(d); el.res.className = 'res';
    el.log.className = 'log'; el.onecBox.classList.remove('in');
    el.engine.classList.add('wait');
    status('Цифровой сотрудник ждёт документ');
  }
  function status(html) { el.eSt.innerHTML = html; }
  /* a part of the robot's card comes in (FLIP). show() changes the layout in one step: the part takes its place at once.
     Then it is revealed — by opacity and a short rise, or (clip) opened from its top edge — and what the step has moved glides
     from its old place by transform: the parts after it, and on a phone the whole card (it is anchored to the bottom of the
     window, so it grows upwards). Nothing animates a height or a margin: the browser sees no layout shift */
  function grow(node, ms, show, clip) {
    if (reduce) { show(); return; }
    var watch = small() ? [el.engine] : [];
    for (var p = node; p && p !== el.engine; p = p.parentNode)
      for (var s = p.nextElementSibling; s; s = s.nextElementSibling) watch.push(s);
    var before = watch.map(function (n) { return n.getClientRects().length ? n.getBoundingClientRect().top : null; });
    show();
    var after = watch.map(function (n) { return n.getClientRects().length ? n.getBoundingClientRect().top : null; });
    watch.forEach(function (n, i) {
      if (before[i] === null || after[i] === null) return;
      var dy = before[i] - after[i]; if (Math.abs(dy) < 0.5) return;
      /* added to the card's own transform, so a lowered card (the phone's handle) stays lowered */
      st.anims.push(n.animate([{ transform: 'translateY(' + dy.toFixed(1) + 'px)' }, { transform: 'translateY(0px)' }], { duration: ms, easing: EASE, composite: 'add' }));
    });
    st.anims.push(node.animate(clip ? [{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, clipPath: 'inset(0 0 0% 0)' }]
      : [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0px)' }], { duration: ms, easing: EASE }));
  }
  /* a check: absent → comes in, being checked → answered */
  function card(i, state, err, instant) {
    var li = el.log.children[i]; if (!li) return;
    var fresh = !li.classList.contains('show');
    function set() { li.className = 'show ' + (state === 'now' ? 'now' : err ? 'err' : 'ok'); el.log.classList.add('has'); }
    if (fresh && !instant) grow(li, TM.ROW_IN, set); else set();
  }

  /* ---------- the 1С order: values fly from the mail and land in the fields ---------- */
  function fly(from, to, text, done) {
    if (!from || !to || reduce || phone()) { done(); return; }
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    var n = document.createElement('div');
    n.className = 'fly'; n.textContent = text;
    el.flies.appendChild(n);
    var w = Math.round(text.length * 10 + 32), h = 36;      /* estimated, no layout read of the new node */
    var x0 = a.left + Math.min(a.width / 2, 140) - w / 2, y0 = a.top + a.height / 2 - h / 2;
    var x1 = b.left - 4, y1 = b.top + b.height / 2 - h / 2;
    var mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 30;
    var run = st.run;
    var anim = n.animate([
      { transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.94)', opacity: 0 },
      { transform: 'translate(' + (x0 + (mx - x0) * 0.25) + 'px,' + (y0 + (my - y0) * 0.5) + 'px) scale(1)', opacity: 1, offset: 0.14 },
      { transform: 'translate(' + mx + 'px,' + my + 'px) scale(1)', opacity: 1, offset: 0.55 },
      { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(1)', opacity: 1, offset: 0.92 },
      { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.97)', opacity: 0 }
    ], { duration: TM.FLY_MS, easing: 'cubic-bezier(0.5,0,0.3,1)', fill: 'forwards' });
    st.anims.push(anim);
    anim.onfinish = function () { n.remove(); if (run === st.run) done(); };
  }
  function fillField(d, key, html, flash) {
    var fr = el.onec.querySelector('[data-f="' + key + '"]'); if (!fr) return;
    var row = d.onec.rows[key];
    if (row) {
      $$('td', fr).forEach(function (td, i) { td.textContent = row[i]; });
      $$('tr.new', el.onec).forEach(function (r) { r.classList.remove('new'); });
      fr.classList.add('got'); if (flash) fr.classList.add('new');
      return;
    }
    fr.querySelector('.v').innerHTML = html;
    fr.classList.add('got'); fr.classList.remove('focus');
    if (flash && !reduce) { fr.classList.remove('flash'); requestAnimationFrame(function () { fr.classList.add('flash'); }); }
  }
  function focusField(key, on) { var fr = el.onec.querySelector('[data-f="' + key + '"]'); if (fr && fr.classList.contains('fr')) fr.classList.toggle('focus', on); }
  /* the fields that come from the client's card in 1С, not from the mail */
  function fillDirectory(d, flash) {
    d.dir.forEach(function (x) { fillField(d, x[0], esc(x[1]), flash); });
  }
  function postOrder(d) {
    $$('.focus', el.onec).forEach(function (n) { n.classList.remove('focus'); });
    $$('tr.new', el.onec).forEach(function (r) { r.classList.remove('new'); });
    var t = $('#onecT'); t.textContent = d.onec.title1; t.style.fontSize = '';
    /* the title is set smaller (20, 18, 16 px) until it fits — one measurement: its width goes with the size of the type */
    var sw = t.scrollWidth, cw = t.clientWidth, f0 = parseFloat(getComputedStyle(t).fontSize) || 22;
    if (sw <= cw + 1) { $('#onecNtf').classList.add('on'); return; }
    var fs = [20, 18, 16].filter(function (f) { return sw * f / f0 <= cw + 1; })[0];
    t.style.fontSize = (fs || 16) + 'px';
    /* a narrow window: the number stays, the date goes — the title is never cut */
    if (!fs) t.textContent = d.onec.title1.split(' от ')[0];
    $('#onecNtf').classList.add('on');
  }

  /* ---------- the run ---------- */
  /* after the hand-off the sheet glides to its place and the robot's card comes in; the robot's clock starts when that is over */
  function moveTime() { return small() ? TM.MOVE_PHONE : phone() ? TM.MOVE_TAB : TM.MOVE_DESK; }
  /* stage 1 is the depersonalisation: the scanner line and the masks, nothing else; the robot's card and lane say that it waits */
  function stage1(d) {
    runMask(TM.MASK - TM.HOLD, TM.HOLD);
    setFlow(2);
    hud('on');
    status('Идёт деперсонализация данных. Цифровой сотрудник документ ещё не получил');
    el.bS.textContent = 'ждёт документ';
    botTick();
    /* the masks are in place: the step is done; the next one begins after a pause, so the two never read as one */
    /* «обезличены» is said when the last mask has closed */
    at(TM.MASK + TM.HUD_DONE, function () { hud('on done'); });
    at(TM.MASK + TM.FLOW_DONE, function () { setFlow(2.5); stageTime(); });
    /* the plate has left before the sheet moves: one event at a time */
    at(TM.MASK + TM.HAND - TM.HUD_OUT, function () { hud(''); });
  }
  /* the hand-off: the document goes to the robot — the sheet glides and the card comes in at the same moment */
  function handOff(d, text, lane) {
    setFlow(3);
    hud('');
    el.scene.dataset.lay = 'duo';                               /* the sheet goes to the left, the robot's card comes in */
    if (small()) docTo(findingEl(d));
    el.engine.classList.remove('wait');
    el.sheet.classList.add('scan');
    status(text);
    el.bS.textContent = lane;
  }
  function startBot(d) { st.anims.push(el.bB.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: d.time * 1000, easing: 'linear' })); }
  function runDoc(d) {
    var T = d.time * 1000, S = TM.MASK + TM.HAND, G = S + st.mv;
    stage1(d);
    at(G, function () { startBot(d); });
    at(S, function () { handOff(d, 'Цифровой сотрудник получил документ и сверяет его с источниками', 'сверяет документ с источниками'); });
    /* the first check comes when the sheet stands in its place and the robot's card is in */
    var slot = (T - TM.LEAD - TM.TAIL) / d.checks.length;
    at(G + TM.LEAD + slot, humStart);
    d.checks.forEach(function (c, i) {
      var t = G + TM.LEAD + i * slot;
      at(t, function () { light(c.k, c.err); card(i, 'now'); });
      if (!c.err) at(t + slot, function () { seen(c.k); });
      at(t + slot * TM.ANSWER, function () { card(i, 'done', c.err); });
    });
    at(G + T, function () { done(d); });
  }
  function runMail(d) {
    var T = d.time * 1000, S = TM.MASK + TM.HAND, G = S + st.mv;
    stage1(d);
    at(G, function () { startBot(d); });
    /* the 1С window opens in the card as soon as the card is in */
    at(S + Math.min(TM.ONEC_OPEN, st.mv), function () { grow(el.onecBox, TM.ONEC_IN, function () { el.onecBox.classList.add('in'); }, true); });
    at(S, function () { handOff(d, 'Цифровой сотрудник получил письмо и создаёт заказ в 1С', 'создаёт заказ в 1С'); });
    /* six fragments of the mail, one after another: the fragment and the outline of its 1С field light together, the value flies and lands */
    var t0 = G + TM.MAIL_LEAD, slot = (T - TM.MAIL_LEAD - TM.MAIL_TAIL) / d.parse.length;
    at(t0 + slot, humStart);
    d.parse.forEach(function (p, i) {
      at(t0 + i * slot, function () {
        var fr = keyEls(p.k)[0], target = el.onec.querySelector('[data-f="' + p.k + '"] .v');
        light([p.k], false); focusField(p.k, true);
        at(TM.FLY, function () { fly(fr, target, p.f, function () { fillField(d, p.k, esc(p.v), true); }); });
      });
      at(t0 + (i + 1) * slot + TM.SEEN, function () { seen([p.k]); });
    });
    at(G + T - TM.DIR, function () { d.dir.forEach(function (x) { focusField(x[0], true); }); at(TM.DIR_FILL, function () { fillDirectory(d, true); }); });
    at(G + T - TM.POST, function () { postOrder(d); });
    at(G + T, function () { done(d); });
  }
  /* the final picture at once: reduced motion and deep links */
  function finishAll(d) {
    maskAll(); hud(''); stageTime(); el.sheet.classList.add('scan'); el.engine.classList.remove('wait');
    el.scene.dataset.lay = 'duo'; st.mv = moveTime();
    if (small()) docTo(findingEl(d));
    if (st.mail) {
      el.onecBox.classList.add('in');
      d.parse.forEach(function (p) { seen([p.k]); fillField(d, p.k, esc(p.v), false); });
      fillDirectory(d, false);
      postOrder(d);
    } else d.checks.forEach(function (c, i) { if (c.err) light(c.k, true); else seen(c.k); card(i, 'done', c.err, true); });
    done(d, true);
  }
  function done(d, instant) {
    st.phase = 'done'; el.scene.dataset.phase = 'done';
    cancelAnimationFrame(st.raf);
    setFlow(4);
    el.bT.innerHTML = ICON.ok + fmt1(total(d)) + NB + 'с';
    el.bB.style.transform = 'scaleX(1)';
    el.bS.textContent = st.mail ? 'готово' : 'найдено расхождение'; el.bS.className = st.mail ? 'ok' : 'fin';
    status('Готово за ' + fmt1(total(d)) + NB + 'с. Вручную — около ' + minutes(d.min));
    if (instant) el.res.classList.add('show');
    else grow(el.res, TM.RES_IN, function () { el.res.classList.add('show'); }, true);
    /* a phone: the result is the end of the card — the card is scrolled to it if it is taller than its place */
    if (small()) at(instant ? 30 : TM.RES_SCROLL, function () {    /* when the result has opened to its full height */
      var bar = !st.mail && el.log.lastElementChild;
      var top = bar ? bar.getBoundingClientRect().top - el.engine.getBoundingClientRect().top + el.engine.scrollTop - el.peek.offsetHeight + 4 : el.engine.scrollHeight;
      el.engine.scrollTo({ top: top, behavior: instant || reduce ? 'auto' : 'smooth' });
      if (instant) docTo(findingEl(d));
    });
    if (instant) {
      /* the person is where he would be at the moment the robot finished */
      st.t0 = performance.now() - whole(d) * 1000; humTick(); humPlace();
      humRun();
    }
    /* the person's lane and cursor stop a while after the finish: nothing keeps moving by itself */
    if (!frozen) at(TM.HUM_FREEZE, humFreeze);
    goal('hp_step2', { doc: d.id });
  }
  function begin() {
    var d = D();
    if (st.phase !== 'idle') return;
    st.phase = 'run'; st.played = true; st.autoPending = false; el.scene.dataset.phase = 'run';
    goal('hp_demo_start', { doc: d.id });
    if (reduce) { finishAll(d); return; }
    st.t0 = performance.now(); st.mv = moveTime();
    humRun(); humTick();
    (st.mail ? runMail : runDoc)(d);
  }

  /* ---------- the control of departments and documents (WAI-ARIA tabs: the scene is the one panel of all of them) ---------- */
  function renderTabs() {
    el.tabs.innerHTML = '<i class="pill" id="pill"></i>' + DOCS.map(function (d, i) {
      return '<button type="button" class="tab" role="tab" id="tab' + i + '" data-i="' + i + '" aria-selected="false" aria-controls="scene"><small>' + esc(d.dept) + '</small><span>' + esc(d.tab) + '</span></button>';
    }).join('');
  }
  function movePill() { var t = $('#tab' + st.doc), p = $('#pill'); if (!t || !p) return; p.style.width = t.offsetWidth + 'px'; p.style.transform = 'translateX(' + t.offsetLeft + 'px)'; }
  function selectTab() {
    $$('.tab', el.tabs).forEach(function (b, i) { var on = i === st.doc; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    el.scene.setAttribute('aria-labelledby', 'tab' + st.doc);
    movePill();
    var t = $('#tab' + st.doc);
    if (t && el.tabs.scrollWidth > el.tabs.clientWidth) el.tabs.scrollTo({ left: Math.max(0, t.offsetLeft - 16), behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ---------- open a document: the picture before the run ---------- */
  function open(i) {
    stop();
    st.doc = i; st.phase = 'idle';
    var d = DOCS[i];
    st.mail = d.kind === 'mail';
    el.scene.dataset.phase = 'idle'; el.scene.dataset.lay = 'solo';
    el.scene.classList.toggle('mail', st.mail);
    selectTab();
    el.sheet.className = 'sheet k-' + d.kind + (st.mail ? ' mailsheet' : '');
    el.doc.className = 'doc' + (st.mail ? ' mail' : '');
    el.doc.innerHTML = st.mail ? PAPER.renderDoc(d) : FORMS[d.kind](d);
    /* one word on every mask, whoever rendered it */
    $$('.pii .rd em', el.doc).forEach(function (e) { e.textContent = TERMS.mask; });
    /* the third step of the path is what the robot does with this document */
    $('[data-s="2"] span', el.flow).textContent = TERMS.step;
    $('[data-s="2"] small', el.flow).textContent = '';
    $('[data-s="3"] span', el.flow).textContent = d.step || 'Сверка с источниками';
    setFlow(1); hud('');
    /* the line of the stage: on a phone it stands in the window of the stage (the document scrolls under it), otherwise on the sheet */
    var hudHome = small() ? el.stage : el.sheetBox;
    if (el.hud.parentNode !== hudHome) hudHome.appendChild(el.hud);
    el.colDoc.scrollTop = 0; el.engine.scrollTop = 0; el.scene.classList.remove('peek'); el.peek.setAttribute('aria-expanded', 'true');
    el.peekT.textContent = d.step || 'Сверка с источниками';
    el.cur.className = 'cur'; el.cur.style.transitionDuration = '0ms'; el.cur.style.transform = 'translate(28px,22px)'; el.curT.style.transform = ''; el.curT.textContent = d.role; st.tw = 0;
    el.sel.style.transitionDuration = '0ms,0ms'; el.sel.style.opacity = 0;
    el.onec.innerHTML = '';
    if (st.mail) PAPER.renderOnec(d, el.onec);
    resetRace(d);
    buildEngine(d);
    fit();                                                     /* fit() also sets the masks to the width of their fragments */
    /* the start by itself was waiting (a new width laid the picture out again meanwhile): it waits again */
    if (st.autoPending) at(TM.AUTOSTART, autoGo);
  }
  function autoGo() { st.autoPending = false; if (st.phase === 'idle') begin(); }

  /* what the form under the scene needs from the scene (lead.js) */
  window.HP_SCENE = { docId: function () { return D().id; }, nb: nb, goal: goal, okIcon: ICON.ok, reduce: reduce, phone: phone };

  /* ---------- events ---------- */
  el.tabs.addEventListener('click', function (e) {
    var b = e.target.closest('.tab'); if (!b) return;
    var i = +b.dataset.i;
    if (i !== st.doc) goal('hp_doc_switch', { doc: DOCS[i].id });
    open(i); begin();
  });
  /* the keys of a tab list: arrows go round, Home and End go to the first and the last; a tab is chosen as it gets focus */
  el.tabs.addEventListener('keydown', function (e) {
    var n = DOCS.length, i = st.doc;
    if (e.key === 'ArrowRight') i = (i + 1) % n; else if (e.key === 'ArrowLeft') i = (i - 1 + n) % n;
    else if (e.key === 'Home') i = 0; else if (e.key === 'End') i = n - 1; else return;
    e.preventDefault(); open(i); begin(); $('#tab' + i).focus();
  });
  el.again.addEventListener('click', function () { open(st.doc); begin(); });
  /* a phone: the handle of the robot's card lowers it to see the whole document, and raises it back */
  el.peek.addEventListener('click', function () { var on = el.scene.classList.toggle('peek'); el.peek.setAttribute('aria-expanded', on ? 'false' : 'true'); });
  /* a new width: a picture before the run is laid out again; a running or finished one only refits */
  var rT = 0, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () { if (window.innerWidth !== lastW && st.phase === 'idle') { lastW = window.innerWidth; open(st.doc); } else { fit(); movePill(); } }, TM.RESIZE);
  });
  /* a hidden browser tab: the person's clock and cursor wait; when the tab is seen again they go on (from the real time —
     the person kept working meanwhile) */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { clearInterval(st.hTimer); st.hTimer = 0; return; }
    if (st.phase === 'idle' || st.humFrozen) return;
    humTick(); humRun();
    if (st.hopWait && st.hop) { st.hopWait = false; st.hop(); }
  });

  /* ---------- start. Deep links: ?doc=<id|n>&state=done&static=1&inn=<digits>&mail=<address>&sent=1 ---------- */
  var docQ = q.get('doc') || '', byId = DOCS.map(function (x) { return x.id; }).indexOf(docQ);
  var doc0 = byId > -1 ? byId : Math.min(DOCS.length - 1, Math.max(0, +docQ || 0));
  renderTabs();
  open(doc0);
  if (q.get('state') === 'done') { st.phase = 'run'; st.played = true; finishAll(D()); }
  /* a still picture of the depersonalisation in progress: ?state=mask&static=1 */
  if (q.get('state') === 'mask') {
    st.phase = 'run'; st.played = true; el.scene.dataset.phase = 'run'; st.t0 = performance.now();
    setFlow(2); hud('on'); el.bS.textContent = 'ждёт документ'; humTick();
    var H0 = el.sheet.offsetHeight, r0 = el.sheet.getBoundingClientRect(), cut = 0.86;
    $$('.pii', el.doc).filter(function (n) { var r = n.getBoundingClientRect(); return (r.top + r.height / 2 - r0.top) / r0.height < cut; })
      .forEach(function (n) { n.classList.add('masked'); });
    el.beam.style.opacity = 1; el.beam.style.transform = 'translateY(' + (H0 * cut - 96) + 'px)';
  }
  /* the comparison starts by itself, once, when the document is on the screen: half of the stage on a desktop, its top part on a phone */
  function autoStart() { if (st.played || frozen) return; st.played = true; st.autoPending = true; at(TM.AUTOSTART, autoGo); }
  if (!frozen && !q.get('state')) {
    if ('IntersectionObserver' in window) {
      var need = small() ? 0.6 : phone() ? 0.15 : 0.5;
      var io = new IntersectionObserver(function (en) { if (en.some(function (x) { return x.intersectionRatio >= need; })) { io.disconnect(); autoStart(); } }, { threshold: [need] });
      io.observe($('#stage'));
    } else autoStart();
  }
  /* the final font metrics: the scene is refitted, never rebuilt, and the stage never gets lower — a page opened already
     scrolled does not jump; with the same sizes the refit writes the same values and nothing moves */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
    fit(true); movePill();
    if (st.phase === 'done' && reduce) humPlace();
  });
})();
