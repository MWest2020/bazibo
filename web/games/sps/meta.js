// What the shell needs to know about Steen, papier, schaar (Rock, Paper, Scissors), without loading
// the game. Free: playing the otter, first to 2 wins (best of 3), with or without the count. The owl
// and the frog (each with a habit an older child can spot) and first to 3 wins (best of 5) are part
// of the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'sps',
  titleKey: 'games.sps',
  group: 'board', // the section on the home screen (GROUPS in js/games.js): a game against someone
  freeFriends: Object.freeze(['otter']),
  freeBest: Object.freeze([3]),
  /** Is this match (`{ friend, best }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    return (choice.friend !== undefined && !this.freeFriends.includes(choice.friend)) || (choice.best !== undefined && !this.freeBest.includes(choice.best));
  },
});
