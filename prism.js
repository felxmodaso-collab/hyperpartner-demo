/* v18 «Монолит» — the figure.

   A five-sided monolith: a dark lacquered core with crisp edges (a quiet studio light moves over it as it turns),
   and on every face a field of small particles.
   At rest a face is a calm lattice. The face that turns to the viewer lets its particles flow into the shape of its
   document (arch.js); a wave of the check runs over it; the anomaly moves — a row comes forward, a gap opens,
   a clause cracks, a ring breaks — and takes the one warm colour of the page.

   Restraint: no glow, no bloom. Deep green, warm paper, mint for the work, clay for the finding. */
import * as THREE from 'three';
import { P, FW, FH, buildShapes, lattice, anomaly } from './arch.js';

export const NF = 5, STEP = Math.PI * 2 / NF, W = 1.0, H = 1.62, APO = (W / 2) / Math.tan(Math.PI / NF), RAD = (W / 2) / Math.sin(Math.PI / NF);
const PITCH = 0.30, YAW0 = -0.42;

export function createPrism(canvas, tier) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc6b4, 1.0));
  /* a quiet studio around the figure — light above, dusk below, one tall soft window: the lacquer of the faces catches it
     and the light moves over them when the monolith turns */
  { const w = 128, h = 64, d = new Uint16Array(w * h * 4), hf = THREE.DataUtils.toHalfFloat;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = y / (h - 1), u = x / (w - 1), sky = 0.04 + 0.62 * Math.pow(v, 1.5);
      const win = Math.exp(-Math.pow((u - 0.60) / 0.055, 2)) * Math.exp(-Math.pow((v - 0.60) / 0.2, 2)) * 5.5 + Math.exp(-Math.pow((u - 0.18) / 0.09, 2)) * Math.exp(-Math.pow((v - 0.55) / 0.25, 2)) * 1.4;
      const i = (y * w + x) * 4; d[i] = hf(sky + win); d[i + 1] = hf(sky + win * 0.97); d[i + 2] = hf(sky * 0.96 + win * 0.88); d[i + 3] = hf(1);
    }
    const tex = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.LinearSRGBColorSpace;
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(tex).texture; tex.dispose(); pm.dispose(); }
  const key = new THREE.DirectionalLight(0xfff1df, 2.3); key.position.set(-2.4, 3.4, 3.0); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfeadc, 0.7); fill.position.set(2.8, 0.4, 1.6); scene.add(fill);

  const holder = new THREE.Group(), fig = new THREE.Group(); holder.add(fig); scene.add(holder);
  /* the pool of shadow under the figure */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vP; void main(){ vec2 p = vP - vec2(0.16, -0.10); float r2 = dot(p*vec2(1.0, 1.3), p*vec2(1.0, 1.3)); float a = (0.30*exp(-r2/0.42) + 0.13*exp(-r2/0.95))*smoothstep(2.5, 0.8, r2); gl_FragColor = vec4(vec3(0.03, 0.09, 0.075), a); }' }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -H / 2 - 0.10; floor.renderOrder = -1; scene.add(floor);

  /* the core: a five-sided prism, face 0 looks at +Z */
  const cgeo = new THREE.CylinderGeometry(RAD, RAD, H, NF, 1); cgeo.rotateY(Math.PI / NF);
  { const pos = cgeo.attributes.position, col = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { const k = pos.getY(i) > 0 ? 1.0 : 0.56; col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k; } cgeo.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const core = new THREE.Mesh(cgeo, new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#1B463C'), roughness: 0.72, metalness: 0.0, clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 0.6, flatShading: true, vertexColors: true })); fig.add(core);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cgeo, 20), new THREE.LineBasicMaterial({ color: new THREE.Color('#5E9486'), transparent: true, opacity: 0.6 })); fig.add(edges);
  const capG = new THREE.CylinderGeometry(RAD * 0.62, RAD * 0.62, 0.001, NF, 1); capG.rotateY(Math.PI / NF);
  const cap = new THREE.LineSegments(new THREE.EdgesGeometry(capG, 20), new THREE.LineBasicMaterial({ color: new THREE.Color('#5E9486'), transparent: true, opacity: 0.45 })); cap.position.y = H / 2 + 0.002; fig.add(cap);

  /* particles of the five faces: one instanced draw */
  const shapes = buildShapes(), rest = lattice(), n = NF * P;
  const aFace = new Float32Array(n), aRest = new Float32Array(n * 2), aA = new Float32Array(n * 2), aB = new Float32Array(n * 2), aAn = new Float32Array(n * 4), aRk = new Float32Array(n * 3);
  let seed = 5; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  shapes.forEach((sh, f) => {
    /* every particle of the shape takes the nearest free node of the lattice: the flow is short and has no knots */
    const order = sh.map((q, i) => i).sort((i, j) => (sh[j].y - sh[i].y) || (sh[i].x - sh[j].x)), nodes = rest.map((q, i) => i).sort((i, j) => (rest[j][1] - rest[i][1]) || (rest[i][0] - rest[j][0]));
    order.forEach((si, k) => { const q = sh[si], rr = rest[nodes[k]], i = f * P + k; aFace[i] = f; aRest.set(rr, i * 2); aA.set([q.x, q.y], i * 2); aB.set([q.bx, q.by], i * 2); aAn.set([q.ax, q.ay, q.az, q.f], i * 4); aRk.set([rnd(), q.k, q.h], i * 3); });
  });
  const quad = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.index = quad.index; geo.setAttribute('position', quad.attributes.position);
  geo.setAttribute('aFace', new THREE.InstancedBufferAttribute(aFace, 1)); geo.setAttribute('aRest', new THREE.InstancedBufferAttribute(aRest, 2)); geo.setAttribute('aA', new THREE.InstancedBufferAttribute(aA, 2));
  geo.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 2)); geo.setAttribute('aAn', new THREE.InstancedBufferAttribute(aAn, 4)); geo.setAttribute('aRk', new THREE.InstancedBufferAttribute(aRk, 3)); geo.instanceCount = n;
  const U = { uTime: { value: 0 }, uAct: { value: new Float32Array(NF) }, uProc: { value: -1 }, uAnom: { value: 0 }, uCol: { value: 0 }, uTape: { value: 0 }, uIntro: { value: 1 }, uGood: { value: 0 }, uSpin: { value: 0 }, uPtr: { value: new THREE.Vector3(-1, 9, 9) }, uPtrOn: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute float aFace; attribute vec2 aRest, aA, aB; attribute vec4 aAn; attribute vec3 aRk;
      uniform float uTime, uProc, uAnom, uCol, uTape, uIntro, uGood, uSpin, uPtrOn; uniform float uAct[5]; uniform vec3 uPtr;
      varying vec3 vC; varying float vA; varying vec2 vQ;
      const float STEP = ${STEP.toFixed(8)}; const float APO = ${APO.toFixed(6)}; const float FH = ${FH.toFixed(4)};
      void main(){
        int f = int(aFace + 0.5); float act = 0.0; for (int i = 0; i < 5; i++) { if (i == f) act = uAct[i]; }
        float rnd = aRk.x, pii = aRk.y, hid = aRk.z;
        float bg = step(0.5, hid)*(1.0 - step(1.5, hid));
        float m = clamp(act*1.55 - rnd*0.55, 0.0, 1.0); m = m*m*(3.0 - 2.0*m)*(1.0 - bg);            /* the flow into the shape */
        vec2 shape = mix(aA, aB, uCol*act);
        vec2 p = mix(aRest, shape, m);
        float an = act*uAnom;
        p += aAn.xy*an;
        float v = 0.5 - p.y/FH;
        float sweep = act*exp(-pow((v - uProc)/0.05, 2.0));                                            /* the check runs over the face */
        float z = 0.010 + sin(3.14159*m)*(0.035 + 0.05*rnd) + aAn.z*an + sweep*0.022;
        vec2 pd = p - uPtr.yz; float pt = (1.0 - step(0.5, abs(aFace - uPtr.x)))*uPtrOn*exp(-dot(pd, pd)/0.012); z += pt*0.03;
        z += (1.0 - uIntro)*(0.5 + 1.6*rnd);                                                            /* the particles settle on the core */
        p.x -= uSpin*0.02*(rnd - 0.4)*(1.0 - 0.6*act);
        float flag = aAn.w, isAn = step(0.99, flag)*an;
        vec3 restC = vec3(0.36, 0.58, 0.51), ink = vec3(0.925, 0.90, 0.84), mint = vec3(0.20, 0.80, 0.65), clay = vec3(0.86, 0.44, 0.24), tape = vec3(0.02, 0.05, 0.04);
        vec3 c = mix(restC, ink, m);
        c = mix(c, mint, sweep*0.9);
        c = mix(c, mix(clay, mint, uGood), max(isAn, flag*an*0.0));
        c = mix(c, tape, pii*uTape*act);
        float a = mix(0.50, 1.0, m)*uIntro*mix(1.0, mix(1.0, 0.5, act), bg);
        a *= mix(0.80 + 0.20*sin(uTime*0.9 + aRest.y*5.0 + aRest.x*2.5 + aFace*1.7), 1.0, m);              /* the lattice at rest breathes */
        a *= 1.0 - step(1.5, hid)*an;                                                                   /* the broken part of the ring goes away */
        float s = mix(0.0068, 0.0172, m)*(1.0 + 0.55*isAn + 0.25*pii*uTape*act);
        vec3 loc = vec3(p.x + position.x*s*(1.0 + 0.9*pii*uTape*act), p.y + position.y*s, APO + z);
        float ang = aFace*STEP, cs = cos(ang), sn = sin(ang);
        vec3 o = vec3(loc.x*cs + loc.z*sn, loc.y, -loc.x*sn + loc.z*cs);
        vC = c; vA = a; vQ = position.xy;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(o, 1.0);
      }`,
    fragmentShader: 'varying vec3 vC; varying float vA; varying vec2 vQ; void main(){ float d = max(abs(vQ.x), abs(vQ.y)); float a = vA*(1.0 - smoothstep(0.40, 0.5, d)); if (a < 0.01) discard; gl_FragColor = vec4(vC, a); }'
  });
  const pts = new THREE.Mesh(geo, mat); pts.frustumCulled = false; pts.renderOrder = 2; fig.add(pts);

  const view = { px: 0, py: 0, tx: 0, ty: 0 }, geoL = { w: 2, h: 2, cx: 1, cy: 1, px: 300 }, st = { yaw: 0, last: 0, spin: 0 };
  function layout(stageRect, slotRect, fill) {
    const w = Math.max(2, Math.round(stageRect.width)), h = Math.max(2, Math.round(stageRect.height)), dpr = Math.min(window.devicePixelRatio || 1, tier === 'high' ? 2 : 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    geoL.w = w; geoL.h = h; geoL.px = Math.max(160, Math.min(slotRect.height * (fill || 0.8), slotRect.width * 1.0, 600));           /* the scale: the figure is about 1.14 of it high */
    geoL.cx = slotRect.left - stageRect.left + slotRect.width / 2; geoL.cy = slotRect.top - stageRect.top + slotRect.height * 0.5 - geoL.px * 0.04;
    const visH = h * (H * 1.16) / geoL.px, d = visH / (2 * Math.tan(10 * Math.PI / 180)), e = 0.10;
    camera.aspect = w / h; camera.position.set(0, Math.sin(e) * d, Math.cos(e) * d); camera.lookAt(0, 0, 0);
    camera.setViewOffset(w, h, w / 2 - geoL.cx, h / 2 - geoL.cy, w, h); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  const v3 = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4(), ro = new THREE.Vector3(), rd = new THREE.Vector3();
  /* where a point of a face is on the stage */
  function project(f, x, y, z) {
    const a = f * STEP, lz = APO + (z || 0); v3.set(x * Math.cos(a) + lz * Math.sin(a), y, -x * Math.sin(a) + lz * Math.cos(a));
    fig.updateWorldMatrix(true, false); v3.applyMatrix4(fig.matrixWorld).project(camera); return { x: (v3.x * 0.5 + 0.5) * geoL.w, y: (-v3.y * 0.5 + 0.5) * geoL.h };
  }
  /* the place of the active face under a point of the stage (for the particles to answer the hand) */
  function pick(f, x, y) {
    ndc.set(x / geoL.w * 2 - 1, -(y / geoL.h * 2 - 1)); ray.setFromCamera(ndc, camera); fig.updateWorldMatrix(true, false); inv.copy(fig.matrixWorld).invert();
    ro.copy(ray.ray.origin).applyMatrix4(inv); rd.copy(ray.ray.direction).transformDirection(inv);
    const a = f * STEP, nx = Math.sin(a), nz = Math.cos(a), den = rd.x * nx + rd.z * nz; if (Math.abs(den) < 1e-5) return null;
    const t = (APO - (ro.x * nx + ro.z * nz)) / den; if (t < 0) return null;
    const hx = ro.x + rd.x * t, hy = ro.y + rd.y * t, hz = ro.z + rd.z * t, lx = hx * Math.cos(a) - hz * Math.sin(a);
    return Math.abs(lx) < FW / 2 + 0.04 && Math.abs(hy) < FH / 2 + 0.04 ? { x: lx, y: hy } : null;
  }
  const centres = shapes.map(anomaly);
  function frame(dt, time, S, o) {
    view.px += (view.tx - view.px) * Math.min(1, dt * 4); view.py += (view.ty - view.py) * Math.min(1, dt * 4);
    const sway = o.calm ? 0 : Math.sin(time * 0.4) * 0.035, yaw = S.yaw + YAW0 + sway + view.px * 0.12;
    fig.rotation.set(0, yaw, 0); holder.rotation.set(PITCH + view.py * 0.05, 0, 0); holder.position.y = (o.calm ? 0 : Math.sin(time * 0.8) * 0.012) - (1 - S.intro) * 0.25;
    const sp = dt > 0 ? (yaw - st.last) / dt : 0; st.last = yaw; st.spin += (sp - st.spin) * Math.min(1, dt * 8);
    U.uTime.value = time; U.uIntro.value = S.intro; U.uProc.value = S.proc; U.uAnom.value = S.anom; U.uCol.value = S.col; U.uTape.value = S.tape; U.uGood.value = o.good ? 1 : 0; U.uSpin.value = Math.max(-4, Math.min(4, st.spin));
    for (let i = 0; i < NF; i++) U.uAct.value[i] = S.act[i];
    if (o.ptr) { U.uPtr.value.set(o.face, o.ptr.x, o.ptr.y); U.uPtrOn.value += (1 - U.uPtrOn.value) * Math.min(1, dt * 8); } else U.uPtrOn.value += (0 - U.uPtrOn.value) * Math.min(1, dt * 6);
    edges.material.opacity = 0.6 * S.intro; cap.material.opacity = 0.45 * S.intro;

    renderer.render(scene, camera);
  }
  return { frame, layout, project, pick, view, geo: geoL, centres };
}
