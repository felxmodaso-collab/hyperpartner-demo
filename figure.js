/* v20 — the figure.

   One body that is five things in turn: a fanned pile of sheets, a cascade of cards, two piles side by side, the pages
   of a contract, a seal with ribbons (arch.js). It is made of six sheets of dark glass whose edges are lit from inside:
   the faces stay dark and calm, the thin sides glow mint. When a document changes the body makes half a turn and its
   six sheets flow into their new places and shapes at the same time; the face that comes round is the other one.

   The particles belong to the front sheet. On a change the marks of the old document lift off, pass before the turning
   body and settle straight into the places of the marks of the new document; then the data of people is closed, the
   check runs over the face, the anomaly moves and takes the one warm colour — and the edge of the front sheet warms too.

   Restraint: no bloom. Deep green, cream marks, mint for the work, clay for the finding. */
import * as THREE from 'three';
import { P, SHAPES, buildDocs } from './arch.js';

export const NS = SHAPES.length, REF = 2.05;
const PITCH = 0.30, YAW0 = -0.50, HOVER = 1.14;
/* which face of the body a document lives on: they alternate, so half a turn brings the next one */
export const side = i => (i % 2 ? -1 : 1);

/* The outline of a sheet as a closed ring of points, counter-clockwise, walked by parts with the same numbers of points
   for every sheet in every body: right edge, corner, top edge, corner, left edge, corner, bottom edge, corner. So in any
   flow an edge flows into an edge and a corner into a corner — every shape on the way is itself a clean rounded form.
   A disc gives its arc to the same parts. The ring is turned and moved to the place of the sheet. */
const NE = 16, NQ = 10, N = 4 * (NE + NQ);
/* an outline given by its corners: the flap of an envelope, a toothed rosette, a ribbon with a cut end */
function corners(s, a, b) {
  if (s.poly === 'rose') { const T = s.teeth || 14, V = []; for (let i = 0; i < 2 * T; i++) { const an = i * Math.PI / T, r = a * (i % 2 ? (s.inner || 0.88) : 1); V.push([Math.cos(an) * r, Math.sin(an) * r]); } return V; }
  if (s.poly === 'ribbon') return [[a, -b], [a, b], [-a, b], [-a, -b], [0, -b + a * 1.1]];
  return [[a, -b], [0, b], [-a, -b]];
}
function ring(s) {
  const a = s.w / 2, b = s.h / 2, pts = [], lerp = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  const arc = (cx, cy, r, a0, a1, u) => { const an = (a0 + (a1 - a0) * u) * Math.PI / 180; return [cx + Math.cos(an) * r, cy + Math.sin(an) * r]; };
  let run;
  if (s.poly) {   /* an outline given by its corners (the flap of an envelope): the same number of points, evenly along it, from the lower right corner */
    const V = corners(s, a, b), L = V.map((p, i) => { const q = V[(i + 1) % V.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), tot = L.reduce((x, y) => x + y, 0);
    for (let n = 0; n < N; n++) { let d = tot * n / N, i = 0; while (d > L[i]) { d -= L[i]; i++; } const p = V[i], q = V[(i + 1) % V.length], u = d / L[i]; pts.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); }
    run = [];
  } else if (s.disc) run = [-25, 25, 65, 115, 155, 205, 245, 295].map((a0, k) => u => arc(0, 0, a, a0, a0 + (k % 2 ? 40 : 50), u));
  else { const r = Math.min(s.r, a, b), x = a - r, y = b - r;
    run = [u => lerp([a, -y], [a, y], u), u => arc(x, y, r, 0, 90, u), u => lerp([x, b], [-x, b], u), u => arc(-x, y, r, 90, 180, u),
      u => lerp([-a, y], [-a, -y], u), u => arc(-x, -y, r, 180, 270, u), u => lerp([-x, -b], [x, -b], u), u => arc(x, -y, r, 270, 360, u)]; }
  run.forEach((f, k) => { const n = k % 2 ? NQ : NE; for (let q = 0; q < n; q++) pts.push(f(q / n)); });
  const c = Math.cos((s.rot || 0) * Math.PI / 180), n = Math.sin((s.rot || 0) * Math.PI / 180);
  return pts.map(q => [s.x + q[0] * c - q[1] * n, s.y + q[0] * n + q[1] * c]);
}

export function createFigure(canvas, tier) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight(0xdff5ee, 0x0b1815, 0.85));
  const key = new THREE.DirectionalLight(0xeafff6, 1.9); key.position.set(-2.4, 3.4, 3.0); scene.add(key);
  const fill = new THREE.DirectionalLight(0x8fe8d2, 0.9); fill.position.set(2.8, 0.6, 1.6); scene.add(fill);
  /* a quiet studio around the figure — light above, dusk below, one tall soft window: the lacquer of the faces catches it
     and the light moves over them when the body turns */
  { const w = 128, h = 64, d = new Uint16Array(w * h * 4), hf = THREE.DataUtils.toHalfFloat;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = y / (h - 1), u = x / (w - 1), sky = 0.03 + 0.36 * Math.pow(v, 1.6);
      const win = Math.exp(-Math.pow((u - 0.60) / 0.05, 2)) * Math.exp(-Math.pow((v - 0.62) / 0.18, 2)) * 2.6 + Math.exp(-Math.pow((u - 0.18) / 0.09, 2)) * Math.exp(-Math.pow((v - 0.55) / 0.25, 2)) * 0.7;
      const i = (y * w + x) * 4; d[i] = hf(sky * 0.42 + win * 0.84); d[i + 1] = hf(sky * 0.98 + win); d[i + 2] = hf(sky * 0.84 + win * 0.93); d[i + 3] = hf(1);
    }
    const tex = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.LinearSRGBColorSpace;
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(tex).texture; tex.dispose(); pm.dispose(); }

  const holder = new THREE.Group(), fig = new THREE.Group(); holder.add(fig); scene.add(holder);

  /* ---- the body: six sheets in one mesh. Every sheet is a ring of N points pushed to its thickness; the five bodies are
     five sets of places of the same points (morph targets), so the sheets flow from one body into another.
     The caps and the sides of a sheet have their own points: the sides are the lit edges. */
  const K = SHAPES[0].plates.length, PV = 4 * N + 2;
  const places = SHAPES.map((sh, si) => {
    const a = new Float32Array(K * PV * 3), g = side(si);
    /* A body that looks back is the same body turned by half a turn — but it is built, not turned: every sheet is laid
       out mirrored, with its ring walked the same way (the right edge stays the right edge) and its near side still the
       near side, and the sheets are numbered from the other end. So on the way from one body to the next no point has to
       cross the body: an edge flows into the edge on the same side, the order of the sheets in depth never changes, and
       the pile never collapses into a sheet or a line. */
    sh.plates.forEach((pl, j) => {
      const k = g < 0 ? K - 1 - j : j, s = g < 0 ? Object.assign({}, pl, { x: -pl.x, z: -pl.z, rot: -(pl.rot || 0), hx: pl.hx == null ? null : -pl.hx }) : pl;
      /* a sheet may be turned about an upright line (hx — its spine; by default its own middle): its far side goes back */
      const ry = (s.ry || 0) * Math.PI / 180, cr = Math.cos(ry), sr = Math.sin(ry), hx = s.hx == null ? s.x : s.hx;
      const pts = ring(s), zf = s.z + s.t / 2, zb = s.z - s.t / 2, o = k * PV, put = (n, x, y, z) => { const dx = x - hx, dz = z - s.z; a.set([hx + dx * cr + dz * sr, y, s.z - dx * sr + dz * cr], (o + n) * 3); };
      pts.forEach((q, n) => { put(n, q[0], q[1], zf); put(N + 1 + n, q[0], q[1], zb); put(2 * N + 2 + n, q[0], q[1], zf); put(3 * N + 2 + n, q[0], q[1], zb); });
      put(N, s.x, s.y, zf); put(2 * N + 1, s.x, s.y, zb);
    });
    return a;
  });
  const idx = [], aSide = new Float32Array(K * PV), aLayer = new Float32Array(K * PV);
  for (let k = 0; k < K; k++) {
    const o = k * PV;
    for (let n = 0; n < N; n++) { const m = (n + 1) % N, sf = o + 2 * N + 2, sb = o + 3 * N + 2;
      idx.push(o + N, o + n, o + m, o + 2 * N + 1, o + N + 1 + m, o + N + 1 + n, sf + n, sb + n, sf + m, sf + m, sb + n, sb + m); }
    for (let v = 0; v < PV; v++) { aSide[o + v] = v >= 2 * N + 2 ? 1 : 0; aLayer[o + v] = k / (K - 1); }
  }
  const bgeo = new THREE.BufferGeometry(); bgeo.setIndex(idx); bgeo.setAttribute('position', new THREE.BufferAttribute(places[0], 3)); bgeo.computeVertexNormals();
  bgeo.setAttribute('aSide', new THREE.BufferAttribute(aSide, 1)); bgeo.setAttribute('aLayer', new THREE.BufferAttribute(aLayer, 1));
  bgeo.morphAttributes.position = places.slice(1).map(a => new THREE.BufferAttribute(a, 3));
  const EU = { uEdge: { value: new THREE.Color().setRGB(0.16, 0.86, 0.68) }, uEdgeWarm: { value: new THREE.Color().setRGB(1.0, 0.50, 0.26) }, uWarm: { value: 0 }, uGlow: { value: 1 }, uFlip: { value: 0 }, uScan: { value: 9 }, uBreath: { value: 0 } };
  const mat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#15443A'), roughness: 0.55, metalness: 0.0, clearcoat: 0.22, clearcoatRoughness: 0.36, envMapIntensity: 0.45, specularIntensity: 0.55, specularColor: new THREE.Color('#9FE9D6'), flatShading: true });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, EU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSide; attribute float aLayer; uniform float uFlip; uniform float uBreath; varying float vSide; varying float vLayer; varying float vYo;')
      .replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\ntransformed.z -= (1.0 - 2.0*uFlip)*mix(aLayer, 1.0 - aLayer, uFlip)*uBreath;\nvSide = aSide; vLayer = aLayer; vYo = transformed.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSide; varying float vLayer; varying float vYo; uniform vec3 uEdge; uniform vec3 uEdgeWarm; uniform float uWarm; uniform float uGlow; uniform float uFlip; uniform float uScan;')
      /* the faces: deeper towards the back of the pile and towards the bottom */
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat lay = mix(vLayer, 1.0 - vLayer, uFlip);\ndiffuseColor.rgb *= mix(1.0, 0.66, lay)*mix(0.74, 1.08, smoothstep(-1.0, 1.0, vYo));')
      /* the edges: lit from inside; the front sheet warms when the finding comes */
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat band = mix(0.60, 1.10, smoothstep(-0.9, 0.9, vYo)) + 1.5*exp(-pow((vYo - uScan)/0.11, 2.0));\ntotalEmissiveRadiance += vSide*uGlow*band*mix(uEdge, uEdgeWarm, uWarm*(1.0 - smoothstep(0.0, 0.12, lay)))*mix(1.0, 0.52, lay);');
  };
  const body = new THREE.Mesh(bgeo, mat); body.frustumCulled = false; body.morphTargetInfluences = [0, 0, 0, 0]; fig.add(body);

  /* ---- the particles of the working face: one instanced draw. The places of a document are loaded when it comes */
  /* The numbers of the particles. A mark of one document should be a mark of the next one too, and in the same order of
     reading — then on a change a row flows into a row. So the marks of every document take the first numbers of one
     evenly spread sequence (bit-reversed counting): the sets are nested, and inside a set the order follows the page. */
  const seq = []; for (let k = 0; k < 2048 && seq.length < P; k++) { let v = 0; for (let b = 0; b < 11; b++) if (k & (1 << b)) v |= 1 << (10 - b); if (v < P) seq.push(v); }
  const docs = buildDocs().map((dc, i) => {
    const g = side(i), f0 = SHAPES[i].plates[0], z = g * (f0.z + f0.t / 2), A = dc.A, R = dc.R;
    /* every mark of the shape takes the nearest free node of the lattice: the flow is short and has no knots */
    const oa = A.map((q, k) => k).sort((a, b) => (A[b].y - A[a].y) || (A[a].x - A[b].x)), or = R.map((q, k) => k).sort((a, b) => (R[b][1] - R[a][1]) || (R[a][0] - R[b][0]));
    const r3 = new Float32Array(P * 3), a3 = new Float32Array(P * 3), b3 = new Float32Array(P * 3), an = new Float32Array(P * 4), fl = new Float32Array(P * 2);
    const pairs = oa.map((ai, k) => ({ q: A[ai], rr: R[or[k]] })), marks = pairs.filter(o => o.q.h !== 1), rest = pairs.filter(o => o.q.h === 1);
    const sm = seq.slice(0, marks.length).sort((a, b) => a - b), sr = seq.slice(marks.length).sort((a, b) => a - b);
    const put = (o, k) => { const q = o.q, rr = o.rr; r3.set([g * rr[0], rr[1], z], k * 3); a3.set([g * q.x, q.y, z], k * 3); b3.set([g * q.bx, q.by, z], k * 3); an.set([g * q.ax, q.ay, q.az, q.f], k * 4); fl.set([q.k, q.h], k * 2); };
    marks.forEach((o, j) => put(o, sm[j])); rest.forEach((o, j) => put(o, sr[j]));
    return { g, z, r3, a3, b3, an, fl, anchor: dc.anchor, top: dc.top, fh: dc.fh };
  });
  let seed = 5; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const kArr = new Float32Array(P * 4); for (let k = 0; k < P; k++) { kArr[k * 4] = rnd(); kArr[k * 4 + 3] = rnd(); }
  const quad = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.index = quad.index; geo.setAttribute('position', quad.attributes.position);
  const at = { aR: new THREE.InstancedBufferAttribute(new Float32Array(P * 3), 3), aA: new THREE.InstancedBufferAttribute(new Float32Array(P * 3), 3), aB: new THREE.InstancedBufferAttribute(new Float32Array(P * 3), 3),
    aAn: new THREE.InstancedBufferAttribute(new Float32Array(P * 4), 4), aK: new THREE.InstancedBufferAttribute(kArr, 4), aFrom: new THREE.InstancedBufferAttribute(new Float32Array(P * 4), 4) };
  Object.keys(at).forEach(k => { at[k].setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, at[k]); }); geo.instanceCount = P;
  const U = { uTime: { value: 0 }, uProc: { value: -1 }, uAnom: { value: 0 }, uCol: { value: 0 }, uTape: { value: 0 }, uIntro: { value: 1 }, uGood: { value: 0 }, uYaw: { value: 0 }, uYawT: { value: 0 }, uDir: { value: 1 }, uG: { value: 1 }, uFly: { value: 1 }, uForm: { value: 0 },
    uField: { value: new THREE.Vector2(0.5, 1) }, uPtr: { value: new THREE.Vector2(9, 9) }, uPtrOn: { value: 0 } };
  const pmat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 aR, aA, aB; attribute vec4 aAn, aK, aFrom;
      uniform float uTime, uProc, uAnom, uCol, uTape, uIntro, uGood, uYaw, uYawT, uG, uFly, uForm, uPtrOn, uDir; uniform vec2 uField, uPtr;
      varying vec3 vC; varying float vA; varying vec2 vQ;
      const float SIZE = 0.0172; const float HOVER = ${HOVER.toFixed(3)};
      void main(){
        float rnd = aK.x, pii = aK.y, hid = aK.z, r2 = aK.w;
        float bg = step(0.5, hid)*(1.0 - step(1.5, hid));
        float late3 = step(2.5, hid);                                                                   /* comes with the anomaly */
        float m = clamp(uForm*1.55 - rnd*0.55, 0.0, 1.0); m = m*m*(3.0 - 2.0*m)*(1.0 - bg);            /* the flow into the shape */
        vec3 p = mix(aR, mix(aA, aB, uCol), m);
        float an = uForm*uAnom;
        p.xy += aAn.xy*an;
        float v = (uField.x - p.y)/uField.y;
        float sweep = uForm*exp(-pow((v - uProc)/0.05, 2.0));                                           /* the check runs over the face */
        vec2 pd = p.xy - uPtr; float pt = uPtrOn*exp(-dot(pd, pd)/0.012);
        p.z += uG*(0.010 + sin(3.14159*m)*(0.03 + 0.05*rnd) + aAn.z*an + sweep*0.02 + pt*0.03 + (1.0 - uIntro)*(0.5 + 1.6*rnd));
        float flag = aAn.w, isAn = step(0.99, flag)*an, tp = pii*uTape*uForm;
        float s = mix(SIZE*0.40, SIZE, m)*(1.0 + 0.55*isAn + 0.25*tp);
        vec3 loc = p + vec3(position.x*s*(1.0 + 0.9*tp), position.y*s, 0.0);
        float cy = cos(uYaw), sy = sin(uYaw);
        vec3 o = vec3(loc.x*cy + loc.z*sy, loc.y, -loc.x*sy + loc.z*cy);                                 /* on the body, turning with it */
        /* A change of a document. The marks of the old document (aFrom.w = 1) fly straight to their places in the new
           one: row by row, from the top, they lift off the face that turns away (until then they ride on it), pass
           before the body and settle on the face that comes round — aimed at where it will stand, following the body
           itself at the very end. A mark that the new document does not need settles into the lattice; what the new
           document adds comes up on its face at the end. */
        float was = aFrom.w, flying = 1.0 - step(0.999, uFly);
        float lu = clamp((uFly - (0.30 + 0.08*clamp(0.5 - aFrom.y/1.8, 0.0, 1.0) + 0.02*rnd))/0.36, 0.0, 1.0); lu = lu*lu*(3.0 - 2.0*lu);
        /* in the air a mark is a dot that looks at the viewer: its centre travels, its size does not depend on how the faces stand */
        float late = smoothstep(0.80, 1.0, lu), sf = SIZE*mix(0.95, mix(0.40, 1.0, m), late);
        vec3 fb = mix(aFrom.xyz, p, lu);                          /* in the frame of the body: from the face that turns away straight through the pile to the face that comes round */
        vec3 fc = vec3(fb.x*cy + fb.z*sy, fb.y, -fb.x*sy + fb.z*cy);
        o = mix(o, mix(o, fc + vec3(position.xy*sf, 0.0), was), flying);
        vec3 restC = vec3(0.36, 0.58, 0.51), ink = vec3(0.925, 0.90, 0.84), mint = vec3(0.20, 0.80, 0.65), clay = vec3(0.86, 0.44, 0.24), tape = vec3(0.02, 0.05, 0.04);
        vec3 c = mix(restC, ink, m);
        c = mix(c, mint, sweep*0.9);
        c = mix(c, mix(clay, mint, uGood), isAn);
        c = mix(c, tape, tp);
        c = mix(c, mix(ink, c, late), flying*was);
        float a = mix(0.50, 1.0, m)*uIntro*mix(1.0, mix(1.0, 0.5, uForm), bg);
        a *= mix(0.80 + 0.20*sin(uTime*0.9 + aR.y*5.0 + aR.x*2.5), 1.0, m);                             /* the lattice at rest breathes */
        a *= 1.0 - step(1.5, hid)*(1.0 - late3)*an;                                                     /* what the anomaly takes away */
        a *= mix(1.0, an, late3);                                                                       /* what it brings */
        a = mix(a, mix(mix(0.96, a, late), a*smoothstep(0.55, 0.9, uFly), 1.0 - was), flying);
        /* a mark is seen while its face looks at the viewer: a face seen from its edge is clean, there is no veil of dots */
        float fN = uG*cy, fac = mix(fN, mix(-fN, fN, lu), flying*was);
        a *= smoothstep(0.22, 0.60, fac);
        vC = c; vA = a; vQ = position.xy;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(o, 1.0);
      }`,
    fragmentShader: 'varying vec3 vC; varying float vA; varying vec2 vQ; void main(){ float d = max(abs(vQ.x), abs(vQ.y)); float a = vA*(1.0 - smoothstep(0.40, 0.5, d)); if (a < 0.01) discard; gl_FragColor = vec4(vC, a); }'
  });
  const pts = new THREE.Mesh(geo, pmat); pts.frustumCulled = false; pts.renderOrder = 2; holder.add(pts);

  /* what the last frame was like — to know where every particle is when a document changes */
  const st = { doc: -1, yaw: YAW0, yawT: YAW0, dir: 1, form: 0, anom: 0, col: 0, fly: 1, over: 0 };
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, sstep = (a, b, x) => sm((x - a) / (b - a));
  /* load the places of document i; unless quiet, every particle first remembers where it is now (aFrom) */
  function setDoc(i, quiet) {
    const d = docs[i], F = at.aFrom.array;
    if (!quiet && st.doc >= 0) {
      const o = docs[st.doc], an = st.form * st.anom, air = st.fly < 0.999, cy = Math.cos(st.yaw), sy = Math.sin(st.yaw);
      const ya = st.yawT + (st.yaw - st.yawT) * sstep(0.8, 1, st.fly), ca = Math.cos(ya), sa = Math.sin(ya);
      for (let k = 0; k < P; k++) {
        const r = kArr[k * 4], r2 = kArr[k * 4 + 3], hid = o.fl[k * 2 + 1], m = sm(st.form * 1.55 - r * 0.55) * (hid === 1 ? 0 : 1);
        const sx = o.a3[k * 3] + (o.b3[k * 3] - o.a3[k * 3]) * st.col, sy2 = o.a3[k * 3 + 1] + (o.b3[k * 3 + 1] - o.a3[k * 3 + 1]) * st.col;
        let x = o.r3[k * 3] + (sx - o.r3[k * 3]) * m + o.an[k * 4] * an, y = o.r3[k * 3 + 1] + (sy2 - o.r3[k * 3 + 1]) * m + o.an[k * 4 + 1] * an, z = o.z + o.g * (0.010 + o.an[k * 4 + 2] * an);
        let was = hid === 1 || (hid === 2 && an > 0.5) || (hid === 3 && an < 0.5) || m < 0.5 ? 0 : 1;
        if (air) {   /* caught on the way: the same straight path as in the shader */
          const wasF = F[k * 4 + 3], lu = sm((st.fly - (0.30 + 0.08 * Math.max(0, Math.min(1, 0.5 - F[k * 4 + 1] / 1.8)) + 0.02 * r)) / 0.36);
          if (wasF > 0.5 && lu < 0.999) { x = F[k * 4] + (x - F[k * 4]) * lu; y = F[k * 4 + 1] + (y - F[k * 4 + 1]) * lu; z = F[k * 4 + 2] + (z - F[k * 4 + 2]) * lu; was = 1; }
        }
        F[k * 4] = x; F[k * 4 + 1] = y; F[k * 4 + 2] = z; F[k * 4 + 3] = was;
      }
      at.aFrom.needsUpdate = true;
    }
    at.aR.array.set(d.r3); at.aA.array.set(d.a3); at.aB.array.set(d.b3); at.aAn.array.set(d.an);
    for (let k = 0; k < P; k++) { kArr[k * 4 + 1] = d.fl[k * 2]; kArr[k * 4 + 2] = d.fl[k * 2 + 1]; }
    at.aR.needsUpdate = at.aA.needsUpdate = at.aB.needsUpdate = at.aAn.needsUpdate = at.aK.needsUpdate = true;
    U.uG.value = d.g; U.uField.value.set(d.top, d.fh); st.doc = i;
  }

  const view = { px: 0, py: 0, tx: 0, ty: 0 }, geoL = { w: 2, h: 2, cx: 1, cy: 1, px: 300 };
  function layout(stageRect, slotRect, fill) {
    const w = Math.max(2, Math.round(stageRect.width)), h = Math.max(2, Math.round(stageRect.height)), dpr = Math.min(window.devicePixelRatio || 1, tier === 'high' ? 2 : 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    geoL.w = w; geoL.h = h;
    geoL.px = Math.max(140, Math.min(slotRect.height * (fill || 0.94), slotRect.width * 1.10, 660));      /* the pixels that REF units of the scene take */
    geoL.cx = slotRect.left - stageRect.left + slotRect.width / 2; geoL.cy = slotRect.top - stageRect.top + slotRect.height * 0.5 - geoL.px * 0.01;
    const visH = h * REF / geoL.px, d = visH / (2 * Math.tan(10 * Math.PI / 180)), e = 0.10;
    camera.aspect = w / h; camera.position.set(0, Math.sin(e) * d, Math.cos(e) * d); camera.lookAt(0, 0, 0);
    camera.setViewOffset(w, h, w / 2 - geoL.cx, h / 2 - geoL.cy, w, h); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  const v3 = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4(), ro = new THREE.Vector3(), rd = new THREE.Vector3();
  /* where a point of the face of document i is on the stage (x, y — face coordinates as the document is read) */
  function project(i, x, y, lift) {
    const d = docs[i]; v3.set(d.g * x, y, d.z + d.g * (lift || 0));
    fig.updateWorldMatrix(true, false); v3.applyMatrix4(fig.matrixWorld).project(camera); return { x: (v3.x * 0.5 + 0.5) * geoL.w, y: (-v3.y * 0.5 + 0.5) * geoL.h };
  }
  /* the place of the working face under a point of the stage (for the particles to answer the hand) */
  function pick(i, x, y) {
    const d = docs[i];
    ndc.set(x / geoL.w * 2 - 1, -(y / geoL.h * 2 - 1)); ray.setFromCamera(ndc, camera); fig.updateWorldMatrix(true, false); inv.copy(fig.matrixWorld).invert();
    ro.copy(ray.ray.origin).applyMatrix4(inv); rd.copy(ray.ray.direction).transformDirection(inv);
    if (Math.abs(rd.z) < 1e-5) return null; const t = (d.z - ro.z) / rd.z; if (t < 0) return null;
    const hx = ro.x + rd.x * t, hy = ro.y + rd.y * t;
    return Math.abs(hx) < 1.05 && Math.abs(hy) < 1.1 ? { x: hx, y: hy } : null;
  }
  const centres = docs.map(d => d.anchor);
  function frame(dt, time, S, o) {
    view.px += (view.tx - view.px) * Math.min(1, dt * 4); view.py += (view.ty - view.py) * Math.min(1, dt * 4);
    const sway = o.calm ? 0 : Math.sin(time * 0.4) * 0.03, yaw = S.yaw + YAW0 + sway + view.px * 0.12;
    fig.rotation.set(0, yaw, 0); holder.rotation.set(PITCH + view.py * 0.05, 0, 0); holder.position.y = (o.calm ? 0 : Math.sin(time * 0.8) * 0.012) - (1 - S.intro) * 0.25;
    let ws = 0; for (let s = 0; s < NS; s++) ws += S.w[s];
    for (let s = 1; s < NS; s++) body.morphTargetInfluences[s - 1] = S.w[s] / (ws || 1);
    st.over += ((o.over ? 1 : 0) - st.over) * Math.min(1, dt * 3.5);
    EU.uBreath.value = o.calm ? 0 : 0.03 * (0.5 + 0.5 * Math.sin(time * 0.7)) + 0.085 * st.over;
    EU.uScan.value = S.proc < -0.5 || st.doc < 0 ? 9 : docs[st.doc].top - S.proc * docs[st.doc].fh;
    EU.uWarm.value = o.good ? 0 : S.anom * S.form; EU.uGlow.value = 0.35 + 0.65 * S.intro; { let f = 0; for (let s = 1; s < NS; s += 2) f += S.w[s]; EU.uFlip.value = f / (ws || 1); }
    U.uTime.value = time; U.uIntro.value = S.intro; U.uProc.value = S.proc; U.uAnom.value = S.anom; U.uCol.value = S.col; U.uTape.value = S.tape; U.uGood.value = o.good ? 1 : 0;
    const yawT = (o.yawT == null ? S.yaw : o.yawT) + YAW0 + sway + view.px * 0.12;
    U.uYaw.value = yaw; U.uYawT.value = yawT; U.uDir.value = o.dir || 1; U.uFly.value = S.fly; U.uForm.value = S.form;
    if (o.ptr) { U.uPtr.value.set(o.ptr.x, o.ptr.y); U.uPtrOn.value += (1 - U.uPtrOn.value) * Math.min(1, dt * 8); } else U.uPtrOn.value += (0 - U.uPtrOn.value) * Math.min(1, dt * 6);
    st.yaw = yaw; st.yawT = yawT; st.dir = o.dir || 1; st.form = S.form; st.anom = S.anom; st.col = S.col; st.fly = S.fly;
    renderer.render(scene, camera);
  }
  return { frame, layout, project, pick, setDoc, view, geo: geoL, centres };
}
