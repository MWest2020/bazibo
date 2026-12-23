// Verhalen (Stories): every picture, drawn in code in the house style (flat colours, a dark ink
// outline, dot eyes with a light and pink cheeks, as Kleurplaten's pictures and Gevoelens' friends).
// A page's scene is data (scenes.js): a background and a list of things placed on it, each one of
// the characters and props below. Characters are reused across pages, so a story keeps its look.
//
// The house rules for drawings in code: no ids, url(#), <use>, style attributes or text; every word
// a child reads is in the page's text, never in a picture. The people are plain and friendly, with
// nothing that makes fun of where a story comes from; no national flags (the end page marks the
// place with a pin on Kaartpuzzel's world map, Natural Earth, public domain).
import continents from '../kaart/packs/continents.js';
import nl from '../kaart/packs/nl.js';
import { SCENES, KUNST_SCENES, KUNST2_SCENES } from './scenes.js';
import { isOn } from '../../js/release.js';
import { mapPin, nlPin, storyById } from './stories.js';
import { LL_THINGS, LL_BACKGROUNDS } from './art-ll.js';
import { ES_THINGS, ES_BACKGROUNDS, bookSvg } from './art-esopet.js';

import { INK, S, S2, CHEEK, SKIN, n1, place, eye, shut, smile, laugh, oh, cheek, blob, tube, star4, note } from './draw.js';

/** 'verhalen-kunst' (Mark's visual check of 22 Dec 2026): the redrawn pages and the heron's wings. */
const KUNST = () => isOn('verhalen-kunst');
/** 'verhalen-kunst-2' (the doubtful ones of that check, fixed on a second look, 23 Dec 2026): more pages drawn again and
 *  the small flying bird's wing at its shoulders. */
const KUNST2 = () => isOn('verhalen-kunst-2');

// ---------- the animals ----------

/** Haas (the hare), facing right. Poses: stand, proud, run, sleep, wake, laugh, walk. */
function hare(pose = 'stand') {
  const fur = '#d9b78f';
  const dark = '#c49a6c';
  if (pose === 'sleep') {
    return `<ellipse cx="-4" cy="-15" rx="36" ry="16" fill="${fur}" ${S}/><ellipse cx="2" cy="-10" rx="20" ry="7" fill="#f6e7d3"/>
      <circle cx="-38" cy="-20" r="8" fill="#fff" ${S}/>
      <ellipse cx="2" cy="-37" rx="26" ry="7" transform="rotate(-10 2 -37)" fill="${fur}" ${S}/><ellipse cx="4" cy="-37" rx="18" ry="3" transform="rotate(-10 4 -37)" fill="${CHEEK}"/>
      <circle cx="30" cy="-22" r="17" fill="${fur}" ${S}/>${shut(29, -25)}${shut(39, -25, 3)}<circle cx="45" cy="-17" r="3" fill="#e8708a"/>${smile(38, -13, 3.5)}${cheek(34, -15, 3.6)}`;
  }
  const run = pose === 'run';
  const ears = run
    ? `<ellipse cx="-6" cy="-82" rx="7" ry="23" transform="rotate(-48 -6 -82)" fill="${fur}" ${S}/><ellipse cx="-6" cy="-82" rx="3.4" ry="16" transform="rotate(-48 -6 -82)" fill="${CHEEK}"/>
       <ellipse cx="2" cy="-90" rx="7" ry="23" transform="rotate(-30 2 -90)" fill="${fur}" ${S}/><ellipse cx="2" cy="-90" rx="3.4" ry="16" transform="rotate(-30 2 -90)" fill="${CHEEK}"/>`
    : `<ellipse cx="6" cy="-94" rx="7" ry="24" transform="rotate(-12 6 -94)" fill="${fur}" ${S}/><ellipse cx="6" cy="-93" rx="3.4" ry="17" transform="rotate(-12 6 -93)" fill="${CHEEK}"/>
       <ellipse cx="22" cy="-92" rx="7" ry="24" transform="rotate(14 22 -92)" fill="${fur}" ${S}/><ellipse cx="22" cy="-91" rx="3.4" ry="17" transform="rotate(14 22 -91)" fill="${CHEEK}"/>`;
  const feet = run
    ? `<ellipse cx="-30" cy="-12" rx="17" ry="6.5" transform="rotate(-25 -30 -12)" fill="${dark}" ${S}/><ellipse cx="28" cy="-8" rx="13" ry="6" transform="rotate(20 28 -8)" fill="${dark}" ${S}/>`
    : `<ellipse cx="-4" cy="-5" rx="18" ry="6.5" fill="${dark}" ${S}/><ellipse cx="14" cy="-4" rx="11" ry="5" fill="${dark}" ${S}/>`;
  const arms =
    pose === 'proud' || pose === 'wake'
      ? `<ellipse cx="-14" cy="-58" rx="6" ry="15" transform="rotate(-30 -14 -58)" fill="${fur}" ${S}/><ellipse cx="30" cy="-56" rx="6" ry="15" transform="rotate(35 30 -56)" fill="${fur}" ${S}/>`
      : run
        ? `<ellipse cx="22" cy="-36" rx="6" ry="13" transform="rotate(-60 22 -36)" fill="${fur}" ${S}/>`
        : `<ellipse cx="16" cy="-30" rx="6" ry="12" transform="rotate(-20 16 -30)" fill="${fur}" ${S}/>`;
  const face =
    pose === 'wake'
      ? `${eye(19, -68, 4.2)}${eye(29, -68, 3.6)}${oh(26, -56, 3.4)}`
      : pose === 'laugh' || pose === 'proud'
        ? `${shut(19, -68)}${shut(29, -68, 3)}${laugh(25, -58, 5)}`
        : `${eye(20, -68)}${eye(29, -68, 3)}${smile(25, -57, 4)}`;
  const body = run ? `<g transform="rotate(14 0 -30)">` : '<g>';
  return `${feet}${body}<circle cx="-21" cy="-30" r="9" fill="#fff" ${S}/><ellipse cx="0" cy="-32" rx="22" ry="27" fill="${fur}" ${S}/><ellipse cx="7" cy="-28" rx="12" ry="17" fill="#f6e7d3"/>
    ${ears}<circle cx="16" cy="-64" r="18" fill="${fur}" ${S}/>${face}<circle cx="33" cy="-62" r="3" fill="#e8708a"/>${cheek(25, -61, 3.6)}${arms}</g>`;
}

/** Schildpad (the tortoise), facing right. Poses: walk, happy. */
function tortoise(pose = 'walk') {
  const skin = '#8fd06c';
  const face = pose === 'happy' ? `${shut(51, -27, 3.2)}${laugh(50, -18, 4.5)}` : `${eye(52, -27)}${smile(50, -18, 4)}`;
  return `<rect x="-34" y="-16" width="14" height="17" rx="6" fill="${skin}" ${S}/><rect x="-12" y="-16" width="14" height="17" rx="6" fill="${skin}" ${S}/>
    <rect x="8" y="-16" width="14" height="17" rx="6" fill="${skin}" ${S}/><rect x="26" y="-16" width="14" height="17" rx="6" fill="${skin}" ${S}/>
    <path d="M-42 -16l-12 4 11 4z" fill="${skin}" ${S}/>
    <path d="M36 -16q6 -10 12 -10" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M36 -16q6 -10 12 -10" fill="none" stroke="${skin}" stroke-width="7" stroke-linecap="round"/>
    <circle cx="48" cy="-24" r="13" fill="${skin}" ${S}/>${face}${cheek(55, -20, 3.4)}
    <path d="M-44 -12C-44 -52 40 -52 40 -12Z" fill="#5fb85a" ${S}/>
    <path d="M-12 -40h18l8 13 -8 13h-18l-8 -13z" fill="#8fd06c" ${S2}/><path d="M-20 -27h-17M14 -27h18M-12 -40l-9 4M6 -40l9 4" fill="none" ${S2}/>
    <rect x="-48" y="-16" width="92" height="9" rx="4.5" fill="#f4c95d" ${S}/>`;
}

/** A little round bird (Vogel), facing right. `colour`: its body; `sing`: notes from its beak. */
function bird(colour = '#4f8fe0', pose = 'stand') {
  const belly = '#ffe08a';
  const fly = pose === 'fly';
  // flying: the wing is raised from the shoulders, on top of the body behind the head ('verhalen-kunst-2'; it grew from the tail)
  const wing = fly
    ? KUNST2()
      ? `<path d="M5 -26q-3 -24 -19 -34q-6 20 5 36z" fill="${colour}" ${S}/>`
      : `<path d="M-4 -18q-10 -22 -24 -20q6 14 18 24z" fill="${colour}" ${S}/>`
    : `<ellipse cx="-4" cy="-14" rx="9" ry="6" transform="rotate(-20 -4 -14)" fill="${colour}" ${S}/>`;
  return `${fly ? '' : `<path d="M-3 -2v4M3 -2v4" ${S2}/>`}<path d="M-12 -16l-12 -4 3 10z" fill="${colour}" ${S}/>
    <circle cx="0" cy="-16" r="14" fill="${colour}" ${S}/><ellipse cx="4" cy="-11" rx="8" ry="7" fill="${belly}"/>${wing}
    <path d="M12 -20l10 3 -10 4z" fill="#f59a2e" ${S2}/>${pose === 'happy' ? shut(6, -21, 3) : eye(6, -21, 3)}${cheek(8, -14, 2.8)}
    ${pose === 'sing' ? `${note(30, -26, 0.8)}${note(42, -42, 0.7)}` : ''}`;
}

/** A frog that watches (Schildpad 3 and 8). */
function frog(pose = 'sit') {
  const c = '#8fd68b';
  const arms = pose === 'cheer' ? `<ellipse cx="-20" cy="-30" rx="5" ry="11" transform="rotate(-30 -20 -30)" fill="${c}" ${S}/><ellipse cx="20" cy="-30" rx="5" ry="11" transform="rotate(30 20 -30)" fill="${c}" ${S}/>` : '';
  return `${arms}<ellipse cx="0" cy="-14" rx="21" ry="14" fill="${c}" ${S}/><circle cx="-10" cy="-27" r="8" fill="${c}" ${S}/><circle cx="10" cy="-27" r="8" fill="${c}" ${S}/>
    <ellipse cx="0" cy="-10" rx="12" ry="7" fill="#d8f0b8"/>${eye(-10, -28, 3.2)}${eye(10, -28, 3.2)}${pose === 'cheer' ? laugh(0, -16, 5) : smile(0, -16, 5)}${cheek(-13, -15, 3)}${cheek(13, -15, 3)}`;
}

/** A mouse, upright, facing us. Poses: stand, wave, dance, pound (with a mallet), gnaw, hold (a box), wonder;
 *  hide: only its ears and the top of its head with its eyes peep up over (0, 0), behind something (Rijstbal, deel 2). */
function mouse(pose = 'stand', fur = '#b8b3cc') {
  if (pose === 'hide') {
    return `<path d="M-14 0a14 14 0 0 1 28 0z" fill="${fur}" ${S}/><circle cx="-12" cy="-13" r="8" fill="${fur}" ${S}/><circle cx="-12" cy="-13" r="4.4" fill="${CHEEK}"/><circle cx="12" cy="-13" r="8" fill="${fur}" ${S}/><circle cx="12" cy="-13" r="4.4" fill="${CHEEK}"/>
      <path d="M-14 0a14 14 0 0 1 28 0z" fill="${fur}"/>${eye(-5, -4, 2.6)}${eye(5, -4, 2.6)}`;
  }
  const light = '#e9e6f2';
  const arm = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="4.2" ry="9" transform="rotate(${r} ${x} ${y})" fill="${fur}" ${S2}/>`;
  const arms =
    pose === 'wave'
      ? `${arm(-13, -22, 30)}${arm(15, -36, -150)}`
      : pose === 'pound'
        ? `${arm(-13, -22, 30)}${arm(15, -36, -150)}`
        : pose === 'dance' || pose === 'hold'
          ? `${arm(-15, -36, 150)}${arm(15, -36, -150)}`
          : pose === 'gnaw'
            ? `${arm(-8, -26, -40)}${arm(8, -26, 40)}`
            : pose === 'wonder'
              ? `${arm(-12, -30, 70)}${arm(12, -30, -70)}`
              : `${arm(-13, -22, 30)}${arm(13, -22, -30)}`;
  const face =
    pose === 'wonder'
      ? `${eye(-5, -42, 3)}${eye(5, -42, 3)}${oh(0, -32, 2.4)}`
      : pose === 'dance' || pose === 'pound' || pose === 'gnaw'
        ? `${shut(-5, -42, 2.8)}${shut(5, -42, 2.8)}${smile(0, -32, 3.4)}`
        : `${eye(-5, -42, 2.8)}${eye(5, -42, 2.8)}${smile(0, -32, 3.4)}`;
  // the mallet (kine) in its raised paw: the handle runs from the paw up and out, the head at its top end
  const mallet = pose === 'pound' ? `<path d="M17 -40L32 -84" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M17 -40L32 -84" stroke="#8a5a3b" stroke-width="3.4" stroke-linecap="round"/><rect x="18" y="-96" width="30" height="13" rx="5" transform="rotate(19 33 -90)" fill="#b07a4f" ${S2}/>` : '';
  return `<path d="M10 -8q24 2 22 -18q-1 -10 8 -12" fill="none" stroke="#e7a3b5" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="-7" cy="-2" rx="6.5" ry="3.6" fill="#f2b8c6" ${S2}/><ellipse cx="7" cy="-2" rx="6.5" ry="3.6" fill="#f2b8c6" ${S2}/>
    <ellipse cx="0" cy="-18" rx="14" ry="17" fill="${fur}" ${S}/><ellipse cx="0" cy="-15" rx="8" ry="10" fill="${light}"/>
    ${mallet}${arms}
    <circle cx="-12" cy="-51" r="9" fill="${fur}" ${S}/><circle cx="-12" cy="-51" r="5" fill="${CHEEK}"/><circle cx="12" cy="-51" r="9" fill="${fur}" ${S}/><circle cx="12" cy="-51" r="5" fill="${CHEEK}"/>
    <circle cx="0" cy="-39" r="14" fill="${fur}" ${S}/>${face}<circle cx="0" cy="-36" r="2.6" fill="#e86f8b"/>
    <path d="M-4 -35h-12M-4 -33l-11 3M4 -35h12M4 -33l11 3" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>${cheek(-8, -34, 2.6)}${cheek(8, -34, 2.6)}`;
}

/** Anansi (or little Ntikuma: `small`), a friendly spider facing us. `pot`: 'front', 'back' or 'cracked' (on his back, open). Poses: stand, wave, climb, oops, laugh. */
function spider(pose = 'stand', { pot: carry = '', small = false } = {}) {
  const body = small ? '#b9875a' : '#8a5a3b';
  const leg = small ? '#8a5a3b' : '#5e3a22';
  const L = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${leg}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  const up = pose === 'climb' || pose === 'wave';
  const legs = [
    up ? 'M-16 -40q-16 -20 -24 -40' : 'M-16 -38q-22 -18 -34 -6',
    up ? 'M-18 -32q-24 -8 -34 -26' : 'M-19 -30q-24 -4 -32 12',
    'M-18 -22q-18 6 -24 22',
    'M-12 -14q-8 8 -10 14',
    pose === 'wave' ? 'M16 -40q14 -22 30 -34' : up ? 'M16 -40q16 -20 24 -40' : 'M16 -38q22 -18 34 -6',
    up ? 'M18 -32q24 -8 34 -26' : 'M19 -30q24 -4 32 12',
    'M18 -22q18 6 24 22',
    'M12 -14q8 8 10 14',
  ]
    .map(L)
    .join('');
  const face =
    pose === 'oops'
      ? `${shut(-8, -36, 4)}${shut(8, -36, 4)}<path d="M-5 -24q5 -3 10 0" fill="none" ${S2}/>`
      : pose === 'laugh'
        ? `${shut(-8, -36, 4)}${shut(8, -36, 4)}${laugh(0, -26, 6)}`
        : `<circle cx="-8" cy="-35" r="7" fill="#fff" ${S2}/><circle cx="8" cy="-35" r="7" fill="#fff" ${S2}/>${eye(-7, -34, 3.4)}${eye(9, -34, 3.4)}${smile(0, -24, 5)}`;
  const jar = carry === 'back' ? place(pot(), 16, -40, 0.7, false, 14) : carry === 'cracked' ? place(potOpen(), 16, -40, 0.7, false, 14) : '';
  const front = carry === 'front' ? place(pot(), 0, 10, 0.62) : '';
  return `${jar}${legs}<circle cx="0" cy="-30" r="22" fill="${body}" ${S}/><ellipse cx="0" cy="-20" rx="12" ry="8" fill="${small ? '#d6aa7d' : '#a8744d'}"/>${face}${cheek(-14, -26, 3.6)}${cheek(14, -26, 3.6)}${front}`;
}

/** The clay pot full of clever ideas; `open`: sparkles come out of it. */
function pot(open = false) {
  return `<path d="M-14 -44h28v6q14 8 14 22q0 16 -28 16q-28 0 -28 -16q0 -14 14 -22z" fill="#d98b4f" ${S}/>
    <rect x="-17" y="-48" width="34" height="8" rx="4" fill="#c4743c" ${S}/>
    <path d="M-23 -20h46" stroke="#f4c95d" stroke-width="5"/><circle cx="-12" cy="-12" r="2.4" fill="#f4c95d"/><circle cx="0" cy="-10" r="2.4" fill="#f4c95d"/><circle cx="12" cy="-12" r="2.4" fill="#f4c95d"/>
    ${open ? `${star4(-10, -60, 7)}${star4(10, -70, 9)}${star4(0, -86, 6, '#fff3b0')}` : `${star4(0, -54, 5)}`}`;
}

/** A cracked open pot (Anansi 8): two halves apart, the ideas flying out. */
function potOpen() {
  return `${place(pot(), 0, 0, 1, false, -8)}<path d="M-12 -40l6 10 -6 8 8 8 -4 12" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="16" y="-70" width="30" height="8" rx="4" transform="rotate(30 31 -66)" fill="#c4743c" ${S}/>
    ${star4(-14, -62, 8)}${star4(6, -76, 10)}${star4(-30, -86, 7, '#fff3b0')}${star4(24, -96, 8)}${star4(-6, -108, 9, '#ffe08a')}${star4(-40, -110, 6)}`;
}

/** Pad (the toad), facing us. Poses: sit, hope, jump, dance, float, laugh. */
function toad(pose = 'sit') {
  const c = '#a9b86c';
  const spot = '#86964f';
  const armsUp = pose === 'jump' || pose === 'dance' || pose === 'float';
  const arms = armsUp
    ? `<ellipse cx="-24" cy="-30" rx="5.5" ry="12" transform="rotate(${pose === 'float' ? -70 : -35} -24 -30)" fill="${c}" ${S}/><ellipse cx="24" cy="-30" rx="5.5" ry="12" transform="rotate(${pose === 'float' ? 70 : 35} 24 -30)" fill="${c}" ${S}/>`
    : `<ellipse cx="-16" cy="-4" rx="8" ry="4.5" fill="${c}" ${S}/><ellipse cx="16" cy="-4" rx="8" ry="4.5" fill="${c}" ${S}/>`;
  const legs = pose === 'jump' || pose === 'float' || pose === 'dance' ? `<ellipse cx="-14" cy="2" rx="5" ry="10" transform="rotate(20 -14 2)" fill="${c}" ${S}/><ellipse cx="14" cy="2" rx="5" ry="10" transform="rotate(-20 14 2)" fill="${c}" ${S}/>` : '';
  const face =
    pose === 'laugh' || pose === 'dance'
      ? `${shut(-10, -31, 3.2)}${shut(10, -31, 3.2)}${laugh(0, -17, 7)}`
      : pose === 'jump' || pose === 'float'
        ? `${eye(-10, -31, 3.4)}${eye(10, -31, 3.4)}${oh(0, -17, 3.4)}`
        : pose === 'hope'
          ? `${eye(-9, -33, 3.4)}${eye(11, -33, 3.4)}${smile(0, -17, 6)}`
          : `${eye(-10, -31, 3.4)}${eye(10, -31, 3.4)}${smile(0, -17, 6)}`;
  return `${legs}${arms}<ellipse cx="0" cy="-15" rx="25" ry="16" fill="${c}" ${S}/><circle cx="-10" cy="-30" r="8.5" fill="${c}" ${S}/><circle cx="10" cy="-30" r="8.5" fill="${c}" ${S}/>
    <ellipse cx="0" cy="-10" rx="15" ry="7" fill="#dfe6b8"/><circle cx="-17" cy="-20" r="2.6" fill="${spot}"/><circle cx="18" cy="-16" r="3" fill="${spot}"/><circle cx="-6" cy="-25" r="2" fill="${spot}"/><circle cx="20" cy="-25" r="2" fill="${spot}"/>
    ${face}${cheek(-15, -14, 3.4)}${cheek(15, -14, 3.4)}`;
}

/** The guitar (Reiger's), standing on its foot; `peek`: Pad's eyes in the sound hole. */
function guitar(peek = false) {
  return `<rect x="-4" y="-104" width="8" height="58" rx="3" fill="#a0612f" ${S}/><rect x="-7" y="-118" width="14" height="16" rx="4" fill="#8a5230" ${S}/>
    ${blob([[0, -22, 21], [0, -50, 15]], '#d9894a')}
    <circle cx="0" cy="-34" r="8.5" fill="#5a3e2b" ${S2}/><rect x="-9" y="-12" width="18" height="5" rx="2" fill="#8a5230"/>
    <path d="M-2.4 -112V-10M0 -112V-10M2.4 -112V-10" stroke="#fff6dd" stroke-width="0.9"/>
    ${peek ? `<circle cx="-3.5" cy="-37" r="3.6" fill="#a9b86c" stroke="${INK}" stroke-width="1.4"/><circle cx="3.5" cy="-37" r="3.6" fill="#a9b86c" stroke="${INK}" stroke-width="1.4"/><circle cx="-3.3" cy="-37" r="1.4" fill="${INK}"/><circle cx="3.7" cy="-37" r="1.4" fill="${INK}"/>` : ''}`;
}

/** Reiger (the heron), facing right. Poses: stand, fly (with the guitar hanging below when `guitar`), dance. */
function heron(pose = 'stand', { carry = false, tilt = 0, peek = false } = {}) {
  const white = '#f7f7fb';
  const grey = '#b9c2d6';
  const beak = '#f2a33a';
  if (pose === 'fly') {
    // carrying: the legs hang down and the toes close round the guitar's neck, right under the belly
    const feet = `<path d="M2 -4l4 16M14 -6l4 18" stroke="#e0b24a" stroke-width="3.4" stroke-linecap="round"/>`;
    const toes = `<path d="M1 10q5 -2 9 3M13 10q5 -2 9 3" fill="none" stroke="#e0b24a" stroke-width="3" stroke-linecap="round"/>`;
    const g = carry ? `<g transform="rotate(${tilt} 12 14)">${feet}${place(guitar(peek), -40, 14, 0.62, false, 90)}${toes}</g>` : '';
    return `${carry ? '' : `<path d="M-22 -14l-30 6" stroke="#e0b24a" stroke-width="3" stroke-linecap="round"/>`}${g}
      ${KUNST() ? `<path d="M-2 -20C-8 -42 -22 -60 -40 -70C-30 -50 -4 -40 12 -20z" fill="${grey}" ${S}/>` : `<path d="M-8 -20q-22 -46 -56 -48q16 30 40 56z" fill="${grey}" ${S}/>`}
      <ellipse cx="0" cy="-12" rx="30" ry="13" fill="${white}" ${S}/>
      ${KUNST() ? `<path d="M2 -16C-2 -40 -10 -60 -22 -78C2 -68 22 -46 24 -16z" fill="${white}" ${S}/><path d="M-4 -50q8 4 12 12M-10 -62q8 4 12 10" fill="none" stroke="${grey}" stroke-width="2" stroke-linecap="round"/>` : `<path d="M-4 -18q-6 -40 -34 -52q2 30 22 54z" fill="${white}" ${S}/>`}
      ${tube('M24 -16q14 -4 18 -14', white, 9)}<circle cx="44" cy="-32" r="10" fill="${white}" ${S}/><path d="M52 -34l26 3 -26 5z" fill="${beak}" ${S2}/>${eye(46, -35, 2.6)}${cheek(44, -28, 2.6)}`;
  }
  const dance = pose === 'dance';
  return `<path d="M-6 0v-42M6 0v-42" stroke="#e0b24a" stroke-width="3.4" stroke-linecap="round"/><path d="M-12 0h10M2 0h10" stroke="#e0b24a" stroke-width="3" stroke-linecap="round"/>
    <path d="M-30 -54l-14 6 12 4z" fill="${grey}" ${S}/>
    <ellipse cx="-4" cy="-56" rx="28" ry="17" transform="rotate(-12 -4 -56)" fill="${white}" ${S}/>
    <ellipse cx="-10" cy="-54" rx="18" ry="10" transform="rotate(${dance ? -40 : -12} -10 -54)" fill="${grey}" ${S}/>
    ${tube('M14 -64q10 -18 0 -30q-8 -10 4 -18', white, 10)}
    <circle cx="20" cy="-114" r="11" fill="${white}" ${S}/><path d="M12 -122q-10 -8 -18 -4" fill="none" stroke="${grey}" stroke-width="3" stroke-linecap="round"/>
    <path d="M29 -117l30 4 -30 6z" fill="${beak}" ${S2}/>${dance ? shut(22, -117, 2.8) : eye(23, -117, 2.8)}${cheek(20, -108, 2.8)}`;
}

/** A parrot (Feest), facing right. */
function parrot(pose = 'stand') {
  const red = '#e5534b';
  const green = '#4bbf6a';
  const wing = pose === 'fly' ? `<path d="M-6 -30q-18 -30 -36 -26q8 20 28 34z" fill="${green}" ${S}/>` : `<ellipse cx="-6" cy="-24" rx="11" ry="16" transform="rotate(20 -6 -24)" fill="${green}" ${S}/>`;
  const face = pose === 'dance' || pose === 'happy' ? shut(8, -44, 3) : pose === 'wow' ? eye(8, -44, 4.2) : eye(8, -44, 3.2);
  return `<path d="M-12 -12l-12 26 10 -4 6 6z" fill="#4f8fe0" ${S}/>${pose === 'fly' ? '' : '<path d="M-4 0v5M4 0v5" stroke="#6b5b8c" stroke-width="2.6" stroke-linecap="round"/>'}
    <ellipse cx="0" cy="-24" rx="15" ry="22" fill="${red}" ${S}/>${wing}<circle cx="4" cy="-44" r="13" fill="${red}" ${S}/>
    <circle cx="9" cy="-45" r="6" fill="#fff"/>${face}<path d="M14 -44q12 0 10 12q-4 -4 -10 -4z" fill="#ffd166" ${S2}/>${pose === 'wow' ? oh(12, -34, 2.4) : ''}`;
}

/** A toucan (Feest), facing right. */
function toucan(pose = 'stand') {
  const black = '#3b3550';
  const face = pose === 'dance' || pose === 'happy' ? shut(6, -46, 3) : pose === 'wow' ? eye(6, -46, 4) : eye(6, -46, 3);
  return `${pose === 'fly' ? '' : '<path d="M-4 0v5M4 0v5" stroke="#6b5b8c" stroke-width="2.6" stroke-linecap="round"/>'}<path d="M-10 -10l-8 18 10 -4z" fill="${black}" ${S}/>
    <ellipse cx="0" cy="-24" rx="15" ry="22" fill="${black}" ${S}/><ellipse cx="4" cy="-34" rx="9" ry="9" fill="#ffe08a"/>
    ${pose === 'fly' ? `<path d="M-6 -30q-18 -30 -36 -26q8 20 28 34z" fill="${black}" ${S}/>` : `<ellipse cx="-7" cy="-22" rx="10" ry="15" transform="rotate(16 -7 -22)" fill="#4a4363" ${S}/>`}
    <circle cx="2" cy="-46" r="12" fill="${black}" ${S}/><circle cx="6" cy="-46" r="6.5" fill="#7fd1e8"/>${face}
    <path d="M12 -52q30 0 32 14q-14 4 -32 0z" fill="#f59a2e" ${S}/><path d="M38 -46q6 2 6 8q-4 1 -8 0z" fill="${INK}"/>`;
}

/** An elephant, facing right. Poses: walk, trunkup, stuck, run, talk. */
function elephant(pose = 'walk') {
  const c = '#a9b8d6';
  const light = '#c9d3e8';
  const trunk =
    pose === 'trunkup'
      ? 'M70 -72q20 -6 22 -26q1 -12 -10 -12'
      : pose === 'stuck'
        ? 'M70 -66q10 14 4 30'
        : 'M70 -66q14 12 10 34q-1 8 8 9';
  const face =
    pose === 'trunkup'
      ? `${shut(56, -86, 3.4)}${laugh(56, -64, 5)}`
      : pose === 'stuck'
        ? `${eye(57, -86, 3.6)}${oh(58, -64, 3)}`
        : `${eye(57, -86, 3.4)}${smile(57, -64, 4.4)}`;
  const legs = pose === 'run' ? [[-46, -36, -14], [-22, -36, 10], [10, -36, -10], [34, -36, 14]] : [[-44, -36, 0], [-20, -36, 0], [12, -36, 0], [34, -36, 0]];
  return `<path d="M-60 -66q-12 6 -10 20" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M-70 -46l-4 6 6 0z" fill="${INK}"/>
    ${legs.map(([x, y, r]) => `<rect x="${x}" y="${y}" width="20" height="37" rx="7" transform="rotate(${r} ${x + 10} ${y})" fill="${c}" ${S}/>`).join('')}
    <ellipse cx="-6" cy="-64" rx="58" ry="38" fill="${c}" ${S}/>
    ${tube(trunk, c, 13)}<circle cx="50" cy="-78" r="28" fill="${c}" ${S}/>
    <ellipse cx="30" cy="-76" rx="17" ry="24" transform="rotate(-8 30 -76)" fill="${light}" ${S}/><ellipse cx="30" cy="-76" rx="10" ry="16" transform="rotate(-8 30 -76)" fill="${CHEEK}"/>
    ${face}${cheek(64, -72, 4)}`;
}

// ---------- the people (Rijstbal) ----------

/** A friendly old person, facing us: `grandpa` (blue jacket, a little beard) or `grandma` (rose
 *  jacket, hair in a bun), or a `neighbour` (green, dark hair). Poses: stand, walk (a basket on the
 *  back), sit, wave, dance, lean, slide, hold (a box), give; and for the neighbour of Rijstbal, deel 2:
 *  meow (hands up beside the head, playing a cat, mouth round), lost (arms out, feeling about in the
 *  dark), sorry (arms down, a small sorry mouth). Never cross or mean: he is a person who learns. */
function person(who = 'grandpa', pose = 'stand') {
  const coat = { grandpa: '#5b7fc7', grandma: '#d9736b', neighbour: '#4bb08a' }[who];
  const hair = who === 'neighbour' ? '#4a3f6b' : '#dcd8e6';
  const sleeve = (x, y, r) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 6}" y="${y}" width="12" height="26" rx="6" fill="${coat}" ${S}/><circle cx="${x}" cy="${y + 28}" r="5.5" fill="${SKIN}" ${S2}/></g>`;
  const armsUp = pose === 'dance' || pose === 'slide';
  const arms =
    pose === 'wave'
      ? `${sleeve(-19, -56, 20)}${sleeve(19, -56, -150)}`
      : armsUp
        ? `${sleeve(-19, -56, 150)}${sleeve(19, -56, -150)}`
        : pose === 'meow'
          ? `${sleeve(-19, -56, 165)}${sleeve(19, -56, -165)}`
          : pose === 'hold' || pose === 'give' || pose === 'lost'
            ? `${sleeve(-19, -56, pose === 'lost' ? -80 : -50)}${sleeve(19, -56, pose === 'lost' ? 80 : 50)}`
            : `${sleeve(-19, -56, 14)}${sleeve(19, -56, -14)}`;
  const legs =
    pose === 'sit'
      ? `<rect x="-16" y="-14" width="34" height="13" rx="6" fill="#5a5a78" ${S}/><ellipse cx="22" cy="-4" rx="8" ry="5" fill="#6b4128" ${S2}/>`
      : `<rect x="-13" y="-26" width="11" height="24" rx="5" fill="#5a5a78" ${S}/><rect x="2" y="-26" width="11" height="24" rx="5" fill="#5a5a78" ${S}/>
         <ellipse cx="-8" cy="-2" rx="9" ry="4.5" fill="#6b4128" ${S2}/><ellipse cx="8" cy="-2" rx="9" ry="4.5" fill="#6b4128" ${S2}/>`;
  const happy = pose === 'dance' || pose === 'give';
  const face =
    pose === 'slide' || pose === 'meow' || pose === 'lost'
      ? `${eye(-6, -80, 3.2)}${eye(6, -80, 3.2)}${oh(0, -70, 3)}`
      : pose === 'sorry'
        ? `${eye(-6, -79, 2.8)}${eye(6, -79, 2.8)}<path d="M-4 -68q4 -3 8 0" fill="none" ${S2}/>`
        : happy
          ? `${shut(-6, -80, 3.2)}${shut(6, -80, 3.2)}${laugh(0, -71, 5)}`
          : `${eye(-6, -80, 2.8)}${eye(6, -80, 2.8)}${smile(0, -71, 4.4)}`;
  const top =
    who === 'grandma'
      ? `<circle cx="0" cy="-101" r="9" fill="${hair}" ${S}/><path d="M-18 -80q0 -22 18 -22q18 0 18 22q-6 -12 -18 -12q-12 0 -18 12z" fill="${hair}" ${S}/>`
      : who === 'neighbour'
        ? `<path d="M-19 -76q-2 -26 19 -26q21 0 19 26q-6 -14 -19 -14q-13 0 -19 14z" fill="${hair}" ${S}/>`
        : `<path d="M-18 -82q-6 -2 -6 6q4 6 8 4z" fill="${hair}" ${S}/><path d="M18 -82q6 -2 6 6q-4 6 -8 4z" fill="${hair}" ${S}/><path d="M-8 -66q8 10 16 0q-2 8 -8 8q-6 0 -8 -8z" fill="${hair}" ${S2}/>`;
  const bundle = pose === 'walk' ? `<path d="M18 -30q-4 -12 4 -14q4 -6 8 0q8 2 4 14q-8 6 -16 0z" fill="#e85d75" ${S2}/><path d="M22 -44q4 -6 8 0" fill="none" stroke="#ffd166" stroke-width="2.4"/>` : '';
  const turn = pose === 'lean' ? 12 : pose === 'slide' ? -18 : 0;
  // sitting, the body sits down on the legs on the ground (until 13 Dec 2026 it hung over them with a gap, the legs above the ground)
  const seat = pose === 'sit' ? 12 : 0;
  return `<g transform="rotate(${turn})">${legs}<g transform="translate(0 ${seat})"><path d="M-22 -24q-2 -38 22 -40q24 2 22 40z" fill="${coat}" ${S}/><path d="M-18 -32h36" stroke="${INK}" stroke-width="2"/><path d="M0 -62v28" stroke="${INK}" stroke-width="1.6"/>
    ${arms}${bundle}<circle cx="0" cy="-78" r="18" fill="${SKIN}" ${S}/>${top}${face}${cheek(-11, -73, 3.4)}${cheek(11, -73, 3.4)}</g></g>`;
}

/** A rice ball (omusubi) with its strip of seaweed and a little face. */
function riceball(pose = 'stand') {
  const face = pose === 'roll' ? `${shut(-5, -16, 2.2)}${shut(5, -16, 2.2)}` : `${eye(-5, -16, 2)}${eye(5, -16, 2)}`;
  return `<path d="M0 -30C9 -30 22 -8 20 -2C18 2 -18 2 -20 -2C-22 -8 -9 -30 0 -30Z" fill="#fff" ${S}/><rect x="-10" y="-10" width="20" height="10" rx="2" fill="#2f5d50" ${S2}/>${face}${cheek(-10, -12, 2.4)}${cheek(10, -12, 2.4)}`;
}

/** The mice's wooden tub with soft rice dough on top. */
function mortar() {
  return `<path d="M-26 -30h52l-6 30h-40z" fill="#b07a4f" ${S}/><path d="M-22 -18h44" stroke="#8a5a3b" stroke-width="2"/><ellipse cx="0" cy="-32" rx="24" ry="9" fill="#fff" ${S}/>`;
}

/** A gift box (Rijstbal 8 and 9); `open`: rice cakes inside. */
function box(open = false) {
  if (open) {
    return `<path d="M-24 -26l6 -16h44l-2 16z" fill="#f17c91" ${S}/><rect x="-24" y="-26" width="48" height="26" rx="3" fill="#e85d75" ${S}/>
      <circle cx="-12" cy="-28" r="8" fill="#fff" ${S2}/><circle cx="4" cy="-30" r="8" fill="#ffd0dc" ${S2}/><circle cx="16" cy="-27" r="7" fill="#fff" ${S2}/>
      <path d="M0 -26v26" stroke="#ffd166" stroke-width="5"/>`;
  }
  return `<rect x="-18" y="-28" width="36" height="28" rx="3" fill="#e85d75" ${S}/><rect x="-21" y="-34" width="42" height="9" rx="3" fill="#f17c91" ${S}/>
    <path d="M0 -34v34" stroke="#ffd166" stroke-width="5"/><path d="M0 -34q-12 -12 -14 -2q2 4 14 2q12 -12 14 -2q-2 4 -14 2" fill="#ffd166" ${S2}/>`;
}

/** A plate of rice cakes. */
function cakes() {
  return `<ellipse cx="0" cy="-3" rx="26" ry="6" fill="#fff" ${S}/><circle cx="-12" cy="-10" r="7" fill="#fff" ${S2}/><circle cx="2" cy="-12" r="7" fill="#ffd0dc" ${S2}/><circle cx="14" cy="-10" r="7" fill="#fff" ${S2}/>`;
}

// ---------- plants, props and little marks ----------

const LEAF = '#6cbf5a';
const LEAF2 = '#4f9a3f';

function tree(kind = 'round') {
  if (kind === 'pine') {
    return `<path d="M-6 0q4 -40 -2 -80h12q-6 40 -2 80z" fill="#a0703f" ${S}/>${blob([[-28, -72, 16], [-6, -80, 20], [18, -74, 16]], '#4f9a5f')}${blob([[-18, -104, 14], [4, -110, 17], [24, -100, 12]], '#4f9a5f')}`;
  }
  if (kind === 'palm') {
    const f = (d) => `<path d="${d}" fill="${LEAF}" ${S}/>`;
    return `<path d="M-6 0q-2 -60 10 -110h8q-12 50 -6 110z" fill="#b5884f" ${S}/>${f('M6 -110q-30 -16 -54 2q28 -4 54 -2z')}${f('M6 -110q30 -16 54 2q-28 -4 -54 -2z')}${f('M6 -110q-24 4 -36 30q20 -18 36 -30z')}${f('M6 -110q24 4 36 30q-20 -18 -36 -30z')}${f('M6 -110q-4 -22 6 -36q2 20 -6 36z')}`;
  }
  if (kind === 'big') {
    // Anansi's tallest tree: a trunk up and out of the picture, the crown above it
    return `<path d="M-22 0q4 -150 -2 -320h48q-6 170 -2 320z" fill="#9b6a3c" ${S}/><path d="M-6 -60q4 -20 -2 -40M8 -160q-4 -20 2 -40M-4 -240q4 -14 0 -30" fill="none" stroke="#7a4f2a" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M22 -120q24 -8 38 -26" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M22 -120q24 -8 38 -26" fill="none" stroke="#9b6a3c" stroke-width="7" stroke-linecap="round"/>${blob([[62, -150, 14], [74, -140, 10]], LEAF)}`;
  }
  return `<rect x="-9" y="-64" width="18" height="64" rx="4" fill="#a0703f" ${S}/>${blob([[0, -92, 34], [-28, -76, 24], [28, -76, 24], [-14, -112, 20], [16, -110, 22]], LEAF)}<circle cx="-14" cy="-86" r="4" fill="#e85d75"/><circle cx="14" cy="-98" r="4" fill="#e85d75"/><circle cx="22" cy="-74" r="4" fill="#e85d75"/>`;
}

function bush() {
  return blob([[-18, -14, 16], [0, -22, 20], [18, -14, 16]], LEAF);
}

/** The finish: two poles and a striped ribbon. */
function finish() {
  const stripes = Array.from({ length: 6 }, (_, k) => `<rect x="${-36 + k * 12}" y="-72" width="12" height="12" fill="${k % 2 ? '#fff' : '#ffd166'}"/>`).join('');
  return `<path d="M-40 0v-80M40 0v-80" stroke="#8a5a3b" stroke-width="5" stroke-linecap="round"/>
    ${stripes}<rect x="-36" y="-72" width="72" height="12" fill="none" ${S2}/>`;
}

/** The start line: a white line across the path. */
const startLine = () => `<path d="M-60 0h120" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M-60 0h120" stroke="${INK}" stroke-width="1.4" stroke-dasharray="6 6"/>`;
/** A little house (Rijstbal 1). */
const house = () => `<rect x="-30" y="-40" width="60" height="40" fill="#f3e3c6" ${S}/><path d="M-40 -38l40 -30 40 30z" fill="#b5674a" ${S}/><rect x="-8" y="-26" width="16" height="26" rx="2" fill="#a0703f" ${S2}/><rect x="14" y="-30" width="12" height="12" fill="#cfe8ff" ${S2}/>`;
/** The old man's red bundle of rice balls (Rijstbal; the one he carries walking, `person` 'walk'), put down on the grass;
 *  `open`: its cloth spread out, a rice ball on it ('verhalen-kunst-2'). */
const bundle = ({ open = false } = {}) =>
  open
    ? `<path d="M-26 0q-4 -8 6 -10h40q10 2 6 10z" fill="#e85d75" ${S2}/><path d="M-12 -9l-6 -6M12 -9l6 -6" stroke="#ffd166" stroke-width="2.4" stroke-linecap="round"/>${place(riceball(), 0, -7, 0.45)}`
    : `<path d="M-12 0q-4 -14 4 -16q4 -6 8 0q8 2 4 16z" fill="#e85d75" ${S2}/><path d="M-4 -16q4 -6 8 0" fill="none" stroke="#ffd166" stroke-width="2.4"/>`;
/** A hole in the ground; `front`: only its front lip (drawn over someone sliding in). */
const hole = (front = false) => (front ? `<path d="M-34 0q34 16 68 0v14h-68z" fill="#a8d68a"/><path d="M-34 0q34 16 68 0" fill="none" ${S}/>` : `<ellipse cx="0" cy="0" rx="30" ry="10" fill="#4a3426" ${S}/>`);
/** Anansi's web between two branches: `tie` adds the threads that hold it to the trees either side. */
const web = ({ tie = false } = {}) => {
  const spokes = Array.from({ length: 8 }, (_, k) => {
    const a = (k / 8) * Math.PI * 2;
    return `M0 0L${n1(Math.cos(a) * 70)} ${n1(Math.sin(a) * 60)}`;
  }).join('');
  const rings = [20, 38, 56].map((r) => `<ellipse cx="0" cy="0" rx="${r * 1.15}" ry="${r}" fill="none"/>`).join('');
  const ties = tie ? '<path d="M-70 0L-84 12M70 0L84 12M-49 -42L-76 -18M49 -42L76 -18" stroke-linecap="round"/>' : '';
  return `<g stroke="#fff" stroke-width="2"><path d="${spokes}"/>${rings}${ties}</g>`;
};
/** Creepers (Olifanten 6-8): green tangled lines with leaves over a w x h area. `cut`: in pieces. */
function vines(w = 140, h = 100, cut = false) {
  const lines = [];
  for (let k = 0; k < 3; k++) {
    const y = -h + (k + 0.5) * (h / 3);
    const d = cut ? `M${-w / 2} ${n1(y)}q${n1(w / 8)} -12 ${n1(w / 4)} 0M${n1(w / 8)} ${n1(y + 6)}q${n1(w / 8)} 12 ${n1(w / 4)} 0` : `M${-w / 2} ${n1(y)}q${n1(w / 4)} -16 ${n1(w / 2)} 0t${n1(w / 2)} 0`;
    lines.push(tube(d, LEAF2, 4));
  }
  const leaves = Array.from({ length: 6 }, (_, k) => `<ellipse cx="${n1(-w / 2 + ((k * 37) % w))}" cy="${n1(-h + ((k * 53) % h))}" rx="7" ry="4" transform="rotate(${(k * 47) % 180} ${n1(-w / 2 + ((k * 37) % w))} ${n1(-h + ((k * 53) % h))})" fill="${LEAF}" ${S2}/>`).join('');
  return lines.join('') + leaves;
}
/** A water lily: a round leaf and a pink flower. */
const lily = (flower = true) => `<path d="M-30 -4a30 10 0 1 0 60 0a30 10 0 1 0 -60 0z" fill="#5fb85a" ${S}/><path d="M0 -4l14 -6" stroke="${INK}" stroke-width="2"/>${flower ? `<path d="M-10 -6q-4 -14 6 -18q4 10 -2 18zM10 -6q4 -14 -6 -18q-4 10 2 18zM0 -6q-6 -16 0 -22q6 6 0 22z" fill="#f49ac1" ${S2}/>` : ''}`;
const splash = () => `<ellipse cx="0" cy="0" rx="46" ry="10" fill="none" stroke="#fff" stroke-width="4"/><path d="M-26 -6q-6 -22 -14 -26M-10 -10q-2 -24 -6 -34M10 -10q2 -24 6 -34M26 -6q6 -22 14 -26" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="-40" cy="-38" r="4" fill="#fff"/><circle cx="40" cy="-38" r="4" fill="#fff"/><circle cx="0" cy="-50" r="4" fill="#fff"/>`;
const cloud = () => blob([[-30, -10, 18], [-8, -20, 24], [18, -14, 20], [36, -8, 14]], '#fff', 2.4);
const sand = () => [[-14, 0], [-4, -8], [8, -2], [16, -10], [0, 6], [-20, -10]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#b98b5e"/>`).join('');
const zzz = () => `<path d="M0 0h10l-10 12h10M16 -18h8l-8 10h8M28 -32h6l-6 8h6" fill="none" ${S2}/>`;
const notes = () => `${note(0, 0)}${note(18, -14, 0.85)}${note(-14, -24, 0.75)}`;
const speed = () => `<path d="M0 -20h-40M6 -40h-52M0 -60h-36" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
const wind = () => `<path d="M-60 0q30 -14 60 0t60 0q14 6 8 16q-8 4 -12 -4M-40 24q24 -10 50 0q10 4 6 12q-6 4 -10 -2" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
const shake = () => `<path d="M-30 0q4 -6 8 0t8 0t8 0t8 0t8 0t8 0t8 0" fill="none" stroke="${INK}" stroke-width="2"/><path d="M-36 -14l-8 -6M36 -14l8 -6" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
const stomp = () => `<path d="M-14 -4l-10 -10M0 -8v-14M14 -4l10 -10" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
const sparkles = () => `${star4(0, 0, 8)}${star4(40, -20, 6, '#fff3b0')}${star4(-36, -28, 7)}${star4(18, -46, 5, '#ffe08a')}`;
const confetti = () =>
  ['#e85d75', '#4f8fe0', '#ffd166', '#4bbf6a', '#f59a2e', '#b06ad9']
    .map((c, k) => `<rect x="${(k * 41) % 120 - 60}" y="${(k * 29) % 60 - 60}" width="7" height="11" rx="2" transform="rotate(${k * 35} ${(k * 41) % 120 - 60} ${(k * 29) % 60 - 60})" fill="${c}"/>`)
    .join('');
const bulb = () => `${star4(0, -10, 10)}<path d="M-14 -24l-6 -6M14 -24l6 -6M0 -30v-8" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
const heart = () => `<path d="M0 0c-14 -10 -16 -22 -8 -26c4 -2 8 0 8 4c0 -4 4 -6 8 -4c8 4 6 16 -8 26z" fill="#f49ac1" ${S2}/>`;
const table = () => `<rect x="-60" y="-26" width="120" height="10" rx="4" fill="#b07a4f" ${S}/><path d="M-50 -16v16M50 -16v16" stroke="#8a5a3b" stroke-width="6" stroke-linecap="round"/>`;
const mallet = () => `<path d="M0 0v-30" stroke="#8a5a3b" stroke-width="4" stroke-linecap="round"/><rect x="-12" y="-40" width="24" height="12" rx="4" fill="#b07a4f" ${S2}/>`;

/** Every thing a scene can place, by name: (option) => SVG with its feet at (0, 0). */
export const THINGS = Object.freeze({
  hare,
  tortoise,
  bird,
  frog,
  mouse,
  spider,
  pot,
  potOpen,
  toad,
  guitar,
  heron,
  parrot,
  toucan,
  elephant,
  person,
  riceball,
  mortar,
  box,
  cakes,
  tree,
  bush,
  finish,
  startLine,
  house,
  bundle,
  hole,
  web,
  vines,
  lily,
  splash,
  cloud,
  zzz,
  notes,
  speed,
  wind,
  shake,
  stomp,
  sparkles,
  confetti,
  bulb,
  heart,
  sand,
  table,
  mallet,
  ...LL_THINGS, // the shelf Uit de Lage Landen (art-ll.js)
  ...ES_THINGS, // the booklet Esopet (art-esopet.js)
});

// ---------- backgrounds (400 x 300) ----------

const W = 400;
const H = 300;
const rect = (fill, y = 0, h = H) => `<rect x="0" y="${y}" width="${W}" height="${h}" fill="${fill}"/>`;
const sun = (x, y, r = 24) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd166" ${S}/>`;
const grass = (y = 232, fill = '#9fd67a', far = '#c4e6a8') => `<path d="M0 ${y - 40}q100 -40 200 -10t200 -16V${y}H0z" fill="${far}"/><path d="M0 ${y}q120 -14 220 -4t180 -6V${H}H0z" fill="${fill}" ${S}/>`;
const tufts = (y) => [40, 130, 350].map((x) => `<path d="M${x} ${y}l4 -10 3 10 4 -8 2 8" fill="none" stroke="#5fa04a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const stars = () => [[40, 30], [110, 60], [200, 24], [290, 50], [360, 28], [70, 100], [330, 96]].map(([x, y]) => star4(x, y, 5, '#fff3b0')).join('');
const bunting = (y = 14) => {
  const cols = ['#e85d75', '#ffd166', '#4f8fe0', '#4bbf6a', '#f59a2e', '#b06ad9'];
  const flags = Array.from({ length: 10 }, (_, k) => {
    const x = 20 + k * 40;
    const yy = y + Math.round(10 * Math.sin((k / 9) * Math.PI));
    return `<path d="M${x - 12} ${yy}h24l-12 22z" fill="${cols[k % cols.length]}" ${S2}/>`;
  }).join('');
  return `<path d="M0 ${y}q200 30 400 0" fill="none" stroke="${INK}" stroke-width="2"/>${flags}`;
};

const BACKGROUNDS = Object.freeze({
  meadow: () => `${rect('#cfe8ff')}${sun(340, 52)}${place(cloud(), 90, 60, 0.8)}${grass()}${tufts(262)}`,
  sunset: () => `${rect('#ffd9b0')}${sun(320, 150, 34)}${grass(232, '#9fd67a', '#e8c99a')}${tufts(262)}`,
  forest: () => `${rect('#ffe6c4')}${blob([[30, 150, 50], [100, 120, 44], [340, 130, 56], [400, 160, 40]], '#8cc97a', 2.4)}<path d="M0 230q200 -16 400 0V${H}H0z" fill="#d9b26f" ${S}/>${tufts(262)}`,
  world: () => `${rect('#cfe8ff')}${sun(60, 60)}<path d="M0 200q60 -50 130 -20t140 -30t130 20V${H}H0z" fill="#c4e6a8" ${S}/><path d="M0 240q100 -30 200 0t200 -10V${H}H0z" fill="#9fd67a" ${S}/>`,
  mountain: () => `${rect('#e3f1ff')}<path d="M0 170l70 -70 50 40 70 -90 90 100 50 -40 70 60V${H}H0z" fill="#b7d3c4" ${S}/><path d="M163 85l27 -35 29 33" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>${grass(232, '#a8d68a', '#cfe6b8')}`,
  slope: () => `${rect('#e3f1ff')}<path d="M0 150l80 -60 60 40 80 -70 90 80 90 -30V${H}H0z" fill="#b7d3c4" ${S}/><path d="M0 180q160 10 400 80V${H}H0z" fill="#a8d68a" ${S}/>`,
  burrow: () => `${rect('#b98b5e')}<ellipse cx="200" cy="170" rx="190" ry="120" fill="#e8c79d" ${S}/><path d="M60 40q20 20 10 50M330 30q-16 24 -6 54" fill="none" stroke="#8a5a3b" stroke-width="3" stroke-linecap="round"/>${[[90, 90], [310, 90]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#ffd166" ${S2}/>`).join('')}<path d="M10 260q190 -20 380 0V${H}H10z" fill="#d6ad7c"/>`,
  // the burrow with its lamps out (Rijstbal, deel 2): dim, not black; the shapes still show, nothing hides in it
  burrowDark: () => `${rect('#5e4a63')}<ellipse cx="200" cy="170" rx="190" ry="120" fill="#7d6a84" ${S}/><path d="M60 40q20 20 10 50M330 30q-16 24 -6 54" fill="none" stroke="#4a3a52" stroke-width="3" stroke-linecap="round"/>${[[90, 90], [310, 90]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#9a8fa8" ${S2}/>`).join('')}<path d="M10 260q190 -20 380 0V${H}H10z" fill="#6d5a72"/>`,
  room: () => `${rect('#f3e3c6')}<rect x="0" y="236" width="${W}" height="64" fill="#d9b987" ${S}/><rect x="250" y="40" width="120" height="96" rx="4" fill="#cfe8ff" ${S}/><path d="M250 120l30 -24 26 18 30 -26 34 30v18h-120z" fill="#a8d68a"/><path d="M310 40v96M250 88h120" stroke="${INK}" stroke-width="2.4"/><rect x="262" y="104" width="18" height="14" fill="#f3e3c6" ${S2}/><path d="M258 106l13 -10 13 10" fill="#b5674a" ${S2}/><rect x="250" y="40" width="120" height="96" rx="4" fill="none" ${S}/>`, // the frame again over the hills in the pane
  lake: () => `${rect('#fff0d6')}${sun(70, 54, 22)}<path d="M0 150q100 -24 200 -6t200 -10V${H}H0z" fill="#9ccf86"/><ellipse cx="270" cy="200" rx="170" ry="40" fill="#8cc6e8" ${S}/><path d="M0 232q140 -10 400 6V${H}H0z" fill="#b8dc8a" ${S}/>${place(lily(), 300, 206, 0.6)}${tufts(262)}`,
  jungle: () => `${rect('#d7efc9')}${blob([[20, 60, 50], [90, 30, 40], [180, 50, 36], [280, 30, 44], [370, 60, 50]], '#6cbf5a', 2.4)}<path d="M40 0v120M150 0v80M330 0v110" stroke="${LEAF2}" stroke-width="5"/><path d="M0 236q200 -14 400 0V${H}H0z" fill="#a8d68a" ${S}/>`,
  party: () => `${rect('#fde3ee')}${place(cloud(), 70, 110, 1.2)}${place(cloud(), 330, 90, 1.1)}<path d="M0 230q50 -40 110 -16q50 -40 110 -6q60 -40 110 -4q40 -20 70 0V${H}H0z" fill="#fff" ${S}/>${bunting()}`,
  night: () => `${rect('#5a5aa8')}${stars()}<circle cx="330" cy="70" r="22" fill="#fff3b0" ${S}/><path d="M0 230q50 -40 110 -16q50 -40 110 -6q60 -40 110 -4q40 -20 70 0V${H}H0z" fill="#e9e6f6" ${S}/>${bunting()}`,
  sky: () => `${rect('#bfe0ff')}${place(cloud(), 70, 70, 0.9)}${place(cloud(), 340, 50, 0.8)}${place(cloud(), 90, 270, 1.4)}${place(cloud(), 320, 280, 1.3)}`,
  above: () => `${rect('#bfe0ff')}${place(cloud(), 330, 50, 0.8)}<path d="M0 230q120 -24 220 -8t180 -10V${H}H0z" fill="#9fd67a" ${S}/><ellipse cx="200" cy="262" rx="120" ry="22" fill="#8cc6e8" ${S}/>`,
  pond: () => `${rect('#cfe8ff')}${sun(60, 50, 22)}${place(tree('palm'), 50, 210, 0.9)}${place(tree('palm'), 370, 200, 0.8)}<path d="M0 206q200 -16 400 0V${H}H0z" fill="#9fd67a" ${S}/><ellipse cx="200" cy="250" rx="180" ry="40" fill="#8cc6e8" ${S}/>`,
  ...LL_BACKGROUNDS, // the shelf Uit de Lage Landen (art-ll.js)
  ...ES_BACKGROUNDS, // the booklet Esopet (art-esopet.js)
});
export const BACKGROUND_IDS = Object.freeze(Object.keys(BACKGROUNDS));

/** Is page `id` drawn differently with 'verhalen-kunst' on (a redrawn page, or one with the flying heron)? For its red mark. */
export const kunstPage = (id) => !!KUNST_SCENES[id] || !!SCENES[id]?.items.some(([k, , , , o = {}]) => k === 'heron' && o.pose === 'fly');

/** Is page `id` drawn differently with 'verhalen-kunst-2' on (a redrawn page, or one with the small flying bird)? For its red mark. */
export const kunst2Page = (id) => !!KUNST2_SCENES[id] || !!(KUNST_SCENES[id] || SCENES[id])?.items.some(([k, , , , o = {}]) => k === 'bird' && o.pose === 'fly');

/** One scene as SVG (scenes.js): its background, then its things in order. */
export function sceneSvg(id, { cls = 'vh-art' } = {}) {
  const body = sceneBody(id);
  if (!body) return '';
  return `<svg class="${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${body}</svg>`;
}

/** A scene's inside: its background, then its things in order ('' for no such scene). */
function sceneBody(id) {
  // 'verhalen-kunst-2' builds on 'verhalen-kunst': its pages hold that flag's fixes too (De berg's door)
  const sc = (KUNST2() && KUNST2_SCENES[id]) || (KUNST() && KUNST_SCENES[id]) || SCENES[id];
  if (!sc) return '';
  return BACKGROUNDS[sc.bg]() + sc.items.map(([kind, x, y, s = 1, opts = {}]) => place(drawThing(kind, opts), x, y, s, !!opts.flip, opts.r || 0)).join('');
}

/** Page `id`'s scene as data ({ bg, items }), as this app draws it now (the pages redrawn behind 'verhalen-kunst' and
 *  'verhalen-kunst-2' while they are on), or null: the pictures of Zoek de verschillen (web/games/verschillen/). */
export const sceneData = (id) => (KUNST2() && KUNST2_SCENES[id]) || (KUNST() && KUNST_SCENES[id]) || SCENES[id] || null;

/** A scene given as data ({ bg, items } as in scenes.js), each thing in its own group `data-i` (its place in `items`),
 *  a thing with `tint: 'dark'` or `'light'` with that class (vd-dark, vd-light; the page's stylesheet draws it): for
 *  Zoek de verschillen (web/games/verschillen/) and its lab page (tools/lab/verschillen.js). '' for no such background. */
export function sceneDataSvg(sc, { cls = 'vh-art' } = {}) {
  if (!sc || !Object.hasOwn(BACKGROUNDS, sc.bg)) return '';
  const items = sc.items.map(([kind, x, y, s = 1, opts = {}], k) => {
    const tint = opts.tint === 'dark' || opts.tint === 'light' ? ` class="vd-${opts.tint}"` : '';
    return `<g data-i="${k}"${tint}>${place(drawThing(kind, opts), x, y, s, !!opts.flip, opts.r || 0)}</g>`;
  }).join('');
  return `<svg class="${cls}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${BACKGROUNDS[sc.bg]()}${items}</svg>`;
}

/** A thing by name with its options from scenes.js ({ pose, ... }). */
function drawThing(kind, o) {
  const f = THINGS[kind];
  if (!f) return '';
  if (Object.hasOwn(LL_THINGS, kind)) return LL_THINGS[kind](o); // the Lage Landen things take their options as they are
  if (Object.hasOwn(ES_THINGS, kind)) return ES_THINGS[kind](o); // and so do Esopet's
  switch (kind) {
    case 'bird':
      return bird(o.colour, o.pose);
    case 'mouse':
      return mouse(o.pose, o.fur);
    case 'spider':
      return spider(o.pose, { pot: o.pot, small: o.small });
    case 'pot':
      return pot(o.open);
    case 'guitar':
      return guitar(o.peek);
    case 'heron':
      return heron(o.pose, { carry: o.carry, tilt: o.tilt, peek: o.peek });
    case 'person':
      return person(o.who, o.pose);
    case 'box':
      return box(o.open);
    case 'tree':
      return tree(o.kind);
    case 'hole':
      return hole(o.front);
    case 'bundle':
      return bundle(o);
    case 'vines':
      return vines(o.w, o.h, o.cut);
    case 'lily':
      return lily(o.flower !== false);
    case 'web':
      return web(o);
    default:
      return f(o.pose);
  }
}

/** A story's cover in the menu: the scene of its cover page. */
export function coverSvg(story) {
  return sceneSvg(`${story.id}.${story.cover}`, { cls: 'vh-cover-art' });
}

const pin = (x, y) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="34" fill="#e85d75" opacity="0.25"/>
    <g transform="translate(${n1(x)} ${n1(y)})"><path d="M0 0C-8 -16 -26 -30 -26 -50a26 26 0 0 1 52 0C26 -30 8 -16 0 0Z" fill="#e85d75" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="0" cy="-50" r="10" fill="#fff" stroke="${INK}" stroke-width="3.5"/></g>`;

/** The end page of a story of the Low Countries: Kaartpuzzel's map of the Netherlands (Natural Earth),
 *  the twelve provinces with Belgium and Germany grey around them (Flanders is in its frame), the
 *  story's province in a warm yellow (Flanders has no outline of its own: only the pin), and the pin,
 *  half as big again as on the world map (the map stands upright, so it is drawn smaller). */
export function lowlandsSvg(story) {
  const [x, y] = nlPin(story.at);
  const land = nl.regions.map((r) => `<path d="${r.d}" fill="${r.id === story.region ? '#f2d98a' : '#cfe3b5'}"/>`).join('');
  return `<svg class="vh-map-art" viewBox="0 0 ${nl.w} ${nl.h}" aria-hidden="true" focusable="false">
    <rect x="0" y="0" width="${nl.w}" height="${nl.h}" rx="40" fill="#dceefa"/>
    <path d="${nl.bg}" fill="#e6e1ee" fill-rule="evenodd" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" fill-rule="evenodd">${land}</g>
    <g transform="translate(${n1(x)} ${n1(y)}) scale(1.5) translate(${n1(-x)} ${n1(-y)})">${pin(x, y)}</g>
  </svg>`;
}

/** The end page: the world (Kaartpuzzel's continents, Natural Earth) with a pin where the story comes from;
 *  a story of the Low Countries (`map: 'nl'`) gets the map of the Netherlands and Flanders instead. */
export function worldSvg(story) {
  if (story.map === 'nl') return lowlandsSvg(story);
  if (story.map === 'book') return bookSvg(sceneBody(`${story.id}.${story.cover}`)); // a fable of Esopet: the old booklet, open at it
  const [x, y] = mapPin(story.at);
  const land = continents.regions.filter((r) => r.id !== 'an').map((r) => `<path d="${r.d}"/>`).join('');
  return `<svg class="vh-map-art" viewBox="0 0 ${continents.w} 430" aria-hidden="true" focusable="false">
    <rect x="0" y="0" width="${continents.w}" height="430" rx="36" fill="#dceefa"/>
    <g fill="#cfe3b5" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">${land}</g>
    ${pin(x, y)}
  </svg>`;
}

// Each book's colours on the home screen: its cover and its darker spine. The world's book blue as the sky of
// its stories, the Low Countries' orange, Esopet's red as the spine of its little books in the story list.
const BOOK_COLOURS = Object.freeze({
  wereld: ['#4f8fd8', '#2f62a6'],
  laag: ['#f0933f', '#c0631c'],
  esopet: ['#c25a4f', '#a8473e'],
});

/**
 * A book of the Boekenplank on the home screen (Mark, 11 Dec 2026: "From the world is een boek ... Esopet is een
 * boek"): a closed book standing up, its spine on the left, the pages showing at the right edge, and on its cover a
 * window with the cover picture of the book's first story (a story of the free part, never a lock). `shelf`: an
 * entry of SHELVES (meta.js). The picture is the scene as it is, in a nested svg that crops it to the window.
 */
export function bookTileSvg(shelf) {
  const [cover, spine] = BOOK_COLOURS[shelf.id] || BOOK_COLOURS.wereld;
  const first = storyById(shelf.stories[0]);
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <path d="M24 14h56q4 0 4 4v68q0 4 -4 4h-56z" fill="#fffaf0" ${S}/>
    <path d="M80 22v62M76 22v62" stroke="#d9cfbd" stroke-width="1.6"/>
    <path d="M16 12q0 -4 4 -4h54q4 0 4 4v70q0 4 -4 4h-54q-4 0 -4 -4z" fill="${cover}" ${S}/>
    <path d="M16 12q0 -4 4 -4h7v78h-7q-4 0 -4 -4z" fill="${spine}" ${S}/>
    <path d="M19 22h5M19 72h5" stroke="#fffaf0" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>
    <rect x="31" y="16" width="44" height="39" rx="4" fill="#fffaf0" ${S}/>
    <svg x="34" y="19" width="38" height="33" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${sceneBody(`${first.id}.${first.cover}`)}</svg>
    <rect x="34" y="19" width="38" height="33" rx="2" fill="none" stroke="${INK}" stroke-width="1.6"/>
    <path d="M37 65h32M42 73h22" stroke="#fffaf0" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}
