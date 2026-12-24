// What the shell needs to know about Flipperkast (Pinball, id `flipperkast`), without loading the game.
// Free: the garden table for ages 3-5 (big flippers, a slow ball, the ball saver always on), as often as wanted. The
// sea table (6-7) and the space table (8-10) are part of the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'flipperkast',
  titleKey: 'games.flipperkast',
  group: 'action', // the section on the home screen (GROUPS in js/games.js): a game of moving, right after Glijhockey
  freeAges: Object.freeze(['a3']),
  /** Is this age (`{ age }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    return !this.freeAges.includes(choice.age);
  },
});
