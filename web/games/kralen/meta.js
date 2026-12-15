// What the shell needs to know about Kralenketting (Bead Patterns), without loading the game.
// Free: every round for ages 3-5 (colour patterns). Ages 6-7 (shapes, sizes, a bead missing in the
// middle) and 8-10 (numbers, growing patterns, two things at once) and random rounds are part of the
// full version (the one app-wide purchase).
// With the release flag 'kralen-willekeurig' the random rounds go by age like the rounds: Willekeurig 3-5 is
// free, 6-7 and 8-10 are the full version's (isLocked({ tier }) for both).
export const meta = Object.freeze({
  id: 'kralen',
  titleKey: 'games.kralen',
  group: 'learning', // the section on the home screen (GROUPS in js/games.js): patterns, as in groep 1-2
  freeTiers: Object.freeze(['t1']),
  /** Is this round (`{ tier }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(round.tier);
  },
});
