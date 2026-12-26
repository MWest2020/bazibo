// Boerderijgeluiden's drawings, all ours, in code (no ids, url(#), styles or text; tested): the animals (Speelplek's
// farm art and Mijn tuintje's duck, through Dieren voeren's animalSvg), the speaker on the replay button, the home tile
// and the how-to card. With the sound off the animal of the question is the same drawing shown as a shadow (CSS).
import { animalSvg } from '../voeren/art.js';
import { FARM_ART } from '../speelplek/farm-art.js';

const INK = '#28245c';
/** The ink outline at width `w` (one stroke-width attribute only). */
const Lw = (w = 2.4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const L = Lw();

export { animalSvg };

/** The speaker with sound waves (the replay button's picture). */
export const SPEAKER = `<path d="M5 9.5h3.5L13 5.5v13l-4.5-4H5z" fill="#ffd166" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 9a4.5 4.5 0 0 1 0 6M18.6 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`;

/** Sound waves coming from an animal's head (the how-to card, the tile). */
const waves = (x, y) => `<path d="M${x} ${y - 8}q6 8 0 16M${x + 7} ${y - 14}q10 14 0 28" fill="none" ${L}/>`;

/** The home tile: a cow saying moo (sound waves), a speaker. */
export function tileSvg() {
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/><path d="M0 86H120V102Q120 120 102 120H18Q0 120 0 102Z" fill="#a7dc92"/>
<g transform="translate(46 100) scale(1.1)">${FARM_ART.koe}</g>${waves(88, 48)}</svg>`;
}

/** The how-to card: a speaker's waves, a question mark, three animals. */
export function howSvg() {
  const put = (id, x) => `<g transform="translate(${x} 88) scale(0.9)">${FARM_ART[id]}</g>`;
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect x="2" y="2" width="216" height="96" rx="14" fill="#e9f7df"/>
<g transform="translate(14 10) scale(1.6)" color="${INK}">${SPEAKER}</g>${waves(58, 30)}
${put('koe', 112)}${put('varken', 176)}<path d="M96 24q0-10 9-10t9 9q0 6-7 8v5" fill="none" ${Lw(3.4)}/><circle cx="107" cy="44" r="2.6" fill="${INK}"/></svg>`;
}

/** Every drawing this game makes, for the tests. */
/** The question's stage behind the speaker or the shadow: the farm's sun, two clouds and a far hill (Speelplek's
 *  colours), stretched to the stage (its sky over grass is the stage's own background). */
export function stageSvg() {
  return `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 124Q90 96 190 112T400 104V200H0Z" fill="#c6ecb4"/>
<circle cx="352" cy="36" r="17" fill="#ffd166" stroke="#f0b43c" stroke-width="2"/><path d="M40 52q8-10 18-4q8-8 18 0q8 0 8 8H36q-4-4 4-4z" fill="#ffffff" opacity="0.9"/><path d="M230 30q6-8 14-3q7-6 14 0q7 0 7 6H226q-3-3 4-3z" fill="#ffffff" opacity="0.85"/></svg>`;
}

export function allArt(animals) {
  return [stageSvg(), tileSvg(), howSvg(), `<svg viewBox="0 0 24 24">${SPEAKER}</svg>`, ...animals.map((a) => animalSvg(a))];
}
