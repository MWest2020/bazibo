// Mijn tuintje's drawings (all in code; no ids, url(#), styles or text, tested): the garden (sky,
// hills, the lawn with a path and a fence, a sun and clouds), every thing for it (garden-art.js,
// drawn by agy from our brief), the flowers to colour yourself (colouring pages in Kleurplaten's way,
// coloured with its palette), and the home tile.
import { PALETTE } from '../kleuren/art.js';
import { itemById, OWN_SIZE } from './garden.js';
import { GARDEN_ART, GARDEN_FRAMES } from './garden-art.js';

export const INK = '#28245c';

// The garden by day and by night (Mark, 5 Dec 2026: "een tuin in de nacht te versieren"): the same
// shapes, night colours, a moon and stars instead of the sun and clouds.
const DAY = { sky: '#cdeefc', hillBack: '#bfe3b4', hillFront: '#9fd68f', lawn: '#a7dc92', edge: '#8fca7c', path: '#f1dfb8', pathDots: '#e8d1a2', fence: '#d9b48a', grass: '#86c472' };
const NIGHT = { sky: '#26315f', hillBack: '#34506a', hillFront: '#3d6b5c', lawn: '#477a5a', edge: '#3c6a4e', path: '#8f8a78', pathDots: '#7b7766', fence: '#7d6a58', grass: '#5d9a68' };

/** Kerstsfeer (release flag 'kerst', js/kerst.js): a little snow on the hills, the fence and the lawn, still
 *  (nothing falls in a play screen). Only drawn while the layer is on; never in the way of a thing. */
// Two parts: the snow on the hills goes under the lawn and the fence (drawn right after the hills, so the lawn
// covers where a hill dips behind it); the snow on the fence and the lawn goes on top.
const HILL_SNOW = '<path d="M0 118Q60 84 130 104T260 96T400 108" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.92"/>' +
  '<path d="M0 128Q90 104 190 118T400 116" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.85"/>';
function snowSvg() {
  const fence = [...Array(17)].map((_, k) => `<path d="M${k * 25 + 2} 108.2H${k * 25 + 22}" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/><circle cx="${k * 25 + 6}" cy="104.8" r="2.6" fill="#ffffff"/>`).join('');
  const patches = [[52, 160, 26, 5], [118, 232, 30, 6], [312, 150, 24, 4.5], [346, 236, 28, 6], [276, 286, 22, 4], [24, 276, 20, 4.5]]
    .map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#ffffff" opacity="0.72"/>`)
    .join('');
  return fence + patches;
}

/** The lawn and the sky behind it, stretched to the garden (simple shapes, so stretching is fine). With `snow`
 *  (Kerstsfeer) a little snow on top; without it the drawing is exactly as before. */
export function sceneSvg(night = false, snow = false) {
  const c = night ? NIGHT : DAY;
  const stars = night
    ? [[24, 22], [62, 48], [96, 16], [138, 36], [176, 12], [214, 54], [248, 26], [284, 64], [318, 18], [352, 44], [386, 28], [44, 80], [160, 74], [270, 88], [120, 96], [338, 90]]
        .map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${k % 3 ? 1.4 : 2.1}" fill="#fff6d8" opacity="${k % 2 ? 0.7 : 0.95}"/>`)
        .join('')
    : '';
  return `<svg class="tj-scene-svg" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
<rect width="400" height="130" fill="${c.sky}"/>${stars}
<path d="M0 118Q60 84 130 104T260 96T400 108V130H0Z" fill="${c.hillBack}"/>
<path d="M0 128Q90 104 190 118T400 116V300H0Z" fill="${c.hillFront}"/>${snow ? HILL_SNOW : ''}
<rect y="120" width="400" height="180" fill="${c.lawn}"/>
<path d="M0 120H400" stroke="${c.edge}" stroke-width="2"/>
<path d="M210 300Q190 240 230 200T205 124" fill="none" stroke="${c.path}" stroke-width="34" stroke-linecap="round"/>
<path d="M210 300Q190 240 230 200T205 124" fill="none" stroke="${c.pathDots}" stroke-width="2" stroke-dasharray="2 14" stroke-linecap="round"/>
${[...Array(17)].map((_, k) => `<path d="M${k * 25 + 6} 120V106M${k * 25 + 2} 110H${k * 25 + 22}" stroke="${c.fence}" stroke-width="4" stroke-linecap="round"/>`).join('')}
${[[40, 180], [90, 250], [330, 170], [360, 260], [140, 150], [300, 220], [60, 140], [250, 270]].map(([x, y]) => `<path d="M${x} ${y}l3-7 3 7M${x + 8} ${y}l2-5 2 5" fill="none" stroke="${c.grass}" stroke-width="2" stroke-linecap="round"/>`).join('')}
${snow ? snowSvg() : ''}</svg>`;
}

/** The sun and two clouds (by night a moon and a thin cloud), drawn at their own shape (never stretched). */
export function skySvg(night = false) {
  if (night) {
    return `<svg class="tj-sky-svg" viewBox="0 0 120 50" aria-hidden="true">
<path d="M104 7a12 12 0 1 0 8 21 10 10 0 1 1-8-21z" fill="#fff1b8" stroke="#e6cf7a" stroke-width="2" stroke-linejoin="round"/>
<path d="M58 30a5 5 0 0 1 9-3 6 6 0 0 1 11 2 4 4 0 0 1 0 8H61a4 4 0 0 1-3-7z" fill="#8e9bc4" opacity="0.55"/></svg>`;
  }
  return `<svg class="tj-sky-svg" viewBox="0 0 120 50" aria-hidden="true">
<circle cx="100" cy="18" r="11" fill="#ffd166" stroke="#f0b43c" stroke-width="2"/>
<path d="M14 26a7 7 0 0 1 12-5 8 8 0 0 1 15 3 6 6 0 0 1 0 12H17a6 6 0 0 1-3-10z" fill="#fff" opacity="0.9"/>
<path d="M58 14a5 5 0 0 1 9-3 6 6 0 0 1 11 2 4 4 0 0 1 0 8H61a4 4 0 0 1-3-7z" fill="#fff" opacity="0.85"/></svg>`;
}

/** Fireflies over the lawn by night: soft dots that glow slowly (tuintje.css; still with reduced motion). */
export function firefliesSvg() {
  const flies = [[60, 150], [130, 205], [178, 160], [262, 190], [330, 150], [92, 250], [300, 248], [222, 232]];
  return `<svg class="tj-fireflies-svg" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">${flies
    .map(([x, y]) => `<g class="tj-ff"><circle cx="${x}" cy="${y}" r="5" fill="#f4ff9a" opacity="0.35"/><circle cx="${x}" cy="${y}" r="2" fill="#fbffd0"/></g>`)
    .join('')}</svg>`;
}

/** The night garden's button: a moon. */
export const MOON_ICON = '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.6A7 7 0 0 1 15.5 3.5z" fill="#fff1b8" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="7" cy="6" r="1.1" fill="currentColor"/><circle cx="4.5" cy="10.5" r="0.8" fill="currentColor"/>';

/**
 * The flowers to colour yourself: colouring pages (viewBox 0 0 200 200, the flower standing on
 * (100, 190)), regions in Kleurplaten's way (closed paths with an id, white when empty). The same
 * page is drawn small in the garden.
 */
const STEM = [
  { id: 'steel', d: 'M92 104H108V190H92Z' },
  { id: 'blad', d: 'M92 172Q56 168 44 128Q76 134 92 152Z' },
];
export const OWN_PAGES = Object.freeze({
  tulp: Object.freeze({
    viewBox: '0 0 200 200',
    stroke: 3,
    regions: Object.freeze([
      ...STEM,
      { id: 'blad2', d: 'M108 160Q144 154 156 116Q124 122 108 140Z' },
      { id: 'links', d: 'M100 112Q64 110 60 70Q60 46 72 32Q84 60 100 64Z' },
      { id: 'rechts', d: 'M100 112Q136 110 140 70Q140 46 128 32Q116 60 100 64Z' },
      { id: 'midden', d: 'M100 112Q80 96 82 62Q86 38 100 22Q114 38 118 62Q120 96 100 112Z' },
    ]),
  }),
  madelief: Object.freeze({
    viewBox: '0 0 200 200',
    stroke: 3,
    regions: Object.freeze([
      ...STEM,
      { id: 'b1', d: 'M100 10A15 30 0 0 1 100 70A15 30 0 0 1 100 10Z' },
      { id: 'b2', d: 'M160.6 45A15 30 60 0 1 108.7 75A15 30 60 0 1 160.6 45Z' },
      { id: 'b3', d: 'M160.6 115A15 30 120 0 1 108.7 85A15 30 120 0 1 160.6 115Z' },
      { id: 'b4', d: 'M100 150A15 30 180 0 1 100 90A15 30 180 0 1 100 150Z' },
      { id: 'b5', d: 'M39.4 115A15 30 240 0 1 91.3 85A15 30 240 0 1 39.4 115Z' },
      { id: 'b6', d: 'M39.4 45A15 30 300 0 1 91.3 75A15 30 300 0 1 39.4 45Z' },
      { id: 'hart', d: 'M82 80A18 18 0 1 1 118 80A18 18 0 1 1 82 80Z' },
    ]),
  }),
  bloem: Object.freeze({
    viewBox: '0 0 200 200',
    stroke: 3,
    regions: Object.freeze([
      ...STEM,
      { id: 'b1', d: 'M74 46A26 26 0 1 1 126 46A26 26 0 1 1 74 46Z' },
      { id: 'b2', d: 'M106.3 69.5A26 26 0 1 1 158.3 69.5A26 26 0 1 1 106.3 69.5Z' },
      { id: 'b3', d: 'M94 107.5A26 26 0 1 1 146 107.5A26 26 0 1 1 94 107.5Z' },
      { id: 'b4', d: 'M54 107.5A26 26 0 1 1 106 107.5A26 26 0 1 1 54 107.5Z' },
      { id: 'b5', d: 'M41.7 69.5A26 26 0 1 1 93.7 69.5A26 26 0 1 1 41.7 69.5Z' },
      { id: 'hart', d: 'M80 80A20 20 0 1 1 120 80A20 20 0 1 1 80 80Z' },
    ]),
  }),
});

export const ownRegions = (kind) => (OWN_PAGES[kind]?.regions || []).map((r) => r.id);

/** An own flower in its kind's page, coloured (white where not coloured yet), as SVG elements. */
export function ownFlowerArt(kind, fills = {}, stroke = 10) {
  const page = OWN_PAGES[kind] || OWN_PAGES.tulp;
  return `<g stroke="${INK}" stroke-width="${stroke}" stroke-linejoin="round" stroke-linecap="round">${page.regions
    .map((r) => {
      const c = fills?.[r.id];
      return `<path d="${r.d}" fill="${Number.isInteger(c) && PALETTE[c] ? PALETTE[c] : '#ffffff'}"/>`;
    })
    .join('')}</g>`;
}

/**
 * A thing as an SVG standing on its ground point: the viewBox puts its frame's (0,0) at the bottom
 * middle. `own`: { kind, fills } for an own flower.
 */
export function itemSvg(id, own = null, cls = '') {
  const it = itemById(id);
  const c = cls ? ` class="${cls}"` : '';
  if (!it) return `<svg${c} viewBox="0 0 10 10" aria-hidden="true"></svg>`;
  if (it.kind === 'own') {
    // the page's flower: 200 wide frame, standing on (100, 190); crop round the flower
    return `<svg${c} viewBox="30 4 140 190" aria-hidden="true">${ownFlowerArt(own?.kind || 'tulp', own?.fills || {})}</svg>`;
  }
  const fr = GARDEN_FRAMES[id] || [-it.w / 2, -it.h, it.w / 2, 0];
  const pad = 2;
  const x0 = fr[0] - pad;
  const y0 = fr[1] - pad;
  return `<svg${c} viewBox="${x0} ${y0} ${fr[2] - fr[0] + 2 * pad} ${fr[3] - fr[1] + 2 * pad}" aria-hidden="true">${GARDEN_ART[id] || ''}</svg>`;
}

/** The share of a thing's box above its ground point and its width, for placing it (fractions). */
export function itemBox(id) {
  const it = itemById(id);
  if (!it) return { w: 10, h: 10, below: 0, left: 0.5 };
  if (it.kind === 'own') return { w: OWN_SIZE.w, h: (OWN_SIZE.w * 190) / 140, below: 4 / 190, left: 0.5 };
  const fr = GARDEN_FRAMES[id] || [-it.w / 2, -it.h, it.w / 2, 0];
  const pad = 2;
  const w = fr[2] - fr[0] + 2 * pad;
  const h = fr[3] - fr[1] + 2 * pad;
  return { w, h, below: (fr[3] + pad) / h, left: (0 - (fr[0] - pad)) / w };
}

/** The home tile: a little garden with a sunflower, a tulip, a bush and a robin. */
export function tileSvg() {
  const put = (id, x, y, s) => {
    const fr = GARDEN_FRAMES[id];
    return fr ? `<g transform="translate(${x} ${y}) scale(${s})">${GARDEN_ART[id]}</g>` : '';
  };
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/>
<path d="M0 62Q30 50 60 58T120 56V120H0Z" fill="#a7dc92"/><circle cx="96" cy="22" r="10" fill="#ffd166" stroke="#f0b43c" stroke-width="2"/>
${put('struik', 30, 92, 0.75)}${put('zonnebloem', 80, 104, 0.95)}${put('tulp', 52, 108, 0.9)}${put('roodborstje', 30, 110, 0.9)}</svg>`;
}

/** The how-to picture: a tulip from the catalog going into the garden. */
export function howSvg() {
  return `<svg viewBox="0 0 200 100" aria-hidden="true"><rect x="2" y="2" width="196" height="96" rx="14" fill="#cdeefc"/>
<path d="M2 60Q60 48 120 56T198 54V86Q198 98 186 98H14Q2 98 2 86Z" fill="#a7dc92"/>
<g transform="translate(40 66) scale(0.9)">${GARDEN_ART.tulp || ''}</g>
<path d="M62 44Q100 20 132 48M124 40l8 8-10 4" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
<g transform="translate(150 86) scale(0.9)">${GARDEN_ART.tulp || ''}</g><g transform="translate(176 90) scale(0.8)">${GARDEN_ART.merel || ''}</g></svg>`;
}
