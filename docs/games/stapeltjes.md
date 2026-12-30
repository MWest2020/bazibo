# Tegeltjes / Tiles (id `stapeltjes`; was Stapeltjes / Tile Stacks)

A calm tile-matching game of our own for children (Mark in chat, 29 Dec 2026: "mahjong voor cortibo? en misschien een
makkelijkere versie voor bazibo?"), in `web/games/stapeltjes/` (id `stapeltjes`, ages 3-10, in Puzzels after Paartjes;
the rules in `rules.js`, pure and tested; the drawings in code in `art.js`; the screens in `stapeltjes.js`). Picture tiles
lie on a table in one or two layers. The child taps two tiles with the same picture that are free, and they go away,
until the table is empty. It is the old public-domain tile patience made small: our own layouts and Paartjes' pictures
(`web/games/memory/art.js`, with their names `memory.pic.*`), no tile set, name or look of any product. Live for
players since 30 Dec 2026 (release flag `stapeltjes` `true`; Mark's mail of 29 Dec 2026, 23:33 CET: "Mag beide live.", with
the name of 30 Dec 2026, 01:59; `'test'` from 29 Dec 2026). In the Android and iOS apps with the next store version.

**Name.** Tegeltjes (Mark, mail 30 Dec 2026, 01:59: "In Bazibo mag het Tegeltjes heten of zo"), in the other languages the
game's own plain word for its tiles: en Tiles, de Plättchen, fr Tuiles, es Fichas, cs Destičky, sv Brickor, tr Taş Eşleştirme
(each its own: Groeitegels is Grow Tiles, Wachsende Plättchen, Tuiles qui poussent, Fichas que crecen, Växande brickor,
Büyüyen Kareler). Mahjong is Cortibo's name for its game, not Bazibo's (for a few hours on 30 Dec 2026, on acceptance only,
this game was called Mahjong). Before that: Stapeltjes / Tile Stacks (de Bilderstapel, fr Petites piles, es Pilas de
fichas, cs Hromádky, sv Brickhögar, tr Taş Yığınları). The id,
the release flag, the folder and the string keys stay `stapeltjes`. A layout is still called a stack in the game's own lines
("Kies een stapel", "Nieuwe stapel").

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks.

- **Primary:** Inhibitory control (EF): look before tapping: a grey tile waits, and a picture whose second tile is still held in must wait while another pair goes first.
- **Secondary:** Visual search and matching: find the second tile with the same picture among many.

Every picture is one pair, so the order of the pairs never decides whether the table can be cleared (that is what
keeps a child from getting stuck); the game is not a planning puzzle, and its page does not claim one.

## How it plays

- The menu: "Hoe oud ben je?" with three age cards (3-5 chosen by default and free; 6-7 and 8-10 in the fold of the
  full version), then "Kies een stapel" with that age's three layouts, each drawn from above. A layout starts a deal.
- A tile is **free** when nothing lies on it (not even a bit) and nothing lies next to it on its left or on its right in
  the same layer. Free tiles are white with their picture in full colour; tiles that are not free yet are grey with a
  faint picture, so the rule shows itself, and their name says why ("poes, er ligt nog een tegel op").
- A tap on a free tile picks it (a thick purple edge, a little higher; the line says "Zoek de tweede tegel: poes.", or,
  when the other cat is still held in, "De tweede tegel zit nog vast: poes. Kies eerst een ander paartje.", and that
  grey cat gets a dashed outline and a tiny shake for a moment).
  A tap on a free tile with the same picture takes both away (a short pop together and a fade, two notes; none with
  reduced motion), and the keyboard focus goes to the nearest free tile. A tap on a
  free tile with another picture picks that one instead; a tap on the picked one puts it down. A tap on a grey tile
  only gives a soft boop and a tiny shake (none with reduced motion), and the line says why it is not free yet (a tile
  lies on it, or it has neighbours on both sides), and what holds it in gets a dashed outline for a moment. Never a
  "wrong". Grey tiles lie flat (no thickness), free tiles
  stand up. Escape puts a pick down; the arrow keys move between free tiles as the table looks.
- The light bulb (`#st-hint`) rings a pair in dark orange (3:1 or more on the white face; as Schuifpuzzel, Treintje and
  Mollentuin help); a tile already picked keeps its pick and the ring shows its partner with it when that one is free
  (the line then says to tap the other ringed tile); a pick whose partner is held in is put down and another pair is
  ringed. After a quiet moment (12 s at 3-5, 20 s at 6-7; never at 8-10, where it would spoil the search on a big
  table: the bulb only) the same ring comes by itself, which does not count; the bulb on a ring already shown does not
  count either. The ring is in the tiles' names too ("(oranje rand)"). "Paartjes
  over: N" beside the bulb.
- Nieuwe stapel (the round arrow in the bar) deals the same layout again with other pictures.
- When the table is empty: a chime, then the end card: Nog een keer (the same layout, a new deal) or Andere stapel.
- 3-5: one flat layer of six pairs (Rijtjes 4 by 3, Bloem, Vlinder; at least six of the twelve tiles free at the start),
  the pictures children name first (six animals, three things that ride, three fruits). 6-7: two layers, 11 or 12 pairs
  (Heuvel with six tiles half over the ones under them, Brug over a bridge's deck, Toren up a tower). 8-10: two
  layers, 16 to 20 pairs (Berg, Kasteel, Golf). The 6-7 and 8-10 pictures: all 22 of Paartjes' fruit and picture-book
  pictures, at 8-10 also Paartjes' ten friendly shapes (32 pictures). Each age is an endless stream of deals; every deal
  starts with pairs to choose from (two or more at 3-5, three or more at 6-7 and 8-10), and the two tiles of a pair
  seldom lie side by side. The words say "witte tegels" for free tiles and "grijze tegels" for tiles that are not free
  yet, on the how-to card and in the line, so a child who cannot read "vrij" yet still has the rule.
- No timers, no move counter, no voice; the shell's sounds.

## Rules and internals

- `rules.js` is pure. Places are in half tiles: a tile at (x, y, z) covers x..x+2 by y..y+2 of layer z, so a tile in
  the second layer may lie half over two or four (Heuvel, Brug, Toren, Berg, Kasteel, Golf). `geometry` gives every place the places on it, under it
  and its left and right neighbours (the same layer, touching that side, overlapping in height); `isFree` is the rule.
- **Every deal is built backwards:** `deal(age, layout, seed)` takes pairs of free places away from the full layout
  until it is empty (`clearingOrder`); that order is a way to finish, and each pair gets its own picture. **Every
  picture is exactly one pair**, so a child can never get stuck: taking tiles away only frees others, so the first
  pair of that order still on the table is always free, whatever the child took before. `hintPair` (the bulb) is that
  pair. `reshuffle` (the same pictures dealt again over the tiles left, built backwards again) is a safety net that the
  game uses only when no free pair is left, which the tests show never happens.
- Stars count only the light bulb (`starsFor`): 3 without it, 2 with one or two, 1 with more. The ring that comes by
  itself, a tap on a grey tile or on two different pictures never count. Never losable at any age.
- Completability (`tests/stapeltjes.solvable.test.js`): for every layout of every age 1000 seeds (`SOLVABLE_SEEDS` for
  more), each deal cleared by its own order, by three random children (any free pair) and by following only the bulb.
- Free part (`meta.js`): 3-5 (`freeAges`), every layout. 6-7 and 8-10 offer the full version through `offerUnlock`.
- The table: one button per tile, laid out absolutely (the layer up lies a little higher, straight up, so it never
  hides a free tile's side, with a soft shadow; painted bottom layer first), its size from the space there is
  (`layout`: at most 110 px a tile, scaled on large screens); every tile is 48 px or more wide from a 320 px phone (44 px, this page's minimum, only on a
  small phone on its side such as 568x320 when the width has no room for more; a short screen scrolls the table up and
  down, never sideways), and every free tile can be tapped across its whole width. Free tiles are in the tab order; Enter
  or space on one is a tap; the keyboard focus is a ring of dark ink inside the white face (clear in both looks).
- A screen reader hears what happens through `#st-say` (polite; the same words again are heard again); the visible
  line `#st-status` is not live, so nothing is heard twice. No tile has `aria-pressed` (the picked one's name says "gekozen"), and their names say why
  they are not free ("poes, er ligt nog een tegel op" or "poes, links en rechts nog buren").
- Saved under `games.stapeltjes`: stacks cleared per age (`random`, `recordRandomSolved`), the how-to cards seen
  (`howSeen`: `a3`, and `a6` for 6-7 and 8-10), the last age (`lastAge`). The deal in hand is kept while the app stays
  open (Verder spelen); the Android back button goes to the menu.
- Voorlezen reads the line (`#st-status`) and the how-to card, in Bazibo's own voices since 30 Dec 2026 (nl, en, de and
  Nathalie: `web/voorlezen/<code>/stapeltjes-*.ogg`; the name as espeak-ng says it, no lexicon entry); the
  other five languages with the device's voice.
- Concepts only: the tile patience is an old public idea; never a product's name (not on screen, not in the stores), its
  tiles, layouts or look. Our own layouts, Paartjes' pictures.

## Tests

- `tests/stapeltjes.test.js`: the free rule (with at least six free tiles at the start of every 3-5 layout and a real
  second layer of four or more at 6-7 and 8-10) (rows, a tile on top, a tile half over two), every layout resting fully on
  the layer under it, never overlapping, even, at most 6 by 5 tiles and two layers; pairs per age; the deal (each
  picture twice, its order a way out); the bulb's pair; the reshuffle; stars; meta; the drawings (no ids, `url(#)`,
  `<use>`, style or text); calm words and the same placeholders in eight languages, a `{name}` never with an ending; the
  save through `sanitizePayload`.
- `tests/stapeltjes.solvable.test.js`: see above.
- Smoke (`tests/smoke.py stapeltjes`, flag forced on): `stapeltjes_hidden` no tile and no way in while the flag is off;
  `stapeltjes_flow` at 390x844 under the real CSP by real taps from the tile in Puzzels through the menu (axe), the
  how-to card, a known flat deal (a grey tile tapped: nothing goes, the line says so; two different pictures: the
  second picked; the bulb's orange ring and its pair taken by two taps; the ring that comes by itself), the rest by
  real taps along the bulb to the end card (2 stars; axe), saved, Nog een keer, Menu and Verder spelen, the Android
  back button; `stapeltjes_layouts` every age and layout at 320x568, 390x844 (English), 844x390 and 1280x800 (every tile
  48 px or more and on screen, the bulb clear of the table, no sideways scroll), an 8-10 deal played to its end card.
