// What the shell needs to know about Verf mengen (Mixing Paint), without loading the game.
// Free: every round for ages 3-5 (the three primary mixes). Ages 6-7 (drops, white and black, a
// target to match), 8-10 (the colour wheel, tertiary colours, brown), the mixing studio and random
// rounds are part of the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'verf',
  titleKey: 'games.verf',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js): paint, next to Kleurplaten and Tekenen
  freeTiers: Object.freeze(['t1']),
  /** Is this round (`{ tier }`, or `{ studio: true }`) behind the full version? */
  isLocked(round, owned) {
    if (owned) return false;
    if (round.studio) return true;
    return !this.freeTiers.includes(round.tier);
  },
});
