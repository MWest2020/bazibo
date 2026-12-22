// Gevoelens' drawings, all ours, in code: Disco's three friends (their bodies, colours and legs from
// disco/art.js, so they are the same friends as in Disco and Aankleden) with a face and a pose for
// each feeling, the feelings thermometer, the tier pictures, the how-to picture and the home tile.
// The little story and helper pictures are in pics.js (drawn by agy from our brief). No ids,
// url(#), styles, classes inside the drawing or text (tests/gevoelens.test.js).
import { LOOK, BUILD, bodyShape, dancerParts } from '../disco/art.js';
import { PICS } from './pics.js';
import { isOn } from '../../js/release.js';

const INK = '#28245c';
const TEAR = '#7bdff2';

/** The faces' feelings, `rustig`: calm again (after something that helps), and `oke`: gewoon oké
 *  (gevoelens-ok: a choice where the child picks a face, and the fourth face in the 3-5 rounds). */
export const FACES = Object.freeze(['blij', 'verdrietig', 'boos', 'bang', 'verrast', 'trots', 'rustig', 'oke']);

const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.4}" r="${r * 0.36}" fill="#fff"/>`;
const wide = (x, y, s) => `<circle cx="${x}" cy="${y}" r="${6.5 * s}" fill="#fff" stroke="${INK}" stroke-width="${2.2 * s}"/><circle cx="${x}" cy="${y + 0.5 * s}" r="${3.2 * s}" fill="${INK}"/>`;
const line = (d, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** A face for a feeling centred at (cx, cy), scaled by s (the same measures as Disco's face). */
export function feelingFace(feeling, cx, cy, cheek, s = 1) {
  const L = cx - 11 * s;
  const R = cx + 11 * s;
  const cheeks = (c = cheek, o = 0.7) => `<circle cx="${cx - 19 * s}" cy="${cy + 9 * s}" r="${4.5 * s}" fill="${c}" opacity="${o}"/><circle cx="${cx + 19 * s}" cy="${cy + 9 * s}" r="${4.5 * s}" fill="${c}" opacity="${o}"/>`;
  const w = 3.5 * s;
  const bw = 3 * s;
  switch (feeling) {
    case 'verdrietig':
      return `${eye(L, cy + s, 4.5 * s)}${eye(R, cy + s, 4.5 * s)}
${line(`M${cx - 17 * s} ${cy - 7 * s}L${cx - 7 * s} ${cy - 11 * s}`, bw)}${line(`M${cx + 7 * s} ${cy - 11 * s}L${cx + 17 * s} ${cy - 7 * s}`, bw)}
${cheeks(cheek, 0.45)}${line(`M${cx - 8 * s} ${cy + 17 * s}Q${cx} ${cy + 10 * s} ${cx + 8 * s} ${cy + 17 * s}`, w)}
<path d="M${L - 1 * s} ${cy + 7 * s}q${-3.5 * s} ${5 * s} 0 ${7.5 * s}q${3.5 * s} ${-2.5 * s} 0 ${-7.5 * s}z" fill="${TEAR}" stroke="${INK}" stroke-width="${1.4 * s}" stroke-linejoin="round"/>`;
    case 'boos':
      return `${eye(L, cy + s, 4.5 * s)}${eye(R, cy + s, 4.5 * s)}
${line(`M${cx - 17 * s} ${cy - 10 * s}L${cx - 6 * s} ${cy - 5 * s}`, bw * 1.15)}${line(`M${cx + 6 * s} ${cy - 5 * s}L${cx + 17 * s} ${cy - 10 * s}`, bw * 1.15)}
${cheeks('#e85d56', 0.55)}${line(`M${cx - 8 * s} ${cy + 15 * s}Q${cx} ${cy + 11 * s} ${cx + 8 * s} ${cy + 15 * s}`, w)}`;
    case 'bang':
      return `${wide(L, cy, s)}${wide(R, cy, s)}
${line(`M${cx - 17 * s} ${cy - 10 * s}Q${cx - 12 * s} ${cy - 14 * s} ${cx - 6 * s} ${cy - 12 * s}`, bw)}${line(`M${cx + 6 * s} ${cy - 12 * s}Q${cx + 12 * s} ${cy - 14 * s} ${cx + 17 * s} ${cy - 10 * s}`, bw)}
${cheeks(cheek, 0.35)}${line(`M${cx - 8 * s} ${cy + 14 * s}l${4 * s} ${-2.5 * s}l${4 * s} ${2.5 * s}l${4 * s} ${-2.5 * s}l${4 * s} ${2.5 * s}`, 3 * s)}`;
    case 'verrast':
      return `${wide(L, cy, s)}${wide(R, cy, s)}
${line(`M${cx - 17 * s} ${cy - 11 * s}Q${cx - 11 * s} ${cy - 17 * s} ${cx - 5 * s} ${cy - 11 * s}`, bw)}${line(`M${cx + 5 * s} ${cy - 11 * s}Q${cx + 11 * s} ${cy - 17 * s} ${cx + 17 * s} ${cy - 11 * s}`, bw)}
${cheeks(cheek, 0.6)}<ellipse cx="${cx}" cy="${cy + 14 * s}" rx="${4.5 * s}" ry="${5.5 * s}" fill="${INK}"/>`;
    case 'trots':
      return `${line(`M${L - 5 * s} ${cy + 1 * s}Q${L} ${cy - 5 * s} ${L + 5 * s} ${cy + 1 * s}`, w)}${line(`M${R - 5 * s} ${cy + 1 * s}Q${R} ${cy - 5 * s} ${R + 5 * s} ${cy + 1 * s}`, w)}
${cheeks(cheek, 0.8)}<path d="M${cx - 10 * s} ${cy + 9 * s}Q${cx} ${cy + 21 * s} ${cx + 10 * s} ${cy + 9 * s}Z" fill="${INK}" stroke="${INK}" stroke-width="${2 * s}" stroke-linejoin="round"/>`;
    case 'oke': // gewoon oké: open eyes, soft brows, light cheeks and a small, flat, gentle smile (blij: a big
      // curved smile with round cheeks; the two stand side by side in the 3-5 rounds with gevoelens-ok)
      return `${eye(L, cy + s, 4.5 * s)}${eye(R, cy + s, 4.5 * s)}
${line(`M${cx - 15 * s} ${cy - 8 * s}Q${cx - 11 * s} ${cy - 10 * s} ${cx - 7 * s} ${cy - 8 * s}`, bw * 0.8)}${line(`M${cx + 7 * s} ${cy - 8 * s}Q${cx + 11 * s} ${cy - 10 * s} ${cx + 15 * s} ${cy - 8 * s}`, bw * 0.8)}
${cheeks(cheek, 0.4)}${line(`M${cx - 7 * s} ${cy + 12.5 * s}Q${cx} ${cy + 14.5 * s} ${cx + 7 * s} ${cy + 12.5 * s}`, 3.2 * s)}`;
    case 'rustig':
      return `${eye(L, cy, 4.5 * s)}${eye(R, cy, 4.5 * s)}${cheeks(cheek, 0.55)}${line(`M${cx - 6 * s} ${cy + 11 * s}Q${cx} ${cy + 15 * s} ${cx + 6 * s} ${cy + 11 * s}`, 3.2 * s)}`;
    default: // blij
      return `${eye(L, cy, 5 * s)}${eye(R, cy, 5 * s)}${cheeks()}${line(`M${cx - 9 * s} ${cy + 9 * s}Q${cx} ${cy + 18 * s} ${cx + 9 * s} ${cy + 9 * s}`, w)}`;
  }
}

/** The arms for a feeling, from the shoulders at x 20 and 80: [the arms' svg, in front of the body]. */
function arms(feeling, look, sy) {
  const arm = (side, pts) => {
    const x = side < 0 ? 20 : 80;
    const p = pts.map(([dx, dy]) => [x + side * dx, sy + dy]);
    const d = `M${x} ${sy}` + p.map(([px, py]) => `L${px} ${py}`).join('');
    const [hx, hy] = p[p.length - 1];
    return `<path d="${d}" fill="none" stroke="${look.edge}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${hx}" cy="${hy}" r="6" fill="${look.body}" stroke="${look.edge}" stroke-width="3"/>`;
  };
  const both = (pts) => arm(-1, pts) + arm(1, pts);
  if (feeling === 'blij') return [both([[14, -22]]), false];
  if (feeling === 'verrast') return [both([[13, -16]]), false];
  if (feeling === 'verdrietig') return [both([[5, 26]]), false];
  if (feeling === 'boos') return [both([[12, 22]]), false];
  if (feeling === 'trots') return [both([[14, 12], [3, 26]]), true];
  if (feeling === 'bang') return [both([[12, 14], [-6, 18]]), true];
  if (feeling === 'oke') return [both([[9, 25]]), false]; // hands loose at the sides
  return [both([[13, 20]]), false]; // rustig
}

/** A friend (blokje, bol, punt) showing a feeling (viewBox 0 0 100 140, feet at the bottom). */
export function friendSvg(id, feeling = 'blij', cls = 'gv-friend-svg') {
  const key = BUILD[id] ? id : 'blokje';
  const look = LOOK[key];
  const b = BUILD[key];
  const legs = dancerParts(key).legs;
  const [armSvg, front] = arms(FACES.includes(feeling) ? feeling : 'blij', look, b.shoulderY);
  // trots stands a little taller (chin up), bang a little smaller (shoulders up)
  const lift = feeling === 'trots' ? ' transform="translate(0 -2)"' : feeling === 'bang' ? ' transform="translate(50 96) scale(0.97) translate(-50 -96)"' : '';
  const face = feelingFace(feeling, b.face[0], b.face[1], look.cheek, b.face[2]);
  return `<svg class="${cls}" viewBox="0 0 100 140" aria-hidden="true">${legs}<g${lift}>${front ? '' : armSvg}${bodyShape(key)}${face}${front ? armSvg : ''}</g></svg>`;
}

/** Only the head: the friend's body shape with the face, for small option buttons (viewBox 0 0 100 100). */
export function headSvg(id, feeling = 'blij') {
  const key = BUILD[id] ? id : 'blokje';
  const look = LOOK[key];
  const b = BUILD[key];
  const face = feelingFace(feeling, b.face[0], b.face[1], look.cheek, b.face[2]);
  const y = key === 'punt' ? -8 : -12; // the body's middle in the box
  return `<svg class="gv-head-svg" viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(0 ${y})">${bodyShape(key)}${face}</g></svg>`;
}

/** 'verhalen-kunst-2' (23 Dec 2026, the second look at Mark's visual check of 22 Dec 2026): the butterfly lands on Blokje's
 *  own round hand at the end of its arm, in Blokje's colours ("op de hand van Blokje"); it sat on a person's hand. Off: as before. */
function vlinderOnBlokje() {
  const { body, edge } = LOOK.blokje;
  const hand = PICS.vlinder.indexOf('<path d="M60 72 ');
  const legs = PICS.vlinder.indexOf('<path d="M54 62 ');
  if (hand < 0 || legs < hand) return PICS.vlinder;
  const arm = `<path d="M-6 104L46 84" stroke="${edge}" stroke-width="10" stroke-linecap="round"/><circle cx="56" cy="83" r="11" fill="${body}" stroke="${edge}" stroke-width="3.5"/>`;
  return PICS.vlinder.slice(0, hand) + arm + PICS.vlinder.slice(legs);
}

/** A story or helper picture (pics.js), in its own box. */
export function picSvg(pic, cls = 'gv-pic-svg') {
  const inner = pic === 'vlinder' && isOn('verhalen-kunst-2') ? vlinderOnBlokje() : PICS[pic] || '';
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
}

/** The thermometer's colours, from a little to a lot. */
export const METER_COLOURS = Object.freeze(['#ffd166', '#ffb26b', '#e85d56']);

/**
 * The feelings thermometer filled to `level` (0 to 3) of 3 marks: a tube with a bulb at the bottom.
 * Drawn upright in viewBox 0 0 60 200; the marks at the three steps are where the cards go.
 */
export function meterSvg(level = 0) {
  const top = 18;
  const bottom = 158;
  const step = (bottom - top) / 3;
  const fillTop = bottom - step * Math.max(0, Math.min(3, level));
  const colour = METER_COLOURS[Math.max(0, Math.min(2, level - 1))];
  let marks = '';
  for (let k = 1; k <= 3; k++) {
    const y = bottom - step * k + step / 2;
    marks += `<path d="M44 ${y}H54" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="54" cy="${y}" r="3.5" fill="${k <= level ? METER_COLOURS[k - 1] : '#fff'}" stroke="${INK}" stroke-width="2"/>`;
  }
  return `<svg class="gv-meter-svg" viewBox="0 0 60 200" aria-hidden="true">
<rect x="18" y="${top - 8}" width="24" height="${bottom - top + 20}" rx="12" fill="#fff" stroke="${INK}" stroke-width="3"/>
${level > 0 ? `<rect x="23" y="${fillTop}" width="14" height="${bottom - fillTop + 12}" rx="7" fill="${colour}"/>` : ''}
<circle cx="30" cy="178" r="17" fill="${level > 0 ? colour : '#fff'}" stroke="${INK}" stroke-width="3"/>
<path d="M24 ${top + 4}V${bottom - 6}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.55"/>
${marks}</svg>`;
}

/** The menu's picture for a tier. */
export function tierArt(tier) {
  const g = (id, f, x) => `<g transform="translate(${x} 4) scale(0.62)">${friendSvg(id, f).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  if (tier === 't1') return `<svg class="gv-mini-svg" viewBox="0 0 240 96" aria-hidden="true"><g transform="translate(14 8) scale(0.8)">${PICS.ijsje || ''}</g>${g('bol', 'verdrietig', 108)}<path d="M100 48h-8" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><g transform="translate(176 14) scale(0.68)">${PICS.cadeau || ''}</g></svg>`;
  if (tier === 't2') return `<svg class="gv-mini-svg" viewBox="0 0 240 96" aria-hidden="true">${g('punt', 'bang', 30)}<g transform="translate(98 18) scale(0.6)">${PICS.handjes || ''}</g>${g('punt', 'rustig', 164)}</svg>`;
  return `<svg class="gv-mini-svg" viewBox="0 0 240 96" aria-hidden="true">${g('blokje', 'blij', 30)}${g('blokje', 'verdrietig', 96)}<g transform="translate(176 0) scale(0.48)">${meterSvg(2).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`;
}

/** The how-to picture: a little story and three faces, one glowing. */
export function howSvg() {
  const h = (id, f, x, on) => `${on ? `<circle cx="${x + 30}" cy="98" r="33" fill="#ffd166" opacity="0.55"/>` : ''}<g transform="translate(${x} 68) scale(0.6)">${headSvg(id, f).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  return `<svg class="gv-how-svg" viewBox="0 0 300 140" aria-hidden="true"><g transform="translate(110 0) scale(0.66)">${PICS.ballon || ''}</g>${h('punt', 'blij', 30, false)}${h('punt', 'verdrietig', 120, true)}${h('punt', 'boos', 210, false)}</svg>`;
}

/** The home tile: Blokje happy, Bol surprised and Punt proud, side by side. */
export function tileSvg() {
  const g = (id, f, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${friendSvg(id, f).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  return `<svg class="gv-tile-svg" viewBox="0 0 120 100" aria-hidden="true"><path d="M60 8c8-10 22-4 18 8-3 8-18 16-18 16s-15-8-18-16c-4-12 10-18 18-8z" fill="#ff8fb1" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>${g('bol', 'verrast', 2, 30, 0.46)}${g('punt', 'trots', 74, 30, 0.46)}${g('blokje', 'blij', 34, 34, 0.5)}</svg>`;
}

/** The end card: all three friends happy. */
export function partySvg() {
  const g = (id, f, x) => `<g transform="translate(${x} 0) scale(0.6)">${friendSvg(id, f).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  return `<svg class="gv-party-svg" viewBox="0 0 190 86" aria-hidden="true">${g('bol', 'blij', 0)}${g('blokje', 'trots', 64)}${g('punt', 'blij', 128)}</svg>`;
}

/** The menu's picture for "Teken een gevoel": an empty smiley with a crayon. */
export function smileySvg() {
  return `<svg class="gv-smiley-svg" viewBox="0 0 100 80" aria-hidden="true"><circle cx="40" cy="40" r="32" fill="#ffd23f" stroke="${INK}" stroke-width="3.5"/><path d="M58 70l26-44 8 5-26 44-10 4z" fill="#e5484d" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M84 26l4-7 8 5-4 7z" fill="#f6d0b1" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;
}
