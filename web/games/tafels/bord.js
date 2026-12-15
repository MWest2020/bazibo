// Tafelbord (Times board): a calm board game with the tables, the rules pure and seeded. Our own design on an
// old classroom idea (a board of products and two markers on the factors), with nothing taken from any product.
//
// The board holds every product of the factors once, from small to big, in rows. Two markers (klemmen) stand on
// the factors, one on each strip. A turn: move ONE marker to another factor, work out the sum of the two
// markers, and put your sign on that product. Three (small board) or four (big board) of your signs in a row
// (across, down or slanting) wins; a full board without a row is a draw, and everybody had a good game.
// Moving one marker at a time is what makes it a game: whatever you leave standing, the other player moves
// from. A product that is already taken cannot be chosen; if no move of one marker reaches a free square, the
// player taps any free square (never stuck). No clock: the next turn comes only after a move.
//
// Players: 0 is the child (Blokje), 1 is Bol (the computer, or a second child playing together).

import { rng, hashSeed } from './rules.js';

export { rng, hashSeed };

/** The two boards: the small one uses only the free tables (1, 2, 5 and 10), the big one all ten. */
export const BOARDS = Object.freeze({
  klein: Object.freeze({ id: 'klein', factors: Object.freeze([1, 2, 5, 10]), cols: 3, line: 3, free: true }),
  groot: Object.freeze({ id: 'groot', factors: Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), cols: 6, line: 4, free: false }),
});
export const BOARD_IDS = Object.freeze(Object.keys(BOARDS));
/** After this many taps on squares that are not the product, the right square glows (never a dead end). */
export const GLOW_AFTER = 2;

/** Every product of two factors of `factors`, once each, from small to big. */
export function productsOf(factors) {
  const set = new Set();
  for (const a of factors) for (const b of factors) set.add(a * b);
  return [...set].sort((x, y) => x - y);
}

/** The squares of a board: its products, `cols` to a row. */
export function cellsOf(boardId) {
  const b = BOARDS[boardId];
  const cells = productsOf(b.factors);
  return { cells, cols: b.cols, rows: Math.ceil(cells.length / b.cols) };
}

/** Every line of `len` squares in a grid of `rows` × `cols` (across, down and both slants), as index lists. */
export function linesOf(rows, cols, len) {
  const out = [];
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (const [dr, dc] of dirs) {
        const er = r + dr * (len - 1);
        const ec = c + dc * (len - 1);
        if (er < 0 || er >= rows || ec < 0 || ec >= cols) continue;
        const line = [];
        for (let k = 0; k < len; k++) line.push((r + dr * k) * cols + (c + dc * k));
        out.push(line);
      }
    }
  }
  return out;
}

/** A new game on `boardId`: both markers on a factor (not yet a square taken), the child first. */
export function newGame(boardId, seed) {
  const b = BOARDS[boardId] || BOARDS.klein;
  const rand = rng(seed >>> 0);
  const { cells, cols, rows } = cellsOf(b.id);
  const pick = () => b.factors[Math.floor(rand() * b.factors.length)];
  return {
    board: b.id,
    cells,
    cols,
    rows,
    line: b.line,
    owner: cells.map(() => null),
    markers: [pick(), pick()],
    turn: 0,
    moves: 0,
    winner: null, // 0, 1, or 'draw'
    won: null, // the winning line (square indexes)
    last: null, // the last move { player, index, marker, factor, free }
  };
}

export const indexOf = (g, product) => g.cells.indexOf(product);
export const isFreeSquare = (g, i) => i >= 0 && i < g.owner.length && g.owner[i] === null;

/**
 * Every move of one marker that lands on a free square: { marker (0 or 1), factor, product, index }.
 * Moving a marker to where it stands is no move.
 */
export function movesOf(g) {
  if (g.winner !== null) return [];
  const f = BOARDS[g.board].factors;
  const out = [];
  for (const m of [0, 1]) {
    const other = g.markers[1 - m];
    for (const v of f) {
      if (v === g.markers[m]) continue;
      const i = indexOf(g, v * other);
      if (isFreeSquare(g, i)) out.push({ marker: m, factor: v, product: v * other, index: i });
    }
  }
  return out;
}

/** No move of one marker reaches a free square (but the board is not full): any free square may be taken. */
export const stuck = (g) => g.winner === null && movesOf(g).length === 0 && g.owner.some((o) => o === null);

/** Two factors of the board whose product is `product`, keeping a marker that already stands on one if it can. */
export function factorsFor(g, product) {
  const f = BOARDS[g.board].factors;
  for (const m of [0, 1]) {
    const keep = g.markers[m];
    if (product % keep === 0 && f.includes(product / keep)) return m === 0 ? [keep, product / keep] : [product / keep, keep];
  }
  for (const a of f) if (product % a === 0 && f.includes(product / a)) return [a, product / a];
  return null;
}

/** The line of `player` through square `i` that is whole, or null. */
function wonLine(g, i, player) {
  for (const line of linesOf(g.rows, g.cols, g.line)) {
    if (!line.includes(i)) continue;
    if (line.every((k) => g.owner[k] === player)) return line;
  }
  return null;
}

/**
 * The player whose turn it is moves marker `marker` to `factor` and takes the product's square. Returns the new
 * game, or null if that is no move (the square taken, the factor not on the strip, the marker not moved).
 */
export function play(g, marker, factor) {
  const mv = movesOf(g).find((m) => m.marker === marker && m.factor === factor);
  if (!mv) return null;
  const markers = g.markers.slice();
  markers[marker] = factor;
  return settle(g, markers, mv.index, { marker, factor, free: false });
}

/** Stuck: the player takes free square `i` (the markers jump to two factors of it). Null when not stuck. */
export function takeFree(g, i) {
  if (!stuck(g) || !isFreeSquare(g, i)) return null;
  const markers = factorsFor(g, g.cells[i]) || g.markers.slice();
  return settle(g, markers, i, { marker: null, factor: null, free: true });
}

function settle(g, markers, i, how) {
  const owner = g.owner.slice();
  owner[i] = g.turn;
  const next = { ...g, owner, markers, moves: g.moves + 1, last: { player: g.turn, index: i, ...how } };
  const line = wonLine(next, i, g.turn);
  if (line) return { ...next, winner: g.turn, won: line };
  if (owner.every((o) => o !== null)) return { ...next, winner: 'draw' };
  return { ...next, turn: 1 - g.turn };
}

/** Squares that would give `player` a whole line right now (the free square in a line of theirs that misses one). */
function threats(g, player) {
  const out = new Set();
  for (const line of linesOf(g.rows, g.cols, g.line)) {
    const mine = line.filter((k) => g.owner[k] === player).length;
    const open = line.filter((k) => g.owner[k] === null);
    if (mine === g.line - 1 && open.length === 1) out.add(open[0]);
  }
  return out;
}

/** What one move of one marker reaches from these markers (or every free square when stuck). */
function reach(g, markers) {
  const f = BOARDS[g.board].factors;
  const out = new Set();
  for (const m of [0, 1]) {
    for (const v of f) {
      if (v === markers[m]) continue;
      const i = indexOf(g, v * markers[1 - m]);
      if (isFreeSquare(g, i)) out.add(i);
    }
  }
  if (!out.size) g.owner.forEach((o, i) => o === null && out.add(i));
  return out;
}

/**
 * Bol's move, gentle on purpose (a child who thinks a little wins most games): it sees a square that wins only
 * half the time (`spot`), never looks at what the child could do next and never blocks on purpose; otherwise a
 * move next to its own signs, or any move. Uses only what a child sees: the board and the markers.
 * Returns { marker, factor } for play(), or { free: index } for takeFree() when stuck.
 */
export function computerMove(g, rand, { spot = 0.5 } = {}) {
  if (g.winner !== null) return null;
  if (stuck(g)) {
    const free = g.owner.map((o, i) => (o === null ? i : -1)).filter((i) => i >= 0);
    const win = threats(g, g.turn);
    const w = free.find((i) => win.has(i));
    if (w !== undefined && rand() < spot) return { free: w };
    return { free: free[Math.floor(rand() * free.length)] };
  }
  const moves = movesOf(g);
  const win = threats(g, g.turn);
  const winning = moves.filter((m) => win.has(m.index));
  if (winning.length && rand() < spot) return pickOne(winning, rand);
  // a square next to one of its own signs now and then, so it plays like it means it
  const near = moves.filter((m) => neighbours(g, m.index).some((k) => g.owner[k] === g.turn));
  if (near.length && rand() < 0.5) return pickOne(near, rand);
  return pickOne(moves, rand);
}

function pickOne(list, rand) {
  const m = list[Math.floor(rand() * list.length)];
  return { marker: m.marker, factor: m.factor };
}

function neighbours(g, i) {
  const r = Math.floor(i / g.cols);
  const c = i % g.cols;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < g.rows && cc >= 0 && cc < g.cols && rr * g.cols + cc < g.cells.length) out.push(rr * g.cols + cc);
    }
  }
  return out;
}

/**
 * A child who thinks a little (the tests' model of a sensible player, never used in the game): takes a square
 * that wins, else blocks a square that would let Bol win at once if one move reaches it, else a move next to its
 * own signs, else any move.
 */
export function sensibleMove(g, rand) {
  if (stuck(g)) {
    const free = g.owner.map((o, i) => (o === null ? i : -1)).filter((i) => i >= 0);
    const win = threats(g, g.turn);
    const block = threats(g, 1 - g.turn);
    const w = free.find((i) => win.has(i)) ?? free.find((i) => block.has(i));
    return { free: w ?? free[Math.floor(rand() * free.length)] };
  }
  const moves = movesOf(g);
  const win = threats(g, g.turn);
  const w = moves.filter((m) => win.has(m.index));
  if (w.length) return pickOne(w, rand);
  const block = threats(g, 1 - g.turn);
  const b = moves.filter((m) => block.has(m.index));
  if (b.length) return pickOne(b, rand);
  // a move that leaves Bol no winning square within reach, if there is one
  const safe = moves.filter((m) => {
    const after = play(g, m.marker, m.factor);
    if (!after || after.winner !== null) return true;
    const bolWins = threats(after, 1 - g.turn);
    return ![...reach(after, after.markers)].some((i) => bolWins.has(i));
  });
  const pool = safe.length ? safe : moves;
  const near = pool.filter((m) => neighbours(g, m.index).some((k) => g.owner[k] === g.turn));
  return pickOne(near.length ? near : pool, rand);
}

/** Apply a move as computerMove or sensibleMove return it. */
export function apply(g, mv) {
  if (!mv) return null;
  if (mv.free !== undefined) return takeFree(g, mv.free);
  return play(g, mv.marker, mv.factor);
}
