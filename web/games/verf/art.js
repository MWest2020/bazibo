// Verf mengen (Mixing Paint): every drawing is ours, made in code (SVG strings): the pots, the
// palette with its mix and swirl, the drops, the patterns, the colour wheel, the pictures of the
// goal cards (the frog, leaf, orange and carrot are Kleurenkermis's, `thingSvg`; the grapes and
// the violet are drawn here in the same way), the tile and the how-to pictures. No ids, no url(#),
// no style attributes and no text in any drawing (tested).
//
// Patterns (for children who cannot tell some colours apart; on in the menu): every primary has its
// own mark, red dots, yellow stripes one way (/), blue stripes the other way (\), and a mix shows the
// marks of the pigments in it, bold for a strong one and thin for a weak one, as its name says
// (the marks of its step on the wheel): orange is dots and /, green a cross-hatch, red-orange bold
// dots and thin /, brown all three. White adds nothing, black is the dark itself. So the pattern
// tells what is in a colour, the name says what it is called.
import { mix, wheelColour, wheelRyb, luminance, WHEEL, hueOf, MUTED_AT } from './mix.js';
import { thingSvg as kermisThing } from '../kermis/art.js';
import { isOn } from '../../js/release.js';

const INK = '#2b2422';
const OUT = '#3b2f2f';
const r1 = (v) => Math.round(v * 10) / 10;

/** The ink a pattern or line is drawn in on this colour. */
export const inkOn = (hex) => (luminance(hex) > 0.179 ? INK : '#ffffff');

/** The marks for a hue (`ryb`, strongest 1): [kind, weight] with kind dots, slash or back. */
export function patternMarks(ryb) {
  if (!ryb) return [];
  // the marks follow the name (the step of the wheel), so a pattern and a name never disagree;
  // brown carries all three bold, a greyish colour its step's marks and the third pigment thin
  const hue = hueOf(ryb);
  const muted = hue !== 'bruin' && Math.min(...ryb) >= MUTED_AT;
  const v = hue === 'bruin' ? [1, 1, 1] : wheelRyb(WHEEL.indexOf(hue)).map((x) => (muted && !x ? 0.5 : x));
  const out = [];
  ['dots', 'slash', 'back'].forEach((kind, i) => {
    if (v[i] >= 0.75) out.push([kind, 'bold']);
    else if (v[i] >= 0.25) out.push([kind, 'thin']);
  });
  return out;
}

/** The pattern inside a circle: chords at 45 degrees, dots on a grid. */
export function patternSvg(cx, cy, r, ryb, colour) {
  const marks = patternMarks(ryb);
  if (!marks.length) return '';
  const ink = inkOn(colour);
  const step = Math.max(6, r / 3.2);
  let s = `<g class="vm-pattern" fill="none" stroke="${ink}" stroke-opacity="0.85" stroke-linecap="round">`;
  for (const [kind, weight] of marks) {
    const w = r1((weight === 'bold' ? 0.15 : 0.07) * step + 0.6);
    if (kind === 'dots') {
      const dr = r1((weight === 'bold' ? 0.25 : 0.15) * step);
      let dots = '';
      for (let y = -r; y <= r; y += step) {
        for (let x = -r + ((Math.round((y + r) / step) % 2) * step) / 2; x <= r; x += step) {
          if (Math.hypot(x, y) <= r - dr - 1.5) dots += `<circle cx="${r1(cx + x)}" cy="${r1(cy + y)}" r="${dr}"/>`;
        }
      }
      s += `<g fill="${ink}" fill-opacity="0.85" stroke="none">${dots}</g>`;
      continue;
    }
    // a line through the circle at 45 degrees (slash: up to the right), every `step` along its normal
    const u = kind === 'slash' ? [Math.SQRT1_2, -Math.SQRT1_2] : [Math.SQRT1_2, Math.SQRT1_2];
    const n = [-u[1], u[0]];
    let d = '';
    for (let o = -r + step / 2 + (kind === 'slash' ? 0 : step / 4); o < r; o += step) {
      const h = Math.sqrt(Math.max(0, (r - 1.5) ** 2 - o * o));
      if (h < 2) continue;
      const px = cx + n[0] * o;
      const py = cy + n[1] * o;
      d += `M${r1(px - u[0] * h)} ${r1(py - u[1] * h)}L${r1(px + u[0] * h)} ${r1(py + u[1] * h)}`;
    }
    s += `<path d="${d}" stroke-width="${w}"/>`;
  }
  return `${s}</g>`;
}

/** A round blob of paint: the colour, its pattern (when patterns are on) and an outline. */
export function blobSvg(cx, cy, r, drops, { patterns = false, cls = 'vm-blob' } = {}) {
  const m = mix(drops);
  return `<g class="${cls}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${m.colour}" stroke="${OUT}" stroke-width="2.4"/>${patterns ? patternSvg(cx, cy, r, m.ryb, m.colour) : ''}<ellipse cx="${r1(cx - r * 0.38)}" cy="${r1(cy - r * 0.4)}" rx="${r1(r * 0.22)}" ry="${r1(r * 0.13)}" transform="rotate(-35 ${r1(cx - r * 0.38)} ${r1(cy - r * 0.4)})" fill="#ffffff" fill-opacity="0.45"/></g>`;
}

/** A swatch of a colour for a button or a card (48 x 48). */
export function swatchSvg(drops, { patterns = false, cls = 'vm-swatch' } = {}) {
  return `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">${blobSvg(24, 24, 20, drops, { patterns })}</svg>`;
}

/** A pot of paint (64 x 72): a jar with the paint showing on top, and a drip. */
export function potSvg(pot, { patterns = false } = {}) {
  const drops = { [pot]: 1 };
  const c = mix(drops).colour;
  return `<svg class="vm-pot-svg" viewBox="0 0 64 72" aria-hidden="true">
    <path d="M10 22h44l-3 40c-.3 4-3 7-7 7H20c-4 0-6.7-3-7-7z" fill="#fbf7ef" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M12.5 34h39l-1.9 27c-.2 3-2.4 5-5.2 5H19.6c-2.8 0-5-2-5.2-5z" fill="${c}"/>
    ${patterns ? patternSvg(32, 49, 15, mix(drops).ryb, c) : ''}
    <path d="M12.5 34h39" stroke="${OUT}" stroke-width="2" stroke-opacity="0.35"/>
    <rect x="7" y="14" width="50" height="10" rx="4" fill="#efe6d6" stroke="${OUT}" stroke-width="2.4"/>
    <path d="M16 14c0-6 5-9 16-9s16 3 16 9" fill="${c}" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M42 14c0 5 3 7 3 10s-2 4-3 4-3-1-3-4 3-5 3-10z" fill="${c}" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`;
}

/** A drop of paint (falling onto the palette, or one counted in a recipe line). */
export function dropSvg(pot, { patterns = false, cls = 'vm-drop-svg' } = {}) {
  const m = mix({ [pot]: 1 });
  return `<svg class="${cls}" viewBox="0 0 32 40" aria-hidden="true"><path d="M16 3C12 12 5 18 5 26a11 11 0 0 0 22 0c0-8-7-14-11-23z" fill="${m.colour}" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/>${patterns ? patternSvg(16, 26, 9, m.ryb, m.colour) : ''}<ellipse cx="11.5" cy="24" rx="2.4" ry="3.6" fill="#ffffff" fill-opacity="0.5"/></svg>`;
}

// ---------- the palette ----------

/**
 * The palette (300 x 200): a wooden painter's palette with its thumb hole. 3-5: up to two dollops
 * (`dollops`: pot ids) on the left and right; once mixed (`mixed`), the colour in the middle. 6-10:
 * the mix in the middle. The swirl (two arms in the last two colours) turns once when a colour
 * changes (CSS; still with reduced motion).
 */
export function paletteSvg({ drops = {}, dollops = [], mixed = false, swirl = null, patterns = false, empty = false } = {}) {
  let s = `<path d="M150 14c78 0 136 32 136 82 0 40-36 58-70 50-16-4-26 6-24 20 3 18-12 22-42 22C70 188 14 150 14 98 14 48 72 14 150 14z" fill="#e7cfa4" stroke="${OUT}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M150 24c70 0 124 28 124 72" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="232" cy="132" rx="15" ry="11" fill="#f6f1e7" stroke="${OUT}" stroke-width="2.6"/>`;
  if (dollops.length) {
    const spots = [[92, 92], [182, 70]];
    dollops.forEach((pot, i) => {
      if (mixed) return;
      s += blobSvg(spots[i][0], spots[i][1], 34, { [pot]: 1 }, { patterns, cls: `vm-dollop vm-dollop-${i}` });
    });
    if (mixed) s += mixSvg(138, 92, 52, drops, { patterns, swirl });
    else if (dollops.length < 2) s += `<circle cx="${spots[1][0]}" cy="${spots[1][1]}" r="30" fill="none" stroke="${OUT}" stroke-opacity="0.45" stroke-width="2.4" stroke-dasharray="7 7"/>`;
  } else if (!empty) {
    s += mixSvg(138, 92, 58, drops, { patterns, swirl });
  } else {
    s += `<circle cx="138" cy="92" r="54" fill="#f6f1e7" stroke="${OUT}" stroke-opacity="0.45" stroke-width="2.4" stroke-dasharray="8 8"/>`;
  }
  return `<svg class="vm-palette-svg" viewBox="0 0 300 200" aria-hidden="true">${s}</svg>`;
}

/** The mix in the middle of the palette, with the swirl of the last two colours over it. */
function mixSvg(cx, cy, r, drops, { patterns, swirl }) {
  const m = mix(drops);
  if (!m.total) return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f6f1e7" stroke="${OUT}" stroke-opacity="0.45" stroke-width="2.4" stroke-dasharray="8 8"/>`;
  let s = `<g class="vm-mix">${blobSvg(cx, cy, r, drops, { patterns, cls: 'vm-mix-blob' })}`;
  if (swirl) {
    const [a, b] = swirl;
    const arm = (rot, col) => `<path d="M${cx} ${cy}c${r * 0.2} ${-r * 0.5} ${r * 0.85} ${-r * 0.35} ${r * 0.8} ${r * 0.2}" transform="rotate(${rot} ${cx} ${cy})" fill="none" stroke="${col}" stroke-width="${r1(r * 0.2)}" stroke-linecap="round"/>`;
    s += `<g class="vm-swirl">${arm(0, a)}${arm(120, b)}${arm(240, a)}</g>`;
  }
  return `${s}</g>`;
}

// ---------- the colour wheel ----------

/**
 * The painter's colour wheel (200 x 200): 12 parts from red at the top, clockwise. `mark`: a step
 * to ring (the target, or where the studio's mix sits); `gap`: a step left empty (dashed).
 */
export function wheelSvg({ mark = null, gap = null, patterns = false, cls = 'vm-wheel-svg' } = {}) {
  let s = '';
  const R = 92;
  const r0 = 46;
  const at = (a, rad) => [r1(100 + rad * Math.sin(a)), r1(100 - rad * Math.cos(a))];
  for (let i = 0; i < 12; i++) {
    const a0 = ((i - 0.5) * Math.PI) / 6;
    const a1 = ((i + 0.5) * Math.PI) / 6;
    const [x0, y0] = at(a0, R);
    const [x1, y1] = at(a1, R);
    const [x2, y2] = at(a1, r0);
    const [x3, y3] = at(a0, r0);
    const d = `M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 0 ${x3} ${y3}z`;
    if (i === gap) {
      s += `<path d="${d}" fill="#f6f1e7" stroke="${OUT}" stroke-width="2.4" stroke-dasharray="6 5" class="vm-wheel-gap"/>`;
      continue;
    }
    const c = wheelColour(i);
    s += `<path d="${d}" fill="${c}" stroke="#fbf7ef" stroke-width="2"/>`;
    if (patterns) {
      const [px, py] = at((i * Math.PI) / 6, (R + r0) / 2);
      s += patternSvg(px, py, 15, wheelRyb(i), c);
    }
  }
  if (mark !== null && mark !== gap) {
    const a0 = ((mark - 0.5) * Math.PI) / 6;
    const a1 = ((mark + 0.5) * Math.PI) / 6;
    const [x0, y0] = at(a0, R + 5);
    const [x1, y1] = at(a1, R + 5);
    const [x2, y2] = at(a1, r0 - 5);
    const [x3, y3] = at(a0, r0 - 5);
    s += `<path class="vm-wheel-mark" d="M${x0} ${y0}A${R + 5} ${R + 5} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0 - 5} ${r0 - 5} 0 0 0 ${x3} ${y3}z" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  }
  s += `<circle cx="100" cy="100" r="${r0 - 8}" fill="#fbf7ef" stroke="${OUT}" stroke-opacity="0.25" stroke-width="2"/>`;
  return `<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true">${s}</svg>`;
}
export const WHEEL_STEPS = WHEEL.length;

// ---------- the pictures of the goal cards (3-5) ----------

const LEAF = '#3f8f3a';
const STALK = '#6b4a2b';
const line = (w = 2.4) => `stroke="${OUT}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const OWN_ART = {
  druiven: (B) => `
    <path d="M32 6v9" stroke="${STALK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M33 9c5-5 12-5 16-2-4 5-10 6-16 2z" fill="${LEAF}" ${line(2)}/>
    <g ${B} ${line(2)}>
      <circle cx="22" cy="21" r="7"/><circle cx="34" cy="20" r="7"/><circle cx="45" cy="22" r="7"/>
      <circle cx="27" cy="32" r="7"/><circle cx="39" cy="32" r="7"/>
      <circle cx="21" cy="42" r="6.5"/><circle cx="33" cy="43" r="7"/><circle cx="44" cy="42" r="6.5"/>
      <circle cx="27" cy="52" r="6.5"/><circle cx="38" cy="52" r="6.5"/>
      ${isOn('kunst-polish') ? '<circle cx="32" cy="58" r="4.5"/>' : '<circle cx="32" cy="60" r="5"/>'}
    </g>
    <g fill="#ffffff" fill-opacity="0.45"><circle cx="20" cy="19" r="1.8"/><circle cx="32" cy="18" r="1.8"/><circle cx="25" cy="30" r="1.8"/><circle cx="31" cy="41" r="1.8"/></g>`,
  viooltje: (B) => `
    <path d="M32 40v20" stroke="${LEAF}" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M32 54c-6-6-14-6-18-3 4 5 12 6 18 3zM32 50c6-6 14-6 18-3-4 5-12 6-18 3z" fill="${LEAF}" ${line(2)}/>
    <g ${B} ${line(2.2)}>
      <ellipse cx="24" cy="18" rx="8" ry="10" transform="rotate(-20 24 18)"/>
      <ellipse cx="40" cy="18" rx="8" ry="10" transform="rotate(20 40 18)"/>
      <ellipse cx="19" cy="32" rx="9" ry="7" transform="rotate(-10 19 32)"/>
      <ellipse cx="45" cy="32" rx="9" ry="7" transform="rotate(10 45 32)"/>
      <ellipse cx="32" cy="38" rx="9" ry="8"/>
    </g>
    <circle cx="32" cy="29" r="4.2" fill="#f8d22a" ${line(1.8)}/>
    <path d="M28 38l4 4 4-4" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2" stroke-linecap="round"/>`,
};
export const OWN_THINGS = Object.freeze(Object.keys(OWN_ART));

/** A picture of a goal card (64 x 64) in `ink`, or without ink in --kk-ink from its box (it colours in after a match). */
export function thingSvg(id, ink = null) {
  if (!OWN_ART[id]) return kermisThing(id, ink, 'vm-thing');
  const B = ink ? `fill="${ink}"` : 'class="kk-body"';
  return `<svg class="kk-thing vm-thing" viewBox="0 0 64 64" aria-hidden="true">${OWN_ART[id](B)}</svg>`;
}

// ---------- the tile, the menu and the how-to cards ----------

export function tileSvg() {
  const blob = (x, y, r, pot) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${mix({ [pot]: 1 }).colour}" stroke="${OUT}" stroke-width="2.2"/>`;
  return `<svg class="vm-tile-svg" viewBox="0 0 120 100" aria-hidden="true">
    <path d="M60 10c32 0 54 14 54 36 0 17-14 24-28 21-6-1-10 3-9 9 1 8-5 10-17 10C28 86 6 70 6 47 6 25 28 10 60 10z" fill="#e7cfa4" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/>
    <ellipse cx="92" cy="61" rx="7" ry="5" fill="#f6f1e7" stroke="${OUT}" stroke-width="2.2"/>
    ${blob(28, 40, 10, 'rood')}${blob(52, 28, 10, 'geel')}${blob(78, 32, 10, 'blauw')}
    <circle cx="44" cy="62" r="13" fill="${mix({ geel: 1, blauw: 1 }).colour}" stroke="${OUT}" stroke-width="2.2"/>
    <path d="M38 58c4-4 10-4 12 1" fill="none" stroke="${mix({ geel: 1 }).colour}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M44 70c-4 0-7-3-7-6" fill="none" stroke="${mix({ blauw: 1 }).colour}" stroke-width="3.2" stroke-linecap="round"/>
  </svg>`;
}

/** The menu picture of a tier. */
export function tierArt(tier) {
  const c = (drops) => mix(drops).colour;
  const b = (x, drops) => `<circle cx="${x}" cy="30" r="20" fill="${c(drops)}" stroke="${OUT}" stroke-width="2.4"/>`;
  const sign = (x, d) => `<path d="${d}" transform="translate(${x} 30)" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
  const plus = 'M-7 0h14M0 -7v14';
  const eq = 'M-7 -4h14M-7 4h14';
  if (tier === 't1') return `<svg class="vm-mini-svg" viewBox="0 0 260 60" aria-hidden="true">${b(40, { rood: 1 })}${sign(80, plus)}${b(120, { geel: 1 })}${sign(160, eq)}${b(205, { rood: 1, geel: 1 })}</svg>`;
  if (tier === 't2') {
    const drop = (x, pot) => `<path d="M${x} 12c-4 9-11 15-11 23a11 11 0 0 0 22 0c0-8-7-14-11-23z" fill="${c({ [pot]: 1 })}" stroke="${OUT}" stroke-width="2.2"/>`;
    return `<svg class="vm-mini-svg" viewBox="0 0 260 60" aria-hidden="true">${drop(24, 'geel')}${drop(54, 'geel')}${sign(84, plus)}${drop(112, 'rood')}${sign(146, eq)}${b(192, { geel: 2, rood: 1 })}<circle cx="236" cy="30" r="12" fill="${c({ geel: 2, rood: 1, wit: 2 })}" stroke="${OUT}" stroke-width="2.2"/></svg>`;
  }
  return `<svg class="vm-mini-svg" viewBox="0 0 260 60" aria-hidden="true">${b(40, { rood: 1 })}${sign(80, plus)}${b(120, { geel: 1, blauw: 1 })}${sign(160, eq)}${b(205, { rood: 1, groen: 1 })}</svg>`;
}

/** The studio's menu picture: a brush over three blobs. */
export function studioArt() {
  const c = (drops) => mix(drops).colour;
  return `<svg class="vm-studio-art" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="18" cy="40" r="10" fill="${c({ rood: 1, wit: 1 })}" stroke="${OUT}" stroke-width="2"/>
    <circle cx="34" cy="48" r="10" fill="${c({ blauw: 2, geel: 1 })}" stroke="${OUT}" stroke-width="2"/>
    <circle cx="48" cy="34" r="10" fill="${c({ geel: 2, rood: 1 })}" stroke="${OUT}" stroke-width="2"/>
    <path d="M14 10l24 22" stroke="#8a6a4a" stroke-width="5" stroke-linecap="round"/>
    <path d="M36 30l6 6c-1 4-5 6-9 5 0-4 1-8 3-11z" fill="${c({ rood: 1, blauw: 1 })}" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
  </svg>`;
}

/** The patterns option's picture: three blobs with their marks. */
export function patternsArt() {
  return `<svg class="vm-studio-art" viewBox="0 0 64 64" aria-hidden="true">${blobSvg(18, 22, 13, { rood: 1 }, { patterns: true })}${blobSvg(46, 22, 13, { geel: 1 }, { patterns: true })}${blobSvg(32, 46, 13, { blauw: 1 }, { patterns: true })}</svg>`;
}

/** The how-to picture of a tier. */
export function howSvg(tier) {
  if (tier === 't1') return `<svg class="vm-how-svg" viewBox="0 0 300 130" aria-hidden="true"><g transform="translate(20 6)">${potSmall('rood', 0)}${potSmall('geel', 70)}</g><path d="M150 60h30" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M172 50l10 10-10 10" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${blobSvg(240, 62, 40, { rood: 1, geel: 1 })}</svg>`;
  if (tier === 't2') return `<svg class="vm-how-svg" viewBox="0 0 300 130" aria-hidden="true">${blobSvg(64, 64, 42, { geel: 2, rood: 1 })}<g transform="translate(130 46)">${[0, 1, 2, 3, 4].map((k) => `<rect x="${k * 30}" y="0" width="24" height="36" rx="6" fill="${k < 4 ? '#7c3f99' : 'none'}" stroke="${INK}" stroke-width="2.6"/>`).join('')}</g></svg>`;
  return `<svg class="vm-how-svg" viewBox="0 0 300 130" aria-hidden="true"><g transform="translate(85 0) scale(0.65)">${wheelSvg({ mark: 1 }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`;
}
function potSmall(pot, x) {
  return `<g transform="translate(${x} 0) scale(1.4)">${potSvg(pot).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
}


