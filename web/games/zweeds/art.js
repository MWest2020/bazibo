// Zweedse puzzel's drawings, all in code and all our own: the arrow of a clue cell (→ or ↓), the
// little speech bubble of a written clue, the home tile (a mini crossword with the sun's clue) and
// the how-to picture. The word pictures themselves are the word bank's (letters/pictures.js).
// Presentation attributes only, no ids or url(#).

const INK = '#2f2a5a';
const PAPER = '#fffaf0';
const CLUE = '#ffe9a8';
const SUN = '#ffc53d';
const SUN_EDGE = '#e09a00';

/** The arrow of a clue cell: 'A' points right, 'D' points down (an svg for the corner of the cell). */
export function arrowSvg(dir) {
  const path = dir === 'A' ? 'M3 12h13M11 6l7 6-7 6' : 'M12 3v13M6 11l6 7 6-7';
  return `<svg class="zw-arrow zw-arrow-${dir}" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** A written clue's cell: a little speech bubble with three dots (the sentence is in the clue bar). */
export function bubbleSvg() {
  return `<svg class="zw-bubble" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 10h32a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H22l-9 8v-8H8a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" fill="#ffffff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<circle cx="16" cy="22" r="3" fill="${INK}"/><circle cx="24" cy="22" r="3" fill="${INK}"/><circle cx="32" cy="22" r="3" fill="${INK}"/></svg>`;
}

const sun = (x, y, r) => {
  let rays = '';
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    rays += `<path d="M${(x + Math.cos(a) * r * 1.3).toFixed(1)} ${(y + Math.sin(a) * r * 1.3).toFixed(1)}L${(x + Math.cos(a) * r * 1.7).toFixed(1)} ${(y + Math.sin(a) * r * 1.7).toFixed(1)}" stroke="${SUN_EDGE}" stroke-width="${(r * 0.26).toFixed(1)}" stroke-linecap="round"/>`;
  }
  return `${rays}<circle cx="${x}" cy="${y}" r="${r}" fill="${SUN}" stroke="${SUN_EDGE}" stroke-width="${(r * 0.18).toFixed(1)}"/>` +
    `<circle cx="${x - r * 0.35}" cy="${y - r * 0.1}" r="${r * 0.12}" fill="${INK}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.1}" r="${r * 0.12}" fill="${INK}"/>` +
    `<path d="M${x - r * 0.4} ${y + r * 0.25}q${r * 0.4} ${r * 0.35} ${r * 0.8} 0" fill="none" stroke="${INK}" stroke-width="${(r * 0.13).toFixed(1)}" stroke-linecap="round"/>`;
};

const cell = (x, y, s, fill, ch = '', green = false) =>
  `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="4" fill="${green ? '#c9efc0' : fill}" stroke="${INK}" stroke-width="2"/>` +
  (ch ? `<text x="${x + s / 2}" y="${y + s / 2 + 1}" text-anchor="middle" dominant-baseline="central" font-size="${(s * 0.62).toFixed(1)}" font-weight="800" fill="${INK}" font-family="system-ui, sans-serif">${ch}</text>` : '');

/** The home tile: the sun in a clue cell with its arrow, "zon" across, a down word through the o. */
export function tileSvg() {
  const s = 24;
  const x0 = 10;
  const y0 = 26;
  let out = cell(x0, y0, s, CLUE) + sun(x0 + s / 2, y0 + s / 2, 6.5);
  out += `<path d="M${x0 + s - 6} ${y0 + s / 2 - 4}l5 4-5 4" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  out += cell(x0 + s, y0, s, PAPER, 'z', true) + cell(x0 + 2 * s, y0, s, PAPER, 'o', true) + cell(x0 + 3 * s, y0, s, PAPER, 'n', true);
  out += cell(x0 + 2 * s, y0 - s, s, CLUE) + `<path d="M${x0 + 2.5 * s - 4} ${y0 - 7}l4 5 4-5" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  out += cell(x0 + 2 * s, y0 + s, s, PAPER, 'k') + cell(x0 + 2 * s, y0 + 2 * s, s, PAPER, '');
  return `<svg class="zw-tile-svg" viewBox="0 0 120 100" aria-hidden="true">${out}</svg>`;
}

/** The how-to picture: the sun's clue, its arrow, the word typed letter by letter on big keys. */
export function howSvg(lang = 'nl') {
  const de = lang === 'de'; // German (woorden-de-2): SONNE in capitals, two more squares
  const fr = lang === 'fr'; // French (woorden-fr): soleil, four more squares
  const [a, b] = lang === 'en' ? ['s', 'u'] : de ? ['S', 'O'] : fr ? ['s', 'o'] : ['z', 'o'];
  const keys = de ? ['M', 'N', 'P'] : fr ? ['k', 'l', 'm'] : ['m', 'n', 'p']; // "zon", "sun" and "Sonne" go on with n, "soleil" with l
  const s = 40;
  let out = cell(20, 14, s, CLUE) + sun(40, 34, 10) + `<path d="M52 28l6 6-6 6" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  out += cell(60, 14, s, PAPER, a, true) + cell(100, 14, s, PAPER, b, true) + cell(140, 14, s, PAPER, '');
  if (de || fr) out += cell(180, 14, s, PAPER, '') + cell(220, 14, s, PAPER, '');
  if (fr) out += cell(260, 14, s, PAPER, '');
  keys.forEach((ch, k) => {
    out += `<rect x="${170 + k * 42}" y="76" width="36" height="40" rx="8" fill="#ffffff" stroke="${INK}" stroke-width="2.5"/>` +
      `<text x="${188 + k * 42}" y="97" text-anchor="middle" dominant-baseline="central" font-size="22" font-weight="800" fill="${INK}" font-family="system-ui, sans-serif">${ch}</text>`;
  });
  // the finger's way from the n key up to the empty square
  out += `<path d="M230 72c-10-26-40-34-62-22" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 6"/><path d="M170 42l-8 8 10 3" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg class="zw-how-svg" viewBox="0 0 300 130" aria-hidden="true">${out}</svg>`;
}
