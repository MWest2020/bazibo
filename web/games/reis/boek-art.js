// The picture books' own drawings (release flag 'reis-boek'): everything that is drawn over a painted page, in the
// page's own style (docs/reference/reis-boek-style.md): one dark navy outline of the same weight as the painting's
// (about 4.6 scene units, whatever the size a thing is drawn at), flat pastel fills with one flat shade, and a soft
// contact shadow under whatever stands or lies on something. Nothing here floats: a thing in the air has wings.
// Every function returns SVG for a scene of 1000 by 750; (x, y) is where the thing touches its ground.
import { hourAngle, minuteAngle } from '../klok/time.js';

export const INK = '#28245c';
/** The outline's weight in scene units: the painted backgrounds' own line. */
export const LINE = 4.6;
const WHITE = '#fffaf0';
const CREAM = '#f1e5d0';
const HORN = '#e2cfa6';
const PINK = '#f7a8b8';
const GREY = '#9aa0b5';
const GREY_LIGHT = '#d5d8e4';
const GREY_DARK = '#868ca3';
const r2 = (n) => Math.round(n * 100) / 100;
/** The outline at scale `k` (so it is LINE wide on the page), or a thinner inner line. */
const pen = (k, w = LINE) => `stroke="${INK}" stroke-width="${r2(w / k)}" stroke-linejoin="round" stroke-linecap="round"`;
const thin = (k) => pen(k, 3);
/** A contact shadow: a flat soft ellipse on the ground under a thing. */
export const shadow = (x, y, rx, ry = rx * 0.17) => `<ellipse cx="${r2(x)}" cy="${r2(y)}" rx="${r2(rx)}" ry="${r2(ry)}" fill="${INK}" opacity="0.24"/>`;
const at = (x, y, k, inner, flip = false) => `<g transform="translate(${r2(x)} ${r2(y)}) scale(${flip ? -r2(k) : r2(k)} ${r2(k)})">${inner}</g>`;
const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x + r * 0.32}" cy="${y - r * 0.36}" r="${r2(r * 0.34)}" fill="#ffffff"/>`;
/** A leg from (x, top) down to the ground, a little narrower at the foot, with a hoof. */
const leg = (k, x, top, w, fill, hoof) =>
  `<path d="M${x} ${top}h${w}l${r2(-w * 0.14)} ${r2(-top - w * 0.4)}h${r2(-w * 0.72)}z" fill="${fill}" ${pen(k)}/>` +
  (hoof ? `<path d="M${r2(x + w * 0.1)} ${r2(-w * 0.62)}h${r2(w * 0.8)}l${r2(w * 0.08)} ${r2(w * 0.62)}h${r2(-w * 0.96)}z" fill="${hoof}" ${pen(k)}/>` : '');

// ---------- the goats ----------

/** Mother goat's head (and the kids' own): drawn round (0, 0) = the middle of the face, looking right. */
function goatHead(k, kid) {
  if (kid)
    return (
      `<path d="M-6 -24q-3 -12 7 -15q3 9 3 15z" fill="${HORN}" ${pen(k)}/>` +
      `<path d="M-16 -14Q-36 -20 -44 -4Q-30 2 -14 -6Z" fill="${CREAM}" ${pen(k)}/>` +
      `<path d="M-26 0Q-26 -27 2 -27Q27 -27 29 -4Q29 12 12 18Q-6 24 -19 14Q-26 8 -26 0Z" fill="${WHITE}" ${pen(k)}/>` +
      `<path d="M14 -8Q28 -9 29 -2Q28 10 15 16Q8 4 14 -8Z" fill="${CREAM}"/>` +
      `<path d="M-26 0Q-26 -27 2 -27Q27 -27 29 -4Q29 12 12 18Q-6 24 -19 14Q-26 8 -26 0Z" fill="none" ${pen(k)}/>` +
      eye(7, -5, 4.4) +
      `<circle cx="9" cy="8" r="5" fill="${PINK}" opacity="0.85"/>` +
      `<path d="M21 -4q7 -2 9 3q-3 5 -8 3z" fill="#ef8fa3" ${thin(k)}/>` +
      `<path d="M15 10q5 4 10 0" fill="none" ${thin(k)}/>`
    );
  return (
    `<path d="M-14 -34Q-22 -66 -46 -70Q-34 -52 -28 -30Z" fill="${HORN}" ${pen(k)}/>` +
    `<path d="M4 -38Q2 -68 -18 -78Q-10 -58 -8 -36Z" fill="${HORN}" ${pen(k)}/>` +
    `<path d="M22 28Q22 50 32 58Q38 44 36 28Z" fill="${WHITE}" ${pen(k)}/>` + // the beard
    `<path d="M-20 -20Q-48 -24 -56 -4Q-38 2 -18 -8Z" fill="${CREAM}" ${pen(k)}/>` + // the ear
    `<path d="M-34 0Q-36 -38 0 -40Q28 -40 42 -18Q56 -8 54 8Q50 26 26 28Q8 40 -14 32Q-32 24 -34 0Z" fill="${WHITE}" ${pen(k)}/>` +
    `<path d="M26 -6Q50 -8 53 6Q50 24 27 26Q16 10 26 -6Z" fill="${CREAM}"/>` +
    `<path d="M-34 0Q-36 -38 0 -40Q28 -40 42 -18Q56 -8 54 8Q50 26 26 28Q8 40 -14 32Q-32 24 -34 0Z" fill="none" ${pen(k)}/>` +
    eye(10, -10, 6) +
    `<path d="M2 -22q8 -5 16 -1" fill="none" ${thin(k)}/>` +
    `<circle cx="12" cy="10" r="7" fill="${PINK}" opacity="0.85"/>` +
    `<path d="M42 -6q9 -3 12 4q-4 6 -11 3z" fill="#ef8fa3" ${thin(k)}/>` +
    `<path d="M30 14q8 6 16 0" fill="none" ${thin(k)}/>`
  );
}

const limbPath = (k, d, w, fill) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${r2(w + (2 * LINE) / k)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const hoofFoot = (k, x) => `<path d="M${x - 15} -16h26q8 0 8 8t-8 8h-26q-4 0 -4 -8t4 -8z" fill="#8a6248" ${pen(k)}/>`;

/** Mother goat as the old picture books draw her: upright, in a blue dress with a white apron and a red shawl, the
 *  market basket on her arm. Her feet on (x, y), about 270 high, looking right. */
export function motherGoat(x, y, { basket = true, scissors = false, k = 1, flip = false } = {}) {
  const dress = 'M-62 -20Q-74 -112 -38 -160H38Q74 -112 62 -20Q0 -6 -62 -20Z';
  const b =
    shadow(0, 0, 84) +
    hoofFoot(k, -22) + hoofFoot(k, 26) +
    limbPath(k, 'M-40 -146Q-66 -118 -58 -84', 24, '#6fa8dc') + `<circle cx="-57" cy="-78" r="13" fill="${WHITE}" ${pen(k)}/>` +
    `<path d="${dress}" fill="#6fa8dc" ${pen(k)}/>` +
    `<path d="M-56 -34Q0 -20 56 -34L60 -22Q0 -8 -60 -22Z" fill="#5a93cb"/>` +
    `<path d="M-32 -26Q-38 -104 -24 -146H24Q38 -104 32 -26Q0 -18 -32 -26Z" fill="${WHITE}" ${pen(k)}/>` + // the apron
    `<path d="M-14 -84h28v18q0 12 -14 12t-14 -12z" fill="${CREAM}" ${thin(k)}/>` +
    `<path d="${dress}" fill="none" ${pen(k)}/>` +
    (basket && !scissors
      ? `<path d="M50 -106Q74 -150 98 -106" fill="none" stroke="${INK}" stroke-width="${r2(6 + (2 * LINE) / k)}" stroke-linecap="round"/><path d="M50 -106Q74 -150 98 -106" fill="none" stroke="#a06e48" stroke-width="6" stroke-linecap="round"/>` +
        `<path d="M40 -106H108L98 -64Q96 -56 88 -56H60Q52 -56 50 -64Z" fill="#e2b07a" ${pen(k)}/><path d="M46 -90H102M50 -74H98" fill="none" stroke="#c18a55" stroke-width="${r2(3 / k)}" stroke-linecap="round"/>` +
        `<rect x="36" y="-112" width="76" height="12" rx="6" fill="#c98a5a" ${pen(k)}/>`
      : '') +
    limbPath(k, scissors ? 'M38 -146Q66 -146 82 -126' : 'M38 -146Q70 -138 72 -116', 24, '#6fa8dc') + `<circle cx="${scissors ? 84 : 73}" cy="${scissors ? -122 : -112}" r="13" fill="${WHITE}" ${pen(k)}/>` +
    (scissors
      ? `<g transform="translate(86 -128) rotate(-28)"><path d="M0 0L-10 -44M0 0L10 -44" fill="none" ${pen(k, 11)}/><path d="M0 0L-10 -44M0 0L10 -44" fill="none" stroke="#d5d8e4" stroke-width="5" stroke-linecap="round"/><circle cx="-8" cy="12" r="9" fill="none" ${pen(k, 6)}/><circle cx="8" cy="12" r="9" fill="none" ${pen(k, 6)}/><circle cx="0" cy="0" r="3" fill="${INK}"/></g>`
      : '') +
    `<path d="M-15 -168L-12 -198H16L18 -168Z" fill="${WHITE}" ${pen(k)}/>` + // the neck: the head sits on it, the shawl round it
    `<path d="M-50 -150Q0 -118 50 -150L36 -176Q0 -162 -36 -176Z" fill="#e8635a" ${pen(k)}/>` + // the shawl
    `<path d="M-8 -140Q-4 -112 -14 -100Q-22 -116 -16 -140ZM8 -140Q4 -112 14 -100Q22 -116 16 -140Z" fill="#e8635a" ${pen(k)}/><circle cx="0" cy="-142" r="9" fill="#d24f48" ${pen(k)}/>` +
    `<g transform="translate(0 -214)">${goatHead(k, false)}</g>`;
  return at(x, y, k, b, flip);
}

/** The colours of the seven kids' dungarees (and of what peeks out of them): Bazibo's five scraps and two more. */
const KID = ['#f08a5e', '#3f86d0', '#c8508a', '#2a8f88', '#e9b43f', '#8a6bd1', '#6dbb62'];
/** A kid: a little goat on two legs in dungarees, `h` high (its own 100 is one kid), its feet on (x, y); `n` picks
 *  the colour of its dungarees and its pose. */
export function kidGoat(x, y, h = 100, flip = false, n = 0) {
  const k = h / 118;
  const c = KID[((n % 7) + 7) % 7];
  const pose = ((n % 3) + 3) % 3; // a hand up, both down, both up
  const suit = 'M-24 -10Q-28 -46 -16 -60H16Q28 -46 24 -10Q0 -4 -24 -10Z';
  const b =
    shadow(0, 0, 34) +
    `<path d="M-19 -9h14v9h-14zM5 -9h14v9h-14z" fill="#8a6248" ${pen(k)}/>` +
    limbPath(k, pose === 2 ? 'M-18 -52Q-36 -56 -38 -72' : 'M-18 -52Q-32 -42 -30 -28', 11, WHITE) +
    `<path d="${suit}" fill="${WHITE}" ${pen(k)}/>` +
    `<path d="M-25 -12Q-27 -36 -20 -46H20Q27 -36 25 -12Q0 -5 -25 -12Z" fill="${c}"/><path d="M-12 -46V-58M12 -46V-58" fill="none" stroke="${c}" stroke-width="7"/>` +
    `<circle cx="-12" cy="-44" r="3" fill="#fffaf0"/><circle cx="12" cy="-44" r="3" fill="#fffaf0"/>` +
    `<path d="${suit}" fill="none" ${pen(k)}/>` +
    limbPath(k, pose === 1 ? 'M18 -52Q32 -42 30 -28' : 'M18 -52Q34 -50 36 -66', 11, WHITE) +
    `<g transform="translate(4 -84)">${goatHead(k, true)}</g>`;
  return at(x, y, k, b, flip);
}

// ---------- the wolf ----------

/** The storybook wolf's head round (0, 0), looking left: pointed ears, a long muzzle, half-closed sly eyes, a smirk,
 *  no teeth. */
function wolfHead(k, asleep = false) {
  const face = 'M42 -4Q42 -48 0 -48Q-30 -48 -40 -22Q-78 -22 -84 0Q-84 18 -44 24Q-26 42 2 40Q42 36 42 -4Z';
  const sly = (x, y) => eye(x, y, 6.4) + `<path d="M${x - 9} ${y - 3}Q${x} ${y - 11} ${x + 9} ${y - 3}L${x + 9} ${y - 9}Q${x} ${y - 15} ${x - 9} ${y - 9}Z" fill="${GREY}"/><path d="M${x - 9} ${y - 3}Q${x} ${y - 9} ${x + 9} ${y - 2}" fill="none" ${thin(k)}/>`;
  return (
    `<path d="M-26 -34L-22 -92L6 -44Z" fill="${GREY}" ${pen(k)}/><path d="M-18 -46L-17 -74L-4 -48Z" fill="${PINK}"/>` +
    `<path d="M12 -44L40 -90L44 -30Z" fill="${GREY}" ${pen(k)}/><path d="M24 -46L37 -70L38 -40Z" fill="${PINK}"/>` +
    `<path d="${face}" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-40 -20Q-76 -20 -82 0Q-82 16 -44 22Q-24 30 -10 22Q-22 2 -40 -20Z" fill="${GREY_LIGHT}"/>` +
    `<path d="${face}" fill="none" ${pen(k)}/>` +
    `<ellipse cx="-78" cy="-6" rx="9" ry="7.5" fill="${INK}"/>` +
    (asleep
      ? `<path d="M-30 -12q6 5 13 0M2 -16q6 5 13 0" fill="none" ${thin(k)}/>`
      : sly(-22, -12) + sly(9, -16) + `<path d="M-32 -30q8 -3 15 2M0 -34q9 -5 17 -2" fill="none" ${pen(k, 3.6)}/>`) +
    `<circle cx="20" cy="8" r="8" fill="${PINK}" opacity="0.8"/>` +
    `<path d="M-70 14Q-44 30 -20 14Q-14 10 -14 4" fill="none" ${thin(k)}/>`
  );
}
const VEST = '#7a6cdc';
/**
 * The wolf as the old picture books draw him: upright, in a waistcoat, a bushy tail, a bit sly and not scary. His
 * feet on (x, y), about 280 high, looking left. `white`: one paw held up, white with flour. `reach`: [dx, dy] from
 * his feet to where his paw rests (the window sill): the arm goes there.
 */
export function wolf(x, y, { white = false, reach = null, fat = false, k = 1, flip = false } = {}) {
  const torso = 'M-46 -72Q-58 -150 -26 -182H26Q56 -150 46 -72Q0 -58 -46 -72Z';
  const foot = (fx) => `<path d="M${fx - 22} -16h34q8 0 8 8t-8 8h-36q-8 0 -8 -8t10 -8z" fill="${GREY}" ${pen(k)}/>`;
  if (reach && flip) reach = [-reach[0], reach[1]]; // drawn mirrored: the paw still lands where it was asked
  const far = reach ? `M-30 -160Q${r2(reach[0] * 0.45 - 10)} ${r2(reach[1] * 0.55 - 70)} ${reach[0]} ${reach[1] - 6}` : white ? 'M-34 -158Q-86 -150 -96 -196' : 'M-36 -158Q-62 -128 -52 -98';
  const tip = reach ? [reach[0], reach[1] - 10] : white ? [-97, -202] : [-51, -92];
  const b =
    shadow(6, 0, 86) +
    `<path d="M30 -64Q100 -58 112 -134Q84 -124 72 -106Q58 -92 32 -96Z" fill="${GREY}" ${pen(k)}/><path d="M94 -98Q106 -112 111 -132Q88 -124 78 -110Q90 -108 94 -98Z" fill="${GREY_LIGHT}"/>` +
    `<path d="M-34 -76h28l-3 62h-22zM8 -76h28l-3 62h-22z" fill="${GREY}" ${pen(k)}/>` + foot(-18) + foot(24) +
    `<path d="${torso}" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-45 -86Q-54 -148 -28 -180L-8 -118L-14 -78Q-30 -80 -45 -86ZM45 -86Q54 -148 28 -180L8 -118L14 -78Q30 -80 45 -86Z" fill="${VEST}"/>` +
    `<path d="M-8 -118L-14 -78Q0 -74 14 -78L8 -118Q0 -108 -8 -118Z" fill="${GREY_LIGHT}"/>` +
    `<path d="M-28 -180L-8 -118L-14 -78M28 -180L8 -118L14 -78" fill="none" ${thin(k)}/><circle cx="-22" cy="-108" r="4" fill="#ffd166" ${thin(k)}/><circle cx="-24" cy="-90" r="4" fill="#ffd166" ${thin(k)}/>` +
    `<path d="${torso}" fill="none" ${pen(k)}/>` +
    // a full belly: round, out of the waistcoat, its lowest button popped open
    (fat ? `<path d="M-18 -150Q-92 -146 -90 -98Q-88 -56 -20 -60Q30 -62 30 -104Q30 -148 -18 -150Z" fill="${GREY_LIGHT}" ${pen(k)}/><path d="M-70 -86q14 10 30 8" fill="none" ${thin(k)}/>` : '') +
    limbPath(k, 'M36 -158Q62 -130 52 -100', 24, GREY) + `<circle cx="51" cy="-94" r="14" fill="${GREY}" ${pen(k)}/>` +
    limbPath(k, far, 24, GREY) + `<circle cx="${tip[0]}" cy="${tip[1]}" r="15" fill="${white ? '#ffffff' : GREY}" ${pen(k)}/>` +
    (white ? `<circle cx="${tip[0] - 22}" cy="${tip[1] + 22}" r="3.4" fill="#ffffff"/><circle cx="${tip[0] + 16}" cy="${tip[1] + 30}" r="2.8" fill="#ffffff"/><circle cx="${tip[0] - 8}" cy="${tip[1] + 40}" r="2.4" fill="#ffffff"/>` : '') +
    `<path d="M-16 -176l16 10l16 -10l-4 16l-12 -6l-12 6z" fill="#f08a5e" ${pen(k)}/>` + // the bow tie
    `<g transform="translate(-12 -226) scale(1.12)">${wolfHead(k * 1.12)}</g>`;
  return at(x, y, k, b, flip);
}

/** The wolf running off, feet on (x, y), looking left (flip: to the right): leaning into it, a puff of dust behind. */
export function wolfRun(x, y, k = 1, flip = false, wet = false) {
  const drop = (dx, dy) => `<path d="M${dx} ${dy}q-9 14 0 20q9 -6 0 -20z" fill="#8ccaf7" ${pen(k)}/>`;
  const b =
    (wet ? drop(-96, -150) + drop(-60, -292) + drop(60, -250) + drop(108, -170) + drop(-110, -230) : '') +
    shadow(0, 0, 80, 10) +
    `<circle cx="86" cy="-14" r="14" fill="#ffffff" ${pen(k)}/><circle cx="112" cy="-24" r="10" fill="#ffffff" ${pen(k)}/><circle cx="104" cy="-4" r="8" fill="#ffffff" ${pen(k)}/>` +
    `<g transform="rotate(-16 0 -60)">` +
    `<path d="M30 -64Q100 -70 120 -120Q88 -118 74 -104Q58 -92 32 -96Z" fill="${GREY}" ${pen(k)}/>` +
    limbPath(k, 'M16 -72Q44 -44 70 -34', 24, GREY) + limbPath(k, 'M-14 -72Q-34 -40 -64 -22', 24, GREY) +
    `<path d="M-46 -72Q-58 -150 -26 -182H26Q56 -150 46 -72Q0 -58 -46 -72Z" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-45 -86Q-54 -148 -28 -180L-8 -118L-14 -78Q-30 -80 -45 -86ZM45 -86Q54 -148 28 -180L8 -118L14 -78Q30 -80 45 -86Z" fill="${VEST}"/>` +
    `<path d="M-46 -72Q-58 -150 -26 -182H26Q56 -150 46 -72Q0 -58 -46 -72Z" fill="none" ${pen(k)}/>` +
    limbPath(k, 'M-30 -158Q-70 -150 -86 -120', 24, GREY) + limbPath(k, 'M34 -158Q66 -150 74 -176', 24, GREY) +
    `<g transform="translate(-16 -226) scale(1.12)">${wolfHead(k * 1.12)}</g></g>`;
  return at(x, y, k, b, flip);
}

/** The wolf asleep, lying on (x, y) with the head on the paws, a little z above. */
export function wolfAsleep(x, y, k = 1, fat = false, open = false) {
  if (fat) return at(x, y, k, wolfFull(k) + (open ? `<path d="M22 -138Q58 -104 40 -62Q14 -100 22 -138Z" fill="#5b3f2e" ${pen(k)}/><path d="M22 -138Q2 -110 14 -84" fill="none" ${thin(k)}/>` : ''));
  const b =
    shadow(4, 0, 124, 16) +
    `<path d="M84 -18Q132 -20 124 -62Q104 -50 92 -50Z" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-70 0Q-84 -70 -20 -76H40Q102 -72 100 -18Q98 0 82 0Z" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-40 -2Q0 -18 84 -4Q90 -2 82 0H-40Z" fill="${GREY_LIGHT}"/>` +
    `<path d="M-70 0Q-84 -70 -20 -76H40Q102 -72 100 -18Q98 0 82 0Z" fill="none" ${pen(k)}/>` +
    `<path d="M-52 -12h34q8 0 8 6t-8 6h-34z" fill="${GREY}" ${pen(k)}/>` +
    `<g transform="translate(-70 -40)">${wolfHead(k, true)}</g>` +
    `<path d="M-40 -104h18l-18 20h18M-8 -132h13l-13 15h13" fill="none" ${pen(k, 4)} opacity="0.7"/>`;
  return at(x, y, k, b);
}

/** The wolf asleep on his back at (x, y) with a very full, round belly (six kids inside, all well), the head on the
 *  left, snoring. */
function wolfFull(k) {
  return (
    shadow(10, 0, 150, 18) +
    `<path d="M120 -20Q176 -24 170 -70Q146 -56 128 -54Z" fill="${GREY}" ${pen(k)}/>` + // the tail
    `<path d="M-96 0Q-104 -52 -60 -62Q-30 -150 44 -146Q124 -140 132 -40Q134 0 110 0Z" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-40 -66Q-16 -128 44 -126Q104 -120 112 -44Q60 -84 -40 -66Z" fill="${GREY_LIGHT}"/>` +
    `<path d="M-96 0Q-104 -52 -60 -62Q-30 -150 44 -146Q124 -140 132 -40Q134 0 110 0Z" fill="none" ${pen(k)}/>` +
    `<path d="M-52 -10h30q8 0 8 5t-8 5h-30zM84 -10h30q8 0 8 5t-8 5h-30z" fill="${GREY}" ${pen(k)}/>` +
    `<g transform="translate(-98 -44)">${wolfHead(k, true)}</g>` +
    `<path d="M-70 -112h18l-18 20h18M-38 -140h13l-13 15h13" fill="none" ${pen(k, 4)} opacity="0.7"/>`
  );
}

/** Drops of water flying up round (x, y): someone is dripping wet. */
export function drops(x, y, k = 1) {
  const drop = (dx, dy, r) => `<path d="M${dx} ${dy}q${-r} ${r * 1.6} 0 ${r * 2.2}q${r} ${-r * 0.6} 0 ${-r * 2.2}z" fill="#8ccaf7" ${pen(k)}/>`;
  return at(x, y, k, drop(-84, 10, 9) + drop(-40, -36, 8) + drop(44, -40, 8) + drop(88, 6, 9));
}

/** A splash of water at (x, y) (the well's rim): the wolf fell in. */
export function splash(x, y, k = 1) {
  const drop = (dx, dy, r) => `<path d="M${dx} ${dy}q${-r} ${r * 1.6} 0 ${r * 2.2}q${r} ${-r * 0.6} 0 ${-r * 2.2}z" fill="#8ccaf7" ${pen(k)}/>`;
  return at(x, y, k, `<path d="M-70 0Q-84 -46 -48 -40Q-50 -84 -14 -62Q0 -104 16 -62Q52 -84 48 -40Q84 -46 70 0Z" fill="#bfe3fb" ${pen(k)}/>` + drop(-74, -92, 9) + drop(0, -140, 10) + drop(72, -96, 9) + drop(-36, -124, 7) + drop(40, -128, 7));
}

/** A head of lettuce growing in the earth at (x, y), `s` wide. */
export function lettuce(x, y, s) {
  const k = s / 100;
  const b =
    shadow(0, -2, 42, 8) +
    `<path d="M-46 -20Q-56 -52 -26 -56Q-14 -78 6 -62Q30 -76 38 -52Q58 -40 44 -16Q30 0 0 0Q-34 0 -46 -20Z" fill="#8fd07f" ${pen(k)}/>` +
    `<path d="M-22 -14Q-28 -44 0 -48Q28 -44 22 -14Q0 -4 -22 -14Z" fill="#b6e58f" ${thin(k)}/>` +
    `<path d="M0 -44V-12M-12 -30Q0 -22 12 -30" fill="none" stroke="#6dbb62" stroke-width="${r2(3 / k)}" stroke-linecap="round"/>`;
  return at(x, y, k, b);
}

/** A big leaf of the beanstalk growing from (x, y) (on the stalk) to the left or the right (`dir`), `len` long: what
 *  a climber stands on. The stalk's own greens. */
export function stalkLeaf(x, y, len = 120, dir = -1) {
  const d = `M0 0Q${-len * 0.3} ${-len * 0.28} ${-len} ${-len * 0.1}Q${-len * 0.62} ${len * 0.22} 0 ${len * 0.08}Z`;
  return `<g transform="translate(${r2(x)} ${r2(y)}) scale(${dir < 0 ? 1 : -1} 1)"><path d="${d}" fill="#6dbb62" ${pen(1)}/><path d="M0 2Q${-len * 0.5} ${len * 0.02} ${-len * 0.9} ${-len * 0.08}" fill="none" ${thin(1)}/></g>`;
}

// ---------- the things to count ----------

/** A little blue bird at (x, y) = its middle, `s` wide: on the wing in the sky, or sitting (in a tree). */
export function bird(x, y, s, { sits = false, flip = false } = {}) {
  const k = s / 100;
  const wing = sits
    ? `<path d="M-22 0Q-12 -20 12 -12Q8 12 -14 12Q-22 8 -22 0Z" fill="#5fb0ee" ${pen(k)}/>`
    : `<path d="M4 -6Q-14 -40 -52 -44Q-40 -18 -18 2Z" fill="#5fb0ee" ${pen(k)}/>`; // one wing, swept back and up
  const b =
    `<path d="M-30 6l-22 -4l8 16z" fill="#5fb0ee" ${pen(k)}/>` +
    (sits ? `<path d="M-6 26v12M10 26v12" fill="none" stroke="#e58a2e" stroke-width="${r2(3.6 / k)}" stroke-linecap="round"/>` : '') +
    `<path d="M-34 6Q-36 -22 -4 -22Q18 -22 22 -6Q40 -6 40 6Q38 28 4 30Q-30 30 -34 6Z" fill="#8ccaf7" ${pen(k)}/>` +
    `<path d="M-26 14Q-10 26 8 26Q24 24 32 14Q20 20 4 20Q-14 20 -26 14Z" fill="#fff3d6"/>` +
    `<path d="M-34 6Q-36 -22 -4 -22Q18 -22 22 -6Q40 -6 40 6Q38 28 4 30Q-30 30 -34 6Z" fill="none" ${pen(k)}/>` +
    wing +
    `<path d="M38 -2l14 5l-13 7z" fill="#ffb347" ${pen(k)}/>` +
    eye(22, 2, 4.4);
  return at(x, y, k, b, flip);
}

/** A flower growing out of (x, y) (the earth of a box), `s` its size (a flower of 100 is 100 high); with `top` its
 *  bloom is up at that height on a longer stem (the row at the back of a flower box). */
export function flower(x, y, s, n = 0, top = null) {
  const k = s / 100;
  const up = top === null ? 70 : Math.max(60, (y - top) / k); // the bloom's height over the earth
  const petal = ['#f58fb0', '#ffd166', '#b9a4f5', '#ff9f7a'][n % 4];
  let petals = '';
  for (let a = 0; a < 5; a++) {
    const t = ((a * 72 - 90) * Math.PI) / 180;
    petals += `<circle cx="${r2(17 * Math.cos(t))}" cy="${r2(-up + 17 * Math.sin(t))}" r="14" fill="${petal}" ${pen(k)}/>`;
  }
  const stem = `M0 0V${r2(-up + 12)}`;
  const b =
    `<path d="${stem}" fill="none" ${pen(k, 9)}/><path d="${stem}" fill="none" stroke="#6dbb62" stroke-width="${r2(4 / k)}" stroke-linecap="round"/>` +
    `<path d="M0 -14Q-22 -18 -26 -38Q-6 -36 0 -22Z" fill="#8fd07f" ${pen(k)}/><path d="M0 -22Q20 -24 24 -42Q6 -42 0 -30Z" fill="#8fd07f" ${pen(k)}/>` +
    petals +
    `<circle cx="0" cy="${r2(-up)}" r="10" fill="${n % 4 === 1 ? '#ff9f7a' : '#ffe08a'}" ${pen(k)}/>`;
  return at(x, y, k, b);
}

/** An apple hanging at (x, y) = its middle, `s` wide. */
export function apple(x, y, s) {
  const k = s / 100;
  const b =
    `<path d="M0 -28Q2 -42 10 -48" fill="none" ${pen(k, 9)}/><path d="M0 -28Q2 -42 10 -48" fill="none" stroke="#a06e48" stroke-width="${r2(4 / k)}" stroke-linecap="round"/>` +
    `<path d="M6 -40Q24 -56 38 -42Q22 -28 6 -40Z" fill="#8fd07f" ${pen(k)}/>` +
    `<path d="M0 -26Q26 -42 38 -12Q44 26 14 36Q0 32 -14 36Q-44 26 -38 -12Q-26 -42 0 -26Z" fill="#f0626a" ${pen(k)}/>` +
    `<path d="M14 36Q40 26 38 -6Q32 18 6 30Z" fill="#d94f5c"/>` +
    `<path d="M0 -26Q26 -42 38 -12Q44 26 14 36Q0 32 -14 36Q-44 26 -38 -12Q-26 -42 0 -26Z" fill="none" ${pen(k)}/>` +
    `<path d="M-24 -8Q-22 -20 -12 -24" fill="none" stroke="#ffffff" stroke-width="${r2(5 / k)}" stroke-linecap="round" opacity="0.8"/>`;
  return at(x, y, k, b);
}

/** A golden egg lying on (x, y) (a nest, a table), `s` high. */
export function egg(x, y, s) {
  const k = s / 100;
  const b =
    shadow(0, -2, 34, 9) +
    `<path d="M0 -96Q34 -96 36 -40Q36 0 0 0Q-36 0 -36 -40Q-34 -96 0 -96Z" fill="#ffd166" ${pen(k)}/>` +
    `<path d="M20 -84Q34 -66 35 -40Q36 -2 2 0Q26 -14 26 -44Q26 -68 20 -84Z" fill="#f2b23e"/>` +
    `<path d="M0 -96Q34 -96 36 -40Q36 0 0 0Q-36 0 -36 -40Q-34 -96 0 -96Z" fill="none" ${pen(k)}/>` +
    `<path d="M-18 -60Q-16 -76 -6 -82" fill="none" stroke="#ffffff" stroke-width="${r2(5 / k)}" stroke-linecap="round" opacity="0.85"/>`;
  return at(x, y, k, b);
}

/** A magic bean lying on (x, y), `s` wide. */
export function bean(x, y, s, n = 0) {
  const k = s / 100;
  const b =
    shadow(0, -2, 44, 9) +
    `<g transform="rotate(${[-8, 6, -3, 10][n % 4]} 0 -30)">` +
    `<path d="M-44 -30Q-46 -62 -12 -62Q8 -62 14 -50Q20 -42 32 -44Q46 -40 44 -24Q36 0 0 0Q-40 0 -44 -30Z" fill="#a8d96f" ${pen(k)}/>` +
    `<path d="M-36 -14Q-20 -2 2 -2Q32 -4 42 -22Q30 -10 4 -10Q-20 -10 -36 -14Z" fill="#86bf55"/>` +
    `<path d="M-44 -30Q-46 -62 -12 -62Q8 -62 14 -50Q20 -42 32 -44Q46 -40 44 -24Q36 0 0 0Q-40 0 -44 -30Z" fill="none" ${pen(k)}/>` +
    `<path d="M12 -36q5 6 12 4" fill="none" stroke="#5f8f3a" stroke-width="${r2(3 / k)}" stroke-linecap="round"/>` +
    `<path d="M-30 -40Q-26 -52 -14 -54" fill="none" stroke="#ffffff" stroke-width="${r2(5 / k)}" stroke-linecap="round" opacity="0.8"/></g>`;
  return at(x, y, k, b);
}

/** Beans thrown from (x, y) (a window) in an arc down to the right: three of them in the air, turning. */
export function beansThrown(x, y) {
  const one = (dx, dy, rot, s) => `<g transform="translate(${x + dx} ${y + dy}) rotate(${rot}) scale(${s})"><path d="M-44 0Q-46 -32 -12 -32Q8 -32 14 -20Q20 -12 32 -14Q46 -10 44 6Q36 30 0 30Q-40 30 -44 0Z" fill="#a8d96f" stroke="${INK}" stroke-width="${r2(LINE / s)}" stroke-linejoin="round"/></g>`;
  return `<path d="M${x + 40} ${y - 10}Q${x + 190} ${y - 110} ${x + 330} ${y + 150}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 18" opacity="0.5"/>` + one(110, -62, -20, 0.5) + one(215, -40, 25, 0.5) + one(300, 70, 70, 0.5);
}

/** A coin lying flat on (x, y) (a table, the grass), `s` wide, seen a little from above: a plain thick disc with its
 *  value (never a real coin's design). */
export function coin(x, y, s, value = '') {
  const k = s / 100;
  const b =
    shadow(2, 2, 50, 12) +
    `<ellipse cx="0" cy="-22" rx="46" ry="30" fill="#e0a100" ${pen(k)}/>` + // the edge: the coin has a thickness
    `<ellipse cx="0" cy="-32" rx="46" ry="30" fill="#ffd166" ${pen(k)}/>` +
    `<ellipse cx="0" cy="-32" rx="34" ry="21" fill="none" stroke="#e0a100" stroke-width="${r2(3.4 / k)}"/>` +
    (value
      ? `<g transform="translate(0 -32) scale(1 0.7)"><text x="0" y="17" text-anchor="middle" font-size="48" font-weight="800" fill="${INK}" font-family="ui-rounded, Nunito, system-ui, sans-serif">${value}</text></g>`
      : `<path d="M-16 -44Q-4 -50 10 -46" fill="none" stroke="#ffffff" stroke-width="${r2(5 / k)}" stroke-linecap="round" opacity="0.8"/>`);
  return at(x, y, k, b);
}

/** The hen's head and comb round (0, 0), looking right (seek and find). */
function henHead(k) {
  return (
    `<path d="M-14 -22Q-16 -40 -4 -36Q-2 -46 8 -38Q16 -44 18 -28Z" fill="#f0626a" ${pen(k)}/>` +
    `<circle r="26" fill="#ffffff" ${pen(k)}/>` +
    `<path d="M24 -4l20 8l-20 8z" fill="#ffb347" ${pen(k)}/>` +
    `<path d="M18 14q8 10 2 18q-8 -4 -8 -14z" fill="#f0626a" ${pen(k)}/>` +
    eye(8, -4, 4.6)
  );
}

/** Whoever hides at a seek page, seen from the front, looking out from behind something: over its top edge at
 *  (x, y) (`side` 'top': the ears or the comb and the eyes), or past its left or right edge (half a face). With `ears`
 *  less of it shows (the oldest look harder). The rest is behind the thing: it is cut off at the edge. */
export function peeker(who, x, y, { ears = false, side = 'top', id = 'rb-peek', size = 1, hole = null, n = 1, arc = false } = {}) {
  const k = size;
  const round = 'M-52 0Q-52 -50 0 -50Q52 -50 52 0Q52 46 0 46Q-52 46 -52 0Z';
  const face = (fill) => `<path d="${round}" fill="${fill}" ${pen(k)}/>`;
  const eyes = eye(-20, -6, 7.5) + eye(20, -6, 7.5);
  const head =
    who === 'wolf'
      ? `<path d="M-50 -16L-46 -92L-12 -40Z" fill="${GREY}" ${pen(k)}/><path d="M-41 -34L-40 -70L-24 -42Z" fill="${PINK}"/>` +
        `<path d="M50 -16L46 -92L12 -40Z" fill="${GREY}" ${pen(k)}/><path d="M41 -34L40 -70L24 -42Z" fill="${PINK}"/>` +
        face(GREY) + `<path d="M-22 14Q-24 -2 0 -4Q24 -2 22 14Q20 40 0 42Q-20 40 -22 14Z" fill="${GREY_LIGHT}"/><ellipse cx="0" cy="4" rx="9" ry="7" fill="${INK}"/>` + eyes + `<path d="M-30 -22q10 -7 20 -2M30 -22q-10 -7 -20 -2" fill="none" ${thin(k)}/>`
      : who === 'kip'
        ? `<path d="M-22 -40Q-26 -70 -8 -62Q-4 -80 10 -64Q24 -72 24 -42Z" fill="#f0626a" ${pen(k)}/>` + face('#f9d58d') + eyes + `<path d="M-10 8h20l-10 14z" fill="#ffb347" ${pen(k)}/>`
        : `<path d="M-18 -44q-6 -20 8 -26q6 14 6 24z" fill="${HORN}" ${pen(k)}/><path d="M18 -44q6 -20 -8 -26q-6 14 -6 24z" fill="${HORN}" ${pen(k)}/>` +
          `<path d="M-44 -22Q-84 -34 -92 -8Q-66 2 -42 -8Z" fill="${CREAM}" ${pen(k)}/><path d="M44 -22Q84 -34 92 -8Q66 2 42 -8Z" fill="${CREAM}" ${pen(k)}/>` +
          face(WHITE) + eyes + `<path d="M-7 12q7 -3 14 0q-3 8 -7 8t-7 -8z" fill="#ef8fa3" ${thin(k)}/>` + `<circle cx="-30" cy="14" r="8" fill="${PINK}" opacity="0.8"/><circle cx="30" cy="14" r="8" fill="${PINK}" opacity="0.8"/>`;
  if (side === 'under') {
    // sitting under it (a table): the whole little one on the floor at (x, y), in its shadow
    return who === 'geitje' ? kidGoat(x, y, 104, false, 3) : at(x, y - 46 * k, k, head);
  }
  if (side === 'in') return inDoor(hole || [x - 30, y - 200, 60, 200], { id, n });
  // in a bed: the head on the pillow, the chin at the quilt's edge (x, y): the painted quilt is over the rest
  if (side === 'bed') return at(x, y - 44 * k, k, head);
  if (side === 'top') {
    const over = ears ? (k < 0.8 ? 40 : 28) : 52; // how much of the head is over the edge
    // `arc`: the thing's top is round (a bush): the cut follows it, lower at the sides, so no wall shows under the head
    const cut = arc ? `<path d="M${x - 120} ${y - 140}H${x + 120}V${y + 44}Q${x} ${y - 44} ${x - 120} ${y + 44}Z"/>` : `<rect x="${x - 120}" y="${y - 140}" width="240" height="140"/>`;
    return `<defs><clipPath id="${id}">${cut}</clipPath></defs><g clip-path="url(#${id})"><g transform="translate(${x} ${r2(y + (50 - over) * k)}) scale(${k})">${head}</g></g>`;
  }
  const out = ears ? (k < 0.8 ? 46 : 34) : 58; // how far the face comes past the edge (a small face a little further: it must still be found)
  const dir = side === 'right' ? 1 : -1;
  const clip = side === 'right' ? `x="${x}" width="160"` : `x="${x - 160}" width="160"`;
  return `<defs><clipPath id="${id}"><rect ${clip} y="${y - 110}" height="220"/></clipPath></defs><g clip-path="url(#${id})"><g transform="translate(${r2(x + dir * (out - 52) * k)} ${y}) rotate(${dir * 12}) scale(${k})">${head}</g></g>`;
}

/** A kid standing inside a piece of furniture whose door stands open: `hole` ([x, y, w, h]) is that door as it is
 *  painted, so the dark opening is exactly as big as the door and the kid (the same 104 high as everywhere) stands on
 *  its floor, cut off by the opening. The door itself hangs open beside it, on the `leaf` side. */
export function inDoor(hole, { id = 'rb-in', n = 1, leaf = 'left' } = {}) {
  const [x, y, w, h] = hole;
  const box = `x="${x}" y="${y}" width="${w}" height="${h}" rx="4"`;
  const d = leaf === 'left' ? `M${x} ${y}l-17 9v${h - 4}l17 -5z` : `M${x + w} ${y}l17 9v${h - 4}l-17 -5z`;
  return (
    `<defs><clipPath id="${id}"><rect ${box}/></clipPath></defs><rect ${box} fill="#5b3f2e" stroke="${INK}" stroke-width="${LINE}"/>` +
    `<g clip-path="url(#${id})">${kidGoat(x + w / 2, y + h - 5, 104, false, n)}</g><rect ${box} fill="none" stroke="${INK}" stroke-width="${LINE}"/>` +
    `<path d="${d}" fill="#b9824f" stroke="${INK}" stroke-width="${LINE}" stroke-linejoin="round"/>`
  );
}

/** A head as a picture of a word ('wolf'), in a box of 100 round (50, 50). */
export function wolfFace() {
  return `<g transform="translate(62 62) scale(0.62)">${wolfHead(0.62)}</g>`;
}

// ---------- the hen and the giant ----------

/** The hen that lays the golden eggs, standing on (x, y), `h` high, looking right. */
export function hen(x, y, h = 110, flip = false) {
  const k = h / 112;
  const foot = (fx) => `<path d="M${fx} -24V-3M${fx - 8} 0h18" fill="none" ${pen(k, 9)}/><path d="M${fx} -24V-3M${fx - 8} 0h18" fill="none" stroke="#ffb347" stroke-width="${r2(4.4 / k)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const b =
    shadow(2, 0, 42) +
    foot(-8) + foot(14) +
    `<path d="M-34 -52Q-60 -62 -58 -92Q-36 -80 -22 -66Z" fill="#eebf6a" ${pen(k)}/>` +
    `<path d="M18 -90Q14 -108 26 -102Q30 -114 39 -102Q48 -106 46 -90Z" fill="#f0626a" ${pen(k)}/>` +
    `<path d="M48 -78l17 6l-17 7z" fill="#ffb347" ${pen(k)}/>` +
    `<path d="M-40 -48Q-42 -76 -10 -74Q6 -96 32 -92Q52 -86 48 -62Q54 -30 14 -20Q-34 -18 -40 -48Z" fill="#f9d58d" ${pen(k)}/>` +
    `<path d="M-32 -34Q-10 -22 14 -22Q40 -26 46 -48Q34 -32 12 -30Q-14 -28 -32 -34Z" fill="#eebf6a"/>` +
    `<path d="M-40 -48Q-42 -76 -10 -74Q6 -96 32 -92Q52 -86 48 -62Q54 -30 14 -20Q-34 -18 -40 -48Z" fill="none" ${pen(k)}/>` +
    `<path d="M-24 -52Q-6 -64 14 -50Q4 -34 -14 -38Z" fill="#eebf6a" ${pen(k)}/>` +
    `<path d="M44 -64q7 8 1 15q-7 -4 -5 -13z" fill="#f0626a" ${pen(k)}/>` +
    eye(34, -76, 4.4);
  return at(x, y, k, b, flip);
}

function giantHead(k, awake) {
  const cap = 'M-64 -12Q-62 -88 12 -90Q78 -86 96 -26Q48 -58 -6 -42Q-36 -32 -64 -12Z';
  return (
    `<circle cx="-64" cy="6" r="13" fill="#f4c79a" ${pen(k)}/><circle cx="64" cy="6" r="13" fill="#f4c79a" ${pen(k)}/>` +
    `<circle r="64" fill="#f4c79a" ${pen(k)}/>` +
    `<path d="${cap}" fill="#7cc47a" ${pen(k)}/><path d="M-50 -30Q-20 -52 8 -56Q-26 -40 -58 -18Z" fill="#69b068"/><path d="${cap}" fill="none" ${pen(k)}/>` +
    `<circle cx="100" cy="-20" r="15" fill="#ffffff" ${pen(k)}/>` +
    (awake
      ? eye(-22, -2, 7.5) + eye(22, -2, 7.5) + `<path d="M-26 24q26 24 52 0" fill="#ffffff" ${pen(k, 4)}/>`
      : `<path d="M-36 0q13 10 26 0M10 0q13 10 26 0" fill="none" ${pen(k, 4)}/><ellipse cx="0" cy="32" rx="9" ry="7" fill="#d98f7a" ${thin(k)}/>`) +
    `<path d="M-5 12q5 6 10 0" fill="none" ${thin(k)}/>` +
    `<circle cx="-40" cy="22" r="11" fill="${PINK}" opacity="0.8"/><circle cx="40" cy="22" r="11" fill="${PINK}" opacity="0.8"/>`
  );
}
const QUILT = 'M-116 0Q-150 -78 -70 -96Q20 -124 130 -100Q214 -84 208 -22Q206 0 180 0Z';
const quilt = (k) =>
  `<path d="${QUILT}" fill="#8ccaf7" ${pen(k)}/>` +
  `<path d="M-100 -6Q20 -30 196 -12Q200 -4 180 0H-110Z" fill="#6fb4e8"/>` +
  `<path d="M-40 -104Q-30 -50 -36 0M40 -112Q52 -60 48 0M120 -102Q134 -54 130 0" fill="none" stroke="#5fa2d8" stroke-width="${r2(3 / k)}"/>` +
  `<path d="${QUILT}" fill="none" ${pen(k)}/>`;
/** The giant asleep in his bed: (x, y) the foot of the quilt's middle (the mattress), the head with the nightcap on
 *  the pillow at the left, the quilt up to the chin. */
export function giantAsleep(x, y, k = 1) {
  const b = quilt(k) + `<g transform="translate(-158 -66) rotate(-8)">${giantHead(k, false)}</g>` + `<path d="M-66 -168h22l-22 24h22M-22 -206h16l-16 18h16" fill="none" ${pen(k, 4.6)} opacity="0.7"/>`;
  return at(x, y, k, b);
}
/** The giant sitting up in the same bed, just awake: the quilt over his legs, a hand up. */
export function giantUp(x, y, k = 1) {
  // no raised arm here: its shoulder would be under the quilt (an arm alone)
  // the quilt, and its corner turned back over his lap
  const flap = `<path d="M-212 0Q-222 -44 -150 -56L-96 -62V0Z" fill="#8ccaf7" ${pen(k)}/><path d="M-204 -6Q-150 -22 -100 -14V0H-206Z" fill="#6fb4e8"/>`;
  return at(x, y, k, `<g transform="translate(-124 -18) scale(0.86)">${giantBust(k * 0.86, false)}</g>` + flap + quilt(k));
}
/** A flat straw nest on the floor at (x, y), `w` wide: the hen's eggs lie in it. */
export function nest(x, y, w = 300) {
  const rx = w / 2;
  const ry = Math.round(w * 0.2);
  // seen a little from above, deep enough for two rows of eggs: (x, y) is where the front row lies
  return (
    shadow(x, y + 12, rx * 1.02, 14) +
    `<ellipse cx="${x}" cy="${y - ry + 16}" rx="${rx}" ry="${ry}" fill="#c98a5a" stroke="${INK}" stroke-width="${LINE}"/>` +
    `<ellipse cx="${x}" cy="${y - ry + 10}" rx="${r2(rx * 0.88)}" ry="${r2(ry * 0.8)}" fill="#a06e48"/>` +
    `<path d="M${x - rx + 12} ${y - ry + 20}q10 16 26 22M${x + rx - 12} ${y - ry + 20}q-10 16 -26 22M${x - 20} ${y + 12}h40" fill="none" stroke="#b97f0a" stroke-width="3" stroke-linecap="round"/>`
  );
}
/** A handful of magic beans lying on (x, y) (a table). */
export function beanHeap(x, y, s = 44) {
  return bean(x - s * 0.7, y, s, 0) + bean(x + s * 0.7, y, s, 1) + bean(x, y - s * 0.34, s, 2) + bean(x + s * 0.1, y + 3, s, 3);
}
/** The giant awake, from the chest up at (x, y) = the middle of the lower edge (behind a cloud): waving and smiling. */
export function giantAwake(x, y, k = 1) {
  return at(x, y, k, giantBust(k));
}
function giantBust(k, arm = true) {
  const b =
    (arm
      ? 
    `<path d="M70 -40Q118 -76 122 -150" fill="none" stroke="${INK}" stroke-width="${r2(30 + (2 * LINE) / k)}" stroke-linecap="round"/><path d="M70 -40Q118 -76 122 -150" fill="none" stroke="#8ccaf7" stroke-width="30" stroke-linecap="round"/>` +
    `<circle cx="124" cy="-166" r="24" fill="#f4c79a" ${pen(k)}/>`
      : '') +
    `<path d="M-96 0Q-104 -76 -40 -84H40Q104 -76 96 0Z" fill="#8ccaf7" ${pen(k)}/>` +
    `<circle cx="0" cy="-22" r="6" fill="#ffffff" ${thin(k)}/><circle cx="0" cy="-50" r="6" fill="#ffffff" ${thin(k)}/>` +
    `<g transform="translate(0 -136)">${giantHead(k, true)}</g>`;
  return b;
}
/** A bank of cloud in front of (x, y): whoever is drawn there looks out over it. */
export function cloudBank(x, y, { outline = false, k = 1 } = {}) {
  const d =
    `M-186 26Q-214 -4 -160 -12Q-136 -46 -90 -26Q-60 -58 -16 -28Q20 -60 62 -26Q104 -52 134 -14Q204 -8 180 26` +
    `Q150 56 104 38Q60 62 10 40Q-40 64 -92 40Q-150 58 -186 26Z`;
  return at(x, y, k, `<path d="${d}" fill="#ffffff" ${outline ? pen(k) : ''}/><path d="M-150 24Q-92 40 -40 26Q10 40 62 24Q110 36 160 22Q150 50 104 36Q60 60 10 38Q-40 62 -92 38Q-140 52 -150 24Z" fill="#e4f1fb"/>` + (outline ? `<path d="${d}" fill="none" ${pen(k)}/>` : ''));
}
/** The giant's face as a picture of a word ('reus'), in a box of 100. */
export function giantFace() {
  return `<g transform="translate(43 60) scale(0.42)">${giantHead(0.42, true)}</g>`;
}

// ---------- the clock ----------

/** A clock round (x, y) with radius `r`, the hands at `t` (minutes): the short orange hand the hours, the long blue
 *  one the minutes, as in Klok kijken. `bare`: only the face (a clock that is painted on the page already has its rim). */
export function wallClock(x, y, r, t, { ring = '#c98a5a', bare = false } = {}) {
  const k = r / 100;
  const R = bare ? 100 : 86; // the face's own radius
  let marks = '';
  for (let n = 1; n <= 12; n++) {
    const a = (n * 30 * Math.PI) / 180;
    marks += `<text x="${r2(R * 0.8 * Math.sin(a))}" y="${r2(-R * 0.8 * Math.cos(a) + R * 0.11)}" text-anchor="middle" font-size="${r2(R * 0.3)}" font-weight="900" fill="${INK}" font-family="ui-rounded, Nunito, system-ui, sans-serif">${n}</text>`;
  }
  const hand = (angle, len, w, fill) =>
    `<g transform="rotate(${r2(angle)})"><path d="M0 ${R * 0.1}V${-len}" fill="none" stroke="${INK}" stroke-width="${r2(w + 2 * Math.min(LINE / k, w * 0.3))}" stroke-linecap="round"/><path d="M0 ${R * 0.1}V${-len}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round"/></g>`;
  const b =
    (bare ? `<circle r="100" fill="#fffaf0"/>` : `<circle r="100" fill="${ring}" ${pen(k)}/><circle r="86" fill="#fffaf0" ${pen(k, 3.4)}/>`) +
    (r < 45 && bare ? '' : marks) + // a tiny painted clock: only its hands (the looking glass shows the numbers)
    hand(minuteAngle(t), R * (r < 45 && bare ? 0.86 : 0.62), R * 0.08, '#3b82f6') + // inside the ring of numbers: a hand never hides one
    hand(hourAngle(t), R * (r < 45 && bare ? 0.55 : 0.42), R * 0.115, '#ff7a3d') +
    `<circle r="${r2(R * 0.09)}" fill="#ffc531" stroke="${INK}" stroke-width="${r2(Math.min(3, 3 / k))}"/>`;
  return at(x, y, k, b);
}
/** The same clock as a picture of its own (an answer to tap), in a box of 220. */
export function clockFace(t) {
  return `<svg viewBox="-110 -110 220 220" aria-hidden="true">${wallClock(0, 0, 100, t)}</svg>`;
}
