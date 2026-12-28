// What the shell needs to know about Boerderijgeluiden (Farm Sounds), without loading the game.
// Free: the first two rounds (3 and 4 animals; ages 3 and 4, 7 of the 8 animals). Age 5 (five, then six) is part of
// the full version (the review of #640: one free round of six questions was too little).
// Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes." / "Bouw alle spellen, achter preview per spel."
export const meta = Object.freeze({
  id: 'geluiden',
  titleKey: 'games.geluiden',
  group: 'learning', // the section on the home screen (GROUPS in js/games.js); Wereld with 'secties-v2' (section-map.js)
  freeTiers: Object.freeze(['t1', 't2']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
