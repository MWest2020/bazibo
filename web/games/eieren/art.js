// Eieren rapen's drawings, all ours, in code (no ids, url(#), styles or text; tested): the eggs (Speelplek's farm
// art, each kind a colour and an ink pattern), the baskets with their kind's band and egg, the nest, the counting sign,
// the hen, the home tile and the how-to card.
import { FARM_ART, eggArt } from '../speelplek/farm-art.js';
import { countSignSvg as voerenSign, farmBackdropSvg } from '../voeren/art.js';
import { KINDS, WISSEL_COLOURS, WISSEL_DOTS, dotsOf } from './rules.js';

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
  const egg = ([x, y, s], i) => `<g transform="translate(${x} ${y}) scale(${s})">${typeof eggs[i] === 'string' ? eggs[i] : eggArt(eggs[i][0], eggs[i][1])}</g>`;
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

/** Where a die puts its dots, 1 to 6 (the sign's own layout, as `countSignSvg`), in steps of one. */
export const DIE_SPOTS = Object.freeze({ 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] });
/** `n` small dots in ink laid out like a die (seen at a glance, not a row to count): the help under a numeral or a word
 *  that was not yet right (flag 'eieren-cijfers'). */
export function pipsSvg(n) {
  return `<svg class="eg-pips" viewBox="-11 -11 22 22" aria-hidden="true">${(DIE_SPOTS[n] || []).map(([x, y]) => `<circle cx="${x * 7}" cy="${y * 7}" r="3" fill="${INK}"/>`).join('')}</svg>`;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/**
 * What the counting basket's sign shows for `n`: the die's dots (exactly the sign of before), the numeral or the word
 * (`word`, the language's own, from strings.js). The numeral and the word are letters in HTML, not in the drawing (no
 * text in an svg); with `help` the dots stand under them. The sign's name for screen readers is set by eieren.js and
 * the same for every way ("Het bordje: 4"), so everything here is hidden from them.
 */
export function signHtml(n, show = 'dots', word = '', help = false) {
  if (show !== 'digit' && show !== 'word') return countSignSvg(n);
  const text = show === 'digit' ? String(n) : esc(word);
  return `<span class="eg-sign-card ${show}${help ? ' help' : ''}" aria-hidden="true"><span class="eg-sign-text">${text}</span>${help ? pipsSvg(n) : ''}</span>`;
}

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

// ---------- Wissel (flag 'eieren-wissel') ----------

/** Where the ink dots of a Wissel egg lie (1 to 3, like a die's on a slant), in the egg's upper half. */
const DOT_SPOTS = { 1: [[0, -10.4]], 2: [[-2.3, -12], [2.3, -8.8]], 3: [[-2.5, -12.7], [0, -10.4], [2.5, -8.1]] };
/** The colour's own band, low on the egg (under the dots): a zigzag or two stripes. */
const BANDS = {
  zigzag: `<path d="M-6.1,-3.6 L-4,-5.6 L-2,-3.6 L0,-5.6 L2,-3.6 L4,-5.6 L6.1,-3.6" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  stripes: `<path d="M-6.3,-5.6 C-2,-4.4 2,-4.4 6.3,-5.6 M-5.4,-2.7 C-2,-1.6 2,-1.6 5.4,-2.7" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`,
};

/** A Wissel egg's drawing in the egg's own units (foot at 0 0): its colour, its colour's band and `dots` ink dots
 *  (none: a label egg for a colour basket). */
export function wisselEggArt(colour, dots = 0) {
  const c = WISSEL_COLOURS[colour];
  const spots = DOT_SPOTS[dots] || [];
  return `<g>${eggArt(c ? c.fill : PLAIN)}${c ? BANDS[c.band] : ''}${spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.45" fill="${INK}" stroke="none"/>`).join('')}</g>`;
}

/** One Wissel egg ({ colour, dots }), standing on the bottom of its svg. */
export function wisselEggSvg(look) {
  return `<svg viewBox="-8 -18 16 19" aria-hidden="true">${wisselEggArt(look.colour, look.dots)}</svg>`;
}

/** A die's dots on a white label (1 to 3), centred on (cx, cy) with radius r. */
function dotsLabel(n, cx, cy, r) {
  const spots = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]] }[n] || [];
  const d = r * 0.46;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff" ${LT}/>${spots.map(([x, y]) => `<circle cx="${cx + x * d}" cy="${cy + y * d}" r="${(r * 0.2).toFixed(2)}" fill="${INK}"/>`).join('')}`;
}

/**
 * A Wissel basket: `basket` is a colour (its band in that colour, a label egg of it with its band and no dots) or a
 * dot count `d1`-`d3` (a plain band and the dots on the label). `looks`: the eggs in it ({ colour, dots }), drawn
 * inside as the eggs in every basket are.
 */
export function wisselBasketSvg(basket, looks = []) {
  const colour = WISSEL_COLOURS[basket];
  const n = dotsOf(basket);
  const label = colour
    ? `<circle cx="40" cy="54" r="11.5" fill="#ffffff" ${LT}/><g transform="translate(40 63) scale(1.08)">${wisselEggArt(basket)}</g>`
    : n ? dotsLabel(n, 40, 54, 11.5) : '';
  const eggs = looks.slice(0, 6).map((l) => wisselEggArt(l.colour, l.dots));
  return `<svg viewBox="0 0 80 72" aria-hidden="true">${basketInner(colour ? colour.fill : '#f4c27a', label, eggs)}</svg>`;
}

/** The hen's card at the switch: the hen holds up a card with dots, beside an egg with the same dots. */
export function switchCardSvg(n = 2) {
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect x="2" y="2" width="216" height="96" rx="14" fill="#fff6e0"/>
<g transform="translate(58 92) scale(1.9)">${FARM_ART.kip}</g>
<path d="M92 66L104 50" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
<rect x="100" y="14" width="56" height="44" rx="8" fill="#ffffff" ${L}/>${({ 1: [[128, 36]], 2: [[118, 28], [138, 44]], 3: [[116, 26], [128, 36], [140, 46]] }[n] || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${INK}"/>`).join('')}
<g transform="translate(186 86) scale(2.6)">${wisselEggArt('blauw', n)}</g></svg>`;
}

/** Wissel's how-to card: an egg of each colour by its basket, and the hen's card with dots after the arrow. */
export function howWisselSvg() {
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect x="2" y="2" width="216" height="96" rx="14" fill="#fff6e0"/>
<g transform="translate(28 74) scale(2)">${wisselEggArt('geel', 1)}</g><g transform="translate(66 74) scale(2)">${wisselEggArt('blauw', 2)}</g>
<path d="M96 50H124M116 42l9 8-9 8" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="136" y="20" width="70" height="56" rx="9" fill="#ffffff" ${L}/><circle cx="156" cy="38" r="6" fill="${INK}"/><circle cx="186" cy="58" r="6" fill="${INK}"/></svg>`;
}

/** Every drawing this game makes, for the tests. */
export function allArt() {
  const out = [tileSvg(), howSvg(), yardSvg(), nestSvg(), eggSvg(), basketSvg(), basketSvg(null, 5), howWisselSvg()];
  for (let n = 1; n <= 3; n++) out.push(switchCardSvg(n));
  for (const c of Object.keys(WISSEL_COLOURS)) {
    for (let d = 0; d <= 3; d++) out.push(wisselEggSvg({ colour: c, dots: d }));
    for (let k = 0; k <= 4; k++) out.push(wisselBasketSvg(c, Array.from({ length: k }, (_, i) => ({ colour: c, dots: 1 + (i % 3) }))));
  }
  for (const [a, b] of WISSEL_DOTS) for (const n of [a, b]) out.push(wisselBasketSvg(`d${n}`, [{ colour: 'geel', dots: n }, { colour: 'blauw', dots: n }]));
  for (const k of Object.keys(KINDS)) for (let n = 0; n <= 6; n++) out.push(basketSvg(k, n));
  for (const k of Object.keys(KINDS)) out.push(eggSvg(k));
  for (let n = 1; n <= 6; n++) out.push(basketSvg(null, n));
  for (let n = 1; n <= 5; n++) out.push(countSignSvg(n));
  for (let n = 1; n <= 6; n++) out.push(pipsSvg(n), signHtml(n, 'digit'), signHtml(n, 'digit', '', true), signHtml(n, 'word', 'vier', true));
  return out;
}
