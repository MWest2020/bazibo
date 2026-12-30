// What the shell needs to know about Xylofoon, without loading the game.
// Free: the wooden xylophone, in free play and in Echo (Naspelen). The metal one (Klokkenspel), in both, comes with the
// full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'xylofoon',
  titleKey: 'games.xylofoon',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js): an instrument, after Piano
  freeInstruments: Object.freeze(['hout']),
  /** Is this instrument (`{ instrument }`) behind the full version? Playing the wooden one is never locked. */
  isLocked(choice, owned) {
    if (owned) return false;
    return !this.freeInstruments.includes(choice?.instrument);
  },
});
