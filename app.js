/* HyperPartner demo v16 «Грани».

   One object: a column of five edge-lit glass sheets around a core of particles.
   A sheet is a document of a department; choosing a tab turns the column so that the sheet faces the viewer.
   On the sheet the same process runs as in v13–v15: the document arrives → the depersonalisation line covers the data
   of people → the core (the digital employee) comes out onto the sheet and reads every line at once → a frame of
   attention goes over the checks → the finding lights up. The person is one caret that reads in order.

   Everything on the screen is a function of the state S. A GSAP timeline only tweens S; apply() turns S into uniforms
   and text. So a still picture of any moment (?state=…&static=1) and a frame-by-frame record (?capture=1) show exactly
   what a live run shows.

   Deep links: ?doc=0..4  ?state=in|depers|robot|found|end  &static=1  ?capture=1 (time is driven by window.__frame(sec))
               ?reduce=1 (as prefers-reduced-motion)  ?nogl=1 (the fallback without WebGL) */
import * as THREE from 'three';
import { EffectComposer } from './vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/jsm/postprocessing/OutputPass.js';
import { buildSheets, SW, SH, ROWS } from './layouts.js';

const gsap = window.gsap, DOCS = window.HP_DOCS, TERMS = window.HP_TERMS, CFG = window.HP_CONFIG || {};
const q = new URLSearchParams(location.search);
const $ = (s, r) => (r || document).querySelector(s);
const NB = ' ';
const reduce = q.get('reduce') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAPTURE = q.get('capture') === '1', STATIC = q.get('static') === '1';
const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
const lowEnd = (navigator.hardwareConcurrency || 4) < 4 || (navigator.deviceMemory || 4) < 4;
const narrow = () => innerWidth < 1100;
const tier = lowEnd ? 'low' : (coarse || innerWidth < 900) ? 'mid' : 'high';

const DEP = 1.5;                                                          /* seconds of the depersonalisation line */
const N = 5, STEP = Math.PI * 2 / N, APO = 0.5 / Math.tan(Math.PI / N);   /* the side of the pentagon is 1, a sheet is SW wide */
const RING = APO * 1.10;                                                  /* the sheets stand apart: light of the core comes out between them */
const CH = SH / ROWS, FLOOR = -SH / 2 - 0.035, FOV = 22, ELEV = 0.20, YAW0 = -0.12;
const MINT = [0.30, 1.0, 0.78], CLAY = [1.0, 0.52, 0.27];
const sheets = buildSheets();

/* ---------------------------------------------------------------- state */
const S = {
  intro: 0, reveal: 0, scan: -1, scanDone: 0, frost: 0, work: 0, find: 0, reg: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 },   /* an object, not an array: GSAP reads an array as a list of targets */
  humOn: 0, humT: 0, humFF: 0, robT: 0, count: 0,
  frA: 0, frX: 0, frY: 0, frW: 0.2, frH: 0.05, frC: 0,
  step: 0, rows: 0, res: 0, rob: 0, hum: 0
};
const view = { yaw: 0, drag: 0, px: 0, py: 0, tx: 0, ty: 0, spin: 0 };
let active = Math.max(0, Math.min(N - 1, parseInt(q.get('doc') || '0', 10) || 0));
let tl = null, time = 0, ffFrom = 0;

function resetS() {
  Object.assign(S, { reveal: 0, scan: -1, scanDone: 0, frost: 0, work: 0, find: 0, humOn: 0, humT: 0, humFF: 0, robT: 0, count: 0, frA: 0, frC: 0, step: 0, rows: 0, res: 0, rob: 0, hum: 0 });
  for (let i = 0; i < 8; i++) S.reg[i] = 0;
}

/* ---------------------------------------------------------------- the timeline of one document */
function build(i) {
  const d = DOCS[i], sh = sheets[i], T = d.time, t = gsap.timeline({ paused: true });
  const set = (at, o) => t.set(S, o, at);
  /* the document has arrived; the person starts at once */
  set(0, { step: 1, hum: 1, rob: 0 });
  t.to(S, { reveal: 1, duration: 0.6, ease: 'power2.out' }, 0);
  t.to(S, { humOn: 1, duration: 0.35 }, 0.25);
  /* the sheet stands half a second as it came, then the depersonalisation line: 1.5 s */
  const t1 = 1.1, t2 = t1 + DEP;
  set(t1, { step: 2 });
  t.fromTo(S, { scan: -0.04 }, { scan: 1.04, duration: DEP, ease: 'none' }, t1);
  t.to(S, { frost: 1, duration: 0.3, ease: 'power2.out' }, t1);
  set(t2, { scan: -1, scanDone: 1 });
  t.to(S, { frost: 0, duration: 0.6, ease: 'power2.inOut' }, t2 + 0.1);
  /* only now the digital employee gets the sheet: the core comes out onto it */
  set(t2 + 0.15, { step: 3, rob: 1 });
  t.to(S, { work: 1, duration: 0.85, ease: 'power2.inOut' }, t2 + 0.05);
  /* the first check lights up at t3 + 0.2 T: more than a second after the last mask */
  const t3 = t2 + 0.6, fr = [0.2, 0.45, 0.7, 1];
  t.to(S, { robT: T, duration: T, ease: 'none' }, t3);
  d.checks.forEach((c, k) => {
    const at = t3 + T * fr[k], ids = c.k.map(key => sh.keys[key]).filter(Boolean), b = sh.boxes[c.k[0]], pad = 0.016;
    const to = { frX: b.x, frY: b.y, frW: b.w + pad * 2, frH: b.h + pad * 2 }, tf = at - 0.34;
    if (k === 0) { set(tf - 0.01, to); t.to(S, { frA: 1, duration: 0.25, ease: 'power2.out' }, tf); }
    else t.to(S, Object.assign({ duration: 0.34, ease: 'power3.inOut' }, to), tf);
    const last = k === d.checks.length - 1;
    if (!c.err) ids.forEach(id => {
      t.to(S.reg, { [id]: 1, duration: 0.22, ease: 'power2.out' }, at);
      /* a checked place goes out when the robot moves on: in the end only the finding is lit */
      if (!last) t.to(S.reg, { [id]: 0, duration: 0.5, ease: 'power2.inOut' }, t3 + T * fr[k + 1] - 0.3);
    });
    set(at, { rows: k + 1 });
  });
  const tF = t3 + T;
  set(tF, { rob: 2, step: 4 });
  t.to(S, { find: 1, frC: d.res.good ? 0 : 1, duration: 0.55, ease: 'power3.out' }, tF);
  set(tF + 0.12, { res: 1 });
  /* the person: real seconds up to here, then his minutes run fast — no empty waiting, both times stay on the screen */
  const tH = tF + 1.5;
  ffFrom = tH;
  t.to(S, { humT: tH, duration: tH, ease: 'none' }, 0);
  set(tH, { hum: 2 });
  t.to(S, { humFF: 1, duration: 2.8, ease: 'power2.inOut' }, tH);
  set(tH + 2.8, { hum: 3 });
  t.to(S, { humOn: 0, duration: 0.5 }, tH + 2.8);
  t.addLabel('in', 0.9).addLabel('depers', t1 + 0.95).addLabel('robot', t3 + T * 0.52).addLabel('found', tF + 1.1).addLabel('end', tH + 3.4);
  t.to({}, { duration: 0.1 }, tH + 3.4);
  return t;
}

/* ---------------------------------------------------------------- DOM */
const el = {
  hero: $('#hero'), canvas: $('#gl'), slot: $('#slot'), hit: $('#hit'), tabs: $('#tabs'), stgT: $('#stgT'), sumT: $('#sumT'), again2: $('#again2'), finCap: $('#finCap'),
  human: $('#human'), humWho: $('#humWho'), humClock: $('#humClock'), humOf: $('#humOf'), humSt: $('#humSt'), humBar: $('#humBar'),
  robot: $('#robot'), rcol: $('.rcol'), robClock: $('#robClock'), robSt: $('#robSt'), again: $('#again'),
  checks: $('#checks'), res: $('#res'), resT: $('#resT'), resBig: $('#resBig'), resCap: $('#resCap'),
  leader: $('#leader'), leaderP: $('#leaderP'), leaderD: $('#leaderD'), fallback: $('#fallback'), fin: $('#fin'), finT: $('#finT'), finBig: $('#finBig')
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* short words and a number with its unit stay on one line */
const nb = s => String(s).replace(/(\d) (?=\d{3})/g, '$1' + NB).replace(/(\d) (₽|%|с(?=$|[\s.,)]))/g, '$1' + NB + '$2')
  .replace(/(^|[\s(«])(в|во|у|к|с|со|и|а|на|по|до|из|от|за|не|о|об|п\.|№)\s+(?=\S)/gi, '$1$2' + NB).replace(/ (—|→) /g, NB + '$1 ');

DOCS.forEach((d, i) => {
  const b = document.createElement('button');
  b.className = 'tab'; b.type = 'button'; b.id = 'tab' + i; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.tabIndex = -1;
  b.innerHTML = '<b>' + esc(nb(d.tab)) + '</b><small>' + esc(d.dept) + '</small>';
  b.addEventListener('click', () => go(i));
  el.tabs.appendChild(b);
});
el.tabs.addEventListener('keydown', e => {
  const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!k) return;
  e.preventDefault(); const n = (active + k + N) % N; go(n); el.tabs.children[n].focus();
});
el.again.addEventListener('click', () => go(active, true)); el.again2.addEventListener('click', () => go(active, true));
document.addEventListener('click', e => { const a = e.target.closest('[data-lead]'); if (!a) return; e.preventDefault(); $('#lead').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); setTimeout(() => $('#inn').focus({ preventScroll: true }), reduce ? 0 : 700); });

function fillDoc(i) {
  const d = DOCS[i];
  [...el.tabs.children].forEach((b, k) => { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
  el.humWho.textContent = d.role;
  last.ho = null;
  el.checks.innerHTML = d.checks.map(c => '<li class="' + (c.err ? 'err' : '') + '"><span>' + esc(nb(c.n)) + '</span><b>' + esc(nb(c.s)) + '</b></li>').join('');
  el.resT.textContent = el.finT.textContent = nb(d.res.t); el.resCap.textContent = el.finCap.textContent = nb(d.res.cap); el.fin.classList.toggle('good', !!d.res.good);
  el.resBig.textContent = el.finBig.textContent = nb(d.res.big);
  el.sumT.textContent = 'Деперсонализация' + NB + String(DEP).replace('.', ',') + NB + 'с · ' + (d.res.good ? 'заказ' : 'сверка') + NB + String(d.time).replace('.', ',') + NB + 'с';
  el.res.classList.toggle('good', !!d.res.good); el.leader.classList.toggle('good', !!d.res.good);
  last = {};
  /* the chosen tab is seen whole in its strip */
  if (el.tabs.scrollWidth > el.tabs.clientWidth + 2) { const b = el.tabs.children[i], left = b.offsetLeft - el.tabs.offsetLeft - (el.tabs.clientWidth - b.offsetWidth) / 2; el.tabs.scrollTo({ left: Math.max(0, left), behavior: reduce || STATIC ? 'auto' : 'smooth' }); }
}
const mmss = s => { s = Math.floor(s + 1e-6); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
let last = {};
function put(key, node, val) { if (last[key] !== val) { last[key] = val; node.textContent = val; } }
function cls(key, node, name, on) { const k = key + name; if (last[k] !== on) { last[k] = on; node.classList.toggle(name, on); } }

function humState() {
  const d = DOCS[active], total = d.min * 60;
  let sec, idx, u;
  if (S.hum < 2) { sec = S.humT; idx = 0; u = S.humT; }
  else if (S.hum === 2) { sec = ffFrom + (total - ffFrom) * S.humFF; idx = Math.min(d.hum.length - 1, Math.floor(S.humFF * d.hum.length)); u = S.humFF; }
  else { sec = total; idx = -1; u = 1; }
  return { sec, idx, u, total };
}

function applyDom() {
  const d = DOCS[active], h = humState();
  put('hc', el.humClock, mmss(h.sec));
  put('hs', el.humSt, S.hum === 0 ? '' : h.idx < 0 ? d.humDone : d.hum[h.idx]);
  cls('ff', el.human, 'ff', S.hum === 2);
  put('ho', el.humOf, 'из' + NB + d.min + NB + 'минут');
  if (last.fft !== (S.hum === 2)) { last.fft = S.hum === 2; el.humSt.title = S.hum === 2 ? TERMS.fast : ''; }
  const f = Math.max(0, Math.min(1, h.sec / h.total)).toFixed(4);
  if (last.hb !== f) { last.hb = f; el.humBar.style.transform = 'scaleX(' + f + ')'; }
  put('rc', el.robClock, S.robT.toFixed(1).replace('.', ',') + NB + 'с');
  put('rs', el.robSt, S.rob === 0 ? TERMS.wait : S.rob === 1 ? d.work : d.done);
  [...el.checks.children].forEach((li, k) => cls('c' + k, li, 'on', k < S.rows));
  cls('res', el.res, 'on', !!S.res);
  /* one line under the object: the stage while it runs; when it is done — the finding (phone) or the times of the stages */
  put('stg', el.stgT, S.step === 1 ? TERMS.in : S.step === 2 ? TERMS.dep : d.res.good ? TERMS.order : TERMS.chk);
  const under = S.step === 0 ? '' : S.step < 4 ? 'stg' : !S.res ? '' : narrow() ? 'fin' : S.hum === 3 || STATIC ? 'sum' : '';
  if (last.under !== under) { last.under = under; el.slot.dataset.under = under; }
  cls('done', el.rcol, 'done', S.hum === 3 || (STATIC && S.step === 4));
  if (!gl) { el.fallback.dataset.masked = S.scanDone ? '1' : '0'; el.fallback.dataset.found = S.find > 0.5 ? '1' : '0'; }
}

/* ---------------------------------------------------------------- WebGL */
let gl = null;
try { if (q.get('nogl') !== '1') gl = initGL(); } catch (e) { console.warn('[HyperPartner demo] WebGL is not available, the still sheet is shown instead:', e); gl = null; }
if (!gl) { document.documentElement.classList.add('no-gl'); }

function initGL() {
  const test = document.createElement('canvas').getContext('webgl2'); if (!test) throw new Error('no webgl2');
  const renderer = new THREE.WebGLRenderer({ canvas: el.canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  const U = {            /* shared uniforms */
    uTime: { value: 0 }, uActive: { value: active }, uApo: { value: RING }, uReveal: { value: 0 }, uScan: { value: -1 }, uScanMax: { value: -1 },
    uFind: { value: 0 }, uFindKey: { value: -1 }, uFindCol: { value: new THREE.Vector3(...CLAY) }, uFindPos: { value: new THREE.Vector2() }, uFindSize: { value: new THREE.Vector2(0.1, 0.03) },
    uReg: { value: new Float32Array(8) }, uHum: { value: new THREE.Vector2(9, 9) }, uHumOn: { value: 0 }, uPtr: { value: new THREE.Vector2(9, 9) }, uPtrOn: { value: 0 },
    uDim: { value: 0.42 }, uIntro: { value: 0 }, uCam: { value: new THREE.Vector3() }, uFloor: { value: FLOOR }, uWork: { value: 0 }, uAng: { value: 0 },
    uPx: { value: 1000 }, uSpin: { value: 0 }, uFrost: { value: 0 }
  };
  const HEAD = 'const float SW=' + SW.toFixed(4) + ';const float SH=' + SH.toFixed(4) + ';const float STEP=' + STEP.toFixed(8) + ';\n';
  const mk = (o, refl) => new THREE.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide }, o, { uniforms: Object.assign({}, U, { uRefl: { value: refl ? 1 : 0 } }, o.uniforms || {}), vertexShader: HEAD + o.vertexShader, fragmentShader: HEAD + o.fragmentShader }));
  const REFL = 'if (uRefl > 0.5) { float dd = uFloor - vWy; a *= 0.22 * pow(clamp(1.0 - dd / 0.20, 0.0, 1.0), 1.5); }\n';

  /* --- background: the room the column stands in --- */
  const bgU = { uC: { value: new THREE.Vector2(0.5, 0.5) }, uAsp: { value: 1 }, uTime: U.uTime, uGlow: { value: 1 }, uK: { value: 1 } };
  const bg = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: bgU,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy*0.5+0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      varying vec2 vUv; uniform vec2 uC; uniform float uAsp, uTime, uGlow, uK;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec2 d = (vUv - uC); d.x *= uAsp; d /= uK;
        float r2 = dot(d,d);
        vec3 bottom = vec3(0.00182, 0.00518, 0.00402);                       /* #06100D, the colour of the page below */
        vec3 col = mix(bottom, vec3(0.0052, 0.0185, 0.0150), smoothstep(-0.55, 0.5, d.y));
        col += vec3(0.010, 0.062, 0.047) * exp(-r2/0.085) * uGlow;           /* the core lights the room */
        vec2 dl = d - vec2(-0.62, -0.06), dr = d - vec2(0.64, 0.02);
        col += vec3(0.016, 0.008, 0.004) * exp(-dot(dl,dl)/0.16);            /* warm side: the person */
        col += vec3(0.004, 0.036, 0.028) * exp(-dot(dr,dr)/0.18);            /* mint side: the digital employee */
        float beam = exp(-pow((d.x*0.78 + d.y*0.62 - 0.52)/0.15, 2.0)) * smoothstep(-0.7, 0.4, d.y);
        col += vec3(0.004, 0.026, 0.020) * beam;
        float beam2 = exp(-pow((-d.x*0.80 + d.y*0.60 - 0.60)/0.13, 2.0)) * smoothstep(-0.7, 0.4, d.y);
        col += vec3(0.007, 0.004, 0.002) * beam2;
        col *= 1.0 - 0.45*smoothstep(0.35, 1.25, length(d*vec2(0.8,1.0)));
        col = mix(bottom, col, smoothstep(0.0, 0.14, vUv.y));
        col += (hash(gl_FragCoord.xy + fract(uTime)*91.7) - 0.5) * 0.0022;
        gl_FragColor = vec4(max(col, 0.0), 1.0);
      }`
  }));
  bg.frustumCulled = false; bg.renderOrder = -20; scene.add(bg);

  const rig = new THREE.Group(), mirror = new THREE.Group();
  scene.add(mirror, rig);
  mirror.scale.y = -1; mirror.position.y = FLOOR * 2;

  /* --- the floor: a pool of light under the column, the outline of the pentagon where it stands --- */
  const floorU = { uYaw: { value: 0 }, uApo: U.uApo, uWork: U.uWork, uIntro: U.uIntro };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: floorU,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      varying vec2 vP; uniform float uYaw, uApo, uWork, uIntro;
      void main(){
        float r = length(vP);
        vec3 mint = vec3(0.10, 0.60, 0.46);
        float pool = exp(-r*r/0.42)*0.20 + exp(-r*r/2.0)*0.05;
        vec3 col = mint*pool*(0.85 + 0.35*uWork);
        col += vec3(0.20, 0.10, 0.05)*exp(-dot(vP - vec2(-1.1, 0.3), vP - vec2(-1.1, 0.3))/0.7)*0.08;
        gl_FragColor = vec4(col*uIntro, 1.0);
      }`
  }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.renderOrder = -5; scene.add(floor);

  /* --- five sheets of edge-lit glass --- */
  const panelV = `varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying float vWy;
    void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vWy = w.y; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`;
  const panelF = `varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying float vWy;
    uniform float uAct, uRefl, uFloor, uFrost, uIntro, uTime, uScan; uniform vec3 uCam;
    void main(){
      vec3 V = normalize(uCam - vW), Nn = normalize(vN); float nv = dot(Nn, V); float facing = step(0.0, nv); Nn *= (nv < 0.0 ? -1.0 : 1.0); nv = abs(nv);
      vec2 p = (vUv - 0.5)*vec2(SW, SH), hb = vec2(SW, SH)*0.5; float rr = 0.024;
      vec2 qd = abs(p) - hb + rr; float d = length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0) - rr; float aa = fwidth(d) + 1e-5;
      float inside = 1.0 - smoothstep(-aa, aa, d), e = -d;
      float hair = 1.0 - smoothstep(0.0010, 0.0010 + aa*1.4, abs(e - 0.0014));       /* the lit edge */
      float inner = 1.0 - smoothstep(0.0005, 0.0005 + aa*1.4, abs(e - 0.0125));      /* the second edge: the slab has thickness */
      float glow = exp(-e/0.040);
      float fres = pow(1.0 - nv, 3.0);
      vec3 mint = vec3(0.26, 0.92, 0.72), warm = vec3(1.0, 0.66, 0.44);
      vec3 rim = mix(warm, mint, smoothstep(-0.45, 0.35, vW.x));
      vec3 R = reflect(-V, Nn);
      float s1 = pow(max(dot(R, normalize(vec3(0.80, 0.30, 0.52))), 0.0), 14.0);
      float s2 = pow(max(dot(R, normalize(vec3(-0.84, 0.22, 0.50))), 0.0), 16.0);
      float band = exp(-pow((vUv.x*0.9 + vUv.y*0.55 - 0.55 - Nn.x*1.6)/0.11, 2.0));  /* a soft streak that moves when the sheet turns */
      vec3 col = mix(vec3(0.006, 0.022, 0.018), vec3(0.013, 0.046, 0.037), vUv.y)*(0.75 + 0.55*uAct);
      col += rim*fres*0.20 + mint*s1*0.30 + warm*s2*0.20 + vec3(0.55, 0.9, 0.8)*band*(0.020 + 0.016*uAct);
      vec3 edge = mix(vec3(0.30, 0.80, 0.66), vec3(0.62, 1.0, 0.88), uAct);
      col += edge*(hair*(0.55 + 0.65*uAct) + inner*(0.07 + 0.10*uAct) + glow*(0.045 + 0.075*uAct));
      float sv = 1.0 - vUv.y, sd = sv - uScan;                                        /* the line and the light it leaves behind */
      float sline = exp(-pow(sd/0.0035, 2.0)) + 0.35*exp(-pow(sd/0.014, 2.0));
      float strail = step(sd, 0.0)*exp(sd/0.10)*0.5;
      col += vec3(0.50, 1.0, 0.86)*uAct*step(-0.5, uScan)*(sline*1.5 + strail*0.10) + vec3(0.02, 0.085, 0.068)*uFrost*uAct;
      float a = mix(0.15, 0.92, uAct)*mix(0.72, 1.0, facing) + fres*0.16 + hair*0.8 + glow*0.18;
      a = clamp(a, 0.0, 1.0)*inside*uIntro;
      ${REFL}
      gl_FragColor = vec4(col, a);
    }`;
  const panels = [], pgeo = new THREE.PlaneGeometry(SW, SH);
  for (let i = 0; i < N; i++) {
    const act = { value: 0 };
    const make = refl => { const m = new THREE.Mesh(pgeo, mk({ vertexShader: panelV, fragmentShader: panelF, uniforms: { uAct: act } }, refl)); m.rotation.y = i * STEP; m.position.set(Math.sin(i * STEP) * RING, 0, Math.cos(i * STEP) * RING); return m; };
    const m = make(false), r = make(true); rig.add(m); mirror.add(r); panels.push({ m, r, act });
  }

  /* --- the marks of the five documents: one instanced draw --- */
  let nT = 0; sheets.forEach(s => nT += s.tiles.length);
  const off = new Float32Array(nT * 3), size = new Float32Array(nT * 2), info = new Float32Array(nT * 4), pii = new Float32Array(nT);
  let ti = 0;
  sheets.forEach((s, f) => s.tiles.forEach(t => { off.set([t.x, t.y, f], ti * 3); size.set([t.w, t.h], ti * 2); info.set([t.key, t.kind, t.rnd, t.v], ti * 4); pii[ti] = t.pii ? 1 : 0; ti++; }));
  const quad = new THREE.PlaneGeometry(1, 1), tgeo = new THREE.InstancedBufferGeometry();
  tgeo.index = quad.index; tgeo.setAttribute('position', quad.attributes.position); tgeo.setAttribute('uv', quad.attributes.uv);
  tgeo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3)); tgeo.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 2));
  tgeo.setAttribute('aInfo', new THREE.InstancedBufferAttribute(info, 4)); tgeo.setAttribute('aPii', new THREE.InstancedBufferAttribute(pii, 1));
  tgeo.instanceCount = nT;
  const tileV = `attribute vec3 aOff; attribute vec2 aSize; attribute vec4 aInfo; attribute float aPii;
    uniform float uTime, uActive, uApo, uReveal, uScan, uScanMax, uFind, uFindKey, uHumOn, uPtrOn, uDim, uIntro, uSpin;
    uniform float uReg[8]; uniform vec2 uHum, uPtr; uniform vec3 uFindCol, uCam;
    varying vec3 vCol; varying float vA; varying float vWy;
    void main(){
      float face = aOff.z, ang = face*STEP, c = cos(ang), s = sin(ang);
      float act = 1.0 - step(0.5, abs(face - uActive));
      float key = aInfo.x, kind = aInfo.y, rnd = aInfo.z, v = aInfo.w;
      float isFind = act*(1.0 - step(0.5, abs(key - uFindKey)))*step(0.5, key);
      float lift = 0.004 + isFind*uFind*0.008;
      vec3 p = vec3(aOff.x + position.x*aSize.x - uSpin*0.012*(rnd - 0.3), aOff.y + position.y*aSize.y, uApo + lift);
      vec3 pl = vec3(p.x*c + p.z*s, p.y, -p.x*s + p.z*c);
      vec4 w = modelMatrix*vec4(pl, 1.0);
      vec3 nW = normalize(mat3(modelMatrix)*vec3(s, 0.0, c));
      float facing = dot(nW, normalize(uCam - w.xyz));
      float b = kind < 0.5 ? 0.74 : kind < 1.5 ? 1.02 : kind < 2.5 ? 0.44 : 0.30;
      float shimmer = 1.0 + 0.07*sin(uTime*1.3 + rnd*40.0);
      float front = uReveal*1.10 - 0.04;
      float rv = smoothstep(v - 0.05, v + 0.01, front);
      float live = mix(uDim, mix(uDim, 1.0, rv), act);
      float flash = act*exp(-pow((v - front)/0.03, 2.0))*step(0.001, uReveal)*(1.0 - step(0.995, uReveal));
      float scan = act*exp(-pow((v - uScan)/0.020, 2.0));
      vec3 col = vec3(0.78, 0.96, 0.90);
      float B = b*live*shimmer + flash*1.3 + scan*2.0;
      int ki = int(key + 0.5); float reg = 0.0;
      for (int i = 1; i < 8; i++) { if (i == ki) reg = uReg[i]; }
      reg *= act;
      col = mix(col, vec3(0.30, 1.0, 0.78), clamp(reg, 0.0, 1.0)); B += reg*1.3;
      col = mix(col, uFindCol, isFind*uFind); B += isFind*uFind*(0.75 + 0.18*sin(uTime*3.2));
      vec2 hd = aOff.xy - uHum; float hum = act*uHumOn*exp(-dot(hd, hd)/0.0011)*step(kind, 2.5);
      col = mix(col, vec3(1.0, 0.80, 0.60), clamp(hum, 0.0, 1.0)*0.9); B += hum*0.55;
      vec2 pd = aOff.xy - uPtr; B += act*uPtrOn*exp(-dot(pd, pd)/0.006)*0.55*step(kind, 2.5);
      float a = 1.0 - act*aPii*step(v, uScanMax - 0.012);
      a *= mix(0.11, 1.0, smoothstep(-0.02, 0.22, facing));
      a *= uIntro*(1.0 - 0.5*clamp(abs(uSpin)*0.25, 0.0, 1.0)*(1.0 - act));
      vCol = col*B; vA = a; vWy = w.y;
      gl_Position = projectionMatrix*viewMatrix*w;
    }`;
  const tileF = `varying vec3 vCol; varying float vA; varying float vWy; uniform float uRefl, uFloor;
    void main(){ float a = vA; ${REFL} if (a < 0.004) discard; gl_FragColor = vec4(vCol, a); }`;
  const tiles = new THREE.Mesh(tgeo, mk({ vertexShader: tileV, fragmentShader: tileF }, false)), tilesR = new THREE.Mesh(tgeo, mk({ vertexShader: tileV, fragmentShader: tileF }, true));
  tiles.frustumCulled = tilesR.frustumCulled = false; tiles.renderOrder = 6; tilesR.renderOrder = -3; rig.add(tiles); mirror.add(tilesR);

  /* --- masks over the data of people --- */
  let nM = 0; sheets.forEach(s => nM += s.masks.length);
  const mo = new Float32Array(nM * 3), ms = new Float32Array(nM * 2), mv = new Float32Array(nM); let mi = 0;
  sheets.forEach((s, f) => s.masks.forEach(m => { mo.set([m.x, m.y, f], mi * 3); ms.set([m.w, m.h], mi * 2); mv[mi] = m.v; mi++; }));
  const mgeo = new THREE.InstancedBufferGeometry();
  mgeo.index = quad.index; mgeo.setAttribute('position', quad.attributes.position); mgeo.setAttribute('uv', quad.attributes.uv);
  mgeo.setAttribute('aOff', new THREE.InstancedBufferAttribute(mo, 3)); mgeo.setAttribute('aSize', new THREE.InstancedBufferAttribute(ms, 2)); mgeo.setAttribute('aV', new THREE.InstancedBufferAttribute(mv, 1));
  mgeo.instanceCount = nM;
  const masks = new THREE.Mesh(mgeo, mk({
    vertexShader: `attribute vec3 aOff; attribute vec2 aSize; attribute float aV; uniform float uActive, uApo, uScanMax, uIntro; varying vec2 vUv; varying vec2 vSize; varying float vOn;
      void main(){ float ang = aOff.z*STEP, c = cos(ang), s = sin(ang); float act = 1.0 - step(0.5, abs(aOff.z - uActive));
        float on = act*step(aV, uScanMax - 0.012)*uIntro; vOn = on; vUv = uv; vSize = aSize;
        float grow = mix(0.6, 1.0, clamp((uScanMax - 0.012 - aV)/0.05, 0.0, 1.0));
        vec3 p = vec3(aOff.x + position.x*aSize.x*grow, aOff.y + position.y*aSize.y, uApo + 0.007);
        vec3 pl = vec3(p.x*c + p.z*s, p.y, -p.x*s + p.z*c);
        gl_Position = on > 0.5 ? projectionMatrix*viewMatrix*modelMatrix*vec4(pl, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying vec2 vSize; varying float vOn;
      void main(){ vec2 p = (vUv - 0.5)*vSize, hb = vSize*0.5; float r = min(hb.y, 0.005);
        vec2 qd = abs(p) - hb + r; float d = length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0) - r; float aa = fwidth(d) + 1e-5;
        float fill = 1.0 - smoothstep(-aa, aa, d);
        float border = 1.0 - smoothstep(0.0, aa*1.4, abs(d + 0.0016) - 0.0005);
        float hatch = smoothstep(0.35, 0.5, abs(fract((p.x + p.y)/0.0105) - 0.5));
        vec3 col = vec3(0.0015, 0.004, 0.003) + vec3(0.10, 0.17, 0.15)*hatch + vec3(0.62, 0.92, 0.82)*border;
        float sc = hb.y*0.56; vec2 g = p/sc;                                       /* a small lock: a body and a shackle */
        float body = max(abs(g.x) - 0.52, abs(g.y + 0.30) - 0.40);
        float sh = max(abs(length(vec2(g.x, max(g.y - 0.10, 0.0)*1.0)) - 0.34) - 0.085, 0.10 - g.y);
        float lock = min(body, sh); float la = 1.0 - smoothstep(-0.06, 0.06, lock);
        col = mix(col, vec3(0.80, 1.0, 0.93), la);
        gl_FragColor = vec4(col, fill*0.97*vOn); }`
  }, false));
  masks.frustumCulled = false; masks.renderOrder = 7; rig.add(masks);

  /* --- the attention of the robot (a frame) and of the person (a caret) live on the active sheet --- */
  const face = new THREE.Group(); rig.add(face);
  const frU = { uSize: { value: new THREE.Vector2(0.2, 0.05) }, uA: { value: 0 }, uMix: { value: 0 }, uFindCol: U.uFindCol, uTime: U.uTime };
  const attn = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, uniforms: frU,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform vec2 uSize; uniform float uA, uMix, uTime; uniform vec3 uFindCol;
      void main(){ vec2 p = (vUv - 0.5)*uSize, hb = uSize*0.5 - 0.004; float r = 0.007;
        vec2 qd = abs(p) - hb + r; float d = length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0) - r; float aa = fwidth(d) + 1e-5;
        float line = 1.0 - smoothstep(0.0011, 0.0011 + aa*1.3, abs(d));
        float fill = (1.0 - smoothstep(-aa, aa, d))*0.07;
        float halo = exp(-abs(d)/0.006)*0.25;
        vec3 col = mix(vec3(0.30, 1.0, 0.78)*1.7, uFindCol*1.5, uMix);
        gl_FragColor = vec4(col, (line + fill + halo*0.6)*uA); }`
  }));
  attn.renderOrder = 8; attn.position.z = RING + 0.009; face.add(attn);
  const caret = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.15, 0.85), transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  caret.scale.set(0.0045, CH * 1.05, 1); caret.renderOrder = 9; caret.position.z = RING + 0.010; face.add(caret);

  const halo = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uWork: U.uWork, uIntro: U.uIntro, uFind: U.uFind },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uWork, uIntro, uFind; void main(){ vec2 p = vUv - 0.5; float g = exp(-(p.x*p.x/0.030 + p.y*p.y/0.16)); gl_FragColor = vec4(vec3(0.05, 0.30, 0.23)*g*(0.34 + 0.30*uWork*(1.0 - 0.6*uFind))*uIntro, 1.0); }'
  }));
  halo.scale.set(SW * 1.15, SH * 1.1, 1); halo.position.z = RING * 0.5; halo.renderOrder = 5; face.add(halo);

  /* --- the core: the digital employee. Part of it are workers that go out onto the sheet --- */
  const nCore = tier === 'high' ? 14000 : tier === 'mid' ? 6000 : 3000, nWork = tier === 'high' ? 3600 : tier === 'mid' ? 1800 : 1000;
  const rnd = (() => { let a = 7; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
  const coreV = `attribute vec4 aP; attribute float aQ; attribute vec2 aT0, aT1, aT2, aT3, aT4;
    uniform float uTime, uWork, uFind, uApo, uAng, uPx, uWorker, uIntro, uSpin, uActive; uniform vec2 uFindPos, uFindSize; uniform vec3 uFindCol;
    varying vec3 vCol; varying float vA;
    void main(){
      float r = position.x, th = position.y, y0 = position.z, sp = aP.x, rnd = aP.y, t = uTime;
      float span = SH*1.22, yy = mod(y0 + t*sp*0.030, span) - SH*0.52;              /* slowly up, from the floor to above the sheets */
      float top = smoothstep(SH*0.30, SH*0.70, yy);
      float ang = th + t*sp*(0.16 + 0.085/(0.12 + r)) + yy*1.3;
      float rr = r*(1.0 + 0.10*sin(t*0.6 + rnd*6.283))*mix(1.0, 0.22, top);
      vec3 p = vec3(cos(ang)*rr, yy, sin(ang)*rr);
      float w = 0.0, onF = 0.0, sz = mix(0.0016, 0.0040, pow(fract(rnd*7.77), 2.0));
      vec3 col = mix(vec3(0.16, 0.86, 0.62), vec3(0.80, 1.0, 0.94), smoothstep(0.30, 0.02, r))*0.95;
      float a = 0.55*(1.0 - smoothstep(SH*0.50, SH*0.70, yy))*smoothstep(-SH*0.52, -SH*0.44, yy);
      if (uWorker > 0.5) {
        vec2 tg = uActive < 0.5 ? aT0 : uActive < 1.5 ? aT1 : uActive < 2.5 ? aT2 : uActive < 3.5 ? aT3 : aT4; float v = 0.5 - tg.y/SH;
        w = clamp(uWork*1.6 - v*0.6, 0.0, 1.0); w = w*w*(3.0 - 2.0*w);
        tg += vec2(0.006*sin(t*2.6 + rnd*30.0), 0.0025*sin(t*3.3 + rnd*11.0));
        float finder = step(aQ, 0.07);
        vec2 ft = uFindPos + (vec2(fract(rnd*13.7), fract(rnd*7.3)) - 0.5)*uFindSize*1.12;
        tg = mix(tg, ft, uFind*finder);
        w *= mix(1.0 - uFind, 1.0, finder);
        float c = cos(uAng), s = sin(uAng);
        vec3 tl = vec3(tg.x, tg.y, uApo + 0.014 + 0.006*sin(t*3.0 + rnd*50.0));
        vec3 cl = vec3(tg.x*0.55, SH*0.5 + 0.05 + 0.04*rnd, uApo*0.86);             /* over the top edge of the sheet */
        vec3 tw = vec3(tl.x*c + tl.z*s, tl.y, -tl.x*s + tl.z*c), cw = vec3(cl.x*c + cl.z*s, cl.y, -cl.x*s + cl.z*c);
        p = mix(mix(p, cw, w), mix(cw, tw, w), w);
        onF = uFind*finder;
        col = mix(col, vec3(0.34, 1.0, 0.80)*1.25, w);
        col = mix(col, uFindCol*1.15, onF);
        a = smoothstep(0.03, 0.30, w)*0.90*mix(1.0, 0.55, onF);                      /* at home a worker is one of the core: not drawn twice */
      }
      vec4 mv = modelViewMatrix*vec4(p, 1.0);
      gl_PointSize = max(1.0, uPx*sz*2.0/-mv.z);
      vCol = col; vA = a*uIntro;
      gl_Position = projectionMatrix*mv;
    }`;
  const coreF = 'varying vec3 vCol; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.38, d)*vA; gl_FragColor = vec4(vCol, a); }';
  const cloud = (n, worker) => {
    const pos = new Float32Array(n * 3), aP = new Float32Array(n * 4), aQ = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const r = 0.02 + Math.pow(rnd(), 1.5) * 0.36, y = rnd() * SH * 1.22;
      pos.set([r, rnd() * 6.2832, y], i * 3);
      aP.set([0.5 + rnd(), rnd(), (rnd() - 0.5) * SW * 0.90, Math.round(((rnd() - 0.5) * SH * 0.90) / (CH * 1.2)) * CH * 1.2], i * 4);
      aQ[i] = rnd();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aP', new THREE.BufferAttribute(aP, 4)); g.setAttribute('aQ', new THREE.BufferAttribute(aQ, 1));
    sheets.forEach((s, f) => {
      const ink = s.tiles.filter(q => q.kind < 3 && !q.pii), a = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { const q = ink[(i * 7 + Math.floor(rnd() * 3)) % ink.length]; a[i * 2] = q.x + (rnd() - 0.5) * q.w; a[i * 2 + 1] = q.y + (rnd() - 0.5) * q.h * 0.6; }
      g.setAttribute('aT' + f, new THREE.BufferAttribute(a, 2));
    });
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: Object.assign({}, U, { uWorker: { value: worker ? 1 : 0 } }), vertexShader: HEAD + coreV, fragmentShader: coreF }));
    m.frustumCulled = false; return m;
  };
  const core = cloud(nCore, false), workers = cloud(nWork, true);
  core.renderOrder = 2; workers.renderOrder = 10; rig.add(core, workers);

  /* --- dust of the room --- */
  const nD = tier === 'high' ? 260 : 120, dp = new Float32Array(nD * 3), dr = new Float32Array(nD);
  for (let i = 0; i < nD; i++) { dp.set([(rnd() - 0.5) * 7, (rnd() - 0.5) * 3.2, (rnd() - 0.5) * 3 - 0.4], i * 3); dr[i] = rnd(); }
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dgeo.setAttribute('aR', new THREE.BufferAttribute(dr, 1));
  const dust = new THREE.Points(dgeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uPx: U.uPx, uIntro: U.uIntro },
    vertexShader: 'attribute float aR; uniform float uTime, uPx; varying float vA; void main(){ vec3 p = position; p.y = mod(p.y + uTime*0.012*(0.4 + aR) + 1.6, 3.2) - 1.6; p.x += 0.05*sin(uTime*0.2 + aR*40.0); vec4 mv = modelViewMatrix*vec4(p, 1.0); gl_PointSize = max(1.0, uPx*0.006*(0.5 + aR)/-mv.z); vA = 0.10 + 0.22*aR*aR; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'varying float vA; uniform float uIntro; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.45, 0.85, 0.74), smoothstep(0.5, 0.15, d)*vA*uIntro); }'
  }));
  dust.frustumCulled = false; dust.renderOrder = -8; scene.add(dust);

  /* --- post: bloom makes the engraving and the core glow --- */
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: tier === 'high' ? 4 : 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.46, 0.60, 0.80);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  /* --- layout: the canvas is the whole hero, the column stands in the middle of the slot --- */
  const geo = { w: 1, h: 1, cx: 0, cy: 0, px: 300, dist: 8 };
  function layout() {
    const hr = el.hero.getBoundingClientRect(), sr = el.slot.getBoundingClientRect();
    const w = Math.max(2, Math.round(hr.width)), h = Math.max(2, Math.round(hr.height));
    const dpr = Math.min(window.devicePixelRatio || 1, tier === 'high' ? 2 : 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h);
    const mobile = narrow();
    geo.w = w; geo.h = h; geo.cx = sr.left - hr.left + sr.width / 2; geo.cy = sr.top - hr.top + sr.height * (mobile ? 0.385 : 0.47);
    geo.px = Math.max(180, Math.min(sr.height * (mobile ? 0.60 : 0.665), sr.width * (mobile ? 0.74 : 0.96), 600));   /* the height of a sheet on the screen */
    const visH = h * SH / geo.px; geo.dist = visH / (2 * Math.tan(FOV * Math.PI / 360));
    camera.aspect = w / h; camera.position.set(0, Math.sin(ELEV) * geo.dist, Math.cos(ELEV) * geo.dist); camera.lookAt(0, 0, 0);
    camera.setViewOffset(w, h, w / 2 - geo.cx, h / 2 - geo.cy, w, h); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    U.uCam.value.copy(camera.position); U.uPx.value = h * dpr / (2 * Math.tan(FOV * Math.PI / 360));
    bgU.uC.value.set(geo.cx / w, 1 - geo.cy / h); bgU.uAsp.value = w / h; bgU.uK.value = Math.max(0.55, Math.min(1.25, geo.px / h * 1.55));
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), v3 = new THREE.Vector3(), nrm = new THREE.Vector3(), hitP = new THREE.Vector3();
  let ptr = null;
  function pointerOnSheet() {
    if (!ptr) { U.uPtrOn.value += (0 - U.uPtrOn.value) * 0.15; return; }
    ndc.set(ptr.x / geo.w * 2 - 1, -(ptr.y / geo.h * 2 - 1)); ray.setFromCamera(ndc, camera);
    face.updateWorldMatrix(true, false);
    nrm.set(0, 0, 1).transformDirection(face.matrixWorld); v3.set(0, 0, RING).applyMatrix4(face.matrixWorld); plane.setFromNormalAndCoplanarPoint(nrm, v3);
    const hit = ray.ray.intersectPlane(plane, hitP);
    if (hit) { face.worldToLocal(hitP); const inside = Math.abs(hitP.x) < SW / 2 && Math.abs(hitP.y) < SH / 2; U.uPtr.value.set(hitP.x, hitP.y); U.uPtrOn.value += ((inside ? 1 : 0) - U.uPtrOn.value) * 0.15; }
    else U.uPtrOn.value += (0 - U.uPtrOn.value) * 0.15;
  }
  /* where a place of the active sheet is on the page (for the line from the finding to its card) */
  function project(x, y) {
    face.updateWorldMatrix(true, false); v3.set(x, y, RING + 0.01).applyMatrix4(face.matrixWorld).project(camera);
    return { x: (v3.x * 0.5 + 0.5) * geo.w, y: (-v3.y * 0.5 + 0.5) * geo.h };
  }

  let lastYaw = 0;
  function frame(dt) {
    const d = DOCS[active], sh = sheets[active];
    /* the column: its face, a slow sway, the pointer, a drag */
    view.px += (view.tx - view.px) * Math.min(1, dt * 4); view.py += (view.ty - view.py) * Math.min(1, dt * 4);
    const sway = reduce ? 0 : Math.sin(time * 0.33) * 0.045;
    const yaw = view.yaw + view.drag + YAW0 + sway + view.px * 0.16;
    rig.rotation.set(view.py * 0.035, yaw, 0); mirror.rotation.copy(rig.rotation);
    const sp = dt > 0 ? (yaw - lastYaw) / dt : 0; lastYaw = yaw; view.spin += (sp - view.spin) * Math.min(1, dt * 8);
    floorU.uYaw.value = yaw;
    face.rotation.y = active * STEP;
    /* sheets are drawn from the far one to the near one */
    panels.forEach((p, i) => { const z = Math.cos(i * STEP + yaw); p.m.renderOrder = z > 0.2 ? 4 : 0; p.r.renderOrder = -4; p.act.value += ((i === active ? 1 : 0) - p.act.value) * Math.min(1, dt * 5); if (reduce || STATIC) p.act.value = i === active ? 1 : 0; });
    /* uniforms from the state */
    U.uTime.value = time; U.uActive.value = active; U.uIntro.value = S.intro; U.uReveal.value = S.reveal; U.uScan.value = S.scan; U.uScanMax.value = S.scanDone ? 2 : S.scan;
    for (let i = 0; i < 8; i++) U.uReg.value[i] = S.reg[i];
    U.uFrost.value = S.frost; U.uWork.value = S.work; U.uAng.value = active * STEP; U.uSpin.value = Math.max(-4, Math.min(4, view.spin));
    const fk = d.checks[d.checks.length - 1].k[0], fb = sh.boxes[fk];
    U.uFindKey.value = sh.keys[fk]; U.uFind.value = S.find; U.uFindPos.value.set(fb.x, fb.y); U.uFindSize.value.set(fb.w, Math.max(fb.h, CH));
    U.uFindCol.value.set(...(d.res.good ? MINT : CLAY));
    /* the frame of attention */
    attn.position.x = S.frX; attn.position.y = S.frY; attn.scale.set(S.frW + 0.008, S.frH + 0.008, 1); frU.uSize.value.set(S.frW + 0.008, S.frH + 0.008); frU.uA.value = S.frA * S.intro; frU.uMix.value = S.frC;
    /* the person: a caret that reads in order */
    const h = humState(); let cx = 9, cy = 9;
    if (S.hum === 1) {
      /* he reads the places of his first step, a line in about three seconds, and goes back to the start: people re-read */
      const ks = d.humK[0], per = 3.1, k = Math.floor(h.u / per) % ks.length, uu = (h.u % per) / per, b = sh.boxes[ks[k]];
      const e = uu < 0.86 ? uu / 0.86 : 1;
      cx = b.x - b.w / 2 + b.w * (0.03 + 0.94 * e); cy = b.y + b.h / 2 - CH * 0.5;
    } else if (S.hum === 2) {
      /* his minutes run: the caret goes through the places of all his steps */
      const all = d.humK.flat(), f = Math.min(0.9999, h.u) * all.length, b = sh.boxes[all[Math.floor(f)]], uu = f % 1;
      cx = b.x - b.w / 2 + b.w * uu; cy = b.y + b.h / 2 - CH * 0.5 - Math.floor(uu * 2.999) * 0 ;
    }
    U.uHum.value.set(cx, cy); U.uHumOn.value = S.humOn; caret.position.x = cx + 0.012; caret.position.y = cy; caret.material.opacity = S.humOn * S.intro * (S.hum === 2 ? 0.5 : 0.95);
    bgU.uGlow.value = 0.85 + 0.35 * S.work;
    pointerOnSheet();
    composer.render();
    /* the line from the finding to its number */
    if (!narrow()) {
      const on = S.res > 0 && S.find > 0.6; cls('ld', el.leader, 'on', on);
      if (on || el.leader.classList.contains('on')) {
        const a = project(fb.x + fb.w / 2 + 0.03, fb.y), r = el.resBig.getBoundingClientRect(), hr = el.hero.getBoundingClientRect();
        const ex = r.left - hr.left - 16, ey = r.top - hr.top + r.height * 0.54, mx = Math.max(a.x + 24, ex - 46);
        el.leaderP.setAttribute('d', 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' L' + mx.toFixed(1) + ' ' + a.y.toFixed(1) + ' L' + mx.toFixed(1) + ' ' + ey.toFixed(1) + ' L' + ex.toFixed(1) + ' ' + ey.toFixed(1));
        el.leaderD.setAttribute('cx', ex.toFixed(1)); el.leaderD.setAttribute('cy', ey.toFixed(1));
      }
    }
  }

  /* the pointer tilts the column; a horizontal drag turns it to the next sheet */
  let dragging = null;
  el.hero.addEventListener('pointermove', e => {
    const hr = el.hero.getBoundingClientRect(); ptr = { x: e.clientX - hr.left, y: e.clientY - hr.top };
    if (e.pointerType === 'mouse' && !dragging) { view.tx = (ptr.x - geo.cx) / (geo.px * 1.2); view.ty = (ptr.y - geo.cy) / (geo.px * 1.2); view.tx = Math.max(-1, Math.min(1, view.tx)); view.ty = Math.max(-1, Math.min(1, view.ty)); }
    if (dragging) { view.drag = (e.clientX - dragging.x) / geo.px * 1.5; if (Math.abs(e.clientX - dragging.x) > 6) dragging.moved = true; }
  });
  el.hero.addEventListener('pointerleave', () => { ptr = null; view.tx = 0; view.ty = 0; });
  el.hit.addEventListener('pointerdown', e => { if (reduce) return; dragging = { x: e.clientX, x0: e.clientX, moved: false }; el.hit.classList.add('drag'); try { el.hit.setPointerCapture(e.pointerId); } catch (x) { } });
  const drop = () => {
    if (!dragging) return; el.hit.classList.remove('drag');
    const was = dragging; dragging = null;
    const turned = Math.round(-view.drag / STEP), keep = view.drag;
    view.yaw += keep; view.drag = 0;
    /* a click on a sheet that stands at the side brings it to the front */
    const hr = el.hero.getBoundingClientRect(), off = was.x0 - hr.left - geo.cx, half = geo.px * SW / SH * 0.56;
    if (!was.moved && Math.abs(off) > half && Math.abs(off) < half * 2.4) { go(((active + (off > 0 ? 1 : -1)) % N + N) % N); return; }
    if (was.moved && turned !== 0) go(((active + turned) % N + N) % N); else gsap.to(view, { yaw: -active * STEP + Math.round((view.yaw + active * STEP) / (Math.PI * 2)) * Math.PI * 2, duration: 0.7, ease: 'power3.out' });
  };
  el.hit.addEventListener('pointerup', drop); el.hit.addEventListener('pointercancel', drop);

  layout();
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layout, 60); });
  if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(layout, 60); }).observe(el.hero);
  return { frame, layout, renderer };
}

/* ---------------------------------------------------------------- the still sheet for a browser without WebGL */
function fallbackSheet(i) {
  const s = sheets[i], d = DOCS[i], fk = s.keys[d.checks[d.checks.length - 1].k[0]], X = x => ((x + SW / 2) * 1000).toFixed(1), Y = y => ((SH / 2 - y) * 1000).toFixed(1);
  let o = '<svg viewBox="0 0 ' + (SW * 1000) + ' ' + (SH * 1000) + '" xmlns="http://www.w3.org/2000/svg">';
  s.tiles.forEach(t => { o += '<rect class="' + (t.pii ? 'p ' : '') + (t.key === fk ? 'f' : '') + '" x="' + X(t.x - t.w / 2) + '" y="' + Y(t.y + t.h / 2) + '" width="' + (t.w * 1000).toFixed(1) + '" height="' + (t.h * 1000).toFixed(1) + '" fill="#CFEFE5" opacity="' + (t.kind === 3 ? 0.35 : t.kind === 2 ? 0.5 : 0.9) + '"/>'; });
  s.masks.forEach(m => { o += '<rect class="m" x="' + X(m.x - m.w / 2) + '" y="' + Y(m.y + m.h / 2) + '" width="' + (m.w * 1000).toFixed(1) + '" height="' + (m.h * 1000).toFixed(1) + '" rx="4" fill="#020806" stroke="#3E6A5E"/>'; });
  el.fallback.innerHTML = o + '</svg><style>.fallback .m{opacity:0}.fallback[data-masked="1"] .m{opacity:1}.fallback[data-masked="1"] .p{opacity:0}.fallback[data-found="1"] .f{fill:' + (d.res.good ? '#7BE8CD' : '#E58E60') + ';opacity:1}</style>';
}

/* ---------------------------------------------------------------- choosing a document */
function go(i, replay) {
  if (i === active && !replay && tl && started) return;
  if (tl) tl.kill(); tl = null;
  gsap.killTweensOf(view); gsap.killTweensOf(S); gsap.killTweensOf(S.reg);
  const intro = S.intro; resetS(); S.intro = intro;
  active = i; fillDoc(i); if (!gl) fallbackSheet(i);
  const target = -i * STEP + Math.round((view.yaw + i * STEP) / (Math.PI * 2)) * Math.PI * 2;
  const start = () => { tl = build(active); if (reduce || STATIC) { tl.seek(STATIC ? (q.get('state') || 'end') : 'end', false); tl.pause(); } else tl.play(0); };
  if (reduce || STATIC || !gl) { view.yaw = target; start(); }
  else { const far = Math.abs(target - view.yaw); gsap.to(view, { yaw: target, duration: far < 0.01 ? 0.01 : 0.95 + far * 0.18, ease: 'power3.inOut', onComplete: start }); }
}

/* ---------------------------------------------------------------- the clock of the page */
let started = false, visible = true, lastT = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
  if (!CAPTURE) { if (!reduce) time += dt; step(dt); requestAnimationFrame(tick); }
}
function step(dt) { if (!visible && !CAPTURE) return; applyDom(); if (gl) gl.frame(dt); }
if (window.IntersectionObserver) new IntersectionObserver(en => { visible = en[0].isIntersecting; }).observe(el.hero);

function boot() {
  fillDoc(active); if (!gl) fallbackSheet(active);
  view.yaw = -active * STEP;
  if (reduce || STATIC) { S.intro = 1; started = true; go(active, true); }
  else {
    gsap.to(S, { intro: 1, duration: 0.9, ease: 'power2.out', delay: 0.05 });
    gsap.delayedCall(0.4, () => { started = true; go(active, true); });
  }
  if (CAPTURE) {
    /* a record frame by frame: the time of the page and of GSAP is set from outside */
    gsap.ticker.remove(gsap.updateRoot);
    let prev = 0;
    window.__frame = sec => { const dt = Math.max(0, sec - prev); prev = sec; time = sec; gsap.updateRoot(sec); step(dt || 1 / 60); return true; };
    window.__ready = true;
  } else requestAnimationFrame(t => { lastT = t; tick(t); });
}
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot, boot);

/* ---------------------------------------------------------------- the request by INN (the form is the same as in v15) */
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
    /* the body of the customer's /submit (lead_form.py): urlencoded name, email, consent; company_extra is its trap for bots */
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
