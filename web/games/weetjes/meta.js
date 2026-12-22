// What the shell needs to know about Weetjeskaarten / Dierenweetjes (Animal facts), without loading the game.
// Free: today's stack for every age (3 cards for 3-5, 5 for 6-7 and 8-10), "Klaar voor vandaag" and its small thing
// to do. The full version (the one app-wide purchase) adds "Kaarten van deze week": the cards of the last seven days
// to look at again, a finite list (#370; Mark's "ja, laat maar een preview zien, op boekenplank", 14 Dec 2026).
import { isOn } from '../../js/release.js';
export const meta = Object.freeze({
  id: 'weetjes',
  titleKey: 'games.weetjes',
  group: 'books', // the section on the home screen (GROUPS in js/games.js): Boekenplank, beside Verhalen's books
  freeParts: Object.freeze(['today']),
  /** Is this part (`{ part: 'today' | 'week' }`) behind the full version? Never while 'boekenplank-gratis' is on (`on`: isOn). */
  isLocked(item, owned, on = isOn) {
    if (owned || on('boekenplank-gratis') === true) return false; // the whole Boekenplank free (Mark, 22 Dec 2026)
    return !this.freeParts.includes(item.part);
  },
});
