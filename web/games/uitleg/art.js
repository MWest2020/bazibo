// Zo zit dat's pictures, drawn in code in the app's style (ink outline, flat fills, a light card), after the mockups of
// 22 Dec 2026 (docs/design/mockups-2026-12/: e1 the shelf, e2 the house, e3 the body, e4 the dough, e5 the end card),
// without their labels, patterns and clip paths (a drawing in code has no ids, url(#), <use>, style or text).
// A set's picture grows from card to card: the piles, then the bricks, the walls and the roof; the grain, the flour,
// the dough, the risen dough and the bread. The body is a friendly outline with no gender (the hard rule for friend
// characters) and no realistic insides: a soft heart, lungs as two little trees, bones as friendly bone shapes.
// `<g class="ul-move">` is the part a tap moves (uitleg.css, by the card's `tap` in cards.js).

import { isOn } from '../../js/release.js';

const INK = '#28245c';
const L = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (vb, inner, cls) => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;

// ---------- Blokje, the friend who watches (web/games/disco/art.js's friends, inner markup only, viewBox 0 6 100 134) ----------
function blokje(x, y, w) {
  const body = '#ff8a5b';
  const edge = '#c4532a';
  const cheek = '#ff6f91';
  const arm = (sd) => {
    const ax = sd < 0 ? 20 : 80;
    return `<path d="M${ax} 56L${ax + sd * 16} 74" stroke="${edge}" stroke-width="7" stroke-linecap="round"/><circle cx="${ax + sd * 17}" cy="76" r="6" fill="${body}" stroke="${edge}" stroke-width="3"/>`;
  };
  const leg = (sd) => `<path d="M${50 + sd * 15} 94L${50 + sd * 17} 128" stroke="${edge}" stroke-width="7" stroke-linecap="round"/><ellipse cx="${50 + sd * 21}" cy="131" rx="10" ry="5.5" fill="${INK}"/>`;
  const face = `<circle cx="39" cy="58" r="5" fill="${INK}"/><circle cx="61" cy="58" r="5" fill="${INK}"/><circle cx="37.5" cy="56" r="1.8" fill="#fff"/><circle cx="59.5" cy="56" r="1.8" fill="#fff"/><circle cx="31" cy="67" r="4.5" fill="${cheek}" opacity="0.7"/><circle cx="69" cy="67" r="4.5" fill="${cheek}" opacity="0.7"/><path d="M41 67Q50 76 59 67" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  const inner = `${leg(-1)}${leg(1)}${arm(-1)}${arm(1)}<rect x="17" y="28" width="66" height="66" rx="12" fill="${body}" stroke="${edge}" stroke-width="4"/><path d="M17 40Q17 28 29 28H71" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.55"/>${face}`;
  return `<svg x="${x}" y="${y}" width="${w}" height="${(w * 134) / 100}" viewBox="0 6 100 134">${inner}</svg>`;
}

// ---------- Een huis bouwen ----------

const SKY = '<rect width="300" height="150" fill="#dff0fb"/><circle cx="262" cy="36" r="17" fill="#ffd23f"/><g fill="#fff"><ellipse cx="54" cy="40" rx="26" ry="11"/><ellipse cx="70" cy="31" rx="15" ry="11"/><ellipse cx="40" cy="33" rx="12" ry="9"/></g>';
// the ground in two layers: soft ground with wavy lines, then firm sand with grains; grass on top
const GROUND =
  '<rect y="146" width="300" height="154" fill="#8a6a4f"/>' +
  '<g fill="none" stroke="#6d5140" stroke-width="2.4" stroke-linecap="round"><path d="M14 172q6-5 12 0t12 0M70 196q6-5 12 0t12 0M222 170q6-5 12 0t12 0M30 222q6-5 12 0t12 0M246 214q6-5 12 0t12 0"/></g>' +
  '<g fill="none" stroke="#a5846a" stroke-width="2.4" stroke-linecap="round"><path d="M46 186q5-4 10 0t10 0M236 192q5-4 10 0t10 0M12 206q5-4 10 0t10 0M262 236q5-4 10 0t10 0"/></g>' +
  '<path d="M0 252q37-10 75 0t75 0 75 0 75 0V300H0z" fill="#f0cf87"/>' +
  '<path d="M0 252q37-10 75 0t75 0 75 0 75 0" fill="none" stroke="#c99a3e" stroke-width="3"/>' +
  '<g fill="#cfa64e"><circle cx="18" cy="270" r="1.8"/><circle cx="44" cy="284" r="1.8"/><circle cx="72" cy="266" r="1.8"/><circle cx="112" cy="288" r="1.8"/><circle cx="176" cy="282" r="1.8"/><circle cx="214" cy="268" r="1.8"/><circle cx="248" cy="290" r="1.8"/><circle cx="282" cy="272" r="1.8"/></g>' +
  `<path d="M0 140q75-7 150 0t150 0v12H0z" fill="#6fbf5a"/><path d="M0 141q75-7 150 0t150 0" fill="none" ${L(2.6)}/>`;
// three long piles from under the floor down to the firm sand
const PILES =
  `<g fill="#cfccdc" ${L(2.6)}><path d="M98 138h16v128l-8 14-8-14z"/><path d="M142 138h16v128l-8 14-8-14z"/><path d="M186 138h16v128l-8 14-8-14z"/></g>` +
  '<g stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.7"><path d="M103 152v104M147 152v104M191 152v104"/></g>';
const SLAB = `<rect x="82" y="128" width="136" height="13" rx="3" fill="#b9b5cc" ${L(2.6)}/>`;
const BRICK = '#d9734f';
// a row of bricks from x0 to x1 at y, h high, offset by half a brick on odd rows
function brickRows(x0, x1, y0, rows, h = 10, w = 24) {
  let s = `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${rows * h}" fill="${BRICK}" ${L(2.4)}/>`;
  s += '<g stroke="#f3d9c4" stroke-width="1.8" stroke-linecap="round">';
  for (let r = 1; r < rows; r++) s += `<path d="M${x0 + 1.5} ${y0 + r * h}H${x1 - 1.5}"/>`;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? w / 2 : 0;
    for (let x = x0 + w - off; x < x1 - 4; x += w) s += `<path d="M${x} ${y0 + r * h + 1.5}v${h - 3}"/>`;
  }
  return `${s}</g>`;
}

const HOUSE = {
  tekening:
    '<rect width="300" height="300" fill="#eef4fb"/>' +
    `<g transform="rotate(-4 150 150)"><rect x="42" y="38" width="216" height="220" rx="6" fill="#fff" ${L(3)}/>` +
    '<g stroke="#d6e6f5" stroke-width="1.6"><path d="M62 38v220M102 38v220M142 38v220M182 38v220M222 38v220M42 78h216M42 118h216M42 158h216M42 198h216M42 238h216"/></g>' +
    '<g fill="none" stroke="#3f86c4" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"><path d="M86 214V132h120v82zM74 136l76-56 76 56"/><rect x="104" y="150" width="30" height="26"/><path d="M119 150v26M104 163h30"/><rect x="160" y="160" width="28" height="54"/><path d="M178 66v26h14V76"/></g></g>' +
    `<g class="ul-move"><g transform="rotate(38 232 214)"><rect x="196" y="204" width="84" height="18" rx="3" fill="#ffd166" ${L(2.6)}/><path d="M196 204l-20 9 20 9z" fill="#f6dfae" ${L(2.6)}/><path d="M176 213l7-3v6z" fill="${INK}"/><rect x="270" y="204" width="12" height="18" rx="3" fill="#f6a5b7" ${L(2.6)}/></g></g>`,
  fundering: `${SKY}${GROUND}<g class="ul-move">${PILES}${SLAB}</g>${blokje(226, 64, 56)}`,
  stenen:
    `${SKY}${GROUND}${PILES}${SLAB}` +
    // a heap of clay, an arrow, and the bricks it becomes, stacked on the floor
    `<path d="M18 140c2-18 14-28 30-28s28 10 30 28z" fill="#a98a73" ${L(2.6)}/><path d="M30 126q8-8 18-8" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.5"/>` +
    `<path d="M74 104q14-14 30-4" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 7"/><path d="M98 94l8 7-10 4" fill="none" ${L(3)}/>` +
    `<g class="ul-move">${brickRows(110, 190, 98, 3)}<rect x="122" y="84" width="36" height="14" fill="${BRICK}" ${L(2.4)}/></g>` +
    // the oven's warmth: a small round glow over the bricks
    '<g fill="none" stroke="#f08a3c" stroke-width="3.4" stroke-linecap="round" opacity="0.8"><path d="M200 92q6-8 0-16t0-16M214 92q6-8 0-16t0-16"/></g>',
  muren:
    `${SKY}${GROUND}${PILES}${SLAB}` +
    brickRows(92, 208, 58, 7) +
    `<rect x="106" y="76" width="34" height="30" rx="2" fill="#4a4470" ${L(2.4)}/><rect x="162" y="86" width="30" height="42" rx="2" fill="#4a4470" ${L(2.4)}/>` +
    // the trowel, and one brick on its way to the top
    `<path d="M228 120l26-18 8 10-26 16z" fill="#c9c6d6" ${L(2.4)}/><path d="M256 106l14-10" stroke="#a86b3c" stroke-width="6" stroke-linecap="round"/>` +
    `<g class="ul-move"><rect x="128" y="44" width="24" height="10" fill="${BRICK}" ${L(2.4)}/></g>${blokje(230, 64, 52)}`,
  dak:
    `${SKY}${GROUND}${PILES}${SLAB}` +
    brickRows(92, 208, 70, 6) +
    `<rect x="106" y="84" width="34" height="28" rx="3" fill="#bfe4fb" ${L(2.4)}/><path d="M123 84v28M106 98h34" stroke="${INK}" stroke-width="2"/>` +
    `<rect x="162" y="90" width="30" height="38" rx="3" fill="#a86b3c" ${L(2.4)}/><circle cx="185" cy="110" r="2.4" fill="${INK}"/>` +
    `<rect x="176" y="26" width="16" height="30" fill="${BRICK}" ${L(2.4)}/>` +
    `<path d="M76 74 150 24l74 50z" fill="#6b6fa8" ${L(2.8)}/>` +
    // the insulation under the roof: a soft, warm layer like a coat
    `<path d="M98 70 150 35l52 35" fill="none" stroke="#f7b6c8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` +
    // rain on the roof
    '<g class="ul-move" fill="#5aa9e6"><path d="M60 20q4 8 0 12t-4-4q0-4 4-8z"/><path d="M112 6q4 8 0 12t-4-4q0-4 4-8z"/><path d="M206 8q4 8 0 12t-4-4q0-4 4-8z"/><path d="M236 34q4 8 0 12t-4-4q0-4 4-8z"/></g>',
};

// ---------- Je lijf ----------

// the body of the mockup e3 (a friendly figure, the colour of the friend Bol), scaled into 300 x 300
const BODY_BG = '<rect width="300" height="300" fill="#fae4ef"/><circle cx="40" cy="262" r="44" fill="#f6d3e3"/><circle cx="266" cy="40" r="34" fill="#f6d3e3"/>';
function body(inner = '') {
  return (
    `<g transform="translate(49 6) scale(0.68)"><g fill="#bcd9f5" ${L(4)}>` +
    '<path d="M84 176c-22 6-34 22-38 50l-10 76c-2 14 18 18 22 4l14-72z"/><path d="M214 176c22 6 34 22 38 50l10 76c2 14-18 18-22 4l-14-72z"/>' +
    '<path d="M78 430V214c0-28 22-44 71-44s71 16 71 44v216z"/><rect x="131" y="140" width="36" height="38" rx="12"/><circle cx="149" cy="88" r="62"/></g>' +
    '<path d="M105 64q16-26 44-28" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="0.6"/>' +
    `<circle cx="128" cy="86" r="6" fill="${INK}"/><circle cx="170" cy="86" r="6" fill="${INK}"/><circle cx="126" cy="83.5" r="2.2" fill="#fff"/><circle cx="168" cy="83.5" r="2.2" fill="#fff"/>` +
    '<circle cx="113" cy="102" r="7" fill="#ff8fb1" opacity="0.7"/><circle cx="185" cy="102" r="7" fill="#ff8fb1" opacity="0.7"/>' +
    `<path d="M135 106q14 14 28 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${inner}</g>`
  );
}
const HEART = (cx, cy, s = 1, cls = '') =>
  `<g${cls ? ` class="${cls}"` : ''} transform="translate(${cx} ${cy}) scale(${s})"><path d="M0 44C-30 23-41 8-41-8c0-13 10-22 22-22 8 0 15 4 19 11 4-7 11-11 19-11 12 0 22 9 22 22 0 16-11 31-41 52z" fill="#e5484d" ${L(3.4)}/><path d="M-28-8q1-10 10-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.7"/></g>`;
const FIST =
  `<g transform="translate(250 218)"><g fill="#bcd9f5" ${L(4)}><path d="M6 96V66h44v30z"/>` +
  '<path d="M-4 30c0-8 5-13 12-13 3 0 5 1 7 3 2-4 6-6 10-6s8 2 10 6c2-3 5-4 8-4 6 0 11 4 11 11 3 0 8 3 8 10v18c0 14-10 22-26 22H18C6 77-4 70-4 58z"/>' +
  `<path d="M-2 44c10-6 24-4 30 4 4 6 0 12-8 12"/></g><path d="M15 20v16M35 20v16M54 27v11" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`;
// a lung: a soft lobe with a little tree of tubes inside
const LUNG = (sd) => {
  const x = 149 + sd * 8;
  const lobe = sd < 0 ? 'M141 222c-20 0-42 20-46 58-3 26 2 46 22 48 14 1 24-8 24-24z' : 'M157 222c20 0 42 20 46 58 3 26-2 46-22 48-14 1-24-8-24-24z';
  const t = (dx, dy) => `${x + sd * dx} ${dy}`;
  return `<path d="${lobe}" fill="#f6a5b7" ${L(3.4)}/><g fill="none" stroke="#c2577a" stroke-width="3.2" stroke-linecap="round"><path d="M${x} 214L${t(16, 246)}L${t(32, 274)}M${t(16, 246)}L${t(10, 288)}M${t(32, 274)}L${t(40, 300)}M${t(32, 274)}L${t(26, 306)}M${t(10, 288)}L${t(14, 312)}"/></g>`;
};
const BONE = (x, y, len, rot, r = 6) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><g fill="#fffaf0" ${L(3)}><circle cx="0" cy="${-r * 0.85}" r="${r}"/><circle cx="0" cy="${r * 0.85}" r="${r}"/><circle cx="${len}" cy="${-r * 0.85}" r="${r}"/><circle cx="${len}" cy="${r * 0.85}" r="${r}"/></g><rect x="0" y="${-r * 0.75}" width="${len}" height="${r * 1.5}" fill="#fffaf0"/><path d="M0 ${-r * 0.75}H${len}M0 ${r * 0.75}H${len}" stroke="${INK}" stroke-width="3"/></g>`;

const BODY = {
  hart:
    `${BODY_BG}${body(
      '<circle cx="166" cy="258" r="58" fill="#fff" opacity="0.55"/>' +
        '<g fill="none" stroke="#e5484d" stroke-linecap="round" stroke-width="4" opacity="0.55"><path d="M112 228q-10 28 4 56"/><path d="M220 228q10 28-4 56"/></g>' +
        HEART(166, 258, 1, 'ul-move') +
        FIST +
        `<path d="M214 252h30" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="1 9"/>`,
    )}`,
  longen: `${BODY_BG}${body(`<path d="M149 176v40" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M149 176v40" stroke="#f6a5b7" stroke-width="3" stroke-linecap="round"/><g class="ul-move">${LUNG(-1)}${LUNG(1)}</g>`)}`,
  botten:
    `${BODY_BG}${body(
      // the skull's shape around the head, ribs as soft bows, a backbone of soft blocks, and a long bone in each arm
      '<circle cx="149" cy="88" r="50" fill="none" stroke="#fffaf0" stroke-width="9" stroke-dasharray="16 9"/>' +
        '<g fill="none" stroke="#fffaf0" stroke-width="8" stroke-linecap="round"><path d="M104 214q45 18 90 0M100 240q49 18 98 0M102 266q47 16 94 0"/></g>' +
        `<g fill="#fffaf0" ${L(2.8)}><rect x="140" y="200" width="18" height="18" rx="6"/><rect x="140" y="226" width="18" height="18" rx="6"/><rect x="140" y="252" width="18" height="18" rx="6"/><rect x="140" y="278" width="18" height="18" rx="6"/><rect x="140" y="304" width="18" height="18" rx="6"/></g>` +
        `<g class="ul-move">${BONE(72, 204, 84, 102, 9)}${BONE(226, 204, 84, 78, 9)}</g>`,
    )}${BONE(226, 266, 44, -28, 9)}`,
  tanden:
    '<rect width="300" height="300" fill="#fae4ef"/><circle cx="46" cy="52" r="34" fill="#f6d3e3"/><circle cx="262" cy="258" r="40" fill="#f6d3e3"/>' +
    // a big friendly smile, open: lips, the teeth above and below, the tongue
    `<path d="M36 128q114-36 228 0 0 104-114 112Q36 232 36 128z" fill="#bcd9f5" ${L(3.4)}/>` +
    `<path d="M56 136q94-26 188 0-6 74-94 80-88-6-94-80z" fill="#9c3b52" ${L(3.4)}/>` +
    '<path d="M96 196q54-26 108 0-16 22-54 22t-54-22z" fill="#f08aa0"/>' +
    `<g class="ul-move"><g fill="#fff" ${L(2.8)}>` +
    // the top row: two molars at each side, the front teeth in the middle
    '<path d="M62 136q10-4 20-6v20q0 6-6 6h-8q-6 0-6-6z"/><path d="M84 130q11-3 22-4v22q0 6-6 6H90q-6 0-6-6z"/>' +
    '<path d="M108 126h20v26q0 6-6 6h-8q-6 0-6-6z"/><path d="M130 124h19v30q0 6-6 6h-7q-6 0-6-6z"/><path d="M151 124h19v30q0 6-6 6h-7q-6 0-6-6z"/><path d="M172 126h20v26q0 6-6 6h-8q-6 0-6-6z"/>' +
    '<path d="M194 126q11 1 22 4v18q0 6-6 6h-10q-6 0-6-6z"/><path d="M218 130q10 2 20 6v14q0 6-6 6h-8q-6 0-6-6z"/>' +
    '</g></g>' +
    `<g fill="#fff" ${L(2.8)}><path d="M120 206v-14q0-5 5-5h12q5 0 5 5v16z"/><path d="M144 208v-16q0-5 5-5h12q5 0 5 5v16z"/><path d="M98 196v-10q0-5 5-5h12q5 0 5 5v14z"/><path d="M168 204v-14q0-5 5-5h12q5 0 5 5v10z"/></g>` +
    '<g fill="none" stroke="#c9c2ea" stroke-width="2.4" stroke-linecap="round"><path d="M66 142v8M90 136v8M196 134v8M222 140v8"/></g>',
};

// ---------- Van graan tot brood ----------

const KITCHEN = '<rect width="300" height="300" fill="#fdf0d8"/><rect y="236" width="300" height="64" fill="#e6cda4"/><path d="M0 236h300" stroke="#28245c" stroke-width="2.6"/>';
const EAR = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 80V0" stroke="#b97f0a" stroke-width="4" stroke-linecap="round"/><g fill="#f2c64d" ${L(2.2)}><ellipse cx="0" cy="-6" rx="5" ry="9"/><ellipse cx="-8" cy="6" rx="5" ry="9" transform="rotate(-30 -8 6)"/><ellipse cx="8" cy="6" rx="5" ry="9" transform="rotate(30 8 6)"/><ellipse cx="-8" cy="20" rx="5" ry="9" transform="rotate(-30 -8 20)"/><ellipse cx="8" cy="20" rx="5" ry="9" transform="rotate(30 8 20)"/><ellipse cx="-8" cy="34" rx="5" ry="9" transform="rotate(-30 -8 34)"/><ellipse cx="8" cy="34" rx="5" ry="9" transform="rotate(30 8 34)"/></g></g>`;
const BOWL = `<path d="M24 196h176c0 44-30 70-88 70S24 240 24 196z" fill="#59b3a6" ${L(3)}/><path d="M42 214q8 30 40 40" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.45"/><rect x="16" y="188" width="192" height="15" rx="7.5" fill="#7fcabd" ${L(3)}/>`;
// the two hands of the dough card: as drawn first, two hands beside the bowl, not touching the dough
const DEEG_HANDS = `<g fill="#ffc9a8" ${L(3)}><path d="M222 158c18-8 34-4 44 6 6 6 2 14-6 12l-22-4c-8 0-14-8-16-14z"/><path d="M232 186c16-4 30 2 36 12 4 6-2 12-8 10l-20-6c-6-2-10-10-8-16z"/></g>`;
// 'verhalen-kunst-2' (23 Dec 2026, the second look at Mark's visual check of 22 Dec 2026): the hands knead: both press on
// the dough, their arms in sleeves coming in from the edge of the picture (they were two hands on their own beside the bowl)
const kneadingHand = (x, y, r) =>
  `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M14 0H190" stroke="${INK}" stroke-width="27" stroke-linecap="round"/><path d="M14 0H190" stroke="#56b6e8" stroke-width="21" stroke-linecap="round"/>` +
  `<rect x="8" y="-13" width="10" height="26" rx="4" fill="#3f86c4" ${L(2.6)}/>` +
  `<ellipse cx="-8" cy="-12" rx="10" ry="5.5" fill="#ffc9a8" ${L(2.6)}/><path d="M10 -12H-10Q-28 -12 -28 0T-10 12H10z" fill="#ffc9a8" ${L(3)}/>` +
  `<path d="M-26 -4h12M-27 2h13M-25 8h11" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></g>`;
const DEEG_HANDS_2 = `${kneadingHand(118, 152, 12)}${kneadingHand(156, 176, 6)}`;

const LOAF = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-70 40c-8-50 24-80 70-80s78 30 70 80z" fill="#d79a4e" ${L(3)}/><path d="M-38 -10q8 10 6 30M-4 -20q8 12 6 34M30 -10q8 10 6 30" fill="none" stroke="#f6dfae" stroke-width="6" stroke-linecap="round"/></g>`;

const BREAD = {
  graan:
    '<rect width="300" height="300" fill="#dff0fb"/><circle cx="58" cy="54" r="22" fill="#ffd23f"/>' +
    '<path d="M0 200q75-14 150 0t150 0V300H0z" fill="#e8c46a"/><path d="M0 200q75-14 150 0t150 0" fill="none" stroke="#28245c" stroke-width="2.6"/>' +
    '<g stroke="#c99a3e" stroke-width="3" stroke-linecap="round"><path d="M20 236l10-8M60 260l10-8M120 244l10-8M200 262l10-8M250 236l10-8"/></g>' +
    `<g class="ul-move">${EAR(96, 140, 1.1)}${EAR(150, 112, 1.3)}${EAR(206, 138, 1.1)}${EAR(250, 160, 0.9)}${EAR(48, 162, 0.9)}</g>` +
    // one grain, big: the zemel around, the meelkern inside, the kiem at the bottom
    `<g transform="translate(244 70)"><ellipse cx="0" cy="0" rx="24" ry="34" fill="#c98f3e" ${L(3)}/><ellipse cx="0" cy="-3" rx="16" ry="26" fill="#fbf1d6"/><ellipse cx="0" cy="25" rx="8" ry="6" fill="#f2c64d" ${L(2)}/></g>`,
  malen:
    '<rect width="300" height="300" fill="#dff0fb"/><path d="M0 230q75-10 150 0t150 0V300H0z" fill="#9fd38a"/><path d="M0 230q75-10 150 0t150 0" fill="none" stroke="#28245c" stroke-width="2.6"/>' +
    // the mill, its sails turning
    `<path d="M60 236l12-120h56l12 120z" fill="#f3e6cc" ${L(3)}/><path d="M64 120l36-34 36 34z" fill="#6b6fa8" ${L(3)}/><rect x="90" y="194" width="20" height="42" rx="10" fill="#a86b3c" ${L(2.6)}/>` +
    `<g class="ul-move"><g fill="#fff" ${L(2.6)}><path d="M100 104l-6-80h12z"/><path d="M100 104l80-6v12z"/><path d="M100 104l6 80H94z"/><path d="M100 104l-80 6v-12z"/></g><circle cx="100" cy="104" r="7" fill="${INK}"/></g>` +
    // the sack of flour
    `<path d="M196 162c4-10 4-16 0-24h52c-4 8-4 14 0 24 10 14 12 30 10 50-1 8-6 12-12 12h-48c-6 0-11-4-12-12-2-20 0-36 10-50z" fill="#fff" ${L(3)}/><path d="M196 162h52" stroke="${INK}" stroke-width="2.6"/><circle cx="222" cy="196" r="13" fill="#f2c64d" ${L(2.4)}/>` +
    '<g fill="#fff" opacity="0.9"><circle cx="180" cy="232" r="4"/><circle cx="268" cy="236" r="3"/><circle cx="256" cy="226" r="2.5"/></g>',
  deeg:
    `${KITCHEN}` +
    // what goes in: flour, water, yeast and salt, above the bowl
    `<g transform="translate(36 34)"><path d="M6 22c3-6 3-10 0-16h32c-3 6-3 10 0 16 7 9 8 20 6 32-1 5-4 8-8 8H8c-4 0-7-3-8-8-2-12-1-23 6-32z" fill="#fff" ${L(2.6)}/><circle cx="22" cy="40" r="7" fill="#f2c64d"/></g>` +
    `<g transform="translate(108 30)"><path d="M18 0q20 26 20 42a20 20 0 0 1-40 0Q-2 26 18 0z" fill="#8cc8f0" ${L(2.6)}/></g>` +
    `<g transform="translate(164 40)"><rect x="0" y="6" width="40" height="30" rx="5" fill="#efe0b8" ${L(2.6)}/><g fill="#d9b877"><circle cx="10" cy="16" r="2.4"/><circle cx="24" cy="24" r="2.4"/><circle cx="32" cy="14" r="2.4"/><circle cx="14" cy="28" r="2.4"/></g></g>` +
    `<g transform="translate(228 24)"><path d="M8 18h28l4 46H4z" fill="#fff" ${L(2.6)}/><path d="M10 18q12-16 24 0z" fill="#c9c6d6" ${L(2.6)}/><g fill="${INK}"><circle cx="18" cy="10" r="1.6"/><circle cx="26" cy="10" r="1.6"/></g></g>` +
    `<g class="ul-move"><path d="M50 196c-6-34 24-56 62-56s68 22 62 56z" fill="#f3dfb6" ${L(3)}/><path d="M70 162q12-14 32-16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.7"/></g>` +
    BOWL +
    // two hands at work
    DEEG_HANDS,
  rijzen:
    `${KITCHEN}` +
    `<g class="ul-move"><path d="M38 196c-12-66 18-118 74-118s86 52 74 118z" fill="#f3dfb6" ${L(3)}/></g><path d="M60 128q14-22 40-24" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.7"/>` +
    `<g stroke="#b97f0a" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M82 156v-24M75 139l7-8 7 8M140 156v-24M133 139l7-8 7 8"/></g>` +
    BOWL +
    // the magnifier: a web of dough with gas bubbles caught in it, and the tiny yeast
    `<circle cx="226" cy="92" r="64" fill="#f6e3bd" ${L(3.4)}/><circle cx="226" cy="92" r="69" fill="none" stroke="#fff" stroke-width="5"/>` +
    '<g fill="none" stroke="#e0b56c" stroke-width="6" stroke-linecap="round"><path d="M172 70q40-8 60 14t50-6M176 116q30-22 60-6t42 0M206 38q8 40-6 72M254 40q-14 30 4 62"/></g>' +
    `<g class="ul-move"><g fill="#fffaf0" ${L(2.4)}><circle cx="196" cy="88" r="14"/><circle cx="252" cy="86" r="18"/><circle cx="226" cy="52" r="11"/><circle cx="214" cy="128" r="13"/><circle cx="258" cy="128" r="9"/></g></g>` +
    `<g fill="#d99a52" ${L(2)}><ellipse cx="228" cy="104" rx="6" ry="4.5"/><circle cx="235" cy="100" r="2.8"/><ellipse cx="240" cy="118" rx="5" ry="4" transform="rotate(30 240 118)"/></g>` +
    `<path d="M160 150 184 136" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 6"/>`,
  oven:
    '<rect width="300" height="300" fill="#fdf0d8"/>' +
    `<rect x="40" y="44" width="220" height="210" rx="14" fill="#c9c6d6" ${L(3)}/><rect x="40" y="44" width="220" height="38" rx="14" fill="#b9b5cc" ${L(3)}/>` +
    `<g fill="#fff" ${L(2.4)}><circle cx="74" cy="63" r="9"/><circle cx="104" cy="63" r="9"/></g><path d="M74 63l4-5M104 63l-5-3" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<rect x="62" y="98" width="176" height="134" rx="10" fill="#5b4a6e" ${L(3)}/><rect x="70" y="106" width="160" height="118" rx="6" fill="#ffb562" opacity="0.55"/>` +
    '<path d="M74 196h152" stroke="#28245c" stroke-width="3" stroke-linecap="round"/>' +
    `<g class="ul-move">${LOAF(150, 156, 0.78)}</g>` +
    '<g fill="none" stroke="#f08a3c" stroke-width="3" stroke-linecap="round"><path d="M96 214q5-6 0-12t0-12M150 216q5-6 0-12t0-12M204 214q5-6 0-12t0-12"/></g>' +
    `<rect x="128" y="236" width="44" height="8" rx="4" fill="${INK}"/>`,
};

const PICS = { huis: HOUSE, lijf: BODY, brood: BREAD };

/** A card's picture (class `ul-pic`, sized by uitleg.css). Empty for an unknown card. */
export function pictureSvg(set, card) {
  let inner = PICS[set]?.[card];
  if (inner && card === 'deeg' && isOn('verhalen-kunst-2')) inner = inner.replace(DEEG_HANDS, DEEG_HANDS_2);
  return inner ? svg('0 0 300 300', inner, 'ul-pic') : '';
}

// ---------- the step strip: one small picture per step (where in the set you are) ----------

const STEP = {
  huis: {
    tekening: `<rect x="7" y="5" width="26" height="26" rx="3" fill="#fff" ${L(2)}/><path d="M12 26V17h16v9zM10 18l10-8 10 8" fill="none" stroke="#3f86c4" stroke-width="2.2" stroke-linejoin="round"/>`,
    fundering: `<path d="M2 12h36" stroke="#6fbf5a" stroke-width="4" stroke-linecap="round"/><g fill="#c9c6d6" ${L(2)}><path d="M9 8h5v20l-2.5 4L9 28zM17.5 8h5v20L20 32l-2.5-4zM26 8h5v20l-2.5 4-2.5-4z"/></g>`,
    stenen: `<path d="M2 32h36" stroke="#6fbf5a" stroke-width="4" stroke-linecap="round"/><g fill="${BRICK}" ${L(2)}><rect x="6" y="22" width="13" height="8"/><rect x="21" y="22" width="13" height="8"/><rect x="13" y="13" width="13" height="8"/></g>`,
    muren: `<path d="M2 32h36" stroke="#6fbf5a" stroke-width="4" stroke-linecap="round"/><rect x="8" y="14" width="24" height="16" fill="${BRICK}" ${L(2)}/><path d="M9 22h22M15 14v8M25 22v8" stroke="#f3d9c4" stroke-width="1.6"/>`,
    dak: `<path d="M2 32h36" stroke="#6fbf5a" stroke-width="4" stroke-linecap="round"/><rect x="26" y="5" width="5" height="9" fill="${BRICK}" ${L(2)}/><rect x="8" y="17" width="24" height="13" fill="${BRICK}" ${L(2)}/><path d="M5 18 20 5l15 13z" fill="#6b6fa8" ${L(2)}/><rect x="12" y="21" width="6" height="5" fill="#bfe4fb" stroke="${INK}" stroke-width="1.6"/><rect x="22" y="21" width="6" height="9" fill="#a86b3c" stroke="${INK}" stroke-width="1.6"/>`,
  },
  lijf: {
    hart: `<path d="M20 31C9 23.5 6 18.5 6 13a7.5 7.5 0 0 1 14-3.5A7.5 7.5 0 0 1 34 13c0 5.5-3 10.5-14 18z" fill="#e5484d" ${L(2.2)}/>`,
    longen: `<path d="M20 4v12" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M17 14c-6 1-10 7-10 15 0 3 2 4 5 3s5-3 5-6zM23 14c6 1 10 7 10 15 0 3-2 4-5 3s-5-3-5-6z" fill="#f6a5b7" ${L(2.2)}/>`,
    botten: `<g transform="rotate(-40 20 18)"><g fill="#fff" ${L(2.2)}><circle cx="7" cy="13.5" r="4"/><circle cx="7" cy="22.5" r="4"/><circle cx="33" cy="13.5" r="4"/><circle cx="33" cy="22.5" r="4"/></g><rect x="7" y="14" width="26" height="8" fill="#fff"/><path d="M7 14h26M7 22h26" stroke="${INK}" stroke-width="2.2"/></g>`,
    tanden: `<path d="M11 6c3-2 6-1 9 0 3-1 6-2 9 0 3 2 3 7 2 11-1 3-2 5-2 9 0 3-1 5-3 5s-3-3-3-6c0-2-1-3-3-3s-3 1-3 3c0 3-1 6-3 6s-3-2-3-5c0-4-1-6-2-9-1-4-1-9 2-11z" fill="#fff" ${L(2.2)}/>`,
  },
  brood: {
    graan: `<path d="M20 34V12" stroke="#b97f0a" stroke-width="3" stroke-linecap="round"/><g fill="#f2c64d" ${L(1.8)}><ellipse cx="20" cy="7" rx="3.6" ry="5.6"/><ellipse cx="14.5" cy="14" rx="3.6" ry="5.6" transform="rotate(-30 14.5 14)"/><ellipse cx="25.5" cy="14" rx="3.6" ry="5.6" transform="rotate(30 25.5 14)"/><ellipse cx="14.5" cy="23" rx="3.6" ry="5.6" transform="rotate(-30 14.5 23)"/><ellipse cx="25.5" cy="23" rx="3.6" ry="5.6" transform="rotate(30 25.5 23)"/></g>`,
    malen: `<path d="M10 12c2-3 2-5 0-8h20c-2 3-2 5 0 8 4 5 5 10 4 17-.3 2-2 3-4 3H10c-2 0-3.7-1-4-3-1-7 0-12 4-17z" fill="#fff" ${L(2.2)}/><path d="M10 12h20" stroke="${INK}" stroke-width="2.2"/><circle cx="20" cy="22" r="5" fill="#f2c64d"/>`,
    deeg: `<path d="M3 30h34" stroke="#c9a877" stroke-width="4" stroke-linecap="round"/><path d="M8 28c-3-8 3-15 12-15s15 7 12 15z" fill="#f3dfb6" ${L(2.2)}/>`,
    rijzen: `<path d="M8 20c-2-10 5-16 12-16s14 6 12 16z" fill="#f3dfb6" ${L(2.2)}/><path d="M5 19h30c0 8-5 14-15 14S5 27 5 19z" fill="#59b3a6" ${L(2.2)}/>`,
    oven: `<path d="M5 30c-2-12 5-20 15-20s17 8 15 20z" fill="#d79a4e" ${L(2.2)}/><path d="M13 17q3 3 2 8M20 15q3 3 2 9M27 17q3 3 2 8" fill="none" stroke="#f6dfae" stroke-width="2.6" stroke-linecap="round"/>`,
  },
};

/** The small picture of a step in the strip on top of a card. */
export function stepSvg(set, card) {
  const inner = STEP[set]?.[card];
  return inner ? svg('0 0 40 36', inner, 'ul-step-svg') : '';
}

// ---------- the covers in the menu, the age pictures and the tile ----------

const COVER = {
  huis:
    '<rect width="112" height="112" fill="#dff0fb"/><circle cx="90" cy="20" r="9" fill="#ffd23f"/><rect y="58" width="112" height="34" fill="#8a6a4f"/><rect y="88" width="112" height="24" fill="#f0cf87"/><path d="M0 58h112" stroke="#6fbf5a" stroke-width="7"/>' +
    `<g fill="#c9c6d6" ${L(2.2)}><path d="M36 58h8v38l-4 6-4-6zM52 58h8v38l-4 6-4-6zM68 58h8v38l-4 6-4-6z"/></g>` +
    `<rect x="30" y="30" width="52" height="27" fill="${BRICK}" ${L(2.4)}/><path d="M24 32 56 10l32 22z" fill="#6b6fa8" ${L(2.4)}/>` +
    `<rect x="38" y="38" width="12" height="11" rx="2" fill="#bfe4fb" ${L(2)}/><rect x="60" y="38" width="12" height="19" rx="2" fill="#a86b3c" ${L(2)}/>`,
  lijf:
    '<rect width="112" height="112" fill="#fae4ef"/>' +
    `<g fill="#bcd9f5" ${L(2.4)}><path d="M30 112V84c0-12 8-20 26-20s26 8 26 20v28z"/><rect x="49" y="52" width="14" height="16" rx="5"/><circle cx="56" cy="36" r="21"/></g>` +
    `<circle cx="48.5" cy="34" r="2.6" fill="${INK}"/><circle cx="63.5" cy="34" r="2.6" fill="${INK}"/><path d="M49 42q7 6 14 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<circle cx="62" cy="88" r="15" fill="#fff" opacity="0.55"/><path d="M62 97c-9-6-12-10-12-14.5a6 6 0 0 1 12-2.5 6 6 0 0 1 12 2.5C74 87 71 91 62 97z" fill="#e5484d" ${L(2.4)}/>`,
  brood:
    '<rect width="112" height="112" fill="#f7edd4"/><rect y="86" width="112" height="26" fill="#e3c9a0"/>' +
    `<path d="M12 86c-4-26 14-44 40-44s46 16 42 44z" fill="#d79a4e" ${L(2.4)}/><path d="M30 56q6 6 4 16M50 50q6 7 4 18M70 54q6 6 4 16" fill="none" stroke="#f6dfae" stroke-width="5" stroke-linecap="round"/>` +
    `${EAR(94, 14, 0.42)}`,
};

/** A set's cover in the menu. */
export function coverSvg(set) {
  const inner = COVER[set];
  return inner ? svg('0 0 112 112', inner, 'ul-cover-svg') : '';
}

const MINI = (x, lines, edge = '#4f43c4') => `<rect x="${x}" y="6" width="26" height="36" rx="5" fill="#fffaf0" stroke="${edge}" stroke-width="2.6"/><circle cx="${x + 13}" cy="17" r="6" fill="#f08a5e"/>${lines.map((y) => `<path d="M${x + 6} ${y}h14" stroke="#c8c2f0" stroke-width="2.8" stroke-linecap="round"/>`).join('')}`;
/** The picture on an age card: one card with a line for 3-5, two for 6-7, three with more lines for 8-10. */
export function ageSvg(age) {
  const s = { t1: MINI(37, [31]), t2: MINI(22, [29, 35]) + MINI(52, [29, 35]), t3: MINI(7, [28, 33, 38]) + MINI(37, [28, 33, 38]) + MINI(67, [28, 33, 38]) }[age] || MINI(37, [31]);
  return svg('0 0 100 48', s, 'ul-age-svg');
}

/** The home tile: a card with the house on its piles, a second card behind it with the heart. */
export function tileSvg() {
  return svg(
    '0 0 100 100',
    `<g transform="rotate(10 50 56)"><rect x="24" y="14" width="56" height="74" rx="8" fill="#fae4ef" stroke="#4f43c4" stroke-width="2.5"/><path d="M58 40c-7-5-9-8-9-11.5a4.5 4.5 0 0 1 9-2 4.5 4.5 0 0 1 9 2c0 3.5-2 6.5-9 11.5z" fill="#e5484d" ${L(2)}/></g>` +
      `<rect x="18" y="12" width="56" height="76" rx="8" fill="#fffaf0" stroke="#4f43c4" stroke-width="2.5"/>` +
      `<svg x="22" y="16" width="48" height="48" viewBox="0 0 112 112">${COVER.huis}</svg>` +
      '<path d="M28 72h36M28 80h22" stroke="#9a92d8" stroke-width="4" stroke-linecap="round"/>',
    'ul-tile',
  );
}

// ---------- the end card's picture: the thing to try ----------

const END = {
  // a tower of blocks, the biggest at the bottom
  huis:
    '<rect width="300" height="220" fill="#fff0d9"/><circle cx="262" cy="30" r="40" fill="#ffe6c2"/><rect y="196" width="300" height="24" fill="#e6cda4"/>' +
    `<g ${L(3)}><rect x="96" y="146" width="84" height="50" rx="6" fill="#56b6e8"/><rect x="106" y="100" width="64" height="46" rx="6" fill="#ffd166"/><rect x="116" y="62" width="44" height="38" rx="6" fill="#ff8a5b"/><path d="M114 62 138 32l24 30z" fill="#a58cf0"/></g>${blokje(200, 106, 52)}`,
  // a hand on the chest, the heart under it
  lijf:
    '<rect width="300" height="220" fill="#fff0d9"/><circle cx="270" cy="30" r="40" fill="#ffe6c2"/>' +
    `<g fill="#bcd9f5" ${L(3.4)}><path d="M70 230V140c0-20 26-34 80-34s80 14 80 34v90z"/><rect x="132" y="80" width="36" height="34" rx="12"/><circle cx="150" cy="44" r="42"/></g>` +
    `<circle cx="136" cy="42" r="4.5" fill="${INK}"/><circle cx="164" cy="42" r="4.5" fill="${INK}"/><path d="M140 58q10 9 20 0" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>` +
    `<g class="ul-move">${HEART(176, 158, 0.5)}</g>` +
    `<g fill="#bcd9f5" ${L(3.4)}><path d="M78 230c-6-40 8-66 40-70l30-4c10-1 14 10 6 15l-14 8 26 2c8 1 8 12 0 13l-34 2c-14 2-26 14-28 34z"/></g>` +
    '<g fill="none" stroke="#e5484d" stroke-width="3.4" stroke-linecap="round" opacity="0.7"><path d="M208 140q8 18 0 36"/><path d="M220 132q12 26 0 52"/></g>',
  // two fingers on the wrist, on the thumb's side (mockup e5)
  lijfOud:
    '<rect width="300" height="220" fill="#fff0d9"/><circle cx="270" cy="30" r="40" fill="#ffe6c2"/>' +
    `<g fill="#bcd9f5" ${L(3)}><path d="M-10 120h160c8 0 12 4 12 28s-4 28-12 28H-10z"/><rect x="220" y="104" width="66" height="20" rx="10"/><rect x="224" y="124" width="72" height="20" rx="10"/><rect x="222" y="144" width="66" height="20" rx="10"/><rect x="216" y="164" width="54" height="19" rx="9.5"/><path d="M150 118c20-10 46-16 70-14 9 1 13 7 13 18v42c0 11-6 18-17 19-20 2-46-4-66-10z"/><path d="M178 116c2-15 11-27 22-35 7-4 16 3 12 11l-10 18c-2 5-2 9 2 14"/></g>` +
    `<g fill="#ffc9a8" ${L(3)}><path d="M84 -10h70v40c0 18-11 29-35 29s-35-11-35-29z"/><rect x="96" y="26" width="22" height="104" rx="11"/><rect x="120" y="26" width="22" height="108" rx="11"/></g>` +
    '<g fill="none" stroke="#e5484d" stroke-width="3.4" stroke-linecap="round"><path d="M86 136q-8 10 0 22M74 128q-14 18 0 38"/></g>' +
    `<g class="ul-move">${HEART(40, 54, 0.5)}</g>`,
  // a ball of dough or clay, stretched between two hands
  brood:
    '<rect width="300" height="220" fill="#fff0d9"/><circle cx="30" cy="30" r="40" fill="#ffe6c2"/><rect y="186" width="300" height="34" fill="#e6cda4"/>' +
    `<g class="ul-move"><path d="M92 130c0-30 26-44 58-44s58 14 58 44-26 40-58 40-58-10-58-40z" fill="#f3dfb6" ${L(3)}/><path d="M114 108q14-12 34-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.7"/></g>` +
    `<g fill="#ffc9a8" ${L(3)}><path d="M30 150c14-18 40-26 66-20 10 3 10 14 0 16l-14 3 16 10c8 5 2 14-6 11l-30-10c-12-4-24 0-32-10z"/><path d="M270 150c-14-18-40-26-66-20-10 3-10 14 0 16l14 3-16 10c-8 5-2 14 6 11l30-10c12-4 24 0 32-10z"/></g>`,
};

/** The end card's picture for a set (`old`: the 8-10 version, where it differs). */
export function endSvg(set, old = false) {
  const inner = (old && END[`${set}Oud`]) || END[set];
  return inner ? svg('0 0 300 220', inner, 'ul-end-svg') : '';
}
