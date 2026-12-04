// What the shell needs to know about Aankleden (Dress Up), without loading the game.
// Free: the three friends, the first pieces of every kind (FREE_ITEMS in catalog.js) and colouring
// your own top, trousers and dress. The full version adds the other pieces (more tops, trousers,
// dresses, hats, wings, tails and shoes). Nothing to finish: every piece goes on and comes off.
import { FREE_ITEMS, ITEM_IDS } from './catalog.js';

export const meta = Object.freeze({
  id: 'aankleden',
  titleKey: 'games.aankleden',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js)
  free: FREE_ITEMS.length,
  total: ITEM_IDS.length,
  /** Is this piece behind the full version? */
  isLocked(itemId, owned) {
    if (owned) return false;
    return !FREE_ITEMS.includes(itemId);
  },
});
