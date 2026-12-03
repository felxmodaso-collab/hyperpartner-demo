/* HyperPartner demo v22 — «Колонна» (TASK-UI-V22): from 1100 px the window of the sheet is the front face of a five-sided column;
   the other four faces are the other four documents — real ones, rendered by the same forms.js / onec.js as the window.
   Built on the v21 layer turn.js (which stays for the tablet and the phone): the same geometry (the axis R = w / (2·tan 36°)
   behind the window, a face is rotateY(72°·k) about it, the perspective is chosen by how far a neighbour has to look out), the
   same hand (a horizontal drag, a threshold, a spring back), the same contract with module.js: HP_TURN.go(i) when a document is
   chosen, HP_TURN.fit() after its layout.
   What is live and what is a picture:
     - the front face is the live window (#colDoc): at rest nothing of this layer touches it (no transform), the run goes there;
     - every other face holds a still picture of its document: one not opened yet — as it comes in (a fresh render); one that has
       been left — as it was left (a copy of the window: the result with its masks and the finding, or the place the run stopped);
     - during a turn or a drag the window is hidden and its face — a copy of it as it is — turns with the column; the face of the
       new document is its fresh render, which is exactly what the window shows after module.js open(), so the window takes its
       place at the end of the turn without a jump. Two readable sheets never lie on each other: the faces of a convex column do
       not overlap, the faces at the back are culled (backface-visibility).
   A turn goes the shortest way round (one or two faces, 0,65 / 0,8 s); the run of the new document begins after it.
   Without motion (prefers-reduced-motion) and in still pictures (?static=1) the column stands: a choice opens the document at once.
   Off with the whole turn layer: HP_CONFIG.turn = 'off' or ?turn=off. */
(function () {
  'use strict';
  var S = window.HP_SCENE, CFG = window.HP_CONFIG || {}, q = new URLSearchParams(location.search);
  if (!S || !S.go || (q.get('turn') || CFG.turn) === 'off') return;
  var DOCS = window.HP_DOCS, FORMS = window.HP_FORMS, PAPER = window.HP_PAPER, TERMS = window.HP_TERMS, N = DOCS.length;
  var $ = function (s) { return document.querySelector(s); };
  var scene = $('#scene'), stage = $('#stage'), colDoc = $('#colDoc'), sheetScroll = $('#sheetScroll'), sheetBox = $('#sheetBox'), eIn = $('#eIn');
  var colMQ = window.matchMedia('(min-width: 1100px)'), wideMQ = window.matchMedia('(min-width: 1280px)');
  var calmMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var frozen = q.get('static') === '1';

  var K = {
    SIDE: 72,          /* one face of five */
    DUR: 650,          /* a turn by one face, ms (the card: 0,6–0,8 s) */
    DUR2: 800,         /* a turn by two faces */
    MIN_DUR: 0.45,     /* a turn that goes on from a drag takes at least this part of its time */
    DRAG_MAX: 24,      /* the column follows the hand up to this angle */
    THRESH: 56,        /* a drag longer than this turns the column, a shorter one springs back */
    SLOP: 8,           /* the hand has to move this far before the gesture is read as horizontal or vertical */
    SPRING: 420,       /* the way back of a short drag, ms */
    /* TASK-FIX-V22 п. 2: the neighbours were 72 px at 1440 and 128 at 1920 (VMAX), their text pressed into strokes. They take
       the room beside the window almost to its end (AIR 14 → 2) and may look out up to 0,25 of the window (0,2 before): the
       perspective is weaker (P ≈ 3600 px at 1440, 7700 at 1920 instead of ~2000), the far edge of a face is pressed less */
    AIR: 2,            /* a neighbour keeps this much of the room beside the window free */
    VMIN: 24,          /* a neighbour looks out at least this far… */
    VMAX: 0.25,        /* …and no more than this part of the window (w·cos 72° = 0,31 w is a flat face) */
    SHADE: 0.13        /* a face at the side is this much darker (a face at 90° — the most) */
  };
  var RAD = Math.PI / 180, TAN36 = Math.tan(36 * RAD), C72 = Math.cos(72 * RAD), S72 = Math.sin(72 * RAD);
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function inOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function out(t) { return 1 - Math.pow(1 - t, 3); }
  function back(t) { var c = 1.3; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  /* the place of the document j on the column seen from the document c: −2…2 faces, the shortest way */
  function sd(c, j) { var d = ((j - c) % N + N) % N; return d > N / 2 ? d - N : d; }

  /* ---------- the column: one face per document, in the stage under the window ---------- */
  var rig = document.createElement('div');
  rig.className = 'col-rig'; rig.setAttribute('aria-hidden', 'true');
  var faces = DOCS.map(function (d, j) {
    var f = document.createElement('div');
    f.className = 'col-face'; f.dataset.j = j;
    rig.appendChild(f);
    return f;
  });
  stage.insertBefore(rig, stage.firstChild);          /* before the window: the window and the robot's card are painted over it */
  var g = null, on = false, mv = null, moving = false;

  /* ---------- the pictures on the faces ---------- */
  function noIds(n) {
    n.removeAttribute('id');
    Array.prototype.forEach.call(n.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
  }
  /* a document as it comes in: built exactly as module.js open() builds the window */
  function fresh(j) {
    var d = DOCS[j], mail = d.kind === 'mail';
    var box = document.createElement('div'), sb = document.createElement('div'), sh = document.createElement('div'), doc = document.createElement('div');
    box.className = 'col-box'; sb.className = 'sheetbox';
    sh.className = 'sheet k-' + d.kind + (mail ? ' mailsheet' : '');
    doc.className = 'doc' + (mail ? ' mail' : '');
    doc.innerHTML = mail ? PAPER.renderDoc(d) : FORMS[d.kind](d);
    Array.prototype.forEach.call(doc.querySelectorAll('.pii .rd em'), function (e) { e.textContent = TERMS.mask; });
    noIds(doc);
    sh.appendChild(doc); sb.appendChild(sh); box.appendChild(sb);
    return box;
  }
  /* the window as it is now: the sheet where it is seen (its place minus the scroll of the window), with the person's cursor */
  function kept() {
    var sb = sheetBox.cloneNode(true), box = document.createElement('div');
    noIds(sb);
    box.className = 'col-box'; box.appendChild(sb);
    box.style.top = (sheetScroll.offsetTop - colDoc.scrollTop) + 'px';
    var sh = $('#sheet'); box.dataset.s = Math.min(1.12, colDoc.clientWidth / sh.offsetWidth);
    return box;
  }
  /* a face that stays at the side keeps the document, not the person's hand on it */
  function clean(j) {
    var b = faces[j].firstChild;
    if (b) Array.prototype.forEach.call(b.querySelectorAll('.cur, .sel'), function (n) { n.parentNode.removeChild(n); });
  }
  function setFace(j, box) {
    var f = faces[j];
    while (f.firstChild) f.removeChild(f.firstChild);
    /* the picture is inert (nothing in it is focused or clicked); a click lands on the face itself */
    box.inert = true;
    f.appendChild(box);
    fitFace(j);
  }
  /* the sheet on a face has the scale and the place it would have in the window (module.js fit(): min(1,12, window / sheet)) */
  function fitFace(j) {
    var box = faces[j].firstChild;
    if (!g || !box) return;
    var sb = box.firstChild, sh = sb.querySelector('.sheet');
    var sw = sh.offsetWidth, hh = sh.offsetHeight, s = Math.min(1.12, g.w / sw), s0 = +box.dataset.s || 0;
    var bw = Math.floor(sw * s), bh = Math.floor(hh * s);
    sh.style.transform = 'scale(' + s.toFixed(4) + ')';
    sb.style.width = bw + 'px'; sb.style.height = bh + 'px';
    box.style.left = ((g.w - bw) / 2) + 'px';
    /* a new width: the place the sheet was left at follows its scale */
    if (s0 && Math.abs(s0 - s) > 1e-4) box.style.top = ((parseFloat(box.style.top) || 0) * s / s0).toFixed(1) + 'px';
    box.dataset.s = s;
  }

  /* ---------- the layout ---------- */
  /* the perspective at which a neighbour of a face w wide looks out by p beside it: its far edge (x = w/2 + w·cos72°,
     z = −w·sin72°) is seen at w/2 + p (as in turn.js) */
  function persp(w, p) { return (w / 2 + p) * S72 * w / (C72 * w - p); }
  function sync() {
    on = colMQ.matches;
    scene.classList.toggle('col-on', on);
    if (!on) { if (mv) stopMotion(true); g = null; grab(); line(); return; }
    var w = colDoc.offsetWidth, h = colDoc.offsetHeight;
    if (!w || !h) return;
    /* the window stands in the middle of its zone: as much room on either side of it */
    var v = clamp(colDoc.offsetLeft - K.AIR, K.VMIN, K.VMAX * w);
    g = { w: w, h: h, R: w / (2 * TAN36), P: persp(w, v), v: v };
    var s = rig.style;
    s.left = colDoc.offsetLeft + 'px'; s.top = colDoc.offsetTop + 'px'; s.width = w + 'px'; s.height = h + 'px';
    faces.forEach(function (f, j) { if (!f.firstChild) setFace(j, fresh(j)); else fitFace(j); });
    if (!mv) rest();
    grab(); line();
  }
  function grab() { scene.classList.toggle('col-grab', on && !moving && !frozen && !calmMQ.matches); }

  /* ---------- a pose of the column ---------- */
  function F(th) {
    return 'perspective(' + g.P.toFixed(1) + 'px) translateZ(' + (-g.R).toFixed(1) + 'px) rotateY(' + th.toFixed(2) + 'deg) translateZ(' + g.R.toFixed(1) + 'px)';
  }
  /* every face at the place of its document seen from the document c, the column turned by phi; hide — the face the window
     stands for (at rest) */
  function pose(c, phi, hide) {
    faces.forEach(function (f, j) {
      var a = K.SIDE * sd(c, j) + phi, n = ((a % 360) + 540) % 360 - 180;
      f.style.visibility = j !== hide && Math.abs(n) < 100 ? 'visible' : 'hidden';
      f.style.transform = F(a);
      f.style.setProperty('--sh', (K.SHADE * Math.abs(Math.sin(n * RAD))).toFixed(3));
    });
  }
  /* at rest: the window in front, the previous and the next document at its sides (they can be clicked), the two others behind */
  function rest() {
    var c = S.cur();
    pose(c, 0, c);
    faces.forEach(function (f, j) { f.classList.toggle('side', !frozen && !moving && Math.abs(sd(c, j)) === 1); });
  }
  /* the motion hides the window (its face turns in its place) and gives it back */
  function hold() {
    if (moving) return;
    moving = true;
    colDoc.style.visibility = 'hidden';
    faces.forEach(function (f) { f.classList.remove('side'); f.style.willChange = 'transform'; });
    grab(); line();
  }
  function release() {
    if (!moving) return;
    moving = false;
    colDoc.style.visibility = '';
    faces.forEach(function (f) { f.style.willChange = ''; });
    rest(); grab(); line();
  }

  /* ---------- motion ---------- */
  /* the motion ends where it would end; a turn superseded by another choice does not begin its run (begin — it does) */
  function stopMotion(begin) {
    if (!mv) return;
    var t = mv.turn;
    cancelAnimationFrame(mv.raf);
    mv = null;
    if (t) clean(t.from);
    release();
    if (begin && t) S.begin();
  }
  function play(dur, step, end) {
    var t0 = 0, m = mv;
    function f(now) {
      if (mv !== m) return;
      if (!t0) t0 = now;
      var t = Math.min(1, (now - t0) / dur);
      step(t);
      if (t < 1) m.raf = requestAnimationFrame(f); else end();
    }
    m.raf = requestAnimationFrame(f);
  }
  /* the turn to the document t; a0 — the angle the hand has left the column at */
  function turn(t, a0) {
    stopMotion();
    var c = S.cur(), k = sd(c, t);
    if (!k) return;
    a0 = a0 || 0;
    setFace(c, kept());                  /* the outgoing sheet, as it is now */
    setFace(t, fresh(t));                /* the incoming one, as the window will show it after open() */
    S.open(t);                           /* the window gets the new document; fit() → sync() */
    hold();
    var to = -K.SIDE * k, ease = a0 ? out : inOut;
    var dur = (Math.abs(k) > 1 ? K.DUR2 : K.DUR) * Math.max(K.MIN_DUR, 1 - Math.abs(a0) / K.SIDE);
    function at(e) { pose(c, a0 + (to - a0) * e, -1); }
    at(0);                               /* the first picture is painted already posed: no frame of a bare window */
    mv = { turn: { from: c }, raf: 0 };
    play(dur, function (x) { at(ease(x)); }, function () { mv = null; clean(c); release(); S.begin(); });
  }
  function spring(p) {
    var c = S.cur();
    mv = { raf: 0 };
    play(K.SPRING, function (t) { pose(c, p.phi * (1 - back(t)), -1); }, function () { mv = null; release(); });
  }

  /* ---------- the hand: a drag over the window ---------- */
  var pd = null;
  colDoc.addEventListener('pointerdown', function (e) {
    if (!on || pd || mv || frozen || !g) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pd = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, dx: 0, phi: 0, flat: calmMQ.matches };
  });
  colDoc.addEventListener('pointermove', function (e) {
    if (!pd || e.pointerId !== pd.id) return;
    var dx = e.clientX - pd.x, dy = e.clientY - pd.y, ax = Math.abs(dx), ay = Math.abs(dy);
    if (!pd.on) {
      if (ay > K.SLOP && ay >= ax) { pd = null; return; }        /* vertical: the page or the window scrolls as before */
      if (ax < K.SLOP || ax < 1.4 * ay) return;
      pd.on = true;
      try { colDoc.setPointerCapture(pd.id); } catch (_) { /* a synthetic pointer */ }
      scene.classList.add('col-drag');
      if (!pd.flat) { setFace(S.cur(), kept()); hold(); }
    }
    pd.dx = dx;
    if (!pd.flat) {
      /* the column follows the hand: its front moves by as much as the hand, up to DRAG_MAX */
      pd.phi = clamp(Math.asin(clamp(dx / g.R, -1, 1)) / RAD, -K.DRAG_MAX, K.DRAG_MAX);
      pose(S.cur(), pd.phi, -1);
    }
    if (e.cancelable) e.preventDefault();
  });
  function up(e) {
    if (!pd || e.pointerId !== pd.id) return;
    var p = pd; pd = null;
    if (!p.on) return;
    scene.classList.remove('col-drag');
    swallowClick();
    var cur = S.cur(), i = p.dx < 0 ? (cur + 1) % N : (cur - 1 + N) % N;
    var far = e.type === 'pointerup' && Math.abs(p.dx) >= K.THRESH;
    if (far) S.goal('hp_doc_switch', { doc: DOCS[i].id });
    if (p.flat) { if (far) S.go(i); return; }
    if (far) turn(i, p.phi); else spring(p);
  }
  colDoc.addEventListener('pointerup', up);
  colDoc.addEventListener('pointercancel', up);
  /* the click that ends a drag is not a click */
  function swallowClick() {
    function f(e) { e.stopPropagation(); e.preventDefault(); }
    window.addEventListener('click', f, true);
    setTimeout(function () { window.removeEventListener('click', f, true); }, 0);
  }
  colDoc.addEventListener('dragstart', function (e) { if (on) e.preventDefault(); });
  /* a neighbour is clicked: the column turns to it */
  rig.addEventListener('click', function (e) {
    var f = e.target.closest('.col-face.side');
    if (!f || mv) return;
    var j = +f.dataset.j;
    S.goal('hp_doc_switch', { doc: DOCS[j].id });
    S.go(j);
  });

  /* ---------- the line from the finding to the result (v16), from 1280 px: a clay dash from the place of the finding on the
     sheet to the result card. Hidden while the place is out of the seen part of the window, for the mail (no finding there —
     the phrases go to 1С) and during a turn ---------- */
  var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'col-line'); svg.setAttribute('aria-hidden', 'true');
  /* TASK-FIX-V22 п. 6: a white stroke under the dash (halo): where the line crosses the neighbour face it reads as a callout
     over the document, not as a stroke of it */
  var halo = document.createElementNS(NS, 'path'), path = document.createElementNS(NS, 'path'), dot = document.createElementNS(NS, 'circle');
  halo.setAttribute('class', 'halo');
  dot.setAttribute('r', '3.5');
  svg.appendChild(halo); svg.appendChild(path); svg.appendChild(dot);
  stage.appendChild(svg);
  function line() {
    var ok = on && wideMQ.matches && !moving && scene.dataset.phase === 'done' && !scene.classList.contains('mail');
    /* the finding may be several cells (a row of the act of reconciliation): the line starts from all of them together */
    var fs = ok ? Array.prototype.slice.call(document.querySelectorAll('#doc .lit.err')) : [], card = ok && $('#res.show .r-card');
    if (fs.length && card) {
      var sr = stage.getBoundingClientRect(), wr = colDoc.getBoundingClientRect(), er = eIn.getBoundingClientRect();
      var b = fs.map(function (n) { return n.getBoundingClientRect(); }).reduce(function (u, r) {
        return { top: Math.min(u.top, r.top), bottom: Math.max(u.bottom, r.bottom), right: Math.max(u.right, r.right) };
      }, { top: Infinity, bottom: -Infinity, right: -Infinity });
      b.height = b.bottom - b.top;
      var cr = card.getBoundingClientRect(), hr = (card.querySelector('.r-h') || card).getBoundingClientRect();
      /* TASK-FIX-V22 п. 6: the line went along the finding's cell, then across the neighbour face in three turns. Now it leaves
         the right edge of the sheet level with the finding (the dot), goes along that edge to the height of the result's title
         and then one horizontal to the card: one bend, the face is crossed once and straight */
      var x0 = wr.right, y0 = b.top + b.height / 2;
      var y1 = hr.top + Math.min(hr.height / 2, 16), x1 = cr.left;
      ok = y0 > wr.top + 10 && y0 < wr.bottom - 10 && y1 > er.top + 4 && y1 < er.bottom - 4 && x1 > wr.right;
      if (ok) {
        var X = function (x) { return (x - sr.left).toFixed(1); }, Y = function (y) { return (y - sr.top).toFixed(1); };
        var d = 'M' + X(x0) + ' ' + Y(y0) + 'V' + Y(y1) + 'H' + X(x1);
        path.setAttribute('d', d); halo.setAttribute('d', d);
        dot.setAttribute('cx', X(x0)); dot.setAttribute('cy', Y(y0));
      }
    } else ok = false;
    svg.classList.toggle('on', ok);
  }
  /* the window and the card scroll smoothly and the result comes in with a motion: the line follows them for a while */
  var lineRaf = 0, lineEnd = 0;
  function follow(ms) {
    lineEnd = Math.max(lineEnd, performance.now() + ms);
    if (lineRaf) return;
    (function f() { line(); lineRaf = performance.now() < lineEnd ? requestAnimationFrame(f) : 0; })();
  }
  colDoc.addEventListener('scroll', function () { follow(160); }, { passive: true });
  eIn.addEventListener('scroll', function () { follow(160); }, { passive: true });
  window.addEventListener('resize', function () { follow(300); });
  if ('MutationObserver' in window) new MutationObserver(function () { if (scene.dataset.phase === 'done') follow(2400); else line(); })
    .observe(scene, { attributes: true, attributeFilter: ['data-phase'] });

  [colMQ, calmMQ].forEach(function (m) { if (m.addEventListener) m.addEventListener('change', sync); });

  var prev = window.HP_TURN;
  window.HP_TURN = {
    /* a document chosen by the list, a key, a neighbour or the hand: true — the column turns and begins the run itself */
    go: function (i) {
      if (!on) return prev ? prev.go(i) : false;
      if (!g || i === S.cur()) { stopMotion(); return false; }
      if (frozen || calmMQ.matches) {
        /* no motion: the document is left on its face as it is, module.js opens the new one at once */
        stopMotion(); setFace(S.cur(), kept()); clean(S.cur());
        return false;
      }
      turn(i, 0);
      return true;
    },
    fit: function () { if (prev) prev.fit(); sync(); }
  };
  sync();
  if (scene.dataset.phase === 'done') follow(600);
})();
