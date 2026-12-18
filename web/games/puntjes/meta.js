// What the shell needs to know about Verbind de puntjes (id `puntjes`), without loading the game.
// Free: the whole first set, 1 tot 10 (ages 3-5, six pictures). Tot 20, Tot 30, A tot Z and Verder tellen are part of
// the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'puntjes',
  titleKey: 'games.puntjes',
  group: 'learning', // the section on the home screen (GROUPS in js/games.js): counting, the alphabet, counting on in jumps
  freeSets: Object.freeze(['s10']),
  /** Is this picture (`{ set }`) behind the full version? */
  isLocked(pic, owned) {
    if (owned) return false;
    return !this.freeSets.includes(pic.set);
  },
});
