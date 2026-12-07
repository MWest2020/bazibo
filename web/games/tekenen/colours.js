// "Meer kleuren" (Mark, 7 Dec 2026: "is een colour picker of wheel een optie?"): a sheet of big
// swatches next to the fixed palette, for children of 3 to 10. Not a wheel: a wheel or a slider
// asks for a precise drag that small fingers miss, gives colours a child cannot tell apart, and has
// no name a screen reader can say. The sheet is a grid of HUES rows from light to dark (SHADES
// columns), every swatch at least 44 px with its own name ("lichtblauw", "donkerrood"). The fixed
// palette stays the default and stays as it was. Pure, tested in tests/tekenen.test.js.
//
// A colour from the sheet is stored on an item as `h: '#rrggbb'` next to its ordinary palette
// colour `c`, which is the nearest colour of the palette (never white, the eraser): an older app
// that does not know `h` draws the item in that colour (drawing.js).
import { PALETTE, WHITE } from '../kleuren/art.js';
import { FILL_TOLERANCE } from './fill.js';

/** The rows of the sheet (strings: teken.hue.<id>). */
export const HUES = Object.freeze(['rood', 'oranje', 'geel', 'geelgroen', 'groen', 'turquoise', 'blauw', 'paars', 'roze', 'bruin', 'grijs']);
/** The columns: very light, light, the colour itself, dark (strings: teken.shade.<n>). */
export const SHADES = 4;

// Every swatch keeps one channel at least FILL_TOLERANCE + 8 below white, so a line in the lightest
// one is still a wall for the paint bucket on a white page (tests/tekenen.test.js).
const ROWS = {
  rood: ['#ffcccc', '#ff8a8a', '#d81e1e', '#8c1010'],
  oranje: ['#ffdcbf', '#ffb070', '#f06c00', '#9a4100'],
  geel: ['#fff3b0', '#ffe866', '#f5c400', '#a88400'],
  geelgroen: ['#e6f7bd', '#c8ef6e', '#86c21b', '#4f7a0a'],
  groen: ['#cdf2d6', '#7fdc98', '#1f9a47', '#0d5c2a'],
  turquoise: ['#c8f2ee', '#6fe0d6', '#119e93', '#08605a'],
  blauw: ['#d0e1ff', '#8fb8ff', '#2457d6', '#142f80'],
  paars: ['#e2d2ff', '#bb9af2', '#7b3fd1', '#46207e'],
  roze: ['#ffcfe8', '#ff9fd1', '#e0408f', '#93245a'],
  bruin: ['#eed6bf', '#cf9c6e', '#8a5428', '#4e2c12'],
  grijs: ['#d6d6de', '#b4b4c0', '#80808c', '#4c4c56'],
};

/** Every swatch of the sheet, row by row: { hex, hue, shade }. */
export const SHEET = Object.freeze(HUES.flatMap((hue) => ROWS[hue].map((hex, shade) => Object.freeze({ hex, hue, shade }))));

/** How many colours from the sheet are remembered on the device (newest first). */
export const RECENT_MAX = 6;

/** A colour as the sheet and a drawing keep it: '#rrggbb', lower case. */
export const HEX_RE = /^#[0-9a-f]{6}$/;
export const isHex = (v) => typeof v === 'string' && HEX_RE.test(v);

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const dist = (a, b) => {
  const [p, q] = [rgb(a), rgb(b)];
  return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
};

/** The nearest colour of the palette, never white (white is the eraser): what an older app shows. */
export function nearestPalette(hex) {
  let best = 0;
  for (let i = 0; i < PALETTE.length; i++) if (i !== WHITE && dist(hex, PALETTE[i]) < dist(hex, PALETTE[best])) best = i;
  return best;
}

/** The swatch of the sheet that is (or is nearest to) a colour, for its name. */
export function sheetSwatch(hex) {
  if (!isHex(hex)) return SHEET[0];
  let best = SHEET[0];
  for (const s of SHEET) if (dist(hex, s.hex) < dist(hex, best.hex)) best = s;
  return best;
}

/** The name of a colour for a screen reader, through `t` ("lichtblauw", "dark red"). */
export const colourName = (t, hex) => {
  const s = sheetSwatch(hex);
  return t(`teken.shade.${s.shade}`, { hue: t(`teken.hue.${s.hue}`) });
};

/** The remembered colours as they may be used: only '#rrggbb', no repeats, at most RECENT_MAX. */
export function cleanRecent(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const v of list) {
    const hex = typeof v === 'string' ? v.toLowerCase() : '';
    if (isHex(hex) && !out.includes(hex)) out.push(hex);
    if (out.length >= RECENT_MAX) break;
  }
  return out;
}

/** The remembered colours with `hex` picked: first, once, at most RECENT_MAX. */
export const addRecent = (list, hex) => cleanRecent([hex, ...cleanRecent(list)]);

/** Whether a colour stops the paint bucket on white (one channel far enough from 255). */
export const wallOnWhite = (hex) => rgb(hex).some((v) => 255 - v > FILL_TOLERANCE + 8);
