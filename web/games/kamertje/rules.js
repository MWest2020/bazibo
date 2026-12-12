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

/** The board sizes, smallest first: boxes per side, and the age from which it is offered. */
export const SIZES = Object.freeze({
  '2x2': Object.freeze({ id: '2x2', rows: 2, cols: 2, age: 3 }),
  '3x3': Object.freeze({ id: '3x3', rows: 3, cols: 3, age: 3 }),
  '4x4': Object.freeze({ id: '4x4', rows: 4, cols: 4, age: 6 }),
  '5x5': Object.freeze({ id: '5x5', rows: 5, cols: 5, age: 8 }),
  '6x6': Object.freeze({ id: '6x6', rows: 6, cols: 6, age: 8 }),
});
export const SIZE_IDS = Object.freeze(Object.keys(SIZES));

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

/**
 * The free line nearest to a point (x, y in dot units: 0..cols across, 0..rows down), within `reach`
 * dot units of the line itself; -1 when none is that close. A tap anywhere near a line finds it, so
 * the board needs no tiny targets: each line has the area around it that is nearer to it than to any
 * other line (on the smallest phone with the largest board that is about a cell wide).
 */
export function nearestLine(cfg, lines, x, y, reach = 0.5) {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]) continue;
    const [[r1, c1], [r2, c2]] = lineEnds(cfg, i);
    // distance from the point to the segment
    const dx = c2 - c1;
    const dy = r2 - r1;
    const tt = Math.max(0, Math.min(1, ((x - c1) * dx + (y - r1) * dy) / (dx * dx + dy * dy)));
    const px = c1 + tt * dx;
    const py = r1 + tt * dy;
    const d = Math.hypot(x - px, y - py);
    if (d < bestD - 1e-9) {
      bestD = d;
      best = i;
    }
  }
  return bestD <= reach ? best : -1;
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
