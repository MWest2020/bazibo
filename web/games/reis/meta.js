// What the shell needs to know about Verhaalreis (Story Trip), without loading the game.
// Free: De wolf en de zeven geitjes, every age. Punt en de bonenstaak and the way down are part of the full version
// (the train and the car are parked behind 'reis-reizen'). Mark in chat, 27 Dec 2026: "for bazibo a game that progresses on each right answer. like a train or
// car. with an actual story." (docs/plans/verhaalreis-2026-12.md)
import { isOn } from '../../js/release.js';

export const meta = Object.freeze({
  id: 'reis',
  titleKey: 'games.reis',
  group: 'books', // the section on the home screen (GROUPS in js/games.js): Boekenplank, also with 'secties-v2' (section-map.js); Mark's mail of 28 Dec 2026, 19:24: "story trip on bookshelf imho" (it was in Rekenen while it was a quiz beside a map)
  freeStories: Object.freeze(['geitjes']),
  /** Is this trip (`{ story }`) behind the full version? */
  isLocked(round, owned, on = isOn) {
    if (owned || on('boekenplank-gratis') === true) return false; // the whole Boekenplank free (Mark, 22 Dec 2026): Verhaalreis stands on it
    return !this.freeStories.includes(round.story);
  },
});
