// What the shell needs to know about Planeten (Planets), without loading the game.
// Free: Het zonnestelsel (tap a planet for its facts) and every round for ages 3-5 (the planets in
// order). Ages 6-7 (big or small, warm or cold, moons) and 8-10 (the jump and the quiz) are part of the
// full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'planeten',
  titleKey: 'games.planeten',
  group: 'learning', // the section on the home screen (GROUPS in js/games.js)
  freeTiers: Object.freeze(['t1']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
