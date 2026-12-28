// What the shell needs to know about Boerderijgeluiden (Farm Sounds), without loading the game.
// Free: the round for age 3 (three animals to choose from). Age 4 (four) and 5 (five, then six) are part of the full version.
// Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes." / "Bouw alle spellen, achter preview per spel."
export const meta = Object.freeze({
  id: 'geluiden',
  titleKey: 'games.geluiden',
  group: 'learning', // the section on the home screen (GROUPS in js/games.js); Wereld with 'secties-v2' (section-map.js)
  freeTiers: Object.freeze(['t1']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
