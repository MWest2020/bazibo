// Trekkerroute's drawings, all ours, in code (no ids, url(#), styles or text; tested): the field seen from above (grass
// squares, a stone, a pond, a tree), the gates (closed, and open once the tractor went through), the three stops (the cow
// from Speelplek's farm, farm-art.js; the little dairy with a sign of what it makes, cheese or ice cream; a child in
// Bazibo's style, waiting and then cheering), the route as a track of earth, the tractor (seen from the side, like
// Speelplek's) with its cart and what it carries (a milk can, then the cheese or the ice cream), the strip of stops over
// the field, the home tile and the how-to card. Units: one square is 40 by 40.
import { FARM_ART } from '../speelplek/farm-art.js';
import { childOf, stopsDone, load } from './rules.js';

const INK = '#28245c';
const L = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const LT = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
/** An ink line of its own width (and colour): never two stroke-width attributes on one element. */
const Lw = (w, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const U = 40;

const THING = {
  // seen from the side, like the tractor and the dairy: a boulder, a pond with reeds, a tree with apples
  steen: (x, y) => `<path d="M${x + 6} ${y + 33}Q${x + 5} ${y + 18} ${x + 16} ${y + 13}Q${x + 27} ${y + 9} ${x + 33} ${y + 19}Q${x + 37} ${y + 27} ${x + 34} ${y + 33}Z" fill="#b6b2c4" ${L}/><path d="M${x + 13} ${y + 33}Q${x + 14} ${y + 24} ${x + 22} ${y + 21}" fill="none" stroke="#8f89a3" stroke-width="2"/><path d="M${x + 13} ${y + 19}q4 -3 8 -3" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.7"/>`,
  vijver: (x, y) => `<path d="M${x + 10} ${y + 22}V${y + 8}M${x + 14} ${y + 22}V${y + 12}" ${Lw(2.4)}/><rect x="${x + 8}" y="${y + 6}" width="4" height="8" rx="2" fill="#a06e48" ${Lw(1.4)}/><ellipse cx="${x + 21}" cy="${y + 27}" rx="16" ry="8" fill="#7cc6fe" ${L}/><path d="M${x + 13} ${y + 26}h7M${x + 22} ${y + 30}h7" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.85"/>`,
  boom: (x, y) => `<rect x="${x + 17}" y="${y + 22}" width="6" height="13" rx="2" fill="#8c5d3c" ${LT}/><circle cx="${x + 20}" cy="${y + 15}" r="12" fill="#7cc47a" ${L}/><circle cx="${x + 15}" cy="${y + 12}" r="1.9" fill="#e8412f" ${LT}/><circle cx="${x + 24}" cy="${y + 18}" r="1.9" fill="#e8412f" ${LT}/><path d="M${x + 12} ${y + 9}q3 -4 7 -4" fill="none" stroke="#ffffff" stroke-width="1.6" opacity="0.6"/>`,
};

/** A gate on a square: closed (the bar across), or open once the route went through (`open`, its bar swung). */
function gate(x, y, open) {
  const posts = `<rect x="${x + 4}" y="${y + 12}" width="5" height="22" rx="1.5" fill="#a06e48" ${LT}/><rect x="${x + 31}" y="${y + 12}" width="5" height="22" rx="1.5" fill="#a06e48" ${LT}/>`;
  if (open) return `${posts}<path d="M${x + 9} ${y + 15}L${x + 15} ${y + 11}V${y + 27}L${x + 9} ${y + 31}Z" fill="#e2b07a" ${LT}/><path d="M${x + 31} ${y + 15}L${x + 25} ${y + 11}V${y + 27}L${x + 31} ${y + 31}Z" fill="#e2b07a" ${LT}/><circle cx="${x + 20}" cy="${y + 7}" r="6" fill="#7cc47a" ${LT}/><path d="M${x + 17} ${y + 7}l2 2 4 -4" fill="none" ${Lw(2, '#ffffff')}/>`;
  return `${posts}<path d="M${x + 33.5} ${y + 12}V${y + 1}" ${Lw(1.6)}/><path d="M${x + 33.5} ${y + 1}l-7 3 7 3z" fill="#ffd166" ${Lw(1.4)}/><rect x="${x + 8}" y="${y + 15}" width="24" height="4" rx="1.5" fill="#e2b07a" ${LT}/><rect x="${x + 8}" y="${y + 24}" width="24" height="4" rx="1.5" fill="#e2b07a" ${LT}/><path d="M${x + 10} ${y + 28}L${x + 30} ${y + 15}" ${Lw(1.6, '#c98a5a')}/>`;
}

/** A green tick badge (a stop made, a gate passed) centred at (cx, cy). */
const tick = (cx, cy, r = 6) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#7cc47a" ${LT}/><path d="M${cx - 3} ${cy}l2 2 4 -4" fill="none" ${Lw(2, '#ffffff')}/>`;

/** The cow (Speelplek's farm cow, farm-art.js) standing in its square; with a tick once the milk is fetched. */
function cow(x, y, made) {
  return `<g transform="translate(${x + 20} ${y + 36}) scale(0.5)">${FARM_ART.koe}</g>${made ? tick(x + 8, y + 8) : ''}`;
}

/** What the dairy makes or the cart carries, standing on its foot point (cx, cy), about 14 wide (scale `k`). */
export function loadArt(kind, cx, cy, k = 1) {
  const g = (inner) => `<g transform="translate(${cx} ${cy}) scale(${k})">${inner}</g>`;
  if (kind === 'melk')
    // a milk can: a body, a neck, a lid with a knob, a blue band
    return g(`<path d="M-6 0V-9Q-6 -12 -3.5 -13.5V-15H3.5V-13.5Q6 -12 6 -9V0Z" fill="#eef3f8" ${LT}/><rect x="-4.6" y="-17.6" width="9.2" height="2.8" rx="1.2" fill="#b9c7d6" ${LT}/><path d="M-6 -6H6" ${Lw(2.2, '#7cc6fe')}/><path d="M-3.4 -11q0 4 0 8" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>`);
  if (kind === 'kaas')
    // a wedge of cheese with big holes
    return g(`<path d="M-9 0V-6L8 -13V0Z" fill="#ffd166" ${LT}/><path d="M-9 -6L8 -13L9 -11L-7.4 -4.6Z" fill="#ffe7a0" ${LT}/><circle cx="-4.2" cy="-2.6" r="1.9" fill="#d98f1f"/><circle cx="2.4" cy="-4.6" r="2.4" fill="#d98f1f"/><circle cx="5.6" cy="-1.6" r="1.2" fill="#d98f1f"/>`);
  if (kind === 'ijs')
    // a cone with two scoops (pink and cream)
    return g(`<path d="M-4.6 -9L0 1L4.6 -9Z" fill="#e2b07a" ${LT}/><path d="M-2.4 -7l3.6 5M1.6 -8.4l-2.8 5" stroke="#c98a5a" stroke-width="1"/><circle cx="-2.4" cy="-11" r="3.6" fill="#ff9fbf" ${LT}/><circle cx="2.6" cy="-11.4" r="3.6" fill="#fff3dc" ${LT}/><circle cx="0" cy="-15.2" r="3.2" fill="#ff9fbf" ${LT}/>`);
  return '';
}

/** The little dairy: a white building with a blue roof and a chimney, a square sign of what it makes (never a round one:
 * a circle with a slanted thing in it reads as "not allowed"); a tick once made. */
function dairy(x, y, product, made) {
  return `<path d="M${x + 29} ${y + 10}V${y + 3}H${x + 34}V${y + 14}" fill="#c9cfe0" ${LT}/><path d="M${x + 3} ${y + 18}L${x + 20} ${y + 5}L${x + 37} ${y + 18}Z" fill="#6f8fe0" ${L}/><rect x="${x + 6}" y="${y + 17}" width="28" height="19" rx="1.5" fill="#fff6e0" ${L}/><rect x="${x + 22}" y="${y + 24}" width="8" height="12" rx="1" fill="#a06e48" ${LT}/><rect x="${x + 7.5}" y="${y + 20}" width="13" height="13" rx="3" fill="#ffffff" ${LT}/>${loadArt(product, x + 14, y + 31.4, 0.6)}${made ? tick(x + 33, y + 8, 5.4) : ''}`;
}

const SKIN = ['#f6d3b3', '#e0a67a', '#b07650', '#6e4630'];
const HAIR = ['#4a3226', '#f2c14e', '#23202e', '#9a4f2e'];
const SHIRT = ['#ff8a3d', '#7cc6fe', '#b58cf0', '#3fae5e'];

/**
 * A child in Bazibo's style, standing in a square (foot at y+37): a round head, a friendly face, a T-shirt; waiting it
 * smiles with its arms down, `happy` it cheers with both arms up and holds up the cheese or the ice cream. Four looks
 * (`kid`: skin, hair, shirt), never a franchise.
 */
export function childArt(x, y, kid = 0, happy = false, product = 'kaas') {
  const k = ((kid % 4) + 4) % 4;
  const skin = SKIN[k];
  const cx = x + 20;
  const arm = (x0, y0, x1, y1) => `<path d="M${x0} ${y0}L${x1} ${y1}" ${Lw(5.4)}/><path d="M${x0} ${y0}L${x1} ${y1}" ${Lw(3, skin)}/>`;
  const arms = happy ? arm(cx - 6, y + 22, cx - 11, y + 12) + arm(cx + 6, y + 22, cx + 11, y + 12) : arm(cx - 6, y + 22, cx - 9, y + 30) + arm(cx + 6, y + 22, cx + 9, y + 30);
  const legs = `<rect x="${cx - 5.4}" y="${y + 29}" width="4.4" height="8" rx="1.6" fill="#4b5a99" ${LT}/><rect x="${cx + 1}" y="${y + 29}" width="4.4" height="8" rx="1.6" fill="#4b5a99" ${LT}/>`;
  const body = `<path d="M${cx - 7} ${y + 31}V${y + 23}Q${cx - 7} ${y + 19.5} ${cx - 3.5} ${y + 19.5}H${cx + 3.5}Q${cx + 7} ${y + 19.5} ${cx + 7} ${y + 23}V${y + 31}Z" fill="${SHIRT[k]}" ${LT}/>`;
  const hy = y + 12.5; // the head's middle
  const hair = [
    // short hair over the top
    `<path d="M${cx - 7.4} ${hy - 0.5}Q${cx - 7.6} ${hy - 8.6} ${cx} ${hy - 8.4}Q${cx + 7.6} ${hy - 8.6} ${cx + 7.4} ${hy - 0.5}Q${cx + 4} ${hy - 4.6} ${cx} ${hy - 4.4}Q${cx - 4.4} ${hy - 4.4} ${cx - 7.4} ${hy - 0.5}Z" fill="${HAIR[k]}" ${LT}/>`,
    // a bun on top
    `<circle cx="${cx}" cy="${hy - 9.4}" r="3.2" fill="${HAIR[k]}" ${LT}/><path d="M${cx - 7.4} ${hy - 0.5}Q${cx - 7.6} ${hy - 8.6} ${cx} ${hy - 8.4}Q${cx + 7.6} ${hy - 8.6} ${cx + 7.4} ${hy - 0.5}Q${cx + 3} ${hy - 5.6} ${cx - 7.4} ${hy - 0.5}Z" fill="${HAIR[k]}" ${LT}/>`,
    // curls all round the top
    `${[-6, -3, 0, 3, 6].map((d, i) => `<circle cx="${cx + d}" cy="${hy - 6.6 + Math.abs(d) * 0.55 - (i % 2) * 0.8}" r="3" fill="${HAIR[k]}" ${LT}/>`).join('')}`,
    // two puffs at the sides and a fringe
    `<circle cx="${cx - 8}" cy="${hy - 2.4}" r="3" fill="${HAIR[k]}" ${LT}/><circle cx="${cx + 8}" cy="${hy - 2.4}" r="3" fill="${HAIR[k]}" ${LT}/><path d="M${cx - 7.2} ${hy - 1}Q${cx - 6.8} ${hy - 8.4} ${cx} ${hy - 8.2}Q${cx + 6.8} ${hy - 8.4} ${cx + 7.2} ${hy - 1}Q${cx} ${hy - 6} ${cx - 7.2} ${hy - 1}Z" fill="${HAIR[k]}" ${LT}/>`,
  ][k];
  const head = `<circle cx="${cx}" cy="${hy}" r="7.4" fill="${skin}" ${LT}/>`;
  const eyes = [-2.7, 2.7].map((d) => `<circle cx="${cx + d}" cy="${hy + 0.3}" r="1.1" fill="${INK}"/><circle cx="${cx + d + 0.4}" cy="${hy - 0.1}" r="0.42" fill="#ffffff"/>`).join('');
  const cheeks = `<circle cx="${cx - 4.6}" cy="${hy + 2.8}" r="1.4" fill="#ff8fb1" opacity="0.6"/><circle cx="${cx + 4.6}" cy="${hy + 2.8}" r="1.4" fill="#ff8fb1" opacity="0.6"/>`;
  const mouth = happy ? `<path d="M${cx - 2.8} ${hy + 2.6}Q${cx} ${hy + 6.6} ${cx + 2.8} ${hy + 2.6}Z" fill="#e5604d" ${Lw(1.2)}/>` : `<path d="M${cx - 2.4} ${hy + 3}Q${cx} ${hy + 5} ${cx + 2.4} ${hy + 3}" fill="none" ${Lw(1.3)}/>`;
  const extra = happy
    ? `${loadArt(product, cx + 12, y + 11, 0.62)}<path d="M${x + 4} ${y + 6}l3 2M${x + 3} ${y + 13}h3.4M${x + 36} ${y + 22}l-3 1" ${Lw(1.6, '#f0b43c')}/>` // held up, and a little cheer round it
    : '';
  return `${legs}${arms}${body}${head}${hair}${eyes}${cheeks}${mouth}${extra}`;
}

/** The cart behind the tractor in square (x, y): a wooden box on one wheel, what it carries on top. */
function cart(x, y, what) {
  return `${loadArt(what, x + 20, y + 21, 1)}<rect x="${x + 8}" y="${y + 20}" width="24" height="9" rx="2" fill="#e2b07a" ${L}/><path d="M${x + 12} ${y + 24.5}H${x + 28}" ${Lw(1.4, '#c98a5a')}/><circle cx="${x + 20}" cy="${y + 31}" r="4.6" fill="#3a3f55" ${L}/><circle cx="${x + 20}" cy="${y + 31}" r="1.8" fill="#ffd166"/>`;
}

/** The tractor, seen from the side, facing right (left when `left`), standing in a square at (x, y). */
export function tractorArt(x, y, left = false) {
  const flip = left ? ` transform="translate(${2 * x + U} 0) scale(-1 1)"` : '';
  return `<g${flip}><rect x="${x + 9}" y="${y + 6}" width="13" height="13" rx="2" fill="#bfe8fb" ${LT}/><path d="M${x + 7} ${y + 6}H${x + 24}" ${L}/>
<path d="M${x + 6} ${y + 27}V${y + 19}H${x + 22}L${x + 24} ${y + 15}H${x + 33}Q${x + 36} ${y + 15} ${x + 36} ${y + 18}V${y + 27}Z" fill="#3fae5e" ${L}/>
<path d="M${x + 29} ${y + 15}V${y + 9}" ${Lw(3)}/>
<circle cx="${x + 13}" cy="${y + 28}" r="8" fill="#3a3f55" ${L}/><circle cx="${x + 13}" cy="${y + 28}" r="3.4" fill="#ffd166" ${LT}/><circle cx="${x + 31}" cy="${y + 31}" r="5" fill="#3a3f55" ${L}/><circle cx="${x + 31}" cy="${y + 31}" r="2" fill="#ffd166"/></g>`;
}

/**
 * The whole field as it is now: the squares, what stands on them, the route laid so far as a track, the tractor at its
 * end with its cart behind it (on the square before) carrying what it fetched. `glow`: a square to ring in orange (a
 * hint). Where to go now (the gates not passed yet and the next stop) sits on a soft gold square with a dashed ring; a
 * stop that is not its turn yet has none (it is closed). At the end the tractor stands on the square before the child,
 * who cheers with the cheese or the ice cream.
 */
export function fieldSvg(field, path, { glow = null, left = false } = {}) {
  const n = field.size;
  const xy = (c) => [(c % n) * U, Math.floor(c / n) * U];
  const k = stopsDone(field, path);
  const child = childOf(field);
  const end = path[path.length - 1];
  const finished = end === child && k === field.stops.length;
  let out = '';
  for (let c = 0; c < n * n; c++) {
    const [x, y] = xy(c);
    out += `<rect x="${x}" y="${y}" width="${U}" height="${U}" fill="${(Math.floor(c / n) + (c % n)) % 2 ? '#a7dc92' : '#b6e3a1'}"/>`;
  }
  // where to go (the art review of #605): a gate not yet passed and the next stop on a soft gold square with a dashed
  // ring, so a gate never reads as a fence in the way and the order shows on the field
  const aims = field.gates.filter((g) => !path.includes(g));
  if (k < field.stops.length) aims.push(field.stops[k]);
  for (const g of aims) {
    const [x, y] = xy(g);
    out += `<rect x="${x}" y="${y}" width="${U}" height="${U}" fill="#ffe8a3"/><rect x="${x + 3}" y="${y + 3}" width="${U - 6}" height="${U - 6}" rx="8" fill="none" stroke="#f0b43c" stroke-width="2" stroke-dasharray="4 4"/>`;
  }
  // the grid's thin lines under the track, so the track runs over them
  for (let j = 1; j < n; j++) out += `<path d="M${j * U} 0V${n * U}M0 ${j * U}H${n * U}" stroke="#86c56f" stroke-width="1"/>`;
  // where the route begins: a patch of straw
  {
    const [sx, sy] = xy(field.start);
    out += `<ellipse cx="${sx + U / 2}" cy="${sy + U / 2 + 6}" rx="15" ry="9" fill="#f2cf6b" ${LT}/><path d="M${sx + U / 2 - 9} ${sy + U / 2 + 4}l5 4M${sx + U / 2 - 2} ${sy + U / 2 + 2}l4 5M${sx + U / 2 + 5} ${sy + U / 2 + 4}l4 4" stroke="#c98a5a" stroke-width="1.4" stroke-linecap="round"/>`;
  }
  // the track: under the gates, the stops and the tractor
  if (path.length > 1) {
    const pts = path.map((c) => xy(c).map((v) => v + U / 2).join(' ')).join(' ');
    out += `<polyline points="${pts}" fill="none" stroke="${INK}" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts}" fill="none" stroke="#c98a5a" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts}" fill="none" stroke="#a06e48" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round"/>`;
  }
  for (const [c, kind] of Object.entries(field.things)) out += THING[kind](...xy(Number(c)));
  for (const g of field.gates) out += gate(...xy(g), path.includes(g));
  // the tractor (on the square before the child once it has brought the load), and its cart on the square before that
  const at = finished && path.length > 1 ? path.length - 2 : path.length - 1;
  const what = load(field, path);
  const cartAt = what && what !== 'blij' && at > 0 ? path[at - 1] : null;
  const [cow0, dairy0] = field.stops;
  // a stop with the tractor or its cart on it is under them; the child is always seen (at the end the tractor waits
  // before it, on a sunny square)
  if (cow0 !== path[at] && cow0 !== cartAt) out += cow(...xy(cow0), k > 0);
  if (dairy0 !== path[at] && dairy0 !== cartAt) out += dairy(...xy(dairy0), field.product, k > 1);
  if (finished) out += `<rect x="${xy(child)[0] + 2}" y="${xy(child)[1] + 2}" width="${U - 4}" height="${U - 4}" rx="9" fill="#ffe8a3"/>`;
  out += childArt(...xy(child), field.kid, finished, field.product);
  if (glow !== null && glow !== 'back') {
    const [x, y] = xy(glow);
    out += `<rect x="${x + 3}" y="${y + 3}" width="${U - 6}" height="${U - 6}" rx="8" fill="none" stroke="#ff8a3d" stroke-width="4"/>`;
  }
  if (cartAt !== null) {
    const [cx, cy] = xy(cartAt);
    const [tx, ty] = xy(path[at]);
    out += `<path d="M${cx + U / 2} ${cy + 25}L${tx + U / 2} ${ty + 25}" ${Lw(3)}/>${cart(cx, cy, what)}`;
  }
  out += tractorArt(...xy(path[at]), left);
  return `<svg viewBox="0 0 ${n * U} ${n * U}" aria-hidden="true">${out}</svg>`; // its frame is the field's own (trekker.css)
}

/**
 * The strip of stops over the field (220 by 44): the cow, the dairy (with what it makes), the child, arrows between;
 * a made stop with a tick, the next one on gold with a dashed ring, a later one plain. `made`: stops made (0 to 3).
 */
export function storySvg(product, kid, made) {
  let out = '';
  const box = (i) => {
    const x = 4 + i * 76;
    const now = i === made;
    const bg = i < made ? '#e3f4d8' : now ? '#ffe8a3' : '#ffffff';
    return `<rect x="${x}" y="2" width="60" height="40" rx="12" fill="${bg}" ${LT}/>${now ? `<rect x="${x + 3}" y="5" width="54" height="34" rx="9" fill="none" stroke="#f0b43c" stroke-width="2" stroke-dasharray="4 4"/>` : ''}`;
  };
  for (let i = 0; i < 3; i++) out += box(i);
  for (let i = 0; i < 2; i++) out += `<path d="M${68 + i * 76} 22h8m-4 -4l4 4 -4 4" fill="none" ${Lw(2.4)}/>`;
  out += `<g transform="translate(34 40) scale(0.56)">${FARM_ART.koe}</g>`;
  out += `<g transform="translate(94 2) scale(0.95)">${dairy(0, 0, product, false)}</g>`;
  out += `<g transform="translate(170 2) scale(0.95)">${childArt(0, 0, kid, made >= 3, product)}</g>`;
  for (let i = 0; i < Math.min(made, 3); i++) out += tick(4 + i * 76 + 56, 6, 5.4);
  return `<svg viewBox="0 0 220 44" aria-hidden="true">${out}</svg>`;
}

export const ICON = {
  undo: '<path d="M9 13L4 8l5-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 8h10a6 6 0 0 1 0 12h-4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  reset: '<path d="M5 12a7 7 0 1 0 2.2-5.1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6.5 3v4.5H11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  hint: '<path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" fill="#ffd166" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 19h5M10.5 21.5h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};

/** The home tile: a small field with the cow, the dairy and the child, the tractor on its way with the milk. */
export function tileSvg() {
  const field = { size: 3, start: 6, stops: [3, 2, 8], gates: [], things: { 4: 'boom' }, product: 'ijs', kid: 0 };
  const inner = fieldSvg(field, [6, 3, 0, 1]).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/><g transform="translate(6 6) scale(0.9)">${inner}<rect x="0" y="0" width="120" height="120" rx="8" fill="none" ${L}/></g></svg>`;
}

/** The how-to card: the tractor has the milk from the cow and drives on to the dairy; the child waits at the end. */
export function howSvg() {
  const field = { size: 4, start: 12, stops: [4, 3, 15], gates: [], things: { 9: 'vijver', 6: 'boom' }, product: 'kaas', kid: 2 };
  const inner = fieldSvg(field, [12, 8, 4, 0, 1]).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect x="2" y="2" width="216" height="96" rx="14" fill="#e9f7df"/><g transform="translate(70 10) scale(0.5)">${inner}<rect x="0" y="0" width="160" height="160" rx="8" fill="none" ${L}/></g></svg>`;
}

/** Every drawing this game makes, for the tests. */
export function allArt(fields) {
  const out = [tileSvg(), howSvg(), ...Object.values(ICON).map((i) => `<svg viewBox="0 0 24 24">${i}</svg>`)];
  for (let m = 0; m <= 3; m++) out.push(storySvg('kaas', m, m), storySvg('ijs', m, m));
  for (const f of fields) {
    const atCow = f.route.slice(0, f.route.indexOf(f.stops[0]) + 2);
    const atDairy = f.route.slice(0, f.route.indexOf(f.stops[1]) + 2);
    out.push(fieldSvg(f, [f.start]), fieldSvg(f, atCow), fieldSvg(f, atDairy), fieldSvg(f, f.route, { left: true }), fieldSvg(f, [f.start], { glow: f.route[1] }));
  }
  return out;
}
