# Winkeltje (Little Shop)

Counting money in a little shop drawn in code, in `web/games/winkel/` (id `winkel`, ages 3-10; the
money maths in `rules.js`, pure and tested in whole cents, never floats; the coins, notes, things
and tile in `art.js`; the screens in `winkel.js`). The child buys a thing by laying coins (and
later notes) from the purse on the counter until the price is paid, then taps **Betalen**
("Pay"). A tap on a coin lays it, a tap on the counter takes it back; dragging works both ways.
Nothing is ever wrong: too little shows what is missing (dashed ghost coins and "Nog € 1 erbij"),
too much marks what is over; after two tries the shop lays the right money itself. No timers, no
voice. Prices are written "€ 2,50" in Dutch and "€ 2.50" in English. The coins and notes are our
own: the right colours, the real sizes relative to each other and the value large, never the real
designs.

- t1 (3-5): whole euros up to € 5 with € 1 coins, a dot per euro filling as they are laid; then
  € 2 coins as "two at once".
- t2 (6-7): up to € 20 with € 1, € 2, € 5 and € 10 and 50-cent coins: pay exactly, then with as
  few coins and notes as possible (`fewest`, a bounded change-making table).
- t3 (8-10): cents with every coin; change from the till by counting up from the price
  ("€ 3,40 → € 3,50 → € 4,00 → € 5,00"); two things together; a budget (pick two things that fit).
- **Notes** (release flag `winkel-briefjes`, Mark's playtest of 5 Dec 2026): 3-5's round 2 and its
  random rounds pay € 5 to € 9 with a € 5 note and € 1 coins ("Een briefje van 5 telt voor vijf!");
  four coins never make enough, so the note is always needed. At 8-10 the child may also pay with
  € 20 and count the change.
- **US dollars** (release flag `winkel-dollar`, `'test'`: on on acceptance only until Mark's "live"): two money cards at the top of the menu, Euro and
  Dollar (Euros and Dollars in English; the price under each shows € or $), kept in the save. Coins 1, 5, 10 and 25 cent and bills of $1, $5,
  $10 and $20: 3-5 pays whole dollars with $1 bills and the $5 bill, 6-7 up to $20 with quarters,
  8-10 cents, change and a budget. Written "$2.50" in English and "$ 2,50" in Dutch. The bills are our
  own toy bills (each its own soft colour, the value large), never a portrait, seal or the words of
  a real bill.
- Rounds of 6 with stars by mistakes. Free: tier 1; tiers 2-3 and random rounds in the full
  version.
- Saved under `games.winkel`: stars per round, random rounds per tier, the how-to cards seen, the
  last tier and the money (`currency`: `eur` or `usd`; anything else is euro).
- **Completability** (`tests/winkel.solvable.test.js`): every fixed round and 200 random rounds per
  tier, in euros and in dollars, with and without the notes: the right money laid piece by piece from
  the purse is right, and after too little or too much the help always leads to the right money.
