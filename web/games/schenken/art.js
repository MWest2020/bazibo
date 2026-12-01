// Limonade's drawings, all ours, in code (no ids, url(#), styles or text in any drawing): lemonade
// glasses with their layers, a straw and a lemon slice on a finished glass, and the home tile. Every
// colour has its own sign on each layer too (circle, square, triangle, diamond, star, heart, drop,
// leaf), so colour-blind children can tell them apart (tested: the colours differ and every sign is
// different).

/** The lemonades: a colour and its sign, in the order the levels use them. */
export const FLAVOURS = Object.freeze([
  Object.freeze({ id: 'aardbei', colour: '#e5484d', sign: 'circle' }),
  Object.freeze({ id: 'sinaas', colour: '#f08a2c', sign: 'square' }),
  Object.freeze({ id: 'citroen', colour: '#f5c400', sign: 'triangle' }),
  Object.freeze({ id: 'appel', colour: '#3fb35f', sign: 'diamond' }),
  Object.freeze({ id: 'bes', colour: '#3a78c9', sign: 'star' }),
  Object.freeze({ id: 'druif', colour: '#8e5bd0', sign: 'heart' }),
  Object.freeze({ id: 'framboos', colour: '#f07fb0', sign: 'drop' }),
  Object.freeze({ id: 'munt', colour: '#2fb5b0', sign: 'leaf' }),
]);

const SIGNS = {
  circle: (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 0.8}"/>`,
  square: (x, y, r) => `<rect x="${x - r * 0.75}" y="${y - r * 0.75}" width="${r * 1.5}" height="${r * 1.5}" rx="1"/>`,
  triangle: (x, y, r) => `<path d="M${x} ${y - r}L${x + r} ${y + r * 0.8}H${x - r}Z"/>`,
  diamond: (x, y, r) => `<path d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z"/>`,
  star: (x, y, r) => {
    let d = '';
    for (let k = 0; k < 10; k++) {
      const a = (Math.PI / 5) * k - Math.PI / 2;
      const rr = k % 2 ? r * 0.45 : r;
      d += `${k ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
    }
    return `<path d="${d}Z"/>`;
  },
  heart: (x, y, r) => `<path d="M${x} ${y + r * 0.9}C${x - r * 1.4} ${y - r * 0.1} ${x - r * 0.6} ${y - r * 1.2} ${x} ${y - r * 0.35}C${x + r * 0.6} ${y - r * 1.2} ${x + r * 1.4} ${y - r * 0.1} ${x} ${y + r * 0.9}Z"/>`,
  drop: (x, y, r) => `<path d="M${x} ${y - r}C${x + r * 0.9} ${y} ${x + r * 0.8} ${y + r} ${x} ${y + r}C${x - r * 0.8} ${y + r} ${x - r * 0.9} ${y} ${x} ${y - r}Z"/>`,
  leaf: (x, y, r) => `<path d="M${x - r} ${y + r * 0.6}C${x - r} ${y - r * 0.6} ${x} ${y - r} ${x + r} ${y - r}C${x + r} ${y} ${x} ${y + r * 0.8} ${x - r} ${y + r * 0.6}Z"/>`,
};
export const SIGN_IDS = Object.freeze(Object.keys(SIGNS));

/** A sign on its own (viewBox 0 0 24 24), for the tests and the how-to card. */
export function signSvg(c) {
  const f = FLAVOURS[c];
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="${f.colour}"/><g fill="#fff" stroke="#28245c" stroke-width="1.2">${SIGNS[f.sign](12, 12, 6)}</g></svg>`;
}

const W = 60;
const TOP = 22;
const BOTTOM = 134;

/**
 * A glass (viewBox 0 0 60 150) with its layers, bottom first. `done` adds a straw and a lemon slice.
 */
export function glassSvg(layers, cap, { done = false } = {}) {
  const h = (BOTTOM - TOP - 4) / cap;
  let s = '';
  layers.forEach((c, k) => {
    const f = FLAVOURS[c];
    const y1 = BOTTOM - 2 - k * h;
    const y0 = y1 - h;
    const r = Math.min(8, h * 0.3);
    const bottom = k === 0 ? `M9 ${y0}H51V${y1 - 8}Q51 ${y1} 43 ${y1}H17Q9 ${y1} 9 ${y1 - 8}Z` : `M9 ${y0}H51V${y1}H9Z`;
    s += `<path d="${bottom}" fill="${f.colour}"/><g fill="#fff" stroke="#28245c" stroke-width="1.4" opacity="0.92">${SIGNS[f.sign](30, (y0 + y1) / 2, r)}</g>`;
    if (k > 0 && layers[k - 1] !== c) s += `<path d="M9 ${y1}H51" stroke="#fff" stroke-width="1" opacity="0.6"/>`;
  });
  const extra = done
    ? `<path d="M40 30L50 2" stroke="#f07fb0" stroke-width="5" stroke-linecap="round"/><path d="M40 30L50 2" stroke="#fff" stroke-width="5" stroke-dasharray="4 5" stroke-linecap="round"/><circle cx="14" cy="${TOP + 2}" r="11" fill="#f5e36a" stroke="#b8a21a" stroke-width="2"/><circle cx="14" cy="${TOP + 2}" r="7" fill="#fbf2a8"/><path d="M14 ${TOP - 5}V${TOP + 9}M7 ${TOP + 2}H21M9 ${TOP - 3}l10 10M19 ${TOP - 3}L9 ${TOP + 7}" stroke="#e0c83a" stroke-width="1.4"/>`
    : '';
  return `<svg class="sk-glass-svg" viewBox="0 0 ${W} 150" aria-hidden="true"><path d="M6 ${TOP}H54V${BOTTOM - 6}Q54 ${BOTTOM + 2} 46 ${BOTTOM + 2}H14Q6 ${BOTTOM + 2} 6 ${BOTTOM - 6}Z" fill="#f2fafc" stroke="#9ab8c4" stroke-width="3"/>${s}<path d="M13 ${TOP + 8}V${BOTTOM - 10}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.7"/><path d="M6 ${TOP}H54V${BOTTOM - 6}Q54 ${BOTTOM + 2} 46 ${BOTTOM + 2}H14Q6 ${BOTTOM + 2} 6 ${BOTTOM - 6}Z" fill="none" stroke="#9ab8c4" stroke-width="3"/><path d="M4 ${TOP}H56" stroke="#9ab8c4" stroke-width="4" stroke-linecap="round"/>${extra}</svg>`;
}

/** The home tile: three glasses, one finished with a straw and a lemon. */
export function tileSvg() {
  const g = (x, layers, done) => `<g transform="translate(${x} 6) scale(0.62)">${glassSvg(layers, 3, { done }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  return `<svg class="sk-tile-svg" viewBox="0 0 120 104" aria-hidden="true">${g(4, [0, 2, 0], false)}${g(42, [1, 1, 1], true)}${g(80, [2, 0], false)}</svg>`;
}

/** The how-to picture: a pour from one glass onto the same colour. */
export function howSvg() {
  const g = (x, layers, done) => `<g transform="translate(${x} 8) scale(0.6)">${glassSvg(layers, 3, { done }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  return `<svg viewBox="0 0 150 104" aria-hidden="true">${g(10, [1, 0], false)}<path d="M52 30q20-24 40 0" fill="none" stroke="#28245c" stroke-width="3" stroke-linecap="round"/><path d="M86 22l7 9-11 2" fill="none" stroke="#28245c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${g(100, [0, 0], false)}</svg>`;
}
