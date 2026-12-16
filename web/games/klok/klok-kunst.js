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
  // to bed: a bed with a pillow and a duvet, the moon and stars in the night sky
  bed:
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
    `<circle cx="42" cy="49" r="1.1" fill="${GOLD}"/><circle cx="50" cy="47.5" r="1.1" fill="${GOLD}"/><circle cx="57" cy="49.5" r="1.1" fill="${GOLD}"/>`,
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

const labelsSvg = (labels) =>
  labels
    ? `<text x="54" y="96" text-anchor="middle" font-size="17" font-weight="900" fill="${DIG_HOUR}" ${FONT}>${labels[0]}</text>` +
      `<text x="182" y="96" text-anchor="middle" font-size="17" font-weight="900" fill="${DIG_MIN}" ${FONT}>${labels[1]}</text>`
    : '';

/** The digital clock, redrawn: the same viewBox and classes as art.js's digitalSvg. */
export function digitalSvg2(text, { blink = false, cls = '', labels = null } = {}) {
  const extra = labels ? 22 : 0;
  return (
    `<svg class="klok-dig ${cls}" viewBox="-20 -18 268 ${112 + extra}" aria-hidden="true">` +
    `<rect x="-17" y="-15" width="262" height="${106 + extra}" rx="22" fill="${RIM}" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M2 -9.5 H120" stroke="${RIM_LIGHT}" stroke-width="3.4" stroke-linecap="round"/>` +
    `<rect x="-7" y="-4" width="242" height="${86 + extra}" rx="13" fill="${FACE}" stroke="${INK}" stroke-width="2"/>` +
    digits2(text, { colonCls: blink ? 'blink' : '' }) +
    labelsSvg(labels) +
    `</svg>`
  );
}

/** The alarm clock, redrawn: the same viewBox and classes (the bells wiggle while it rings). */
export function alarmClockSvg2(text, { labels = null, cls = '' } = {}) {
  const extra = labels ? 22 : 0;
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
export function dayStripSvg2({ part = null, marks = [] } = {}) {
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
    s += `<text x="${Math.min(Math.max(X(h * 60), 12), 288)}" y="110" text-anchor="middle" font-size="15" font-weight="900" fill="${INK}" ${FONT}>${h}</text>`;
  }
  for (const m of marks) {
    const x = Math.min(Math.max(X(m.t), 30), 270);
    const col = m.good ? '#2f8f46' : INK;
    s += `<path d="M${X(m.t)} 44 l-7 -10 h14 z" fill="${col}"/>`;
    s += `<rect x="${x - 27}" y="4" width="54" height="26" rx="8" fill="#fff" stroke="${col}" stroke-width="3"/>`;
    s += `<text x="${x}" y="23" text-anchor="middle" font-size="16" font-weight="900" fill="${col}" ${FONT}>${m.text}</text>`;
  }
  return `${s}</svg>`;
}
