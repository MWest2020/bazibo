// Rusttafel's pictures, our own (SVG drawn in code, after the mockups r0-r4 of docs/design/mockups-2026-12/, in the
// flat ink style; the play screens themselves are drawn on canvases by sand-draw.js and scenes.js). No ids, no url(#),
// no style attributes, no text. The sand colours are Verf mengen's pots (sand.js SAND_COLOURS), each with its own
// pattern, drawn here as marks inside the swatch so colour is never the only cue.
import { mix } from '../verf/mix.js';
import { SAND_COLOURS, PATTERNS, BOTTLES } from './sand.js';
import { shapeSvg, KINDS } from './shapes.js';

export const INK = '#28245c'; // the brand's ink (v2 had its own, a shade off)
/** One white shine per object, as every Bazibo picture has. */
const shine = (d, w = 2.5) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity="0.55"/>`;
const f1 = (n) => +n.toFixed(1);

/** The hex of a sand colour (a pot of Verf mengen). */
export const sandHex = (pot) => mix({ [pot]: 1 }).colour;
/** The ink of a pattern on a colour: dark on light colours, light on dark ones. */
const markInk = (pot) => (['zwart', 'blauw', 'paars', 'groen', 'rood'].includes(pot) ? '#ffffff' : INK);

/** The marks of a pattern inside a circle (cx, cy, r): dots, stripes, ... (shapes only, no <pattern>). */
export function patternMarks(pattern, cx, cy, r, ink, w = 1.6) {
  const inside = (x, y, m = 0) => Math.hypot(x - cx, y - cy) <= r - m;
  const step = r / 2.6;
  let s = '';
  const line = (x1, y1, x2, y2) => `<path d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" stroke="${ink}" stroke-width="${f1(w)}" stroke-linecap="round" opacity="0.75"/>`;
  // a chord of the circle at offset o along direction (dx, dy) (normal n)
  const chord = (o, ang) => {
    const nx = Math.cos(ang);
    const ny = Math.sin(ang);
    const half = Math.sqrt(Math.max(0, (r * 0.82) ** 2 - o * o));
    if (half < 1) return '';
    const px = cx + nx * o;
    const py = cy + ny * o;
    return line(px - ny * half, py + nx * half, px + ny * half, py - nx * half);
  };
  if (pattern === 'dots' || pattern === 'speckle') {
    for (let y = cy - r; y <= cy + r; y += step) for (let x = cx - r; x <= cx + r; x += step) if (inside(x, y, w * 1.8)) s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(pattern === 'dots' ? w * 0.9 : w * 0.6)}" fill="${ink}" opacity="0.75"/>`;
  } else if (pattern === 'hstripes') for (let o = -r; o <= r; o += step * 1.2) s += chord(o, Math.PI / 2);
  else if (pattern === 'vstripes') for (let o = -r; o <= r; o += step * 1.2) s += chord(o, 0);
  else if (pattern === 'diag') for (let o = -r; o <= r; o += step * 1.2) s += chord(o, Math.PI / 4);
  else if (pattern === 'checks') {
    for (let y = cy - r; y <= cy + r; y += step) for (let x = cx - r; x <= cx + r; x += step) if (inside(x, y, step * 0.6) && Math.round((x - cx) / step + (y - cy) / step) % 2 === 0) s += `<rect x="${f1(x - step * 0.3)}" y="${f1(y - step * 0.3)}" width="${f1(step * 0.6)}" height="${f1(step * 0.6)}" fill="${ink}" opacity="0.7"/>`;
  } else if (pattern === 'rings') {
    for (const rr of [r * 0.28, r * 0.58]) s += `<circle cx="${cx}" cy="${cy}" r="${f1(rr)}" fill="none" stroke="${ink}" stroke-width="${f1(w)}" opacity="0.75"/>`;
  } else if (pattern === 'cross') {
    for (const [dx, dy] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42], [0, 0]]) {
      const x = cx + dx * r;
      const y = cy + dy * r;
      const a = r * 0.16;
      s += line(x - a, y, x + a, y) + line(x, y - a, x, y + a);
    }
  }
  return s;
}

/** A round swatch of a sand colour with its pattern and one shine (the colour buttons: Kralen's bead, Tekenen's swatch). */
export function swatchSvg(pot) {
  const i = SAND_COLOURS.indexOf(pot);
  const hex = sandHex(pot);
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17.5" fill="${hex}" stroke="${INK}" stroke-width="2.5"/>${patternMarks(PATTERNS[i], 20, 20, 14, markInk(pot))}${shine('M8 15.5a13 13 0 0 1 7.5-7.5')}</svg>`;
}

// ---------- tools ----------

// an outlined stroke: the path once in ink, wider, and once in its colour (as Mijn tuintje's bird legs)
const outlined = (d, colour, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 5}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const TOOL_SVG = {
  // the toverlepel: a wooden spoon with a little heap of a mixed colour in its bowl, and two stars
  lepel: `${outlined('M10 32L22 20', '#d9b48a', 4)}<ellipse cx="27" cy="14" rx="7" ry="9" transform="rotate(45 27 14)" fill="#e7c398" stroke="${INK}" stroke-width="2.5"/><path d="M22.5 15.5c1.5-4 6-5.5 9-3-1 3.5-5 5.5-9 3z" fill="#7b9a52"/>${shine('M23 10.5q2-2.5 5-2.6', 2)}<path d="M8 7l1.2 2.6 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4z" fill="#ffc531" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><circle cx="33" cy="31" r="2.2" fill="#ffc531" stroke="${INK}" stroke-width="1.4"/>`,
  // Schudden: the sand box (a plank and a heap) with two little arcs on each side
  schud: `<path d="M10 28q5-12 10-12t10 12z" fill="#e9b43f" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><rect x="7" y="27" width="26" height="6" rx="2" fill="#d9b48a" stroke="${INK}" stroke-width="2.5"/>${shine('M15 22q2-3 4-4', 2)}<path d="M4 14q-2 5 0 10M36 14q2 5 0 10M8.5 11q-1.5 3 0 6M31.5 11q1.5 3 0 6" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
  // a bottle (the flesje button)
  fles: `<path d="M17 5h6v9c5 2 7 6 7 10v9a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3v-9c0-4 2-8 7-10z" fill="#e4f3f8" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M11.3 28h17.4v5a1.7 1.7 0 0 1-1.7 1.7H13a1.7 1.7 0 0 1-1.7-1.7z" fill="#ef84b6"/><path d="M11.3 23h17.4v5H11.3z" fill="#74b4ea"/>${shine('M13.5 19v5', 2)}<path d="M15 5h10" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`,
  // graven: a toy spade
  graven: `${outlined('M23 17L33 7', '#d9b48a', 3.5)}${outlined('M29.5 4.5l6 6', '#d9b48a', 3.5)}<path d="M12 14l14 14-4 4c-4 4-10 5-16 4-1-6 0-12 4-16z" fill="#e85d56" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>${shine('M10.5 21c-1.5 3-2 6-2 9', 2)}`,
  // harken: a toy rake
  harken: `${outlined('M20 24V4', '#56b6e8', 3.5)}${outlined('M9.5 26v8M16.5 26v8M23.5 26v8M30.5 26v8', '#ffc531', 1.8)}${outlined('M8 25h24', '#ffc531', 3.5)}`,
  // the sand shapes (shapes.js): each tool is the shape itself
  ...Object.fromEntries(KINDS.map((k) => [k, `<g transform="${k === 'taart' ? 'translate(-0.6 -4.6) scale(0.86)' : 'translate(0.8 -0.6) scale(0.8)'}">${shapeSvg(k, undefined, false, 3)}</g>`])),
  // water: a little bucket and a drop
  water: `<path d="M11 12C11 2 29 2 29 12" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><path d="M10 15h20l-2.4 17a2.5 2.5 0 0 1-2.5 2.2H14.9a2.5 2.5 0 0 1-2.5-2.2z" fill="#56b6e8" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><rect x="7.5" y="11" width="25" height="5.5" rx="2.5" fill="#9ed8f5" stroke="${INK}" stroke-width="2.5"/>${shine('M14.5 20l1 9', 2)}<path d="M35 22c1.8 2.6 2.8 4.2 2.8 5.6a2.8 2.8 0 0 1-5.6 0c0-1.4 1-3 2.8-5.6z" fill="#9ed8f5" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  // Weer rustig: three slow waves (in the button's own colour)
  rustig: `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 13q4-5 7.5 0t7.5 0 7.5 0 7.5 0"/><path d="M5 21q4-5 7.5 0t7.5 0 7.5 0 7.5 0"/><path d="M5 29q4-5 7.5 0t7.5 0 7.5 0 7.5 0"/></g>`,
};
/** A tool's picture (40 x 40). */
export const toolSvg = (id) => `<svg viewBox="0 0 40 40" aria-hidden="true">${TOOL_SVG[id] || ''}</svg>`;

/** A bottle's outline for the bottle button (which one is in the tray: none, hoog, rond, pot). */
export function bottleSvg(id) {
  if (!BOTTLES.includes(id)) return toolSvg('fles');
  const shape = {
    hoog: 'M17 4h6v10c4 1 6 3 6 7v12a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V21c0-4 2-6 6-7z',
    rond: 'M17 4h6v11a11 11 0 1 1-6 0z',
    pot: 'M11 9h18v3c3 1 4 3 4 6v14a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4V18c0-3 1-5 4-6z',
  }[id];
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${shape}" fill="#e4f3f8" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M12.5 30h15" stroke="#ef84b6" stroke-width="4"/><path d="M12.5 25.5h15" stroke="#74b4ea" stroke-width="4"/>${shine('M14 19v4', 2)}</svg>`;
}

// ---------- the activities' pictures (menu cards, 152 x 120, shown 76 x 60) ----------
// Loose cut-paper objects on the white card, as Verf mengen's paint blobs (Fable's direction v3), no framed mini scenes;
// outlines 5 units = 2.5 CSS px as shown.
const G = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;

function heaps(withBlue = true) {
  let s = `<g ${G}>`;
  if (withBlue) s += `<path d="M74 106Q98 44 108 44T142 106z" fill="${sandHex('blauw')}"/>`;
  s += `<path d="M36 106Q64 26 76 26T116 106z" fill="${sandHex('rood')}"/><path d="M8 106Q32 60 42 60T76 106z" fill="${sandHex('geel')}"/><path d="M6 106h140" fill="none"/></g>`;
  return s;
}

function sandCard() {
  let s = heaps();
  s += `<g fill="#fff"><circle cx="68" cy="62" r="3"/><circle cx="84" cy="62" r="3"/><circle cx="76" cy="78" r="3"/><circle cx="94" cy="80" r="3"/></g>`;
  s += `<path d="M112 70h14M108 84h24M118 96h20" stroke="#9cc0f0" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  s += `<g fill="${sandHex('rood')}"><circle cx="76" cy="6" r="4"/><circle cx="73" cy="17" r="3.4"/></g>`;
  return s;
}

function trayCard() {
  return `<path d="M10 108Q76 78 142 108z" fill="#f2cf8f" ${G}/><g transform="translate(14 2) scale(2.05)">${shapeSvg('toren', FLAG_CARD)}</g><g transform="translate(64 52) scale(1.12)">${shapeSvg('zeester')}</g><g transform="translate(102 58) scale(1.2)">${TOOL_SVG.graven}</g>`;
}
const FLAG_CARD = '#ef84b6';

/** A fish seen from above, nose to +x, in a 48 x 32 box (the pond's card; scenes.js draws the pond's own). */
export function fishSvg(c = '#ff8a5b', c2 = '#fff6e0') {
  return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M13 16L2 6q4 10 0 20z" fill="${c2}"/><path d="M27 7q-5-6-10-3 4 2 4.5 5zM27 25q-5 6-10 3 4-2 4.5-5z" fill="${c2}"/><path d="M10 16C10 8 21 4.5 31 6c9 1.4 15 5.5 15 10s-6 8.6-15 10C21 27.5 10 24 10 16z" fill="${c}"/></g><path d="M17 13c3-3 9-2.5 10 2.5-1 5.5-7 6-10 3.5z" fill="${c2}"/>${shine('M20 8.8q6-2.3 12-.6', 1.8)}<circle cx="38.5" cy="10.8" r="2.9" fill="${INK}"/><circle cx="38.5" cy="21.2" r="2.9" fill="${INK}"/><circle cx="39.4" cy="9.9" r="1" fill="#fff"/><circle cx="39.4" cy="20.3" r="1" fill="#fff"/><circle cx="33.8" cy="9.6" r="2" fill="#ff8fb1" opacity="0.75"/><circle cx="33.8" cy="22.4" r="2" fill="#ff8fb1" opacity="0.75"/>`;
}

function pondCard() {
  return `<circle cx="52" cy="62" r="34" fill="none" stroke="#9ed8f5" stroke-width="6"/><circle cx="52" cy="62" r="18" fill="none" stroke="#9ed8f5" stroke-width="5" opacity="0.7"/><g transform="translate(42 6)"><path d="M96 66a34 34 0 1 1-10-24L62 66z" fill="#7cc47a" ${G}/><path d="M62 66l-22-10M62 66l-12 22M62 66l8-28" stroke="#4f9a55" stroke-width="3" stroke-linecap="round"/></g><g transform="translate(14 44) scale(1.7)">${fishSvg()}</g>`;
}

/** A firefly light: a pale halo, a core with a rim. */
const light = (x, y, k = 1) => `<circle cx="${x}" cy="${y}" r="${f1(12 * k)}" fill="#f4ff9a" opacity="0.45"/><circle cx="${x}" cy="${y}" r="${f1(6.5 * k)}" fill="#fbffd0" stroke="${INK}" stroke-width="2.5"/>`;

function lightsCard() {
  // a loose cut-paper evening on the white card: a night-blue hill blob, the crescent moon and three lights, outlined
  let s = `<path d="M10 104Q12 70 40 64T92 58 142 74V104z" fill="#26315f" ${G}/>`;
  s += `<path d="M98 10a24 24 0 1 0 18 41 20 20 0 1 1-18-41z" fill="#fff1b8" ${G}/>`;
  for (const [x, y] of [[28, 22], [62, 14], [50, 40]]) s += `<path d="M${x} ${y - 6}l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" fill="#ffd166" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
  s += light(44, 84, 0.9) + light(76, 78) + light(110, 90, 0.8);
  return s;
}

function windCard() {
  let s = '';
  // two paper streamers, each outlined in ink (the card's picture; in the scene the ribbons' edge is their own colour)
  const rib = (d, edge, fill) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="27" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${edge}" stroke-width="22" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="15" stroke-linecap="round"/>`;
  s += rib('M18 44Q52 10 78 44T136 40', '#74b4ea', '#a3d2f2');
  s += rib('M16 86Q50 108 80 76T136 84', '#ef84b6', '#f5a9cb');
  s += `<g transform="translate(100 50) rotate(-20 24 16) scale(2)"><path d="M2 8C6 1 15 0 22 8 15 16 6 15 2 8z" fill="#f08a5e" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 8h13M10 8l3-3M12 8l3 3" fill="none" stroke="#c8653a" stroke-width="1.3" stroke-linecap="round"/></g>`;
  return s;
}

/**
 * Kleurenwind's colours: a light tint for the ribbons (where ribbons cross they multiply like paint, so they must be light)
 * and a solid for the leaves and petals (the brand's night shades), each with its own pattern. `id` names it as Verf
 * mengen does.
 */
export const WIND_COLOURS = Object.freeze([
  Object.freeze({ id: 'geel', hex: '#ffd766', solid: '#e9b43f', pattern: 'dots' }),
  Object.freeze({ id: 'blauw', hex: '#a3d2f2', solid: '#74b4ea', pattern: 'hstripes' }),
  Object.freeze({ id: 'roze', hex: '#f5a9cb', solid: '#ef84b6', pattern: 'cross' }),
  Object.freeze({ id: 'groen', hex: '#9bdcd2', solid: '#4cc0b4', pattern: 'checks' }),
  Object.freeze({ id: 'oranje', hex: '#f8b79a', solid: '#f08a5e', pattern: 'diag' }),
  Object.freeze({ id: 'paars', hex: '#c3b6f5', solid: '#a79bf2', pattern: 'rings' }),
]);
/** With "alles" chosen the leaves take autumn's colours and the petals blossom's. */
export const AUTUMN = Object.freeze(['#e9b43f', '#f08a5e', '#d9663f', '#b97f0a', '#e9b43f', '#8fbf5a']);
export const BLOSSOM = Object.freeze(['#ef84b6', '#fae4ef', '#a79bf2', '#ffffff']);

/** Leaves and petals, in a 24 x 24 box, the long axis along x: [outline, rib]. */
export const LEAVES = Object.freeze([
  ['M3 12C6 4 15 3 21 12C15 21 6 20 3 12Z', 'M1 12H17'],
  ['M3 12C3 9 5 8 6.5 9C6 6 9 4.5 11 6.5C12 4 16 4 16.5 7C19 6.5 21.5 9 21 12C21.5 15 19 17.5 16.5 17C16 20 12 20 11 17.5C9 19.5 6 18 6.5 15C5 16 3 15 3 12Z', 'M1 12H18'],
  ['M4 12L13 4.5C18 4.5 22 8 22 11L19.5 12L22 13C22 16 18 19.5 13 19.5Z', 'M1.5 12H9'],
]);
export const PETALS = Object.freeze([
  ['M3 12C7 7 13 5 18 7C21 8.5 21 11 19.5 12C21 13 21 15.5 18 17C13 19 7 17 3 12Z', 'M6 12H11'],
  ['M4 12A8 5.5 0 1 0 20 12A8 5.5 0 1 0 4 12Z', 'M7 12H11'],
]);

/** A round swatch of a wind colour with its pattern; `-1`: "alles", six wedges of the solids. */
export function windSwatchSvg(i) {
  if (i < 0) {
    let s = '';
    WIND_COLOURS.forEach((c, k) => {
      const a0 = (k / 6) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((k + 1) / 6) * Math.PI * 2 - Math.PI / 2;
      s += `<path d="M20 20L${f1(20 + Math.cos(a0) * 17)} ${f1(20 + Math.sin(a0) * 17)}A17 17 0 0 1 ${f1(20 + Math.cos(a1) * 17)} ${f1(20 + Math.sin(a1) * 17)}Z" fill="${c.solid}"/>`;
    });
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${s}<circle cx="20" cy="20" r="17" fill="none" stroke="${INK}" stroke-width="2.5"/><circle cx="20" cy="20" r="4.5" fill="#ffffff" stroke="${INK}" stroke-width="2"/></svg>`;
  }
  const c = WIND_COLOURS[i];
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="${c.solid}" stroke="${INK}" stroke-width="2.5"/>${patternMarks(c.pattern, 20, 20, 15, INK)}</svg>`;
}

const leafAt = (shape, fill, tf) => `<g transform="${tf}"><path d="${shape[0]}" fill="${fill}" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/><path d="${shape[1]}" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/></g>`;
/** The three kinds of what rides the wind (the toggle's pictures, 48 x 48). */
const MODE_SVG = {
  linten: `<path d="M6 13C14 5 22 17 30 11C35 7 39 8 42 11V20C39 17 35 16 30 20C22 26 14 14 6 22Z" fill="#a3d2f2" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M6 25C14 17 22 29 30 23C35 19 39 20 42 23V32C39 29 35 28 30 32C22 38 14 26 6 34Z" fill="#f5a9cb" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`,
  blaadjes: leafAt(LEAVES[0], '#f08a5e', 'translate(24 22) rotate(-30) scale(1.45) translate(-12 -12)') + leafAt(LEAVES[2], '#e9b43f', 'translate(33 34) rotate(40) scale(0.85) translate(-12 -12)'),
  bloemen: [0, 72, 144, 216, 288].map((a) => leafAt(PETALS[0], '#ef84b6', `translate(24 24) rotate(${a - 90}) translate(3.5 0) scale(0.95) translate(-3 -12)`)).join('') + `<circle cx="24" cy="24" r="4" fill="#e9b43f" stroke="${INK}" stroke-width="1.8"/>`,
};
export const modeSvg = (id) => `<svg viewBox="0 0 48 48" aria-hidden="true">${MODE_SVG[id] || ''}</svg>`;


const CARDS = { strooien: sandCard, graven: trayCard, vijver: pondCard, lichtjes: lightsCard, kleurenwind: windCard };
/** The picture of an activity (the menu's cards). */
export const activitySvg = (id) => `<svg class="rt-card-svg" viewBox="0 0 152 120" aria-hidden="true">${CARDS[id]()}</svg>`;

/** The home tile: one picture, no frame: two heaps of coloured sand, a sand tower standing on them, the moon, two grains. */
export function tileSvg() {
  let s = heaps(false);
  s += `<g transform="translate(40 -8) scale(1.6)">${shapeSvg('toren', FLAG_CARD)}</g>`;
  s += `<path d="M126 10a10 10 0 1 0 7 17 8.3 8.3 0 1 1-7-17z" fill="#fff1b8" stroke="#e6cf7a" stroke-width="3" stroke-linejoin="round"/>`;
  s += `<circle cx="24" cy="34" r="4" fill="${sandHex('geel')}" stroke="${INK}" stroke-width="2"/><circle cx="20" cy="48" r="3.4" fill="${sandHex('geel')}" stroke="${INK}" stroke-width="2"/>`;
  return `<svg class="rt-tile-svg" viewBox="0 0 152 120" aria-hidden="true">${s}</svg>`;
}

/** The padlock of "Voor begeleiders". */
export const PADLOCK = `<svg viewBox="0 0 30 30" aria-hidden="true"><rect x="7" y="13" width="16" height="12" rx="3" fill="currentColor"/><path d="M10 13V9a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-width="2.8"/></svg>`;
