// Verbind de puntjes: the pictures around the game (the tile, the menu's set pictures, the how-to card, the icons),
// drawn in code for this app. Presentation attributes only: no ids, no url(#), no <use>, no text (a letter is drawn
// as strokes).
import { INK } from '../kleuren/pictures.js';
import { SHAPES } from './pictures.js';
import { dotsFor } from './rules.js';
import { pageSvg } from '../kleuren/art.js';
import { pageOf } from './rules.js';
import { isOn } from '../../js/release.js';

export const RING = '#f08a2c'; // the calm orange ring of a hint (never red)
export const LINE = '#4f43c4'; // the line the child draws: the brand's purple
const PAPER = '#fffdf8';

export const BULB_PATH =
  '<path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2v.5h5v-.5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M9.8 19h4.4M10.5 21.4h3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';
export const UNDO_PATH =
  '<path d="M9 7 4.5 11.5 9 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>';
export const DONE_PATH = '<path d="M4.5 12.5 9.5 17.5 19.5 6.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>';
export const BRUSH_PATH =
  '<path d="M14.5 4.5l5 5-7.5 7.5-5-5z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M7 12c-3 0-3.5 3-3.5 4.5 0 2-1 3-1 3s5 .5 6.5-1.5c1-1.4 1-2.7 1-3" fill="currentColor"/>';
export const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;

const r1 = (v) => Math.round(v * 10) / 10;
const pts = (list) => list.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ');

/** A few dots of `shape` (scaled into a box), the first `joined` joined by the line, the rest waiting. */
function dotsPicture(shape, count, joined, { s = 1, x = 0, y = 0, r = 7, ring = -1 } = {}) {
  const dots = dotsFor(SHAPES[shape].outline, count).map(([a, b]) => [x + a * s, y + b * s]);
  const line = joined > 1 ? `<polyline points="${pts(dots.slice(0, joined))}" fill="none" stroke="${LINE}" stroke-width="${r * 0.7}" stroke-linecap="round" stroke-linejoin="round"/>` : '';
  const rest = `<polygon points="${pts(dots)}" fill="none" stroke="#c9c2e8" stroke-width="${r * 0.35}" stroke-dasharray="${r * 0.5} ${r * 0.9}"/>`;
  const ringed = ring >= 0 ? `<circle cx="${r1(dots[ring][0])}" cy="${r1(dots[ring][1])}" r="${r * 2}" fill="none" stroke="${RING}" stroke-width="${r * 0.6}"/>` : '';
  const ds = dots.map(([a, b], i) => `<circle cx="${r1(a)}" cy="${r1(b)}" r="${r}" fill="${i < joined ? LINE : INK}"/>`).join('');
  return rest + line + ringed + ds;
}

/** The home tile: a house half joined by the line, the roof already coloured. */
export function tileSvg() {
  return `<svg class="pj-tile-svg" viewBox="0 0 120 104" aria-hidden="true">
    <rect x="8" y="4" width="104" height="96" rx="14" fill="${PAPER}"/>
    <path d="M28 52L60 22 92 52Z" fill="#ff8a3d" opacity=".9"/>
    ${dotsPicture('huis', 7, 5, { s: 0.42, x: 18, y: 10, r: 4.2 })}
  </svg>`;
}

/** The menu picture of a set: big dots (1 to 10), more dots (to 20, to 30), a drawn A (A to Z), hops (counting on). */
export function setSvg(set) {
  const box = `<rect x="4" y="4" width="112" height="74" rx="10" fill="${PAPER}"/>`;
  let rest = '';
  if (set === 's10') rest = dotsPicture('vlieger', 6, 4, { s: 0.36, x: 24, y: 4, r: 4.4 });
  else if (set === 's20') rest = dotsPicture('raket', 15, 9, { s: 0.36, x: 24, y: 4, r: 2.6 });
  else if (set === 's30') rest = dotsPicture('vlinder', 28, 15, { s: 0.36, x: 24, y: 4, r: 2.2 });
  else if (set === 'abc') {
    rest = dotsPicture('kroon', 12, 7, { s: 0.34, x: 4, y: 8, r: 2.6 }) +
      `<path d="M82 64L94 22 106 64M87 48H101" fill="none" stroke="${LINE}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    const xs = [16, 40, 64, 88, 108];
    rest = xs.map((x) => `<circle cx="${x}" cy="58" r="4.6" fill="${INK}"/>`).join('') +
      xs.slice(0, -1).map((x, i) => `<path d="M${x + 4} 52Q${(x + xs[i + 1]) / 2} ${i % 2 ? 20 : 26} ${xs[i + 1] - 4} 52" fill="none" stroke="${i < 2 ? LINE : '#c9c2e8'}" stroke-width="3.6" stroke-linecap="round"/>`).join('');
  }
  return `<svg class="pj-set-svg" viewBox="0 0 120 82" aria-hidden="true">${box}${rest}</svg>`;
}

/** The how-to card: a star, four dots joined, the next one with the orange ring. */
export function howSvg() {
  return `<svg viewBox="0 0 200 140" aria-hidden="true">
    <rect x="30" y="4" width="140" height="132" rx="14" fill="${PAPER}"/>
    ${dotsPicture('ster', 10, 4, { s: 0.62, x: 38, y: 0, r: 4.8, ring: 4 })}
  </svg>`;
}

/** A picture as its finished colouring page (the win card, and the board once the last dot is joined); its round
 *  parts smooth with 'puntjes-glad'. */
export function finishedSvg(shapeId, fills = {}, cls = '') {
  return pageSvg(pageOf(shapeId, { smooth: isOn('puntjes-glad') }), fills, { cls });
}
