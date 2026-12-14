// What the shell needs to know about Tafels (Times Tables), without loading the game.
// Free: the tables of 1, 2, 5 and 10 (the ones a child learns first). The tables of 3, 4, 6, 7, 8 and
// 9 are part of the full version (the one app-wide purchase).
import { FREE_TABLES } from './rules.js';

export const meta = Object.freeze({
  id: 'tafels',
  titleKey: 'games.tafels',
  group: 'learning', // the section on the home screen (GROUPS in js/games.js)
  freeTables: FREE_TABLES,
  /** Is table `n` behind the full version? */
  isLocked(n, owned) {
    if (owned) return false;
    return !this.freeTables.includes(n);
  },
});
