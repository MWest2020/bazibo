// Verhaalreis's three stories, as data (pure; the words are in strings.js, the drawings in art.js). Each story is a
// route of STEPS + 1 points on a map of 360 by 360 (point 0 is the start, point STEPS the goal), with a landmark at
// every BEAT step, where the story says something. The same engine plays them all: a right answer is one point on.
//
// Our own stories (AGENTS.md: art and stories our own or public domain): a little train with presents for Bol's
// party, a car trip to the sea, and a beanstalk to the clouds after the public-domain fairy tale (Jack and the
// Beanstalk, 18th century): only the idea of a bean, a stalk to the sky and a giant asleep in a castle is taken; the
// giant here is friendly, stays asleep while Punt climbs and waves at the end. Nothing chases, nothing can catch.
import { STEPS } from './rules.js';

/** The steps where the story says something (the goal, STEPS, has the end scene). */
export const BEATS = Object.freeze([2, 4, 6, 8]);

// The questions a fairy tale asks, stone by stone (rules.js fromTemplate). `k(story, step, tier)` is its words' key.
const k = (story, step, tier) => `reis.${story}.q${step}.${tier}`;
const tel = (story, step, thing, min, max) => ({ kind: 'tel', key: k(story, step, 't1'), thing, min, max });
const num = (story, step, tier, vars, answer, unit = '') => ({ kind: 'num', key: k(story, step, tier), vars, answer, unit });
const klok = (story, step, tier, klokTier) => ({ kind: 'klok', key: k(story, step, tier), tier: klokTier });
const zelfde = (story, step) => ({ kind: 'zelfde', key: k(story, step, 't1') });
const plus = ({ a, b }) => a + b;
const keer = ({ a, b }) => a * b;
const step = (t1, t2, t3) => Object.freeze({ q: Object.freeze({ t1, t2, t3 }) });
// times that follow the story: minutes since midnight of an earlier question's clock (prev[i] is question i + 1)
const at = (prev, i) => prev[i].t; // a clock's time, or where "hours later" starts
const fiveAfter = (base, lo, hi, rand) => (base + 5 * (lo + Math.floor(rand() * (hi - lo + 1)))) % 720;

// De wolf en de zeven geitjes (Grimm, public domain), our own gentle retelling: the wolf finds nobody, falls asleep
// under the tree and runs off into the forest at the sound of a bell. Seven kids, so seven stays seven.
const GEITJES = Object.freeze([
  step(tel('geitjes', 1, 'geitje', 7, 7), num('geitjes', 1, 't2', { a: [1, 6] }, ({ a }) => 7 - a), num('geitjes', 1, 't3', { p: [2, 9] }, ({ p }) => 7 * p, 'euro')),
  step({ kind: 'kleinst', key: k('geitjes', 2, 't1'), thing: 'geitje' }, { kind: 'klokuur', key: k('geitjes', 2, 't2'), vars: { h: [2, 7], d: [3, 4] } }, klok('geitjes', 2, 't3', 't4')),
  step(tel('geitjes', 3, 'klop', 2, 5), num('geitjes', 3, 't2', { a: [2, 9], b: [2, 9] }, plus), num('geitjes', 3, 't3', { a: [2, 5], b: [2, 6] }, keer)),
  step(tel('geitjes', 4, 'poot', 1, 4), num('geitjes', 4, 't2', { n: [3, 7] }, ({ n }) => 2 * n), num('geitjes', 4, 't3', { n: [3, 7] }, ({ n }) => 4 * n)),
  step(tel('geitjes', 5, 'geitje', 3, 7), num('geitjes', 5, 't2', { a: [2, 4], b: [1, '7-a'] }, plus), num('geitjes', 5, 't3', { a: [3, 7], b: [2, 9] }, keer)),
  step(tel('geitjes', 6, 'geitje', 1, 3), num('geitjes', 6, 't2', { a: [1, 3], b: [1, 3] }, ({ a, b }) => 7 - a - b), { ...klok('geitjes', 6, 't3', 't4'), time: (prev, rand) => fiveAfter(at(prev, 1), 6, 12, rand) }),
  step(zelfde('geitjes', 7), { ...klok('geitjes', 7, 't2', 't2'), time: (prev) => (at(prev, 1) + 90) % 720 }, { ...klok('geitjes', 7, 't3', 't4'), time: (prev, rand) => fiveAfter(at(prev, 5), 2, 6, rand) }),
  step(tel('geitjes', 8, 'vogel', 2, 6), { kind: 'klokuur', key: k('geitjes', 8, 't2'), derive: (prev) => ({ h: prev[1].vars.h + 2, d: prev[1].vars.d - 2 }) }, num('geitjes', 8, 't3', { a: [3, 9], b: [2, 6] }, keer)),
  step(tel('geitjes', 9, 'mand', 1, 4), { ...klok('geitjes', 9, 't2', 't2'), time: (prev) => prev[1].answer }, { ...klok('geitjes', 9, 't3', 't4'), time: (prev, rand) => fiveAfter(at(prev, 6), 6, 12, rand) }),
  step(tel('geitjes', 10, 'geitje', 7, 7), num('geitjes', 10, 't2', { a: [2, 4], b: [1, '7-a'] }, plus), num('geitjes', 10, 't3', { a: [2, 9] }, ({ a }) => 7 * a)),
]);

// Punt en de bonenstaak: our telling of the English folk tale (Jack and the Beanstalk) with Punt: the cow sold for
// beans, one night's wait, a stalk of many metres, the castle's gold and the hen with golden eggs; the giant is friendly
// and gives Punt a golden egg (nothing is taken). The way down is its own story (terug).
const BONEN = Object.freeze([
  step(tel('bonen', 1, 'boon', 3, 6), num('bonen', 1, 't2', { a: [2, 9], b: [2, 9] }, plus), num('bonen', 1, 't3', { a: [2, 6], b: [3, 9] }, keer)),
  step(tel('bonen', 2, 'boon', 2, 6), num('bonen', 2, 't2', { a: [6, 15], b: [2, 'a-2'] }, ({ a, b }) => a - b), num('bonen', 2, 't3', { p: [2, 9], n: [2, 9] }, ({ p, n }) => p * n, 'euro')),
  step(zelfde('bonen', 3), num('bonen', 3, 't2', { h: [7, 9], m: [6, 8] }, ({ h, m }) => 12 - h + m), num('bonen', 3, 't3', { g: [8, 12], u: [8, 10] }, ({ g, u }) => g * u, 'meter')),
  step(tel('bonen', 4, 'blad', 3, 7), { ...klok('bonen', 4, 't2', 't2'), time: (prev, rand) => prev[2].vars.m * 60 + (rand() < 0.5 ? 0 : 30) }, { ...klok('bonen', 4, 't3', 't4'), time: (prev, rand) => 6 * 60 + 5 * Math.floor(rand() * 36) }),
  step({ kind: 'hoogst', key: k('bonen', 5, 't1'), thing: 'hoogte' }, num('bonen', 5, 't2', { a: [12, 20], b: [3, 9] }, ({ a, b }) => a - b, 'meter'), num('bonen', 5, 't3', { a: [5, 20], b: [5, 20], c: [5, 20] }, ({ a, b, c }) => a + b + c, 'meter')),
  step(tel('bonen', 6, 'wolk', 2, 6), num('bonen', 6, 't2', { a: [12, 20], b: [3, 'a-2'] }, ({ a, b }) => a - b, 'meter'), num('bonen', 6, 't3', { s: [2, 5], n: [3, 9] }, ({ s, n }) => s * n, 'meter')),
  step(tel('bonen', 7, 'munt', 3, 7), num('bonen', 7, 't2', { a: [2, 10], b: [2, 10] }, plus), num('bonen', 7, 't3', { a: [2, 9], b: [2, 9] }, keer)),
  step(tel('bonen', 8, 'ei', 2, 6), num('bonen', 8, 't2', { a: [2, 9], b: [2, 9] }, plus), num('bonen', 8, 't3', { a: [2, 6], b: [2, 9] }, keer)),
  step(tel('bonen', 9, 'zzz', 2, 5), num('bonen', 9, 't2', { h: [2, 4], m: ['h+2', 'h+6'] }, ({ h, m }) => m - h), { ...klok('bonen', 9, 't3', 't4'), time: (prev, rand) => fiveAfter(at(prev, 3), 24, 48, rand) }),
  step(tel('bonen', 10, 'ei', 1, 3), num('bonen', 10, 't2', { a: [12, 20], b: [5, 'a-2'] }, ({ a, b }) => a - b, 'euro'), num('bonen', 10, 't3', { p: [3, 9], n: [2, 9] }, ({ p, n }) => p * n, 'euro')),
]);

export const STORIES = Object.freeze({
  // De wolf en de zeven geitjes: the questions come from the story; the scene changes stone by stone (no hero walks)
  geitjes: Object.freeze({
    hero: null,
    steps: GEITJES,
    points: Object.freeze([
      [62, 336], [34, 300], [84, 324], [150, 198], [124, 290], [168, 292],
      [222, 290], [276, 290], [42, 268], [78, 232], [170, 336],
    ]),
  }),
  // Het feesttreintje: Blokje drives presents and balloons to Bol's party on the hill; Punt gets on at the windmill
  trein: Object.freeze({
    flag: 'reis-reizen', // parked (Mark, 28 Dec 2026: the stories must be told from beginning to end); off
    hero: 'blokje',
    count: 'cadeau', // what 3-5 count: the presents in the wagon
    colour: 'ballon', // what 3-5 tell by its colour
    points: Object.freeze([
      [46, 322], [122, 324], [198, 324], [274, 316], [320, 250], [262, 206],
      [184, 206], [106, 208], [52, 152], [120, 100], [214, 84],
    ]),
  }),
  // Naar de zee: Bol and Punt drive to the sea with a kite
  auto: Object.freeze({
    flag: 'reis-reizen',
    hero: 'bol',
    count: 'schaap',
    colour: 'emmer',
    points: Object.freeze([
      [314, 326], [238, 326], [162, 326], [88, 320], [42, 262], [98, 212],
      [176, 210], [254, 212], [312, 160], [246, 116], [160, 104],
    ]),
  }),
  // De bonenstaak: Punt climbs a beanstalk to the castle in the clouds, tiptoes past the sleeping giant to the kite
  bonen: Object.freeze({
    hero: 'punt',
    steps: BONEN,
    count: 'boon',
    colour: 'vogel',
    // the market with the cow, the way home, the house at night, the stalk in the morning, up into the clouds, the
    // castle door, the gold, the hen, the giant
    points: Object.freeze([
      [40, 334], [96, 336], [146, 330], [178, 318], [166, 250], [196, 178],
      [276, 140], [222, 126], [164, 126], [110, 128], [60, 130],
    ]),
    // the giant is met at stone 8 (its line and question come there); a wrong answer then makes the giant snore
    giantFrom: 8,
    giantTo: 8, // awake from line 10 on
  }),
  // De bonenstaak: terug naar beneden (release flag 'reis-terug'): the giant woke up and wants to play tag; Punt jumps
  // down the beanstalk, a big jump per right answer, and the giant climbs after, always GIANT_GAP (3) stones behind (never
  // closer: a wrong answer moves nobody, Punt catches breath and the giant waits too). At the bottom the giant climbs back
  // up to the clouds, laughing, and only then Punt saws the stalk through. Nobody is caught, nobody falls.
  terug: Object.freeze({
    hero: 'punt',
    count: 'boon',
    colour: 'vogel',
    flag: 'reis-terug',
    // two stones on the cloud, six on the stalk, three on the grass to Punt's house
    points: Object.freeze([
      [226, 130], [192, 140], [146, 170], [222, 196], [146, 222], [222, 248],
      [148, 274], [216, 300], [168, 336], [118, 338], [70, 336],
    ]),
    giantPoints: Object.freeze([[304, 122], [288, 124], [270, 126]]),
  }),
});
/** How many stones the giant stays behind Punt on the way down (terug): the same after every answer (more at the end, when the giant climbs back up), never fewer. */
export const GIANT_GAP = 3;
/** The giant's place on the way down at step `pos` (terug): GIANT_GAP stones behind Punt. */
export function giantPoint(pos) {
  return wayDown()[giantIndex(pos)];
}
/** The way down as the giant walks it: its three places on the clouds, then Punt's stones. Punt is at `pos + GIANT_GAP`. */
export const wayDown = () => [...STORIES.terug.giantPoints, ...STORIES.terug.points];
/** Where the giant is on the way down: GIANT_GAP behind Punt; at the end back at the castle (index 0), laughing. */
export const giantIndex = (pos) => (pos >= STEPS ? 0 : pos);
/** How far the giant is behind Punt, in stones along the way down (the clouds' two places, then the stalk): Punt is
 *  at `pos + GIANT_GAP` of that way, the giant at `pos`. */
export const giantGap = (pos) => Math.min(pos, STEPS) + GIANT_GAP - giantIndex(pos);
export const STORY_IDS = Object.freeze(['geitjes', 'bonen', 'terug', 'trein', 'auto']); // the menu's order
/** The fairy tales: their questions come from the story (`steps`). */
export const TALES = Object.freeze(STORY_IDS.filter((id) => STORIES[id].steps));

/** The story line's key after a right answer that reaches step `pos` (1..STEPS): a beat, or a plain step on. */
export function lineKey(story, pos) {
  if (pos >= STEPS) return `reis.${story}.end`;
  if (STORIES[story].steps) return `reis.${story}.line${pos + 1}`; // a fairy tale: what happens next, then its question
  if (BEATS.includes(pos)) return `reis.${story}.beat${pos}`;
  return `reis.${story}.step${pos}`; // a line of its own for every stone between the beats
}
/** The story's first line (a fairy tale's first beat, or an old story's start). */
export const startKey = (story) => (STORIES[story].steps ? lineKey(story, 0) : `reis.${story}.start`);
/** The line after a wrong answer at step `pos`: the vehicle waits (on the beanstalk near the giant: the giant snores). */
export function waitKey(story, pos) {
  const s = STORIES[story];
  return s.giantFrom !== undefined && pos >= s.giantFrom && pos <= (s.giantTo ?? STEPS) ? `reis.${story}.snore` : `reis.${story}.wait`;
}
