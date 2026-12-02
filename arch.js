/* v18 «Монолит» — five faces, five shapes of a task.

   A face of the monolith is a field of P particles. At rest every face is the same calm lattice. When a face turns to
   the viewer its particles flow into the shape of the document, and the shape itself says what kind of task it is:
     invoice  — the rhythm of table rows; one row comes forward: the price that is above the order;
     mail     — a loose cloud of a letter that snaps into the neat card of an order in 1С;
     akt      — two columns side by side (their data and ours); in one place our column has a gap;
     contract — a dense block of text; one clause pulls apart like a crack;
     cert     — the rings of a seal; the outer ring breaks.
   Nothing here is readable text. The proof (two lines of real data) stands beside the figure in a callout.

   A particle: x, y — its place in the shape A (face units: x −0.44…0.44, y −0.68…0.68); bx, by — its place in the
   second shape B (the mail only); ax, ay, az — where the anomaly moves it; f — 1 if it belongs to the anomaly;
   k — 1 if it is a piece of personal data (turns into a dark tape); h — 1 if the shape does not need it (it fades). */

export const P = 1400, COLS = 28, ROWS = 50, FW = 0.88, FH = 1.36;
const PX = FW / COLS, PY = FH / ROWS;

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const X = c => -FW / 2 + (c + 0.5) * PX, Y = r => FH / 2 - (r + 0.5) * PY;
const pt = (x, y, o) => Object.assign({ x, y, bx: x, by: y, ax: 0, ay: 0, az: 0, f: 0, k: 0, h: 0 }, o || {});
function pad(a) { const r = rng(a.length + 7); while (a.length < P) a.push(pt((r() - 0.5) * FW, (r() - 0.5) * FH, { h: 1 })); return a.slice(0, P); }
/* a run of marks on row r from column c0 to c1 with gaps like words */
function run(a, r, c0, c1, rnd, o) { let c = c0; while (c <= c1) { let len = o && o.solid ? c1 - c + 1 : 2 + Math.floor(rnd() * 5); len = Math.min(len, c1 - c + 1); for (let i = 0; i < len; i++) a.push(pt(X(c + i), Y(r), o && o.p)); c += len + 1; } }

function invoice() {
  const a = [], r = rng(11);
  run(a, 3, 1, 12, r); run(a, 3, 17, 26, r, { solid: 1 }); run(a, 5, 1, 9, r); run(a, 5, 17, 26, r, { solid: 1 });
  run(a, 8, 1, 18, r, { solid: 1 });
  run(a, 11, 1, 5, r); run(a, 11, 7, 14, r, { p: { k: 1 }, solid: 1 }); run(a, 11, 17, 25, r, { p: { k: 1 }, solid: 1 });
  /* the table: a strict rhythm of rows; row 4 of them is the one with the price above the order */
  for (let i = 0; i < 9; i++) {
    const row = 15 + i * 3, an = i === 3 ? { az: 0.06, ay: 0.013, f: 1 } : null;
    run(a, row, 1, 1, r, { solid: 1, p: an }); run(a, row, 3, 13 - (i % 3), r, { p: an }); run(a, row, 16, 17, r, { solid: 1, p: an }); run(a, row, 20, 22, r, { solid: 1, p: an }); run(a, row, 24, 26, r, { solid: 1, p: an });
  }
  run(a, 43, 16, 21, r); run(a, 43, 23, 26, r, { solid: 1 }); run(a, 46, 1, 6, r); run(a, 46, 8, 13, r, { p: { k: 1 }, solid: 1 });
  return at(pad(a), X(9), Y(24) + 0.013);
}

function mail() {
  const a = [], r = rng(22);
  /* A: a letter — ragged lines, nothing aligned; B: the card of an order — fields in two columns and two rows of goods */
  const card = []; const field = (row, c0, c1) => { for (let c = c0; c <= c1; c++) card.push([X(c), Y(row)]); };
  field(6, 1, 26);
  [[11, 1, 5], [11, 7, 12], [11, 15, 19], [11, 21, 26], [15, 1, 5], [15, 7, 12], [15, 15, 19], [15, 21, 26], [19, 1, 5], [19, 7, 12], [19, 15, 19], [19, 21, 26]].forEach(q => field(q[0], q[1], q[2]));
  for (const row of [26, 30]) { field(row, 1, 2); field(row, 4, 14); field(row, 17, 19); field(row, 21, 23); field(row, 25, 26); }
  field(36, 15, 19); field(36, 21, 26);
  let n = 0;
  for (let line = 0; line < 15; line++) {
    const row = 5 + line * 2.6, end = 8 + Math.floor(r() * 18), skew = (r() - 0.5) * 0.02;
    let c = 1 + Math.floor(r() * 2);
    while (c <= end) {
      let len = Math.min(2 + Math.floor(r() * 6), end - c + 1);
      for (let i = 0; i < len; i++) {
        const b = card[n % card.length]; n++;
        a.push(pt(X(c + i) + (r() - 0.5) * 0.016, Y(row) + (r() - 0.5) * 0.02 + skew * (c + i - 14), { bx: b[0], by: b[1], f: b[1] === Y(6) ? 1 : 0, k: line === 0 || line === 13 ? 1 : 0 }));
      }
      c += len + 1;
    }
  }
  return at(pad(a), X(9), Y(6));
}

function akt() {
  const a = [], r = rng(33);
  run(a, 2, 9, 18, r, { solid: 1 }); run(a, 5, 2, 12, r); run(a, 5, 15, 25, r, { p: { k: 1 }, solid: 0 });
  /* two columns: the supplier's data on the left, ours on the right; rows stand in pairs */
  for (let i = 0; i < 12; i++) {
    const row = 10 + i * 3, miss = i === 8;
    run(a, row, 1, 4, r, { solid: 1 }); run(a, row, 6, 12, r, { solid: 1 });
    /* our row: in one pair it is not there — its marks move to the edges of the empty place */
    for (let c = 15; c <= 26; c++) {
      if (c === 19) continue;
      if (!miss) { a.push(pt(X(c), Y(row))); continue; }
      /* the marks of the missing row go to the edges of its place and draw a dashed frame: here a row should be */
      const k = c < 19 ? c - 15 : c - 16, x0 = X(15) - PX * 0.5, x1 = X(26) + PX * 0.5, hh = PY * 1.25;
      const e = k < 4 ? [x0 + (x1 - x0) * (k + 0.5) / 4, Y(row) + hh] : k < 8 ? [x0 + (x1 - x0) * (k - 3.5) / 4, Y(row) - hh] : k === 8 ? [x0, Y(row)] : k === 9 ? [x1, Y(row)] : [x1, Y(row) + hh];
      a.push(pt(X(c), Y(row), { ax: e[0] - X(c), ay: e[1] - Y(row), az: 0.03, f: 1 }));
    }
  }
  return at(pad(a), X(20.5), Y(34));
}

function contract() {
  const a = [], r = rng(44);
  run(a, 2, 8, 19, r, { solid: 1 });
  /* a dense block of clauses; a slit opens through clause 6.2 (its five lines), widest in the middle */
  for (let row = 5; row <= 46; row += 1.55) {
    if (Math.abs(row - 14) < 0.9 || Math.abs(row - 24.5) < 0.9 || Math.abs(row - 35) < 0.9) continue;
    const end = r() < 0.2 && !(row > 26 && row < 33.5) ? 14 + Math.floor(r() * 8) : 26, crack = row > 26 && row < 33.5;
    let c = 1;
    while (c <= end) {
      let len = Math.min(3 + Math.floor(r() * 6), end - c + 1);
      for (let i = 0; i < len; i++) {
        const col = c + i, dd = col - (13.5 - (row - 29.8) * 0.9), wide = 0.45 + 0.55 * Math.max(0, 1 - Math.abs(row - 29.8) / 4.5), push = Math.max(0, 3.2 - Math.abs(dd)) / 3.2;
        a.push(pt(X(col), Y(row), crack && push > 0 ? { ax: (dd < 0 ? -1 : 1) * push * wide * 0.058, az: 0.022, f: Math.abs(dd) < 1.7 ? 1 : 0 } : (row < 8 && col > 6 && col < 20 ? { k: 1 } : null)));
      }
      c += len + 1;
    }
  }
  return at(pad(a), X(13.2), Y(29.8));
}

function cert() {
  const a = [], r = rng(55), cy = 0.16;
  /* the rings of a seal; the outer one breaks at the upper right */
  [0.07, 0.135, 0.20, 0.265, 0.33, 0.395].forEach((rad, ri) => {
    const n = Math.round(rad * 2 * Math.PI / (PX * 0.82));
    for (let i = 0; i < n; i++) {
      const an = i / n * Math.PI * 2, x = Math.cos(an) * rad, y = cy + Math.sin(an) * rad, deg = (an * 180 / Math.PI + 360) % 360;
      if (ri === 5 && deg > 20 && deg < 72) { const e = deg < 30 || deg > 62; a.push(pt(x, y, { ax: Math.cos(an) * 0.10, ay: Math.sin(an) * 0.10 - 0.05, az: 0.02, f: e ? 1 : 0.6, h: e ? 0 : 2 })); }
      else a.push(pt(x, y, ri === 5 && (Math.abs(deg - 16) < 5 || Math.abs(deg - 76) < 5) ? { f: 1 } : null));
    }
  });
  run(a, 37, 5, 22, r, { solid: 1 }); run(a, 40, 3, 24, r); run(a, 43, 6, 21, r); run(a, 47, 3, 10, r); run(a, 47, 15, 24, r, { p: { k: 1 }, solid: 1 });
  /* the proof points into the break of the outer ring */
  return at(pad(a), Math.cos(46 * Math.PI / 180) * 0.395, cy + Math.sin(46 * Math.PI / 180) * 0.395);
}

/* where the line of the proof touches the face: every shape names the point itself */
function at(a, x, y) { a.anchor = { x, y }; return a; }
export function anomaly(a) { return a.anchor || { x: 0, y: 0 }; }
export function buildShapes() { return [invoice(), mail(), akt(), contract(), cert()]; }
export function lattice() { const a = []; for (let i = 0; i < P; i++) a.push([X(i % COLS), Y(Math.floor(i / COLS))]); return a; }
