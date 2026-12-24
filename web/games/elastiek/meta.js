// What the shell needs to know about Elastiekjesbord (Rubber Band Board, id `elastiek`), without loading the game.
// Free: Vrij spelen on both boards, and every "Maak deze vorm na" round for 3-5 (t1). The rounds for 6-7 and 8-10
// are part of the full version (the one app-wide purchase).
export const meta = Object.freeze({
  id: 'elastiek',
  titleKey: 'games.elastiek',
  group: 'learning', // the section with 'secties-v2' off (GROUPS in js/games.js); with it on Puzzels (js/section-map.js): Mark, 24 Dec 2026: "elastiekje is geen rekenen"; all 30 rounds copy a shape or its mirror image, checked by corners with stars (docs/plans/home-sections-2026-12.md)
  freeTiers: Object.freeze(['t1', 'free']),
  /** Is this choice (`{ tier }`: 't1'..'t3', or 'free' for Vrij spelen) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    return !this.freeTiers.includes(choice.tier);
  },
});
