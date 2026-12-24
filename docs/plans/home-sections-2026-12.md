# Home sections, December 2026: splitting Leren and Creatief

A design proposal, nothing built for players. Mark's chat of 24 Dec 2026:

> "ik denk dat alles met tekenen in bazibo een aparte sectie moet worden? niet enkel creatieve? en kan een ouder de
> sectie al ordenen?"
>
> "misschien andere secties ook onderzoeken op splitsing? learning is nu ook wat mengelmoesje"

The Tekenen section and the parents' ordering are being built separately (behind flags, with a data-driven
game-to-section table). This page looks at **all** the sections: what goes where, how many sections a phone home screen
can carry, the colours and marks, and how the age filter and Mijn spelletjes behave with the split. Mockups of the
recommended option are in [design/mockups-2026-12-sections/](../design/mockups-2026-12-sections/).

**Second round (24 Dec 2026).** Mark on the first round (#552): "Nee, dit klopt niet. Gevoelens is geen wereld en
elastiekje is geen rekenen. Graag een check". The first round placed games by their name and the old section. This
round checks every one of the 60 games: its meta.js, its code and how-to strings, and where that did not settle it its
first level played in Chromium (Elastiekjesbord, Egeltje, Kleurenkermis, Gevoelens, Kralenketting, Paartjes, Keukentje,
Groeitegels, Code, Beweegdisco, Verstoppertje, Verbind de puntjes). The result is [the check](#the-check-game-by-game);
two independent reviews read it ([below](#the-two-reviews)). What changed:

- **Gevoelens** leaves Wereld for a new section **Dit ben ik**, with Beweegdisco (from Muziek), Papegaai and
  Lachspiegel (from Vrij spelen): the kleuter theme "Ik" (my feelings, my body, my voice, my face).
- **Elastiekjesbord** leaves Rekenen for **Puzzels**: every round is copying a shape or its mirror image on a pinboard.
- **Code** leaves Puzzels for **Rekenen**: the first round had missed Mark's own word of 16 Dec 2026 in
  `codeer/meta.js`, "Het is voor mij learning of actie, niet echt een puzzel".
- Every other game stays where the first round put it; the check gives each its reason. Eleven sections instead of ten.

![The home at 390x844, second round](../design/mockups-2026-12-sections/home-390x844.png)

## Where we are

Six sections today (`GROUPS` in `web/js/games.js`), each game picks one with `group` in its `meta.js`:

| Section | Tiles | What is in it |
|---|---|---|
| Leren | 16 | clock, letters, maths, money, maps, planets, rubbish, kitchen, feelings, patterns, code, dots, geoboard, colour fair: a mixed bag |
| Boekenplank | 5 | three story books, Dierenweetjes, Zo zit dat (all free) |
| Puzzels | 13 | picture puzzles, logic puzzles and two word games |
| Bordspellen | 9 | board and card games against the computer or together |
| Creatief | 14 (13 in the apps) | drawing, music, dress-up, garden, play spot, parrot, mirror, calm table |
| Actie | 5 | bubbles, snake, blocks, hockey, move disco |

Leren and Creatief each hold three different kinds of thing. A parent looking for "something with sums" or "something
to draw" has to read 16 or 14 tile names. Puzzels hides the word games, which a parent looks for under language.

## 1. The recommended split: eleven sections

| # | Section (NL / EN) | Games, in tile order | Tiles | Ages |
|---|---|---|---|---|
| 1 | **Rekenen** / Numbers | Klok kijken, Kangoeroe, Tafels, Winkeltje, Kralenketting, Code | 6 | 3-10 |
| 2 | **Taal** / Words | Letters, Egeltje, Woordzoeker, Zweedse puzzel | 4 | 4-10 |
| 3 | **Wereld** / Our world | Kaartpuzzel, Planeten, Afval sorteren, Keukentje | 4 | 3-12 |
| 4 | **Dit ben ik** / All about me | Gevoelens, Beweegdisco, Papegaai, Lachspiegel | 4 (3 in the apps) | 3+ |
| 5 | **Boekenplank** / Bookshelf | De wereld, Uit de Lage Landen, Esopet, Dierenweetjes, Zo zit dat | 5 | 3-10 |
| 6 | **Puzzels** / Puzzles | Legpuzzel, Paartjes, Verstoppertje, Zoek de verschillen, Schuifpuzzel, Elastiekjesbord, Kleurenkermis, Picturedoku, Treintje, Mollentuin, Limonade, Groeitegels, Dogudoku | 13 | 3-10 |
| 7 | **Bordspellen** / Board games | Vier op een rij, Dammen, Tijgers en geitjes, Kamertje verhuren, Schaken, Ganzenbord, Ludo, Kwartet, Steen papier schaar | 9 | 3+ |
| 8 | **Tekenen** / Drawing | Tekenen, Leren tekenen, Kleurplaten, Verf mengen, Verbind de puntjes | 5 | 3-10 |
| 9 | **Muziek** / Music | Piano, Drumstel, DJ-set, Disco | 4 | 3+ |
| 10 | **Vrij spelen** / Just play | Aankleden, Speelplek, Mijn tuintje, Rusttafel | 4 (3 while Rusttafel is on acceptance) | 3+ |
| 11 | **Actie** / Action | Blokkenregen, Bubbels schieten, Glijhockey, Slangetje | 4 | 3+ |

All 60 games are placed exactly once ([check.py](../design/mockups-2026-12-sections/check.py) checks it against
`web/games/*/meta.js` and taxonomy.json). The default order keeps "learning first for the teachers" (Bazibo 2.0,
v2-proposal.md): the four school sections, the books (as today, right after Leren), then the play sections. Lachspiegel
is website only, so Dit ben ik has three tiles in the apps.

### Why each section

- **Rekenen.** Dutch school's rekenen-wiskunde: time (Klok), the number line, the tables, money (Winkeltje: the shop is
  the setting, every tap is counting money), patterns (Kralenketting: number sequences and growing patterns from 8) and
  Code (Mark's "learning, niet echt een puzzel"; every arrow is one step on a grid, Herhaal is 2x and 3x).
- **Taal.** Letters and words. The two word games leave Puzzels: a parent looks for them under language. Egeltje goes
  here because two of its three kinds are the alphabet and words; played, the screen says "Zoek de a" with look-alike
  letters lying about: the maze is the way, the letters are the task.
- **Wereld.** Wereldoriëntatie: maps, the solar system, rubbish, food (Keukentje, played, is a quiz about what goes into
  a dish and where it comes from, not pretend cooking).
- **Dit ben ik.** New in the second round. Gevoelens is about what happens inside the child (which face fits a story,
  the word for a feeling and what helps, "Hoe voel jij je vandaag?"), not about the world around it. Alone it would be a
  section of one tile, so it leads the kleuter theme "Ik": my feelings (Gevoelens), my body (Beweegdisco: the child
  copies moves, it plays no music), my voice (Papegaai) and my face (Lachspiegel). EN "All about me" and DE "Das bin
  ich" are the same preschool theme there.
- **Boekenplank.** Unchanged: Mark's own section (10 Dec 2026), all free, the brand violet and the three-books mark.
  Dierenweetjes and Zo zit dat are wereldoriëntatie in content, but they are read like a book and Mark put them here.
- **Puzzels.** Every puzzle in one place, now without the word games and Code, with Elastiekjesbord (all 30 rounds are
  "Maak deze vorm na" or a mirror round, checked by corners, with stars: a pinboard with task cards) and Kleurenkermis
  (a Stroop brain teaser: the reading from 6 is the trap, not the lesson). The order goes from looking (jigsaw, pairs,
  hide and seek, differences, sliding, the pinboard) to thinking (colour fair, picture sudoku, train, moles, lemonade,
  grow tiles, Dogudoku), so the youngest find theirs first.
- **Bordspellen.** Unchanged. Nine tiles make three tidy rows on a phone.
- **Tekenen.** Mark's wish, the same five as the Tekenen section being built: free drawing, the drawing lessons,
  colouring pages, mixing paint and connect-the-dots (which ends in a drawing the child colours in).
- **Muziek.** The instruments, the DJ-set and Disco (a music toy around its songs).
- **Vrij spelen.** The toys without a goal: dress-up, the play spot, the garden and the calm table. "Vrij spel" is the
  word kleuterleidsters use for it.
- **Actie.** The four arcade games, all calm by the hard rules (one pace, never faster). Slangetje eats numbers and
  letters, but the play is steering while it moves.

### How many sections a phone carries

Eleven, which the first round named as the most we would go to. The argument:

- **Space is not the limit.** A section costs one header line (about 40 px) and its padding; the home is a scrolling
  list either way (about 25 rows of tiles on a 390 px phone). Eleven sections instead of six add roughly one screen of
  scrolling in total, spread over the whole list.
- **Scanning is the limit.** The headers are the table of contents. With eleven, every header still names one kind of
  thing a parent recognises from school or home; past that, headers start to look alike and a parent reads names again.
- **The parents' screen** (Onderdelen op het beginscherm) gets one switch per section: eleven switches fit on two
  phone screens, and switching off "Actie" or "Muziek" means something precise.
- **No tiny sections.** The smallest have three tiles in the apps (Dit ben ik, Vrij spelen), four on the website.

### Age filter and Mijn spelletjes

- **Leeftijden** (3-5, 6-7, 8+) hardly changes the home: nearly every game spans 3-10 and its levels do the work inside
  the menu. Counted with `ages.js`: the only tiles that drop are Tafels for 3-5 (Rekenen 6 → 5), Letters and
  Verstoppertje for 8+ (Taal 4 → 3, Puzzels 13 → 12). Dit ben ik and Vrij spelen keep their three app tiles in every
  band. No section gets thin or empty in any band.
- **Languages without words** are the real edge case. In a language whose word games wait for their words (French live
  without `woorden-fr`, Spanish, Czech, Swedish, Turkish), Letters, Woordzoeker and Zweedse puzzel have no tile, so
  **Taal would be Egeltje alone**. The rule: a section with fewer than three visible tiles folds into the section its
  table names as `fold` (Taal → Puzzels, where Egeltje sits as a maze), and its header is not shown. Dit ben ik folds
  into Vrij spelen should it ever run short (today it does not). In Dutch, English and German nothing folds. The count
  is of the tiles that actually show: after the ages, the language, the release flags and `webOnly`.
- **Mijn spelletjes** stays the first section, above all others, and is not affected: its copies follow the tiles. A
  starred game keeps its star when it moves to another section (favourites are game ids, not sections).
- **Onderdelen op het beginscherm**: a parent who has switched off an old section today must not see it come back.
  Stored ids map forward once: `learning` off → Rekenen, Taal and Wereld off; `creative` off → Tekenen, Muziek and
  Vrij spelen off; Dit ben ik comes from Leren, Creatief and Actie and starts off only when all three were off;
  `puzzles`, `board`, `books` and `action` keep their ids. The new parent ordering stores section ids too, so it should
  ship with the new ids or map them the same way.

## The check, game by game

Sorted by the proposed section. "First round" is where #552 put the game; "sure" is the confidence after the two
reviews. Also as [check-en.csv](../design/mockups-2026-12-sections/check-en.csv), and in Dutch as
[check-nl.csv](../design/mockups-2026-12-sections/check-nl.csv) and [check-nl.png](../design/mockups-2026-12-sections/check-nl.png).

| Game | What the child does | What it trains | Section | First round | Sure | Why |
|---|---|---|---|---|---|---|
| Klok kijken | Turns the hands, reads analogue and digital clocks, sets an alarm, matches a clock to breakfast or bedtime | Telling the time | **Numbers** | Numbers | high | Time is part of rekenen-wiskunde (meten) in every Dutch method; every round is reading or setting a clock. |
| Kangoeroe op de getallenlijn | Makes a kangaroo hop along a number line (+1, -1, +10, over the ten) and taps Hier! | Adding and taking away on the number line | **Numbers** | Numbers | high | Number work exactly as groep 3-4 teaches it. |
| Tafels | Taps the answer to times-table sums; dots and a helping sum when stuck | Times tables | **Numbers** | Numbers | high | Plain arithmetic. |
| Winkeltje | Pays for a thing with coins and notes, later gives change and keeps to a budget | Money: counting, counting on | **Numbers** | Numbers | high | The shop is only the setting: every tap is counting money, and geld is part of rekenen. |
| Kralenketting | Picks the bead that continues a pattern: colours (3-5), shapes and sizes (6-7), number sequences and growing patterns (8-10) | Patterns and sequences | **Numbers** | Numbers | medium | From 8 the beads are number sequences (+2, +3) and growing patterns; patterns are a kleuter rekenen goal. For 3-5 (colours only, the free part) it reads as a puzzle, so Puzzels is the alternative (agy). |
| Code | Lays arrow cards (later Herhaal and the jump card) so Egeltje walks to the apple, then taps Lopen | Directions and steps on a grid, order, loops, if-then | **Numbers** (moved) | Puzzles | medium | Mark (16 Dec 2026, in codeer/meta.js): "Het is voor mij learning of actie, niet echt een puzzel" (round one put it back in Puzzels). Of the learning sections Rekenen fits: every arrow is one step, Herhaal is 2x and 3x, and routes on a grid are ruimtelijke orientatie, where a Bee-Bot sits in groep 1-2. Actie does not fit: nothing moves until the child taps Lopen. |
| Letters | Taps the same letter, the small letter for a capital, the missing first or middle letter, builds a word | Letter knowledge, first reading | **Words** | Words | high | The core of learning to read. |
| Egeltje | Walks a hedgehog through a garden maze and picks up the letters in alphabet order, the letters of a pictured word, or numbers in order | Alphabet order and spelling (two of three kinds); counting (one) | **Words** | Words | medium | Played: "Zoek de a" with look-alike letters lying about; the maze is the way, the letters are the task. Two of its three kinds are letters; the third (Tellen) keeps it at medium. |
| Woordzoeker | Finds the pictured words in a grid of letters by dragging from first to last letter | Recognising and spelling words | **Words** | Words | high | Reading words; a parent looks for it under language. |
| Zweedse puzzel | Types the word for each picture into a small crossword | Spelling | **Words** | Words | high | Writing words letter by letter. |
| Kaartpuzzel | Drags countries, provinces or continents to their place; later "Waar ligt...?" and capitals | Topography | **Our world** | Our world | high | Aardrijkskunde. |
| Planeten | Drags the planets to their orbit and the moons to their planet, taps a planet for its facts, a quiz | The solar system | **Our world** | Our world | high | Natuur en techniek. |
| Afval sorteren | Drags each thing to the right bin: gft, paper, pmd, glass, rest, back to the shop | Sorting waste, the environment | **Our world** | Our world | high | Natuur en milieu, after the real Dutch rules. |
| Keukentje | Taps what a dish needs (a sandwich with peanut butter: bread, peanut butter, not lettuce); later which dish, where an ingredient comes from, recipe steps, the odd one out | Food and where it comes from; order of steps | **Our world** | Our world | medium | Played: a quiz in a kitchen, with rounds and stars, not pretend play. The questions are about food, from field to plate. Could be Vrij spelen if it were free cooking; it is not. |
| Gevoelens | Picks the face that fits a little story (Bol gets a medal: trots); names a feeling and what helps; two feelings at once, the thermometer; "Hoe voel jij je vandaag?" and "Teken een gevoel" | Recognising and naming feelings (social-emotional) | **All about me** (moved) | Our world | high | Mark: not Wereld. It is about what happens inside the child, so it leads a section about the child itself. |
| Beweegdisco | Copies the move Blokje shows (march, arms up, star jump, stand still like a statue), eight counts each, with a warm-up and a cool-down | Moving the whole body, body awareness | **All about me** (moved) | Music | medium | The child plays no music here: it moves its own body. Next to feelings it is "how my body feels". It could stay in Muziek (it uses Disco's songs); Mark first put it under Actie. |
| Papegaai | Says something into the microphone; the parrot says it back in the child's own voice, then as a mouse, a bear, backwards, with an echo | Hearing and playing with your own voice | **All about me** (moved) | Just play | medium | Its subject is the child's own voice, as the mirror's is its face. It could stay in Vrij spelen as a toy without a goal. |
| Lachspiegel | Looks at itself in the front camera, bent by a funny effect (pudding, balloon head, twin); a tap is the next mirror | Seeing your own face and body, laughing at yourself | **All about me** (moved) | Just play | medium | The mirror is the classic of the kleuter theme "Ik". Website only, so it never counts for the apps. |
| Verhalen | Reads or is read picture stories, page by page | Reading and listening for pleasure | **Bookshelf** | Bookshelf | high | Mark's own section (10 Dec 2026). |
| Dierenweetjes | Turns a small stack of animal fact cards, new ones each day | Reading, knowing animals | **Bookshelf** | Bookshelf | high | Its content is Wereld, but it is read like a book, a few cards a day; Mark put it on the Boekenplank (14 Dec 2026). |
| Zo zit dat | Turns explainer cards: building a house, your body, from grain to bread | Reading, how things work | **Bookshelf** | Bookshelf | high | As Dierenweetjes: read like a book; Mark's choice in #513. |
| Legpuzzel | Drags the pieces of a picture to their place (9 to 60 pieces) | Looking, shapes, perseverance | **Puzzles** | Puzzles | high | A jigsaw. |
| Paartjes | Turns two cards at a time to find pairs; alone, together or against the computer | Memory | **Puzzles** | Puzzles | medium | Alone (the first choice) it is a memory puzzle. Played together it is a family game, so Bordspellen would also do. |
| Verstoppertje | Lifts stones, bushes and little doors to find the animal shown at the top; later two animals and "where did the frog live?" | Looking carefully, remembering | **Puzzles** | Puzzles | high | A looking puzzle. |
| Zoek de verschillen | Taps what is different between two pictures | Looking carefully | **Puzzles** | Puzzles | high | A looking puzzle. |
| Schuifpuzzel | Slides squares into the gap until the picture is whole | Planning moves, looking | **Puzzles** | Puzzles | high | A sliding puzzle. |
| Elastiekjesbord | Stretches rubber bands from pin to pin to copy a shape (a square, a house, an arrow) or its mirror image; one free board besides | Copying shapes, mirroring, a steady hand | **Puzzles** (moved) | Numbers | high | Mark: not Rekenen. All 30 rounds are "Maak deze vorm na" or a mirror round, checked by corners with stars, like a pinboard with task cards next to the tangram in a kleuter class. No pencil, nothing goes into the drawings album, so not Tekenen (both reviewers). |
| Kleurenkermis | Taps Ja or Nee: is the lemon the right colour (3-5), does the word have that colour (6-7); taps the colour of the letters, not the word (8-10) | Attention and not being fooled (Stroop); colours, colour words | **Puzzles** | Puzzles | medium | A brain teaser: the reading from 6 is the trap, not the lesson, and at 3-5 there is nothing to read. Could be Taal from 6. |
| Picturedoku | Puts each picture once in every row, column and box | Logic | **Puzzles** | Puzzles | high | A sudoku. |
| Treintje | Lays one track through every square, past the stations in order | Logic, planning a route | **Puzzles** | Puzzles | high | A path puzzle. |
| Mollentuin | Lifts the grass where no mole sleeps; the dots or numbers say how many moles are next to it | Logic (minesweeper) | **Puzzles** | Puzzles | high | A logic puzzle. |
| Limonade | Pours lemonade from glass to glass until every glass holds one kind | Planning moves, sorting | **Puzzles** | Puzzles | high | A sorting puzzle. |
| Groeitegels | Swipes so two equal tiles merge: dots that grow into a flower (3-5), numbers up to 64 or 256 (6+) | Planning moves; doubling | **Puzzles** | Puzzles | medium | The play is sliding and planning ahead; the numbers are the reward. From 6 (1 and 1 is 2, 2 and 2 is 4) Rekenen could be argued. |
| Dogudoku | Places one puppy per row, column and colour, puppies never touching | Logic | **Puzzles** | Puzzles | high | A logic puzzle. |
| Vier op een rij | Drops tokens to get four in a row, against the computer or together | Strategy, taking turns | **Board games** | Board games | high | A board game. |
| Dammen | Plays draughts | Strategy | **Board games** | Board games | high | A board game. |
| Tijgers en geitjes | Plays the goats or the tigers of Bagh-Chal | Strategy | **Board games** | Board games | high | A board game. |
| Kamertje verhuren | Draws lines between dots; whoever closes a box gets it | Strategy | **Board games** | Board games | high | A paper-and-pencil game for two. |
| Schaken | Plays chess | Strategy | **Board games** | Board games | high | A board game. |
| Ganzenbord | Throws the dice and walks the goose, can count every square itself | Taking turns, counting on | **Board games** | Board games | high | A board game. |
| Ludo | Plays Ludo or the Indian Pachisi | Taking turns, counting on | **Board games** | Board games | high | A board game. |
| Kwartet | Asks the others for cards to make sets of four | Taking turns, remembering who has what | **Board games** | Board games | high | A card game played against others; parents find it with the board games. |
| Steen, papier, schaar | Picks rock, paper or scissors against an animal, best of three | Taking turns, spotting a habit | **Board games** | Board games | medium | Not on a board, but a game against someone like the rest of the section. |
| Tekenen | Draws freely with a finger: brushes, paint bucket, mirror mode, stamps | Drawing | **Drawing** | Drawing | high | Drawing. |
| Leren tekenen | Draws a picture step by step over a dotted line, then colours it in | Drawing | **Drawing** | Drawing | high | Drawing. |
| Kleurplaten | Taps a colour, then a part of the picture; mandalas; a colouring page of a photo | Colouring | **Drawing** | Drawing | high | Colouring. |
| Verf mengen | Mixes paint pots on a palette: two colours make a new one; drops to a target; the colour wheel | Mixing colours | **Drawing** | Drawing | high | Paint, as in the art lesson; next to colouring. |
| Verbind de puntjes | Taps the dots 1, 2, 3... (later A to Z, counting in jumps); the lines make a drawing, which it then colours in | Counting order, a steady hand, colouring | **Drawing** | Drawing | medium | What the child makes is a drawing that it colours in, and Mark asked for "alles met tekenen" together. The dots themselves are counting, so Rekenen could be argued. |
| Piano | Plays the keys freely or plays along with a song | Music | **Music** | Music | high | An instrument. |
| Drumstel | Plays the drums freely or plays a rhythm along | Rhythm | **Music** | Music | high | An instrument. |
| DJ-set | Switches loops on and off (beat, bass, melody), records a set | Making music | **Music** | Music | high | Making music. |
| Disco | Picks a song, makes the dancers dance, changes the lights, throws confetti | Music and dance | **Music** | Music | medium | A music toy: it is about the songs. Could be Vrij spelen. |
| Aankleden | Dresses a friend from a wardrobe, colours its own top | Pretend play, choosing | **Just play** | Just play | high | No goal, nothing wrong. |
| Speelplek | Moves the friends and things around a house, opens the fridge, turns day into night | Pretend play | **Just play** | Just play | high | No goal: a dollhouse. |
| Mijn tuintje | Puts flowers, trees and animals in a garden, colours its own flower | Pretend play, arranging | **Just play** | Just play | high | No goal. |
| Rusttafel | Touches sand, a pond, lights, ribbons of colour; every touch answers softly | Calm cause-and-effect play | **Just play** | Just play | high | No goal, no end: free play in its purest form. (Not live yet.) |
| Blokkenregen | Turns and slides falling shapes to fill rows | Timing, space | **Action** | Action | high | It moves by itself and asks for timing, however slow. |
| Bubbels schieten | Aims and shoots bubbles to make groups of one colour | Aiming | **Action** | Action | high | An arcade game. |
| Glijhockey | Plays air hockey together or against Bol | Reacting, hand-eye | **Action** | Action | high | An action game. |
| Slangetje | Steers a snake to eat numbers in order, the letters of a word, or fruit of one colour | Steering and timing; counting, letters | **Action** | Action | medium | The play is steering in real time; the numbers and letters are what it eats. A parent who switches Actie off wants this off too. |

### The two reviews

Two reviewers read the table independently, each with the game code: agy (Gemini) as a Dutch teacher of groep 1-4 and a
parent, and a Claude (Opus) reviewer. Both agreed on 53 of the 60 placements as first proposed. Where they did not:

- **Elastiekjesbord.** The table first said Tekenen. Both said Puzzels: no pencil, nothing goes into the drawings album,
  all 30 rounds are copy and mirror tasks; "a spijkerplank met opdrachtkaarten sits in the puzzle cupboard next to the
  tangram" (agy). Taken.
- **Code.** The table first said Puzzels, as the first round did. Claude found Mark's own word in `codeer/meta.js` (16 Dec
  2026: "learning of actie, niet echt een puzzel") and said Rekenen; agy, without that sentence, said Puzzels. Mark's word
  settles it: Rekenen. Actie does not fit (nothing moves until the child taps Lopen).
- **Dit ben ik** (Gevoelens, Beweegdisco, Papegaai, Lachspiegel). Claude: coherent for a kleuter teacher ("Ik" is a
  standard groep 1-2 theme) but fragile: in the apps it has exactly three tiles and rests on Beweegdisco; Papegaai is
  the weakest member. agy: forced; a funhouse mirror and a helium-voice parrot are toys, Beweegdisco is a workout Mark
  first put under Actie, and "Dit ben ik" sounds young for an 8-year-old. agy would rename Wereld to "Jij en de wereld"
  (after the school domain "Oriëntatie op jezelf en de wereld") and put Gevoelens there. **Kept**: renaming the section
  would put Gevoelens back next to the map and the planets, which is what Mark rejected, and the section is a real
  kleuter theme that a parent can name. agy's alternative is the fallback ([open points](#gaps-and-questions)).
- **Kralenketting.** Claude: Rekenen (patterns are a groep 1-2 rekenen goal; from 8 number sequences). agy: Puzzels (for
  3-7, and in the whole free part, there are no numbers, only colour, shape and size, so a parent may see a puzzle, the
  same reaction as to the pinboard). **Kept in Rekenen**: the oldest rounds are number work and patterns are on every
  Dutch rekenen list; it is an open point.

Other points from the reviews, taken: the fold count must count the tiles that actually show (above); the stored
switches of Leren and Creatief must map forward (above); the `group` comments in the meta.js of Elastiekjesbord
("Leren, shapes and corners"), Beweegdisco ("mag onder actie") and Code are to be updated with the build so the next
check does not undo the move. Not taken: renaming Tekenen "Tekenen en kleuren" (Mark named it Tekenen) and Bordspellen
"Spellen" ("Spelletjes" is taken by Mijn spelletjes).

### Borderline games and the call made

| Game | Could go | Call | Why |
|---|---|---|---|
| Gevoelens | Wereld renamed "Jij en de wereld" (agy) | Dit ben ik | Mark: not Wereld; a renamed Wereld keeps it next to maps and planets |
| Beweegdisco | Muziek (first round), Actie (Mark, 1 Dec; agy) | Dit ben ik | it moves the child's own body and plays no music; Dit ben ik needs it to keep three tiles |
| Papegaai, Lachspiegel | Vrij spelen (agy) | Dit ben ik | the child's own voice and face; toys, so Vrij spelen is the fallback |
| Elastiekjesbord | Tekenen | Puzzels | copy and mirror rounds, checked, with stars |
| Code | Puzzels, Actie | Rekenen | Mark's "learning of actie, niet echt een puzzel" |
| Kralenketting | Puzzels (agy) | Rekenen | number sequences from 8; patterns are rekenen |
| Egeltje | Rekenen (numbers in order), Puzzels (maze) | Taal | two of three kinds are letters; the maze is the way |
| Kleurenkermis | Taal (6-7 reads colour words), Actie (its race) | Puzzels | a Stroop brain teaser; the race is opt-in |
| Verbind de puntjes | Rekenen (counting) | Tekenen | it ends in a drawing to colour; the Tekenen section being built has it |
| Paartjes | Bordspellen (together) | Puzzels | alone is the first choice |
| Winkeltje | Wereld (daily life) | Rekenen | every tap is counting money |
| Groeitegels | Rekenen (numbers up to 256) | Puzzels | the play is sliding and merging; the numbers are the reward |
| Keukentje | Vrij spelen (a kitchen) | Wereld | a quiz about food with rounds and stars, not pretend play |
| Slangetje | Rekenen, Taal | Actie | steering while it moves |

## 2. The alternatives

| Option | Sections | What changes compared with the recommendation |
|---|---|---|
| **klein** | 9 | Rekenen and Taal are one section, "Rekenen en taal" (10); Muziek and Vrij spelen stay one section "Creatief" (8). |
| **aanbevolen** | 11 | This page. |
| **groot** | 12 | Puzzels split in two: Denkpuzzels (Picturedoku, Treintje, Mollentuin, Limonade, Groeitegels, Dogudoku, Kleurenkermis: 7) and Kijkpuzzels (Legpuzzel, Paartjes, Verstoppertje, Zoek de verschillen, Schuifpuzzel, Elastiekjesbord: 6). |

All three carry the second round's game moves (taxonomy.json). Considered and left out: splitting Bordspellen into
strategy and family games. Nine tiles are three tidy rows, and parents look for "a board game", not for a kind of
board game.

**Recommendation: aanbevolen (11).** It answers both of Mark's asks (Tekenen apart, Leren no longer a mixed bag) and his
two corrections, and every section is one thing a parent can name. "groot" splits Puzzels on a line parents do not draw
themselves (agy, first round: "Kijkpuzzels" sounds invented); "klein" keeps two mixed bags.

## 3. Colours and marks

![Colours and marks, light and dark, and the marks at 110, 48 and 26 px](../design/mockups-2026-12-sections/colours-and-marks.png)

**The logo ring stays as it is.** Its five scraps are the five families of play (board, action, puzzles, learning,
creative) and Boekenplank stays violet outside it, so the logo, the icon and the store set do not change. Eleven
sections become eleven marks, not eleven logo colours. **Dit ben ik** (second round) is, like Boekenplank, a section of
its own outside the ring: none of the five families is about the child itself. It gets a leaf green, the one free hue
on the wheel (dark look: accent 8.01:1 on the base, ink 9.39:1 on its tint; the light scrap is 3.47:1 on the dark tint),
and its mark is a face cut out of the scrap (in [design.json](../design/mockups-2026-12-sections/design.json); the
image above still shows the ten of the first round).

**Families with a nuance.** The first section of a family keeps the family's exact colour (Rekenen ochre, Puzzels teal,
Tekenen pink; Bordspellen and Actie unchanged). Its siblings get a nuance one step round the colour wheel, each with its
own accent, tint and ink in the light and the dark look: Taal cinnamon, Wereld olive, Muziek orchid, Vrij spelen rose.
Without the nuance three ochre cards and three pink cards would stack on the home and read as the old mixed bag again;
with it neighbours differ visibly while each stays nearer its family than any other colour.

| Section | Light acc / tint / ink | Dark acc / tint / ink | Light: acc on white / on paper / ink on tint |
|---|---|---|---|
| Rekenen | `#b97f0a` `#f7edd4` `#7d5606` (today's Leren) | `#d9a234` `#3a2e14` `#f3cf86` | 3.44 / 3.22 / 5.62 |
| Taal | `#b9742c` `#fbe7d5` `#824c16` | `#dd9850` `#3d2616` `#f6c6a0` | 3.75 / 3.51 / 5.84 |
| Wereld | `#8b8e1c` `#edf1d0` `#5c5f0c` | `#b3b548` `#2f3013` `#dcdd94` | 3.51 / 3.29 / 5.84 |
| Boekenplank | today's brand violet | today's | 7.16 / 6.71 / 8.71 |
| Puzzels | `#2a8f88` `#e2f1ef` `#1d6b66` (today's) | today's | 3.90 / 3.65 / 5.40 |
| Bordspellen | today's terracotta | today's | 3.55 / 3.32 / 5.35 |
| Tekenen | `#c8508a` `#fae4ef` `#993963` (today's Creatief) | today's | 4.23 / 3.96 / 5.58 |
| Muziek | `#b257b4` `#f4e4f7` `#843a87` | `#cf87d6` `#351e3b` `#ebbcf0` | 4.27 / 4.00 / 5.89 |
| Vrij spelen | `#d4526c` `#fde6e4` `#a23448` | `#ee8296` `#3e1c23` `#f9b7c2` | 4.02 / 3.77 / 5.64 |
| Actie | today's blue | today's | 3.80 / 3.55 / 5.66 |
| Dit ben ik (second round) | `#3f8f4e` `#e3f2e2` `#2a6a37` | `#6cbf78` `#18321d` `#a9e2b1` | 4.00 / 3.75 / 5.62 |

Every accent is 3:1 or more on white and on the paper, every ink 4.5:1 or more on its tint (the brand rule,
`tests/brand.test.js`); in the dark look every accent is 5.7:1 or more and every ink 7.8:1 or more. The ratios are
Fable's own WCAG 2 calculation (`design/brand/tools/palette_check.py` imports a module that is not on this host); the
build checks them again in `tests/brand.test.js`. The alternatives' extra colours are in
[design.json](../design/mockups-2026-12-sections/design.json).

**Marks.** One mark per section in the logo's cut-paper language: a scrap in the section's accent, cut with eight
strokes, no two edges parallel, each scrap its own shape, with a cream pictogram cut out of it: 1+2 (Rekenen), a speech
bubble with an a (Taal), a globe (Wereld), three books (Boekenplank), a jigsaw piece (Puzzels), a pawn (Bordspellen), a
pencil (Tekenen), two notes (Muziek), a kite (Vrij spelen), a flash (Actie), a face (Dit ben ik). Paths and presentation attributes only, no
ids, `url(#)`, `<use>`, style or text (the drawing rule). They read at 26 px, the size of a section head. The b on a
family scrap (`markSvg`) stays the brand mark for the header, the icon and shared screens; it is no longer a section
head (with ten sections three ochre b's in a row would say nothing). Boekenplank's violet is too dark on its dark tint
(1.83:1, today's shelf mark has the same problem): the dark look gets a lighter violet scrap (`#7a6ee6`, 3.24:1).

**No family labels on the home.** A "Leren" label above Rekenen, Taal and Wereld would add a third level of reading
(label, section, tile) on a screen that must stay calm. The family shows quietly: siblings stand together in the
default order, share a base colour, and (optional, in the build) stand a little closer together than to the next
family (8 px against 18 px). The family names do help on the parents' screen: its switches and the ordering are grouped
under Leren, Puzzels, Creatief and so on there.

## 4. Mockups

Made with the real app: a copy of `web/` with only the section table, the names, the colours and the marks changed
([build.py](../design/mockups-2026-12-sections/build.py) with [taxonomy.json](../design/mockups-2026-12-sections/taxonomy.json)
and [design.json](../design/mockups-2026-12-sections/design.json); [shoot.py](../design/mockups-2026-12-sections/shoot.py)
takes the shots, [shoot-check.py](../design/mockups-2026-12-sections/shoot-check.py) the check table). Everything else
is the app's own CSS, home grid and tile drawings, rendered in Chromium at 390x844 (twice the pixels) and 1280x800, the
Christmas layer off, nothing starred, the flags as players have them on the website (so Rusttafel, still on acceptance
only, is not in Vrij spelen yet; Lachspiegel is in Dit ben ik). No page errors. Second round: rebuilt from the revised
taxonomy.json.

| Phone, 390x844 | Desktop, 1280x800 |
|---|---|
| [whole home](../design/mockups-2026-12-sections/home-390x844.png), [first screen](../design/mockups-2026-12-sections/home-390x844-top.png) | [whole home](../design/mockups-2026-12-sections/home-1280x800.png), [first screen](../design/mockups-2026-12-sections/home-1280x800-top.png) |

## Critique by agy (first round)

agy (Gemini) read the draft as a Dutch teacher of groep 1-6 and a parent of a 4- and an 8-year-old. What it said, and
what changed because of it:

- **Kralenketting and Elastiekjesbord in Rekenen: right.** Patterns and spatial reasoning are kleuter rekenen-wiskunde.
- **Code with the puzzles: right.** A Programmeren section of one tile is overkill.
- **Boekenplank apart from Taal: right.** "Parents love turning off games at bedtime while leaving reading on."
- **Beweegdisco in Muziek: right.** Muziek and dans, and it stays on when a parent switches off Actie.
- **Kleurenkermis is not a looking puzzle.** It trains inhibition, not searching. Taken: with Puzzels whole this no
  longer matters; in "groot" it goes to Denkpuzzels.
- **Gevoelens is odd under a world section.** Not taken: free play is the wrong home for a game with stories and stars,
  and a section of one is worse ([the call](#borderline-games-and-the-call-made)).
- **"Kijkpuzzels" sounds invented**, and a jigsaw or pairs is not a looking game. **It picked "midden" (10):** "keeping
  Puzzels unified removes the awkward Kijkpuzzels split", and nine board games need no split. Taken: the draft
  recommended eleven with the puzzle split; the recommendation is now ten, and the split is the "groot" option.
- **Age bands.** It feared thin sections for 3-5 and 8+. Counted with `ages.js`, that does not happen (nearly every
  game spans 3-10, [above](#age-filter-and-mijn-spelletjes)). Its point that Woordzoeker and Zweedse puzzel at 4 are hard
  before groep 3 holds only for their written levels: both start with pictures.

Fable changed two names of the draft: "Ontdekken" became **Wereld** (every section is discovering; "wereld" is what
school calls this mix, wereldoriëntatie) and the English of Vrij spelen is **Just play**, not "Free play" (in an app with
a paid unlock "free" reads as gratis). For "groot" it advises Strategie and Familiespellen should Bordspellen ever be
split, and advises against that split.

## Building it (after Mark's answer)

- One flag, `'secties-2'` (`'test'` first): with it off, `GROUPS` and every game's `group` are exactly as today.
- The layout table of `web/js/section-map.js` (being built with the Tekenen section): one more entry with the eleven
  sections, `remove: ['learning', 'creative']`, `from` for the stored switches and the order, and `fold` (Taal →
  Puzzels, Dit ben ik → Vrij spelen). Tested: every game in exactly one section, no section under three shown tiles in
  Dutch, the fold rule. The Tekenen section being built has the same five games as this plan's Tekenen.
- A game's screens take the colour of its section (`data-group` = the section id, its tokens in `style.css`), so a game
  in Taal is cinnamon inside too, as Fable advised; `meta.group` stays as the fallback and for the website.
- The `group` comments in the meta.js of the moved games say the new reason (Elastiekjesbord, Code, Beweegdisco,
  Gevoelens, Papegaai, Lachspiegel).
- The website's pages (`tools/gen-site.mjs`, `groupTitle`) name the section in each game's page and its "more like
  this" list, so they follow the table too.
- Strings for the new names in all eight languages; the marks in `design/brand/` first, then in code (presentation
  attributes only, `tests/brand.test.js` for the contrasts).

## Gaps and questions

1. Mark: akkoord with the eleven sections of the second round (or changes)? Default if no answer: **aanbevolen**,
   built behind `'secties-2'` on acceptance.
2. Dit ben ik is the one call the reviewers split on. If Mark finds it forced, the fallback is agy's: Wereld becomes
   "Jij en de wereld" with Gevoelens in it, Beweegdisco goes back to Actie, Papegaai and Lachspiegel to Vrij spelen
   (ten sections).
3. Kralenketting (Rekenen; agy: Puzzels) and Code (Rekenen; Mark's own alternative: Actie) are the two other calls
   that could go either way.
4. The tile Tekenen sits in the section Tekenen; Fable suggests naming the tile "Vrij tekenen". Default: the tile
   keeps its name (a rename touches strings in eight languages and the website pages).
5. The fold rule hides Taal in French, Spanish, Czech, Swedish and Turkish until their words are in; Egeltje then sits
   in Puzzels.
