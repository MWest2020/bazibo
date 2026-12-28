# Zweedse puzzel (Picture Crossword)

A small Swedish-style crossword with picture clues (Mark's idea of 4 Dec 2026: "zweedse
kruiswoordpuzzels werken ook misschien?", then "latere leeftijden mag wel met woorden, maar passend
voor de leeftijdscategorie"), in `web/games/zweeds/` (id `zweeds`, ages 4-10, in Puzzels; the
tiers, the generator, its checks and the typing rules in `rules.js`, pure and tested; the written
clues in `clues.js`; the arrows, the tile and the how-to picture in `art.js`; the screens in
`zweeds.js`). The clue squares hold a picture (or, from 8 on, sometimes a little speech bubble whose
sentence shows in the clue bar) with an arrow: the word runs from the next square to the right (→)
or down (↓). The child taps a clue or a square and types the letters on big keys, or on the
device's keyboard.

| Age | Words | Clues | Keys |
|---|---|---|---|
| 4-5 (free) | 2 words of 3 letters crossing on one letter (grid up to 5×5) | pictures | only the letters needed and 2 more (6-8 big keys) |
| 6-7 (2 free, 4 in the full version) | 4 words of 3-5 letters (up to 7×7) | pictures | the puzzle's letters and 4 more |
| 8-10 | 5 words of 4-7 letters (up to 8×8) | pictures and short sentences | 14 per word: its letters and more |

- **Playtest, 4 Dec 2026** (Mark: "zweeds mag de puzzle groter. oogt klein ... zweeds een hover met
  woord als het kan. Overall feel is nice :)"): the grid takes all the room it has, up to 128 px a
  square at 4-5, 104 at 6-7 and 96 at 8-10 (`MAX_CELL` in `zweeds.js`; it was 72 for all), and short
  upright phones get a one-line status and tighter keys so the grid grows there too (320x568: 4-5
  58 to 69 px, 8-10 28 to 31; 1280x800: 4-5 72 to 128, 8-10 72 to 85; 390x844 6-10 was already as
  wide as the screen). A picture clue shows its word as a small label above it (under it when there
  is no room above): on hover with a mouse, and on touch after a long press or a second tap on the
  clue already picked, for two seconds. The label is `aria-hidden` (the clue's name already says the
  word), takes no taps and never the focus; it is not counted as help. The look stays as it was.
- **Why a 4-5 mini** (the brief said 6-10 unless a tiny version works): the youngest already build
  three-letter words letter by letter in Letters ("Woordje maken", `BUILD_WORDS` t1), and with two
  such words, pictures they know and only 6-8 big keys, it is tapping tiles they recognise rather
  than spelling from nothing. The shared letter is the one new idea. Help gives any letter they
  cannot find, so a four-year-old always finishes.
- **Words**: 4-5 `BUILD_WORDS` t1; 6-7 the picture words of the bank (3-5 letters); 8-10 the picture
  words and the older words of `letters/older.js` (4-7 letters), each older word with a written clue
  in both languages (`clues.js`, tested: one per word, short, a sentence, never holding the answer).
  No lange ij. Each language has its own words; a puzzle is made for the language it is played in.
- **Generated and seeded** (`makePuzzle`): the menu's six puzzles per age are the same every time
  (seeded by round and language); random puzzles in the full version. A puzzle is only kept when
  `problems` finds nothing: every word has its own clue square right before it (never on a letter,
  never shared), every run of two or more letters across or down is exactly one word, crossings share
  their letter, the words hang together, and every letter is on that word's keys.
  `tests/zweeds.solvable.test.js` proves it for every menu puzzle and 200 random puzzles per age and
  language with checks of its own, types each to the end with the game's rules, and has random
  children type random keys and then only tap Help: every puzzle ends with every word right.
- **More words** (release flag `zweeds-meer`, live on Mark's "mag live" of 8 Dec 2026, 22:09; Mark's mail of 8 Dec 2026: "Ja, top. En ik snap dat er meer tekeningen gemaakt
  moeten worden. Het is wel nodig voor de speelbaarheid"): 4-5 takes Letters' tier-1 words with the
  bank's `BUILD_MORE` ([Letters](letters.md#letters)), 39 Dutch and 40 English words instead of 12 and
  14, each with its own picture (44 new drawings); 6-7 83 and 84 instead of 48; 8-10 139 and 132
  instead of 132 and 123. The six minis of 4-5 show 12 different words in each language, the
  most two words each allow (11 Dutch and 12 English before, `menuSeed`), and fresh ones (below)
  keep bringing others. With the flag off, the pools as before.
- **A fresh puzzle once the age is done** (the same flag; Mark: "als elke keer een andere puzzel zou als
  je de levels hebt uitgespeeld de default moeten zijn"): when all six puzzles of an age have stars,
  each play of one of them (from the menu, "Volgende puzzel" or the end card's button, which then says
  "Nog een" instead of "Nog een keer") is a fresh puzzle from a new seed, with the words of this
  session's puzzles laid last (`avoid` in `makePuzzle`, `rememberWords`: a bag per age and language,
  in memory), so the next one never repeats a word of the one before. Before that a menu puzzle is the
  same every time (its stars mean that puzzle); a fresh puzzle's stars go to the puzzle it was opened
  from, only ever raised. 6-7 has two free puzzles and four in the full version: it counts as done only
  with all six, so a free child never gets endless 6-7 puzzles (those are the full version's random
  ones, which take the same bag). `tests/zweeds.solvable.test.js` proves every menu and 200 random
  puzzles per age and language with both pools, and 60 fresh ones in a row per age and language.
  Smoke part `woorden-meer`.
- **In German** (release flag `woorden-de-2`, true since Mark's "woorden-de-2 live" of 16 Dec 2026; [German words](../reference/words-de.md)): 4-5
  two words of 3 or 4 letters (`TIERS_DE`; German has few three-letter nouns with a picture), 16 words spelled as
  they sound; 6-7 78 picture words (Käse, Löwe, Tür, Küken, Mücke with an umlaut); 8-10 617 words, 513 of them from
  our own German lexicon with a written German clue (`clues-de.js`, the word's `text`, shown in the clue bar like
  the Dutch and English ones), 61 with an umlaut or ß (Brücke, Straße). Grid, keys and labels in capitals, ß kept
  (STRAßE); the keys are German's letters in German order (a ä b ...; `letters/alphabet.js`): at 4-7 never an
  umlaut key next to its plain vowel unless both are needed, at 8-10 an extra key can be the plain sibling of a
  needed umlaut (Käse: a next to ä); a device keyboard's ä, ö, ü, ß type; screen readers name the keys and squares
  ("A-Umlaut"). Every menu puzzle and 200 random ones per age are proven
  in German too (`tests/zweeds.solvable.test.js`, `PUZZLE_LANGS`).
- **In French** (release flag `woorden-fr`, `'test'`, 16 Dec 2026; [French words](../reference/words-fr.md)): 4-5 two
  words of 3-5 letters in a grid of 6 by 6 (`TIERS_FR`: sac, bol, lune, jupe, tarte ...); 6-7 46 picture words; 8-10 605
  words, 520 with a French written clue (`clues-fr.js`); small letters with their accents, the keys in French order
  (e é è ê ë), a device keyboard's é, è, à, ç type; every menu puzzle and random ones proven (`tests/lexicon-fr.test.js`).
- **Gentle checking**: a word turns green as soon as it is right and keeps its letters; a full word
  that is not right only says "Bijna! Kijk nog eens, of tik op Help." Help (on the word picked)
  marks the letters that are not right yet with a soft orange ring; tapped again with all of those
  marked, it puts the first one right; with no wrong letter it gives the next letter (in violet).
  Always a step forward, never blocking. Stars count only the help asked (none 3, one or two 2, more
  1), never time or letters typed.
- **Input**: tap a clue (its word, the cursor on the first open square) or a square (tap it again at
  a crossing for the other word); the big keys and a wipe key; the device keyboard (letters,
  Backspace, the arrows to the next square that way).
- **Screen readers**: every square is a button named with its row, column and letter (empty, right,
  not right yet); a clue square is named by its picture or its sentence, its length and its
  direction; the clue bar (a live region) says the word picked; the line under the HUD says what
  happened ("Goed: zon!").
- No timers, no voice; the shell's sounds.
- Saved under `games.zweeds`: stars per puzzle, random puzzles per age, the how-to cards seen and the
  last age.

**The friend from Aankleden:** With a friend dressed in [Aankleden](aankleden.md), the friend dressed last cheers quietly beside the stars on the end card (a picture only; Mark, 5 Dec 2026).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Literacy and spelling: a small crossword with pictures, typed on big keys.
- **Secondary:** Planning and problem solving (EF): a crossing letter of one word helps or limits the other.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Zweedse puzzel (Picture Crossword, id `zweeds`, in Puzzels; Mark, 4 Dec 2026: "zweedse
kruiswoordpuzzels werken ook misschien?"): clue squares with a picture (from 8 on also a sentence,
`clues.js`, shown in the clue bar) and an arrow, the word from the next square right or down. Tiers in
`TIERS` (`rules.js`): 4-5 a mini of two `BUILD_WORDS` t1 words crossing, 6-8 big keys (the letters
needed and 2 more; free, with t2-1 and t2-2 in `meta.freeRounds`); 6-7 four picture words of 3-5
letters, the puzzle's letters and 4 more; 8-10 five words of 4-7 letters, pictures and sentences, 14
keys per word (`p.keys[i]`). `makePuzzle` keeps only a puzzle `problems` passes (a clue square right
before each word, never on a letter or shared; every run of 2+ letters is exactly a word; crossings
share their letter; connected; every letter on its word's keys). A right word turns green and is kept
(`lockedCells`); a full wrong word says "Bijna!"; `helpFor` marks unmarked wrong letters, then puts
the first marked one right, else gives the next letter: always a step forward; stars count help only.
A written clue never holds its answer (tested). After Mark's playtest (4 Dec 2026: "zweeds mag de
puzzle groter. oogt klein ... een hover met woord als het kan") the grid fills its room up to
`MAX_CELL` per age (128/104/96 px), and a picture clue shows its word in a small label (`.zw-tip`,
`aria-hidden`, no pointer events, never focused, not help): on hover with a mouse, on touch after a
long press or a second tap on the picked clue, for two seconds; above the clue, under it when there
is no room. `tests/zweeds.solvable.test.js`: every menu puzzle
and 200 seeds per age and language checked on their own, typed to the end, and random children who
then only tap Help always finish. Saved: stars per puzzle, random per tier, `howSeen`, `lastTier`.

## Willekeurig per age (`zweeds-willekeurig`)

Behind the release flag `'zweeds-willekeurig'` (`'test'` since 22 Dec 2026; the design round of 22 Dec 2026, [puzzles for the
youngest](../plans/designs-2026-12.md#4-puzzles-for-the-youngest); Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook
voor de jongste, nu zijn ze alleen 8+"), as Kralenketting's `'kralen-willekeurig'`: a Willekeurig card at the end of every age's minis ("Willekeurig · 4-5", 6-7, 8-10), each press a new mini of that age; 4-5's is free like its minis (two words of three letters), the rest with the full version (6-7's two free puzzles are menu puzzles; its random one has no id and stays the full version's). Off: exactly as before.
Tests `tests/willekeurig.test.js`; smoke part `willekeurig`.
