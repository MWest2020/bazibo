# Moestuin (Vegetable Garden)

A farm game in `web/games/moestuin/` (id `moestuin`, in Wereld with the sections plan, `learning` without it, ages 4 to
7): the rounds and a choice pure in `rules.js` (tested), the drawings in `art.js` (the vegetables are Speelplek's farm
art, `speelplek/farm-art.js`), the screens in `moestuin.js`. Mark's mail of 26 Dec 2026: "Verder boerderij
spelletjes.", and after the proposal "Bouw alle spellen, achter preview per spel." Never wrong, no timers, nothing
spoken.

Behind the release flag `moestuin`: `'test'` (acceptance only) since 26 Dec 2026, its home tile with the red mark
([release flags](../reference/release-flags.md)). Off: no tile, no way in.

## Playing

A bed goes bare → sown → grown → harvested: the seeds sow it, the watering can makes the vegetable grow, the basket
harvests it (`TOOL_FOR`).

- **4-5, Zaaien, water, oogsten.** One bed and three tools (seeds, the watering can, the basket). Which does the bed
  need now? Drag the tool to the bed, or tap it. Two vegetables a round, three steps each.
- **5-6, Welk bedje?** Three beds at three different stages and one tool: which bed needs it? Drag the tool there, or
  tap the bed. Exactly one bed needs it (tested).
- **6-7, Op volgorde.** A vegetable's pictures from seed to harvest, shuffled (never in order): tap them in order into
  the numbered places (three cards, later four with the sprout).
- A choice that does not fit changes nothing, with a kind line; it is quiet for that step, and after two tries the
  right one glows. Six steps a round; stars count mistakes only (once per step).
- **Groeiend plantje of diertje** (`'ouders-groeien'`): Moestuin is in `GAMES` of `web/js/groeibeloning.js` and uses
  only its handle: `grow.start(ROUND_LEN, dots)` when a round begins, `grow.step()` when a step is done (never on a
  mistake), the end card through `grow.endCard`. Off (or the parent switched it off): nothing of it.

## Screen readers and keyboard

The bed is a picture named for its vegetable and stage ("Bedje met kool: gezaaid"), every tool, bed and card a real
button, the numbered places say what is in them. The line (`#ms-say`) is a live region; Voorlezen reads it when a
grown-up turned it on. Reduced motion: nothing glows in a loop.

## Free part

Every round for 4-5. 5-6 and 6-7 with the full version (`meta.isLocked`), folded under the free rounds.

## Saved

Under `games.moestuin`: stars per round (`recordStars`, only up), `howSeen` per age, `lastTier`. The plant's step is
Groeiend plantje of diertje's own (`settings.growPlants.moestuin`).

## Completability

`tests/moestuin.solvable.test.js`: every menu round and 400 generated rounds per age, finished by a child who tries the
choices in turn.

## Smoke parts

`moestuin` (`tests/smoke.py moestuin`): off no tile; the tile, the menu with the locked ages offering only OK, t1-1 with
its how-to card (a wrong tool by a real tap, the right one by a real drag, the rest by taps, 2 stars) with the plant
growing a step per step, t2-1 (a drag to a bed) and t3-1 (a card too early, then in order) in the full version, axe on
each kind, 320x568.
