# Bazibo

**[bazibo.nl](https://bazibo.nl/)**: kids' games with no ads and no tracking, from age 3, for kids of all ages
(kinderspelletjes zonder reclame). Get it on [Google Play](https://play.google.com/store/apps/details?id=work.westerweel.bazibo).

An app of play-and-learn games from age 3, for kids of all ages. It is a plain web app (HTML, CSS and
JavaScript on a canvas), wrapped with Capacitor as an Android and an iOS app. Every game has a free
part; one €1 purchase opens every game. More in [About Bazibo](docs/explanation/about.md).

- **No ads, no tracking:** no adverts, no trackers, no accounts; the games make no network requests
  outside the app's own origin (a Content Security Policy enforces it).
- **Offline:** everything works without internet (service worker).
- **PEGI 3.**
- **Eight languages:** it follows the device; Dutch is the fallback ([Deutsch](docs/reference/i18n-de.md), [Français and Español](docs/reference/i18n-fr-es.md), [Čeština, Svenska, Türkçe](docs/reference/i18n-cs-sv-tr.md)).

Play it: https://bazibo.nl/.

## Games

In the order of the home screen. Ages are the ones the game's own page names; "-" means the game has no age band of its own.

| Game (NL / EN) | Group | Ages | What |
|---|---|---|---|
| [Klok kijken / Telling Time](docs/games/klok.md) | Learning | 5-10 | Read and set an analogue clock, from a daily rhythm to the 24-hour clock. |
| [Letters / Letters](docs/games/letters.md) | Learning | 4-7 | Learn the letters by sight: match a letter, find the first or a middle letter, build a word. |
| [Egeltje / Little Hedgehog](docs/games/doolhof.md) | Learning | 4-8 | A hedgehog in a garden maze picks up the alphabet, a word or numbers in order. |
| [Code / Code](docs/games/codeer.md) | Learning | 3-10 | Lay arrow cards, tap Lopen and watch Egeltje walk them to the apple; later Herhaal and a jump card (on acceptance first). |
| [Verbind de puntjes / Connect the Dots](docs/games/puntjes.md) | Learning | 3-10 | Tap numbered dots (later letters and jumps) into a picture, then colour it in (on acceptance first). |
| [Elastiekjesbord / Rubber Band Board](docs/games/elastiek.md) | Learning | 3-10 | Stretch rubber bands round pins: free play, then copy a shape and later mirror it; kind checks, never wrong (on acceptance first). |
| [Kangoeroe op de getallenlijn / Kangaroo Hops](docs/games/kangoeroe.md) | Learning | 5-8 | Adding and taking away by hops on a number line. |
| [Tafels / Times Tables](docs/games/tafels.md) | Learning | 6-10 | The tables 1 to 10 without a clock; dots and a helping sum after a miss; Tafelbord, a board game with the tables against Bol or together; Blikjes spuiten, squirt the can with the answer. |
| [Keukentje / Little Kitchen](docs/games/keuken.md) | Learning | 3-10 | What goes into bread and other dishes, where it comes from, the steps of a recipe. |
| [Afval sorteren / Sort the Rubbish](docs/games/afval.md) | Learning | 3-10 | Drag each thing into the right Dutch bin, with a short why; later the shop's battery box. |
| [Dieren voeren / Feed the Animals](docs/games/voeren.md) | Learning | 3-7 | Which food for this animal, who eats this, then count the food into the trough. |
| [Boerderijgeluiden / Farm Sounds](docs/games/geluiden.md) | Learning | 3-5 | Which animal do you hear? Real recordings of real animals (CC0); with the sound off, its shadow. |
| [Eieren rapen / Collect the Eggs](docs/games/eieren.md) | Learning | 3-5 | Eggs into the basket with the same colour and pattern, then count eggs into a basket. |
| [Verhaalreis / Story Trip](docs/games/reis.md) | Bookshelf | 3-10 | Picture books with a question about every page's picture: De wolf en de zeven geitjes and Punt en de bonenstaak (count, the clock, seek and find, letters and words, coins, a ruler). |
| [Moestuin / Vegetable Garden](docs/games/moestuin.md) | Learning | 4-7 | Sow, water and harvest in the right order; then a vegetable's pictures from seed to harvest. |
| [Winkeltje / Little Shop](docs/games/winkel.md) | Learning | 3-10 | Pay with euro coins and notes, later with cents and change. |
| [Kleurenkermis / Colour Fair](docs/games/kermis.md) | Learning | 3-10 | Does the colour match? Calm by default, or as a race on one tablet. |
| [Kaartpuzzel / Map Puzzle](docs/games/kaart.md) | Learning | 3-12 | Topography: continents, Europe and countries as a puzzle and as "where is...?". |
| [Kralenketting / Bead Patterns](docs/games/kralen.md) | Learning | 3-10 | Continue the pattern on a string of beads: colours, shapes, sizes, then numbers. |
| [Gevoelens / Feelings](docs/games/gevoelens.md) | Learning | 3-10 | Blokje, Bol and Punt show a feeling: which face fits a little story, what helps, two feelings at once and a feelings thermometer. |
| [Planeten / Planets](docs/games/planeten.md) | Learning | 3-10 | A touchable solar system: the planets in order, big and small, warm and cold, moons, how high you jump on Mars. |
| [Verhalen / Stories](docs/games/verhalen.md) | Bookshelf | 3-8 | Short picture stories from around the world, page by page: swipe or tap the arrows (a trial). |
| [Dierenweetjes / Animal facts](docs/games/weetjes.md) | Bookshelf | 3-10 | A small stack of fact cards a day, every fact with its source; no endless scrolling. |
| [Zo zit dat / That's How](docs/games/uitleg.md) | Bookshelf | 3-10 | How things work, step by step in short card sets: a house, your body, from grain to bread (on acceptance first). |
| [Dogudoku / Dogudoku](docs/games/dogudoku.md) | Puzzles | 5-10 | A Queens / Star Battle logic puzzle with puppies; 48 puzzles. |
| [Picturedoku / Picturedoku](docs/games/picturedoku.md) | Puzzles | 3-10 | Sudoku with pictures, 4×4 to 9×9; 60 puzzles. |
| [Paartjes / Pairs](docs/games/memory.md) | Puzzles | 3+ | Turn over two cards and find the pairs, alone, together or against the computer. |
| [Wie hoort bij wie? / Who Belongs to Whom?](docs/games/wiebijwie.md) | Puzzles | 3-5 | Turn over cards to find each farm mother and her own young. |
| [Legpuzzel / Jigsaw](docs/games/legpuzzel.md) | Puzzles | 3-10 | A jigsaw of 9 to 60 pieces, with a magnifier on phones. |
| [Schuifpuzzel / Sliding Puzzle](docs/games/schuif.md) | Puzzles | 3-10 | Slide the pieces of one of our pictures until it is whole; the eye shows it, the bulb helps (on acceptance first). |
| [Tegeltjes / Tiles](docs/games/stapeltjes.md) | Puzzles | 3-10 | Tap two free tiles with the same picture until the table is empty; grey tiles are not free yet, the bulb helps. |
| [Zoek de verschillen / Spot the Difference](docs/games/verschillen.md) | Puzzles | 3-10 | Two of our story pictures, 3, 5 or 7 things different; tap them, the bulb helps (on acceptance first). |
| [Verstoppertje / Hide and Seek](docs/games/verstop.md) | Puzzles | 3-7 | Find the little animal behind a stone, a bush or a little door. |
| [Treintje / Train Tracks](docs/games/treintje.md) | Puzzles | 3-10 | Lay one railway through every square past the stations in order. |
| [Trekkerroute / Tractor Route](docs/games/trekker.md) | Puzzles | 6-10 | Lay the tractor's route past the cow, the dairy and a happy child, in order, through the gates and around stones, ponds and trees. |
| [Mollentuin / Mole Garden](docs/games/mollen.md) | Puzzles | 3-10 | Lift the grass where no mole sleeps; the dots or numbers say how many sleep next to it. |
| [Groeitegels / Grow Tiles](docs/games/groei.md) | Puzzles | 3-10 | Slide the board; two the same grow into one: dots up to a flower for 3-5, numbers up to 64 and 256 (on acceptance first). |
| [Limonade / Lemonade](docs/games/schenken.md) | Puzzles | 3-10 | Pour lemonade from glass to glass until every glass holds one kind. |
| [Woordzoeker / Word Search](docs/games/woordzoeker.md) | Puzzles | 4-10 | Find the words in a letter grid: pictures for the youngest, written words later. |
| [Zweedse puzzel / Picture Crossword](docs/games/zweeds.md) | Puzzles | 4-10 | A small crossword with pictures (later little sentences) as clues, typed on big keys. |
| [Vier op een rij / Four in a Row](docs/games/vier.md) | Board games | 3+ | Together or against the computer; a small board where three in a row wins. |
| [Dammen / Checkers](docs/games/dammen.md) | Board games | - | Checkers on 8×8 and 10×10, together or against the computer. |
| [Tijgers en geitjes (Bagh-Chal) / Tigers and Goats (Bagh-Chal)](docs/games/baghchal.md) | Board games | - | Bagh-Chal from Nepal: goats hem the tigers in, tigers jump goats. |
| [Kamertje verhuren / Dots and Boxes](docs/games/kamertje.md) | Board games | 3+ | Draw lines between dots; close a box and go again. |
| [Schaken / Chess](docs/games/schaak.md) | Board games | - | Chess with every rule; tap a piece to see where it may go. |
| [Ganzenbord / Game of the Goose](docs/games/ganzen.md) | Board games | - | Our own goose board with two dice; the child can count every square. |
| [Ludo / Ludo](docs/games/pachisi.md) | Board games | - | The race game with one die, with Pachisi from India as a second mode. |
| [Kwartet / Quartets](docs/games/kwartet.md) | Board games | - | The Dutch card game of asking for the cards you miss. |
| [Steen, papier, schaar / Rock, Paper, Scissors](docs/games/sps.md) | Board games | - | Against the otter, the owl or the frog; a picture shows who wins and why. |
| [Kleurplaten / Colouring](docs/games/kleuren.md) | Creative | 3-10 | Tap to colour: pictures for the youngest, mandalas for older children. |
| [Tekenen / Drawing](docs/games/tekenen.md) | Creative | - | Free drawing with a finger; mirror mode and stamps in the full version. |
| [Leren tekenen / Learn to draw](docs/games/tekenles.md) | Creative | 4-8 | Twenty drawings step by step: watch the line, draw it over a dotted line, then colour it in. |
| [Verf mengen / Mixing Paint](docs/games/verf.md) | Creative | 3-10 | How paint colours mix: two colours make a third, drops, white and black, the colour wheel and brown. |
| [Mijn tuintje / My Garden](docs/games/tuintje.md) | Creative | 3-10 | Decorate a garden with flowers, bushes, trees, birds and little animals; colour your own flowers. |
| [Speelplek / Play Spot](docs/games/speelplek.md) | Creative | 3-8 | A calm open place without a goal: move the friends and things in a house, a garden and a street. |
| [Rusttafel / Calm Table](docs/games/rusttafel.md) | Creative | - | Calm play where every touch answers: falling sand, a sand tray to dig, a pond, little lights, colour wind (on acceptance first). |
| [Aankleden / Dress Up](docs/games/aankleden.md) | Creative | 3-10 | Dress Blokje, Bol and Punt from a catalog of clothes, wings and tails; colour your own top. |
| [Piano / Piano](docs/games/piano.md) | Creative | 4-10 | A toy piano: play freely or play along with songs. |
| [Xylofoon / Xylophone](docs/games/xylofoon.md) | Creative | 3-10 | Eight coloured bars that always sound good together: play with every finger, slide a glissando, or play back a little tune in Echo. |
| [Drumstel / Drums](docs/games/drums.md) | Creative | 4-10 | Eight drums and cymbals: play freely or play along with rhythms. |
| [Papegaai / Parrot](docs/games/papegaai.md) | Creative | - | Record your voice and the parrot says it back, in funny voices too. |
| [Lachspiegel / Funny Mirror](docs/games/lachspiegel.md) | Creative | 3+ | See yourself in the camera, bent by funny effects; nothing kept or sent (website only). |
| [Disco / Disco](docs/games/disco.md) | Creative | - | A little disco: pick a song, tap the dancers, change the lights. |
| [DJ-set / DJ Set](docs/games/dj.md) | Creative | - | Loops on pads in one tempo, a volume per track, record your set. |
| [Bubbels schieten / Bubble Shooter](docs/games/bubbels.md) | Action | - | Aim, shoot, pop three of a colour; 30 levels. |
| [Slangetje / Snake](docs/games/slang.md) | Action | 3-10 | A snake that eats numbers in order, the letters of a word or one colour. |
| [Blokkenregen / Block Rain](docs/games/blokken.md) | Action | 3-10 | Chunky shapes fall slowly into a well; a full row floats away, and nothing is ever lost. |
| [Glijhockey / Glide Hockey](docs/games/glijhockey.md) | Action | - | Air hockey for two on one screen, a finger per half, or against gentle Bol; calm by default (on acceptance first). |
| [Flipperkast / Pinball](docs/games/flipperkast.md) | Action | 3-10 | An upright pinball table per age: tap left or right for the flippers, make every star shine, then shoot the ball into the glowing hole; a ball that runs out is just the next ball (on acceptance first). |
| [Beweegdisco / Move Disco](docs/games/beweeg.md) | Action | 3-10 | Blokje shows a move to the music and the child joins in; warm-up, cool-down, a calm mode. |
| [Kleurvanger / Colour Catcher](docs/games/kleurvanger.md) | Action | 3-5 | Outdoor colour-finding game on one device: sunlight-proof colours and acoustic cues (on acceptance first, in Buitenspelen). |

## Run and test

```sh
python3 -m http.server 8080 --directory web      # open http://127.0.0.1:8080/
npm test                                         # node --test, no browser
uv run --with playwright python tests/smoke.py   # every game in headless Chromium
```

No build step and no dependencies at runtime. Details: [Run and test](docs/how-to/run-and-test.md).

## Docs

Everything else lives in [`docs/`](docs/README.md):

- [About Bazibo](docs/explanation/about.md): what the app is, the brand, how the site is published.
- [Layout](docs/reference/layout.md): where everything is in the repository.
- [Full version](docs/reference/full-version.md): the free parts, the one purchase (the store in the app, a signed code on the website), random play.
- [Save data](docs/reference/save-data.md): the save document and moving progress to another device.
- [Apps](docs/reference/apps.md) and [Release](docs/release.md): building and releasing the Android and iOS apps.
- [Roadmap](docs/reference/roadmap.yml): phases and what "done" means, for westerweel.work/nu/.
- [Design](docs/design/) and [Marketing](docs/marketing/). For agents and contributors: [AGENTS.md](AGENTS.md).

## Licence
MIT, see `LICENSE`. Third-party material is listed in `CREDITS.md`.
