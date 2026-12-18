// What the shell needs to know about Schuifpuzzel (Sliding Puzzle, id `schuif`), without loading the game.
// Free: the 3 by 3 board for ages 3-5, with every picture, endless. The 3 by 3 for 6-7 (shuffled further) and
// the 4 by 4 for 8-10 are part of the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'schuif',
  titleKey: 'games.schuif',
  group: 'puzzles', // the section on the home screen (GROUPS in js/games.js): a picture puzzle, right after Legpuzzel
  freeAges: Object.freeze(['a3']),
  /** Is this age (`{ age }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    return !this.freeAges.includes(choice.age);
  },
});
