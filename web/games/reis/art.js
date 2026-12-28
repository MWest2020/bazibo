// Verhaalreis's drawings, all ours, in code (no ids, url(#), styles or text; tested): the three maps (a board-game map
// of 360 by 360 with ten stepping stones from the start to the goal and a landmark at every second stone), the three
// heroes (the little train with Blokje at the front, the car with Bol and Punt, Punt climbing), the end scenes, the
// pictures of the questions (presents, sheep and beans to count; a balloon, a bucket and a bird in a colour, each
// with Kleurenkermis's shape for that colour, so colour is never the only cue; four shapes in one colour), the home
// tile and the how-to card. The friends are Disco's and Aankleden's (`friendSvg`), the cow and the sheep Speelplek's
// farm's (farm-art.js), so they look the same everywhere. One outline: #28245c, 2.4 units (1.8 for small parts).
import { friendSvg } from '../aankleden/art.js';
import { FARM_ART } from '../speelplek/farm-art.js';
import { INKS, SHAPES as COLOUR_SHAPE } from '../kermis/colours.js';
import { STEPS } from './rules.js';
import { STORIES, BEATS, giantPoint } from './stories.js';

const INK = '#28245c';
const L = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const LT = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
/** An ink line of its own width (and colour): never two stroke-width attributes on one element. */
const Lw = (w, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const r1 = (n) => Math.round(n * 10) / 10;

const SKY = '#cdeefc';
const GRASS = '#b6e3a1';
const GRASS2 = '#a7dc92';
const GRASS_INK = '#86c56f';
const WATER = '#7cc6fe';
const SAND = '#f6dd9a';
const WOOD = '#a06e48';
const WOOD2 = '#c98a5a';
const WHITE = '#ffffff';

// ---------- small things ----------

/** A friend (Disco's) standing on (cx, foot), `h` units tall; `crop` shows only the top part (a head in a window). */
export function friend(id, cx, foot, h, { crop = false, cls = '' } = {}) {
  const vb = crop ? { x: 4, y: 12, w: 92, h: 80 } : { x: -2, y: 8, w: 104, h: 132 };
  const w = (h * vb.w) / vb.h;
  return friendSvg(id, [], {}, { viewBox: vb, cls }).replace('<svg', `<svg x="${r1(cx - w / 2)}" y="${r1(foot - h)}" width="${r1(w)}" height="${r1(h)}"`);
}

const tree = (x, y, s = 1, fill = '#7cc47a') =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-14" width="6" height="14" rx="2" fill="#8c5d3c" ${LT}/><circle cx="0" cy="-22" r="12" fill="${fill}" ${L}/><path d="M-7 -27q3 -4 7 -4" fill="none" stroke="${WHITE}" stroke-width="1.6" opacity="0.6"/></g>`;
const pine = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-2.5" y="-8" width="5" height="8" rx="1.5" fill="#8c5d3c" ${LT}/><path d="M0 -40L13 -8H-13Z" fill="#3fae5e" ${L}/><path d="M-8 -22L8 -22" ${Lw(1.6, '#2f8a4a')}/></g>`;
const cloud = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 6Q-30 6 -30 -1Q-30 -8 -21 -8Q-19 -18 -8 -18Q2 -24 10 -15Q22 -18 24 -6Q32 -5 31 1Q30 6 22 6Z" fill="${WHITE}" ${L}/></g>`;
const flower = (x, y, c = '#ff8fb1') => `<g transform="translate(${x} ${y})"><path d="M0 0V-6" ${Lw(1.4, '#3fae5e')}/><circle cx="0" cy="-8" r="2.6" fill="${c}" ${Lw(1.2)}/><circle cx="0" cy="-8" r="0.9" fill="#ffd166"/></g>`;
const tuft = (x, y) => `<path d="M${x - 5} ${y}q2 -5 4 -6M${x} ${y}v-7M${x + 5} ${y}q-2 -5 -4 -6" fill="none" ${Lw(1.6, GRASS_INK)}/>`;
const house = (x, y, wall = '#ffe1b8', roof = '#e5604d', w = 34, h = 26) =>
  `<g transform="translate(${x} ${y})"><path d="M${-w / 2 - 4} ${-h + 2}L0 ${-h - 16}L${w / 2 + 4} ${-h + 2}Z" fill="${roof}" ${L}/><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="${wall}" ${L}/><rect x="-4" y="-14" width="8" height="14" rx="1.5" fill="${WOOD}" ${LT}/><rect x="${-w / 2 + 4}" y="${-h + 6}" width="7" height="7" rx="1" fill="${SKY}" ${LT}/><rect x="${w / 2 - 11}" y="${-h + 6}" width="7" height="7" rx="1" fill="${SKY}" ${LT}/></g>`;
/** A present: a box with a ribbon and a bow, standing on (x, y), `s` = 1 is about 16 wide. */
const present = (x, y, box = '#ff8fb1', ribbon = '#ffd166', s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-8" y="-13" width="16" height="13" rx="1.5" fill="${box}" ${LT}/><rect x="-9" y="-16" width="18" height="4" rx="1" fill="${box}" ${LT}/><path d="M0 -16V0" ${Lw(3, ribbon)}/><path d="M0 -16q-6 -6 -6 -1t6 1q6 -6 6 -1t-6 1" fill="${ribbon}" ${Lw(1.4)}/></g>`;
/** A balloon on its string: the bottom of the string at (x, y). */
const balloon = (x, y, fill, len = 20, mark = '') =>
  `<g transform="translate(${x} ${y})"><path d="M0 0q-3 ${-len / 2} 0 ${-len}" fill="none" ${Lw(1.2)}/><path d="M0 ${-len}l-2 2.6h4z" fill="${fill}" ${Lw(1)}/><ellipse cx="0" cy="${-len - 9}" rx="7.5" ry="9" fill="${fill}" ${LT}/><path d="M-3.5 ${-len - 13}q1.5 -2.5 4 -3" fill="none" stroke="${WHITE}" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>${mark}</g>`;
/** A little flag line (bunting) from (x1, y1) to (x2, y2). */
function bunting(x1, y1, x2, y2, n = 6) {
  const cols = ['#e5604d', '#ffd166', '#7cc6fe', '#7cc47a', '#ff8fb1', '#b58cff'];
  let s = `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 8} ${x2} ${y2}" fill="none" ${Lw(1.4)}/>`;
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + 8) + t * t * y2;
    s += `<path d="M${r1(x - 4)} ${r1(y)}L${r1(x + 4)} ${r1(y)}L${r1(x)} ${r1(y + 8)}Z" fill="${cols[k % cols.length]}" ${Lw(1.2)}/>`;
  }
  return s;
}
/** A little cloud of steam over the tunnel's far end: shown only while its beat cheers (reis.css). */
const puff = (x, y) => `<g class="rs-puff"><circle cx="${x}" cy="${y}" r="6" fill="${WHITE}" ${LT}/><circle cx="${x + 8}" cy="${y - 6}" r="7" fill="${WHITE}" ${LT}/><circle cx="${x + 18}" cy="${y - 10}" r="5" fill="${WHITE}" ${LT}/></g>`;

/** A bird in flight, two soft wing curves round (x, y) (the train's line at stone 3). */
const flyingBird = (x, y, s = 1) => `<path d="M${x - 7 * s} ${y}q${3.5 * s} ${-5 * s} ${7 * s} 0q${3.5 * s} ${-5 * s} ${7 * s} 0" fill="none" ${Lw(1.8)}/>`;
/** A duck swimming on the water, round (x, y) its waterline (the train's line at stone 5). */
const duck = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-9 0Q-10 -7 -2 -7H4Q8 -7 9 -3Q10 0 7 0Z" fill="${WHITE}" ${LT}/><circle cx="5" cy="-10" r="3.6" fill="${WHITE}" ${LT}/><path d="M8 -10.5l4 1 -4 1.4z" fill="#ff8a3d" ${Lw(1)}/><circle cx="5.6" cy="-11" r="0.8" fill="${INK}"/></g>`;
/** A butterfly, round (x, y) (the beanstalk's line at stone 5). */
const butterfly = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0Q-9 -10 -10 -3Q-11 3 0 1Z" fill="#ff8fb1" ${LT}/><path d="M0 0Q9 -10 10 -3Q11 3 0 1Z" fill="#ff8fb1" ${LT}/><path d="M0 1Q-7 8 -4 9Q-1 9 0 2M0 1Q7 8 4 9Q1 9 0 2" fill="#ffd166" ${Lw(1.2)}/><path d="M0 -4V4" ${Lw(1.6)}/></g>`;

/** Sleep marks: three little zigzags (no letters in a drawing), getting bigger up and to the right. */
const zzz = (x, y) =>
  [0, 1, 2].map((k) => { const s = 3 + k * 1.6; const X = x + k * 8; const Y = y - k * 9; return `<path d="M${r1(X - s)} ${r1(Y - s)}H${r1(X + s)}L${r1(X - s)} ${r1(Y + s)}H${r1(X + s)}" fill="none" ${Lw(1.8, '#6b6699')}/>`; }).join('');

/** A landmark of a beat stone, wrapped so the beat can make it move a little (reis.css: `.rs-lm.cheer`, never with
 *  reduced motion): `kind` picks the movement (hop, wobble, turn). */
const lm = (at, kind, inner) => `<g class="rs-lm rs-lm-${kind}" data-at="${at}">${inner}</g>`;

// ---------- the route ----------

/** A smooth line through the points (Catmull-Rom as cubic curves). */
export function smooth(pts) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

/** A five-pointed star round 0 0 (outer radius `r`, inner `ri`). */
export function starPath(r, ri) {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = (Math.PI / 5) * k - Math.PI / 2;
    const rr = k % 2 ? ri : r;
    d += `${k ? 'L' : 'M'}${r1(Math.cos(a) * rr)} ${r1(Math.sin(a) * rr)}`;
  }
  return `${d}Z`;
}

/** The stepping stones on the route: reached ones golden with a tick, the next one ringed, the goal a star. */
function stones(points, pos) {
  let s = '';
  for (let i = 1; i <= STEPS; i++) {
    const [x, y] = points[i];
    if (i === STEPS) {
      const next = i === pos + 1;
      s += `<g class="rs-stone goal${i <= pos ? ' on' : ''}${next ? ' next' : ''}" transform="translate(${x} ${y})">${next ? `<circle cx="0" cy="0" r="14.5" fill="none" ${Lw(2.6, '#ff8a3d')}/>` : ''}<circle cx="0" cy="0" r="10.5" fill="${i <= pos ? '#ffd166' : WHITE}" ${LT}/><path d="${starPath(7.5, 3.4)}" fill="${i <= pos ? '#ff8a3d' : '#ffd166'}" ${Lw(1.4)}/></g>`;
      continue;
    }
    const on = i <= pos;
    const next = i === pos + 1;
    s += `<g class="rs-stone${on ? ' on' : ''}${next ? ' next' : ''}" transform="translate(${x} ${y})">${next ? `<circle cx="0" cy="0" r="10.5" fill="none" ${Lw(2.6, '#ff8a3d')}/>` : ''}<circle cx="0" cy="0" r="6.5" fill="${on ? '#ffd166' : WHITE}" ${LT}/>${on ? `<path d="M-2.8 0l2 2 3.8 -4" fill="none" ${Lw(1.8)}/>` : ''}</g>`;
  }
  return s;
}

/** A railway along the route: sleepers, then two rails. */
function railway(points) {
  const d = smooth(points);
  return `<path d="${d}" fill="none" ${Lw(16, '#d9c2a2')}/><path d="${d}" fill="none" stroke="${WOOD}" stroke-width="13" stroke-dasharray="3 6" stroke-linecap="butt"/><path d="${d}" fill="none" ${Lw(9.5, '#e8d7bd')}/><path d="${d}" fill="none" ${Lw(1.8, '#6b6699')} transform="translate(0 -3)"/><path d="${d}" fill="none" ${Lw(1.8, '#6b6699')} transform="translate(0 3)"/>`;
}
/** A road along the route: grey with a dashed white middle line. */
function road(points) {
  const d = smooth(points);
  return `<path d="${d}" fill="none" ${Lw(20, INK)}/><path d="${d}" fill="none" ${Lw(16, '#9aa0b5')}/><path d="${d}" fill="none" stroke="${WHITE}" stroke-width="1.8" stroke-dasharray="6 7" stroke-linecap="round"/>`;
}

// ---------- the heroes ----------

/** The little train (side view, facing right, its middle bottom on 0 0): the engine with Blokje, a wagon with the
 *  presents and the balloons; from `withPunt` Punt rides in the wagon too. */
export function trainSvg({ withPunt = false, delivered = false } = {}) {
  const wagon = `<rect x="-31" y="-15" width="26" height="12" rx="2" fill="#7cc6fe" ${L}/>${delivered ? '' : `${present(-24, -15, '#ff8fb1', '#ffd166', 0.55)}${present(-13, -15, '#b58cff', '#7cc47a', 0.5)}${balloon(-19, -16, '#ffd166', 12)}${balloon(-10, -16, '#e5604d', 14)}`}${withPunt ? friend('punt', -18, -10, 20, { crop: true }) : ''}<circle cx="-25" cy="-2" r="3.6" fill="#3a3f55" ${LT}/><circle cx="-11" cy="-2" r="3.6" fill="#3a3f55" ${LT}/><path d="M-5 -7H0" ${Lw(2.2)}/>`;
  const engine = `<rect x="0" y="-17" width="22" height="14" rx="3" fill="#e5604d" ${L}/><rect x="2" y="-28" width="12" height="12" rx="2" fill="#ffd166" ${L}/>${friend('blokje', 8, -17, 12, { crop: true })}<path d="M0 -29H16" ${Lw(2.6)}/><rect x="16" y="-24" width="5" height="8" rx="1.5" fill="#3a3f55" ${LT}/><path d="M22 -6l6 0 -3 -6z" fill="#ffd166" ${LT}/><circle cx="6" cy="-2" r="4.4" fill="#3a3f55" ${LT}/><circle cx="6" cy="-2" r="1.6" fill="#ffd166"/><circle cx="17" cy="-2" r="4.4" fill="#3a3f55" ${LT}/><circle cx="17" cy="-2" r="1.6" fill="#ffd166"/>`;
  return `<g transform="translate(4 0)">${wagon}${engine}</g>`;
}
/** The car (side view, facing right): Bol drives, Punt beside, the kite on the roof (until the beach). */
export function carSvg({ kite = true, riders = true } = {}) {
  const k = kite ? `<path d="M-14 -33L-4 -40L4 -33L-4 -27Z" fill="#ff8fb1" ${LT}/><path d="M-4 -40V-27M-14 -33H4" ${Lw(1.2)}/><path d="M-14 -33q-6 4 -10 2q-4 -2 -8 2" fill="none" ${Lw(1.2)}/>` : '';
  return `${k}<path d="M-24 -6V-15Q-24 -18 -21 -18H-14L-8 -27H10L17 -18H22Q26 -18 26 -14V-6Z" fill="#ffd166" ${L}/><path d="M-6 -24H1V-18H-11Z" fill="${SKY}" ${LT}/><path d="M4 -24H9L14 -18H4Z" fill="${SKY}" ${LT}/>${riders ? `${friend('bol', 7.5, -17, 11, { crop: true })}${friend('punt', -3, -17, 11, { crop: true })}` : ''}<path d="M-24 -11H-20M22 -12H26" ${Lw(2.4, '#ff8a3d')}/><circle cx="-13" cy="-5" r="5.4" fill="#3a3f55" ${LT}/><circle cx="-13" cy="-5" r="2" fill="#d6d9e4"/><circle cx="15" cy="-5" r="5.4" fill="#3a3f55" ${LT}/><circle cx="15" cy="-5" r="2" fill="#d6d9e4"/>`;
}
/** Punt climbing (seen from the side, arms up), standing on 0 0. */
export function climberSvg() {
  return friend('punt', 0, 3, 46);
}

/** The hero of `story` at step `pos`, drawn round 0 0 (reis.js moves it). */
export function heroSvg(story, pos) {
  if (story === 'geitjes') return ''; // the scene tells the story (no one walks the stones)
  // drawn bigger than the stones (the reviews of 27 Dec 2026: the hero was small on a phone)
  if (story === 'trein') return `<g transform="scale(1.3)">${trainSvg({ withPunt: pos >= 8, delivered: pos >= STEPS })}</g>`;
  if (story === 'auto') return `<g transform="scale(1.35)">${carSvg({ kite: pos < STEPS })}</g>`;
  return climberSvg();
}

// ---------- the maps ----------

function treinMap(pts, pos) {
  const land = `<rect width="360" height="360" fill="${GRASS}"/><path d="M0 0H360V118Q300 128 260 112Q200 92 150 124Q90 150 40 120Q20 110 0 118Z" fill="${SKY}"/>`;
  const sky = `<circle cx="46" cy="40" r="15" fill="#ffd166" ${L}/>${cloud(126, 34, 0.75)}${cloud(316, 26, 0.6)}`;
  // the party hill in the top right, Bol waiting with the flags
  const hill = `<path d="M150 124Q200 64 262 66Q320 70 360 104V140H150Z" fill="${GRASS2}" ${L}/>`;
  const party = `${bunting(178, 40, 300, 34, 7)}<path d="M178 40V82M300 34V76" ${Lw(2.4)}/>${friend('bol', 262, 82, 34)}${balloon(286, 80, '#b58cff', 18)}${balloon(294, 82, '#7cc6fe', 22)}`;
  // the river in a band across the middle, the bridge where the railway turns on the right
  const river = `<path d="M0 240Q60 230 120 240T240 240T360 236V256Q300 260 240 254T120 256T0 258Z" fill="${WATER}" ${L}/>${duck(236, 250)}${flyingBird(250, 272, 1.4)}${flyingBird(272, 263, 1.2)}<path d="M30 246h14M150 248h12M222 244h10" stroke="${WHITE}" stroke-width="2" stroke-linecap="round" opacity="0.85"/>`;
  const deck = `<rect x="300" y="228" width="40" height="42" rx="4" fill="${WOOD2}" ${L}/><path d="M304 238H336M304 249H336M304 260H336" ${Lw(1.2, WOOD)}/>`;
  const rails = `<path d="M302 228V270M338 228V270" ${Lw(3.4, WOOD)}/><path d="M302 226V272M338 226V272" ${Lw(1.2, INK)}/>`;
  // the station at the start, the cows in the meadow, the tunnel's hill, the windmill where Punt waits
  const station = `<g transform="translate(36 306)"><rect x="-26" y="-26" width="44" height="22" fill="#ffe1b8" ${L}/><path d="M-30 -24L-4 -40L22 -24Z" fill="#7cc6fe" ${L}/><rect x="-8" y="-18" width="8" height="14" fill="${WOOD}" ${LT}/><rect x="-22" y="-20" width="8" height="7" fill="${SKY}" ${LT}/><rect x="6" y="-20" width="8" height="7" fill="${SKY}" ${LT}/><path d="M-4 -40V-48" ${Lw(1.8)}/><path d="M-4 -48l8 3 -8 3z" fill="#e5604d" ${Lw(1.2)}/></g>`;
  const cows = `<g transform="translate(178 304) scale(0.36)">${FARM_ART.koe}</g><g transform="translate(234 306) scale(-0.32 0.32)">${FARM_ART.koe}</g>`;
  const fence = `<path d="M140 296H262M140 288H262" ${Lw(1.8, WOOD)}/>${[142, 170, 198, 226, 254].map((x) => `<rect x="${x}" y="282" width="4" height="18" rx="1" fill="${WOOD2}" ${Lw(1.2)}/>`).join('')}`;
  // the hill lies over the railway: the train goes in at one dark arch and comes out at the other
  const tunnelHill = `<path d="M146 218Q146 166 184 164Q222 166 222 218Z" fill="#8fcf7a" ${L}/><path d="M146 218V204Q146 194 156 194Q164 194 164 204V218Z" fill="#3a3f55" ${LT}/><path d="M204 218V204Q204 194 212 194Q222 194 222 204V218Z" fill="#3a3f55" ${LT}/>${tree(176, 182, 0.42)}${tree(196, 180, 0.38, '#6dbb6b')}`;
  const sail = (a) => `<g transform="rotate(${a} 30 124)"><path d="M30 124L30 100" ${Lw(2.4)}/><rect x="31" y="100" width="8" height="20" fill="${WHITE}" ${LT}/><path d="M31 107H39M31 113H39" ${Lw(1)}/></g>`;
  const mill = `<path d="M18 178L22 128H38L42 178Z" fill="#ffe1b8" ${L}/><path d="M18 130L30 112L42 130Z" fill="#e5604d" ${L}/><rect x="26" y="162" width="8" height="16" rx="3" fill="${WOOD}" ${LT}/><g class="rs-mill">${[15, 105, 195, 285].map(sail).join('')}<circle cx="30" cy="124" r="3" fill="${WOOD}" ${LT}/></g>${pos >= 8 ? '' : friend('punt', 84, 150, 24)}`;
  const deco = `${tree(330, 214, 0.7)}${tree(26, 236, 0.6, '#6dbb6b')}${tree(110, 172, 0.5)}${flower(110, 352)}${flower(170, 350, '#ffd166')}${flower(250, 352, '#b58cff')}${flower(330, 348)}${tuft(80, 240)}${tuft(270, 232)}${tuft(60, 300)}${tuft(300, 196)}`;
  return `${land}${sky}${hill}${river}${deco}${station}${fence}${lm(2, 'hop', cows)}${lm(8, 'turn', mill)}${party}${lm(4, 'wobble', deck)}${railway(pts)}${rails}${lm(6, 'puff', `${tunnelHill}${puff(212, 186)}`)}`;
}

function autoMap(pts, pos) {
  // the sea along the top, the beach under it, the land below
  const land = `<rect width="360" height="360" fill="${GRASS}"/><path d="M0 0H360V64Q300 72 240 62T120 64T0 60Z" fill="${WATER}"/><path d="M0 60Q60 66 120 62T240 60T360 64V132Q320 120 280 128Q220 140 160 128Q90 116 40 130Q20 134 0 128Z" fill="${SAND}" ${L}/><path d="M0 60Q60 66 120 62T240 60T360 64" fill="none" ${L}/><path d="M24 30q8 -6 16 0t16 0M150 20q8 -6 16 0t16 0M250 40q8 -6 16 0t16 0" fill="none" ${Lw(2, WHITE)}/>`;
  const sun = `<circle cx="316" cy="26" r="13" fill="#ffd166" ${L}/>`;
  // the dunes on the right, with marram grass
  const dunes = `<path d="M270 186Q290 140 322 146Q350 150 360 176V196H270Z" fill="${SAND}" ${L}/><path d="M244 150Q262 124 286 130Q300 134 304 150Z" fill="#f2cf6b" ${L}/>${tuft(296, 150)}${tuft(332, 156)}${tuft(270, 136)}`;
  // the beach: an umbrella, a bucket; the kite flies at the end
  const beach = `<path d="M60 104V80" ${Lw(2.4)}/><path d="M38 84Q60 62 82 84Z" fill="#e5604d" ${L}/><path d="M49 84Q60 70 71 84" fill="#ffffff" ${Lw(1.4)}/><path d="M100 118l3 -12h10l3 12z" fill="#7cc6fe" ${LT}/>`;
  // home at the start, the village with the bakery, the farm with the sheep, the forest
  const home = house(334, 292, '#ffe1b8', '#7cc6fe', 34, 24);
  const village = `${house(124, 300, '#ffe1b8', '#e5604d', 30, 24)}${house(166, 296, '#ffd6e0', '#b58cff', 28, 26)}<g transform="translate(212 300)"><rect x="-17" y="-26" width="34" height="26" fill="#fff3d6" ${L}/><path d="M-20 -26H20L16 -34H-16Z" fill="#ff8a3d" ${L}/><path d="M-16 -34V-26M-8 -34V-26M0 -34V-26M8 -34V-26M16 -34V-26" ${Lw(1.2)}/><rect x="-5" y="-14" width="10" height="14" rx="1.5" fill="${WOOD}" ${LT}/><path d="M17 -18h8" ${Lw(1.8)}/><circle cx="29" cy="-18" r="5.5" fill="#f2b45e" ${LT}/><path d="M26 -19q3 -2 6 0" fill="none" ${Lw(1.2)}/></g>`;
  const farm = `<g transform="translate(50 230)"><rect x="-26" y="-30" width="40" height="30" fill="#e5604d" ${L}/><path d="M-30 -30L-6 -48L18 -30Z" fill="#a8483f" ${L}/><rect x="-14" y="-18" width="16" height="18" fill="#e5604d" ${LT}/><path d="M-14 -18L2 0M2 -18L-14 0" ${Lw(1.6, '#fff6e0')}/></g><g transform="translate(98 260) scale(0.42)">${FARM_ART.schaap}</g><g transform="translate(22 290) scale(-0.38 0.38)">${FARM_ART.schaap}</g>`;
  const forest = `${pine(132, 196, 0.8)}${pine(154, 186, 0.7)}${pine(206, 190, 0.75)}${pine(230, 196, 0.65)}${pine(140, 252, 0.7)}${pine(196, 250, 0.8)}${pine(224, 246, 0.65)}`;
  const deco = `${flower(62, 346)}${flower(78, 350, '#ffd166')}${flower(98, 346, '#b58cff')}${flower(114, 350, '#e5604d')}${tree(28, 330, 0.55)}${tree(276, 252, 0.6, '#6dbb6b')}${flower(70, 352)}${flower(200, 352, '#ffd166')}${flower(280, 350, '#b58cff')}${tuft(110, 230)}${tuft(300, 230)}${tuft(250, 290)}${cloud(150, 30, 0.6)}`;
  const kite = pos >= STEPS ? `<g transform="translate(214 34) rotate(14)"><path d="M0 -13L10 0L0 13L-10 0Z" fill="#ff8fb1" ${LT}/><path d="M0 -13V13M-10 0H10" ${Lw(1.2)}/><path d="M0 13q-5 6 0 10q5 4 0 9" fill="none" ${Lw(1.2, '#e5604d')}/></g><path d="M210 48Q190 80 168 96" fill="none" ${Lw(1.2)}/>` : '';
  return `${land}${sun}${lm(8, 'wobble', dunes)}${beach}${kite}${deco}${home}${lm(2, 'hop', village)}${lm(4, 'hop', farm)}${lm(6, 'wobble', forest)}${road(pts)}`;
}

function bonenMap(pts, pos) {
  const night = pos === 2; // the night the stalk grows
  const sky = night ? `<rect width="360" height="360" fill="#3b3f73"/><circle cx="300" cy="230" r="13" fill="#fff3c4" ${L}/><circle cx="306" cy="226" r="11" fill="#3b3f73"/>${[[40, 200], [90, 240], [250, 190], [330, 270], [140, 210]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff3c4"/>`).join('')}` : `<rect width="360" height="360" fill="${SKY}"/><circle cx="318" cy="250" r="14" fill="#ffd166" ${L}/>`;
  // down below: the market with its stall (and the cow until it is sold), the road, Punt's house with the garden
  const stall = `<g transform="translate(40 312)"><rect x="-26" y="-22" width="52" height="22" fill="#fff3d6" ${L}/><path d="M-30 -22L-24 -36H24L30 -22Z" fill="#7cc47a" ${L}/><path d="M-18 -36V-22M-6 -36V-22M6 -36V-22M18 -36V-22" ${Lw(1.2)}/>${[-14, -4, 6, 16].map((x) => `<ellipse cx="${x}" cy="-26" rx="3" ry="2.2" fill="#a8d96f" ${Lw(1)}/>`).join('')}</g>`;
  const cow = pos === 0 ? `<g transform="translate(78 334) scale(0.34)">${FARM_ART.koe}</g>` : '';
  const ground = `<path d="M0 322Q90 312 180 320T360 318V376H0Z" fill="${GRASS}" ${L}/>${stall}${house(130, 334, '#ffe1b8', '#e5604d', 34, 26)}${house(276, 338, '#ffd6e0', '#b58cff', 26, 20)}${house(318, 340, '#fff3d6', '#e5604d', 24, 18)}${flower(104, 344)}${tree(240, 338, 0.6)}${cow}`;
  const beans = pos >= 2 && pos <= 2 ? [158, 166, 172].map((x, i) => `<ellipse cx="${x}" cy="${326 + (i % 2) * 3}" rx="3" ry="2.2" fill="#a8d96f" ${Lw(1)}/>`).join('') : '';
  // the beanstalk grows in the night: there from the morning (stone 3) up through the stones to the clouds
  let stalk = '';
  if (pos >= 3) {
    const d = smooth([[178, 360], ...pts.slice(3, 6), [200, 150]]);
    let leaves = '';
    for (let i = 3; i <= 5; i++) {
      const [x, y] = pts[i];
      const side = i % 2 ? -1 : 1;
      leaves += `<path d="M${x} ${y + 6}q${side * 14} -2 ${side * 22} -14q${-side * 16} -2 ${-side * 22} 14Z" fill="#7cc47a" ${LT}/>`;
    }
    for (const [x, y, side] of [[186, 290, 1], [172, 220, -1], [198, 200, 1]]) leaves += `<path d="M${x} ${y + 6}q${side * 12} -2 ${side * 18} -12q${-side * 14} -2 ${-side * 18} 12Z" fill="#7cc47a" ${LT}/>`;
    stalk = `<path d="${d}" fill="none" ${Lw(13, INK)}/><path d="${d}" fill="none" ${Lw(9, '#5bb85d')}/>${leaves}${butterfly(pts[5][0] - 36, pts[5][1] - 12)}`;
  } else if (pos === 2) stalk = '';
  const clouds = `<path d="M28 132Q18 114 40 108Q48 92 72 98Q90 86 112 96Q136 86 158 98Q182 88 204 100Q230 92 250 104Q280 96 300 112Q334 110 340 132Q346 158 316 160H56Q22 160 28 132Z" fill="${WHITE}" ${L}/>`;
  const castle = `<g transform="translate(302 136)"><rect x="-40" y="-60" width="80" height="60" fill="#d8d3ea" ${L}/><rect x="-54" y="-84" width="22" height="84" fill="#c9c2e3" ${L}/><rect x="32" y="-84" width="22" height="84" fill="#c9c2e3" ${L}/><path d="M-58 -84L-43 -104L-28 -84Z" fill="#b58cff" ${L}/><path d="M28 -84L43 -104L58 -84Z" fill="#b58cff" ${L}/><path d="M-14 0V-24Q-14 -38 0 -38Q14 -38 14 -24V0Z" fill="${WOOD}" ${L}/></g>`;
  // the castle's gold (a pile of coins) and the hen on her nest of golden eggs, on the clouds by stones 7 and 8
  const coins = [[244, 118], [252, 118], [248, 112], [260, 118], [256, 112]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3" fill="#ffd166" ${Lw(1.4)}/>`).join('');
  const hen = `<g transform="translate(206 120) scale(0.38)">${FARM_ART.kip}</g><path d="M192 122q14 6 28 0" fill="none" ${Lw(1.6, WOOD)}/>${[196, 204].map((x) => `<ellipse cx="${x}" cy="121" rx="3" ry="4" fill="#ffd166" ${Lw(1.2)}/>`).join('')}`;
  const trail = `<path d="${smooth(pts.slice(5))}" fill="none" stroke="#c9c2e3" stroke-width="5" stroke-dasharray="1 9" stroke-linecap="round"/>`;
  const giant = `<g class="rs-giant">${giantAsleep()}</g>`;
  return `${sky}${lm(4, 'wobble', clouds)}${lm(2, 'hop', ground)}${beans}${stalk}${castle}${trail}${lm(8, 'wobble', giant)}${lm(6, 'hop', coins)}${hen}`;
}

// ---------- De wolf en de zeven geitjes ----------

/** A goat seen from the side, facing right, standing on 0 0: moeder geit (horns, a little beard, a basket when `basket`)
 *  or a kid (`kid`: smaller, round, no horns). Friendly, as every Bazibo animal: an eye with a light, a smile. */
export function goatSvg({ kid = false, basket = false, peek = false } = {}) {
  const s = kid ? 0.62 : 1;
  const body = `<path d="M-16 -14Q-20 -30 -4 -32H10Q22 -32 20 -16Q19 -10 12 -10H-10Q-16 -10 -16 -14Z" fill="#fbf7ee" ${L}/>`;
  const legs = `<path d="M-10 -12V-1M12 -12V-1" ${Lw(4.2, INK)}/><path d="M-10 -12V-2M12 -12V-2" ${Lw(2.2, '#fbf7ee')}/><path d="M-12 0h4M10 0h4" ${Lw(2.4, '#8c5d3c')}/>`;
  const tail = `<path d="M-18 -28q-6 -2 -6 -8" fill="none" ${Lw(2.4)}/>`;
  const head = `<path d="M14 -30Q14 -46 26 -46Q36 -46 36 -36Q36 -28 28 -26Q18 -24 14 -30Z" fill="#fbf7ee" ${L}/><path d="M20 -44q-10 -2 -12 4q6 2 12 -1" fill="#f3e6cf" ${LT}/><circle cx="29" cy="-38" r="1.9" fill="${INK}"/><circle cx="29.6" cy="-38.6" r="0.6" fill="${WHITE}"/><path d="M31 -31q2 1.6 4 0" fill="none" ${Lw(1.4)}/><circle cx="33" cy="-34" r="1.6" fill="#ff8fb1" opacity="0.8"/>`;
  const horns = kid ? '' : `<path d="M22 -46Q22 -56 30 -58Q26 -52 26 -46Z" fill="#d9c7a5" ${LT}/>`;
  const beard = kid ? '' : `<path d="M30 -27q1 6 4 7q1 -5 -1 -8" fill="#fbf7ee" ${LT}/>`;
  const bag = basket ? `<path d="M-6 -22h18l-2 10h-14z" fill="#e2b07a" ${LT}/><path d="M-4 -22q7 -10 14 0" fill="none" ${Lw(1.8, WOOD)}/>` : '';
  if (peek) return `<g transform="scale(${s})">${head.replace(/M14 -30Q14 -46/, 'M14 -30Q14 -46')}${horns}</g>`;
  return `<g transform="scale(${s})">${tail}${legs}${body}${bag}${head}${horns}${beard}</g>`;
}

/** The wolf: a friendly cartoon (round ears, a smile, no teeth or claws), grey, standing on 0 0 facing left; asleep
 *  (lying, eyes closed) or running off (`small`). `white`: a white paw (the flour). */
export function wolfSvg({ asleep = false, white = false } = {}) {
  const grey = '#9aa0b5';
  if (asleep)
    return `<path d="M-30 0Q-34 -16 -16 -18H16Q30 -18 30 -6Q30 0 22 0Z" fill="${grey}" ${L}/><path d="M28 -8q12 -2 14 6" fill="none" ${Lw(5, INK)}/><path d="M28 -8q12 -2 14 6" fill="none" ${Lw(3, grey)}/><circle cx="-30" cy="-12" r="11" fill="${grey}" ${L}/><path d="M-38 -20q-2 -8 4 -9q3 4 2 8M-26 -22q2 -8 7 -6q0 5 -3 8" fill="${grey}" ${LT}/><path d="M-36 -12q3 2 6 0M-28 -12q3 2 6 0" fill="none" ${Lw(1.6)}/><ellipse cx="-38" cy="-6" rx="4" ry="3" fill="#cfd2de" ${LT}/><circle cx="-41" cy="-7" r="1.4" fill="${INK}"/>${zzz(-24, -30)}`;
  return `<path d="M-14 -2V-16M10 -2V-16" ${Lw(5.4, INK)}/><path d="M-14 -3V-16M10 -3V-16" ${Lw(3.2, grey)}/><path d="M-16 -14Q-20 -32 -2 -34H12Q24 -32 22 -18Q20 -12 12 -12H-10Q-16 -12 -16 -14Z" fill="${grey}" ${L}/><path d="M20 -26q12 -4 14 -16" fill="none" ${Lw(6, INK)}/><path d="M20 -26q12 -4 14 -16" fill="none" ${Lw(4, grey)}/><circle cx="-14" cy="-40" r="12" fill="${grey}" ${L}/><path d="M-24 -48q-3 -9 4 -10q4 4 2 9M-10 -51q2 -9 8 -7q0 6 -4 9" fill="${grey}" ${LT}/><ellipse cx="-24" cy="-36" rx="6" ry="4.5" fill="#cfd2de" ${LT}/><circle cx="-29" cy="-37" r="1.8" fill="${INK}"/><circle cx="-14" cy="-43" r="1.8" fill="${INK}"/><path d="M-24 -32q3 2 6 0" fill="none" ${Lw(1.4)}/><path d="M-22 -14h-8v-4h8" fill="${white ? WHITE : grey}" ${LT}/>`;
}

/** The grey paw on the window sill (stone 3), white with flour from stone 4. */
const pawSvg = (x, y, white = false) => `<g transform="translate(${x} ${y})"><path d="M-8 0Q-9 -8 0 -8Q9 -8 8 0Z" fill="${white ? WHITE : '#9aa0b5'}" ${LT}/><circle cx="-4" cy="-9" r="2.2" fill="${white ? WHITE : '#9aa0b5'}" ${LT}/><circle cx="0" cy="-10.5" r="2.2" fill="${white ? WHITE : '#9aa0b5'}" ${LT}/><circle cx="4" cy="-9" r="2.2" fill="${white ? WHITE : '#9aa0b5'}" ${LT}/></g>`;

/** The tall standing clock of the goats' house (the youngest hides in its case): face, pendulum window, the eyes
 *  of the youngest from stone 5 to 9. */
function standingClock(x, y, hiding) {
  return `<g transform="translate(${x} ${y})"><rect x="-13" y="-136" width="26" height="136" rx="3" fill="#c98a5a" ${L}/><path d="M-16 -136Q0 -150 16 -136Z" fill="#a06e48" ${L}/><circle cx="0" cy="-118" r="10" fill="#fffaf0" ${LT}/><path d="M0 -118V-125M0 -118L5 -116" ${Lw(1.6)}/><rect x="-8" y="-96" width="16" height="60" rx="2" fill="#7a4f33" ${LT}/><path d="M0 -94V-56" ${Lw(1.4, '#ffd166')}/><circle cx="0" cy="-54" r="4" fill="#ffd166" ${LT}/>${hiding ? `<circle cx="-3" cy="-78" r="1.8" fill="${WHITE}"/><circle cx="3" cy="-78" r="1.8" fill="${WHITE}"/><circle cx="-3" cy="-78" r="0.8" fill="${INK}"/><circle cx="3" cy="-78" r="0.8" fill="${INK}"/>` : ''}</g>`;
}

/** A kid's ears and eyes peeking out from behind something (a hiding place), round (x, y). */
const peeking = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-6 -2q-6 -2 -6 -7q5 0 7 4M6 -2q6 -2 6 -7q-5 0 -7 4" fill="#fbf7ee" ${LT}/><path d="M-6 2Q-6 -8 0 -8Q6 -8 6 2Z" fill="#fbf7ee" ${LT}/><circle cx="-2.4" cy="-3" r="1.2" fill="${INK}"/><circle cx="2.4" cy="-3" r="1.2" fill="${INK}"/></g>`;

/** The goats' cottage, cut open so the room shows, and the yard with the tree and the road to the market. The story is
 *  told by the scene: moeder leaves (1) and comes home (9), the wolf knocks (2), puts a grey paw on the sill (3), comes
 *  back with a white paw and the door opens (4), the kids hide (5-9), the wolf searches (5-7) and sleeps under the tree
 *  (8-9), everyone comes out and the wolf runs off (10). */
function geitjesMap(pts, pos) {
  const sky = `<rect width="360" height="360" fill="${SKY}"/><circle cx="330" cy="40" r="14" fill="#ffd166" ${L}/>${cloud(300, 90, 0.5)}`;
  const ground = `<path d="M0 300Q120 294 360 302V376H0Z" fill="${GRASS}" ${L}/><path d="M0 170Q40 190 50 240Q58 280 96 300" fill="none" ${Lw(16, '#e8d7bd')}/>${flower(330, 350)}${flower(346, 344, '#ffd166')}${tuft(300, 340)}`;
  const tree = `<rect x="16" y="214" width="12" height="74" rx="4" fill="#8c5d3c" ${L}/><circle cx="22" cy="200" r="34" fill="#7cc47a" ${L}/><circle cx="6" cy="184" r="3" fill="#e8412f" ${LT}/><circle cx="36" cy="206" r="3" fill="#e8412f" ${LT}/>`;
  const birds = `${flyingBird(14, 160, 1.1)}${flyingBird(42, 150, 0.9)}`;
  // the cottage: walls, the open front (the room), the roof
  const room = `<path d="M90 300V150H304V300Z" fill="#fff3d6" ${L}/><path d="M90 300H304" ${Lw(3)}/><path d="M78 154L197 82L316 154Z" fill="#e5604d" ${L}/><path d="M96 296H298" ${Lw(1.2, '#e8d7bd')}/>`;
  const windowArt = `<rect x="132" y="176" width="40" height="36" rx="3" fill="${SKY}" ${LT}/><path d="M152 176V212M132 194H172" ${Lw(1.6)}/><path d="M128 174q8 18 0 40M176 174q-8 18 0 40" fill="#ff8fb1" ${LT}/>`;
  const door = pos >= 4 ? `<rect x="90" y="244" width="22" height="56" fill="#5c4630" ${LT}/><path d="M90 244L72 250V306L90 300Z" fill="#a06e48" ${LT}/>` : `<rect x="90" y="244" width="22" height="56" rx="2" fill="#a06e48" ${LT}/><circle cx="107" cy="274" r="2" fill="#ffd166"/>`;
  const cupboard = `<rect x="116" y="234" width="28" height="66" rx="2" fill="#7cc6fe" ${LT}/><path d="M130 234V300" ${Lw(1.4)}/>`;
  const table = `<rect x="148" y="266" width="52" height="7" rx="2" fill="#c98a5a" ${LT}/><path d="M154 273V300M194 273V300" ${Lw(3.2, '#a06e48')}/>`;
  const bed = `<rect x="204" y="258" width="8" height="42" rx="2" fill="#a06e48" ${LT}/><rect x="210" y="276" width="46" height="16" rx="3" fill="#b58cff" ${LT}/><path d="M212 292V300M254 292V300" ${Lw(3, '#a06e48')}/><ellipse cx="220" cy="272" rx="9" ry="5" fill="${WHITE}" ${LT}/>`;
  const hidden = pos >= 5 && pos <= 8; // line 6 (searching) to line 9 (mother home); out at line 10 (stone 9)
  const clock = standingClock(276, 300, hidden);
  const kidsIn = pos >= 1 && pos <= 4 ? [158, 172, 186, 214, 228, 242, 256].map((x) => `<g transform="translate(${x} 300)">${goatSvg({ kid: true })}</g>`).join('') : '';
  const kidsHide = hidden ? `${peeking(162, 300)}${peeking(186, 300)}${peeking(226, 280)}${peeking(242, 280)}${peeking(130, 252)}${peeking(176, 218)}` : '';
  const kidsOut = pos === 0 || pos >= 9 ? [104, 132, 196, 224, 252, 280, 308].map((x) => `<g transform="translate(${x} 344)">${goatSvg({ kid: true })}</g>`).join('') : '';
  const moeder = pos === 0 || pos >= 9 ? `<g transform="translate(64 344)">${goatSvg({ basket: pos >= 9 })}</g>` : pos === 1 ? `<g transform="translate(40 276) scale(-0.8 0.8)">${goatSvg({ basket: true })}</g>` : pos === 8 ? `<g transform="translate(62 290) scale(0.85)">${goatSvg({ basket: true })}</g>` : '';
  let wolf = '';
  if (pos === 2 || pos === 4) wolf = `<g transform="translate(66 304)">${wolfSvg({ white: pos === 4 })}</g>`;
  else if (pos === 3) wolf = pawSvg(152, 213);
  else if (pos === 5 || pos === 6) wolf = `<g transform="translate(236 300) scale(0.9)">${wolfSvg({ white: true })}</g>`;
  else if (pos === 7 || pos === 8) wolf = `<g transform="translate(64 296)">${wolfSvg({ asleep: true })}</g>`;
  else if (pos >= 9) wolf = `<g transform="translate(344 330) scale(-0.42 0.42)">${wolfSvg()}</g>`; // off to the forest, small, at the edge
  const bell = pos >= 9 ? `<g transform="translate(118 236)"><path d="M-6 6Q-6 -6 0 -6Q6 -6 6 6Z" fill="#ffd166" ${LT}/><circle cx="0" cy="8" r="2" fill="#a06e48"/><path d="M-10 -2q-3 4 0 8M10 -2q3 4 0 8" fill="none" ${Lw(1.4)}/></g>` : '';
  return `${sky}${ground}${lm(8, 'wobble', `${tree}${birds}`)}${room}${windowArt}${lm(4, 'hop', door)}${cupboard}${table}${lm(6, 'wobble', bed)}${lm(2, 'hop', clock)}${kidsIn}${kidsHide}${moeder}${wolf}${bell}${kidsOut}`;
}

/** The way down (terug): the same sky, clouds, castle and village; the stalk winds down from the clouds in a zigzag
 *  through Punt's stones; the giant's bed is empty (the giant climbs after Punt, drawn by mapSvg). */
function terugMap(pts, pos) {
  const sky = `<rect width="360" height="360" fill="${SKY}"/><circle cx="320" cy="214" r="13" fill="#ffd166" ${L}/>`;
  const ground = `<path d="M0 330Q90 320 180 328T360 326V376H0Z" fill="${GRASS}" ${L}/>${house(34, 346, '#ffe1b8', '#e5604d', 30, 22)}${house(330, 350, '#ffd6e0', '#b58cff', 22, 16)}${flower(96, 350)}${flower(110, 354, '#ffd166')}`;
  // the stalk from the cloud's edge (stone 1) through the stalk's stones (2..7) into the grass; stones 8..10 on the grass
  const stalkPts = [[200, 132], ...pts.slice(1, 8), [178, 352]];
  const d = smooth(stalkPts);
  let leaves = '';
  for (let i = 2; i < 8; i++) {
    const [x, y] = pts[i];
    const side = x < 180 ? -1 : 1;
    leaves += `<path d="M${x} ${y + 4}q${side * 12} -2 ${side * 18} -12q${-side * 14} -2 ${-side * 18} 12Z" fill="#7cc47a" ${LT}/>`;
  }
  const stalk = `<path d="${d}" fill="none" ${Lw(13, INK)}/><path d="${d}" fill="none" ${Lw(9, '#5bb85d')}/>${leaves}`;
  const clouds = `<path d="M28 120Q18 102 40 96Q48 80 72 86Q90 74 112 84Q136 74 158 86Q182 76 204 88Q230 80 250 92Q280 84 300 100Q334 98 340 120Q346 146 316 148H56Q22 148 28 120Z" fill="${WHITE}" ${L}/>${cloud(70, 196, 0.6)}${cloud(300, 250, 0.7)}${cloud(40, 270, 0.5)}`;
  const castle = `<g transform="translate(302 124) scale(0.9)"><rect x="-40" y="-60" width="80" height="60" fill="#d8d3ea" ${L}/><rect x="-54" y="-84" width="22" height="84" fill="#c9c2e3" ${L}/><rect x="32" y="-84" width="22" height="84" fill="#c9c2e3" ${L}/><path d="M-58 -84L-43 -104L-28 -84Z" fill="#b58cff" ${L}/><path d="M28 -84L43 -104L58 -84Z" fill="#b58cff" ${L}/><path d="M-14 0V-24Q-14 -38 0 -38Q14 -38 14 -24V0Z" fill="${WOOD}" ${L}/></g>`;
  // the giant's empty bed on the clouds: the giant is up and plays tag
  const bed = `<path d="M30 92Q24 76 44 72Q60 58 100 62Q150 52 196 60Q222 62 224 80Q226 96 204 96H48Q32 96 30 92Z" fill="#eef0fb" ${L}/><ellipse cx="58" cy="84" rx="26" ry="9" fill="${WHITE}" ${L}/><path d="M100 90Q110 70 150 72Q190 70 206 88Z" fill="#ff8fb1" ${L}/>`;
  const nest = `<g transform="translate(${pts[4][0] + 30} ${pts[4][1] - 2})"><path d="M-12 0Q-12 8 0 8Q12 8 12 0Z" fill="${WOOD2}" ${LT}/><circle cx="-4" cy="-3" r="4" fill="#ffd166" ${LT}/><circle cx="4" cy="-3" r="4" fill="#ffd166" ${LT}/><path d="M-1 -3l2 1 -2 1zM7 -3l2 1 -2 1z" fill="#ff8a3d"/></g>`;
  const roofs = `${house(270, 334, '#ffe1b8', '#7cc6fe', 22, 16)}${house(300, 338, '#fff3d6', '#e5604d', 20, 14)}`;
  return `${sky}${stalk}${lm(2, 'wobble', clouds)}${bed}${castle}${lm(8, 'hop', ground)}${lm(6, 'hop', roofs)}${lm(4, 'hop', nest)}`;
}

/** The giant climbing down after Punt, playing tag: friendly and laughing, one hand on the stalk, the other waving.
 *  Round 0 0 (the feet), about 44 units tall (smaller than the stalk is wide at a stone: never looming over Punt). */
export function giantClimberSvg() {
  return (
    `<g transform="scale(0.7)">` +
    `<path d="M-20 0Q-24 -22 -12 -30H12Q24 -22 20 0Z" fill="#7cc6fe" ${L}/>` + // the pyjama
    `<path d="M-14 -24Q-26 -20 -26 -8M14 -24Q30 -30 30 -48" fill="none" ${Lw(8, INK)}/><path d="M-14 -24Q-26 -20 -26 -8M14 -24Q30 -30 30 -48" fill="none" ${Lw(5, '#7cc6fe')}/>` + // one arm down on the stalk, one up waving
    `<circle cx="-26" cy="-6" r="5" fill="#f4c79a" ${LT}/><circle cx="30" cy="-50" r="5" fill="#f4c79a" ${LT}/><path d="M36 -58q4 2 4 6M38 -48q4 0 5 3" fill="none" ${Lw(1.6)}/>` + // the hands, little wave marks
    `<g transform="translate(0 -46) scale(0.72)">${giantHead(true)}</g>` +
    `</g>`
  );
}

/** The giant's head round (0, 0), radius 22: a round face, rosy cheeks, the green night cap with its pompom; asleep
 *  (closed eyes) or awake (open eyes, a big smile). The same head on the map and on the end card. */
/** The giant's head (awake: open eyes and a smile), centred on 0,0, about 60 wide. */
export function giantHeadSvg(awake = true) {
  return giantHead(awake);
}
function giantHead(awake) {
  const eyes = awake ? `<circle cx="-8" cy="-1" r="2.6" fill="${INK}"/><circle cx="8" cy="-1" r="2.6" fill="${INK}"/><path d="M-8 9q8 8 16 0" fill="none" ${Lw(2.2)}/>` : `<path d="M-12 -1q4 3 8 0M4 -1q4 3 8 0" fill="none" ${Lw(2.2)}/><path d="M-4 10q4 3 8 0" fill="none" ${Lw(2)}/>`;
  return `<circle cx="0" cy="0" r="22" fill="#f4c79a" ${L}/><path d="M-21 -6Q-20 -30 6 -30Q26 -28 32 -10Q16 -20 -2 -14Q-12 -11 -21 -6Z" fill="#7cc47a" ${L}/><circle cx="34" cy="-8" r="5.5" fill="${WHITE}" ${LT}/>${eyes}<circle cx="-13" cy="7" r="3.8" fill="#ff8fb1" opacity="0.8"/><circle cx="13" cy="7" r="3.8" fill="#ff8fb1" opacity="0.8"/>`;
}

/** The giant asleep on a cloud cushion above the path: the big head on a pillow, a patchwork quilt up to the chin. */
export function giantAsleepSvg() {
  return giantAsleep();
}
function giantAsleep() {
  return (
    `<path d="M22 104Q16 86 36 82Q50 64 90 70Q140 58 190 66Q232 64 238 90Q240 112 214 112H42Q24 112 22 104Z" fill="#eef0fb" ${L}/>` + // the cushion
    `<ellipse cx="50" cy="94" rx="30" ry="11" fill="${WHITE}" ${L}/>` + // the pillow
    `<path d="M78 102Q76 72 112 68Q150 60 186 70Q218 74 220 92Q220 104 204 104Z" fill="#ff8fb1" ${L}/>` + // the quilt, one soft hump
    `<path d="M112 68Q116 86 112 104M150 62Q154 84 152 104M186 70Q188 88 186 104" fill="none" ${Lw(1.4, '#e0709a')}/><path d="M80 88Q150 80 219 90" fill="none" ${Lw(1.4, '#e0709a')}/>` +
    `<path d="M76 84Q90 78 98 84" fill="none" ${Lw(1.6)}/>` + // the quilt's edge under the chin
    `<g transform="translate(54 78)">${giantHead(false)}</g>` +
    `<g class="rs-zzz">${zzz(90, 46)}</g>`
  );
}

/** A map: the land, the landmarks, the route with its stones; the hero is drawn by reis.js in `.rs-hero` on top. */
export function mapSvg(story, pos, { hero = true } = {}) {
  const s = STORIES[story];
  const pts = s.points;
  const body = story === 'geitjes' ? geitjesMap(pts, pos) : story === 'trein' ? treinMap(pts, pos) : story === 'auto' ? autoMap(pts, pos) : story === 'terug' ? terugMap(pts, pos) : bonenMap(pts, pos);
  const [x, y] = pts[Math.min(pos, STEPS)];
  const h = hero ? `<g class="rs-hero" data-x="${x}" data-y="${y}" transform="translate(${x} ${y})"><g class="rs-hero-in">${heroSvg(story, pos)}</g></g>` : '';
  // the way down: the giant, GIANT_GAP stones behind (moved like the hero by reis.js)
  const [gx, gy] = story === 'terug' ? giantPoint(pos) : [0, 0];
  const g = story === 'terug' && hero ? `<g class="rs-chaser" transform="translate(${gx} ${gy})">${giantClimberSvg()}</g>` : '';
  return `<svg viewBox="0 0 360 360" aria-hidden="true">${body}<g class="rs-stones">${stones(pts, pos)}</g>${g}${h}</svg>`;
}

/** Which way the hero faces at step `pos`: left (-1) when the route goes left from here (the last step: as it came). */
export function facing(story, pos) {
  const pts = STORIES[story].points;
  const a = pts[Math.max(0, Math.min(pos, STEPS - 1))];
  const b = pts[Math.max(1, Math.min(pos + 1, STEPS))];
  if (pos >= STEPS) return pts[STEPS][0] < pts[STEPS - 1][0] ? -1 : 1;
  return b[0] < a[0] - 1 ? -1 : 1;
}

// ---------- the end scenes (240 by 150) ----------

export function endSvg(story) {
  if (story === 'geitjes')
    // everyone safe: moeder geit with her seven kids in front of the house, the bell rung, the wolf far off in the forest
    return `<svg viewBox="0 0 240 150" aria-hidden="true"><rect width="240" height="150" fill="${SKY}"/><path d="M150 112V54H232V112Z" fill="#fff3d6" ${L}/><path d="M142 58L191 26L240 58Z" fill="#e5604d" ${L}/><rect x="160" y="78" width="18" height="34" fill="#a06e48" ${LT}/>${tree(22, 116, 1.1)}<g transform="translate(40 76) scale(-0.3 0.3)">${wolfSvg()}</g><path d="M0 110Q120 104 240 112V150H0Z" fill="${GRASS}" ${L}/><g transform="translate(52 134) scale(1.3)">${goatSvg({ basket: true })}</g>${[92, 112, 132, 152, 172, 192, 212].map((x, i) => `<g transform="translate(${x} ${136 + (i % 2) * 4}) scale(1.25)">${goatSvg({ kid: true })}</g>`).join('')}<g transform="translate(196 70)"><path d="M-7 7Q-7 -7 0 -7Q7 -7 7 7Z" fill="#ffd166" ${LT}/><circle cx="0" cy="9" r="2.2" fill="#a06e48"/></g></svg>`;
  if (story === 'trein')
    return `<svg viewBox="0 0 240 150" aria-hidden="true"><rect width="240" height="150" fill="${SKY}"/><path d="M0 104Q60 70 120 74Q190 78 240 100V150H0Z" fill="${GRASS2}" ${L}/>${bunting(14, 22, 226, 18, 10)}${friend('blokje', 70, 114, 46)}${friend('bol', 120, 112, 52)}${friend('punt', 170, 114, 46)}<path d="M109 71L120 46L131 71Z" fill="#ffd166" ${LT}/><circle cx="120" cy="46" r="3" fill="#e5604d" ${LT}/>${present(44, 132, '#ff8fb1', '#ffd166', 1.1)}${present(200, 132, '#b58cff', '#7cc47a', 1)}${present(220, 134, '#7cc6fe', '#e5604d', 0.8)}${balloon(26, 120, '#e5604d', 30)}${balloon(36, 122, '#ffd166', 38)}${balloon(212, 114, '#7cc6fe', 34)}</svg>`;
  if (story === 'auto')
    return `<svg viewBox="0 0 240 150" aria-hidden="true"><rect width="240" height="150" fill="${SKY}"/><path d="M0 80Q60 86 120 80T240 82V104H0Z" fill="${WATER}" ${L}/><path d="M0 100Q80 94 160 100T240 98V150H0Z" fill="${SAND}" ${L}/><circle cx="34" cy="30" r="13" fill="#ffd166" ${L}/><g transform="translate(160 34) rotate(12)"><path d="M0 -18L13 0L0 18L-13 0Z" fill="#ff8fb1" ${L}/><path d="M0 -18V18M-13 0H13" ${Lw(1.4)}/></g><path d="M160 52Q150 80 130 98" fill="none" ${Lw(1.2)}/><path d="M160 52q-6 8 -2 14q4 6 -2 12" fill="none" ${Lw(1.2, '#e5604d')}/>${friend('bol', 120, 136, 42)}${friend('punt', 86, 138, 38)}<g transform="translate(200 140) scale(1.1)">${carSvg({ kite: false, riders: false })}</g><path d="M30 130l3 -12h10l3 12z" fill="#7cc6fe" ${LT}/></svg>`;
  if (story === 'terug')
    // the bottom: the giant back on the clouds, laughing and waving; the stalk sawn through and lying in the grass; Punt with the saw and the golden egg
    return `<svg viewBox="0 0 240 150" aria-hidden="true"><rect width="240" height="150" fill="${SKY}"/><path d="M110 82Q100 62 124 56Q150 40 184 50Q214 44 228 62Q246 78 230 88H120Q108 88 110 82Z" fill="${WHITE}" ${L}/>${giantAwake()}<path d="M0 124Q120 114 240 124V150H0Z" fill="${GRASS}" ${L}/><path d="M28 132Q70 126 150 136" fill="none" ${Lw(9, INK)}/><path d="M28 132Q70 126 150 136" fill="none" ${Lw(6, '#5bb85d')}/><path d="M60 128q4 -12 14 -14q-2 12 -14 14ZM110 132q6 -10 16 -10q-4 10 -16 10Z" fill="#7cc47a" ${LT}/><rect x="22" y="122" width="10" height="12" rx="3" fill="#5bb85d" ${LT}/>${friend('punt', 66, 120, 36)}<g transform="translate(86 108) rotate(20)"><rect x="-2" y="-4" width="20" height="7" rx="1" fill="#d6d9e4" ${LT}/><path d="M0 3l2 3 2 -3 2 3 2 -3 2 3 2 -3 2 3 2 -3" fill="none" ${Lw(1.2)}/><rect x="-10" y="-5" width="9" height="9" rx="2" fill="#e5604d" ${LT}/></g><path d="M40 94Q48 94 48 104Q48 112 40 112Q32 112 32 104Q32 94 40 94Z" fill="#ffd166" ${LT}/></svg>`;
  return `<svg viewBox="0 0 240 150" aria-hidden="true"><rect width="240" height="150" fill="${SKY}"/><path d="M110 82Q100 62 124 56Q150 40 184 50Q214 44 228 62Q246 78 230 88H120Q108 88 110 82Z" fill="${WHITE}" ${L}/>${giantAwake()}<path d="M40 150Q50 110 44 70Q40 40 58 16" fill="none" ${Lw(9, INK)}/><path d="M40 150Q50 110 44 70Q40 40 58 16" fill="none" ${Lw(6, '#5bb85d')}/><path d="M46 104q12 -2 18 -12q-14 -2 -18 12ZM44 70q-12 -2 -18 -12q14 -2 18 12Z" fill="#7cc47a" ${LT}/>${friend('punt', 64, 112, 38)}<path d="M76 92Q84 92 84 102Q84 110 76 110Q68 110 68 102Q68 92 76 92Z" fill="#ffd166" ${LT}/><path d="M0 138Q120 128 240 138V150H0Z" fill="${GRASS}" ${L}/></svg>`;
}

/** The giant awake, sitting up on the clouds, smiling, one hand raised to wave. */
export function giantAwakeSvg() {
  return giantAwake();
}
function giantAwake() {
  return (
    `<g transform="translate(176 26)">` +
    `<path d="M-32 62Q-36 34 -14 30H14Q36 34 32 62Z" fill="#7cc6fe" ${L}/>` + // the pyjama
    `<path d="M24 40Q42 28 44 10" fill="none" ${Lw(10, INK)}/><path d="M24 40Q42 28 44 10" fill="none" ${Lw(6.5, '#7cc6fe')}/><circle cx="44" cy="6" r="7" fill="#f4c79a" ${LT}/>` + // the waving arm
    `<g transform="translate(0 8) scale(0.85)">${giantHead(true)}</g>` +
    `</g>`
  );
}

// ---------- the questions' pictures ----------

/** A shape for the shapes question (rondje, vierkant, driehoek, ster), all in one colour, in a 40 by 40 box. */
export function shapeSvg(shape, { outline = false } = {}) {
  const d = {
    rondje: '<circle cx="20" cy="20" r="15"/>',
    vierkant: '<rect x="6" y="6" width="28" height="28" rx="3"/>',
    driehoek: '<path d="M20 4l17 30H3z"/>',
    ster: '<path d="M20 3l4.9 10.3 11.1 1.4-8.2 7.7 2.1 11.1L20 28l-9.9 5.5 2.1-11.1L4 14.7l11.1-1.4z"/>',
  }[shape];
  // the asked shape over the question: an outline only, so it is plainly not one of the choices
  if (outline) return `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="2.6" stroke-dasharray="4 3" stroke-linejoin="round">${d}</g></svg>`;
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="#7cc6fe" ${L}>${d}</g></svg>`;
}

/** Kleurenkermis's shape for a colour (so colour is never the only cue), small, white with an ink line, round (cx, cy). */
function colourMark(colour, cx, cy, s = 0.32) {
  const d = {
    circle: '<circle cx="20" cy="20" r="15"/>',
    square: '<rect x="6" y="6" width="28" height="28" rx="4"/>',
    triangle: '<path d="M20 4l16 29H4z"/>',
    diamond: '<path d="M20 3l16 17-16 17L4 20z"/>',
  }[COLOUR_SHAPE[colour]];
  return `<g transform="translate(${r1(cx - 20 * s)} ${r1(cy - 20 * s)}) scale(${s})"><g fill="${WHITE}" ${Lw(4)}>${d}</g></g>`;
}

/** The asked colour over a 3-5 colour question: a soft paint blob (never one of the shapes of the shape questions) in
 *  that colour, with the colour's own small mark, as on the choices. */
export function blobSvg(colour) {
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 20Q4 8 16 7Q24 2 30 9Q38 12 35 22Q37 33 25 33Q16 38 10 30Q3 27 8 20Z" fill="${INKS[colour]}" ${L}/>${colourMark(colour, 21, 20)}</svg>`;
}

/** Ten-frames (two rows of five each) for a sum to `total` (10 or up to 20): `n` counters, the empty cells up to the
 *  total are what is missing (count them: the answer); cells past the total are grey and dashed (not part of it). */
export function tenFrameSvg(n, total = 10) {
  const frames = Math.max(1, Math.ceil(total / 10));
  let s = '';
  for (let k = 0; k < frames * 10; k++) {
    const f = Math.floor(k / 10);
    const j = k % 10;
    const x = 4 + f * 100 + (j % 5) * 18;
    const y = 4 + Math.floor(j / 5) * 18;
    const inside = k < total;
    s += inside ? `<rect x="${x}" y="${y}" width="18" height="18" fill="${WHITE}" ${LT}/>` : `<rect x="${x}" y="${y}" width="18" height="18" fill="#ecebf3" stroke="#b9b6cc" stroke-width="1.2" stroke-dasharray="2 2"/>`;
    if (k < n) s += `<circle cx="${x + 9}" cy="${y + 9}" r="6" fill="#ff8a3d" ${LT}/>`;
  }
  return `<svg viewBox="0 0 ${frames * 100 - 2} 44" aria-hidden="true">${s}</svg>`;
}

/** The story's thing in a colour, in a 40 by 48 box, with the colour's own shape on it. */
export function colouredSvg(thing, colour) {
  const c = INKS[colour];
  let art = '';
  if (thing === 'ballon') art = `<path d="M20 46q-4 -6 0 -12" fill="none" ${Lw(1.6)}/><path d="M20 34l-3 3h6z" fill="${c}" ${LT}/><ellipse cx="20" cy="18" rx="13" ry="16" fill="${c}" ${L}/>${colourMark(colour, 20, 19)}`;
  else if (thing === 'emmer') art = `<path d="M8 14Q20 -2 32 14" fill="none" ${Lw(2.4)}/><path d="M6 16H34L30 44H10Z" fill="${c}" ${L}/><path d="M6 16H34" ${Lw(3.4)}/>${colourMark(colour, 20, 30)}`;
  else art = `<path d="M8 28Q6 12 22 12Q34 12 34 24Q34 38 18 38Q10 38 8 28Z" fill="${c}" ${L}/><circle cx="27" cy="10" r="8" fill="${c}" ${L}/><path d="M34 9l6 2 -6 3z" fill="#ff8a3d" ${LT}/><circle cx="29" cy="8" r="1.6" fill="${INK}"/><path d="M14 38l-2 8M22 38l0 8" ${Lw(2)}/><path d="M6 24L-0 18" ${Lw(2.4)}/>${colourMark(colour, 19, 26)}`;
  return `<svg viewBox="0 0 40 48" aria-hidden="true">${art}</svg>`;
}

/** One thing to count (a present, a sheep, a bean), in a 40 by 40 box. */
export function countThingSvg(thing) {
  if (thing === 'geitje') return `<svg viewBox="-14 -34 40 36" aria-hidden="true">${goatSvg({ kid: true })}</svg>`;
  if (thing === 'klop') return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6l3 9 9-3-6 8 8 5-10 1 1 9-6-7-6 7 1-9-10-1 8-5-6-8 9 3z" fill="#ffd166" ${LT}/></svg>`;
  if (thing === 'poot') return `<svg viewBox="-12 -16 24 20" aria-hidden="true">${pawSvg(0, 2)}</svg>`;
  if (thing === 'vogel') return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 26Q6 14 20 14Q32 14 32 24Q32 32 18 32Q10 32 8 26Z" fill="#7cc6fe" ${L}/><circle cx="27" cy="13" r="7" fill="#7cc6fe" ${L}/><path d="M33 12l5 2 -5 2z" fill="#ff8a3d" ${LT}/><circle cx="29" cy="11" r="1.5" fill="${INK}"/></svg>`;
  if (thing === 'mand') return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 20h24l-3 14H11z" fill="#e2b07a" ${L}/><path d="M11 20q9 -16 18 0" fill="none" ${Lw(2.4, WOOD)}/><path d="M10 26h20" ${Lw(1.2, WOOD)}/></svg>`;
  if (thing === 'blad') return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 32Q8 10 32 8Q32 30 8 32Z" fill="#7cc47a" ${L}/><path d="M10 30L28 12" ${Lw(1.4, '#3fae5e')}/></svg>`;
  if (thing === 'wolk') return `<svg viewBox="-32 -20 64 28" aria-hidden="true">${cloud(0, 0, 0.9)}</svg>`;
  if (thing === 'munt') return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="13" fill="#ffd166" ${L}/><circle cx="20" cy="20" r="8" fill="none" ${Lw(1.6, '#e0a100')}/></svg>`;
  if (thing === 'ei') return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6Q32 6 32 24Q32 34 20 34Q8 34 8 24Q8 6 20 6Z" fill="#ffd166" ${L}/><path d="M14 14q3 -4 7 -4" fill="none" stroke="${WHITE}" stroke-width="2" stroke-linecap="round" opacity="0.8"/></svg>`;
  if (thing === 'zzz') return `<svg viewBox="-8 -18 26 20" aria-hidden="true"><path d="M-5 -14H6L-5 -2H6" fill="none" ${Lw(2.6, '#6b6699')}/></svg>`;
  if (thing === 'cadeau') return `<svg viewBox="0 0 40 40" aria-hidden="true">${present(20, 36, '#ff8fb1', '#ffd166', 1.7)}</svg>`;
  if (thing === 'bloem') return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 22V38" ${Lw(2.6, '#3fae5e')}/><path d="M20 32q-8 -2 -9 -8q7 0 9 6" fill="#7cc47a" ${L}/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${20 + 7 * Math.cos((a * Math.PI) / 180)}" cy="${14 + 7 * Math.sin((a * Math.PI) / 180)}" r="6" fill="#ff8fb1" ${L}/>`).join('')}<circle cx="20" cy="14" r="4.5" fill="#ffd166" ${L}/></svg>`;
  if (thing === 'appel') return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 12Q30 6 33 18Q35 32 24 34Q20 33 16 34Q5 32 7 18Q10 6 20 12Z" fill="#ff6b6b" ${L}/><path d="M20 12q0 -5 3 -8" fill="none" ${Lw(2.2, WOOD)}/><path d="M22 8q6 -5 10 -1q-5 4 -10 1z" fill="#7cc47a" ${L}/><path d="M12 18q1 -4 4 -5" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.7"/></svg>`;
  if (thing === 'schaap') return `<svg viewBox="-32 -50 66 54" aria-hidden="true">${FARM_ART.schaap}</svg>`;
  // a bean: a kidney shape, its little scar on the inside curve
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 22Q4 8 18 8Q26 8 28 14Q30 18 34 18Q38 20 36 26Q32 34 20 34Q8 34 6 22Z" fill="#a8d96f" ${L}/><path d="M26 20q2 2 5 1" fill="none" ${Lw(2, '#5f8f3a')}/><path d="M11 16q3 -4 8 -4" fill="none" stroke="${WHITE}" stroke-width="2" stroke-linecap="round" opacity="0.7"/></svg>`;
}

/** The size questions' pictures: three kids (small, middle, big), or the house, the tree and the beanstalk (thing
 *  'hoogte': which is the highest). */
export function sizeSvg(thing, size) {
  const k = { klein: 0.55, middel: 0.8, groot: 1.05 }[size];
  if (thing === 'geitje') return `<svg viewBox="-22 -50 56 52" aria-hidden="true"><g transform="scale(${k})">${goatSvg({ kid: true }).replace('scale(0.62)', 'scale(1)')}</g></svg>`;
  if (size === 'klein') return `<svg viewBox="-24 -60 48 62" aria-hidden="true">${house(0, 0, '#ffe1b8', '#e5604d', 30, 22)}</svg>`;
  if (size === 'middel') return `<svg viewBox="-24 -60 48 62" aria-hidden="true">${tree(0, 0, 1.4)}</svg>`;
  return `<svg viewBox="-24 -60 48 62" aria-hidden="true"><path d="M0 0Q-8 -20 0 -34Q8 -48 0 -60" fill="none" ${Lw(7, INK)}/><path d="M0 0Q-8 -20 0 -34Q8 -48 0 -60" fill="none" ${Lw(4.6, '#5bb85d')}/><path d="M-2 -18q-10 -2 -14 -10q10 0 14 10ZM2 -42q10 -2 14 -10q-10 0 -14 10Z" fill="#7cc47a" ${LT}/></svg>`;
}

/** Little dots under a number (1 to 6): a non-reader can count them too. */
export function dotsSvg(n) {
  let s = '';
  const w = n * 9;
  for (let k = 0; k < n; k++) s += `<circle cx="${r1(-w / 2 + 4.5 + k * 9)}" cy="0" r="3" fill="${INK}"/>`;
  return `<svg viewBox="${r1(-w / 2 - 2)} -5 ${w + 4} 10" aria-hidden="true">${s}</svg>`;
}

// ---------- the menu, the how-to card, the tile ----------

/** A story's card picture: the map at the start, without the hero. */
export const storyCardSvg = (story) => mapSvg(story, 0, { hero: true });

export function howSvg() {
  const pts = [[20, 70], [70, 70], [120, 70], [170, 70]];
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect width="220" height="100" rx="14" fill="${GRASS}"/><path d="M0 0H220V40Q160 50 110 38T0 40Z" fill="${SKY}"/>${railway([[0, 70], ...pts, [220, 70]])}${pts.slice(1).map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="6.5" fill="${k === 0 ? '#ffd166' : WHITE}" ${LT}/>${k === 0 ? `<path d="M${x - 2.8} ${y}l2 2 3.8 -4" fill="none" ${Lw(1.8)}/>` : ''}`).join('')}<circle cx="120" cy="70" r="10.5" fill="none" ${Lw(2.6, '#ff8a3d')}/><g transform="translate(70 70)">${trainSvg()}</g>${cloud(170, 20, 0.5)}<path d="M150 46l8 -8M162 52l10 -4M146 34l2 -10" ${Lw(2, '#ffd166')}/></svg>`;
}

export function tileSvg() {
  const pts = [[8, 100], [40, 96], [70, 100], [100, 92], [118, 92]];
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="${SKY}"/><path d="M0 80Q40 66 70 76T120 72V120H0Z" fill="${GRASS}" ${L}/>${cloud(96, 24, 0.55)}<path d="M28 82Q20 60 30 40Q38 22 30 6" fill="none" ${Lw(8, INK)}/><path d="M28 82Q20 60 30 40Q38 22 30 6" fill="none" ${Lw(5, '#5bb85d')}/><path d="M26 60q10 -2 14 -10q-12 -2 -14 10ZM31 36q-10 -2 -14 -10q12 -2 14 10Z" fill="#7cc47a" ${LT}/>${railway(pts)}<g transform="translate(64 98) scale(1.05)">${trainSvg()}</g>${balloon(100, 70, '#e5604d', 18)}${balloon(108, 72, '#ffd166', 22)}<rect x="1" y="1" width="118" height="118" rx="17" fill="none" ${L}/></svg>`;
}

/** Every drawing, for the tests (no ids, url(#), styles or text). */
export function allArt() {
  const out = [howSvg(), tileSvg()];
  for (const s of Object.keys(STORIES)) {
    for (let p = 0; p <= STEPS; p++) out.push(mapSvg(s, p));
    out.push(endSvg(s), countThingSvg(STORIES[s].count));
    for (const c of Object.keys(COLOUR_SHAPE).slice(0, 4)) out.push(colouredSvg(STORIES[s].colour, c));
  }
  for (const sh of ['rondje', 'vierkant', 'driehoek', 'ster']) out.push(shapeSvg(sh), shapeSvg(sh, { outline: true }));
  for (const th of ['geitje', 'klop', 'poot', 'vogel', 'mand', 'blad', 'wolk', 'munt', 'ei', 'zzz', 'boon']) out.push(countThingSvg(th));
  for (const th of ['geitje', 'hoogte']) for (const sz of ['klein', 'middel', 'groot']) out.push(sizeSvg(th, sz));
  out.push(goatSvg(), goatSvg({ kid: true }), wolfSvg(), wolfSvg({ asleep: true }));
  for (let n = 1; n <= 6; n++) out.push(dotsSvg(n));
  for (let n = 0; n <= 10; n++) out.push(tenFrameSvg(n));
  for (let t = 11; t <= 20; t++) out.push(tenFrameSvg(t - 4, t));
  for (const c of ['rood', 'blauw', 'geel', 'groen']) out.push(blobSvg(c));
  out.push(giantClimberSvg());
  void BEATS;
  return out;
}
