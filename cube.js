/* v17 «Куб» — the figure.

   A solid cube built from small blocks. Five faces carry the documents of five departments as a relief: a sheet of
   paper stands proud of the face, every character is an ink block on it; the sixth face carries the mark of the company.
   The figure is lit like a physical object (a key light with real shadows, a soft fill), it floats over its shadow,
   turns with weight to the face that was asked for, and its blocks answer the hand.

   Everything a block does is a function of the uniforms below (the state of the run): the document prints itself,
   the depersonalisation line turns the data of people into a dark tape, the digital employee reads every line at once
   (a wave), checked places rise in mint, the finding stands out of the document as a clay block.

   The same vertex code runs in the colour pass and in the shadow pass, so the shadows follow the relief. */
import * as THREE from 'three';
import { FACE } from './layouts.js';

export const CS = 1 / 40, HALF = (FACE - 1) / 2;            /* the side of the cube is 1; a face is FACE blocks with a rim of one block */
const AX = { r: [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [1, 0, 0]], u: [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]], n: [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 1, 0], [0, -1, 0]] };
const V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
export const BAS = { r: AX.r.map(V3), u: AX.u.map(V3), n: AX.n.map(V3) };
const PITCH = 0.40, YAW = -0.56;                               /* the pose: the chosen face to the viewer, the next one and the top are seen */

export function createCube(canvas, faces, tier) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 0.1, 60);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8cfbd, 1.35));
  const key = new THREE.DirectionalLight(0xfff1df, 2.5); key.position.set(-2.4, 3.6, 2.9); key.castShadow = true;
  key.shadow.mapSize.set(tier === 'high' ? 2048 : 1024, tier === 'high' ? 2048 : 1024);
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 12 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.006; key.shadow.intensity = 0.62;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfeadc, 0.55); fill.position.set(2.8, 0.6, 1.6); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.5); rim.position.set(0.5, 1.5, -3); scene.add(rim);

  const holder = new THREE.Group(), fig = new THREE.Group(); holder.add(fig); scene.add(holder);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vP; void main(){ vec2 p = vP - vec2(0.16, -0.10); float r2 = dot(p*vec2(1.0, 1.25), p*vec2(1.0, 1.25)); float a = (0.30*exp(-r2/0.085) + 0.13*exp(-r2/0.30))*smoothstep(1.5, 0.45, r2); gl_FragColor = vec4(vec3(0.03, 0.09, 0.075), a); }' }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.80; floor.renderOrder = -1; scene.add(floor);

  const col = h => new THREE.Color(h);
  const U = {
    uTime: { value: 0 }, uActive: { value: 0 }, uReveal: { value: 1 }, uScan: { value: -1 }, uScanMax: { value: -1 }, uRead: { value: -1 }, uFind: { value: 0 }, uFindKey: { value: -1 },
    uHumOn: { value: 0 }, uIntro: { value: 1 }, uRipple: { value: 0 }, uPtrOn: { value: 0 }, uReg: { value: new Float32Array(8) }, uHum: { value: new THREE.Vector2(-9, -9) }, uPtr: { value: new THREE.Vector3(-1, 0, 0) },
    uBR: { value: BAS.r }, uBU: { value: BAS.u }, uBN: { value: BAS.n },
    cBody: { value: col('#245A4E') }, cPaper: { value: col('#F1ECE0') }, cInk: { value: col('#20413A') }, cPale: { value: col('#9FB3A9') }, cMask: { value: col('#0B1714') },
    cMint: { value: col('#22B394') }, cFind: { value: col('#D4703F') }, cHum: { value: col('#1E1D1A') }, cMark: { value: col('#C98A62') }
  };
  const DECL = `
    attribute vec3 aCell; attribute vec4 aData;
    uniform float uTime, uActive, uReveal, uScan, uScanMax, uRead, uFind, uFindKey, uHumOn, uIntro, uRipple, uPtrOn;
    uniform float uReg[8]; uniform vec2 uHum; uniform vec3 uPtr;
    uniform vec3 uBR[6]; uniform vec3 uBU[6]; uniform vec3 uBN[6];
    uniform vec3 cBody, cPaper, cInk, cPale, cMask, cMint, cFind, cHum, cMark;
    varying vec3 vCol; varying vec3 vBox; varying float vGlow;
    const float NC = ${FACE}.0; const float HALFC = ${HALF.toFixed(1)}; const float CS = ${CS};
    void voxel(out vec3 pos, out vec3 nrm){
      int f = int(aCell.x + 0.5);
      float act = 1.0 - step(0.5, abs(aCell.x - uActive));
      float role = aData.x, key = aData.y, rnd = aData.z, pii = aData.w;
      float u = (aCell.y + 0.5)/NC, v = (aCell.z + 0.5)/NC;
      float h = 0.0, glow = 0.0; vec3 c = cBody*(0.93 + 0.14*rnd);
      if (role > 0.5 && role < 4.5) { h = 0.75; c = cPaper*(0.965 + 0.05*rnd); }
      if (role > 1.5 && role < 4.5) {
        float front = uReveal*1.14 - 0.06;
        float printed = mix(1.0, smoothstep(v - 0.07, v + 0.015, front), act);            /* the document prints itself from the top */
        float pop = act*exp(-pow((v - front)/0.045, 2.0))*step(0.002, uReveal)*(1.0 - step(0.998, uReveal));
        vec3 ic = role < 2.5 ? cInk : cPale;
        h = 0.75 + (role < 2.5 ? 0.72 : 0.42)*printed + pop*0.7; c = mix(cPaper, ic*(0.92 + 0.16*rnd), printed);
        float rw = act*exp(-pow((u*0.55 + v - uRead)/0.075, 2.0));                          /* reads every line at once */
        h += rw*0.95; c = mix(c, cMint, rw*0.85); glow += rw*0.35;
        int ki = int(key + 0.5); float reg = 0.0;
        for (int i = 1; i < 8; i++) { if (i == ki) reg = uReg[i]; }
        reg *= act; h += reg*1.05; c = mix(c, cMint, clamp(reg, 0.0, 1.0)); glow += reg*0.30;
        float isF = act*step(0.5, key)*(1.0 - step(0.5, abs(key - uFindKey)));
        h += isF*uFind*4.0; c = mix(c, cFind, isF*clamp(uFind, 0.0, 1.0)); glow += isF*clamp(uFind, 0.0, 1.0)*0.38;
        float masked = act*pii*step(v, uScanMax - 0.012);                                   /* the data of people: a dark tape, flush with the paper */
        h = mix(h, 0.86, masked); c = mix(c, cMask, masked); glow *= 1.0 - masked;
      }
      if (role > 4.5) { h = 1.25; c = cMark*(0.95 + 0.1*rnd); }
      float sb = act*exp(-pow((v - uScan)/0.026, 2.0))*step(0.5, role)*step(role, 4.5);    /* the depersonalisation line */
      h += sb*0.9; c = mix(c, cMint, sb*0.85); glow += sb*0.6;
      vec2 hd = aCell.yz - uHum; float hm = act*uHumOn*exp(-dot(hd, hd)/1.4)*step(1.5, role)*step(role, 4.5);
      h += hm*1.5; c = mix(c, cHum, hm);                                               /* the person: one place at a time */
      float pf = 1.0 - step(0.5, abs(aCell.x - uPtr.x)); vec2 pd = aCell.yz - uPtr.yz;
      h += pf*uPtrOn*exp(-dot(pd, pd)/7.0)*1.1;                                            /* blocks answer the hand */
      h += uRipple*0.55*sin((u + v)*10.0 + aCell.x*1.7 - uTime*10.0)*(0.4 + 0.6*rnd);       /* a shiver when the figure turns */
      h += 0.05*sin(uTime*0.9 + (u*3.0 + v*2.0) + aCell.x)*step(role, 0.5);                 /* the body breathes */
      float t0 = clamp(uIntro*1.7 - rnd*0.7, 0.0, 1.0); t0 = 1.0 - pow(1.0 - t0, 3.0);      /* the figure assembles itself */
      float fly = (1.0 - t0)*(2.0 + 7.0*rnd);
      vec3 p = position;
      float z = mix(-1.7 + fly, h + fly, p.z + 0.5);
      vec2 xy = p.xy*0.90*mix(0.2, 1.0, t0) + vec2(aCell.y - HALFC, HALFC - aCell.z);
      vec3 loc = vec3(xy*CS, 0.5 + z*CS);
      pos = uBR[f]*loc.x + uBU[f]*loc.y + uBN[f]*loc.z;
      nrm = uBR[f]*normal.x + uBU[f]*normal.y + uBN[f]*normal.z;
      vCol = c; vBox = p; vGlow = glow;
    }`;
  const patchV = (s, withNormal) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DECL);
    if (withNormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 vxPos; vec3 vxNrm; voxel(vxPos, vxNrm); vec3 objectNormal = vxNrm;').replace('#include <begin_vertex>', 'vec3 transformed = vxPos;');
    else s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 vxPos; vec3 vxNrm; voxel(vxPos, vxNrm); vec3 transformed = vxPos;');
    Object.assign(s.uniforms, U);
  };
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.0 });
  mat.onBeforeCompile = s => {
    patchV(s, true);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol; varying vec3 vBox; varying float vGlow;')
      .replace('#include <color_fragment>', `float isTop = step(0.499, vBox.z); float ed = max(abs(vBox.x), abs(vBox.y));
        diffuseColor.rgb = vCol*mix(mix(0.46, 1.0, smoothstep(-0.12, 0.5, vBox.z)), 1.0 - 0.17*smoothstep(0.33, 0.5, ed), isTop);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vCol*vGlow;');
  };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = s => patchV(s, false);

  const n = 6 * FACE * FACE, aCell = new Float32Array(n * 3), aData = new Float32Array(n * 4);
  let seed = 9; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let k = 0;
  faces.forEach((F, f) => { for (let r = 0; r < FACE; r++) for (let c = 0; c < FACE; c++) { const q = r * FACE + c; aCell.set([f, c, r], k * 3); aData.set([F.role[q], F.key[q], rnd(), F.pii[q]], k * 4); k++; } });
  const box = new THREE.BoxGeometry(1, 1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.index = box.index; geo.setAttribute('position', box.attributes.position); geo.setAttribute('normal', box.attributes.normal); geo.setAttribute('uv', box.attributes.uv);
  geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(aCell, 3)); geo.setAttribute('aData', new THREE.InstancedBufferAttribute(aData, 4)); geo.instanceCount = n;
  const blocks = new THREE.Mesh(geo, mat); blocks.customDepthMaterial = depth; blocks.castShadow = true; blocks.receiveShadow = true; blocks.frustumCulled = false; fig.add(blocks);
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.986, 0.986, 0.986), new THREE.MeshStandardMaterial({ color: col('#1B4A40'), roughness: 0.6 })); core.castShadow = true; core.receiveShadow = true; fig.add(core);

  /* the pose of every face */
  const qTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(PITCH, YAW, 0, 'XYZ'));
  const qFace = BAS.n.map((_, f) => qTilt.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(BAS.r[f], BAS.u[f], BAS.n[f])).invert()));
  const rot = { from: qFace[0].clone(), to: qFace[0].clone(), t: 1 }, qDrag = new THREE.Quaternion(), qNow = new THREE.Quaternion();
  const geoL = { w: 2, h: 2, cx: 1, cy: 1, px: 300 }, view = { px: 0, py: 0, tx: 0, ty: 0 };

  function layout(stageRect, slotRect) {
    const w = Math.max(2, Math.round(stageRect.width)), h = Math.max(2, Math.round(stageRect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, tier === 'high' ? 2 : 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    const narrowView = innerWidth < 1100;
    geoL.w = w; geoL.h = h; geoL.cx = slotRect.left - stageRect.left + slotRect.width / 2; geoL.cy = slotRect.top - stageRect.top + slotRect.height * (narrowView ? 0.46 : 0.44);
    geoL.px = Math.max(150, Math.min(slotRect.height * (narrowView ? 0.86 : 0.78), slotRect.width * 0.92, 640));          /* the height of the figure on the screen */
    const visH = h * 1.52 / geoL.px, d = visH / (2 * Math.tan(10 * Math.PI / 180)), e = 0.13;
    camera.aspect = w / h; camera.position.set(0, Math.sin(e) * d, Math.cos(e) * d); camera.lookAt(0, 0, 0);
    camera.setViewOffset(w, h, w / 2 - geoL.cx, h / 2 - geoL.cy, w, h); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4(), ro = new THREE.Vector3(), rd = new THREE.Vector3(), hit = new THREE.Vector3(), v3 = new THREE.Vector3();
  /* which block of which face is under a point of the stage */
  function pick(x, y) {
    ndc.set(x / geoL.w * 2 - 1, -(y / geoL.h * 2 - 1)); ray.setFromCamera(ndc, camera);
    fig.updateWorldMatrix(true, false); inv.copy(fig.matrixWorld).invert(); ro.copy(ray.ray.origin).applyMatrix4(inv); rd.copy(ray.ray.direction).transformDirection(inv);
    let t0 = -1e9, t1 = 1e9;
    for (const a of ['x', 'y', 'z']) { const o = ro[a], dd = rd[a]; if (Math.abs(dd) < 1e-6) { if (Math.abs(o) > 0.5) return null; continue; } let a0 = (-0.5 - o) / dd, a1 = (0.5 - o) / dd; if (a0 > a1) [a0, a1] = [a1, a0]; t0 = Math.max(t0, a0); t1 = Math.min(t1, a1); }
    if (t0 > t1 || t0 < 0) return null;
    hit.copy(rd).multiplyScalar(t0).add(ro);
    let f = 0, best = -1; BAS.n.forEach((nn, i) => { const dv = hit.dot(nn); if (dv > best) { best = dv; f = i; } });
    return { face: f, c: hit.dot(BAS.r[f]) / CS + HALF, r: HALF - hit.dot(BAS.u[f]) / CS };
  }
  /* where a block of the active face is on the stage (for the line from the finding to its number) */
  function project(f, c, r, h) {
    v3.copy(BAS.r[f]).multiplyScalar((c - HALF) * CS).addScaledVector(BAS.u[f], (HALF - r) * CS).addScaledVector(BAS.n[f], 0.5 + h * CS);
    fig.updateWorldMatrix(true, false); v3.applyMatrix4(fig.matrixWorld).project(camera);
    return { x: (v3.x * 0.5 + 0.5) * geoL.w, y: (-v3.y * 0.5 + 0.5) * geoL.h };
  }
  function turnTo(f, instant) { rot.from.copy(qNow); rot.to.copy(qFace[f]); rot.t = instant ? 1 : 0; qDrag.identity(); return rot; }
  function nearestFace() { let f = 0, best = -1; qFace.forEach((q, i) => { const d = Math.abs(q.dot(qNow)); if (d > best) { best = d; f = i; } }); return f; }
  const qd = new THREE.Quaternion(), ex = new THREE.Vector3(1, 0, 0), ey = new THREE.Vector3(0, 1, 0);
  function dragBy(dx, dy) { qd.setFromAxisAngle(ey, dx); qDrag.premultiply(qd); qd.setFromAxisAngle(ex, dy); qDrag.premultiply(qd); }

  function frame(dt, time, S, o) {
    const e = rot.t; qNow.slerpQuaternions(rot.from, rot.to, e).premultiply(qDrag); fig.quaternion.copy(qNow);
    view.px += (view.tx - view.px) * Math.min(1, dt * 4); view.py += (view.ty - view.py) * Math.min(1, dt * 4);
    holder.rotation.set(view.py * 0.07 + (o.calm ? 0 : Math.sin(time * 0.5) * 0.012), view.px * 0.12 + (o.calm ? 0 : Math.sin(time * 0.37) * 0.03), 0);
    holder.position.y = o.calm ? 0 : Math.sin(time * 0.8) * 0.014;
    U.uTime.value = time; U.uActive.value = o.active; U.uIntro.value = S.intro; U.uReveal.value = S.reveal; U.uScan.value = S.scan; U.uScanMax.value = S.scanDone ? 2 : S.scan;
    U.uRead.value = S.read; U.uFind.value = S.find; U.uFindKey.value = o.findKey; U.uHumOn.value = S.humOn; U.uHum.value.set(o.humC, o.humR); U.uRipple.value = S.ripple;
    for (let i = 0; i < 8; i++) U.uReg.value[i] = S.reg[i];
    U.cFind.value.set(o.good ? '#22B394' : '#D4703F');
    if (o.ptr) { U.uPtr.value.set(o.ptr.face, o.ptr.c, o.ptr.r); U.uPtrOn.value += (1 - U.uPtrOn.value) * Math.min(1, dt * 8); } else U.uPtrOn.value += (0 - U.uPtrOn.value) * Math.min(1, dt * 6);
    renderer.render(scene, camera);
  }
  return { frame, layout, pick, project, turnTo, nearestFace, dragBy, rot, view, geo: geoL, endDrag() { rot.from.copy(qNow); rot.to.copy(qNow); rot.t = 1; qDrag.identity(); } };
}
