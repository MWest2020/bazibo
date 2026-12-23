# Glijhockey (Glide Hockey)

Air hockey for two children on one screen, or against Bol, the gentle computer, in `web/games/glijhockey/` (id
`glijhockey`, in Actie right after Blokkenregen; the rules and physics in `rules.js`, pure and tested; the pictures in
`art.js`; the menu, the canvas, the fingers and the cards in `glijhockey.js`). Built from the designs of 22 Dec 2026
([part 2](../plans/designs-2026-12.md#2-glijhockey-air-hockey-for-two-on-one-screen), mockups a1-a4) after Mark ran
the Aanraaktest on his own phone and tablet (mail of 22 Dec 2026: "Aanraaktest is geslaagd": multi-touch works on his
devices). Behind the release flag `glijhockey`: `true` since 23 Dec 2026 (Mark's mail of 23 Dec 2026, 13:47, on the digest: "bazibo alles live."), `'test'` (acceptance only) from 22 Dec 2026. Our own name and look: no arcade, no neon,
no scoreboard in the middle; the game itself is old and belongs to everyone (concepts only).

- **The table**, seen from above: a goal in each short side, one puck, one round pusher per player. A phone shows it
  upright (one child at the bottom, one at the top); a wide screen (a tablet lying flat, a laptop) on its side (one at
  the left, one at the right): `fitTable` picks whichever is bigger. Each half has its own colour **and** its own sign
  on the pusher and on its goal dots: a ring (green) and a square (orange); Bol is blue with a face. Colour is never the
  only cue.
- **Together** ("Samen"): each finger belongs to the half it went down in and keeps that pusher while it stays down,
  also when it slides over the line (the pusher stops at the line). One finger per half; a second finger in the same
  half does nothing until the first lets go.
- **Against Bol** ("Tegen Bol"): every finger moves the child's pusher. Bol keeps the other goal. It sees the puck a
  little late (`bolDelay`), moves at a capped speed (`bolSpeed`), aims with a wobble and never smashes (a puck it hits
  goes at most `bolHitMax`). The threshold of the design, tested: a child who only holds the pusher in front of the
  goal and pushes now and then wins 3 in 4 or more (`tests/glijhockey.test.js` measures 80 of 80 in Rustig and 78 of 80
  in Wat sneller, to 5), and Bol still scores now and then.
- **How fast**: "Rustig" (calm, the default: a slow puck, wide goals, a slower Bol) or "Wat sneller" (opt-in, the full
  version: a quicker puck, narrower goals), like Kleurenkermis's race. Each has one top speed for the puck; it slows by
  friction and nothing ever speeds up as a match goes on. No clock and no time limit.
- **To 3, 5 or 7** (each with its dots and its numeral in the menu). A goal is a soft chime and a line for screen
  readers; after a short pause the puck comes back from the middle, gliding slowly to the one who let it in.
- **The end**: together, one card in two halves, each turned to its player: "Mooi gespeeld, allebei!", both rows of
  dots (who scored more shows only in the dots; no crown, no loser screen) and Nog een keer for both. The menu only
  through the pause card, so nobody leaves by accident for the other. Against Bol: the usual card with Nog een keer and
  Naar het menu. No stars: it is a game against someone, like Steen, papier, schaar.
- **The pause**: a round button on the line between the halves, at the table's edge (nobody's side). Its card: Verder
  spelen, Opnieuw beginnen, Naar het menu. The game pauses by itself in the background, on the Android back button, and
  when the system breaks off a touch (`pointercancel`: an app-switch gesture with four or five fingers, a palm): a calm
  card says nothing is lost; no goal is counted, the count and the puck stay where they were.
- **Keys** (two on one laptop): W A S D for the green pusher, the arrows for the orange one (against Bol both move the
  child's); a key moves the pusher the way it points on the screen, whichever way the table lies. Escape or P pauses.
- **Accessible**: real buttons with names; the table is one picture whose name says the count; a live line says each
  goal and the end; pushers 64 px or more across on a 390 px phone; with reduced motion the puck still moves (the game
  is motion) but its faint trail does not show.
- Free: Rustig, to 3 and to 5, together and against Bol, as often as wanted. The full version adds Wat sneller and to
  7 (in the menu's fold; a locked card offers the full version).
- No voice; the shell's sounds: a soft tok on a hit (louder for a harder hit), a click off a wall (both rate-limited),
  a chime for a goal, the win tune at the end. Voorlezen reads the how-to cards (the table has no header for its speaker button, so Glijhockey is in `NO_PLAY_LINE`).
- Saved under `games.glijhockey`: only the menu's choice (`lastMode`, `lastSpeed`, `lastTo`) and the how-to cards seen
  (`howSeen`). A match in hand is kept while the app stays open (Verder spelen in the menu); nothing about a match is
  stored or sent.

## Rules and internals

- **Fixed steps**: the physics runs at `STEP` (120 a second) whatever the screen's frame rate, at most 12 steps a frame
  (a long stall never rushes to catch up), only while the table is in view with no card over it and the page visible.
- **The table's units**: `W` x `H` (600 x 1000), side `a` at the bottom (`H`), side `b` at the top. The playing field has
  rounded corners (`CORNER_R`): a puck can never sit in a corner where no pusher could get it out. A frame (`BAND`) holds
  the goal dots, each player's along the long side in their own half, near their own end.
- **Never through a pusher**: each step is cut into `substeps` so that the puck and a pusher close in by less than half
  the puck's radius per substep at the top speeds (tested by firing the puck at top speed into a pusher rushing at it,
  at many offsets).
- **Bounces**: the pusher is heavy (the puck bounces off it with `hitBounce`, its speed then capped); walls with
  `wallBounce`. A puck held against a wall by a pusher slips out along the wall towards the middle (`SLIP`), never stuck
  under a pusher. A puck in a goal's mouth is taken in, never left half-way.
- **Fair**: both players have the same pusher, the same top speed and the same half; against Bol only Bol is slower.
- **Bol** (`bolTarget`): with the puck in the other half it waits in front of its goal (following the puck a little);
  with the puck in its half it goes behind it, as seen from the goal it aims at (with a fresh wobble each try), and
  through it; where it cannot get behind (a corner, its own end) it nudges the puck out towards the middle.

## Tests

- `tests/glijhockey.test.js`: the choices and the free part; pushers in their halves; the capped pusher speed; no
  tunnelling at the top speeds; one top speed that never grows and friction; walls and rounded corners; goals, the
  serve and the end; Bol's threshold in both speeds, never a smash; Bol gets the puck out of every corner; matches of
  two children end; the table on the screen both ways and the keys; the pictures; the strings in eight languages; a
  transfer.
- Smoke (`tests/smoke.py glijhockey`, the flag forced on): `glijhockey_hidden` (no tile, no way in while the flag is
  off); `glijhockey_flow` at 390x844 by real touches (the menu and its fold, Samen with two fingers at once, one per
  half, both pushers moving in the same frame, a finger over the line, a second finger in a half, a touch broken off by
  the system pausing the match with nothing lost, the end card in two halves and Nog een keer; Tegen Bol with a real
  swipe through the puck, its end card; the background and the back button; axe); `glijhockey_layouts` at 390x844,
  768x1024 and 1180x820 (the table upright or on its side, on screen, the pushers 64 px or more, the pause button 48 px
  or more on the line, no sideways scroll; screenshots).

## Art

Our own, drawn in code (`art.js` for the tile, the menu and the cards; the table on the canvas in `glijhockey.js` in the
same colours), after the Fable mockups a1-a4. Bol is Disco's friend Bol.
