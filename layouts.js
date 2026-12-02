/* v16 «Грани» — the five sheets as fields of glyph marks.

   A sheet is a grid of COLS x ROWS cells in the proportion of an A4 page. Every character of the document is one
   small mark, rules of tables are thin strokes. Nothing here is readable text and nothing pretends to be:
   the sheet shows the SHAPE of the paper (a bank block and a table for an invoice, clauses for a contract,
   a frame and a seal for a certificate), the meaning is carried by the cards beside the object.

   Keys name the places the robot checks and the person reads (the same keys stand in data.js: checks[].k, humK).
   Personal data (full names, phones, e-mails, handwritten signatures) is marked `pii`: the depersonalisation line
   covers these runs with a mask before the robot gets the sheet. Company requisites stay visible. */

export const COLS = 40, ROWS = 56;
export const SW = 0.94, SH = 1.33;           /* the sheet in world units, 1 : 1.414 */
const CW = SW / COLS, CH = SH / ROWS;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* kinds of marks: 0 text, 1 bold, 2 dim (labels), 3 rule */
class Sheet {
  constructor(seed) { this.r = rng(seed); this.tiles = []; this.masks = []; this.keys = {}; this.nk = 0; this.box_ = {}; }
  kid(k) { if (!k) return 0; if (!(k in this.keys)) this.keys[k] = ++this.nk; return this.keys[k]; }
  x(c) { return -SW / 2 + (c + 0.5) * CW; }
  y(r) { return SH / 2 - (r + 0.5) * CH; }
  grow(k, x0, y0, x1, y1) {
    if (!k) return; const b = this.box_[k] || (this.box_[k] = { x0: 9, y0: 9, x1: -9, y1: -9 });
    b.x0 = Math.min(b.x0, x0); b.y0 = Math.min(b.y0, y0); b.x1 = Math.max(b.x1, x1); b.y1 = Math.max(b.y1, y1);
  }
  /* a place without marks of its own (the body of a table for the person to read) */
  area(k, r0, c0, r1, c1) { this.grow(k, this.x(c0) - CW / 2, this.y(r1) - CH / 2, this.x(c1) + CW / 2, this.y(r0) + CH / 2); return this; }
  /* a run of text on row r from column c0 to c1 (inclusive); o: k key, pii, b bold, d dim, solid (a number: no gaps) */
  t(r, c0, c1, o = {}) {
    const kind = o.b ? 1 : o.d ? 2 : 0, key = this.kid(o.k), h = CH * (kind === 1 ? 0.74 : kind === 2 ? 0.4 : 0.48);
    let pii = 0;
    if (o.pii) {
      const pad = CW * 0.35, x0 = this.x(c0) - CW / 2 - pad, x1 = this.x(c1) + CW / 2 + pad;
      this.masks.push({ x: (x0 + x1) / 2, y: this.y(r), w: x1 - x0, h: CH * 1.02, v: (r + 0.5) / ROWS });
      pii = this.masks.length;
    }
    let c = c0;
    while (c <= c1) {
      let len = o.solid ? c1 - c + 1 : 2 + Math.floor(this.r() * 6);
      len = Math.min(len, c1 - c + 1);
      for (let i = 0; i < len; i++) {
        const X = this.x(c + i), Y = this.y(r);
        this.tiles.push({ x: X, y: Y, w: CW * 0.72, h, key, kind, pii, v: (r + 0.5) / ROWS, rnd: this.r() });
        if (o.k) this.grow(o.k, X - CW / 2, Y - CH / 2, X + CW / 2, Y + CH / 2);
      }
      c += len + 1;
    }
    return this;
  }
  /* rules stand on cell borders: r and c are borders (0..ROWS, 0..COLS) */
  h(r, c0, c1, thick) { const y = SH / 2 - r * CH; this.tiles.push({ x: -SW / 2 + (c0 + c1) / 2 * CW, y, w: (c1 - c0) * CW, h: CH * (thick ? 0.16 : 0.07), key: 0, kind: 3, pii: 0, v: r / ROWS, rnd: this.r() }); return this; }
  v(c, r0, r1) { const x = -SW / 2 + c * CW; this.tiles.push({ x, y: SH / 2 - (r0 + r1) / 2 * CH, w: CW * 0.07, h: (r1 - r0) * CH, key: 0, kind: 3, pii: 0, v: (r0 + r1) / 2 / ROWS, rnd: this.r() }); return this; }
  box(r0, c0, r1, c1) { return this.h(r0, c0, c1).h(r1, c0, c1).v(c0, r0, r1).v(c1, r0, r1); }
  /* a seal: a ring of marks around row rc, column cc */
  ring(rc, cc, rad, n = 26) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, X = this.x(cc) + Math.cos(a) * rad * CW, Y = this.y(rc) + Math.sin(a) * rad * CH;
      this.tiles.push({ x: X, y: Y, w: CW * 0.5, h: CH * 0.4, key: 0, kind: 2, pii: 0, v: 0.5 - Y / SH, rnd: this.r() });
    }
    return this;
  }
  done() {
    const boxes = {};
    for (const k in this.box_) { const b = this.box_[k]; boxes[k] = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, w: b.x1 - b.x0, h: b.y1 - b.y0 }; }
    return { tiles: this.tiles, masks: this.masks, keys: this.keys, boxes };
  }
}

function invoice() {
  const s = new Sheet(11);
  /* the bank block of a 1С invoice */
  s.box(3, 3, 8, 37).h(5, 3, 23).v(23, 3, 8).v(27, 3, 8);
  s.t(3, 4, 17, { k: 'bank' }).t(4, 4, 10, { d: 1 }).t(5, 4, 11, { k: 'bank' }).t(5, 13, 20).t(6, 4, 14).t(7, 4, 9, { d: 1 });
  s.t(3, 24, 25, { d: 1 }).t(3, 28, 35, { k: 'bank', solid: 1 }).t(4.6, 24, 25, { d: 1 }).t(4.6, 28, 36, { k: 'bank', solid: 1 }).t(6.2, 24, 25, { d: 1 }).t(6.2, 28, 36, { k: 'bank', solid: 1 });
  s.t(10, 3, 30, { b: 1, k: 'title' }).h(11.6, 3, 37, 1);
  s.t(13, 3, 9, { d: 1 }).t(13, 11, 35, { k: 'seller' }).t(14.2, 11, 28, { k: 'seller' });
  s.t(16, 3, 10, { d: 1 }).t(16, 11, 35).t(17.2, 11, 26);
  s.t(19, 3, 10, { d: 1 }).t(19, 11, 30, { k: 'basis' });
  s.t(21, 3, 9, { d: 1 }).t(21, 11, 22, { pii: 1 }).t(21, 24, 26, { d: 1 }).t(21, 28, 36, { pii: 1 });
  /* the table: № | goods | qty | unit | price | sum */
  s.box(23, 3, 31, 37).h(25, 3, 37).h(27, 3, 37).h(29, 3, 37).v(5, 23, 31).v(22, 23, 31).v(26, 23, 31).v(29, 23, 31).v(33, 23, 31);
  s.t(23.5, 9, 18, { d: 1 }).t(23.5, 23, 24, { d: 1 }).t(23.5, 30, 31, { d: 1 }).t(23.5, 34, 35, { d: 1 });
  [25.5, 27.5, 29.5].forEach((r, i) => {
    s.t(r, 3.5, 3.5, { d: 1 }).t(r, 6, 19 - i * 2).t(r, 23, 24, { solid: 1 }).t(r, 27, 27, { d: 1 });
    s.t(r, 30, 32, { solid: 1, k: i === 1 ? 'price2' : '' }).t(r, 34, 36, { solid: 1 });
  });
  s.area('rows', 25, 5, 30, 36);
  s.t(32.5, 24, 29, { d: 1 }).t(32.5, 33, 36, { solid: 1 }).t(33.8, 19, 29, { d: 1 }).t(33.8, 33, 36, { solid: 1 }).t(35.2, 21, 29, { b: 1 }).t(35.2, 32, 36, { b: 1, solid: 1 });
  s.t(37.6, 3, 24).t(39, 3, 30, { b: 1 }).h(41, 3, 37, 1);
  s.t(43.5, 3, 11).h(44.5, 12, 19).t(43.5, 13, 18, { pii: 1 }).t(43.5, 21, 27).h(44.5, 28, 36).t(43.5, 29, 35, { pii: 1 });
  s.ring(48.5, 28, 3.3);
  return s.done();
}

function mail() {
  const s = new Sheet(22);
  s.t(4, 3, 5, { d: 1 }).t(4, 7, 30, { pii: 1 });
  s.t(6, 3, 6, { d: 1 }).t(6, 8, 33, { b: 1 }).h(8, 3, 37);
  s.t(10.5, 3, 13);
  s.t(13.5, 3, 24).t(13.5, 26, 31, { k: 'contract', solid: 1 }).t(13.5, 33, 36).t(14.8, 3, 16);
  s.t(17.6, 3, 3, { d: 1 }).t(17.6, 5, 33, { k: 'g1' }).t(19.4, 3, 3, { d: 1 }).t(19.4, 5, 29, { k: 'g2' });
  s.t(22.4, 3, 10).t(22.4, 12, 20, { k: 'date', solid: 1 }).t(22.4, 22, 27).t(22.4, 29, 36, { k: 'wh' });
  s.t(26.4, 3, 13);
  s.t(28.2, 3, 13, { pii: 1 }).t(28.2, 15, 31);
  s.t(30, 3, 21, { k: 'client' }).t(30, 23, 34, { pii: 1 });
  return s.done();
}

function akt() {
  const s = new Sheet(33);
  s.t(3, 15, 24, { b: 1 }).t(5, 7, 32, { k: 'head' }).t(6.3, 10, 29, { k: 'head' });
  s.t(9, 3, 36, { k: 'head' }).t(10.3, 3, 19).t(10.3, 21, 33, { pii: 1 }).t(11.6, 3, 36).t(12.9, 3, 22);
  s.box(15, 3, 35, 37).v(10, 15, 35).v(25, 15, 35).v(31, 15, 35).h(17, 3, 37);
  s.t(15.5, 5, 8, { d: 1 }).t(15.5, 13, 21, { d: 1 }).t(15.5, 26, 29, { d: 1 }).t(15.5, 32, 35, { d: 1 });
  /* opening balance, six operations, the last one is the sale that is not in our books */
  const rows = [['open', 0, 1], ['ok', 1, 0], ['ok', 0, 1], ['ok', 1, 0], ['ok', 1, 0], ['ok', 0, 1], ['r3340', 0, 1]];
  rows.forEach((q, i) => {
    const r = 17.5 + i * 2; s.h(19 + i * 2, 3, 37);
    if (i) s.t(r, 4, 8, { solid: 1, k: q[0] });
    s.t(r, 11, 22 - (i % 3), { k: q[0] });
    if (q[2]) s.t(r, 26, 30, { solid: 1, k: q[0] }); else s.t(r, 32, 36, { solid: 1, k: q[0] });
  });
  s.t(31.5, 11, 23, { b: 1 }).t(31.5, 26, 30, { b: 1, solid: 1 }).t(31.5, 32, 36, { b: 1, solid: 1 }).h(33, 3, 37).t(33.5, 11, 22, { b: 1 }).t(33.5, 26, 30, { b: 1, solid: 1 });
  s.t(37.5, 3, 34).t(38.9, 3, 28, { b: 1 });
  s.t(43, 3, 15).h(44, 17, 27).t(43, 18, 26, { pii: 1 }).t(45.2, 4, 6, { d: 1 });
  return s.done();
}

function contract() {
  const s = new Sheet(44);
  s.t(3, 3, 14, { d: 1 }).t(5.5, 10, 29, { b: 1 }).t(8, 3, 9).t(8, 27, 36);
  s.t(10.5, 3, 19, { k: 'p1' }).t(10.5, 21, 36).t(11.7, 3, 12).t(11.7, 14, 30, { pii: 1 }).t(11.7, 32, 36);
  s.t(12.9, 3, 36).t(14.1, 3, 8).t(14.1, 10, 26, { pii: 1 }).t(14.1, 28, 36).t(15.3, 3, 25);
  s.t(17.6, 3, 22, { b: 1 });
  s.t(19.2, 3, 4, { d: 1 }).t(19.2, 6, 36, { k: 'pay' }).t(20.4, 6, 36, { k: 'pay' }).t(21.6, 6, 18, { k: 'pay' });
  s.t(23.8, 3, 24, { b: 1 });
  s.t(25.4, 3, 4, { d: 1 }).t(25.4, 6, 36, { k: 'pen61' }).t(26.6, 6, 36, { k: 'pen61' }).t(27.8, 6, 30, { k: 'pen61' });
  s.t(29.4, 3, 4, { d: 1 }).t(29.4, 6, 36, { k: 'pen' }).t(30.6, 6, 36, { k: 'pen' }).t(31.8, 6, 22, { k: 'pen' });
  s.t(34, 3, 21, { b: 1 });
  s.t(35.6, 3, 4, { d: 1 }).t(35.6, 6, 36, { k: 'court' }).t(36.8, 6, 16, { k: 'court' });
  s.t(39, 3, 27, { b: 1 });
  s.t(40.8, 3, 11, { b: 1 }).t(40.8, 21, 30, { b: 1 }).t(42.1, 3, 17).t(42.1, 21, 35).t(43.3, 3, 15, { k: 'inn', solid: 1 }).t(43.3, 21, 33, { solid: 1 }).t(44.5, 3, 16).t(44.5, 21, 34);
  s.t(46.7, 3, 15, { d: 1 }).t(46.7, 21, 33, { d: 1 });
  s.h(49.2, 3, 9).t(48.2, 11, 18, { pii: 1 }).h(49.2, 21, 27).t(48.2, 29, 36, { pii: 1 });
  return s.done();
}

function cert() {
  const s = new Sheet(55);
  s.box(2, 2, 54, 38).box(2.8, 2.8, 53.2, 37.2);
  s.ring(6.4, 19.5, 2.5, 22);
  s.t(10, 9, 30, { b: 1 }).t(11.8, 11, 28, { b: 1 }).t(13.8, 8, 31, { k: 'num', solid: 1 }).t(15.2, 14, 25, { d: 1 });
  s.t(17.6, 5, 18, { d: 1 }).t(18.8, 5, 34).t(20, 5, 30);
  s.t(21.8, 5, 13, { d: 1 }).t(23, 5, 34).t(24.2, 5, 27);
  s.t(26, 5, 15, { d: 1 }).t(27.2, 5, 34, { k: 'maker' }).t(28.4, 5, 16, { k: 'maker' });
  s.t(30.2, 5, 14, { d: 1 }).t(31.4, 5, 34, { k: 'product' }).t(32.6, 5, 34, { k: 'product' }).t(33.8, 5, 22, { k: 'product' });
  s.t(35.6, 5, 20, { d: 1 }).t(36.8, 5, 14, { k: 'code', solid: 1 });
  s.t(38.6, 5, 24, { d: 1 }).t(39.8, 5, 34).t(41, 5, 18);
  s.t(42.8, 5, 30, { d: 1 }).t(44, 5, 34).t(45.2, 5, 26);
  s.h(47, 5, 35).t(47.7, 7, 32, { b: 1, k: 'term' }).h(49.4, 5, 35);
  s.t(50, 5, 20).h(51, 22, 27).t(50, 29, 35, { pii: 1 });
  s.t(51.6, 5, 16).h(52.5, 22, 27).t(51.6, 29, 35, { pii: 1 });
  return s.done();
}

export function buildSheets() { return [invoice(), mail(), akt(), contract(), cert()]; }
