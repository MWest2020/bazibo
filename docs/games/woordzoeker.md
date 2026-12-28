# Woordzoeker (Word Search)

A classic word search with pictures (Mark's idea of 4 Dec 2026: "klassieke woordzoeker misschien ook
leuk met plaatjes? dus een beertje en dan beer zoeken", then "latere leeftijden mag wel met woorden,
maar passend voor de leeftijdscategorie. 4 jaar dus een 5x5 blok of zo"), in
`web/games/woordzoeker/` (id `woordzoeker`, ages 4-10, in Puzzels; the tiers, the generator and its
checks in `rules.js`, pure and tested; the tile and the how-to picture in `art.js`; the screens in
`woordzoeker.js`). A grid of letters with a word list of the puzzle's own words beside it. The child
drags from a word's first letter to its last (either way round); a found word gets its own colour,
and in the list a tick, that colour and a line through it.

| Age | Grid | Words | Directions | The clue |
|---|---|---|---|---|
| 4-5 (free) | 5×5, big letters | 3 of 3-4 letters | across and down (always one across); puzzles 5 and 6 also one word diagonally down to the right | a picture with a box per letter; a tap on it shows the word for a moment |
| 6-7 | 7×7 | 5 of 3-6 letters | across and down | a picture with its word |
| 8-10 | 9×9 | 7 of 4-8 letters | also diagonally (still left to right) | the word |
| 9-10 | 10×10 | 8 of 4-9 letters | also backwards and upwards | the word |

- **Playtest, 4 Dec 2026** (Mark: "Woordzoeker is enkel horizontaal? mag ook verticaal en moeilijkste
  level voor 3-5 diagonaal ... woordzoeker mag woordenlijst ernaast (custom voor woordzoekers)"):
  4-5 now has words down as well as across, and its last two puzzles one diagonal word (a how-to card
  says so once, `howSeen.t1d`; `dirsFor` and `isHard` in `rules.js`); a puzzle's newest direction is
  laid first, so every puzzle has it. The word list is its own card ("Woordenlijst" and a count like
  "1/3"): below the grid on upright phones and tablets (right under it, the grid sized first), a
  column beside it on sideways phones, tablets and desktop; compact on short screens (320x568).
- **Words**: 4-5 the short words children also build in Letters (`BUILD_WORDS` t2 in
  `letters/bank.js`, pictures that cannot be read as another word); 6-7 every picture word of the
  bank that fits; 8-10 the picture words and the older words of `letters/older.js` (about 90 words
  in each language from school, the weather, nature, space, sport, music, home, travel, animals and
  stories; spelling checked by `node tools/check-older-words.mjs` against OpenTaal and 12dicts, the
  rules in `tests/words.test.js`). Each language has its own words; a puzzle is made for the
  language it is played in. No word with the lange ij, no word that reads the same backwards and no
  word that holds a blocked word, forwards or backwards (so not "kip": backwards it says "pik").
- **Generated and seeded** (`makePuzzle`): the menu's six puzzles per age are the same every time
  (seeded by round and language); random puzzles in the full version.
- **Never the same pictures twice in a row** (Mark's mail of 8 Dec 2026: "Bij woordzoeker krijg ik
  wel 2x dezelfde woordzoeker 2x achter elkaar op age 4-5"): 4-5 has 38 words and a puzzle takes 3,
  so puzzles made from their own seeds alone often shared words (English 1 and 2 had salt and star,
  3 and 4 jar and owl). Now `menuPuzzle` makes each menu puzzle with the words of the puzzles before
  it in its age last in line (`avoid`, Kleurenkermis's "shown lately last" of #251), so the six
  puzzles of an age share no word; puzzle 1 is the one of before, and each is still the same every
  time (its stars stay its own). Random puzzles keep a bag per age and language for the session
  (`rememberWords`, in memory): the words shown lately go last, so the next random puzzle never
  repeats a word of the one before, and a word comes back only after most of the others. "Nog een
  keer" still plays the same puzzle again, on purpose. A pure fix, no release flag: the puzzles are
  as before, only their words are spread out (`tests/woordzoeker.test.js`, and the solvable test
  plays every menu puzzle as the game makes it and 40 random ones in a row per age and language).
- **Bigger word-list tiles** (release flag `woordzoeker-groter`, `true`: live for players since Mark's "Alles goed zo. Mag live allemaal." (mail of 11 Dec 2026, 11:04),
  `'test'` on acceptance before that; Mark's mail of 8 Dec 2026: "Ook mogen de tiles van de te
  zoeken woorden groter. Zodat het duidelijker is"): the class `wz-groter` on the screen. 4-5: the
  picture scales with the screen (94 px at 390x844 instead of 52, 68 at 320x568 instead of 44, 112
  on tablets), the letter boxes as wide as a letter and their font scaled so four always fit (23 px
  at 390x844 instead of 17); sideways a row per word with a bigger picture; on sideways phones less than twice as wide as
  tall (568x320 up to 736x414) the tick on the tile's corner, so the row fits the narrow column. 6-7: a bigger picture and word; 8-10's written lists a little bigger where there
  is room and as before on short screens, so the 9x9 and 10x10 grids keep their size. Smoke part
  `woordzoeker-groter` checks every layout with the flag on (also 568x320, 360x640, 736x414 and 710x390). While off,
  the list is exactly as before.
- **Other words every play** (the same flag, `woordzoeker-groter`; Kleurenkermis's `kermis-meer`
  approach of #251): with it on, every play of a menu puzzle, "Nog een keer" too, is made from a new
  seed with that puzzle's directions (4-5's 5 and 6 keep their diagonal) and the session's words last,
  so even replaying puzzle 1 brings other pictures; its stars stay the puzzle's. Smoke: puzzle 1,
  "Nog een keer" and puzzle 1 again from the menu share no word. While off, each menu puzzle is the
  same every time and the six of an age share no word (above). A puzzle is only kept when
  `problems` finds nothing: every word once, in a direction its age allows, no second copy in any
  direction, no BLOCKLIST word or blocked part readable anywhere (the filler is drawn again until
  none forms), no word inside another, and for 4-5 no filler letter that is a word's first letter.
  `tests/woordzoeker.solvable.test.js` proves it for every menu puzzle and 200 random puzzles per
  age and language with a scanner of its own, then plays each to the end by drags and by help only.
- **More words** (release flag `woordzoeker-meer`, live on Mark's "mag live" of 8 Dec 2026, 22:09; Mark's mail of 8 Dec 2026): the bank's `BANK_MORE` and `BUILD_MORE`
  ([Letters](letters.md)), each word with its own picture. 4-5 has 71 Dutch and 72 English words
  instead of 38 (palindromes like pop, kok and bib stay out, as before), 6-7 112 and 132 instead of
  74 and 89, 8-10 181 and 187 (194 and 199) instead of 168 and 173 (175 and 180).
- **A fresh puzzle once the age is done** (the same flag; Mark: "als elke keer een andere puzzel zou als
  je de levels hebt uitgespeeld de default moeten zijn"): with `woordzoeker-meer` on, a menu puzzle is
  the same every time until all six puzzles of its age have stars (its stars mean that puzzle, and the
  six share no word), and from then on every play of one of them (from the menu, "Volgende puzzel" or
  the end card's button, which then says "Nog een" instead of "Nog een keer") is a fresh puzzle from a
  new seed with that puzzle's directions and the session's words last. This takes over the "other
  words every play" of `woordzoeker-groter` (above), which made even a first play of a menu puzzle a
  fresh one: with both on, the bigger tiles stay and replays follow this rule. Smoke part
  `woorden-meer`; `woordzoeker-groter`'s smoke part checks its own replay with `woordzoeker-meer` off.
- **In German** (#261, step 2 of German; Mark's answer to the digest of 14 Dec 2026), behind the shared
  release flag `woorden-de` (live since Mark's "alles mag live" (15 Dec 2026)): while the app speaks German
  the game has a tile again and plays German words: the bank's pictures by `DE_BANK` / `DE_BANK_MORE`
  (`web/games/letters/bank.js`), the 4-5 words in `BUILD_WORDS.de` (three or four letters: Hund, Haus, Igel,
  ...), the written words for 8-10 in `OLDER_DE` (`older.js`). German nouns are written with a capital, so the
  grid and the words are shown in capitals (HUND) and said with one ("Hund gefunden"). With `'woorden-de'` alone
  only words without ä, ö, ü or ß (a-z, exactly as before); with `'woorden-de-2'` (live on Mark's "woorden-de-2 live", 16 Dec 2026; the grid's
  letters are German's own, `letters/alphabet.js`) from 6-7 on also Löwe, Käse, Küken, Tür, Mücke, Würfel and
  Fächer, at 8-10 Frühling, Höhle, Fußball, Küche, Brücke, König and more (`OLDER_DE_ACCENT`), with an ä, ö or ü
  in the filler now and then (`FILL_ACCENTS`), in capitals with ß kept (FUßBALL); 4-5 stays plain. A German puzzle also never shows a German
  rude, teasing or scary word in any line (`GRID_BLOCK_DE`, only for German puzzles, so the Dutch and English
  puzzles stay exactly as they were: checked by hashing every menu puzzle, 30 random ones per age and every
  pool before and after). The words were checked by agy as a native speaker (Mark speaks no German; verdict
  file in the PR). With the flag off a German app hides the game as before. The other word games (Letters,
  Zweedse puzzel, Slangetje's letters, Egeltje's words) wait for their German words
  (`DE_WORDS_READY` in `web/js/games.js`).
- **In French** (release flag `woorden-fr`, `'test'`, 16 Dec 2026; [French words](../reference/words-fr.md)): 4-5 the
  short French build words (no accent in the grid), 6-7 the picture words, 8-10 and 9-10 also written words of the
  French lexicon (`FR_WRITTEN`), in small letters with their accents, an accented letter in the filler now and then;
  `GRID_BLOCK_FR` keeps French rude words out of every line of a French puzzle only.
- **Never stuck**: a drag that finds nothing only says "Daar staat geen woord" (never counted); after
  three in a row the Help button glows. Help shows the first letter of a word still to find, then
  the whole word. Stars count only the help asked (none 3, one 2, more 1), never time.
- **Input**: a drag with a finger or the mouse (snapped to the nearest of the eight directions), two
  taps (the first marks the start), or the keyboard: the arrow keys move over the grid (one tab stop)
  and Enter or Space picks the first and the last letter.
- **Screen readers**: every letter is a button named with its row and column ("b, rij 2, kolom 3",
  and "gevonden" once found); the line under the HUD is a live region that says the word found and
  how many are left ("Gevonden: zon! Nog 2 te gaan."), and so does a hidden progress line. Each clue
  is named by its word (for 4-5 the picture is the clue, so a child who cannot see it hears it).
- **Reduced motion**: the glow of Help and of the hinted letters stands still.
- No timers, no voice; the shell's sounds.
- Saved under `games.woordzoeker`: stars per puzzle, random puzzles per age, the how-to cards seen and
  the last age.
- "beer" (Mark's example) is on the bank's blocklist because in English it is the drink, so no bear
  is hidden (not even "teddybeer", which holds it); the youngest find words like "zon", "vis" and
  "boom".

**The friend from Aankleden:** With a friend dressed in [Aankleden](aankleden.md), the friend dressed last cheers quietly beside the stars on the end card (a picture only; Mark, 5 Dec 2026).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Literacy: find words in a letter grid, pictures for the youngest.
- **Secondary:** Working memory (EF): hold the word's letters in mind while scanning the grid.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Woordzoeker (Word Search, id `woordzoeker`, in Puzzels; Mark, 4 Dec 2026: "klassieke woordzoeker
misschien ook leuk met plaatjes? dus een beertje en dan beer zoeken", then "latere leeftijden mag
wel met woorden, maar passend voor de leeftijdscategorie. 4 jaar dus een 5x5 blok of zo"): the tiers
in `TIERS` (`rules.js`): 4-5 a 5x5 grid, three picture words across and down (always one across),
puzzles 5 and 6 one word diagonally down to the right (`dirsFor`, `hardFrom`; Mark, 4 Dec 2026:
"mag ook verticaal en moeilijkste level voor 3-5 diagonaal"; a how-to card `t1d` once), the filler
never a word's first letter (free); 6-7 7x7, a picture with its word, across and down; 8-10 9x9, written words,
also diagonal (still left to right); 9-10 10x10, backwards and upwards too (only at the top level).
Words from the bank (4-5 only `BUILD_WORDS` t2) and from 8 on also the older words of
`letters/older.js` (`OLDER_WORDS`, written only, spelling by `node tools/check-older-words.mjs`, the
rules in `tests/words.test.js`); a word that holds a blocked word forwards or backwards, a palindrome
or one with the lange ij is never hidden (`usable`). `makePuzzle` keeps only a puzzle `problems`
passes (every word once in an allowed direction, no second copy in any of the eight directions, no
BLOCKLIST word or blocked part readable anywhere, no word inside another); seeded per round and
language, so a language change remakes the puzzle in hand. A drag that finds nothing is never
counted; after three in a row Help glows; Help shows a first letter, then the whole word; stars count
help only. The word list (Mark: "woordenlijst ernaast (custom voor woordzoekers)") is a card of the
puzzle's own words, "Woordenlijst" with a count: below the grid on upright screens, a column beside
it sideways and on desktop; 4-5 a picture with a box per letter (a tap shows the letters for a
moment), 6-7 picture and word, 8 on the words; a found word gets a tick, its capsule's colour and a
line through it. Keyboard: one tab stop on the grid, the arrows, Enter on the first and the last letter.
`tests/woordzoeker.solvable.test.js` checks every menu puzzle and 200 seeds per age and language
with its own scanner and plays each to the end by drags and by help alone. Never the same pictures
twice in a row (Mark, 8 Dec 2026): `menuPuzzle` gives the six puzzles of an age no word in common
(the earlier ones' words last, `avoid`), and random puzzles keep a bag per age for the session
(`rememberWords`); no flag, a fix. The bigger word-list tiles hang on `isOn('woordzoeker-groter')`
(the class `wz-groter`), and so does a new seed for every play of a menu puzzle ("Nog een keer"
too), the session's words last (Kleurenkermis's `kermis-meer`). Saved: stars per puzzle,
random per tier, `howSeen`, `lastTier`.

## Willekeurig per age (`woordzoeker-willekeurig`)

Behind the release flag `'woordzoeker-willekeurig'` (`'test'` since 22 Dec 2026; the design round of 22 Dec 2026, [puzzles for the
youngest](../plans/designs-2026-12.md#4-puzzles-for-the-youngest); Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook
voor de jongste, nu zijn ze alleen 8+"), as Kralenketting's `'kralen-willekeurig'`: a Willekeurig card at the end of every age's puzzles ("Willekeurig · 4-5", 6-7, 8-10, 9-10), each press a new puzzle of that age; 4-5's is free like its puzzles (5×5, three picture words, across and down only, `dirsFor`), the rest with the full version. Off: exactly as before.
Tests `tests/willekeurig.test.js`; smoke part `willekeurig`.
