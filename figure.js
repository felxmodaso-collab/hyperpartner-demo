/* v19 «Метаморф» — the figure.

   One body that is five solids in turn: a cube, a wide slab, two slabs side by side, a tall stele, a disc (arch.js).
   Each solid is a silhouette pushed to a depth, so its front face is the silhouette itself — a square, a card, two
   columns, a page, a seal. When a document changes the body makes half a turn and flows into the next solid at the
   same time; the face that comes round is the other one, unlike the one before.

   The particles belong to the face that works. On a change they let go of the old face, hang before the turning body
   and settle on the new face as a calm lattice; then they flow into the shape of the document, the check runs over
   them, the anomaly moves and takes the one warm colour of the page.

   The body is a dark lacquered core (a quiet studio light moves over it as it turns), built of two halves that part
   for the two slabs. Restraint: no glow, no bloom. Deep green, warm paper, mint for the work, clay for the finding. */
import * as THREE from 'three';
import { P, SHAPES, buildDocs } from './arch.js';

export const NS = SHAPES.length, REF = 1.86;
const PITCH = 0.30, YAW0 = -0.42, HOVER = 1.02;
/* which face of the body a document lives on: they alternate, so half a turn brings the next one */
export const side = i => (i % 2 ? -1 : 1);

/* One half of a silhouette (s = −1 left, +1 right) as a closed ring of points, counter-clockwise.
   The ring is walked by parts with the same numbers of points in every solid: the top edge, a corner, the side, a corner,
   the bottom edge — and then the cut, the line where the halves meet. So in any flow between solids a corner flows into
   a corner and an edge into an edge (every shape on the way is itself a clean rounded form), and the cut stays one
   straight line shared by both halves: the body never shows a notch, and for the two slabs the halves simply part.
   The disc gives its arc to the same parts; a slab of the pair is a whole rounded rectangle, its inner corners belong
   to the top and bottom parts and its inner side is the cut. */
const N1 = 30, N2 = 22, N3 = 32, M = 2 * N1 + 2 * N2 + N3, NC = 24, N = M + NC;
function ring(sh, s) {
  const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const arc = (cx, cy, r, a0, a1, u) => { const a = (a0 + (a1 - a0) * u) * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  let run, end, c;   /* the left half: from the top of the cut round the outside to its bottom */
  if (sh.kind === 'disc') {
    const R = sh.R; c = [-R * 0.42, 0]; end = [0, -R];
    run = [u => arc(0, 0, R, 90, 120, u), u => arc(0, 0, R, 120, 150, u), u => arc(0, 0, R, 150, 210, u), u => arc(0, 0, R, 210, 240, u), u => arc(0, 0, R, 240, 270, u)];
  } else if (sh.kind === 'twin') {
    const hw = sh.sw / 2, hh = sh.h / 2, r = sh.r, cx = -(sh.gap / 2 + hw), xi = cx + hw, xo = cx - hw; c = [cx, 0]; end = [xi, -(hh - r)];
    run = [u => u < 0.35 ? arc(xi - r, hh - r, r, 0, 90, u / 0.35) : lerp([xi - r, hh], [xo + r, hh], (u - 0.35) / 0.65),
      u => arc(xo + r, hh - r, r, 90, 180, u), u => lerp([xo, hh - r], [xo, -(hh - r)], u), u => arc(xo + r, -(hh - r), r, 180, 270, u),
      u => u < 0.65 ? lerp([xo + r, -hh], [xi - r, -hh], u / 0.65) : arc(xi - r, -(hh - r), r, 270, 360, (u - 0.65) / 0.35)];
  } else {
    const hw = sh.w / 2, hh = sh.h / 2, r = sh.r; c = [-hw / 2, 0]; end = [0, -hh];
    run = [u => lerp([0, hh], [-(hw - r), hh], u), u => arc(-(hw - r), hh - r, r, 90, 180, u), u => lerp([-hw, hh - r], [-hw, -(hh - r)], u), u => arc(-(hw - r), -(hh - r), r, 180, 270, u), u => lerp([-(hw - r), -hh], [0, -hh], u)];
  }
  let pts = [];
  [N1, N2, N3, N2, N1].forEach((n, k) => { for (let q = 0; q < n; q++) pts.push(run[k](q / n)); });
  const top = pts[0]; for (let q = 0; q < NC; q++) pts.push(lerp(end, top, q / NC));
  /* the right half is the mirror of the left one, walked the other way to stay counter-clockwise */
  if (s > 0) { pts = pts.map(q => [-q[0], q[1]]).reverse(); c = [-c[0], c[1]]; }
  return { pts, c };
}
const sizeOf = sh => sh.kind === 'twin' ? [sh.gap + sh.sw * 2, sh.h] : sh.kind === 'disc' ? [sh.R * 2, sh.R * 2] : [sh.w, sh.h];

export function createFigure(canvas, tier) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc6b4, 1.0));
  const key = new THREE.DirectionalLight(0xfff1df, 2.3); key.position.set(-2.4, 3.4, 3.0); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfeadc, 0.7); fill.position.set(2.8, 0.4, 1.6); scene.add(fill);
  /* a quiet studio around the figure — light above, dusk below, one tall soft window: the lacquer of the faces catches it
     and the light moves over them when the body turns */
  { const w = 128, h = 64, d = new Uint16Array(w * h * 4), hf = THREE.DataUtils.toHalfFloat;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = y / (h - 1), u = x / (w - 1), sky = 0.04 + 0.62 * Math.pow(v, 1.5);
      const win = Math.exp(-Math.pow((u - 0.60) / 0.055, 2)) * Math.exp(-Math.pow((v - 0.60) / 0.2, 2)) * 5.5 + Math.exp(-Math.pow((u - 0.18) / 0.09, 2)) * Math.exp(-Math.pow((v - 0.55) / 0.25, 2)) * 1.4;
      const i = (y * w + x) * 4; d[i] = hf(sky + win); d[i + 1] = hf(sky + win * 0.97); d[i + 2] = hf(sky * 0.96 + win * 0.88); d[i + 3] = hf(1);
    }
    const tex = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.LinearSRGBColorSpace;
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(tex).texture; tex.dispose(); pm.dispose(); }

  const holder = new THREE.Group(), fig = new THREE.Group(); holder.add(fig); scene.add(holder);
  /* the pool of shadow under the figure */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vP; void main(){ vec2 p = vP - vec2(0.16, -0.10); float r2 = dot(p*vec2(1.0, 1.3), p*vec2(1.0, 1.3)); float a = (0.30*exp(-r2/0.42) + 0.13*exp(-r2/0.95))*smoothstep(2.5, 0.8, r2); gl_FragColor = vec4(vec3(0.03, 0.09, 0.075), a); }' }));
  floor.rotation.x = -Math.PI / 2; floor.renderOrder = -1; scene.add(floor);

  /* ---- the body: two halves, each a ring of N points of the silhouette pushed to the depth; five solids are five sets
     of places of the same points (morph targets), so the body flows from one into another */
  const mat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#1B463C'), roughness: 0.72, metalness: 0.0, clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 0.6, flatShading: true });
  mat.onBeforeCompile = sh => {   /* lighter at the top, deeper at the bottom — a body, not a flat fill */
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vYo;').replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\nvYo = transformed.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vYo;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.60, 1.05, smoothstep(-0.9, 0.9, vYo));');
  };
  const halves = [-1, 1].map(s => {
    const places = SHAPES.map(sh => {
      const rg = ring(sh, s), a = new Float32Array((2 * N + 2) * 3), z = sh.d / 2;
      rg.pts.forEach((q, k) => { a.set([q[0], q[1], z], k * 3); a.set([q[0], q[1], -z], (N + k) * 3); });
      a.set([rg.c[0], rg.c[1], z], 2 * N * 3); a.set([rg.c[0], rg.c[1], -z], (2 * N + 1) * 3); return a;
    });
    const idx = [];
    for (let k = 0; k < N; k++) { const n = (k + 1) % N; idx.push(k, N + k, n, n, N + k, N + n, 2 * N, k, n, 2 * N + 1, N + n, N + k); }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(places[0], 3)); g.computeVertexNormals();
    g.morphAttributes.position = places.slice(1).map(a => new THREE.BufferAttribute(a, 3));
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.morphTargetInfluences = [0, 0, 0, 0]; fig.add(m); return m;
  });
  const dims = SHAPES.map(sh => { const s = sizeOf(sh); return { w: s[0], h: s[1], d: sh.d }; });

  /* ---- the particles of the working face: one instanced draw. The places of a document are loaded when it comes */
  /* The numbers of the particles. A mark of one document should be a mark of the next one too, and in the same order of
     reading — then on a change a row flows into a row. So the marks of every document take the first numbers of one
     evenly spread sequence (bit-reversed counting): the sets are nested, and inside a set the order follows the page. */
  const seq = []; for (let k = 0; k < 2048 && seq.length < P; k++) { let v = 0; for (let b = 0; b < 11; b++) if (k & (1 << b)) v |= 1 << (10 - b); if (v < P) seq.push(v); }
  const docs = buildDocs().map((dc, i) => {
    const g = side(i), z = g * dims[i].d / 2, A = dc.A, R = dc.R;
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
        float lu = clamp((uFly - (0.04 + 0.16*clamp(0.5 - aFrom.y/1.8, 0.0, 1.0) + 0.03*rnd))/0.74, 0.0, 1.0); lu = lu*lu*(3.0 - 2.0*lu);
        float arc = smoothstep(0.0, 0.30, lu)*(1.0 - smoothstep(0.70, 1.0, lu));
        float ya = mix(uYawT, uYaw, smoothstep(0.80, 1.0, uFly)), ca = cos(ya), sa = sin(ya);
        /* in the air a mark is a dot that looks at the viewer: its centre travels, its size does not depend on how the faces stand */
        float late = smoothstep(0.86, 1.0, lu), sf = SIZE*mix(0.95, mix(0.40, 1.0, m), late);
        vec3 fc = mix(vec3(aFrom.x*cy + aFrom.z*sy, aFrom.y, -aFrom.x*sy + aFrom.z*cy), vec3(p.x*ca + p.z*sa, p.y, -p.x*sa + p.z*ca), lu);
        float up = (HOVER + 0.05*r2 - fc.z)*arc;
        fc.z += up; fc.y += up*0.40;                              /* towards the viewer — and up by as much as the look from above takes down */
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
        a = mix(a, mix(mix(0.96, a, late), a*smoothstep(0.72, 1.0, uFly), 1.0 - was), flying);
        vC = c; vA = a; vQ = position.xy;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(o, 1.0);
      }`,
    fragmentShader: 'varying vec3 vC; varying float vA; varying vec2 vQ; void main(){ float d = max(abs(vQ.x), abs(vQ.y)); float a = vA*(1.0 - smoothstep(0.40, 0.5, d)); if (a < 0.01) discard; gl_FragColor = vec4(vC, a); }'
  });
  const pts = new THREE.Mesh(geo, pmat); pts.frustumCulled = false; pts.renderOrder = 2; holder.add(pts);

  /* what the last frame was like — to know where every particle is when a document changes */
  const st = { doc: -1, yaw: YAW0, yawT: YAW0, dir: 1, form: 0, anom: 0, col: 0, fly: 1 };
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
        if (air) {   /* caught in the air: the same path as in the shader, brought back into the frame of the body */
          const wasF = F[k * 4 + 3], lu = sm((st.fly - (0.04 + 0.16 * Math.max(0, Math.min(1, 0.5 - F[k * 4 + 1] / 1.8)) + 0.03 * r)) / 0.74);
          if (wasF > 0.5 && lu < 0.999) {
            const fx = F[k * 4] * cy + F[k * 4 + 2] * sy, fz = -F[k * 4] * sy + F[k * 4 + 2] * cy, tx = x * ca + z * sa, tz = -x * sa + z * ca, arc = sstep(0, 0.30, lu) * (1 - sstep(0.70, 1, lu));
            let wx = fx + (tx - fx) * lu, wy = F[k * 4 + 1] + (y - F[k * 4 + 1]) * lu, wz = fz + (tz - fz) * lu; const up = (HOVER + 0.05 * r2 - wz) * arc; wz += up; wy += up * 0.40;
            x = wx * cy - wz * sy; y = wy; z = wx * sy + wz * cy; was = 1;
          }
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
    geoL.px = Math.max(140, Math.min(slotRect.height * (fill || 0.94), slotRect.width * 1.04, 640));      /* the pixels that REF units of the scene take */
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
    const d = docs[i], dm = dims[i];
    ndc.set(x / geoL.w * 2 - 1, -(y / geoL.h * 2 - 1)); ray.setFromCamera(ndc, camera); fig.updateWorldMatrix(true, false); inv.copy(fig.matrixWorld).invert();
    ro.copy(ray.ray.origin).applyMatrix4(inv); rd.copy(ray.ray.direction).transformDirection(inv);
    if (Math.abs(rd.z) < 1e-5) return null; const t = (d.z - ro.z) / rd.z; if (t < 0) return null;
    const hx = ro.x + rd.x * t, hy = ro.y + rd.y * t;
    return Math.abs(hx) < dm.w / 2 + 0.04 && Math.abs(hy) < dm.h / 2 + 0.04 ? { x: hx, y: hy } : null;
  }
  const centres = docs.map(d => d.anchor);
  function frame(dt, time, S, o) {
    view.px += (view.tx - view.px) * Math.min(1, dt * 4); view.py += (view.ty - view.py) * Math.min(1, dt * 4);
    const sway = o.calm ? 0 : Math.sin(time * 0.4) * 0.03, yaw = S.yaw + YAW0 + sway + view.px * 0.12;
    fig.rotation.set(0, yaw, 0); holder.rotation.set(PITCH + view.py * 0.05, 0, 0); holder.position.y = (o.calm ? 0 : Math.sin(time * 0.8) * 0.012) - (1 - S.intro) * 0.25;
    let hh = 0, foot = 0, ws = 0; for (let s = 0; s < NS; s++) { const w = S.w[s]; ws += w; hh += w * dims[s].h; foot += w * Math.max(dims[s].w, dims[s].d); }
    halves.forEach(m => { for (let s = 1; s < NS; s++) m.morphTargetInfluences[s - 1] = S.w[s] / (ws || 1); });
    floor.position.y = -hh / (ws || 1) / 2 - 0.10; floor.scale.setScalar(0.72 + 0.28 * foot / (ws || 1) / 1.22);
    U.uTime.value = time; U.uIntro.value = S.intro; U.uProc.value = S.proc; U.uAnom.value = S.anom; U.uCol.value = S.col; U.uTape.value = S.tape; U.uGood.value = o.good ? 1 : 0;
    const yawT = (o.yawT == null ? S.yaw : o.yawT) + YAW0 + sway + view.px * 0.12;
    U.uYaw.value = yaw; U.uYawT.value = yawT; U.uDir.value = o.dir || 1; U.uFly.value = S.fly; U.uForm.value = S.form;
    if (o.ptr) { U.uPtr.value.set(o.ptr.x, o.ptr.y); U.uPtrOn.value += (1 - U.uPtrOn.value) * Math.min(1, dt * 8); } else U.uPtrOn.value += (0 - U.uPtrOn.value) * Math.min(1, dt * 6);
    st.yaw = yaw; st.yawT = yawT; st.dir = o.dir || 1; st.form = S.form; st.anom = S.anom; st.col = S.col; st.fly = S.fly;
    renderer.render(scene, camera);
  }
  return { frame, layout, project, pick, setDoc, view, geo: geoL, centres };
}
