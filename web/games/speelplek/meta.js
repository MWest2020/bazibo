// What the shell needs to know about Speelplek (Play Place), without loading the game.
// Free: the house. The full version (the one app-wide purchase) adds the garden and the street.
// Nothing to finish: free play without a goal, a score or a timer (#369, from the competitor analysis of
// 12 Dec 2026; Mark's "ja, laat maar een preview zien", 14 Dec 2026).
import { SCENE_IDS, FREE_SCENES } from './rules.js';

export const meta = Object.freeze({
  id: 'speelplek',
  titleKey: 'games.speelplek',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js): free play, like Mijn tuintje
  free: FREE_SCENES.length,
  total: SCENE_IDS.length,
  /** Is this place behind the full version? */
  isLocked(sceneId, owned) {
    if (owned) return false;
    return !FREE_SCENES.includes(sceneId);
  },
});
