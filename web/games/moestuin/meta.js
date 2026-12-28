// What the shell needs to know about Moestuin (Vegetable Garden), without loading the game.
// Free: every round for ages 4-5 (m1: one vegetable sown, watered and harvested, then beds and pictures). Ages 5-6 (m2)
// and 6-7 (m3), the mixed garden jobs, are part of the full version. The first version's t1-t3 are retired (rules.js).
// Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes." / "Bouw alle spellen, achter preview per spel."
export const meta = Object.freeze({
  id: 'moestuin',
  titleKey: 'games.moestuin',
  group: 'learning', // the section on the home screen (GROUPS in js/games.js); Wereld with 'secties-v2' (section-map.js)
  freeTiers: Object.freeze(['m1']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
