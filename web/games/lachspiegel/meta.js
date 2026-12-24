// What the shell needs to know about Lachspiegel (Funny Mirror), without loading the game.
// Free: three effects (Pudding, Ballonhoofd, Golven). The full version (the one app-wide purchase) adds the
// other four (Deukje, Elastiek, Tweeling, Draaikolk). Mark's mail of 12 Dec 2026: "Een speleltjes in Bazibo met
// een lachspeigel. Dus gebruik van camrea, geen foto's opslaan nog."; his "ja, laat maar een preview zien" (#371).
//
// Website only for now (`webOnly`): the apps never show it, whatever its release flag says, because the iOS
// app's camera text (NSCameraUsageDescription) names only the QR code of Voortgang overzetten and a new text
// needs a store release (docs/games/lachspiegel.md#website-only). games.js `shownHere` applies it.
export const meta = Object.freeze({
  id: 'lachspiegel',
  titleKey: 'games.lachspiegel',
  group: 'creative', // the section with 'secties-v2' off (GROUPS in js/games.js): free play, like Papegaai and Tekenen; with it on Dit ben ik (js/section-map.js): the child's own face
  webOnly: true,
  freeEffects: Object.freeze(['wiebel', 'bol', 'golf']),
  /** Is this effect behind the full version? */
  isLocked(effectId, owned) {
    if (owned) return false;
    return !this.freeEffects.includes(effectId);
  },
});
