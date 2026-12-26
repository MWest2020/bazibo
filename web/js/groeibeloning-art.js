// Groeiend plantje of diertje's pictures (groeibeloning.js): one drawing per skin, drawn for the step it stands at, so
// every exercise shows a little more (the stem a bit longer and a new leaf, the cactus a bit taller, the crack in the
// egg a bit further). Bazibo's house style, as Mijn tuintje's garden (web/games/tuintje/garden-art.js, whose sunflower
// and tulip these follow): flat fills, the ink outline (#28245c, 2 units), shading as flat colour, a soft white
// highlight, friendly animals with dot eyes. Ours, MIT like the rest of the art. No ids, url(#), <use>, styles, classes
// or text (tests/groeibeloning.test.js).

const INK = '#28245c';
const S = `stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
const HI = 'fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="1.6" stroke-linecap="round"';
const r1 = (v) => Math.round(v * 10) / 10;

/** The share of the way (0 = a seed or a whole egg, 1 = grown). */
const shareOf = (stage, total) => (total > 0 ? Math.max(0, Math.min(1, stage / total)) : 0);

// ---------- the plants: a small pot, a stem that grows, leaves, a bud, the flower ----------

const SOIL = 38; // where the plants come out of the pot

function pot() {
  return `<ellipse cx="24" cy="${SOIL}" rx="7.8" ry="2" fill="#6b4228" ${S}/>`
    + `<path d="M17.2 41.4L18.6 45.4Q18.8 46 19.5 46L28.5 46Q29.2 46 29.4 45.4L30.8 41.4Z" fill="#ff8a5b" ${S}/>`
    + `<rect x="15.4" y="38.1" width="17.2" height="3.6" rx="1.6" fill="#ffa982" ${S}/>`;
}

function seed() {
  return `<ellipse cx="24" cy="${SOIL - 1.5}" rx="2.6" ry="1.9" fill="#c4875a" ${S}/>`;
}

/** The stem from the soil up to `top`, slightly curved. */
function stem(top) {
  const mid = r1((SOIL + top) / 2);
  return `<path d="M22.8 ${SOIL + 0.3}Q22.4 ${mid} 23 ${r1(top)}L25 ${r1(top)}Q25.6 ${mid} 25.2 ${SOIL + 0.3}Z" fill="#4f9a55" ${S}/>`;
}

/** A round leaf from the stem at (x, y), to the left (-1) or the right (1), at `size` (0..1): the sunflower's. */
function leaf(x, y, side, size) {
  const k = 0.45 + 0.55 * size;
  const p = (dx, dy) => `${r1(x + side * dx * k)} ${r1(y - dy * k)}`;
  return `<path d="M${r1(x)} ${r1(y)}C${p(7.7, 2)} ${p(10.7, 9.5)} ${p(6.2, 12.5)}C${p(2.2, 13.5)} ${r1(x)} ${r1(y - 6.5 * k)} ${r1(x)} ${r1(y)}Z" fill="#7cc47a" ${S}/>`;
}

/** A long narrow leaf from the soil, standing up beside the stem, `h` high: the tulip's (as Mijn tuintje's tulip). */
function blade(side, h) {
  const x = 24 + side * 0.6;
  const y = SOIL - 0.2;
  const k = Math.min(1, h / 14); // a short young leaf stands up as straight as a long one
  const p = (dx, dy) => `${r1(x + side * dx * k)} ${r1(y - dy)}`;
  return `<path d="M${r1(x)} ${r1(y)}C${p(6.5, h * 0.25)} ${p(8, h * 0.68)} ${p(6, h)}C${p(3, h * 0.78)} ${p(1.5, h * 0.4)} ${r1(x)} ${r1(y)}Z" fill="#7cc47a" ${S}/>`;
}

/** Two round first leaves at the top of a young sprout. */
function sprout(top) {
  return `<path d="M24 ${r1(top + 0.6)}C21.5 ${r1(top - 0.4)} 18.4 ${r1(top - 1)} 17.6 ${r1(top - 3.6)}C20.6 ${r1(top - 5)} 23.4 ${r1(top - 3)} 24 ${r1(top + 0.6)}Z" fill="#7cc47a" ${S}/>`
    + `<path d="M24 ${r1(top + 0.6)}C26.5 ${r1(top - 0.4)} 29.6 ${r1(top - 1)} 30.4 ${r1(top - 3.6)}C27.4 ${r1(top - 5)} 24.6 ${r1(top - 3)} 24 ${r1(top + 0.6)}Z" fill="#7cc47a" ${S}/>`;
}

/** A closed bud at the top: green at first, its tip in the flower's colour as it gets bigger (`size` 0..1). */
function bud(top, colour, size) {
  const h = 3.6 + 4.4 * size;
  const w = 2.4 + 2.2 * size;
  const y = top + 0.5;
  const tip = `<path d="M24 ${r1(y - h)}C${r1(24 + w)} ${r1(y - h * 0.7)} ${r1(24 + w)} ${r1(y - 0.6)} 24 ${r1(y)}C${r1(24 - w)} ${r1(y - 0.6)} ${r1(24 - w)} ${r1(y - h * 0.7)} 24 ${r1(y - h)}Z" fill="${colour}" ${S}/>`;
  const cup = h * (0.62 - 0.3 * size); // the green cup opens down as the colour shows
  return tip + `<path d="M${r1(24 - w)} ${r1(y - cup)}Q24 ${r1(y - cup * 0.45)} ${r1(24 + w)} ${r1(y - cup)}L${r1(24 + w * 0.55)} ${r1(y)}L${r1(24 - w * 0.55)} ${r1(y)}Z" fill="#4f9a55" ${S}/>`;
}

function sunflowerHead(cx, cy) {
  let petals = '';
  for (const [a, f] of [[45, '#f5b841'], [135, '#f5b841'], [225, '#f5b841'], [315, '#f5b841'], [0, '#ffd166'], [90, '#ffd166'], [180, '#ffd166'], [270, '#ffd166']]) {
    petals += `<ellipse cx="0" cy="-8.4" rx="3.5" ry="4.5" fill="${f}" transform="rotate(${a})"/>`;
  }
  return `<g transform="translate(${cx} ${cy})" ${S}>${petals}<circle r="6.2" fill="#6b4228"/>`
    + '<circle cx="-2.2" cy="-2" r="1" fill="#c4875a" stroke="none"/><circle cx="2.2" cy="-2" r="1" fill="#c4875a" stroke="none"/><circle r="1" fill="#c4875a" stroke="none"/><circle cx="-2.2" cy="2.1" r="1" fill="#c4875a" stroke="none"/><circle cx="2.2" cy="2.1" r="1" fill="#c4875a" stroke="none"/></g>';
}

function tulipHead(cx, cy) {
  // Mijn tuintje's tulip head, a little bigger: two petals behind, the cup in front
  return `<g transform="translate(${cx} ${cy}) scale(1.25)" ${S}>`
    + '<path d="M-4 -5Q0 -13 4 -5L3 2L-3 2Z" fill="#cf4742"/>'
    + '<path d="M-7.5 -7C-8.2 1 -4.8 5 0 5C4.8 5 8.2 1 7.5 -7C5 -9 3 -5.5 0 -10C-3 -5.5 -5 -9 -7.5 -7Z" fill="#e85d56"/>'
    + '<path d="M-4.8 -4.5C-5.2 -1 -4 1.5 -2.2 2.2" fill="none" stroke="#ffffff" stroke-opacity="0.6"/></g>';
}

function sunflower(p) {
  const out = [pot()];
  if (p <= 0) return out.concat(seed()).join('');
  const top = SOIL - (2.5 + p * (SOIL - 17 - 2.5));
  out.push(stem(top));
  // round leaves come one by one as the stem grows, low on the stem first, and grow to their size
  const len = SOIL - top;
  for (const [from, along, side] of [[0.15, 0.3, -1], [0.35, 0.52, 1], [0.58, 0.72, -1]]) {
    if (p >= from) out.push(leaf(side < 0 ? 23 : 25, r1(SOIL - len * along), side, Math.min(1, (p - from) / 0.3)));
  }
  if (p >= 1) out.push(sunflowerHead(24, 14));
  else if (p >= 0.6) out.push(bud(top, '#ffd166', (p - 0.6) / 0.4));
  else out.push(sprout(top));
  return out.join('');
}

function tulip(p) {
  const out = [pot()];
  if (p <= 0) return out.concat(seed()).join('');
  // the tulip: two long narrow leaves from the soil, a straight stem, a red bud, then the flower
  const top = SOIL - (2 + p * (SOIL - 22 - 2));
  const len = SOIL - top;
  out.push(blade(-1, Math.max(4, len * (p < 0.3 ? 1.1 : 0.78))));
  if (p >= 0.25) out.push(blade(1, len * 0.62));
  if (p >= 0.18) out.push(stem(top));
  if (p >= 1) out.push(tulipHead(24, 16.6));
  else if (p >= 0.45) out.push(bud(top, '#e85d56', (p - 0.45) / 0.55));
  return out.join('');
}

function cactus(p) {
  const out = [pot()];
  if (p <= 0) return out.concat(seed()).join('');
  // a round green body that gets taller, an arm on each side in turn, a pink flower on top at the end
  const h = 4 + p * 21;
  const top = SOIL - h;
  const w = 4.4 + p * 1.4;
  // an arm: a green tube with the ink edge (a wide ink line under a narrower green one), out and then up
  const arm = (side, size, along) => {
    const x0 = 24 + side * (w - 1);
    const y0 = SOIL - h * along;
    const x1 = 24 + side * (w + 2.2 + 1.6 * size);
    const y1 = y0 - (2 + 5.5 * size);
    const d = `M${r1(x0)} ${r1(y0)}L${r1(x1)} ${r1(y0)}L${r1(x1)} ${r1(y1)}`;
    return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<path d="${d}" fill="none" stroke="#7cc47a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  if (p >= 0.4) out.push(arm(-1, Math.min(1, (p - 0.4) / 0.3), 0.45));
  if (p >= 0.62) out.push(arm(1, Math.min(1, (p - 0.62) / 0.3), 0.6));
  out.push(`<path d="M${r1(24 - w)} ${SOIL + 0.3}L${r1(24 - w)} ${r1(top + w)}A${r1(w)} ${r1(w)} 0 0 1 ${r1(24 + w)} ${r1(top + w)}L${r1(24 + w)} ${SOIL + 0.3}Z" fill="#7cc47a" ${S}/>`);
  // shading as flat colour: a darker band down the right, a light line down the left; a few bold spines
  if (h > 6) {
    out.push(`<path d="M${r1(24 + w * 0.25)} ${r1(top + w * 0.5)}Q${r1(24 + w * 0.8)} ${r1(top + w * 0.9)} ${r1(24 + w - 1)} ${r1(top + w + 1)}L${r1(24 + w - 1)} ${SOIL - 0.8}L${r1(24 + w * 0.25)} ${SOIL - 0.8}Z" fill="#63ad66" stroke="none"/>`);
    out.push(`<path d="M${r1(24 - w + 1.9)} ${r1(top + w)}L${r1(24 - w + 1.9)} ${r1(Math.min(SOIL - 3, top + w + 5))}" ${HI}/>`);
  }
  let spines = '';
  for (let y = top + 5; y < SOIL - 3; y += 6.5) spines += `M${r1(24 - w)} ${r1(y)}l-1.6 -1M${r1(24 + w)} ${r1(y + 3)}l1.6 -1`;
  if (spines) out.push(`<path d="${spines}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`);
  if (p >= 1) {
    let petals = '';
    for (const a of [0, 72, 144, 216, 288]) petals += `<ellipse cx="0" cy="-3.4" rx="2.4" ry="3" fill="#ff8fb1" transform="rotate(${a})"/>`;
    out.push(`<g transform="translate(24 ${r1(top + 0.6)})" ${S}>${petals}<circle r="2" fill="#ffd166"/></g>`);
  } else if (p >= 0.75) {
    out.push(`<circle cx="24" cy="${r1(top + 0.4)}" r="${r1(1.4 + (p - 0.75) * 6)}" fill="#ff8fb1" ${S}/>`);
  }
  return out.join('');
}

// ---------- the eggs: a nest, an egg that cracks a bit more each step, then the chick or the dragon ----------

const EGG = {
  kuiken: { shell: '#fff6e0', spot: '' },
  draak: { shell: '#e4f4dc', spot: '#7cc47a' },
};
// the crack: a few wide, soft notches across the egg, drawn as far as the share of the way
const CRACK = [[14.2, 24.2], [18.6, 20.6], [22.6, 24.6], [26.8, 20.6], [30.6, 24.4], [33.8, 22.4]];

function crackPath(p) {
  const seg = CRACK.slice(1).map((pt, i) => Math.hypot(pt[0] - CRACK[i][0], pt[1] - CRACK[i][1]));
  let left = seg.reduce((a, b) => a + b, 0) * p;
  let d = `M${CRACK[0][0]} ${CRACK[0][1]}`;
  for (let i = 0; i < seg.length && left > 0; i++) {
    const f = Math.min(1, left / seg[i]);
    const [x0, y0] = CRACK[i];
    const [x1, y1] = CRACK[i + 1];
    d += `L${r1(x0 + (x1 - x0) * f)} ${r1(y0 + (y1 - y0) * f)}`;
    left -= seg[i];
  }
  return d;
}

function nestBack() {
  return `<path d="M7 34.5Q24 29 41 34.5L40 37Q24 33 8 37Z" fill="#a0643b" ${S}/>`;
}

function nestFront() {
  // the straw as flat colour: a lighter band across the front
  return `<path d="M6.5 35Q8 45.5 24 45.8Q40 45.5 41.5 35Q24 40.5 6.5 35Z" fill="#c4875a" ${S}/>`
    + '<path d="M9 39.6Q24 44.2 39 39.6Q38 42 35.6 43Q24 46.2 12.4 43Q10 42 9 39.6Z" fill="#d9a06c" stroke="none"/>';
}

function eggWhole(skin, p, stage) {
  const { shell, spot } = EGG[skin];
  // a little tilt that changes with each step: it rocks a bit more as it gets closer (never at the start)
  const tilt = p > 0 ? (stage % 2 ? 1 : -1) * r1(2 + 4 * p) : 0;
  let egg = `<path d="M24 9.5C31 9.5 35 20 35 27C35 33.6 30.2 37.4 24 37.4C17.8 37.4 13 33.6 13 27C13 20 17 9.5 24 9.5Z" fill="${shell}" ${S}/>`;
  if (spot) egg += `<circle cx="19.5" cy="17.5" r="2.4" fill="${spot}" stroke="none"/><circle cx="29" cy="16" r="1.8" fill="${spot}" stroke="none"/><circle cx="28.5" cy="30" r="2.6" fill="${spot}" stroke="none"/><circle cx="18.6" cy="30.6" r="1.7" fill="${spot}" stroke="none"/>`;
  egg += `<path d="M18 15.5Q19.6 12.6 22 11.8" ${HI}/>`;
  if (p > 0) egg += `<path d="${crackPath(Math.min(1, p / 0.85))}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  // nearly there: a tip pokes through the crack (the chick's round beak, the dragon's round little horn)
  if (p >= 0.75) {
    egg += skin === 'kuiken'
      ? `<path d="M22.4 23.4Q24.4 19.2 26.4 23.4Z" fill="#ff8a5b" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`
      : `<path d="M22.6 23.6Q24.6 18.8 26.6 23.6Z" fill="#ffd166" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
  }
  return nestBack() + `<g transform="rotate(${tilt} 24 36)">${egg}</g>` + nestFront();
}

function shellBottom(skin) {
  const { shell, spot } = EGG[skin];
  return `<path d="M13.4 28.4L18.4 25.2L23.4 28.6L28.6 25.2L34.6 28.4C34.4 34 30 37.6 24 37.6C18 37.6 13.6 34 13.4 28.4Z" fill="${shell}" ${S}/>`
    + (spot ? `<circle cx="28.5" cy="32" r="2.4" fill="${spot}" stroke="none"/><circle cx="18.5" cy="32.8" r="1.6" fill="${spot}" stroke="none"/>` : '');
}

/** The top of the shell, sitting on the head like a little hat. */
function shellCap(skin, cx, cy) {
  const { shell } = EGG[skin];
  return `<path d="M${cx - 6.4} ${cy + 2}C${cx - 6} ${cy - 4} ${cx - 3} ${cy - 5.6} ${cx} ${cy - 5.6}C${cx + 3} ${cy - 5.6} ${cx + 6} ${cy - 4} ${cx + 6.4} ${cy + 2}L${cx + 3.2} ${cy - 0.4}L${cx} ${cy + 1.8}L${cx - 3.2} ${cy - 0.4}Z" fill="${shell}" ${S} transform="rotate(-12 ${cx} ${cy + 2})"/>`;
}

const eyes = (y, dx = 3.8) => `<circle cx="${24 - dx}" cy="${y}" r="1.9" fill="${INK}"/><circle cx="${24 + dx}" cy="${y}" r="1.9" fill="${INK}"/><circle cx="${r1(24 - dx + 0.6)}" cy="${r1(y - 0.6)}" r="0.65" fill="#ffffff"/><circle cx="${r1(24 + dx + 0.6)}" cy="${r1(y - 0.6)}" r="0.65" fill="#ffffff"/>`;
const cheeks = (y) => `<circle cx="17.8" cy="${y}" r="1.7" fill="#ff8fb1" opacity="0.6"/><circle cx="30.2" cy="${y}" r="1.7" fill="#ff8fb1" opacity="0.6"/>`;

function chick() {
  return nestBack()
    // the chick, round and yellow, its little wings up, in the bottom half of its shell
    + `<path d="M14.4 24.5C11.6 23 10.4 20 11.4 18.4C13.4 19 15 20.8 15.6 22.6Z" fill="#f5b841" ${S}/>`
    + `<path d="M33.6 24.5C36.4 23 37.6 20 36.6 18.4C34.6 19 33 20.8 32.4 22.6Z" fill="#f5b841" ${S}/>`
    + `<circle cx="24" cy="21.5" r="10.4" fill="#ffd166" ${S}/>`
    + `<path d="M17.4 17Q19 13.8 22 13" ${HI}/>`
    + eyes(19.8) + cheeks(23.4)
    + `<path d="M21.8 23Q24 22 26.2 23Q25.6 26.2 24 26.4Q22.4 26.2 21.8 23Z" fill="#ff8a5b" ${S}/>`
    + shellCap('kuiken', 24, 11.6)
    + shellBottom('kuiken') + nestFront();
}

function dragon() {
  return nestBack()
    // the dragon: round and green, two soft round horns, small round wings, a smile (no teeth, no claws, no spikes)
    + `<path d="M14.4 22.4C10.4 22 8 18.6 9 15.4C11.4 15.6 13.6 17.4 14.8 19.6Z" fill="#a58cf0" ${S}/>`
    + `<path d="M33.6 22.4C37.6 22 40 18.6 39 15.4C36.6 15.6 34.4 17.4 33.2 19.6Z" fill="#a58cf0" ${S}/>`
    + `<ellipse cx="19.4" cy="11.8" rx="1.9" ry="2.6" fill="#ffd166" ${S} transform="rotate(-18 19.4 11.8)"/>`
    + `<ellipse cx="28.6" cy="11.8" rx="1.9" ry="2.6" fill="#ffd166" ${S} transform="rotate(18 28.6 11.8)"/>`
    + `<circle cx="24" cy="21.6" r="10.4" fill="#7cc47a" ${S}/>`
    + `<path d="M17.4 17Q19 13.8 22 13" ${HI}/>`
    + eyes(19.6) + cheeks(23.2)
    + `<path d="M21.2 23.8Q24 26.2 26.8 23.8" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`
    + shellBottom('draak') + nestFront();
}

/** The drawing of `skin` at `stage` of `total` (an SVG string; aria-hidden, no ids, url(#), styles, classes or text). */
export function growSvg(skin, stage, total) {
  const p = shareOf(stage, total);
  let body;
  if (skin === 'cactus') body = cactus(p);
  else if (skin === 'tulp') body = tulip(p);
  else if (skin === 'kuiken' || skin === 'draak') body = p >= 1 ? (skin === 'kuiken' ? chick() : dragon()) : eggWhole(skin, p, stage);
  else body = sunflower(p);
  return `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${body}</svg>`;
}

/** The grown picture (the parents' choices, the end card). */
export const grownSvg = (skin) => growSvg(skin, 1, 1);

/** The grown drawing without its <svg> element, in its 48 x 48 frame (Aankleden puts it beside a friend). */
export const grownBody = (skin) => grownSvg(skin).replace(/^<svg[^>]*>|<\/svg>$/g, '');

/** A grown flower's head centred on (0, 0): the sunflower's or the tulip's (Aankleden's hair clips). */
export const flowerHead = (skin) => (skin === 'tulp' ? tulipHead(0, 0) : sunflowerHead(0, 0));
