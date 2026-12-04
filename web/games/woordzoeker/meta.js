// What the shell needs to know about Woordzoeker (Word Search), without loading the game.
// Free: every puzzle for ages 4-5 (a 5x5 grid, three picture words, left to right). Ages 6-7, 8-10,
// the top level (backwards too) and random puzzles are part of the full version (the one app-wide
// purchase).
export const meta = Object.freeze({
  id: 'woordzoeker',
  titleKey: 'games.woordzoeker',
  group: 'puzzles', // the section on the home screen (GROUPS in js/games.js): a classic puzzle
  freeTiers: Object.freeze(['t1']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
