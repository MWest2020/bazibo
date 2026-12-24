// Rusttafel's pictures, our own (SVG drawn in code, after the mockups r0-r4 of docs/design/mockups-2026-12/, in the
// flat ink style; the play screens themselves are drawn on canvases by sand-draw.js and scenes.js). No ids, no url(#),
// no style attributes, no text. The sand colours are Verf mengen's pots (sand.js SAND_COLOURS), each with its own
// pattern, drawn here as marks inside the swatch so colour is never the only cue.
import { mix } from '../verf/mix.js';
import { SAND_COLOURS, PATTERNS, BOTTLES } from './sand.js';

export const INK = '#2e2a5a';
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

/** A round swatch of a sand colour with its pattern (the colour buttons). */
export function swatchSvg(pot) {
  const i = SAND_COLOURS.indexOf(pot);
  const hex = sandHex(pot);
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="${hex}" stroke="${INK}" stroke-width="2.5"/>${patternMarks(PATTERNS[i], 20, 20, 15, markInk(pot))}</svg>`;
}

// ---------- tools ----------

const TOOL_SVG = {
  // the toverlepel: a wooden spoon with three little stars
  lepel: `<path d="M12 31l12-12" stroke="#a86b3c" stroke-width="4.5" stroke-linecap="round"/><ellipse cx="27.5" cy="15.5" rx="6.5" ry="8.5" transform="rotate(45 27.5 15.5)" fill="#e2b07a" stroke="${INK}" stroke-width="2.2"/><path d="M8 8l1.2 2.6 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4z" fill="#f5c542" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/><circle cx="33" cy="31" r="2" fill="#f5c542" stroke="${INK}" stroke-width="1"/><circle cx="18" cy="6" r="1.6" fill="#f5c542" stroke="${INK}" stroke-width="1"/>`,
  // Schudden: a tray between two wiggle marks
  schud: `<rect x="9" y="13" width="22" height="16" rx="3" fill="#f2cf8f" stroke="${INK}" stroke-width="2.4"/><path d="M11 24q4-4 9-1t9-2" fill="none" stroke="#c98f52" stroke-width="2.2" stroke-linecap="round"/><path d="M4 15q-2 6 0 12M36 15q2 6 0 12" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
  // a bottle (the flesje button)
  fles: `<path d="M17 5h6v9c5 2 7 6 7 10v9a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3v-9c0-4 2-8 7-10z" fill="#e3f1f5" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/><path d="M11 28h18v5a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2z" fill="#e69aa3"/><path d="M11 23h18v5H11z" fill="#86b2dc"/><path d="M15 5h10" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`,
  // graven: a finger-wide furrow with its light and dark edge
  graven: `<rect x="4" y="6" width="32" height="28" rx="5" fill="#f2cf8f" stroke="${INK}" stroke-width="2.3"/><path d="M8 26c6-10 12 4 24-10" fill="none" stroke="#a8742f" stroke-width="5" stroke-linecap="round"/><path d="M8 29c6-10 12 4 24-10" fill="none" stroke="#fff3d6" stroke-width="2" stroke-linecap="round"/>`,
  // harken: a rake
  harken: `<path d="M20 4v16" stroke="#a86b3c" stroke-width="3.5" stroke-linecap="round"/><path d="M7 21h26" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M9 22v11M15.7 22v11M24.3 22v11M31 22v11" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  // kasteel: a sand castle tower
  kasteel: `<path d="M9 34V15h4v4h4v-4h6v4h4v-4h4v19z" fill="#e2b07a" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/><path d="M17 34v-7a3 3 0 0 1 6 0v7" fill="#a8742f" stroke="${INK}" stroke-width="2"/><path d="M20 4v8M20 4l7 3-7 3" fill="#e69aa3" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
  // water: a little bucket pouring
  water: `<g transform="rotate(-28 18 18)"><path d="M8 10h20l-3 20H11z" fill="#59b3a6" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/><path d="M6 10h24" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g><path d="M29 22q3 5 1 10" fill="none" stroke="#3fb4b6" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="35" r="2.4" fill="#3fb4b6"/>`,
  // Weer rustig: three slow waves
  rustig: `<g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"><path d="M5 13q4-5 7.5 0t7.5 0 7.5 0 7.5 0"/><path d="M5 21q4-5 7.5 0t7.5 0 7.5 0 7.5 0"/><path d="M5 29q4-5 7.5 0t7.5 0 7.5 0 7.5 0"/></g>`,
  back: `<path d="M24 9 13 20l11 11" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`,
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
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${shape}" fill="#e3f1f5" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/><path d="M12 30h16" stroke="#e69aa3" stroke-width="4"/><path d="M12 25h16" stroke="#86b2dc" stroke-width="4"/></svg>`;
}

// ---------- the activities' pictures (menu cards, 160 x 100) ----------

function sandCard() {
  let s = `<rect x="2" y="2" width="156" height="96" rx="12" fill="#f6eedd" stroke="${INK}" stroke-width="3"/>`;
  // a heap of three colours poured on top of each other, each with its marks, and a stream of grains from above
  const heap = (pot, d, pattern, cx, cy, r) => `<path d="${d}" fill="${sandHex(pot)}"/>${patternMarks(pattern, cx, cy, r, markInk(pot), 1.3)}`;
  s += heap('blauw', 'M10 96L52 60h12l46 36z', 'hstripes', 58, 84, 9);
  s += heap('geel', 'M58 96L96 58h10l46 38z', 'plain', 0, 0, 0);
  s += heap('rood', 'M40 96L74 72h8l34 24z', 'dots', 78, 88, 7);
  for (let k = 0; k < 8; k++) s += `<circle cx="${f1(101 + Math.sin(k * 1.7) * 2.5)}" cy="${f1(10 + k * 6)}" r="2.1" fill="${sandHex('geel')}" stroke="${INK}" stroke-width="0.7"/>`;
  s += `<rect x="2" y="2" width="156" height="96" rx="12" fill="none" stroke="${INK}" stroke-width="3"/>`;
  return s;
}

function trayCard() {
  let s = `<rect x="2" y="2" width="156" height="96" rx="12" fill="#f2cf8f" stroke="${INK}" stroke-width="3"/>`;
  // a furrow with its dark and light edge, a moat of water round a castle
  s += `<path d="M14 30c20-14 40 10 70-6" fill="none" stroke="#c98f52" stroke-width="8" stroke-linecap="round"/><path d="M14 34c20-14 40 10 70-6" fill="none" stroke="#fff3d6" stroke-width="3" stroke-linecap="round"/>`;
  s += `<circle cx="112" cy="62" r="27" fill="#c98f52"/><circle cx="112" cy="62" r="24" fill="#3fb4b6"/><circle cx="112" cy="62" r="15" fill="#e2b07a" stroke="${INK}" stroke-width="2.4"/>`;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    s += `<rect x="${f1(112 + Math.cos(a) * 13 - 3)}" y="${f1(62 + Math.sin(a) * 13 - 3)}" width="6" height="6" rx="1" fill="#f2cf8f" stroke="${INK}" stroke-width="1.4"/>`;
  }
  s += `<path d="M24 74q8-6 16 0t16 0" fill="none" stroke="#c98f52" stroke-width="4" stroke-linecap="round"/><path d="M24 82q8-6 16 0t16 0" fill="none" stroke="#c98f52" stroke-width="4" stroke-linecap="round"/>`;
  s += `<rect x="2" y="2" width="156" height="96" rx="12" fill="none" stroke="${INK}" stroke-width="3"/>`;
  return s;
}

/** A round fish seen from above, nose to +x (the pond and its card). */
export function fishSvg(x, y, rot, c, c2, sc = 1) {
  const DK = '#0c4f5c';
  return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${sc})"><path d="M-26 0C-44 -6 -58 -22 -62 -14S-52 0 -62 14S-44 6 -26 0z" fill="${c2}" stroke="${DK}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="0" cy="0" rx="34" ry="23" fill="${c}" stroke="${DK}" stroke-width="3"/><circle cx="20" cy="-11" r="4.2" fill="${INK}"/><circle cx="20" cy="11" r="4.2" fill="${INK}"/></g>`;
}

function pondCard() {
  const DK = '#0c4f5c';
  let s = `<rect x="2" y="2" width="156" height="96" rx="12" fill="#1b8a90" stroke="${INK}" stroke-width="3"/>`;
  for (const [r, o] of [[10, 0.9], [20, 0.7], [30, 0.5], [40, 0.3]]) s += `<circle cx="66" cy="48" r="${r}" fill="none" stroke="#d6f6f2" stroke-width="2.5" opacity="${o}"/>`;
  s += `<circle cx="66" cy="48" r="5" fill="#ffffff" opacity="0.85"/>`;
  s += `<g transform="translate(128 26) rotate(20)"><path d="M0 0L18 -4A18 18 0 1 0 18 4Z" fill="#62b96b" stroke="${DK}" stroke-width="2"/></g>`;
  s += `<g transform="translate(26 80) rotate(200)"><path d="M0 0L13 -3A13 13 0 1 0 13 3Z" fill="#62b96b" stroke="${DK}" stroke-width="2"/></g>`;
  s += fishSvg(118, 72, -150, '#f59a62', '#ffd9b8', 0.36) + fishSvg(28, 26, 30, '#ffd23f', '#fff1b8', 0.32);
  s += `<rect x="2" y="2" width="156" height="96" rx="12" fill="none" stroke="${INK}" stroke-width="3"/>`;
  return s;
}

function lightsCard() {
  let s = `<rect x="2" y="2" width="156" height="96" rx="12" fill="#1e2258" stroke="${INK}" stroke-width="3"/>`;
  s += `<path d="M4 80q40-14 80-4t72-6V94a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#2d3378"/>`;
  s += `<circle cx="62" cy="44" r="26" fill="#ffc861" opacity="0.22"/><circle cx="62" cy="44" r="14" fill="#ffd98a" opacity="0.3"/>`;
  for (let i = 0; i < 16; i++) {
    const a = i * 2.39996;
    const d = 6 + Math.sqrt(i) * 5.5;
    s += `<circle cx="${f1(62 + Math.cos(a) * d)}" cy="${f1(44 + Math.sin(a) * d * 0.9)}" r="2.2" fill="#fff2c2"/>`;
  }
  for (const [x, y] of [[120, 24], [134, 52], [108, 66], [22, 22], [30, 60], [146, 18]]) s += `<circle cx="${x}" cy="${y}" r="4.5" fill="#ffc861" opacity="0.3"/><circle cx="${x}" cy="${y}" r="2" fill="#fff2c2"/>`;
  s += `<circle cx="62" cy="44" r="5" fill="#fff8e0"/>`;
  s += `<rect x="2" y="2" width="156" height="96" rx="12" fill="none" stroke="${INK}" stroke-width="3"/>`;
  return s;
}

/** Kleurenwind's colours (light, so where ribbons cross they mix like paint: the three primaries of print and their mixes). */
export const WIND_COLOURS = Object.freeze([
  Object.freeze({ id: 'geel', hex: '#ffe27a', pattern: 'dots' }),
  Object.freeze({ id: 'blauw', hex: '#86cdf5', pattern: 'hstripes' }),
  Object.freeze({ id: 'roze', hex: '#f59bc0', pattern: 'diag' }),
  Object.freeze({ id: 'groen', hex: '#b5e3a1', pattern: 'checks' }),
  Object.freeze({ id: 'oranje', hex: '#ffc38a', pattern: 'rings' }),
  Object.freeze({ id: 'paars', hex: '#c9b2f0', pattern: 'cross' }),
]);

function windCard() {
  let s = `<rect x="2" y="2" width="156" height="96" rx="12" fill="#fcf8f1" stroke="${INK}" stroke-width="3"/>`;
  const rib = [
    ['M16 36C40 20 64 52 92 40S128 20 144 30', 0, 'dots'],
    ['M30 84C44 62 64 58 82 44S110 22 132 16', 1, 'hstripes'],
    ['M144 76C120 88 104 66 80 72S44 88 20 70', 2, 'diag'],
  ];
  for (const [d, i] of rib) s += `<path d="${d}" fill="none" stroke="${WIND_COLOURS[i].hex}" stroke-width="16" stroke-linecap="round" opacity="0.88"/>`;
  s += `<rect x="2" y="2" width="156" height="96" rx="12" fill="none" stroke="${INK}" stroke-width="3"/>`;
  return s;
}

const CARDS = { strooien: sandCard, graven: trayCard, vijver: pondCard, lichtjes: lightsCard, kleurenwind: windCard };
/** The picture of an activity (the menu's cards). */
export const activitySvg = (id) => `<svg class="rt-card-svg" viewBox="0 0 160 100" aria-hidden="true">${CARDS[id]()}</svg>`;

/** The home tile: the four calm tables in a square. */
export function tileSvg() {
  const at = (x, y, inner) => `<g transform="translate(${x} ${y}) scale(0.62)">${inner}</g>`;
  return `<svg class="rt-tile-svg" viewBox="0 0 208 130" aria-hidden="true">${at(2, 2, sandCard())}${at(106, 2, pondCard())}${at(2, 67, lightsCard())}${at(106, 67, windCard())}</svg>`;
}

/** The padlock of "Voor begeleiders". */
export const PADLOCK = `<svg viewBox="0 0 30 30" aria-hidden="true"><rect x="7" y="13" width="16" height="12" rx="3" fill="currentColor"/><path d="M10 13V9a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-width="2.8"/></svg>`;
