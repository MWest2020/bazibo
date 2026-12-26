// Groeiend plantje of diertje's pictures (groeibeloning.js): one drawing per skin for each of its steps, from a seed (or
// a whole egg) to grown, drawn big for the end card (about 170 px) so every step reads on its own: the pot and the nest
// are large and stay put, the plant fills more of the frame with each step (first leaves, real leaves, a bud, the
// flower), and the egg changes clearly (it rocks, a crack, a longer crack, a little hole with two eyes peeking, the top
// lifted with the face under it, then out). Bazibo's house style, as Mijn tuintje's garden (web/games/tuintje/
// garden-art.js, whose sunflower and tulip these follow): flat fills, the ink outline (#28245c), shading as flat colour, a
// soft white highlight, friendly animals with dot eyes. Ours, MIT like the rest of the art. No ids, url(#), <use>, styles,
// classes or text (tests/groeibeloning.test.js).
//
// Drawn in a 120 x 120 frame, the pot or the nest standing on y = 115. `sw` is the outline's width in that frame: 3 for
// the end card, thicker for the small pictures on the parents' screen, so the line looks the same at every size.

import { SETS } from './groeibeloning.js';

const INK = '#28245c';
const r1 = (v) => Math.round(v * 10) / 10;

/** The step as a whole number 0..SETS. */
const stepOf = (step) => (Number.isInteger(step) ? Math.max(0, Math.min(SETS, step)) : 0);

function pen(sw) {
  const S = `stroke="${INK}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
  const HI = `fill="none" stroke="#ffffff" stroke-opacity="0.65" stroke-width="${r1(sw * 0.9)}" stroke-linecap="round"`;
  return { S, HI, sw };
}

// ---------- the plants: a big pot, a stem that grows, first leaves, real leaves, a bud, the flower ----------

const SOIL = 83; // where the plants come out of the pot

function pot({ S, HI }) {
  return `<ellipse cx="60" cy="${SOIL}" rx="26" ry="5.5" fill="#6b4228" ${S}/>`
    + `<path d="M33 92L37 110.5Q38 115 42.5 115L77.5 115Q82 115 83 110.5L87 92Z" fill="#ff8a5b" ${S}/>`
    + '<path d="M71 93.6L85 93.6L81.4 110Q80.7 113.4 77.4 113.4L71 113.4Z" fill="#f0764b"/>'
    + `<rect x="28" y="${SOIL + 1}" width="64" height="9.5" rx="4.5" fill="#ffa982" ${S}/>`
    + `<path d="M34 ${SOIL + 4.6}L50 ${SOIL + 4.6}" ${HI}/>`;
}

/** The stem from the soil up to `top`, a little curved. */
function stem({ S }, top) {
  const mid = r1((SOIL + top) / 2);
  return `<path d="M57.2 ${SOIL + 1}Q55.6 ${mid} 57.6 ${r1(top)}L62.4 ${r1(top)}Q64.4 ${mid} 62.8 ${SOIL + 1}Z" fill="#4f9a55" ${S}/>`;
}

/** The two round first leaves of a sunflower sprout, at the stem's node `y`. */
function firstLeaves({ S, sw }, y) {
  const one = (s) => `<path d="M60 ${y}C${60 + s * 8} ${y + 2} ${60 + s * 22} ${y - 1} ${60 + s * 25} ${y - 12}C${60 + s * 16} ${y - 19} ${60 + s * 4} ${y - 12} 60 ${y}Z" fill="#7cc47a" ${S}/>`
    + `<path d="M${60 + s * 4} ${y - 2.5}Q${60 + s * 13} ${y - 6} ${60 + s * 20} ${y - 11}" fill="none" stroke="#4f9a55" stroke-width="${r1(sw * 0.7)}" stroke-linecap="round"/>`;
  return one(-1) + one(1);
}

/** A sunflower's real leaf from the stem at (x, y), to the left (-1) or the right (1), at `k` (0..1) of its size. */
function leaf({ S, sw }, x, y, side, k) {
  const p = (dx, dy) => `${r1(x + side * dx * k)} ${r1(y - dy * k)}`;
  return `<path d="M${x} ${y}C${p(19, 5)} ${p(27, 23)} ${p(16, 31)}C${p(6, 34)} ${p(0, 18)} ${x} ${y}Z" fill="#7cc47a" ${S}/>`
    + `<path d="M${x} ${y}Q${p(9, 10)} ${p(14, 25)}" fill="none" stroke="#4f9a55" stroke-width="${r1(sw * 0.7)}" stroke-linecap="round"/>`;
}

/** A closed bud on the stem's top: green, then its tip in the flower's colour (`k` 0..1). */
function bud({ S }, top, colour, k) {
  const h = 11 + 9 * k;
  const w = 7 + 4 * k;
  const y = top + 1;
  const tip = `<path d="M60 ${r1(y - h)}C${r1(60 + w)} ${r1(y - h * 0.7)} ${r1(60 + w)} ${r1(y - 1.5)} 60 ${y}C${r1(60 - w)} ${r1(y - 1.5)} ${r1(60 - w)} ${r1(y - h * 0.7)} 60 ${r1(y - h)}Z" fill="${k > 0 ? colour : '#7cc47a'}" ${S}/>`;
  const cup = h * (0.64 - 0.3 * k); // the green cup opens down as the colour shows
  return tip + `<path d="M${r1(60 - w)} ${r1(y - cup)}Q60 ${r1(y - cup * 0.4)} ${r1(60 + w)} ${r1(y - cup)}L${r1(60 + w * 0.55)} ${y}L${r1(60 - w * 0.55)} ${y}Z" fill="#4f9a55" ${S}/>`;
}

function sunflowerHead({ S }, cx, cy) {
  let petals = '';
  for (let i = 0; i < 8; i++) petals += `<ellipse cx="0" cy="-19.5" rx="8.6" ry="10.6" fill="${i % 2 ? '#f5b841' : '#ffd166'}" transform="rotate(${i * 45 + (i % 2 ? 0 : 0)})"/>`;
  let seeds = '';
  for (const [x, y] of [[-5, -4.5], [0, -6], [5, -4.5], [-6.5, 1], [0, 0], [6.5, 1], [-3.5, 6], [3.5, 6]]) seeds += `<circle cx="${x}" cy="${y}" r="1.9"/>`;
  return `<g transform="translate(${cx} ${cy})" ${S}>${petals}<circle r="13" fill="#6b4228"/>`
    + `<g fill="#c4875a" stroke="none">${seeds}</g></g>`;
}

function tulipHead({ S, HI }, cx, cy, k = 1) {
  // Mijn tuintje's tulip head: two petals behind, the cup in front (`k` < 1: still closing, a little smaller)
  return `<g transform="translate(${cx} ${cy})${k === 1 ? '' : ` scale(${k})`}" ${S}>`
    + '<path d="M-12.5 -15.6Q0 -40.6 12.5 -15.6L9.4 6.2L-9.4 6.2Z" fill="#cf4742"/>'
    + '<path d="M-23.4 -21.9C-25.6 3.1 -15 15.6 0 15.6C15 15.6 25.6 3.1 23.4 -21.9C15.6 -28.1 9.4 -17.2 0 -31.2C-9.4 -17.2 -15.6 -28.1 -23.4 -21.9Z" fill="#e85d56"/>'
    + '<path d="M8 -17C14 -18.5 17.5 -19 21.2 -18.5C22 0 17 10 9 13.4C13 4 13 -6 8 -17Z" fill="#d64e48" stroke="none"/>'
    + `<path d="M-15 -14C-16.2 -3 -12.5 4.7 -6.9 6.9" ${HI}/></g>`;
}

/** A long narrow leaf of the tulip from the soil, `h` high, to the left (-1) or the right (1). */
function blade({ S }, side, h) {
  const x = 60 + side * 1.5;
  const y = SOIL - 0.5;
  const k = Math.min(1, h / 34); // a short young leaf stands up as straight as a long one
  const p = (dx, dy) => `${r1(x + side * dx * k)} ${r1(y - dy)}`;
  return `<path d="M${x} ${y}C${p(16, h * 0.25)} ${p(20, h * 0.68)} ${p(15, h)}C${p(7.5, h * 0.78)} ${p(3.7, h * 0.4)} ${x} ${y}Z" fill="#7cc47a" ${S}/>`;
}

function sunflower(P, step) {
  const out = [pot(P)];
  if (step === 0) {
    // a striped sunflower seed, half in the soil
    return out.concat(`<g transform="rotate(-18 60 79)"><ellipse cx="60" cy="78" rx="11" ry="6.4" fill="#4a3f5c" ${P.S}/>`
      + `<path d="M53 78L67 78M55 74.6L65 74.6" fill="none" stroke="#efe6d8" stroke-width="${r1(P.sw * 0.6)}" stroke-linecap="round"/></g>`).join('');
  }
  const top = [0, 60, 45, 31, 28, 25][step];
  out.push(stem(P, top));
  // the real leaves come at fixed nodes and grow to their size; the first leaves stay as they are
  if (step >= 2) out.push(leaf(P, 58, 60, -1, [0, 0, 0.55, 0.7, 1, 1][step]));
  if (step >= 2) out.push(leaf(P, 62, 54, 1, [0, 0, 0.55, 0.66, 0.95, 1][step]));
  out.push(firstLeaves(P, 66));
  if (step === 5) out.push(`<g transform="translate(60 28) scale(0.86)">${sunflowerHead(P, 0, 0)}</g>`);
  else if (step >= 3) out.push(bud(P, top, '#ffd166', step === 4 ? 1 : 0));
  return out.join('');
}

function tulip(P, step) {
  const out = [pot(P)];
  if (step === 0) {
    // the bulb's tip in the soil, a little green point on it
    return out.concat(`<path d="M50 ${SOIL - 1}Q51 71 60 66Q69 71 70 ${SOIL - 1}Z" fill="#c98a6a" ${P.S}/>`
      + `<path d="M58.4 66.6Q60 60 61.6 66.6Z" fill="#7cc47a" ${P.S}/>`
      + `<path d="M54.5 76Q55.5 71.5 58.6 69.6" ${P.HI}/>`).join('');
  }
  const [l, r, top, k] = [null, [32, 24, 0, -1], [42, 34, 56, 0], [48, 40, 45, 0.6], [51, 43, 46, 1.5], [53, 45, 44, 2]][step];
  out.push(blade(P, -1, l));
  out.push(blade(P, 1, r));
  if (top) out.push(stem(P, top));
  if (k === 2) out.push(tulipHead(P, 60, 37));
  else if (k === 1.5) out.push(tulipHead(P, 60, 41, 0.7)); // nearly open: the flower, smaller
  else if (k >= 0) out.push(bud(P, top, '#e85d56', k));
  return out.join('');
}

function cactus(P, step) {
  const { S, HI, sw } = P;
  const out = [pot(P)];
  const [w, h, armL, armR, top] = [[9, 14, 0, 0, 0], [12.5, 24, 0, 0, 0], [13.5, 34, 0.3, 0, 0], [14, 42, 0.7, 0, 0], [15, 50, 1, 0.7, 1], [15, 52, 1, 1, 2]][step];
  const y0 = SOIL + 1;
  const ty = SOIL - h;
  // an arm: a green tube with the ink edge (a wide ink line under a narrower green one), out and then up
  const arm = (side, k, along) => {
    const x0 = 60 + side * (w - 2);
    const ya = SOIL - h * along;
    const x1 = 60 + side * (w + 6 + 4 * k);
    const y1 = ya - (6 + 13 * k);
    const d = `M${r1(x0)} ${r1(ya)}L${r1(x1)} ${r1(ya)}L${r1(x1)} ${r1(y1)}`;
    return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${r1(9 + 2 * sw)}" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<path d="${d}" fill="none" stroke="#7cc47a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<path d="M${r1(x1 - side * 1.6)} ${r1(ya - 3)}L${r1(x1 - side * 1.6)} ${r1(y1 + 1)}" ${HI}/>`;
  };
  if (armL) out.push(arm(-1, armL, 0.45));
  if (armR) out.push(arm(1, armR, 0.62));
  out.push(`<path d="M${r1(60 - w)} ${y0}L${r1(60 - w)} ${r1(ty + w)}A${w} ${w} 0 0 1 ${r1(60 + w)} ${r1(ty + w)}L${r1(60 + w)} ${y0}Z" fill="#7cc47a" ${S}/>`);
  // shading as flat colour: a darker band down the right, a rib, a light line down the left; bold little spines
  if (h > 12) {
    out.push(`<path d="M${r1(60 + w * 0.3)} ${r1(ty + w * 0.4)}Q${r1(60 + w * 0.85)} ${r1(ty + w * 0.8)} ${r1(60 + w - 1.6)} ${r1(ty + w + 2)}L${r1(60 + w - 1.6)} ${SOIL - 1.5}L${r1(60 + w * 0.3)} ${SOIL - 1.5}Z" fill="#63ad66"/>`);
    out.push(`<path d="M60 ${r1(ty + 4)}L60 ${SOIL - 2}" fill="none" stroke="#4f9a55" stroke-width="${r1(sw * 0.7)}" stroke-linecap="round"/>`);
    out.push(`<path d="M${r1(60 - w + 3.6)} ${r1(ty + w)}L${r1(60 - w + 3.6)} ${r1(Math.min(SOIL - 5, ty + w + 12))}" ${HI}/>`);
  }
  let spines = '';
  for (let y = ty + 8; y < SOIL - 4; y += 11) spines += `M${r1(60 - w)} ${r1(y)}l-4 -2.4M${r1(60 + w)} ${r1(y + 5.5)}l4 -2.4`;
  if (spines) out.push(`<path d="${spines}" fill="none" stroke="${INK}" stroke-width="${r1(sw * 0.8)}" stroke-linecap="round"/>`);
  const flower = (cx, cy, k) => {
    let petals = '';
    for (const a of [0, 72, 144, 216, 288]) petals += `<ellipse cx="0" cy="-7.6" rx="5.2" ry="6.6" fill="#ff8fb1" transform="rotate(${a})"/>`;
    return `<g transform="translate(${cx} ${cy}) scale(${k})" ${S}>${petals}<circle r="4.4" fill="#ffd166"/></g>`;
  };
  if (top === 2) {
    out.push(flower(60, r1(ty + 1), 1));
    out.push(`<circle cx="${r1(60 - (w + 10))}" cy="${r1(SOIL - h * 0.45 - 20)}" r="3.6" fill="#ff8fb1" ${S}/>`);
  } else if (top === 1) {
    out.push(`<path d="M60 ${r1(ty - 8)}C64.5 ${r1(ty - 6)} 65 ${r1(ty + 1)} 60 ${r1(ty + 2)}C55 ${r1(ty + 1)} 55.5 ${r1(ty - 6)} 60 ${r1(ty - 8)}Z" fill="#ff8fb1" ${S}/>`);
  }
  return out.join('');
}

// ---------- the eggs: a big nest, an egg that rocks and cracks, two eyes peeking, then the chick or the dragon ----------

const EGG = {
  kuiken: { shell: '#fff6e0', shade: '#f3e2bb', spot: '' },
  draak: { shell: '#e4f4dc', shade: '#cce6c0', spot: '#7cc47a' },
};
// the crack: wide soft notches right across the egg
const CRACK = [[33, 54], [40, 47], [46, 55], [53, 46], [60, 55], [67, 46], [74, 55], [81, 47], [87, 54]];
const EGG_PATH = 'M60 16C78 16 88 44 88 62C88 80 76 94 60 94C44 94 32 80 32 62C32 44 42 16 60 16Z';
const zig = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');

function nestBack({ S }) {
  // the nest's inside, dark, then its back rim
  return `<path d="M13 89Q60 70 107 89Q60 106 13 89Z" fill="#8a5432" ${S}/>`
    + `<path d="M14 88Q60 72 106 88L104.6 92.4Q60 79 15.4 92.4Z" fill="#a0643b" ${S}/>`;
}

function nestFront({ S, sw }) {
  // the straw as flat colour: a lighter band across the front and a few short straws
  return `<path d="M12 89Q16 114 60 115Q104 114 108 89Q60 104 12 89Z" fill="#c4875a" ${S}/>`
    + '<path d="M18 100Q60 112 102 100Q100 106 94 109Q60 117 26 109Q20 106 18 100Z" fill="#d9a06c"/>'
    + `<path d="M28 101l7 -2M50 106l8 -1M72 105l8 -2M90 100l6 -2.4" fill="none" stroke="#8a5432" stroke-width="${r1(sw * 0.7)}" stroke-linecap="round"/>`;
}

function eggSpots(spot) {
  return spot ? `<g fill="${spot}"><circle cx="46" cy="28" r="4.6"/><circle cx="71" cy="27" r="3.6"/><circle cx="73" cy="76" r="6"/><circle cx="46" cy="78" r="4.2"/><circle cx="80" cy="56" r="3.2"/></g>` : '';
}

/** The whole egg at step 0..3: it rocks a little more each step, the crack grows, at 3 a little hole with eyes. */
function eggWhole(P, skin, step) {
  const { S, HI, sw } = P;
  const { shell, shade, spot } = EGG[skin];
  const tilt = [0, -6, 7, -8][step];
  let egg = `<path d="${EGG_PATH}" fill="${shell}" ${S}/>`
    + `<path d="M75 25C83 37 87.4 51 87.4 62C87.4 78 78 90 64 93.2C75.6 84 80.4 73 80.4 61C80.4 47 79 35 75 25Z" fill="${shade}"/>`
    + eggSpots(spot)
    + `<path d="M43 37Q46.6 27.6 53 23.6" ${HI}/>`;
  const line = `fill="none" stroke="${INK}" stroke-width="${r1(sw * 0.9)}" stroke-linecap="round" stroke-linejoin="round"`;
  if (step === 1) egg += `<path d="${zig(CRACK.slice(3, 8))}" ${line}/><path d="M67 46L69 39.5" ${line}/>`;
  if (step === 2) egg += `<path d="${zig(CRACK)}" ${line}/><path d="M53 46L50 39.5M67 46L69 39.5M74 55L77 61.5M40 47L37.5 42" ${line}/>`;
  if (step === 3) {
    egg += `<path d="${zig(CRACK)}" ${line}/>`;
    // a piece of the shell gone: a dark little hole with two eyes looking out (and the chick's beak)
    // a piece of the shell gone: the chick or the dragon looks out of the little hole
    egg += `<path d="M44 51L46 55L53 46L60 55L67 46L74 55L76 51L73 37L65 40L59 32.5L51 37.5Z" fill="${skin === 'kuiken' ? '#ffd166' : '#7cc47a'}" ${S}/>`
      + eyes(43.6, 5.6, 2.8);
    if (skin === 'kuiken') egg += `<path d="M56.6 47.6Q60 46.4 63.4 47.6Q62.4 51.6 60 51.8Q57.6 51.6 56.6 47.6Z" fill="#ff8a5b" ${S}/>`;
    else egg += `<circle cx="57.6" cy="49" r="1" fill="${INK}"/><circle cx="62.4" cy="49" r="1" fill="${INK}"/>`;
  }
  return nestBack(P) + `<g transform="rotate(${tilt} 60 92)">${egg}</g>` + nestFront(P);
}

/** The egg's bottom half with its zig-zag edge. */
function shellBottom({ S }, skin) {
  const { shell, shade, spot } = EGG[skin];
  return `<path d="${zig(CRACK)}C88 58 88 60 88 62C88 80 76 94 60 94C44 94 32 80 32 62C32 59 32.4 56.5 33 54Z" fill="${shell}" ${S}/>`
    + `<path d="M81.6 50.5L87 54C87.6 57 87.4 59.6 87.4 62C87.4 78 78 90 64 93.2C75.6 84 80.4 73 80.4 61C80.4 57 81 53.5 81.6 50.5Z" fill="${shade}"/>`
    + (spot ? `<g fill="${spot}"><circle cx="73" cy="76" r="6"/><circle cx="46" cy="78" r="4.2"/><circle cx="80" cy="62" r="3.2"/></g>` : '');
}

/** The egg's top half, as a cap. */
function shellTop({ S }, skin) {
  const { shell, spot } = EGG[skin];
  return `<path d="M33 54C35 36 46 16 60 16C74 16 85 36 87 54${zig([...CRACK].reverse().slice(1)).replace(/^M/, 'L')}Z" fill="${shell}" ${S}/>`
    + (spot ? `<g fill="${spot}"><circle cx="46" cy="28" r="4.6"/><circle cx="71" cy="27" r="3.6"/></g>` : '');
}

const eyes = (y, dx, r = 3.6) => `<circle cx="${60 - dx}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${60 + dx}" cy="${y}" r="${r}" fill="${INK}"/>`
  + `<circle cx="${r1(60 - dx + 1.2)}" cy="${r1(y - 1.2)}" r="${r1(r * 0.36)}" fill="#ffffff"/><circle cx="${r1(60 + dx + 1.2)}" cy="${r1(y - 1.2)}" r="${r1(r * 0.36)}" fill="#ffffff"/>`;
const cheeks = (y, dx) => `<circle cx="${60 - dx}" cy="${y}" r="3.6" fill="#ff8fb1" opacity="0.6"/><circle cx="${60 + dx}" cy="${y}" r="3.6" fill="#ff8fb1" opacity="0.6"/>`;

/** The chick's or the dragon's head and body: a round body with its face, its wings and (the dragon) horns. */
function creature(P, skin, cy) {
  const { S, HI, sw } = P;
  const chick = skin === 'kuiken';
  const body = chick ? '#ffd166' : '#7cc47a';
  const wing = chick ? '#f5b841' : '#a58cf0';
  let out = '';
  // wings first (behind): small round wings, the dragon's a little pointed (never sharp)
  out += `<path d="M38 ${cy + 18}C30 ${cy + 19} 22 ${cy + 13} 21 ${cy + 5}C25 ${cy + 1} 34 ${cy + 4} 39 ${cy + 10}Z" fill="${wing}" ${S}/>`
    + `<path d="M82 ${cy + 18}C90 ${cy + 19} 98 ${cy + 13} 99 ${cy + 5}C95 ${cy + 1} 86 ${cy + 4} 81 ${cy + 10}Z" fill="${wing}" ${S}/>`;
  if (!chick) {
    // a soft round crest of three bumps between the horns
    out += `<circle cx="53" cy="${cy - 24}" r="4.4" fill="#a58cf0" ${S}/><circle cx="60" cy="${cy - 27}" r="4.8" fill="#a58cf0" ${S}/><circle cx="67" cy="${cy - 24}" r="4.4" fill="#a58cf0" ${S}/>`;
    out += `<ellipse cx="49" cy="${cy - 23}" rx="4.4" ry="6.4" fill="#ffd166" ${S} transform="rotate(-20 49 ${cy - 23})"/>`
      + `<ellipse cx="71" cy="${cy - 23}" rx="4.4" ry="6.4" fill="#ffd166" ${S} transform="rotate(20 71 ${cy - 23})"/>`;
  }
  out += `<circle cx="60" cy="${cy}" r="26" fill="${body}" ${S}/>`
    + `<path d="M64 ${cy - 25}C76 ${cy - 22} 84 ${cy - 12} 85.4 ${cy - 2}C82 ${cy - 11} 74 ${cy - 19} 64 ${cy - 25}Z" fill="${chick ? '#f5c24e' : '#63ad66'}"/>`
    + `<path d="M43 ${cy - 11}Q46.6 ${cy - 19} 53 ${cy - 21.6}" ${HI}/>`;
  if (!chick) out += `<g fill="#63ad66"><circle cx="54" cy="${cy - 17}" r="2.2"/><circle cx="61" cy="${cy - 20}" r="1.8"/><circle cx="67" cy="${cy - 16}" r="2"/></g>`;
  out += eyes(cy - 4, 9) + cheeks(cy + 4, 15);
  out += chick
    ? `<path d="M54.6 ${cy + 3}Q60 ${cy + 0.6} 65.4 ${cy + 3}Q64 ${cy + 9.6} 60 ${cy + 10}Q56 ${cy + 9.6} 54.6 ${cy + 3}Z" fill="#ff8a5b" ${S}/>`
    : `<circle cx="57" cy="${cy + 2.6}" r="1.2" fill="${INK}"/><circle cx="63" cy="${cy + 2.6}" r="1.2" fill="${INK}"/>`
      + `<path d="M53 ${cy + 6}Q60 ${cy + 12} 67 ${cy + 6}" fill="none" stroke="${INK}" stroke-width="${r1(sw * 0.9)}" stroke-linecap="round"/>`;
  return out;
}

/** Step 4: the top of the shell lifted on one side, the face looking out under it. */
function eggPeek(P, skin) {
  return nestBack(P)
    + `<g transform="translate(-4 0)">${creature(P, skin, 46)}</g>`
    + shellBottom(P, skin)
    + `<g transform="rotate(42 87 54)">${shellTop(P, skin)}</g>`
    + nestFront(P);
}

/** Step 5: out of the egg, in the bottom half of its shell (the chick wears the top as a little hat). */
function hatched(P, skin) {
  const hat = skin === 'kuiken' ? `<g transform="translate(58 15) rotate(-12) scale(0.5) translate(-60 -40)">${shellTop(P, skin)}</g>` : '';
  return nestBack(P) + creature(P, skin, 40) + hat + shellBottom(P, skin) + nestFront(P);
}

function body(skin, step, sw) {
  const P = pen(sw);
  const k = stepOf(step);
  if (skin === 'cactus') return cactus(P, k);
  if (skin === 'tulp') return tulip(P, k);
  if (skin === 'kuiken' || skin === 'draak') return k >= SETS ? hatched(P, skin) : k === 4 ? eggPeek(P, skin) : eggWhole(P, skin, k);
  return sunflower(P, k);
}

/** The drawing of `skin` at `step` (0 = a seed or a whole egg, SETS = grown): an SVG string, aria-hidden, no ids,
 *  url(#), styles, classes or text. `sw`: the outline's width in the 120-unit frame (3 for the big end-card picture). */
export function growSvg(skin, step, sw = 3) {
  return `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">${body(skin, step, sw)}</svg>`;
}

/** The grown picture (the parents' choices; small, so a thicker line). */
export const grownSvg = (skin, sw = 6) => growSvg(skin, SETS, sw);

/** The grown drawing without its <svg> element, in a 48 x 48 frame with a 2-unit outline (Aankleden puts it beside a
 *  friend). */
export const grownBody = (skin) => `<g transform="scale(0.4)">${body(skin, SETS, 5)}</g>`;

/** A grown flower's head centred on (0, 0) in the 48-unit scale: the sunflower's or the tulip's (Aankleden's hair
 *  clips). */
export const flowerHead = (skin) => `<g transform="scale(0.4)">${skin === 'tulp' ? tulipHead(pen(5), 0, 0) : sunflowerHead(pen(5), 0, 0)}</g>`;
