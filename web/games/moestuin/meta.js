// What the shell needs to know about Moestuin (Vegetable Garden), without loading the game.
// Free: every round for ages 4-5 (one bed: sow, water, harvest). Ages 5-6 (which bed needs this?) and 6-7 (the steps
// in order) are part of the full version.
// Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes." / "Bouw alle spellen, achter preview per spel."
export const meta = Object.freeze({
  id: 'moestuin',
  titleKey: 'games.moestuin',
  group: 'learning', // the section on the home screen (GROUPS in js/games.js); Wereld with 'secties-v2' (section-map.js)
  freeTiers: Object.freeze(['t1']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
