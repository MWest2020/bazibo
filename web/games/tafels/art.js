// Tafels: every picture, drawn in code (SVG, no ids, no url(#), no style attributes, no text).
//   - gridSvg: the sum as dots, `rows` groups of `cols`, with a little gap after every fifth row and
//     column (the five-structure, so a child sees 5 and 10 without counting one by one). A helping
//     sum colours its two parts: the base rows as round dots, the rows added as rounded squares
//     (shape and colour differ), the rows taken away hollow.
//   - tileSvg / menuArt: a small grid of dots on a card with a times sign and Bol, the round friend.
// Colours: the learning section's gold, the brand's purple and the warm accent (all on white paper).

import { LOOK, BUILD, bodyShape, face } from '../disco/art.js';
import { markSvg, TINT } from '../kamertje/art.js';

export { TINT };

const PURPLE = '#5b4bdb';
const PURPLE_EDGE = '#3d2fb0';
const ORANGE = '#ff8a3d';
const ORANGE_EDGE = '#c2560f';
const HOLLOW = '#8b84c4';

const CELL = 12; // one dot's square, in the grid's own units
const GAP = 6; // the extra room after every fifth row and column

/** Where row or column `i` sits (with the five-gap). */
const at = (i) => i * CELL + Math.floor(i / 5) * GAP + CELL / 2;
const span = (n) => n * CELL + Math.floor((n - 1) / 5) * GAP;

/**
 * The dots of `rows` × `cols`. `parts`: { base, extra, minus } in rows (a helping sum), or null for
 * one colour. With `minus`, the last `extra` of `base` rows are hollow (taken away).
 */
export function gridSvg(rows, cols, parts = null) {
  const w = span(cols);
  const h = span(rows);
  let s = '';
  for (let r = 0; r < rows; r++) {
    let kind = 'base';
    if (parts && !parts.minus && r >= parts.base) kind = 'extra';
    if (parts && parts.minus && r >= parts.base - parts.extra) kind = 'gone';
    for (let c = 0; c < cols; c++) {
      const x = at(c);
      const y = at(r);
      if (kind === 'extra') s += `<rect x="${x - 4.4}" y="${y - 4.4}" width="8.8" height="8.8" rx="2.4" fill="${ORANGE}" stroke="${ORANGE_EDGE}" stroke-width="1.2"/>`;
      else if (kind === 'gone') s += `<circle cx="${x}" cy="${y}" r="4" fill="none" stroke="${HOLLOW}" stroke-width="1.6" stroke-dasharray="2.2 1.8"/>`;
      else s += `<circle cx="${x}" cy="${y}" r="4.6" fill="${PURPLE}" stroke="${PURPLE_EDGE}" stroke-width="1"/>`;
    }
  }
  return `<svg class="tf-grid-svg" viewBox="-3 -3 ${w + 6} ${h + 6}" aria-hidden="true" focusable="false">${s}</svg>`;
}

/** Bol, the round friend of Disco (Blokje, Bol, Punt), its head centred at (x, y), `size` wide. */
function bol(x, y, size) {
  const b = BUILD.bol;
  const k = size / 100;
  return `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${k})"><g transform="translate(0 -12)">${bodyShape('bol')}${face(b.face[0], b.face[1], LOOK.bol.cheek, b.face[2])}</g></g>`;
}

/** A times sign (two crossed rounded bars). */
function times(x, y, size, colour) {
  const d = size / 2;
  return `<path d="M${x - d} ${y - d}L${x + d} ${y + d}M${x + d} ${y - d}L${x - d} ${y + d}" stroke="${colour}" stroke-width="${size / 3.2}" stroke-linecap="round"/>`;
}

/** The little card of dots: 3 rows of 4 (the third row orange, the helping-sum look). */
function card(x, y) {
  let dots = '';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const cx = x + 14 + c * 14;
      const cy = y + 14 + r * 14;
      dots += r < 2 ? `<circle cx="${cx}" cy="${cy}" r="5" fill="${PURPLE}"/>` : `<rect x="${cx - 4.6}" y="${cy - 4.6}" width="9.2" height="9.2" rx="2.4" fill="${ORANGE}"/>`;
    }
  }
  return `<rect x="${x}" y="${y}" width="70" height="56" rx="10" fill="#fff" stroke="#d9c07a" stroke-width="2.4"/>${dots}`;
}

export function tileSvg() {
  return `<svg class="tf-tile-svg" viewBox="0 0 120 100" aria-hidden="true">
    ${card(8, 22)}
    ${times(92, 30, 16, ORANGE)}
    ${bol(94, 70, 40)}
  </svg>`;
}

/** The picture at the top of the menu and on the how-to card. */
export function menuArt() {
  return `<svg viewBox="0 0 200 100" aria-hidden="true">
    ${card(18, 22)}
    ${times(112, 50, 18, ORANGE)}
    ${bol(160, 54, 60)}
  </svg>`;
}

// ---------- Tafelbord ----------
// The players' signs come from Kamertje verhuren (Blokje a square, Bol a circle, each its own colour and tint), so a
// sign tells its player by shape as well as colour.

/** A player's sign on its own (in a board square, the players' row): Blokje or Bol. */
export function signSvg(id, { cls = '' } = {}) {
  return `<svg class="tb-sign${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${markSvg(id === 'bol' ? 'bol' : 'blokje', 12, 12, 16)}</svg>`;
}

/** The arrow over a strip's number: where that strip's marker stands. */
export function arrowSvg() {
  return `<svg class="tb-arrow" viewBox="0 0 24 14" aria-hidden="true" focusable="false"><path d="M12 13L3 3.5h18Z" fill="${ORANGE}" stroke="${ORANGE_EDGE}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}

/**
 * A menu card's picture: a little board of `cols` × `rows` squares, a few of them with Blokje's and Bol's signs,
 * and Bol's face for a game against Bol (two signs side by side for playing together).
 */
export function boardArt(cols, rows, vs) {
  const size = 9;
  const pad = 3;
  const w = cols * (size + 2) + pad * 2;
  const h = rows * (size + 2) + pad * 2;
  const marks = { 0: 'blokje', [cols + 1]: 'blokje', [cols * 2 + 2]: 'blokje', 1: 'bol', [cols]: 'bol' };
  let s = `<rect x="0" y="0" width="${w}" height="${h}" rx="5" fill="#fff" stroke="#d9c07a" stroke-width="1.6"/>`;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const x = pad + c * (size + 2) + 1;
      const y = pad + r * (size + 2) + 1;
      const f = marks[i];
      s += `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="2" fill="${f ? TINT[f] : '#f5efe0'}"/>`;
      if (f) s += markSvg(f, x + size / 2, y + size / 2, 5.4);
    }
  }
  const side = vs === 'bol' ? bol(w + 22, h / 2, 34) : `${markSvg('blokje', w + 14, h / 2, 13)}${markSvg('bol', w + 32, h / 2, 13)}`;
  return `<svg viewBox="-2 -2 ${w + 46} ${Math.max(h, 34) + 4}" aria-hidden="true" focusable="false">${s}${side}</svg>`;
}

// ---------- Blikjes spuiten ----------
// Our own drawings: tin cans with a paper label (the number is HTML on the label, never text in the drawing), each
// can its own colour and pattern; a round toy water squirter with a see-through tank (never a real gun's shape); the
// wooden fence the cans stand on; water drops for the splash.

const WATER = '#6cc3ff';
const WATER_EDGE = '#2f7fd6';
/** Each look: the can's colour, its darker edge and the pattern on the tin above and below the label. */
const CAN = Object.freeze({
  streep: { fill: PURPLE, edge: PURPLE_EDGE },
  stip: { fill: ORANGE, edge: ORANGE_EDGE },
  zigzag: { fill: '#1e9e8a', edge: '#13695c' },
  ring: { fill: '#2f7fd6', edge: '#1d5598' },
});

function canPattern(look, y0, y1) {
  const mid = (y0 + y1) / 2;
  const ink = '#ffffff';
  if (look === 'streep') return `<path d="M8 ${y0 + 3}H52M8 ${y1 - 3}H52" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>`;
  if (look === 'stip') return [14, 24, 36, 46].map((x, k) => `<circle cx="${x}" cy="${k % 2 ? mid - 2 : mid + 2}" r="2.6" fill="${ink}" opacity="0.9"/>`).join('');
  if (look === 'zigzag') return `<path d="M8 ${mid + 3}L15 ${mid - 3}L22 ${mid + 3}L30 ${mid - 3}L38 ${mid + 3}L45 ${mid - 3}L52 ${mid + 3}" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" opacity="0.9"/>`;
  return [17, 30, 43].map((x) => `<circle cx="${x}" cy="${mid}" r="3.4" fill="none" stroke="${ink}" stroke-width="2" opacity="0.9"/>`).join('');
}

/** A can standing (viewBox 60 × 86); its label is the band from y 28 to 58, where blik-ui.js puts the number. */
export function canSvg(look) {
  const c = CAN[look] || CAN.streep;
  return `<svg class="tk-can-svg" viewBox="0 0 60 86" aria-hidden="true" focusable="false">
<path d="M6 9V77A24 6 0 0 0 54 77V9Z" fill="${c.fill}" stroke="${c.edge}" stroke-width="2"/>
${canPattern(look, 14, 27)}${canPattern(look, 59, 72)}
<rect x="6" y="28" width="48" height="30" fill="#fffaf0" stroke="${c.edge}" stroke-width="1.6"/>
<rect x="11" y="14" width="4" height="60" rx="2" fill="#ffffff" opacity="0.3"/>
<ellipse cx="30" cy="9" rx="24" ry="6" fill="#e4e8f0" stroke="#8d97ab" stroke-width="2"/>
<ellipse cx="30" cy="9" rx="17" ry="3.6" fill="#c9cfdb"/>
<path d="M27 8.4h6" stroke="#8d97ab" stroke-width="2" stroke-linecap="round"/>
</svg>`;
}

/** The toy water squirter seen from behind, its spout up at (50, 2) of its viewBox (100 × 120); it turns round (50, 100). */
export function squirterSvg() {
  return `<svg class="tk-squirter-svg" viewBox="0 0 100 120" aria-hidden="true" focusable="false">
<rect x="41" y="10" width="18" height="40" rx="7" fill="${ORANGE}" stroke="${ORANGE_EDGE}" stroke-width="2.4"/>
<rect x="44" y="2" width="12" height="12" rx="4" fill="${WATER_EDGE}" stroke="#1d5598" stroke-width="2"/>
<rect x="24" y="40" width="52" height="42" rx="18" fill="${PURPLE}" stroke="${PURPLE_EDGE}" stroke-width="2.4"/>
<circle cx="50" cy="60" r="15" fill="#dff3ff" stroke="${WATER_EDGE}" stroke-width="2.4"/>
<path d="M36 63Q43 58 50 63T64 63A15 15 0 0 1 36 63Z" fill="${WATER}"/>
<circle cx="45" cy="54" r="3" fill="#ffffff"/>
<rect x="38" y="78" width="24" height="38" rx="10" fill="${ORANGE}" stroke="${ORANGE_EDGE}" stroke-width="2.4"/>
<path d="M44 92h12M44 101h12" stroke="${ORANGE_EDGE}" stroke-width="2.2" stroke-linecap="round"/>
</svg>`;
}

/** The fence with its top plank (the shelf the cans stand on), stretched to the scene's width. */
export function fenceSvg() {
  let posts = '';
  for (let x = 6; x < 400; x += 28) posts += `<path d="M${x} 22V96L${x + 9} 90L${x + 18} 96V22Z" fill="#e7c48f" stroke="#b98a4c" stroke-width="2" stroke-linejoin="round"/>`;
  return `<svg class="tk-fence-svg" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
${posts}
<rect x="0" y="56" width="400" height="10" rx="3" fill="#d8ad6e" stroke="#b98a4c" stroke-width="2"/>
<rect x="0" y="4" width="400" height="18" rx="4" fill="#c99556" stroke="#a0713a" stroke-width="2.4"/>
</svg>`;
}

/** Water drops for the splash where a can was hit (they fly out by CSS; stand still with reduced motion). */
export function splashSvg() {
  const drops = [
    [-26, -10, 5], [-14, -26, 4], [0, -32, 5.5], [15, -25, 4], [27, -9, 5], [-20, 8, 3.4], [21, 9, 3.6],
  ].map(([x, y, r]) => `<circle cx="${40 + x}" cy="${40 + y}" r="${r}" fill="${WATER}" stroke="${WATER_EDGE}" stroke-width="1.4"/>`).join('');
  return `<svg class="tk-splash-svg" viewBox="0 0 80 60" aria-hidden="true" focusable="false">${drops}</svg>`;
}

/** The menu card's picture: three cans on the plank (one tumbling off, with drops) and the squirter's arc of water. */
export function blikMenuArt() {
  const can = (x, y, look, turn = 0) => {
    const c = CAN[look];
    return `<g transform="translate(${x} ${y}) rotate(${turn} 12 17)">
<path d="M2 3.6V30.8A10 2.4 0 0 0 22 30.8V3.6Z" fill="${c.fill}" stroke="${c.edge}" stroke-width="1.4"/>
<rect x="2" y="11" width="20" height="12" fill="#fffaf0" stroke="${c.edge}" stroke-width="1"/>
<ellipse cx="12" cy="3.6" rx="10" ry="2.4" fill="#e4e8f0" stroke="#8d97ab" stroke-width="1.2"/></g>`;
  };
  return `<svg viewBox="0 0 150 80" aria-hidden="true" focusable="false">
<rect x="4" y="44" width="116" height="7" rx="2" fill="#c99556" stroke="#a0713a" stroke-width="1.4"/>
<path d="M14 51V72M44 51V72M74 51V72M104 51V72" stroke="#b98a4c" stroke-width="5" stroke-linecap="round"/>
${can(12, 10, 'streep')}${can(44, 10, 'zigzag')}${can(84, 2, 'stip', 38)}
<path d="M134 74Q130 26 104 18" fill="none" stroke="${WATER}" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 5"/>
<circle cx="100" cy="10" r="3" fill="${WATER}"/><circle cx="110" cy="8" r="2.4" fill="${WATER}"/><circle cx="96" cy="20" r="2.2" fill="${WATER}"/>
<rect x="128" y="62" width="14" height="16" rx="5" fill="${PURPLE}" stroke="${PURPLE_EDGE}" stroke-width="1.4"/>
<rect x="131" y="50" width="8" height="16" rx="3" fill="${ORANGE}" stroke="${ORANGE_EDGE}" stroke-width="1.4"/>
</svg>`;
}
