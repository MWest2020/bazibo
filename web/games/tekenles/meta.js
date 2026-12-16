// What the shell needs to know about Leren tekenen (Learn to draw), without loading the game.
// Free: the first six drawings (FREE_LESSONS); the other fourteen are part of the full version.
import { FREE_LESSONS, isFree } from './ids.js'; // not lessons.js: the drawings load with the game

export const meta = Object.freeze({
  id: 'tekenles',
  titleKey: 'games.tekenles',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js), beside Tekenen
  free: FREE_LESSONS,
  /** Is drawing `id` behind the full version? */
  isLocked(id, owned) {
    return !owned && !isFree(id);
  },
});
