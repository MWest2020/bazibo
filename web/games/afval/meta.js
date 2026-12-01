// What the shell needs to know about Afval sorteren (Sort the Rubbish), without loading the game.
// Free: every round for ages 3-5 (three bins). Ages 6-7 (all the bins at home) and 8-10 (tricky
// things and back to the shop) are part of the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'afval',
  titleKey: 'games.afval',
  group: 'learning', // the section on the home screen (GROUPS in js/games.js)
  freeTiers: Object.freeze(['t1']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
