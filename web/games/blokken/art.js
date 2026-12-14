// Blokkenregen's drawings, all in code and all our own: soft cushion blocks in Bazibo's paper
// colours, one block of every shape with a little face (eyes open while it falls, happily asleep
// once it has landed), the well, the shadow where a shape will land, the next shape, the age
// pictures and the home tile. Presentation attributes only (no ids, url(#) or style attributes).
// Board units: a square is 100 x 100.
import { SHAPES, SHAPE_IDS, FACE, cellsOf, sizeOf } from './rules.js';
import { isOn } from '../../js/release.js';

export const U = 100;
// one colour per shape, from Bazibo's palette (never the classic falling-blocks set of seven)
export const COLOURS = Object.freeze({
  duo: '#f08a5e', // coral (the brand's warm accent)
  trio: '#9b8cf0', // lilac
  hoek: '#5fc2a8', // mint
  blok: '#e8789f', // rose
  paal: '#f2b84b', // honey
  stoel: '#6aa8e8', // sky
  brug: '#c98c5a', // clay
});
const INK = '#28245c';
const WELL = '#eef3fb';
const WELL_LINE = '#d9e2f2';

/** A colour a little darker (for the edge) or lighter (for the shine). */
export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(f < 0 ? c * (1 + f) : c + (255 - c) * f));
  return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** One block at square (x, y): a cushion with a shine; `face` 'awake', 'asleep' or ''. */
export function blockSvg(x, y, colour, face = '', cls = '') {
  const X = x * U;
  const Y = y * U;
  const edge = shade(colour, -0.28);
  const shine = shade(colour, 0.42);
  let s = `<g${cls ? ` class="${cls}"` : ''}><rect x="${X + 5}" y="${Y + 5}" width="90" height="90" rx="20" fill="${colour}" stroke="${edge}" stroke-width="6"/>`;
  s += `<path d="M${X + 22} ${Y + 24}h44" stroke="${shine}" stroke-width="9" stroke-linecap="round" opacity="0.85"/>`;
  if (face === 'awake') {
    s += `<circle cx="${X + 37}" cy="${Y + 50}" r="7" fill="${INK}"/><circle cx="${X + 63}" cy="${Y + 50}" r="7" fill="${INK}"/>`;
    s += `<circle cx="${X + 39}" cy="${Y + 47.5}" r="2.4" fill="#fff"/><circle cx="${X + 65}" cy="${Y + 47.5}" r="2.4" fill="#fff"/>`;
    s += `<path d="M${X + 41} ${Y + 66}q9 9 18 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  } else if (face === 'asleep') {
    s += `<path d="M${X + 30} ${Y + 52}q7 6 14 0M${X + 56} ${Y + 52}q7 6 14 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    s += `<path d="M${X + 43} ${Y + 68}q7 6 14 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
  }
  return `${s}</g>`;
}

/** The empty well: a soft sky with faint lines between the squares. */
export function wellSvg(w, h) {
  let s = `<rect x="0" y="0" width="${w * U}" height="${h * U}" rx="26" fill="${WELL}"/>`;
  let d = '';
  for (let x = 1; x < w; x++) d += `M${x * U} 12V${h * U - 12}`;
  for (let y = 1; y < h; y++) d += `M12 ${y * U}H${w * U - 12}`;
  s += `<path d="${d}" stroke="${WELL_LINE}" stroke-width="3" stroke-dasharray="2 14" stroke-linecap="round"/>`;
  return s;
}

/** Every block that has landed; `marks` gives a class per row (the rows floating away). */
export function boardSvg(board, w, marks = {}) {
  let s = '';
  for (let i = 0; i < board.length; i++) {
    const v = board[i];
    if (!v) continue;
    const kind = SHAPE_IDS[(v % FACE) - 1];
    const y = Math.floor(i / w);
    s += blockSvg(i % w, y, COLOURS[kind], v >= FACE ? 'asleep' : '', marks[y] || marks.all || '');
  }
  return s;
}

/** The falling shape, awake. */
export function pieceSvg(piece) {
  if (!piece) return '';
  const cells = cellsOf(piece.kind, piece.rot);
  const face = SHAPES[piece.kind].face;
  return cells
    .map(([cx, cy], k) => (piece.y + cy < 0 ? '' : blockSvg(piece.x + cx, piece.y + cy, COLOURS[piece.kind], k === face ? 'awake' : '')))
    .join('');
}

/** Where the shape will land: a dashed outline of every square. */
export function ghostSvg(piece, y) {
  if (!piece || y === piece.y) return '';
  const edge = shade(COLOURS[piece.kind], -0.2);
  return cellsOf(piece.kind, piece.rot)
    .map(([cx, cy]) => `<rect x="${(piece.x + cx) * U + 12}" y="${(y + cy) * U + 12}" width="76" height="76" rx="16" fill="none" stroke="${edge}" stroke-width="6" stroke-dasharray="14 10" opacity="0.75"/>`)
    .join('');
}

/** A shape on its own (the next one, the age pictures), centred in a box of `box` squares. */
export function shapeSvg(kind, { rot = 0, box = 4, face = 'awake', cls = 'bk-shape-svg' } = {}) {
  const cells = cellsOf(kind, rot);
  const [pw, ph] = sizeOf(cells);
  const ox = (box - pw) / 2;
  const oy = (box - ph) / 2;
  const f = SHAPES[kind].face;
  const inner = cells.map(([cx, cy], k) => blockSvg(cx + ox, cy + oy, COLOURS[kind], k === f ? face : '')).join('');
  return `<svg class="${cls}" viewBox="0 0 ${box * U} ${box * U}" aria-hidden="true">${inner}</svg>`;
}

// a little well per age for the menu: a few landed shapes and one falling
const AGE_SCENES = {
  a3: { w: 4, h: 5, board: [[0, 4, 'duo'], [1, 4, 'duo'], [2, 4, 'trio'], [3, 4, 'trio'], [3, 3, 'trio']], fall: { kind: 'hoek', rot: 0, x: 0, y: 1 } },
  a6: { w: 4, h: 5, board: [[0, 4, 'blok'], [1, 4, 'blok'], [0, 3, 'blok'], [1, 3, 'blok'], [2, 4, 'hoek'], [3, 4, 'hoek'], [3, 3, 'duo']], fall: { kind: 'stoel', rot: 0, x: 1, y: 0 } },
  a8: { w: 4, h: 5, board: [[0, 4, 'brug'], [1, 4, 'brug'], [2, 4, 'brug'], [0, 3, 'brug'], [2, 3, 'brug'], [3, 4, 'paal'], [3, 3, 'paal'], [3, 2, 'paal']], fall: { kind: 'stoel', rot: 1, x: 0, y: 0 } },
};

export function ageArt(age) {
  const sc = AGE_SCENES[age];
  let s = wellSvg(sc.w, sc.h);
  const seen = new Set();
  for (const [x, y, kind] of sc.board) {
    const face = seen.has(kind) ? '' : 'asleep';
    seen.add(kind);
    s += blockSvg(x, y, COLOURS[kind], face);
  }
  s += pieceSvg(sc.fall);
  return `<svg class="bk-age-svg" viewBox="0 0 ${sc.w * U} ${sc.h * U}" aria-hidden="true">${s}</svg>`;
}

/** The home tile: a well with a stack and a shape on its way down, smiling. */
export function tileSvg() {
  const w = 5;
  const h = 5;
  let s = wellSvg(w, h);
  const landed = [[0, 4, 'blok', 'asleep'], [1, 4, 'blok', ''], [0, 3, 'blok', ''], [1, 3, 'blok', ''], [2, 4, 'trio', ''], [3, 4, 'trio', 'asleep'], [4, 4, 'trio', ''], [4, 3, 'duo', 'asleep'], [4, 2, 'duo', '']];
  for (const [x, y, kind, face] of landed) s += blockSvg(x, y, COLOURS[kind], face);
  s += pieceSvg({ kind: 'hoek', rot: 1, x: 2, y: 1 });
  s += `<path d="M262 40v34M247 62l15 15 15-15" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.35"/>`;
  return `<svg class="bk-tile-svg" viewBox="0 0 ${w * U} ${h * U}" aria-hidden="true">${s}</svg>`;
}

/** The buttons under the well: left, turn, right, down. */
export const PAD_ICONS = Object.freeze({
  left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  turn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.1-5M19 4v4.5h-4.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  drop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v13M6 11l6 6 6-6M6 21h12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
});

/** The how-to picture: a finger taps (turn), slides (move) and swipes down (drop). */
export function howSvg() {
  const finger = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0c0-6 9-6 9 0v14c4-2 9-1 10 3v12c0 9-6 14-14 14S-8 38-8 30V18c0-4 5-5 8-3z" fill="#f3d2b5" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></g>`;
  // 'kunst-polish': the third piece (three blocks wide) ran out of the picture; the picture is wider now
  return `<svg class="bk-how-svg" viewBox="0 0 ${isOn('kunst-polish') ? 272 : 240} 90" aria-hidden="true">
    <g transform="translate(14 6) scale(0.3)">${blockSvg(0, 0, COLOURS.hoek, 'awake')}${blockSvg(0, 1, COLOURS.hoek)}${blockSvg(1, 1, COLOURS.hoek)}</g>
    <path d="M30 76a14 14 0 1 0 22-14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>${finger(40, 36)}
    <g transform="translate(96 6) scale(0.3)">${blockSvg(0, 0, COLOURS.duo, 'awake')}${blockSvg(1, 0, COLOURS.duo)}</g>
    <path d="M96 52h48M136 44l8 8-8 8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${finger(124, 40)}
    <g transform="translate(176 4) scale(0.3)">${blockSvg(0, 0, COLOURS.trio, 'awake')}${blockSvg(1, 0, COLOURS.trio)}${blockSvg(2, 0, COLOURS.trio)}</g>
    <path d="M222 40v40M214 72l8 8 8-8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${finger(200, 42)}
  </svg>`;
}

