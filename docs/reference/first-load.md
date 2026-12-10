# First load

How the website starts, and the numbers (Mark, 7 December 2026: "de pagina laadt nu wel iets
langzamer. In networktab zie ik dat we veel js files laden. wachten we daar op? anders eerst de
learning sectie altijd laden en een spinnertje on pageload?").

## What loads when

0. **The splash** (Mark, 7 Dec 2026, 23:20: "eerste page load in incognito blijft even zwart, dan
   alles nicely ... idee anders eerst het logo te laden zien, kleine spinner en dan de page?"): the
   paper page with the Bazibo mark, before any script, font or the app's styles. `web/index.html`
   says `<meta name="color-scheme" content="light">` (no dark default canvas while the styles are
   on their way) and blocks the first paint only on the tiny `css/splash.css`: `css/style.css`
   (also preloaded) and the 44 games' sheets after it are linked as `media="print"`, so they hold
   back no paint; main.js makes them the page's (`media="all"`) and waits for all of them
   (`stylesIn`: the games' sheets also draw their tiles' pictures) before it lays out and shows the
   tiles. style.css stays first, so a game's rules still win over the shell's. The mark is the home header's (`markSvg()` of `js/logo.js`, written into
   index.html by `tools/gen-preload.mjs`, `npm run tiles`; the test fails when it drifts). A small
   spinner shows only after 300 ms (CSS `animation-delay`, no script; it does not turn with reduced
   motion). main.js fades the splash out (0.2 s) when the tiles are drawn (`hideSplash`, at
   `data-home`), and also when the start fails, so an error card is never behind it. If main.js
   or one of its imports does not come (a browser cancelled it, a connection that dropped), the
   start's safety net takes over (see [When code does not come](#when-code-does-not-come)).
1. **The home screen** (`web/js/main.js` and what it imports): the shell, every game's `meta.js`
   (its section and free part) and `strings.js` (the tile's name, in both languages), and the
   tiles' pictures in one module, `web/js/tile-art.js`. That module is made by
   `tools/gen-tile-art.mjs` (`npm run tiles`) from each game's own art code, the same functions
   main.js called before; `tests/tile-art.test.js` fails when it is stale. Bubbels' and Tekenen's
   tiles are canvases, drawn in the page as before. When the save is read and the tiles are drawn,
   `<html data-home="1">`: from then on a tap works. `web/index.html` lists every one of these
   modules as `<link rel="modulepreload">` (written by `tools/gen-preload.mjs`, also `npm run tiles`;
   the test fails when it is stale), so the browser asks for all of them at once instead of finding
   them import by import, a round trip per level.
2. **A game's code** (`web/games/<id>/<id>.js` and everything it imports, listed in
   `web/js/game-loaders.js`) comes when its tile is tapped (`startGame`), or at idle once the home
   screen is up (`prefetchGames`: in the order of the tiles, two at a time, and no new one starts
   while a tapped game loads). Each game is made and its `init` run once (`loadGame`).
   - A tapped game that is already in opens at once. One that is still coming shows nothing for
     300 ms (no flash for a quick load), then a calm card "Even laden…" / "Loading…" with three
     slowly pulsing dots (still dots with reduced motion) and Terug; the game opens when it is in,
     unless the child went back or elsewhere, tapped another tile, or another card opened (the
     gate, a code) meanwhile; the Android back button in the first 300 ms undoes the tap. No update
     reload happens in between. A game whose data did not load (Bubbels' levels, Dogudoku's
     puzzles) says so itself when it opens, never at idle over another screen.
   - A game whose code does not come is asked once more at once (`loadCode`); when that fails too
     (a first visit that went offline) it says so: "Dit spel kon niet laden. Is er internet? Probeer
     het nog eens." with Opnieuw, which loads it again in this page (never a reload: a game the child
     is in stays as it is), and Terug.
3. **When every game is in:** the service worker registers (`registerWorker`), and only then
   `<html data-ready="1">` (the smoke test waits for it, and the test hook `window.__bubbels` with
   `?test` is set just before). The worker's precache (`web/sw.js`, at most 6 requests at a time,
   #228) so never competes with the home screen or a tapped game, and finds most files in the
   browser's HTTP cache. It still caches every file of every game: after the first visit everything
   works offline, as before.

The smoke test (`?test`) loads every game at once instead of at idle, so its parts start as before.
The smoke part `fastload` checks the player's path without `?test`: no game code before
`data-home`, every tile with its picture, no card in the first 150 ms, the loading card for a held
back game, Terug on it, the worker only after `data-ready`, an offline start and a tap after the
first visit, and the failure card with Opnieuw (in the page). The smoke part `herstart` checks the
safety net below.

## When code does not come

Issue #221; Mark, 10 Dec 2026: "Bouwen. geen risico en better quality zou de default moeten zijn.
Kind verliest huidig spel dan niet?" Now and then a browser cancels some module scripts of a start
(Chromium, scripts served by the service worker: `net::ERR_ABORTED`, found in CI, #245) or a
connection drops one. Two nets, one release flag (`herstart-vangnet`, `true`; kill switch
`kill=herstart-vangnet` puts back the behaviour of before):

- **At the start**, before `data-home` (no game can be open yet): `web/js/herstart.js`, a classic
  script in the head (it runs even when the modules do not), reloads the page **once** when a
  script fails to load (its `error` event), when a "Failed to fetch dynamically imported module" or
  `ChunkLoadError` goes unhandled, or when main.js has not started after 20 s with the splash still
  up (main.js sets `data-boot` as soon as it runs). Once per session: `sessionStorage`
  `bazibo-herstart`; without sessionStorage it never reloads by itself, so it can never loop. After
  that one try it shows a calm card on the splash, "Even geduld · Bazibo kon niet goed starten.
  Probeer het nog eens." with **Opnieuw proberen** (EN Try again, DE Nochmal versuchen; its own three
  lines, since `t()` may be what did not load), styled by `css/splash.css`; the app behind it is inert
  and hidden from screen readers meanwhile. A start that comes after all takes the splash and the card
  away and gives the app back (`hideSplash`). The flag is asked of `release.js` (next to herstart.js,
  `document.currentScript`) for at most 3 s: a stalled connection does not hold the net. When main.js
  already took the splash away (a start that failed with its own card) herstart.js shows nothing.
- **During play**, from `data-home` on, herstart.js does nothing at all. A game's code that does not
  come (a tile, Aankleden's "Naar Tekenen", the loading at idle) is asked once more at once (today's
  Chromium and Firefox fetch a failed module again on a new import; checked 10 Dec 2026), then the
  "Opnieuw" card, whose Opnieuw loads it again in the page. The page is never reloaded during play,
  so the game the child is in and everything it holds stay as they are; saves are kept anyway. Only
  for a browser that keeps a failed module for the page (not seen in Chromium or Firefox; WebKit not
  checked), a second Opnieuw for the same game tapped on the home screen, where no game is open (the
  same calm moment as the update reload), starts anew.

So a child never loses a game in progress: the only automatic reload happens before the home screen
works, when no game can be open, and nothing in a game reloads the page. `tests/herstart.test.js` (the
guard: once per session, never after `data-home`, the card, the kill switch; the retry; main.js's
Opnieuw), smoke part `herstart` (a startup module aborted in the first start: one reload, a good
second start; aborted in every start: one reload, then the card at 390x844 and 320x568 in English
and German, axe, its button; a hanging module and the 20 s backstop shortened with
`__baziboHerstartMs`, and nothing with the flag off; Tekenen's code aborted while Bol is dressed in
Aankleden: the card over the game, Terug, the game going on, Opnieuw opening Tekenen in the same page).

## Measured

`tools/load-timing.py`: a fresh headless Chromium (empty cache, no worker yet) at 390x844, the
network at Chrome DevTools' "Slow 4G" (562.5 ms latency, 1.44 Mbit/s down) and the CPU slowed 4x.
"First paint" is the first contentful paint (after: the splash's mark; before: the empty home
header); "first tile": the first home tile on screen with its name; the JS counts and kilobytes are
what the page fetched until then (transferred: compressed on Cloudflare Pages, uncompressed from the
local Python server, so compare a site with itself, not with the other).

| 7 Dec 2026 | first paint | first tile | JS requests before it | JS KB before it | every game in (`data-ready`) |
| --- | --- | --- | --- | --- | --- |
| acceptance site, before (main `b567d8d`, median of 3) | - | 13.2 s | 303 | 1277 | 13.8 s |
| bazibo.nl on Cloudflare Pages, before (8b48b08, median of 2) | 3.1 s | 13.3 s | 295 | 1322 | 13.8 s |
| PR preview, after (#250, `5578cb5`, median of 3) | **2.0 s** (the splash) | **6.1 s** | **132** | **368** | 38.7 s |
| local `web/`, before | - | 43.3 s | 312 | 3538 | 44.0 s |
| local `web/`, after | 1.9 s (the splash) | 16.4 s | 132 | 1048 | 61.4 s |

Filmstrips, every 0.5 s until the tiles (black: nothing painted yet, what a phone in dark mode
shows then): [before, bazibo.nl](../design/shots/first-load/voor-bazibo-nl.png) (black until 3 s,
then the header without logo or tiles until 13 s) and [after, the PR preview](../design/shots/first-load/na-preview.png)
(the mark on paper from 2 s, a spinner from 2.5 s, the tiles at 6 s).

What held the first paint back: every stylesheet (style.css and the 44 games' sheets) blocked it, and
on the first try with the splash the 131 modulepreloads shared the slow line with the splash's own
two files (splash.css came at 3.3 s). Now the app's sheets are print media until main.js (they block
no paint) and the modulepreloads have `fetchpriority="low"`: splash.css comes at 1.8 s. About 2 s is
close to the floor on Slow 4G: the connection itself (DNS, TCP, TLS) and the page take that long.

Before, the home screen waited for all 44 games' code (311 modules, 3.5 MB uncompressed), because
main.js imported every game. After, it waits for the shell, the names, the pictures and style.css
only: on Cloudflare the first tile comes 54% sooner (13.3 s to 6.1 s on Slow 4G) with 72% fewer
kilobytes of JavaScript, and the splash replaces the black screen from 2 s. "Every game in" is later
on purpose: the games load at idle after the first tile, two at a time (a tapped game first), and the
service worker only after them.

Not done here: a game's `strings.js` stays in the first load (the tile's name needs a few of its
keys; splitting the names out would touch every game's strings), and so does `transfer-ui.js` with
its QR code library.

Run it again:

```sh
uv run --with playwright python tools/load-timing.py                                   # local web/
uv run --with playwright python tools/load-timing.py https://bazibo-accept.pages.dev/  # acceptance
```

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

**First load** (Mark, 7 Dec 2026: "we laden veel js files. wachten we daar op?";
[first load](first-load.md)): main.js imports no game's code. The home screen needs
only the shell, each game's `meta.js` and `strings.js`, and the tiles' pictures in `web/js/tile-art.js`
(written by `tools/gen-tile-art.mjs`, `npm run tiles`, from each game's own art), all of them
preloaded by `<link rel="modulepreload">` in `index.html` (`tools/gen-preload.mjs`, also `npm run
tiles`); `tests/tile-art.test.js` fails when either is stale: run it after changing a tile's art or
main.js's imports, then `npm run stamp`. `data-home` on
`<html>` means a tap works (and main.js fades out the splash of `index.html`: the mark on paper from
`css/splash.css`, the only stylesheet that blocks the first paint: `style.css` and the games' sheets
are `media="print"` until main.js makes them the page's and waits for them, `stylesIn`; a spinner only after 300 ms); a game's code (`web/js/game-loaders.js`) comes on its tile's tap
(`startGame`: a calm "Even laden…" card only after 300 ms) or at idle (`prefetchGames`); then the
service worker registers, then `data-ready` (every game in; the smoke test waits for it and loads
everything at once with `?test`). A new game adds a line to `game-loaders.js`, its tile picture to
`tools/gen-tile-art.mjs` and its extras (sound, the gate) to `shellFor` in main.js.

**When code does not come** (issue #221; Mark, 10 Dec 2026: "Bouwen. geen risico en better quality zou
de default moeten zijn. Kind verliest huidig spel dan niet?"; [first load](first-load.md#when-code-does-not-come)):
a child never loses a game in progress. Before `data-home` only, `web/js/herstart.js` (a classic script
in the head, before main.js) reloads a start whose script did not load (an `error` event, an unhandled
"Failed to fetch dynamically imported module" / `ChunkLoadError`, or main.js not running after 20 s with
the splash up; main.js sets `data-boot`) exactly once per session (`sessionStorage` `bazibo-herstart`;
none without it), then shows a calm card on the splash with "Opnieuw proberen". From `data-home` on it
does nothing. A game's code that does not come is asked once more at once (`loadCode` in
`game-loaders.js`), then the "Opnieuw" card, which loads it again in the page: never a reload from a
game (only a second Opnieuw for the same game on the home screen starts anew, for a browser that keeps a
failed module). The card's three lines are the one exception to `t()` (i18n.js may be what failed). Release flag `herstart-vangnet` (`true`, built as quality by default; only a kill switch).
Tests: `tests/herstart.test.js`, smoke part `herstart`. Keep any new `location.reload()` out of play.
