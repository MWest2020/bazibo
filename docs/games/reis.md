# Verhaalreis (Story Trip)

A story that goes on with every right answer, in `web/games/reis/` (id `reis`; on the Boekenplank since
28 Dec 2026, Mark: "story trip on bookshelf imho"; Rekenen before that; ages 3-10). Mark in chat,
27 Dec 2026: "for bazibo a game that progresses on each right answer. like a train or car. with an actual story. could
also do a [Jack] and the giant beanstalk [sort of thing] where good answers is a further climb up or running from the
giant." The design, with the name candidates and what was left out, is [docs/plans/verhaalreis-2026-12.md](../plans/verhaalreis-2026-12.md).

Live for players since 29 Dec 2026 as picture books (`reis` and `reis-boek` `true`; Mark's mail of 28 Dec 2026, 19:24:
"if you fix the feeedback, pleas ego live"; [release flags](../reference/release-flags.md)). The fourth map story
(`reis-terug`) stays `'test'`; the map stories are not shown while `reis-boek` is on.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Arithmetic and knowledge: counting, comparing, sums, money, hours, the clock and metres, asked by the fairy tale itself.
- **Secondary:** Sustained attention: a story of ten steps to the end scene.
- **EF:** not trained (knowledge): the questions come from the learning games; a calm "wait for the green lamp" stop is proposed.

## The picture books (flag `'reis-boek'`, 28 Dec 2026)

Mark's mail of 28 Dec 2026, 09:30: "The story games needs to be redone from scratch. What I am expecting is pages with
per page some story and a question. What time is it in the picture, how many x. Spell y or seek z." The design is
[docs/plans/verhaalreis-boek-2026-12.md](../plans/verhaalreis-boek-2026-12.md).

With `'reis-boek'` on (`true` since 29 Dec 2026) the menu is a shelf of two books (four with `'reis-boek-2'`: [the second shelf](#the-second-shelf-flag-reis-boek-2-29-dec-2026)), each with its three ages:
**De wolf en de zeven geitjes** (11 pages, free) and **Punt en de bonenstaak** (11 pages, the way down as its ending;
full version). Off: the map stories above. How a book is made, with the checklist for scale, grounding and frames:
[make a picture book](../how-to/prentenboek.md).

- **A page** (`boek-ui.js`) is a painted background (`web/games/reis/boek/<img>.webp`), one to three lines of the story
  (`#rb-text`, `reis.boek.<book>.p<n>`) and one question about the picture (`#rb-q`, `reis.boek.<book>.p<n>.<tier>`). A
  right answer turns the page (a calm 450 ms turn, none with reduced motion); a wrong one greys that choice and gives a
  gentle hint, after two the right one glows. The book never goes back, there is no timer and nothing is lost.
- **The book** (the polish round of 28 Dec 2026): a page is a leaf (the picture, the story under it, the page number
  "Bladzijde 3 van 8" at its foot) and, apart from it, the question with its answers; on a phone on its side the leaf
  is on the left and the question beside it. The cover is a hard cover in the book's colour with who the story is about
  and the title on a plate (`COVERS`); the end card is the last picture with everyone in it and the stars (mistakes
  only) on a ribbon (`ENDS`). `--rb-room` in `reis.css` gives each kind of question the room it needs.
- **The questions** (`boek.js`, pure and seeded): counting things drawn in the picture, sums of two kinds, rows to
  multiply, how many of a known number are not in the picture (`rest`: "Zeven geitjes wonen hier. Hoeveel zie je niet meer?"), so many
  times so many (`keer`: each kid in the picture gets {c} apples), the clock in the picture (whole hours, half hours, five minutes; always a big clock, its hands inside the ring of
  numbers), seek and find (who hides at one of the named places: tap it in the picture; every place is a button
  with its name for screen readers), which is the highest, the first letter or the whole word from letter tiles, coins
  (euros) and a ruler (steps of 1, 2 or 5 metres). Ages 3-5: count, find, whole hours, first letters; 6-7: higher
  counts, half hours, short words, sums; 8-10: five minutes, longer words, rows, money.
- **Spelling** only where the words are plain a-z (`SPELL_LANGS`: Dutch and English); in the other languages such a
  page asks its other question (`alt`: counting what the picture shows). The word is never written: a picture card
  shows the thing and the question carries the word for Voorlezen and screen readers only (visually hidden), so the
  child spells what it sees and hears; after a wrong tile the hint shows the word.
- **The youngest's clocks** (3-5) answer with three small clock faces to match the one in the picture, their words for
  Voorlezen and screen readers; from 6 the choices are the words ("half vijf").
- **Seek and find:** the hider looks out from behind the place, over its top edge or past its side (`peek` of a
  spot), cut off at that edge; the oldest see less of the head. Where the story says "in" or "under", the one who
  hides is there whole and at its own size: sitting under the table, the head on the pillow in the bed, standing in the
  wardrobe or the tall clock whose door stands open on exactly its painted door (`hole`, `case`).
- **The whole tale, every page bridged to the next** (Mark's review of 28 Dec 2026, 19:24): the goats' tale has its
  ending (the wolf swallows six kids whole, falls asleep under the apple tree, mother cuts them out "heel en
  vrolijk", the wolf falls in the well and runs off dripping: nobody is hurt) and no money; the beanstalk has the page
  where mother is not glad (the last coins on the table) before she throws the beans out, a giant asleep in a bed, the
  page where the hen asks to come along and the giant wakes, and a last page that says what the coins are ("Punt
  verkoopt het ei"). A page's words go by its `key` (`reis.boek.<book>.p<key>`), 1 to 11 in both books.
- **A word to make always has its subject**: the question first asks about the picture or the story ("Wat gooit moeder
  uit het raam? Maak het woord."), never only "make this word" (tested for Dutch and English).
- **One size for everyone** (`castArt` in `boek-ui.js`, `PEEK_SIZE` and `SIZE_CAP` in `boek.js`): a kid is 104 high
  on every page, also when it hides or is counted; the hen at the castle is a hen; the cow is bigger than Punt; Punt's
  arms begin at Punt's side (`joined()`), mother goat has a neck. A room's clock has hands on every page it is on.
- **Bazibo's house style** ([the style bible](../reference/reis-boek-style.md)): cut-paper flat pictures in the look of
  Mijn tuintje; a place is the same place on every page (the goats' house, Punt's cottage, the castle); the characters
  as the classic tales draw them (mother goat upright in a dress, an apron and a shawl, the kids in dungarees, the wolf
  an upright sly wolf in a waistcoat, at the window with a paw on the sill, never a paw alone); what is drawn over a
  picture (`boek-art.js`) has the pictures' ink outline at the same weight at every size, their palette, and a contact
  shadow where it stands: counted things stand on the page's `floor` (a table top, the earth of the flower box), the
  full row in front (`placed()` in `boek.js`).
- **The pictures** are generated by agy (Google's image model) in one style, with no characters, text or numbers:
  everything a question is about (the things to count, the clock's hands, the coins, the ruler, who hides, the
  characters) is drawn over them in code, so the answers are always right and change every reading. Provenance: the
  prompts in `tools/reis-boek-prompts.txt` (the polish round's pictures are edits of the first ones with reference
  pictures, two or three candidates each), the processing in `tools/reis-boek-images.py` (cut, scale, the palette).
- **Measured places** per picture (`SCENES` in `boek.js`, in a 1000x750 space): the clock, the hiding places (each button
  holds the face that looks out) and where the hider looks out.
- **Saved:** stars per book and age (`boek-<book>-<tier>`), as the map stories.
- **Tests:** `tests/reis-boek.test.js` (every page, age, language and 300 seeds: one right answer among different
  choices, the picture holding exactly what is asked, the clock on its age's grid, the backgrounds and prompts present,
  every string in eight languages, no skill names; everyone on a page, cover or end page drawable and inside the
  picture; counted things on their floor, the full row in front, the back row drawn first; the drawings' one outline
  at every size, no styles; the style bible and the prompts kept; one size for everyone, openings as big as their
  painted doors, Punt on a leaf, things on the table's top, the goats' ending and no euros there, a subject for every
  word to make); smoke part `reis-boek` (`reis_boek_flow`).

## The second shelf (flag `'reis-boek-2'`, 29 Dec 2026)

Mark's mail of 28 Dec 2026, 19:24, at the end of the review of the first two books: "Also, more stories would be
fucking awesome." Two more books, made with [the how-to](../how-to/prentenboek.md) from the tale to the reviews, on
the same engine. They are on the shelf only while `'reis-boek-2'` is on (`BOOK_FLAGS` in `boek.js`; `shownBooks()` in
`reis.js` lists them, `open()` in `boek-ui.js` refuses a hidden book), so `'reis-boek'` can go live without them: with
the flag off the game is the two books above and nothing else. Both are part of the full version (only the goats are
free); on acceptance their headings carry the red mark.

**De drie biggetjes** (Joseph Jacobs, *English Fairy Tales*, 1890, public domain; our own retelling; 11 pages). Nobody
is caught or eaten: the wolf blows the straw house and the house of sticks away and each pig runs on to the next
house, cannot blow the brick house down, takes a ladder to the chimney and lands with his tail in the soup ("Plons!
Au, warm!"), runs out of the door and never comes back; the three pigs live together.

| Page | Picture | The story | 3-5 | 6-7 | 8-10 |
| --- | --- | --- | --- | --- | --- |
| 1 | `p-road` | three pigs set off between the flowers | count flowers | count flowers | flowers in rows |
| 2 | `p-straw` | the first builds a house of straw | first letter (huis) | make *stro* | make *huisje* |
| 3 | `p-sticks` | the second builds with sticks | count sticks | count sticks | small sticks from each stick (`keer`) |
| 4 | `p-brick` | the third builds with bricks, a tall chimney | which is highest | ten bricks, how many gone (`rest`) | bricks in rows |
| 5 | `p-straw` | the wolf sneaks up: "laat me binnen!" | find the wolf | find the wolf | find the wolf |
| 6 | `p-sticks` | "Pffff", the straw flies; the pig runs to the sticks | count wisps | count wisps | twenty flew off, how many gone |
| 7 | `p-inside` | the sticks blow away too; all three inside, the door locked | the clock (faces) | half hours | five minutes |
| 8 | `p-roof` | the brick house stands; the wolf takes a ladder | rungs climbed | a rung every 50 cm | a rung every 60 cm |
| 9 | `p-inside` | bumping on the roof: wood on the fire, the big pot over it | count blocks of wood | blocks and sticks | blocks in rows |
| 10 | `p-inside` | "Plons!", tail in the soup, the wolf runs off | first letter (pan) | make *soep* | make *staart* |
| 11 | `p-inside` | the wolf never comes back; they eat together | the clock (faces) | half hours | five minutes |

**De kleine rode kip** (the English folk tale *The Little Red Hen*, public domain; our own retelling; 11 pages). The hen
asks "Wie helpt mij?" at sowing, mowing, the mill and baking; the cat, the dog and the duck say "Ik niet" each time.
The end is kind: "Wie de tafel dekt en straks afwast, eet gezellig mee", they do, and the next time all three call
"Ik!".

| Page | Picture | The story | 3-5 | 6-7 | 8-10 |
| --- | --- | --- | --- | --- | --- |
| 1 | `k-yard` | the hen finds grains on the yard | count grains | count grains | twenty found, how many in the sack (`rest`) |
| 2 | `k-field` | who helps sow? "Ik niet" three times | find the cat | find the cat | find the cat |
| 3 | `k-field` | the wheat grows higher and higher | marks high | marks of 10 cm | marks of 25 cm |
| 4 | `k-field` | who helps mow? "Ik niet" | count sheaves | ten wanted, how many to go (`rest`) | kilos per sheaf (`keer`) |
| 5 | `k-mill` | who helps carry the sack to the mill? | which is highest | count sacks | sacks in rows |
| 6 | `k-kitchen` | flour; who helps bake? | first letter (meel) | make *meel* | make *oven* |
| 7 | `k-kitchen` | the hen kneads; the dough goes in the oven | the clock (faces) | half hours | five minutes |
| 8 | `k-yard` | the bread cools on the windowsill; they come | count loaves | loaves and rolls | slices per loaf (`keer`) |
| 9 | `k-kitchen` | who helps eat? whoever lays the table eats along | first letter (brood) | make *brood* | make *tafel* |
| 10 | `k-kitchen` | they lay the table and eat together | the clock (faces) | half hours | five minutes |
| 11 | `k-field` | next time: "Ik!" three times | count grains sown | count grains sown | grains in rows |

What the engine learnt for them:

- **A book behind a flag of its own:** `BOOK_FLAGS` (`boek.js`); the cover on the shelf is `COVERS[book].img`; a
  book's colour (its hard cover and end page) is `--rb-cover` per `data-book` in `reis.css`; the smoke test reads the
  number of pages from `PAGE_COUNT`.
- **The ruler measures who the page says** (`climb` of a page): Punt on the beanstalk (as it was), the wolf on a
  ladder whose rungs are the ruler's marks (`'ladder'`, `ladder: [x at the ground, x at the top]`), or the wheat that
  grows (`'graan'`, `wheat: [x0, x1]`: green while it is low, golden when it is high). `meten(..., 'cm')` labels the
  choices in centimetres (`reis.unit.cm`).
- **A room's clock on the pages that do not ask it** shows ten minutes before the first page that asks it, halfway
  between two that do, ten minutes after the last: the time only goes on (the hen's kitchen is seen before its first
  clock page).
- **The drawings** (`boek-art.js`): a little pig, upright in dungarees, 104 high as a kid of the goats, in three colours
  (`pig`); the goats' own wolf, with a startled face and both paws up where he sits in the soup pot (`soupPot`, the
  pot's front wall drawn over him); the beanstalk's hen in rust red (`hen(..., red)`: the golden hen is untouched); the
  cat and the dog of the farm games and Mijn tuintje's white duck as they are (`farm()` in `boek-ui.js`); things to
  count (sticks, bricks, stalks of straw in the wind, blocks of firewood, bowls, plates, grains, sheaves, sacks, loaves,
  rolls); pictures of the words to make (`WORD_ART`).
- **A page may say when it is** (`clockAt`: [from, to] in minutes on the clock's face): the door is locked in the
  afternoon and dinner is at five or six, so `makeBook` draws that page's time again until it fits.
- **Voorlezen:** the voice packs do not hold the second shelf yet (`NOT_READ` in `tools/voorlezen/plan.mjs`): the
  device's voice reads it while it is `'test'`.
- **Tests:** `tests/reis-boek.test.js` (the block "the second shelf": the flag and the shelf, variety per age, sizes,
  the ruler, the clocks, the stories' own lines, the words to make, the docs and the service worker's list); smoke part
  `reis-boek` (flag off: two books exactly; on: four, both new books to their end at every age).

## Fairy tales from beginning to end (round 4, 28 Dec 2026)

Mark's mail of 28 Dec 2026, 01:08: "Goede opzet, maar ik mis het verhaal van begin tot einde, liefst erin verwoven: de
zeven geiten hebben 7 geitjes, een schoorsteen met een klok waarop we tijd kunnen aflezen. En ik bedoelde Jack and the
Beanstalk. Daarin meten we een nacht wachten, hoeveel uur. Er wordt wat verkocht, er zijn een aantal meters hoog etc."

So the questions now come from the story itself. Each fairy tale has ten stones; at every stone the story says what
happens (`reis.<tale>.line<n>`) and then asks its own question for the chosen age (`reis.<tale>.q<n>.<tier>`, a template
in `stories.js` that `rules.js` `fromTemplate` fills with new numbers every trip):

1. **De wolf en de zeven geitjes** (Grimm, public domain; free): moeder geit counts her seven kids and goes to the
   market; the wolf knocks, shows a grey paw, comes back with a white one; the kids hide (the youngest in the case of
   the big standing clock); the wolf finds nobody and falls asleep under the tree; moeder comes home, everyone comes
   out, the bell rings and the wolf runs off into the forest. Nobody is eaten or hurt. The questions: the seven kids
   counted, how many inside or elsewhere, ribbons and money at the market, knocks, ears and legs, the clock when moeder
   leaves and comes home, "welke klok is hetzelfde?" for the youngest. The scene of the goats' house shows the story
   stone by stone (no hero walks: the kids, moeder and the wolf are where the story has them).
2. **Punt en de bonenstaak**: our telling of the English folk tale (Jack and the Beanstalk) with Punt: the cow traded
   for beans, the beans thrown out of the window, one night's wait (hours from evening to morning, the night drawn on
   the map), the stalk of many metres (heights compared and added), the castle's gold coins and the hen with golden
   eggs; the giant wakes, laughs and gives Punt a golden egg for moeder (nothing is taken). The way down stays its own
   story (below).
3. The train and the car are parked behind `'reis-reizen'` (false): a quiz beside a map, not a fairy tale.

Per age: 3-5 count, compare (which kid is smallest, what is highest) and match a clock; 6-7 sums and differences to 20,
money, hours later and hours slept, whole and half hours on the clock; 8-10 tables inside the story, the clock with
minutes, metres and money. The app never names these skills (Mark's rule): the age cells show only the age.

## Playing

- **The menu**: a heading per story (its map as the picture, a short line), and under it three age cells (3-5, 6-7,
  8-10, each with what it practises and its stars). Leeftijden hides the ages a parent did not choose (`tagAges`).
- **A trip**: the map on top, the story line under it, then the question and its choices. Each right answer moves the
  train, the car or Punt one stone on (a glide of 0.7 s; still with reduced motion); at stones 2, 4, 6 and 8 the story
  says what happens there; after the tenth answer the end scene comes as the card, with the stars.
- **A wrong answer** greys that one choice and the line says something gentle that belongs to the story: "Het treintje
  wacht even. Probeer het nog eens." Near the giant (from stone 8 of the beanstalk, where the giant is met): "De reus snurkt en draait zich om.
  Probeer het nog eens.", and the giant rolls a little in its sleep (not with reduced motion). The route never goes
  back: the position is the number of right answers. After two wrong tries on one question the right answer glows
  ("Het goede antwoord licht op."), so no question stays stuck. No timers, no time limit, no losing.
- **Stars** count mistakes only: 3 with none, 2 with one or two, 1 with more.
- **Free**: De wolf en de zeven geitjes at every age (since round 4; before, Het feesttreintje). Punt en de bonenstaak and the way down are the full version: in the fold, and offered
  at the end of the train through "Meer verhalen" (`offerUnlock`; on the website the child's card has only OK).

## The improvement round (27 Dec 2026)

After the first reviews (gameplay 6-7.5/10, art 8/10: "a quiz with a map that moves forward"):

- **A line for every stone**: every stone between the beats has its own line (`reis.<story>.step1` … `step9`), so the
  story says something new with each answer.
- **The map reacts at a beat**: on arriving at stone 2, 4, 6 or 8 its landmark moves a little once (`.rs-lm.cheer`: the
  cows hop, the bridge wobbles, steam puffs out of the tunnel, the windmill's sails turn a quarter; the village, the
  farm, the forest, the dunes; the nest, the roofs, the clouds, the sleeping giant). Nothing with reduced motion.
- **More for 6-7**: four kinds in turn: plus, a missing addend (`7 + □ = 12`), minus, and a bond to ten (`3 + □ = 10`,
  with a ten-frame to see it). No trivial `+ 1`, `− 1` or `× 1` any more.
- **A bigger hero** on the map (the train ×1.3, the car ×1.35, Punt 46 units tall).
- **The colour question's picture** is a soft paint blob in the colour with the small mark the choices carry; its
  outline is never one of the shape question's shapes (before, yellow's whole picture was a triangle).
- **Sums with a box** (`7 + □ = 12`) are shown with the box and said in words ("7 plus hoeveel is 12?", `reis.say.*`):
  a screen reader and Voorlezen read the words, never the box. No line hurries the child (no "snel", "sneller"; tested).
- **A fourth story**, behind its own flag `'reis-terug'` (`'test'`; Mark may still say no): see below.

## Round 3 (28 Dec 2026)

- **The lines say what the map shows**: a duck on the river and birds in the air on the train's map, a butterfly by the
  beanstalk, flowers by the car's road, the kite flying over the beach at the end of the car trip; lines that named
  something not drawn (a cyclist, a cow by the road, a waving baker) were rewritten.
- **Ten-frames for every missing addend**: one frame for sums to ten, two up to twenty; the counters are the first
  number, the white cells up to the total; the empty white cells are what is missing; cells past the total are grey and
  dashed (`tenFrameSvg(n, total)`, tested).
- **The way down is laid out like the climb**: two stones on the cloud, six on the stalk, three on the grass to Punt's
  house.
- **Voorlezen**: Bazibo's own voice now has Verhaalreis's sentences (`tools/voorlezen/plan.mjs` and `render.py`, run
  incrementally: only missing packs were spoken).

## De bonenstaak: terug naar beneden (flag `'reis-terug'`)

The giant is awake and wants to play tag. Punt jumps down the beanstalk, one big jump per right answer; the giant climbs
after, always `GIANT_GAP` (3) stones behind (`giantPoint`, `giantGap` in `stories.js`): on a right answer both move one
stone, on a wrong answer nobody moves ("Punt blaast even uit. De reus wacht ook, met een grote grijns."). The giant
never gets closer and can never catch Punt; there is nothing to lose. At the bottom the giant climbs back up to the
castle, laughing (on the map too: the giant glides back up to the castle door), and only then Punt saws the stalk
through; the giant waves from the clouds (the end card). The giant is small (one hand on the stalk, one waving) and is
never closer than 60 units to Punt on the map (tested). Nobody
falls or is hurt (AGENTS.md). Full version only. Tested: the gap is the same after every answer of every trip
(`tests/reis.test.js`, `tests/reis.solvable.test.js`), and the smoke part checks the giant does not move on a wrong tap.
With the flag off the story is not in the menu and cannot be started.

## The stories

All three are our own; the drawings are in code (`art.js`). The friends are Disco's and Aankleden's (`friendSvg`), the
cows and sheep Speelplek's farm's.

1. **Het feesttreintje** (parked behind `'reis-reizen'` since round 4; free before): Blokje drives the little train with presents and balloons to Bol's party on the hill:
   the cows in the meadow, the bridge over the river, the tunnel, the windmill where Punt gets on, the party.
2. **Naar de zee**: Bol and Punt drive to the sea with a kite: the village and its baker, the farm with the sheep, the
   forest, the dunes, the beach.
3. **De bonenstaak**: after the public-domain fairy tale (Jack and the Beanstalk); only the idea of a bean, a stalk up
   to the clouds and a giant asleep in a castle is taken. Punt's kite is stuck in the clouds; Punt plants a bean, climbs
   past a bird's nest, above the roofs, through the clouds to the castle, then on tiptoe past the sleeping giant to the
   kite. The giant never wakes during the climb and never moves towards Punt; at the end he wakes, yawns, smiles and
   waves, and Punt floats down on the kite. Mark's "running from the giant" was left out on purpose: a chase only works
   if a wrong answer brings the giant closer, and that would be losing (AGENTS.md: calm, nothing lost).

The Dutch texts were drafted by agy (Gemini) from a brief with these rules and then edited; English and German written
from the Dutch; French, Spanish, Czech, Swedish and Turkish drafted by agy and read again (the friends' names as in every
game: Cube / Ball / Tri, Klötzchen / Kugel / Dreieck, and so on). No friend is ever "zijn"/"haar"/"hij"/"zij" (tested).

## The questions

Pure and seeded in `rules.js`, ten per trip, the kinds of an age in turn:

| Age | Kinds | Choices | From |
| --- | --- | --- | --- |
| 3-5 (`t1`) | counting 1 to 5 of the story's things (presents, sheep, beans); which balloon, bucket or bird is a colour; where the circle, square, triangle or star is | 3 | counting and shapes here; the colours are Kleurenkermis's four tier-2 colours, each with its own shape mark on the thing (`kermis/colours.js`), so colour is never the only cue |
| 6-7 (`t2`) | plus, a missing addend, minus, a bond to ten (with a ten-frame), up to 20, never below 0 | 3 | here: the other choices one or two off |
| 8-10 (`t3`) | a times table (1-10), a clock (quarter hours) | 4 | Tafels' `makeRound` (its slips as the other choices) and Klok kijken's tier `t3` (`randomTime`, `answerOptions`: real slips; the clock drawn by `klok/art.js`, the times in words by `phrase` in every language) |

Never the same counting, colour or shape answer twice in a row; no sum twice in a trip. Every question has exactly one
right choice and all choices differ, also as words in every language for the clock (tested over 300 seeds per age).
Words and letters are not used: they would hide the game in the languages without word lists.

## Accessibility and Voorlezen

The map is a `role="img"` with its name ("Het feesttreintje: stap 3 van 10"); the story line (`#rs-say`) and the
question (`#rs-q`) are `aria-live` and both are Voorlezen's play lines (`PLAY_LINES.reis`); the how-to card has the
speaker button. Every choice is a real button of 52 px or more named by its words (a number, a colour, a shape, a time);
a greyed one is `aria-disabled`. Nothing is spoken by itself.

## Saved

`games.reis`: stars per story and age (`trein-t1` … `bonen-t3`, `recordStars`, only ever raised) and `howSeen`. Both
shapes `sanitizePayload` already knows.

## Tests

- `tests/reis.test.js`: the questions per kind and age, an answer (right one on, wrong only greyed and counted once,
  the glow after two tries, nothing after the end), the stories' routes and lines, the shell, the art (no ids, url(#),
  styles or text), every string in eight languages with the same placeholders and no he or she for a friend.
- `tests/reis.solvable.test.js` (the completability proof): every story and age over 300 seeds
  (`SOLVABLE_SEEDS` for more) played by a child who always answers right, one who first taps every wrong choice, and a
  random child: all reach stone ten, and the position never goes down after any answer.
- Smoke part `reis` (`tests/smoke.py reis`, [smoke coverage](../reference/smoke-coverage.md)).
