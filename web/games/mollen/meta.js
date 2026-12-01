// What the shell needs to know about Mollentuin (Mole Garden), without loading the game.
// Free: the little 5 by 5 gardens for ages 3-5 (dots instead of numbers), endless. The 7 by 7 and
// 9 by 9 gardens for 6-7 and 8-10 are part of the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'mollen',
  titleKey: 'games.mollen',
  group: 'puzzles', // the section on the home screen (GROUPS in js/games.js): a logic puzzle
  freeAges: Object.freeze(['a3']),
  /** Is this age (`{ age }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    return !this.freeAges.includes(choice.age);
  },
});
