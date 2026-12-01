// What the shell needs to know about Disco, without loading the game.
// Free: the whole disco (every dancer, move, light and the confetti) with the first two songs. The
// other songs come with the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'disco',
  titleKey: 'games.disco',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js)
  freeSongs: Object.freeze(['blokjes', 'discobal']),
  /** Is this song behind the full version? Dancing, the lights and the confetti are never locked. */
  isLocked(songId, owned) {
    if (owned) return false;
    return !this.freeSongs.includes(songId);
  },
});
