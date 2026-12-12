// Kamertje verhuren (Dots and Boxes, Käsekästchen): the rules, pure and tested (tests/kamertje.test.js).
// A public-domain pen-and-paper game; this is our own implementation.
//
// A board of `rows` × `cols` boxes has (rows + 1) × (cols + 1) dots. Players take turns drawing one line
// between two neighbouring dots. Whoever draws the fourth side of a box closes it: the box is theirs (one
// point), and they draw again. A line can close two boxes at once (two points, still one extra turn). When
// every box is closed the game is over: the most boxes wins, the same number is a draw.
//
// The lines are numbered: first the horizontal ones, row by row of dots (rows + 1 rows of `cols` lines),
// then the vertical ones, row by row of boxes (`rows` rows of cols + 1 lines). A box is numbered
// r * cols + c. The dots are named for screen readers like a map: a letter per column (A, B, C ...) and a
// number per row (1, 2, 3 ...), so the top-left dot is A1 and the line to its right is "A1 en B1".

/**
 * The board sizes, smallest first: boxes per side, the age from which it is offered and its age band (the
 * app's 3-5, 6-7 and 8-10). Mark's mail of 12 Dec 2026: "3 jaar 3x3, 4 jaar 5x5, 6-7 6x6, 8 8x8 of 10x10".
 * `minShort`: the shortest side of the screen (CSS px) a board needs to be offered at all: 10×10 only from a
 * tablet, where its cells are 44 px or more (a phone gives it about 32 px, too small for a child's finger;
 * turning the phone does not help a square board). `sizeFits` checks it.
 */
export const SIZES = Object.freeze({
  '3x3': Object.freeze({ id: '3x3', rows: 3, cols: 3, age: 3, band: '3-5' }),
  '5x5': Object.freeze({ id: '5x5', rows: 5, cols: 5, age: 4, band: '3-5' }),
  '6x6': Object.freeze({ id: '6x6', rows: 6, cols: 6, age: 6, band: '6-7' }),
  '8x8': Object.freeze({ id: '8x8', rows: 8, cols: 8, age: 8, band: '8-10' }),
  '10x10': Object.freeze({ id: '10x10', rows: 10, cols: 10, age: 8, band: '8-10', minShort: 560 }),
});
/** The app's age bands, youngest first. */
export const BANDS = Object.freeze(['3-5', '6-7', '8-10']);
export const SIZE_IDS = Object.freeze(Object.keys(SIZES));

/** The boards of an age band, smallest first. */
export const sizesForBand = (band) => SIZE_IDS.filter((id) => SIZES[id].band === band);

/** Whether board `id` is offered on a screen whose shorter side is `short` CSS px. */
export const sizeFits = (id, short) => !!SIZES[id] && short >= (SIZES[id].minShort || 0);

/** The number of horizontal lines (they come first). */
export const hCount = (cfg) => (cfg.rows + 1) * cfg.cols;
/** The number of lines on the board. */
export const lineCount = (cfg) => hCount(cfg) + cfg.rows * (cfg.cols + 1);
/** The number of boxes. */
export const boxCount = (cfg) => cfg.rows * cfg.cols;

/** Whether line `i` is horizontal. */
export const isH = (cfg, i) => i < hCount(cfg);

/** The two dots a line joins, as [row, col] of the dots (top-left first). */
export function lineEnds(cfg, i) {
  const H = hCount(cfg);
  if (i < H) {
    const r = Math.floor(i / cfg.cols);
    const c = i % cfg.cols;
    return [[r, c], [r, c + 1]];
  }
  const k = i - H;
  const r = Math.floor(k / (cfg.cols + 1));
  const c = k % (cfg.cols + 1);
  return [[r, c], [r + 1, c]];
}

/** The line between two neighbouring dots, or -1. */
export function lineBetween(cfg, [r1, c1], [r2, c2]) {
  if (r1 > r2 || (r1 === r2 && c1 > c2)) [r1, c1, r2, c2] = [r2, c2, r1, c1];
  const inDots = (r, c) => r >= 0 && c >= 0 && r <= cfg.rows && c <= cfg.cols;
  if (!inDots(r1, c1) || !inDots(r2, c2)) return -1;
  if (r1 === r2 && c2 === c1 + 1) return r1 * cfg.cols + c1;
  if (c1 === c2 && r2 === r1 + 1) return hCount(cfg) + r1 * (cfg.cols + 1) + c1;
  return -1;
}

/** The boxes next to line `i`: one on the edge of the board, two inside. */
export function lineBoxes(cfg, i) {
  const H = hCount(cfg);
  const out = [];
  if (i < H) {
    const r = Math.floor(i / cfg.cols);
    const c = i % cfg.cols;
    if (r > 0) out.push((r - 1) * cfg.cols + c);
    if (r < cfg.rows) out.push(r * cfg.cols + c);
  } else {
    const k = i - H;
    const r = Math.floor(k / (cfg.cols + 1));
    const c = k % (cfg.cols + 1);
    if (c > 0) out.push(r * cfg.cols + c - 1);
    if (c < cfg.cols) out.push(r * cfg.cols + c);
  }
  return out;
}

/** The four sides of box `b`: [top, bottom, left, right]. */
export function boxLines(cfg, b) {
  const r = Math.floor(b / cfg.cols);
  const c = b % cfg.cols;
  const H = hCount(cfg);
  return [r * cfg.cols + c, (r + 1) * cfg.cols + c, H + r * (cfg.cols + 1) + c, H + r * (cfg.cols + 1) + c + 1];
}

/** How many sides of box `b` are drawn. */
export function sidesDrawn(cfg, lines, b) {
  let n = 0;
  for (const l of boxLines(cfg, b)) if (lines[l]) n++;
  return n;
}

/** A new game: no lines, no boxes; `starter` (1 or 2) draws first. */
export function newGame(cfg, starter = 1) {
  return { lines: new Array(lineCount(cfg)).fill(0), boxes: new Array(boxCount(cfg)).fill(0), turn: starter === 2 ? 2 : 1 };
}

/** The lines still to draw. */
export function freeLines(state) {
  const out = [];
  for (let i = 0; i < state.lines.length; i++) if (!state.lines[i]) out.push(i);
  return out;
}

/**
 * The player to move draws line `i`. Returns the new state (the old one is not changed) with `closed`:
 * the boxes this line closed (0, 1 or 2); a line that closes a box keeps the turn. Null for a line that
 * is not on the board or already drawn.
 */
export function play(cfg, state, i) {
  if (!Number.isInteger(i) || i < 0 || i >= state.lines.length || state.lines[i] || isOver(state)) return null;
  const player = state.turn;
  const lines = state.lines.slice();
  const boxes = state.boxes.slice();
  lines[i] = player;
  const closed = [];
  for (const b of lineBoxes(cfg, i)) {
    if (!boxes[b] && sidesDrawn(cfg, lines, b) === 4) {
      boxes[b] = player;
      closed.push(b);
    }
  }
  const turn = closed.length ? player : other(player);
  return { lines, boxes, turn, closed };
}

export const other = (p) => (p === 1 ? 2 : 1);

/** Whether every box is closed (then every line is drawn too). */
export const isOver = (state) => state.boxes.every((v) => v);

/** The boxes each player has: [player 1, player 2]. */
export function scores(state) {
  let a = 0;
  let b = 0;
  for (const v of state.boxes) {
    if (v === 1) a++;
    else if (v === 2) b++;
  }
  return [a, b];
}

/** How the game ended: { winner: 1|2, scores } or { draw: true, scores }; null while it goes on. */
export function result(state) {
  if (!isOver(state)) return null;
  const s = scores(state);
  if (s[0] === s[1]) return { draw: true, scores: s };
  return { winner: s[0] > s[1] ? 1 : 2, scores: s };
}

/** A dot's name: its column as a letter, its row as a number (A1 is the top-left dot). */
export const dotName = ([r, c]) => `${String.fromCharCode(65 + c)}${r + 1}`;

/** The names of the two dots of line `i` ("A1", "B1"). */
export const lineName = (cfg, i) => lineEnds(cfg, i).map(dotName);

/** The middle of line `i` in dot units (x across, y down): where its button sits on the board. */
export function lineMid(cfg, i) {
  const [[r1, c1], [r2, c2]] = lineEnds(cfg, i);
  return { x: (c1 + c2) / 2, y: (r1 + r2) / 2 };
}

// ---------- a finger: from dot to dot ----------
// Mark's mail of 12 Dec 2026: "strepen trekken werkt niet lekker, vaak pakt hij de verkeerde lijn. Iets groter
// en oplichten welke dot?". A line is drawn the way a child draws it on paper: from a dot to the dot next to it.
// The finger goes down: the nearest dot lights up (every point of the board belongs to its nearest dot, so a
// dot's own area is a whole cell). The finger slides toward a neighbour: that line and that dot light up.
// Letting go draws it. Only the direction of the slide counts, never where exactly the finger stops, so a
// shaky finger still draws the line it meant; a slide that is too short, too diagonal or too long, or one that
// leaves the board, draws nothing. A tap without a slide draws a line only when it is clearly on one line,
// away from the dots (`tapLine`).

/** A slide shorter than this (in cells) is not a slide yet: no line. */
export const DRAG_MIN = 0.3;
/** A slide longer than this went past the neighbour: no line (the finger meant somewhere else). */
export const DRAG_MAX = 1.6;
/** Across and down must differ this much (the smaller at most this part of the larger), or it is too
 *  diagonal to tell which line: about 37 degrees either side of the line still counts. */
export const DIAG = 0.75;
/** A tap on a line: this near to it (in cells) ... */
export const TAP_NEAR = 0.32;
/** ... and this much nearer to it than to any other line. */
export const TAP_GAP = 0.12;
/** A tap this close to a dot (CSS px) is a tap on the dot, never a line (a finger going down anywhere starts a
 *  slide from its nearest dot: that area is a whole cell). Small enough that a tap on the middle of a line, up
 *  to 10 px off, still draws it on the boards with big cells. */
export const DOT_PX = 16;

/** The dot nearest to a point (x, y in cells: 0..cols across, 0..rows down), as [row, col], and how far. */
export function nearestDot(cfg, x, y) {
  const c = Math.max(0, Math.min(cfg.cols, Math.round(x)));
  const r = Math.max(0, Math.min(cfg.rows, Math.round(y)));
  return { dot: [r, c], d: Math.hypot(x - c, y - r) };
}

/**
 * The neighbour of dot `from` that a finger slid from it to (x, y) points at, or null: the direction counts,
 * not the end point; a slide shorter than DRAG_MIN, longer than DRAG_MAX or too diagonal (DIAG) points at
 * nothing, and neither does one off the board's dots.
 */
export function dragTarget(cfg, from, x, y) {
  const [r, c] = from;
  const dx = x - c;
  const dy = y - r;
  const len = Math.hypot(dx, dy);
  if (len < DRAG_MIN || len > DRAG_MAX) return null;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (Math.min(ax, ay) > DIAG * Math.max(ax, ay)) return null;
  const to = ax > ay ? [r, c + Math.sign(dx)] : [r + Math.sign(dy), c];
  if (to[0] < 0 || to[1] < 0 || to[0] > cfg.rows || to[1] > cfg.cols) return null;
  return to;
}

/** The line a slide from dot `from` to (x, y) draws (drawn or not), or -1. */
export function dragLine(cfg, from, x, y) {
  const to = dragTarget(cfg, from, x, y);
  return to ? lineBetween(cfg, from, to) : -1;
}

/** How near (in cells) a tap must be to a dot to be a tap on that dot: DOT_PX, at least 0.22 and at most
 *  0.4 of a cell (`cell`: the cell in CSS px). */
export const dotZone = (cell) => Math.min(0.4, Math.max(0.22, DOT_PX / Math.max(1, cell)));

/**
 * A tap (the finger down and up without a slide) at (x, y): the line it is clearly on (drawn or not), or -1
 * when it is near a dot (within `zone` cells, see dotZone) or not clearly nearer to one line than to the rest.
 */
export function tapLine(cfg, x, y, zone = 0.3) {
  if (nearestDot(cfg, x, y).d < zone) return -1;
  let best = -1;
  let d1 = Infinity;
  let d2 = Infinity;
  for (let i = 0; i < lineCount(cfg); i++) {
    const [[r1, c1], [r2, c2]] = lineEnds(cfg, i);
    const dx = c2 - c1;
    const dy = r2 - r1;
    const tt = Math.max(0, Math.min(1, (x - c1) * dx + (y - r1) * dy));
    const d = Math.hypot(x - (c1 + tt * dx), y - (r1 + tt * dy));
    if (d < d1) {
      d2 = d1;
      d1 = d;
      best = i;
    } else if (d < d2) d2 = d;
  }
  return d1 <= TAP_NEAR && d2 - d1 >= TAP_GAP ? best : -1;
}

/** The dots next to dot `[r, c]` with a free line to it (where a finger on it can go). */
export function freeNeighbours(cfg, lines, [r, c]) {
  const out = [];
  for (const [nr, nc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
    const l = lineBetween(cfg, [r, c], [nr, nc]);
    if (l >= 0 && !lines[l]) out.push([nr, nc]);
  }
  return out;
}

/**
 * Keyboard steps over the lines (a roving focus): the lines lie on a grid twice as fine as the dots
 * (horizontal lines on the even rows, vertical ones on the odd rows). Left and right go to the next line
 * of the same row; up and down to the nearest line one row up or down (a horizontal line's row of
 * vertical lines below it, and so on). Home and End: the first and last line. Returns the line to go
 * to, or `i` itself at an edge.
 */
export function stepLine(cfg, i, key) {
  const L = lineCount(cfg);
  if (key === 'Home') return 0;
  if (key === 'End') return L - 1;
  const { x, y } = lineMid(cfg, i);
  const row = Math.round(y * 2); // 0, 1, 2 ... : even = horizontal lines, odd = vertical lines
  const at = (rr) => {
    const out = [];
    for (let k = 0; k < L; k++) if (Math.round(lineMid(cfg, k).y * 2) === rr) out.push(k);
    return out;
  };
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const same = at(row);
    const j = same.indexOf(i) + (key === 'ArrowRight' ? 1 : -1);
    return j >= 0 && j < same.length ? same[j] : i;
  }
  if (key === 'ArrowUp' || key === 'ArrowDown') {
    const to = row + (key === 'ArrowDown' ? 1 : -1);
    if (to < 0 || to > cfg.rows * 2) return i;
    let best = i;
    let bestD = Infinity;
    // a tie goes right when going down and left when going up, so down then up comes back
    for (const k of at(to)) {
      const d = Math.abs(lineMid(cfg, k).x - x) + (lineMid(cfg, k).x > x ? (key === 'ArrowDown' ? -1e-6 : 1e-6) : 0);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    return best;
  }
  return i;
}
