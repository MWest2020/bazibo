// What the shell needs to know about Trekkerroute (Tractor Route), without loading the game.
// Free: every route for ages 6-7 (4 by 4, the three stops, no gates). The bigger fields (5 by 5 to 7 by 7, gates and more stones)
// are part of the full version. Mark's mail of 26 Dec 2026: "Bouw alle spellen, achter preview per spel."
export const meta = Object.freeze({
  id: 'trekker',
  titleKey: 'games.trekker',
  group: 'puzzles', // the section on the home screen (GROUPS in js/games.js); Puzzels with 'secties-v2' too
  freeTiers: Object.freeze(['s1']),
  /** Is this route (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
