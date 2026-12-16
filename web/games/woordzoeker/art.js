// Woordzoeker's drawings, all in code and all our own: the home tile (a little letter grid with
// "zon" found and the sun beside it), the how-to picture (a finger dragging along a word) and the
// colours of the found words. The word pictures themselves are the word bank's (letters/pictures.js).
// Presentation attributes only, no ids or url(#).

const INK = '#2f2a5a';
const PAPER = '#fffaf0';
const SUN = '#ffc53d';
const SUN_EDGE = '#e09a00';

/**
 * The colours of found words, in turn: soft, light enough for ink letters on top (4.5:1 or more on
 * each, tested), different in lightness as well as hue.
 */
export const FOUND_COLOURS = Object.freeze(['#ffd66b', '#9fd8ff', '#ffb3c7', '#b6e7a0', '#d4c2ff', '#ffc999', '#a8ece0', '#f2b8f0']);
export const LETTER_INK = INK;

const sun = (x, y, r) => {
  let rays = '';
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const x1 = x + Math.cos(a) * r * 1.3;
    const y1 = y + Math.sin(a) * r * 1.3;
    const x2 = x + Math.cos(a) * r * 1.75;
    const y2 = y + Math.sin(a) * r * 1.75;
    rays += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${SUN_EDGE}" stroke-width="${(r * 0.28).toFixed(1)}" stroke-linecap="round"/>`;
  }
  return `${rays}<circle cx="${x}" cy="${y}" r="${r}" fill="${SUN}" stroke="${SUN_EDGE}" stroke-width="${(r * 0.18).toFixed(1)}"/>` +
    `<circle cx="${x - r * 0.35}" cy="${y - r * 0.1}" r="${r * 0.12}" fill="${INK}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.1}" r="${r * 0.12}" fill="${INK}"/>` +
    `<path d="M${x - r * 0.4} ${y + r * 0.25}q${r * 0.4} ${r * 0.35} ${r * 0.8} 0" fill="none" stroke="${INK}" stroke-width="${(r * 0.13).toFixed(1)}" stroke-linecap="round"/>`;
};

/** A small letter grid: rows of letters at (x, y) with cells of `s`; `mark` = [row, from, to] gets a capsule. */
function letterGrid(rows, x, y, s, mark) {
  const w = rows[0].length * s;
  const h = rows.length * s;
  let out = `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="8" fill="${PAPER}" stroke="${INK}" stroke-width="2.5"/>`;
  if (mark) {
    const [r, a, b] = mark;
    out += `<rect x="${x + a * s + 2}" y="${y + r * s + 2}" width="${(b - a + 1) * s - 4}" height="${s - 4}" rx="${(s - 4) / 2}" fill="${FOUND_COLOURS[0]}" stroke="${SUN_EDGE}" stroke-width="2"/>`;
  }
  rows.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      out += `<text x="${x + c * s + s / 2}" y="${y + r * s + s / 2 + 1}" text-anchor="middle" dominant-baseline="central" font-size="${(s * 0.62).toFixed(1)}" font-weight="800" fill="${INK}" font-family="system-ui, sans-serif">${ch}</text>`;
    });
  });
  return out;
}

/** The home tile. */
export function tileSvg() {
  return `<svg class="wz-tile-svg" viewBox="0 0 120 100" aria-hidden="true">${letterGrid(['bkzm', 'zona', 'eprt', 'iles'], 10, 22, 17, [1, 0, 2])}${sun(98, 26, 11)}` +
    `<path d="M95 52l-3 9 7-5 5 8 4-3-5-8 8-1z" fill="#ffffff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
}

/** The how-to picture: the sun, and a finger's way from the first letter to the last of its word. */
export function howSvg(lang = 'nl') {
  // German (woorden-de): SONNE in capitals, across the whole first row
  if (lang === 'de') {
    return `<svg class="wz-how-svg" viewBox="0 0 300 130" aria-hidden="true">${sun(40, 62, 20)}` +
      `${letterGrid(['SONNE', 'AEMTI'], 90, 24, 36, [0, 0, 4])}` +
      `<path d="M100 118H250" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="6 6"/>` +
      `<path d="M244 111l9 7-9 7" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  // French (woorden-fr): soleil, across the whole first row
  if (lang === 'fr') {
    return `<svg class="wz-how-svg" viewBox="0 0 300 130" aria-hidden="true">${sun(36, 62, 20)}` +
      `${letterGrid(['soleil', 'aemtir'], 78, 24, 34, [0, 0, 5])}` +
      `<path d="M88 116H262" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="6 6"/>` +
      `<path d="M256 109l9 7-9 7" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  const rows = lang === 'en' ? ['ksunp', 'aemti'] : ['kzonp', 'aemti'];
  return `<svg class="wz-how-svg" viewBox="0 0 300 130" aria-hidden="true">${sun(40, 62, 20)}` +
    `${letterGrid(rows, 90, 24, 36, [0, 1, 3])}` +
    `<path d="M132 118H222" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="6 6"/>` +
    `<path d="M216 111l9 7-9 7" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** A tick for a found word's picture. */
export const TICK_SVG = '<svg class="wz-tick" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2f8a3e"/><path d="M6.5 12.5l3.6 3.6 7.4-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
