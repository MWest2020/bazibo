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
const CAT = '#a7a1b8'; // the farm's cat (speelplek/farm-art.js)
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
function wolfHead(k, asleep = false, ouch = false, puff = false) {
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
      : ouch
        ? eye(-22, -12, 7.4) + eye(9, -16, 7.4) + `<path d="M-33 -30q9 -8 18 -4M0 -36q9 -6 18 0" fill="none" ${pen(k, 3.6)}/>` // round eyes, the brows up: "Au, warm!"
        : sly(-22, -12) + sly(9, -16) + `<path d="M-32 -30q8 -3 15 2M0 -34q9 -5 17 -2" fill="none" ${pen(k, 3.6)}/>`) +
    `<circle cx="20" cy="8" r="8" fill="${PINK}" opacity="0.8"/>` +
    (ouch || puff ? `<ellipse cx="${puff ? -66 : -50}" cy="${puff ? 12 : 16}" rx="${puff ? 7 : 9}" ry="${puff ? 8 : 7}" fill="#7a3b4f" ${thin(k)}/>` : `<path d="M-70 14Q-44 30 -20 14Q-14 10 -14 4" fill="none" ${thin(k)}/>`)
  );
}
const VEST = '#7a6cdc';
/**
 * The wolf as the old picture books draw him: upright, in a waistcoat, a bushy tail, a bit sly and not scary. His
 * feet on (x, y), about 280 high, looking left. `white`: one paw held up, white with flour. `reach`: [dx, dy] from
 * his feet to where his paw rests (the window sill): the arm goes there.
 */
export function wolf(x, y, { white = false, reach = null, fat = false, k = 1, flip = false, ouch = false, up = false, ground = true, puff = false } = {}) {
  const torso = 'M-46 -72Q-58 -150 -26 -182H26Q56 -150 46 -72Q0 -58 -46 -72Z';
  const foot = (fx) => `<path d="M${fx - 22} -16h34q8 0 8 8t-8 8h-36q-8 0 -8 -8t10 -8z" fill="${GREY}" ${pen(k)}/>`;
  if (reach && flip) reach = [-reach[0], reach[1]]; // drawn mirrored: the paw still lands where it was asked
  const far = reach ? `M-30 -160Q${r2(reach[0] * 0.45 - 10)} ${r2(reach[1] * 0.55 - 70)} ${reach[0]} ${reach[1] - 6}` : white || up ? 'M-34 -158Q-86 -150 -96 -196' : 'M-36 -158Q-62 -128 -52 -98';
  const tip = reach ? [reach[0], reach[1] - 10] : white || up ? [-97, -202] : [-51, -92];
  const b =
    (ground ? shadow(6, 0, 86) : '') + // no shadow where he stands on a rung or sits in the soup
    `<path d="M30 -64Q100 -58 112 -134Q84 -124 72 -106Q58 -92 32 -96Z" fill="${GREY}" ${pen(k)}/><path d="M94 -98Q106 -112 111 -132Q88 -124 78 -110Q90 -108 94 -98Z" fill="${GREY_LIGHT}"/>` +
    `<path d="M-34 -76h28l-3 62h-22zM8 -76h28l-3 62h-22z" fill="${GREY}" ${pen(k)}/>` + foot(-18) + foot(24) +
    `<path d="${torso}" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-45 -86Q-54 -148 -28 -180L-8 -118L-14 -78Q-30 -80 -45 -86ZM45 -86Q54 -148 28 -180L8 -118L14 -78Q30 -80 45 -86Z" fill="${VEST}"/>` +
    `<path d="M-8 -118L-14 -78Q0 -74 14 -78L8 -118Q0 -108 -8 -118Z" fill="${GREY_LIGHT}"/>` +
    `<path d="M-28 -180L-8 -118L-14 -78M28 -180L8 -118L14 -78" fill="none" ${thin(k)}/><circle cx="-22" cy="-108" r="4" fill="#ffd166" ${thin(k)}/><circle cx="-24" cy="-90" r="4" fill="#ffd166" ${thin(k)}/>` +
    `<path d="${torso}" fill="none" ${pen(k)}/>` +
    // a full belly: round, out of the waistcoat, its lowest button popped open
    (fat ? `<path d="M-18 -150Q-92 -146 -90 -98Q-88 -56 -20 -60Q30 -62 30 -104Q30 -148 -18 -150Z" fill="${GREY_LIGHT}" ${pen(k)}/><path d="M-70 -86q14 10 30 8" fill="none" ${thin(k)}/>` : '') +
    limbPath(k, up ? 'M34 -158Q84 -152 92 -198' : 'M36 -158Q62 -130 52 -100', 24, GREY) + `<circle cx="${up ? 93 : 51}" cy="${up ? -204 : -94}" r="14" fill="${GREY}" ${pen(k)}/>` + // `up`: both paws in the air
    limbPath(k, far, 24, GREY) + `<circle cx="${tip[0]}" cy="${tip[1]}" r="15" fill="${white ? '#ffffff' : GREY}" ${pen(k)}/>` +
    (white ? `<circle cx="${tip[0] - 22}" cy="${tip[1] + 22}" r="3.4" fill="#ffffff"/><circle cx="${tip[0] + 16}" cy="${tip[1] + 30}" r="2.8" fill="#ffffff"/><circle cx="${tip[0] - 8}" cy="${tip[1] + 40}" r="2.4" fill="#ffffff"/>` : '') +
    `<path d="M-16 -176l16 10l16 -10l-4 16l-12 -6l-12 6z" fill="#f08a5e" ${pen(k)}/>` + // the bow tie
    `<g transform="translate(-12 -226) scale(1.12)">${wolfHead(k * 1.12, false, ouch, puff)}</g>`;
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
      : who === 'kat'
        ? `<path d="M-48 -18L-44 -84L-8 -44Z" fill="${CAT}" ${pen(k)}/><path d="M-39 -36L-37 -64L-20 -44Z" fill="#ffc8da"/>` +
          `<path d="M48 -18L44 -84L8 -44Z" fill="${CAT}" ${pen(k)}/><path d="M39 -36L37 -64L20 -44Z" fill="#ffc8da"/>` +
          face(CAT) + eyes + `<path d="M-7 10h14l-7 9z" fill="#c9607f" ${thin(k)}/><circle cx="-30" cy="16" r="8" fill="${PINK}" opacity="0.8"/><circle cx="30" cy="16" r="8" fill="${PINK}" opacity="0.8"/>` +
          `<path d="M-34 6l-30 -6M-34 14l-30 6M34 6l30 -6M34 14l30 6" fill="none" ${thin(k)}/>`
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

/** The hen that lays the golden eggs, standing on (x, y), `h` high, looking right. `red`: the little red hen of the
 *  second shelf (De kleine rode kip): the same hen with rust-red feathers. */
export function hen(x, y, h = 110, flip = false, red = false) {
  const [body, shade] = red ? ['#e2694b', '#c4502f'] : ['#f9d58d', '#eebf6a'];
  const k = h / 112;
  const foot = (fx) => `<path d="M${fx} -24V-3M${fx - 8} 0h18" fill="none" ${pen(k, 9)}/><path d="M${fx} -24V-3M${fx - 8} 0h18" fill="none" stroke="#ffb347" stroke-width="${r2(4.4 / k)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const b =
    shadow(2, 0, 42) +
    foot(-8) + foot(14) +
    `<path d="M-34 -52Q-60 -62 -58 -92Q-36 -80 -22 -66Z" fill="${shade}" ${pen(k)}/>` +
    `<path d="M18 -90Q14 -108 26 -102Q30 -114 39 -102Q48 -106 46 -90Z" fill="#f0626a" ${pen(k)}/>` +
    `<path d="M48 -78l17 6l-17 7z" fill="#ffb347" ${pen(k)}/>` +
    `<path d="M-40 -48Q-42 -76 -10 -74Q6 -96 32 -92Q52 -86 48 -62Q54 -30 14 -20Q-34 -18 -40 -48Z" fill="${body}" ${pen(k)}/>` +
    `<path d="M-32 -34Q-10 -22 14 -22Q40 -26 46 -48Q34 -32 12 -30Q-14 -28 -32 -34Z" fill="${shade}"/>` +
    `<path d="M-40 -48Q-42 -76 -10 -74Q6 -96 32 -92Q52 -86 48 -62Q54 -30 14 -20Q-34 -18 -40 -48Z" fill="none" ${pen(k)}/>` +
    `<path d="M-24 -52Q-6 -64 14 -50Q4 -34 -14 -38Z" fill="${shade}" ${pen(k)}/>` +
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

// ---------- the second shelf ('reis-boek-2'): De drie biggetjes and De kleine rode kip ----------

const PIG = '#ffb3c6'; // the farm's pigs (speelplek/farm-art.js)
const PIG_DARK = '#f39bb4';
const STRAW = '#f2cf6b';
const STRAW_DARK = '#e0b04a';
/** The colours of the three little pigs' dungarees. */
const PIGLET = ['#3f86d0', '#6dbb62', '#e9b43f'];
/** A little pig's head round (0, 0) = the middle of the face, looking right. */
function pigHead(k) {
  const face = 'M-27 -1Q-27 -28 1 -28Q29 -28 29 -1Q29 23 2 23Q-27 23 -27 -1Z';
  return (
    `<path d="M-22 -16Q-34 -40 -14 -42Q-6 -32 -6 -22Z" fill="${PIG_DARK}" ${pen(k)}/>` +
    `<path d="M4 -24Q6 -46 26 -38Q22 -26 16 -18Z" fill="${PIG_DARK}" ${pen(k)}/>` +
    `<path d="${face}" fill="${PIG}" ${pen(k)}/>` +
    eye(0, -8, 4.4) +
    `<circle cx="-10" cy="8" r="5.5" fill="#f58fb0" opacity="0.8"/>` +
    `<ellipse cx="18" cy="3" rx="12.5" ry="9.5" fill="${PIG_DARK}" ${pen(k)}/><circle cx="14" cy="3" r="2.2" fill="${INK}"/><circle cx="22" cy="3" r="2.2" fill="${INK}"/>` +
    `<path d="M6 16q7 4 13 -1" fill="none" ${thin(k)}/>`
  );
}
/** A little pig as the old picture books draw the three: upright, in dungarees, `h` high (as a kid of the goats: 104
 *  on a page), its feet on (x, y); `n` picks the colour of its dungarees (three) and its pose. */
export function pig(x, y, h = 104, flip = false, n = 0) {
  const k = h / 122;
  const c = PIGLET[((n % 3) + 3) % 3];
  const pose = ((n % 3) + 3) % 3; // a hand up, both down, both up
  const suit = 'M-25 -10Q-30 -46 -17 -60H17Q30 -46 25 -10Q0 -4 -25 -10Z';
  const b =
    shadow(0, 0, 34) +
    `<path d="M-24 -28q-14 0 -12 -11q3 -8 10 -3" fill="none" ${pen(k, 9)}/><path d="M-24 -28q-14 0 -12 -11q3 -8 10 -3" fill="none" stroke="${PIG}" stroke-width="${r2(3.6 / k)}" stroke-linecap="round"/>` + // the curly tail
    `<path d="M-19 -9h14v9h-14zM5 -9h14v9h-14z" fill="#d9809b" ${pen(k)}/>` +
    limbPath(k, pose === 2 ? 'M-18 -52Q-36 -56 -38 -72' : 'M-18 -52Q-32 -42 -30 -28', 11, PIG) +
    `<path d="${suit}" fill="${PIG}" ${pen(k)}/>` +
    `<path d="M-26 -12Q-28 -36 -21 -46H21Q28 -36 26 -12Q0 -5 -26 -12Z" fill="${c}"/><path d="M-12 -46V-58M12 -46V-58" fill="none" stroke="${c}" stroke-width="7"/>` +
    `<circle cx="-12" cy="-44" r="3" fill="#fffaf0"/><circle cx="12" cy="-44" r="3" fill="#fffaf0"/>` +
    `<path d="${suit}" fill="none" ${pen(k)}/>` +
    limbPath(k, pose === 1 ? 'M18 -52Q32 -42 30 -28' : 'M18 -52Q34 -50 36 -66', 11, PIG) +
    `<g transform="translate(3 -84)">${pigHead(k)}</g>`;
  return at(x, y, k, b, flip);
}

/** A little pig looking out of a round window: its face round (x, y), cut off by the window's own circle of radius `r`. */
export function pigAtWindow(x, y, r, id = 'rb-pigwin') {
  const k = (r * 2) / 62;
  return `<defs><clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath></defs><circle cx="${x}" cy="${y}" r="${r}" fill="#5b3f2e"/><g clip-path="url(#${id})"><g transform="translate(${r2(x - 2 * k)} ${r2(y + 5 * k)}) scale(${r2(k)})">${pigHead(k)}</g></g><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${INK}" stroke-width="${LINE}"/>`;
}
/** A glow and a loaf of dough in an oven's mouth: the arch [x, y, w, h] as it is painted. */
export function ovenGlow(x, y, w, h, id = 'rb-oven') {
  const arch = `M${x} ${y + h}V${y + h * 0.5}Q${x} ${y} ${x + w / 2} ${y}Q${x + w} ${y} ${x + w} ${y + h * 0.5}V${y + h}Z`;
  return `<defs><clipPath id="${id}"><path d="${arch}"/></clipPath></defs><g clip-path="url(#${id})"><path d="${arch}" fill="#7a3b2a"/><ellipse cx="${x + w / 2}" cy="${y + h}" rx="${r2(w * 0.5)}" ry="${r2(h * 0.5)}" fill="#ff8a3d"/><ellipse cx="${x + w / 2}" cy="${y + h}" rx="${r2(w * 0.34)}" ry="${r2(h * 0.3)}" fill="#ffd166"/>${loafDough(x + w * 0.3, y + h - 3, w * 0.36)}${loafDough(x + w * 0.7, y + h - 3, w * 0.36)}${loafDough(x + w / 2, y + h - 1, w * 0.4)}</g>`;
}
const loafDough = (x, y, s) => at(x, y, s / 100, `<path d="M-46 -8Q-52 -44 -22 -52Q0 -58 22 -52Q52 -44 46 -8Q44 0 36 0H-36Q-44 0 -46 -8Z" fill="#f6e3b4" ${pen(s / 100)}/><path d="M-24 -44l10 18M-4 -48l10 18M16 -46l10 18" fill="none" stroke="#e2c58a" stroke-width="${r2(600 / s)}" stroke-linecap="round"/>`);
/** A stick lying on (x, y) (the grass), `s` wide; `n` turns it a little. */
export function stick(x, y, s, n = 0) {
  const k = s / 100;
  const d = 'M-44 -10Q-10 -18 44 -12';
  const b =
    shadow(0, -1, 44, 6) +
    `<g transform="rotate(${[-5, 4, -2, 6][n % 4]} 0 -10)">` +
    limbPath(k, 'M10 -14l16 -14', 6, '#a06e48') + limbPath(k, d, 11, '#c98a5a') + `</g>`;
  return at(x, y, k, b);
}
/** A brick lying on (x, y), `s` wide. */
export function brick(x, y, s) {
  const k = s / 100;
  const b = shadow(0, -1, 50, 7) + `<rect x="-46" y="-50" width="92" height="50" rx="7" fill="#d9663f" ${pen(k)}/><path d="M-38 -12h76v6q0 2 -4 2h-68q-4 0 -4 -2z" fill="#bf5030"/><rect x="-46" y="-50" width="92" height="50" rx="7" fill="none" ${pen(k)}/><path d="M-34 -40h22" fill="none" stroke="#f08a5e" stroke-width="${r2(5 / k)}" stroke-linecap="round"/>`;
  return at(x, y, k, b);
}
/** A wisp of straw in the wind, its middle on (x, y), `s` wide: blown along, with the wind's line behind it. */
export function strawWisp(x, y, s, n = 0) {
  const k = s / 100;
  // ONE stalk of straw (a child counts what it sees: never a bundle), a little bent, the wind's lines behind it
  const d = 'M-44 6Q-6 -12 44 -4';
  const b = `<path d="M-60 26q-14 2 -22 -8M-64 -14q-12 -2 -16 -12" fill="none" ${thin(k)} opacity="0.5"/><g transform="rotate(${[-16, 10, -5, 20][n % 4]})">` + limbPath(k, d, 9, STRAW) + `</g>`;
  return at(x, y, k, b);
}
/** A block of firewood lying on (x, y), `s` wide: a short log, its sawn end to the right. */
export function log(x, y, s) {
  const k = s / 100;
  const b =
    shadow(0, -1, 46, 7) +
    `<path d="M-34 -44H30Q46 -44 46 -22Q46 0 30 0H-34Q-46 0 -46 -22Q-46 -44 -34 -44Z" fill="#b9824f" ${pen(k)}/>` +
    `<path d="M-38 -10Q0 -4 30 -8Q24 -2 18 0H-34Q-40 -2 -38 -10Z" fill="#a06e48"/>` +
    `<ellipse cx="30" cy="-22" rx="15" ry="22" fill="#f1d6a8" ${pen(k)}/><ellipse cx="30" cy="-22" rx="6.5" ry="10" fill="none" stroke="#c98a5a" stroke-width="${r2(3 / k)}"/>` +
    `<path d="M-28 -32h22M-20 -18h18" fill="none" stroke="#8a5a3c" stroke-width="${r2(3 / k)}" stroke-linecap="round"/>`;
  return at(x, y, k, b);
}
/** A bowl standing on (x, y) (a table), `s` wide, seen a little from above; `soup`: full of soup. */
export function bowl(x, y, s, soup = true) {
  const k = s / 100;
  const b =
    shadow(0, 0, 40, 7) +
    `<path d="M-44 -44Q-42 0 0 0Q42 0 44 -44Z" fill="#8ccaf7" ${pen(k)}/><path d="M-30 -10Q0 4 30 -10Q14 -2 0 -2Q-14 -2 -30 -10Z" fill="#6fb4e8"/>` +
    `<ellipse cx="0" cy="-44" rx="44" ry="13" fill="${soup ? '#f6a04a' : '#e4f1fb'}" ${pen(k)}/>` +
    (soup ? `<path d="M-22 -46q8 -5 16 0" fill="none" stroke="#ffd166" stroke-width="${r2(4 / k)}" stroke-linecap="round"/>` : '');
  return at(x, y, k, b);
}
/** A plate lying on (x, y) (a table), `s` wide, seen a little from above. */
export function plate(x, y, s, lies = true) {
  const k = s / 100;
  const b = (lies ? shadow(0, 2, 46, 7) : '') + `<ellipse cx="0" cy="-17" rx="46" ry="17" fill="#fffaf0" ${pen(k)}/><ellipse cx="0" cy="-18" rx="29" ry="9.5" fill="none" stroke="#8ccaf7" stroke-width="${r2(4 / k)}"/>`;
  return at(x, y, k, b);
}
/** A grain of wheat lying on (x, y), `s` wide. */
export function grain(x, y, s, n = 0) {
  const k = s / 100;
  const b = shadow(0, -1, 40, 7) + `<g transform="rotate(${[-10, 8, -4, 12][n % 4]} 0 -26)"><path d="M-44 -26Q-20 -56 20 -50Q44 -40 46 -26Q40 -4 8 0Q-28 0 -44 -26Z" fill="#e9b43f" ${pen(k)}/><path d="M-30 -26Q4 -34 36 -26" fill="none" stroke="#b97f0a" stroke-width="${r2(3.4 / k)}" stroke-linecap="round"/><path d="M-22 -38q10 -8 22 -8" fill="none" stroke="#ffffff" stroke-width="${r2(5 / k)}" stroke-linecap="round" opacity="0.7"/></g>`;
  return at(x, y, k, b);
}
/** A sheaf of wheat standing on (x, y), `s` high: cut stalks bound with a band. */
export function sheaf(x, y, s) {
  const k = s / 100;
  const b =
    shadow(0, 0, 32, 7) +
    `<path d="M-26 0Q-10 -34 -8 -52Q-30 -70 -34 -96Q0 -108 34 -96Q30 -70 8 -52Q10 -34 26 0Z" fill="${STRAW}" ${pen(k)}/>` +
    `<path d="M-12 -4Q-2 -30 -2 -50M12 -4Q4 -30 4 -50M-18 -88Q-10 -70 -4 -58M18 -88Q10 -70 4 -58M0 -98V-60" fill="none" stroke="${STRAW_DARK}" stroke-width="${r2(3 / k)}" stroke-linecap="round"/>` +
    `<path d="M-12 -56Q0 -48 12 -56L12 -46Q0 -38 -12 -46Z" fill="#d9663f" ${pen(k)}/>`;
  return at(x, y, k, b);
}
/** One stalk of wheat from (0, 0) up `len`: a golden stem inside the ink, a leaf, the ear at its top. */
const wheatStalk = (len, lean, leaf) => {
  const d = `M0 0Q${r2(lean * 0.3)} ${r2(-len * 0.5)} ${lean} ${-len + 34}`;
  const side = lean >= 0 ? 1 : -1;
  return (
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${STRAW_DARK}" stroke-width="6" stroke-linecap="round"/>` +
    (leaf && len > 110 ? `<path d="M${r2(lean * 0.15)} ${r2(-len * 0.4)}q${side * 20} -6 ${side * 28} -30q${-side * 18} 4 ${-side * 28} 30z" fill="${STRAW}" ${thin(1)}/>` : '') +
    `<path d="M${lean} ${-len}q-13 16 -9 38q9 8 18 0q4 -22 -9 -38z" fill="#e9b43f" ${pen(1)}/><path d="M${lean} ${-len + 10}v24M${lean} ${-len + 18}l-5 -6M${lean} ${-len + 18}l5 -6M${lean} ${-len + 28}l-5 -6M${lean} ${-len + 28}l5 -6" fill="none" stroke="#b97f0a" stroke-width="2.4" stroke-linecap="round"/>`
  );
};
/** The wheat of the field as it grows, from `x0` to `x1`, standing in the earth at `ground`: golden stalks side by
 *  side, each with its own outline, a row behind showing between them; the highest ear, at the end beside the
 *  measuring pole, stands exactly at `top` (the ruler's mark). */
export function wheatRow(x0, x1, ground, top) {
  const len = Math.max(70, ground - top);
  const n = Math.max(3, Math.round((x1 - x0) / 34));
  const step = (x1 - x0) / (n - 1);
  let back = '';
  let front = '';
  for (let i = 0; i < n - 1; i++) back += `<g transform="translate(${r2(x0 + step * (i + 0.5))} ${ground - 14})">${wheatStalk(len - 44 - [10, 0, 16][i % 3], [-4, 5, -3][i % 3], false)}</g>`;
  for (let i = 0; i < n; i++) front += `<g transform="translate(${r2(x0 + step * i)} ${ground})">${wheatStalk(len - [18, 30, 10, 24][i % 4], [6, -5, 3, -7][i % 4], i % 2 === 0)}</g>`;
  return back + front + `<g transform="translate(${r2(x1 + 26)} ${ground})">${wheatStalk(len, 0, false)}</g>`;
}
/** A sack standing on (x, y), `s` high: a sack of grain tied at the top with an ear of wheat on it, or (`flour`) an open
 *  sack of flour: white flour heaped in it, a dusting on the ground, no ear (nobody reads it as grain). */
export function sack(x, y, s, flour = false) {
  const k = s / 100;
  const body = 'M-30 -74Q-40 -38 -34 0H34Q40 -38 30 -74Q14 -66 0 -74Q-14 -66 -30 -74Z';
  const b = flour
    ? shadow(0, 0, 36, 7) +
      `<ellipse cx="44" cy="-3" rx="15" ry="4.5" fill="#ffffff"/><ellipse cx="-46" cy="-2" rx="11" ry="3.5" fill="#ffffff"/>` +
      `<path d="M-28 -72Q-14 -108 0 -100Q16 -110 28 -72Z" fill="#ffffff" ${pen(k)}/>` +
      `<path d="${body}" fill="#e2c9a0" ${pen(k)}/><path d="M-34 -70Q0 -56 34 -70" fill="none" ${pen(k)}/>` +
      `<path d="M-14 -44Q0 -52 14 -44Q16 -26 0 -24Q-16 -26 -14 -44Z" fill="#ffffff" opacity="0.9"/>`
    : shadow(0, 0, 36, 7) +
      `<path d="${body}" fill="#e2c9a0" ${pen(k)}/>` +
      `<path d="M-26 -74Q0 -98 26 -74" fill="#e2c9a0" ${pen(k)}/><path d="M-22 -74Q0 -66 22 -74" fill="none" stroke="#a06e48" stroke-width="${r2(5 / k)}" stroke-linecap="round"/>` +
      `<path d="M0 -52V-18M0 -44l-9 -8M0 -44l9 -8M0 -34l-9 -8M0 -34l9 -8M0 -24l-9 -8M0 -24l9 -8" fill="none" stroke="#b97f0a" stroke-width="${r2(3.4 / k)}" stroke-linecap="round"/>`;
  return at(x, y, k, b);
}
/** A loaf of bread lying on (x, y), `s` wide. */
export function loaf(x, y, s) {
  const k = s / 100;
  const b =
    shadow(0, 0, 46, 7) +
    `<path d="M-46 -8Q-52 -44 -22 -52Q0 -58 22 -52Q52 -44 46 -8Q44 0 36 0H-36Q-44 0 -46 -8Z" fill="#d99a52" ${pen(k)}/>` +
    `<path d="M-40 -10Q0 -2 40 -10Q42 -2 36 0H-36Q-42 -2 -40 -10Z" fill="#c2803c"/>` +
    `<path d="M-24 -44l10 18M-4 -48l10 18M16 -46l10 18" fill="none" stroke="#f6dd9a" stroke-width="${r2(6 / k)}" stroke-linecap="round"/>`;
  return at(x, y, k, b);
}
/** A round bun lying on (x, y), `s` wide. */
export function bun(x, y, s) {
  const k = s / 100;
  const b = shadow(0, 0, 36, 6) + `<path d="M-36 -12Q-38 -50 0 -50Q38 -50 36 -12Q34 0 22 0H-22Q-34 0 -36 -12Z" fill="#c98a4a" ${pen(k)}/><path d="M-30 -11Q0 -4 30 -11Q32 -2 22 0H-22Q-32 -2 -30 -11Z" fill="#ad7238"/><path d="M-13 -38L13 -18M13 -38L-13 -18" fill="none" stroke="#f1d6a8" stroke-width="${r2(5.5 / k)}" stroke-linecap="round"/>`;
  return at(x, y, k, b);
}
/** The big soup pot on the fire, standing on (x, y) (the hearth's floor), about 190 wide: a little fire under it,
 *  soup to the rim. `inside`: SVG of whoever sits in it (the wolf, his feet on the pot's floor at (x, y - 12)): cut
 *  off by the soup, the pot's front wall drawn over the rest. */
export function soupPot(x, y, { inside = '', id = 'rb-pot', splash: wet = false } = {}) {
  const rim = y - 118; // the height of the soup
  const flame = (dx, h, c) => `<path d="M${x + dx - 13} ${y}Q${x + dx - 20} ${y - h * 0.5} ${x + dx} ${y - h}Q${x + dx + 20} ${y - h * 0.5} ${x + dx + 13} ${y}Z" fill="${c}" stroke="${INK}" stroke-width="${LINE}" stroke-linejoin="round"/>`;
  const drop = (dx, dy) => `<path d="M${x + dx} ${rim + dy}q-9 14 0 20q9 -6 0 -20z" fill="#f6a04a" stroke="${INK}" stroke-width="${LINE}" stroke-linejoin="round"/>`;
  return (
    shadow(x, y + 2, 112, 12) +
    `<path d="M${x - 100} ${y - 8}h200" fill="none" stroke="${INK}" stroke-width="${14 + 2 * LINE}" stroke-linecap="round"/><path d="M${x - 100} ${y - 8}h200" fill="none" stroke="#a06e48" stroke-width="14" stroke-linecap="round"/>` + // the log the fire burns on
    flame(-78, 46, '#ff8a3d') + flame(78, 46, '#ff8a3d') + flame(-52, 30, '#ffd166') + flame(52, 30, '#ffd166') +
    `<ellipse cx="${x}" cy="${rim}" rx="92" ry="22" fill="#f6a04a" stroke="${INK}" stroke-width="${LINE}"/>` +
    (inside ? `<defs><clipPath id="${id}"><path d="M${x - 220} ${rim - 420}H${x + 220}V${rim}H${x + 92}A92 22 0 0 1 ${x - 92} ${rim}H${x - 220}Z"/></clipPath></defs><g clip-path="url(#${id})">${inside}${wet ? `<path d="M${x + 44} ${rim + 20}Q${x + 40} ${rim - 40} ${x + 78} ${rim - 78}Q${x + 96} ${rim - 40} ${x + 84} ${rim + 20}Z" fill="${GREY}" stroke="${INK}" stroke-width="${LINE}" stroke-linejoin="round"/><path d="M${x + 62} ${rim - 44}Q${x + 68} ${rim - 62} ${x + 78} ${rim - 72}Q${x + 86} ${rim - 52} ${x + 80} ${rim - 36}Z" fill="${GREY_LIGHT}"/>` : ''}</g>` : '') + // wet: the tip of the wolf's tail sticks up out of the soup beside him
    `<path d="M${x - 92} ${rim}A92 22 0 0 0 ${x + 92} ${rim}Q${x + 100} ${y - 30} ${x + 62} ${y - 12}H${x - 62}Q${x - 100} ${y - 30} ${x - 92} ${rim}Z" fill="#6b7fb3" stroke="${INK}" stroke-width="${LINE}" stroke-linejoin="round"/>` +
    `<path d="M${x - 78} ${y - 40}Q${x} ${y - 16} ${x + 78} ${y - 40}Q${x + 74} ${y - 20} ${x + 60} ${y - 16}H${x - 60}Q${x - 74} ${y - 20} ${x - 78} ${y - 40}Z" fill="#566aa0"/>` +
    `<path d="M${x - 94} ${rim + 14}q-26 6 -20 34M${x + 94} ${rim + 14}q26 6 20 34" fill="none" stroke="${INK}" stroke-width="${LINE + 2}" stroke-linecap="round"/>` +
    // wet: three drops of soup in the air above the pan; else the steam
    (wet ? '' + drop(-64, -150) + drop(-112, -96) + drop(70, -168) : `<path d="M${x - 30} ${rim - 34}q-12 -14 0 -28q12 -14 0 -28M${x + 26} ${rim - 30}q-12 -14 0 -28q12 -14 0 -28" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity="0.85"/>`)
  );
}
/** A ladder from (x0, y0) on the ground up to (x1, y1), a rung at every height of `rungs` (the ruler's marks). */
export function ladder(x0, y0, x1, y1, rungs = []) {
  const xa = (yy) => x0 + ((x1 - x0) * (y0 - yy)) / (y0 - y1);
  const rail = (dx) => `M${r2(x0 + dx)} ${y0}L${r2(x1 + dx)} ${y1}`;
  const wood = (d, w, c) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 2 * LINE}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  return rungs.map((yy) => wood(`M${r2(xa(yy) - 46)} ${r2(yy)}h92`, 7, '#a06e48')).join('') + wood(rail(-48), 9, '#c98a5a') + wood(rail(48), 9, '#c98a5a');
}
/** The wolf's breath from (x, y) (his mouth) to the left or the right (`dir`): three lines of wind and their curls. */
export function blow(x, y, dir = -1, k = 1) {
  const line = (dy, len, curl) => `<path d="M0 ${dy}h${-len}q-22 0 -22 -${curl}q0 -${r2(curl * 0.8)} 14 -${r2(curl * 0.8)}q10 0 10 8" fill="none" stroke="${INK}" stroke-width="${r2((7 + 2 * 2.2) / k)}" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 ${dy}h${-len}q-22 0 -22 -${curl}q0 -${r2(curl * 0.8)} 14 -${r2(curl * 0.8)}q10 0 10 8" fill="none" stroke="#ffffff" stroke-width="${r2(7 / k)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<g transform="translate(${r2(x)} ${r2(y)}) scale(${dir < 0 ? r2(k) : -r2(k)} ${r2(k)})">${line(-26, 120, 20)}${line(0, 170, 24)}${line(28, 110, 18)}</g>`;
}
/** Pictures of words to make (the second shelf), each in a box of 100. */
export const WORD_ART = Object.freeze({
  stro: () => `<g transform="translate(50 92) scale(0.9)">${sheafPlain(0.9)}</g>`,
  huis: () => strawHouse(),
  huisje: () => strawHouse(),
  pan: () => `<g transform="translate(0 6) scale(0.46)">${soupPot(108, 190)}</g>`,
  soep: () => bowl(50, 84, 84) + `<path d="M38 26q-8 -9 0 -18M60 28q-8 -9 0 -18" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" opacity="0.6"/>`,
  staart: () => `<path d="M14 84Q70 96 86 22Q52 30 40 48Q28 60 12 56Z" fill="${GREY}" ${pen(1)}/><path d="M70 60Q82 42 85 24Q60 32 52 44Q64 46 70 60Z" fill="${GREY_LIGHT}"/><path d="M14 84Q70 96 86 22Q52 30 40 48Q28 60 12 56Z" fill="none" ${pen(1)}/>`,
  oven: () =>
    `<g transform="translate(7 3) scale(0.86)"><path d="M14 92V52Q14 16 50 16Q86 16 86 52V92Z" fill="#d9663f" ${pen(1)}/><path d="M32 92V62Q32 42 50 42Q68 42 68 62V92Z" fill="#5b3f2e" ${pen(1)}/><ellipse cx="50" cy="90" rx="17" ry="12" fill="#ff8a3d"/><path d="M36 92Q36 78 50 76Q64 78 64 92Z" fill="#f6e3b4" ${thin(1)}/>` +
    `<path d="M22 40h12M26 30h12M66 34h12M70 46h10" fill="none" stroke="#bf5030" stroke-width="3" stroke-linecap="round"/><path d="M8 92H92" fill="none" ${pen(1)}/></g>`,
  brood: () => loaf(50, 78, 84),
  witmeel: () => `<circle cx="50" cy="52" r="44" fill="#cdeefc"/>` + sack(50, 90, 72, true), // on a tinted ground: white flour shows
  tafel: () => `<path d="M22 46V90M78 46V90M32 46V80M68 46V80" fill="none" ${pen(1, 11)}/><path d="M22 46V90M78 46V90M32 46V80M68 46V80" fill="none" stroke="#a06e48" stroke-width="${r2(11 - 2 * LINE)}" stroke-linecap="round"/><path d="M10 34L24 22H76L90 34V44H10Z" fill="#c98a5a" ${pen(1)}/><path d="M10 34H90" fill="none" ${thin(1)}/>`,
});
/** A bundle of straw standing on (0, 0) (the sheaf without its ears: straw). */
function sheafPlain(k) {
  return (
    `<path d="M-28 0Q-12 -34 -10 -50Q-30 -66 -36 -90H36Q30 -66 10 -50Q12 -34 28 0Z" fill="${STRAW}" ${pen(k)}/>` +
    `<path d="M-14 -4Q-2 -30 -2 -48M14 -4Q4 -30 4 -48M-20 -86Q-10 -68 -4 -56M20 -86Q10 -68 4 -56M0 -88V-58" fill="none" stroke="${STRAW_DARK}" stroke-width="${r2(3 / k)}" stroke-linecap="round"/>` +
    `<path d="M-13 -54Q0 -46 13 -54L13 -44Q0 -36 -13 -44Z" fill="#d9663f" ${pen(k)}/>`
  );
}
/** A little house of straw as a picture of a word ('huis'), in a box of 100. */
function strawHouse() {
  return `<path d="M22 90V50H78V90Z" fill="${STRAW}" ${pen(1)}/><path d="M12 52L50 14L88 52Z" fill="${STRAW_DARK}" ${pen(1)}/><path d="M42 90V66q8 -8 16 0V90Z" fill="#b9824f" ${thin(1)}/><circle cx="67" cy="66" r="5.5" fill="#cdeefc" ${thin(1)}/><path d="M12 90H88" fill="none" ${pen(1)}/>`;
}
