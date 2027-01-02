# Bazibo docs

The index of everything in `docs/`, sorted the Diátaxis way: how-to guides to get something done,
reference to look things up, explanation for the why. The short overview and the table of games are
in the [README](../README.md); rules for agents and contributors in [AGENTS.md](../AGENTS.md).

## Games

One page per game, named after its folder in `web/games/<id>/`. A new game adds its page here and a
row in the README's games table.

- [Bubbels schieten / Bubble Shooter](games/bubbels.md) (`bubbels`)
- [Dogudoku / Dogudoku](games/dogudoku.md) (`dogudoku`)
- [Picturedoku / Picturedoku](games/picturedoku.md) (`picturedoku`)
- [Paartjes / Pairs](games/memory.md) (`memory`)
- [Legpuzzel / Jigsaw](games/legpuzzel.md) (`legpuzzel`)
- [Schuifpuzzel / Sliding Puzzle](games/schuif.md) (`schuif`)
- [Tegeltjes / Tiles](games/stapeltjes.md) (`stapeltjes`; was Stapeltjes / Tile Stacks)
- [Zoek de verschillen / Spot the Difference](games/verschillen.md) (`verschillen`)
- [Verstoppertje / Hide and Seek](games/verstop.md) (`verstop`)
- [Treintje / Train Tracks](games/treintje.md) (`treintje`)
- [Code / Code](games/codeer.md) (`codeer`)
- [Verbind de puntjes / Connect the Dots](games/puntjes.md) (`puntjes`)
- [Elastiekjesbord / Rubber Band Board](games/elastiek.md) (`elastiek`)
- [Mollentuin / Mole Garden](games/mollen.md) (`mollen`)
- [Groeitegels / Grow Tiles](games/groei.md) (`groei`)
- [Vier op een rij / Four in a Row](games/vier.md) (`vier`)
- [Dammen / Checkers](games/dammen.md) (`dammen`)
- [Tijgers en geitjes (Bagh-Chal) / Tigers and Goats (Bagh-Chal)](games/baghchal.md) (`baghchal`)
- [Kamertje verhuren / Dots and Boxes](games/kamertje.md) (`kamertje`)
- [Schaken / Chess](games/schaak.md) (`schaak`)
- [Ganzenbord / Game of the Goose](games/ganzen.md) (`ganzen`)
- [Ludo / Ludo](games/pachisi.md) (`pachisi`)
- [Kwartet / Quartets](games/kwartet.md) (`kwartet`)
- [Steen, papier, schaar / Rock, Paper, Scissors](games/sps.md) (`sps`)
- [Slangetje / Snake](games/slang.md) (`slang`)
- [Blokkenregen / Block Rain](games/blokken.md) (`blokken`)
- [Glijhockey / Glide Hockey](games/glijhockey.md) (`glijhockey`)
- [Flipperkast / Pinball](games/flipperkast.md) (`flipperkast`)
- [Beweegdisco / Move Disco](games/beweeg.md) (`beweeg`)
- [Kleurvanger / Colour Catcher](games/kleurvanger.md) (`kleurvanger`)
- [Kleurplaten / Colouring](games/kleuren.md) (`kleuren`)
- [Tekenen / Drawing](games/tekenen.md) (`tekenen`)
- [Leren tekenen / Learn to draw](games/tekenles.md) (`tekenles`)
- [Verf mengen / Mixing Paint](games/verf.md) (`verf`)
- [Aankleden / Dress Up](games/aankleden.md) (`aankleden`)
- [Mijn tuintje / My Garden](games/tuintje.md) (`tuintje`)
- [Speelplek / Play Spot](games/speelplek.md) (`speelplek`)
- [Rusttafel / Calm Table](games/rusttafel.md) (`rusttafel`)
- [Piano / Piano](games/piano.md) (`piano`)
- [Xylofoon / Xylophone](games/xylofoon.md) (`xylofoon`)
- [Drumstel / Drums](games/drums.md) (`drums`)
- [Papegaai / Parrot](games/papegaai.md) (`papegaai`)
- [Lachspiegel / Funny Mirror](games/lachspiegel.md) (`lachspiegel`)
- [Disco / Disco](games/disco.md) (`disco`)
- [DJ-set / DJ Set](games/dj.md) (`dj`)
- [Klok kijken / Telling Time](games/klok.md) (`klok`)
- [Letters / Letters](games/letters.md) (`letters`)
- [Egeltje / Little Hedgehog](games/doolhof.md) (`doolhof`)
- [Kangoeroe op de getallenlijn / Kangaroo Hops](games/kangoeroe.md) (`kangoeroe`)
- [Tafels / Times Tables](games/tafels.md) (`tafels`)
- [Keukentje / Little Kitchen](games/keuken.md) (`keuken`)
- [Winkeltje / Little Shop](games/winkel.md) (`winkel`)
- [Kleurenkermis / Colour Fair](games/kermis.md) (`kermis`)
- [Kaartpuzzel / Map Puzzle](games/kaart.md) (`kaart`)
- [Kralenketting / Bead Patterns](games/kralen.md) (`kralen`)
- [Gevoelens / Feelings](games/gevoelens.md) (`gevoelens`)
- [Planeten / Planets](games/planeten.md) (`planeten`)
- [Verhalen / Stories](games/verhalen.md) (`verhalen`)
- [Dierenweetjes / Animal facts](games/weetjes.md) (`weetjes`)
- [Zo zit dat / That's How](games/uitleg.md) (`uitleg`)
- [Afval sorteren / Sort the Rubbish](games/afval.md) (`afval`)
- [Dieren voeren / Feed the Animals](games/voeren.md) (`voeren`)
- [Eieren rapen / Collect the Eggs](games/eieren.md) (`eieren`)
- [Wie hoort bij wie? / Who Belongs to Whom?](games/wiebijwie.md) (`wiebijwie`)
- [Boerderijgeluiden / Farm Sounds](games/geluiden.md) (`geluiden`)
- [Moestuin / Vegetable Garden](games/moestuin.md) (`moestuin`)
- [Trekkerroute / Tractor Route](games/trekker.md) (`trekker`)
- [Verhaalreis / Story Trip](games/reis.md) (`reis`)
- [Limonade / Lemonade](games/schenken.md) (`schenken`)
- [Woordzoeker / Word Search](games/woordzoeker.md) (`woordzoeker`)
- [Zweedse puzzel / Picture Crossword](games/zweeds.md) (`zweeds`)

## How-to guides

- [Run and test](how-to/run-and-test.md): serve `web/` locally, `npm test`, the Playwright smoke
  test and what CI runs.
- [Release](release.md): step by step to Google Play and the App Store, signing, save data.
- [iOS: build and TestFlight](how-to/ios.md): the `ios` workflow on a macOS runner, signing, the
  one App Store Connect step for Mark, and the full version on iOS.
- [The partner APK](how-to/partner-apk.md): Bazibo for a hardware partner's devices without Google
  Play, the full version built in: the flavour, the key, one private release per store release (same
  version, published when Google Play has published it), who gets access, rolling back.
- [Unlock the Android app with a code](how-to/app-code.md): a parent with a code from bazibo.nl
  enters it in the Android app (a restricted profile without Google Play), step by step.
- [Bazibo for hardware partners](how-to/partner-apk-partner.md): the one-pager for a partner who
  preloads the partner APK on devices without Google Play (Dutch and English): what it is, the
  privacy promise, preloading, updates, support, licence.
- [Web release](how-to/web-release.md): PR previews, the acceptance site bazibo-accept.pages.dev,
  and promoting to bazibo.nl (and its Cloudflare mirror) on Mark's word.
- [Test links](how-to/test-links.md): for testers, the acceptance and preview links come with
  everything unlocked (a badge says so, a toggle locks it again); how production stays locked, and
  how branches and previews are cleaned up after a merge.
- [Social post](how-to/social-post.md): after a promote with visible changes, `npm run social`
  makes the Instagram post (1 image or a carousel of 2-3) and a draft caption; Mark posts by hand.
- [Flyer and poster](how-to/flyer.md): the printed A4 poster and A5 flyer for libraries and schools,
  print-ready PDFs (3 mm bleed, crop marks, CMYK) from `tools/flyer/`, and what the printer needs.
- [Make a picture book](how-to/prentenboek.md): a new book for Verhaalreis: the story (bridges, a happy end), a
  question per page and age, the pictures with agy (style lock, references, prompt templates), measuring, the
  checklist for scale, grounding and frames, the review rubric.
- [Design a character](how-to/characters.md): a proposal for a Bazibo character or cast: the style lock, the prompt
  templates for the image model, the rules for a reference sheet, the expression set, the 48 px test, the review,
  and the rules for a combo of several groups in one world.
- [Everyday changes](how-to/everyday-changes.md): generators and random play, `npm run stamp`, the
  merge driver for `web/sw.js`, the service worker's update handshake.
- [Social](how-to/social.md): the post queue, Mark's approval mail per post, pacing, and
  publishing through the Instagram API (`npm run insta`); the token (a Meta system-user token);
  reels recorded from a scripted game (`npm run reel`); every Bazibo post also on X and as a Collab
  with Mark's own account, and the X catch-up (since 11 Dec 2026).

## Reference

- [Hard rules in full](reference/hard-rules.md): every hard rule of AGENTS.md as it was written,
  with its reason, date, files and tests.
- [Release flags](reference/release-flags.md): what a merge does, the flags in `release.js`, kill and
  roll back, and every flag with its state.
- [Layout](reference/layout.md): what lives where in the repository.
- [Shell UI](reference/shell-ui.md): the design tokens, the menu components, the fold for locked
  choices, the home sections and grid, the bin for a child's pictures.
- [Brand assets](reference/brand-assets.md): the logo in code, icons, feature graphics, the link
  preview image and the store screenshots.
- [Sound credits](reference/sound-credits.md): the recorded sounds the app ships (Boerderijgeluiden's animal calls), each
  with its source page, author, CC0 licence and what was changed.
- [Search engines](reference/seo.md): robots, sitemap, the pages' heads, structured data.
- [AI search](reference/ai-search.md): what llms.txt does and does not do, what changes AI answers, steps for Mark.
- [Site facts](reference/site-facts.md): where each learning claim on the website comes from, and the audit of 12 Dec 2026.
- [Executive function](reference/executive-function.md): working memory, inhibitory control, flexibility and planning in a calm
  game per age, the design patterns, the rule that every game page names its skills (or why EF does not apply), the audit of
  28 Dec 2026, the gaps and the proposals.
- [Smoke coverage](reference/smoke-coverage.md): what `npm test` and every `tests/smoke.py` part
  check, game by game.
- [First load](reference/first-load.md): the home screen first, each game's code on demand or at
  idle, the service worker after; the numbers before and after.
- [Full version](reference/full-version.md): the free parts, the one purchase, the parental gate,
  random play.
- [One code, all apps](reference/one-code-all-apps.md): the store purchase's code and forgetting devices (flags
  `app-code-ophalen`, `apparaten-vergeten`, both `'test'`).
- [Store compliance](reference/store-compliance.md): one code for all our apps (10 devices in the
  app it was bought for, 3 in each other app) against Google Play's and Apple's rules, with the
  policy texts.
- [Deutsch](reference/i18n-de.md): German in four steps behind the flag `taal-de`, the glossary,
  the word games in step 1.
- [German words](reference/words-de.md): our own German lexicon (CC0) for the word games, its tiers, the
  German phonics of Letters, the review, the per-language letters (ä ö ü ß, capitals with ß) (flag `woorden-de-2`).
- [French words](reference/words-fr.md): our own French lexicon (CC0) for the word games, its tiers, the French
  phonics of Letters, what French cannot do well, the review, and what Spanish needs (flag `woorden-fr`).
- [Français and Español](reference/i18n-fr-es.md): French and Spanish as previews behind `taal-fr` and `taal-es`,
  what is hidden or left as it is, the glossary, what the proofreaders check first.
- [American English](reference/en-us.md): en-US next to British English behind `en-us`: US spelling and words, a.m./p.m.
  in Klok kijken, dollars first in Winkeltje.
- [Čeština, Svenska, Türkçe](reference/i18n-cs-sv-tr.md): Czech, Swedish and Turkish behind `taal-cs`, `taal-sv` and
  `taal-tr` (live since 24 Dec 2026, first on a separate preview), the glossary, the grammar around placeholders, what is hidden,
  the second-model review and the proofreading sheets.
- [Українська](reference/i18n-uk.md): Ukrainian behind `taal-uk` (on the separate preview only since 2 Jan 2027), the
  clock, the numbers, the Cyrillic font, what is hidden, the second-model review ([log](reference/translation-review-uk.md)).
- [Translation review: Czech](reference/translation-review-cs.md), [Swedish](reference/translation-review-sv.md),
  [Turkish](reference/translation-review-tr.md): the second model's findings per group, what changed, what not, the open doubts.
- [Translation review, December 2026](reference/translation-review-2026-12.md): every English, German, French and Spanish string read by a second model (Gemini) against the Dutch, what changed, what not, the open doubts.
- [Large screens](reference/large-screens.md): classroom displays of 24" and up, 1080p and 4K: the
  large-screen tier behind the flag `groot-scherm`, the audit and its before and after.
- [Dark mode](reference/dark-mode.md): Licht of donker behind the flag `donker-instelling`: why the app
  stayed light, the dark tokens, the choice in Settings, the Android and iOS side.
- [Save data](reference/save-data.md): the save document and "Voortgang overzetten" (move progress).
- [Apps](reference/apps.md): building the Android and iOS apps with Capacitor.
- [Android vitals](reference/android-vitals.md): Play's crash and ANR rates, the investigation of 28 Dec 2026 (Adreno GPU
  crashes in the WebView's drawing), what changed, and the weekly check.
- [Verhaalreis picture books: the style bible](reference/reis-boek-style.md): the one outline and palette, the places
  and what never changes about them (the goats' house, Punt's cottage, the castle), what is drawn over a picture.
- [Roadmap](reference/roadmap.yml): phases and what "done" means, shown on westerweel.work/nu/.

## Explanation

- [About Bazibo](explanation/about.md): what the app is, the brand name and logo, how the website
  is published.
- [Accessibility](explanation/accessibility.md): what makes Bazibo work with a screen reader, the
  axe-core check in the smoke test, and the rule that a new game passes it.

## Design

- [Brand brief](design/brand-brief.md): the brand for an outside designer (Dutch and English).
- [Style audit](design/style-audit.md): what the app looked like in November 2026, measured.
- [Art audit](design/art-audit.md): every game's pictures looked at in December 2026, and what was redrawn behind `'kunst-polish'`.
- [Bazibo 2.0 proposal](design/v2-proposal.md): the design proposal that followed from the audit.
- [Designs, December 2026](plans/designs-2026-12.md): Zo zit dat, Glijhockey, Rusttafel and puzzles for the youngest,
  shown before they are built (mockups in [design/mockups-2026-12/](design/mockups-2026-12/contact-sheet.png)).
- [Designs, December 2026 (b)](plans/designs-2026-12b.md): Zoek de verschillen and Zoek de weg, with try-outs on
  acceptance (mockups in [design/mockups-2026-12b/](design/mockups-2026-12b/contact-sheet.png)).
- [Home sections, December 2026](plans/home-sections-2026-12.md): splitting Leren and Creatief into eleven sections
  parents recognise, with colours, marks and mockups ([design/mockups-2026-12-sections/](design/mockups-2026-12-sections/home-390x844.png)).
- [Verhaalreis, December 2026](plans/verhaalreis-2026-12.md): a story that goes on with every right answer (the train,
  the car, the beanstalk), Bazibo's rules for it and which question generators it reuses.
- [Verhaalreis as picture books, December 2026](plans/verhaalreis-boek-2026-12.md): Mark's mail of 28 Dec 2026, a page
  with a story and one question about its picture (count, the clock, seek, spell, coins, a ruler), flag `reis-boek`.
- [Voice 2027](plans/voice-2027.md): a guiding voice through the games (instructions, prompts when idle, right and not
  yet, spoken on tap), the voice bake-off and the plan for January and February 2027.
- [Vier op een rij on two phones](design/coop-qr-webrtc.md): the co-op spike, WebRTC over QR codes
  (hidden behind `?test&coop`).
- [Token sketch](design/tokens-sketch.css), the logo sketches
  ([a](design/logo-a-refine.svg), [b](design/logo-b-symbol.svg), [c](design/logo-c-wordmark.svg)),
  the [trust row](design/trust-row.svg), the [store mock-up](design/store-v2-mockup.png) and the
  screenshots in [design/shots/](design/shots/).

## Marketing

- [ASO proposal](marketing/aso-proposal.md): the Google Play listing texts (NL and EN).
- [Links plan](marketing/links.md): free places that can link to bazibo.nl.
- [Search Console](marketing/search-console.md): verifying bazibo.nl with Google, steps for Mark.

## How these docs are kept (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

**Docs** (Mark, 26 Nov 2026: the README was 917 lines): `README.md` stays short (what Bazibo is,
the games table, run and test, links, licence; `npm test` fails above 120 lines). Everything else
lives in `docs/`, indexed in `docs/README.md`: one page per game in `docs/games/<id>.md` (the id is
the folder under `web/games/`), `docs/how-to/run-and-test.md` (the commands and every `smoke.py`
part), `docs/reference/` (`layout.md`, `full-version.md`, `save-data.md`, `apps.md`, `roadmap.yml`),
`docs/explanation/about.md`, `docs/release.md`. A new game adds `docs/games/<id>.md` and a row in
the README games table (and a line in `docs/README.md`); a change to a game updates its page, not
the README. `tests/docs.test.js` checks that every game in `GAMES` has both, that `docs/README.md`
lists every page, and that every relative link (and #heading) in README, AGENTS, CREDITS, `store/` and `docs/` resolves. `docs/` is never
served or bundled: Cloudflare Pages, Plesk and Capacitor (`webDir`) all take `web/` only.
