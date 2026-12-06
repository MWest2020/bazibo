// What the shell needs to know about Mijn tuintje (My Garden), without loading the game.
// Free: the garden with the first things of every kind (FREE_ITEMS in garden.js) and colouring your
// own flowers. The full version adds the other flowers, bushes, trees, birds, animals and garden
// things. Nothing to finish: every thing can be put in, moved and taken away.
import { FREE_ITEMS, ITEM_IDS, isOwnId, baseOf } from './garden.js';

export const meta = Object.freeze({
  id: 'tuintje',
  titleKey: 'games.tuintje',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js)
  free: FREE_ITEMS.length,
  total: ITEM_IDS.length,
  /** Is this thing behind the full version? (Your own flowers never are; a look, like the female blackbird, is as its thing.) */
  isLocked(itemId, owned) {
    if (owned || isOwnId(itemId)) return false;
    return !FREE_ITEMS.includes(baseOf(itemId));
  },
});
