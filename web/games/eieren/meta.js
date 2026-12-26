// What the shell needs to know about Eieren rapen (Collecting Eggs), without loading the game.
// Free: every round for age 3 (eggs into two baskets by colour and pattern). Age 4 (three baskets) and 4-5 (count the
// eggs into the basket) are part of the full version.
// Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes." / "Bouw alle spellen, achter preview per spel."
export const meta = Object.freeze({
  id: 'eieren',
  titleKey: 'games.eieren',
  group: 'learning', // the section on the home screen (GROUPS in js/games.js); Rekenen with 'secties-v2' (section-map.js)
  freeTiers: Object.freeze(['t1']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
