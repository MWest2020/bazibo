// Eieren rapen's drawings, all ours, in code (no ids, url(#), styles or text; tested): the eggs (Speelplek's farm
// art, each kind a colour and an ink pattern), the baskets with their kind's band and egg, the nest, the counting sign,
// the hen, the home tile and the how-to card.
import { FARM_ART, eggArt } from '../speelplek/farm-art.js';
import { countSignSvg as voerenSign } from '../voeren/art.js';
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

/** A basket: woven, a band in its kind's colour and, on a label, its kind's egg (none: plain, for counting). */
export function basketSvg(kind = null, eggs = 0) {
  const k = KINDS[kind];
  const band = k ? k.fill : '#f4c27a';
  const label = k ? `<circle cx="40" cy="46" r="13" fill="#ffffff" ${LT}/><g transform="translate(40 56) scale(1.25)">${eggArt(k.fill, k.mark)}</g>` : '';
  const inside = Array.from({ length: Math.min(eggs, 6) }, (_, i) => `<g transform="translate(${20 + (i % 3) * 20 - (i >= 3 ? -10 : 0)} ${i >= 3 ? 22 : 28}) scale(0.95)">${eggArt(k ? k.fill : PLAIN, k ? k.mark : null)}</g>`).join('');
  return `<svg viewBox="0 0 80 72" aria-hidden="true"><path d="M12 26Q40 -6 68 26" fill="none" ${LW(4)}/><path d="M12 26Q40 -6 68 26" fill="none" stroke="#c98a5a" stroke-width="2"/>
${inside}<path d="M4 26H76L68 68H12Z" fill="#e9c38a" ${L}/><path d="M8 38H72M10 52H70" stroke="#c98a5a" stroke-width="2"/><path d="M22 26L24 68M40 26V68M58 26L56 68" stroke="#c98a5a" stroke-width="2"/>
<rect x="4" y="24" width="72" height="9" rx="3" fill="${band}" ${LT}/>${label}</svg>`;
}

/** The hen, by the yard's corner (decoration). */
export const henSvg = () => `<svg viewBox="-18 -35 37 37" aria-hidden="true">${FARM_ART.kip}</svg>`;

/** The nest the eggs lie in (straw). */
export function nestSvg() {
  return `<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M4 30Q20 8 100 10T196 30Q190 38 100 38T4 30Z" fill="#f2cf6b" ${LT}/>${[20, 44, 70, 96, 122, 148, 174].map((x) => `<path d="M${x} 20l8 10M${x + 10} 18l-6 12" stroke="#d9a93c" stroke-width="1.6"/>`).join('')}</svg>`;
}

export const countSignSvg = voerenSign;

/** The home tile: the hen beside a basket with eggs of three kinds. */
export function tileSvg() {
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/><path d="M0 86H120V102Q120 120 102 120H18Q0 120 0 102Z" fill="#a7dc92"/>
<g transform="translate(36 104) scale(1.5)">${FARM_ART.kip}</g><g transform="translate(58 46) scale(0.72)"><path d="M12 26Q40 -6 68 26" fill="none" ${LW(4)}/>${[['stip', 26, 30], ['streep', 40, 26], ['zigzag', 54, 30]].map(([kind, x, y]) => `<g transform="translate(${x} ${y}) scale(1.3)">${eggArt(KINDS[kind].fill, KINDS[kind].mark)}</g>`).join('')}<path d="M4 26H76L68 68H12Z" fill="#e9c38a" ${L}/><path d="M8 40H72M10 54H70" stroke="#c98a5a" stroke-width="2"/></g></svg>`;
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
  const out = [tileSvg(), howSvg(), nestSvg(), eggSvg(), basketSvg(), basketSvg(null, 5)];
  for (const k of Object.keys(KINDS)) out.push(eggSvg(k), basketSvg(k), basketSvg(k, 3));
  for (let n = 1; n <= 5; n++) out.push(countSignSvg(n));
  return out;
}
