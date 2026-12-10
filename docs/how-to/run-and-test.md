# Run and test

## Run

```sh
python3 -m http.server 8080 --directory web
# open http://127.0.0.1:8080/
```

No build step and no dependencies at runtime. Opening `index.html` straight from disk does not
work, because ES modules and service workers need http.

## Test

```sh
npm test                                         # node --test: grid, shots, levels, sw cache, gate, purchase, i18n, save data
uv run --with playwright python tests/smoke.py   # serves web/, plays in NL and EN, screenshots in shots/
uv run --with playwright python tests/smoke.py offers   # only the end-of-free-part offers (bubbels: Bubbels alone)
```

The smoke test uses the headless Chromium at the path in `CHROME` (default: the Playwright
cache on the dev machine, else Playwright's own browser) and fails on page errors or on any
request outside the local server. It also checks that the web offer shows only OK to the child, that the end
of the free levels leads to the offer, walks through the parental gate in both languages, switches
the language in settings, checks that a returning player keeps their progress, and opens the
privacy and terms pages. A name after `smoke.py` runs only that part: `partner` (`partner_app`: a stand-in partner app, the partner flavour's `js/partner-build.js` with its full version built in: every game's first screen with nothing locked, nothing to buy or enter, the partner's line in Over Bazibo, no request outside the app, no page error, and the same file on the website opening nothing; [partner APK](partner-apk.md)), `tekenen` (with `tekenen_bucket` alone: the paint bucket and Gladde lijnen by real input, `shots/teken-bucket-*`; with `tekenen_kleur` alone: Meer kleuren and the circle and square stamps, `shots/teken-kleur-*`; see [the game's page](../games/tekenen.md)), `dammen`, `baghchal`, `schaak` (with `eindbord` alone: the final board in sight with its release flag on, the easy computer's mate with no card over the board, "Schaakmat! Bekijk hoe het afliep." and Verder in the side panel, the mating move and the king ringed, the card on Verder and Bekijk het bord back, the take-back and Nog een keer, then Schaken, Dammen, Tijgers en geitjes and Vier op een rij each to its end at 320x568, 390x844, 568x320 and 844x390 with the board whole and uncovered, and the card as before with the flag off, `shots/eindbord-*`; with `schaak-terug` alone: Zet terugnemen after the end with its release flag on, together after Mark's quick mate and against easy after the child's mate, counted once, `shots/schaak-terug-*`), `ganzen`, `ludo`, `pachisi`, `doolhof`, `verstop`, `treintje`, `blokken`, `mollen`, `sps`, `kralen`, `verhalen` (`verhalen_hidden`: nothing while its flag is off; `verhalen_flow`: the tile in its own section Boekenplank (right after Leren, with its mark), the shelf "Van over de wereld", the covers and the fold, a story read to its end page by real swipes both ways, the arrows and the arrow keys, Nog een verhaal and the offer at the end of the free part, Terug, the Android back, axe on the menu, a page and the end page; `verhalen_layouts`: every page of a story at 360x640, 320x568, 844x390 and 768x1024 and on a 1080p touch display with the large-screen tier, nothing off screen and no sideways scroll, every story's end page; `shots/verhalen-*`), `planeten` (hidden while its flag is off, then the turning solar system by real drags, turns and taps from the tile to the win card, a question with the fact line, the jump, Het zonnestelsel, the end of the free part, the calm turning with and without reduced motion, five sizes and axe), `gevoelens` (the hidden check, then by real taps at 390x844 under the real CSP from the tile through every tier to the win card, the free part's end, every layout and axe; with `gevoelens-ok` alone: oké with its release flag on, seven faces in Hoe voel jij je vandaag? and Teken een gevoel, the save the same after a pick, every word whole on one line, the layouts at 390x844, 320x568, 568x320, 844x390 and 768x1024, `shots/gevoelens-ok-*`; and `gevoelens_ok_rounds`: round t1-1 from the menu with four faces in every story, another face resting where it does not fit, oké always accepted in a sad, angry or scary story (the warm line, never greyed, no glow, the round going on), the oké story (Bol wacht op de bus) with Bol's line, the end card and the save, round t1-2 played with oké only to its three stars, then the four faces, whole words (German "ganz okay" too) and the whole line after a story in sight at 320x568, 568x320, 844x390, 390x844 and 320x568 in German and 768x1024, `shots/gevoelens-ok-ronde-*`; with `gevoelens-meer` alone: more than one face fits with its release flag on, round t1-3's tower story with boos, verrast, oké and trots, a face that does not fit resting with "Kijk nog eens" and no glow after one miss, then verrast accepted with "Ja, dat kan ook! Blokje is verrast." and Blokje drawn surprised, the round to its end card, boos's line about "iemand", verrast resting with the flag off, and the line in sight at 320x568 in English and 844x390 in German, `shots/gevoelens-meer-*`), `verf` (also: hidden while its release flag is off, `verf_hidden`), `woordzoeker` (with `woordzoeker-groter` alone: the bigger word-list tiles with their release flag on, every layout plus 568x320, 360x640, 736x414 and 710x390, `shots/woordzoeker-groter-*`), `zweeds`, `woorden-meer` (the word games with the release flags `letters-meer`, `zweeds-meer`, `woordzoeker-meer` and `doolhof-meer` on, at 390x844 by real taps and drags: Letters' three Woordje maken rounds of 4-5 built tile by tile with every picture drawn and a fresh fourth round from "Nog een" sharing no word with the third; Zweedse puzzel's six minis of 4-5 typed on the big keys, puzzle 1 again the same, a fresh mini after the sixth; Woordzoeker's six puzzles of 4-5 by real drags, puzzle 1 again the same, a fresh one after the sixth; Egeltje's tier-1 words all with a picture; `shots/woorden-meer-*`; the parts of these games run with the flags off, so they keep checking the lists and replays of before), `aankleden` (with `friend` alone, after `friend_hidden` (nothing while its release flag is off) and with the flag on: the dressed-up friend in Disco, Beweegdisco and on the end cards of Woordzoeker and Legpuzzel, `shots/friend-*`; and `aankleden-print` alone, after `aankleden_print_hidden` and with its flag on: Uit mijn tekeningen, the empty screen and Naar Tekenen, a drawing made by a real drag and put on the dress, its ink checked in the data image, kept after a reload, Geen tekening, the Android back, and the screen at 320x568, 844x390 and 768x1024, `shots/aankleden-print-*`), `tuintje` (with `tuintje-playtest` alone: Mark's playtest of 5 Dec 2026 with its release flags on, at 390x844 under the real CSP by real taps: in English nothing Dutch on the screen and the title "My garden", no thing in front of the Alles weghalen card or the offer, a hedgehog dragged onto the pond in front of it and tapped there, the duck on the pond swimming slowly (still with reduced motion), a yellow male and a brown female blackbird by the dice, the same after a reload, the night garden by its button with the moon, stars and glowing fireflies, kept after a reload, at 320x568 and 844x390; and `tuintje_playtest_hidden` while the flags are off; `shots/tuintje-playtest-*`), `keuken`, `kermis` (with `kermis_players`: only Alleen and Met 2, a saved 3 or 4 opening with Met 2), `winkel` (with `winkel-money` alone: the notes and US dollars with their release flags on, 3-5's round with the note of 5 played to its end card by real taps, the money cards and dollars kept after a reload, a dollar round paid with $1 bills by taps and a drag, the English cards, change for a note of 20 and quarters at 6-7 in the full version, and the layouts in dollars at every size, `shots/winkel-money-*`, `shots/winkel-usd-layout-*`), `papegaai` (with Chromium's fake microphone), `disco`, `dj`, `afval` (with `afval_meer`: more things for 3-5 with its release flag on, the rounds of before with it off, `shots/afval-meer-*`), `schenken`, `beweeg` (or `batch2` for all four: each at 390x844 under the real CSP by real taps and drags, then at 390x844, 320x568, 768x1024 and 844x390; the music games also stop in the background), `maker` ("© 2026 westerweel.work" on the home screen and in Settings through the parental gate on the website and in a stand-in app, and the page Vragen en klachten / Questions and complaints from Settings, `shots/maker-*`, `shots/help-*`), `instellingen-tegels` (Settings as tiles with its release flag on, Mark's Variant A: under the real CSP at 390x844 by real taps the groups and tiles, 48 px and on screen, "ouder" on the three tiles that ask the gate, each of them opening only the gate and a cancel opening nothing, Volledige versie's card without a gate, Over Bazibo, Vragen en klachten, English renaming every tile, axe, then 320x568, 820x1180 and 1920x1080; with the flag off no tile; every other part that opens the app with `?test` starts with the flag off, `DEFAULTS_OFF`; German at 320x568; `shots/instellingen-tegels-*`), `ouders_instagram` (Settings › Voor ouders › Volg Bazibo op Instagram: no block while its release flag is off; with it on, under the real CSP at 390x844 in Dutch, 320x568 in English, 390x844 in German and in a stand-in app: nothing asked of Instagram or Meta on load, no link to it in the page, a tap opens only the parental gate, a cancelled gate or a wrong answer opens nothing, after the right answer exactly https://www.instagram.com/bazibo_app/ in a new tab (website) or as a top-level navigation (app), axe on the block, `shots/ouders-instagram-*`), `about` (Settings › Over Bazibo by real taps at 390x844 in Dutch and English, at 320x568 and in a stand-in app, under the real CSP: every paragraph, the mail as plain text, the privacy link opened, no sideways scroll, back to Settings by the arrow and the Android back button, `shots/about-*`), `home` (the home grid at 1920x1080, 1366x768, 1024x768, 820x1180, 390x844, 844x390, 360x640 and 320x568: balanced rows, no tile alone in a last row, every section equally wide, `shots/home-grid-*`), `fastload` (the player's first load without `?test`: no game code before the home screen works, every tile with its picture, the calm loading card only after 300 ms for a held-back game, Terug on it, the worker only after every game, an offline start and tap after the first visit, a failed game asked once more and then Opnieuw, which loads it in the page without a reload; [first load](../reference/first-load.md), `shots/fastload-card.png`), `herstart` (the safety net when code does not come, #221, [first load](../reference/first-load.md#when-code-does-not-come)): `herstart_start` (a startup module, `js/storage.js`, aborted in the first start: exactly one reload, by the failed script and not by the backstop, and a good second start with every game and no card), `herstart_card` (aborted in every start: one reload, then the calm card on the splash with Opnieuw proberen and no third start, at 390x844 in Dutch and 320x568 in English and German, the button 48 px or more with the focus, axe; its button with the module back starts the app, `shots/herstart-card-*`), `herstart_wait` (a module that hangs: with the 20 s backstop shortened by `__baziboHerstartMs` one reload and a good start; with `herstart-vangnet` off nothing reloads), `herstart_game` (as a player starts, Tekenen's code aborted: Bol dressed in Aankleden, Naar Tekenen asks for the code twice and shows the Opnieuw card over the game, Terug keeps Bol dressed and the game goes on, Opnieuw with the code back opens Tekenen in the same page, no reload and the start's net untouched, `shots/herstart-game-card-390x844.png`),
`groot` (classroom displays, [large screens](../reference/large-screens.md): with the flag `groot-scherm` on, at 1920x1080 at 1x and 2x and 3840x2160, the home screen, Settings, the gate and every game's menu and play screen with nothing past the edge, the main targets 64 px or more and text 17 px or more (twice that at 3840x2160), every canvas crisp; and phones, tablets and laptops unchanged; `shots/groot-*`),
`deutsch` (the app in German, [Deutsch](../reference/i18n-de.md): with the flag `taal-de` off a German device keeps the old language and Settings has no Deutsch; with it on, under the real CSP at 320x568 and 390x844 on a de-DE device, html lang "de", Nederlands / English / Deutsch with Deutsch pressed and the switch back and forth, no tile for the word games, and no German word sticking out of its box or past the screen on the home screen, Settings, Over Bazibo, every game's first card, menu and opened fold, the gate (answered in German words), the offer and Bubbels' win card; then axe on those screens and every game's first screen in German; `shots/de-*`),
`a11y` (axe-core, WCAG 2.0-2.2 A and AA, on the home screen, Settings, Over Bazibo, the gate,
the offer, the transfer screen, the parents' pages, five games in their menu and four in play, and
every other game's first screen; a serious or critical violation not in `tests/a11y-baseline.json`
fails; axe-core is downloaded at a pinned version and sha512 into `~/.cache/bazibo-axe/`, never
vendored; about 1.5 minutes; see [Accessibility](../explanation/accessibility.md)), `offers` (every game's free part ended and its offer closed, and for Bubbels every way out of the
offer in a stand-in app, from "Later" to a purchase; the player always lands on the game's list
with the save kept), `bubbels` (that Bubbels part alone, about 20 s) or `unlock` (the website's
unlock code, `web_unlock`, `web_unlock_native`, `web_unlock_android_code` and `web_unlock_app_counted`, about a minute: under the real CSP, test codes
signed in the page with a key made there, the parents' way in under the offer's OK and the gate,
the four how-it-works steps and the payment link opened (a `?test` stand-in, never fetched), the
"binnenkort" card without a payment link (`web_unlock_soon`), garbled, forged, changed and revoked codes refused
before any call, the activation mocked by route interception as 400, 409, 200, 503 and a cut
network, every game's first screen with nothing locked, kept after a reload with no call, a
tampered and a revoked kept code closed again, the `#unlock=` link (new load and `hashchange`) and
the older `?unlock=` link removed from the address, one quiet retry on the next start and no call
after it, a code through the transfer screen's scanner; no request outside the origin but the
activation; in a stand-in Android app no payment link, no price and none of the website's code card,
the deep link ignored, "Al een code? Vul hem hier in" under the offer and in Settings, a code through
the scanner opening everything with no call, and the app's own CSP blocking the activation address;
`web_unlock_android_code`: the Android app's code card from Settings (a wrong code, then the right
one, still open after a restart, no request to our server), a restricted profile where Google Play
never sets up (the offer shows "Code invullen" and a calm line, no buy button) and a store whose
orders fail (a calm card with the code, not back to Play); `web_unlock_app_counted`: the same
app with the release flag `app-code-tellen` on (#174), one POST with exactly the code and a random
32-hex device id and no other request, open with our server away and counted once more at the next
start (never a third time), a code over 10 devices refused kindly; Settings' "Voor
ouders: ik heb een code" behind the gate (gone once open, absent in the app); `sw_update`, on its
own server over a copy of `web/`: the build from before the update fix, opened from a `#unlock=`
link, replaced by a new one (the worker reloads the old page itself and the code comes along as
`?unlock=`), then a new build reaching the page on the home screen without a second reload, and
with a card open only after it is closed; screenshots `shots/unlock-*`; and `test_build`, also alone
as `test-build`: `web/` as it ships has no test badge and Bubbels locked, the copy staged by
`tools/stage-accept.sh` on its own 127.0.0.1 server shows the badge under the home screen and in
Settings in Dutch and English, every level open, and the Settings toggle locks it (the offer shows)
and opens it again, `shots/test-build-*`; [test links](test-links.md)). `verify-prod` rehearses
the automatic check after a promote ([web release](web-release.md#after-a-promote-the-automatic-check))
on 127.0.0.1, never on production: `web/` passes `tools/verify-production.py` with this commit's
facts and its service worker let in; a copy whose `main.js` throws, a wrong cache name, a wrong
tile count and a copy with Cloudflare's Web Analytics beacon in its HTML each fail (the beacon by name).

CI runs the whole smoke test on every push and PR, split into parallel shards (#245: one job
took 80 minutes): the matrix job `smoke-shard` in `.github/workflows/ci.yml` runs
`tests/smoke.py --shard k/n` for every k, and the job `smoke` is green only when every shard
passed, so branch checks and `gh pr checks` still read one result (Playwright 1.65.2 and its
headless Chromium installed on each runner; the screenshots of a failing shard are kept as the
artifact `smoke-shots-<k>`). `FULL_RUN` in `tests/smoke.py` lists every part of the full run;
`shard_of` gives each part to exactly one shard, the longest first onto the lightest, by the
seconds in `tests/smoke-times.json` (a part not in it counts as `DEFAULT_PART_S`). Every part
prints `[smoke] <part>: <s> s`; refresh the times from a CI run's logs when the shards drift apart
(`--list k/n` shows a shard's parts). A new part goes into `FULL_RUN` (and `PARTS` to run it by
name); more shards is a longer `matrix.shard` list.

The `test` job also runs `node tools/check-completability.mjs`: every folder in `web/games/` is
listed in `tests/completability.json` as a game with levels or without, and a game with levels has
`tests/<id>.solvable.test.js` (issue #146 lists the ones that did not yet on 1 Dec 2026). On a PR it
runs again with `--changed-from origin/main`: the solvable test of each level game the PR changes
runs once more and its result is in the job summary. Run both the same way locally.

Every PR also gets a preview on Cloudflare Pages (the `preview` job, linked in a comment on the
PR), and every merge to `main` goes to https://bazibo-accept.pages.dev; production only through the
workflow **promote** ([web release](web-release.md)).

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

**Run:** `python3 -m http.server 8080 --directory web`, open http://127.0.0.1:8080/
