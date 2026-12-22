// Shared drawings of the December 2026 mockups, all drawn here in SVG (no images, no brands).
// <i data-k="name" data-a="arg"></i> is replaced by K[name](arg).
const INK = '#28245c';
const L = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const K = {};
const LOOK = { blokje: ['#ff8a5b', '#c4532a', '#ff6f91'], bol: ['#56b6e8', '#2a7bb0', '#ff8fb1'], punt: ['#a58cf0', '#6a4fc4', '#ff8fb1'] };
K.face = (cx, cy, cheek, s = 1) => `<circle cx="${cx - 11 * s}" cy="${cy}" r="${5 * s}" fill="${INK}"/><circle cx="${cx + 11 * s}" cy="${cy}" r="${5 * s}" fill="${INK}"/>
<circle cx="${cx - 12.5 * s}" cy="${cy - 2 * s}" r="${1.8 * s}" fill="#fff"/><circle cx="${cx + 9.5 * s}" cy="${cy - 2 * s}" r="${1.8 * s}" fill="#fff"/>
<circle cx="${cx - 19 * s}" cy="${cy + 9 * s}" r="${4.5 * s}" fill="${cheek}" opacity="0.7"/><circle cx="${cx + 19 * s}" cy="${cy + 9 * s}" r="${4.5 * s}" fill="${cheek}" opacity="0.7"/>
<path d="M${cx - 9 * s} ${cy + 9 * s}Q${cx} ${cy + 18 * s} ${cx + 9 * s} ${cy + 9 * s}" fill="none" stroke="${INK}" stroke-width="${3.5 * s}" stroke-linecap="round"/>`;
// the friends as in web/games/disco/art.js (viewBox 0 0 100 140), inner markup only
K.friendG = (id) => {
  const [body, edge, cheek] = LOOK[id];
  const b = { blokje: [56, 15, 94, 50, 58, 1], bol: [58, 14, 92, 50, 60, 1], punt: [66, 16, 96, 50, 70, 0.85] }[id];
  const arm = (sd) => { const x = sd < 0 ? 20 : 80; return `<path d="M${x} ${b[0]}L${x + sd * 16} ${b[0] + 18}" stroke="${edge}" stroke-width="7" stroke-linecap="round"/><circle cx="${x + sd * 17}" cy="${b[0] + 20}" r="6" fill="${body}" stroke="${edge}" stroke-width="3"/>`; };
  const leg = (sd) => `<path d="M${50 + sd * b[1]} ${b[2]}L${50 + sd * (b[1] + 2)} 128" stroke="${edge}" stroke-width="7" stroke-linecap="round"/><ellipse cx="${50 + sd * (b[1] + 6)}" cy="131" rx="10" ry="5.5" fill="${INK}"/>`;
  const shape = id === 'bol' ? `<circle cx="50" cy="62" r="34" fill="${body}" stroke="${edge}" stroke-width="4"/><path d="M28 46Q36 34 50 32" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.6"/>`
    : id === 'punt' ? `<path d="M50 20L86 96H14Z" fill="${body}" stroke="${edge}" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="20" r="6" fill="#ffd166" stroke="${edge}" stroke-width="3"/>`
    : `<rect x="17" y="28" width="66" height="66" rx="12" fill="${body}" stroke="${edge}" stroke-width="4"/><path d="M17 40Q17 28 29 28H71" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.55"/>`;
  return `${leg(-1)}${leg(1)}${arm(-1)}${arm(1)}${shape}${K.face(b[3], b[4], cheek, b[5])}`;
};
K.friend = (id) => `<svg viewBox="0 6 100 134" width="100%" height="100%">${K.friendG(id)}</svg>`;
// Picturedoku's fruit (web/games/picturedoku/art.js), viewBox 48
const FL = `stroke="#3b2a22" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const SH = 'fill="#fff" opacity="0.55"';
const FRUIT = {
  apple: `<path d="M29 13.5c2-3.5 1.5-6.5 0-8.5" fill="none" stroke="#7a4a26" stroke-width="2.6" stroke-linecap="round"/><path d="M29.5 11c2.5-4.5 8-6 11.5-4-1.8 4.6-7.4 6.4-11.5 4z" fill="#4cc38a" ${FL}/><path d="M24 15.5c-3.5-3-9.5-4-13.6.2-5.2 5.4-4.3 15.6 1 21.6 3 3.4 6.6 5.7 9.2 4.5 1.2-.6 2.2-1 3.4-1s2.2.4 3.4 1c2.6 1.2 6.2-1.1 9.2-4.5 5.3-6 6.2-16.2 1-21.6-4.1-4.2-10.1-3.2-13.6-.2z" fill="#e5484d" ${FL}/><ellipse cx="15.5" cy="23" rx="3" ry="5" transform="rotate(20 15.5 23)" ${SH}/>`,
  banana: `<path d="M9.5 8.5c-3 .4-4 3-3.4 5.8 3 14.6 14.6 25 31 23.4 3-.3 4.6-3 2.8-5.2-12.6.6-20.4-7.6-23.4-19.2-1-3.4-3.6-5.2-7-4.8z" fill="#ffd23f" ${FL}/><path d="M12 15.5c3.4 10.4 10.4 17 21 18.2" fill="none" stroke="#e0a800" stroke-width="2" stroke-linecap="round"/><path d="M8 10.2 6 6.5" stroke="#7a4a26" stroke-width="3" stroke-linecap="round"/><circle cx="38.6" cy="34.5" r="1.8" fill="#7a4a26"/>`,
  grapes: `<path d="M24 11V5.5" stroke="#7a4a26" stroke-width="2.6" stroke-linecap="round"/><path d="M24.5 8.5c3-3.6 8.4-4.2 11.4-1.6-2.4 4-8 5-11.4 1.6z" fill="#4cc38a" ${FL}/>` +
    [[15.5, 16], [24, 16], [32.5, 16], [19.8, 24], [28.2, 24], [24, 32], [24, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.6" fill="#8e5bd6" ${FL}/><circle cx="${x - 1.8}" cy="${y - 1.9}" r="1.6" ${SH}/>`).join(''),
};
K.fruit = (n) => `<svg viewBox="0 0 48 48" width="100%" height="100%">${FRUIT[n]}</svg>`;
K.back = () => `<svg viewBox="0 0 30 30"><path d="M19 5 9 15l10 10" fill="none" stroke="#4f43c4" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
K.next = (c = '#fff') => `<svg viewBox="0 0 30 30"><path d="M11 5l10 10-10 10" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
K.prev = () => K.back();
K.lock = (c = '#635e8e') => `<svg viewBox="0 0 20 20"><path d="M6 9V6.5a4 4 0 0 1 8 0V9" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><rect x="3.5" y="9" width="13" height="9" rx="2.6" fill="${c}"/></svg>`;
K.pause = () => `<svg viewBox="0 0 30 30"><rect x="7" y="6" width="6" height="18" rx="3" fill="#4f43c4"/><rect x="17" y="6" width="6" height="18" rx="3" fill="#4f43c4"/></svg>`;
K.sound = (c = '#4f43c4') => `<svg viewBox="0 0 30 30"><path d="M5 12h4l6-5v16l-6-5H5z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><path d="M19 11q3 4 0 8" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/><path d="M22.5 8q5.5 7 0 14" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/></svg>`;
K.dice = (c = '#b97f0a') => `<svg viewBox="0 0 40 40"><rect x="5" y="5" width="30" height="30" rx="8" fill="#fff" stroke="${c}" stroke-width="3"/>${[[13, 13], [27, 13], [20, 20], [13, 27], [27, 27]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.8" fill="${c}"/>`).join('')}</svg>`;
// a pointing hand for "tap here" hints (our own simple mitten-with-finger)
K.tap = () => `<svg viewBox="0 0 40 48"><path d="M15 26V8a4 4 0 0 1 8 0v12l8.5 2.2c2.6.7 4.2 3 3.8 5.700L33.500 38c-.6 4-3.600 6.500-7.500 6.500h-6c-3 0-5.200-1.200-7-3.600L6.500 31.500c-1.300-1.900-.6-4.300 1.400-5.200 1.700-.8 3.500-.200 4.700 1.200z" fill="#fff" ${L}/></svg>`;
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-k]').forEach((el) => { el.innerHTML = K[el.dataset.k](el.dataset.a); });
});

// ---------- Glijhockey: our own table (paper colours, ink outline; no neon, no brand look) ----------
// The players: A = teal with round marks, B = orange with square marks; the computer (Bol) = blue with round marks.
const PL = { a: ['#2a8f88', '#1d6b66', '#d3ece8', '#bfe3de'], b: ['#e8794f', '#9d4524', '#fbe3d6', '#f6d2bf'], c: ['#56b6e8', '#2a7bb0', '#e0effb', '#cbe3f6'] };
K.PL = PL;
/** The table in a W x H box. `vert`: goals at top and bottom (else left and right). p1 = first half (left/top). */
K.rink = (W, H, { vert = false, p1 = 'a', p2 = 'b', shelf = 62, rim = 26, goal = 0.36, holes = true } = {}) => {
  // drawn landscape in (L x S), turned for a portrait table
  const Lg = vert ? H - 10 : W, S = vert ? W : H - 10;
  const x0 = shelf, x1 = Lg - shelf, y0 = rim, y1 = S - rim, mid = Lg / 2, cy = S / 2, gh = S * goal;
  const id = 'rk' + Math.round(W) + (vert ? 'v' : 'h');
  let s = `<defs><pattern id="${id}" width="34" height="34" patternUnits="userSpaceOnUse"><circle cx="17" cy="17" r="1.8" fill="#28245c" opacity=".1"/></pattern>
  <clipPath id="${id}c"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="30"/></clipPath></defs>`;
  s += `<rect x="2" y="10" width="${W - 4}" height="${H - 12}" rx="48" fill="#c8c2f0"/><g ${vert ? `transform="matrix(0 1 1 0 0 0)"` : ''}>`;
  // the frame with its pressed edge
  s += `<rect x="2" y="2" width="${Lg - 4}" height="${S - 4}" rx="48" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
  // the two shelves in each player's colour
  s += `<path d="M${x0 + 20} 4H50A46 46 0 0 0 4 50V${S - 50}A46 46 0 0 0 50 ${S - 4}H${x0 + 20}z" fill="${PL[p1][2]}"/><path d="M${x1 - 20} 4H${Lg - 50}A46 46 0 0 1 ${Lg - 4} 50V${S - 50}A46 46 0 0 1 ${Lg - 50} ${S - 4}H${x1 - 20}z" fill="${PL[p2][2]}"/>`;
  s += `<rect x="2" y="2" width="${Lg - 4}" height="${S - 4}" rx="48" fill="none" stroke="${INK}" stroke-width="3"/>`;
  // the field
  s += `<g clip-path="url(#${id}c)"><rect x="${x0}" y="${y0}" width="${mid - x0}" height="${y1 - y0}" fill="${PL[p1][2]}"/><rect x="${mid}" y="${y0}" width="${x1 - mid}" height="${y1 - y0}" fill="${PL[p2][2]}"/>`;
  if (holes) s += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${id})"/>`;
  s += `<circle cx="${x0}" cy="${cy}" r="${gh * 0.62}" fill="${PL[p1][3]}" stroke="${PL[p1][0]}" stroke-width="4"/><circle cx="${x1}" cy="${cy}" r="${gh * 0.62}" fill="${PL[p2][3]}" stroke="${PL[p2][0]}" stroke-width="4"/>`;
  s += `<path d="M${mid} ${y0}V${y1}" stroke="${INK}" stroke-width="4" stroke-dasharray="2 14" stroke-linecap="round" opacity=".55"/><circle cx="${mid}" cy="${cy}" r="${S * 0.13}" fill="#fff" fill-opacity=".55" stroke="${INK}" stroke-width="4" stroke-opacity=".55"/><circle cx="${mid}" cy="${cy}" r="7" fill="${INK}" opacity=".55"/></g>`;
  s += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="30" fill="none" stroke="${INK}" stroke-width="3"/>`;
  // the goals: a dark slot in each short side
  const slot = (x, c) => `<rect x="${x - 13}" y="${cy - gh / 2}" width="26" height="${gh}" rx="13" fill="${INK}"/><rect x="${x - 7}" y="${cy - gh / 2 + 6}" width="14" height="${gh - 12}" rx="7" fill="#4a4590"/><path d="M${x - 13} ${cy - gh / 2 + 13}a13 13 0 0 1 26 0" fill="none" stroke="${c}" stroke-width="0"/>`;
  s += slot(x0 - 2, PL[p1][0]) + slot(x1 + 2, PL[p2][0]);
  return s + '</g>';
};
/** A pusher at (x, y), radius r. kind 'a' (round knob), 'b' (square knob), 'bol' (the friend's face). */
K.pusher = (x, y, r, kind) => {
  const p = kind === 'bol' ? PL.c : PL[kind];
  let s = `<ellipse cx="${x}" cy="${y + r * 0.16}" rx="${r}" ry="${r}" fill="${p[1]}" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r}" fill="${p[0]}" stroke="${INK}" stroke-width="3"/>`;
  s += `<path d="M${x - r * 0.72} ${y - r * 0.3}A${r * 0.8} ${r * 0.8} 0 0 1 ${x - r * 0.1} ${y - r * 0.78}" fill="none" stroke="#fff" stroke-width="${r * 0.09}" stroke-linecap="round" opacity=".55"/>`;
  if (kind === 'bol') return s + `<g transform="translate(${x} ${y - r * 0.08}) scale(${r / 34})">${K.face(0, 0, '#ff8fb1', 1)}</g>`;
  const k = r * 0.46;
  s += kind === 'b'
    ? `<rect x="${x - k}" y="${y - k + r * 0.07}" width="${k * 2}" height="${k * 2}" rx="${k * 0.38}" fill="${p[1]}"/><rect x="${x - k}" y="${y - k}" width="${k * 2}" height="${k * 2}" rx="${k * 0.38}" fill="#ffd9c7" stroke="${INK}" stroke-width="3"/>`
    : `<circle cx="${x}" cy="${y + r * 0.07}" r="${k}" fill="${p[1]}"/><circle cx="${x}" cy="${y}" r="${k}" fill="#c9ece7" stroke="${INK}" stroke-width="3"/>`;
  return s;
};
K.puck = (x, y, r) => `<ellipse cx="${x}" cy="${y + r * 0.2}" rx="${r}" ry="${r}" fill="#c98a00" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffc531" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="none" stroke="#c98a00" stroke-width="3"/>`;
/** Score marks from (x, y), step (dx, dy): n of `of` filled. Round for 'a' and 'c', square for 'b'; a filled one also has a white heart dot. */
K.marks = (x, y, dx, dy, n, of, kind, r = 13) => {
  const p = PL[kind]; let s = '';
  for (let i = 0; i < of; i++) {
    const cx = x + dx * i, cy = y + dy * i, on = i < n;
    const shape = kind === 'b' ? `<rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" rx="${r * 0.4}"` : `<circle cx="${cx}" cy="${cy}" r="${r}"`;
    s += `${shape} fill="${on ? p[0] : '#fff'}" stroke="${on ? INK : p[1]}" stroke-width="${on ? 3 : 2.6}" ${on ? '' : 'stroke-dasharray="4 4"'}/>`;
    if (on) s += `<circle cx="${cx}" cy="${cy}" r="${r * 0.3}" fill="#fff"/>`;
  }
  return s;
};

// ---------- Rusttafel: the four calm scenes, each drawn for a 1180 x 820 screen (p = an id prefix) ----------
const rnd = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

/** ZANDTAFEL. A grey height map (dark = deep) is lit from the top left into light and shadow edges, with fine grain,
 *  and multiplied over the sand's colours (the second colour lies under the deep trail). */
K.sand = (p = 's') => {
  const deep = 'M130 640C250 470 400 700 560 560S760 330 930 400';
  const rake = 'M90 170C300 80 470 250 690 160S960 110 1040 180';
  const hand = (x, y, rot, sc = 1, f = '#5c5c5c') => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})" fill="${f}"><ellipse cx="0" cy="8" rx="34" ry="36"/>
  <rect x="-33" y="-74" width="16" height="62" rx="8" transform="rotate(-14 -25 -20)"/><rect x="-14" y="-88" width="17" height="74" rx="8.5" transform="rotate(-4 -6 -20)"/><rect x="6" y="-86" width="17" height="72" rx="8.5" transform="rotate(6 14 -20)"/><rect x="25" y="-72" width="15" height="58" rx="7.5" transform="rotate(17 32 -20)"/>
  <rect x="-66" y="-10" width="46" height="19" rx="9.5" transform="rotate(32 -40 0)"/></g>`;
  let rk = '';
  for (const o of [-34, -17, 0, 17, 34]) rk += `<path d="${rake}" transform="translate(0 ${o})" stroke="#5e5e5e" stroke-width="9"/>`;
  for (const o of [-42.500, -25.500, -8.500, 8.500, 25.500, 42.500]) rk += `<path d="${rake}" transform="translate(0 ${o})" stroke="#9c9c9c" stroke-width="7"/>`;
  let wave = '';
  for (let i = 0; i < 5; i++) wave += `<path d="M40 ${704 + i * 22}q45 -16 90 0t90 0 90 0 90 0" stroke="${i % 2 ? '#5c5c5c' : '#a4a4a4'}" stroke-width="12"/>`;
  const r = rnd(7); let grains = '';
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 78 + r() * 46; grains += `<circle cx="${(800 + Math.cos(a) * d).toFixed(1)}" cy="${(640 + Math.sin(a) * d * 0.9).toFixed(1)}" r="${(2 + r() * 2.5).toFixed(1)}" fill="#b4b4b4"/>`; }
  return `<defs>
  <filter id="${p}lit" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceGraphic" stdDeviation="2.6" result="b"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="4" result="n"/>
    <feColorMatrix in="n" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="ng"/>
    <feComposite in="b" in2="ng" operator="arithmetic" k1="0" k2="1" k3="0.085" k4="-0.0425" result="h"/>
    <feColorMatrix in="h" type="luminanceToAlpha" result="ha"/>
    <feDiffuseLighting in="ha" surfaceScale="13" diffuseConstant="1.3" lighting-color="#ffffff"><feDistantLight azimuth="225" elevation="46"/></feDiffuseLighting>
  </filter>
  <filter id="${p}soft"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="${p}soft2"><feGaussianBlur stdDeviation="2.5"/></filter>
  <filter id="${p}mot" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="2" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 0.86  0 0 0 0 0.56  0 0 0 0 0.26  0.9 0 0 0 -0.3"/></filter>
  <radialGradient id="${p}hc" cx=".4" cy=".38" r=".62"><stop offset="0" stop-color="#fff0cc"/><stop offset=".6" stop-color="#fbd898"/><stop offset="1" stop-color="#e9bd78"/></radialGradient>
  <radialGradient id="${p}heap"><stop offset="0" stop-color="#d8d8d8"/><stop offset=".7" stop-color="#b0b0b0"/><stop offset="1" stop-color="#808080"/></radialGradient>
  </defs>
  <!-- colours -->
  <rect width="1180" height="820" fill="#fad597"/>
  <rect width="1180" height="820" filter="url(#${p}mot)" opacity=".4"/>
  <path d="${deep}" fill="none" stroke="#3fb4b6" stroke-width="40" stroke-linecap="round" filter="url(#${p}soft2)"/>
  <ellipse cx="822" cy="664" rx="84" ry="76" fill="#a8742f" opacity=".5" filter="url(#${p}soft)"/><circle cx="800" cy="640" r="80" fill="url(#${p}hc)" filter="url(#${p}soft2)"/>
  <g filter="url(#${p}soft)" opacity=".4">${hand(250, 400, -18, 1, '#b98744')}${hand(398, 372, 12, 0.96, '#b98744')}</g>
  <g filter="url(#${p}soft)" fill="none" stroke-linecap="round" opacity=".3">${[0, 2, 4].map((i) => `<path d="M40 ${704 + i * 22}q45 -16 90 0t90 0 90 0 90 0" stroke="#fff3d6" stroke-width="13"/>`).join('')}</g>
  <!-- light and shadow from the height map -->
  <g style="mix-blend-mode:multiply"><g filter="url(#${p}lit)">
    <rect width="1180" height="820" fill="#808080"/>
    <g fill="none" stroke-linecap="round">${rk}
      <g filter="url(#${p}soft2)">${wave}</g>
      <path d="${deep}" stroke="#a2a2a2" stroke-width="92" filter="url(#${p}soft2)"/><path d="${deep}" stroke="#3a3a3a" stroke-width="56" filter="url(#${p}soft2)"/>
    </g>
    <circle cx="800" cy="640" r="86" fill="url(#${p}heap)"/>${grains}
    <g filter="url(#${p}soft2)">${hand(250, 400, -18)}${hand(398, 372, 12, 0.96)}</g>
  </g></g>`;
};

/** VIJVER, seen from above. */
K.pond = (p = 'p') => {
  const DK = '#0c4f5c';
  const rings = (x, y, n, r0, step) => { let s = ''; for (let i = 0; i < n; i++) { const rr = r0 + step * i, o = (0.95 - i * (0.8 / n)).toFixed(2); s += `<circle cx="${x + 3}" cy="${y + 4}" r="${rr}" fill="none" stroke="${DK}" stroke-width="${Math.max(3, 8 - i)}" opacity="${(o * 0.45).toFixed(2)}"/><circle cx="${x}" cy="${y}" r="${rr}" fill="none" stroke="#d6f6f2" stroke-width="${Math.max(2.500, 7 - i)}" opacity="${o}"/>`; } return s + `<circle cx="${x}" cy="${y}" r="15" fill="#fff" opacity=".85"/><circle cx="${x}" cy="${y}" r="24" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`; };
  const pad = (x, y, r, rot, flower) => `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse cx="6" cy="9" rx="${r}" ry="${r}" fill="${DK}" opacity=".35"/><path d="M0 0L${r} ${-r * 0.22}A${r} ${r} 0 1 0 ${r} ${r * 0.22}Z" fill="#62b96b" stroke="${DK}" stroke-width="3" stroke-linejoin="round"/>
  <g stroke="#8ed68e" stroke-width="3" stroke-linecap="round">${[60, 120, 180, 240, 300].map((a) => `<path d="M0 0L${(Math.cos(a * Math.PI / 180) * r * 0.78).toFixed(1)} ${(Math.sin(a * Math.PI / 180) * r * 0.78).toFixed(1)}"/>`).join('')}</g>
  ${flower ? `<g transform="translate(${-r * 0.3} ${-r * 0.1})">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="0" cy="-15" rx="7.500" ry="14" fill="${a % 90 ? '#ffd3e2' : '#fff'}" stroke="${DK}" stroke-width="2.200" transform="rotate(${a})"/>`).join('')}<circle r="8" fill="#ffd23f" stroke="${DK}" stroke-width="2.200"/></g>` : ''}</g>`;
  // a round fish from above, its nose towards +x
  const fish = (x, y, rot, c, c2, sc = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})"><ellipse cx="4" cy="12" rx="34" ry="22" fill="${DK}" opacity=".3"/>
  <path d="M-26 0C-44 -6 -58 -22 -62 -14S-52 0 -62 14S-44 6 -26 0z" fill="${c2}" stroke="${DK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M2 -20q-14 -16 -24 -8q6 6 10 12zM2 20q-14 16 -24 8q6 -6 10 -12z" fill="${c2}" stroke="${DK}" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="0" cy="0" rx="34" ry="23" fill="${c}" stroke="${DK}" stroke-width="3"/><path d="M-22 0q14 -9 30 0q-16 9 -30 0z" fill="${c2}" opacity=".8"/>
  <circle cx="20" cy="-11" r="4.200" fill="#28245c"/><circle cx="20" cy="11" r="4.200" fill="#28245c"/><circle cx="21" cy="-12" r="1.400" fill="#fff"/><circle cx="21" cy="10" r="1.400" fill="#fff"/></g>`;
  const note = (x, y, sc = 1) => `<g transform="translate(${x} ${y}) scale(${sc})" opacity=".85"><ellipse cx="0" cy="0" rx="9" ry="7" fill="#eafcf9" transform="rotate(-20)"/><path d="M8 -2V-34l16 6" fill="none" stroke="#eafcf9" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const stone = (x, y, rx, ry, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${DK}" stroke-width="3"/><path d="M${x - rx * 0.5} ${y - ry * 0.4}q${rx * 0.3} ${-ry * 0.4} ${rx * 0.7} ${-ry * 0.3}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>`;
  return `<defs><filter id="${p}b"><feGaussianBlur stdDeviation="46"/></filter><filter id="${p}w" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="5"/><feColorMatrix type="matrix" values="0 0 0 0 0.75  0 0 0 0 0.96  0 0 0 0 0.94  1.4 0 0 0 -0.62"/></filter></defs>
  <rect width="1180" height="820" fill="#1b8a90"/>
  <g filter="url(#${p}b)"><ellipse cx="560" cy="430" rx="360" ry="230" fill="#12717c"/><ellipse cx="900" cy="250" rx="200" ry="130" fill="#157985"/><ellipse cx="200" cy="640" rx="200" ry="120" fill="#23999b"/><ellipse cx="1040" cy="700" rx="160" ry="120" fill="#23999b"/></g>
  <rect width="1180" height="820" filter="url(#${p}w)" opacity=".28"/>
  <!-- the bank, top left and bottom right -->
  <path d="M0 0H330C300 60 220 70 170 110S60 200 0 210z" fill="#8fce6f" stroke="${DK}" stroke-width="3.500"/><path d="M1180 820H860c20-50 90-56 140-96s110-104 180-110z" fill="#8fce6f" stroke="${DK}" stroke-width="3.500"/>
  ${stone(250, 62, 44, 30, '#d9d3c4')}${stone(150, 132, 36, 26, '#c5bfb2')}${stone(66, 196, 40, 28, '#e3ddd0')}${stone(960, 772, 46, 30, '#d9d3c4')}${stone(1068, 700, 38, 28, '#c5bfb2')}${stone(1140, 636, 34, 26, '#e3ddd0')}
  <g stroke="#3f8f4a" stroke-width="5" stroke-linecap="round"><path d="M40 60l10 -22M58 66l4 -26M76 62l-4 -22M1100 780l10 -22M1118 786l4 -26M1136 782l-4 -22"/></g>
  <!-- ripples from three touches -->
  ${rings(430, 350, 6, 46, 40)}${rings(820, 540, 4, 40, 36)}${rings(985, 215, 2, 36, 30)}
  ${note(520, 250)}${note(905, 468, 0.85)}${note(1040, 150, 0.7)}
  <!-- lily pads -->
  ${pad(190, 420, 62, 200, true)}${pad(292, 506, 44, 320)}${pad(640, 140, 54, 100)}${pad(690, 700, 66, 40, true)}${pad(580, 720, 40, 250)}${pad(1090, 430, 48, 160)}
  <!-- fish drifting to the nearest touch -->
  ${fish(600, 510, -137, '#f59a62', '#ffd9b8')}${fish(250, 250, 29, '#ffd23f', '#fff1b8', 0.9)}${fish(1010, 600, -162, '#fff7ee', '#f59a62', 0.95)}${fish(720, 330, 62, '#f59a62', '#fff7ee', 0.8)}${fish(1100, 300, -143, '#ffd23f', '#fff1b8', 0.75)}`;
};

/** LICHTJES: a friendly night field; warm lights gather round a finger. */
K.lights = (p = 'l') => {
  const r = rnd(11);
  const light = (x, y, s = 1, o = 1) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(15 * s).toFixed(1)}" fill="#ffc861" opacity="${(0.3 * o).toFixed(2)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(6.5 * s).toFixed(1)}" fill="#fff2c2" opacity="${o}"/>`;
  let a = '';
  for (let i = 0; i < 26; i++) { const ang = i * 2.39996, d = 34 + Math.sqrt(i) * 24 + r() * 8; a += light(400 + Math.cos(ang) * d, 370 + Math.sin(ang) * d * 0.92, 0.8 + r() * 0.5); }
  let b = '';
  for (let i = 0; i < 7; i++) { const ang = i * 2.39996 + 1, d = 34 + Math.sqrt(i) * 22; b += light(850 + Math.cos(ang) * d, 520 + Math.sin(ang) * d, 0.8 + r() * 0.4); }
  // lights on their way to the second finger: along three bends, each with a fading tail
  const bez = (P, t) => { const u = 1 - t; return [u * u * P[0] + 2 * u * t * P[2] + t * t * P[4], u * u * P[1] + 2 * u * t * P[3] + t * t * P[5]]; };
  let st = '';
  for (const P of [[1130, 150, 1080, 420, 880, 500], [620, 770, 700, 560, 830, 540], [1140, 760, 1000, 720, 880, 550], [640, 160, 800, 300, 840, 490]]) {
    for (const t of [0.12, 0.38, 0.62, 0.82]) {
      for (let k = 3; k >= 1; k--) { const [x, y] = bez(P, t - k * 0.035); st += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${5 - k}" fill="#ffd98a" opacity="${0.5 - k * 0.12}"/>`; }
      const [x, y] = bez(P, t); st += light(x, y, 0.9);
    }
  }
  let free = '';
  for (const [x, y, s] of [[110, 150, 1], [180, 620, 0.8], [90, 420, 0.7], [700, 90, 0.9], [960, 90, 0.7], [560, 640, 0.8], [1080, 560, 0.7], [300, 700, 1], [760, 690, 0.6], [1010, 330, 0.8], [230, 90, 0.6]]) free += light(x, y, s, 0.85);
  let stars = '';
  for (let i = 0; i < 40; i++) stars += `<circle cx="${(r() * 1180).toFixed(0)}" cy="${(r() * 520).toFixed(0)}" r="${(1 + r() * 1.4).toFixed(1)}" fill="#c9cdf5" opacity="${(0.25 + r() * 0.4).toFixed(2)}"/>`;
  return `<defs><radialGradient id="${p}g"><stop offset="0" stop-color="#ffd98a" stop-opacity=".62"/><stop offset=".45" stop-color="#ffc861" stop-opacity=".26"/><stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient></defs>
  <rect width="1180" height="820" fill="#1e2258"/>${stars}
  <path d="M0 640q200 -90 420 -30t420 -40 340 10V820H0z" fill="#262b68"/><path d="M0 720q260 -70 560 -20t620 -40V820H0z" fill="#2d3378"/>
  <g fill="#232861"><path d="M70 640c-30 0 -40 -30 -22 -46c-10 -30 20 -52 44 -38c14 -22 50 -12 50 16c24 2 30 36 8 48c0 12 -12 20 -24 20z"/><rect x="92" y="630" width="12" height="40" rx="5"/><path d="M1050 606c-24 0 -34 -26 -18 -40c-8 -26 18 -44 38 -32c12 -18 42 -10 42 14c20 2 26 30 8 42c0 10 -10 16 -20 16z"/><rect x="1068" y="598" width="11" height="36" rx="5"/></g>
  <circle cx="400" cy="370" r="250" fill="url(#${p}g)"/><circle cx="850" cy="520" r="150" fill="url(#${p}g)"/>
  ${free}${st}${a}${b}
  <circle cx="400" cy="370" r="24" fill="#fff8e0" opacity=".9"/><circle cx="400" cy="370" r="34" fill="none" stroke="#fff8e0" stroke-width="3" opacity=".7"/>
  <circle cx="850" cy="520" r="20" fill="#fff8e0" opacity=".9"/><circle cx="850" cy="520" r="30" fill="none" stroke="#fff8e0" stroke-width="3" opacity=".7"/>`;
};

/** KLEURENWIND: broad soft ribbons that fade; where they cross the colours mix like paint (multiply). */
K.wind = (p = 'w') => {
  const rib = (id, d, c, w, x1, y1, x2, y2, o = 0.9) => `<linearGradient id="${p}${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff" stop-opacity=".55"/><stop offset=".8" stop-color="#fff" stop-opacity="1"/></linearGradient>
  <mask id="${p}m${id}" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1400" height="1100"><rect x="-100" y="-100" width="1400" height="1100" fill="url(#${p}${id})"/></mask>
  <g style="mix-blend-mode:multiply" mask="url(#${p}m${id})" opacity="${o}"><g filter="url(#${p}br)" fill="none" stroke-linecap="round" stroke-linejoin="round">
   <path d="${d}" stroke="${c}" stroke-width="${w}"/>
   <path d="${d}" stroke="#fff" stroke-width="${w * 0.1}" opacity=".22" transform="translate(0 ${-w * 0.24})"/><path d="${d}" stroke="#fff" stroke-width="${w * 0.06}" opacity=".2" transform="translate(0 ${w * 0.14})"/><path d="${d}" stroke="#fff" stroke-width="${w * 0.04}" opacity=".2" transform="translate(0 ${w * 0.32})"/>
  </g></g>`;
  return `<defs><filter id="${p}br" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1600" height="1250"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.03" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="20" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="5"/></filter></defs>
  <rect width="1180" height="820" fill="#fcf8f1"/>
  ${rib('a', 'M-40 250C200 120 380 420 620 330S940 120 1230 260', '#ffd84d', 150, 0, 0, 900, 0, 0.75)}
  ${rib('b', 'M130 800C240 560 420 520 560 380S700 180 930 110', '#3cc4dc', 140, 130, 800, 700, 200)}
  ${rib('c', 'M1200 620C980 760 820 560 640 600S360 760 200 560', '#f0609e', 140, 1200, 620, 500, 620)}
  ${rib('d', 'M560 -40C640 160 820 260 900 420S960 640 1060 700', '#ffd84d', 120, 560, -40, 900, 420)}
  <circle cx="1060" cy="700" r="24" fill="#fff" opacity=".9"/><circle cx="1060" cy="700" r="34" fill="none" stroke="#fff" stroke-width="3"/><circle cx="1060" cy="700" r="35.500" fill="none" stroke="#28245c" stroke-width="1.500" opacity=".35"/>
  <circle cx="930" cy="110" r="24" fill="#fff" opacity=".9"/><circle cx="930" cy="110" r="34" fill="none" stroke="#fff" stroke-width="3"/><circle cx="930" cy="110" r="35.500" fill="none" stroke="#28245c" stroke-width="1.500" opacity=".35"/>
  <circle cx="200" cy="560" r="24" fill="#fff" opacity=".9"/><circle cx="200" cy="560" r="34" fill="none" stroke="#fff" stroke-width="3"/><circle cx="200" cy="560" r="35.500" fill="none" stroke="#28245c" stroke-width="1.500" opacity=".35"/>`;
};
