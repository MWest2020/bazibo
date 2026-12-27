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
    giantFrom: 7,
  }),
});
export const STORY_IDS = Object.freeze(Object.keys(STORIES));

/** The story line's key after a right answer that reaches step `pos` (1..STEPS): a beat, or a plain step on. */
export function lineKey(story, pos) {
  if (pos >= STEPS) return `reis.${story}.end`;
  if (BEATS.includes(pos)) return `reis.${story}.beat${pos}`;
  const s = STORIES[story];
  if (s.giantFrom !== undefined && pos >= s.giantFrom) return `reis.${story}.tiptoe`;
  return `reis.${story}.step`;
}
/** The line after a wrong answer at step `pos`: the vehicle waits (on the beanstalk near the giant: the giant snores). */
export function waitKey(story, pos) {
  const s = STORIES[story];
  return s.giantFrom !== undefined && pos >= s.giantFrom ? `reis.${story}.snore` : `reis.${story}.wait`;
}
