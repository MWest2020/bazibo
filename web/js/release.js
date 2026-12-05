// Release flags: a game that is merged (and on the acceptance site) but not yet live on Mark's word.
// A game set to false here keeps its code, its tests and its docs, but players never see it: no
// home tile, no way in (main.js only opens what a tile shows, and a starred id stays stored but is
// not shown), and its line on the parents' pages Plannen / Roadmap (`data-release="<id>"`, shipped
// `hidden`) stays hidden. Turning a game on is one line: `verf: true` (or the line removed).
// Before hiding another game: its draw...Tile() in main.js must allow for a missing tile (as
// drawVerfTile does), or the start of the app throws.
// The smoke test forces a flag on with ?test and `window.__baziboRelease` (main.js), so a hidden
// game is still played start to finish in CI and does not rot.
// A flag is a game id, or `<game>-<part>` for a new part of a live game that the game itself hides
// (it gets `released` from main.js).
export const RELEASE = Object.freeze({
  verf: false, // Verf mengen (#195): waits for Mark's "live"
  'aankleden-print': false, // Aankleden, Uit mijn tekeningen (#206; its reading asked in #204): waits for Mark's "live"
});

/** Whether game `id` is shown to players: every game is, unless its flag is false. */
export const released = (id, flags = RELEASE) => flags[id] !== false;

/** On a parents' page: shows each `data-release` block of a released game; the rest stay hidden. */
export function showReleased(doc, flags = RELEASE) {
  if (!doc) return 0;
  let shown = 0;
  for (const el of doc.querySelectorAll('[data-release]')) {
    el.hidden = !released(el.dataset.release, flags);
    if (!el.hidden) shown += 1;
  }
  return shown;
}
