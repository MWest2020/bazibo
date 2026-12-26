// What the shell needs to know about Dieren voeren (Feeding the Animals), without loading the game.
// Free: every round for ages 3-4 (which food for this animal?). Ages 4-5 (who eats this?) and 5-7 (count the food
// into the trough) are part of the full version, as in Afval sorteren and Kangoeroe.
// Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes." / "Bouw alle spellen, achter preview per spel."
export const meta = Object.freeze({
  id: 'voeren',
  titleKey: 'games.voeren',
  group: 'learning', // the section on the home screen (GROUPS in js/games.js); Wereld with 'secties-v2' (section-map.js)
  freeTiers: Object.freeze(['t1']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
