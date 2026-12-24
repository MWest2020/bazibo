// What the shell needs to know about Code (id `codeer`), without loading the game.
// Free: the whole first set, Volgorde (ages 3-5, 12 puzzles). Appels rapen, Herhalen and Als-dan are part of the full
// version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'codeer',
  titleKey: 'games.codeer',
  group: 'learning', // the section with 'secties-v2' off (GROUPS in js/games.js): Leren, a first taste of coding next to Egeltje; with it on Rekenen (js/section-map.js): Mark, 16 Dec 2026, "learning of actie, niet echt een puzzel", every arrow one step on a grid (docs/plans/home-sections-2026-12.md)
  // (Mark's mail of 16 Dec 2026: "Het is voor mij learning of actie, niet echt een puzzel"; it was in Puzzels)
  freeSets: Object.freeze(['t1']),
  /** Is this puzzle (`{ set }`) behind the full version? */
  isLocked(puzzle, owned) {
    if (owned) return false;
    return !this.freeSets.includes(puzzle.set);
  },
});
