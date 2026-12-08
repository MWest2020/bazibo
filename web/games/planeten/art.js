// Planeten's drawings, all ours, in code (no ids, url(#), styles or text in any drawing; tested): the
// eight planets and the Sun (planet-art.js, drawn by agy from our brief and checked by hand), the Sun
// as the friend beside the line (a face like Disco's dancers: happy, cheering, curious, a party), the
// ghost of a planet on its empty place and the ring of its size (6-7, 8-10), the turning solar system's
// orbits and stars, the jump scene (a pole with a mark every 50 cm, Blokje from Disco jumping), the tier
// pictures, the how-to picture and the home tile.
import { PLANET_ART, SUN_ART } from './planet-art.js';
import { PLANET_IDS, MOONS } from './facts.js';
import { orbitLayout, spotXY, SUN_R } from './orbit.js';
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

/**
 * The moons (6-7 drags them; some are jumped on in 8-10), drawn by us in the planets' style (a disc of 40
 * in a square of 100 with an edge, a few spots; Phobos and Deimos lumpy rocks), each looking like itself
 * in NASA's pictures: the grey Moon with its dark seas, Io yellow with volcano spots, Europa pale with
 * brown cracks, Ganymede grey-brown with light patches, Callisto dark and full of bright craters, Titan
 * an orange haze, Enceladus white with blue stripes, Triton pinkish ice.
 */
const crater = (x, y, r, fill, stroke) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>`;
export const MOON_ART = Object.freeze({
  maan: `<circle cx="50" cy="50" r="40" fill="#cfccc6" stroke="#8d8982" stroke-width="3.5"/><path d="M30 36q8-10 20-6t8 12-14 8-14-14z" fill="#a9a59e"/><path d="M58 58q10-4 16 4t-4 12-14-4 2-12z" fill="#a9a59e"/>${crater(66, 34, 5, '#bdb9b2', '#97938c')}${crater(36, 66, 4, '#bdb9b2', '#97938c')}${crater(52, 76, 2.6, '#bdb9b2', '#97938c')}<path d="M24 40A28 28 0 0 1 40 22" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.5"/>`,
  phobos: `<path d="M12 54C10 34 28 18 50 17C72 15 90 30 88 50C86 70 72 83 50 84C28 86 14 72 12 54Z" fill="#9a8574" stroke="#5f4f43" stroke-width="3.5"/>${crater(36, 44, 9, '#86715f', '#6c5a4c')}${crater(64, 60, 5, '#86715f', '#6c5a4c')}${crater(62, 34, 3.5, '#86715f', '#6c5a4c')}`,
  deimos: `<path d="M16 50C16 31 34 20 54 20C74 20 86 36 84 52C82 70 66 81 48 80C30 79 16 68 16 50Z" fill="#b4a18c" stroke="#6e5e4e" stroke-width="3.5"/>${crater(58, 42, 5, '#a08d78', '#857360')}${crater(38, 60, 3.5, '#a08d78', '#857360')}`,
  io: `<circle cx="50" cy="50" r="40" fill="#f1d36a" stroke="#c1952a" stroke-width="3.5"/><circle cx="36" cy="40" r="6" fill="#e07b39"/><circle cx="62" cy="58" r="7" fill="#b9472c"/><circle cx="58" cy="30" r="3.5" fill="#3d3329"/><circle cx="38" cy="66" r="4" fill="#e9a03b"/><circle cx="70" cy="42" r="2.6" fill="#3d3329"/><circle cx="28" cy="54" r="2.4" fill="#fff6c8"/>`,
  europa: `<circle cx="50" cy="50" r="40" fill="#f0e7d8" stroke="#b6a587" stroke-width="3.5"/><path d="M20 38Q44 46 80 34M24 64Q50 54 78 66M40 16Q46 50 36 84M64 18Q56 52 68 82" fill="none" stroke="#b47a4e" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>`,
  ganymedes: `<circle cx="50" cy="50" r="40" fill="#a59686" stroke="#6c6053" stroke-width="3.5"/><path d="M26 34q14-8 26 0t-4 16-22-16z" fill="#cdc1b1"/><path d="M50 62q12-6 22 2t-6 12-16-14z" fill="#cdc1b1"/>${crater(64, 36, 3.5, '#e2d9cc', '#b3a797')}${crater(34, 64, 3, '#e2d9cc', '#b3a797')}`,
  callisto: `<circle cx="50" cy="50" r="40" fill="#6e6357" stroke="#443c34" stroke-width="3.5"/><circle cx="34" cy="36" r="3" fill="#cfc4b6"/><circle cx="58" cy="28" r="2.2" fill="#cfc4b6"/><circle cx="68" cy="50" r="3.4" fill="#cfc4b6"/><circle cx="44" cy="58" r="2.4" fill="#cfc4b6"/><circle cx="30" cy="60" r="2" fill="#cfc4b6"/><circle cx="56" cy="72" r="2.8" fill="#cfc4b6"/><circle cx="50" cy="42" r="1.8" fill="#cfc4b6"/><circle cx="72" cy="66" r="1.8" fill="#cfc4b6"/>`,
  titan: `<circle cx="50" cy="50" r="40" fill="#e7a447" stroke="#b07020" stroke-width="3.5"/><circle cx="50" cy="50" r="33" fill="none" stroke="#f6cf8a" stroke-width="5" opacity="0.6"/><path d="M28 46q10-6 22-2t20 0" fill="none" stroke="#c98431" stroke-width="3" stroke-linecap="round" opacity="0.7"/><path d="M32 60q12-4 24 0" fill="none" stroke="#c98431" stroke-width="3" stroke-linecap="round" opacity="0.6"/>`,
  enceladus: `<circle cx="50" cy="50" r="40" fill="#f4f8fb" stroke="#9fb4c4" stroke-width="3.5"/><path d="M34 62l26-10M36 70l26-10M40 77l22-8" fill="none" stroke="#6fa7d1" stroke-width="2.8" stroke-linecap="round"/>${crater(40, 34, 3.5, '#e3ebf1', '#b9c9d6')}${crater(62, 32, 2.6, '#e3ebf1', '#b9c9d6')}`,
  triton: `<circle cx="50" cy="50" r="40" fill="#efdcd4" stroke="#ad8b81" stroke-width="3.5"/><path d="M28 58q22 10 44 0" fill="none" stroke="#c99f93" stroke-width="5" stroke-linecap="round" opacity="0.7"/><path d="M40 70l6-6M52 72l5-7M62 68l4-6" stroke="#8c6b62" stroke-width="2.4" stroke-linecap="round"/>${crater(42, 36, 3.5, '#e3cbc1', '#bd9b90')}`,
});

/** How big each moon is drawn: the order of their real widths (Ganymede the biggest, Deimos the
 *  smallest), not to scale (Phobos would be a speck). */
export const MOON_SIZE = Object.freeze({ ganymedes: 0.9, titan: 0.88, callisto: 0.84, io: 0.76, maan: 0.74, europa: 0.7, triton: 0.64, enceladus: 0.5, phobos: 0.46, deimos: 0.4 });
export const MOON_TINT = Object.freeze({ maan: '#cfccc6', phobos: '#9a8574', deimos: '#b4a18c', io: '#f1d36a', europa: '#f0e7d8', ganymedes: '#a59686', callisto: '#8a7f73', titan: '#e7a447', enceladus: '#f4f8fb', triton: '#efdcd4' });

const isMoon = (id) => !!MOONS[id];
/** The drawn size of a planet or a moon. */
export const drawSize = (id) => (isMoon(id) ? MOON_SIZE[id] : DRAW_SIZE[id]);
const artOf = (id) => (isMoon(id) ? MOON_ART[id] : PLANET_ART[id]);
const tintOf = (id) => (isMoon(id) ? MOON_TINT[id] : TINT[id]);

const inner = (id, scale = drawSize(id)) => `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${artOf(id)}</g>`;

/** A planet in its own square (viewBox 0 0 100 100), drawn at its game size (or `scale`). */
export function planetSvg(id, { scale, cls = 'pl-planet-svg' } = {}) {
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${inner(id, scale)}</svg>`;
}

/** The empty place of a planet: its shape faint, with a dashed white edge (the size and colour to look for;
 *  it stands on the night sky of the row). */
export function ghostSvg(id) {
  const r = 40 * drawSize(id) * (id === 'saturnus' ? 0.75 : 1);
  return `<svg class="pl-ghost-svg" viewBox="0 0 100 100" aria-hidden="true"><g opacity="0.42">${inner(id)}</g><circle cx="50" cy="50" r="${r.toFixed(1)}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 5" opacity="0.8"/></svg>`;
}

/** An empty spot for 6-7 and 8-10: only a dashed ring the size of its planet (no colour, no picture). */
export function ringSvg(id) {
  const r = 40 * drawSize(id) * (id === 'saturnus' ? 0.75 : 1);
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
export function orbitSvg(nOrLay) {
  const lay = typeof nOrLay === 'number' ? orbitLayout(nOrLay) : nOrLay;
  const stars = STARS.map(([x, y, r, o]) => `<circle cx="${x.toFixed(3)}" cy="${y.toFixed(3)}" r="${r.toFixed(4)}" fill="#fff" opacity="${o.toFixed(2)}"/>`).join('');
  const rings = lay.orbits.map((r) => `<circle cx="0" cy="0" r="${r.toFixed(4)}" fill="none" stroke="#fff" stroke-width="0.008" opacity="0.38"/>`).join('');
  return `<svg class="pl-orbit-svg" viewBox="-1 -1 2 2" aria-hidden="true"><g class="pl-stars">${stars}</g>${rings}</svg>`;
}

/** The Sun in the middle of the solar system, its disc `disc` across (half-square units; viewBox -1 -1 2
 *  2 like the orbits), with a soft glow round it so it reads as big and bright on the night sky. */
export function orbitSunSvg(disc = SUN_R) {
  const k = disc / 34; // the Sun's disc is 34 of its 100
  const glow = [1.7, 1.45, 1.25].map((f, i) => `<circle cx="0" cy="0" r="${(disc * f).toFixed(4)}" fill="#ffd166" opacity="${[0.08, 0.12, 0.18][i]}"/>`).join('');
  return `<svg class="pl-orbit-sun-svg" viewBox="-1 -1 2 2" aria-hidden="true">${glow}<g transform="scale(${k.toFixed(5)}) translate(-50 -50)">${SUN_ART}</g></svg>`;
}

/** A planet or a moon in its own square (viewBox 0 0 100 100), at its drawn size (or `scale`). */
export function bodySvg(id, { scale, cls = 'pl-planet-svg' } = {}) {
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${inner(id, scale)}</svg>`;
}

/** A small solar system for a menu picture (viewBox 0 0 220 90): the Sun and `planets` on their orbits on
 *  the left, the last `empty` of them only a dashed ring there and waiting big beside it. */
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
  const rot = -lay.angles[n - 1] - 0.25; // the last spot just above the right, near the planet waiting for it
  planets.forEach((id, k) => {
    const [x, y] = spotXY(lay, k, rot);
    const d = lay.spot * R * 2.2;
    const cx = X + x * R;
    const cy = Y + y * R;
    if (k >= n - empty) {
      s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${((d / 2) * 0.8 * DRAW_SIZE[id]).toFixed(1)}" fill="${TINT[id]}" fill-opacity="0.35" stroke="${INK}" stroke-width="1.8" stroke-dasharray="3 3"/>`;
      waiting.unshift([id, cx, cy]);
    } else s += `<g transform="translate(${(cx - d / 2).toFixed(1)} ${(cy - d / 2).toFixed(1)}) scale(${(d / 100).toFixed(4)})">${inner(id, Math.max(0.7, DRAW_SIZE[id]))}</g>`;
  });
  waiting.forEach(([id, cx, cy], i) => {
    const d = 44;
    const tx = 140 + i * 46;
    s += `<g transform="translate(${tx - d / 2} ${Y - d / 2}) scale(${d / 100})">${inner(id, Math.max(0.8, DRAW_SIZE[id]))}</g>`;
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

/** The jump scene (8-10) for a planet or moon `id` (viewBox 0 0 160 JUMP_H): a pale sky so it reads on the night
 *  screen, the ground at y 200 in the colour of where you are, a pole with a mark every 50 cm up to 4 m
 *  (JUMP_UNIT units a cm), the Earth's 50 cm as a dashed blue line, and Blokje (about 1.2 m, as a child)
 *  standing, or after the right answer up at `cm` with a line at that height. `jumped`: the class
 *  pl-jumper animates real jumps from the ground and back (without reduced motion; with it Blokje stays
 *  up at the height). Gas giants get a soft band of clouds for ground (the explore card, never a question). */
export const JUMP_UNIT = 0.36;
export const JUMP_H = 222;
/** Where Blokje's head is at `cm` (the top of its drawing, in the scene's units): always inside the scene (tested). */
export const jumperTop = (cm) => 200 - Math.max(0, Math.min(400, cm)) * JUMP_UNIT - 48;
export function jumpSvg(id, { cm = 0, jumped = false, gas = false } = {}) {
  const G = 200;
  const U = JUMP_UNIT;
  const sky = `<rect x="0" y="0" width="160" height="${JUMP_H}" rx="12" fill="#eef0ff"/>`;
  const tint = tintOf(id);
  const ground = gas
    ? `<path d="M0 204q10-8 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0V${JUMP_H}H0z" fill="${tint}" stroke="${INK}" stroke-width="2" stroke-linejoin="round" opacity="0.85"/>`
    : `<path d="M0 ${G}H160V${JUMP_H - 12}A12 12 0 0 1 148 ${JUMP_H}H12A12 12 0 0 1 0 ${JUMP_H - 12}Z" fill="${tint}" stroke="${INK}" stroke-width="2"/><circle cx="40" cy="${G + 10}" r="3" fill="${INK}" opacity="0.18"/><circle cx="100" cy="${G + 8}" r="4" fill="${INK}" opacity="0.18"/><circle cx="138" cy="${G + 12}" r="2.5" fill="${INK}" opacity="0.18"/>`;
  let ticks = '';
  for (let h = 0; h <= 400; h += 50) ticks += `<path d="M14 ${(G - h * U).toFixed(1)}H${h % 100 === 0 ? 30 : 26}" stroke="${INK}" stroke-width="${h % 100 === 0 ? 2.6 : 1.6}" stroke-linecap="round"/>`;
  const pole = `<rect x="14" y="${(G - 400 * U - 4).toFixed(1)}" width="8" height="${(400 * U + 4).toFixed(1)}" rx="3" fill="#fffaf0" stroke="${INK}" stroke-width="2"/>${ticks}`;
  const ey = G - 50 * U;
  const earth = `<path d="M30 ${ey}H146" stroke="#2a7bb0" stroke-width="2.2" stroke-dasharray="6 5" stroke-linecap="round"/><g transform="translate(140 ${ey - 9}) scale(0.18)">${PLANET_ART.aarde}</g>`;
  const h = Math.max(0, Math.min(400, cm));
  const dancer = dancerSvg('blokje').replace(/^<svg[^>]*>|<\/svg>$/g, '');
  // Blokje is 140 units tall in its own box: drawn 48 high (about 1.2 m at JUMP_UNIT), feet at the height
  const s = 48 / 140;
  const y = G - (jumped ? h * U : 0) - 140 * s;
  const mark = jumped ? `<path d="M30 ${(G - h * U).toFixed(1)}H150" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.7"/>` : '';
  const where = `<g transform="translate(126 6) scale(0.28)">${artOf(id)}</g>`; // where you are, in the sky
  return `<svg class="pl-jump-svg" viewBox="0 0 160 ${JUMP_H}" aria-hidden="true">${sky}${where}${ground}${pole}${earth}${mark}<g transform="translate(66 ${y.toFixed(1)})"><g class="pl-jumper${jumped ? ' up' : ''}"><g transform="scale(${s.toFixed(4)})">${dancer}</g></g></g></svg>`;
}

/** The pictures above each tier in the menu. */
export function tierArt(tier) {
  let body = '';
  if (tier === 't1') {
    // a small solar system of three, the last spot still empty
    body = miniOrbit(['aarde', 'mars', 'saturnus'], 1);
  } else if (tier === 't2') {
    // the Earth with the Moon, Mars with Phobos and a dashed spot, Deimos waiting beside it
    body =
      `<g transform="translate(4 14) scale(0.62)">${inner('aarde', 1)}</g><g transform="translate(62 10) scale(0.24)">${inner('maan', 1)}</g>` +
      `<g transform="translate(96 14) scale(0.62)">${inner('mars', 1)}</g><g transform="translate(150 12) scale(0.2)">${inner('phobos', 1)}</g>` +
      `<circle cx="160" cy="68" r="8" fill="${MOON_TINT.deimos}" fill-opacity="0.35" stroke="${INK}" stroke-width="1.8" stroke-dasharray="3 3"/><g transform="translate(184 52) scale(0.3)">${inner('deimos', 1)}</g>`;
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
