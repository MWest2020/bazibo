# Shell UI: tokens, menus and the home screen

The design tokens, the shared menu components, the fold for locked choices, the home screen and the shared bin for a child's pictures.

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

## Design tokens, menus and the fold

**What this is:** Bazibo (repo and package still called bubbels), one app of play-and-learn
games for children of 3 to 10, with one €1 purchase for everything. Static web app in `web/` (plain HTML/CSS/JS, canvas, ES modules): the
shell in `web/js/` (home tiles in sections, settings with Over Bazibo, offer, parental gate, save data), each game in
`web/games/<id>/` (the bubble shooter `bubbels`, the puppy puzzle `dogudoku`, the picture sudoku `picturedoku`, finding pairs `memory` (shown as Paartjes / Pairs), the jigsaw `legpuzzel`, hide and seek `verstop` (shown as Verstoppertje / Hide and Seek), the railway path puzzle `treintje` (shown as Treintje / Train Tracks), four in a row `vier`, checkers `dammen`, tigers and goats `baghchal` (shown as Tijgers en geitjes (Bagh-Chal) / Tigers and Goats (Bagh-Chal)), chess `schaak` (shown as Schaken / Chess), the game of the goose `ganzen`, the race game `pachisi` (shown as Ludo with the line "met één dobbelsteen" / "with one die" under it; Ludo is the default mode, Pachisi, the original from India, the second), the quartets card game `kwartet`, the learning snake `slang`, colouring pages and mandalas `kleuren`, free drawing with a mirror mode `tekenen`, how paint colours mix `verf` (shown as Verf mengen / Mixing Paint), the toy piano `piano`, the drum kit `drums` (shown as Drumstel / Drums), telling time `klok`, learning the letters by sight `letters`, the garden maze `doolhof` (shown as Egeltje / Little Hedgehog), adding and taking away on a number line `kangoeroe` (shown as Kangoeroe op de getallenlijn / Kangaroo Hops), what goes into bread and other dishes `keuken` (shown as Keukentje / Little Kitchen), counting money in a little shop `winkel` (shown as Winkeltje / Little Shop), a colour game about the Stroop effect with an optional race `kermis` (shown as Kleurenkermis / Colour Fair), topography with map packs `kaart` (shown as Kaartpuzzel / Map Puzzle), recording your voice for a parrot to say back `papegaai` (shown as Papegaai / Parrot), a little disco with songs, dancers and lights `disco` (shown as Disco / Disco), a kids' DJ desk with loops, sliders and a recorded set `dj` (shown as DJ-set / DJ Set), sorting rubbish into the Dutch bins `afval` (shown as Afval sorteren / Sort the Rubbish), the lemonade pouring puzzle `schenken` (shown as Limonade / Lemonade, the falling-shapes puzzle `blokken` (shown as Blokkenregen / Block Rain), the mole logic garden `mollen` (shown as Mollentuin / Mole Garden), rock, paper, scissors `sps` (shown as Steen, papier, schaar / Rock, Paper, Scissors), continuing a pattern of beads `kralen` (shown as Kralenketting / Bead Patterns), Disco's fitness variant `beweeg` (shown as Beweegdisco / Move Disco, in Actie), the word search `woordzoeker` (shown as Woordzoeker / Word Search, in Puzzels), the picture crossword `zweeds` (shown as Zweedse puzzel / Picture Crossword, in Puzzels), dressing up Disco's three friends `aankleden` (shown as Aankleden / Dress Up, in Creatief), decorating a garden `tuintje` (shown as Mijn tuintje / My Garden, in Creatief), a touchable solar system `planeten` (shown as Planeten / Planets, in Leren), recognising feelings with Disco's friends `gevoelens` (shown as Gevoelens / Feelings, in Leren)). Wrapped with Capacitor as Android and iOS
apps (`android/`, `ios/`; release steps in `docs/release.md`). Roadmap:
`docs/reference/roadmap.yml` (shown on westerweel.work/nu/; mark an item done only with
evidence, in the same PR). Design: `docs/design/` (the style audit and the 2.0 proposal, approved by
Mark 21 Nov 2026 and built in phases; `tools/design_audit.py` re-measures contrast and touch targets
with screenshots). The design tokens are the `--bz-*` custom properties at the top of
`web/css/style.css`: colours (the brand of round 3 from `design/brand/tokens.json`, Mark 24 Nov
2026: paper `--bz-base` page, ink, soft ink, brand violet; `tests/brand.test.js` checks them against
that file and the contrast rules below), type scale, spacing, radii, touch sizes, depth. New CSS uses the `--bz-*` names; the old ones
(`--primary`, `--ink`, `--gold`, `--sky`...) are aliases. Text never sits white on the warm accent (ink
instead), locked text is `--bz-ink-quiet`, an empty star is an outline (`--bz-star-empty`), and
Bubbels shows no points. Every game menu is built from the shell's menu components (phase 2):
`web/js/menu.js` makes them (`menuHead`, `menuLine`, `optionCard`, `optionBox`, `segCard`,
`levelCell`, `starsHtml`, and for a list of the child's own pictures `withTrash` and `askThrowAway`) and `web/css/style.css` styles them (`.menu`, `.option-card` with its
`.wide`, `.pic` and `.lead` forms, `.option-box` and `.seg-card` for the computer's levels,
`.player-slot` for who plays, `.level-cell` in a `.level-grid`, the random card, `.menu-actions` for
the Play bar with `.with-actions` on its scroll area, `.bar-title` for a bar with a line under its
title). Use the helpers; a few parts are still built in the game with the same classes (the
computer's level segments and the player slots of the board games, Kwartet's set counts,
Paartjes' cards, Ganzenbord's counting cards): keep their picture `aria-hidden="true"`, so a
button's name is its words only. A game adds its own hook classes (`puzzel-opt size-p9`) and art,
never its own button look. Every option has a picture from the
game's own art; a level cell shows its stars only once played (quiet stars). The selected option,
segment, player and the next level are the group's tint with a 3 px border in the group's accent:
each group has three colours in `style.css` (`--bz-learning-acc`, `-tint`, `-ink`, and the same for
puzzles, board, creative, action, the five scraps of the logo; an accent is 3:1 or more on white and
on the paper page, the ink 4.5:1 or more on its tint, text sits on the tint or in the ink, never on
the accent), and
`main.js` gives every game screen its group (`data-group`, from `meta.group`), which sets
`--bz-group-acc/-tint/-ink`. Touch targets in a menu are 48 px or more. Locked choices never sit between the free ones: every game menu ends its
render with `foldLocked(box)` (`web/js/fold.js`), which moves each button with the class `locked`
into one closed "Volledige versie" fold at the end of the menu, under a copy of its section's
heading (or the `data-fold-head` name of a group inside a card, like the computer's levels), except
when the fold holds one group whose heading still shows right above it ("Hoe oud ben je?" over a free
3-5): then the copy would only repeat it and is left out (smoke part `fold-heads`). The
buttons are moved, not copied, so their own click still offers the full version (OK on the web,
`offerUnlock` in the app); with the full version nothing is locked and there is no fold. A new menu
choice that is locked gets the class `locked` and nothing else. Exceptions: the play screens of
Tekenen (mirror, stamps) and Papegaai (voices), which are tools, not menus. The smoke test opens
the fold by a real tap (`choose`, `unfold` in `tests/smoke.py`). What the fold empties gets the class
`fold-emptied` (display none) and comes back on the next call, so a menu kept in the page shows
again after a purchase or a restore; the smoke test buys in the session and checks Bubbels and Dogudoku.

## Home screen sections

The home screen builds one tile per game in `GAMES` (`web/js/games.js`), in the section its
`meta.js` names with `group` (the sections and their order are `GROUPS` in the same file, ordered by
audience: Leren first for teachers, then Boekenplank (reading: Verhalen's books and Dierenweetjes; Mark's mail of 10 Dec
2026: "aparte sectie? Boekenplank? Bibliotheek?"), Puzzels, Bordspellen, Creatief, Actie; a new game picks
one; a section with no game a player can see is not built); each section sits on its group's tint with its
name in the group's ink (Boekenplank: the brand's purple, `--bz-brand-tint` and `--bz-brand-dark`, with a
mark of three books, `SHELF_MARK` in main.js, as it is no scrap of the logo's ring); an optional `subKey`
puts a small second line under the name (Ludo); a section's name stands beside its group mark.
**Mijn spelletjes** (starred games on top; first #194, taken out completely on 7 Dec 2026 after a flash on an
incognito page, Mark: "niet commented out, maar tijdelijk volledig weg"; back on acceptance on his mail of 14 Dec
2026, "de mijn spelletjes feature", behind `'home-mijn-spelletjes'`; live since Mark's mail of 15 Dec 2026, 10:06: "Super, mag allemaal live"). Nothing of it is in `index.html`:
`web/js/home-favorites.js` builds it from script, and main.js calls it only with the flag on, so with the flag off
not a pixel of it shows, not even before the script runs (smoke `fav_hidden` looks every frame). With it on, a
button "Mijn spelletjes kiezen" above the tiles turns every tile into a star toggle (`aria-pressed`, one name in
both states: "Zet Treintje bij Mijn spelletjes"; the whole tile is the target, so a tap outside the mode always
opens the game and never stars it) until Klaar, Escape or the Android back. The starred tiles stand in a section
of their own at the top (`data-group="mine"`, the brand's purple, a gold star as its mark), in the order they were
starred, as copies of the tiles; they stay in their own sections too, with a small gold star. A book of the
Boekenplank is starred on its own (key `verhalen-wereld`). A starred tile that is not on the home screen now (a
word game in German, a game whose flag is off, a section switched off) is kept but not shown. While choosing, an
unstarred tile stays in the section until Klaar and the tapped tile keeps its place on the screen (nothing moves
under a finger). Pure rules in `web/js/favorites.js` (`tests/favorites.test.js`); the list is `settings.favorites`
([save data](save-data.md)) and travels in Voortgang overzetten (`keptList` in `web/js/transfer.js`).

### Sections as data

The sections and which game sits in which are data in `web/js/section-map.js` (Mark's chat of 24 Dec 2026, Tekenen;
built so a later restructure, such as the [home sections plan](../plans/home-sections-2026-12.md), is a data change).
`GROUPS` (games.js) and each meta.js `group` are the layout with every flag off; each entry of `LAYOUTS` changes it while
its release flag is on: `sections` (new ids with their title key, the section they stand behind or `first`, `from`, the
sections their games came from, and an optional `fold`), optional `remove`, and `games` (game id → section id). main.js
builds the home screen from `sectionsFor(isOn)` and asks `groupOf(game, isOn)` for a game's section everywhere (the
tiles, a game screen's colour `data-group`, a game in a switched-off section, Onderdelen op het beginscherm);
`tools/gen-site.mjs` does the same with `textOn`, so the website's rows follow the app.

- **Migration** (`migrateSections`, once per new section per device, `settings.sectionsMet`): a new section starts
  switched off when a parent had switched off every section in its `from` (Leren off: Rekenen, Taal and Wereld off), and
  in a parent's stored order it takes the place of its first `from` (the three where Leren stood). A stored order without
  it otherwise puts it right behind the section before it in the default order (`orderedSections`).
  A game that moves out of a section that was off into one that is on stays hidden (`hiddenGames`, the review of #560):
  Leren off keeps Gevoelens, Elastiekjesbord and Kleurenkermis hidden, Creatief off Papegaai and Lachspiegel, Actie off
  Beweegdisco, Puzzels off Woordzoeker and Zweedse puzzel. Onderdelen op het beginscherm names them per old section
  ("Nog verborgen, omdat je het onderdeel Creatief eerder had uitgezet: Papegaai, Lachspiegel.") with Ook tonen, on the
  screen behind the parental gate; switching the section they are in now off and on again shows them too. An old section
  switched off or on while the layout's flag was off is mapped again when it comes back (`base`). The migration never
  runs on a session that could not read the save (it waits for the real save).
- **Rollback** (`effectiveHidden`, `storeHidden`): with a layout's flag off, an old section it took away counts as off
  when all the new sections that came from it alone are off (computed when read, never stored); with the flag on a
  parent's choice keeps the old id in step (Rekenen, Taal and Wereld off: Leren off too).
- **Fold** (`foldTargets`, `FOLD_MIN` = 3, the plan's rule): a section with a `fold` and 1 or 2 tiles showing now (the
  language, a parent's ages; a game kept hidden by a parent still counts) lends its tiles to that section if it has tiles
  showing, also to one a parent switched off (they are off with it: Puzzels off never makes Taal pop out on its own), and
  its heading is not shown; Onderdelen lists no folded section, its switch is its fold's. They go back as soon as enough
  show again (`foldTiles` in main.js). Tekenen folds into Creatief.
- A new section needs its colour in style.css (`[data-group="<id>"]`, light and dark) and, as it is no scrap of the
  logo's ring, its own mark in main.js `SECTION_MARKS`.

The first layout, `'sectie-tekenen'`: **Tekenen** / Drawing after Creatief with Tekenen, Tekenles, Kleurplaten, Verf mengen
and Verbind de puntjes (Elastiekbord stays in Leren), id `tekenen`, the creative family's pink and the plan's mark (a
pencil cut in three pieces, `PENCIL_MARK`, held to `docs/design/mockups-2026-12-sections/design.json`). Until the rest
of the plan comes, Creatief and Tekenen stand side by side in the same pink; their marks and names tell them apart.
Tests: `tests/section-map.test.js`, `tests/brand.test.js`.

The second layout, `'secties-v2'` (Mark's "Akkoord. Top!", mail of 24 Dec 2026, 17:03): the plan's eleven sections,
`remove: ['learning', 'creative']`, in Mark's default order (`order`; his mail of 25 Dec 2026, 00:05, Bordspellen, which
he did not name, right before Actie): Tekenen, Puzzels, Rekenen, Taal, Boekenplank, Dit ben ik (id `ik`), Wereld, Muziek,
Vrij spelen (id `vrij`), Bordspellen, Actie; Mijn spelletjes stays on top. `games` names all games in their tile order and
`ordered: true` makes the home screen and the website follow that order (`orderGames`); `supersedes:
['sectie-tekenen']` puts the first layout out while this one is on (`activeLayouts`), so Tekenen is this layout's. `from`: Leren for Rekenen, Taal and Wereld; Creatief for Tekenen,
Muziek and Vrij spelen; Leren, Creatief and Actie for Dit ben ik (off only when all three were). `fold`: Taal → Puzzels,
Dit ben ik → Vrij spelen. A Tekenen already met keeps the parent's word, and in a stored order Muziek and Vrij spelen go
behind it when it stands right behind Creatief. Colours: Rekenen and Tekenen keep their family's (learning, creative);
Taal, Wereld, Muziek, Vrij spelen and Dit ben ik have their own tokens (`--bz-<id>-acc/tint/ink`, light and dark, and
the dark look's light paper), all from design.json; marks in `web/js/section-marks.js` (Boekenplank's with a lighter
scrap in the dark look, `.mark-light` / `.mark-dark`). The red mark on acceptance goes on every section the layout makes
or moves a game into (`flagOfSection`). Tests: `tests/section-map.test.js` (the table equals taxonomy.json, migration,
order, fold per language, ages), `tests/brand.test.js` (marks and colours equal design.json); smoke part `secties-v2`.

## Onderdelen op het beginscherm

A parent switches whole sections of the home screen on or off (Mark's mail of 14 Dec 2026: "in instellignen de
mogelijkheid hele secties aan / uit te zetten voor ouders"; flag `'ouders-secties'`, live since his mail of 15 Dec 2026:
"Super, mag allemaal live").
Nothing of it is in `index.html`: `web/js/sections-ui.js` builds the block in Settings (with the tiles of
`'instellingen-tegels'`: the tile Beginscherm in Voor ouders, marked "ouder") and the screen `screen-sections`,
and main.js calls it only with the flag on. The button asks the parental gate first; the screen has a block per
section the home screen has now (its mark, its name, the names of its games, Aan / Uit). A switch works at once;
a section that is off is hidden on the home screen (`showTilesForLang`), and a game in it is not opened by another
game either (`openGame`). At least one section always shows: the last one's Uit is quiet (dashed,
`aria-disabled`) and says why ("Minstens één onderdeel blijft aan."); a stored list that would hide every section
that is there (one left on whose games are gone now) shows them all (`shownSections`). Kept on this device only,
`settings.hiddenSections` ([save data](save-data.md)), never in a transfer; with the flag off every section shows
and the list stays as it is. Pure rules in `web/js/sections.js` (`tests/sections.test.js`).

Volgorde (flag `'ouders-volgorde'`, `'test'`; Mark's chat of 24 Dec 2026: "en kan een ouder de sectie al ordenen?"; it shows
with `'ouders-secties'`): the blocks stand in the parent's order, each with Omhoog / Omlaag beside its name (real 48 px
buttons named "Tekenen omhoog", the top one's Omhoog and the bottom one's Omlaag quiet, `aria-disabled`, still
focusable), a line above the blocks, and Standaardvolgorde under them (quiet while the order is the default). A move
works at once, the focus stays on the pressed button and the live region says "Tekenen staat nu op plek 3 van 7.". The
home screen follows (`orderHome`): Mijn spelletjes stays on top, Overig last. Kept on this device as
`settings.sectionOrder` ([save data](save-data.md)), never in a transfer; a section not there now keeps its place in the
list (`moveSection`). With the flag off nothing of it is built, the default order, a stored order does nothing
(smoke `volgorde_flow`).
Single games (flag `'ouders-spellen'`, `true` since 27 Dec 2026 on Mark's mail of 27 Dec 2026, 22:46 CET, answering "mogen Speelplek › Boerderij en 'Spelletjes kiezen' voor ouders ook live?": "Ja, die mogen live", `'test'` before; Mark's mail of 26 Dec 2026: "Ik denk dat we de mogelijkheid willen geven een
spelletje wel of niet te tonen? Dan maximale grip ouders."; it shows with `'ouders-secties'`): every block gets a button
Spelletjes kiezen (`aria-expanded`; "Spelletjes kiezen (2 uit)" while some are off) that opens the section's games, one
row each (Verhalen's three books are one game) with Aan / Uit (48 px); Alles tonen under the blocks (quiet while nothing
is off). A switch works at once and is said in the live region; a game switched off has no tile (`gameOff` in main.js, in
`showTilesForLang` and `inSectionOff`), never makes a section fold, and stays off when its section is switched off and on
again (its own list, `settings.gamesOff`, apart from `hiddenSections` and the migration's `hiddenGames`); nothing it
saved is touched. The last game that shows on the home screen cannot be switched off (its Uit quiet with a line under
it, `canHideGame`, read after the home screen has changed); a section whose games are all switched off does not count
as showing, so the last section that still shows a game keeps its Aan (sections-ui.js `hideable`, `games.showsIn`; the
review before live, bz-golive46); a game that does not show now (its section off) can always be; and should games switched off ever
leave nothing on the home screen (the ages, the language, every other section off), they show for now (`gamesOffIgnored`). Kept on
this device only, never in a transfer ([save data](save-data.md)). Papegaai's microphone and Lachspiegel's camera keep
their own gates as before. With the flag off nothing of it is built and a stored list does nothing (smoke `spellen_flow`, `spellen_review`).
Numbers and drag and drop (Mark's mail of 24 Dec 2026, 19:30: "Ik denk voor de ouders een drag en drop, of in elk geval een
nummering"): each block shows its place (1, 2, 3, ...; the list is a `role="list"`, so a screen reader says "1 of 11")
and a grip (six dots, 32x48 px, `touch-action: none`) at its left. Dragging the grip (pointer events: finger, mouse, pen;
listened to on the window, since moving the block in the list would end a pointer capture) moves the block through the
list as it passes the middle of the next one, the numbers follow, and the screen scrolls by itself near its top and
bottom edge (faster nearer the edge, at most 40 px a frame); letting go stores the order (`placeSection`, which is
`moveSection` one place at a time) and says it as Omhoog does. The keyboard and a screen reader keep Omhoog / Omlaag (the
grip is `aria-hidden`). At 320 px the arrows go to a line of their own. Smoke `secties_v2` (drag at 390x844 by touch,
1280x800 by mouse).

Alleen gratis spellen (#407, flag `'ouders-gratis'`, live since Mark's "alles mag live" (15 Dec 2026); it shows with `'ouders-secties'`):
one more block under the sections on that screen, Aan / Uit. On (and the full version not owned) it hides everything
of the full version on this device, like the app that sells nothing (`free-only.js`): no Volledige versie fold, no
padlocks, no "more" button that leads to the offer, `offerUnlock` does nothing. The class is `free-choice`, not
`free-only`, so `[data-sales]` and Settings' own full-version block stay: a parent can still buy there. Uit puts every
renamed word back (`setFreeChoice`; Tekenen's "Meer kleuren" keeps its name; Gevoelens' full album says it is full
instead of an offer). Not offered in an app that sells nothing or in the partner build, and hidden once the full version is
owned. Kept as `settings.onlyFree`
([save data](save-data.md)), never in a transfer; with the flag off nothing of it is built and a stored choice does
nothing (`tests/ouders-gratis.test.js`, smoke `gratis_flow`).

Leeftijden (flag `'ouders-leeftijd'`, live since Mark's "ouders-leeftijd live" of 16 Dec 2026; EduMilo's wish for after-school groups, Mark's mail of 15 Dec 2026: "in de
ouder/gezag-setting van Bazibo een filter toepassen op leeftijd, zodat ze bij een BSO-groep de juiste content kunnen
serveren"; it shows with `'ouders-secties'`): one more block on that screen, between the sections and Alleen gratis spellen,
with a toggle per age band, Bazibo's own levels: **3-5 jaar**, **6-7 jaar**, **8 jaar en ouder** (several at once). A
game or a level shows when its ages overlap a chosen band (Kangoeroe's 5-6 shows for 3-5 and 6-7; Kaartpuzzel's 9-12 for 8
and up). The home screen hides the games outside the ages at once (`showTilesForLang`, `gameShown`, each game's ages from
README.md's table, `GAME_AGES`, checked by `tests/ages.test.js`; a game with no age levels of its own always shows) and no
other game opens them (`openGame`); inside a game, the menu hides its age levels outside the ages at its next render:
each game tags a level's line, picture, grid and random card with `tagAges` (`data-ages`), and `foldLocked` (every menu's
last step) calls `applyAges` (class `age-off`; a hidden locked level stays out of the Volledige versie fold); a random
card that plays the last-played level plays the first level that shows (`shownOr`), and a Verder card of a round
outside the ages hides. A menu where every tagged level would hide, or every one a child can play now (without the
full version the levels for the chosen ages may all be locked, and with Alleen gratis spellen the fold is gone too),
shows them all: never an empty menu or a dead end. At least one band stays on: the last one is quiet and says why
("Minstens één leeftijd blijft aan."); all three on is no filter. Works with the sections (a section whose games are all
outside the ages hides) and with Alleen gratis spellen (both apply). Kept as `settings.ages` ([save data](save-data.md)),
never in a transfer; with the flag off nothing of it is built and a stored choice does nothing. Pure rules in
`web/js/ages.js`. Not yet filtered: the games whose sizes or boards are one choice that stays pressed (Paartjes,
Legpuzzel, Kamertje verhuren, Dammen, Vier op een rij, Kwartet, Dierenweetjes' age, Piano and Drumstel's levels).

## Rustig stoppen

A parent picks a play time (#417; the default "stoppen ja" to the question in mail 1a27545f3edad678, 14 Dec 2026;
flag `'ouders-speeltijd'`, live since Mark's "alles mag live", 15 Dec 2026, with the zandlopertje of #443). Nothing of it is in `index.html`: `web/js/speeltijd-ui.js`
builds the block in Settings (with the tiles: Speeltijd in Voor ouders, marked "ouder"), the screen
`screen-speeltijd` (Uit, 10, 20, 30 minuten, behind the parental gate) and the closing card, and main.js calls it only
with the flag on. The clock (`web/js/speeltijd.js`, pure, `tests/speeltijd.test.js`) runs only while the app is
visible; away for `NEW_SESSION_MS` (10 minutes) or more, a new session starts at zero. It is never shown as a number: no timer,
nothing counts down. When the time is up the card waits for a calm moment (`calmScreen`: the home screen, Settings, a
game's menu or level list, with no card open), never in a game, so nothing in progress is lost. The card: three
paper shapes asleep under a moon, "Iedereen slaapt" ("Blokje, Bol en Punt slapen. Tot de volgende keer!"), and a small "Voor ouders: verder spelen" that asks the gate;
everything under it is `inert`, the gate's card shows over it. For `REST_MS` (30 minutes) after the card the app opens
on it again. Kept as `settings.playTime` and `settings.playEnded` ([save data](save-data.md)), this device only, never
in a transfer or sent; with the flag off nothing is built and a stored choice does nothing. Smoke `speeltijd_flow`.

**Het zandlopertje** (Mark's mail of 15 Dec 2026: "instellen schermtijd misschien als setting toevoegen. In de vorm van
een zandlopertje dat op de voorgrond?"; same flag). While a play time is set, a small hourglass (`#speeltijd-glass`, a
48 px button) stands in a corner of every screen, over the screens and the snow but under every card and the closing
card. Its sand runs down with the play clock (`sandLeft`, `glassSvg` in `speeltijd.js`; drawn again every
`GLASS_STEP_MS`, 15 s): no numbers, no ticking, no flashing, nothing that moves by itself. Where it stands is measured
once the screen is drawn, on every new screen and size (`placeGlass`, `GLASS_SPOTS`): the first of top right (the
header, where most screens have room), the header beside its last button, the header beside the back button, bottom
left and bottom right where it covers nothing a child can tap or drag (anything with a pointer cursor or its own touch
handling; a list that scrolls counts as a whole, since its items pass under a corner) and no words of the header. A
screen with no such spot gets no hourglass (`away`): never over a control. On 15 Dec 2026 that was the home screen at
every size (the whole screen scrolls under every corner), and at 320x568 Piano, Drumstel, Mijn tuintje, Bubbels' and Slangetje's play
screens, Mollentuin, Woordzoeker and the menus of Kleurenkermis and Dierenweetjes; at 390x844 the home screen and Mijn
tuintje; at 844x390 and 1920x1080 only the home screen. A tap asks the gate, and only then a card says the minutes left ("Nog ongeveer 12 minuten speeltijd.",
`minutesLeft`, rounded up). Under the closing card and with no time set it is gone. A parent can switch it off on the
Speeltijd screen (Zandlopertje: Aan / Uit; `settings.playGlass`, this device only). The lead there now says "Je kind
ziet de tijd als een zandloper, zonder cijfers." Mark's mail of 15 Dec 2026, 15:47, made it the child's clock: "ik vroeg
een zandloper als klok. Bijna op: je vriendjes gaan slapen. zandloper leeg. spelletje afmaken en daarna: iedereen
slaapt." So when `ALMOST_MS` (2 minutes) or less is left, once, a quiet note shows at the top for 8 s
(`#speeltijd-bijna`, `role="status"`, taps go through it): Blokje, Bol and Punt yawning (`yawnSvg`, a square, a circle and
a triangle) and "Je vriendjes gaan bijna slapen."; a fade in, none with reduced motion, never a flash. Empty, the game in
progress is finished first, and at the next calm moment the closing card says "Iedereen slaapt". With the
hourglass switched off there is no note either. Smoke `speeltijd_glas` (also alone as `zandloper`).

## Voorlezen

Read aloud for children who do not read well (yet): a request of Ipse de Bruggen (day care for clients with a mild to
moderate intellectual disability), forwarded by Mark on 15 Dec 2026 with "Kunnen we dit maken, en afschermen in het
ouder / setting portaal?"; flag `'voorlezen'`, `'test'` until Mark's "live". It is the one exception to "no spoken
voice" ([hard rules](hard-rules.md)).

- **Settings.** Nothing of it is in `index.html`: `web/js/voorlezen-ui.js` builds the block in Settings (with the
  tiles: Voorlezen in Voor ouders, marked "ouder") and the screen `screen-voorlezen` behind the parental gate: Uit
  (the default), Aan, and Aan, en meteen voorlezen; which voice reads ("De voorleesstem van Bazibo", or the device's
  voice by name) with Probeer de stem, or, without either voice for the app's language, a line why there is no button
  and where a parent can add a voice (the device's speech or text-to-speech settings). main.js calls it only with the flag on. Kept as `settings.readAloud`
  ([save data](save-data.md)), this device only, never in a transfer.
- **Stem (which own voice).** For a language with more than one own voice (`CLIP_VOICES` in
  `web/js/voorlezen-clips.js`; Dutch only), the screen has a second row, Stem: Pim (the default) and Nathalie
  (Vlaams), after Mark's mail of 23 Dec 2026 ("Nathalie is geweldig, maar ik vrees dat Nederlanders haar niet leuk
  vinden ... Kunnen we haar als optie doen? ... Pim denk ik voor nu beter."). Probeer de stem reads in the chosen
  voice. The row is there only while the own voice reads (not where the device's voice does). Kept as
  `settings.readAloudVoice` (`{ nl: 'nathalie' }`; none is Pim), this device only, never in a transfer; an unknown id
  is the default.
- **Where the button is.** On every game's how-to card (`showOverlay({ …, speak: true })`, under the title: it reads
  title, text and steps), in the header of every play screen with a line that tells the child what to do
  (`PLAY_LINES` in `web/js/voorlezen.js`: the status line, Kaartpuzzel's question, Planeten's question, a Verhalen
  page, a Dierenweetjes card; top right, a spacer there gives up its place, four buttons are compact on phones), and
  under the explanation in the menus of Schaken, Tijgers en geitjes and Ludo (`speakerFor`). A brand fill with white
  (7.2:1), 60 px on a card and in a menu, the header's icon size elsewhere; one tap reads, a second tap (Stop) stops.
  The large-screen tier scales it like everything else (`groot.css`).
- **The one line read by itself.** Tafels › Blikjes spuiten's kind line after a can that is not the answer ("Nee, dat
  is niet het goede antwoord. 3 × 4 is 12.", Mark: "Verkeerd blikje is uitkomst vertellen"): with Voorlezen on (Aan or
  Aan, meteen voorlezen) the game reads it in the tap (`say` in `voorlezen-ui.js`, `shell.say`, given to Tafels only),
  and the header's speaker shows Stop while it reads. Nothing else in a game is read without a tap on a speaker.
- **What is never read.** The parental gate, an offer, a price, Settings' own texts (only the trial sentence), and
  nothing in Papegaai (a voice from the device would end up in the child's recording). Games with no line on their
  play screen (`NO_PLAY_LINE`: Bubbels, Slangetje, Kleurplaten, Tekenen, Egeltje, Disco, Papegaai) have no header
  button; Slangetje and Egeltje still have it on their how-to card.
- **The voice: Bazibo's own.** Mark tried it on the acceptance site on 15 Dec 2026: "Ik hoor de stem niet voor de
  uitleg. mind you: is dit mogelijk in nederlands?" A computer's Chrome and most Android WebViews have no Dutch voice
  of their own. So every sentence the games can show (each game's `strings.js` but its aria labels and its lines
  about the full version, and the trial sentence) is spoken in advance, offline, with Piper and voices trained only
  on CC0 or public-domain recordings: Dutch `nl_NL-pim-medium` (since 23 Dec 2026; Ronnie before), with
  `nl_BE-nathalie-medium` as the Flemish choice (`web/voorlezen/nl-nathalie/`, its base model trained on CC BY 4.0
  Hi-Fi TTS recordings, credited in CREDITS.md, on the Voorlezen screen under the voice choice (`#voorlezen-credit`,
  `voorlezen.credit`) and on the privacy pages' Voorlezen part, #536), German `de_DE-thorsten-medium`, English `en_GB-cori-high`
  ([CREDITS](../../CREDITS.md)). Dutch text goes through the text rules (`nlSpoken`: a range "3-5" as "3 tot 5",
  numbers up to 999 written out, a letter on its own by its name, a full stop after a sentence) and the pronunciation
  list `tools/voorlezen/lexicon.json` (per language and per voice: a word and the Piper phonemes or respelling it is
  given instead, "oranje" with its stress on "ran"); a voice's sound swaps in `voices.json` (`phonemes`: Nathalie's
  ɲ as nʲ, her "oramme") change one sound in every word. Both are part of a pack's name, so a change re-renders only
  the packs it touches. French and Spanish (previews) have no own voice yet: there the device's voice reads. They ship as Ogg Opus packs of about a minute, one game's
  sentences each, in `web/voorlezen/<lang>/`, with an index `web/voorlezen/<lang>.json` (a sentence's key: lower
  case, letters, digits and `× = + −`; German's times sign "3 · 4" counts as ×, any other middle dot is a separator). `web/js/voorlezen-clips.js` fetches the index once Voorlezen is on and a
  pack when a speaker needs it, from the app's own files (the website: its own origin; nothing is sent), and plays
  the clips with Web Audio, 0.32 s between sentences. A line with numbers in it is put together from pieces: a
  template per sentence with `{placeholders}` (the words between them are clips of their own, like the numbers 0 to
  200 and the signs: "3 × 4 is 12" is "3", "keer", "4", "is", "12"); a line made of known phrases only (at most six,
  "Broek: rood.") too. The files are never precached (`ON_DEMAND` in `tools/site-only.mjs`; the worker keeps what
  was fetched) and stay out of the apps until the flag is `true`.
- **The device's voice, where the own voice has no line.** When the own voice covers every sentence it reads; else
  the device's own voice reads the whole text, if it has one for the app's language; else the own voice reads the
  sentences it has. When the own voice cannot play after all (a pack not fetched yet while offline, sound the browser
  cannot decode, an audio context that does not run within 0.6 s) the device's voice reads instead, and a run never
  stays on Stop (it ends 2 s after its last clip at the latest). A browser without Ogg Opus (an older Safari: Apple's
  devices have Dutch voices of their own) always uses the device. The index is fetched once Voorlezen is on, or when
  the Voorlezen screen opens (Probeer de stem); with a device voice and no index yet, the device reads that one press.
  Decoded packs (the last six) are let go in the background and on a language change. The device's voice: `speechSynthesis` with the app's language (`nl-NL`,
  `de-DE`, `en-GB`, then any voice of that language), only a voice with `localService` (Chrome's "Google …" voices
  send the text to a server and are never used), at 0.9 of the device's pace, in pieces of at most `CHUNK`
  characters (some engines stop a long utterance). No network, nothing counted.
- **What the own voice does not cover.** A string changed or added after the last render (the device's voice, or
  nothing), a value that is not a number up to 200 or a known word (a player's name, a long list), and a line whose
  text on screen differs from its string (a picture's name in a hidden span). `npm test` fails when less than 95 % of
  the games' sentences have a clip: then make the voice again (below). It stops when the card closes (any way), on a new screen, on a language change, in the
  background and on `pagehide`. "Aan, en meteen voorlezen" reads a how-to card as it opens (in the tap that opened the
  game, so iOS lets it speak).
- **The apps.** The flag is `'test'`, so the apps do not have it yet, and `web/voorlezen/` (about 35 MB) is left out
  of them (`tools/strip-site-only.mjs`). With `true` the own voice goes into the next store version: Android's
  WebView plays Ogg Opus with Web Audio, so it reads there without a native plugin (the system's text-to-speech is
  not wired into the WebView); iOS uses the own voice where its WebKit plays Ogg Opus, else the device's voices.
- **Making the voice** (`tools/voorlezen/`, on a build machine; nothing of it ships): `node tools/voorlezen/plan.mjs >
  /tmp/plan.json` (what to speak), `python3 tools/voorlezen/render.py /tmp/plan.json` (Piper; only packs whose
  sentences changed are made again, a pack's name is its content; the voices are fetched once at the revision and
  checksums of `voices.json`), `python3 tools/voorlezen/check.py` (each clip measured, a sample written down by an
  offline speech-to-text model and compared word by word), then `npm run stamp`. The Python needs are in
  `render.py`'s and `check.py`'s headers. A full render takes one to three hours on four cores.

Pure part and the reader: `tests/voorlezen.test.js`; the own voice (keys, templates, the player, the index and its
packs, coverage, size, never precached): `tests/voorlezen-clips.test.js`. Smoke `voorlezen_flow` (a stand-in voice: the gate, the choices,
Treintje's card and header, Woordzoeker read at once, Schaken's menu in English, no voice) and `voorlezen_headers`
(the header button on every play screen at 320x568, 390x844, 844x390 and 1920x1080); both with the device's voice
(the page says it has no Ogg Opus). `voorlezen_own_voice`: a phone without voices, in Dutch, English and German:
the own voice named, Probeer de stem, Treintje's card and header played as clips, only the index and packs fetched.

## Groeiend plantje of diertje

A little plant grows, or an egg hatches, as a child finishes sets of exercises in a learning game (Mark's brief of 26 Dec
2026, and his answers of the same day: "Ja, voor ouders bedoel ik." / "Gevoelens niet. Groei enkel de leeropgaven.
Kuikentje en plantje. Kan ook een draakje uit een ei en verschillende plantjes."; flag `'ouders-groeien'`, `true` since 26 Dec 2026 on Mark's "Mag dus live.").
Since his mail of 26 Dec 2026, 18:14, after trying the first version (a 36 px plant beside the dots that grew with each
exercise): "I love the plant, but it is too small. I thought more above the stars after a full exercise. Then, after a
full row of exercises have a plant." So now: one step per finished set, big on its end card above the stars, grown after
`SETS` (5) finished sets in that game.
Nothing of it is in `index.html`: `web/js/groeibeloning-ui.js` builds the block in Settings (with the tiles: Plantje of
diertje in Voor ouders, marked "ouder"), the screen `screen-groeien` behind the parental gate (Aan, the default, or Uit;
under it the choice of what grows: Zonnebloem, Tulp, Cactus, Kuikentje, Draakje, each with its grown picture, and the
chosen one's five steps), and the end card's place for the plant (`#ov-grow`, before `#ov-art`); main.js calls it only
with the flag on and only then gives the games below `shell.grow`.

- **Which games:** those with a clear set (`GAMES` in `web/js/groeibeloning.js`): Tafels and its Blikjes spuiten (a
  plant of its own), Klok kijken, Kangoeroe, Letters, Kleurenkermis (only Rustig with one child: never in a race or
  shared by two), Kralenketting, Winkeltje, Keukentje, Verf mengen (not the Atelier), Kaartpuzzel and the farm game Moestuin (flag `moestuin`). Not Gevoelens
  (Mark), not Afval sorteren (its guide Bloempje already grows a flower with each right answer), not Planeten (a round
  has two parts), and none of the board, free, reading, single-puzzle or action games (no set).
- **The rules** (pure, `createGrowth`, `stepOf`): a game calls `grow.start()` when a set begins and passes its end card
  through `grow.endCard(...)` when the set is finished; that end card counts the set once (shown again, it shows the
  same step) and the plant grows one step, kept at once per game in `settings.growPlants` (`{ s, n: 5 }`). Mistakes do
  not matter (a finished set always counts, with one star or three); a set left halfway does not count, and the plant
  stands the same next time, also after a restart. It never wilts, shrinks or goes away. Grown (step 5: the flower open,
  the chick or the dragon out), the next finished set starts a new seed of the same kind (the calmer choice: one picture,
  the same place every time; the grown one is noted once in `settings.growDone` for Aankleden, never a count). A plant
  kept before 27 Dec 2026 (a step per exercise, `n` the set's length) is read as the same share of the way or a little
  more, never grown. No coins, points, streaks, timers, random rewards, notifications or link to the purchase: free and
  full work the same, and no new set starts by itself.
- **On the screen:** nothing while the child plays. On the end card the plant stands big and centred above the stars,
  `aria-hidden` and never a target: 180 px where there is room, less on a shorter phone (as much as the card's words and
  buttons leave, at least 96 px; on screens under 600 px high 80-112 px with a little less room around the words), and
  on a short landscape screen in a column of its own with the stars under it, beside the words and the buttons (48 px
  high there), so every button stays on screen (smoke: 390x844, 375x667, 360x640, 320x568, 844x390; 568x320 scrolls without the plant too,
  and never further with it). It grows softly from the step it stood at to the new one (the new step fades in and grows
  a little over the old one, which goes once it is covered, 1.1 s after 0.45 s; an egg rocks once after); with reduced
  motion only the new step shows, at once. It makes no sound. One line under the card's text: "Je plantje is gegroeid!"
  or "Er gebeurt iets in je ei!", and at full growth "Je plantje is klaar!", "Je kuikentje is uit het ei!" or "Je draakje
  is uit het ei!". A polite live region in the card (`#grow-live`, inside `#ov-grow`) says "Je plantje groeit, stap 3
  van 5." (at full growth the end line) two frames after the card opened, so the card's own title comes first. Every
  other card empties and hides `#ov-grow` (`showOverlay`'s `grow`).
- **The pictures** (`web/js/groeibeloning-art.js`): six drawings per skin (a seed or a whole egg, five steps), drawn in
  a 120-unit frame for the big size: the pot and the nest are large and stay put; a plant gets its first leaves, real
  leaves, a bud and then its flower (the cactus gets taller, then its arms, a bud and its flowers); the egg rocks, cracks,
  cracks right across, shows a little hole with the chick or the dragon looking out, lifts its top with the face under it, and then the chick
  (with the top as a hat) or the dragon is out. The house style of Mijn tuintje (whose sunflower and tulip heads the
  flowers follow): flat fills, the ink outline, shading as flat colour, dot eyes; the line is thicker in the small
  pictures of the parents' screen, so it looks the same. No ids, `url(#)`, styles, classes or text
  (`tests/groeibeloning.test.js` also checks that every step differs from the one before).
- **In Aankleden:** a skin fully grown once on this device becomes a free piece there (the sunflower or tulip as a
  hair clip, the cactus, chick or dragon beside the friend), deterministically, never a count, drawn from the same
  pictures (`grownBody`, `flowerHead`: scaled into Aankleden's 48-unit frame) ([Aankleden](../games/aankleden.md)).
- **Off** (Uit): no plant, no animation, no sound, no empty place on the end card, no live region; the games and the
  cards exactly as before. Switching off erases nothing (stars and the stored steps stay). Everything is kept on this
  device only (`settings.growOn`, `growSkin`, `growPlants`, `growDone`; [save data](save-data.md)), never in a transfer,
  never sent. A session that could not read the save yet (`storage.js` `readFailed`: it plays in memory and writes
  nothing until a read succeeds) shows no plant and counts no set, so it never shows a seed, the default kind or a plant
  a parent switched off (the review before live, 26 Dec 2026).
- **On acceptance:** the block and the tile, and the end card's line, carry the red mark.
- **Tests:** `tests/groeibeloning.test.js` (a step per finished set, a wrong answer, stopping and going on, after a
  restart, grown at the end and then a new seed, the switch, reduced motion in the CSS, kept on this device only, the
  pictures); smoke part `groeien` (the tile behind the gate, nothing while playing, a Tafels round with a wrong answer to
  its end card with the egg big above the stars and its live line, reduced motion, a reload halfway, full growth, Uit,
  the card at 320x568 and sideways).

## Settings as tiles

Behind the release flag `instellingen-tegels` (`true` since Mark's "Alles goed zo. Mag live allemaal." (mail of 11 Dec 2026, 11:04); `'test'` before; Mark's mail of 10 Dec 2026, "ik denk wel dat in settings
we kunnen gaan werken met tiles o.i.d. nu alles onder elkaar is onoverzichtelijk. Doe een voorstel", and his
answer "Variant A" to the proposal, issue #326, with the mockups). `web/js/settings-tiles.js`, started from
`main.js` when the flag is on:

- **Taal and Geluid** stay buttons on top, as their own blocks moved into one row (`.set-quick`; side by side
  from 700 px): a child changes them, with one tap.
- **Two groups of tiles** below, in the style of the home screen: the brand's name (Volledige versie, Ik heb
  een code right beside it, Voortgang overzetten, Over Bazibo, Vragen en klachten) and Voor ouders (Instagram,
  Privacy, Voorwaarden, Plannen). The code stays next to the purchase, as before: the iOS app may take a code
  only next to Apple's own purchase (#163). Two tiles a row on a phone (a last tile alone takes the row), four from 700 px.
- **A tile presses the button or link Settings already has** (hidden while the tiles show), so the parental
  gate, the offer, the code card, the transfer and every way out stay exactly as they were. A tile shows only
  while what it presses is there: the code where a code can be entered, Instagram with `ouders-instagram`,
  the full version not in the partner build, Plannen not where `[data-sales]` is hidden. Once the full version
  is owned its tile says "Alles open" and shows the status in a card.
- **"ouder"**: the tiles whose tap asks a grown-up first (Voortgang overzetten, Ik heb een code, Instagram)
  carry a small label with a person (top right, after the words in the button, so the name starts with the
  tile's own words), and the Voor ouders group says what it means.
- **Accessibility**: real buttons with their words as the name, drawings `aria-hidden`, each group a
  `section` named by its heading, the focus order the reading order, 48 px and more, no sideways scroll from
  320 px; `tests/smoke.py instellingen-tegels`. With the flag off Settings is exactly as before. Every other
  smoke part that opens the app with `?test` starts with the flag off (`DEFAULTS_OFF`); a page without `?test`
  follows the flag itself (the staged test build in `test_build` shows the tiles, and that part reads the full
  version from its button's state and its tile). Since the flag is `true` (11 Dec 2026) the parts without `?test`, the
  extra browsers (camera, microphone) and the partner emulator see the tiles.
- **Licht of donker** (flag `donker-instelling`, [dark mode](dark-mode.md)): with the tiles on, its block stands
  with Taal and Geluid in the top row (a child's one-tap setting, no gate), across the row on a wide screen.

## Licht of donker

Settings › Licht of donker (flag `donker-instelling`): Licht (the default), Automatisch, Donker as `.seg` buttons under Geluid.
The dark look is the same tokens with other values under `:root[data-theme="dark"]` in style.css; new CSS that
uses the tokens is dark for free. Text on a brand fill uses `--bz-on-brand`, a pressed edge under a brand fill
`--bz-brand-press`, never `#fff` or `--bz-brand-dark`. A game element with its own light background goes in
the "light paper" list of style.css. Everything about it: [dark mode](dark-mode.md).

## Home grid

Each section is a CSS grid of balanced rows (Mark, 27 Nov 2026: "Should be 2*4 tiles"): `web/js/home-grid.js` (pure, `tests/home-grid.test.js`) takes the room for c tiles of at least `--tile-min` and gives n tiles rows = ceil(n/c), columns = ceil(n/rows) (8 where 7 fit: 2 rows of 4), and when one tile would still stand alone in the last row (7 in 3 columns), or the last row would be two or more short (16 in 6 columns), the last rows take one tile less and stand centred (3, 2, 2; 6, 5, 5; `.tiles.brick`); `main.js` (`layoutTiles`, on load and on every resize) sets `--cols`/`--tracks` per section and `--tile`/`--groups-w` on `#tile-groups`. 3 tiles a row on most phones (filling the row; a section with fewer tiles keeps that row's columns, left-aligned), 2 at 320 px (an odd count ends in one centred tile there: 3 columns would be under `--tile-min`), tiles of exactly `--tile-min` on wider screens; the sections are stacked and all as wide as the widest, never wider than the screen, so there is never sideways scroll from 320 px up (`tests/smoke.py home`).

## Throwing away a picture

Throwing away (Mark, 24 Nov 2026): Tekenen's "my drawings" and Kleurplaten's "my pictures" give each
picture a small separate bin of 48 px on its corner (`withTrash`), hanging out below the card into
the wider row gap of `.keep-grid` and a little to the right, so the card's middle third (88 px cards
at 320 wide) stays free for opening it and the bin never reaches the next card; it asks a short
card with the picture, "Weggooien?" and big Nee / Ja (`askThrowAway`): Nee first, where a second
tap on the bin lands, and focused, so a second or held Enter only closes the card; "Ja" does
nothing in its first `THROW_AWAY_WAIT` ms, so a double tap never deletes. No parental gate: it is
the child's own.
