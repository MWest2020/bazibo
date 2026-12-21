// Groeitegels' drawings, all in code and all our own: a tile per stage (its own colour and, for 3-5, its own shape
// that grows: a round pebble with one dot, a leaf with two, a bud with four, a flower with eight), the numerals
// from 6 in one ink, the empty squares, the arrow pictures, the age pictures, the how-to picture and the home tile.
// Calm colours, no beige-and-orange numbered look. Presentation attributes only. A tile is drawn in a 100 x 100 box.

export const INK = '#28245c';
/** Per stage: the tile's fill and its edge (stage 1 at index 1). Each differs from its neighbours in hue. */
export const STAGE = Object.freeze([
  null,
  Object.freeze({ fill: '#d6ecfb', edge: '#3f86c4' }), // 1 sky blue
  Object.freeze({ fill: '#daf2cc', edge: '#4c9636' }), // 2 leaf green
  Object.freeze({ fill: '#fbe0ee', edge: '#b4457d' }), // 3 pink
  Object.freeze({ fill: '#fff0b0', edge: '#a8820c' }), // 4 sun yellow
  Object.freeze({ fill: '#e5dcfa', edge: '#6a4fb5' }), // 5 lavender
  Object.freeze({ fill: '#cff0ec', edge: '#2b847d' }), // 6 teal
  Object.freeze({ fill: '#f7dcd2', edge: '#b24f36' }), // 7 rose
  Object.freeze({ fill: '#e3ecc2', edge: '#687f1c' }), // 8 olive
  Object.freeze({ fill: '#f3d6f6', edge: '#943aa1' }), // 9 violet
  Object.freeze({ fill: '#d9e1f5', edge: '#3a55a6' }), // 10 indigo
  // Vrij spelen goes on past 512 (19 Dec 2026): five more, then round again from sky blue (the numeral tells them apart)
  Object.freeze({ fill: '#fde3c4', edge: '#a85d12' }), // 11 apricot
  Object.freeze({ fill: '#d3f1dc', edge: '#2e7d4a' }), // 12 mint
  Object.freeze({ fill: '#f9d9de', edge: '#a8394f' }), // 13 coral
  Object.freeze({ fill: '#dbe7ea', edge: '#3d6b78' }), // 14 slate
  Object.freeze({ fill: '#efe2c6', edge: '#7a5a1e' }), // 15 sand
]);
const stageColour = (s) => STAGE[s < STAGE.length ? s : ((s - 1) % (STAGE.length - 1)) + 1];

/** Where the dots sit for 1, 2, 4 and 8. */
const DOTS = {
  1: [[50, 52]],
  2: [[36, 52], [64, 52]],
  4: [[36, 38], [64, 38], [36, 66], [64, 66]],
  8: [[50, 24], [70, 32], [78, 52], [70, 72], [50, 80], [30, 72], [22, 52], [30, 32]],
};

/** The shape behind the dots (3-5): it grows with the stage. */
function shape(s, c) {
  if (s === 1) return `<circle cx="50" cy="52" r="30" fill="${c.fill}" stroke="${c.edge}" stroke-width="5"/>`;
  if (s === 2) return `<path d="M14 52C14 30 34 18 50 18s36 12 36 34-20 34-36 34S14 74 14 52z" fill="${c.fill}" stroke="${c.edge}" stroke-width="5"/><path d="M50 22v60" stroke="${c.edge}" stroke-width="3" opacity="0.35"/>`;
  if (s === 3) return `<path d="M50 10c14 10 34 18 34 42 0 22-16 36-34 36S16 74 16 52c0-24 20-32 34-42z" fill="${c.fill}" stroke="${c.edge}" stroke-width="5" stroke-linejoin="round"/>`;
  // 4 and up: a flower with eight petals
  let p = '';
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const x = (50 + Math.sin(a) * 28).toFixed(1);
    const y = (52 - Math.cos(a) * 28).toFixed(1);
    p += `<circle cx="${x}" cy="${y}" r="15" fill="${c.fill}" stroke="${c.edge}" stroke-width="4"/>`;
  }
  return `${p}<circle cx="50" cy="52" r="18" fill="${c.fill}"/>`;
}

/** A tile of this stage: dots on a growing shape (pips, 3-5), or the numeral on a rounded square (from 6). */
export function tileSvgOf(s, pips) {
  const c = stageColour(s);
  if (pips) {
    const n = 2 ** (s - 1);
    const dots = (DOTS[n] || DOTS[8]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${n >= 8 ? 7 : 9}" fill="${INK}"/>`).join('');
    return `<rect x="2" y="2" width="96" height="96" rx="20" fill="#ffffff" stroke="${c.edge}" stroke-width="3"/>${shape(s, c)}${dots}`;
  }
  const v = String(2 ** (s - 1));
  const size = v.length >= 5 ? Math.floor(135 / v.length) : v.length === 4 ? 34 : v.length === 3 ? 42 : 54; // Vrij spelen goes on: long numbers get smaller
  return `<rect x="2" y="2" width="96" height="96" rx="20" fill="${c.fill}" stroke="${c.edge}" stroke-width="5"/><rect x="10" y="10" width="80" height="22" rx="11" fill="#ffffff" opacity="0.45"/><text x="50" y="${50 + size * 0.36}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${INK}" class="gr-num">${v}</text>`;
}

/** An empty square of the board. */
export const emptySvg = () => `<rect x="4" y="4" width="92" height="92" rx="18" fill="#ffffff" opacity="0.55"/>`;

/** The arrow on a slide button. */
export function arrowSvg(dir) {
  const rot = { up: 0, right: 90, down: 180, left: 270 }[dir] || 0;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(${rot} 12 12)"><path d="M12 3.5 4.5 11h4.6v9.5h5.8V11h4.6z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></g></svg>`;
}

/** The step-back button's picture. */
export const undoSvg = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 4 11l5 5M4.5 11H14a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -2)"/></svg>`;

const board = (n, stages, pips, cls) => {
  let s = `<rect width="${n * 100 + 16}" height="${n * 100 + 16}" rx="22" fill="#cfe3d8"/>`;
  stages.forEach((st, k) => {
    const x = 8 + (k % n) * 100;
    const y = 8 + Math.floor(k / n) * 100;
    s += `<g transform="translate(${x} ${y})">${st ? tileSvgOf(st, pips) : emptySvg()}</g>`;
  });
  return `<svg class="${cls}" viewBox="0 0 ${n * 100 + 16} ${n * 100 + 16}" aria-hidden="true">${s}</svg>`;
};

/** The age pictures in the menu (and Vrij spelen's: big numbers on a board that goes on). */
export function ageArt(age) {
  if (age === 'vrij') return board(4, [1, 0, 2, 1, 0, 4, 0, 2, 8, 16, 0, 1, 512, 256, 64, 32].map((v) => (v ? Math.log2(v) + 1 : 0)), false, 'gr-age-svg');
  if (age === 'a3') return board(3, [1, 0, 2, 0, 1, 1, 3, 0, 4], true, 'gr-age-svg');
  if (age === 'a6') return board(4, [1, 2, 0, 1, 0, 4, 2, 0, 1, 0, 8, 0, 0, 1, 16, 32].map((v) => (v ? Math.log2(v) + 1 : 0)), false, 'gr-age-svg');
  return board(4, [2, 0, 1, 4, 0, 8, 2, 1, 16, 0, 32, 4, 64, 128, 0, 2].map((v) => (v ? Math.log2(v) + 1 : 0)), false, 'gr-age-svg');
}

/** The how-to picture: two tiles with one dot slide together and become one tile with two dots. */
export function howSvg(pips = true) {
  const at = (x, s) => `<g transform="translate(${x} 6) scale(0.62)">${s}</g>`;
  const arrow = (x) => `<path d="M${x} 37h18M${x + 12} 30l7 7-7 7" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg class="gr-how-svg" viewBox="0 0 250 74" aria-hidden="true">${at(0, tileSvgOf(1, pips))}${at(66, tileSvgOf(1, pips))}${arrow(136)}${at(168, tileSvgOf(2, pips))}</svg>`;
}

/** The home tile: a small board of growing tiles, the flower in the corner. */
export function tileSvg() {
  return board(3, [1, 2, 0, 0, 1, 3, 2, 3, 4], true, 'gr-tile-svg');
}
