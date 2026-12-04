// What the shell needs to know about Zweedse puzzel (Picture Crossword), without loading the game.
// Free: the mini puzzles for ages 4-5 (two three-letter words) and the first two puzzles for 6-7.
// The rest of 6-7, ages 8-10 and random puzzles are part of the full version (the one app-wide
// purchase).
export const meta = Object.freeze({
  id: 'zweeds',
  titleKey: 'games.zweeds',
  group: 'puzzles', // the section on the home screen (GROUPS in js/games.js): a classic puzzle
  freeTiers: Object.freeze(['t1']),
  freeRounds: Object.freeze(['t2-1', 't2-2']),
  /** Is this round (`{ tier, id }`; random play has no id) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    if (this.freeTiers.includes(round.tier)) return false;
    return !(round.id && this.freeRounds.includes(round.id));
  },
});
