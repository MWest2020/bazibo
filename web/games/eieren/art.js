// Eieren rapen's drawings, all ours, in code (no ids, url(#), styles or text; tested): the eggs (Speelplek's farm
// art, each kind a colour and an ink pattern), the baskets with their kind's band and egg, the nest, the counting sign,
// the hen, the home tile and the how-to card.
import { FARM_ART, eggArt } from '../speelplek/farm-art.js';
import { countSignSvg as voerenSign, farmBackdropSvg } from '../voeren/art.js';
import { KINDS } from './rules.js';

const INK = '#28245c';
const L = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const LW = (w) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const LT = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
const PLAIN = '#fff3dc';

/** One egg (`kind`, or a plain one for counting), standing on the bottom of its svg. */
export function eggSvg(kind = null, cls = '') {
  const k = KINDS[kind];
  return `<svg${cls ? ` class="${cls}"` : ''} viewBox="-8 -18 16 19" aria-hidden="true">${k ? eggArt(k.fill, k.mark) : eggArt(PLAIN)}</svg>`;
}

/** Where the eggs lie in a basket, by how many (Mark's mail of 26 Dec 2026: "Eieren liggen niet lekker in de mand. Boven
 *  3 zweven ze."): [x, y, scale] with y the egg's foot. The front row's feet are behind the front wall (only its top
 *  shows over the rim); the back row lies a little higher, on the straw inside the opening, in the gaps between the
 *  front eggs, behind the handle (it is drawn between the rows). Every foot is inside the opening or behind the wall,
 *  never above the rim or the handle; drawn back to front (tested). */
export const EGG_SPOTS = Object.freeze([
  [],
  [[40, 36.5, 1.3]],
  [[30, 36, 1.25], [50, 36, 1.25]],
  [[22, 35.5, 1.18], [40, 36.5, 1.18], [58, 35.5, 1.18]],
  [[26, 30.5, 1], [54, 30.5, 1], [33, 36.5, 1.08], [47, 36.5, 1.08]],
  [[31, 30.5, 0.96], [49, 30.5, 0.96], [21, 35.5, 1.02], [40, 36.5, 1.02], [59, 35.5, 1.02]],
  [[40, 28, 0.88], [28, 30.5, 0.9], [52, 30.5, 0.9], [18, 35.5, 0.96], [40, 36.5, 0.96], [62, 35.5, 0.96]],
].map((row) => Object.freeze(row.map((s) => Object.freeze(s)))));

/** The opening of the basket: an ellipse round (40, 26), seen a little from above. */
const MOUTH = { cx: 40, cy: 26, rx: 35, ry: 8 };
/** Its front half, from the left end of the rim to the right one (the top edge of the front wall). */
/** A foot higher than this lies in the back row (behind the handle). */
const BACK_ROW = 33;
const FRONT_RIM = `M${MOUTH.cx - MOUTH.rx} ${MOUTH.cy}A${MOUTH.rx} ${MOUTH.ry} 0 0 0 ${MOUTH.cx + MOUTH.rx} ${MOUTH.cy}`;

/** A basket's drawing in its 0 0 80 72 box: the handle, the opening with straw, the eggs (`eggs`: [fill, mark] each,
 *  laid on EGG_SPOTS), the front wall over their feet, the band in `band` and `label` on the front. */
function basketInner(band, label, eggs) {
  const { cx, cy, rx, ry } = MOUTH;
  const spots = EGG_SPOTS[Math.max(0, Math.min(eggs.length, 6))];
  const egg = ([x, y, s], i) => `<g transform="translate(${x} ${y}) scale(${s})">${eggArt(eggs[i][0], eggs[i][1])}</g>`;
  // the back row (feet inside the opening, above the front rim) behind the handle, the front row in front of it
  const back = spots.map((sp, i) => (sp[1] < BACK_ROW ? egg(sp, i) : '')).join('');
  const front = spots.map((sp, i) => (sp[1] < BACK_ROW ? '' : egg(sp, i))).join('');
  // straw on the bottom, behind the eggs
  const straw = [[12, 30], [21, 33], [33, 34.4], [46, 34.4], [57, 33], [67, 30]].map(([x, y]) => `<path d="M${x} ${y}l-2 -4.4M${x + 1.6} ${y}l1.4 -5M${x + 3.4} ${y - 0.2}l2.6 -3.4" stroke="#d9a93c" stroke-width="1.5"/>`).join('');
  const handle = `<path d="M6 27Q40 -12 74 27" fill="none" ${LW(4)}/><path d="M6 27Q40 -12 74 27" fill="none" stroke="#c98a5a" stroke-width="2"/>`;
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#9a6a3c" ${LT}/><path d="M${cx - rx + 4} ${cy + 1}Q${cx} ${cy - 6} ${cx + rx - 4} ${cy + 1}A${rx - 4} ${ry - 2} 0 0 1 ${cx - rx + 4} ${cy + 1}Z" fill="#f2cf6b"/>
${straw}${back}${handle}${front}
<path d="${FRONT_RIM}L68 68H12Z" fill="#e9c38a" ${L}/><path d="M9 48Q40 56 71 48M11 60Q40 67 69 60" fill="none" stroke="#c98a5a" stroke-width="2"/><path d="M22 33L24 68M58 33L56 68" stroke="#c98a5a" stroke-width="2"/>
<path d="${FRONT_RIM}L74.2 34A34.2 8 0 0 1 5.8 34Z" fill="${band}" ${LT}/>${label}`;
}

/** A basket: woven, a band in its kind's colour and, on a label, its kind's egg (none: plain, for counting). The eggs
 *  in it lie inside: behind its front wall, on straw (EGG_SPOTS). */
export function basketSvg(kind = null, eggs = 0) {
  const k = KINDS[kind];
  const label = k ? `<circle cx="40" cy="54" r="11.5" fill="#ffffff" ${LT}/><g transform="translate(40 63) scale(1.08)">${eggArt(k.fill, k.mark)}</g>` : '';
  const egg = k ? [k.fill, k.mark] : [PLAIN, null];
  return `<svg viewBox="0 0 80 72" aria-hidden="true">${basketInner(k ? k.fill : '#f4c27a', label, Array.from({ length: Math.max(0, Math.min(eggs, 6)) }, () => egg))}</svg>`;
}

/** The yard behind the baskets and the nest (Mark's mail of 26 Dec 2026 about the empty backgrounds): Dieren voeren's
 *  farm, with the henhouse's side and the hen standing on the grass beside its ramp. */
export const yardSvg = () => farmBackdropSvg({ yard: true });

/** The nest the eggs lie in (straw). */
export function nestSvg() {
  return `<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M4 30Q20 8 100 10T196 30Q190 38 100 38T4 30Z" fill="#f2cf6b" ${LT}/>${[20, 44, 70, 96, 122, 148, 174].map((x) => `<path d="M${x} 20l8 10M${x + 10} 18l-6 12" stroke="#d9a93c" stroke-width="1.6"/>`).join('')}</svg>`;
}

export const countSignSvg = voerenSign;

/** The home tile: the hen beside a basket with eggs of three kinds. */
export function tileSvg() {
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/><path d="M0 86H120V102Q120 120 102 120H18Q0 120 0 102Z" fill="#a7dc92"/>
<g transform="translate(34 104) scale(1.5)">${FARM_ART.kip}</g><g transform="translate(52 50) scale(0.78)">${basketInner('#f4c27a', '', ['stip', 'streep', 'zigzag'].map((kind) => [KINDS[kind].fill, KINDS[kind].mark]))}</g></svg>`;
}

/** The how-to card: a finger takes a striped egg to the basket with the stripes. */
export function howSvg() {
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect x="2" y="2" width="216" height="96" rx="14" fill="#fff6e0"/>
<g transform="translate(44 74) scale(2.2)">${eggArt(KINDS.streep.fill, KINDS.streep.mark)}</g>
<g transform="translate(140 22) scale(0.9)">${basketSvg('streep').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
<path d="M66 50Q110 20 150 44M140 36l10 8-12 4" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** Every drawing this game makes, for the tests. */
export function allArt() {
  const out = [tileSvg(), howSvg(), yardSvg(), nestSvg(), eggSvg(), basketSvg(), basketSvg(null, 5)];
  for (const k of Object.keys(KINDS)) for (let n = 0; n <= 6; n++) out.push(basketSvg(k, n));
  for (const k of Object.keys(KINDS)) out.push(eggSvg(k));
  for (let n = 1; n <= 6; n++) out.push(basketSvg(null, n));
  for (let n = 1; n <= 5; n++) out.push(countSignSvg(n));
  return out;
}
