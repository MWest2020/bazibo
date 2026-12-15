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
