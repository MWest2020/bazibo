// What the shell needs to know about Zo zit dat (That's how), without loading the game.
// Free: the first set of each theme (Een huis bouwen, Je lijf), at every age, with its end card. The full version
// (the one app-wide purchase) adds the other sets (Van graan tot brood), in the menu's fold
// (docs/plans/designs-2026-12.md, part 1; Mark's defaults in #513: its own tile on the Boekenplank).
import { isOn } from '../../js/release.js';
export const meta = Object.freeze({
  id: 'uitleg',
  titleKey: 'games.uitleg',
  group: 'books', // the Boekenplank, beside Verhalen's books and Dierenweetjes
  freeParts: Object.freeze(['huis', 'lijf']), // cards.js FREE_SETS: the first set of each theme (tests/uitleg.test.js)
  /** Is this set (`{ set: 'huis' | 'lijf' | 'brood' }`) behind the full version? Never while 'boekenplank-gratis' is on (`on`: isOn). */
  isLocked(item, owned, on = isOn) {
    if (owned || on('boekenplank-gratis') === true) return false; // the whole Boekenplank free (Mark, 22 Dec 2026)
    return !this.freeParts.includes(item.set);
  },
});
