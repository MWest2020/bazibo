// What the shell needs to know about Groeitegels (Grow Tiles), without loading the game.
// Free: the 3 by 3 board with dots for ages 3-5, endless, and Vrij spelen (4 by 4, no goal, never stuck; like
// Elastiekjesbord's Vrij spelen it is free). The 4 by 4 boards with numbers for 6-7 and 8-10 are part of the full
// version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'groei',
  titleKey: 'games.groei',
  group: 'puzzles', // the section on the home screen (GROUPS in js/games.js): a sliding puzzle
  freeAges: Object.freeze(['a3', 'vrij']),
  /** Is this age (`{ age }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    return !this.freeAges.includes(choice.age);
  },
});
