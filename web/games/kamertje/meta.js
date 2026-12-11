// What the shell needs to know about Kamertje verhuren, without loading the game.
// Free, as in Vier op een rij: the three smallest boards (2×2, 3×3 and 4×4 boxes), playing together
// and the easy and medium computer on them. The full version (the one app-wide purchase) adds the
// big boards (5×5 and 6×6) and the hard computer.
export const meta = Object.freeze({
  id: 'kamertje',
  titleKey: 'games.kamertje',
  group: 'board', // the section on the home screen (GROUPS in js/games.js)
  freeLevels: Object.freeze([1, 2]),
  freeSizes: Object.freeze(['2x2', '3x3', '4x4']),
  /** Is this game setup behind the full version? `setup`: { size, mode: 'duo'|'cpu', level }. */
  isLocked(setup, owned) {
    if (owned) return false;
    if (!this.freeSizes.includes(setup.size)) return true;
    return setup.mode === 'cpu' && !this.freeLevels.includes(setup.level);
  },
});
