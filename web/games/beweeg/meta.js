// What the shell needs to know about Beweegdisco (Move Disco), without loading the game.
// Free: the short session, active and calm, to Disco's two free songs. The long session and Disco's
// other songs come with the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'beweeg',
  titleKey: 'games.beweeg',
  group: 'action', // Mark, 1 Dec 2026: "mag onder actie"; that is the section with 'secties-v2' off. With it on Dit ben ik (js/section-map.js, Mark's "Akkoord" of 24 Dec 2026): the child moves its own body, it plays no music (docs/plans/home-sections-2026-12.md)
  freeLengths: Object.freeze(['short']),
  freeSongs: Object.freeze(['blokjes', 'discobal']),
  /** Is this choice (`{ length }` or `{ song }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    if (choice.length) return !this.freeLengths.includes(choice.length);
    if (choice.song) return !this.freeSongs.includes(choice.song);
    return false;
  },
});
