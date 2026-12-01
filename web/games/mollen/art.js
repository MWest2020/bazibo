// Mollentuin's drawings, all in code and all our own: the lawn (a tuft of grass per square), the
// lifted soil with its count (dots for the youngest, an ink number from 6, a little sprout for "no
// mole here"), the sleeping mole and the one that peeks out yawning, the sign that says "a mole
// sleeps here" (a wooden board with a moon), the tools, the age pictures and the home tile. Never a
// bomb, a flag or a bang, and the numbers all in one ink. Presentation attributes only.
// A square is drawn in a 100 x 100 box.

const INK = '#28245c';
const GRASS = ['#8fcf6a', '#84c662'];
const BLADE = '#5fa548';
const SOIL = '#f1e2c4';
const SOIL_EDGE = '#dcc49a';
export const MOLE = Object.freeze({ fur: '#6b5446', dark: '#4a3a30', nose: '#f29bb0', paw: '#f6c7b4', belly: '#8d7262' });
const WOOD = '#c48a52';
const WOOD_DARK = '#8a5a30';

/** Closed grass, a little different per square so the lawn does not look like a grid. */
export function grassSvg(i = 0) {
  const k = (i * 7 + 3) % 5;
  const tuft = (x, y, s) => `<path d="M${x} ${y}q${-4 * s} ${-10 * s} ${-2 * s} ${-18 * s}M${x} ${y}q${1 * s} ${-12 * s} ${4 * s} ${-20 * s}M${x} ${y}q${5 * s} ${-8 * s} ${10 * s} ${-13 * s}" fill="none" stroke="${BLADE}" stroke-width="4" stroke-linecap="round"/>`;
  return `<rect x="3" y="3" width="94" height="94" rx="18" fill="${GRASS[i % 2]}"/><path d="M14 82h72" stroke="#76b556" stroke-width="5" stroke-linecap="round" opacity="0.6"/>${tuft(28 + k * 6, 70, 1)}${tuft(64 - k * 3, 48 + k * 3, 0.8)}`;
}

/** Lifted soil: empty with a sprout (no mole next to it), dots (the youngest) or a number. */
export function soilSvg(n, pips) {
  let s = `<rect x="3" y="3" width="94" height="94" rx="18" fill="${SOIL}" stroke="${SOIL_EDGE}" stroke-width="3"/>`;
  if (n === 0) return `${s}<path d="M50 70v-14" stroke="${BLADE}" stroke-width="4" stroke-linecap="round"/><path d="M50 58c-10-2-14-10-12-16 8 0 12 6 12 16zM50 56c8-2 12-8 11-14-7 0-11 5-11 14z" fill="#8fcf6a" stroke="${BLADE}" stroke-width="2.5"/>`;
  if (pips) return s + pipsSvg(n);
  return `${s}<text x="50" y="68" text-anchor="middle" font-size="54" font-weight="900" fill="${INK}" class="ml-num">${n}</text>`;
}

const PIPS = { 1: [[50, 50]], 2: [[32, 32], [68, 68]], 3: [[30, 30], [50, 50], [70, 70]], 4: [[32, 32], [68, 32], [32, 68], [68, 68]], 5: [[30, 30], [70, 30], [50, 50], [30, 70], [70, 70]], 6: [[32, 26], [68, 26], [32, 50], [68, 50], [32, 74], [68, 74]], 7: [[30, 24], [70, 24], [30, 50], [50, 50], [70, 50], [30, 76], [70, 76]], 8: [[30, 24], [50, 24], [70, 24], [30, 50], [70, 50], [30, 76], [50, 76], [70, 76]] };
export function pipsSvg(n) {
  return (PIPS[n] || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${INK}"/>`).join('');
}

/** A mole: asleep (curled up, a "z"), or peeking out of its hole and yawning. */
export function moleSvg(mood = 'asleep') {
  const c = MOLE;
  if (mood === 'peek') {
    return `<ellipse cx="50" cy="84" rx="38" ry="12" fill="#8a6a48"/>
      <path d="M22 84c0-30 12-50 28-50s28 20 28 50z" fill="${c.fur}" stroke="${c.dark}" stroke-width="3"/>
      <path d="M38 60c0-8 24-8 24 0" fill="none" stroke="${c.dark}" stroke-width="3" stroke-linecap="round"/>
      <path d="M34 52q5 4 10 0M56 52q5 4 10 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="50" cy="70" rx="7" ry="9" fill="#5a2f35"/>
      <circle cx="50" cy="61" r="6" fill="${c.nose}" stroke="${c.dark}" stroke-width="2"/>
      <path d="M20 80c0-8 10-10 14-4M80 80c0-8-10-10-14-4" fill="${c.paw}" stroke="${c.dark}" stroke-width="2.5"/>`;
  }
  return `<ellipse cx="50" cy="66" rx="36" ry="24" fill="${c.fur}" stroke="${c.dark}" stroke-width="3"/>
    <ellipse cx="54" cy="72" rx="20" ry="10" fill="${c.belly}" opacity="0.6"/>
    <path d="M24 60q5 4 10 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="17" cy="66" r="6" fill="${c.nose}" stroke="${c.dark}" stroke-width="2"/>
    <path d="M30 86c-4 2-8 2-10 0M70 86c4 2 8 2 10 0" stroke="${c.dark}" stroke-width="3" stroke-linecap="round"/>
    <text x="70" y="38" font-size="22" font-weight="900" fill="${INK}" opacity="0.6">z</text><text x="82" y="24" font-size="15" font-weight="900" fill="${INK}" opacity="0.45">z</text>`;
}

/** The sign: "a mole sleeps here", a little wooden board with a moon. */
export function signSvg() {
  return `<path d="M50 52v38" stroke="${WOOD_DARK}" stroke-width="8" stroke-linecap="round"/>
    <rect x="20" y="14" width="60" height="42" rx="10" fill="${WOOD}" stroke="${WOOD_DARK}" stroke-width="4"/>
    <path d="M56 22a14 14 0 1 0 8 24 11 11 0 0 1-8-24z" fill="#fff4c9" stroke="${WOOD_DARK}" stroke-width="2.5" stroke-linejoin="round"/>`;
}

/** One square of the lawn as SVG (a button's picture). */
export function squareSvg({ i, open, count, pips, sign, mole }) {
  let s;
  if (mole === 'peek') s = `<rect x="3" y="3" width="94" height="94" rx="18" fill="${SOIL}" stroke="${SOIL_EDGE}" stroke-width="3"/>${moleSvg('peek')}`;
  else if (mole === 'asleep') s = `<rect x="3" y="3" width="94" height="94" rx="18" fill="${SOIL}" stroke="${SOIL_EDGE}" stroke-width="3"/>${moleSvg('asleep')}`;
  else if (open) s = soilSvg(count, pips);
  else s = grassSvg(i) + (sign ? `<g transform="translate(14 8) scale(0.72)">${signSvg()}</g>` : '');
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;
}

/** The tools: the little spade (lift the grass) and the sign. */
export function spadeSvg() {
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4v22" stroke="${WOOD_DARK}" stroke-width="5" stroke-linecap="round"/><path d="M16 4h16" stroke="${WOOD_DARK}" stroke-width="5" stroke-linecap="round"/><path d="M13 26h22v6c0 7-5 12-11 12s-11-5-11-12z" fill="#9aa7b8" stroke="#5b6274" stroke-width="3" stroke-linejoin="round"/></svg>`;
}
export function toolSignSvg() {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${signSvg()}</svg>`;
}

/** A little garden per age for the menu. */
export function ageArt(age) {
  const n = { a3: 3, a6: 4, a8: 5 }[age];
  const cells = [];
  const counts = { a3: [0, 0, 1, 0, 1, '', 1, 1, 'g'], a6: [0, 1, 'g', 'g', 0, 1, 2, 'g', 1, 1, 'z', 'g', 'm', 'g', 'g', 'g'], a8: [0, 0, 1, 'g', 'g', 0, 1, 2, 'g', 'g', 1, 'z', 'g', 'g', 'g', 1, 'g', 'g', 'm', 'g', 'g', 'g', 'g', 'g', 'g'] }[age];
  for (let k = 0; k < n * n; k++) {
    const v = counts[k];
    const x = (k % n) * 100;
    const y = Math.floor(k / n) * 100;
    let s;
    if (v === 'g' || v === '' || v === undefined) s = grassSvg(k);
    else if (v === 'z') s = grassSvg(k) + `<g transform="translate(14 8) scale(0.72)">${signSvg()}</g>`;
    else if (v === 'm') s = `<rect x="3" y="3" width="94" height="94" rx="18" fill="${SOIL}"/>${moleSvg('asleep')}`;
    else s = soilSvg(v, age === 'a3');
    cells.push(`<g transform="translate(${x} ${y})">${s}</g>`);
  }
  if (age === 'a3') cells[5] = `<g transform="translate(200 100)"><rect x="3" y="3" width="94" height="94" rx="18" fill="${SOIL}"/>${moleSvg('peek')}</g>`;
  return `<svg class="ml-age-svg" viewBox="0 0 ${n * 100} ${n * 100}" aria-hidden="true">${cells.join('')}</svg>`;
}

/** The home tile: a bit of lawn, a lifted square with a sprout and dots, a mole peeking out. */
export function tileSvg() {
  const at = (x, y, s) => `<g transform="translate(${x} ${y})">${s}</g>`;
  const body = [
    at(0, 0, soilSvg(0, true)),
    at(100, 0, soilSvg(1, true)),
    at(200, 0, grassSvg(2)),
    at(0, 100, soilSvg(1, true)),
    at(100, 100, soilSvg(2, true)),
    at(200, 100, grassSvg(5) + `<g transform="translate(14 8) scale(0.72)">${signSvg()}</g>`),
    at(0, 200, grassSvg(6)),
    at(100, 200, `<rect x="3" y="3" width="94" height="94" rx="18" fill="${SOIL}"/>${moleSvg('peek')}`),
    at(200, 200, grassSvg(8)),
  ].join('');
  return `<svg class="ml-tile-svg" viewBox="0 0 300 300" aria-hidden="true">${body}</svg>`;
}

/** The how-to picture: a tap lifts the grass, the dots count the moles next to it, a sign marks one. */
export function howSvg() {
  const at = (x, y, s) => `<g transform="translate(${x} ${y}) scale(0.62)">${s}</g>`;
  return `<svg class="ml-how-svg" viewBox="0 0 250 72" aria-hidden="true">
    ${at(0, 6, grassSvg(1))}<path d="M70 38h18M82 31l7 7-7 7" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>${at(94, 6, soilSvg(1, true))}
    ${at(156, 6, `<rect x="3" y="3" width="94" height="94" rx="18" fill="${SOIL}"/>${moleSvg('asleep')}`)}${at(190, 6, grassSvg(2) + `<g transform="translate(14 8) scale(0.72)">${signSvg()}</g>`)}
  </svg>`;
}
