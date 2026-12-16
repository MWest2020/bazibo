// What the shell needs to know about Code (id `codeer`), without loading the game.
// Free: the whole first set, Volgorde (ages 3-5, 12 puzzles). Appels rapen, Herhalen and Als-dan are part of the full
// version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'codeer',
  titleKey: 'games.codeer',
  group: 'puzzles', // the section on the home screen (GROUPS in js/games.js): a puzzle with cards
  freeSets: Object.freeze(['t1']),
  /** Is this puzzle (`{ set }`) behind the full version? */
  isLocked(puzzle, owned) {
    if (owned) return false;
    return !this.freeSets.includes(puzzle.set);
  },
});
