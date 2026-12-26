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

/** The digits 1, 2 and 3 as ink strokes in a box of about 4 by 6 round (0, 0) (drawings carry no text). */
const DIGIT = ['M-0.8 -2.4l1.2 -0.8v6.4', 'M-1.8 -1.8q0.4 -1.6 1.9 -1.6q1.8 0 1.8 1.6q0 1.2 -3.7 4.8h3.8', 'M-1.8 -2.6q0.6 -0.9 1.8 -0.9q1.8 0 1.8 1.5q0 1.4 -1.9 1.4q2.1 0 2.1 1.6q0 1.7 -2.1 1.7q-1.3 0 -1.9 -0.9'];
/** The badge of a stop in a corner: its number (1, 2, 3) on white, or the green tick once made. */
const badge = (i, made, cx, cy, r = 5.6) => (made ? tick(cx, cy, r) : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff" ${LT}/><g transform="translate(${cx} ${cy}) scale(${r / 5.6})"><path d="${DIGIT[i]}" fill="none" ${Lw(1.6)}/></g>`);

/** The cow (Speelplek's farm cow, farm-art.js) standing in its square, with its badge (1, or a tick once milked). */
function cow(x, y, made, withBadge = true) {
  return `<g transform="translate(${x + 19.6} ${y + 35.5}) scale(0.44)">${FARM_ART.koe}</g>${withBadge ? badge(0, made, x + 7, y + 7) : ''}`;
}

/** What the dairy makes or the cart carries, standing on its foot point (cx, cy), about 14 wide (scale `k`). */
export function loadArt(kind, cx, cy, k = 1) {
  const g = (inner) => `<g transform="translate(${cx} ${cy}) scale(${k})">${inner}</g>`;
  if (kind === 'melk')
    // a milk churn: a body with a blue band, side handles, a flared collar and a lid
    return g(`<path d="M-9 -9.5q-2.4 0 -2.4 2.6t2.4 2.6M9 -9.5q2.4 0 2.4 2.6t-2.4 2.6" fill="none" ${Lw(1.6)}/><path d="M-7 0V-10Q-7 -12.5 -4 -13.6V-15.4H4V-13.6Q7 -12.5 7 -10V0Z" fill="#eef4fa" ${LT}/><path d="M-5.6 -17.6H5.6L4 -15.2H-4Z" fill="#cfdbe8" ${LT}/><rect x="-3" y="-19.4" width="6" height="2" rx="1" fill="#b9c7d6" ${Lw(1.2)}/><path d="M-7 -6.2H7" ${Lw(2.4, '#5aa9e6')}/><path d="M-4 -11.4v6.6" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>`);
  if (kind === 'kaas')
    // a chunky wedge of cheese: a light top, a golden front with three holes, no dark bar along its top
    return g(`<path d="M-9 0V-7L8 -12V0Z" fill="#f6be3b" ${LT}/><path d="M-9 -7L8 -12L10 -10L-6.6 -5.4Z" fill="#ffe580" ${Lw(1.2)}/><path d="M10 -10V-1.6L8 0" fill="#e9a93a" ${Lw(1.2)}/><circle cx="-4.2" cy="-2.8" r="2" fill="#d9871c"/><circle cx="2.6" cy="-5" r="2.4" fill="#d9871c"/><circle cx="5.2" cy="-1.6" r="1.2" fill="#d9871c"/>`);
  if (kind === 'ijs')
    // a cone with two scoops (pink and cream) and a third on top
    return g(`<path d="M-5 -9L0 1.4L5 -9Z" fill="#e8a84a" ${LT}/><path d="M-2.6 -7l3.8 5.4M1.8 -8.6l-3 5.4" stroke="#c98a5a" stroke-width="1"/><circle cx="-2.6" cy="-11" r="3.8" fill="#f47c9c" ${LT}/><circle cx="2.8" cy="-11.4" r="3.8" fill="#fff3d1" ${LT}/><circle cx="0" cy="-15.6" r="3.4" fill="#f47c9c" ${LT}/>`);
  return '';
}

/**
 * The little dairy: a white building with a blue roof, a big square signboard across its front with what it makes (never
 * a round sign: a circle with a slanted thing in it reads as "not allowed"), a small door; its badge (2, or a tick).
 */
function dairy(x, y, product, made, withBadge = true) {
  return `<path d="M${x + 3} ${y + 15}L${x + 20} ${y + 4}L${x + 37} ${y + 15}Z" fill="#6f8fe0" ${L}/><rect x="${x + 6}" y="${y + 14}" width="28" height="22" rx="1.5" fill="#fff6e0" ${L}/><rect x="${x + 17}" y="${y + 30}" width="6" height="6" rx="1" fill="#a06e48" ${Lw(1.4)}/><rect x="${x + 8.5}" y="${y + 15.5}" width="23" height="14" rx="3" fill="#fffdf5" ${LT}/>${loadArt(product, x + 20, y + (product === 'ijs' ? 28.2 : 27.4), product === 'ijs' ? 0.62 : 0.78)}${withBadge ? badge(1, made, x + 7, y + 7) : ''}`;
}

const SKIN = ['#f6d3b3', '#e0a67a', '#b07650', '#8a5a3c'];
const HAIR = ['#4a3226', '#e0a530', '#23202e', '#2b1d18'];
const SHIRT = ['#ff8a3d', '#7cc6fe', '#b58cf0', '#3fae5e'];

/**
 * A child in Bazibo's style, standing in a square (foot at y+37): a round head, a friendly face, a T-shirt; waiting it
 * smiles and waves, `happy` it cheers with both arms up and holds up the cheese or the ice cream (inside its square).
 * Four looks (`kid`: skin, hair, shirt), each an everyday hairstyle (the art review: never two round puffs at ear
 * height, they read as animal ears), never a franchise. On the field its badge (3, or a tick) sits top left.
 */
export function childArt(x, y, kid = 0, happy = false, product = 'kaas') {
  const k = ((kid % 4) + 4) % 4;
  const skin = SKIN[k];
  const hc = HAIR[k];
  const cx = x + 20;
  const arm = (x0, y0, x1, y1) => `<path d="M${x0} ${y0}L${x1} ${y1}" ${Lw(5.4)}/><path d="M${x0} ${y0}L${x1} ${y1}" ${Lw(3, skin)}/>`;
  const arms = happy ? arm(cx - 6, y + 22, cx - 11, y + 12) + arm(cx + 6, y + 22, cx + 10, y + 13) : arm(cx - 6, y + 22, cx - 9, y + 30) + arm(cx + 6, y + 22, cx + 11, y + 14);
  const legs = `<rect x="${cx - 5.4}" y="${y + 29}" width="4.4" height="8" rx="1.6" fill="#4b5a99" ${LT}/><rect x="${cx + 1}" y="${y + 29}" width="4.4" height="8" rx="1.6" fill="#4b5a99" ${LT}/>`;
  const body = `<path d="M${cx - 7} ${y + 31}V${y + 23}Q${cx - 7} ${y + 19.5} ${cx - 3.5} ${y + 19.5}H${cx + 3.5}Q${cx + 7} ${y + 19.5} ${cx + 7} ${y + 23}V${y + 31}Z" fill="${SHIRT[k]}" ${LT}/>`;
  const hy = y + 12.5; // the head's middle
  const cap = (d = 4.4) => `<path d="M${cx - 7.4} ${hy - 0.5}Q${cx - 7.6} ${hy - 8.6} ${cx} ${hy - 8.4}Q${cx + 7.6} ${hy - 8.6} ${cx + 7.4} ${hy - 0.5}Q${cx + 4} ${hy - d - 0.2} ${cx} ${hy - d}Q${cx - 4.4} ${hy - d} ${cx - 7.4} ${hy - 0.5}Z" fill="${hc}" ${LT}/>`;
  const behind = [
    '',
    // long hair falling behind the shoulders
    `<path d="M${cx - 7.6} ${hy}Q${cx - 9} ${hy + 8} ${cx - 6.6} ${hy + 10}H${cx + 6.6}Q${cx + 9} ${hy + 8} ${cx + 7.6} ${hy}Z" fill="${hc}" ${LT}/>`,
    '',
    // one high puff on the crown
    `<circle cx="${cx + 1}" cy="${hy - 8}" r="4.2" fill="${hc}" ${LT}/>`,
  ][k];
  const hair = [
    // short hair over the top
    cap(),
    // a fringe over the long hair
    cap(3.6),
    // curls all round the top
    `${[-6, -3, 0, 3, 6].map((d, i) => `<circle cx="${cx + d}" cy="${hy - 6.6 + Math.abs(d) * 0.55 - (i % 2) * 0.8}" r="3" fill="${hc}" ${LT}/>`).join('')}`,
    // close-cropped under the puff, a coral hairband
    `${cap(5.2)}<path d="M${cx - 6.6} ${hy - 3.4}Q${cx} ${hy - 9} ${cx + 6.6} ${hy - 3.4}" fill="none" ${Lw(2, '#f06c5b')}/>`,
  ][k];
  const head = `<circle cx="${cx}" cy="${hy}" r="7.4" fill="${skin}" ${LT}/>`;
  const eyes = [-2.7, 2.7].map((d) => `<circle cx="${cx + d}" cy="${hy + 0.3}" r="1.1" fill="${INK}"/><circle cx="${cx + d + 0.4}" cy="${hy - 0.1}" r="0.42" fill="#ffffff"/>`).join('');
  const cheeks = `<circle cx="${cx - 4.6}" cy="${hy + 2.8}" r="1.4" fill="#ff8fb1" opacity="0.6"/><circle cx="${cx + 4.6}" cy="${hy + 2.8}" r="1.4" fill="#ff8fb1" opacity="0.6"/>`;
  const mouth = happy ? `<path d="M${cx - 2.8} ${hy + 2.6}Q${cx} ${hy + 6.6} ${cx + 2.8} ${hy + 2.6}Z" fill="#e5604d" ${Lw(1.2)}/>` : `<path d="M${cx - 2.4} ${hy + 3}Q${cx} ${hy + 5} ${cx + 2.4} ${hy + 3}" fill="none" ${Lw(1.3)}/>`;
  const extra = happy
    ? `${loadArt(product, cx + 10.5, y + (product === 'ijs' ? 11 : 12), 0.55)}<path d="M${x + 4} ${y + 15}l3 1.6M${x + 3.6} ${y + 21}h3.4M${x + 35} ${y + 24}l-3 1" ${Lw(1.6, '#f0b43c')}/>` // held up, and a little cheer round it
    : '';
  return `${behind}${legs}${arms}${body}${head}${hair}${eyes}${cheeks}${mouth}${extra}`;
}

/** The cart behind the tractor in square (x, y): a red box with cream rails on one wheel, what it carries on top. */
function cart(x, y, what) {
  return `${loadArt(what, x + 20, y + 21, 1)}<rect x="${x + 8}" y="${y + 20}" width="24" height="9" rx="2" fill="#e5604d" ${L}/><path d="M${x + 10.5} ${y + 23.4}H${x + 29.5}" ${Lw(1.8, '#fff6e0')}/><circle cx="${x + 20}" cy="${y + 31}" r="4.6" fill="#3a3f55" ${L}/><circle cx="${x + 20}" cy="${y + 31}" r="1.8" fill="#ffd166"/>`;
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
    out += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${U - 3}" height="${U - 3}" rx="9" fill="#ffe8a3"/><rect x="${x + 3}" y="${y + 3}" width="${U - 6}" height="${U - 6}" rx="8" fill="none" stroke="#f0b43c" stroke-width="2" stroke-dasharray="4 4"/>`;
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
  out += childArt(...xy(child), field.kid, finished, field.product) + badge(2, finished, xy(child)[0] + 7, xy(child)[1] + 7);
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
 * The strip of stops over the field (220 by 44): the cow, the dairy (with what it makes), the child, arrows between, each
 * with its number top left (the same badges as on the field); a made stop with a tick on soft green, the next one on gold
 * with a dashed ring, a later one waiting on soft grey with a quieter frame. `made`: stops made (0 to 3).
 */
export function storySvg(product, kid, made) {
  return `<svg viewBox="0 0 220 44" aria-hidden="true">${stopsStrip(product, kid, made)}</svg>`;
}
function stopsStrip(product, kid, made) {
  let out = '';
  for (let i = 0; i < 3; i++) {
    const x = 3 + i * 79;
    const now = i === made;
    const bg = i < made ? '#e3f4d8' : now ? '#ffe8a3' : '#f1eff7';
    out += `<rect x="${x}" y="2" width="56" height="40" rx="12" fill="${bg}" ${i > made ? Lw(1.8, '#8a86a8') : LT}/>`;
    if (now) out += `<rect x="${x + 3}" y="5" width="50" height="34" rx="9" fill="none" stroke="#f0b43c" stroke-width="2" stroke-dasharray="4 4"/>`;
  }
  for (let i = 0; i < 2; i++) out += `<path d="M${62 + i * 79} 22h14m-5 -5l5 5 -5 5" fill="none" ${Lw(2.6)}/>`;
  out += `<g transform="translate(${3 + 29} 40.5) scale(0.5)">${FARM_ART.koe}</g>`;
  out += `<g transform="translate(${82 + 9} 2.6) scale(0.95)">${dairy(0, 0, product, false, false)}</g>`;
  out += `<g transform="translate(${161 + 9} 2.6) scale(0.95)">${childArt(0, 0, kid, made >= 3, product)}</g>`;
  for (let i = 0; i < 3; i++) out += badge(i, i < made, 3 + i * 79 + 7, 9, 5.4);
  return out;
}

export const ICON = {
  undo: '<path d="M9 13L4 8l5-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 8h10a6 6 0 0 1 0 12h-4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  reset: '<path d="M5 12a7 7 0 1 0 2.2-5.1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6.5 3v4.5H11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  hint: '<path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" fill="#ffd166" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 19h5M10.5 21.5h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};

/** The home tile (the art review: one bold picture, not a whole field): the tractor pulling its red cart with the milk churn along a track. */
export function tileSvg() {
  const track = 'M-6 106Q46 90 126 100';
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/><path d="M0 74Q58 58 120 70V102Q120 120 102 120H18Q0 120 0 102Z" fill="#b6e3a1"/><path d="M26 30q4 -8 13 -6q4 -7 12 -3q8 0 8 7q-2 4 -8 4H30q-6 0 -4 -2z" fill="#ffffff"/><circle cx="96" cy="26" r="10" fill="#ffd166"/><path d="${track}" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="${track}" fill="none" stroke="#c98a5a" stroke-width="11" stroke-linecap="round"/><path d="M40 91L72 88" ${Lw(3.6)}/><g transform="translate(-2 48) scale(1.45)">${cart(0, 0, 'melk')}</g><g transform="translate(52 40) scale(1.65)">${tractorArt(0, 0)}</g></svg>`;
}

/** The how-to card: the three stops in order, numbered, with what the cart carries between them (the milk, then the cheese). */
export function howSvg() {
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect x="2" y="2" width="216" height="96" rx="14" fill="#e9f7df"/><g transform="translate(0 8)">${stopsStrip('kaas', 2, 0)}</g>${loadArt('melk', 69, 90, 0.95)}${loadArt('kaas', 148, 89, 1.05)}</svg>`;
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
