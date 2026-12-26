// Dieren voeren's drawings, all ours, in code (no ids, url(#), styles or text; tested): the animals (Speelplek's farm
// art, Mijn tuintje's rabbit and duck), the food, the trough, the number sign, the home tile and the how-to card.
import { FARM_ART, FARM_FRAMES, farmSvg } from '../speelplek/farm-art.js';
import { GARDEN_ART, GARDEN_FRAMES } from '../tuintje/garden-art.js';

const INK = '#28245c';
const LT = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
const box = (fr, pad = 1) => [fr[0] - pad, fr[1] - pad, fr[2] - fr[0] + 2 * pad, fr[3] - fr[1] + 2 * pad];
const svg = (vb, inner, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} viewBox="${vb.map((v) => +v.toFixed(2)).join(' ')}" aria-hidden="true">${inner}</svg>`;

/** Where an animal's drawing comes from: the farm's, else Mijn tuintje's (the rabbit, the duck). */
const art = (id) => (FARM_ART[id] ? [FARM_ART[id], FARM_FRAMES[id]] : GARDEN_ART[id] ? [GARDEN_ART[id], GARDEN_FRAMES[id]] : null);

/** An animal, standing on the bottom of its svg. */
export function animalSvg(id, cls = '') {
  const a = art(id);
  return a ? svg(box(a[1], 2), a[0], cls) : svg([0, 0, 10, 10], '', cls);
}

/** A food card's picture: the food on a square (graan as its stalks, the counted grain as `korrel`). */
export function foodSvg(id, cls = '') {
  const a = art(id);
  if (!a) return svg([0, 0, 10, 10], '', cls);
  const fr = a[1];
  const s = Math.max(fr[2] - fr[0], fr[3] - fr[1]) + 6;
  const cx = (fr[0] + fr[2]) / 2;
  const cy = (fr[1] + fr[3]) / 2;
  return svg([cx - s / 2, cy - s / 2, s, s], a[0], cls);
}

/** The trough, standing on the bottom of its svg. */
export const troughSvg = (cls = '') => farmSvg('bak', cls);

/** The sign by the trough at 5-7: the number to give as a numeral's dots (a die's), so a child who cannot read sees it too. */
export function countSignSvg(n) {
  const spots = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n] || [];
  return svg([-16, -16, 32, 32], `<rect x="-14" y="-14" width="28" height="28" rx="6" fill="#fff6e0" ${LT}/>${spots.map(([x, y]) => `<circle cx="${x * 7}" cy="${y * 7}" r="3" fill="${INK}"/>`).join('')}`);
}

/** The home tile: the cow at its trough with hay, a hen with a grain. */
export function tileSvg() {
  const put = (id, x, y, s) => {
    const a = art(id);
    return `<g transform="translate(${x} ${y}) scale(${s})">${a[0]}</g>`;
  };
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/><path d="M0 84H120V102Q120 120 102 120H18Q0 120 0 102Z" fill="#a7dc92"/>
${put('koe', 52, 96, 1.05)}${put('bak', 72, 104, 0.8)}${put('hooi', 72, 92, 0.55)}${put('kip', 18, 106, 0.8)}${put('korrel', 33, 106, 0.8)}</svg>`;
}

/** The how-to card: a finger takes the hay to the cow's trough. */
export function howSvg() {
  const put = (id, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${art(id)[0]}</g>`;
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect x="2" y="2" width="216" height="96" rx="14" fill="#e9f7df"/>
${put('koe', 140, 90, 1.1)}${put('bak', 182, 94, 0.7)}${put('hooi', 40, 70, 0.9)}
<path d="M62 52Q130 8 178 72M180 60l-2 12-10-6" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** Every drawing this game makes, for the tests. */
export function allArt(animals, foods, units) {
  return [tileSvg(), howSvg(), troughSvg(), ...[1, 2, 3, 4, 5, 6].map(countSignSvg), ...animals.map((a) => animalSvg(a)), ...foods.map((f) => foodSvg(f)), ...units.map((u) => foodSvg(u))];
}
