// What the shell needs to know about DJ-set, without loading the game.
// Free: the first two loops of every track (beat, bass, melody, fun sounds), every slider, and
// recording and playing back a set. The third loop of every track comes with the full version (the
// one app-wide purchase).
export const meta = Object.freeze({
  id: 'dj',
  titleKey: 'games.dj',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js)
  freeLoops: 2, // per track
  /** Is loop n (1..3) of a track behind the full version? Mixing, the sliders and recording never are. */
  isLocked(n, owned) {
    if (owned) return false;
    return n > this.freeLoops;
  },
});
