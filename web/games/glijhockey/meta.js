// What the shell needs to know about Glijhockey (Glide Hockey, id `glijhockey`), without loading the game.
// Free: together on one screen and against Bol, in Rustig (calm), to 3 and to 5, as often as wanted. "Wat sneller"
// (the opt-in quicker puck, like Kleurenkermis's race) and playing to 7 are part of the full version (the one
// app-wide purchase).
export const meta = Object.freeze({
  id: 'glijhockey',
  titleKey: 'games.glijhockey',
  group: 'action', // the section on the home screen (GROUPS in js/games.js): a game of moving, right after Blokkenregen
  freeSpeeds: Object.freeze(['calm']),
  freeTo: Object.freeze([3, 5]),
  /** Is this choice (`{ speed }` and/or `{ to }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    return (choice.speed !== undefined && !this.freeSpeeds.includes(choice.speed)) || (choice.to !== undefined && !this.freeTo.includes(choice.to));
  },
});
