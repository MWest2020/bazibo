# Limonade (Lemonade)

A colour-sort pouring puzzle with lemonade glasses, in `web/games/schenken/` (id `schenken`; the
rules, the solver and the levels in `rules.js`, pure and tested; the glasses in `art.js`; the screens
in `schenken.js`). Mark, 1 Dec 2026: "Pouring glasses" (issue #136). Never wrong, no timers, nothing
spoken.

- Tap a glass (it lifts up), then another: the lemonade on top pours in when the same kind is on top
  there or the glass is empty, as much as fits. A pour that cannot happen just does not, with a short
  line why. Done when every glass holds one kind; a finished glass gets a straw and a lemon slice.
- "Terug" takes back the last pour, always, back to the start; "Opnieuw" goes back to the start at
  once.
- Every kind of lemonade has a colour and a sign on each layer (circle, square, triangle, diamond,
  star, heart, drop, leaf), so colour-blind children can play too.
- Levels: 12 per age, made from the level's id and proven solvable by a search (`solve`), never with
  a glass already done at the start. 3-5 three kinds in glasses of three; 6-7 four and five kinds in
  glasses of four; 8-10 six to eight kinds. Always two empty glasses.
- Stars by the number of pours against the level's `par` (the length of the way the solver found;
  not always the shortest, so a child can beat it): at par or better 3, up to half as many again 2,
  else 1. Undone pours still count. Never time.
- Free: the 12 levels for 3-5 (`meta.freeTiers`). The full version adds 6-7 and 8-10.
- Saved under `games.schenken`: stars per level, the how-to card seen and the last tier.
