# Egeltje (Little Hedgehog)

A garden maze, in `web/games/doolhof/` (id `doolhof`; ages 4-8): a little hedgehog walks between
hedges and picks up letters in alphabetical order, the letters of a pictured word, or numbers in
order. Mark asked for "a maze chase like eating an alphabet" that must not look or sound like
Pac-Man: a brown hedgehog seen from the side, black-blue birds with an orange beak, a green garden
with hedges between the cells, no chomping, no arcade sounds, no ghosts, no dying, no timer.

- `maze.js` (pure): a seeded depth-first maze on 5x6, 5x7 or 6x8 cells (lying down on a sideways
  screen), then every dead end opened and a few more gaps cut, so there are loops everywhere.
- `rules.js` (pure): the rounds, the steps, the crows. A swipe, an arrow on the pad, an arrow key
  or a tap beside the hedgehog walks it to the next crossing; it goes round bends by itself and
  stops at a hedge, on the right letter, and in front of a crow or a wrong letter (also a crow that
  stepped in during the walk): only a step the child chooses bumps or touches.
- Only the next few values are on the board (`WINDOW`), one tile per value (a letter that comes
  twice, the p in "appel", appears when the first is picked up). A tile is never placed where it
  would cut the garden in two (`placementOk`), so every letter can be reached without walking over
  another, after every step.
- A chosen step onto a wrong letter is a soft bump: the hedgehog stays, the letter stays ("Boink!
  Dat is de d. Zoek de c."), one mistake per letter; after two bumps the right one glows. Tier 1
  wrong letters never look like the letters asked for (`plainOk`, either way round; when a word is
  done, the old word's wrong tiles that look like the new word's letters are taken away).
- The crows are friendly and slow (a step a second, walking only after the first step, never onto
  the hedgehog). A walk stops in front of one; a chosen step straight into one makes the hedgehog curl up
  for a moment and roll back to the start of its corridor (at most 3 cells, `ROLLBACK`), and the
  crow flies to the far side of the garden. No letters are lost, and stars count wrong letters
  only (Letters' `starsFor`), never crows and never time.
- Three kinds and three tiers, harder by what must be told apart, not by speed:
  - **Het alfabet / The alphabet**: a-e (4-5, plain wrong letters such as an x or an s, one crow),
    ten in a row (5-6, look-alikes of the letters on the board: a d or a q next to the b), the whole
    alphabet (6-8, mirrored b/d/p/q first, two crows).
  - **Woordjes / Words**: three pictured words a round, from the word bank of the word games
    (`web/games/letters/bank.js`: Letters' build lists for tiers 1 and 2, 12 and 40 Dutch words,
    14 and 38 English; 28 Dutch and 27 English long words for tier 3, only pictures that plainly
    show one word; pictures from `letters/pictures.js`).
    Tier 1 three-letter words with every letter shown faintly and the next one big, tier 2 the
    word shown with look-alike wrong letters, tier 3 long words with the picture only (empty
    slots) and mirrored look-alikes.
    **More words** (release flag `doolhof-meer`, live on Mark's "mag live" of 8 Dec 2026, 22:09; Mark's mail of 8 Dec 2026): tiers 1 and 2
    take the bank's `BUILD_MORE` too, 39 Dutch and 39 English words in tier 1 (was 12 and 14) and 74
    and 73 in tier 2 (was 40 and 38), each with its picture ([Letters](letters.md)); and once every
    Woordjes round of a tier has stars, each play of one is a fresh garden with other words (the end
    card's button then says "Nog een"). The alphabet and the numbers are the same sequence in any
    garden, so they stay as they are. With the flag off, as before.
  - **Tellen / Counting**: 1-5, 1-10 with look-alike numbers (6/9, 1/7, 12/21), and counting in
    twos to 20 with the odd numbers in between as the wrong ones.
- Free: every round of tier 1 in all three kinds; tiers 2 and 3 and random gardens are in the full
  version (`meta.js`). Nothing is spoken; the only sounds are the app's own effects (a plink per
  letter, a soft boop, a soft thud for a crow, the end chime).
- Saved under `games.doolhof`: stars per round, random rounds done per kind and tier, how-to cards
  seen and the last tier per kind. A round in progress is kept while the app stays open ("keep
  playing"); the garden then waits for the next step.

**In German** (release flag `woorden-de-2`, true since Mark's "woorden-de-2 live" of 16 Dec 2026; [German words](../reference/words-de.md)): the
Woordjes rounds take German words (tiers 1-2 Letters' German build lists, Käse and Löwe from tier 2, tier 3 31 long
picture words with Küken and Würfel, `DE_LONG`), letters and word in capitals (KÄSE); tier 1 never lays an umlaut
next to its plain vowel (`plainOk` counts them as look-alikes; `letters/alphabet.js`); the ABC and number gardens
stay the Dutch ones in German.

**In French** (release flag `woorden-fr`, `'test'`, 16 Dec 2026; [French words](../reference/words-fr.md)): the Woordjes
rounds take French words in small letters (tiers 1-2 Letters' French build lists, tier 3 `FR_LONG`); tier 1 never lays
an accented letter next to its plain one.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Literacy and number order: the alphabet, a word or numbers in order.
- **Secondary:** Planning and problem solving (EF): choose a way through the hedges, around the crows, to the next letter.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Egeltje (id `doolhof`): a garden maze. The maze in `web/games/doolhof/maze.js`, the rounds,
steps and crows in `rules.js` (both pure, tested: every garden one piece without dead ends, every
board keeps every letter reachable without walking over another after every step (`placementOk`),
200 seeds per kind, tier, language and orientation played to the end with the crows walking by a
greedy child, a cautious one that never steps into a crow and one that keeps to the short way and
turns back to it after a detour, each within a step budget, the
wrong-letter and crow rules, crows never onto the hedgehog, next to it, a tile or each other).
The completability proof is `tests/doolhof.solvable.test.js` (Mark, 3 Dec 2026: "games moeten
altijd uitspeelbaar zijn"): random children walk every kind, tier, language, orientation and round,
bumping into hedges, wrong letters and crows, with these promises checked on every step, and the
guide finishes from wherever they stop. The letter to find is always placed: when no cell can take it, `refill` lets wrong tiles (then letters further on) make room (review of #181). There must always be a way for the hedgehog (Mark, 19 Nov 2026): after every step there is a way to
the right tile that no crow stands on (`hasFreeWay`, checked on every step of every tested round).
A crow never takes a step that makes that way longer or cuts it (`freeDistance`) and never steps
next to the hedgehog; a crow that has stood still `STILL_FLY` crow steps on the hedgehog's short
way (crows ignored) or next to it flies off; when a new letter lands behind a crow, the nearest
blocking crow flies off at once (`keepWay`); a garden with no room left for a crow off the way
sends it out of the garden for a while (`cell` -1, tested) until there is. A crow lands off both
ways. The controller restarts the crows' step clock when a flight starts, so a crow never walks
during its flight or hops on as it lands. It must never
look or sound like Pac-Man (Mark, 18 Nov 2026): no Pac-like name, no yellow round chomping figure,
no ghosts, no waka or arcade sounds, no classic maze layout. It stays calm: no dying, no game over,
no timer. Only a step the child chooses can bump or touch: a walk going on by itself (round a bend,
`stepHog(..., { auto: true })`) stops in front of a wrong letter and in front of a crow, also one
that stepped in between two steps. A chosen step onto a wrong letter is a soft bump (it stays, one
mistake per letter, help after two); a chosen step into a crow only makes it flutter off to a free
cell far away and off the hedgehog's way: the hedgehog stays where it is (a short surprised curl,
drawn only), no step back, nothing lost, no mistake; crows never cost stars.
Tier 1 wrong tiles are plain (`plainOk`: never a look-alike either way round of what is asked, also
after a word changes; tested on every step). Tiers are harder by
what must be told apart (Letters' `SIMILAR`/`LOOKALIKE`, `NUMBER_LOOKALIKE`) and how much of a word
is shown (`WORD_HINT`), not by speed. Words and pictures come from the word bank
(`letters/bank.js`: `BUILD` for tiers 1-2, `LONG_WORDS` for tier 3; pictures in `letters/pictures.js`). No voice. Free: tier 1 of every kind (`meta.freeTiers`).

## Willekeurig per age (`doolhof-willekeurig`)

Behind the release flag `'doolhof-willekeurig'` (`true` since 23 Dec 2026, Mark's mail of 23 Dec 2026, 13:47, on the digest: "bazibo alles live."; `'test'` from 22 Dec 2026; the design round of 22 Dec 2026, [puzzles for the
youngest](../plans/designs-2026-12.md#4-puzzles-for-the-youngest); Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook
voor de jongste, nu zijn ze alleen 8+"), as Kralenketting's `'kralen-willekeurig'`: in each kind of round, a Willekeurig card at the end of every age's rounds ("Willekeurig · 4-5", 5-6, 6-8), each press a new garden of that age; 4-5's is free like its rounds (counting to 5, a to e, words with every letter faint), the rest with the full version. Off: exactly as before.
Tests `tests/willekeurig.test.js`; smoke part `willekeurig`.

## The spikes (`egeltje-stekels`)

Mark's visual check of 22 Dec 2026, on Code's win card: "Egeltje heeft niet zijn stekels los": the spikes' feet sat on an
ellipse outside the body, so a band of the background showed between body and spikes. Behind the shared release flag
`'egeltje-stekels'` (`'test'`, Egeltje and Code; [release flags](../reference/release-flags.md)) the feet sit inside the
body, drawn behind it, and overlap, in the SVG (`hogSvg`: tile, menus, Code's garden and cards) and on the board canvas
(`drawHog`). Off: exactly as before (`tests/doolhof.test.js` keeps the old picture's hash). The other hedgehogs of the
app (Tuintje, Verstoppertje, Letters, Kermis) were looked at too and have no such gap.
