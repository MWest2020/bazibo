// Weetjeskaarten's pictures: every animal is a drawing the app already has (Letters' word pictures, which reuse the
// other games' drawings, and Kwartet's cards), re-wrapped in a plain <svg> with this game's class, so the cards keep
// the app's one drawing style. No new animal is drawn here; the tile and the age pictures are small compositions.
import { wordPictureSvg } from '../letters/pictures.js';
import { pictureSvg as kwartetSvg } from '../kwartet/art.js';
import { cardById } from './cards.js';

/** The inside of an <svg>…</svg> string and its viewBox. */
function unwrap(svg) {
  const m = /^\s*<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/.exec(svg || '');
  if (!m) return null;
  const vb = /viewBox="([^"]+)"/.exec(m[1]);
  return { viewBox: vb ? vb[1] : '0 0 100 100', inner: m[2] };
}

/** The drawing of a card's animal, as it comes from the game that drew it. */
function source(id) {
  const c = cardById(id);
  if (!c) return '';
  const [from, pic] = c.pic;
  return from === 'kwartet' ? kwartetSvg(pic) : wordPictureSvg(pic);
}

/** A card's picture as a square SVG (class `wj-pic`, sized by weetjes.css). Empty for an unknown card. */
export function pictureSvg(id, { cls = '' } = {}) {
  const u = unwrap(source(id));
  if (!u) return '';
  return `<svg class="wj-pic${cls ? ` ${cls}` : ''}" viewBox="${u.viewBox}" aria-hidden="true">${u.inner}</svg>`;
}

/** An animal placed inside another drawing at x, y, size s (a nested svg keeps its own viewBox). */
function placed(id, x, y, s) {
  const u = unwrap(source(id));
  return u ? `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="${u.viewBox}">${u.inner}</svg>` : '';
}

// a card: white with a soft edge, the brand's purple (Boekenplank) on its back
const CARD = (x, y, w, h, r, fill, edge) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${edge}" stroke-width="2.5"/>`;

/** The home tile: a small stack of cards, the top one with the giraffe and a line of "text". */
export function tileSvg() {
  return (
    '<svg class="wj-tile" viewBox="0 0 100 100" aria-hidden="true">' +
    `<g transform="rotate(-14 50 56)">${CARD(22, 14, 56, 74, 8, '#7c70e0', '#4f43c4')}</g>` +
    `<g transform="rotate(9 50 56)">${CARD(22, 14, 56, 74, 8, '#ffd27a', '#b97f0a')}</g>` +
    CARD(22, 12, 56, 76, 8, '#fffaf0', '#4f43c4') +
    placed('giraf', 30, 18, 40) +
    '<path d="M32 68h36M32 76h24" stroke="#9a92d8" stroke-width="4" stroke-linecap="round"/>' +
    '</svg>'
  );
}

/** The picture on an age card in the menu: one card for 3-5, two for 6-7, three for 8-10, each with an animal. */
export function ageSvg(age) {
  const pics = { t1: ['egel'], t2: ['egel', 'uil'], t3: ['egel', 'uil', 'octopus'] }[age] || ['egel'];
  let s = '<svg class="wj-age-svg" viewBox="0 0 100 80" aria-hidden="true">';
  const n = pics.length;
  pics.forEach((id, k) => {
    const x = 50 - (n * 30 + (n - 1) * 4) / 2 + k * 34;
    s += CARD(x, 10, 30, 42, 5, '#fffaf0', '#4f43c4') + placed(id, x + 2, 13, 26);
    s += `<path d="M${x + 6} ${44}h18" stroke="#9a92d8" stroke-width="3" stroke-linecap="round"/>`;
  });
  return `${s}</svg>`;
}

/** The picture on "Kaarten van deze week": seven small cards in a fan. */
export function weekSvg() {
  let s = '<svg class="wj-age-svg" viewBox="0 0 100 80" aria-hidden="true">';
  for (const k of [0, 4, 1, 3]) s += `<g transform="rotate(${(k - 2) * 13} 50 76)">${CARD(38, 14, 24, 34, 4, k % 2 ? '#ffd27a' : '#c9c2ff', '#4f43c4')}</g>`;
  return `${s}${CARD(38, 14, 24, 34, 4, '#fffaf0', '#4f43c4')}${placed('vos', 39, 17, 22)}</svg>`;
}
