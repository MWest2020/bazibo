# Slangetje

A snake game that teaches, in `web/games/slang/` (rules in `rules.js`, pictures in `art.js`, the
screens in `slang.js`, 30 levels in `levels.json`). Our own name and look: a friendly cartoon
snake on a grass board, everything drawn in code.

- Three kinds of round, each in three age tiers:
  - **Tellen / Counting:** numbered oranges, eaten in order: 1-3 for the youngest, up to 1-20,
    counting in twos (2, 4 … 20) and counting down (10 … 1) for the oldest.
  - **Letters:** spell a short word that comes with a picture, letter by letter (EI/EGG, ZON/SUN,
    BAL/BALL … WORTEL/CARROT). The words differ per language (`WORDS` in `rules.js`): the first
    eleven of the levels, and since 3 Dec 2026 38 more from the word bank of the word games
    (`web/games/letters/bank.js`, pictures from `letters/pictures.js`), 49 in all, at most 7
    letters. Random rounds pick by length: up to 4 letters in either language for 3-5 (25 words),
    up to 6 for 5-7 (44), every word for 7-10.
  - **Kleuren / Colours:** eat only the fruit of the shown colour; every colour also has its own
    shape (the bubble palette, with purple instead of light blue, so no round asks a child to tell
    blue from light blue). In the older levels the colour changes every few fruits.
- Ages 3-5: slow, the edges wrap around and the snake passes through itself, so a round can never
  be lost; the next thing to eat has a soft gold ring. Ages 5-7: faster, more on the board at once,
  still no way to lose. Ages 7-10: faster again, a fence around the board in most levels, stone
  walls in some, and bumping into a wall or yourself ends the round ("try again").
- A wrong bite is never a game over: a gentle "boop", the snake gets one part shorter and the fruit
  hops to another spot. A right bite gives a soft munch; the end of a round a chime.
- The snake waits for the child: a round (and a round coming back from the pause or the menu)
  starts with the first swipe or arrow. Steer by swiping on the board, by tapping where the snake
  should go, with the big arrow pad, or with the arrow keys on a computer.
- Stars: the youngest tier counts only mistakes (no clock for three-year-olds); the older tiers
  also want the round inside a time (`starsFor`, `parSeconds` in `rules.js`; the snake's own time,
  pauses not counted).
- Free: 10 of the 30 levels, the first ones of every kind (`free: true` in `levels.json`).
  `npm test` checks the level data (walls on the board, never on the start, no walled-off pockets,
  every word spellable) and plays every level to the end in both languages, upright and sideways,
  without a mistake.
- Readable on small phones: things are drawn at almost a whole square, numbers and letters at
  0.6-0.7 of a square, and when a 13-wide board would give squares under 20 px (small phones,
  short sideways phones) the round uses the same level two squares smaller each way, with the
  corner walls moved in (`sizeOf`, `wallCells`). The smoke test measures every number and letter
  at 11 px or more on 320×568, 568×320 and 640×360.
- Things never appear right in front of the head (also after a turn typed ahead), next to another
  thing or in a pocket, so a needed thing is never fenced in by wrong ones.
- The board only animates while something moves (the snake, an effect, the youngest tier's help
  ring); a snake waiting for a swipe costs no frames.
- How-to cards follow the level: counting shows its own numbers (1, 2, 3 … or 2, 4, 6 … or
  10, 9, 8 …), and the oldest tier says that bumping into a fence, a stone or yourself counts.
- Leaving a round for the menu keeps it while the app stays open ("keep playing"); it is not saved.
  A kept letters round spells the new language's word after a language switch.

**In German** (release flag `woorden-de-2`, true since Mark's "woorden-de-2 live" of 16 Dec 2026; [German words](../reference/words-de.md)): the
letters levels spell the German word of the same picture (`WORDS[id].de` from `letters/words-de.js`: EI, SONNE,
BALL, FISCH, HUND, BIRNE, APFEL, BLUME, TRAUBEN, BANANE, KAROTTE), and German random rounds pick by the German
length (`WORDS_BY_TIER_DE`), with LÖWE, KÄSE and KÜKEN since the letters are German's own (`letters/alphabet.js`),
leaving out only the pictures without a German word of 7 letters or fewer (Schnecke);
a round with such a word is dropped on a switch to German (`spellable`). Dutch and English rounds are unchanged.

**In French** (release flag `woorden-fr`, `'test'`, 16 Dec 2026; [French words](../reference/words-fr.md)): the letters
levels spell the French word of the same picture in capitals with accents (`SLANG_FR`: SOLEIL, BALLON ...); the egg has
no French word to eat letter by letter (œuf), so its two levels take the bus in French (BUS, `SWAP_FR`, `levelWords`);
random rounds by the French length (`WORDS_BY_TIER_FR`).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Number and letter order: eat numbers in order, the letters of a word, or one colour.
- **Secondary:** Inhibitory control (EF): steer past the fruit that is not next; in the older colour levels the colour to eat changes every few fruits.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Slangetje: rules in `web/games/slang/rules.js` (pure; `pathDirection` is the path finder the tests
and the smoke test play with), 30 levels in `levels.json` (`size` is [short, long]; walls are
given for the upright board and turned on a sideways one). `npm test` plays every level to the
end in both languages and orientations; a new level or word must pass that. The youngest tiers
must never be losable (wrap-around, no bump into yourself, no walls). `WORDS` is the first eleven
plus `MORE_WORDS`, ids from the word bank (`letters/bank.js`, in capitals, at most 7 letters, no
lange ij); the random rounds pick by length (`WORDS_BY_TIER`: up to 4 letters for the youngest, up
to 6, then all), and `tests/slang.solvable.test.js` eats every word up. That file is also the
always-finishable proof (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): every level
and `SOLVABLE_SEEDS` random rounds per kind and tier on every board eaten up (the oldest tier by a
guide that keeps its tail in reach), and random children on all of them: the next thing always on
the board where the head can get to it, and every round ending, won or bumped (the try-again card).

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the shared pictures follow their games, and the Kleuren card's fruit are no longer cut off by its edge.
