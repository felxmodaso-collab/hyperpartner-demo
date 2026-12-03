/* v20 — five bodies, five documents.

   A body is six sheets with lit edges. In every document the same six sheets stand differently:
     invoice  — a sheaf of papers held like a hand of cards; the front sheet is the invoice;
     mail     — an opened envelope with its flap up and the papers that were in it; the front one becomes the card of an order;
     akt      — two piles side by side, leaning apart: their books and ours;
     contract — a contract lying open: the page that is read, and the other one standing up from the spine;
     cert     — a seal: a disc on two toothed rosettes and two ribbons with cut ends.
   The marks of the document lie on the front sheet. Nothing here is readable text; the proof (two lines of real data)
   stands beside the figure in a callout.

   A sheet: x, y, z — its centre (z towards the viewer), w, h — its size, r — the radius of its corners (disc: 1 — a
   circle of the diameter w), t — its thickness, rot — its turn in its own plane, in degrees.
   Coordinates of the marks: x to the right, y up (the figure mirrors x for the bodies that look back).
   A mark of a document: x, y — its place in the shape; bx, by — its place in the second shape (the mail only);
   ax, ay, az — where the anomaly moves it; f — 1 if it belongs to the anomaly; k — 1 if it is a piece of personal
   data (turns into a dark tape); h — 1 if the shape does not need it (it stays in the lattice), 2 — it goes away
   with the anomaly, 3 — it is not seen until the anomaly and comes with it. */

export const P = 1400;

const K = 6, rad = a => a * Math.PI / 180;
/* a sheet turned by a degrees about a pivot (px, py) instead of its own centre */
function about(s, px, py, a) { const c = Math.cos(rad(a)), n = Math.sin(rad(a)), dx = s.x - px, dy = s.y - py; return Object.assign({}, s, { x: px + dx * c - dy * n, y: py + dx * n + dy * c, rot: (s.rot || 0) + a }); }
const seq = f => Array.from({ length: K }, (q, k) => f(k));
const pick = (a, k) => a[k];
export const SHAPES = [
  /* a sheaf of papers held like a hand of cards: the invoice in front, the others fanned out behind it to both sides */
  { id: 'invoice', plates: seq(k => k === 0 ? { x: 0, y: 0.02, z: 0.30, w: 1.28, h: 1.28, r: 0.08, t: 0.062, rot: 0 }
    : about({ x: 0, y: 0.02 + pick([0, 0.02, 0, 0.03, -0.01, 0.02], k), z: 0.30 - 0.105 * k, w: pick([0, 1.22, 1.24, 1.18, 1.20, 1.14], k), h: pick([0, 1.26, 1.28, 1.22, 1.26, 1.20], k), r: 0.08, t: pick([0, 0.03, 0.05, 0.03, 0.05, 0.03], k) },
      0, -0.86, pick([0, 4.5, -5, 9, -9.5, 13.5], k))) },
  /* an opened envelope and what was in it: the card of the order in front, two slips behind it, the envelope with its
     flap up, one more letter under it */
  { id: 'mail', plates: [
    { x: -0.02, y: -0.40, z: 0.30, w: 1.56, h: 0.94, r: 0.07, t: 0.056, rot: 0 },
    { x: -0.17, y: -0.10, z: 0.20, w: 1.22, h: 0.84, r: 0.05, t: 0.028, rot: -4.5 },
    { x: 0.19, y: -0.01, z: 0.12, w: 1.14, h: 0.80, r: 0.05, t: 0.028, rot: 5.5 },
    { x: 0.04, y: -0.26, z: 0.03, w: 1.74, h: 1.08, r: 0.06, t: 0.07, rot: 0 },
    { x: 0.04, y: 0.59, z: 0.005, w: 1.70, h: 0.62, poly: 'flap', t: 0.03, rot: 0 },
    { x: -0.20, y: -0.16, z: -0.12, w: 1.60, h: 1.00, r: 0.06, t: 0.04, rot: -7 }] },
  /* two piles side by side, put down by hand: their books and ours */
  { id: 'akt', plates: seq(k => { const s = k % 2 ? -1 : 1, j = Math.floor(k / 2);   /* the front sheet is ours — the right pile, where the finding is */
    return about({ x: s * 0.43 + pick([0, 0, 0.03, -0.02, -0.02, 0.03], k), y: -s * 0.035 * j, z: 0.22 - 0.135 * j, w: pick([0.66, 0.66, 0.64, 0.66, 0.66, 0.62], k), h: pick([1.5, 1.5, 1.46, 1.5, 1.5, 1.44], k), r: 0.06, t: pick([0.066, 0.066, 0.03, 0.05, 0.05, 0.03], k) },
      s * 0.43, -0.78, -s * 2.6 * j + pick([0, 0, 2.4, -3.1, -1.8, 2.2], k)); }) },
  /* a contract lying open: the right page is the one that is read, the left one stands up from the spine towards the
     viewer; under each a block of pages and a cover */
  { id: 'contract', plates: [
    { x: 0.36, y: 0.04, z: 0.22, w: 0.84, h: 1.44, r: 0.035, t: 0.03, rot: 0 },
    { x: -0.48, y: 0.04, z: 0.22, w: 0.84, h: 1.44, r: 0.035, t: 0.03, rot: 0, ry: 46, hx: -0.06 },
    { x: 0.37, y: 0.03, z: 0.16, w: 0.86, h: 1.46, r: 0.035, t: 0.07, rot: 0 },
    { x: -0.49, y: 0.03, z: 0.16, w: 0.86, h: 1.46, r: 0.035, t: 0.07, rot: 0, ry: 46, hx: -0.06 },
    { x: 0.38, y: 0.02, z: 0.09, w: 0.90, h: 1.52, r: 0.05, t: 0.04, rot: 0 },
    { x: -0.51, y: 0.02, z: 0.09, w: 0.90, h: 1.52, r: 0.05, t: 0.04, rot: 0, ry: 46, hx: -0.06 }] },
  /* a seal: a disc on two toothed rosettes, two ribbons with cut ends under it */
  { id: 'cert', plates: [
    { x: 0, y: 0.20, z: 0.26, w: 1.20, h: 1.20, disc: 1, t: 0.066, rot: 0 },
    { x: 0, y: 0.20, z: 0.17, w: 1.44, h: 1.44, poly: 'rose', teeth: 16, inner: 0.92, t: 0.05, rot: 0 },
    { x: 0, y: 0.20, z: 0.09, w: 1.56, h: 1.56, poly: 'rose', teeth: 16, inner: 0.92, t: 0.05, rot: 11.25 },
    { x: -0.12, y: -0.58, z: 0.0, w: 0.21, h: 0.66, poly: 'ribbon', t: 0.03, rot: -9 },
    { x: 0.12, y: -0.58, z: -0.03, w: 0.21, h: 0.66, poly: 'ribbon', t: 0.03, rot: 9 },
    { x: 0, y: 0.20, z: -0.06, w: 1.30, h: 1.30, disc: 1, t: 0.03, rot: 0 }] }
];
/* where the front sheet stands and how the document is fitted to it */
const FIT = [{ ox: 0, oy: 0.02, s: 1.12 }, { ox: -0.02, oy: -0.40, s: 1 }, { ox: 0, oy: 0, s: 1 }, { ox: 0.36, oy: 0.04, s: 0.9 }, { ox: 0, oy: 0.20, s: 0.8 }];

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* a field of cols × rows marks, fw × fh in size, its centre at ox */
function grid(fw, fh, cols, rows, ox) { const px = fw / cols, py = fh / rows, o = ox || 0; return { fw, fh, px, py, X: c => o - fw / 2 + (c + 0.5) * px, Y: r => fh / 2 - (r + 0.5) * py }; }
const pt = (x, y, o) => Object.assign({ x, y, bx: x, by: y, ax: 0, ay: 0, az: 0, f: 0, k: 0, h: 0 }, o || {});
/* a run of marks on row r from column c0 to c1 with gaps like words */
function run(a, g, r, c0, c1, rnd, o) { let c = c0; while (c <= c1) { let len = o && o.solid ? c1 - c + 1 : 2 + Math.floor(rnd() * 5); len = Math.min(len, c1 - c + 1); for (let i = 0; i < len; i++) a.push(pt(g.X(c + i), g.Y(r), o && o.p)); c += len + 1; } }

/* the calm lattice of a face: n nodes in a rectangle or in a circle */
function latRect(n, fw, fh, ox) { const cols = Math.max(1, Math.round(Math.sqrt(n * fw / fh))), rows = Math.ceil(n / cols), a = []; for (let i = 0; i < n; i++) a.push([(ox || 0) - fw / 2 + (i % cols + 0.5) * fw / cols, fh / 2 - (Math.floor(i / cols) + 0.5) * fh / rows]); return a; }
function latDisc(n, R) {
  const nodes = t => { const a = [], m = Math.ceil(R / t) + 1; for (let i = -m; i < m; i++) for (let j = -m; j < m; j++) { const x = (i + 0.5) * t, y = (j + 0.5) * t; if (x * x + y * y <= R * R) a.push([x, y]); } return a; };
  let lo = 0.005, hi = 0.2; for (let k = 0; k < 40; k++) { const t = (lo + hi) / 2; if (nodes(t).length >= n) lo = t; else hi = t; }
  return nodes(lo).sort((p, q) => (p[0] * p[0] + p[1] * p[1]) - (q[0] * q[0] + q[1] * q[1])).slice(0, n);
}
/* a document: its marks filled up to P with marks the shape does not need (they stay in the lattice R),
   the point the proof line touches, the top and the height of the field (the check runs over it from the top) */
function doc(a, R, anchor, top, fh, seed) { const r = rng(seed); while (a.length < P) { const q = R[Math.floor(r() * R.length)]; a.push(pt(q[0], q[1], { h: 1 })); } return { A: a.slice(0, P), R, anchor, top, fh }; }
/* the document is laid on its sheet: shifted to the centre of the sheet and brought to its size */
function fit(d, f) { const X = x => f.ox + x * f.s, Y = y => f.oy + y * f.s; d.A.forEach(q => { q.x = X(q.x); q.y = Y(q.y); q.bx = X(q.bx); q.by = Y(q.by); q.ax *= f.s; q.ay *= f.s; q.az *= f.s; }); d.R = d.R.map(q => [X(q[0]), Y(q[1])]); d.anchor = { x: X(d.anchor.x), y: Y(d.anchor.y) }; d.top = Y(d.top); d.fh *= f.s; return d; }

function invoice() {
  const g = grid(1.02, 1.02, 34, 34), a = [], r = rng(11), row = (y, c0, c1, o) => run(a, g, y, c0, c1, r, o);
  row(1, 1, 12); row(1, 21, 32, { solid: 1 }); row(3, 1, 9); row(3, 21, 32, { solid: 1 });
  row(5.5, 1, 22, { solid: 1 });
  row(8, 1, 5); row(8, 7, 16, { p: { k: 1 }, solid: 1 }); row(8, 20, 31, { p: { k: 1 }, solid: 1 });
  /* the table: a strict rhythm of rows; the fourth is the one with the price above the order — it comes forward */
  for (let i = 0; i < 8; i++) {
    const y = 11 + i * 2.4, an = i === 3 ? { az: 0.06, ay: 0.006, f: 1 } : null;
    row(y, 1, 1, { solid: 1, p: an }); row(y, 3, 16 - (i % 3), { p: an }); row(y, 19, 20, { solid: 1, p: an }); row(y, 23, 26, { solid: 1, p: an }); row(y, 29, 32, { solid: 1, p: an });
    /* the gaps of this row fill up when it comes forward: the finding is one solid bar */
    if (an) for (let c = 1; c <= 32; c++) a.push(pt(g.X(c), g.Y(y), { az: 0.06, ay: 0.006, f: 1, h: 3 }));
  }
  row(30.5, 19, 25); row(30.5, 28, 32, { solid: 1 }); row(32.6, 1, 7); row(32.6, 9, 15, { p: { k: 1 }, solid: 1 });
  return doc(a, latRect(P, 1.04, 1.04), { x: g.X(9), y: g.Y(11 + 3 * 2.4) + 0.006 }, g.fh / 2, g.fh, 7);
}

function mail() {
  const g = grid(1.52, 0.86, 46, 26), a = [], r = rng(22), card = [], field = (y, c0, c1) => { for (let c = c0; c <= c1; c++) card.push([g.X(c), g.Y(y)]); };
  /* B: the card of an order — a head, three rows of fields in three columns, two rows of goods, the total */
  field(2, 1, 44);
  [6, 9, 12].forEach(y => { field(y, 1, 5); field(y, 7, 13); field(y, 17, 21); field(y, 23, 29); field(y, 33, 37); field(y, 39, 44); });
  [16.5, 19.5].forEach(y => { field(y, 1, 2); field(y, 4, 22); field(y, 26, 29); field(y, 32, 36); field(y, 39, 44); });
  field(23.5, 32, 36); field(23.5, 39, 44);
  /* the words of people (the greeting and the signature of the letter) go to two fields of the card, never to its head */
  const own = []; [6, 9].forEach(y => { for (let c = 7; c <= 13; c++) own.push([g.X(c), g.Y(y)]); });
  const rest = card.filter(q => !own.some(o => o[0] === q[0] && o[1] === q[1]));
  /* A: a letter — ragged lines, nothing aligned */
  let n = 0, np = 0;
  for (let line = 0; line < 9; line++) {
    const pii = line === 0 || line === 8, y = 2.2 + line * 2.7, end = pii ? 9 + Math.floor(r() * 6) : 38 + Math.floor(r() * 7), skew = (r() - 0.5) * 0.010;
    let c = 1 + Math.floor(r() * 2);
    while (c <= end) {
      const len = Math.min(2 + Math.floor(r() * 6), end - c + 1);
      for (let i = 0; i < len; i++) { const b = pii ? own[np++ % own.length] : rest[n++ % rest.length]; a.push(pt(g.X(c + i) + (r() - 0.5) * 0.012, g.Y(y) + (r() - 0.5) * 0.016 + skew * (c + i - 23), { bx: b[0], by: b[1], f: b[1] === g.Y(2) ? 1 : 0, k: pii ? 1 : 0 })); }
      c += len + 1;
    }
  }
  return doc(a, latRect(P, 1.54, 0.90), { x: g.X(12), y: g.Y(2) }, g.fh / 2, g.fh, 8);
}

function akt() {
  const cx = 0.43, a = [], r = rng(33), sides = [grid(0.50, 1.36, 14, 44, -cx), grid(0.50, 1.36, 14, 44, cx)], miss = 8, y0 = 8.5, dy = 2.6;
  /* two slabs: the supplier's data on the left, ours on the right; rows stand in pairs */
  sides.forEach((g, s) => {
    run(a, g, 2, 3, 10, r, { solid: 1 }); run(a, g, 4.5, 1, 12, r);
    for (let i = 0; i < 12; i++) {
      const y = y0 + i * dy;
      if (s === 1 && i === miss) {
        /* our row is not there: its marks go away, and a dashed frame stands in its place — here a row should be */
        const x0 = g.X(1) - g.px * 0.7, x1 = g.X(12) + g.px * 0.7, hh = g.py * 1.15, st = g.px * 0.62, nx = Math.round((x1 - x0) / st), ny = 3;
        [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12].forEach(c => a.push(pt(g.X(c), g.Y(y), { h: 2 })));
        for (let k = 0; k <= nx; k++) if (k % 4 !== 3) { const x = x0 + (x1 - x0) * k / nx; a.push(pt(x, g.Y(y) + hh, { az: 0.03, f: 1, h: 3 })); a.push(pt(x, g.Y(y) - hh, { az: 0.03, f: 1, h: 3 })); }
        for (let k = 1; k < ny; k++) { const yy = g.Y(y) - hh + 2 * hh * k / ny; a.push(pt(x0, yy, { az: 0.03, f: 1, h: 3 })); a.push(pt(x1, yy, { az: 0.03, f: 1, h: 3 })); }
        continue;
      }
      run(a, g, y, 1, 4, r, { solid: 1 }); run(a, g, y, 6, 12, r, { solid: 1 });
    }
    run(a, g, 41.5, 2, 9, r, { p: { k: 1 }, solid: 1 });
  });
  return doc(a, latRect(P / 2, 0.56, 1.40, -cx).concat(latRect(P / 2, 0.56, 1.40, cx)), { x: sides[1].X(6.5), y: sides[1].Y(y0 + miss * dy) }, 0.68, 1.36, 9);
}

function contract() {
  const g = grid(0.80, 1.54, 24, 48), a = [], r = rng(44), mid = 29.8;
  run(a, g, 2, 7, 16, r, { solid: 1 });
  /* a dense block of clauses; a slit opens through clause 6.2 (its five lines), widest in the middle */
  for (let y = 5; y <= 45.5; y += 1.55) {
    if (Math.abs(y - 14.3) < 0.4 || Math.abs(y - 25.15) < 0.4 || Math.abs(y - 34.45) < 0.4) continue;
    const crack = y > 26 && y < 33.5, end = !crack && r() < 0.2 ? 12 + Math.floor(r() * 8) : 22, hit = Math.abs(y - mid) < 0.8;
    let c = 1;
    while (c <= end) {
      const len = hit ? end - c + 1 : Math.min(3 + Math.floor(r() * 6), end - c + 1);
      for (let i = 0; i < len; i++) {
        const col = c + i, dd = col - (11.5 - (y - mid) * 0.9), wide = 0.45 + 0.55 * Math.max(0, 1 - Math.abs(y - mid) / 4.5), push = Math.max(0, 3.2 - Math.abs(dd)) / 3.2;
        a.push(pt(g.X(col), g.Y(y), hit ? { ax: 0.05, az: 0.03, f: 1 } : (y < 8 && col > 5 && col < 18 ? { k: 1 } : null)));
      }
      c += len + 1;
    }
  }
  return doc(a, latRect(P, 0.86, 1.56), { x: g.X(11.3), y: g.Y(mid) }, g.fh / 2, g.fh, 10);
}

function cert() {
  const a = [], radii = [], deg2 = Math.PI / 180, out = 8;
  for (let i = 0; i <= out; i++) radii.push(0.15 + i * 0.064);
  /* the rings of a seal; the outer one breaks at the upper right */
  radii.forEach((rad, ri) => {
    if (ri !== out && ri !== out - 1 && ri !== 4) return;
    const n = Math.round(rad * 2 * Math.PI / 0.03);
    for (let i = 0; i < n; i++) {
      const an = i / n * Math.PI * 2, x = Math.cos(an) * rad, y = Math.sin(an) * rad, deg = an / deg2;
      if (ri >= out - 1 && deg > 22 && deg < 70) a.push(pt(x, y, { ax: Math.cos(an) * 0.075, ay: Math.sin(an) * 0.075, az: 0.02, f: 1 }));
      else a.push(pt(x, y, null));
    }
  });
  /* the name and the signature in the middle of the seal */
  for (let c = -4; c <= 4; c++) a.push(pt(c * 0.028, 0.034, { k: 1 }));
  for (let c = -3; c <= 3; c++) a.push(pt(c * 0.028, -0.034, { k: 1 }));
  return doc(a, latDisc(P, 0.715), { x: Math.cos(46 * deg2) * radii[out], y: Math.sin(46 * deg2) * radii[out] }, 0.72, 1.44, 11);
}

export function buildDocs() { return [invoice(), mail(), akt(), contract(), cert()].map((d, i) => fit(d, FIT[i])); }
