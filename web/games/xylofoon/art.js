// Xylofoon pictures, drawn in code: the home tile (a toy xylophone with its two mallets) and the menu cards (free play,
// Echo, the wooden and the metal instrument). The bars on the play screen are buttons styled in xylofoon.css.
import { COLOURS, BAR_COUNT, barLength } from './bars.js';

const INK = '#28245c';
const WOOD = '#b9793a';
const WOOD_DARK = '#8a5424';
const METAL_FRAME = '#4f43c4';
const METAL_FRAME_DARK = '#382e9c';

/**
 * A xylophone seen from above: two rails of a frame, then the bars side by side from long (low, left) to short (high,
 * right), each with two nails. `kind` 'hout' (a wooden frame, plain bars) or 'metaal' (a purple frame, shiny bars).
 */
function xylo(x0, y0, w, h, kind = 'hout', n = BAR_COUNT, lit = []) {
  const gap = w * 0.018;
  const bw = (w - gap * (n - 1)) / n;
  const rail = Math.max(2.4, h * 0.075);
  const at = (i, f) => {
    const len = h * barLength(i, n);
    return y0 + (h - len) / 2 + len * f;
  };
  const frame = kind === 'metaal' ? METAL_FRAME : WOOD;
  const frameDark = kind === 'metaal' ? METAL_FRAME_DARK : WOOD_DARK;
  let s = '';
  // the frame's two rails, slanting in as the bars get shorter
  for (const f of [0.2, 0.8]) {
    s += `<path d="M${x0 - gap} ${at(0, f)} L${x0 + w + gap} ${at(n - 1, f)}" stroke="${frameDark}" stroke-width="${rail + 2}" stroke-linecap="round"/>`;
    s += `<path d="M${x0 - gap} ${at(0, f)} L${x0 + w + gap} ${at(n - 1, f)}" stroke="${frame}" stroke-width="${rail}" stroke-linecap="round"/>`;
  }
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (bw + gap);
    const top = at(i, 0);
    const len = at(i, 1) - top;
    const c = COLOURS[i % COLOURS.length];
    if (lit.includes(i)) s += `<rect x="${x - 3.5}" y="${top - 3.5}" width="${bw + 7}" height="${len + 7}" rx="${bw * 0.42}" fill="#ffc531" stroke="${INK}" stroke-width="1.2"/>`;
    s += `<rect x="${x}" y="${top}" width="${bw}" height="${len}" rx="${bw * 0.32}" fill="${c}" stroke="${INK}" stroke-width="1.6"/>`;
    if (kind === 'metaal') s += `<rect x="${x + bw * 0.26}" y="${top + len * 0.08}" width="${bw * 0.2}" height="${len * 0.84}" rx="${bw * 0.1}" fill="#fff" opacity=".55"/>`;
    for (const f of [0.2, 0.8]) s += `<circle cx="${x + bw / 2}" cy="${at(i, f)}" r="${Math.max(1.1, bw * 0.13)}" fill="${INK}"/>`;
  }
  return s;
}

/** A mallet: a stick from (x1, y1) to a round head at (x2, y2). */
function mallet(x1, y1, x2, y2, r, head = '#ffd166') {
  return `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${WOOD_DARK}" stroke-width="${r * 0.55}" stroke-linecap="round"/>` +
    `<circle cx="${x2}" cy="${y2}" r="${r}" fill="${head}" stroke="${INK}" stroke-width="1.6"/>`;
}

export function tileSvg() {
  return `<svg class="xy-tile-svg" viewBox="0 0 100 100" aria-hidden="true">${xylo(10, 18, 80, 62)}${mallet(88, 96, 66, 62, 6)}${mallet(14, 98, 32, 70, 6, '#ff8fb1')}</svg>`;
}

/** Two little sound waves beside a point: the Echo card's sign of a tune going out and coming back. */
function waves(x, y, s, dir = 1) {
  let p = '';
  for (const r of [0.55, 1]) p += `<path d="M${x + dir * s * r * 0.35} ${y - s * r} Q${x + dir * s * r} ${y} ${x + dir * s * r * 0.35} ${y + s * r}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
  return p;
}

/** The picture on a menu card: `free` the xylophone and a mallet, `echo` the bars with sound going out and coming back,
 *  `hout` and `metaal` the two instruments. */
export function cardSvg(id) {
  if (id === 'echo') {
    return `<svg viewBox="0 0 84 62" aria-hidden="true">${xylo(16, 14, 52, 40)}${waves(10, 34, 9, -1)}${waves(74, 34, 9, 1)}</svg>`;
  }
  if (id === 'metaal') return `<svg viewBox="0 0 84 62" aria-hidden="true">${xylo(8, 8, 68, 48, 'metaal')}</svg>`;
  if (id === 'hout') return `<svg viewBox="0 0 84 62" aria-hidden="true">${xylo(8, 8, 68, 48, 'hout')}</svg>`;
  return `<svg viewBox="0 0 84 62" aria-hidden="true">${xylo(6, 6, 62, 46)}${mallet(80, 60, 64, 36, 5)}</svg>`;
}

/** The Echo how-to picture: three bars lit (gold), with one, two and three dots above them for their order, and a
 *  mallet ready to play them back (no words in a picture). */
export function howSvg() {
  const tune = [2, 4, 3];
  const x0 = 14;
  const w = 132;
  const bw = (w - w * 0.018 * 7) / 8;
  let s = xylo(x0, 24, w, 62, 'hout', BAR_COUNT, tune);
  tune.forEach((bar, k) => {
    const cx = x0 + bar * (bw + w * 0.018) + bw / 2;
    for (let d = 0; d <= k; d++) s += `<circle cx="${cx}" cy="${17 - d * 6.4}" r="2.6" fill="${INK}"/>`;
  });
  s += mallet(156, 98, 136, 74, 6);
  return `<svg viewBox="0 0 164 100" aria-hidden="true">${s}</svg>`;
}
