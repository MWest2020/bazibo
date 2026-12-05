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
  (seeded by round and language); random puzzles in the full version. A puzzle is only kept when
  `problems` finds nothing: every word once, in a direction its age allows, no second copy in any
  direction, no BLOCKLIST word or blocked part readable anywhere (the filler is drawn again until
  none forms), no word inside another, and for 4-5 no filler letter that is a word's first letter.
  `tests/woordzoeker.solvable.test.js` proves it for every menu puzzle and 200 random puzzles per
  age and language with a scanner of its own, then plays each to the end by drags and by help only.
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
