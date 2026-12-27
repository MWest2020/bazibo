// Wie hoort bij wie?'s drawings, all ours, in code (no ids, url(#), styles or text; tested): the animals (Speelplek's
// farm art, Mijn tuintje's duck), a card's back, the home tile and the how-to card. A young one is drawn a little smaller
// on its card than its mother, so size helps as well as shape, but it fills its card as well as she does.
import { FARM_ART, FARM_FRAMES } from '../speelplek/farm-art.js';
import { GARDEN_ART, GARDEN_FRAMES } from '../tuintje/garden-art.js';
import { FAMILIES } from './rules.js';

const INK = '#28245c';
const LT = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
const MOTHER_OF = new Map(FAMILIES.map((f) => [f.young, f.mother]));
const art = (id) => (FARM_ART[id] ? [FARM_ART[id], FARM_FRAMES[id]] : GARDEN_ART[id] ? [GARDEN_ART[id], GARDEN_FRAMES[id]] : null);
const num = (v) => +v.toFixed(2);

// One line weight on every card: each card draws its animal at its own scale (its square is `s` units wide), so the
// drawing's stroke widths are multiplied by s / LINE_REF; the 2-unit ink outline then shows at 2 / LINE_REF of the card's
// width on every card, a cow's as thick as a chick's (the art consistency pass, Mark's mail of 26 Dec 2026): as thick as
// the barn on a card's back (a 1.8 outline on 60 units), so faces and backs share one line on the board.
const LINE_REF = (2 / 1.8) * 60;
const lineFor = (svg, f) => svg.replace(/stroke-width="([\d.]+)"/g, (m, w) => `stroke-width="${num(+w * f)}"`);

// A young one on its card at YOUNG_SIZE of its mother's size on hers (the square root of width x height, as a share of
// the card): a modest step, so it reads as young by size as well as by shape, yet fills its card (it stood small under
// half a card of sky before, agy's art review of 27 Dec 2026).
const YOUNG_SIZE = 0.86;
const box = (id) => {
  const [x0, y0, x1, y1] = art(id)[1];
  return { w: x1 - x0, h: y1 - y0 };
};
// the square a drawing needs: never closer than a twentieth of the card to its sides, and room above it for the top margin
const fit = ({ w, h }) => Math.max(w / 0.9, (h + 1) / 0.83);
/** The width of an animal's square, in its drawing's units. */
function square(id) {
  const b = box(id);
  const mother = MOTHER_OF.get(id);
  if (mother && art(mother)) {
    const m = box(mother);
    return Math.max(Math.sqrt(b.w * b.h) * square(mother) / (YOUNG_SIZE * Math.sqrt(m.w * m.h)), fit(b));
  }
  // the average of width and height (not the larger): a tall one keeps its weight on the card
  return Math.max(((b.w + b.h) / 2) * 1.2, fit(b));
}

/** An animal on a card face: centred on a square, standing on grass; a young one a little smaller (its square is bigger). */
export function faceSvg(id) {
  const a = art(id);
  if (!a) return '<svg viewBox="0 0 10 10" aria-hidden="true"></svg>';
  const [x0, , x1, y1] = a[1];
  const s = square(id);
  const cx = (x0 + x1) / 2;
  // every drawing's feet stand on y = -1 (the outline reaches 0): the grass starts there, at the same height on every card
  const ground = y1 - 1;
  const bottom = ground + s * 0.12;
  const top = bottom - s;
  return `<svg viewBox="${num(cx - s / 2)} ${num(top)} ${num(s)} ${num(s)}" aria-hidden="true"><path d="M${num(cx - s / 2)} ${num(ground)}H${num(cx + s / 2)}V${num(bottom)}H${num(cx - s / 2)}Z" fill="#c6ecb4"/>${lineFor(a[0], s / LINE_REF)}</svg>`;
}

/** A card's back: straw-yellow with a small barn, its outline 1.4 x 1.3 = 1.8 units on 60 (as the faces', LINE_REF). */
export function backSvg() {
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="2" y="2" width="56" height="56" rx="10" fill="#f2cf6b"/>${[12, 24, 36, 48].map((y) => `<path d="M8 ${y}l10 6M26 ${y - 2}l10 6M42 ${y}l10 6" stroke="#e3b955" stroke-width="1.2"/>`).join('')}
<g transform="translate(30 32) scale(1.3) translate(-30 -32)"><g stroke="${INK}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="M18 30L30 18L42 30Z" fill="#a8483f"/><rect x="20" y="29" width="20" height="15" fill="#e5604d"/><rect x="25" y="34" width="10" height="10" fill="#e5604d"/></g><path d="M25 34l10 10M35 34l-10 10" stroke="#fff6e0" stroke-width="1.6"/></g></svg>`;
}

const put = (id, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${art(id)[0]}</g>`;

/** The home tile: a cow and her calf, a hen and her chick. */
export function tileSvg() {
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/><path d="M0 86H120V102Q120 120 102 120H18Q0 120 0 102Z" fill="#a7dc92"/>
${put('koe', 40, 100, 0.95)}${put('kalf', 92, 100, 0.85)}<path d="M70 40q8-8 16 0q-8 8-16 0" fill="#ff8fb1" opacity="0.8"/></svg>`;
}

/** The how-to card: two cards turned over, the cow and her calf, a heart between them. */
export function howSvg() {
  const card = (x, id) => `<rect x="${x}" y="12" width="62" height="76" rx="10" fill="#ffffff" ${LT}/><g transform="translate(${x + 3} 15)"><svg width="56" height="70" viewBox="${faceSvg(id).match(/viewBox="([^"]+)"/)[1]}">${faceSvg(id).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g>`;
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect x="2" y="2" width="216" height="96" rx="14" fill="#fff6e0"/>
${card(24, 'koe')}${card(134, 'kalf')}<path d="M110 52c-6-8-18 0-8 10l8 6l8-6c10-10-2-18-8-10z" fill="#ff8fb1" ${LT}/></svg>`;
}

/** Every drawing this game makes, for the tests. */
export function allArt(animals) {
  return [tileSvg(), howSvg(), backSvg(), ...animals.map(faceSvg)];
}
