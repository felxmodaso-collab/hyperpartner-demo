/* HyperPartner demo v17 «Куб» — the page around the figure.

   The figure (cube.js) is a function of the state S. A GSAP timeline only tweens S; apply() turns S into uniforms of
   the figure and into words. So a still picture of any moment (?state=…&static=1) and a frame-by-frame record
   (?capture=1) show exactly what a live run shows.

   Attention has one place at a time: the action is on the figure, the words about it stand in one line under it and
   in the end become the finding; the two clocks stand as a pair above. The list of documents on the left is both the
   way to choose and the table of what was found.

   Deep links: ?doc=0..4  ?state=in|depers|robot|found|end  &static=1  ?capture=1 (window.__frame(sec))
               ?reduce=1 (as prefers-reduced-motion)  ?nogl=1 (the still sheet without WebGL) */
import { createCube, CS, HALF } from './cube.js';
import { buildFaces, FACE } from './layouts.js';

const gsap = window.gsap, DOCS = window.HP_DOCS, TERMS = window.HP_TERMS, CFG = window.HP_CONFIG || {};
const q = new URLSearchParams(location.search), $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const NB = ' ', DEP = 1.5, N = DOCS.length;
const reduce = q.get('reduce') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAPTURE = q.get('capture') === '1', STATIC = q.get('static') === '1';
const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
const lowEnd = (navigator.hardwareConcurrency || 4) < 4 || (navigator.deviceMemory || 4) < 4;
const tier = lowEnd ? 'low' : (coarse || innerWidth < 900) ? 'mid' : 'high';
const narrow = () => innerWidth < 1100;
const faces = buildFaces();

const S = { intro: 0, reveal: 1, scan: -1, scanDone: 0, read: -1, find: 0, reg: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 }, humOn: 0, humT: 0, humFF: 0, robT: 0, ripple: 0, step: 0, rows: 0, res: 0, rob: 0, hum: 0 };
let active = Math.max(0, Math.min(N - 1, parseInt(q.get('doc') || '0', 10) || 0)), tl = null, time = 0, ffFrom = 0, started = false;
const ran = DOCS.map(() => false);
function resetS() { Object.assign(S, { reveal: 0, scan: -1, scanDone: 0, read: -1, find: 0, humOn: 0, humT: 0, humFF: 0, robT: 0, step: 0, rows: 0, res: 0, rob: 0, hum: 0 }); for (let i = 0; i < 8; i++) S.reg[i] = 0; }

/* ---------------------------------------------------------------- the run of one document */
function build(i) {
  const d = DOCS[i], F = faces[i], T = d.time, t = gsap.timeline({ paused: true }), set = (at, o) => t.set(S, o, at);
  set(0, { step: 1, hum: 1, rob: 0 });
  t.to(S, { reveal: 1, duration: 0.75, ease: 'power2.out' }, 0);                                    /* the document prints itself */
  t.to(S, { humOn: 1, duration: 0.35 }, 0.3);
  const t1 = 1.05, t2 = t1 + DEP;                                                                   /* the sheet stands as it came, then the line: 1.5 s */
  set(t1, { step: 2 });
  t.fromTo(S, { scan: -0.04 }, { scan: 1.04, duration: DEP, ease: 'none' }, t1);
  set(t2, { scan: -1, scanDone: 1 });
  set(t2 + 0.12, { step: 3, rob: 1 });                                                              /* only now the digital employee gets the sheet */
  t.fromTo(S, { read: -0.25 }, { read: 1.9, duration: 0.8, ease: 'power1.inOut' }, t2 + 0.08);     /* it reads every line at once */
  const t3 = t2 + 0.6, fr = [0.2, 0.45, 0.7, 1];
  t.to(S, { robT: T, duration: T, ease: 'none' }, t3);
  d.checks.forEach((c, k) => {
    const at = t3 + T * fr[k], ids = c.k.map(key => F.keys[key]).filter(Boolean), last = k === d.checks.length - 1;
    if (!c.err) ids.forEach(id => {
      t.to(S.reg, { [id]: 1, duration: 0.3, ease: 'back.out(2.4)' }, at);
      if (!last) t.to(S.reg, { [id]: 0, duration: 0.5, ease: 'power2.inOut' }, t3 + T * fr[k + 1] - 0.3);   /* a checked place goes back when the robot moves on */
    });
    set(at, { rows: k + 1 });
  });
  const tF = t3 + T;
  set(tF, { rob: 2, step: 4 });
  t.to(S, { find: 1, duration: 1.0, ease: 'back.out(2.6)' }, tF);                                    /* the finding stands out of the document */
  set(tF + 0.25, { res: 1 });
  const tH = tF + 1.7; ffFrom = tH;                                                                  /* the person: real seconds, then his minutes run fast */
  t.to(S, { humT: tH, duration: tH, ease: 'none' }, 0);
  set(tH, { hum: 2 });
  t.to(S, { humFF: 1, duration: 2.6, ease: 'power2.inOut' }, tH);
  set(tH + 2.6, { hum: 3 });
  t.to(S, { humOn: 0, duration: 0.5 }, tH + 2.6);
  t.addLabel('in', 0.85).addLabel('depers', t1 + 0.9).addLabel('robot', t3 + T * 0.55).addLabel('found', tF + 1.3).addLabel('end', tH + 3.3);
  t.to({}, { duration: 0.1 }, tH + 3.3);
  return t;
}

/* ---------------------------------------------------------------- words */
const el = {
  hero: $('#hero'), stage: $('#stage'), canvas: $('#gl'), slot: $('#slot'), hit: $('#hit'), hint: $('#hint'), docs: $('#docs'), fallback: $('#fallback'),
  human: $('#human'), humWho: $('#humWho'), humClock: $('#humClock'), humOf: $('#humOf'), humSt: $('#humSt'), humBar: $('#humBar'),
  robClock: $('#robClock'), robSt: $('#robSt'), robBar: $('#robBar'),
  narr: $('#narr'), narrS: $('#narrS'), narrT: $('#narrT'), dots: $$('#dots i'), resT: $('#resT'), resBig: $('#resBig'), resCap: $('#resCap'), again: $('#again'),
  leader: $('#leader'), leaderP: $('#leaderP'), leaderD: $('#leaderD')
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nb = s => String(s).replace(/(\d) (?=\d{3})/g, '$1' + NB).replace(/(\d) (₽|%|с(?=$|[\s.,)]))/g, '$1' + NB + '$2')
  .replace(/(^|[\s(«])(в|во|у|к|с|со|и|а|на|по|до|из|от|за|не|о|об|п\.|№)\s+(?=\S)/gi, '$1$2' + NB).replace(/ (—|→) /g, NB + '$1 ');
const sec = v => String(v).replace('.', ',') + NB + 'с';

DOCS.forEach((d, i) => {
  const b = document.createElement('button');
  b.className = 'doc' + (d.res.good ? ' good' : ''); b.type = 'button'; b.id = 'tab' + i; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.tabIndex = -1;
  b.innerHTML = '<i class="d-mk"></i><span class="d-name"><span class="d-doc">' + esc(nb(d.tab)) + '</span><span class="d-dept">' + esc(d.dept) + '</span></span>';
  b.addEventListener('click', () => go(i));
  el.docs.appendChild(b);
});
el.docs.addEventListener('keydown', e => { const k = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (!k) return; e.preventDefault(); const n = (active + k + N) % N; go(n); el.docs.children[n].focus(); });
el.again.addEventListener('click', () => go(active, true));
const toLead = () => { $('#lead').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); setTimeout(() => $('#inn').focus({ preventScroll: true }), reduce ? 0 : 800); };
document.addEventListener('click', e => { const a = e.target.closest('[data-lead]'); if (!a) return; e.preventDefault(); toLead(); });

let last = {};
const put = (k, node, v) => { if (last[k] !== v) { last[k] = v; node.textContent = v; } };
const cls = (k, node, name, on) => { const kk = k + name; if (last[kk] !== on) { last[kk] = on; node.classList.toggle(name, on); } };
const mmss = s => { s = Math.floor(s + 1e-6); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

function fillDoc(i) {
  const d = DOCS[i];
  $$('.doc', el.docs).forEach((b, k) => { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
  el.humWho.textContent = d.role;
  el.resT.textContent = nb(d.res.t); el.resBig.textContent = nb(d.res.big); el.resCap.textContent = nb(d.res.cap);
  el.narr.classList.toggle('good', !!d.res.good); el.leader.classList.toggle('good', !!d.res.good);
  last = {};
  if (el.docs.scrollWidth > el.docs.clientWidth + 2) { const b = el.docs.children[i], left = b.offsetLeft - el.docs.offsetLeft - (el.docs.clientWidth - b.offsetWidth) / 2; el.docs.scrollTo({ left: Math.max(0, left), behavior: reduce || STATIC ? 'auto' : 'smooth' }); }
}
function humState() {
  const d = DOCS[active], total = d.min * 60;
  if (S.hum < 2) return { sec: S.humT, idx: 0, u: S.humT, total };
  if (S.hum === 2) return { sec: ffFrom + (total - ffFrom) * S.humFF, idx: Math.min(d.hum.length - 1, Math.floor(S.humFF * d.hum.length)), u: S.humFF, total };
  return { sec: total, idx: -1, u: 1, total };
}
function narrText() {
  const d = DOCS[active];
  if (S.step === 1) return TERMS.in;
  if (S.step === 2) return TERMS.dep;
  if (S.step === 3) return S.rows ? d.checks[S.rows - 1].n + ' — ' + d.checks[S.rows - 1].s : d.res.good ? TERMS.order : TERMS.chk;
  return '';
}
function applyDom() {
  const d = DOCS[active], h = humState();
  put('hc', el.humClock, mmss(h.sec));
  put('hs', el.humSt, S.hum === 0 ? '' : h.idx < 0 ? d.humDone : d.hum[h.idx]);
  cls('ff', el.human, 'ff', S.hum === 2);
  put('ho', el.humOf, S.hum === 2 ? TERMS.fast : 'из' + NB + d.min + NB + 'минут');
  const f = Math.max(0, Math.min(1, h.sec / h.total)).toFixed(4); if (last.hb !== f) { last.hb = f; el.humBar.style.transform = 'scaleX(' + f + ')'; }
  put('rc', el.robClock, S.robT.toFixed(1).replace('.', ',') + NB + 'с');
  put('rs', el.robSt, S.rob === 0 ? TERMS.wait : S.rob === 1 ? d.work : d.done);
  const rb = Math.max(0, Math.min(1, S.robT / d.time)).toFixed(4); if (last.rb !== rb) { last.rb = rb; el.robBar.style.transform = 'scaleX(' + rb + ')'; }
  /* the one line under the figure */
  const txt = nb(narrText());
  if (last.nt !== txt) { last.nt = txt; if (txt) { el.narrT.textContent = txt; el.narrS.classList.remove('sw'); void el.narrS.offsetWidth; el.narrS.classList.add('sw'); } }
  const st = S.step === 0 ? '' : S.step < 4 ? 'stage' : S.res ? 'res' : '';
  if (last.st !== st) { last.st = st; el.narr.dataset.state = st; }
  el.dots.forEach((n, k) => { cls('d' + k, n, 'on', k < S.rows && !(d.checks[k].err)); cls('d' + k, n, 'err', k < S.rows && !!d.checks[k].err); });
  if (S.step === 4 && !ran[active]) { ran[active] = true; el.docs.children[active].classList.add('done'); }
  if (!cube) { el.fallback.dataset.masked = S.scanDone ? '1' : '0'; el.fallback.dataset.found = S.find > 0.5 ? '1' : '0'; }
}

/* ---------------------------------------------------------------- the figure */
let cube = null, ptr = null;
try { if (q.get('nogl') !== '1') { if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no webgl2'); cube = createCube(el.canvas, faces, tier); } }
catch (e) { console.warn('[HyperPartner demo] WebGL is not available, the still sheet is shown instead:', e); cube = null; }
if (!cube) document.documentElement.classList.add('no-gl');

function layout() { if (cube) cube.layout(el.canvas.getBoundingClientRect(), el.slot.getBoundingClientRect()); }
function findBox() { const d = DOCS[active], F = faces[active], k = d.checks[d.checks.length - 1].k[0]; return { key: F.keys[k], box: F.boxes[k] }; }
function frame(dt) {
  if (!cube) return;
  const d = DOCS[active], F = faces[active], fb = findBox(), h = humState();
  /* the person: one place at a time, a line in about three seconds */
  let hc = -9, hr = -9;
  if (S.hum === 1) { const ks = d.humK[0], per = 3.1, k = Math.floor(h.u / per) % ks.length, uu = (h.u % per) / per, b = F.boxes[ks[k]], e = Math.min(1, uu / 0.86); hc = b.c0 + (b.c1 - b.c0) * e; hr = b.r0; }
  else if (S.hum === 2) { const all = d.humK.flat(), ff = Math.min(0.9999, h.u) * all.length, b = F.boxes[all[Math.floor(ff)]]; hc = b.c0 + (b.c1 - b.c0) * (ff % 1); hr = b.r0; }
  cube.frame(dt, time, S, { active: faceShown, findKey: fb.key, good: !!d.res.good, humC: hc, humR: hr, ptr: reduce ? null : ptr, calm: reduce || STATIC });
  /* the line from the finding to its number */
  if (!narrow()) {
    const on = S.res > 0 && S.find > 0.7 && faceShown === active; cls('ld', el.leader, 'on', on);
    if (on || last.ldon) {
      const a = cube.project(active, fb.box.c, fb.box.r, 0.75 + 3.5 * Math.min(1, S.find)), sr = el.stage.getBoundingClientRect(), cr = el.canvas.getBoundingClientRect(), r = el.resBig.getBoundingClientRect();
      const sx = a.x + cr.left - sr.left, sy = a.y + cr.top - sr.top, ex = r.left - sr.left - 18, ey = r.top - sr.top + r.height * 0.52;
      el.leaderP.setAttribute('d', 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' L' + sx.toFixed(1) + ' ' + ey.toFixed(1) + ' L' + ex.toFixed(1) + ' ' + ey.toFixed(1));
      el.leaderD.setAttribute('cx', ex.toFixed(1)); el.leaderD.setAttribute('cy', ey.toFixed(1));
    }
    last.ldon = on;
  }
}

/* the still sheet for a browser without WebGL */
function fallbackSheet(i) {
  const F = faces[i], d = DOCS[i], fk = F.keys[d.checks[d.checks.length - 1].k[0]];
  let o = '<svg viewBox="0 0 ' + FACE * 10 + ' ' + FACE * 10 + '" xmlns="http://www.w3.org/2000/svg">';
  for (let r = 0; r < FACE; r++) for (let c = 0; c < FACE; c++) { const k = r * FACE + c, role = F.role[k]; if (!role) continue; o += '<rect class="' + (F.pii[k] ? 'p ' : '') + (role > 1 && F.key[k] === fk ? 'f' : '') + '" x="' + (c * 10 + 0.6) + '" y="' + (r * 10 + 0.6) + '" width="8.8" height="8.8" fill="' + (role === 1 ? '#F1ECE0' : role === 2 ? '#20413A' : '#9FB3A9') + '"/>'; }
  el.fallback.innerHTML = o + '</svg><style>.fallback[data-masked="1"] .p{fill:#0B1714}.fallback[data-found="1"] .f{fill:' + (d.res.good ? '#22B394' : '#D4703F') + '}</style>';
}

/* ---------------------------------------------------------------- choosing a document */
let faceShown = active;
function go(i, replay) {
  if (i === active && !replay && tl && started) return;
  if (tl) tl.kill(); tl = null;
  gsap.killTweensOf(S); gsap.killTweensOf(S.reg); if (cube) gsap.killTweensOf(cube.rot);
  const intro = S.intro; resetS(); S.intro = intro; S.reveal = 0;
  active = i; faceShown = i; fillDoc(i); if (!cube) fallbackSheet(i);
  const start = () => { tl = build(active); if (reduce || STATIC) { tl.seek(STATIC ? (q.get('state') || 'end') : 'end', false); tl.pause(); } else tl.play(0); };
  if (!cube || reduce || STATIC) { if (cube) cube.turnTo(i, true); start(); return; }
  const rot = cube.turnTo(i);
  gsap.to(rot, { t: 1, duration: 1.15, ease: 'power3.inOut', onComplete: start });
  gsap.fromTo(S, { ripple: 0 }, { ripple: 1, duration: 0.5, ease: 'power2.out', yoyo: true, repeat: 1 });
}

/* the hand: the pointer tilts the figure and presses its blocks; a drag turns it; a click on a face brings it forward */
if (cube) {
  let drag = null;
  const rel = e => { const r = el.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  el.stage.addEventListener('pointermove', e => {
    const p = rel(e);
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true; cube.dragBy((e.clientX - drag.lx) * 0.008, (e.clientY - drag.ly) * 0.006); drag.lx = e.clientX; drag.ly = e.clientY; ptr = null; return; }
    if (e.pointerType !== 'mouse') return;
    ptr = cube.pick(p.x, p.y);
    cube.view.tx = Math.max(-1, Math.min(1, (p.x - cube.geo.cx) / (cube.geo.px * 1.3))); cube.view.ty = Math.max(-1, Math.min(1, (p.y - cube.geo.cy) / (cube.geo.px * 1.3)));
  });
  el.stage.addEventListener('pointerleave', () => { ptr = null; cube.view.tx = 0; cube.view.ty = 0; });
  el.hit.addEventListener('pointerdown', e => { if (reduce) return; drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, p: rel(e) }; el.hit.classList.add('drag'); el.hint.classList.remove('on'); hinted = true; gsap.killTweensOf(cube.rot); try { el.hit.setPointerCapture(e.pointerId); } catch (x) { } });
  const drop = () => {
    if (!drag) return; const d0 = drag; drag = null; el.hit.classList.remove('drag');
    if (!d0.moved) { const p = cube.pick(d0.p.x, d0.p.y); if (p && p.face === 5) { toLead(); return; } if (p && p.face !== active) { go(p.face); return; } if (!tl) { go(active, true); return; } const r = cube.turnTo(active); gsap.to(r, { t: 1, duration: 0.5, ease: 'power3.out' }); return; }
    const f = cube.nearestFace();
    if (f === 5) { const r = cube.turnTo(5); faceShown = 5; if (tl) tl.pause(); gsap.to(r, { t: 1, duration: 0.8, ease: 'power3.out', onComplete: toLead }); return; }
    if (f !== active || !tl) { go(f, true); return; }      /* a turn that was caught half-way starts the document again */
    const r = cube.turnTo(active); faceShown = active; gsap.to(r, { t: 1, duration: 0.8, ease: 'back.out(1.6)' });
  };
  el.hit.addEventListener('pointerup', drop); el.hit.addEventListener('pointercancel', drop);
  let rz; const rl = () => { clearTimeout(rz); rz = setTimeout(layout, 60); };
  addEventListener('resize', rl); if (window.ResizeObserver) new ResizeObserver(rl).observe(el.stage);
}
let hinted = false;

/* ---------------------------------------------------------------- small scenes, the belt of sources, what enters the screen */
(function minis() {
  const W = 16, H = 7, lines = { dep: ['kkkkk.kkkk.lll...', 'll.ppppppp.kkk..', 'kkkk.kkkkkk.kk..', 'll.kkk.ppppp.k..', 'kkkkkkk.kkk.....', 'l.kkkk.kk.pppp..', 'kkk.kkkkk.......'], chk: ['kkkkk.kkkk.kkk..', 'kk.kkkkkkk.kkk..', 'mmmm.mmmmmm.mm..', 'kk.kkk.kkkkk.k..', 'kkkkkkk.kkk.....', 'k.kkkk.kk.kkkk..', 'kkk.kkkkk.......'], fnd: ['kkkkk.kkkk.kkk..', 'kk.kkkkkkk.kkk..', 'l.kkkkk.kk.kkk..', 'l.kkkk..kk.fff..', 'l.kkkkkk.k.kkk..', '........kk.kkkk.', 'kkk.kkkkk.......'] };
  $$('.mini').forEach(m => { const L = lines[m.dataset.mini]; let o = ''; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = L[y][x] || '.'; o += '<i class="' + (ch === 'p' ? 'k p' : ch === 'f' ? 'k f' : ch === 'm' ? 'k m' : ch === '.' ? '' : ch) + '" style="--x:' + x + ';--y:' + y + '"></i>'; } m.innerHTML = o; });
  const belt = $('#belt'); if (belt) belt.innerHTML += belt.innerHTML;
  const show = n => n.classList.add('in');
  if (reduce || STATIC || !window.IntersectionObserver) { $$('.rv,.step,.pdf').forEach(show); }
  else { const io = new IntersectionObserver(en => en.forEach(x => { if (x.isIntersecting) { show(x.target); io.unobserve(x.target); } }), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' }); $$('.rv').forEach(n => io.observe(n)); }
})();

/* ---------------------------------------------------------------- the clock of the page */
let visible = true, lastT = 0;
function step(dt) { if (!visible && !CAPTURE) return; applyDom(); frame(dt); }
function tick(now) { const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now; if (!reduce) time += dt; step(dt); requestAnimationFrame(tick); }
if (window.IntersectionObserver) new IntersectionObserver(en => { visible = en[0].isIntersecting; }).observe(el.hero);

function boot() {
  layout(); fillDoc(active); if (!cube) fallbackSheet(active);
  document.documentElement.classList.add('go');
  if (reduce || STATIC) { S.intro = 1; started = true; go(active, true); }
  else {
    /* the figure assembles itself with the mark of the company to the viewer, then turns to the first document */
    if (cube) { cube.turnTo(5, true); faceShown = 5; }
    gsap.to(S, { intro: 1, duration: 1.5, ease: 'power2.out', delay: 0.15 });
    gsap.delayedCall(cube ? 1.25 : 0.4, () => { started = true; go(active, true); });
    gsap.delayedCall(16, () => { if (!hinted && cube) el.hint.classList.add('on'); });
  }
  if (CAPTURE) {
    gsap.ticker.remove(gsap.updateRoot); let prev = 0;
    window.__frame = s => { const dt = Math.max(0, s - prev); prev = s; time = s; gsap.updateRoot(s); step(dt || 1 / 60); return true; };
    window.__ready = true;
  } else requestAnimationFrame(t => { lastT = t; tick(t); });
}
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot, boot);

/* ---------------------------------------------------------------- the request by INN (the same logic as in v15 and v16) */
(function lead() {
  const card = $('#leadCard'), form = $('#leadForm'), inn = $('#inn'), badge = $('#innB'), mail = $('#mail'), agree = $('#agree'), sent = $('#sent'), btn = $('.btn', form), trap = form.querySelector('[name="company_extra"]');
  if (CFG.policyUrl) $('#pol').href = CFG.policyUrl;
  const BAD = 'Проверьте цифры ИНН';
  function innCheck(v) {
    const s = v.replace(/\D/g, ''); if (s.length !== 10 && s.length !== 12) return { valid: false };
    const n = s.split('').map(Number), cd = c => c.reduce((a, k, i) => a + k * n[i], 0) % 11 % 10;
    if (s.length === 10) return { valid: cd([2, 4, 10, 3, 5, 9, 4, 6, 8]) === n[9], type: 'компании' };
    return { valid: cd([7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === n[10] && cd([3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === n[11], type: 'ИП' };
  }
  function err(id, node, text) { $('#' + id).textContent = text; if (node) { if (text) node.setAttribute('aria-invalid', 'true'); else node.removeAttribute('aria-invalid'); } }
  function upd() {
    const s = inn.value = inn.value.replace(/\D/g, '').slice(0, 12), c = innCheck(s);
    badge.className = 'inn-b' + (c.valid ? ' ok' : s.length === 12 || (s.length === 10 && document.activeElement !== inn) ? ' bad' : '');
    badge.textContent = !s.length ? '' : c.valid ? 'ИНН ' + c.type : s.length === 12 ? 'ошибка в цифрах' : s.length === 11 ? 'у ИП 12 цифр' : s.length === 10 ? '' : s.length + ' из 10';
    if (c.valid) err('innE', inn, '');
    return c;
  }
  inn.addEventListener('input', upd);
  inn.addEventListener('blur', () => { const s = inn.value, c = innCheck(s); if (s.length === 10 && !c.valid) { badge.className = 'inn-b bad'; badge.textContent = 'ошибка в цифрах'; } });
  mail.addEventListener('input', () => err('mailE', mail, '')); agree.addEventListener('change', () => err('agreeE', null, ''));
  function done(num, email) {
    card.dataset.state = 'sent';
    sent.innerHTML = '<h3 tabindex="-1">Запрос по' + NB + 'ИНН ' + esc(num) + ' принят</h3><p>Собираем сведения из' + NB + 'открытых источников и' + NB + 'готовим пять идей автоматизации.</p><p>Страницу можно закрыть: PDF придёт на' + NB + '<b>' + esc(email) + '</b></p><button type="button" id="another">Отправить другой ИНН</button>';
    $('h3', sent).focus({ preventScroll: true });
    $('#another').addEventListener('click', () => { card.dataset.state = 'ask'; inn.value = ''; upd(); inn.focus(); });
  }
  form.addEventListener('submit', e => {
    e.preventDefault(); if (btn.disabled) return;
    const c = upd(), s = inn.value, email = mail.value.trim(), okMail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), okAgree = agree.checked;
    err('innE', inn, c.valid ? '' : s.length === 10 || s.length === 12 ? BAD : 'Введите 10 цифр ИНН');
    err('mailE', mail, okMail ? '' : 'Проверьте адрес почты'); err('agreeE', null, okAgree ? '' : 'Нужно ваше согласие'); err('sendE', null, '');
    const first = !c.valid ? inn : !okMail ? mail : !okAgree ? agree : null; if (first) { first.focus(); return; }
    btn.disabled = true; const t0 = Date.now();
    const ok = () => setTimeout(() => { btn.disabled = false; if (window.ym && CFG.metrikaId) window.ym(CFG.metrikaId, 'reachGoal', 'hp_lead_sent'); done(s, email); }, Math.max(0, (reduce ? 0 : 600) - (Date.now() - t0)));
    const fail = () => { btn.disabled = false; err('sendE', null, 'Не удалось отправить'); };
    const body = new URLSearchParams();
    body.set('name', 'ИНН ' + s); body.set('email', email); body.set('consent', '1'); body.set('inn', s); body.set('doc', DOCS[active].id); body.set('page', location.href.split('#')[0]);
    q.forEach((v, k) => { if (k.indexOf('utm_') === 0 || k === 'yclid') body.set(k, v); });
    body.set('company_extra', trap ? trap.value : '');
    if (!CFG.leadEndpoint) { console.info('[HyperPartner demo] lead (demo mode, not sent):', body.toString()); ok(); return; }
    fetch(CFG.leadEndpoint, { method: 'POST', body, headers: { Accept: 'application/json' } })
      .then(r => r.json().catch(() => null).then(j => { if (!r.ok || !j || j.ok !== true) throw new Error('lead ' + r.status); })).then(ok, fail);
  });
  if (q.has('inn')) { inn.value = q.get('inn'); upd(); }
  if (q.has('mail')) mail.value = q.get('mail');
  if (q.get('sent') === '1' && q.has('inn')) done(q.get('inn'), q.get('mail') || 'name@company.ru');
})();
