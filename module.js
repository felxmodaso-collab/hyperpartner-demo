/* HyperPartner demo module v15 — the scene (the blocks and the form under it live in sections.js).
   v15 (the customer, 02.12): one screen on a laptop — the sheet lives in a window of a fixed height that scrolls to where the
   work goes on (no zoom); five folders choose the document; the person's cursor goes over different fragments of the sheet
   (humSeq in data.js) and copies each; the clocks are the main accent and the robot's finish is an event; the result is one line.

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
   v24: five seconds after the robot's finish the person's time is fast-forwarded to its end (humFF) and his lane stands
   finished; after that nothing moves by itself (WCAG 2.2.2); «Повторить» and another tab start everything again.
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
    /* v24: after the robot's finish the person's time is fast-forwarded to its end (the owner, 04.12: «быстренько добегал до
       максимума… чтоб это было логически законченно»): FF_AT after the finish, FF_PER for each place left on his way (about
       eight times his usual pace), FF_MIN..FF_MAX in all; then nothing moves by itself any more (WCAG 2.2.2) */
    FF_AT: 5000, FF_PER: 340, FF_TAIL: 300, FF_MIN: 2200, FF_MAX: 3000, FF_HOP: [285, 475],
    AUTOSTART: 800,      /* the scene is in sight: the run starts after this pause */
    RESIZE: 80,          /* a new width is laid out after this pause */
    /* v15, a desktop: the window of the sheet (see winH) */
    /* v23: the title over the scene is a large lead-in of two lines (+50 px), so on 1440×780 the window gets 380 px instead of
       421 and the scene still stands whole on the first screen; never lower than 330 (TASK-UI-V23 п. C) */
    WIN_FIRST: 360, WIN_MIN: 330, WIN_AIR: 10,
    WIN_CAP: 500,        /* v24, from 1280 px: the window of the sheet is never taller — on a large monitor the scene no longer grows
                            to the bottom of the screen, and the window is one height for every document (the documents need
                            different heights: 614 and 632 at 1920×1080, 510 and 516 at 1280×720 — the cap is under all of them) */
    WIN_SLACK: 34,       /* v24, from 1280 px: a screen this much too low for the smallest window still gets it on the first screen
                            (1536×730 — a laptop at 125 % — lacked 21 px and the scene went 170 px under the fold instead) */
    WIN_AIR_WIDE: 22,    /* v24, from 1280 px: air under the scene (the customer: the scene took the whole screen) */
    WIN_EDGE: 36,        /* a place the window scrolls to keeps this much of the sheet around it */
    HUM_DRIVE: 1400,     /* after the robot's finish the window shows the finding this long, then it follows the person */
    COPY: 140,           /* the person: «Ctrl+C» this much after the selection is made */
    /* the person's cursor: quick hands, long looks */
    HOP_RETRY: 700, FIRST_GO: 320, GO_MIN: 240, GO_MAX: 620, GO_BASE: 190, GO_PER_PX: 0.9,
    AIM: [200, 420], DRAG_MIN: 300, DRAG_MAX: 760, DRAG_BASE: 240, DRAG_PER_PX: 1.7, LOOK: [1000, 2300]
  };
  var EASE = 'cubic-bezier(.22,1,.36,1)';                     /* = --ease in module.css */

  function svg(d) { return '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  var ICON = { ok: svg('<path d="M4.5 10.5l3.6 3.5 7.4-8"/>') };

  var el = {
    tabs: $('#tabs'), scene: $('#scene'),
    race: $('#race'), laneH: $('#laneH'), laneB: $('#laneB'), hF: $('#hF'), hFT: $('#hFT'), heroH: $('#heroH'), hN: $('#hN'), hS: $('#hS'), hT: $('#hT'), hB: $('#hB'), bS: $('#bS'), bT: $('#bT'), bB: $('#bB'), again: $('#again'),
    colDoc: $('#colDoc'), scroll: $('#sheetScroll'), sheetBox: $('#sheetBox'), sheet: $('#sheet'), doc: $('#doc'), beam: $('#beam'),
    flow: $('#flow'), hud: $('#hud'), hudT: $('#hudT'), hudS: $('#hudS'), cur: $('#cur'), curT: $('#curT'), sel: $('#sel'),
    stage: $('#stage'), engine: $('#engine'), eIn: $('#eIn'), demo: $('#demo'), segWrap: $('#segWrap'), peek: $('#ePeek'), peekT: $('#ePeekT'), eAcc: $('#eAcc'), eSt: $('#eSt'), log: $('#log'), res: $('#res'), onecBox: $('#onecBox'), onec: $('#onec'), flies: $('#flies')
  };
  var st = { doc: 0, phase: 'idle', run: 0, tm: [], anims: [], hTimer: 0, raf: 0, t0: 0, mail: false, played: false,
    humFrozen: false, hop: null, hopWait: false, lines: null, tw: 0 };

  /* ---------- helpers ---------- */
  /* v23: an escape, not the character itself — a pasted no-break space had become a plain one and «п. 6.2» could break */
  var NB = ' ';
  /* typography of a rendered string: a number keeps its unit and its digit groups, a short preposition is not left at a line end */
  function nb(s) {
    return String(s).replace(/(\d) (?=\d)/g, '$1' + NB).replace(/(\d) (₽|%|с(?=$|[\s.,)]))/g, '$1' + NB + '$2').replace(/ —/g, NB + '—')
      .replace(/№ /g, '№' + NB).replace(/(^|[\s(«])(в|во|у|к|с|со|и|а|на|по|до|из|от|за|не|о|об|п\.)\s+(?=\S)/gi, '$1$2' + NB);
  }
  function fmt1(n) { return n.toFixed(1).replace('.', ','); }
  function fmtMS(sec) { sec = Math.floor(sec); return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
  /* Metrika. The page is static and stands on its own, so with a counter id (HP_CONFIG.metrikaId) it loads the counter itself —
     the standard tag, once; without an id the page asks mc.yandex.ru for nothing. The goals: hp_demo_start, hp_doc_switch,
     hp_step2 (module.js), hp_lead_start, hp_lead_sent (sections.js). What is typed into the form is not recorded by the
     session replay: its fields carry the class ym-disable-keys (index.html) */
  if (CFG.metrikaId && typeof window.ym !== 'function') {
    (function (m, e, t, r, i, k, a) { m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); }; m[i].l = 1 * new Date(); k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a); })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(CFG.metrikaId, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
  }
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
    st.humFrozen = false; st.hop = null; st.hopWait = false; st.humDrive = false; st.botDone = false; st.hr = null;
    st.humFin = false; st.hg = (st.hg || 0) + 1; st.ff = null;  /* the person's way of the last run is dropped (see atg) */
    el.flies.innerHTML = '';
  }
  function keyEls(k) { return $$('[data-k="' + k + '"]', el.doc); }

  /* ---------- layout: the sheet keeps its own width and is scaled to its place; the 1С window is zoomed to the card.
     All reads first, then all writes (twice: the sheet and the robot's card are measured without the old sizes).
     keepH — the stage never gets lower than it is (a refit after the fonts have loaded must not move the page) ---------- */
  function fit(keepH) {
    var two = !phone();
    /* reads */
    var cw = el.colDoc.clientWidth, keep = el.colDoc.scrollTop, keepE = el.eIn.scrollTop, narrow = !two && cw < 640;
    var ob = st.mail ? el.onecBox.clientWidth : 0, stw = two ? el.stage.clientWidth : 0;
    var oldH = parseFloat(el.stage.style.height) || 0;
    /* writes: a phone lays the sheet out again for the narrow column (a little wider than it, so a table keeps its columns) */
    if (st.mail) fitOnec(two, ob);
    el.sheet.classList.toggle('narrow', narrow);
    el.sheet.style.width = narrow ? Math.round(cw / 0.9) + 'px' : '';
    el.sheetBox.style.height = '0px';                          /* the robot's card is measured without the old sheet */
    if (two) { el.stage.style.height = ''; el.engine.style.maxHeight = ''; }
    /* the robot's card grows while it works: it is measured as it will be in the end (class measure shows all its parts) */
    el.engine.classList.add('measure');
    /* reads */
    var sw = el.sheet.offsetWidth, sh = el.sheet.offsetHeight, eh = el.engine.offsetHeight;
    /* writes */
    el.engine.classList.remove('measure');
    /* v15: the sheet keeps its natural size (never zoomed to the height — the owner, 12.11: «весь этот зум прям хаоса
       наводит»); on a desktop it lives in a window of a fixed height that scrolls to where the work goes on */
    var s = two ? Math.min(1, cw / sw) : Math.min(1.12, cw / sw);
    var bw = Math.floor(sw * s), bh = Math.floor(sh * s);
    el.sheet.style.transform = 'scale(' + s.toFixed(4) + ')';
    el.sheetBox.style.width = bw + 'px';
    el.sheetBox.style.height = bh + 'px';
    if (two) {
      /* the window and the robot's card are as high as the screen lets them be with the folders and the lanes over them:
         the whole race is seen without scrolling the page. The height is set once per layout: nothing under the scene moves.
         Before the hand-off the window stands alone in the middle of the stage (--cx) */
      var H = winH(Math.max(eh, bh));
      if (keepH && oldH) H = Math.max(H, Math.min(oldH, Math.max(eh, bh)));
      el.stage.style.height = H + 'px';
      el.engine.style.maxHeight = H + 'px';                    /* the card grows with its parts up to the window, no further */
      el.stage.style.setProperty('--cx', ((stw - cw) / 2).toFixed(1) + 'px');
    } else el.engine.style.maxHeight = '';
    st.lines = null;                                           /* the lines of the sheet are measured again when needed */
    st.tw = 0;                                                 /* and the label of the person's cursor: it was measured before the
                                                                  fonts had loaded and stood out of the window by the difference */
    fitMasks();
    el.colDoc.scrollTop = keep;
    el.eIn.scrollTop = keepE;                                  /* the measure above has let the card's inside back to its top */
  }
  /* the height of the window of the sheet on a desktop. First choice: the folders, the lanes, the window and the result stand on
     the first screen together with the title of the page (H0). If the screen is too low for a window of WIN_FIRST px that way,
     the same set fits the screen when the page is scrolled to the folders (H1). Never more than the document and the card need,
     never less than WIN_MIN */
  /* the place of a node in the page by its layout, not by its painted box: getBoundingClientRect counts transforms, and the
     first fit after a bare link runs while the entrance (.intro, rise in module.css) still holds the scene 14 px low — the
     window came out of the other branch of winH (H1, 556 px instead of 422 at 1440×780) and every later open() set it back,
     so the first folder click moved the page by 134 px (TASK-FIX-V21 п. 1). Offsets ignore transforms: the same number from
     the first frame to the last, whatever animates meanwhile (the entrance) */
  function pageTop(n) {
    var y = 0;
    for (; n; n = n.offsetParent) y += n.offsetTop + (n.offsetParent ? n.offsetParent.clientTop : 0);
    return y;
  }
  function winH(need) {
    var seg = pageTop(el.segWrap), top = pageTop(el.stage);
    var padB = parseFloat(getComputedStyle(el.demo).paddingBottom) || 0, vh = window.innerHeight;
    var air = window.innerWidth >= 1280 ? TM.WIN_AIR_WIDE : TM.WIN_AIR;
    var H0 = vh - top - padB - air, H1 = vh - (top - seg) - padB - 2 * air;
    var H = H0 >= TM.WIN_FIRST ? H0 : H1;
    if (window.innerWidth >= 1280) {
      if (H0 < TM.WIN_FIRST && H0 >= TM.WIN_MIN - TM.WIN_SLACK) H = Math.max(TM.WIN_MIN, H0);
      H = Math.min(H, TM.WIN_CAP);
    }
    return Math.round(Math.min(need, Math.max(TM.WIN_MIN, H)));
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
  /* a desktop: the window of the sheet scrolls just as far as needed for a place (y0..y1, in the window's content pixels) to be
     seen with WIN_EDGE of the sheet around it; a place taller than the window is shown from its top */
  function winY(y0, y1, smooth) {
    var c = el.colDoc, h = c.clientHeight, top = c.scrollTop, m = TM.WIN_EDGE, to = null;
    if (y1 - y0 + 2 * m > h || y0 - m < top) to = y0 - m;
    else if (y1 + m > top + h) to = y1 + m - h;
    if (to === null) return;
    to = clamp(to, 0, Math.max(0, c.scrollHeight - h));
    if (Math.abs(to - top) < 2) return;
    st.winGo = { to: to, at: performance.now() };              /* where the window is going: the cursor's label is placed for that picture */
    c.scrollTo({ top: to, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }
  function winShow(nodes, smooth) {
    if (phone() || !nodes || !nodes.length) return;
    var c = el.colDoc, cr = c.getBoundingClientRect(), y0 = Infinity, y1 = -Infinity;
    nodes.forEach(function (n) { var r = n.getBoundingClientRect(); if (!r.height) return; y0 = Math.min(y0, r.top); y1 = Math.max(y1, r.bottom); });
    if (y0 === Infinity) return;
    winY(y0 - cr.top + c.scrollTop, y1 - cr.top + c.scrollTop, smooth !== false);
  }
  /* a desktop: the robot's card is no taller than the window; what has just come in is scrolled into sight inside it
     (offsets, not rectangles: a part that is coming in is still moved by its animation). whole — its top is seen too */
  function offIn(node) {
    var w = el.eIn, y = 0, n = node;
    for (; n && n !== w && n !== el.engine; n = n.offsetParent) y += n.offsetTop;
    return n === el.engine ? y - w.offsetTop : y;
  }
  function engShow(node, whole, instant) {
    if (phone() || !node) return;
    var w = el.eIn, y = offIn(node);
    /* v24, the letter: its result sticks to the bottom of the card over the 1С window (module.css) — the window goes back to its top */
    if (st.mail && node === el.res) { if (w.scrollTop > 1) w.scrollTo({ top: 0, behavior: reduce || instant ? 'auto' : 'smooth' }); return; }
    var h = w.clientHeight, b = y + node.offsetHeight, to = w.scrollTop;
    if (b > to + h) to = b - h;
    /* the result is seen whole together with its title bar — the row of the finding over it */
    if (whole) { var head = node === el.res && !st.mail && el.log.lastElementChild; y = head ? offIn(head) : y; if (y < to) to = y; }
    to = clamp(to, 0, Math.max(0, w.scrollHeight - h));
    if (Math.abs(to - w.scrollTop) > 1) w.scrollTo({ top: to, behavior: reduce || instant ? 'auto' : 'smooth' });
  }
  /* a phone: a place of the document comes to the strip that stays seen over the robot's card */
  function docTo(node) {
    if (!node) return;
    var c = el.colDoc, top = node.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop - 12;
    c.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
  }
  function findingEl(d) { var k = d.checks ? d.checks[d.checks.length - 1].k[0] : d.parse[2].k; return keyEls(k)[0]; }
  function runMask(M, hold) {
    /* v15: a desktop window is lower than the sheet too — it follows the scanner line the same way */
    followScan(M, hold);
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
  /* the label with his role: next to the arrow, over or under it, sliding along it — the first place inside the window where
     it lies on no line of the sheet, or else the place where it hides least */
  var LBL_H = 30, LBL_PAD = 3;
  /* the part of the sheet's box seen in its window, in the box's pixels. A desktop window is lower than the sheet and scrolls:
     a label kept only inside the box stood over the window's top edge (03.12, the invoice: «Менеджер по закупкам» was cut).
     Where winY is taking the window right now counts, not where it still is */
  function boxSeen(B) {
    var c = el.colDoc, cr = c.getBoundingClientRect(), k = B.k, ahead = 0;
    if (st.winGo && performance.now() - st.winGo.at < 900) ahead = (st.winGo.to - c.scrollTop) / k;
    return { t: (cr.top - B.top + ahead) * k, b: (cr.bottom - B.top + ahead) * k, l: (cr.left - B.left) * k, r: (cr.right - B.left) * k };
  }
  function labelSpot(x, y, B) {
    var rs = textRects(B);
    if (!st.tw) { el.cur.classList.remove('mini'); st.tw = el.curT.offsetWidth; }
    /* the label stays inside the seen part when the arrow is there (an arrow out of the window takes its label with it) */
    var V = boxSeen(B), seen = y >= V.t && y <= V.b;
    var T0 = seen ? Math.max(2, V.t + 2) : 2, T1 = (seen ? Math.min(B.h, V.b) : B.h) - LBL_H - 2;
    /* how much of the sheet a place would hide: the area of the lines under it; the arrow itself counts fourfold */
    var arrow = [x - 3, y - 2, x + 19, y + 24];
    function hidden(L, T, w) {
      var a = L - LBL_PAD, b = T - LBL_PAD, c = L + w + LBL_PAD, d = T + LBL_H + LBL_PAD, s = 0;
      function over(r, k) { var ox = Math.min(c, r[2]) - Math.max(a, r[0]), oy = Math.min(d, r[3]) - Math.max(b, r[1]); if (ox > 0 && oy > 0) s += ox * oy * k; }
      for (var i = 0; i < rs.length; i++) over(rs[i], 1);
      over(arrow, 4);
      return s;
    }
    /* the first place that hides nothing; if every place inside the window hides something — the one that hides least.
       v21: the full label always (the avatar-only label this rule once chose was never drawn by the CSS: the owner has only
       ever seen the full one, and asked for it to stay inside the window) */
    function find(w) {
      var dys = [24, -34, 40, -50], L0 = Math.max(2, V.l + 2), L1 = Math.min(B.w, V.r) - w - 2, best = null;
      for (var j = 0; j < dys.length; j++) {
        var T = clamp(y + dys[j], T0, T1);
        for (var L = x + 12; L >= x - w - 6; L -= 12) {
          var L2 = clamp(L, L0, L1), h = hidden(L2, T, w);
          if (!h) return { dx: L2 - x, dy: T - y };
          if (!best || h < best.h) best = { h: h, dx: L2 - x, dy: T - y };
        }
      }
      return best || { dx: 12, dy: 24 };
    }
    var p = find(st.tw); p.mini = false; return p;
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
  /* v15: his way over the sheet (humSeq in data.js) — one fragment after another, as he copies them into his 1С; a fragment
     is found as the text of the sheet (personal data and small captions are skipped). Without humSeq — the places of his step */
  function seqRuns(d) {
    if (st.seq) return st.seq;
    var texts = [], w = document.createTreeWalker(el.doc, NodeFilter.SHOW_TEXT, null), t;
    while ((t = w.nextNode())) if (t.nodeValue.trim() && !t.parentNode.closest('.pii, small')) texts.push(t);
    function norm(s) { return s.replace(/[  ]/g, ' '); }
    var out = [];
    (d.humSeq || []).forEach(function (it) {
      var s = norm(typeof it === 'string' ? it : it.s), n = typeof it === 'string' ? 0 : it.n || 0;
      for (var i = 0; i < texts.length; i++) {
        var v = norm(texts[i].nodeValue), a = v.indexOf(s);
        while (a > -1) { if (n-- === 0) { out.push({ t: texts[i], a: a, b: a + s.length }); return; } a = v.indexOf(s, a + 1); }
      }
    });
    return (st.seq = out.length ? out : null);
  }
  function humList(d) { return seqRuns(d) || humRuns(humEls(d, humStep())); }
  /* a still picture: he stands with the first fragment of his way selected */
  function humPlace() {
    if (!HUM || small() || st.humFin) return;                  /* v24: his work is over — his cursor has left the sheet */
    var B = boxRect(), run = humList(D())[0], r = run && runRect(run, B);
    el.cur.classList.add('on');
    if (!r) { curXY(40, 40, 0, null, B); return; }
    selShow(r, 0); curXY(r.x + r.w + 1, r.y + r.h * 0.6, 0, null, B);
  }
  /* he works as a person does: quick hands, long looks. A quick move to a requisite, he drags a selection over it
     (to compare it with his 1С), holds while he looks there, then goes to the next one. He stops when the lane stops
     (st.humFrozen) with his last requisite selected; while the browser tab is hidden he waits (st.hopWait) */
  var FAST = 'cubic-bezier(.16,.84,.3,1)', DRAG = 'cubic-bezier(.4,0,.3,1)';
  /* the window of the sheet comes to the fragment the person works on now (after the robot's finish) */
  function humShow(smooth) {
    var r = st.hr; if (!r || phone()) return;
    var B = boxRect(), bt = B.top - el.colDoc.getBoundingClientRect().top + el.colDoc.scrollTop;
    winY(bt + r.y, bt + r.y + r.h, smooth);
  }
  /* the window has scrolled after the label was placed (to the finding at the robot's finish, to the person, by the wheel):
     when it stands still, the label is placed again inside it (03.12: it stood over the window's top and bottom edges) */
  var relT = 0;
  el.colDoc.addEventListener('scroll', function () {
    /* the soft edges of the window (module.css .col-doc.scrolled): only once it has left its top */
    el.colDoc.classList.toggle('scrolled', el.colDoc.scrollTop > 0);
    clearTimeout(relT);
    relT = setTimeout(function () {
      if (!HUM || small() || !el.cur.classList.contains('on') || st.cx == null) return;
      st.winGo = null;                                           /* the window stands where it is going */
      var p = labelSpot(st.cx, st.cy, boxRect());
      el.curT.style.transitionDuration = '400ms,250ms';
      el.curT.style.transform = 'translate(' + p.dx.toFixed(1) + 'px,' + p.dy.toFixed(1) + 'px)';
    }, 120);
  }, { passive: true });
  /* the moment of «Ctrl+C»: a small sign of copying blinks at the arrow, no words */
  function copied() { if (reduce) return; el.cur.classList.remove('cp'); void el.cur.offsetWidth; el.cur.classList.add('cp'); }
  function rnd(a) { return a[0] + Math.random() * (a[1] - a[0]); }
  /* v24: a step of the person's slow way; dropped as soon as the fast-forward takes his cursor over (st.hg), so a move that
     was already planned never pulls the cursor back in the middle of it */
  function atg(ms, fn) { var g = st.hg; at(ms, function () { if (g === st.hg) fn(); }); }
  function humStart() {
    if (!HUM || small()) return;
    var first = true, at = atg;                                /* every step below is dropped with the slow way */
    st.hn = 0;                                                 /* the next place of his way (the fast-forward goes on from it) */
    st.hop = function hop() {
      if (st.humFrozen) return;
      if (document.hidden) { st.hopWait = true; return; }
      var B = boxRect(), list = humList(D());
      var run = list.length && list[st.hn++ % list.length], r = run && runRect(run, B);
      if (!r) { at(TM.HOP_RETRY, hop); return; }
      /* after the robot's finish (and a look at the finding) the window of the sheet follows him */
      st.hr = r;
      if (st.humDrive) humShow(true);
      selHide();                                                   /* a click elsewhere drops the old selection */
      var go = 0;
      if (first) { first = false; curXY(r.x - 26, r.y + r.h + 22, 0, null, B); el.cur.classList.add('on'); go = TM.FIRST_GO; }   /* he appears next to what he reads */
      else go = clamp(TM.GO_BASE + Math.hypot(r.x - st.cx, r.y - st.cy) * TM.GO_PER_PX, TM.GO_MIN, TM.GO_MAX);
      at(first ? 0 : 30, function () { curXY(r.x - 1, r.y + r.h * 0.55, go, FAST); });                         /* a quick move to its beginning */
      at(go + rnd(TM.AIM), function () {                                                                         /* he aims */
        var drag = clamp(TM.DRAG_BASE + r.w * TM.DRAG_PER_PX, TM.DRAG_MIN, TM.DRAG_MAX);
        selShow(r, drag);
        curXY(r.x + r.w + 1, r.y + r.h * 0.6, drag, DRAG);                                                       /* drags the selection */
        at(drag + TM.COPY, copied);                                                                              /* Ctrl+C */
        at(drag + rnd(TM.LOOK), hop);                                                                            /* looks into his 1С, then the next one */
      });
    };
    st.hop();
  }

  /* ---------- the document after the hand-off: the sheet steps back, the checked places come forward ---------- */
  /* a place comes forward and stays */
  function light(keys, err) {
    var all = [];
    keys.forEach(function (k) { keyEls(k).forEach(function (e) { e.classList.add('lit', err ? 'err' : 'ok'); all.push(e); }); });
    /* the window of the sheet comes to the place the robot is checking (while the robot works, it leads the window) */
    if (st.phase === 'run') winShow(all);
  }

  /* a checked place returns to the calm sheet when the next check begins; only the finding stays framed */
  function seen(keys) {
    keys.forEach(function (k) { keyEls(k).forEach(function (e) { e.classList.remove('lit', 'ok'); }); });
  }

  /* ---------- the race ---------- */
  function resetRace(d) {
    el.hN.textContent = d.role;
    el.hS.textContent = ''; el.hS.className = '';
    el.hT.innerHTML = '0:00 <small>из' + NB + fmtMS(d.min * 60) + '</small>';
    el.hB.style.transform = 'scaleX(0)';
    el.laneH.classList.remove('ff');
    el.bS.textContent = ''; el.bS.className = '';
    el.bT.innerHTML = '0,0' + NB + 'с'; el.bT.className = 'tm';   /* dim until the robot has the document: nothing is counted for it */
    el.bB.style.transform = 'scaleX(0)';
    el.race.classList.remove('fin');
  }
  /* the person's lane runs in real time from the moment the document arrived and never hurries; its bar starts from nothing */
  function humTick() {
    var d = D(), total = d.min * 60, e = Math.min(total, (performance.now() - st.t0) / 1000);
    var n = d.hum.length, i = Math.min(n - 1, Math.floor(e / total * n));
    /* v15: once the robot is done, the person's lane says how much of his work is still ahead (no sign in front of the number) */
    if (e >= total) { el.hS.textContent = humDone(d); el.hS.className = 'done'; }
    else if (st.botDone) { el.hS.textContent = 'ещё ' + Math.max(1, Math.round(100 * (1 - e / total))) + NB + '% работы'; el.hS.className = 'left'; }
    else { el.hS.textContent = d.hum[i]; el.hS.className = ''; }
    el.hT.innerHTML = fmtMS(e) + ' <small>из' + NB + fmtMS(total) + '</small>';
    el.hB.style.transform = 'scaleX(' + (e / total).toFixed(4) + ')';
    if (e >= total) { clearInterval(st.hTimer); st.hTimer = 0; }
  }
  function humRun() { if (!st.hTimer && !st.humFrozen && !frozen) st.hTimer = setInterval(humTick, TM.HUM_TICK); }
  /* ---------- v24: the person's time is fast-forwarded to its end. Before, his lane stopped at 0:19–0:20 twelve seconds after
     the robot's finish and the race never ended (the customer and the owner, 04.12). Now, FF_AT after the finish: a sign over
     his clock says the time is sped up, the clock runs to his whole time (min of data.js) with an ease in and out, «ещё N %
     работы» runs down to nothing with it, his cursor goes over the places left on his way at about eight times his pace —
     a quick move, a selection, «Ctrl+C» — and the lane ends: the clock on its maximum, the line says what he has done, the
     cursor leaves the sheet. Another document or «Повторить» meanwhile drops all of it (stop(): st.run, st.hg) ---------- */
  /* the words are those of data.js; until it names them the lane says «готово» (as v23 did at the end of his time) and the sign
     uses the words of TASK-UI-V24-A */
  function humDone(d) { return d.humDone || 'готово'; }
  function ffWord() { return TERMS.fast || 'время ускорено'; }
  function humDraw(d, e, left) {
    var tot = d.min * 60;
    el.hT.innerHTML = fmtMS(e) + ' <small>из' + NB + fmtMS(tot) + '</small>';
    el.hB.style.transform = 'scaleX(' + (e / tot).toFixed(4) + ')';
    el.hS.textContent = 'ещё ' + left + NB + '% работы'; el.hS.className = 'left';
  }
  function humFinal(instant) {
    var d = D(), tot = d.min * 60;
    st.humFin = true; st.humFrozen = true; st.hg++; clearInterval(st.hTimer); st.hTimer = 0;
    el.hT.innerHTML = fmtMS(tot) + ' <small>из' + NB + fmtMS(tot) + '</small>';
    el.hB.style.transform = 'scaleX(1)';
    el.hS.textContent = humDone(d); el.hS.className = 'done';
    el.laneH.classList.remove('ff');
    /* the cursor leaves the sheet: it drifts aside and fades (.cur>* opacity in module.css) */
    selHide();
    if (!instant && st.cx != null && el.cur.classList.contains('on')) curXY(st.cx + 36, st.cy + 28, 450, EASE);
    el.cur.classList.remove('on', 'cp');
  }
  function humFF() {
    if (st.humFin || st.phase !== 'done') return;
    var d = D(), tot = d.min * 60, t1 = performance.now(), e0 = Math.min(tot, (t1 - st.t0) / 1000), run = st.run;
    st.humFrozen = true; st.hg++; clearInterval(st.hTimer); st.hTimer = 0;   /* the slow way and the real-time clock stop */
    /* the places left on his way: from the next one to the end of humSeq */
    var list = HUM && !small() && el.cur.classList.contains('on') ? humList(d) : [], n0 = list.length ? st.hn % list.length : 0;
    var rest = list.slice(n0);
    var dur = clamp(rest.length * TM.FF_PER + TM.FF_TAIL, TM.FF_MIN, TM.FF_MAX);
    var hopT = rest.length ? clamp((dur - TM.FF_TAIL) / rest.length, TM.FF_HOP[0], TM.FF_HOP[1]) : 0;
    st.ff = { at: t1, dur: dur };                               /* for the checks: when it began and how long it runs */
    el.hFT.textContent = ffWord();
    el.laneH.classList.add('ff');
    /* a step of the fast way never comes after the end (the cursor has left the sheet by then) */
    function ffAt(ms, fn) { at(ms, function () { if (!st.humFin) fn(); }); }
    rest.forEach(function (run1, j) {
      ffAt(j * hopT, function () {
        var B = boxRect(), r = runRect(run1, B); if (!r) return;
        st.hr = r; st.hn++;
        humShow(true);
        selHide();
        curXY(r.x - 1, r.y + r.h * 0.55, Math.round(hopT * 0.36), FAST);
        ffAt(Math.round(hopT * 0.4), function () {
          selShow(r, Math.round(hopT * 0.3));
          curXY(r.x + r.w + 1, r.y + r.h * 0.6, Math.round(hopT * 0.3), DRAG);
        });
        ffAt(Math.round(hopT * 0.74), copied);
      });
    });
    /* the clock: slow at first, fastest in the middle, landing on its maximum */
    (function f(now) {
      if (run !== st.run) return;
      var p = clamp((now - t1) / dur, 0, 1), k = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, e = e0 + (tot - e0) * k;
      if (p < 1) { humDraw(d, e, Math.round(100 * (1 - e / tot))); st.raf2 = requestAnimationFrame(f); }
      else humFinal();
    })(t1);
  }
  /* the whole way of the document, seconds: the filter, the hand-off, the robot's own work */
  function whole(d) { return (TM.MASK + TM.HAND + st.mv) / 1000 + d.time; }
  /* the robot's own time: its clock starts when it gets the document — while it waits, nothing is counted for it */
  function total(d) { return d.time; }
  function botTick() {
    if (st.phase !== 'run') return;
    var t = (performance.now() - st.t0 - TM.MASK - TM.HAND - st.mv) / 1000;
    if (t >= 0) { el.bT.textContent = fmt1(Math.min(total(D()), t)) + NB + 'с'; el.bT.classList.add('go'); }
    st.raf = requestAnimationFrame(botTick);
  }

  /* ---------- the robot's card: what it is connected to, the checks, the result with its source ---------- */
  /* v15 (the customer: «ИИ-шный стиль»): one large line of the finding, one line that explains it, one thing the robot did
     (the first of res.acts — it stops the document), one way to the form. The source, the pair of records and the other
     actions stay in data.js and are not shown */
  function actsHTML(d) { return '<p class="r-act">' + ICON.ok + '<span>' + esc(nb(d.res.acts[0])) + '</span></p>'; }
  function resultHTML(d) {
    var r = d.res, big = r.big || fmt1(total(d)) + ' с';
    return '<div class="r-card' + (d.checks ? '' : ' ok') + '"><p class="r-h">' + esc(nb(r.t)) + ' <b class="r-big">' + esc(nb(big)) + '</b></p><p class="r-cap">' + esc(nb(r.cap)) + '</p>' +
      /* v24: no link to the form here (the customer, 04.12: «не нужно пихать прям везде — она только место занимает») —
         the card ends with the one thing the robot did */
      actsHTML(d) + '</div>';
  }
  function buildEngine(d) {
    /* v15: the chips of the sources are gone (each check names its source in its own words) */
    el.eAcc.innerHTML = '';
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
    if (reduce) { show(); engShow(node, node === el.res); return; }
    /* a desktop: the card is no taller than the window — the part that comes in is scrolled into sight (the result whole) */
    at(30, function () { engShow(node, node === el.res); });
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
    /* v15: the finish of the robot is an event — its clock stops with the mark «готово», the lane flashes once, and the
       person's lane, still ticking, says how much of his work is ahead */
    el.bT.innerHTML = ICON.ok + fmt1(total(d)) + NB + 'с'; el.bT.className = 'tm go';
    el.bB.style.transform = 'scaleX(1)';
    /* «готово» only: what was found is the title bar of the result card right under it */
    el.bS.innerHTML = '<i class="okp">готово</i>'; el.bS.className = 'ok';
    st.botDone = true; el.race.classList.add('fin'); humTick();
    status('Готово за ' + fmt1(total(d)) + NB + 'с. Вручную — около ' + minutes(d.min));
    if (instant) { el.res.classList.add('show'); engShow(el.res, true, true); }
    else grow(el.res, TM.RES_IN, function () { el.res.classList.add('show'); }, true);
    /* a desktop: the window of the sheet shows the finding, then it follows the person (he goes on working) */
    if (!st.mail) winShow([findingEl(d)], !instant);
    if (instant) st.humDrive = true; else at(TM.HUM_DRIVE, function () { st.humDrive = true; humShow(true); });
    /* a phone: the result is the end of the card — the card is scrolled to it if it is taller than its place */
    if (small()) at(instant ? 30 : TM.RES_SCROLL, function () {    /* when the result has opened to its full height */
      var bar = !st.mail && el.log.lastElementChild;
      var top = bar ? bar.getBoundingClientRect().top - el.engine.getBoundingClientRect().top + el.engine.scrollTop - el.peek.offsetHeight + 4 : el.engine.scrollHeight;
      el.engine.scrollTo({ top: top, behavior: instant || reduce ? 'auto' : 'smooth' });
      if (instant) docTo(findingEl(d));
    });
    /* v24: reduced motion and still pictures show the person's lane at its end at once (nothing runs by itself there) */
    if (instant && reduce) humFinal(true);
    else {
      if (instant) {
        /* the person is where he would be at the moment the robot finished */
        st.t0 = performance.now() - whole(d) * 1000; humTick(); humPlace();
        humRun();
      }
      /* a while after the finish his time is fast-forwarded to its end; then nothing moves by itself */
      at(TM.FF_AT, humFF);
    }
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
  /* v15: folders as in v3 — a sheet peeps out of each, the name of the document and its department under it; the open folder
     is dark. Before, a strip «ЗАКУПКИ / Счёт на оплату …» did not read as a choice of several documents (the customer, 02.12) */
  var THUMB = {
    invoice: '<rect x="10" y="9" width="50" height="5" rx="2.5"/><rect x="10" y="19" width="36" height="3" rx="1.5" class="l"/><rect x="10" y="25" width="44" height="3" rx="1.5" class="l"/><g class="g"><rect x="10" y="34" width="100" height="26" rx="2"/><path d="M10 43h100M10 51h100M62 34v26M80 34v26M96 34v26"/></g>',
    mail: '<rect x="10" y="9" width="14" height="3" rx="1.5" class="l"/><rect x="28" y="9" width="46" height="3" rx="1.5"/><rect x="10" y="16" width="14" height="3" rx="1.5" class="l"/><rect x="28" y="16" width="60" height="3" rx="1.5"/><g class="g"><path d="M10 25h100"/></g><rect x="10" y="32" width="96" height="3" rx="1.5" class="l"/><rect x="10" y="39" width="84" height="3" rx="1.5" class="l"/><rect x="10" y="46" width="90" height="3" rx="1.5" class="l"/><rect x="10" y="53" width="60" height="3" rx="1.5" class="l"/>',
    akt: '<rect x="40" y="8" width="40" height="5" rx="2.5"/><rect x="22" y="17" width="76" height="3" rx="1.5" class="l"/><g class="g"><rect x="10" y="26" width="100" height="34" rx="2"/><path d="M10 33h100M10 40h100M10 47h100M10 54h100M60 26v34M30 26v34M45 26v34M75 26v34M90 26v34"/></g>',
    contract: '<rect x="34" y="8" width="52" height="5" rx="2.5"/><rect x="10" y="20" width="100" height="3" rx="1.5" class="l"/><rect x="10" y="27" width="92" height="3" rx="1.5" class="l"/><rect x="10" y="34" width="98" height="3" rx="1.5" class="l"/><rect x="10" y="44" width="30" height="3" rx="1.5"/><rect x="10" y="51" width="96" height="3" rx="1.5" class="l"/><rect x="10" y="58" width="70" height="3" rx="1.5" class="l"/>',
    cert: '<g class="g"><rect x="7" y="5" width="106" height="60" rx="3"/></g><rect x="30" y="12" width="60" height="5" rx="2.5"/><rect x="40" y="21" width="40" height="3" rx="1.5" class="l"/><rect x="14" y="31" width="92" height="3" rx="1.5" class="l"/><rect x="14" y="38" width="80" height="3" rx="1.5" class="l"/><rect x="14" y="45" width="88" height="3" rx="1.5" class="l"/><rect x="14" y="53" width="50" height="3" rx="1.5"/>'
  };
  function renderTabs() {
    el.tabs.innerHTML = DOCS.map(function (d, i) {
      return '<button type="button" class="tab" role="tab" id="tab' + i + '" data-i="' + i + '" aria-selected="false" aria-controls="scene">' +
        '<span class="back" aria-hidden="true"></span><span class="paper" aria-hidden="true"><svg viewBox="0 0 120 70">' + (THUMB[d.kind] || THUMB.contract) + '</svg></span>' +
        '<span class="front"><b>' + esc(d.tab) + '</b><small>' + esc(d.dept) + '</small></span></button>';
    }).join('');
  }
  function movePill() {}
  /* v24 (TASK-UI-V24-B п. C): on a phone the strip of pills says once that it scrolls — when the scene is first shown (after the
     entrance, if there is one) the pills slide a little to the left and come back (phone.css .seg.nudge). Not with reduced
     motion or on a still picture, not when everything fits */
  function nudgeTabs() {
    if (reduce || !smallMQ.matches) return;
    var go = function () {
      if (document.documentElement.classList.contains('intro')) { setTimeout(go, 400); return; }
      setTimeout(function () {
        if (el.tabs.scrollWidth <= el.tabs.clientWidth + 4) return;
        el.tabs.classList.add('nudge');
        setTimeout(function () { el.tabs.classList.remove('nudge'); }, 1300);
      }, 900);
    };
    go();
  }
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
    /* v15: the sheet scrolls in its window on a desktop too, so the plate stands in the stage (in the middle of the window) */
    var hudHome = el.stage;
    if (el.hud.parentNode !== hudHome) hudHome.appendChild(el.hud);
    st.seq = null;
    el.colDoc.scrollTop = 0; el.engine.scrollTop = 0; el.eIn.scrollTop = 0; el.scene.classList.remove('peek'); el.peek.setAttribute('aria-expanded', 'true');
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

  /* what the form under the scene needs from the scene (sections.js) */
  /* another document is chosen: it simply changes and its run begins (v23: the turning column of v21 is gone — the owner,
     03.12: «уходим от куба»; the swipe lived in that layer, so a document is chosen by its folder only) */
  function go(i) {
    if (IN && IN.on) introEnd(true, true);                     /* v24: a document chosen during the entrance ends it (without a pointer — by a script) */
    st.autoPending = false;
    open(i); begin();
  }
  window.HP_SCENE = { docId: function () { return D().id; }, nb: nb, goal: goal, okIcon: ICON.ok, reduce: reduce, phone: phone,
    ff: function () { return st.ff || null; } };                /* v24, for the checks: when the fast-forward began, how long it runs */

  /* ---------- events ---------- */
  el.tabs.addEventListener('click', function (e) {
    var b = e.target.closest('.tab'); if (!b) return;
    var i = +b.dataset.i;
    if (i !== st.doc) goal('hp_doc_switch', { doc: DOCS[i].id });
    go(i);
  });
  /* the keys of a tab list: arrows go round, Home and End go to the first and the last; a tab is chosen as it gets focus */
  el.tabs.addEventListener('keydown', function (e) {
    var n = DOCS.length, i = st.doc;
    if (e.key === 'ArrowRight') i = (i + 1) % n; else if (e.key === 'ArrowLeft') i = (i - 1 + n) % n;
    else if (e.key === 'Home') i = 0; else if (e.key === 'End') i = n - 1; else return;
    e.preventDefault(); go(i); $('#tab' + i).focus();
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
  nudgeTabs();
  if (q.get('state') === 'done') { st.phase = 'run'; st.played = true; finishAll(D()); }
  /* a still picture of the depersonalisation in progress: ?state=mask&static=1 */
  if (q.get('state') === 'mask') {
    st.phase = 'run'; st.played = true; el.scene.dataset.phase = 'run'; st.t0 = performance.now();
    setFlow(2); hud('on'); el.bS.textContent = 'ждёт документ'; humTick();
    var H0 = el.sheet.offsetHeight, r0 = el.sheet.getBoundingClientRect(), cut = 0.86;
    $$('.pii', el.doc).filter(function (n) { var r = n.getBoundingClientRect(); return (r.top + r.height / 2 - r0.top) / r0.height < cut; })
      .forEach(function (n) { n.classList.add('masked'); });
    el.beam.style.opacity = 1; el.beam.style.transform = 'translateY(' + (H0 * cut - 96) + 'px)';
    /* the window follows the line (as followScan does in a run) */
    var mx = Math.max(0, el.sheetBox.offsetHeight - el.colDoc.clientHeight + 10); el.colDoc.scrollTop = mx * cut;
  }
  /* ---------- v24: the entrance — the rules of the game first, then the action (TASK-UI-V24-A п. C). The customer, 04.12: the
     run started while he was reading the title, «успеваю прочитать только „человек“… взгляд переключается туда и получается
     бардак»; he asked for the words to come «из пустоты друг за другом», the letters «мега огромными», and a couple of variants.
     The head sets html.intro and html.intro-a|b|c before the first paint (index.html); the scene is hidden by opacity only and
     keeps its place, so the height of the page never changes. Each word comes out of nothing: transparent, a little low,
     blurred → sharp (WORD, a step of STEP between the words); the marker under «быстрее» is drawn as its word comes.
       a «Титр»      — the title stands alone in the middle of the first screen, about twice as large (one and a half on a phone),
                       on a card over the page; after a pause the card moves to the place of the title as one piece, shrinking
                       and dissolving, and the real title comes into focus there (settle); the scene rises under it;
       b «На месте»  — the words come in the real title, in place; after a pause the scene comes in;
       c «Поединок»  — the whole title comes; then the two participants come in from both sides with their clocks at nothing;
                       then the folders and the sheet come in.
     Then the comparison starts after GO. Any action of the visitor (a click, a key, the wheel, a touch, a scroll) ends the
     entrance at once in its final picture and starts the comparison. Reduced motion, ?static=1, ?state=, an anchor, ?intro=off:
     no entrance; another document later never has one ---------- */
  /* STEP, PAUSE — the customer asked for the words to come «не спеша», one after another: the first cut (110 ms between the
     words, the whole title in 1.3 s) read as one appearance (TASK-TEST-V24 п. 1). A word every 220 ms, the whole title stands
     alone for PAUSE. a: the scene starts to rise with the real title, when the card is gone (OUT) */
  var IT = { FONT_WAIT: 450, WORD: 560, STEP: 220, PAUSE: 1400, OUT: 380, IN: 560, RISE: 600, REVEAL: 600, GO: 330,
    C_PAUSE: 600, C_LANES: 650, C_GAP: 150 };
  var IN = { on: document.documentElement.classList.contains('intro') && !frozen, tm: [], an: [], card: null, started: false };
  IN.v = document.documentElement.classList.contains('intro-c') ? 'c' : document.documentElement.classList.contains('intro-b') ? 'b' : 'a';
  var WORD_IN = [{ opacity: 0, transform: 'translateY(.32em)', filter: 'blur(12px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }];
  var RISE = [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }];
  function inAt(ms, fn) { IN.tm.push(setTimeout(fn, ms)); }
  function inAnim(node, kf, o) {
    var opt = { fill: 'both', easing: EASE }; for (var k in o) opt[k] = o[k];
    var a = node.animate(kf, opt); IN.an.push(a); return a;
  }
  /* the words of a title by their order of appearance (data-o), from..to */
  function groups(root, from, to) {
    var out = [];
    $$('.w', root).forEach(function (w) { var o = +w.dataset.o; if (o >= from && o <= to) (out[o - from] = out[o - from] || []).push(w); });
    return out.filter(Boolean);
  }
  function wordsIn(gs, t0) {
    gs.forEach(function (g, i) {
      g.forEach(function (w) {
        inAnim(w, WORD_IN, { duration: IT.WORD, delay: t0 + i * IT.STEP });
        if (w.classList.contains('h-fast')) inAnim(w, [{ backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%' }], { duration: 460, delay: t0 + i * IT.STEP + 180, easing: 'cubic-bezier(.5,0,.2,1)' });
      });
    });
    return t0 + (gs.length - 1) * IT.STEP + IT.WORD;               /* when the last word is in */
  }
  /* a: the title card — a copy of the title over the page. Its brand is rebuilt so it may part between its two words at that
     size: the mark goes with «цифровой», the colon with «сотрудник», each carrying its own skewed capitals (the skew of the
     real brand turns about a point at 80 % of its height; a shear along x does not depend on where along x it turns, so each
     word is sheared exactly as on the title and lands on its box). data-i — the words of the real title each one becomes */
  function titleCard() {
    var c = el.heroH.cloneNode(true), ws = $$('.w', c);
    c.removeAttribute('id');
    ws.forEach(function (w, i) { w.dataset.i = i; });
    var brand = $('.h-brand', c), mark = $('.h-mark', c).parentNode, lw = $$('.h-logo .w', c), colon = brand.lastElementChild;
    function word(ids, o, html) { var w = document.createElement('span'); w.className = 'w'; w.dataset.i = ids; w.dataset.o = o; w.innerHTML = html; return w; }
    var a = word(mark.dataset.i + ' ' + lw[0].dataset.i, lw[0].dataset.o, mark.innerHTML + '<span class="h-logo">' + lw[0].innerHTML + '</span>');
    var b = word(lw[1].dataset.i + ' ' + colon.dataset.i, lw[1].dataset.o, '<span class="h-logo">' + lw[1].innerHTML + '</span>' + colon.innerHTML);
    brand.innerHTML = ''; brand.appendChild(a); brand.appendChild(document.createTextNode(' ')); brand.appendChild(b);
    var ov = document.createElement('div'), hero = document.createElement('div');
    ov.className = 'intro-ov'; ov.setAttribute('aria-hidden', 'true'); hero.className = 'hero';
    ov.style.top = $('.hdr').offsetHeight + 'px';
    hero.appendChild(c); ov.appendChild(hero); document.body.appendChild(ov);
    /* twice the title (one and a half on a phone), smaller if the card would not fit the screen or a word its width */
    var f = parseFloat(getComputedStyle(el.heroH).fontSize) * (small() ? 1.5 : 2);
    var ps = getComputedStyle(ov), avH = (window.innerHeight - ov.offsetTop) * 0.82;
    var cw = ov.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
    for (var i = 0; i < 3; i++) {
      c.style.fontSize = f.toFixed(1) + 'px';
      var wmax = Math.max.apply(null, $$('.w', c).map(function (w) { return w.offsetWidth; }));
      var s = Math.min(1, avH / c.offsetHeight, cw / wmax);
      if (s > 0.995) break;
      f *= s * 0.99;
    }
    return { ov: ov, h1: c };
  }
  /* a: the card settles into the title. The card stands in four lines, the title in two, so words flying each to its own box
     crossed one another on the way, and a cross-fade showed two blurred titles at once for a moment (TASK-TEST-V24 п. 2) —
     the very muddle the entrance is there to remove. Now strictly one after the other: the card goes towards the place of the
     title as one piece, shrinking, and is gone before it gets there (OUT); only then the real title comes into focus in its
     place, a little low and large at first — the same upward move carried on (IN). Never two texts on the screen */
  function settle(card) {
    var C = card.h1.getBoundingClientRect(), R = el.heroH.getBoundingClientRect(), part = 0.6;
    var k = 1 + (parseFloat(getComputedStyle(el.heroH).fontSize) / parseFloat(getComputedStyle(card.h1).fontSize) - 1) * part;
    var dx = ((R.left + R.width / 2) - (C.left + C.width / 2)) * part, dy = (R.top - C.top) * part;
    card.h1.style.transformOrigin = '50% 0';
    inAnim(card.h1, [{ transform: 'translate(0px,0px) scale(1)', opacity: 1, filter: 'blur(0px)' },
      { transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')', opacity: 0, filter: 'blur(12px)' }],
      { duration: IT.OUT, easing: 'cubic-bezier(.5,0,.85,.5)' });
    document.documentElement.classList.add('intro-land');           /* the real title: its words and the marker stand whole, the heading itself comes in */
    inAnim(el.heroH, [{ opacity: 0, transform: 'translateY(.3em) scale(1.06)', filter: 'blur(12px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }],
      { duration: IT.IN, delay: IT.OUT, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }
  function introRun() {
    if (!IN.on || IN.started) return;
    IN.started = true; IN.t0 = performance.now();
    var end;
    if (IN.v === 'a') {
      IN.card = titleCard();
      var tMove = wordsIn(groups(IN.card.h1, 0, 7), 0) + IT.PAUSE;
      inAt(tMove, function () { settle(IN.card); inAnim(el.demo, RISE, { duration: IT.RISE, delay: IT.OUT + 80 }); });
      end = tMove + IT.OUT + Math.max(IT.IN, 80 + IT.RISE);
    } else if (IN.v === 'b') {
      var tRev = wordsIn(groups(el.heroH, 0, 7), 0) + IT.PAUSE;
      inAnim(el.demo, RISE, { duration: IT.REVEAL, delay: tRev });
      end = tRev + IT.REVEAL;
    } else {
      /* the whole question first, then the two who answer it, then the document — one thing at a time (in the first cut the
         lanes came between the two lines of the title and stood on an empty pedestal for a second and a half) */
      var tDuel = wordsIn(groups(el.heroH, 0, 7), 0) + IT.C_PAUSE;
      inAnim(el.demo, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: tDuel });
      inAnim(el.laneH, [{ opacity: 0, transform: 'translateX(-56px)' }, { opacity: 1, transform: 'none' }], { duration: IT.C_LANES, delay: tDuel });
      inAnim(el.laneB, [{ opacity: 0, transform: 'translateX(56px)' }, { opacity: 1, transform: 'none' }], { duration: IT.C_LANES, delay: tDuel });
      var tShow = tDuel + IT.C_LANES + IT.C_GAP;
      [el.segWrap, el.stage].forEach(function (n) { inAnim(n, RISE, { duration: IT.REVEAL, delay: tShow }); });
      end = tShow + IT.REVEAL;
    }
    inAt(end, function () { introEnd(false); });
  }
  /* the end of the entrance, whether it has run its course or the visitor has acted: the classes go first, the animations after
     them in the same frame — their last frame and the page without the classes are one picture */
  var SKIP = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  function introSkip() { introEnd(true); }
  function introScroll() { if (window.scrollY > 2) introEnd(true); }
  function introEnd(skipped, noStart) {
    if (!IN.on) return;
    IN.on = false; IN.endAt = performance.now();
    IN.tm.forEach(clearTimeout); IN.tm = [];
    SKIP.forEach(function (ev) { window.removeEventListener(ev, introSkip, true); });
    window.removeEventListener('scroll', introScroll);
    document.documentElement.classList.remove('intro', 'intro-a', 'intro-b', 'intro-c', 'intro-land');
    IN.an.forEach(function (a) { a.cancel(); }); IN.an = [];
    if (IN.card) { IN.card.ov.remove(); IN.card = null; }
    st.played = true;
    if (st.phase !== 'idle' || noStart) return;
    if (skipped) { st.autoPending = false; begin(); } else { st.autoPending = true; at(IT.GO, autoGo); }
  }
  /* v24: the card of the robot scrolled inside its window (a low screen: the result is shown whole, the first rows go up) —
     its upper edge fades, so a row cut by the edge reads as one that has gone up, not as a clipped one (module.css .e-in.up) */
  el.eIn.addEventListener('scroll', function () { el.eIn.classList.toggle('up', el.eIn.scrollTop > 2); }, { passive: true });
  window.HP_INTRO = IN;                                         /* for the checks: the variant, its start and end */
  if (IN.on) {
    SKIP.forEach(function (ev) { window.addEventListener(ev, introSkip, { capture: true, passive: true }); });
    window.addEventListener('scroll', introScroll, { passive: true });
    /* the words are laid out in their font: the start waits for the fonts, never longer than FONT_WAIT */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(introRun);
    setTimeout(introRun, IT.FONT_WAIT);
  } else document.documentElement.classList.remove('intro', 'intro-a', 'intro-b', 'intro-c');

  /* the comparison starts by itself, once, when the document is on the screen: half of the stage on a desktop, its top part on a phone.
     v24: while the entrance runs it waits — the entrance starts the comparison itself when it ends */
  function autoStart() { if (st.played || frozen || IN.on) return; st.played = true; st.autoPending = true; at(TM.AUTOSTART, autoGo); }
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
