// What the shell needs to know about Aankleden (Dress Up), without loading the game.
// Free: the three friends, the first pieces of every kind (FREE_ITEMS in catalog.js) and colouring
// your own top, trousers and dress. The full version adds the other pieces (more tops, trousers,
// dresses, hats, wings, tails and shoes). Nothing to finish: every piece goes on and comes off.
import { FREE_ITEMS, ITEM_IDS, GROW_PIECES } from './catalog.js';
import { isOn } from '../../js/release.js';
import { loadGrowDone, loadGrowOn } from '../../js/storage.js';
import { readOn } from '../../js/groeibeloning.js';

/** A piece a child grows (Groeiend plantje of diertje) shows once it was grown on this device, while its flag is on and
 *  a parent has not switched it off (Uit: every game as before; kept in the save, back when switched on). */
export const grownHere = (itemId) => !!GROW_PIECES[itemId] && isOn('ouders-groeien') && readOn(loadGrowOn()) && loadGrowDone().includes(GROW_PIECES[itemId]);

export const meta = Object.freeze({
  id: 'aankleden',
  titleKey: 'games.aankleden',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js)
  free: FREE_ITEMS.length,
  total: ITEM_IDS.length - Object.keys(GROW_PIECES).length, // the grown pieces are not part of what can be bought
  /** Is this piece behind the full version? */
  isLocked(itemId, owned) {
    if (GROW_PIECES[itemId]) return !grownHere(itemId); // never bought: hidden (kept, not drawn) until grown
    if (owned) return false;
    return !FREE_ITEMS.includes(itemId);
  },
});
