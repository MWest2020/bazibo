// Foto → kleurplaat: the puzzle layer for the print (pure, no DOM). Dashed jigsaw lines over the
// drawing, to cut along with a grown-up: 6, 12 or 24 pieces, the long side of the grid along the
// long side of the page. The same page and piece count always give the same pieces.

export const PUZZLE_SIZES = Object.freeze([6, 12, 24]);
const GRIDS = { 6: [3, 2], 12: [4, 3], 24: [6, 4] }; // [along the long side, along the short side]

/** Columns and rows for `pieces` on a page of w x h. */
export function puzzleGrid(pieces, w, h) {
  const g = GRIDS[pieces];
  if (!g) throw new Error(`puzzle: ${pieces} pieces`);
  return w >= h ? { cols: g[0], rows: g[1] } : { cols: g[1], rows: g[0] };
}

// One edge from (0, 0) to (1, 0) with a knob towards -y: a neck, a round head, a neck back.
const KNOB = [
  [0.38, 0, 0.42, 0, 0.42, -0.06],
  [0.42, -0.1, 0.34, -0.14, 0.36, -0.22],
  [0.38, -0.31, 0.62, -0.31, 0.64, -0.22],
  [0.66, -0.14, 0.58, -0.1, 0.58, -0.06],
  [0.58, 0, 0.62, 0, 1, 0],
];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fmt = (v) => String(Math.round(v * 10) / 10);

/** Path data for one inner edge from (x0, y0) to (x1, y1), the knob to the side `sign` (+1/-1). */
export function edgePath(x0, y0, x1, y1, sign) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  // local (u, v) -> page: u along the edge, v across it (scaled by the edge's length)
  const P = (u, v) => [x0 + u * dx - v * sign * dy, y0 + u * dy + v * sign * dx];
  let d = `M${fmt(x0)} ${fmt(y0)}`;
  for (const [a, b, c, e, g, h] of KNOB) {
    const [p1x, p1y] = P(a, b);
    const [p2x, p2y] = P(c, e);
    const [p3x, p3y] = P(g, h);
    // the first and last segments are straight lines to the neck: a cubic with its handles on the line
    d += `C${fmt(p1x)} ${fmt(p1y)} ${fmt(p2x)} ${fmt(p2y)} ${fmt(p3x)} ${fmt(p3y)}`;
  }
  return d;
}

/**
 * The puzzle's inner lines for a drawing of w x h (page units, from 0, 0): one path data string
 * and the grid. The outer edge is the drawing's own frame.
 */
export function puzzlePaths(pieces, w, h) {
  const { cols, rows } = puzzleGrid(pieces, w, h);
  const rand = rng(pieces * 7919 + cols);
  const cw = w / cols;
  const rh = h / rows;
  const parts = [];
  for (let c = 1; c < cols; c++) for (let r = 0; r < rows; r++) parts.push(edgePath(c * cw, r * rh, c * cw, (r + 1) * rh, rand() < 0.5 ? 1 : -1));
  for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) parts.push(edgePath(c * cw, r * rh, (c + 1) * cw, r * rh, rand() < 0.5 ? 1 : -1));
  return { d: parts.join(''), cols, rows, edges: parts.length };
}

/** The puzzle layer as SVG elements (dashed, on top of the drawing, no pointer events). */
export function puzzleLayer(pieces, w, h, stroke) {
  const { d } = puzzlePaths(pieces, w, h);
  const sw = Math.max(2, stroke * 0.55);
  return `<path class="kf-cut" d="${d}" fill="none" stroke="#3b3b4a" stroke-width="${fmt(sw)}" stroke-dasharray="${fmt(sw * 3)} ${fmt(sw * 2.2)}" stroke-linecap="round" pointer-events="none"/>`;
}
