// What the shell needs to know about Blokkenregen (Block Rain), without loading the game.
// Free: the rounds for ages 3-5 (twos and threes in a narrow well), endless. The bigger wells and
// shapes for 6-7 and 8-10 are part of the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'blokken',
  titleKey: 'games.blokken',
  group: 'action', // the section on the home screen (GROUPS in js/games.js): shapes that fall
  freeAges: Object.freeze(['a3']),
  /** Is this age (`{ age }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    return !this.freeAges.includes(choice.age);
  },
});
