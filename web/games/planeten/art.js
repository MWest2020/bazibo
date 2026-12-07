// Planeten's drawings, all ours, in code (no ids, url(#), styles or text in any drawing; tested): the
// eight planets and the Sun (planet-art.js, drawn by agy from our brief and checked by hand), the Sun
// as the friend beside the line (a face like Disco's dancers: happy, cheering, curious, a party), the
// ghost of a planet on its empty place and the ring of its size (6-7, 8-10), the turning solar system's
// orbits and stars, the jump scene (a pole with a mark every 50 cm, Blokje from Disco jumping), the tier
// pictures, the how-to picture and the home tile.
import { PLANET_ART, SUN_ART } from './planet-art.js';
import { PLANET_IDS } from './facts.js';
import { orbitLayout, spotXY, START_ROT, SUN_R } from './orbit.js';
import { dancerSvg } from '../disco/art.js';

const INK = '#28245c';

/**
 * How big each planet is drawn (not to scale: the real sizes run from 4,900 to 143,000 km, which would
 * make Mercury a dot; the order of size is kept, Venus and the Earth, and Uranus and Neptune, about
 * equal, and the game says it is not to scale).
 */
export const DRAW_SIZE = Object.freeze({ mercurius: 0.5, venus: 0.68, aarde: 0.7, mars: 0.58, jupiter: 1, saturnus: 0.9, uranus: 0.8, neptunus: 0.78 });

/** The main colour of each planet (the ground in the jump scene, the tint of a ghost). */
export const TINT = Object.freeze({
  mercurius: '#a89a8c',
  venus: '#f1d58f',
  aarde: '#4f8fe0',
  mars: '#d8643a',
  jupiter: '#d9b58a',
  saturnus: '#e8cf8a',
  uranus: '#9fe0e6',
  neptunus: '#3f63d6',
});

const inner = (id, scale = DRAW_SIZE[id]) => `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${PLANET_ART[id]}</g>`;

/** A planet in its own square (viewBox 0 0 100 100), drawn at its game size (or `scale`). */
export function planetSvg(id, { scale, cls = 'pl-planet-svg' } = {}) {
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${inner(id, scale)}</svg>`;
}

/** The empty place of a planet: its shape faint, with a dashed white edge (the size and colour to look for;
 *  it stands on the night sky of the row). */
export function ghostSvg(id) {
  const r = 40 * DRAW_SIZE[id] * (id === 'saturnus' ? 0.75 : 1);
  return `<svg class="pl-ghost-svg" viewBox="0 0 100 100" aria-hidden="true"><g opacity="0.42">${inner(id)}</g><circle cx="50" cy="50" r="${r.toFixed(1)}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 5" opacity="0.8"/></svg>`;
}

/** An empty spot for 6-7 and 8-10: only a dashed ring the size of its planet (no colour, no picture). */
export function ringSvg(id) {
  const r = 40 * DRAW_SIZE[id] * (id === 'saturnus' ? 0.75 : 1);
  return `<svg class="pl-ghost-svg" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r.toFixed(1)}" fill="#fff" fill-opacity="0.1" stroke="#fff" stroke-width="3" stroke-dasharray="6 5" opacity="0.85"/></svg>`;
}

/** The stars behind the solar system (they turn with it), in units of half the square. */
const STARS = (() => {
  let a = 20261207;
  const rand = () => ((a = (Math.imul(a, 1103515245) + 12345) >>> 0) / 4294967296);
  const out = [];
  for (let k = 0; k < 46; k++) out.push([rand() * 2.8 - 1.4, rand() * 2.8 - 1.4, 0.006 + rand() * 0.01, 0.35 + rand() * 0.5]);
  return out;
})();

/** The orbits of the turning solar system (viewBox -1 -1 2 2, the centre at 0,0): a thin ring per planet
 *  and the stars in a group (class pl-stars) that the game turns with the system. The Sun and the spots
 *  are drawn on top by the game. */
export function orbitSvg(n) {
  const lay = orbitLayout(n);
  const stars = STARS.map(([x, y, r, o]) => `<circle cx="${x.toFixed(3)}" cy="${y.toFixed(3)}" r="${r.toFixed(4)}" fill="#fff" opacity="${o.toFixed(2)}"/>`).join('');
  const rings = lay.orbits.map((r) => `<circle cx="0" cy="0" r="${r.toFixed(4)}" fill="none" stroke="#fff" stroke-width="0.008" opacity="0.38"/>`).join('');
  return `<svg class="pl-orbit-svg" viewBox="-1 -1 2 2" aria-hidden="true"><g class="pl-stars">${stars}</g>${rings}</svg>`;
}

/** The Sun in the middle of the solar system, its disc SUN_R across (viewBox -1 -1 2 2 like the orbits). */
export function orbitSunSvg() {
  const k = SUN_R / 34; // the Sun's disc is 34 of its 100
  return `<svg class="pl-orbit-sun-svg" viewBox="-1 -1 2 2" aria-hidden="true"><g transform="scale(${k.toFixed(5)}) translate(-50 -50)">${SUN_ART}</g></svg>`;
}

/** A small solar system for a menu picture (viewBox 0 0 220 90): the Sun and `planets` on their orbits on
 *  the left, the last `empty` of them only a dashed ring there and waiting big beside it, a dashed arrow
 *  from the first of those to its spot. */
function miniOrbit(planets, empty = 0) {
  const n = planets.length;
  const lay = orbitLayout(n);
  const R = 44;
  const X = 62;
  const Y = 45;
  let s = '';
  for (const r of lay.orbits) s += `<circle cx="${X}" cy="${Y}" r="${(r * R).toFixed(1)}" fill="none" stroke="${INK}" stroke-width="1.2" opacity="0.35"/>`;
  s += `<g transform="translate(${X} ${Y}) scale(${((SUN_R * R) / 34).toFixed(4)}) translate(-50 -50)">${SUN_ART}</g>`;
  const waiting = [];
  planets.forEach((id, k) => {
    const [x, y] = spotXY(lay, k, START_ROT);
    const d = lay.spot * R * 2.2;
    const cx = X + x * R;
    const cy = Y + y * R;
    if (k >= n - empty) {
      s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${((d / 2) * 0.8 * DRAW_SIZE[id]).toFixed(1)}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="3 3" opacity="0.7"/>`;
      waiting.push([id, cx, cy]);
    } else s += `<g transform="translate(${(cx - d / 2).toFixed(1)} ${(cy - d / 2).toFixed(1)}) scale(${(d / 100).toFixed(4)})">${inner(id, Math.max(0.7, DRAW_SIZE[id]))}</g>`;
  });
  waiting.forEach(([id, cx, cy], i) => {
    const d = 44;
    const tx = 140 + i * 46;
    s += `<g transform="translate(${tx - d / 2} ${Y - d / 2}) scale(${d / 100})">${inner(id, Math.max(0.8, DRAW_SIZE[id]))}</g>`;
    if (i === 0) s += `<path d="M${tx - 22} ${Y + 14}Q${((tx + cx) / 2).toFixed(1)} ${Y + 40} ${(cx + 6).toFixed(1)} ${(cy + 8).toFixed(1)}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round" opacity="0.6"/>`;
  });
  return s;
}

/** A face on the Sun (centre cx, cy): eyes with a glint, cheeks, and the mouth of a mood. */
function sunFace(cx, cy, mood) {
  const eyes = `<circle cx="${cx - 9}" cy="${cy - 3}" r="4" fill="${INK}"/><circle cx="${cx + 9}" cy="${cy - 3}" r="4" fill="${INK}"/><circle cx="${cx - 10.3}" cy="${cy - 4.6}" r="1.4" fill="#fff"/><circle cx="${cx + 7.7}" cy="${cy - 4.6}" r="1.4" fill="#fff"/>`;
  const cheeks = `<circle cx="${cx - 16}" cy="${cy + 5}" r="4" fill="#ff8f6b" opacity="0.7"/><circle cx="${cx + 16}" cy="${cy + 5}" r="4" fill="#ff8f6b" opacity="0.7"/>`;
  let mouth = `<path d="M${cx - 7} ${cy + 5}Q${cx} ${cy + 12} ${cx + 7} ${cy + 5}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  let brows = '';
  if (mood === 'curious') {
    mouth = `<ellipse cx="${cx}" cy="${cy + 8}" rx="3.2" ry="3.8" fill="${INK}"/>`;
    brows = `<path d="M${cx + 5} ${cy - 11}Q${cx + 9} ${cy - 14} ${cx + 13} ${cy - 11}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
  } else if (mood === 'cheer' || mood === 'party') {
    mouth = `<path d="M${cx - 8} ${cy + 4}Q${cx} ${cy + 15} ${cx + 8} ${cy + 4}Z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M${cx - 4} ${cy + 9}Q${cx} ${cy + 12} ${cx + 4} ${cy + 9}" fill="none" stroke="#ff8fb1" stroke-width="2.4" stroke-linecap="round"/>`;
  }
  return eyes + cheeks + brows + mouth;
}

export const SUN_MOODS = Object.freeze(['happy', 'cheer', 'curious', 'party']);

/** The Sun as the friend beside the line (viewBox 0 0 100 100). */
export function sunSvg(mood = 'happy') {
  const m = SUN_MOODS.includes(mood) ? mood : 'happy';
  const sparkles =
    m === 'party' || m === 'cheer'
      ? `<g class="pl-sun-sparkles"><path d="M10 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffd166" stroke="#e0a21a" stroke-width="1.2"/><path d="M90 80l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#ff8fb1" stroke="#d65f86" stroke-width="1.2"/></g>`
      : '';
  return `<svg class="pl-sun-svg" viewBox="0 0 100 100" aria-hidden="true"><g class="pl-sun-rays">${SUN_ART}</g>${sunFace(50, 52, m)}${sparkles}</svg>`;
}

/** The jump scene for planet `id` (viewBox 0 -50 160 220, room above for Blokje at 130 cm): ground at y 150, a mark every 50 cm on the pole
 *  (1 cm = 1 unit), the Earth's jump as a dashed blue line at 50 cm, Blokje standing or at `cm` high.
 *  `jumped`: Blokje is in the air (the class pl-jumper animates from the ground under reduced motion
 *  no-preference only). Gas giants get a soft band of clouds for ground. */
export function jumpSvg(id, { cm = 0, jumped = false, gas = false } = {}) {
  const ground = gas
    ? `<path d="M0 154q10-8 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0V170H0z" fill="${TINT[id]}" stroke="${INK}" stroke-width="2" stroke-linejoin="round" opacity="0.85"/><path d="M8 162q8-5 16 0M52 164q8-5 16 0M100 162q8-5 16 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>`
    : `<rect x="0" y="150" width="160" height="20" rx="4" fill="${TINT[id]}" stroke="${INK}" stroke-width="2"/><circle cx="34" cy="160" r="3" fill="${INK}" opacity="0.18"/><circle cx="96" cy="158" r="4" fill="${INK}" opacity="0.18"/><circle cx="134" cy="163" r="2.5" fill="${INK}" opacity="0.18"/>`;
  let ticks = '';
  for (let h = 0; h <= 150; h += 50) ticks += `<path d="M16 ${150 - h}H30" stroke="${INK}" stroke-width="${h % 100 === 0 ? 3 : 2}" stroke-linecap="round"/>`;
  for (let h = 10; h < 150; h += 10) if (h % 50) ticks += `<path d="M18 ${150 - h}H26" stroke="${INK}" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>`;
  const pole = `<rect x="16" y="-2" width="8" height="152" rx="3" fill="#fffaf0" stroke="${INK}" stroke-width="2"/>${ticks}`;
  const earth = `<path d="M30 100H150" stroke="#2a7bb0" stroke-width="2.4" stroke-dasharray="6 5" stroke-linecap="round"/><g transform="translate(140 88) scale(0.2)">${PLANET_ART.aarde}</g>`;
  const h = Math.max(0, Math.min(150, cm));
  const dancer = dancerSvg('blokje').replace(/^<svg[^>]*>|<\/svg>$/g, '');
  // Blokje is 140 units tall in its own box: drawn 44 high, its feet at the height reached
  const s = 44 / 140;
  const y = 150 - (jumped ? h : 0) - 140 * s;
  const mark = jumped ? `<path d="M30 ${150 - h}H150" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.7"/>` : '';
  return `<svg class="pl-jump-svg" viewBox="0 -50 160 220" aria-hidden="true">${ground}${pole}${earth}${mark}<g transform="translate(70 ${y.toFixed(1)})"><g class="pl-jumper${jumped ? ' up' : ''}"><g transform="scale(${s.toFixed(4)})">${dancer}</g></g></g></svg>`;
}

/** The pictures above each tier in the menu. */
export function tierArt(tier) {
  let body = '';
  if (tier === 't1') {
    // a small solar system of three, the last spot still empty
    body = miniOrbit(['aarde', 'mars', 'saturnus'], 1);
  } else if (tier === 't2') {
    body = miniOrbit(['mercurius', 'venus', 'aarde', 'mars', 'jupiter'], 2);
  } else {
    const dancer = dancerSvg('blokje').replace(/^<svg[^>]*>|<\/svg>$/g, '');
    body = `<g transform="translate(16 8) scale(0.62)">${inner('mars', 1)}</g><path d="M100 72q20-60 40 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-dasharray="5 5" stroke-linecap="round"/><g transform="translate(110 6) scale(0.26)">${dancer}</g><rect x="88" y="74" width="120" height="8" rx="4" fill="${TINT.mars}" stroke="${INK}" stroke-width="2"/>`;
  }
  return `<svg class="pl-mini-svg" viewBox="0 0 220 90" aria-hidden="true">${body}</svg>`;
}

/** The how-to picture: the Sun with the eight planets on their way round it. */
export function howSvg() {
  let s = `<g transform="translate(-30 20) scale(1)">${SUN_ART}</g>`;
  PLANET_IDS.forEach((id, i) => {
    const x = 70 + i * 30;
    const y = 70 + (i % 2 ? -14 : 14);
    s += `<g transform="translate(${x - 22} ${y - 22}) scale(0.44)">${inner(id)}</g>`;
  });
  return `<svg class="pl-how-svg" viewBox="0 0 320 140" aria-hidden="true"><path d="M60 70H312" stroke="${INK}" stroke-width="1.6" stroke-dasharray="4 6" opacity="0.4"/>${s}</svg>`;
}

/** The home tile: Saturn with its ring in front of the Sun's glow, and the Earth small. */
export function tileSvg() {
  return `<svg class="pl-tile-svg" viewBox="0 0 120 120" aria-hidden="true"><g transform="translate(-26 -26) scale(0.8)">${SUN_ART}</g><g transform="translate(26 30) scale(0.86)">${inner('saturnus', 1)}</g><g transform="translate(70 70) scale(0.42)">${inner('aarde', 1)}</g></svg>`;
}
