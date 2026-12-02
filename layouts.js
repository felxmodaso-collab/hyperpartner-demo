/* v17 «Куб» — six faces of the figure as fields of blocks.

   A face is a grid of FACE x FACE blocks. Five faces carry a document: a sheet of paper (COLS x ROWS blocks, the
   proportion of an A4 page) stands a little proud of the face, every character of the document is one ink block on it.
   Nothing here is readable text and nothing pretends to be: the face shows the SHAPE of the paper (the bank block and
   the table of an invoice, the clauses of a contract, the frame and the seal of a certificate). The sixth face carries
   the mark of the company.

   Roles of a block: 0 body of the figure, 1 paper, 2 ink, 3 pale ink (labels), 5 the mark.
   Keys name the places the robot checks and the person reads (the same keys stand in data.js: checks[].k, humK).
   Personal data (names, phones, e-mails, signatures) is marked `pii`: the depersonalisation line turns these blocks
   into a dark tape before the robot gets the sheet. Company requisites stay as they are. */

export const FACE = 38, COLS = 26, ROWS = 36, C0 = 6, R0 = 1;   /* the sheet stands in the face from column C0, row R0 */

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

class Sheet {
  constructor(seed) {
    this.r = rng(seed); this.keys = {}; this.nk = 0; this.box_ = {};
    this.role = new Uint8Array(FACE * FACE); this.key = new Uint8Array(FACE * FACE); this.pii = new Uint8Array(FACE * FACE);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) this.role[(R0 + r) * FACE + C0 + c] = 1;
  }
  kid(k) { if (!k) return 0; if (!(k in this.keys)) this.keys[k] = ++this.nk; return this.keys[k]; }
  grow(k, c, r) { const b = this.box_[k] || (this.box_[k] = { c0: 99, r0: 99, c1: -1, r1: -1 }); b.c0 = Math.min(b.c0, c); b.r0 = Math.min(b.r0, r); b.c1 = Math.max(b.c1, c); b.r1 = Math.max(b.r1, r); }
  /* a place without ink of its own (the body of a table for the person to read) */
  area(k, r0, c0, r1, c1) { this.grow(k, C0 + c0, R0 + r0); this.grow(k, C0 + c1, R0 + r1); return this; }
  /* a run of text on row r from column c0 to c1 (inclusive, in sheet blocks); o: k key, pii, d pale, solid (a number: no gaps) */
  t(r, c0, c1, o = {}) {
    const key = this.kid(o.k); let c = c0;
    while (c <= c1) {
      let len = o.solid ? c1 - c + 1 : 2 + Math.floor(this.r() * 5); len = Math.min(len, c1 - c + 1);
      for (let i = 0; i < len; i++) {
        const C = C0 + c + i, R = R0 + r, q = R * FACE + C;
        this.role[q] = o.d ? 3 : 2; this.key[q] = key; this.pii[q] = o.pii ? 1 : 0;
        if (o.k) this.grow(o.k, C, R);
      }
      c += len + 1;
    }
    return this;
  }
  dot(r, c, o = {}) { const q = (R0 + r) * FACE + C0 + c; this.role[q] = o.d ? 3 : 2; return this; }
  done() {
    const boxes = {};
    for (const k in this.box_) { const b = this.box_[k]; boxes[k] = { c: (b.c0 + b.c1) / 2, r: (b.r0 + b.r1) / 2, w: b.c1 - b.c0 + 1, h: b.r1 - b.r0 + 1, c0: b.c0, c1: b.c1, r0: b.r0, r1: b.r1 }; }
    return { role: this.role, key: this.key, pii: this.pii, keys: this.keys, boxes };
  }
}

function invoice() {
  const s = new Sheet(11);
  /* the bank block of a 1С invoice */
  s.t(1, 1, 10, { k: 'bank' }).t(1, 14, 15, { d: 1 }).t(1, 17, 24, { k: 'bank', solid: 1 });
  s.t(3, 1, 7, { k: 'bank' }).t(3, 9, 12).t(3, 14, 15, { d: 1 }).t(3, 17, 24, { k: 'bank', solid: 1 });
  s.t(6, 1, 18, { k: 'title' });
  s.t(8, 1, 4, { d: 1 }).t(8, 6, 24, { k: 'seller' });
  s.t(10, 1, 4, { d: 1 }).t(10, 6, 22);
  s.t(12, 1, 5, { d: 1 }).t(12, 7, 20, { k: 'basis' });
  s.t(14, 1, 4, { d: 1 }).t(14, 6, 12, { pii: 1 }).t(14, 14, 15, { d: 1 }).t(14, 17, 24, { pii: 1 });
  /* the table: № | goods | qty | price | sum */
  s.t(17, 3, 10, { d: 1 }).t(17, 15, 16, { d: 1 }).t(17, 19, 20, { d: 1 }).t(17, 22, 24, { d: 1 });
  [19, 21, 23].forEach((r, i) => {
    s.dot(r, 1, { d: 1 }).t(r, 3, 12 - i).t(r, 15, 16, { solid: 1 });
    s.t(r, 18, 20, { solid: 1, k: i === 1 ? 'price2' : '' }).t(r, 22, 24, { solid: 1, k: i === 1 ? 'price2' : '' });
  });
  s.area('rows', 19, 3, 23, 24);
  s.t(26, 13, 18, { d: 1 }).t(26, 21, 24, { solid: 1 }).t(28, 11, 18, { d: 1 }).t(28, 20, 24, { solid: 1 });
  s.t(31, 1, 17);
  s.t(34, 1, 5, { d: 1 }).t(34, 7, 11, { pii: 1 }).t(34, 14, 18, { d: 1 }).t(34, 20, 24, { pii: 1 });
  return s.done();
}

function mail() {
  const s = new Sheet(22);
  s.t(1, 1, 2, { d: 1 }).t(1, 4, 18, { pii: 1 });
  s.t(3, 1, 3, { d: 1 }).t(3, 5, 22);
  s.t(6, 1, 8);
  s.t(8, 1, 14).t(8, 16, 20, { k: 'contract', solid: 1 }).t(8, 22, 24);
  s.t(10, 1, 10);
  s.dot(13, 1, { d: 1 }).t(13, 3, 22, { k: 'g1' });
  s.dot(15, 1, { d: 1 }).t(15, 3, 19, { k: 'g2' });
  s.t(18, 1, 6).t(18, 8, 13, { k: 'date', solid: 1 }).t(18, 15, 17).t(18, 19, 24, { k: 'wh' });
  s.t(22, 1, 8);
  s.t(24, 1, 8, { pii: 1 }).t(24, 10, 20);
  s.t(26, 1, 13, { k: 'client' }).t(26, 15, 23, { pii: 1 });
  return s.done();
}

function akt() {
  const s = new Sheet(33);
  s.t(1, 9, 16).t(3, 4, 21, { k: 'head' }).t(5, 1, 24, { k: 'head' });
  s.t(7, 1, 11).t(7, 13, 22, { pii: 1 });
  s.t(10, 2, 5, { d: 1 }).t(10, 8, 14, { d: 1 }).t(10, 17, 19, { d: 1 }).t(10, 22, 24, { d: 1 });
  /* opening balance, six operations, the last one is the sale that is not in our books */
  const rows = [['open', 0], ['ok', 1], ['ok', 0], ['ok', 1], ['ok', 1], ['ok', 0], ['r3340', 0]];
  rows.forEach((q, i) => {
    const r = 12 + i * 2;
    if (i) s.t(r, 1, 5, { solid: 1, k: q[0] });
    s.t(r, 7, 15 - (i % 3), { k: q[0] });
    if (q[1]) s.t(r, 21, 24, { solid: 1, k: q[0] }); else s.t(r, 17, 20, { solid: 1, k: q[0] });
  });
  s.t(27, 7, 15).t(27, 17, 20, { solid: 1 }).t(27, 21, 24, { solid: 1 });
  s.t(29, 7, 14).t(29, 17, 20, { solid: 1 });
  s.t(32, 1, 20);
  s.t(34, 1, 9, { d: 1 }).t(34, 11, 17, { pii: 1 });
  return s.done();
}

function contract() {
  const s = new Sheet(44);
  s.t(1, 7, 18).t(3, 1, 5, { d: 1 }).t(3, 18, 24, { d: 1 });
  s.t(5, 1, 12, { k: 'p1' }).t(5, 14, 24);
  s.t(7, 1, 5).t(7, 7, 18, { pii: 1 }).t(7, 20, 24);
  s.t(9, 1, 3).t(9, 5, 15, { pii: 1 }).t(9, 17, 24);
  s.t(12, 1, 12, { d: 1 });
  s.t(14, 1, 2, { d: 1 }).t(14, 4, 24, { k: 'pay' }).t(16, 4, 16, { k: 'pay' });
  s.t(19, 1, 14, { d: 1 });
  s.t(21, 1, 2, { d: 1 }).t(21, 4, 24, { k: 'pen61' });
  s.t(23, 1, 2, { d: 1 }).t(23, 4, 24, { k: 'pen' }).t(25, 4, 17, { k: 'pen' });
  s.t(28, 1, 2, { d: 1 }).t(28, 4, 22, { k: 'court' });
  s.t(31, 1, 8).t(31, 14, 21);
  s.t(33, 1, 9, { k: 'inn', solid: 1 }).t(33, 14, 22, { solid: 1 });
  s.t(35, 1, 6, { pii: 1 }).t(35, 14, 19, { pii: 1 });
  return s.done();
}

function cert() {
  const s = new Sheet(55);
  /* the frame of the form and the emblem of the union */
  for (let c = 0; c < COLS; c++) { s.dot(0, c, { d: 1 }); s.dot(ROWS - 1, c, { d: 1 }); }
  for (let r = 0; r < ROWS; r++) { s.dot(r, 0, { d: 1 }); s.dot(r, COLS - 1, { d: 1 }); }
  [[2, 12], [2, 13], [3, 11], [3, 14], [4, 12], [4, 13]].forEach(q => s.dot(q[0], q[1]));
  s.t(6, 5, 20).t(8, 7, 18).t(10, 3, 22, { k: 'num', solid: 1 });
  s.t(13, 2, 9, { d: 1 }).t(15, 2, 23);
  s.t(17, 2, 8, { d: 1 }).t(19, 2, 23, { k: 'maker' });
  s.t(21, 2, 8, { d: 1 }).t(23, 2, 23, { k: 'product' }).t(25, 2, 15, { k: 'product' });
  s.t(27, 2, 10, { d: 1 }).t(27, 12, 19, { k: 'code', solid: 1 });
  s.t(30, 3, 22, { k: 'term' });
  s.t(33, 2, 10, { d: 1 }).t(33, 14, 22, { pii: 1 });
  return s.done();
}

/* the sixth face: the mark of HyperPartner, two chevrons */
function mark() {
  const role = new Uint8Array(FACE * FACE), key = new Uint8Array(FACE * FACE), pii = new Uint8Array(FACE * FACE);
  const cy = (FACE - 1) / 2;
  for (let r = 6; r < FACE - 6; r++) {
    const d = Math.abs(r - cy);
    for (const x0 of [8, 18]) { const tip = x0 + 12 - d * 0.9; for (let c = Math.round(tip - 5); c <= Math.round(tip); c++) if (c >= 0 && c < FACE) role[r * FACE + c] = 5; }
  }
  return { role, key, pii, keys: {}, boxes: {} };
}

export function buildFaces() { return [invoice(), mail(), akt(), contract(), cert(), mark()]; }
