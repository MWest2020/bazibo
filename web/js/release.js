// Release flags: a game that is merged (and on the acceptance site) but not yet live on Mark's word.
// A game set to false here keeps its code, its tests and its docs, but players never see it: no
// home tile, no way in (main.js only opens what a tile shows, and a starred id stays stored but is
// not shown), and its line on the parents' pages Plannen / Roadmap (`data-release="<id>"`, shipped
// `hidden`) stays hidden. Turning a game on is one line: `verf: true` (or the line removed).
// Any game can be hidden: main.js draws every tile through tileArt(), which allows for a missing tile
// (tests/kill-flag.test.js checks it).
// The kill switch (promote.yml, input `kill`; docs/how-to/web-release.md#kill-a-flag) switches one
// flag here off in production within minutes, without the smoke test: tools/kill-flag.mjs writes
// `false` and nothing else, so keep this block one flag per line, `name: true|false,`.
// The smoke test forces a flag on with ?test and `window.__baziboRelease` (main.js), so a hidden
// game is still played start to finish in CI and does not rot.
// A flag is a game id, or `<game>-<part>` for a new part of a live game, which the code of that part
// checks with isOn().
export const RELEASE = Object.freeze({
  verf: true, // Verf mengen (#195): Mark's "live" 5 Dec 2026
  'aankleden-print': true, // Aankleden, Uit mijn tekeningen (#206): Mark's "live" 5 Dec 2026
  'aankleden-friend': true, // the dressed-up friend in Disco, Beweegdisco and on 3 end cards (#207): Mark's "live" 5 Dec 2026
  'home-favorieten': false, // Mijn spelletjes (a part of the home screen) (#194): off again on Mark's word, 6 Dec 2026 ("Haal favoriete weg van de site, asap. Het is buggy. We testen het later.")
  'tekenen-tools': false, // Tekenen's Verfemmer and Gladde lijnen (#210): wait for Mark's "live"
  'tuintje-nacht': false, // Mijn tuintje, the night garden (playtest 5 Dec 2026): waits for Mark's "live"
  'tuintje-merel': false, // Mijn tuintje, a female blackbird half of the time: waits for Mark's "live"
  'tuintje-zwemmen': false, // Mijn tuintje, the duck swims on the pond: waits for Mark's "live"
  'afval-meer': false, // Afval sorteren, more things for 3-5 (Mark's playtest, 5 Dec 2026): waits for Mark's "live"
  // Winkeltje, Mark's playtest of 5 Dec 2026: off for players until Mark says "live" (the acceptance
  // site and previews get them once the test-build flag value lands, #209)
  'winkel-briefjes': false, // the notes of 5 and 20 in more rounds (3-5 pays with a note of 5, change for a note of 20)
  'winkel-dollar': false, // the money setting in the menu: euros or US dollars
  'kleuren-foto': false, // Kleurplaten, Van een foto (Mark's assignment of 4 Dec 2026): waits for Mark's check on acceptance and his "live"
});

/** Whether game `id` is shown to players: every game is, unless its flag is false. */
export const released = (id, flags = RELEASE) => flags[id] !== false;

let current = RELEASE;
/** main.js: the flags of this page (RELEASE, or with ?test the smoke test's own on top). */
export function useFlags(flags) {
  current = flags && typeof flags === 'object' ? flags : RELEASE;
}
/** Whether a game or a part of one is on for players now (the flags main.js set, else RELEASE). */
export const isOn = (id) => released(id, current);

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
