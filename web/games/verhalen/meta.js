// What the shell needs to know about Verhalen (Stories), without loading the game.
// Free: the first two stories of every shelf: De schildpad en de haas and Anansi en de pot vol slimme ideeën,
// and on Uit de Lage Landen (flag verhalen-lage-landen) Het vrouwtje van Stavoren and De Kamper steur (Mark's
// "deels betaald. deels vrij", 11 Dec 2026). The other stories are part of the full version (the one app-wide
// purchase). Nothing to win: a story is read page by page, at the child's own pace.
export const meta = Object.freeze({
  id: 'verhalen',
  titleKey: 'games.verhalen',
  group: 'books', // the section on the home screen (GROUPS in js/games.js): Boekenplank, its own section (Mark's mail of 10 Dec 2026)
  freeStories: Object.freeze(['schildpad', 'anansi', 'stavoren', 'steur']),
  /** Is this story (`{ story }`) behind the full version? */
  isLocked(item, owned) {
    if (owned) return false;
    return !this.freeStories.includes(item.story);
  },
});
