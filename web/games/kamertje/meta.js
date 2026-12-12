// What the shell needs to know about Kamertje verhuren, without loading the game.
// Free: the smallest board of each age band (3×3 for 3-5, 6×6 for 6-7, 8×8 for 8-10), playing together and
// the easy and medium computer on them. The full version (the one app-wide purchase) adds the bigger board of
// a band (5×5, 10×10) and the hard computer. Mark's mail of 12 Dec 2026 gave the boards per age.
export const meta = Object.freeze({
  id: 'kamertje',
  titleKey: 'games.kamertje',
  group: 'board', // the section on the home screen (GROUPS in js/games.js)
  freeLevels: Object.freeze([1, 2]),
  freeSizes: Object.freeze(['3x3', '6x6', '8x8']),
  /** Is this game setup behind the full version? `setup`: { size, mode: 'duo'|'cpu', level }. */
  isLocked(setup, owned) {
    if (owned) return false;
    if (!this.freeSizes.includes(setup.size)) return true;
    return setup.mode === 'cpu' && !this.freeLevels.includes(setup.level);
  },
});
