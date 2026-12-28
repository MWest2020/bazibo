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
export const shadow = (x, y, rx, ry = rx * 0.17) => `<ellipse cx="${r2(x)}" cy="${r2(y)}" rx="${r2(rx)}" ry="${r2(ry)}" fill="${INK}" opacity="0.17"/>`;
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

/** Mother goat, standing on (x, y), about 230 high, looking right; her red neckerchief, and the basket for the market. */
export function motherGoat(x, y, { basket = true, k = 1, flip = false } = {}) {
  const b =
    shadow(-4, 0, 100) +
    `<g transform="translate(0 16)">` +
    `<path d="M-90 -138Q-114 -150 -110 -172Q-92 -166 -84 -146Z" fill="${WHITE}" ${pen(k)}/>` +
    `<path d="M-92 -110Q-96 -158 -44 -160H34Q84 -158 80 -104Q76 -66 30 -64H-50Q-88 -66 -92 -110Z" fill="${WHITE}" ${pen(k)}/>` +
    `<path d="M-88 -96Q-74 -70 -48 -67H28Q64 -70 77 -96Q58 -82 26 -82H-44Q-70 -82 -88 -96Z" fill="${CREAM}"/>` +
    `<path d="M-92 -110Q-96 -158 -44 -160H34Q84 -158 80 -104Q76 -66 30 -64H-50Q-88 -66 -92 -110Z" fill="none" ${pen(k)}/>` +
    `</g>` +
    leg(k, -70, -60, 32, WHITE, '#8a6248') +
    leg(k, 26, -60, 32, WHITE, '#8a6248') +
    `<g transform="translate(0 16)">` +
    // the neck, open where it joins the body
    `<path d="M30 -158Q58 -180 70 -204L118 -182Q94 -150 80 -110Z" fill="${WHITE}"/>` +
    `<path d="M30 -158Q58 -180 70 -204M80 -110Q94 -150 118 -182" fill="none" ${pen(k)}/>` +
    `<path d="M44 -168Q72 -160 100 -132L108 -150Q84 -176 56 -186Z" fill="#e8635a" ${pen(k)}/>` + // the neckerchief
    `<path d="M92 -140Q96 -120 110 -112Q112 -128 104 -146Z" fill="#e8635a" ${pen(k)}/>` +
    (basket
      ? `<path d="M-50 -128Q-18 -196 14 -128" fill="none" ${pen(k, 13)}/><path d="M-50 -128Q-18 -196 14 -128" fill="none" stroke="#a06e48" stroke-width="${r2(5 / k)}" stroke-linecap="round"/>` +
        `<path d="M-58 -128H22L12 -86Q10 -78 2 -78H-38Q-46 -78 -48 -86Z" fill="#e2b07a" ${pen(k)}/>` +
        `<path d="M-52 -112H16M-48 -96H12" fill="none" stroke="#c18a55" stroke-width="${r2(3 / k)}" stroke-linecap="round"/>` +
        `<rect x="-62" y="-134" width="88" height="12" rx="6" fill="#c98a5a" ${pen(k)}/>`
      : '') +
    `<g transform="translate(104 -208)">${goatHead(k, false)}</g></g>`;
  return at(x, y, k, b, flip);
}

/** A kid, standing on (x, y), `h` high (its own 100 is one kid), looking right or left. */
export function kidGoat(x, y, h = 100, flip = false) {
  const k = h / 112;
  const b =
    shadow(0, 0, 44) +
    `<path d="M-38 -64Q-52 -70 -50 -84Q-38 -80 -34 -68Z" fill="${WHITE}" ${pen(k)}/>` +
    `<path d="M-40 -50Q-42 -76 -18 -78H14Q36 -76 34 -50Q32 -32 12 -30H-22Q-38 -32 -40 -50Z" fill="${WHITE}" ${pen(k)}/>` +
    `<path d="M-37 -44Q-32 -32 -22 -32H12Q26 -32 32 -44Q24 -38 12 -38H-22Q-30 -38 -37 -44Z" fill="${CREAM}"/>` +
    leg(k, -30, -34, 14, WHITE, '#8a6248') +
    leg(k, 12, -34, 14, WHITE, '#8a6248') +
    `<g transform="translate(36 -84)">${goatHead(k, true)}</g>`;
  return at(x, y, k, `<g transform="translate(-8 0)">${b}</g>`, flip);
}

// ---------- the wolf ----------

/** The friendly wolf's head round (0, 0), looking left: round ears, a smile, no teeth. */
function wolfHead(k, asleep = false) {
  const face = 'M42 -4Q42 -48 0 -48Q-36 -48 -42 -16Q-60 -14 -62 4Q-60 22 -38 24Q-24 42 2 40Q42 36 42 -4Z';
  return (
    `<path d="M-24 -36Q-36 -74 -6 -72Q8 -56 2 -40Z" fill="${GREY}" ${pen(k)}/><path d="M-17 -44q-6 -17 7 -19q5 8 2 16z" fill="${PINK}"/>` +
    `<path d="M16 -44Q20 -78 46 -66Q48 -46 36 -32Z" fill="${GREY}" ${pen(k)}/><path d="M24 -46q2 -16 14 -12q1 9 -6 15z" fill="${PINK}"/>` +
    `<path d="${face}" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-40 -14Q-60 -13 -61 4Q-59 21 -38 22Q-22 30 -10 22Q-22 4 -40 -14Z" fill="${GREY_LIGHT}"/>` +
    `<path d="${face}" fill="none" ${pen(k)}/>` +
    `<ellipse cx="-56" cy="-2" rx="8" ry="6.5" fill="${INK}"/>` +
    (asleep
      ? `<path d="M-30 -12q6 5 13 0M2 -16q6 5 13 0" fill="none" ${thin(k)}/>`
      : eye(-22, -14, 6) + eye(9, -18, 6) + `<path d="M-30 -28q7 -5 14 -2M2 -32q8 -4 15 0" fill="none" ${thin(k)}/>`) +
    `<circle cx="18" cy="6" r="8" fill="${PINK}" opacity="0.8"/>` +
    `<path d="M-46 14q10 9 24 3" fill="none" ${thin(k)}/>`
  );
}

/** The wolf, sitting on (x, y) like a friendly dog, about 250 high, looking left; `white`: the front paw raised and
 *  white with flour. */
export function wolf(x, y, { white = false, k = 1, flip = false } = {}) {
  const foot = (px, fill) => `<path d="M${px - 12} -16h30q4 0 4 8t-4 8h-32q-9 0 -9 -8t9 -8z" fill="${fill}" ${pen(k)}/>`;
  const b =
    shadow(14, 0, 96) +
    `<path d="M44 -42Q64 -36 86 -40Q110 -46 120 -70Q132 -40 108 -14Q84 2 40 -4Z" fill="${GREY}" ${pen(k)}/><path d="M104 -44Q114 -52 119 -66Q128 -42 110 -20Q112 -32 104 -44Z" fill="${GREY_LIGHT}"/>` +
    `<path d="M-50 0Q-70 -66 -42 -118Q-22 -150 14 -148Q56 -142 64 -84Q72 -22 54 0Z" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-44 -4Q-58 -64 -38 -108Q-12 -82 -10 -4Z" fill="${GREY_LIGHT}"/>` +
    `<path d="M-50 0Q-70 -66 -42 -118Q-22 -150 14 -148Q56 -142 64 -84Q72 -22 54 0Z" fill="none" ${pen(k)}/>` +
    `<path d="M4 -2Q-8 -56 34 -58Q70 -54 62 -2Z" fill="${GREY}" ${pen(k)}/>${foot(8, GREY)}` + // the hind leg, folded
    (white
      ? `<path d="M-30 -100h30l-4 92h-22z" fill="${GREY}" ${pen(k)}/>${foot(-22, GREY)}` +
        `<g transform="rotate(42 -44 -104)"><path d="M-58 -104h28l-3 70q-1 18 -11 18t-11 -18z" fill="${GREY}" ${pen(k)}/><path d="M-56 -64h24l-1 30q-1 18 -11 18t-11 -18z" fill="#ffffff" ${pen(k)}/></g>` +
        `<circle cx="-112" cy="-40" r="3.4" fill="#ffffff"/><circle cx="-124" cy="-58" r="2.6" fill="#ffffff"/><circle cx="-100" cy="-22" r="2.4" fill="#ffffff"/>`
      : `<path d="M-56 -100h58l-5 92h-48z" fill="${GREY}" ${pen(k)}/><path d="M-27 -72V-10" fill="none" ${pen(k)}/>${foot(-48, GREY)}${foot(-14, GREY)}`) +
    `<g transform="translate(-26 -190) scale(1.18)">${wolfHead(k * 1.18)}</g>`;
  return at(x, y, k, b, flip);
}

/** The wolf running off, feet on (x, y), looking left (flip: to the right): the way out of the story. */
export function wolfRun(x, y, k = 1, flip = false) {
  const limb = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${r2(20 + (2 * LINE) / k)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${GREY}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>`;
  const b =
    shadow(0, 0, 110, 12) +
    `<path d="M74 -96Q128 -112 142 -78Q112 -70 92 -74Z" fill="${GREY}" ${pen(k)}/>` +
    limb('M-40 -62Q-80 -40 -112 -16') + limb('M56 -62Q92 -44 118 -12') +
    `<path d="M-74 -78Q-78 -114 -30 -116H50Q90 -112 86 -80Q82 -58 40 -56H-36Q-70 -58 -74 -78Z" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-64 -70Q-54 -58 -36 -58H40Q70 -60 80 -74Q62 -66 40 -66H-36Q-52 -66 -64 -70Z" fill="${GREY_LIGHT}"/>` +
    limb('M-20 -62Q-50 -30 -84 -12') + limb('M34 -62Q64 -36 92 -8') +
    `<g transform="translate(-82 -128) scale(0.95)">${wolfHead(k * 0.95)}</g>`;
  return at(x, y, k, b, flip);
}

/** The wolf asleep, lying on (x, y) with the head on the paws, a little z above. */
export function wolfAsleep(x, y, k = 1) {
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

/** The wolf's grey arm, reaching in from the lower left, its paw resting on (x, y): the top of a sill or a box. */
export function wolfPaw(x, y, k = 1) {
  const arm = 'M-250 200Q-150 60 -30 -4';
  const b =
    `<path d="${arm}" fill="none" stroke="${INK}" stroke-width="${r2(50 + (2 * LINE) / k)}" stroke-linecap="round"/><path d="${arm}" fill="none" stroke="${GREY}" stroke-width="50" stroke-linecap="round"/>` +
    `<circle cx="-18" cy="-46" r="15" fill="${GREY}" ${pen(k)}/><circle cx="10" cy="-50" r="15" fill="${GREY}" ${pen(k)}/><circle cx="36" cy="-36" r="14" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-52 -8Q-56 -44 -14 -50Q34 -52 44 -22Q48 4 10 10Q-44 14 -52 -8Z" fill="${GREY}" ${pen(k)}/>` +
    `<path d="M-40 -6Q-20 6 12 4Q34 2 42 -14Q30 -2 8 -2Q-22 -2 -40 -6Z" fill="${GREY_DARK}"/>`;
  return at(x, y, k, b);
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

/** A coin standing on (x, y), `s` wide: a plain thick disc with its value (never a real coin's design). */
export function coin(x, y, s, value = '') {
  const k = s / 100;
  const b =
    shadow(0, 0, 44, 9) +
    `<circle cx="0" cy="-44" r="44" fill="#e0a100" ${pen(k)}/>` + // the edge: the coin has a thickness
    `<circle cx="0" cy="-50" r="44" fill="#ffd166" ${pen(k)}/>` +
    `<circle cx="0" cy="-50" r="32" fill="none" stroke="#e0a100" stroke-width="${r2(3.4 / k)}"/>` +
    (value ? `<text x="0" y="-32" text-anchor="middle" font-size="50" font-weight="800" fill="${INK}" font-family="ui-rounded, Nunito, system-ui, sans-serif">${value}</text>` : `<path d="M-14 -66Q-4 -74 8 -70" fill="none" stroke="#ffffff" stroke-width="${r2(5 / k)}" stroke-linecap="round" opacity="0.8"/>`);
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
export function peeker(who, x, y, { ears = false, side = 'top', id = 'rb-peek' } = {}) {
  const k = 1;
  const round = 'M-52 0Q-52 -50 0 -50Q52 -50 52 0Q52 46 0 46Q-52 46 -52 0Z';
  const face = (fill) => `<path d="${round}" fill="${fill}" ${pen(k)}/>`;
  const eyes = eye(-20, -6, 7.5) + eye(20, -6, 7.5);
  const head =
    who === 'wolf'
      ? `<path d="M-48 -20Q-66 -76 -24 -66Q-12 -50 -18 -36Z" fill="${GREY}" ${pen(k)}/><path d="M-41 -32q-8 -26 12 -25q6 10 2 20z" fill="${PINK}"/>` +
        `<path d="M48 -20Q66 -76 24 -66Q12 -50 18 -36Z" fill="${GREY}" ${pen(k)}/><path d="M41 -32q8 -26 -12 -25q-6 10 -2 20z" fill="${PINK}"/>` +
        face(GREY) + `<ellipse cx="0" cy="20" rx="24" ry="17" fill="${GREY_LIGHT}"/><ellipse cx="0" cy="10" rx="8" ry="6" fill="${INK}"/>` + eyes + `<path d="M-30 -22q10 -7 20 -2M30 -22q-10 -7 -20 -2" fill="none" ${thin(k)}/>`
      : who === 'kip'
        ? `<path d="M-22 -40Q-26 -70 -8 -62Q-4 -80 10 -64Q24 -72 24 -42Z" fill="#f0626a" ${pen(k)}/>` + face('#ffffff') + eyes + `<path d="M-10 8h20l-10 14z" fill="#ffb347" ${pen(k)}/>`
        : `<path d="M-18 -44q-6 -20 8 -26q6 14 6 24z" fill="${HORN}" ${pen(k)}/><path d="M18 -44q6 -20 -8 -26q-6 14 -6 24z" fill="${HORN}" ${pen(k)}/>` +
          `<path d="M-44 -22Q-84 -34 -92 -8Q-66 2 -42 -8Z" fill="${CREAM}" ${pen(k)}/><path d="M44 -22Q84 -34 92 -8Q66 2 42 -8Z" fill="${CREAM}" ${pen(k)}/>` +
          face(WHITE) + eyes + `<path d="M-7 12q7 -3 14 0q-3 8 -7 8t-7 -8z" fill="#ef8fa3" ${thin(k)}/>` + `<circle cx="-30" cy="14" r="8" fill="${PINK}" opacity="0.8"/><circle cx="30" cy="14" r="8" fill="${PINK}" opacity="0.8"/>`;
  if (side === 'top') {
    const over = ears ? 28 : 52; // how much of the head is over the edge
    return `<defs><clipPath id="${id}"><rect x="${x - 120}" y="${y - 140}" width="240" height="140"/></clipPath></defs><g clip-path="url(#${id})"><g transform="translate(${x} ${y + 50 - over})">${head}</g></g>`;
  }
  const out = ears ? 34 : 58; // how far the face comes past the edge
  const dir = side === 'right' ? 1 : -1;
  const clip = side === 'right' ? `x="${x}" width="160"` : `x="${x - 160}" width="160"`;
  return `<defs><clipPath id="${id}"><rect ${clip} y="${y - 110}" height="220"/></clipPath></defs><g clip-path="url(#${id})"><g transform="translate(${x + dir * (out - 52)} ${y}) rotate(${dir * 12})">${head}</g></g>`;
}

/** The youngest kid in the tall clock's case at (x, y): a little face behind its glass. */
export function inClock(x, y) {
  const k = 0.42;
  const head =
    `<path d="M-44 -22Q-84 -34 -92 -8Q-66 2 -42 -8Z" fill="${CREAM}" ${pen(k)}/><path d="M44 -22Q84 -34 92 -8Q66 2 42 -8Z" fill="${CREAM}" ${pen(k)}/>` +
    `<path d="M-52 0Q-52 -50 0 -50Q52 -50 52 0Q52 46 0 46Q-52 46 -52 0Z" fill="${WHITE}" ${pen(k)}/>` +
    eye(-20, -6, 8) + eye(20, -6, 8) + `<path d="M-7 12q7 -3 14 0q-3 8 -7 8t-7 -8z" fill="#ef8fa3"/><circle cx="-30" cy="14" r="8" fill="${PINK}" opacity="0.8"/><circle cx="30" cy="14" r="8" fill="${PINK}" opacity="0.8"/>`;
  return `<rect x="${x - 27}" y="${y - 44}" width="54" height="86" rx="12" fill="#fff3d6" stroke="${INK}" stroke-width="${LINE}"/>` + at(x, y + 4, k, head);
}

/** A head as a picture of a word ('wolf'), in a box of 100 round (50, 50). */
export function wolfFace() {
  return `<g transform="translate(58 58) scale(0.84)">${wolfHead(0.84)}</g>`;
}

// ---------- the hen and the giant ----------

/** The hen that lays the golden eggs, standing on (x, y), `h` high, looking right. */
export function hen(x, y, h = 110, flip = false) {
  const k = h / 112;
  const foot = (fx) => `<path d="M${fx} -24V-3M${fx - 8} 0h18" fill="none" ${pen(k, 9)}/><path d="M${fx} -24V-3M${fx - 8} 0h18" fill="none" stroke="#ffb347" stroke-width="${r2(4.4 / k)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const b =
    shadow(2, 0, 42) +
    foot(-8) + foot(14) +
    `<path d="M-34 -52Q-60 -62 -58 -92Q-36 -80 -22 -66Z" fill="${CREAM}" ${pen(k)}/>` +
    `<path d="M18 -90Q14 -108 26 -102Q30 -114 39 -102Q48 -106 46 -90Z" fill="#f0626a" ${pen(k)}/>` +
    `<path d="M48 -78l17 6l-17 7z" fill="#ffb347" ${pen(k)}/>` +
    `<path d="M-40 -48Q-42 -76 -10 -74Q6 -96 32 -92Q52 -86 48 -62Q54 -30 14 -20Q-34 -18 -40 -48Z" fill="#ffffff" ${pen(k)}/>` +
    `<path d="M-32 -34Q-10 -22 14 -22Q40 -26 46 -48Q34 -32 12 -30Q-14 -28 -32 -34Z" fill="${CREAM}"/>` +
    `<path d="M-40 -48Q-42 -76 -10 -74Q6 -96 32 -92Q52 -86 48 -62Q54 -30 14 -20Q-34 -18 -40 -48Z" fill="none" ${pen(k)}/>` +
    `<path d="M-24 -52Q-6 -64 14 -50Q4 -34 -14 -38Z" fill="${CREAM}" ${pen(k)}/>` +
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
/** The giant asleep, lying on (x, y) (the big cushion): the head with the nightcap, a blanket up to the chin. */
export function giantAsleep(x, y, k = 1) {
  const quilt = 'M-116 0Q-150 -78 -70 -96Q20 -124 130 -100Q214 -84 208 -22Q206 0 180 0Z';
  const b =
    `<path d="${quilt}" fill="#8ccaf7" ${pen(k)}/>` +
    `<path d="M-100 -6Q20 -30 196 -12Q200 -4 180 0H-110Z" fill="#6fb4e8"/>` +
    `<path d="M-40 -104Q-30 -50 -36 0M40 -112Q52 -60 48 0M120 -102Q134 -54 130 0" fill="none" stroke="#5fa2d8" stroke-width="${r2(3 / k)}"/>` +
    `<path d="${quilt}" fill="none" ${pen(k)}/>` +
    `<g transform="translate(-158 -66) rotate(-8)">${giantHead(k, false)}</g>` +
    `<path d="M-66 -168h22l-22 24h22M-22 -206h16l-16 18h16" fill="none" ${pen(k, 4.6)} opacity="0.7"/>`;
  return at(x, y, k, b);
}
/** The giant awake, from the chest up at (x, y) = the middle of the lower edge (behind a cloud): waving and smiling. */
export function giantAwake(x, y, k = 1) {
  const b =
    `<path d="M70 -40Q118 -76 122 -150" fill="none" stroke="${INK}" stroke-width="${r2(30 + (2 * LINE) / k)}" stroke-linecap="round"/><path d="M70 -40Q118 -76 122 -150" fill="none" stroke="#8ccaf7" stroke-width="30" stroke-linecap="round"/>` +
    `<circle cx="124" cy="-166" r="24" fill="#f4c79a" ${pen(k)}/>` +
    `<path d="M-96 0Q-104 -76 -40 -84H40Q104 -76 96 0Z" fill="#8ccaf7" ${pen(k)}/>` +
    `<circle cx="0" cy="-22" r="6" fill="#ffffff" ${thin(k)}/><circle cx="0" cy="-50" r="6" fill="#ffffff" ${thin(k)}/>` +
    `<g transform="translate(0 -136)">${giantHead(k, true)}</g>`;
  return at(x, y, k, b);
}
/** A bank of cloud in front of (x, y): whoever is drawn there looks out over it. */
export function cloudBank(x, y) {
  const d =
    `M${x - 186} ${y + 26}Q${x - 214} ${y - 4} ${x - 160} ${y - 12}Q${x - 136} ${y - 46} ${x - 90} ${y - 26}Q${x - 60} ${y - 58} ${x - 16} ${y - 28}Q${x + 20} ${y - 60} ${x + 62} ${y - 26}Q${x + 104} ${y - 52} ${x + 134} ${y - 14}Q${x + 204} ${y - 8} ${x + 180} ${y + 26}` +
    `Q${x + 150} ${y + 56} ${x + 104} ${y + 38}Q${x + 60} ${y + 62} ${x + 10} ${y + 40}Q${x - 40} ${y + 64} ${x - 92} ${y + 40}Q${x - 150} ${y + 58} ${x - 186} ${y + 26}Z`;
  return `<path d="${d}" fill="#fdf5e8" stroke="${INK}" stroke-width="${LINE}" stroke-linejoin="round"/><path d="M${x - 120} ${y + 14}q30 -14 56 0M${x + 20} ${y + 10}q30 -14 60 2" fill="none" stroke="#f3d9cf" stroke-width="4" stroke-linecap="round"/>`;
}
/** The giant's face as a picture of a word ('reus'), in a box of 100. */
export function giantFace() {
  return `<g transform="translate(44 58) scale(0.5)">${giantHead(0.5, true)}</g>`;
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
    hand(minuteAngle(t), R * 0.86, R * 0.08, '#3b82f6') +
    hand(hourAngle(t), R * 0.55, R * 0.115, '#ff7a3d') +
    `<circle r="${r2(R * 0.09)}" fill="#ffc531" stroke="${INK}" stroke-width="${r2(Math.min(3, 3 / k))}"/>`;
  return at(x, y, k, b);
}
/** A looking glass at (zx, zy) with radius `zr` that shows the small clock at (x, y) big: its handle points at it. */
export function lens(zx, zy, zr, x, y, t) {
  const d = Math.hypot(x - zx, y - zy) || 1;
  const ux = (x - zx) / d;
  const uy = (y - zy) / d;
  const h0 = [zx + ux * zr * 1.08, zy + uy * zr * 1.08];
  const h1 = [zx + ux * Math.min(d - 30, zr * 1.75), zy + uy * Math.min(d - 30, zr * 1.75)];
  const line = `M${r2(h0[0])} ${r2(h0[1])}L${r2(h1[0])} ${r2(h1[1])}`;
  return (
    shadow(zx + 8, zy + 10, zr * 1.1, zr * 1.1) +
    `<path d="${line}" fill="none" stroke="${INK}" stroke-width="${r2(zr * 0.2 + 2 * LINE)}" stroke-linecap="round"/><path d="${line}" fill="none" stroke="#c98a5a" stroke-width="${r2(zr * 0.2)}" stroke-linecap="round"/>` +
    `<circle cx="${zx}" cy="${zy}" r="${r2(zr * 1.1)}" fill="#ffd166" stroke="${INK}" stroke-width="${LINE}"/>` +
    wallClock(zx, zy, zr * 0.98, t, { bare: true }) +
    `<circle cx="${zx}" cy="${zy}" r="${r2(zr * 0.98)}" fill="none" stroke="${INK}" stroke-width="3.4"/>`
  );
}
/** The same clock as a picture of its own (an answer to tap), in a box of 220. */
export function clockFace(t) {
  return `<svg viewBox="-110 -110 220 220" aria-hidden="true">${wallClock(0, 0, 100, t)}</svg>`;
}
