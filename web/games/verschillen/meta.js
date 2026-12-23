// What the shell needs to know about Zoek de verschillen (Spot the Difference, id `verschillen`), without loading the
// game. Free: the pictures of the free stories of Verhalen (the same split as Verhalen's own free part: De schildpad en
// de haas, Anansi, Het vrouwtje van Stavoren, De Kamper steur, De hond en het bot, De vos en de raaf), at every age,
// each with new differences every time (Mark's defaults of #529). The pictures of the other stories are part of the
// full version (the one app-wide purchase).
import { meta as verhalen } from '../verhalen/meta.js';

export const meta = Object.freeze({
  id: 'verschillen',
  titleKey: 'games.verschillen',
  group: 'puzzles', // the section on the home screen (GROUPS in js/games.js): a looking puzzle, right after Schuifpuzzel
  freeStories: verhalen.freeStories,
  /** Is this story's picture card (`{ story }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    return !this.freeStories.includes(choice.story);
  },
});
