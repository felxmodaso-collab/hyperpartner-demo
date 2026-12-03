/* v19 «Метаморф» — five solids, five documents.

   Every document has its own solid and its own face. A solid is a silhouette (what is seen from the front) pushed to a
   depth; the silhouette itself is the face on which the particles lay the document out:
     invoice  — a cube, a square face: the strict rhythm of a table, one row comes forward (the price above the order);
     mail     — a wide low slab, a card: the loose lines of a letter snap into the card of an order in 1С;
     akt      — two tall slabs side by side, two parties: their rows stand in pairs, in ours one row is not there;
     contract — a tall stele, a page: a dense block of text, a slit opens through one clause;
     cert     — a disc, a seal: rings, the outer one is broken.
   Nothing here is readable text. The proof (two lines of real data) stands beside the figure in a callout.

   Face coordinates: x to the right, y up, the centre of the face is 0,0 (the figure mirrors x for the faces that look
   back, so every document is laid out as it is read).
   A particle of a document: x, y — its place in the shape; bx, by — its place in the second shape (the mail only);
   ax, ay, az — where the anomaly moves it; f — 1 if it belongs to the anomaly; k — 1 if it is a piece of personal
   data (turns into a dark tape); h — 1 if the shape does not need it (it stays in the lattice), 2 — it goes away
   with the anomaly, 3 — it is not seen until the anomaly and comes with it. */

export const P = 1400;

/* kind: rrect — a rounded rectangle w × h; twin — two of them, sw wide, gap apart; disc — a circle of radius R. d — the depth */
export const SHAPES = [
  { id: 'invoice', kind: 'rrect', w: 1.22, h: 1.22, d: 1.22, r: 0.07 },
  { id: 'mail', kind: 'rrect', w: 1.74, h: 1.06, d: 0.46, r: 0.10 },
  { id: 'akt', kind: 'twin', sw: 0.66, h: 1.56, gap: 0.20, d: 0.62, r: 0.06 },
  { id: 'contract', kind: 'rrect', w: 0.98, h: 1.74, d: 0.40, r: 0.05 },
  { id: 'cert', kind: 'disc', R: 0.80, d: 0.40 }
];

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
  return doc(a, latRect(P, 1.08, 1.08), { x: g.X(9), y: g.Y(11 + 3 * 2.4) + 0.006 }, g.fh / 2, g.fh, 7);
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
  return doc(a, latRect(P, 1.60, 0.92), { x: g.X(12), y: g.Y(2) }, g.fh / 2, g.fh, 8);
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
  return doc(a, latRect(P / 2, 0.56, 1.42, -cx).concat(latRect(P / 2, 0.56, 1.42, cx)), { x: sides[1].X(6.5), y: sides[1].Y(y0 + miss * dy) }, 0.68, 1.36, 9);
}

function contract() {
  const g = grid(0.80, 1.54, 24, 48), a = [], r = rng(44), mid = 29.8;
  run(a, g, 2, 7, 16, r, { solid: 1 });
  /* a dense block of clauses; a slit opens through clause 6.2 (its five lines), widest in the middle */
  for (let y = 5; y <= 45.5; y += 1.55) {
    if (Math.abs(y - 14.3) < 0.4 || Math.abs(y - 25.15) < 0.4 || Math.abs(y - 34.45) < 0.4) continue;
    const crack = y > 26 && y < 33.5, end = !crack && r() < 0.2 ? 12 + Math.floor(r() * 8) : 22;
    let c = 1;
    while (c <= end) {
      const len = Math.min(3 + Math.floor(r() * 6), end - c + 1);
      for (let i = 0; i < len; i++) {
        const col = c + i, dd = col - (11.5 - (y - mid) * 0.9), wide = 0.45 + 0.55 * Math.max(0, 1 - Math.abs(y - mid) / 4.5), push = Math.max(0, 3.2 - Math.abs(dd)) / 3.2;
        a.push(pt(g.X(col), g.Y(y), crack && push > 0 ? { ax: (dd < 0 ? -1 : 1) * push * wide * 0.085, az: 0.022, f: Math.abs(dd) < 1.25 ? 1 : 0 } : (y < 8 && col > 5 && col < 18 ? { k: 1 } : null)));
      }
      c += len + 1;
    }
  }
  return doc(a, latRect(P, 0.86, 1.60), { x: g.X(11.3), y: g.Y(mid) }, g.fh / 2, g.fh, 10);
}

function cert() {
  const a = [], radii = [], deg2 = Math.PI / 180, out = 8;
  for (let i = 0; i <= out; i++) radii.push(0.15 + i * 0.064);
  /* the rings of a seal; the outer one breaks at the upper right */
  radii.forEach((rad, ri) => {
    const n = Math.round(rad * 2 * Math.PI / 0.03);
    for (let i = 0; i < n; i++) {
      const an = i / n * Math.PI * 2, x = Math.cos(an) * rad, y = Math.sin(an) * rad, deg = an / deg2;
      if (ri === out && deg > 20 && deg < 72) { const e = deg < 30 || deg > 62; a.push(pt(x, y, { ax: Math.cos(an) * 0.10, ay: Math.sin(an) * 0.10 - 0.05, az: 0.02, f: e ? 1 : 0.6, h: e ? 0 : 2 })); }
      else a.push(pt(x, y, ri === out && (Math.abs(deg - 16) < 5 || Math.abs(deg - 76) < 5) ? { f: 1 } : null));
    }
  });
  /* the name and the signature in the middle of the seal */
  for (let c = -4; c <= 4; c++) a.push(pt(c * 0.028, 0.034, { k: 1 }));
  for (let c = -3; c <= 3; c++) a.push(pt(c * 0.028, -0.034, { k: 1 }));
  return doc(a, latDisc(P, 0.72), { x: Math.cos(46 * deg2) * radii[out], y: Math.sin(46 * deg2) * radii[out] }, 0.72, 1.44, 11);
}

export function buildDocs() { return [invoice(), mail(), akt(), contract(), cert()]; }
