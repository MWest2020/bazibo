// The farm's animals and things, all ours, in code (no ids, url(#), styles or text; tested), in Mijn tuintje's style
// (garden-art.js): seen from the side, facing right, flat fills with the #28245c outline at 2 units. Each drawing stands on
// its foot point (0, 0): the middle of its bottom edge, its feet on y = -1 so their outline reaches 0; FARM_FRAMES is its
// box [x0, y0, x1, y1] round that point, measured from the drawing with its outline. Speelplek's farm (release flag
// 'speelplek-boerderij') and the farm games draw them.
//
// The grown-ups and their young (Wie hoort bij wie? pairs them): koe and kalf, kip and kuiken, schaap and lam, varken and
// big, paard and veulen, eend (Mijn tuintje's, garden-art.js) and eendje. One house style for every animal (the art
// consistency pass after Mark's mail of 26 Dec 2026, "Niet helemaal zeker of ik de art consistent vind"):
// - one outline: 2 units, the same on every animal (thinner only for whiskers; a bird's legs are an ink line with colour in it);
// - one eye: `eye()`, ink with a white light up front, its radius about 0.13 of the head's smaller size (a young one's
//   0.15-0.19: a baby's bigger eye); no other kind of eye;
// - one cheek: `cheek()`, pink, about 0.9 of the eye, below and behind it; the ducks have none (Mijn tuintje's duck);
// - one light: `shine()`, a single soft stroke along the back of a coloured body, none on a white or cream one (as Mijn
//   tuintje's duck, rabbit and hedgehog); no mouths (as Mijn tuintje);
// - mother and young share their colours, the young's a touch lighter where the colour allows (the lamb's dark face,
//   the calf's black spots, the foal a lighter brown, the beaks and feet); the chick and the duckling yellow, as every
//   child knows them;
// - each young one has a baby's proportions (a bigger head and eye, a shorter body; the calf's and the foal's legs as long
//   as their mother's) and no horns, comb or long mane, so a child tells them apart by shape, not only by size or colour.

const INK = '#28245c';
const G = (inner, w = 2) => `<g stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
/** An eye: ink with a small light in it (r: its size). */
const eye = (x, y, r = 1.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" stroke="none"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.38}" fill="#ffffff" stroke="none"/>`;
const cheek = (x, y, r = 1.8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff8fb1" opacity="0.6" stroke="none"/>`;
const shine = (d) => `<path d="${d}" fill="none" stroke="#ffffff" opacity="0.55"/>`;
/** A leg standing on the ground from y0, w wide, with a hoof (or a foot) of colour `hoof` at the bottom. */
const leg = (x, y0, w, fill, hoof = null) => `<rect x="${x}" y="${y0}" width="${w}" height="${-1 - y0}" rx="${Math.min(2.5, w / 2)}" fill="${fill}"/>${hoof ? `<path d="M${x} -4.5h${w}v2.5q0 1-1 1h-${w - 2}q-1 0-1-1z" fill="${hoof}"/>` : ''}`;

export const FARM_FRAMES = Object.freeze({
  koe: [-36.1, -57.5, 38.7, 0],
  kalf: [-19, -47.7, 29.7, 0],
  schaap: [-27.4, -45.2, 30.6, 0],
  lam: [-15.9, -38.8, 23.5, 0],
  varken: [-30.8, -39, 33.5, 0],
  big: [-15.7, -28.6, 20, 0],
  kip: [-15.9, -36.6, 19, 0],
  kuiken: [-8.5, -20.4, 12, 0],
  paard: [-35.6, -70, 40.4, 0],
  veulen: [-18.4, -55.9, 28.7, 0],
  eendje: [-13.6, -18.5, 12, 0],
  ei: [-7, -17, 7, 0],
  hooi: [-23, -27, 23, 0],
  wortel: [-9, -36, 9, 0],
  kool: [-14, -26, 14, 0],
  pompoen: [-15, -24, 15, 0],
  graan: [-12, -34, 12, 0],
  appel: [-9, -21, 9, 0],
  gras: [-14, -22, 14, 0],
  hond: [-27.4, -41.1, 29, 0],
  kat: [-25.3, -40, 26.5, 0],
  koekje: [-11, -10, 11, 0],
  vis: [-12, -12, 12, 0],
  korrel: [-5, -9, 5, 0],
  bak: [-30, -22, 30, 0],
});

// ---------- the animals ----------

const koe = () =>
  G(`<path d="M-28,-38 C-34,-34 -35,-26 -32,-19" fill="none"/><path d="M-34,-21 C-36.5,-18 -34.5,-14.5 -31,-15.5 C-29,-17 -29.5,-20.5 -32,-21.5 Z" fill="#3d354b"/>
${leg(-24, -22, 7, '#e9e4ef', '#3d354b')}${leg(8, -22, 7, '#e9e4ef', '#3d354b')}${leg(-15, -22, 8, '#ffffff', '#3d354b')}${leg(17, -22, 8, '#ffffff', '#3d354b')}
<path d="M-29,-31 C-29,-41 -21,-44 -8,-44 L10,-44 C22,-44 26,-38 26,-30 C26,-21 21,-17 10,-17 L-18,-17 C-26,-17 -29,-23 -29,-31 Z" fill="#ffffff"/>
<path d="M-21,-42 C-14,-44.5 -5,-42.5 -5,-35.5 C-5,-29 -14,-27 -18.5,-31 C-22.5,-34.5 -25,-40 -21,-42 Z" fill="#3d354b" stroke="none"/><path d="M3,-31 C7.5,-34.5 14.5,-32.5 14.5,-27 C14.5,-21.5 7.5,-20.5 4.5,-22.5 C1.5,-24.5 0.5,-29 3,-31 Z" fill="#3d354b" stroke="none"/>
<path d="M-3,-17.5 C-3,-12 6,-12 6,-17.5 Z" fill="#ffb3c6"/>
<path d="M20.5,-49 L21.5,-56 L25,-50.5 Z M29.5,-50.5 L33.5,-56.5 L34.5,-49.5 Z" fill="#f1dca6"/>
<path d="M19,-46 C13.5,-49 10,-45 13,-42 C15,-40.5 18,-42 19,-43.5 Z" fill="#ffffff"/>
<path d="M18,-44 C18,-50 23,-53 28,-51.5 C34,-49.5 37,-44 36.5,-37 C36,-30.5 31,-27 25.5,-28 C20,-29 18,-36 18,-44 Z" fill="#ffffff"/>
<ellipse cx="31.5" cy="-31.5" rx="6.2" ry="4.6" fill="#ffb3c6"/><circle cx="29.5" cy="-31.5" r="0.9" fill="${INK}" stroke="none"/><circle cx="33.8" cy="-31.5" r="0.9" fill="${INK}" stroke="none"/>
${eye(26.8, -42.6, 2.4)}${cheek(23.4, -36.6, 2.2)}`);

const kalf = () =>
  G(`<path d="M-13,-27 C-17,-25 -17.5,-21 -16,-18" fill="none"/><path d="M-17.4,-19.6 C-18.8,-17.6 -17.4,-15.2 -15.2,-16 C-14,-17.2 -14.4,-19.2 -16,-20 Z" fill="#3d354b"/>
${leg(-11, -20, 5, '#e9e4ef', '#3d354b')}${leg(4, -20, 5, '#e9e4ef', '#3d354b')}${leg(-6, -20, 5.5, '#ffffff', '#3d354b')}${leg(8.5, -20, 5.5, '#ffffff', '#3d354b')}
<path d="M-15,-26 C-15,-32 -10,-33.5 -3,-33.5 L4,-33.5 C11,-33.5 13,-30 13,-26 C13,-21 10,-19 4,-19 L-9,-19 C-13,-19 -15,-22 -15,-26 Z" fill="#ffffff"/>
<path d="M-11,-32 C-7,-33.6 -2,-32.4 -2,-28.4 C-2,-24.8 -7,-24 -9.6,-26.4 C-11.6,-28.4 -13,-31 -11,-32 Z" fill="#3d354b" stroke="none"/>
<path d="M9,-39 C3.5,-42 0.5,-38 3.5,-35.4 C5.2,-34 8.4,-35.4 9,-37 Z" fill="#ffffff"/>
<path d="M7,-37 C7,-44 13,-47.5 19,-46.5 C25.5,-45.5 28.5,-40 28,-33.5 C27.5,-27.5 23,-24 17.5,-24.6 C11.5,-25.2 7,-30.5 7,-37 Z" fill="#ffffff"/>
<path d="M10,-44 C13.5,-47.5 20,-47.5 23,-44.6 C20,-42.6 13.5,-42.4 10,-44 Z" fill="#3d354b" stroke="none"/>
<ellipse cx="23.5" cy="-29" rx="5.2" ry="4" fill="#ffc8da"/><circle cx="22" cy="-29.1" r="0.8" fill="${INK}" stroke="none"/><circle cx="25.1" cy="-29.1" r="0.8" fill="${INK}" stroke="none"/>
${eye(18.4, -37.2, 3.2)}${cheek(13.8, -30.8, 2.7)}`);

const fleece = (cx, cy, rx, ry, n, r, fill) => {
  let d = '';
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    d += `<circle cx="${(cx + Math.cos(a) * rx).toFixed(1)}" cy="${(cy + Math.sin(a) * ry).toFixed(1)}" r="${r}" fill="${fill}"/>`;
  }
  return `${d}<ellipse cx="${cx}" cy="${cy}" rx="${rx + 0.5}" ry="${ry + 0.5}" fill="${fill}" stroke="none"/>`;
};

const schaap = () =>
  G(`${leg(-17, -15, 5.5, '#6b6080')}${leg(8, -15, 5.5, '#6b6080')}${leg(-11, -15, 6, '#7d7392')}${leg(14, -15, 6, '#7d7392')}
${fleece(-1, -26, 19, 10, 14, 6.4, '#fff6e0')}
<path d="M17.5,-33 C13,-33 10.5,-29 12.5,-26.6 C14,-25.4 16.5,-27 17.5,-28.5 Z" fill="#5e5474"/>
<path d="M16,-33 C16,-38.5 20.5,-41 24.5,-40 C28.5,-39 30,-35 29.5,-30.5 C29,-25.5 25.5,-22.5 21.5,-23 C17.5,-23.5 16,-28 16,-33 Z" fill="#5e5474"/>
<circle cx="18" cy="-39.5" r="3.6" fill="#fff6e0"/><circle cx="22" cy="-41" r="3.2" fill="#fff6e0"/>
${eye(24.2, -33, 1.8)}${cheek(20.8, -28.2, 1.6)}<ellipse cx="28.2" cy="-28.2" rx="1.5" ry="1.1" fill="#c9607f" stroke="none"/>`);

const lam = () =>
  G(`${leg(-8, -14, 4, '#7d7392')}${leg(5, -14, 4, '#7d7392')}${leg(-4, -14, 4.5, '#9488a8')}${leg(8.5, -14, 4.5, '#9488a8')}
${fleece(-0.5, -21, 10, 6.5, 10, 4.4, '#ffffff')}
<path d="M9,-27 C9,-32.5 13,-35 17,-34.3 C21,-33.6 22.8,-30 22.4,-26 C22,-21.6 19,-19 15.6,-19.4 C12,-19.8 9,-23 9,-27 Z" fill="#5e5474"/>
<circle cx="12" cy="-33.6" r="3" fill="#ffffff"/><circle cx="15.6" cy="-35" r="2.8" fill="#ffffff"/>
<path d="M10.6,-29 C7,-29 5,-26 6.4,-23.4 C8,-22.4 10,-24.4 10.8,-26.6 Z" fill="#524863"/>
${eye(16.6, -27.6, 2.1)}${cheek(13.4, -23, 1.9)}<ellipse cx="21.2" cy="-23.6" rx="1.2" ry="0.9" fill="#c9607f" stroke="none"/>`);

const varken = () =>
  G(`<path d="M-26,-24 c-4,-1 -5,-5 -2,-6 c3,-0.5 2.5,3.5 -0.5,3" fill="none"/>
${leg(-20, -14, 6, '#f39bb4', '#c9607f')}${leg(8, -14, 6, '#f39bb4', '#c9607f')}${leg(-13, -14, 7, '#ffb3c6', '#c9607f')}${leg(15, -14, 7, '#ffb3c6', '#c9607f')}
<path d="M-27,-22 C-27,-31 -18,-34 -4,-34 C12,-34 24,-31 25,-22 C25.5,-14 18,-11 4,-11 C-14,-11 -27,-13 -27,-22 Z" fill="#ffb3c6"/>${shine('M-20,-30 C-12,-32.5 -4,-32.5 4,-32')}
<path d="M15,-31 L17,-38 L22.5,-31.5 Z" fill="#f39bb4"/>
<path d="M30,-24 C31.5,-24 32.5,-22 32.5,-20 C32.5,-18 31.5,-16.5 30,-16.5 L26,-17 L26,-23.5 Z" fill="#f39bb4"/><circle cx="30.2" cy="-21.8" r="0.9" fill="#c9607f" stroke="none"/><circle cx="30.2" cy="-18.6" r="0.9" fill="#c9607f" stroke="none"/>
${eye(20, -25.2, 2.2)}${cheek(16.8, -19.4, 2)}`);

const big = () =>
  G(`<path d="M-12,-16 c-3,-0.8 -3.5,-3.6 -1.4,-4.2 c2,-0.3 1.8,2.4 -0.4,2.1" fill="none"/>
${leg(-8, -9, 4.5, '#f39bb4', '#c9607f')}${leg(3, -9, 4.5, '#f39bb4', '#c9607f')}${leg(-4, -9, 5, '#ffc8da', '#c9607f')}${leg(7, -9, 5, '#ffc8da', '#c9607f')}
<path d="M-12,-15 C-12,-23 -7,-25.5 -0.5,-25.5 C7,-25.5 12.5,-22.5 13,-15 C13.5,-10 9.5,-7.5 2,-7.5 C-7,-7.5 -12,-9.5 -12,-15 Z" fill="#ffc8da"/>${shine('M-7.5,-22 C-4,-23.8 0,-24 3.5,-23.4')}
<path d="M3.5,-23.6 C4,-27.4 7.6,-28.6 9.6,-26.6 C8.6,-24.6 6.4,-23.4 3.5,-23.6 Z" fill="#f39bb4"/>
<path d="M16.6,-18 C18,-18 19,-16.5 19,-14.8 C19,-13 18,-11.8 16.6,-11.8 L13.2,-12.2 L13.2,-17.6 Z" fill="#f39bb4"/><circle cx="16.7" cy="-16.2" r="0.7" fill="#c9607f" stroke="none"/><circle cx="16.7" cy="-13.5" r="0.7" fill="#c9607f" stroke="none"/>
${eye(9, -18.2, 2.4)}${cheek(7.4, -13, 2.1)}`);

const kip = () =>
  G(`<path d="M-3,-9 L-4,-2.2 M-6.5,-2.2 L-1.5,-2.2 M3,-9 L3,-2.2 M0.5,-2.2 L5.5,-2.2" fill="none" stroke-width="4.4"/><path d="M-3,-9 L-4,-2.2 M-6.5,-2.2 L-1.5,-2.2 M3,-9 L3,-2.2 M0.5,-2.2 L5.5,-2.2" fill="none" stroke="#f6b23a" stroke-width="2.2"/>
<path d="M-11,-22 C-16,-26 -16,-32 -12,-32.5 C-10,-29 -8,-27 -6,-26" fill="#f1e2c4"/>
<path d="M-13,-19 C-13,-26 -6,-27.5 1,-25.5 C3,-30 7,-32 10,-31 C13.5,-30 15,-26.5 14,-22.5 C16,-17 12,-9 2,-9 C-7,-9 -13,-12.5 -13,-19 Z" fill="#ffffff"/>
<path d="M-8.5,-18.5 C-4,-20.5 2,-19 4,-15 C0,-12.5 -6,-13 -8.5,-18.5 Z" fill="#f1e2c4"/>
<path d="M6.5,-31.5 C6,-34 8,-35.5 9.5,-34 C10.5,-36.5 13.5,-35.8 13,-33.4 C14.8,-33.6 15.4,-31.2 13.6,-30.2 Z" fill="#e8412f"/>
<path d="M14.5,-27 L18,-25.4 L14.4,-24 Z" fill="#f6b23a"/><path d="M13,-22.5 C13.8,-20.5 13,-18.6 11.6,-18.8 C10.6,-19.4 11,-21.6 12.2,-22.6 Z" fill="#e8412f"/>
${eye(10.4, -27, 1.4)}${cheek(8.4, -23.4, 1.3)}`);

const kuiken = () =>
  G(`<path d="M-2,-5 L-2.5,-1.8 M-4.5,-1.8 L-0.5,-1.8 M2,-5 L2,-1.8 M0,-1.8 L4,-1.8" fill="none" stroke-width="3.6"/><path d="M-2,-5 L-2.5,-1.8 M-4.5,-1.8 L-0.5,-1.8 M2,-5 L2,-1.8 M0,-1.8 L4,-1.8" fill="none" stroke="#f6b23a" stroke-width="1.8"/>
<path d="M-0.6,-16.2 l-0.8,-2.8 M1.4,-16.4 l0.4,-3 M3.2,-16 l1.6,-2.4" fill="none"/>
<path d="M7.6,-12.6 L11,-11 L7.6,-9.4 Z" fill="#f6b23a"/>
<path d="M-7.5,-10 C-7.5,-14.6 -4,-16.6 0.2,-16.6 C4.6,-16.6 8,-13.8 8,-10 C8,-5.8 4.6,-4 0.2,-4 C-4.4,-4 -7.5,-5.8 -7.5,-10 Z" fill="#ffc94d"/>${shine('M-4.6,-13.8 C-3.2,-14.8 -1.4,-15.2 0.4,-15.1')}
<path d="M-5.6,-9.6 C-3.4,-11 -0.6,-10.4 0.4,-8.2 C-1.6,-7.2 -4.4,-7.6 -5.6,-9.6 Z" fill="#f2b23a"/>
${eye(3.8, -11.6, 1.9)}${cheek(3.4, -7.8, 1.5)}`);

const paard = () =>
  G(`<path d="M-28,-44 C-35,-40 -36,-30 -33,-22 C-31,-26 -29,-34 -26,-38 Z" fill="#5a3d28"/>
${leg(-23, -26, 6.5, '#8c5d3c', '#3d354b')}${leg(9, -26, 6.5, '#8c5d3c', '#3d354b')}${leg(-15, -26, 7, '#a87650', '#3d354b')}${leg(17, -26, 7, '#a87650', '#3d354b')}
<path d="M10,-45 C12,-54 17,-60 23,-63 L33,-55 C30,-48 27,-40 25,-33 Z" fill="#a87650"/>
<path d="M-28,-36 C-28,-45 -20,-47 -8,-47 L10,-47 C20,-47 24,-42 24,-34 C24,-26 19,-22 10,-22 L-18,-22 C-25,-22 -28,-28 -28,-36 Z" fill="#a87650"/>${shine('M-20,-44 C-13,-45.5 -5,-45.5 3,-45.5')}
<path d="M10,-46 C14,-51 16,-48 20,-50" fill="none" stroke="#a87650" stroke-width="5"/>
<path d="M23.5,-63.5 L24.8,-69 L28.5,-63.8 Z" fill="#a87650"/>
<path d="M21,-62 C25,-66 31,-65 34,-61 L39,-50 C40,-47 38.5,-44.5 35.5,-44.5 C33,-44.5 31,-46 29.5,-48.5 L22,-56 Z" fill="#a87650"/>
<ellipse cx="36" cy="-47.4" rx="3.4" ry="2.8" fill="#c99a74"/><circle cx="36.8" cy="-48" r="0.9" fill="${INK}" stroke="none"/>
<path d="M9,-45 C11,-54 16,-61 22,-64 C21,-60 19,-57 20,-54 C17,-52 16,-48 14,-44 Z" fill="#5a3d28"/>
${eye(28.4, -57.6, 1.8)}${cheek(30.2, -52.2, 1.6)}`);

// the foal: legs as long as its mother's, a short body and a bigger head (a baby's proportions)
const veulen = () =>
  G(`<path d="M-13,-33 C-17,-32 -18,-28 -17,-25 C-15.5,-27 -14,-29.5 -12.5,-30.5 Z" fill="#5a3d28"/>
${leg(-10.8, -26, 5.2, '#a87650', '#5a3d28')}${leg(4.2, -26, 5.2, '#a87650', '#5a3d28')}${leg(-6.2, -26, 5.2, '#b98760', '#5a3d28')}${leg(8.2, -26, 5.2, '#b98760', '#5a3d28')}
<path d="M6,-38 C7.5,-44 10.5,-48 14,-50 L20,-45 C18.5,-41 17,-36.5 15.5,-32 Z" fill="#b98760"/>
<path d="M-14,-33 C-14,-38 -10,-39.5 -4,-39.5 L5,-39.5 C11,-39.5 13,-36.5 13,-32.5 C13,-28 10.5,-25.5 5,-25.5 L-9,-25.5 C-12.5,-25.5 -14,-28.5 -14,-33 Z" fill="#b98760"/>${shine('M-9.5,-37.5 C-6,-38.5 -2,-38.6 2,-38.5')}
<path d="M14.3,-50.6 L15,-54.9 L17.7,-50.4 Z" fill="#b98760"/>
<path d="M12.4,-49.4 C15.8,-52.8 20.8,-51.9 23.4,-48.6 L27.3,-39.8 C28,-37.4 26.8,-35.2 24.2,-35.2 C22,-35.2 20.3,-36.4 19.1,-38.6 L13.1,-45 Z" fill="#b98760"/>
<ellipse cx="24.9" cy="-37.4" rx="2.8" ry="2.3" fill="#d9b08c"/><circle cx="25.6" cy="-37.9" r="0.8" fill="${INK}" stroke="none"/>
<path d="M6.6,-39.4 L4.6,-42.4 L8.4,-41.8 L7.4,-45 L11,-43.8 L10.6,-47.4 L13.8,-46 L14.4,-49.6 L15.6,-45.5 Z" fill="#5a3d28"/>
${eye(19.4, -45, 2.3)}${cheek(20.8, -40.2, 1.8)}`);

// the duckling: Mijn tuintje's duck's beak and feet (its mother, garden-art.js), no cheek like her
const eendje = () =>
  G(`<path d="M-2,-5.5 L-2,-1.4 L-4.4,-1 L0,-1 Z M2.2,-5.5 L2.2,-1.4 L0.2,-1 L5,-1 Z" fill="#ff8a5b"/>
<path d="M5.8,-15.6 C8.6,-15.6 11,-14.8 11,-13.6 C11,-12.4 8.4,-12 5.8,-12.4 Z" fill="#ff8a5b"/>
<path d="M-10,-10 L-12.6,-13.4 C-9,-12.8 -6,-12.2 -3,-12.4 C-2.6,-15.8 0,-17.8 3.4,-17.4 C6.4,-17 7.6,-14.4 7,-12 C8,-8.8 5.2,-5 -0.6,-5 C-5.4,-5 -9,-7 -10,-10 Z" fill="#fff0a6"/>
<path d="M-6,-9.6 C-3.4,-11 0,-10.6 1.2,-8.4 C-1,-7.2 -4.4,-7.4 -6,-9.6 Z" fill="#f0d870"/>
${eye(3.4, -14.4, 1.3)}`);

// ---------- things ----------

/** An egg: `fill` its shell, `mark` (optional) a pattern in `markFill` (stripes, dots, a zigzag) so eggs differ by more than colour. */
export function eggArt(fill = '#fff3dc', mark = null, markFill = '#28245c') {
  const shell = 'M0,-16 C4.6,-16 6.6,-9.5 6.6,-6 C6.6,-2.2 3.8,0 0,0 C-3.8,0 -6.6,-2.2 -6.6,-6 C-6.6,-9.5 -4.6,-16 0,-16 Z';
  const marks = {
    stripes: `<path d="M-6.2,-7.6 C-2,-6.2 2,-6.2 6.2,-7.6 M-5.4,-3.4 C-2,-2.2 2,-2.2 5.4,-3.4" fill="none" stroke="${markFill}" stroke-width="2.2"/>`,
    dots: `<circle cx="-2.4" cy="-9.4" r="1.5" fill="${markFill}" stroke="none"/><circle cx="2.6" cy="-6.6" r="1.5" fill="${markFill}" stroke="none"/><circle cx="-2" cy="-3.6" r="1.5" fill="${markFill}" stroke="none"/><circle cx="2.8" cy="-11.6" r="1.1" fill="${markFill}" stroke="none"/>`,
    zigzag: `<path d="M-6,-8 L-3.6,-10.2 L-1.2,-8 L1.2,-10.2 L3.6,-8 L6,-10.2" fill="none" stroke="${markFill}" stroke-width="2"/>`,
    hearts: `<path d="M0,-4.4 C-3.2,-6.8 -3.2,-9.6 -1.4,-9.8 C-0.6,-9.9 0,-9.2 0,-8.6 C0,-9.2 0.6,-9.9 1.4,-9.8 C3.2,-9.6 3.2,-6.8 0,-4.4 Z" fill="${markFill}" stroke="none"/>`,
  };
  return G(`<path d="${shell}" fill="${fill}"/>${mark ? marks[mark] || '' : ''}<path d="${shell}" fill="none"/><path d="M-3.4,-11.4 C-2.6,-13.2 -1.4,-14 0,-14.2" fill="none" stroke="#ffffff" opacity="0.7"/>`, 1.8);
}

const hooi = () =>
  G(`<rect x="-21" y="-25" width="42" height="24" rx="5" fill="#f2cf6b"/><path d="M-21,-17 H21 M-21,-9 H21" fill="none" stroke="#d9a93c" stroke-width="1.6"/>
<path d="M-12,-25 V-1 M12,-25 V-1" fill="none" stroke="#c98a5a" stroke-width="2.4"/>
<path d="M-17,-21 l3,-2 M-6,-22 l2,-1.6 M3,-14 l3,-1.6 M15,-21 l2.6,-1.8 M-16,-6 l3,-1.6 M6,-5 l3,-1.6" fill="none" stroke="#fff3c4" stroke-width="1.4"/>
<path d="M-21,-24 l-2,-2 M21,-24 l2,-2 M-18,-25 l-1,-2 M18,-25 l1,-2" fill="none" stroke="#d9a93c" stroke-width="1.4"/>
<rect x="-21" y="-25" width="42" height="24" rx="5" fill="none"/>`);

const wortel = () =>
  G(`<path d="M-1,-25 C-6,-30 -8,-34 -6,-35.5 C-3,-33 -1.5,-30 -0.5,-27 M0.5,-26 C1,-31 3.5,-35 6,-35 C6.5,-31 4,-28 1.5,-25.5 M0,-26 C0,-31 0,-34 0,-35" fill="#7cc47a"/>
<path d="M-6,-25 C-6,-27 6,-27 6,-25 C6,-15 2,-5 0,-1 C-2,-5 -6,-15 -6,-25 Z" fill="#ff8a3d"/>
<path d="M-4.4,-18 h3 M1.4,-13 h3 M-2.6,-8 h2.4" fill="none" stroke="#d9652a" stroke-width="1.6"/>${shine('M-3.6,-23 C-3.4,-20 -3,-17 -2.4,-14')}`);

const kool = () =>
  G(`<path d="M-13,-9 C-14,-16 -10,-22 -4,-23 C-1,-26 4,-26 7,-23 C12,-21.5 14.5,-16 13,-9 C11.5,-3 6,-1 0,-1 C-6,-1 -11.5,-3 -13,-9 Z" fill="#8fd18a"/>
<path d="M-7,-12 C-7,-17.5 -3,-20.5 1,-20.5 C5,-20.5 8,-17 7.5,-12 C7,-7.5 4,-5.5 0,-5.5 C-4,-5.5 -7,-7.5 -7,-12 Z" fill="#c6ecb4"/>
<path d="M0,-20 V-6 M-4,-15 L0,-11 L4,-15" fill="none" stroke="#5fa84c" stroke-width="1.6"/>
<path d="M-13,-9 C-9,-6 -9,-14 -11,-19 M13,-9 C9,-6 9,-14 11,-19" fill="none" stroke="#5fa84c" stroke-width="1.6"/>`);

const pompoen = () =>
  G(`<path d="M0,-20 C-1,-23 0,-25 2.5,-25.5" fill="none" stroke="#5fa84c" stroke-width="3"/><path d="M0,-20 C-1,-23 0,-25 2.5,-25.5" fill="none"/>
<path d="M2,-21 C5,-24 9,-24 10.5,-22 C8,-20 5,-20 2,-21 Z" fill="#7cc47a"/>
<ellipse cx="-6.5" cy="-10" rx="7.5" ry="9.5" fill="#ff9d3d"/><ellipse cx="6.5" cy="-10" rx="7.5" ry="9.5" fill="#ff9d3d"/><ellipse cx="0" cy="-10.5" rx="6.5" ry="10" fill="#ffad4d"/>
${shine('M-3.4,-17 C-4.4,-14 -4.4,-10 -3.4,-7')}`);

const graan = () =>
  G(`<path d="M-9,-1 C-11,-4 -11,-6 -8,-6 H8 C11,-6 11,-4 9,-1 Z" fill="#c98a5a"/>
<path d="M-7,-6 C-7,-14 -9,-22 -8,-28 M0,-6 C0,-15 0,-24 0,-33 M7,-6 C7,-14 9,-22 8,-28" fill="none" stroke="#b8862b"/>
${[[-8, -27], [0, -31], [8, -27]].map(([x, y]) => [0, 5, 10].map((d) => `<ellipse cx="${x - 2.2}" cy="${y + d}" rx="1.9" ry="3" transform="rotate(-25 ${x - 2.2} ${y + d})" fill="#e8b84a" stroke="#b8862b" stroke-width="1.1"/><ellipse cx="${x + 2.2}" cy="${y + d}" rx="1.9" ry="3" transform="rotate(25 ${x + 2.2} ${y + d})" fill="#e8b84a" stroke="#b8862b" stroke-width="1.1"/>`).join('')).join('')}`);

const appel = () =>
  G(`<path d="M0,-16 C0,-19 1,-21 3,-22" fill="none" stroke="#8c5d3c" stroke-width="2.2"/><path d="M1,-18 C3,-21.5 7,-21.5 8,-19.5 C6,-17.5 3,-17.5 1,-18 Z" fill="#7cc47a"/>
<path d="M0,-15 C-4,-18 -8.5,-16 -8.5,-10 C-8.5,-4 -4.5,-1 -2,-1 C-1,-1 -0.6,-1.6 0,-1.6 C0.6,-1.6 1,-1 2,-1 C4.5,-1 8.5,-4 8.5,-10 C8.5,-16 4,-18 0,-15 Z" fill="#e8412f"/>
${shine('M-5,-12.5 C-5,-10.5 -4.4,-8.5 -3.4,-7')}`);

const gras = () =>
  G(`<path d="M-12,-1 C-12,-4 -10,-6 -6,-6 H6 C10,-6 12,-4 12,-1 Z" fill="#5fa84c"/>
<path d="M-10,-4 C-12,-10 -11,-16 -8,-20 C-7,-14 -6,-9 -5,-5 M-5,-5 C-6,-12 -4,-18 0,-21.5 C0,-15 0,-10 0,-5 M0,-5 C1,-12 4,-17 8,-20 C6.5,-14 5.5,-9 5,-5 M5,-5 C6,-10 9,-14 12,-15.5 C11,-11 10,-7 9.5,-4" fill="#7cc47a"/>`);

// the dog and the cat of the farm (Dieren voeren): the dog with floppy ears, the cat with pointy ones (AGENTS.md: dogs
// never look like cats)
const hond = () =>
  G(`<path d="M-20,-24 C-26,-28 -27,-35 -24,-38" fill="none" stroke-width="3.4"/><path d="M-20,-24 C-26,-28 -27,-35 -24,-38" fill="none" stroke="#c98a5a" stroke-width="1.4"/>
${leg(-17, -16, 5.5, '#b77a4e', '#5a3d28')}${leg(5, -16, 5.5, '#b77a4e', '#5a3d28')}${leg(-11, -16, 6, '#c98a5a', '#5a3d28')}${leg(11, -16, 6, '#c98a5a', '#5a3d28')}
<path d="M-21,-22 C-21,-29 -15,-31 -6,-31 L6,-31 C14,-31 18,-27 18,-21 C18,-15 14,-13 6,-13 L-14,-13 C-19,-13 -21,-17 -21,-22 Z" fill="#c98a5a"/>
<path d="M-4,-31 C-1,-27 4,-26 8,-28 C9,-24 6,-20 1,-20 C-3,-20 -6,-24 -4,-31 Z" fill="#f1dcc4" stroke="none"/>${shine('M-15,-29 C-11,-30 -6,-30.4 -2,-30.4')}
<path d="M10,-30 C10,-37 15,-41 20,-40 C25,-39 28,-35 28,-30 C28,-25 25,-22 20,-22 C15,-22 10,-25 10,-30 Z" fill="#c98a5a"/>
<path d="M21,-29 C24,-29 27.5,-28 27.5,-25.5 C27.5,-23 24,-22 21,-23 Z" fill="#f1dcc4"/><circle cx="27" cy="-28.8" r="1.6" fill="${INK}" stroke="none"/>
<path d="M12,-38 C8,-38 6,-32 8,-27 C10,-25 13,-27 13.6,-31 Z" fill="#8c5d3c"/>
${eye(19.4, -33.2, 2)}${cheek(17, -27.4, 1.8)}`);

const kat = () =>
  G(`<path d="M-18,-16 C-26,-18 -26,-30 -20,-34 C-19,-30 -20,-24 -15,-21" fill="#a7a1b8"/>
${leg(-15, -12, 5, '#8f89a3')}${leg(4, -12, 5, '#8f89a3')}${leg(-10, -12, 5.5, '#a7a1b8')}${leg(9, -12, 5.5, '#a7a1b8')}
<path d="M-18,-17 C-18,-24 -12,-26 -4,-26 L5,-26 C12,-26 15,-22 15,-17 C15,-12 12,-10 5,-10 L-12,-10 C-16,-10 -18,-13 -18,-17 Z" fill="#a7a1b8"/>
<path d="M-12,-25 l2,4 M-6,-26 l1.6,4 M0,-26 l1.4,4" fill="none" stroke="#7d7792" stroke-width="1.8"/>${shine('M-13,-24 C-9,-25 -5,-25.4 -1,-25.4')}
<path d="M5.6,-30.4 L6.2,-38 L11.4,-33.2 Z M12.6,-33.6 L16,-39 L18,-32 Z" fill="#a7a1b8"/><path d="M7.6,-33 L7.9,-35.6 L9.8,-33.8 Z M14,-33.6 L15.6,-36.2 L16.4,-33.2 Z" fill="#ffc8da" stroke="none"/>
<path d="M5,-25 C5,-31 9,-34 13.5,-34 C17.5,-34 20.5,-31.5 21.2,-28.2 C23.4,-27.6 24,-24 22.2,-22.2 C20.8,-19.6 17.6,-18 13.5,-18 C9,-18 5,-20.5 5,-25 Z" fill="#a7a1b8"/>
<ellipse cx="22.6" cy="-25.2" rx="1.3" ry="1" fill="#c9607f" stroke="none"/>${eye(16.4, -27.6, 2)}${cheek(14, -22.6, 1.8)}
<path d="M20.6,-23 l5.4,-0.8 M20.6,-21.6 l5,1" fill="none" stroke-width="1"/>`);

/** A dog biscuit shaped like a bone. */
const koekje = () =>
  G(`<path d="M-7,-6.5 C-8,-9.6 -11.6,-9.6 -11,-6.4 C-12,-5.8 -12,-2.2 -10,-2.4 C-9.4,0.2 -5.6,-0.2 -6.6,-3 H6.6 C5.6,-0.2 9.4,0.2 10,-2.4 C12,-2.2 12,-5.8 11,-6.4 C11.6,-9.6 8,-9.6 7,-6.5 Z" fill="#e2b07a"/><circle cx="-2" cy="-4.8" r="0.7" fill="#a06e48" stroke="none"/><circle cx="2" cy="-4.8" r="0.7" fill="#a06e48" stroke="none"/>`, 1.6);

/** A little fish (for the cat). */
const vis = () =>
  G(`<path d="M-11,-10 L-6,-6 L-11,-2 Z" fill="#7cc6fe"/><path d="M-7,-6 C-4,-11 4,-12 9,-8 C11,-6.6 11,-5.4 9,-4 C4,0 -4,-1 -7,-6 Z" fill="#9fd6ff"/>
<path d="M-1,-9.4 C0,-7.6 0,-4.4 -1,-2.6" fill="none" stroke="#5fb4f0" stroke-width="1.4"/>${eye(5.4, -7, 1.1)}`, 1.6);

/** One grain (the hen's and the duck's, to count). */
const korrel = () => G(`<path d="M0,-8.6 C3.4,-8.6 4.4,-4 4.2,-2.6 C4,-0.6 2,0 0,0 C-2,0 -4,-0.6 -4.2,-2.6 C-4.4,-4 -3.4,-8.6 0,-8.6 Z" fill="#e8b84a"/><path d="M0,-7 V-1.6" fill="none" stroke="#b8862b" stroke-width="1.2"/>`, 1.6);

/** A wooden feeding trough. */
const bak = () =>
  G(`<path d="M-26,-4 V-1 M26,-4 V-1" fill="none" stroke-width="4"/><path d="M-29,-20 H29 L24,-4 H-24 Z" fill="#c98a5a"/><path d="M-25,-15 H25 M-23,-9 H23" fill="none" stroke="#a06e48" stroke-width="1.8"/><path d="M-29,-20 H29" fill="none" stroke="#e2b07a" stroke-width="2"/><path d="M-29,-20 H29 L24,-4 H-24 Z" fill="none"/>`);

export const FARM_ART = Object.freeze({
  koe: koe(),
  kalf: kalf(),
  schaap: schaap(),
  lam: lam(),
  varken: varken(),
  big: big(),
  kip: kip(),
  kuiken: kuiken(),
  paard: paard(),
  veulen: veulen(),
  eendje: eendje(),
  ei: eggArt(),
  hooi: hooi(),
  wortel: wortel(),
  kool: kool(),
  pompoen: pompoen(),
  graan: graan(),
  appel: appel(),
  gras: gras(),
  hond: hond(),
  kat: kat(),
  koekje: koekje(),
  vis: vis(),
  korrel: korrel(),
  bak: bak(),
});

/** One farm drawing as its own svg, its box round its foot point (a little margin for the outline). */
export function farmSvg(id, cls = '') {
  const fr = FARM_FRAMES[id];
  if (!fr || !FARM_ART[id]) return '<svg viewBox="0 0 10 10" aria-hidden="true"></svg>';
  return `<svg${cls ? ` class="${cls}"` : ''} viewBox="${fr[0] - 1} ${fr[1] - 1} ${fr[2] - fr[0] + 2} ${fr[3] - fr[1] + 2}" aria-hidden="true">${FARM_ART[id]}</svg>`;
}
