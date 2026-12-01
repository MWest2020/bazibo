// Blokkenregen (Block Rain): the rules, pure (tested in tests/blokken.test.js). Chunky shapes fall
// slowly into a narrow well; a full row of blocks floats away. Nothing is ever lost: when a new shape
// has no room at the top, the whole well gently empties and play goes on (`helps` counts it, and
// only that costs a star). The fall never speeds up: every age falls at FALL_MS, harder by the board
// and the shapes, never by speed.
//
// A state is a plain object: { age, w, h, board (w*h numbers: 0 empty, else a block), piece, next,
// bag, seed (the rng's state), rows (rows cleared), helps, done }. Every function returns a new
// state (the old one is never changed), so the controller can keep the one before for its animation.
//
// A block on the board is `kind index + 1`, plus FACE when it is the shape's face (one block of
// every shape carries the little face, so a fallen shape stays a friend).

export const FALL_MS = 1000; // one row a second, for every age, never faster
export const FACE = 100;

// The shapes, as squares in their own little box ([x, y], y down). Our own set: twos and threes for
// the youngest, a few fours and a five (the bridge) for the oldest; the face sits on `face`.
export const SHAPES = Object.freeze({
  duo: { cells: [[0, 0], [1, 0]], face: 0 },
  trio: { cells: [[0, 0], [1, 0], [2, 0]], face: 1 },
  hoek: { cells: [[0, 0], [0, 1], [1, 1]], face: 1 },
  blok: { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], face: 2 },
  paal: { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], face: 1 },
  berg: { cells: [[1, 0], [0, 1], [1, 1], [2, 1]], face: 2 },
  laars: { cells: [[0, 0], [0, 1], [0, 2], [1, 2]], face: 1 },
  trap: { cells: [[1, 0], [2, 0], [0, 1], [1, 1]], face: 3 },
  brug: { cells: [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]], face: 3 },
});
export const SHAPE_IDS = Object.freeze(Object.keys(SHAPES));

// Per age: the well (narrow for little hands), the shapes and how many rows make a round.
export const AGES = Object.freeze({
  a3: Object.freeze({ w: 6, h: 10, shapes: Object.freeze(['duo', 'trio', 'hoek']), goal: 5 }),
  a6: Object.freeze({ w: 7, h: 12, shapes: Object.freeze(['duo', 'trio', 'hoek', 'blok', 'berg']), goal: 8 }),
  a8: Object.freeze({ w: 8, h: 14, shapes: Object.freeze(['trio', 'hoek', 'blok', 'paal', 'berg', 'laars', 'trap', 'brug']), goal: 12 }),
});
export const AGE_IDS = Object.freeze(Object.keys(AGES));

/** Stars count only the times the well had to be emptied for you; never time. */
export const starsFor = (helps) => (helps === 0 ? 3 : helps === 1 ? 2 : 1);

// ---------- randomness: a seeded generator kept in the state as a number ----------

function next32(a) {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [a, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

/** A shuffled bag of the age's shapes (each once): no long wait for a shape you need. */
function fillBag(shapes, seed) {
  const bag = shapes.slice();
  let a = seed;
  for (let i = bag.length - 1; i > 0; i--) {
    let r;
    [a, r] = next32(a);
    const j = Math.floor(r * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return { bag, seed: a };
}

function drawShape(st) {
  let { bag, seed } = st;
  if (!bag.length) ({ bag, seed } = fillBag(AGES[st.age].shapes, seed));
  return { kind: bag[0], bag: bag.slice(1), seed };
}

// ---------- shapes in the well ----------

/** The squares of a shape turned `rot` quarter turns clockwise, moved so the box starts at 0, 0. */
export function cellsOf(kind, rot = 0) {
  let cells = SHAPES[kind].cells.map(([x, y]) => [x, y]);
  for (let k = 0; k < ((rot % 4) + 4) % 4; k++) {
    const h = Math.max(...cells.map((c) => c[1]));
    cells = cells.map(([x, y]) => [h - y, x]);
  }
  return cells;
}

export const sizeOf = (cells) => [Math.max(...cells.map((c) => c[0])) + 1, Math.max(...cells.map((c) => c[1])) + 1];

/** The board squares a piece covers (index y*w+x), or null when a square is outside the well. */
export function squares(st, piece) {
  const out = [];
  for (const [cx, cy] of cellsOf(piece.kind, piece.rot)) {
    const x = piece.x + cx;
    const y = piece.y + cy;
    if (x < 0 || x >= st.w || y >= st.h) return null;
    if (y < 0) continue; // above the top is free air
    out.push(y * st.w + x);
  }
  return out;
}

export function fits(st, piece) {
  const sq = squares(st, piece);
  return !!sq && sq.every((i) => st.board[i] === 0);
}

function spawnPiece(st, kind) {
  const [pw] = sizeOf(cellsOf(kind, 0));
  return { kind, rot: 0, x: Math.floor((st.w - pw) / 2), y: 0 };
}

/** A new round for this age. */
export function newGame(age, seed = 1) {
  const a = AGES[age];
  if (!a) throw new Error(`no age ${age}`);
  let st = { age, w: a.w, h: a.h, goal: a.goal, board: new Array(a.w * a.h).fill(0), piece: null, next: null, bag: [], seed: seed >>> 0 || 1, rows: 0, helps: 0, done: false, pieces: 0 };
  let d = drawShape(st);
  st = { ...st, bag: d.bag, seed: d.seed };
  const first = d.kind;
  d = drawShape(st);
  st = { ...st, bag: d.bag, seed: d.seed, next: d.kind };
  return { ...st, piece: spawnPiece(st, first) };
}

/** One square left (-1) or right (+1), when there is room. */
export function move(st, dx) {
  if (!st.piece || st.done) return st;
  const p = { ...st.piece, x: st.piece.x + dx };
  return fits(st, p) ? { ...st, piece: p } : st;
}

// Kicks: a turn that bumps a wall or a block may shift a little sideways or up to fit.
const KICKS = [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [-1, -1], [1, -1]];

/** A quarter turn clockwise about the shape's middle, nudged into room if it needs to be. */
export function rotate(st) {
  if (!st.piece || st.done) return st;
  const { piece } = st;
  const [w0, h0] = sizeOf(cellsOf(piece.kind, piece.rot));
  const rot = (piece.rot + 1) % 4;
  const [w1, h1] = sizeOf(cellsOf(piece.kind, rot));
  const x = piece.x + Math.floor((w0 - w1) / 2);
  const y = piece.y + Math.floor((h0 - h1) / 2);
  for (const [dx, dy] of KICKS) {
    const p = { ...piece, rot, x: x + dx, y: Math.max(0, y + dy) };
    if (fits(st, p)) return { ...st, piece: p };
  }
  return st;
}

/** The row the piece would land on if it fell straight down now (for the shadow and the drop). */
export function landingY(st) {
  if (!st.piece) return 0;
  let p = st.piece;
  while (fits(st, { ...p, y: p.y + 1 })) p = { ...p, y: p.y + 1 };
  return p.y;
}

/** The rows that are full, top to bottom. */
export function fullRows(board, w) {
  const rows = [];
  for (let y = 0; y * w < board.length; y++) {
    let full = true;
    for (let x = 0; x < w; x++) if (!board[y * w + x]) full = false;
    if (full) rows.push(y);
  }
  return rows;
}

/** Full rows float away and every row above them drops down. */
export function clearRows(board, w, rows) {
  if (!rows.length) return board.slice();
  const gone = new Set(rows);
  const keep = [];
  for (let y = 0; y * w < board.length; y++) if (!gone.has(y)) keep.push(board.slice(y * w, y * w + w));
  const empty = new Array(rows.length * w).fill(0);
  return empty.concat(...keep);
}

/**
 * The piece stops where it is: its squares join the board, full rows float away, the next shape
 * comes. When that shape has no room, the whole well gently empties (`emptied`, one more help).
 * Returns { st, cleared (the rows that floated away, in the board before), emptied }.
 */
export function lock(st) {
  if (!st.piece || st.done) return { st, cleared: [], emptied: false };
  const board = st.board.slice();
  const k = SHAPE_IDS.indexOf(st.piece.kind) + 1;
  const sq = squares(st, st.piece) || [];
  // the face stays on its own square of the shape (cellsOf keeps the order of SHAPES' cells)
  const faceAt = (() => {
    const c = cellsOf(st.piece.kind, st.piece.rot)[SHAPES[st.piece.kind].face];
    return (st.piece.y + c[1]) * st.w + st.piece.x + c[0];
  })();
  for (const i of sq) board[i] = k + (i === faceAt ? FACE : 0);
  // a piece that stopped (partly) above the top: the well is full
  const above = cellsOf(st.piece.kind, st.piece.rot).some(([, cy]) => st.piece.y + cy < 0);
  const cleared = fullRows(board, st.w);
  let next = clearRows(board, st.w, cleared);
  const rows = st.rows + cleared.length;
  const done = rows >= st.goal;
  const d = drawShape(st);
  let out = { ...st, board: next, rows, done, bag: d.bag, seed: d.seed, next: d.kind, pieces: st.pieces + 1 };
  let piece = done ? null : spawnPiece(out, st.next);
  let emptied = false;
  if (!done && (above || !fits(out, piece))) {
    next = new Array(st.w * st.h).fill(0);
    out = { ...out, board: next, helps: st.helps + 1 };
    piece = spawnPiece(out, st.next);
    emptied = true;
  }
  return { st: { ...out, piece }, cleared, emptied };
}

/** One row down with the fall; a piece that cannot go further stops (see lock). */
export function tick(st) {
  if (!st.piece || st.done) return { st, locked: false, cleared: [], emptied: false };
  const p = { ...st.piece, y: st.piece.y + 1 };
  if (fits(st, p)) return { st: { ...st, piece: p }, locked: false, cleared: [], emptied: false };
  return { ...lock(st), locked: true };
}

/** Straight down to where it lands, and stop there. */
export function drop(st) {
  if (!st.piece || st.done) return { st, cleared: [], emptied: false };
  return lock({ ...st, piece: { ...st.piece, y: landingY(st) } });
}

// ---------- a sensible player (the tests and the smoke test play with it) ----------

function holesAndHeight(board, w, h) {
  let holes = 0;
  let height = 0;
  let bump = 0;
  let prev = -1;
  for (let x = 0; x < w; x++) {
    let top = h;
    for (let y = 0; y < h; y++) {
      if (board[y * w + x]) {
        if (top === h) top = y;
      } else if (top < y) holes++;
    }
    const colH = h - top;
    height += colH;
    if (prev >= 0) bump += Math.abs(colH - prev);
    prev = colH;
  }
  return { holes, height, bump };
}

/**
 * Where a careful child would put the piece: every turn and every column, scored by rows cleared,
 * holes, height and bumpiness. Returns { rot, x } (reachable from the top in an empty-enough well).
 */
export function bestPlacement(st) {
  if (!st.piece) return null;
  let best = null;
  for (let rot = 0; rot < 4; rot++) {
    const cells = cellsOf(st.piece.kind, rot);
    const [pw] = sizeOf(cells);
    for (let x = 0; x + pw <= st.w; x++) {
      const p = { kind: st.piece.kind, rot, x, y: 0 };
      if (!fits(st, p)) continue;
      const y = landingY({ ...st, piece: p });
      const board = st.board.slice();
      for (const i of squares(st, { ...p, y })) board[i] = 1;
      const rows = fullRows(board, st.w).length;
      const after = clearRows(board, st.w, fullRows(board, st.w));
      const { holes, height, bump } = holesAndHeight(after, st.w, st.h);
      const score = rows * 8 - holes * 7 - height * 0.5 - bump * 0.4 + y * 0.2;
      if (!best || score > best.score) best = { rot, x, score };
    }
  }
  return best && { rot: best.rot, x: best.x };
}
