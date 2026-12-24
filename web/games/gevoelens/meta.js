// What the shell needs to know about Gevoelens (Feelings), without loading the game.
// Free: every round for ages 3-5 (which face fits a little story). Ages 6-7 (the word for a face,
// what helps) and 8-10 (two feelings at once, the feelings thermometer) are part of the full version
// (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'gevoelens',
  titleKey: 'games.gevoelens',
  group: 'learning', // the section with 'secties-v2' off (GROUPS in js/games.js); with it on Dit ben ik (js/section-map.js): Mark, 24 Dec 2026, "Gevoelens is geen wereld"
  freeTiers: Object.freeze(['t1']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
