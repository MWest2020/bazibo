// What the shell needs to know about Kleurvanger (Colour Catcher), without loading the game.
// An outdoor game for ages 3-5: one device on a bench or in a parent's hand gives big high-contrast
// colours and warm acoustic cues while kids run outside to touch something of that colour.
// Free: the short and standard rounds (about 1.5 and 2.5 minutes) with the four main outdoor colours
// (green, yellow, blue, red) at either pace. The long round and two extra nature colours (orange, brown)
// come with the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'kleurvanger',
  titleKey: 'games.kleurvanger',
  group: 'action', // with 'sectie-buitenspelen' on: Buitenspelen (js/section-map.js)
  freeLengths: Object.freeze(['short', 'medium']),
  freeColours: Object.freeze(['groen', 'geel', 'blauw', 'rood']),
  /** Is this choice (`{ length }` or `{ colour }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    if (choice?.length) return !this.freeLengths.includes(choice.length);
    if (choice?.colour) return !this.freeColours.includes(choice.colour);
    return false;
  },
});
