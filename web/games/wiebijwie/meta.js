// What the shell needs to know about Wie hoort bij wie? (Who Belongs to Whom?), without loading the game.
// Free: every round for age 3 (three pairs). Age 4 (four pairs) and 5 (six pairs) are part of the full version.
// Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes." / "Bouw alle spellen, achter preview per spel."
export const meta = Object.freeze({
  id: 'wiebijwie',
  titleKey: 'games.wiebijwie',
  group: 'puzzles', // the section on the home screen (GROUPS in js/games.js); Puzzels with 'secties-v2' too
  freeTiers: Object.freeze(['t1']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
