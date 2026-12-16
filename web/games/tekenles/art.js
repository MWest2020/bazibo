// Leren tekenen: its pictures, drawn in code (SVG; no ids, no url(#), no <use>, no style attributes, no text).
//   - lessonSvg: a drawing's lines in its own colour (the menu's cards, the end card): the drawings differ by
//     shape and by colour.
//   - tileSvg: the home tile, a page with a cat half drawn, the rest a dotted line, and a pencil.
import { LESSONS, lessonById } from './lessons.js';

const INK = '#3b3b4a';
/** The cat's face, still to draw on the tile (its body and tail are left out: the tile shows a head). */
const FACE = ['eyes', 'noseMouth', 'whiskers'];

/** The whole drawing of lesson `id` (or the steps up to `upto`), lines only, on a transparent ground. */
export function lessonSvg(id, { upto = Infinity, cls = 'tl-art' } = {}) {
  const l = lessonById(id) || LESSONS[0];
  const paths = l.steps
    .slice(0, upto)
    .map((s) => `<path d="${s.d}" fill="none" stroke="${l.ink}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join('');
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${paths}</svg>`;
}

/** The home tile: a page, the cat's head and ears drawn, its face still a dotted line, and a pencil. */
export function tileSvg() {
  const cat = lessonById('kat');
  const done = cat.steps
    .slice(0, 2)
    .map((s) => `<path d="${s.d}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join('');
  const todo = cat.steps
    .filter((s) => FACE.includes(s.say))
    .map((s) => `<path d="${s.d}" fill="none" stroke="#8e5bd6" stroke-width="2.6" stroke-dasharray="3 4" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join('');
  return `<svg class="tl-tile-svg" viewBox="0 0 120 100" aria-hidden="true">
    <rect x="10" y="6" width="80" height="88" rx="10" fill="#fff" stroke="#d6cff5" stroke-width="2.4"/>
    <g transform="translate(10 23) scale(0.8)">${done}${todo}</g>
    <g transform="translate(96 30) rotate(30)"><rect x="-6" y="0" width="12" height="44" rx="2" fill="#ffd23f" stroke="#3b3b4a" stroke-width="2"/><path d="M-6 44L0 58L6 44Z" fill="#f6d0b1" stroke="#3b3b4a" stroke-width="2" stroke-linejoin="round"/><path d="M-2 53L0 58L2 53Z" fill="#3b3b4a"/><rect x="-6" y="-6" width="12" height="7" rx="2" fill="#ff8fc7" stroke="#3b3b4a" stroke-width="2"/></g>
  </svg>`;
}
