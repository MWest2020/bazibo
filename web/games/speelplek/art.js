// Speelplek's drawings, all ours, in code (no ids, url(#), styles or text in any drawing; tested): the three
// places (a house, a garden, a street) by day and by night, what opens and closes in them, the things a
// child moves, the home tile and the how-to card. Flat fills with the ink outline, as in the rest of Bazibo.
// The friends are Disco's and Aankleden's (`friendSvg`), so they look the same everywhere; the hats are
// Aankleden's, the food Keukentje's, the flowers and animals Mijn tuintje's.
import { friendSvg, pieceSvg, accessoryOn } from '../aankleden/art.js';
import { ingredientSvg } from '../keuken/art.js';
import { GARDEN_ART, GARDEN_FRAMES } from '../tuintje/garden-art.js';
import { FARM_ART, FARM_FRAMES } from './farm-art.js';
import { W, H, KINDS, SCENES, sceneById, thingOf, fixedOf, boxOf } from './rules.js';

export const INK = '#28245c';
const L = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
const LT = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;

/** The friend's drawing window (in Disco's 0 0 100 140 build): the body, with room for a hat. */
export const FRIEND_VB = Object.freeze({ x: -8, y: -8, w: 116, h: 144 });
/** The part of that window a hat is drawn in (its top): a worn hat is a button of its own there. */
export const HAT_VB = Object.freeze({ x: -8, y: -8, w: 116, h: 52 });

export const FIXED_PAD = 70; // a fixed thing's drawing reaches this far round its box (fixedSvg)
const vb = (b) => `${b.x} ${b.y} ${b.w} ${b.h}`;
const svgOf = (box, inner, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} viewBox="${box.join(' ')}" aria-hidden="true">${inner}</svg>`;
const stars = (pts) => pts.map(([x, y, r = 1.6]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6c8"/>`).join('');
const glow = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffe9a0" opacity="0.28"/><circle cx="${cx}" cy="${cy}" r="${r * 0.62}" fill="#ffe08a" opacity="0.34"/>`;

// ---------- the places ----------

const SKY = { day: '#cdeefc', night: '#26315f' };
/** Where the sun (by night the moon) stands in each place's sky, its radius: a tap there turns day into night ('speelplek-zon'). */
export const SUN_AT = Object.freeze({ huis: Object.freeze([360, 36]), tuin: Object.freeze([354, 44]), straat: Object.freeze([300, 36]), boerderij: Object.freeze([352, 40]) });
export const SUN_R = 15;

function skyBits(night, sun = [352, 40]) {
  if (night) return `${stars([[40, 30], [90, 54], [150, 22], [250, 30], [300, 60], [372, 90], [20, 110], [330, 20, 1.2], [210, 52, 1.2]])}<path d="M${sun[0] + 6} ${sun[1] - 14}a15 15 0 1 0 9 25 12 12 0 0 1 -9 -25z" fill="#fff1b8" ${LT}/>`;
  return `<circle cx="${sun[0]}" cy="${sun[1]}" r="${SUN_R}" fill="#ffd166" stroke="#f0b43c" stroke-width="2"/><path d="M40 52q8-10 18-4q8-8 18 0q8 0 8 8H36q-4-4 4-4z" fill="#ffffff" opacity="0.9"/><path d="M250 30q6-8 14-3q7-6 14 0q7 0 7 6H246q-3-3 4-3z" fill="#ffffff" opacity="0.85"/>`;
}

/** A window pane: the sky outside by day or by night. */
function pane(x, y, w, h, night) {
  const sky = night ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#26315f"/>${stars([[x + w * 0.25, y + h * 0.3], [x + w * 0.7, y + h * 0.55], [x + w * 0.45, y + h * 0.8, 1.2]])}` : `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#bfe8fb"/><path d="M${x + 6} ${y + h * 0.4}q5-5 10-1q5-4 10 1z" fill="#ffffff"/>`;
  return `${sky}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" ${L} stroke-width="3"/><path d="M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}" ${L} stroke-width="2.4"/>`;
}

function houseScene(night) {
  return `<rect width="${W}" height="${H}" fill="${night ? SKY.night : SKY.day}"/>${skyBits(night, SUN_AT.huis)}
<rect x="0" y="424" width="${W}" height="16" fill="${night ? '#3f6a45' : '#8fd18a'}"/>
<path d="M200 10L6 78H394Z" fill="#e5604d" ${L}/><path d="M200 26L44 74H356Z" fill="#f4a08f" opacity="0.5"/>
<rect x="164" y="40" width="72" height="30" rx="4" fill="#fff6e0" ${L}/><path d="M176 62q24-26 48 0" fill="none" ${LT}/>
<rect x="20" y="76" width="360" height="156" fill="#fde3ec" ${L}/>
<rect x="20" y="238" width="360" height="184" fill="#fff1d6" ${L}/>
<rect x="16" y="228" width="368" height="12" fill="#c98a5a" ${L}/>
<rect x="16" y="418" width="368" height="10" fill="#c98a5a" ${L}/>
${[100, 140, 180].map((y) => `<path d="M24 ${y}H376" stroke="#f6c8d8" stroke-width="2"/>`).join('')}
${pane(176, 96, 68, 54, night)}
<rect x="168" y="150" width="84" height="6" rx="2" fill="#e9c38a" ${LT}/>
<rect x="34" y="176" width="10" height="54" rx="3" fill="#a06e48" ${LT}/><rect x="146" y="188" width="8" height="42" rx="3" fill="#a06e48" ${LT}/>
<rect x="34" y="196" width="120" height="18" rx="6" fill="#ffffff" ${L}/><path d="M80 196h72v18H86q-6-9-6-18z" fill="#7cc6fe" ${L}/>
<path d="M86 202h62M90 208h56" stroke="#ffffff" stroke-width="2" opacity="0.7"/><rect x="48" y="184" width="28" height="12" rx="6" fill="#fff6e0" ${LT}/>
${pane(200, 270, 84, 50, night)}
<rect x="94" y="352" width="76" height="68" fill="#8fd3c7" ${L}/><rect x="90" y="346" width="84" height="8" rx="2" fill="#e9e3d8" ${L}/>
<rect x="116" y="346" width="34" height="6" rx="2" fill="#bfc9d3" ${LT}/><path d="M132 360v52" ${LT}/><circle cx="124" cy="386" r="2.5" fill="${INK}"/><circle cx="140" cy="386" r="2.5" fill="${INK}"/>
<rect x="196" y="360" width="100" height="8" rx="3" fill="#c98a5a" ${L}/><path d="M206 368v52M286 368v52" ${L} stroke-width="5"/>
<path d="M212 420h84" stroke="#e8c89a" stroke-width="5" opacity="0.6"/>
<rect x="44" y="254" width="34" height="26" rx="3" fill="#ffffff" ${LT}/><path d="M50 274l8-10 6 6 4-4 6 8z" fill="#7cc47a"/><circle cx="70" cy="262" r="3" fill="#ffd166"/>
<rect x="210" y="380" width="70" height="4" fill="none"/>
<ellipse cx="250" cy="421" rx="54" ry="4" fill="#e5604d" opacity="0.25"/>
${night ? `<rect width="${W}" height="${H}" fill="#0d1440" opacity="0.28"/>` : ''}`;
}

function gardenScene(night) {
  const grass = night ? '#3f6a45' : '#a7dc92';
  return `<rect width="${W}" height="${H}" fill="${night ? SKY.night : SKY.day}"/>${skyBits(night, SUN_AT.tuin)}
<path d="M0 250Q90 214 190 238T400 228V440H0Z" fill="${night ? '#35593b' : '#c6ecb4'}"/>
<path d="M0 330H400V440H0Z" fill="${grass}"/>
${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<rect x="${146 + k * 26}" y="300" width="14" height="44" rx="5" fill="#fff6e0" ${LT}/>`).join('')}<path d="M140 312H400M140 330H400" ${L} stroke-width="3"/>
<rect x="292" y="190" width="18" height="140" fill="#8c5d3c" ${L}/><circle cx="300" cy="168" r="54" fill="#7cc47a" ${L}/><circle cx="270" cy="190" r="28" fill="#7cc47a" ${L}/><circle cx="332" cy="192" r="30" fill="#7cc47a" ${L}/>
${[[280, 150], [318, 160], [296, 196], [340, 186]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#e8412f" ${LT}/>`).join('')}
<rect x="232" y="364" width="92" height="10" rx="3" fill="#c98a5a" ${L}/><rect x="236" y="340" width="84" height="8" rx="3" fill="#c98a5a" ${L}/><path d="M244 374v46M312 374v46M246 348v16M310 348v16" ${L} stroke-width="4"/>
<path d="M0 420H400" stroke="${night ? '#2f5236' : '#86c56f'}" stroke-width="3"/>
${[[30, 430], [180, 432], [262, 428], [352, 434]].map(([x, y]) => `<path d="M${x} ${y}l3-7 3 7M${x + 8} ${y}l2-5 2 5" fill="none" stroke="${night ? '#2f5236' : '#5fa84c'}" stroke-width="2"/>`).join('')}
${night ? `<rect width="${W}" height="${H}" fill="#0d1440" opacity="0.22"/>` : ''}`;
}

function streetScene(night) {
  return `<rect width="${W}" height="${H}" fill="${night ? SKY.night : SKY.day}"/>${skyBits(night, SUN_AT.straat)}
<rect x="0" y="120" width="150" height="300" fill="#ffd9a8" ${L}/><rect x="150" y="160" width="250" height="260" fill="#c9e2f6" ${L}/>
<path d="M150 160L275 96L400 160" fill="#7f9ccf" ${L}/>
${pane(176, 186, 56, 46, night)}${pane(258, 186, 56, 46, night)}${pane(176, 250, 56, 46, night)}${pane(258, 250, 56, 46, night)}
${pane(20, 140, 50, 40, night)}${pane(84, 140, 50, 40, night)}
<rect x="22" y="282" width="124" height="56" fill="#e9c38a" ${L}/><path d="M22 300h124M22 318h124M62 282v56M104 282v56" ${LT}/>
<rect x="18" y="338" width="132" height="82" fill="#c98a5a" ${L}/><path d="M30 352h108M30 372h108M30 392h108" stroke="#a06e48" stroke-width="2"/>
<path d="M26 236V338M142 236V338" ${L} stroke-width="4"/>
<rect x="0" y="420" width="${W}" height="20" fill="${night ? '#59607a' : '#cfd3dc'}" ${L}/>
${[40, 120, 200, 280, 360].map((x) => `<path d="M${x} 420v20" stroke="#9aa1b3" stroke-width="2"/>`).join('')}
${night ? `<rect width="${W}" height="${H}" fill="#0d1440" opacity="0.26"/>` : ''}`;
}

/** A small mill far off on the hills, its sails still (nothing moves by itself). */
function windmill(night) {
  const cx = 300;
  const cy = 128;
  const sail = (a) => {
    const r = (a * Math.PI) / 180;
    const ex = (cx + Math.cos(r) * 34).toFixed(1);
    const ey = (cy + Math.sin(r) * 34).toFixed(1);
    const px = (Math.cos(r + Math.PI / 2) * 6).toFixed(1);
    const py = (Math.sin(r + Math.PI / 2) * 6).toFixed(1);
    return `<path d="M${cx} ${cy}L${ex} ${ey}" ${L}/><path d="M${(cx + Math.cos(r) * 10).toFixed(1)} ${(cy + Math.sin(r) * 10).toFixed(1)}L${ex} ${ey}l${px} ${py}L${(cx + Math.cos(r) * 10 + Number(px)).toFixed(1)} ${(cy + Math.sin(r) * 10 + Number(py)).toFixed(1)}Z" fill="${night ? '#5a6488' : '#fff6e0'}" ${LT}/>`;
  };
  return `<path d="M${cx - 10} 190L${cx - 6} ${cy + 4}H${cx + 6}L${cx + 10} 190Z" fill="${night ? '#6b5a6e' : '#c98a5a'}" ${L}/><path d="M${cx - 8} ${cy + 6}L${cx} ${cy - 6}L${cx + 8} ${cy + 6}Z" fill="${night ? '#4a3f6b' : '#8c5d3c'}" ${LT}/>${[45, 135, 225, 315].map(sail).join('')}<circle cx="${cx}" cy="${cy}" r="3" fill="${INK}"/>`;
}

/** The farm ('speelplek-boerderij'): hills and a field far off, the fence of the meadow, the meadow, the yard. The
 *  barn, the henhouse, the vegetable patch and the tractor are what opens (FIXED_ART), drawn on top. */
function farmScene(night) {
  const hill = night ? '#35593b' : '#c6ecb4';
  const meadow = night ? '#3f6a45' : '#a7dc92';
  const yard = night ? '#4d5a40' : '#e4edc0';
  return `<rect width="${W}" height="${H}" fill="${night ? SKY.night : SKY.day}"/>${skyBits(night, SUN_AT.boerderij)}
<path d="M0 214Q70 168 150 196T300 182T400 196V310H0Z" fill="${hill}"/>
<path d="M190 200Q250 176 330 190L400 186V230H170Z" fill="${night ? '#5a5a3c' : '#f2d98a'}"/>${[206, 226, 246, 266, 286, 306, 326, 346, 366, 386].map((x) => `<path d="M${x} 196l-6 30" stroke="${night ? '#4a4a30' : '#d9b860'}" stroke-width="2"/>`).join('')}${windmill(night)}
<path d="M0 238Q120 222 220 236T400 230V316H0Z" fill="${meadow}"/>
${[150, 196, 242, 288, 334, 380].map((x) => `<rect x="${x}" y="246" width="9" height="40" rx="3" fill="#c98a5a" ${LT}/>`).join('')}<path d="M136 256H400M136 274H400" ${L} stroke-width="3"/><path d="M136 256H400M136 274H400" stroke="#e2b07a" stroke-width="1.6"/>
<path d="M0 306H400V440H0Z" fill="${yard}"/><path d="M0 306Q200 296 400 306" fill="none" stroke="${night ? '#2f5236' : '#86c56f'}" stroke-width="5"/>
${[[160, 318], [262, 330], [380, 312], [30, 436], [236, 436]].map(([x, y]) => `<path d="M${x} ${y}l3-7 3 7M${x + 8} ${y}l2-5 2 5" fill="none" stroke="${night ? '#2f5236' : '#5fa84c'}" stroke-width="2"/>`).join('')}
<path d="M150 440Q200 380 300 360T400 352V368Q300 378 230 440Z" fill="${night ? '#5b5a45' : '#ecdcaa'}"/>
${night ? `<rect width="${W}" height="${H}" fill="#0d1440" opacity="0.24"/>` : ''}`;
}

/** The place's background: walls, floors, the sky by day or night (the things and what opens are drawn on top). */
export function sceneSvg(sceneId, night = false) {
  const inner = sceneId === 'tuin' ? gardenScene(night) : sceneId === 'straat' ? streetScene(night) : sceneId === 'boerderij' ? farmScene(night) : houseScene(night);
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${inner}</svg>`;
}

// ---------- what opens and closes ----------

// ---- 'speelplek-fijn' (Mark's mail of 17 Dec 2026, 19:49): what gives light keeps it by night, the car's doors swing ----

/** The open fridge's inside: white and lit (its light on), the shelves, the little lamp at the top. */
function fridgeInside([x, y, w, h]) {
  return `<rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="5" fill="#fffdf4" ${LT}/><rect x="${x + 8}" y="${y + 8}" width="${w - 16}" height="20" rx="4" fill="#fff4c4" opacity="0.7"/><circle cx="${x + w / 2}" cy="${y + 12}" r="4.5" fill="#ffe08a" ${LT}/>
<path d="M${x + 6} ${y + 51}H${x + w - 6}M${x + 6} ${y + 109}H${x + w - 6}" ${L} stroke="#cfe3f0" stroke-width="3"/><path d="M${x + 6} ${y + 51}H${x + w - 6}M${x + 6} ${y + 109}H${x + w - 6}" fill="none" ${LT}/>`;
}

function lampShade([x, y, w], on) {
  return `<path d="M${x + 2} ${y + 26}L${x + 7} ${y + 2}H${x + w - 7}L${x + w - 2} ${y + 26}Z" fill="${on ? '#ffe08a' : '#ff8fb1'}" ${L}/>${on ? `<path d="M${x + 8} ${y + 26}h${w - 16}" stroke="#fff6c8" stroke-width="3"/>` : ''}`;
}

function streetBulb([x, y, w], on) {
  return `<rect x="${x + 7}" y="${y + 24}" width="${w - 14}" height="12" rx="3" fill="${on ? '#ffe08a' : '#dfe6ee'}" ${LT}/>`;
}

/** The car's inside behind its open doors: the dark floor of the door openings and a seat in each (under the friends). */
function carInside([x, y]) {
  const seat = (x0) => `<path d="M${x0 + 4} ${y + 66}V${y + 30}q0-6 6-6h8q6 0 6 6V${y + 66}Z" fill="#5b6ee1" ${LT}/><path d="M${x0 + 2} ${y + 66}h${x0 > x + 80 ? 38 : 40}v10H${x0 + 2}Z" fill="#7d8ef0" ${LT}/>`;
  return `<path d="M${x + 36} ${y + 44}H${x + 84}V${y + 82}H${x + 36}ZM${x + 92} ${y + 44}H${x + 136}V${y + 82}H${x + 92}Z" fill="#4a3f6b"/>${seat(x + 38)}${seat(x + 94)}`;
}

/** What gives light, drawn over what opens (which is darker by night): the open fridge's inside, a lamp or a street lamp on. */
const LIGHT_ART = {
  fridge: (box, open) => (open ? fridgeInside(box) : ''),
  // the glow behind the whole lamp, drawn again on top of it (a lamp that is on is not darker by night)
  lamp: (box, on) => (on ? `${glow(box[0] + box[2] / 2, box[1] + 22, 46)}${FIXED_ART.lamp(box, on, false, true)}` : ''),
  streetlamp: ([x, y, w, h], on) => {
    const cx = x + w / 2;
    return on ? `${glow(cx, y + 20, 64)}<path d="M${cx - 10} ${y + 26}L${cx - 40} ${y + h}H${cx + 40}L${cx + 10} ${y + 26}Z" fill="#ffe9a0" opacity="0.22"/>${FIXED_ART.streetlamp([x, y, w, h], on, false, true)}` : '';
  },
};

const FIXED_ART = {
  fridge: ([x, y, w, h], open, night, fijn) => {
    const body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#f4f7fb" ${L}/>`;
    if (open && fijn) return `${body}${fridgeInside([x, y, w, h])}
<path d="M${x + w} ${y + 2}l12 6v${h - 16}l-12 6z" fill="#f4f7fb" ${L}/>`;
    if (!open) return `${body}<path d="M${x} ${y + 40}H${x + w}" ${L}/><rect x="${x + w - 12}" y="${y + 14}" width="5" height="18" rx="2.5" fill="#bfc9d3" ${LT}/><rect x="${x + w - 12}" y="${y + 50}" width="5" height="30" rx="2.5" fill="#bfc9d3" ${LT}/>`;
    return `${body}<rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="5" fill="#dff3ff" ${LT}/><circle cx="${x + w / 2}" cy="${y + 12}" r="4" fill="#fff6c8" ${LT}/>
<path d="M${x + 6} ${y + 51}H${x + w - 6}M${x + 6} ${y + 109}H${x + w - 6}" ${L} stroke="#9fc6e0" stroke-width="3"/><path d="M${x + 6} ${y + 51}H${x + w - 6}M${x + 6} ${y + 109}H${x + w - 6}" fill="none" ${LT}/>
<path d="M${x + w} ${y + 2}l12 6v${h - 16}l-12 6z" fill="#f4f7fb" ${L}/>`;
  },
  wardrobe: ([x, y, w, h], open) => {
    const body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#c98a5a" ${L}/>`;
    if (!open) return `${body}<path d="M${x + w / 2} ${y + 4}V${y + h - 4}" ${L}/><circle cx="${x + w / 2 - 6}" cy="${y + h / 2}" r="3" fill="#ffd166" ${LT}/><circle cx="${x + w / 2 + 6}" cy="${y + h / 2}" r="3" fill="#ffd166" ${LT}/><path d="M${x + 10} ${y + 14}h${w / 2 - 20}M${x + w / 2 + 10} ${y + 14}h${w / 2 - 20}" stroke="#a06e48" stroke-width="2"/>`;
    return `${body}<rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 7}" fill="#fff1d6" ${LT}/><path d="M${x + 5} ${y + 52}H${x + w - 5}" ${L} stroke-width="3"/><path d="M${x + 10} ${y + 18}H${x + w - 10}" ${LT}/>
<path d="M${x} ${y + 2}l-12 8v${h - 20}l12 8zM${x + w} ${y + 2}l12 8v${h - 20}l-12 8z" fill="#c98a5a" ${L}/>`;
  },
  door: ([x, y, w, h], open, night) => {
    if (!open) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#5b6ee1" ${L}/><circle cx="${x + w / 2}" cy="${y + 22}" r="9" fill="${night ? '#26315f' : '#bfe8fb'}" ${LT}/><circle cx="${x + w - 10}" cy="${y + h / 2 + 6}" r="3.5" fill="#ffd166" ${LT}/>`;
    const out = night ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#26315f"/>${stars([[x + 10, y + 16], [x + w - 12, y + 34]])}` : `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#bfe8fb"/><path d="M${x} ${y + h * 0.62}H${x + w}V${y + h}H${x}Z" fill="#a7dc92"/>`;
    return `${out}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="none" ${L}/><path d="M${x} ${y}l-14 8v${h - 8}l14 0z" fill="#5b6ee1" ${L}/>`;
  },
  lamp: ([x, y, w, h], on, night, fijn) => {
    const cx = x + w / 2;
    if (fijn) return `<path d="M${cx} ${y + 26}V${y + h - 4}" ${L} stroke-width="4"/><ellipse cx="${cx}" cy="${y + h - 3}" rx="${w / 2 - 2}" ry="4" fill="#5b6ee1" ${LT}/>${lampShade([x, y, w, h], on)}`;
    const shade = `<path d="M${x + 2} ${y + 26}L${x + 7} ${y + 2}H${x + w - 7}L${x + w - 2} ${y + 26}Z" fill="${on ? '#ffe08a' : '#ff8fb1'}" ${L}/>`;
    return `${on ? glow(cx, y + 22, 46) : ''}<path d="M${cx} ${y + 26}V${y + h - 4}" ${L} stroke-width="4"/><ellipse cx="${cx}" cy="${y + h - 3}" rx="${w / 2 - 2}" ry="4" fill="#5b6ee1" ${LT}/>${shade}${on ? `<path d="M${x + 8} ${y + 26}h${w - 16}" stroke="#fff6c8" stroke-width="3"/>` : ''}`;
  },
  streetlamp: ([x, y, w, h], on, night, fijn) => {
    const cx = x + w / 2;
    if (fijn) return `<path d="M${cx} ${y + 30}V${y + h}" ${L} stroke-width="6"/><path d="M${cx} ${y + 30}V${y + h}" stroke="#5b6372" stroke-width="3"/>
<path d="M${x + 2} ${y + 26}L${cx} ${y + 4}L${x + w - 2} ${y + 26}Z" fill="#5b6372" ${L}/>${streetBulb([x, y, w, h], on)}`;
    return `${on ? glow(cx, y + 20, 64) + `<path d="M${cx - 10} ${y + 26}L${cx - 40} ${y + h}H${cx + 40}L${cx + 10} ${y + 26}Z" fill="#ffe9a0" opacity="0.22"/>` : ''}<path d="M${cx} ${y + 30}V${y + h}" ${L} stroke-width="6"/><path d="M${cx} ${y + 30}V${y + h}" stroke="#5b6372" stroke-width="3"/>
<path d="M${x + 2} ${y + 26}L${cx} ${y + 4}L${x + w - 2} ${y + 26}Z" fill="#5b6372" ${L}/><rect x="${x + 7}" y="${y + 24}" width="${w - 14}" height="12" rx="3" fill="${on ? '#ffe08a' : '#dfe6ee'}" ${LT}/>`;
  },
  tap: ([x, y, w, h], on) => {
    if (h > 40) {
      // the garden's sprinkler: a little stand; on, soft arcs of water
      const cx = x + w / 2;
      const water = on ? `<g class="sp-water" fill="none" stroke="#5fb4f0" stroke-width="3" stroke-linecap="round" stroke-dasharray="5 6"><path d="M${cx} ${y + 18}q-30-30-58 6"/><path d="M${cx} ${y + 18}q30-30 58 6"/><path d="M${cx} ${y + 18}q-10-34-26 -8"/><path d="M${cx} ${y + 18}q10-34 26 -8"/></g>` : '';
      return `${water}<path d="M${cx} ${y + 20}V${y + h - 4}" ${L} stroke-width="4"/><ellipse cx="${cx}" cy="${y + h - 4}" rx="12" ry="4" fill="#7cc47a" ${LT}/><circle cx="${cx}" cy="${y + 18}" r="7" fill="#ffd166" ${L}/>`;
    }
    const water = on ? `<path class="sp-water" d="M${x + 22} ${y + 18}V${y + h + 2}" stroke="#5fb4f0" stroke-width="5" stroke-linecap="round" stroke-dasharray="6 4"/>` : '';
    return `${water}<path d="M${x + 6} ${y + 34}V${y + 8}H${x + 24}V${y + 16}" fill="none" ${L} stroke-width="5"/><path d="M${x + 6} ${y + 34}V${y + 8}H${x + 24}V${y + 16}" fill="none" stroke="#bfc9d3" stroke-width="2.5"/><rect x="${x + 2}" y="${y}" width="10" height="6" rx="2" fill="${on ? '#7cc6fe' : '#ff8fb1'}" ${LT}/>`;
  },
  curtain: ([x, y, w, h], open) => {
    const rail = `<path d="M${x - 2} ${y + 2}H${x + w + 2}" ${L} stroke-width="4"/>`;
    const c = '#c3a6ff';
    if (!open) return `${rail}<path d="M${x} ${y + 3}H${x + w / 2}V${y + h}Q${x + w / 4} ${y + h - 6} ${x} ${y + h}Z" fill="${c}" ${L}/><path d="M${x + w} ${y + 3}H${x + w / 2}V${y + h}Q${x + (3 * w) / 4} ${y + h - 6} ${x + w} ${y + h}Z" fill="${c}" ${L}/><path d="M${x + 12} ${y + 8}v${h - 14}M${x + w - 12} ${y + 8}v${h - 14}" stroke="#a58cf0" stroke-width="2"/>`;
    return `${rail}<path d="M${x} ${y + 3}H${x + 12}Q${x + 6} ${y + h / 2} ${x + 12} ${y + h}H${x}Z" fill="${c}" ${L}/><path d="M${x + w} ${y + 3}H${x + w - 12}Q${x + w - 6} ${y + h / 2} ${x + w - 12} ${y + h}H${x + w}Z" fill="${c}" ${L}/>`;
  },
  shed: ([x, y, w, h], open) => {
    const roof = `<path d="M${x - 6} ${y + 40}L${x + w / 2} ${y}L${x + w + 6} ${y + 40}Z" fill="#e5604d" ${L}/>`;
    const walls = `<rect x="${x}" y="${y + 38}" width="${w}" height="${h - 38}" fill="#a06e48" ${L}/>${[1, 2, 3, 4].map((k) => `<path d="M${x + (k * w) / 5} ${y + 40}V${y + h}" stroke="#8c5d3c" stroke-width="2"/>`).join('')}`;
    const dx = x + 12;
    const dy = y + 60;
    const dw = w - 24;
    const dh = h - 60;
    if (!open) return `${roof}${walls}<rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" fill="#7cc47a" ${L}/><path d="M${dx + dw / 2} ${dy}V${dy + dh}M${dx} ${dy}L${dx + dw / 2} ${dy + dh}M${dx + dw / 2} ${dy}L${dx + dw} ${dy + dh}" ${LT}/><circle cx="${dx + dw / 2 + 6}" cy="${dy + dh / 2}" r="3" fill="#ffd166" ${LT}/>`;
    return `${roof}${walls}<rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" fill="#5a3d28" ${L}/><path d="M${dx + 3} ${dy + 42}H${dx + dw - 3}" stroke="#c98a5a" stroke-width="5"/><path d="M${dx + 3} ${dy + 42}H${dx + dw - 3}" fill="none" ${LT}/><path d="M${dx} ${dy}l-14 8v${dh - 8}h14zM${dx + dw} ${dy}l14 8v${dh - 8}h-14z" fill="#7cc47a" ${L}/>`;
  },
  mailbox: ([x, y, w, h], open) => {
    const cx = x + w / 2;
    const post = h > 60 ? `<path d="M${cx} ${y + 44}V${y + h}" ${L} stroke-width="6"/><path d="M${cx} ${y + 44}V${y + h}" stroke="#a06e48" stroke-width="3"/>` : '';
    const box = `<rect x="${x}" y="${y + 6}" width="${w}" height="38" rx="6" fill="#e5604d" ${L}/>`;
    if (!open) return `${post}${box}<rect x="${x + 5}" y="${y + 14}" width="${w - 10}" height="5" rx="2" fill="${INK}"/><path d="M${x + w} ${y + 22}h5v-14" fill="none" ${LT}/>`;
    return `${post}${box}<rect x="${x + 4}" y="${y + 10}" width="${w - 8}" height="30" rx="4" fill="#5a3420" ${LT}/><path d="M${x} ${y + 8}l-8 -10h${w}l8 10" fill="#e5604d" ${L}/>`;
  },
  car: ([x, y, w, h], open, night, fijn) => {
    const cabin = `<path d="M${x + 30} ${y + 44}L${x + 48} ${y + 4}H${x + 124}L${x + 144} ${y + 44}Z" fill="#7cc6fe" ${L}/><path d="M${x + 86} ${y + 4}V${y + 44}" ${L} stroke-width="5"/>`;
    if (fijn && open) return `${cabin}${carInside([x, y])}`;
    return `${cabin}<path d="M${x + 36} ${y + 40}L${x + 52} ${y + 10}H${x + 82}V${y + 40}ZM${x + 90} ${y + 40}V${y + 10}H${x + 120}L${x + 138} ${y + 40}Z" fill="${open ? '#e9f6ff' : '#bfe8fb'}" opacity="0.5"/>`;
  },
  // ---- the farm ('speelplek-boerderij') ----
  barn: ([x, y, w, h], open, night) => {
    const red = '#e5604d';
    const trim = '#fff6e0';
    const roof = `<path d="M${x - 4} ${y + 62}L${x + w / 2} ${y}L${x + w + 4} ${y + 62}Z" fill="#a8483f" ${L}/><path d="M${x + 6} ${y + 60}L${x + w / 2} ${y + 12}L${x + w - 6} ${y + 60}Z" fill="${red}" ${LT}/>`;
    const walls = `<rect x="${x}" y="${y + 58}" width="${w}" height="${h - 58}" fill="${red}" ${L}/>${[1, 2, 3, 4, 5].map((k) => `<path d="M${x + (k * w) / 6} ${y + 60}V${y + h}" stroke="#cc5444" stroke-width="2"/>`).join('')}`;
    // the hay door high in the gable, hay spilling over its sill
    const loft = `<rect x="${x + w / 2 - 13}" y="${y + 26}" width="26" height="22" fill="#6b4a32" ${L}/><rect x="${x + w / 2 - 13}" y="${y + 26}" width="26" height="22" fill="none" stroke="${trim}" stroke-width="3"/><path d="M${x + w / 2 - 11} ${y + 48}q4-10 11-6q6-6 11 6z" fill="#f2cf6b" ${LT}/><path d="M${x + w / 2 - 6} ${y + 50}l-2 5M${x + w / 2 + 3} ${y + 50}l1 5" stroke="#d9a93c" stroke-width="1.6"/>`;
    const dx = x + 12;
    const dy = y + 64;
    const dw = w - 24;
    const dh = h - 64;
    const brace = (bx) => `<rect x="${bx}" y="${dy}" width="${dw / 2}" height="${dh}" fill="${red}" ${L}/><rect x="${bx + 4}" y="${dy + 4}" width="${dw / 2 - 8}" height="${dh - 8}" fill="none" stroke="${trim}" stroke-width="3.5"/><path d="M${bx + 4} ${dy + 4}L${bx + dw / 2 - 4} ${dy + dh - 4}M${bx + dw / 2 - 4} ${dy + 4}L${bx + 4} ${dy + dh - 4}" stroke="${trim}" stroke-width="3.5"/>`;
    if (!open) return `${roof}${walls}${loft}${brace(dx)}${brace(dx + dw / 2)}<rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" fill="none" ${L}/>`;
    const inside = `<rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" fill="#6b4a32" ${L}/><path d="M${dx + 4} ${dy + 10}H${dx + dw - 4}" stroke="#5a3d28" stroke-width="2"/>
<rect x="${dx + 2}" y="324" width="${dw - 4}" height="6" fill="#c98a5a" ${LT}/><path d="M${dx + 6} 330V${y + h - 2}M${dx + dw - 6} 330V${y + h - 2}" ${L} stroke-width="3"/>
<path d="M${dx + 2} ${y + h - 2}q${dw / 4} -16 ${dw / 2} -4q${dw / 4} -14 ${dw / 2 - 4} 2z" fill="#f2cf6b" ${LT}/>`;
    const doors = `<path d="M${dx} ${dy}l-10 6v${dh - 6}h10z" fill="${red}" ${L}/><path d="M${dx + dw} ${dy}l10 6v${dh - 6}h-10z" fill="${red}" ${L}/>`;
    return `${roof}${walls}${loft}${inside}${doors}`;
  },
  henhouse: ([x, y, w, h], open, night) => {
    const body = `<path d="M${x + 6} ${y + 68}V${y + h}M${x + w - 6} ${y + 68}V${y + h}" ${L} stroke-width="5"/><path d="M${x + 6} ${y + 68}V${y + h}M${x + w - 6} ${y + 68}V${y + h}" stroke="#a06e48" stroke-width="2.4"/>
<path d="M${x - 14} ${y + h}L${x + 4} ${y + 58}" ${L} stroke-width="6"/><path d="M${x - 14} ${y + h}L${x + 4} ${y + 58}" stroke="#e9c38a" stroke-width="3"/>
<rect x="${x}" y="${y + 22}" width="${w}" height="${48}" rx="3" fill="#f4c27a" ${L}/>${[1, 2, 3].map((k) => `<path d="M${x + 2} ${y + 22 + k * 12}H${x + w - 2}" stroke="#d9a05a" stroke-width="2"/>`).join('')}
<path d="M${x - 6} ${y + 26}L${x + w / 2} ${y}L${x + w + 6} ${y + 26}Z" fill="#7f9ccf" ${L}/>`;
    if (!open) return `${body}<rect x="${x + 10}" y="${y + 30}" width="${w - 20}" height="34" rx="4" fill="#e9a85a" ${L}/><path d="M${x + w / 2 - 8} ${y + 64}v-12a8 8 0 0 1 16 0v12z" fill="${night ? '#1c2348' : '#5a3d28'}" ${LT}/><circle cx="${x + w - 18}" cy="${y + 44}" r="2.6" fill="#ffd166" ${LT}/>`;
    return `${body}<rect x="${x + 4}" y="${y + 28}" width="${w - 8}" height="38" rx="3" fill="#7a5838" ${LT}/>${[0, 1, 2].map((k) => `<path d="M${x + 8 + k * 22} ${y + 64}q10-9 20 0z" fill="#f2cf6b" ${LT}/>`).join('')}
<path d="M${x + 10} ${y + 70}h${w - 20}l6 14h-${w - 8}z" fill="#e9a85a" ${L}/>`;
  },
  // the vegetable patch (its soil is a surface of the place) with the watering can at its left end: on, the can tips
  // and pours over the patch
  patch: ([x, y, w, h], on) => {
    const bx = x + 30;
    const bed = `<path d="M${bx} 420Q${bx + 2} 404 ${bx + 12} 404H${bx + 126}Q${bx + 136} 404 ${bx + 138} 420Z" fill="#8c5d3c" ${L}/>${[0, 1, 2].map((k) => `<path d="M${bx + 16 + k * 44} 412h18" stroke="#6b4228" stroke-width="2.4"/>`).join('')}`;
    const can = `<path d="M-6 -20q6-10 12 0" fill="none" ${L} stroke-width="3"/><path d="M7 -8L21 -22" ${L} stroke-width="5"/><path d="M7 -8L21 -22" stroke="#7cc6fe" stroke-width="2.4"/><ellipse cx="22" cy="-23" rx="4.4" ry="2.6" transform="rotate(-45 22 -23)" fill="#5b6ee1" ${LT}/><path d="M-11 -2L-9 -20H7L9 -2Z" fill="#7cc6fe" ${L}/><path d="M-7 -15H5" stroke="#bfe8fb" stroke-width="2.4"/>`;
    if (!on) return `${bed}<g transform="translate(${x + 12} ${y + h - 2})">${can}</g>`;
    const water = `<g class="sp-water" fill="none" stroke="#5fb4f0" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 7">${[0, 1, 2].map((k) => `<path d="M${x + 34} ${y + 12 + k * 3}q${30 + k * 18} -6 ${54 + k * 34} ${30 - k * 2}"/>`).join('')}</g>`;
    return `${bed}${water}<g transform="translate(${x + 16} ${y + h - 10}) rotate(28)">${can}</g>`;
  },
  // the tractor's cabin, behind the friend who drives it (its body and wheels are frontArt, in front of the friend)
  tractor: ([x, y], open, night) => `<path d="M${x + 14} ${y + 4}H${x + 76}V${y + 10}H${x + 14}Z" fill="#2f8f4e" ${L}/><path d="M${x + 18} ${y + 10}V${y + 62}M${x + 72} ${y + 10}V${y + 62}" ${L} stroke-width="5"/><path d="M${x + 18} ${y + 10}V${y + 62}M${x + 72} ${y + 10}V${y + 62}" stroke="#2f8f4e" stroke-width="2.4"/>
<rect x="${x + 20}" y="${y + 12}" width="50" height="48" fill="${night ? '#3a4676' : '#bfe8fb'}" opacity="0.55"/>`,
  awning: ([x, y, w, h], open) => {
    const n = 6;
    const sw = w / n;
    if (!open) return `<rect x="${x}" y="${y}" width="${w}" height="14" rx="6" fill="#ff8fb1" ${L}/><path d="M${x + 6} ${y + 7}H${x + w - 6}" stroke="#ffffff" stroke-width="3"/>`;
    const stripes = Array.from({ length: n }, (_, k) => `<path d="M${x + k * sw} ${y}H${x + (k + 1) * sw}V${y + h - 10}Q${x + (k + 0.5) * sw} ${y + h + 2} ${x + k * sw} ${y + h - 10}Z" fill="${k % 2 ? '#ffffff' : '#ff8fb1'}" ${L}/>`).join('');
    return `${stripes}<rect x="${x}" y="${y}" width="${w}" height="8" rx="3" fill="#e5604d" ${LT}/>`;
  },
};

/**
 * A fixed thing as it is now (open or closed, on or off), in the place's own units (for one svg of the whole place).
 * `fijn` ('speelplek-fijn'): the open fridge white and lit inside, a lamp's light in `lightArt` (drawn over this layer,
 * which is darker by night), the car's seats behind its open doors.
 */
export function fixedArt(sceneId, id, open = false, night = false, fijn = false) {
  const f = fixedOf(sceneById(sceneId), id);
  return f ? `<g data-fixed="${f.kind}">${FIXED_ART[f.kind]?.(boxOf(f, open), open, night, fijn) || ''}</g>` : '';
}

/** With 'speelplek-fijn': the light a fixed thing gives as it is now (the open fridge's inside, a lamp on), or ''. */
export function lightArt(sceneId, id, open = false) {
  const f = fixedOf(sceneById(sceneId), id);
  return f ? LIGHT_ART[f.kind]?.(f.box, open) || '' : '';
}

/** The same on its own, drawn round its box (FIXED_PAD for what sticks out: an open door, a lamp's glow, the water). */
export function fixedSvg(sceneId, id, open = false, night = false, fijn = false) {
  const f = fixedOf(sceneById(sceneId), id);
  if (!f) return '';
  const [x, y, w, h] = boxOf(f, open);
  return svgOf([x - FIXED_PAD, y - FIXED_PAD, w + 2 * FIXED_PAD, h + 2 * FIXED_PAD], fixedArt(sceneId, id, open, night, fijn) + (fijn ? lightArt(sceneId, id, open) : ''), 'sp-fixed-art');
}

/**
 * The car's body with its doors open ('speelplek-fijn', Mark's mail of 17 Dec 2026, 19:49: "De autodeuren open en dicht
 * slaan nergens op… alsof er een kofferbak opengaat"): the two door openings are cut out of the body, so the
 * seats and a friend's legs show through them; each door has swung out on its hinge at its front edge (the car faces
 * right), seen from the side as a narrower panel standing out from the hinge, its inside lighter, its window above.
 * The openings are notches in the body's outline, open at the top into the cabin's windows.
 */
function carFrontOpen([x, y], parts) {
  // the body's outline goes down round each door opening (open at the top into the window: no bar across a friend)
  const body = `<path d="M${x + 4} ${y + 52}Q${x + 6} ${y + 40} ${x + 26} ${y + 40}H${x + 36}V${y + 82}H${x + 84}V${y + 40}H${x + 92}V${y + 82}H${x + 136}V${y + 40}Q${x + 156} ${y + 40} ${x + 158} ${y + 56}V${y + 88}H${x + 4}Z" fill="#ff6f61" ${L}/>`;
  /** A door swung open on its hinge at hx: the panel out to hx + d, taller at its free edge (nearer), its window above. */
  const door = (hx, d, top) => `<path d="M${hx} ${y + 44}L${hx + d} ${y + 38}V${y + 90}L${hx} ${y + 82}Z" fill="#ffb3a8" ${L}/><path d="M${hx + 4} ${y + 50}L${hx + d - 4} ${y + 46}V${y + 82}L${hx + 4} ${y + 78}Z" fill="none" stroke="#ff6f61" stroke-width="2.5" stroke-linejoin="round"/><path d="M${hx + d - 9} ${y + 58}v8" ${L} stroke-width="3"/>
<path d="M${hx} ${y + 44}V${y + top}L${hx + d} ${y + top - 8}V${y + 38}Z" fill="#bfe8fb" opacity="0.55"/><path d="M${hx} ${y + 44}V${y + top}L${hx + d} ${y + top - 8}V${y + 38}" fill="none" ${L} stroke-width="3"/>`;
  return `${body}${parts}${door(x + 84, 20, 12)}${door(x + 136, 22, 28)}`;
}

/** The tractor's body in front of the friend who drives it: the hood and the grille, the step, a big back wheel and a
 *  small front wheel, a little chimney. Faces right, like the car. */
function tractorFront([x, y]) {
  const wheel = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#3a3f55" ${L}/>${[0, 45, 90, 135].map((a) => `<path d="M${(cx + Math.cos((a * Math.PI) / 180) * (r - 2)).toFixed(1)} ${(cy + Math.sin((a * Math.PI) / 180) * (r - 2)).toFixed(1)}L${(cx - Math.cos((a * Math.PI) / 180) * (r - 2)).toFixed(1)} ${(cy - Math.sin((a * Math.PI) / 180) * (r - 2)).toFixed(1)}" stroke="#5b6372" stroke-width="3"/>`).join('')}<circle cx="${cx}" cy="${cy}" r="${r * 0.42}" fill="#ffd166" ${L}/><circle cx="${cx}" cy="${cy}" r="${r * 0.14}" fill="${INK}"/>`;
  return `<path d="M${x + 104} ${y + 40}V${y + 18}h7v22" fill="#5b6372" ${LT}/><path d="M${x + 102} ${y + 18}h11" ${L} stroke-width="3"/>
<path d="M${x + 10} ${y + 62}H${x + 74}L${x + 78} ${y + 40}H${x + 128}Q${x + 136} ${y + 40} ${x + 136} ${y + 48}V${y + 78}H${x + 10}Z" fill="#3fae5e" ${L}/>
<path d="M${x + 82} ${y + 46}H${x + 126}" stroke="#7fd394" stroke-width="3"/><rect x="${x + 126}" y="${y + 50}" width="8" height="18" rx="2" fill="#2f8f4e" ${LT}/><path d="M${x + 128} ${y + 54}h4M${x + 128} ${y + 59}h4M${x + 128} ${y + 64}h4" stroke="#bfe8c8" stroke-width="1.6"/>
<rect x="${x + 130}" y="${y + 44}" width="7" height="6" rx="2" fill="#fff1b8" ${LT}/>
${wheel(x + 38, y + 78, 28)}${wheel(x + 114, y + 90, 16)}`;
}

/** What is drawn in front of the things a fixed thing holds: the car's body over the friends in it (or ''). */
export function frontArt(sceneId, id, open = false, fijn = false) {
  const f = fixedOf(sceneById(sceneId), id);
  if (f?.kind === 'tractor') return `<g data-front="tractor">${tractorFront(boxOf(f, open))}</g>`;
  if (!f || f.kind !== 'car') return '';
  const [x, y] = f.box;
  if (fijn && open) {
    const wheels = [x + 40, x + 122].map((cx) => `<circle cx="${cx}" cy="${y + 92}" r="15" fill="#3a3f55" ${L}/><circle cx="${cx}" cy="${y + 92}" r="6" fill="#dfe6ee" ${LT}/>`).join('');
    const lights = `<rect x="${x + 148}" y="${y + 52}" width="10" height="9" rx="3" fill="#fff1b8" ${LT}/><rect x="${x + 4}" y="${y + 54}" width="8" height="8" rx="3" fill="#ffb26b" ${LT}/>`;
    return `${carFrontOpen([x, y], `${lights}${wheels}`)}`;
  }
  const doorL = open ? '' : `<path d="M${x + 36} ${y + 44}H${x + 84}V${y + 82}H${x + 36}Z" fill="#ff6f61" ${LT}/><path d="M${x + 92} ${y + 44}H${x + 136}V${y + 82}H${x + 92}Z" fill="#ff6f61" ${LT}/><path d="M${x + 70} ${y + 54}h8M${x + 122} ${y + 54}h8" ${L} stroke-width="3"/>`;
  const doorsOpen = open ? `<path d="M${x + 136} ${y + 44}l22 -8v40l-22 6z" fill="#ff6f61" ${L}/>` : '';
  const body = `<path d="M${x + 4} ${y + 52}Q${x + 6} ${y + 40} ${x + 26} ${y + 40}H${x + 136}Q${x + 156} ${y + 40} ${x + 158} ${y + 56}V${y + 88}H${x + 4}Z" fill="#ff6f61" ${L}/>`;
  const cut = open ? `<path d="M${x + 34} ${y + 42}H${x + 138}V${y + 70}H${x + 34}Z" fill="#ffd2cc" ${LT}/>` : '';
  const wheels = [x + 40, x + 122].map((cx) => `<circle cx="${cx}" cy="${y + 92}" r="15" fill="#3a3f55" ${L}/><circle cx="${cx}" cy="${y + 92}" r="6" fill="#dfe6ee" ${LT}/>`).join('');
  const lights = `<rect x="${x + 148}" y="${y + 52}" width="10" height="9" rx="3" fill="#fff1b8" ${LT}/><rect x="${x + 4}" y="${y + 54}" width="8" height="8" rx="3" fill="#ffb26b" ${LT}/>`;
  return `${doorsOpen}${body}${cut}${doorL}${lights}${wheels}`;
}

export function frontSvg(sceneId, id, open = false, fijn = false) {
  const inner = frontArt(sceneId, id, open, fijn);
  return inner ? svgOf([0, 0, W, H], inner) : '';
}

// ---------- the things a child moves ----------

const OWN = {
  plate: `<ellipse cx="0" cy="-6" rx="22" ry="6" fill="#ffffff" ${L}/><ellipse cx="0" cy="-7" rx="13" ry="3" fill="#eef1f6"/>`,
  cup: `<path d="M-9 -20H9L7 -1H-7Z" fill="#ffd166" ${L}/><path d="M9 -16q8 0 7 6t-8 4" fill="none" ${L}/><path d="M-5 -14h10" stroke="#ffffff" stroke-width="2" opacity="0.7"/>`,
  pot: `<path d="M-13 -22H13L10 -1H-10Z" fill="#e07a4d" ${L}/><rect x="-15" y="-24" width="30" height="7" rx="2" fill="#f19a6a" ${L}/>`,
  basket: `<path d="M-24 -20H24L19 -1H-19Z" fill="#e9c38a" ${L}/><path d="M-20 -13H20M-18 -6H18M-12 -20L-10 -1M0 -20V-1M12 -20L10 -1" stroke="#c98a5a" stroke-width="2"/><path d="M-20 -20Q0 -46 20 -20" fill="none" ${L} stroke-width="3.5"/>`,
  bal: `<circle cx="0" cy="-12" r="12" fill="#ffffff" ${L}/><path d="M0 -24A12 12 0 0 1 12 -12H0Z" fill="#e8412f"/><path d="M0 0A12 12 0 0 1 -12 -12H0Z" fill="#5b6ee1"/><path d="M-12 -12A12 12 0 0 1 0 -24V-12Z" fill="#ffd166"/><circle cx="0" cy="-12" r="12" fill="none" ${L}/><circle cx="0" cy="-12" r="3" fill="#ffffff" ${LT}/>`,
  beer: `<circle cx="-9" cy="-25" r="5" fill="#c4875a" ${LT}/><circle cx="9" cy="-25" r="5" fill="#c4875a" ${LT}/><ellipse cx="0" cy="-8" rx="11" ry="9" fill="#c4875a" ${L}/><circle cx="0" cy="-19" r="9" fill="#c4875a" ${L}/><ellipse cx="0" cy="-16" rx="4" ry="3" fill="#f1c77f"/><circle cx="-3.5" cy="-21" r="1.5" fill="${INK}"/><circle cx="3.5" cy="-21" r="1.5" fill="${INK}"/><circle cx="0" cy="-17" r="1.4" fill="${INK}"/><ellipse cx="0" cy="-7" rx="5" ry="4" fill="#f1c77f"/>`,
  gieter: `<path d="M-10 -22H8V-2H-10Z" fill="#7cc6fe" ${L}/><path d="M8 -16L20 -24l2 3-12 9" fill="#7cc6fe" ${L}/><path d="M-10 -18q-8 0-8 7t8 6" fill="none" ${L}/><ellipse cx="21" cy="-23" rx="3" ry="2" fill="#5b6ee1" ${LT}/>`,
  brief: `<rect x="-13" y="-18" width="26" height="17" rx="2" fill="#ffffff" ${L}/><path d="M-13 -18L0 -8L13 -18" fill="none" ${L}/><circle cx="7" cy="-13" r="2.5" fill="#e8412f"/>`,
};

const FOOD_BOX = [4, 4, 56, 56];
/** The farm's kinds, drawn by farm-art.js (a thing's `art` names its drawing when it is not its id: the eggs). */
const FARM_KINDS = new Set(['beast', 'bird', 'egg', 'hay', 'veg']); // Keukentje's food stands on about y 60 of its 64 x 64 box

/** A movable thing on its own, standing on its foot point (the bottom middle of the svg). */
export function thingSvg(sceneId, id, cls = '') {
  const sc = sceneById(sceneId);
  const t = thingOf(sc, id);
  if (!t) return '<svg viewBox="0 0 10 10" aria-hidden="true"></svg>';
  const k = KINDS[t.kind];
  const w = t.w || k.w;
  const h = t.h || k.h;
  if (t.kind === 'friend') return `<svg${cls ? ` class="${cls}"` : ''} viewBox="${vb(FRIEND_VB)}" aria-hidden="true">${friendSvg(id, [], {}, { viewBox: FRIEND_VB }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
  if (t.kind === 'hat') return pieceSvg(id).replace('<svg ', `<svg${cls ? ` class="${cls}"` : ''} `);
  if (t.kind === 'food') return ingredientSvg(id).replace(/^<svg[^>]*>/, `<svg${cls ? ` class="${cls}"` : ''} viewBox="${FOOD_BOX.join(' ')}" aria-hidden="true">`);
  if (FARM_KINDS.has(t.kind)) {
    const art = t.art || id;
    const fr = FARM_FRAMES[art] || [-w / 2, -h, w / 2, 0];
    return svgOf([fr[0] - 1, fr[1] - 1, fr[2] - fr[0] + 2, fr[3] - fr[1] + 2], FARM_ART[art] || '', cls);
  }
  if (t.kind === 'plant' || t.kind === 'animal') {
    const fr = GARDEN_FRAMES[id] || [-w / 2, -h, w / 2, 0];
    return svgOf([fr[0] - 1, fr[1] - 1, fr[2] - fr[0] + 2, fr[3] - fr[1] + 2], GARDEN_ART[id] || '', cls);
  }
  const art = OWN[id] || OWN[t.kind] || '';
  return svgOf([-w / 2, -h, w, h], art, cls);
}

/** A hat on a friend: its part of the friend's drawing window (HAT_VB). */
export function hatOnSvg(friend, hat, cls = '') {
  return `<svg${cls ? ` class="${cls}"` : ''} viewBox="${vb(HAT_VB)}" aria-hidden="true">${accessoryOn(friend, hat)}</svg>`;
}

/** The size a thing is drawn at, in units: { w, h }. A friend's from its window; a plant's and an animal's from Mijn tuintje's frame. */
export function drawnSize(sceneId, id) {
  const t = thingOf(sceneById(sceneId), id);
  if (!t) return { w: 10, h: 10 };
  const k = KINDS[t.kind];
  if (t.kind === 'friend') return { w: k.w, h: Math.round((k.w * FRIEND_VB.h) / FRIEND_VB.w) };
  if (FARM_KINDS.has(t.kind)) {
    const fr = FARM_FRAMES[t.art || t.id];
    if (fr) return { w: Math.round(fr[2] - fr[0] + 2), h: Math.round(fr[3] - fr[1] + 2) };
  }
  if (t.kind === 'plant' || t.kind === 'animal') {
    const fr = GARDEN_FRAMES[t.id];
    const s = t.kind === 'plant' ? 0.72 : 1;
    if (fr) return { w: Math.round((fr[2] - fr[0] + 2) * s), h: Math.round((fr[3] - fr[1] + 2) * s) };
  }
  return { w: t.w || k.w, h: t.h || k.h };
}

// ---------- icons, the tile, the how-to card ----------

export const SUN_ICON = '<circle cx="12" cy="12" r="5" fill="#ffd166" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
export const MOON_ICON = '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.6A7 7 0 0 1 15.5 3.5z" fill="#fff1b8" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="7" cy="6" r="1.1" fill="currentColor"/><circle cx="4.5" cy="10.5" r="0.8" fill="currentColor"/>';
export const RESET_ICON = '<path d="M5 12a7 7 0 1 0 2.2-5.1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6.5 3v4.5H11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';

/** The little picture on each place's button. */
export function placeIcon(sceneId) {
  if (sceneId === 'tuin') return `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="10" fill="#cdeefc"/><path d="M2 32h44v4q0 10-10 10H12Q2 46 2 36z" fill="#a7dc92"/><rect x="21" y="18" width="6" height="16" fill="#8c5d3c" ${LT}/><circle cx="24" cy="16" r="10" fill="#7cc47a" ${LT}/><circle cx="20" cy="14" r="2" fill="#e8412f"/><circle cx="28" cy="18" r="2" fill="#e8412f"/></svg>`;
  if (sceneId === 'boerderij') return `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="10" fill="#cdeefc"/><path d="M2 34h44v2q0 10-10 10H12Q2 46 2 36z" fill="#a7dc92"/><path d="M8 22L20 10L32 22z" fill="#8c3b36" ${LT}/><rect x="10" y="21" width="20" height="17" fill="#d9534a" ${LT}/><rect x="15" y="27" width="10" height="11" fill="#d9534a" ${LT}/><path d="M15 27l10 11M25 27l-10 11" stroke="#fff6e0" stroke-width="2"/><rect x="33" y="28" width="9" height="9" rx="2" fill="#f2cf6b" ${LT}/></svg>`;
  if (sceneId === 'straat') return `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="10" fill="#cdeefc"/><rect x="2" y="38" width="44" height="8" fill="#cfd3dc"/><path d="M8 30q1-5 6-5h18q5 0 7 5v7H8z" fill="#ff6f61" ${LT}/><path d="M14 25l4-7h12l4 7z" fill="#7cc6fe" ${LT}/><circle cx="15" cy="38" r="4" fill="#3a3f55" ${LT}/><circle cx="33" cy="38" r="4" fill="#3a3f55" ${LT}/></svg>`;
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="10" fill="#cdeefc"/><path d="M24 8L6 22h36z" fill="#e5604d" ${LT}/><rect x="10" y="22" width="28" height="22" fill="#fff1d6" ${LT}/><rect x="15" y="27" width="8" height="7" fill="#bfe8fb" ${LT}/><rect x="27" y="30" width="7" height="14" fill="#5b6ee1" ${LT}/></svg>`;
}

/** The home tile: the house, Bol and Blokje in it, a lamp. */
export function tileSvg() {
  const fr = (id, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s}) translate(-50 -136)">${friendSvg(id, [], {}, { viewBox: FRIEND_VB }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/>
<path d="M60 8L8 40H112Z" fill="#e5604d" ${LT}/><rect x="14" y="40" width="92" height="72" fill="#fff1d6" ${LT}/><path d="M14 76H106" ${LT}/>
<rect x="22" y="48" width="22" height="18" fill="#bfe8fb" ${LT}/><rect x="84" y="86" width="16" height="26" rx="2" fill="#5b6ee1" ${LT}/>
${fr('blokje', 72, 76, 0.2)}${fr('bol', 40, 112, 0.22)}${fr('punt', 66, 112, 0.2)}</svg>`;
}

/** The how-to card: a finger takes the apple to the plate, the fridge opens. */
export function howSvg() {
  const apple = ingredientSvg('appel').replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return `<svg viewBox="0 0 200 100" aria-hidden="true"><rect x="2" y="2" width="196" height="96" rx="14" fill="#fff1d6"/>
<rect x="12" y="14" width="40" height="78" rx="6" fill="#f4f7fb" ${L}/><rect x="16" y="18" width="32" height="70" rx="4" fill="#dff3ff" ${LT}/><path d="M52 16l8 4v66l-8 4z" fill="#f4f7fb" ${L}/>
<g transform="translate(70 30) scale(0.5)">${apple}</g>
<path d="M96 42Q124 20 146 50M138 42l8 8-10 4" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
<ellipse cx="160" cy="80" rx="26" ry="7" fill="#ffffff" ${L}/><g transform="translate(146 52) scale(0.45)">${apple}</g></svg>`;
}

/** Every drawing this game makes, for the tests (no ids, url(#), styles or text). */
export function allArt() {
  const out = [tileSvg(), howSvg(), SUN_ICON, MOON_ICON, RESET_ICON];
  for (const s of SCENES) {
    const sc = s.id;
    out.push(sceneSvg(sc, false), sceneSvg(sc, true), placeIcon(sc));
    for (const f of s.fixed) {
      for (const open of [false, true]) {
        out.push(fixedSvg(sc, f.id, open, false), fixedSvg(sc, f.id, open, true), frontSvg(sc, f.id, open));
        out.push(fixedSvg(sc, f.id, open, false, true), fixedSvg(sc, f.id, open, true, true), frontSvg(sc, f.id, open, true)); // 'speelplek-fijn'
      }
    }
    for (const t of s.things) out.push(thingSvg(sc, t.id));
  }
  return out;
}
