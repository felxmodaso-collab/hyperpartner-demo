/* HyperPartner demo v21 — «столб с листами» (TASK-UI-V21-TURN): another document comes by a turn of a five-sided column whose
   front face is the window of the sheet; the window can be dragged by hand to the left or to the right.
   A layer of its own: module.js only calls HP_TURN.go(i) when a document is chosen and HP_TURN.fit() after its layout.
   Off: HP_CONFIG.turn = 'off' or ?turn=off — then module.js changes the document as before.
   Without motion (prefers-reduced-motion), on a phone (< 700 px) and in still pictures (?static=1): no turn — on a phone and with
   reduced motion a horizontal swipe over the window simply changes the document.

   A turn (0,65 s, the shortest way round the five folders: forward — the column turns to the left, back — to the right):
     the outgoing sheet is a still copy of the window as it is (.sheet-scroll cloned, ids dropped) — it goes to the place of the
     neighbour face; the window itself, already with the new document (module.js open()), comes from the opposite face; the third
     face comes round from the back to stand as the new neighbour. The run of the new document begins when the turn is over.
     A desktop window that stood on the left (after a hand-off) glides back to the middle during the turn, as open() wants it.
   Motion is transform and opacity only, driven by requestAnimationFrame (one clock for the window, the copy and the neighbours).
   At rest the window has no transform of this layer at all, so its text is as sharp as without it. */
(function () {
  'use strict';
  var S = window.HP_SCENE, CFG = window.HP_CONFIG || {}, q = new URLSearchParams(location.search);
  if (!S || !S.go || (q.get('turn') || CFG.turn) === 'off') return;
  var $ = function (s) { return document.querySelector(s); };
  var scene = $('#scene'), stage = $('#stage'), colDoc = $('#colDoc'), demo = $('#demo'), sheetScroll = $('#sheetScroll');
  var deskMQ = window.matchMedia('(min-width: 1100px)'), smallMQ = window.matchMedia('(max-width: 699px)');
  var calmMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var frozen = q.get('static') === '1';

  var K = {
    SIDE: 72,          /* one face of five */
    DUR: 650,          /* a turn, ms (the card: 0,6–0,7 s) */
    MIN_DUR: 0.45,     /* a turn that goes on from a drag takes at least this part of DUR */
    PEEK: 36,          /* a neighbour looks out this far from behind the window (the card: no more than 40 px) */
    ROOM: 4,           /* and keeps this much of the pedestal free beyond it */
    PEEK_MIN: 8,
    DRAG_MAX: 18,      /* the column follows the hand up to this angle */
    THRESH: 56,        /* a drag longer than this turns the column, a shorter one springs back */
    SLOP: 8,           /* the hand has to move this far before the gesture is read as horizontal or vertical */
    SPRING: 420,       /* the way back of a short drag, ms */
    FADE: 0.45         /* a face at the side is this much more transparent (opacity .55 — the card: no more than .6) */
  };
  var RAD = Math.PI / 180, TAN36 = Math.tan(36 * RAD), C72 = Math.cos(72 * RAD), S72 = Math.sin(72 * RAD);
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function inOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function out(t) { return 1 - Math.pow(1 - t, 3); }
  function back(t) { var c = 1.3; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }

  /* ---------- the column: two neighbours and a third face at the back ---------- */
  var rig = document.createElement('div');
  rig.className = 'turn-rig'; rig.setAttribute('aria-hidden', 'true');
  /* the faces are clean paper (turn.css): no grey lines in them (TASK-FIX-V21 п. 6) */
  rig.innerHTML = '<div class="turn-n" data-s="-1"></div><div class="turn-n" data-s="1"></div><div class="turn-n far"></div>';
  scene.insertBefore(rig, stage);                     /* before the stage: the window and the robot's card are painted over it */
  var nL = rig.children[0], nR = rig.children[1], nF = rig.children[2];
  var mode = 'flat', g = null, mv = null, moving = false;

  /* the face that turns: on a desktop the window of the sheet; on a tablet the whole stage is the window */
  function win() { return deskMQ.matches ? colDoc : stage; }
  /* the perspective at which a neighbour of a face w wide looks out by p: its far edge (x = w/2 + w·cos72°, z = −w·sin72°)
     is seen at w/2 + p */
  function persp(w, p) { return (w / 2 + p) * S72 * w / (C72 * w - p); }
  function sync() {
    /* v22: from 1100 px the column of real documents (column.js) does the turn — this layer stays for the tablet and the phone */
    var m = deskMQ.matches ? 'off' : calmMQ.matches || smallMQ.matches ? 'flat' : '3d';
    if (m !== mode && mv) stopMotion(true);                     /* a turn cut short this way still begins its run */
    mode = m;
    scene.classList.toggle('turn-3d', m === '3d');
    scene.classList.toggle('turn-flat', m === 'flat');
    grab();
    if (m !== '3d') return;
    var desk = deskMQ.matches, W = win();
    var L = W.offsetLeft + (desk ? stage.offsetLeft : 0), T = W.offsetTop + (desk ? stage.offsetTop : 0), w = W.offsetWidth, h = W.offsetHeight;
    if (!w || !h) return;
    /* the room beside the window: the pedestal's padding, and on a desktop after the hand-off the gap to the robot's card */
    var padL = parseFloat(getComputedStyle(demo).paddingLeft) || 0, gap = desk ? parseFloat(getComputedStyle(stage).columnGap) || 24 : padL;
    var pS = desk ? K.PEEK : clamp(padL - K.ROOM, K.PEEK_MIN, K.PEEK), pD = clamp(Math.min(padL, gap) - K.ROOM, K.PEEK_MIN, K.PEEK);
    g = { desk: desk, W: W, w: w, h: h, R: w / (2 * TAN36), PS: persp(w, pS), PD: persp(w, pD) };
    var s = rig.style;
    s.left = L + 'px'; s.top = T + 'px'; s.width = w + 'px'; s.height = h + 'px';
    s.setProperty('--tps', g.PS.toFixed(1) + 'px'); s.setProperty('--tpd', g.PD.toFixed(1) + 'px'); s.setProperty('--tr', g.R.toFixed(1) + 'px');
    s.setProperty('--cx', stage.style.getPropertyValue('--cx') || '0px');
  }
  /* the perspective of the state the scene is in now */
  function pNow() { return g.desk && scene.dataset.lay === 'duo' ? g.PD : g.PS; }
  /* where the window stands now (a desktop: in the middle before the hand-off, on the left after it, or on its way) */
  function baseX() {
    var t = getComputedStyle(g.W).transform;
    return t && t !== 'none' ? new DOMMatrixReadOnly(t).m41 : 0;
  }
  function cxNow() { return g.desk ? parseFloat(stage.style.getPropertyValue('--cx')) || 0 : 0; }
  function grab() { scene.classList.toggle('turn-grab', mode === '3d' && !moving && !frozen); }

  /* ---------- a pose of the column ---------- */
  function F(P, th) {
    return 'perspective(' + P.toFixed(1) + 'px) translateZ(' + (-g.R).toFixed(1) + 'px) rotateY(' + th.toFixed(2) + 'deg) translateZ(' + g.R.toFixed(1) + 'px)';
  }
  /* a face with a document fades as it goes to the side, to the opacity of a neighbour */
  function op(th) { var a = Math.min(1, Math.abs(th) / K.SIDE); return (1 - K.FADE * a * a).toFixed(3); }
  var PARTS;
  /* the motion takes the window and the column from their CSS (no transition may follow the hand), and gives them back */
  function hold() {
    if (moving) return;
    moving = true; PARTS = [g.W, rig, nL, nR, nF];
    PARTS.forEach(function (n) { n.style.transition = 'none'; });
    g.W.style.willChange = 'transform, opacity';
    grab();
  }
  function release() {
    if (!moving) return;
    PARTS.forEach(function (n) { n.style.transform = ''; n.style.opacity = ''; n.style.visibility = ''; n.style.willChange = ''; });
    /* the style is computed now, while the transitions are still off: the window takes its CSS place without a glide */
    PARTS.forEach(function (n) { void getComputedStyle(n).transform; });
    PARTS.forEach(function (n) { n.style.transition = ''; });
    moving = false; grab();
  }
  /* the hand holds the column at the angle phi */
  function poseDrag(phi, P, x) {
    g.W.style.transform = 'translateX(' + x.toFixed(1) + 'px) ' + F(P, phi);
    g.W.style.opacity = op(phi);
    nL.style.transform = F(P, phi - K.SIDE);
    nR.style.transform = F(P, phi + K.SIDE);
  }
  /* a turn at the angle phi of the column: s = −1 forward (the new sheet comes from the right), +1 back */
  function poseTurn(o, phi, P, x) {
    var tw = phi - K.SIDE * o.s;
    rig.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
    g.W.style.transform = 'translateX(' + x.toFixed(1) + 'px) ' + F(P, tw);
    g.W.style.opacity = op(tw);
    o.copy.style.transform = F(P, phi);
    o.copy.style.opacity = op(phi);
    o.gone.style.transform = F(P, phi + K.SIDE * o.s);          /* the neighbour on the side the old sheet goes to goes round to the back */
    o.over.style.visibility = 'hidden';                         /* the new sheet stands in the place of the other one */
    nF.style.transform = F(P, phi - 2 * K.SIDE * o.s);          /* and the face from the back comes round to be the next neighbour */
    nF.style.visibility = 'visible';
  }

  /* ---------- the still copy of the window ---------- */
  function snap() {
    var W = g.W, cs = getComputedStyle(W), face = document.createElement('div');
    face.className = 'turn-face';
    face.setAttribute('aria-hidden', 'true'); face.inert = true;
    face.style.width = g.w + 'px'; face.style.height = g.h + 'px';
    face.style.borderRadius = cs.borderRadius; face.style.boxShadow = cs.boxShadow;
    var c = sheetScroll.cloneNode(true);
    c.removeAttribute('id');
    Array.prototype.forEach.call(c.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
    /* the sheet where it is seen now: its place in the window minus the scroll of the window */
    var inStage = W === stage;
    c.style.position = 'absolute'; c.style.maxWidth = 'none';
    c.style.left = (sheetScroll.offsetLeft + (inStage ? colDoc.offsetLeft : 0)) + 'px';
    c.style.top = (sheetScroll.offsetTop + (inStage ? colDoc.offsetTop : 0) - colDoc.scrollTop) + 'px';
    c.style.width = sheetScroll.offsetWidth + 'px';
    face.appendChild(c);
    return face;
  }

  /* ---------- motion ---------- */
  /* the motion ends where it would end; a turn superseded by another choice does not begin its run (begin — it does) */
  function stopMotion(begin) {
    if (!mv) return;
    var turned = !!mv.copy;
    cancelAnimationFrame(mv.raf);
    if (mv.copy) mv.copy.remove();
    mv = null;
    release();
    if (begin && turned) S.begin();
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
  /* the turn to the document i; a0, P0, x0 — the angle, the perspective and the place the hand has left the column at */
  function turn(i, a0, P0, x0) {
    var cur = S.cur(), n = S.count;
    stopMotion();
    a0 = a0 || 0;
    if (P0 === undefined) { P0 = pNow(); x0 = baseX(); }
    var s = (i - cur + n) % n <= n / 2 ? -1 : 1;                  /* the shortest way round the folders */
    var copy = snap();
    rig.appendChild(copy);
    S.open(i);                                                   /* the window gets the new document; fit() → sync() */
    var P1 = pNow(), x1 = cxNow();
    copy.style.transformOrigin = '50% ' + (g.h / 2).toFixed(1) + 'px';   /* the axis of the copy is the axis of the window */
    hold();
    var o = { s: s, copy: copy, gone: s < 0 ? nL : nR, over: s < 0 ? nR : nL };
    var to = K.SIDE * s, ease = a0 ? out : inOut, dur = K.DUR * Math.max(K.MIN_DUR, 1 - Math.abs(a0) / K.SIDE);
    function at(e) { poseTurn(o, a0 + (to - a0) * e, P0 + (P1 - P0) * e, x0 + (x1 - x0) * e); }
    at(0);                                                       /* the first picture is painted already turned: no frame of a bare window */
    mv = { copy: copy, raf: 0 };
    play(dur, function (t) { at(ease(t)); }, function () { copy.remove(); mv = null; release(); S.begin(); });
  }
  function spring(p) {
    mv = { raf: 0 };
    play(K.SPRING, function (t) { poseDrag(p.phi * (1 - back(t)), p.P, p.bx); }, function () { mv = null; release(); });
  }

  /* ---------- the hand ---------- */
  var pd = null;
  colDoc.addEventListener('pointerdown', function (e) {
    if (pd || mv || mode === 'off') return;
    if (e.pointerType === 'mouse' && (e.button !== 0 || mode !== '3d' || frozen)) return;
    if (mode === '3d' && frozen) return;
    pd = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, dx: 0, phi: 0, P: 0, bx: 0 };
  });
  colDoc.addEventListener('pointermove', function (e) {
    if (!pd || e.pointerId !== pd.id) return;
    var dx = e.clientX - pd.x, dy = e.clientY - pd.y, ax = Math.abs(dx), ay = Math.abs(dy);
    if (!pd.on) {
      if (ay > K.SLOP && ay >= ax) { pd = null; return; }        /* vertical: the page or the window scrolls as before */
      if (ax < K.SLOP || ax < 1.4 * ay) return;
      pd.on = true;
      try { colDoc.setPointerCapture(pd.id); } catch (_) { /* a synthetic pointer */ }
      scene.classList.add('turn-drag');
      if (mode === '3d') { pd.P = pNow(); pd.bx = baseX(); hold(); }
    }
    pd.dx = dx;
    if (mode === '3d') {
      /* the column follows the hand: its front moves by as much as the hand, up to DRAG_MAX */
      pd.phi = clamp(Math.asin(clamp(dx / g.R, -1, 1)) / RAD, -K.DRAG_MAX, K.DRAG_MAX);
      poseDrag(pd.phi, pd.P, pd.bx);
    }
    if (e.cancelable) e.preventDefault();
  });
  function up(e) {
    if (!pd || e.pointerId !== pd.id) return;
    var p = pd; pd = null;
    if (!p.on) return;
    scene.classList.remove('turn-drag');
    swallowClick();
    var n = S.count, cur = S.cur(), i = p.dx < 0 ? (cur + 1) % n : (cur - 1 + n) % n;
    var far = e.type === 'pointerup' && Math.abs(p.dx) >= K.THRESH;
    if (far) S.goal('hp_doc_switch', { doc: window.HP_DOCS[i].id });
    if (mode !== '3d') { if (far) S.go(i); return; }
    if (far) turn(i, p.phi, p.P, p.bx); else spring(p);
  }
  colDoc.addEventListener('pointerup', up);
  colDoc.addEventListener('pointercancel', up);
  /* the click that ends a drag is not a click */
  function swallowClick() {
    function f(e) { e.stopPropagation(); e.preventDefault(); }
    window.addEventListener('click', f, true);
    setTimeout(function () { window.removeEventListener('click', f, true); }, 0);
  }
  colDoc.addEventListener('dragstart', function (e) { if (mode === '3d') e.preventDefault(); });

  [deskMQ, smallMQ, calmMQ].forEach(function (m) { if (m.addEventListener) m.addEventListener('change', sync); });

  window.HP_TURN = {
    /* a document chosen by a folder or a key: true — the layer turns the column and begins the run itself */
    go: function (i) {
      if (mode !== '3d' || frozen || !g || i === S.cur()) { stopMotion(); return false; }
      turn(i, 0);
      return true;
    },
    fit: sync
  };
  sync();
})();
