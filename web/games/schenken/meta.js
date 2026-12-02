// What the shell needs to know about Limonade (Lemonade Pour), without loading the game.
// Free: the 12 levels for ages 3-5 (two to four lemonades). The levels for 6-7 (four to six) and 8-10
// (six to eight) are part of the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'schenken',
  titleKey: 'games.schenken',
  group: 'puzzles', // the section on the home screen (GROUPS in js/games.js)
  freeTiers: Object.freeze(['t1']),
  /** Is this level (`{ tier }`) behind the full version? */
  isLocked(level, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(level.tier);
  },
});
