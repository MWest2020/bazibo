// Moestuin's drawings, all ours, in code (no ids, url(#), styles or text; tested): a bed at each stage for each
// vegetable (bare, sown, grown, harvested), the three tools (a seed packet, the watering can, the basket), the cards of a
// vegetable's life (seed, sprout, plant, harvest), the home tile and the how-to card. The vegetables are Speelplek's farm
// art (speelplek/farm-art.js), in Mijn tuintje's style.
import { FARM_ART } from '../speelplek/farm-art.js';
import { friendSvg } from '../aankleden/art.js';

const INK = '#28245c';
const L = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const LT = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
/** An ink line of its own width (and colour): never two stroke-width attributes on one element. */
const Lw = (w, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const put = (id, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${FARM_ART[id]}</g>`;

const soil = `<path d="M6 70Q8 52 24 50H76Q92 52 94 70Z" fill="#8c5d3c" ${L}/><path d="M18 62h14M43 60h14M68 62h14" stroke="#6b4228" stroke-width="2.4"/>`;
const sprout = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V-10" fill="none" ${Lw(1.8, '#4f9a55')}/><path d="M0 0V-10" fill="none" ${LT}/><path d="M0 -8C-6 -10 -9 -15 -6 -17C-3 -16 -1 -12 0 -8Z" fill="#7cc47a" ${LT}/><path d="M0 -9C6 -11 9 -16 6 -18C3 -17 1 -13 0 -9Z" fill="#7cc47a" ${LT}/></g>`;
const leaves = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0C-12 -4 -16 -16 -10 -22C-4 -18 -1 -10 0 0Z" fill="#7cc47a" ${LT}/><path d="M0 0C12 -4 16 -16 10 -22C4 -18 1 -10 0 0Z" fill="#7cc47a" ${LT}/><path d="M0 0C-3 -10 -2 -22 0 -28C2 -22 3 -10 0 0Z" fill="#63ad66" ${LT}/></g>`;
const seeds = `${[30, 44, 58, 72].map((x) => `<ellipse cx="${x}" cy="55" rx="4.5" ry="1.8" fill="#5a3d28"/><path d="M${x - 2} 55.5C${x - 2} 52 ${x} 51 ${x + 2.4} 52.5C${x + 2.4} 55 ${x} 56 ${x - 2} 55.5Z" fill="#e8b84a" ${Lw(1.2)}/>`).join('')}`;

// The carrots stand in the soil (drawn before it, so only a little orange shoulder and their fronds show: the art review
// said a taller orange top read as a flower pot); the harvest pulls them out, whole
const CARROTS = [[30, 0], [46, 1], [62, 2]];
const CARROT_S = 0.95;
const CARROT_FOOT = 69.9; // the tip, inside the soil (its bottom edge is at 70): the top 5 units of orange show
/** A carrot with full fronds (leaves() behind the farm carrot's own), standing on its tip. */
const carrotAt = (x, y = CARROT_FOOT, s = CARROT_S) => `<g transform="translate(${x} ${y}) scale(${s})">${leaves(0, -25, 0.62)}${FARM_ART.wortel}</g>`;
const vine = `<path d="M20 52Q34 44 48 50" fill="none" stroke="#5fa84c" stroke-width="3"/>${leaves(26, 52, 0.6)}`;

/** Where the harvest basket stands (in front of the bed's right end) and where a vegetable sits in it. */
export const BASKET = Object.freeze({ x: 73, y: 45, s: 0.5, veg: Object.freeze([88, 63]) });
const basketBack = () => `<g transform="translate(${BASKET.x} ${BASKET.y}) scale(${BASKET.s})"><path d="M10 26Q30 0 50 26" fill="none" ${Lw(4)}/><path d="M10 26Q30 0 50 26" fill="none" stroke="#c98a5a" stroke-width="2"/></g>`;
const basketFront = () => `<g transform="translate(${BASKET.x} ${BASKET.y}) scale(${BASKET.s})"><path d="M4 26H56L50 54H10Z" fill="#e9c38a" ${L}/><path d="M8 36H52M10 46H50M20 26L22 54M30 26V54M40 26L38 54" stroke="#c98a5a" stroke-width="2"/></g>`;
/** The harvest in the basket: three carrots leaning, the cabbage or the pumpkin sticking out over the rim. */
function inBasket(veg) {
  const [x, y] = BASKET.veg;
  if (veg === 'wortel') return [[-4, -14], [0, 0], [4, 14]].map(([dx, r]) => `<g transform="translate(${x + dx} ${y + 2}) rotate(${r}) scale(0.6)">${FARM_ART.wortel}</g>`).join('');
  return put(veg, x, y, veg === 'kool' ? 0.62 : 0.6);
}

/**
 * A bed at a stage. Grown: the vegetable shows (the carrots' orange tops, the cabbage, the pumpkin on its vine).
 * Harvested: the holes it left and the basket with the vegetable in it; with `pull` (the moment the basket was used)
 * the vegetable is pulled up out of the soil and goes into the basket (CSS on `ms-pull`, moestuin.css; with reduced
 * motion nothing moves: the basket is full at once).
 */
export function bedSvg(veg, stage, { pull = false } = {}) {
  let behind = '';
  let top = '';
  if (stage === 'sown') top = `${seeds}<path d="M86 54V34" ${L}/><rect x="74" y="22" width="24" height="16" rx="3" fill="#fff6e0" ${LT}/><g transform="translate(86 36.5) scale(${veg === 'wortel' ? 0.36 : 0.5})">${FARM_ART[veg]}</g>`;
  if (stage === 'grown') {
    if (veg === 'wortel') behind = CARROTS.map(([x]) => carrotAt(x)).join('');
    else top = veg === 'kool' ? put('kool', 50, 56, 1.3) : `${vine}${put('pompoen', 56, 58, 1.25)}`;
  }
  if (stage === 'harvested') {
    const holes = (veg === 'wortel' ? CARROTS.map(([x]) => x) : [50]).map((x) => `<ellipse cx="${x}" cy="53" rx="${veg === 'wortel' ? 5 : 9}" ry="2" fill="#5a3d28"/>`).join('');
    // the pulled vegetable: the carrots from inside the soil (behind it), the cabbage and the pumpkin from on top
    const pulled = !pull ? '' : veg === 'wortel' ? CARROTS.map(([x, k]) => `<g class="ms-pull ms-pull-wortel${k}">${carrotAt(x)}</g>`).join('') : `<g class="ms-pull ms-pull-${veg}0">${veg === 'kool' ? put('kool', 50, 56, 1.3) : put('pompoen', 56, 58, 1.25)}</g>`;
    if (veg === 'wortel') behind = pulled;
    top = `${holes}${veg === 'pompoen' ? vine : ''}${basketBack()}${veg === 'wortel' ? '' : pulled}<g class="ms-basket-veg">${inBasket(veg)}</g>${basketFront()}`;
  }
  return `<svg${pull ? ' class="ms-harvest"' : ''} viewBox="0 18 100 56" aria-hidden="true">${behind}${soil}${top}</svg>`;
}

/** Behind the beds: the sun, two clouds, a far hill, a fence along the grass, a hen and a hay bale (a picture only,
 *  aria-hidden). The hill and the fence reach well past both edges, so a wide garden never shows their ends. */
export function skySvg() {
  const cloud = (x, y, k) => `<path d="M${x} ${y}q${2 * k} -${10 * k} ${12 * k} -${7 * k}q${6 * k} -${8 * k} ${16 * k} -${2 * k}q${10 * k} 0 ${10 * k} ${9 * k}z" fill="#ffffff" opacity="0.92"/>`;
  const posts = Array.from({ length: 30 }, (_, k) => -392 + k * 40).map((x) => `<rect x="${x}" y="114" width="6" height="26" rx="2" fill="#c98a5a" ${LT}/>`).join('');
  // `meet`, standing on the grass (the art review of #605: with `slice` the sun fell off the picture); a hen and a hay bale
  // by the fence
  return `<svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><circle cx="350" cy="34" r="17" fill="#ffd166" stroke="#f0b43c" stroke-width="2"/>${cloud(40, 40, 2.2)}${cloud(200, 26, 1.6)}
<path d="M-400 120Q-200 100 0 124Q80 98 170 116T330 108T400 112Q600 104 800 118V140H-400Z" fill="#c6ecb4"/>${posts}<path d="M-400 121H800M-400 131H800" ${Lw(2.6)}/><path d="M-400 121H800M-400 131H800" ${Lw(1.4, '#e2b07a')}/>${put('kip', 46, 140, 0.9)}${put('hooi', 350, 140, 0.8)}</svg>`;
}

/** The farmer: Blokje in a sun hat and boots, as on Speelplek's tractor (Aankleden's friend and clothes, so the friends
 *  look the same everywhere). Decoration only; the reactions are CSS on the whole figure and on its arms (`dn-arm-l`,
 *  `dn-arm-r`, Disco's groups): a hop, a puzzled tilt, both arms up. */
export function farmerSvg() {
  // a question mark over the head, shown only with the puzzled tilt (moestuin.css): curious, never cross
  const q = `<g class="ms-farmer-q"><path d="M94 0q0-8 7-8t7 7q0 5-6 7v4" fill="none" ${Lw(4)}/><circle cx="102" cy="17" r="2.6" fill="${INK}"/></g>`;
  // the smile in a group of its own, and a small round 'oh' for the puzzled tilt (moestuin.css shows one of the two)
  const oh = `<ellipse class="ms-farmer-oh" cx="50" cy="70" rx="3.6" ry="4.4" fill="${INK}"/>`;
  return friendSvg('blokje', ['zonnehoed', 'laarzen'], {}, { viewBox: { x: -8, y: -10, w: 116, h: 146 } })
    .replace(/<path d="M41 67Q50 76 59 67"[^>]*\/>/, (smile) => `<g class="ms-farmer-smile">${smile}</g>${oh}`)
    .replace(/<\/svg>$/, `${q}</svg>`);
}

/** The round's harvest in the basket (the end card): each vegetable harvested, side by side over the rim. */
export function harvestSvg(vegs) {
  const list = vegs.length ? vegs : ['wortel', 'kool', 'pompoen'];
  const n = list.length;
  const sc = n <= 2 ? 0.9 : n === 3 ? 0.8 : 0.7; // smaller when there are more, so all stay over the basket
  const gap = n > 1 ? Math.min(18, 30 / (n - 1)) : 0;
  const veg = list.map((v, k) => {
    const x = 30 + (k - (n - 1) / 2) * gap;
    return v === 'wortel' ? `<g transform="translate(${x} 34) rotate(${(k - (n - 1) / 2) * 8}) scale(${sc})">${FARM_ART.wortel}</g>` : put(v, x, 32, sc);
  }).join('');
  return `<svg viewBox="-2 -6 64 62" aria-hidden="true"><path d="M10 26Q30 0 50 26" fill="none" ${Lw(4)}/><path d="M10 26Q30 0 50 26" fill="none" stroke="#c98a5a" stroke-width="2"/>${veg}<path d="M4 26H56L50 54H10Z" fill="#e9c38a" ${L}/><path d="M8 36H52M10 46H50M20 26L22 54M30 26V54M40 26L38 54" stroke="#c98a5a" stroke-width="2"/></svg>`;
}

/** The tools. The seed packet is plain (seeds on it, no vegetable): a vegetable on it pointed non-readers at that
 *  vegetable's bed (the review of round 2); the 4-5 step's own vegetable is on the sky's packet (packetSvg). */
export function toolSvg(tool) {
  if (tool === 'zaadje') {
    return `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M14 10H46V52H14Z" fill="#fff6e0" ${L}/><path d="M14 10L20 4H40L46 10" fill="#f2cf6b" ${L}/>${[[22, 27, -30], [30, 22, 10], [38, 28, 35], [29, 33, -10]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="3.8" ry="2.5" transform="rotate(${r} ${x} ${y})" fill="#e8b84a" ${LT}/>`).join('')}<path d="M20 42h20M20 47h14" stroke="#c98a5a" stroke-width="2"/>${[[48, 50], [52, 44], [44, 56]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="1.6" fill="#e8b84a" ${LT}/>`).join('')}</svg>`;
  }
  if (tool === 'gieter') {
    return `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M18 18q8-14 16 0" fill="none" ${Lw(3)}/><path d="M36 36L52 20" ${Lw(5)}/><path d="M36 36L52 20" stroke="#7cc6fe" stroke-width="2.4"/><ellipse cx="53" cy="19" rx="5" ry="3" transform="rotate(-45 53 19)" fill="#5b6ee1" ${LT}/><path d="M10 52L13 20H39L42 52Z" fill="#7cc6fe" ${L}/><path d="M15 28H37" stroke="#bfe8fb" stroke-width="2.4"/></svg>`;
  }
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M10 26Q30 0 50 26" fill="none" ${Lw(4)}/><path d="M10 26Q30 0 50 26" fill="none" stroke="#c98a5a" stroke-width="2"/><path d="M4 26H56L50 54H10Z" fill="#e9c38a" ${L}/><path d="M8 36H52M10 46H50M20 26L22 54M30 26V54M40 26L38 54" stroke="#c98a5a" stroke-width="2"/></svg>`;
}

/** A card of a vegetable's life: the seed, the sprout, the plant, the harvest. */
export function lifeSvg(veg, card) {
  const ground = '<path d="M4 50Q30 44 56 50V58H4Z" fill="#8c5d3c"/><path d="M4 50Q30 44 56 50" fill="none" stroke="#28245c" stroke-width="2" stroke-linecap="round"/>';
  let top = '';
  if (card === 'zaad') top = `<ellipse cx="30" cy="51" rx="9" ry="3" fill="#5a3d28"/><path d="M25 51C25 44 29 41 34 43.5C35 48 31 52 25 51Z" fill="#e8b84a" ${LT}/><path d="M27.5 47.5q2.5 -2 5 -2.6" fill="none" stroke="#ffffff" stroke-width="1.2" opacity="0.7"/>`;
  if (card === 'kiem') top = sprout(30, 48, 1.2);
  if (card === 'plant') top = leaves(30, 48, 1.1);
  if (card === 'oogst') return `<svg viewBox="0 0 60 60" aria-hidden="true">${ground}${veg === 'wortel' ? `${put('wortel', 30, 51, 1.05)}` : put(veg, 30, 50, 1.35)}</svg>`;
  return `<svg viewBox="0 0 60 60" aria-hidden="true">${ground}${top}</svg>`;
}

/** The home tile: a bed with a carrot ready, the watering can and a seed packet. */
export function tileSvg() {
  const bed = bedSvg('wortel', 'grown').replace(/^<svg[^>]*>|<\/svg>$/g, '');
  const can = toolSvg('gieter').replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/><path d="M0 70H120V102Q120 120 102 120H18Q0 120 0 102Z" fill="#a7dc92"/>
<g transform="translate(8 46) scale(1.04)">${bed}</g><g transform="translate(70 10) scale(0.7)">${can}</g><circle cx="22" cy="24" r="10" fill="#ffd166" stroke="#f0b43c" stroke-width="2"/></svg>`;
}

/** The how-to card: seed packet, watering can, basket, each above the bed it helps. */
export function howSvg() {
  const inner = (s) => s.replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect x="2" y="2" width="216" height="96" rx="14" fill="#e9f7df"/>
${['bare', 'sown', 'grown'].map((st, i) => `<g transform="translate(${10 + i * 70} 46) scale(0.6)">${inner(bedSvg('kool', st))}</g><g transform="translate(${26 + i * 70} 8) scale(0.55)">${inner(toolSvg(['zaadje', 'gieter', 'mand'][i]))}</g>`).join('')}
<path d="M64 84h8M134 84h8" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M69 80l4 4-4 4M139 80l4 4-4 4" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** The seed packet of one vegetable (the 4-5 tool step's cue before it is sown: which vegetable this bed is for; the line
 *  names it too). */
export function packetSvg(veg) {
  const pic = veg === 'wortel' ? put('wortel', 30, 44, 0.78) : put(veg, 30, 42, 0.95);
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M12 10H48V56H12Z" fill="#fff6e0" ${L}/><path d="M12 10L18 3H42L48 10" fill="#f2cf6b" ${L}/><circle cx="30" cy="31" r="15" fill="#e9f7df"/>${pic}<path d="M20 51h20" stroke="#c98a5a" stroke-width="2"/></svg>`;
}

/** Every drawing this game makes, for the tests. */
export function allArt(veggies, stages, tools, life) {
  const out = [tileSvg(), howSvg(), skySvg(), farmerSvg(), harvestSvg([]), harvestSvg(['wortel', 'kool'])];
  for (const v of veggies) {
    for (const s of stages) out.push(bedSvg(v, s), bedSvg(v, s, { pull: true }));
    for (const c of life) out.push(lifeSvg(v, c));
    out.push(packetSvg(v));
  }
  for (const t of tools) out.push(toolSvg(t));
  return out;
}
