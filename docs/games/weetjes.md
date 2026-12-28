# Dierenweetjes (Weetjeskaarten)

Animal facts (German: Tierwissen), in `web/games/weetjes/`: the cards and their sources in `cards.js`, the daily stack
in `rules.js` (pure), the texts in `strings.js`, the pictures in `art.js`, the screens in `weetjes.js`. Issue #370, from
the research on Mark's mail of 12 Dec 2026 ("Kinderen vinden leren leuk. Interessante info over dieren, hoe de wereld
werkt, hoe spullen worden gemaakt. Ipv doomscrollen ..."); Mark's reply to the digest of 14 Dec 2026: "ja, laat maar een
preview zien, op boekenplank". A trial with one theme (animals), 30 cards, three age bands. Behind the release flag
`weetjes`: `true` since Mark's mail of 15 Dec 2026, 10:06: "Super, mag allemaal live" (`'test'`, the acceptance site only, before); the kill switch can turn it off again
([release flags](../reference/release-flags.md)).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** World knowledge: a small stack of animal fact cards a day.
- **Secondary:** Reading: short cards with a picture.
- **EF:** not trained (reading): fact cards to read; nothing to hold, switch or hold back.

## What the child sees

- **The menu:** "Hoe oud ben je?" with 3-5, 6-7 and 8-10 (the choice is kept, as every game keeps its menu choice),
  then **Kaarten van vandaag** with the first card's animal, then **Kaarten van deze week** (full version).
- **A card:** the animal's picture (a tap makes it wiggle a moment; it stands still with reduced motion), its name and
  its fact. 3-5: one short line under the picture (a grown-up reads it, or the child looks). 6-7: two or three short
  sentences. 8-10: those sentences and a short paragraph more (about 35-60 words in all).
- **Turning:** the big arrows under the card, a swipe across it, or the arrow keys. Dots show where in the stack the
  child is; the last dot is the end card.
- **Klaar voor vandaag!** after the last card: "Morgen liggen er nieuwe kaarten voor je klaar.", one small thing to do
  (eight of them, one a day: look for a bird outside together, act like an animal, draw one, tell someone a fact ...),
  Nog eens bekijken, Terug, and Kaarten van deze week. There is no button for more cards.

## A finite stack, not a feed

- The stack is chosen from the **date on the device** alone (`dayNumber`: the local calendar day, so it changes at the
  child's midnight), with no server and nothing saved: everyone of the same age band gets the same stack that day.
  3 cards a day for 3-5, 5 for 6-7 and 8-10.
- **Rounds:** the 30 cards in a seeded order per round (10 days for 3-5, 6 days for the older bands), so no card comes
  back within a round; the first day of a round never repeats a card of the day before (`roundOrder` swaps such a card
  with one from the middle of the round). `tests/weetjes.test.js` checks both over eight years of days.
- **No pressure:** no streak, no counter, no reminder, no score, no "nog meer". Opening the stack again the same day
  shows the same cards (the menu says "Al bekeken. Nog eens?" while the app stays open; that is memory only).
- Why: for young children autoplay and the lack of a stopping point make stopping harder (Hiniker and others, CHI 2016,
  https://dl.acm.org/doi/10.1145/2858036.2858440); the research of 12 Dec 2026 (`analyses-2026-12/6`) proposed a daily
  stack with a clear end instead.

## Free part and full version

All free: the whole Boekenplank is free since 22 Dec 2026 (flag `'boekenplank-gratis'`, Mark's mail of 22 Dec 2026, 19:53: "de boekenplank mag gratis"): while it is on, `meta.isLocked` answers false for Kaarten van deze week too without the full version, so the menu has no lock, no fold and no offer; off (a kill), the free part below as before ([release flags](../reference/release-flags.md)).

- **Free:** today's stack at every age, the end card and its thing to do (`meta.freeParts`: `today`).
- **Full version:** Kaarten van deze week: the cards of the last seven days (`weekCards`, today's first, each once),
  as picture cards; a tap opens one, the arrows go through the week, Terug goes back to the week. It is finite: at most
  21 cards for 3-5 and 30 for the older bands. Locked, it sits in the menu's fold and on the end card with its lock;
  a tap offers the full version over the menu (`offerUnlock`), never over a card.

## Saves

Only `games.weetjes.age` (`'t1'`, `'t2'` or `'t3'`) through `saveGameOption`, a plain option that Voortgang overzetten
carries like any other (`cleanOption`). Nothing about which cards a child saw, when, or for how long; nothing sent
(`tests/weetjes.test.js` checks the folder for network, browser storage, logs and run-time imports, and that `age` is
the only save).

## Facts and sources

- **Written by us** in Dutch, English and German, from the sources below; never translated or shortened from another
  text (no Wikipedia). Each card says the same in the three languages.
- **Every fact has its source** in `cards.js` (`src`: the page and, in `says`, what it says), as the site-facts rule
  asks for claims on the website ([site facts](../reference/site-facts.md)); `tests/weetjes.test.js` fails on a card
  without one. Every page was opened and read on 14 Dec 2026. 25 cards have two or three sources; the mouse, the goat,
  the parrot, the ant and the dog have one (a zoo, a university or the Dutch mammal society), where a second page that
  says the same could not be found or opened.
- **Kind and true:** nothing about hunting, eating other animals, hurting or dying (the hard rules); no number that
  hangs on a few percent; where science is not sure, the card says so (why flamingos stand on one leg). Pictures and
  words never say an animal is ugly or scary.
- **Reviewed:** an independent fact review by agy (Gemini) of every card in the three languages and every source
  (below, and on the PR).

### The independent fact review (agy, 14 Dec 2026)

agy (Gemini, headless, read-only) checked all 30 cards in the three languages, the eight things to do and every source
(by web search; it could not open pages itself, so the pages were opened by us, see above). 2 high, 11 medium and 15 low
findings; what changed:

- **High:** the butterfly no longer says it does *not* taste with its tongue (butterflies have taste sensors on the
  proboscis too): it "can taste with the tips of its legs", and drinks nectar with its roltong "like a straw". The
  tortoise no longer says growth rings show its age (a known myth, although a zoo page says it): "the shell grows along
  with it".
- **Medium, changed:** lions are the only cats that live in *big* groups (male cheetahs live in pairs); the frog starts
  as an egg; the rabbit's teeth "do not get too long"; German Giraffe "das höchste Tier" (not "größte", the elephant is);
  English "sheep recognise people they know"; the goat "sees wide" and its pupil stays "level" ("vlak", "waagerecht");
  the ladybird's colour "says: I taste nasty, leave me alone" (no birds); "Teken je lievelingsdier".
- **Low, changed:** the cow chews "again" (not exactly twice); the bee finds flowers "with lots of nectar"; geese behind
  the leader; the mole's fur "can lie either way"; starfish in the plural; bats "make" high sounds; dog "voetkussentjes";
  "Leg alles voorzichtig terug"; "het zwarte stipje" (the question no longer gives the answer); German grammar fixes.
- **Kept:** the mouse's poor eyes and whiskers in the dark: agy could not find it by search, but Zodion's page says it
  ("Het gezichtsvermogen van huismuizen is slecht ontwikkeld, ze verplaatsen zich in het donker door te tasten met hun
  snorharen"). The German fox line keeps its word order, as "Sie" at the start of a sentence is never used in German
  strings (`tests/i18n-de.test.js`).

| Card | Sources |
|---|---|
| olifant | [nationalzoo.si.edu](https://nationalzoo.si.edu/animals/asian-elephant), [animals.sandiegozoo.org](https://animals.sandiegozoo.org/animals/elephant) |
| leeuw | [animals.sandiegozoo.org](https://animals.sandiegozoo.org/animals/lion), [nationalgeographic.com](https://www.nationalgeographic.com/animals/mammals/facts/african-lion) |
| giraf | [animals.sandiegozoo.org](https://animals.sandiegozoo.org/animals/giraffe), [nationalgeographic.com](https://www.nationalgeographic.com/animals/mammals/facts/giraffe) |
| koe | [ansci.wsu.edu](https://ansci.wsu.edu/2022/08/02/myth-cattle-have-four-stomachs/), [vetmed.tamu.edu](https://vetmed.tamu.edu/news/pet-talk/the-remarkable-ruminant-digestive-system) |
| kip | [purinamills.com](https://www.purinamills.com/chicken-feed/education/detail/do-chickens-need-grit-learn-how-happy-healthy-chickens-digest-food), [pmc.ncbi.nlm.nih.gov](https://pmc.ncbi.nlm.nih.gov/articles/PMC7666813) |
| egel | [zodion.nl](https://www.zodion.nl/zoogdiersoorten/egel), [animals.sandiegozoo.org](https://animals.sandiegozoo.org/animals/hedgehog) |
| konijn | [zodion.nl](https://www.zodion.nl/zoogdiersoorten/konijn), [vetmed.illinois.edu](https://vetmed.illinois.edu/pet-health-columns/dental-problems-pet-rabbits/) |
| eekhoorn | [zodion.nl](https://www.zodion.nl/zoogdiersoorten/eekhoorn), [natuurmonumenten.nl](https://www.natuurmonumenten.nl/dieren/eekhoorn) |
| uil | [animals.sandiegozoo.org](https://animals.sandiegozoo.org/animals/owl), [rspb.org.uk](https://www.rspb.org.uk/birds-and-wildlife/barn-owl) |
| krab | [mcsuk.org](https://www.mcsuk.org/news/crab-facts/), [discoverwildlife.com](https://www.discoverwildlife.com/animal-facts/marine-animals/why-crabs-walk-sideways), [evolution.berkeley.edu](https://evolution.berkeley.edu/the-basics-of-molting) |
| varken | [kids.nationalgeographic.com](https://kids.nationalgeographic.com/animals/mammals/facts/pig), [livescience.com](https://www.livescience.com/13953-pigs-evolved-mud-wallowing.html) |
| schaap | [cam.ac.uk](https://www.cam.ac.uk/research/news/sheep-are-able-to-recognise-human-faces-from-photographs), [scientificamerican.com](https://www.scientificamerican.com/article/study-shows-sheep-have-ke/) |
| slak | [mdc.mo.gov](https://mdc.mo.gov/discover-nature/field-guide/land-snails-and-slugs), [fieldofmar-e.schools.nsw.gov.au](https://fieldofmar-e.schools.nsw.gov.au/fact-sheets/invertebrates/snail-fact-sheet) |
| muis | [zodion.nl](https://www.zodion.nl/zoogdiersoorten/huismuis) |
| kikker | [australian.museum](https://australian.museum/learn/teachers/learning/frog-life-cycle/), [livescience.com](https://www.livescience.com/animals/frogs/how-do-frogs-breathe-and-drink-through-their-skin) |
| vlinder | [bnnvara.nl](https://www.bnnvara.nl/vroegevogels/artikelen/de-bijzondere-zintuigen-van-de-vlinder), [cdn3.schooltv.nl](https://cdn3.schooltv.nl/fileadmin/week27_dagvlinder_soortsafari_lesbrief_docent.pdf) |
| flamingo | [smithsonianmag.com](https://www.smithsonianmag.com/smithsonian-institution/ask-smithsonian-why-flamingos-stand-one-leg-180956323/), [seaworld.org](https://seaworld.org/animals/all-about/flamingos/diet/), [discoverwildlife.com](https://www.discoverwildlife.com/animal-facts/birds/why-are-flamingos-pink) |
| gans | [audubon.org](https://www.audubon.org/magazine/why-birds-fly-v-formation-migration-science), [gi.alaska.edu](https://www.gi.alaska.edu/alaska-science-forum/why-birds-fly-vees) |
| mol | [zodion.nl](https://www.zodion.nl/zoogdiersoorten/mol), [mammal.org.uk](https://mammal.org.uk/british-mammals/mole) |
| geit | [news.berkeley.edu](https://news.berkeley.edu/2015/08/07/pupil-shape-and-ecological-niche/) |
| papegaai | [animals.sandiegozoo.org](https://animals.sandiegozoo.org/animals/parrot) |
| bij | [askabiologist.asu.edu](https://askabiologist.asu.edu/bee-dance-game/introduction.html), [content.ces.ncsu.edu](https://content.ces.ncsu.edu/honey-bee-dance-language) |
| vos | [zodion.nl](https://www.zodion.nl/zoogdiersoorten/vos), [nationalgeographic.com](https://www.nationalgeographic.com/animals/mammals/facts/red-fox) |
| vleermuis | [animals.sandiegozoo.org](https://animals.sandiegozoo.org/animals/bat), [zodion.nl](https://www.zodion.nl/zoogdiersoorten/gewone-dwergvleermuis) |
| mier | [animals.sandiegozoo.org](https://animals.sandiegozoo.org/animals/ant) |
| schildpad | [nationalgeographic.com](https://www.nationalgeographic.com/science/article/how-the-turtle-got-its-shell-through-skeletal-shifts-and-muscular-origami), [ucmp.berkeley.edu](https://ucmp.berkeley.edu/anapsids/testudines/testudinesmm.html), [columbuszoo.org](https://www.columbuszoo.org/animals/aldabra-tortoise) |
| zeester | [oceanconservancy.org](https://oceanconservancy.org/blog/2019/01/03/7-facts-sea-stars-world/), [nps.gov](https://www.nps.gov/articles/000/creaturefeatureacadiaseastar.htm) |
| octopus | [smithsonianmag.com](https://www.smithsonianmag.com/science-nature/ten-curious-facts-about-octopuses-7625828/), [montereybayaquarium.org](https://www.montereybayaquarium.org/animals/animals-a-to-z/giant-pacific-octopus) |
| lieveheersbeestje | [kids.nationalgeographic.com](https://kids.nationalgeographic.com/animals/invertebrates/facts/ladybug), [colorado.edu](https://www.colorado.edu/asmagazine/2020/07/21/ladybugs-bright-colors-advertise-toxic-chemical-defenses) |
| hond | [akc.org](https://www.akc.org/expert-advice/health/do-dogs-sweat/) |

## Pictures

The animals are drawings the app already has: Letters' word pictures (which reuse the drawings of Kwartet,
Verstoppertje, Kleurenkermis, Ganzenbord, Mollentuin, Papegaai and others) and Kwartet's sheep, starfish, octopus and
ladybird, re-wrapped in a plain `<svg class="wj-pic">` (`art.js`). Every animal is a different shape and colour. The
picture sits on its own light card in both the light and the dark look, as the drawings are made for a light ground.
The tile (a small stack of cards with the giraffe), the age pictures and the week's fan are SVG drawn in code. No new
animal and no AI picture.

## Tests

- `tests/weetjes.test.js`: the 30 cards and their sources, the texts per language and age band (length, kind words),
  the pictures (no ids, `url(#)`, `<use>`, style, text or images), the age bands, `dayNumber`, the daily stack (size,
  the same on every device, never yesterday's cards over eight years, every card once a round), this week's cards, the
  thing to do, the free part, the release flag, the back button, and that nothing but the age is saved or sent.
- Smoke part `weetjes` (`tests/smoke.py`): `weetjes_hidden` (nothing while the flag is off), then with the flag on at
  390x844 under the real CSP by real taps: the tile on the Boekenplank, the three ages, today's stack card by card to
  Klaar voor vandaag by the arrows, the keys and swipes (also across the picture, which then does not wiggle; back from
  the end card), the end card said aloud, the wiggle, the Android back, the week's cards in the fold offering only OK on the web,
  then with everything open the week's cards and the Android back from a card of the week; the card at every age at 320x568, 844x390 and 768x1024 with nothing off
  screen and no sideways scroll, the dark look, German, and axe on the menu, a card and the end card.
