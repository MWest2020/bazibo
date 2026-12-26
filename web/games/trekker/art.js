// Trekkerroute's drawings, all ours, in code (no ids, url(#), styles or text; tested): the field seen from above (grass
// squares, a stone, a pond, a tree), the gates (closed, and open once the tractor went through), the barn, the route as
// a track of earth, the tractor (seen from the side, like Speelplek's), the home tile and the how-to card. Units: one
// square is 40 by 40.
const INK = '#28245c';
const L = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const LT = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
/** An ink line of its own width (and colour): never two stroke-width attributes on one element. */
const Lw = (w, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const U = 40;

const THING = {
  // seen from the side, like the tractor and the barn: a boulder, a pond with reeds, a tree with apples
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

/** The barn on its square. */
function barn(x, y) {
  return `<path d="M${x + 4} ${y + 17}L${x + 20} ${y + 4}L${x + 36} ${y + 17}Z" fill="#a8483f" ${L}/><rect x="${x + 7}" y="${y + 16}" width="26" height="20" fill="#e5604d" ${L}/><rect x="${x + 14}" y="${y + 22}" width="12" height="14" fill="#e5604d" ${LT}/><path d="M${x + 14} ${y + 22}L${x + 26} ${y + 36}M${x + 26} ${y + 22}L${x + 14} ${y + 36}" stroke="#fff6e0" stroke-width="2"/><rect x="${x + 17}" y="${y + 10}" width="6" height="5" fill="#f2cf6b" ${LT}/>`;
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
 * end. `glow`: a square to ring in orange (a hint).
 */
export function fieldSvg(field, path, { glow = null, left = false } = {}) {
  const n = field.size;
  const xy = (c) => [(c % n) * U, Math.floor(c / n) * U];
  let out = '';
  for (let c = 0; c < n * n; c++) {
    const [x, y] = xy(c);
    out += `<rect x="${x}" y="${y}" width="${U}" height="${U}" fill="${(Math.floor(c / n) + (c % n)) % 2 ? '#a7dc92' : '#b6e3a1'}"/>`;
  }
  // where to go (the art review of #605): a gate not yet passed on a soft gold square with a dashed ring, the barn's square
  // a soft red, so a gate never reads as a fence in the way
  for (const g of field.gates) {
    if (path.includes(g)) continue;
    const [x, y] = xy(g);
    out += `<rect x="${x}" y="${y}" width="${U}" height="${U}" fill="#ffe8a3"/><rect x="${x + 3}" y="${y + 3}" width="${U - 6}" height="${U - 6}" rx="8" fill="none" stroke="#f0b43c" stroke-width="2" stroke-dasharray="4 4"/>`;
  }
  {
    const [x, y] = xy(field.barn);
    out += `<rect x="${x}" y="${y}" width="${U}" height="${U}" fill="#ffd9cf"/>`;
  }
  // the grid's thin lines under the track, so the track runs over them
  for (let k = 1; k < n; k++) out += `<path d="M${k * U} 0V${n * U}M0 ${k * U}H${n * U}" stroke="#86c56f" stroke-width="1"/>`;
  // where the route begins: a patch of straw
  {
    const [sx, sy] = xy(field.start);
    out += `<ellipse cx="${sx + U / 2}" cy="${sy + U / 2 + 6}" rx="15" ry="9" fill="#f2cf6b" ${LT}/><path d="M${sx + U / 2 - 9} ${sy + U / 2 + 4}l5 4M${sx + U / 2 - 2} ${sy + U / 2 + 2}l4 5M${sx + U / 2 + 5} ${sy + U / 2 + 4}l4 4" stroke="#c98a5a" stroke-width="1.4" stroke-linecap="round"/>`;
  }
  // the track: under the gates, the barn and the tractor
  if (path.length > 1) {
    const pts = path.map((c) => xy(c).map((v) => v + U / 2).join(' ')).join(' ');
    out += `<polyline points="${pts}" fill="none" stroke="${INK}" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts}" fill="none" stroke="#c98a5a" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts}" fill="none" stroke="#a06e48" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round"/>`;
  }
  for (const [c, kind] of Object.entries(field.things)) out += THING[kind](...xy(Number(c)));
  for (const g of field.gates) out += gate(...xy(g), path.includes(g));
  const end = path[path.length - 1];
  // in the barn the tractor is inside it (the barn drawn over it); elsewhere on top of everything
  if (end === field.barn) out += tractorArt(...xy(end), left);
  out += barn(...xy(field.barn));
  if (glow !== null && glow !== 'back') {
    const [x, y] = xy(glow);
    out += `<rect x="${x + 3}" y="${y + 3}" width="${U - 6}" height="${U - 6}" rx="8" fill="none" stroke="#ff8a3d" stroke-width="4"/>`;
  }
  if (end !== field.barn) out += tractorArt(...xy(end), left);
  return `<svg viewBox="0 0 ${n * U} ${n * U}" aria-hidden="true">${out}</svg>`; // its frame is the field's own (trekker.css)
}

export const ICON = {
  undo: '<path d="M9 13L4 8l5-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 8h10a6 6 0 0 1 0 12h-4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  reset: '<path d="M5 12a7 7 0 1 0 2.2-5.1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6.5 3v4.5H11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  hint: '<path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" fill="#ffd166" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 19h5M10.5 21.5h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};

/** The home tile: a small field with a track through a gate to the barn, the tractor on it. */
export function tileSvg() {
  const field = { size: 3, start: 6, barn: 2, gates: [4], things: { 0: 'boom', 8: 'steen' } };
  const inner = fieldSvg(field, [6, 7, 4, 1, 2]).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/><g transform="translate(6 6) scale(0.9)">${inner}<rect x="0" y="0" width="120" height="120" rx="8" fill="none" ${L}/></g></svg>`;
}

/** The how-to card: a finger lays a track from the tractor through a gate to the barn. */
export function howSvg() {
  const field = { size: 4, start: 12, barn: 3, gates: [9], things: { 5: 'vijver', 14: 'boom' } };
  const inner = fieldSvg(field, [12, 13, 9, 10, 6, 7]).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect x="2" y="2" width="216" height="96" rx="14" fill="#e9f7df"/><g transform="translate(70 10) scale(0.5)">${inner}<rect x="0" y="0" width="160" height="160" rx="8" fill="none" ${L}/></g></svg>`;
}

/** Every drawing this game makes, for the tests. */
export function allArt(fields) {
  const out = [tileSvg(), howSvg(), ...Object.values(ICON).map((i) => `<svg viewBox="0 0 24 24">${i}</svg>`)];
  for (const f of fields) out.push(fieldSvg(f, [f.start]), fieldSvg(f, f.route, { left: true }), fieldSvg(f, [f.start], { glow: f.route[1] }));
  return out;
}
