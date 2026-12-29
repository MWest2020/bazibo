// What the shell needs to know about Stapeltjes (Tile Stacks, id `stapeltjes`), without loading the game.
// Free: the flat stacks for ages 3-5, every layout, endless. The two-layer stacks for 6-7 and 8-10 are part of the
// full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'stapeltjes',
  titleKey: 'games.stapeltjes',
  group: 'puzzles', // the section on the home screen (GROUPS in js/games.js): a picture puzzle, after Paartjes
  freeAges: Object.freeze(['a3']),
  /** Is this age (`{ age }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    return !this.freeAges.includes(choice.age);
  },
});
