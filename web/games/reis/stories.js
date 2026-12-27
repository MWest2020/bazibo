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

export const STORIES = Object.freeze({
  // Het feesttreintje: Blokje drives presents and balloons to Bol's party on the hill; Punt gets on at the windmill
  trein: Object.freeze({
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
    count: 'boon',
    colour: 'vogel',
    points: Object.freeze([
      [178, 332], [160, 304], [200, 276], [160, 248], [200, 220], [162, 192],
      [198, 166], [276, 140], [204, 130], [144, 128], [86, 128],
    ]),
    // from this step on the giant is near: a wrong answer makes the giant snore and turn over
    giantFrom: 8,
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
    points: Object.freeze([
      [200, 150], [146, 170], [218, 188], [142, 206], [220, 224], [144, 244],
      [222, 262], [146, 280], [220, 298], [150, 316], [190, 334],
    ]),
    // where the giant is, GIANT_GAP stones behind Punt: three places on the clouds by the castle, then Punt's own stones
    giantPoints: Object.freeze([[300, 122], [266, 124], [232, 126]]),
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
export const STORY_IDS = Object.freeze(Object.keys(STORIES));

/** The story line's key after a right answer that reaches step `pos` (1..STEPS): a beat, or a plain step on. */
export function lineKey(story, pos) {
  if (pos >= STEPS) return `reis.${story}.end`;
  if (BEATS.includes(pos)) return `reis.${story}.beat${pos}`;
  return `reis.${story}.step${pos}`; // a line of its own for every stone between the beats
}
/** The line after a wrong answer at step `pos`: the vehicle waits (on the beanstalk near the giant: the giant snores). */
export function waitKey(story, pos) {
  const s = STORIES[story];
  return s.giantFrom !== undefined && pos >= s.giantFrom ? `reis.${story}.snore` : `reis.${story}.wait`;
}
