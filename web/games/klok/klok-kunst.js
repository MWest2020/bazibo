// Klok kijken, the pictures redrawn (flag 'klok-kunst'; Mark, 16 Dec 2026: "Die images zijn wat simplistisch").
// art.js draws these instead of its own while the flag is on; off, art.js draws exactly what it always drew.
// Our own drawings, in the house style: thick indigo outlines, the warm palette, flat shapes, nothing from a franchise.
// - The clock: a fuller alarm clock (bells on stems, feet, a light edge on the rim), dots for the minutes and pills
//   for the five minutes, 12, 3, 6 and 9 a little bigger, and hands that differ in shape as well as colour (colour
//   blind safe): a short, wide orange leaf for the hour that stops before the numbers, a long, slim blue arrow for
//   the minutes that reaches the minute marks. Same geometry as art.js: centre (100, 100), the same viewBox, the
//   same hand ids and classes, so dragging, setHands and the hint work unchanged; the hour hand reaches 44
//   (time.js HOUR_REACH 55 still separates the hands).
// - The small clocks (answers, cards): no bells, a bigger face, bigger numbers, thicker hands, the sun or moon as a
//   badge at the top right.
// - The daily rhythm: seven small scenes on a disc coloured by the time of day (no words in them).
// - The menu pictures, the digital clock, the alarm clock and the strip of the day: the same family of outlines.
// Drawings in code: no ids but the interactive hands', no url(#), no <use>, no style attributes.
import { hourAngle, minuteAngle, isDay, DAY_PARTS } from './time.js';

const INK = '#2b2370';
const RIM = '#5b4bdb';
const RIM_LIGHT = '#8f86e8';
const FACE = '#fffaf0';
const HOUR = '#ff7a3d';
const HOUR_DARK = '#e2581f';
const MINUTE = '#3b82f6';
const GOLD = '#ffc531';
const STEEL = '#d9dee8';
const FONT = 'font-family="ui-rounded, Nunito, system-ui, sans-serif"';

const f1 = (x) => Number(x.toFixed(2));
const polar = (r, deg, cx = 100, cy = 100) => [f1(cx + r * Math.sin((deg * Math.PI) / 180)), f1(cy - r * Math.cos((deg * Math.PI) / 180))];

// ---------- the clock ----------

function ticks2() {
  let s = '';
  for (let i = 0; i < 60; i++) {
    const deg = i * 6;
    if (i % 5) {
      const [x, y] = polar(79, deg);
      s += `<circle cx="${x}" cy="${y}" r="1.5" fill="#a79fe0"/>`;
      continue;
    }
    const quarter = i % 15 === 0;
    const [x1, y1] = polar(74, deg);
    const [x2, y2] = polar(81, deg);
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${quarter ? 4.4 : 3.2}" stroke-linecap="round"/>`;
  }
  return s;
}

function numbers2(r, size, big) {
  let s = '';
  for (let n = 1; n <= 12; n++) {
    const fs = n % 3 === 0 ? big : size;
    const [x, y] = polar(r, n * 30);
    // over the hands, with a halo in the face colour, so a hand never hides a number (as art.js)
    s += `<text x="${x}" y="${f1(y + fs * 0.36)}" text-anchor="middle" font-size="${fs}" font-weight="900" fill="${INK}" stroke="${FACE}" stroke-width="4" stroke-linejoin="round" paint-order="stroke" ${FONT}>${n}</text>`;
  }
  return s;
}

/** The hour hand pointing at 12: a short, wide leaf, its tip `tip` from the centre, `w` wide. */
function hourPath(tip, w) {
  const h = w / 2;
  const sh = f1(100 - tip * 0.62);
  const c = f1(100 - tip * 0.8);
  return `M${f1(100 - h * 0.78)} 104 L${f1(100 - h)} ${sh} Q${f1(100 - h)} ${c} 100 ${100 - tip} Q${f1(100 + h)} ${c} ${f1(100 + h)} ${sh} L${f1(100 + h * 0.78)} 104 Q100 111 ${f1(100 - h * 0.78)} 104 Z`;
}

/** The minute hand pointing at 12: a long, slim shaft `w` wide with an arrow head `head` wide, its tip `tip` out. */
function minutePath(tip, w, head) {
  const y = 100 - tip;
  const hb = f1(y + head * 0.95);
  const h = w / 2;
  return `M${f1(100 - h)} 106 V${hb} H${f1(100 - head / 2)} L100 ${y} L${f1(100 + head / 2)} ${hb} H${f1(100 + h)} V106 Q100 110 ${f1(100 - h)} 106 Z`;
}

/** How far the hands reach from the centre: the hour leaf's tip short of the numbers (at 56; 64 on a small clock), the
 *  minute arrow's head beyond them, on the minute marks. */
export const HANDS = Object.freeze({ big: Object.freeze({ hour: 44, minute: 79.5, numbers: 56 }), small: Object.freeze({ hour: 46, minute: 88, numbers: 64 }) });

function hands2(t, id, small) {
  const hid = id ? ` id="${id}-hour"` : '';
  const mid = id ? ` id="${id}-minute"` : '';
  // the minute arrow's head lies beyond the numbers, the hour leaf's tip inside them
  const hour = small ? hourPath(HANDS.small.hour, 21) : hourPath(HANDS.big.hour, 17);
  const minute = small ? minutePath(HANDS.small.minute, 7.5, 15) : minutePath(HANDS.big.minute, 5.8, 13);
  return (
    `<g class="klok-hand hour"${hid} transform="rotate(${hourAngle(t).toFixed(2)} 100 100)">` +
    `<path class="hit" d="M100 100 L100 46" stroke="transparent" stroke-width="30" stroke-linecap="round"/>` + // a wider grip
    `<path d="${hour}" fill="${HOUR}" stroke="${INK}" stroke-width="${small ? 3.6 : 3}" stroke-linejoin="round"/></g>` +
    `<g class="klok-hand minute"${mid} transform="rotate(${minuteAngle(t).toFixed(2)} 100 100)">` +
    `<path d="${minute}" fill="${MINUTE}" stroke="${INK}" stroke-width="${small ? 3.2 : 2.6}" stroke-linejoin="round"/></g>`
  );
}

const cap2 = (r) => `<circle cx="100" cy="100" r="${r}" fill="${GOLD}" stroke="${INK}" stroke-width="3"/><circle cx="${f1(100 - r * 0.33)}" cy="${f1(100 - r * 0.33)}" r="${f1(r * 0.24)}" fill="#fff6d6"/>`;

function bells2() {
  const part = (deg, d, shape) => {
    const [x, y] = polar(d, deg);
    return `<g transform="translate(${x} ${y}) rotate(${deg})">${shape}</g>`;
  };
  // in each part's own frame -y points away from the centre: a gold dome on a short stem that goes in behind the rim,
  // feet with their round end outward
  const bell =
    `<path d="M-3.5 4 h7 v18 h-7 z" fill="${INK}"/>` +
    `<path d="M-22 6 a22 20 0 0 1 44 0 q0 3 -3 3 h-38 q-3 0 -3 -3 z" fill="${GOLD}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M-12 -5 a13 12 0 0 1 9 -6" fill="none" stroke="#fff6d6" stroke-width="3.4" stroke-linecap="round"/>` +
    `<circle cx="0" cy="-15.5" r="3.6" fill="${GOLD}" stroke="${INK}" stroke-width="2.4"/>`;
  const foot = `<path d="M-11 8 h22 l-3 -17 a4.5 4.5 0 0 0 -4.5 -3.5 h-7 a4.5 4.5 0 0 0 -4.5 3.5 z" fill="${RIM}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  return part(-40, 112, bell) + part(40, 112, bell) + part(-148, 100, foot) + part(148, 100, foot);
}

function badge(day, cx, cy, r) {
  if (day) {
    let rays = '';
    for (let i = 0; i < 8; i++) {
      const [x1, y1] = polar(r * 0.55, i * 45, cx, cy);
      const [x2, y2] = polar(r * 0.75, i * 45, cx, cy);
      rays += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${HOUR}" stroke-width="${f1(r * 0.14)}" stroke-linecap="round"/>`;
    }
    return `<g class="klok-daypart" data-day="1"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff3c4" stroke="${INK}" stroke-width="3"/>${rays}<circle cx="${cx}" cy="${cy}" r="${f1(r * 0.38)}" fill="${GOLD}" stroke="${INK}" stroke-width="2"/></g>`;
  }
  const R = r * 0.56;
  const mx = cx - r * 0.1;
  const my = cy + r * 0.05;
  return (
    `<g class="klok-daypart" data-day="0"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#3b3486" stroke="${INK}" stroke-width="3"/>` +
    `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(R)}" fill="${GOLD}" stroke="${INK}" stroke-width="1.6"/>` +
    `<circle cx="${f1(mx + R * 0.5)}" cy="${f1(my - R * 0.38)}" r="${f1(R * 0.8)}" fill="#3b3486"/>` +
    `${star(f1(cx + r * 0.42), f1(cy - r * 0.38), f1(r * 0.15))}</g>`
  );
}

/** The sun (day) or moon (night) badge on top of the big clock, between the bells. */
export const dayPartSvg2 = (day) => badge(day, 100, -4, 18);

/** The clock, redrawn: the same viewBox and centre as art.js's clockSvg. */
export function clockSvg2(t, { id = '', dayPart = false, small = false, cls = '' } = {}) {
  if (small) {
    // answers and cards: no bells, the face as big as the box allows, big numbers, thick hands
    return (
      `<svg class="klok-svg ${cls}" viewBox="-10 -24 220 238" aria-hidden="true">` +
      `<circle cx="100" cy="100" r="104" fill="${RIM}" stroke="${INK}" stroke-width="4"/>` +
      `<path d="M${polar(98, -62).join(' ')} A98 98 0 0 1 ${polar(98, -18).join(' ')}" fill="none" stroke="${RIM_LIGHT}" stroke-width="5" stroke-linecap="round"/>` +
      `<circle cx="100" cy="100" r="92" fill="${FACE}" stroke="${INK}" stroke-width="3"/>` +
      hands2(t, '', true) +
      numbers2(HANDS.small.numbers, 21, 21) +
      cap2(10) +
      (dayPart ? badge(isDay(t), 178, 2, 24) : '') +
      `</svg>`
    );
  }
  return (
    `<svg class="klok-svg ${cls}" viewBox="-10 -24 220 238" aria-hidden="true">` +
    bells2() +
    `<circle cx="100" cy="100" r="97" fill="${RIM}" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M${polar(91.5, -64).join(' ')} A91.5 91.5 0 0 1 ${polar(91.5, -20).join(' ')}" fill="none" stroke="${RIM_LIGHT}" stroke-width="4.5" stroke-linecap="round"/>` +
    `<circle cx="100" cy="100" r="86" fill="${FACE}" stroke="${INK}" stroke-width="2.5"/>` +
    `<circle cx="100" cy="100" r="82.5" fill="none" stroke="#f1ecff" stroke-width="4"/>` +
    ticks2() +
    hands2(t, id, false) +
    numbers2(HANDS.big.numbers, 17, 19) +
    cap2(8.5) +
    `<g class="klok-daypart-slot">${dayPart ? dayPartSvg2(isDay(t)) : ''}</g>` +
    `</svg>`
  );
}

// ---------- the menu pictures ----------

function miniClock(cx, cy, minDeg, hourDeg) {
  let dots = '';
  for (const d of [0, 90, 180, 270]) {
    const [x, y] = polar(12.5, d, cx, cy);
    dots += `<circle cx="${x}" cy="${y}" r="1.6" fill="${INK}"/>`;
  }
  const [mx, my] = polar(12, minDeg, cx, cy);
  const [hx, hy] = polar(8, hourDeg, cx, cy);
  return (
    `<circle cx="${cx}" cy="${cy}" r="20" fill="${RIM}" stroke="${INK}" stroke-width="2.5"/><circle cx="${cx}" cy="${cy}" r="15.5" fill="${FACE}"/>${dots}` +
    `<path d="M${cx} ${cy} L${mx} ${my}" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/><path d="M${cx} ${cy} L${mx} ${my}" stroke="${MINUTE}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M${cx} ${cy} L${hx} ${hy}" stroke="${INK}" stroke-width="6.6" stroke-linecap="round"/><path d="M${cx} ${cy} L${hx} ${hy}" stroke="${HOUR}" stroke-width="4" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${cy}" r="2.6" fill="${GOLD}" stroke="${INK}" stroke-width="1.4"/>`
  );
}

function bell(x, deg, cls) {
  return (
    `<g class="klok-bell ${cls}"><g transform="translate(${x} 0) rotate(${deg})">` +
    `<path d="M-19 6 a19 18 0 0 1 38 0 q0 3 -3 3 h-32 q-3 0 -3 -3 z" fill="${HOUR}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<circle cx="0" cy="-14" r="3.8" fill="${HOUR}" stroke="${INK}" stroke-width="2.4"/>` +
    `<path d="M-10 -4 a11 10 0 0 1 8 -5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" opacity="0.85"/></g></g>`
  );
}

/** Two bells with a hammer between them, centred on (cx, cy), scaled by s (the alarm clock's top). */
function alarmBells2(cx, cy, s = 1) {
  return (
    `<g transform="translate(${cx} ${cy}) scale(${s})">` +
    bell(-52, -20, 'left') +
    bell(52, 20, 'right') +
    `<path d="M0 10 v-18" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><circle cx="0" cy="-11" r="5.6" fill="${GOLD}" stroke="${INK}" stroke-width="2.6"/>` +
    `</g>`
  );
}

export function modeSvg2(mode) {
  const open = '<svg viewBox="0 0 70 52" aria-hidden="true">';
  if (mode === 'set') {
    // a clock with a round arrow: turn the hands
    return (
      `${open}<path d="M53 15 A26 26 0 0 1 49 44" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M53.7 47.7 L44.3 40.3 L44.1 50.3 Z" fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` +
      `<path d="M53 15 A26 26 0 0 1 49 44" fill="none" stroke="${GOLD}" stroke-width="3.6" stroke-linecap="round"/><path d="M53.7 47.7 L44.3 40.3 L44.1 50.3 Z" fill="${GOLD}"/>` +
      `${miniClock(27, 27, 0, 120)}</svg>`
    );
  }
  if (mode === 'read') {
    // a clock and a speech balloon with a question mark (drawn, not a letter)
    return (
      `${open}${miniClock(24, 28, 0, 240)}` +
      `<path d="M47 6 h14 a6 6 0 0 1 6 6 v12 a6 6 0 0 1 -6 6 h-8 l-6 6 v-6 a6 6 0 0 1 -6 -6 v-12 a6 6 0 0 1 6 -6 z" fill="${GOLD}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
      `<path d="M50.5 13.5 a4.5 4.5 0 1 1 6 4.2 q-2 0.8 -2 3" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/><circle cx="54.5" cy="25" r="1.7" fill="${INK}"/></svg>`
    );
  }
  if (mode === 'alarm') {
    return (
      `${open}${alarmBells2(35, 13, 0.4)}<rect x="6" y="13" width="58" height="34" rx="11" fill="${GOLD}" stroke="${INK}" stroke-width="2.5"/>` +
      `<rect x="11" y="18" width="48" height="23" rx="5" fill="${FACE}" stroke="${INK}" stroke-width="1.6"/><g transform="translate(14.5 20.5) scale(0.17)">${digits2('07:00')}</g></svg>`
    );
  }
  if (mode === 'dig') {
    return (
      `${open}<rect x="3" y="9" width="64" height="34" rx="9" fill="${RIM}" stroke="${INK}" stroke-width="2.5"/><path d="M10 12.5 h30" stroke="${RIM_LIGHT}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<rect x="8" y="15" width="54" height="23" rx="5" fill="${FACE}" stroke="${INK}" stroke-width="1.6"/><g transform="translate(12.5 17.5) scale(0.19)">${digits2('12:30')}</g></svg>`
    );
  }
  // the daily rhythm: day and night in one round picture, on a hill
  return (
    `${open}<path d="M35 5 A21 21 0 0 0 35 47 Z" fill="#ffe7a3"/><path d="M35 5 A21 21 0 0 1 35 47 Z" fill="#3b3486"/>` +
    `<circle cx="27" cy="23" r="5" fill="${GOLD}" stroke="${INK}" stroke-width="1.8"/>` +
    `<path d="M27 14.5 v-2.2 M19.5 23 h-2.2 M21.6 17.6 l-1.6 -1.6 M32.4 17.6 l1.6 -1.6" stroke="${HOUR}" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M45 14 a7 7 0 1 0 5 11 a5.5 5.5 0 1 1 -5 -11 z" fill="${GOLD}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>${star(49, 30, 2.2)}` +
    `<path d="M17.4 37.5 Q35 30 52.6 37.5 A21 21 0 0 1 17.4 37.5 Z" fill="#7cc46f"/><path d="M17.4 37.5 Q35 30 52.6 37.5" fill="none" stroke="${INK}" stroke-width="2"/>` +
    `<circle cx="35" cy="26" r="21" fill="none" stroke="${INK}" stroke-width="2.5"/></svg>`
  );
}

// ---------- the daily rhythm: seven scenes ----------

const O = (w = 2.4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const disc = (fill) => `<circle cx="40" cy="36" r="33" fill="${fill}"/>`;
/** The part of the disc below y (a table, a floor, the ground). */
function band(y, fill) {
  const dx = f1(Math.sqrt(33 * 33 - (y - 36) ** 2));
  return `<path d="M${f1(40 - dx)} ${y} H${f1(40 + dx)} A33 33 0 0 1 ${f1(40 - dx)} ${y} Z" fill="${fill}"/>`;
}
/** A hill: the part of the disc below a curve from y at the edges up to `top` in the middle. */
function hill(y, top, fill) {
  const dx = f1(Math.sqrt(33 * 33 - (y - 36) ** 2));
  const curve = `M${f1(40 - dx)} ${y} Q40 ${top} ${f1(40 + dx)} ${y}`;
  return `<path d="${curve} A33 33 0 0 1 ${f1(40 - dx)} ${y} Z" fill="${fill}"/><path d="${curve}" fill="none" ${O()}/>`;
}
function sun(cx, cy, r) {
  let rays = '';
  for (let i = 0; i < 8; i++) {
    const [x1, y1] = polar(r + 2.5, i * 45, cx, cy);
    const [x2, y2] = polar(r + 5, i * 45, cx, cy);
    rays += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${HOUR}" stroke-width="2" stroke-linecap="round"/>`;
  }
  return `${rays}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${GOLD}" ${O(1.8)}/>`;
}
const star = (cx, cy, r) => `<path d="M${cx} ${cy - r} Q${cx + r * 0.22} ${cy - r * 0.22} ${cx + r} ${cy} Q${cx + r * 0.22} ${cy + r * 0.22} ${cx} ${cy + r} Q${cx - r * 0.22} ${cy + r * 0.22} ${cx - r} ${cy} Q${cx - r * 0.22} ${cy - r * 0.22} ${cx} ${cy - r} Z" fill="${GOLD}"/>`;
const steam = (x, y) => `<path d="M${x} ${y} q-2 -3 0 -6 q2 -3 0 -6" fill="none" stroke="#9a92d8" stroke-width="2.4" stroke-linecap="round"/>`;

// to bed: a bed with a pillow and a duvet, the moon and stars in the night sky
const BED =
    disc('#3b3486') +
    `<path d="M57 9 a9 9 0 1 0 8 14 a7 7 0 1 1 -8 -14 z" fill="${GOLD}" ${O(1.6)}/>` +
    star(22, 15, 3.2) +
    star(33, 24, 2.2) +
    star(44, 12, 2.6) +
    band(58, '#6a5fd6') +
    `<rect x="10" y="26" width="11" height="36" rx="4" fill="${HOUR}" ${O()}/><circle cx="15.5" cy="31" r="1.6" fill="${GOLD}"/>` +
    `<rect x="60" y="38" width="10" height="24" rx="3.5" fill="${HOUR}" ${O()}/>` +
    `<rect x="16" y="50" width="48" height="7" rx="2" fill="${HOUR_DARK}" ${O(2.2)}/>` +
    `<ellipse cx="27" cy="44" rx="6.5" ry="4.2" fill="#fff" ${O(2.2)}/>` +
    `<path d="M31 42 Q46 37 63 41 V52 H31 Z" fill="${MINUTE}" ${O(2.2)}/>` +
    `<path d="M31 42 Q46 37 63 41 V45 Q46 41 31 46 Z" fill="#fff3d6" ${O(1.8)}/>` +
    `<circle cx="42" cy="49" r="1.1" fill="${GOLD}"/><circle cx="50" cy="47.5" r="1.1" fill="${GOLD}"/><circle cx="57" cy="49.5" r="1.1" fill="${GOLD}"/>`;

export const SCENES = Object.freeze({
  // breakfast: a bowl of porridge with berries and a spoon, a mug of milk, the morning sun
  breakfast:
    disc('#ffe3a1') +
    sun(17, 16, 5.5) +
    band(50, '#f2c27a') +
    `<path d="M31 42 L42 26" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/><path d="M31 42 L42 26" stroke="${STEEL}" stroke-width="3.2" stroke-linecap="round"/>` +
    `<rect x="19" y="54" width="12" height="3.5" rx="1.5" fill="${HOUR}" ${O(2)}/>` +
    `<path d="M9 43 H41 A16 13 0 0 1 9 43 Z" fill="${HOUR}" ${O()}/><path d="M14.5 49 H35.5" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>` +
    `<ellipse cx="25" cy="43" rx="16" ry="4" fill="#fff3d6" ${O(2.2)}/>` +
    `<circle cx="19" cy="42" r="2.4" fill="${MINUTE}" ${O(1.2)}/><circle cx="25" cy="41.3" r="2.4" fill="#e84a5f" ${O(1.2)}/><circle cx="31" cy="42.2" r="2.3" fill="${MINUTE}" ${O(1.2)}/>` +
    steam(53, 32) +
    steam(59, 32) +
    `<path d="M63.5 40 h2 a5 5 0 0 1 0 10 h-2" fill="none" ${O()}/>` +
    `<rect x="48" y="36" width="16" height="19" rx="3.5" fill="#fff"/><rect x="48" y="42" width="16" height="5" fill="#8fc3ff"/><rect x="48" y="36" width="16" height="19" rx="3.5" fill="none" ${O()}/>`,
  // school: a school bag with a pencil and a notebook sticking out, a cloud in the sky, on the grass
  school:
    disc('#d6eeff') +
    `<path d="M8.5 35 a3.5 3.5 0 0 1 2.5 -6 a5 5 0 0 1 9 -1 a3.5 3.5 0 0 1 1 7 z" fill="#fff"/>` +
    band(56, '#a8dc8f') +
    `<g transform="rotate(14 54 22)"><rect x="48" y="11" width="13" height="18" rx="2" fill="#7cc46f" ${O(2.2)}/><path d="M51 16 h7" ${O(1.6)}/></g>` +
    `<g transform="rotate(-16 27 18)"><rect x="24" y="8" width="6" height="18" fill="${GOLD}" ${O(2)}/><path d="M24 8 L27 1.5 L30 8 Z" fill="#f6d9a8" ${O(2)}/></g>` +
    `<path d="M33 22 v-5 a7 6 0 0 1 14 0 v5" fill="none" stroke="${INK}" stroke-width="3"/>` +
    `<rect x="21" y="20" width="38" height="41" rx="11" fill="${HOUR}" ${O(2.6)}/>` +
    `<path d="M21 33 v-2 a11 11 0 0 1 11 -11 h16 a11 11 0 0 1 11 11 v2 q-19 9 -38 0 z" fill="${HOUR_DARK}" ${O()}/>` +
    `<rect x="28" y="34" width="5" height="7" rx="1.5" fill="${GOLD}" ${O(1.8)}/><rect x="47" y="34" width="5" height="7" rx="1.5" fill="${GOLD}" ${O(1.8)}/>` +
    `<rect x="28" y="45" width="24" height="12" rx="4" fill="${GOLD}" ${O(2.2)}/><path d="M31 49.5 H47" ${O(1.6)}/><circle cx="48.5" cy="49.5" r="1.7" fill="${INK}"/>`,
  // lunch: a sandwich on a plate (bread, lettuce, cheese, tomato, bread), and an apple
  lunch:
    disc('#e2f4d2') +
    band(50, '#f2c27a') +
    `<ellipse cx="29" cy="57" rx="21" ry="5.5" fill="#fff" ${O(2.2)}/><ellipse cx="29" cy="56.5" rx="14" ry="3" fill="none" stroke="#b9dcff" stroke-width="1.6"/>` +
    `<rect x="12" y="48" width="34" height="7" rx="3" fill="#f0bd6a" ${O(2.2)}/>` +
    `<path d="M11 48 q2.5 -3 5 0 q2.5 -3 5 0 q2.5 -3 5 0 q2.5 -3 5 0 q2.5 -3 5 0 q2.5 -3 5 0 q2.5 -3 5 0 V44 H11 Z" fill="#7cc46f" ${O(1.8)}/>` +
    `<rect x="14" y="40.5" width="30" height="4.5" rx="2" fill="#ff6b5b" ${O(1.8)}/>` +
    `<path d="M13 39.5 H45 V41.5 L42 46.5 L39 41.5 H13 Z" fill="#ffd34d" ${O(1.8)}/>` +
    `<path d="M12 41 V36 a6 6 0 0 1 6 -6 h22 a6 6 0 0 1 6 6 V41 Z" fill="#f0bd6a" ${O(2.2)}/><path d="M16 38.5 V36.5 a3.5 3.5 0 0 1 3.5 -3.5 h19 a3.5 3.5 0 0 1 3.5 3.5 V38.5 Z" fill="#fff4d8"/>` +
    `<path d="M60 40 c-4 -3 -11 -1 -11 6 c0 6 5 11 8 10 c1 0 2 -1 3 -1 c1 0 2 1 3 1 c3 1 8 -4 8 -10 c0 -7 -7 -9 -11 -6 z" fill="#ff6b5b" ${O(2.2)}/>` +
    `<path d="M53.5 44 a5 5 0 0 1 3 -3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M60 40 q0 -4 2 -6" fill="none" ${O(2)}/><path d="M61.5 35.5 q5 -5 9 -2 q-4 4 -9 2 z" fill="#7cc46f" ${O(1.6)}/>`,
  // playing outside: a ball bouncing over a hill with daisies, a kite and the sun
  play:
    disc('#bfe3ff') +
    sun(60, 15, 5.5) +
    `<path d="M20 27 q-4 6 2 10 q5 4 -1 11" fill="none" ${O(1.4)}/><path d="M19 33 l-3 -2 v4 z M21 40 l3 -2 v4 z" fill="${GOLD}" ${O(1.2)}/>` +
    `<path d="M20 7 L27 16 L20 27 L13 16 Z" fill="${HOUR}" ${O(2)}/><path d="M20 7 V27 M13 16 H27" ${O(1.3)}/>` +
    hill(50, 38, '#8fd17a') +
    `<ellipse cx="44" cy="48" rx="6" ry="1.5" fill="#5fa84e"/>` +
    `<path d="M31.5 27 q-3 3 -1.5 7 M28.5 31 q-2 2 -1 5" fill="none" ${O(1.6)}/>` +
    `<g transform="translate(44 30)"><circle r="10" fill="#fff"/><path d="M0 -10 a10 10 0 0 1 8.66 5 L0 0 z" fill="#ff7a6b"/><path d="M8.66 5 a10 10 0 0 1 -8.66 5 L0 0 z" fill="${MINUTE}"/><path d="M-8.66 5 a10 10 0 0 1 0 -10 L0 0 z" fill="${GOLD}"/><circle r="10" fill="none" ${O(2.2)}/><circle r="2.2" fill="#fff" ${O(1.4)}/></g>` +
    [[20, 56], [56, 56], [34, 61]].map(([x, y]) => [0, 72, 144, 216, 288].map((d) => { const [px, py] = polar(1.9, d, x, y); return `<circle cx="${px}" cy="${py}" r="1.35" fill="#fff"/>`; }).join('') + `<circle cx="${x}" cy="${y}" r="1.1" fill="${GOLD}"/>`).join(''),
  // dinner: a plate of spaghetti with tomato sauce and a basil leaf, broccoli, steam, a fork on a napkin, the first stars
  dinner:
    disc('#ffcfae') +
    star(61, 14, 3.6) +
    star(19, 19, 2.4) +
    band(50, '#f2c27a') +
    `<rect x="58" y="45" width="13" height="13" rx="2" transform="rotate(-10 64.5 51.5)" fill="${RIM_LIGHT}" ${O(2)}/>` +
    `<g transform="rotate(10 65 48)"><path d="M65 59 V44 M61.8 44 V37.5 M65 44 V37.5 M68.2 44 V37.5 M61.8 44 Q65 47 68.2 44" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/><path d="M65 59 V44 M61.8 44 V37.5 M65 44 V37.5 M68.2 44 V37.5 M61.8 44 Q65 47 68.2 44" fill="none" stroke="${STEEL}" stroke-width="1.8" stroke-linecap="round"/></g>` +
    `<ellipse cx="31" cy="54" rx="22" ry="7.5" fill="#fff" ${O()}/><ellipse cx="31" cy="54" rx="15" ry="4.5" fill="#fff6e3" stroke="#8fc3ff" stroke-width="1.8"/>` +
    `<path d="M19 54 q1 -11 12 -12 q10 0 12 12 z" fill="#ffd34d" ${O(2.2)}/><path d="M22 51 q2 -3 4 0 q2 3 4 0 q2 -3 4 0 q2 3 4 0" fill="none" stroke="#e0a020" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M22.5 47 q3 -5 8 -4.5 q6 -1.5 9 4 q-2 2.5 -5 1.5 q-3 2 -6 0 q-3 1.5 -6 -1 z" fill="#e84a3c" ${O(1.8)}/>` +
    `<path d="M31 43.5 q3 -4 6 -2.5 q-2 3 -6 2.5 z" fill="#5fb34e" ${O(1.2)}/>` +
    `<path d="M45.5 55.5 v-4.5 h3 v4.5 z" fill="#4f9a3f" ${O(1.4)}/><circle cx="44.5" cy="49.5" r="2.8" fill="#5fb34e" ${O(1.5)}/><circle cx="49.5" cy="49.5" r="2.8" fill="#5fb34e" ${O(1.5)}/><circle cx="47" cy="46.5" r="3" fill="#5fb34e" ${O(1.5)}/>` +
    steam(27, 38) +
    steam(34, 37),
  // a bath full of foam with a duck in it, the tap, bubbles going up
  bath:
    disc('#e3dcff') +
    band(60, '#c9bff5') +
    `<path d="M13 40 V21 a5 5 0 0 1 10 0 V23" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M13 40 V21 a5 5 0 0 1 10 0 V23" fill="none" stroke="${STEEL}" stroke-width="2.6" stroke-linecap="round"/>` +
    `<rect x="9.5" y="29" width="7" height="3.6" rx="1.8" fill="${STEEL}" ${O(1.5)}/>` +
    `<path d="M23 25.5 q-1.6 2.4 0 3.4 q1.6 -1 0 -3.4 z" fill="${MINUTE}"/>` +
    [[22, 36, 6], [31, 32, 7.5], [41, 34, 6.5], [62, 36, 5.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" stroke="${INK}" stroke-width="3.6"/>`).join('') +
    [[22, 36, 6], [31, 32, 7.5], [41, 34, 6.5], [62, 36, 5.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('') +
    `<ellipse cx="51" cy="33.5" rx="7" ry="5" fill="${GOLD}" ${O(1.8)}/><path d="M47.5 33 q3 2.5 6 0" fill="none" ${O(1.4)}/>` +
    `<circle cx="55" cy="26.5" r="4.2" fill="${GOLD}" ${O(1.8)}/><path d="M58.8 26 l4 1 l-4 1.8 z" fill="${HOUR}" ${O(1.2)}/><circle cx="56" cy="25.4" r="0.9" fill="${INK}"/>` +
    `<circle cx="21" cy="60" r="3" fill="${GOLD}" ${O(1.8)}/><circle cx="59" cy="60" r="3" fill="${GOLD}" ${O(1.8)}/>` +
    `<path d="M11 42.5 H69 V45 a14 13 0 0 1 -14 13 H25 a14 13 0 0 1 -14 -13 Z" fill="#fff" ${O()}/><path d="M14 47.5 H66" stroke="#b9dcff" stroke-width="2.4" stroke-linecap="round"/>` +
    `<rect x="8" y="37" width="64" height="5.5" rx="2.75" fill="#fff" ${O()}/>` +
    `<circle cx="66" cy="24" r="2.6" fill="#fff" stroke="#8fc3ff" stroke-width="1.4"/><circle cx="61" cy="17" r="1.8" fill="#fff" stroke="#8fc3ff" stroke-width="1.4"/><circle cx="69.5" cy="30" r="1.5" fill="#fff" stroke="#8fc3ff" stroke-width="1.2"/>`,
  bed: BED,
  // ---- the daily rhythm in three parts (time.js DAY_ACTIVITIES; Mark, 17 Dec 2026: "Dagritme is 10 tekeningen
  // waarvan 4 hetzelfde?"): eight more scenes, each built around one thing no other scene has ----
  // getting up: the curtains open on a window with the sun coming up over a hill, the slippers lying flat on the floor
  wake:
    disc('#ffe0b8') +
    band(58, '#e8b77a') +
    `<path d="M9.5 58 H70.5" ${O(2)}/>` +
    `<rect x="19" y="10" width="42" height="34" rx="3" fill="#fff" ${O()}/><rect x="23" y="14" width="34" height="26" fill="#fff0b3"/>` +
    sun(46, 29, 6.5) +
    `<path d="M23 34 Q40 24 57 34 V40 H23 Z" fill="#8fd17a"/><path d="M23 34 Q40 24 57 34" fill="none" ${O(2)}/>` +
    `<rect x="23" y="14" width="34" height="26" fill="none" ${O(2)}/>` +
    `<rect x="16" y="43" width="48" height="4.5" rx="2" fill="#fff" ${O(2.2)}/>` +
    `<path d="M10 7.5 H70" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M12 8 H25 Q19 21 22 27 Q18 37 24 47 H12 Z" fill="${HOUR}" ${O(2.2)}/><path d="M68 8 H55 Q61 21 58 27 Q62 37 56 47 H68 Z" fill="${HOUR}" ${O(2.2)}/>` +
    `<rect x="17.5" y="25" width="6" height="4" rx="2" fill="${GOLD}" ${O(1.6)}/><rect x="56.5" y="25" width="6" height="4" rx="2" fill="${GOLD}" ${O(1.6)}/>` +
    [22.5, 40.5].map((x) => `<path d="M${x + 4.5} 63 q1.5 -7 8 -7 q4.8 0 4.8 7 z" fill="${MINUTE}" ${O(2.2)}/><path d="M${x + 8} 59.3 q2.4 -1.6 5 -0.6" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>` +
      `<rect x="${x}" y="62.5" width="17" height="3.6" rx="1.8" fill="#fff" ${O(2.2)}/>`).join(''),
  // the fruit break (het tienuurtje): a pear, a bunch of grapes and a banana on a cutting board
  fruit:
    disc('#fff1b8') +
    band(50, '#f2c27a') +
    `<rect x="9" y="50" width="62" height="11" rx="5.5" fill="#e8b77a" ${O()}/><circle cx="64" cy="55.5" r="2" fill="#f2c27a" ${O(1.6)}/><path d="M14 53.5 H56" stroke="#f2cf98" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M22 19 c-3 0 -4 5 -4 8 c0 3 -7 6 -7 13 c0 6 5 10 11 10 c6 0 11 -4 11 -10 c0 -7 -7 -10 -7 -13 c0 -3 -1 -8 -4 -8 z" fill="#a8d86e" ${O(2.2)}/>` +
    `<path d="M22 19 q1 -4 3 -6" fill="none" ${O(2)}/><path d="M24 15 q5 -3 8 0 q-4 3 -8 0 z" fill="#5fb34e" ${O(1.4)}/>` +
    `<path d="M15 37 a5 6 0 0 1 3 -4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M55 15 q1 4 -1 7" fill="none" ${O(2)}/><path d="M56 17 q5 -4 9 -1 q-4 4 -9 1 z" fill="#5fb34e" ${O(1.4)}/>` +
    [[48, 24], [56, 23], [64, 26], [45, 31], [53, 31], [61, 32], [49, 38], [57, 38], [53, 45]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4" fill="#9b6ad8" ${O(1.8)}/>`).join('') +
    `<circle cx="46.5" cy="22.5" r="1.2" fill="#fff"/><circle cx="43.5" cy="29.5" r="1.2" fill="#fff"/>` +
    `<path d="M57.5 45 L63.5 41" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/><path d="M57.5 45 L63.5 41" stroke="#8a6a2a" stroke-width="2.6" stroke-linecap="round"/>` +
    `<path d="M21.5 45 C22.5 61 50 65 60 46 L56.5 44 C49 54 31 55 24.5 44 Z" fill="#ffd84a" ${O(2.4)}/>` +
    `<path d="M24.5 50.5 C31 57.5 46 58 54 51" fill="none" stroke="#e8a92a" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M23 44.6 L21.6 42" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/><path d="M23 44.6 L21.6 42" stroke="#5a3a1a" stroke-width="1.8" stroke-linecap="round"/><path d="M28 51.5 q4 3 8 3.5" fill="none" stroke="#fff6c2" stroke-width="1.8" stroke-linecap="round"/>`,
  // crafts: on the table a painted rainbow, a palette of colours and a jar of water with two brushes in it
  crafts:
    disc('#ffd6e4') +
    band(34, '#f2c27a') +
    `<path d="M7.6 34 H72.4" ${O(2)}/>` +
    `<path d="M15 6 L20 30" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/><path d="M15 6 L20 30" stroke="#ff9f43" stroke-width="3" stroke-linecap="round"/><path d="M13.5 2 q3 -0.5 3.5 4 l-2.6 0.5 q-2 -2 -0.9 -4.5 z" fill="#e84a5f" ${O(1.6)}/>` +
    `<path d="M28 9 L24 30" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/><path d="M28 9 L24 30" stroke="#7cc46f" stroke-width="3" stroke-linecap="round"/><path d="M29.5 5 q-3 -0.5 -3.6 4 l2.6 0.5 q2 -2 1 -4.5 z" fill="${MINUTE}" ${O(1.6)}/>` +
    `<path d="M12 20 H32 L30 41 q0 3 -3 3 H17 q-3 0 -3 -3 Z" fill="#cdeeff" ${O(2.4)}/><path d="M13.3 28 H30.7 L30 41 q0 3 -3 3 H17 q-3 0 -3 -3 Z" fill="#8fd0f5"/><path d="M12 20 H32 L30 41 q0 3 -3 3 H17 q-3 0 -3 -3 Z" fill="none" ${O(2.4)}/>` +
    `<path d="M16.5 31 V40" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M41 35 c-1 -8 9 -12 17 -11 c9 2 11 8 7 12 c-3 3 -8 0 -9 4 c-1 4 -4 5 -8 4.5 c-5 -1 -7 -4 -7 -9.5 z" fill="#f0bd6a" ${O(2.4)}/>` +
    `<circle cx="48" cy="31" r="2.8" fill="#ff6b5b" ${O(1.3)}/><circle cx="55" cy="28" r="2.8" fill="${MINUTE}" ${O(1.3)}/><circle cx="62" cy="30" r="2.8" fill="${GOLD}" ${O(1.3)}/><circle cx="48" cy="38.5" r="2.6" fill="#7cc46f" ${O(1.3)}/>` +
    `<path d="M20 47 L54 45 L56 66 L22 67.5 Z" fill="#fff" ${O()}/>` +
    `<g transform="rotate(-3 38 62)">` +
    [['#ff6b5b', 11], [GOLD, 8.5], ['#7cc46f', 6], [MINUTE, 3.5]].map(([c, r]) => `<path d="M${38 - r} 63 A${r} ${r} 0 0 1 ${38 + r} 63" fill="none" stroke="${c}" stroke-width="2.6"/>`).join('') +
    `</g>`,
  // gym class: wall bars with a hoop leaning on them, a gym bench and a traffic cone on the wooden floor of the gym
  gym:
    disc('#c6dafb') +
    band(50, '#e8b77a') +
    `<path d="M7.3 50 H72.7" ${O(2)}/><path d="M12 58 H68 M18 65 H62" stroke="#c98a4b" stroke-width="1.6" stroke-linecap="round"/>` +
    `<rect x="11" y="8" width="4.5" height="44" rx="2" fill="#d89a54" ${O(2)}/><rect x="29" y="8" width="4.5" height="44" rx="2" fill="#d89a54" ${O(2)}/>` +
    [14, 21, 28, 35, 42].map((y) => `<path d="M15.5 ${y} H29" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><path d="M15.5 ${y} H29" stroke="#f2c27a" stroke-width="2"/>`).join('') +
    `<ellipse cx="38" cy="37" rx="8" ry="13" transform="rotate(-14 38 37)" fill="none" stroke="${INK}" stroke-width="5"/><ellipse cx="38" cy="37" rx="8" ry="13" transform="rotate(-14 38 37)" fill="none" stroke="#ff6b5b" stroke-width="2.4"/>` +
    `<path d="M48 48 l-2.5 11 h4.5 l2 -11 z M67 48 l2.5 11 h-4.5 l-2 -11 z" fill="#c98a4b" ${O(2)}/>` +
    `<rect x="44" y="43" width="28" height="5.5" rx="2" fill="#d89a54" ${O(2.2)}/><path d="M47 45.7 H69" stroke="#f2c27a" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M17 66 L21.5 52 h3 L29 66 z" fill="#ff9f43" ${O(2.2)}/><path d="M20.4 60 H25.6" stroke="#fff" stroke-width="3"/><rect x="14" y="64.5" width="18" height="3.5" rx="1.2" fill="#ff9f43" ${O(2)}/>`,
  // the swimming lesson: a pool with a ladder, a swim ring floating on the waves and a lane rope
  swim:
    disc('#c9f0ff') +
    `<path d="M10 22 H70 M14 14 H66" stroke="#9ed8f0" stroke-width="1.6"/><path d="M28 6 V22 M44 6 V22 M60 14 V22 M20 14 V22 M52 6 V14 M36 14 V22" stroke="#9ed8f0" stroke-width="1.6"/>` +
    band(32, '#fff') +
    band(37, '#4aa8f5') +
    `<path d="M7 37 H73" ${O(2.4)}/>` +
    `<path d="M11 44 q3.5 -2.5 7 0 t7 0 t7 0 t7 0 t7 0 t7 0 t7 0 t7 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M16 56 Q40 60 64 56" fill="none" stroke="${INK}" stroke-width="1.6"/>` +
    [19, 26, 33, 40, 47, 54, 61].map((x, k) => `<circle cx="${x}" cy="${f1(56 + 4 * (1 - ((x - 40) / 24) ** 2))}" r="3" fill="${k % 2 ? '#fff' : '#ff6b5b'}" ${O(1.4)}/>`).join('') +
    `<path d="M54 52 V25 a6 6 0 0 1 12 0 M63 52 V25 a6 6 0 0 0 -2.5 -5" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M54 52 V25 a6 6 0 0 1 12 0 M63 52 V25 a6 6 0 0 0 -2.5 -5" fill="none" stroke="${STEEL}" stroke-width="3" stroke-linecap="round"/>` +
    `<rect x="54" y="33" width="9" height="3.6" rx="1" fill="${STEEL}" ${O(1.6)}/><rect x="54" y="42" width="9" height="3.6" rx="1" fill="${STEEL}" ${O(1.6)}/>` +
    `<ellipse cx="30" cy="42" rx="15" ry="7.5" fill="#ff9f43" ${O()}/><ellipse cx="30" cy="41" rx="6.5" ry="3" fill="#4aa8f5" ${O(2)}/>` +
    `<path d="M19.5 40.5 l2.8 3.8 M40.5 40.5 l-2.8 3.8" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>`,
  // walking the dog: a friendly dog (floppy ear, wagging tail) walking on a red lead, a straight line from behind its head (no collar); a tree,
  // a path, the warm sky of the late afternoon
  dog:
    disc('#ffd9b8') +
    hill(48, 44, '#9fd98a') +
    `<path d="M24 69 Q30 58 46 50" fill="none" stroke="#f2d9a8" stroke-width="7" stroke-linecap="round"/>` +
    `<rect x="14.5" y="26" width="5" height="21" rx="1.5" fill="#a8662f" ${O(2)}/>` +
    `<circle cx="12" cy="22" r="7" fill="#5fb34e" ${O(2)}/><circle cx="22" cy="20" r="8" fill="#5fb34e" ${O(2)}/><circle cx="17" cy="13" r="7" fill="#5fb34e" ${O(2)}/>` +
    `<circle cx="16" cy="18" r="6" fill="#5fb34e"/><circle cx="20" cy="15" r="4" fill="#5fb34e"/>` +
    `<path d="M33 42 q-6 -4 -5 -11" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M33 42 q-6 -4 -5 -11" fill="none" stroke="#d98a3a" stroke-width="2.4" stroke-linecap="round"/>` +
    [[37, -14], [42, 10], [51, -10], [56, 14]].map(([x, d]) => `<rect x="${x}" y="47" width="4.6" height="12" rx="2.2" fill="#d98a3a" transform="rotate(${d} ${x + 2.3} 48)" ${O(2)}/>`).join('') +
    `<ellipse cx="46" cy="45" rx="13" ry="7.5" fill="#d98a3a" ${O()}/><ellipse cx="44" cy="47" rx="6" ry="3" fill="#f2c27a"/>` +
    `<path d="M52 35 L44 4" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M52 35 L44 4" fill="none" stroke="#e84a5f" stroke-width="1.8" stroke-linecap="round"/>` +
    `<circle cx="59" cy="36" r="8" fill="#d98a3a" ${O()}/>` +
    `<ellipse cx="66" cy="39.5" rx="5" ry="3.8" fill="#f2c27a" ${O(2)}/><circle cx="70" cy="38.2" r="1.8" fill="${INK}"/><path d="M64.5 42 q2 1.6 4 0" fill="none" ${O(1.4)}/>` +
    `<circle cx="61.5" cy="33.5" r="1.3" fill="${INK}"/>` +
    `<path d="M55 29 q-7 0 -7 9 q0 5 3.5 5 q3 0 3.5 -5 z" fill="#a8662f" ${O(2)}/>`,

  // brushing teeth: a cup with a toothbrush (a dab of toothpaste on it) and the tube beside it, the moon at the window
  teeth:
    disc('#cfe3f7') +
    `<path d="M7 26 H73 M7 38 H73 M30 26 V38 M46 26 V38 M62 26 V38 M14 26 V38 M22 38 V50 M38 38 V50 M54 38 V50" stroke="#b3cfe8" stroke-width="1.4"/>` +
    `<rect x="8" y="7" width="21" height="19" rx="2" fill="#fff" ${O(2.2)}/><rect x="11" y="10" width="15" height="13" fill="#3b3486"/>` +
    `<path d="M15 10.8 a3 3 0 1 0 2 5.3 a2.4 2.4 0 1 1 -2 -5.3 z" fill="${GOLD}"/>` +
    star(22.4, 19.6, 1.7) +
    `<path d="M18.5 10 V23 M11 16.5 H26" stroke="#fff" stroke-width="1.8"/><rect x="11" y="10" width="15" height="13" fill="none" ${O(1.6)}/>` +
    band(50, '#a9d3f2') +
    `<path d="M8.5 50 H71.5" ${O(2.4)}/>` +
    `<g transform="rotate(20 46 42)"><path d="M46 44 V15" stroke="${INK}" stroke-width="6.4" stroke-linecap="round"/><path d="M46 44 V15" stroke="${MINUTE}" stroke-width="3.6" stroke-linecap="round"/>` +
    `<rect x="40.5" y="13" width="5" height="10" rx="1.5" fill="#fff" ${O(1.8)}/><path d="M41.5 15.5 h3 M41.5 18.5 h3" stroke="#b3cfe8" stroke-width="1.2"/>` +
    `<path d="M40.5 13.5 q-3.5 1 -2.5 3 q-2.5 1.5 -0.5 3 q-2.5 1.5 0 3.5 h3 z" fill="#fff" stroke="#3ec4a0" stroke-width="1.8" stroke-linejoin="round"/></g>` +
    `<path d="M34 32 L37 56 H51 L54 32 Z" fill="#7cc46f" ${O()}/><path d="M37.5 36 L39 51" stroke="#c8f0b8" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M14 54 l2.5 1.5 l-2.5 1.5 l2.5 1.5 l-2.5 1.5 l2.5 1.5" fill="none" ${O(1.6)}/>` +
    `<path d="M15 53.5 H28 q2 0 3 1.5 h2 v6 h-2 q-1 1.5 -3 1.5 H15 Z" fill="#fff" ${O(2.2)}/>` +
    `<rect x="17.5" y="55.5" width="9" height="4" rx="1" fill="#3ec4a0"/><rect x="32.5" y="54.5" width="4" height="7" rx="1.2" fill="${HOUR}" ${O(1.8)}/>`,
  // story time: an open picture book (a star and a moon in it, no words) under a hanging lamp, a teddy beside it
  story:
    disc('#ffd9a0') +
    band(56, '#c98a4b') +
    `<path d="M8 56 H72" ${O(2)}/>` +
    `<path d="M58 3 V9" stroke="${INK}" stroke-width="2"/><path d="M50 19 L53 9 H63 L66 19 Z" fill="${GOLD}" ${O(2.2)}/><path d="M55 19 a3 3 0 0 0 6 0" fill="#fff6d6" ${O(1.6)}/>` +
    `<path d="M49 23 L46 29 M58 24 V30 M67 23 L70 29" stroke="#fff6d6" stroke-width="2.4" stroke-linecap="round"/>` +
    `<circle cx="11" cy="35" r="3.2" fill="#c98a4b" ${O(1.8)}/><circle cx="22" cy="35" r="3.2" fill="#c98a4b" ${O(1.8)}/>` +
    `<ellipse cx="16.5" cy="50" rx="8.5" ry="8" fill="#c98a4b" ${O(2.2)}/><circle cx="16.5" cy="40" r="7" fill="#c98a4b" ${O(2.2)}/>` +
    `<ellipse cx="16.5" cy="51" rx="4.5" ry="4" fill="#f2d9a8"/><circle cx="9" cy="57" r="3" fill="#c98a4b" ${O(1.8)}/><circle cx="24" cy="57" r="3" fill="#c98a4b" ${O(1.8)}/>` +
    `<ellipse cx="16.5" cy="43" rx="3.4" ry="2.4" fill="#f2d9a8"/><circle cx="16.5" cy="42" r="1.2" fill="${INK}"/><circle cx="13.8" cy="38.5" r="1.1" fill="${INK}"/><circle cx="19.2" cy="38.5" r="1.1" fill="${INK}"/>` +
    `<path d="M14.5 45 q2 1.4 4 0" fill="none" ${O(1.2)}/>` +
    `<path d="M50 38 Q41 33 30 36 V61 Q41 58 50 63 Q59 58 70 61 V36 Q59 33 50 38 Z" fill="#e84a5f" ${O()}/>` +
    `<path d="M50 40 Q41 35 33 37 V58 Q41 56 50 60 Z" fill="#fff" ${O(2)}/><path d="M50 40 Q59 35 67 37 V58 Q59 56 50 60 Z" fill="#fff" ${O(2)}/>` +
    `<path d="M41.5 41.5 l1.5 3.2 3.5 0.4 -2.6 2.4 0.7 3.4 -3.1 -1.8 -3.1 1.8 0.7 -3.4 -2.6 -2.4 3.5 -0.4 z" fill="${GOLD}" ${O(1.2)}/>` +
    `<path d="M36 54 q5 -4 10 0" fill="none" stroke="#7cc46f" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M59.5 41.5 a4.5 4.5 0 1 0 3.5 7.5 a3.6 3.6 0 1 1 -3.5 -7.5 z" fill="#8f86e8" ${O(1.4)}/><path d="M54 54 q5 -4 10 0" fill="none" stroke="#7cc46f" stroke-width="2.4" stroke-linecap="round"/>`,
  // sleeping, the evening's last activity: the bed under the moon and the stars, the picture of Naar bed
  sleep: BED,
});

// ---------- the digital clock (seven segments with rounded ends) ----------

const SEG_W = 44;
const SEG_H = 76;
const SEG_T = 10;
const DIGIT_X = [0, 52, 128, 180];
const DIG_HOUR = '#e2581f';
const DIG_MIN = '#2563eb';
const SEGS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const pts = (list) => list.map(([x, y]) => `${x},${y}`).join(' ');
function hSeg(x, y, len) {
  const w = SEG_T / 2;
  return pts([[x, y], [x + w, y - w], [x + len - w, y - w], [x + len, y], [x + len - w, y + w], [x + w, y + w]]);
}
function vSeg(x, y, len) {
  const w = SEG_T / 2;
  return pts([[x, y], [x + w, y + w], [x + w, y + len - w], [x, y + len], [x - w, y + len - w], [x - w, y + w]]);
}
function segments(ox) {
  const g = 2.6;
  const l = ox + SEG_T / 2;
  const r = ox + SEG_W - SEG_T / 2;
  const top = SEG_T / 2;
  const mid = SEG_H / 2;
  const bot = SEG_H - SEG_T / 2;
  return {
    a: hSeg(l + g, top, r - l - 2 * g),
    g: hSeg(l + g, mid, r - l - 2 * g),
    d: hSeg(l + g, bot, r - l - 2 * g),
    f: vSeg(l, top + g, mid - top - 2 * g),
    b: vSeg(r, top + g, mid - top - 2 * g),
    e: vSeg(l, mid + g, bot - mid - 2 * g),
    c: vSeg(r, mid + g, bot - mid - 2 * g),
  };
}
const SEG_CACHE = DIGIT_X.map(segments);

/** "HH:MM" in a 224 x 76 box: the same layout and classes as art.js, the segments' corners rounded, and no unlit
 *  segments (art.js draws them faintly; at a small size a 0 then reads as an 8). */
function digits2(text, { colonCls = '' } = {}) {
  const ds = String(text).replace(':', '').padStart(4, '0').slice(-4);
  let s = '<g transform="translate(112 38) scale(0.86) translate(-112 -38)"><g transform="skewX(-6) translate(8 0)">';
  for (let k = 0; k < 4; k++) {
    const on = SEGS[ds[k]] || '';
    const colour = k < 2 ? DIG_HOUR : DIG_MIN;
    s += `<g class="klok-dig-part ${k < 2 ? 'hour' : 'minute'}">`;
    for (const [id, p] of Object.entries(SEG_CACHE[k])) {
      if (on.includes(id)) s += `<polygon points="${p}" fill="${colour}" stroke="${colour}" stroke-width="3" stroke-linejoin="round"/>`;
    }
    s += '</g>';
  }
  s += `<g class="klok-colon${colonCls ? ` ${colonCls}` : ''}"><circle cx="114" cy="24" r="6.5" fill="${INK}"/><circle cx="114" cy="52" r="6.5" fill="${INK}"/></g>`;
  return `${s}</g></g>`;
}

/** a.m. or p.m. under the colon of a digital clock (American English, flag 'en-us'), between "hour" and "minutes". */
export const ampmSvg = (ampm, y) =>
  ampm ? `<text class="klok-ampm" x="118" y="${y}" text-anchor="middle" font-size="17" font-weight="900" fill="${INK}" ${FONT}>${ampm}</text>` : '';

/** The hour under a tick of the day strip: 0 to 24, or with `ampm` [am, pm] "12", "6 a.m.", "12 p.m.", "6 p.m.", "12" (the
 *  midnights at the strip's two ends are only "12": with their a.m. they would touch "6 a.m." and "6 p.m."). */
export const stripHour = (h, ampm) => (!ampm ? String(h) : h % 24 === 0 ? '12' : `${h % 12 === 0 ? 12 : h % 12} ${ampm[h < 12 ? 0 : 1]}`);

const labelsSvg = (labels) =>
  labels
    ? `<text x="54" y="96" text-anchor="middle" font-size="17" font-weight="900" fill="${DIG_HOUR}" ${FONT}>${labels[0]}</text>` +
      `<text x="182" y="96" text-anchor="middle" font-size="17" font-weight="900" fill="${DIG_MIN}" ${FONT}>${labels[1]}</text>`
    : '';

/** The digital clock, redrawn: the same viewBox and classes as art.js's digitalSvg. */
export function digitalSvg2(text, { blink = false, cls = '', labels = null, ampm = '' } = {}) {
  const extra = labels || ampm ? 22 : 0;
  return (
    `<svg class="klok-dig ${cls}" viewBox="-20 -18 268 ${112 + extra}" aria-hidden="true">` +
    `<rect x="-17" y="-15" width="262" height="${106 + extra}" rx="22" fill="${RIM}" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M2 -9.5 H120" stroke="${RIM_LIGHT}" stroke-width="3.4" stroke-linecap="round"/>` +
    `<rect x="-7" y="-4" width="242" height="${86 + extra}" rx="13" fill="${FACE}" stroke="${INK}" stroke-width="2"/>` +
    digits2(text, { colonCls: blink ? 'blink' : '' }) +
    labelsSvg(labels) +
    ampmSvg(ampm, 96) +
    `</svg>`
  );
}

/** The alarm clock, redrawn: the same viewBox and classes (the bells wiggle while it rings). */
export function alarmClockSvg2(text, { labels = null, cls = '', ampm = '' } = {}) {
  const extra = labels || ampm ? 22 : 0;
  const bottom = 91 + extra;
  const foot = (x) => `<path d="M${x - 10} ${bottom - 2} h20 l-3 11 a3.5 3.5 0 0 1 -3.5 2.5 h-7 a3.5 3.5 0 0 1 -3.5 -2.5 z" fill="${RIM}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  return (
    `<svg class="klok-alarm ${cls}" viewBox="-20 -52 268 ${166 + extra}" aria-hidden="true">` +
    alarmBells2(114, -24, 1.08) +
    foot(20) +
    foot(208) +
    `<rect x="-17" y="-15" width="262" height="${106 + extra}" rx="30" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M8 -9 H110" stroke="#fff3c4" stroke-width="3.6" stroke-linecap="round"/>` +
    `<rect x="-7" y="-4" width="242" height="${86 + extra}" rx="16" fill="${FACE}" stroke="${INK}" stroke-width="2"/>` +
    digits2(text) +
    labelsSvg(labels) +
    ampmSvg(ampm, 96) +
    `</svg>`
  );
}

// ---------- the strip of the day ----------

function partIcon2(id, cx, cy) {
  if (id === 'night') return `<path d="M${cx + 3} ${cy - 13} a13 13 0 1 0 10 20 a10 10 0 1 1 -10 -20 z" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>${star(cx - 17, cy - 8, 3)}${star(cx + 19, cy + 8, 2.4)}`;
  if (id === 'morning') {
    return `<path d="M${cx} ${cy - 5} v-5 M${cx - 13} ${cy + 1} l-4 -3.5 M${cx + 13} ${cy + 1} l4 -3.5" stroke="${HOUR}" stroke-width="2.6" stroke-linecap="round"/><path d="M${cx - 15} ${cy + 16} a15 15 0 0 1 30 0 z" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>`;
  }
  if (id === 'afternoon') return sun(cx, cy - 2, 8.5);
  return `<path d="M${cx - 14} ${cy + 16} a14 14 0 0 1 28 0 z" fill="${HOUR}" stroke="${INK}" stroke-width="2"/>${star(cx + 16, cy - 11, 2.6)}`;
}

/** The day from 0 to 24: the same viewBox and part rectangles as art.js; outlined icons, hills, a frame on the part. */
export function dayStripSvg2({ part = null, marks = [], ampm = null } = {}) {
  const W = 288;
  const X = (t) => 6 + (t / 1440) * W;
  const fills = { night: '#3b3486', morning: '#ffe7a3', afternoon: '#bfe3ff', evening: '#ffb98a' };
  const ground = { night: '#2f2a6b', morning: '#8fd17a', afternoon: '#7cc46f', evening: '#5f9e57' };
  let s = `<svg class="klok-strip" viewBox="0 0 300 120" aria-hidden="true">`;
  let frame = '';
  DAY_PARTS.forEach((p, k) => {
    const to = k + 1 < DAY_PARTS.length ? DAY_PARTS[k + 1].from : 1440;
    const x0 = X(p.from);
    const x1 = X(to);
    const dim = part && p.id !== part ? ' opacity="0.6"' : '';
    s += `<rect class="klok-strip-part" data-part="${p.id}" x="${x0}" y="40" width="${x1 - x0}" height="44" fill="${fills[p.id]}"${dim}/>`;
    s += `<g${dim}>${partIcon2(p.id, (x0 + x1) / 2, 60)}<path d="M${x0} 84 V78 Q${(x0 + x1) / 2} 72 ${x1} 78 V84 Z" fill="${ground[p.id]}"/></g>`;
    if (part === p.id) frame = `<rect x="${x0 + 2}" y="42" width="${x1 - x0 - 4}" height="40" rx="3" fill="none" stroke="${INK}" stroke-width="4"/>`;
  });
  s += `<rect x="6" y="40" width="${W}" height="44" rx="4" fill="none" stroke="${INK}" stroke-width="3"/>${frame}`;
  for (const h of [0, 6, 12, 18, 24]) {
    s += `<line x1="${X(h * 60)}" y1="84" x2="${X(h * 60)}" y2="92" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    s += `<text x="${Math.min(Math.max(X(h * 60), 12), 288)}" y="110" text-anchor="middle" font-size="${ampm ? 13 : 15}" font-weight="900" fill="${INK}" ${FONT}>${stripHour(h, ampm)}</text>`;
  }
  const half = ampm ? 43 : 27; // a mark's label: "14:25", or the wider "2:25 p.m."
  for (const m of marks) {
    const x = Math.min(Math.max(X(m.t), half + 3), 297 - half);
    const col = m.good ? '#2f8f46' : INK;
    s += `<path d="M${X(m.t)} 44 l-7 -10 h14 z" fill="${col}"/>`;
    s += `<rect x="${x - half}" y="4" width="${2 * half}" height="26" rx="8" fill="#fff" stroke="${col}" stroke-width="3"/>`;
    s += `<text x="${x}" y="23" text-anchor="middle" font-size="${ampm ? 14 : 16}" font-weight="900" fill="${col}" ${FONT}>${m.text}</text>`;
  }
  return `${s}</svg>`;
}
