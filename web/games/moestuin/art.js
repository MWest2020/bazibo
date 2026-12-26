// Moestuin's drawings, all ours, in code (no ids, url(#), styles or text; tested): a bed at each stage for each
// vegetable (bare, sown, grown, harvested), the three tools (a seed packet, the watering can, the basket), the cards of a
// vegetable's life (seed, sprout, plant, harvest), the home tile and the how-to card. The vegetables are Speelplek's farm
// art (speelplek/farm-art.js), in Mijn tuintje's style.
import { FARM_ART } from '../speelplek/farm-art.js';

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

/** What a grown vegetable looks like in its bed (the carrot's top, the cabbage, the pumpkin on its vine). */
function grownIn(veg) {
  if (veg === 'wortel') return `${[34, 50, 66].map((x) => `<path d="M${x - 5} 52Q${x} 60 ${x + 5} 52Z" fill="#ff8a3d" ${LT}/>${leaves(x, 50, 0.95)}`).join('')}`;
  if (veg === 'kool') return put('kool', 50, 56, 1.3);
  return `<path d="M20 52Q34 44 48 50" fill="none" stroke="#5fa84c" stroke-width="3"/>${leaves(26, 52, 0.6)}${put('pompoen', 56, 58, 1.25)}`;
}

/** A bed at a stage. */
export function bedSvg(veg, stage) {
  let top = '';
  if (stage === 'sown') top = `${seeds}<path d="M86 54V34" ${L}/><rect x="74" y="22" width="24" height="16" rx="3" fill="#fff6e0" ${LT}/><g transform="translate(86 36.5) scale(${veg === 'wortel' ? 0.36 : 0.5})">${FARM_ART[veg]}</g>`;
  if (stage === 'grown') top = grownIn(veg);
  if (stage === 'harvested') top = `${[34, 50, 66].map((x) => `<ellipse cx="${x}" cy="54" rx="5" ry="2" fill="#5a3d28"/>`).join('')}`;
  return `<svg viewBox="0 18 100 56" aria-hidden="true">${soil}${top}</svg>`;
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

/** The tools. */
export function toolSvg(tool) {
  if (tool === 'zaadje') {
    return `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M14 10H46V52H14Z" fill="#fff6e0" ${L}/><path d="M14 10L20 4H40L46 10" fill="#f2cf6b" ${L}/><circle cx="30" cy="28" r="9" fill="#a7dc92" ${LT}/>${sprout(30, 33, 0.8)}<path d="M20 42h20M20 47h14" stroke="#c98a5a" stroke-width="2"/>${[[48, 50], [52, 44], [44, 56]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="1.6" fill="#e8b84a" ${LT}/>`).join('')}</svg>`;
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

/** Every drawing this game makes, for the tests. */
export function allArt(veggies, stages, tools, life) {
  const out = [tileSvg(), howSvg(), skySvg()];
  for (const v of veggies) {
    for (const s of stages) out.push(bedSvg(v, s));
    for (const c of life) out.push(lifeSvg(v, c));
  }
  for (const t of tools) out.push(toolSvg(t));
  return out;
}
