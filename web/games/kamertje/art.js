// Kamertje verhuren's pictures, drawn in code (SVG; no ids, url(#), <use>, styles or text). Our own look:
// a cream paper board with round ink dots, the lines in ink, and each closed box in its owner's colour
// with that owner's own sign in the middle, so the two players' boxes differ by shape as well as by colour
// (for children who see colours differently). The players are Disco's three friends: Blokje (an orange
// square), Bol (a blue circle) and Punt (a purple triangle); a box of Blokje's carries a small square, of
// Bol's a circle, of Punt's a triangle. The computer plays as a friend too, with the robot beside its name.
import { LOOK, BUILD, bodyShape, face } from '../disco/art.js';

export const INK = '#28245c';
export const PAPER = '#fffaf0';
const PAPER_EDGE = '#ecd9c6';
export const GUIDE = '#c9bfe6'; // a line not drawn yet: a soft dotted guide
export const GLOW = '#ffc531'; // the lines of the last turn: a gold glow under the ink

/** The friends a player can be, in the order the picker cycles through them. */
export const FRIENDS = Object.freeze(['blokje', 'bol', 'punt']);
/** Each friend's box colour: a light tint of its body, so the ink lines and the sign stay clear on it. */
export const TINT = Object.freeze({ blokje: '#ffd6c4', bol: '#cfe9f8', punt: '#e3dafb' });

export const friendOk = (id) => FRIENDS.includes(id);

/** The next friend after `id` that is not `taken` (the other player's). */
export function nextFriend(id, taken) {
  const i = FRIENDS.indexOf(id);
  for (let step = 1; step <= FRIENDS.length; step++) {
    const f = FRIENDS[(i + step) % FRIENDS.length];
    if (f !== taken) return f;
  }
  return id;
}

/** A friend's head: the body shape with its face (viewBox 0 0 100 100). */
export function friendSvg(id, { cls = '' } = {}) {
  const key = BUILD[id] ? id : 'blokje';
  return `<svg class="kv-friend${cls ? ` ${cls}` : ''}" data-friend="${key}" viewBox="0 0 100 100" aria-hidden="true">${friendInner(key)}</svg>`;
}

/** A friend's head as SVG content (for viewBox 0 0 100 100). */
function friendInner(id) {
  const key = BUILD[id] ? id : 'blokje';
  const b = BUILD[key];
  const y = key === 'punt' ? -8 : -12; // the body's middle in the box
  return `<g transform="translate(0 ${y})">${bodyShape(key)}${face(b.face[0], b.face[1], LOOK[key].cheek, b.face[2])}</g>`;
}

/**
 * A friend's sign inside a box, centred at (cx, cy), `s` its size (in the board's units): a square, a
 * circle or a triangle in the friend's colour with a dark edge.
 */
export function markSvg(id, cx, cy, s) {
  const look = LOOK[id] || LOOK.blokje;
  const w = (s * 0.12).toFixed(3);
  const h = s / 2;
  const n = (v) => +v.toFixed(3);
  if (id === 'bol') return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(h)}" fill="${look.body}" stroke="${look.edge}" stroke-width="${w}"/>`;
  if (id === 'punt') return `<path d="M${n(cx)} ${n(cy - h * 1.05)}L${n(cx + h * 1.1)} ${n(cy + h * 0.85)}H${n(cx - h * 1.1)}Z" fill="${look.body}" stroke="${look.edge}" stroke-width="${w}" stroke-linejoin="round"/>`;
  return `<rect x="${n(cx - h * 0.9)}" y="${n(cy - h * 0.9)}" width="${n(h * 1.8)}" height="${n(h * 1.8)}" rx="${n(h * 0.3)}" fill="${look.body}" stroke="${look.edge}" stroke-width="${w}"/>`;
}

/**
 * A little board for the menu and the home tile: `n`×`n` boxes on paper, the boxes in `owned` ([row, col,
 * friend]) closed with their four sides, `more` extra lines ([r1, c1, r2, c2] in dots) and one line `glow`
 * being drawn (a gold glow under it). `size`: the drawing's width in its own units (viewBox 0 0 size size).
 */
function littleBoard(n, size, { owned = [], more = [], glow = null } = {}) {
  const pad = size * 0.12;
  const cell = (size - 2 * pad) / n;
  const at = (k) => +(pad + k * cell).toFixed(2);
  const sw = +Math.max(1.2, cell * 0.09).toFixed(2);
  let s = `<rect x="0" y="0" width="${size}" height="${size}" rx="${+(size * 0.14).toFixed(2)}" fill="${PAPER}" stroke="${PAPER_EDGE}" stroke-width="${+(size * 0.02).toFixed(2)}"/>`;
  for (const [r, c, f] of owned) {
    s += `<rect x="${at(c)}" y="${at(r)}" width="${+cell.toFixed(2)}" height="${+cell.toFixed(2)}" fill="${TINT[f]}"/>`;
    s += markSvg(f, at(c) + cell / 2, at(r) + cell / 2, cell * 0.42);
  }
  const path = (r1, c1, r2, c2) => `M${at(c1)} ${at(r1)}L${at(c2)} ${at(r2)}`;
  if (glow) s += `<path d="${path(...glow)}" stroke="${GLOW}" stroke-width="${+(sw * 3.2).toFixed(2)}" stroke-linecap="round" opacity=".8"/>`;
  let d = '';
  for (const [r, c] of owned) d += path(r, c, r, c + 1) + path(r + 1, c, r + 1, c + 1) + path(r, c, r + 1, c) + path(r, c + 1, r + 1, c + 1);
  for (const l of more) d += path(...l);
  if (glow) d += path(...glow);
  if (d) s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round"/>`;
  for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) s += `<circle cx="${at(c)}" cy="${at(r)}" r="${+(sw * 1.25).toFixed(2)}" fill="${INK}"/>`;
  return s;
}

/** The board picture on a size's card in the menu. */
export function sizeSvg(n, { cls = '' } = {}) {
  const owned = [[0, 0, 'blokje'], [n - 1, n - 1, 'bol']];
  return `<svg class="kv-mini${cls ? ` ${cls}` : ''}" viewBox="0 0 60 60" aria-hidden="true">${littleBoard(n, 60, { owned, more: [[0, 1, 0, 2], [n - 1, 0, n, 0]] })}</svg>`;
}

/** The home tile: a 3×3 board on paper, two boxes of Blokje's and one of Bol's, and a line being drawn. */
export function tileSvg() {
  const owned = [[0, 0, 'blokje'], [1, 0, 'blokje'], [0, 2, 'bol']];
  return `<svg class="kv-tile" viewBox="0 0 100 100" aria-hidden="true">${littleBoard(3, 100, { owned, more: [[0, 1, 0, 2], [2, 2, 3, 2], [3, 0, 3, 1]], glow: [1, 2, 2, 2] })}</svg>`;
}
