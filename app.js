/* HyperPartner demo v18 «Монолит» — the page around the figure.

   One screen is pinned; the native scroll of the page goes through five documents (a soft snap, no wheel hijack),
   then the page goes on as usual. On a narrow or low screen nothing is pinned: documents are chosen by taps.
   Each change takes about two seconds: the monolith turns by 72°, the particles of the face flow into the shape of the
   document, the check runs over it, the anomaly moves and takes the one warm colour; beside it stand two lines of
   real data, on the right — the verdict. The time of the digital employee and the minutes by hand stand at once.

   The figure is a function of the state S (prism.js); a GSAP timeline only tweens S.
   The verdict card never stands empty: its lower field names the stage (the document comes — the data of people is
   closed — the check against the sources), a thin bar shows how far the check has gone, then the conclusion comes.
   Deep links: ?doc=0..4  ?state=tape|check|run|end  &static=1  ?capture=1 (window.__frame(sec))  ?reduce=1  ?nogl=1 */
import { createPrism, NF, STEP } from './prism.js';

const gsap = window.gsap, DOCS = window.HP_DOCS, X = window.HP_V18, CFG = window.HP_CONFIG || {};
const q = new URLSearchParams(location.search), $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const NB = ' ', N = DOCS.length;
const reduce = q.get('reduce') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAPTURE = q.get('capture') === '1', STATIC = q.get('static') === '1';
const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
const lowEnd = (navigator.hardwareConcurrency || 4) < 4 || (navigator.deviceMemory || 4) < 4;
const tier = lowEnd ? 'low' : (coarse || innerWidth < 900) ? 'mid' : 'high';
/* the pinned screen needs room; a still picture and reduced motion do without it */
const PIN = !STATIC && !reduce && !coarse, pinned = () => PIN && innerWidth >= 1100 && innerHeight >= 560;
/* the styles pin the screen only while the script leads the documents by the scroll: the class follows the window */
const syncPin = () => document.documentElement.classList.toggle('flat', !pinned());
syncPin(); addEventListener('resize', syncPin);

/* stage: 0 the document comes, 1 the data of people is closed, 2 the check, 3 done; prog — how far the two seconds have gone */
const S = { intro: 0, yaw: 0, act: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 }, proc: -1, anom: 0, col: 0, tape: 0, rows: 0, res: 0, stage: 0, prog: 0 };
let active = Math.max(0, Math.min(N - 1, parseInt(q.get('doc') || '0', 10) || 0)), tl = null, time = 0, started = false;

/* ---------------------------------------------------------------- the two seconds of one document */
function build(i) {
  const d = DOCS[i], t = gsap.timeline({ paused: true }), set = (at, o) => t.set(S, o, at);
  t.to(S, { prog: 1, duration: 1.3, ease: 'none' }, 0);
  set(0.02, { stage: 1 });
  t.to(S, { tape: 1, duration: 0.35, ease: 'power2.out' }, 0.05);                       /* the data of people is closed first */
  set(0.28, { rows: 1 }); set(0.34, { stage: 2 });
  t.fromTo(S, { proc: -0.1 }, { proc: 1.1, duration: 0.7, ease: 'power1.inOut' }, 0.3);  /* the check runs over the face */
  set(0.55, { rows: 2 }); set(0.75, { rows: 3 }); set(0.95, { rows: 4 });
  if (d.res.good) t.to(S, { col: 1, duration: 0.8, ease: 'power3.inOut' }, 0.45);          /* the letter snaps into the card of an order */
  t.to(S, { anom: 1, duration: 0.7, ease: 'back.out(2.2)' }, 1.1);                        /* the anomaly moves */
  set(1.3, { res: 1, proc: -1, stage: 3 });
  t.addLabel('tape', 0.32).addLabel('check', 0.72).addLabel('run', 0.8).addLabel('end', 2.2); t.to({}, { duration: 0.1 }, 2.2);
  return t;
}

/* ---------------------------------------------------------------- words */
const el = {
  hero: $('#hero'), pin: $('#pin'), stage: $('#stage'), canvas: $('#gl'), slot: $('#slot'), hit: $('#hit'), docs: $('#docs'), fallback: $('#fallback'), segs: $$('#segs b'), hint: $('#scrollHint'),
  verdict: $('#verdict'), robClock: $('#robClock'), humLine: $('#humLine'), checks: $('#checks'), vres: $('#vres'), vBar: $('#vBar'), vStage: $('#vStage'), vAct: $('#vAct'), vBig: $('#vBig'), vBadge: $('#vBadge'), vNote: $('#vNote'), again: $('#again'),
  call: $('#call'), p0l: $('#p0l'), p0v: $('#p0v'), p1l: $('#p1l'), p1v: $('#p1v'), leader: $('#leader'), leaderP: $('#leaderP'), leaderD: $('#leaderD')
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nb = s => String(s).replace(/(\d) (?=\d{3})/g, '$1' + NB).replace(/(\d) (₽|%|с(?=$|[\s.,)]))/g, '$1' + NB + '$2')
  .replace(/(^|[\s(«])(в|во|у|к|с|со|и|а|на|по|до|из|от|за|не|о|об|п\.|№)\s+(?=\S)/gi, '$1$2' + NB).replace(/ (—|→) /g, NB + '$1 ');

DOCS.forEach((d, i) => {
  const b = document.createElement('button');
  b.className = 'doc'; b.type = 'button'; b.id = 'tab' + i; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.tabIndex = -1;
  b.innerHTML = '<span class="d-doc">' + esc(nb(d.tab)) + '</span><span class="d-dept">' + esc(d.dept) + '</span>';
  b.addEventListener('click', () => choose(i));
  el.docs.appendChild(b);
});
el.docs.addEventListener('keydown', e => { const k = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (!k) return; e.preventDefault(); const n = (active + k + N) % N; el.docs.children[n].focus({ preventScroll: true }); choose(n); });
el.again.addEventListener('click', () => go(active, 'user'));
const toLead = () => { $('#lead').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); setTimeout(() => $('#inn').focus({ preventScroll: true }), reduce ? 0 : 900); };
document.addEventListener('click', e => { const a = e.target.closest('[data-lead]'); if (!a) return; e.preventDefault(); toLead(); });

let last = {};
const put = (k, node, v) => { if (last[k] !== v) { last[k] = v; node.textContent = v; } };
const cls = (k, node, name, on) => { const kk = k + name; if (last[kk] !== on) { last[kk] = on; node.classList.toggle(name, on); } };

function fillDoc(i) {
  const d = DOCS[i], x = X[d.id]; filled = i;
  $$('.doc', el.docs).forEach((b, k) => { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
  el.segs.forEach((b, k) => b.classList.toggle('on', k === i));
  /* the time of the digital employee is a fact of the case, not a running clock: it stands at once beside the minutes by hand */
  el.robClock.textContent = String(d.time).replace('.', ',') + NB + 'с'; el.humLine.textContent = 'вручную ' + d.min + NB + 'минут';
  el.verdict.classList.remove('swap'); void el.verdict.offsetWidth; el.verdict.classList.add('swap');
  el.checks.innerHTML = '<li style="--i:0"><span>' + window.HP_TERMS.dep + '</span><b>' + esc(nb(d.pii)) + '</b></li>' + d.checks.slice(0, 3).map((c, k) => '<li style="--i:' + (k + 1) + '"><span>' + esc(nb(c.n)) + '</span><b>' + esc(nb(c.s)) + '</b></li>').join('');
  last = {};
  if (el.docs.scrollWidth > el.docs.clientWidth + 2) { const b = el.docs.children[i], left = b.offsetLeft - el.docs.offsetLeft - (el.docs.clientWidth - b.offsetWidth) / 2; el.docs.scrollTo({ left: Math.max(0, left), behavior: reduce || STATIC ? 'auto' : 'smooth' }); }
}
/* the verdict and the two lines of proof: their words change only while they are hidden */
function fillVerdict(i) {
  const d = DOCS[i], x = X[d.id];
  el.vAct.textContent = nb(x.act); el.vBig.textContent = nb(x.accent); el.vBig.classList.toggle('word', !/\d/.test(x.accent)); el.vBadge.textContent = x.badge ? nb(x.badge) : ''; el.vBadge.hidden = !x.badge; el.vNote.textContent = nb(x.note);
  el.verdict.classList.toggle('good', !!x.good); el.leader.classList.toggle('good', !!x.good); el.call.classList.toggle('good', !!x.good);
  el.p0l.textContent = x.proof[0][0]; el.p0v.textContent = nb(x.proof[0][1]); el.p1l.textContent = x.proof[1][0]; el.p1v.textContent = nb(x.proof[1][1]);
  el.p0v.parentNode.classList.toggle('hot', x.hot === 0); el.p1v.parentNode.classList.toggle('hot', x.hot === 1);
}
function applyDom() {
  const d = DOCS[active], T = window.HP_TERMS;
  put('stage', el.vStage, S.stage >= 3 ? (X[d.id].done || d.done) : S.stage === 2 ? d.work : S.stage === 1 ? T.dep : T.in);
  const pr = (S.res ? 1 : Math.max(0, Math.min(1, S.prog))).toFixed(3); if (last.pr !== pr) { last.pr = pr; el.vBar.style.transform = 'scaleX(' + pr + ')'; }
  [...el.checks.children].forEach((li, k) => cls('c' + k, li, 'on', k < S.rows));
  cls('res', el.verdict, 'res', !!S.res);
  cls('call', el.call, 'on', !!S.res && S.anom > 0.6);
}

/* ---------------------------------------------------------------- the figure */
let prism = null, ptr = null, swap = null, pend = null, filled = -1;
try { if (q.get('nogl') !== '1') { if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no webgl2'); prism = createPrism(el.canvas, tier); } }
catch (e) { console.warn('[HyperPartner demo] WebGL is not available, the still picture is shown instead:', e); prism = null; }
if (!prism) document.documentElement.classList.add('no-gl');
/* the figure stands in the part of the slot that the two lines of proof leave free */
function layout() {
  if (!prism) return;
  const st = el.stage.getBoundingClientRect(), pr = el.pin.getBoundingClientRect(), vw = document.documentElement.clientWidth, wide = innerWidth >= 1100;
  /* the canvas is wider than the stage, so its edge never cuts the shadow or the entrance of the figure */
  const box = wide ? { l: pr.left - st.left, t: pr.top - st.top, w: pr.width, h: pr.height } : { l: -st.left, t: -30, w: vw, h: st.height + 100 };
  Object.assign(el.canvas.style, { left: box.l + 'px', top: box.t + 'px', width: box.w + 'px', height: box.h + 'px', right: 'auto', bottom: 'auto' });
  const s = el.slot.getBoundingClientRect(), top = el.call.offsetTop + el.call.offsetHeight + 8;
  prism.layout({ left: st.left + box.l, top: st.top + box.t, width: box.w, height: box.h }, { left: s.left, top: s.top + top, width: s.width, height: Math.max(120, s.height - top) }, wide ? 0.8 : 0.88);
}
function frame(dt) {
  if (!prism) return;
  const d = DOCS[active], x = X[d.id];
  prism.frame(dt, time, S, { good: !!x.good, face: active, ptr: reduce ? null : ptr, calm: reduce || STATIC });
  const op = Math.min(1, S.intro * 2.4).toFixed(2); if (last.op !== op) { last.op = op; el.canvas.style.opacity = op; }
  /* the line from the anomaly to the two lines of proof */
  const on = !!S.res && S.anom > 0.6; cls('ld', el.leader, 'on', on);
  if (on || last.ldon) {
    const c = prism.centres[active], a = prism.project(active, c.x, c.y, 0.03), sr = el.stage.getBoundingClientRect(), cr = el.canvas.getBoundingClientRect(), r = el.call.getBoundingClientRect();
    const sx = a.x + cr.left - sr.left, sy = a.y + cr.top - sr.top, ex = Math.max(r.left - sr.left + 18, Math.min(r.right - sr.left - 18, sx)), ey = r.bottom - sr.top + 2, my = ey + 16;
    el.leaderP.setAttribute('d', 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' L' + sx.toFixed(1) + ' ' + my.toFixed(1) + ' L' + ex.toFixed(1) + ' ' + my.toFixed(1) + ' L' + ex.toFixed(1) + ' ' + ey.toFixed(1));
    el.leaderD.setAttribute('cx', sx.toFixed(1)); el.leaderD.setAttribute('cy', sy.toFixed(1));
  }
  last.ldon = on;
}
/* without WebGL: a still picture of the same figure with the same document */
function fallbackShape(i) { el.fallback.innerHTML = '<img src="fallback/doc' + i + '.webp" alt="" width="900" height="895" decoding="async">'; }

/* ---------------------------------------------------------------- choosing a document */
function go(i, replay) {
  if (i === active && !replay && tl && started) return;
  if (tl) tl.kill(); tl = null; if (pend) pend.kill(); pend = null;
  gsap.killTweensOf(S, 'yaw,proc,anom,col,tape,rows,res,stage,prog'); gsap.killTweensOf(S.act);
  const prev = active, quick = !prism || reduce || STATIC; active = i; if (filled !== i || replay === 'user') fillDoc(i); if (!prism) fallbackShape(i);
  Object.assign(S, { proc: -1, anom: 0, col: 0, tape: 0, rows: 0, res: 0, stage: 0, prog: 0 }); applyDom();
  if (swap) swap.kill(); swap = null;
  if (quick || !started || !el.verdict.dataset.doc) fillVerdict(i); else swap = gsap.delayedCall(0.2, () => fillVerdict(i));
  el.verdict.dataset.doc = DOCS[i].id;
  const target = -i * STEP + Math.round((S.yaw + i * STEP) / (Math.PI * 2)) * Math.PI * 2;
  const start = () => { pend = null; if (tl) tl.kill(); tl = build(active); if (reduce || STATIC) { tl.seek(STATIC ? (q.get('state') || 'end') : 'end', false); tl.pause(); } else tl.play(0); };
  if (quick) { for (let k = 0; k < NF; k++) S.act[k] = k === i ? 1 : 0; S.yaw = target; start(); return; }
  /* the monolith turns with weight, the particles of the two faces flow at the same time */
  const again = prev === i, back = 0.3 * S.act[i];
  for (let k = 0; k < NF; k++) if (k !== i || !again) gsap.to(S.act, { [k]: k === i ? 1 : 0, duration: k === i ? 0.95 : 0.55, ease: 'power2.inOut' });
  /* a repeat: the shape lets go into the lattice and gathers again */
  if (again) gsap.timeline().to(S.act, { [i]: 0, duration: back, ease: 'power2.in' }).to(S.act, { [i]: 1, duration: 0.85, ease: 'power2.inOut' });
  gsap.to(S, { yaw: target, duration: 1.05, ease: 'back.out(1.25)' });
  pend = gsap.delayedCall(again ? back + 0.4 : 0.6, start);
}
/* a tap on the list: in the pinned mode the page scrolls to the document, otherwise the document just changes */
const stepPx = () => innerHeight * 0.72, pinTop = () => parseFloat(getComputedStyle(el.pin).top) || 0, heroTop = () => el.hero.getBoundingClientRect().top + window.scrollY - pinTop();
const relY = () => window.scrollY - heroTop(), clampI = k => Math.max(0, Math.min(N - 1, k));
/* lock — the document the page is being brought to (the documents passed on the way stay asleep); restY — where the page last rested */
let lock = -1, restY = 0;
function choose(i) { if (pinned()) { lock = i; go(i); window.scrollTo({ top: heroTop() + i * stepPx(), behavior: 'smooth' }); } else go(i); }
if (PIN) {
  /* The scroll of the page is its own: nothing is taken from the wheel. When the page comes to rest between two documents
     it is brought to the one the hand was going to: any real move forward gives the next document, a move back — the previous.
     Past the last document the page scrolls on as usual. */
  const TH = 28;
  let raf = 0, timer = 0;
  const onScroll = () => { raf = 0; if (!pinned()) { lock = -1; return; } const y = relY(); if (lock < 0 && started) { const k = clampI(Math.round(y / stepPx())); if (k !== active) go(k); } cls('hint', el.hint, 'gone', y > stepPx() * (N - 1) + 40); };
  const settle = () => {
    const st = stepPx(), y = relY(), end = (N - 1) * st;
    lock = -1; if (!pinned()) return;
    if (y < -TH || y > end + TH) { restY = y; onScroll(); return; }
    const inside = restY >= -TH && restY <= end + TH, from = clampI(Math.round(restY / st)), d = y - restY;
    let k = Math.round(y / st);
    if (inside) k = Math.abs(d) <= TH ? from : d > 0 ? Math.max(from + 1, k) : Math.min(from - 1, k);
    k = clampI(k);
    if (Math.abs(y - k * st) < 2) { restY = k * st; onScroll(); return; }
    lock = k; if (started && k !== active) go(k);
    window.scrollTo({ top: heroTop() + k * st, behavior: 'smooth' });
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(onScroll); if (!CAPTURE) { clearTimeout(timer); timer = setTimeout(settle, 130); } }, { passive: true });
}
if (prism) {
  const rel = e => { const r = el.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  el.stage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const p = rel(e); ptr = prism.pick(active, p.x, p.y); prism.view.tx = Math.max(-1, Math.min(1, (p.x - prism.geo.cx) / (prism.geo.px * 0.9))); prism.view.ty = Math.max(-1, Math.min(1, (p.y - prism.geo.cy) / (prism.geo.px * 0.9))); });
  el.stage.addEventListener('pointerleave', () => { ptr = null; prism.view.tx = 0; prism.view.ty = 0; });
  /* a swipe over the figure turns it to the next document (phones and tablets) */
  let sw = null;
  el.hit.addEventListener('pointerdown', e => { sw = { x: e.clientX, y: e.clientY }; });
  el.hit.addEventListener('pointerup', e => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) choose((active + (dx < 0 ? 1 : -1) + N) % N); });
  let rz; const rl = () => { clearTimeout(rz); rz = setTimeout(layout, 60); };
  addEventListener('resize', rl); if (window.ResizeObserver) new ResizeObserver(rl).observe(el.stage);
}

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
  if (pinned()) { if (q.has('doc')) window.scrollTo(0, heroTop() + active * stepPx()); else active = clampI(Math.round(relY() / stepPx())); restY = relY(); }
  layout(); fillDoc(active); fillVerdict(active); if (!prism) fallbackShape(active);
  document.documentElement.classList.add('go');
  S.yaw = -active * STEP;
  if (reduce || STATIC) { S.intro = 1; started = true; go(active, true); }
  else {
    /* the monolith comes up, its particles settle on it, then the first document flows into shape */
    gsap.to(S, { intro: 1, duration: 1.0, ease: 'power3.out', delay: 0.05 });
    gsap.delayedCall(0.4, () => { started = true; go(active, true); });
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
