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
- [Verstoppertje / Hide and Seek](games/verstop.md) (`verstop`)
- [Treintje / Train Tracks](games/treintje.md) (`treintje`)
- [Mollentuin / Mole Garden](games/mollen.md) (`mollen`)
- [Vier op een rij / Four in a Row](games/vier.md) (`vier`)
- [Dammen / Checkers](games/dammen.md) (`dammen`)
- [Tijgers en geitjes (Bagh-Chal) / Tigers and Goats (Bagh-Chal)](games/baghchal.md) (`baghchal`)
- [Schaken / Chess](games/schaak.md) (`schaak`)
- [Ganzenbord / Game of the Goose](games/ganzen.md) (`ganzen`)
- [Ludo / Ludo](games/pachisi.md) (`pachisi`)
- [Kwartet / Quartets](games/kwartet.md) (`kwartet`)
- [Steen, papier, schaar / Rock, Paper, Scissors](games/sps.md) (`sps`)
- [Slangetje / Snake](games/slang.md) (`slang`)
- [Blokkenregen / Block Rain](games/blokken.md) (`blokken`)
- [Beweegdisco / Move Disco](games/beweeg.md) (`beweeg`)
- [Kleurplaten / Colouring](games/kleuren.md) (`kleuren`)
- [Tekenen / Drawing](games/tekenen.md) (`tekenen`)
- [Verf mengen / Mixing Paint](games/verf.md) (`verf`)
- [Aankleden / Dress Up](games/aankleden.md) (`aankleden`)
- [Mijn tuintje / My Garden](games/tuintje.md) (`tuintje`)
- [Piano / Piano](games/piano.md) (`piano`)
- [Drumstel / Drums](games/drums.md) (`drums`)
- [Papegaai / Parrot](games/papegaai.md) (`papegaai`)
- [Disco / Disco](games/disco.md) (`disco`)
- [DJ-set / DJ Set](games/dj.md) (`dj`)
- [Klok kijken / Telling Time](games/klok.md) (`klok`)
- [Letters / Letters](games/letters.md) (`letters`)
- [Egeltje / Little Hedgehog](games/doolhof.md) (`doolhof`)
- [Kangoeroe op de getallenlijn / Kangaroo Hops](games/kangoeroe.md) (`kangoeroe`)
- [Keukentje / Little Kitchen](games/keuken.md) (`keuken`)
- [Winkeltje / Little Shop](games/winkel.md) (`winkel`)
- [Kleurenkermis / Colour Fair](games/kermis.md) (`kermis`)
- [Kaartpuzzel / Map Puzzle](games/kaart.md) (`kaart`)
- [Kralenketting / Bead Patterns](games/kralen.md) (`kralen`)
- [Gevoelens / Feelings](games/gevoelens.md) (`gevoelens`)
- [Planeten / Planets](games/planeten.md) (`planeten`)
- [Afval sorteren / Sort the Rubbish](games/afval.md) (`afval`)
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
  Play, the full version built in: the flavour, the key, the private draft releases, Mark's approval
  before anything reaches the partner, rolling back.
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
- [Instagram](how-to/instagram.md): the post queue, Mark's approval mail per post, pacing, and
  publishing through the Instagram API (`npm run insta`); the token (a Meta system-user token);
  reels recorded from a scripted game (`npm run reel`).

## Reference

- [Layout](reference/layout.md): what lives where in the repository.
- [First load](reference/first-load.md): the home screen first, each game's code on demand or at
  idle, the service worker after; the numbers before and after.
- [Full version](reference/full-version.md): the free parts, the one purchase, the parental gate,
  random play.
- [Deutsch](reference/i18n-de.md): German in four steps behind the flag `taal-de`, the glossary,
  the word games in step 1.
- [Large screens](reference/large-screens.md): classroom displays of 24" and up, 1080p and 4K: the
  large-screen tier behind the flag `groot-scherm`, the audit and its before and after.
- [Save data](reference/save-data.md): the save document and "Voortgang overzetten" (move progress).
- [Apps](reference/apps.md): building the Android and iOS apps with Capacitor.
- [Roadmap](reference/roadmap.yml): phases and what "done" means, shown on westerweel.work/nu/.

## Explanation

- [About Bazibo](explanation/about.md): what the app is, the brand name and logo, how the website
  is published.
- [Accessibility](explanation/accessibility.md): what makes Bazibo work with a screen reader, the
  axe-core check in the smoke test, and the rule that a new game passes it.

## Design

- [Brand brief](design/brand-brief.md): the brand for an outside designer (Dutch and English).
- [Style audit](design/style-audit.md): what the app looked like in November 2026, measured.
- [Bazibo 2.0 proposal](design/v2-proposal.md): the design proposal that followed from the audit.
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
