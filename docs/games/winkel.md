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
- **US dollars** (release flag `winkel-dollar`, `true`: live since Mark's "Alles goed zo. Mag live allemaal." (mail of 11 Dec 2026, 11:04); `'test'` before; `winkel-briefjes` too): two money cards at the top of the menu, Euro and
  Dollar (Euros and Dollars in English; the price under each shows € or $), kept in the save. Coins 1, 5, 10 and 25 cent and bills of $1, $5,
  $10 and $20: 3-5 pays whole dollars with $1 bills and the $5 bill, 6-7 up to $20 with quarters,
  8-10 cents, change and a budget. Written "$2.50" in English and "$ 2,50" in Dutch. The bills are our
  own toy bills (each its own soft colour, the value large), never a portrait, seal or the words of
  a real bill.
  In American English (`'en-us'`, [American English](../reference/en-us.md)) a child who has not chosen yet starts in
  dollars; a choice made stays.
- Rounds of 6 with stars by mistakes. Free: tier 1; tiers 2-3 and random rounds in the full
  version.
- Saved under `games.winkel`: stars per round, random rounds per tier, the how-to cards seen, the
  last tier and the money (`currency`: `eur` or `usd`; anything else is euro).
- **Completability** (`tests/winkel.solvable.test.js`): every fixed round and 200 random rounds per
  tier, in euros and in dollars, with and without the notes: the right money laid piece by piece from
  the purse is right, and after too little or too much the help always leads to the right money.
- **Groeiend plantje of diertje** (flag `'ouders-groeien'`, a parent's choice in Settings › Voor ouders; [shell UI](../reference/shell-ui.md#groeiend-plantje-of-diertje)): every finished round grows a plant (or hatches an egg) one step, shown big above the stars on the end card; grown after 5 rounds in this game. Nothing shows while the child plays; mistakes do not matter, a round left halfway does not count.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Money and number: pay with coins and notes, later with cents and change.
- **Secondary:** Planning and problem solving (EF): combine coins to make the price, later work out the change.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Winkeltje (Little Shop, id `winkel`; Mark, 25 Nov 2026, the "Geld tellen" of the parents' page): a little
shop drawn in code: an awning over a shelf with the things and their price tags, the shopkeeper
behind the counter and a till on the counter (hidden only on narrow sideways phones, where the
counter has no room for it). The child buys a thing by laying coins (and later notes) from the purse on the
counter until the price is paid, then taps Betalen; a tap on a coin lays it, a tap on the counter takes
it back, and both can be dragged (a copy of the coin follows the finger, moved by `el.style`; a drop on
the counter lays it, a coin from the counter dropped anywhere else goes back). Taps are handled on
pointerup (Chrome sends no click for the first touch after a drag), the click after a tap or drag is
eaten, and a click without a pointer before it (the keyboard) still taps. The money maths is pure in `web/games/winkel/rules.js`, in whole cents, never floats (tested
in `tests/winkel.test.js`: every round's answer payable from what the round offers and judged right,
`fewest` against a brute force and against the greedy euro with plenty of coins, change counting up
to what was paid, 200 seeds per tier). Tiers by age, harder by the maths, never by speed: t1 (3-5)
whole euros up to € 5 with € 1 coins (a dot per euro fills as they are laid), then € 2 coins "two at
once"; t2 (6-7) up to € 20 with € 1, € 2, € 5, € 10 and 50 cent, paying exactly and then with as few
pieces as possible (`goal: 'fewest'`); t3 (8-10) cents with every coin, change from the till (paid € 5
or € 10, prices in 5 cents like cash in the Netherlands, counted up from the price: "€ 3,40 → € 3,50 →
€ 4,00 → € 5,00"), two things together, and a budget (pick two things that fit; at least one pair
fits and at least two do not). What lies in a purse or the till is `WALLETS` (every amount a kind asks
is payable, tested); the things and the prices they may have are `ITEMS` (an apple never costs € 18;
every price a tier asks has two things, tested). When the amount is exact, every way of making it is right (Mark's playtest, 25 Nov 2026: "€ 4 kan met
2*1 plus 2 of 2*2"): tested exhaustively, every set of coins and notes from the purse or till that
makes the price, over the menu's rounds and 200 seeds per tier, is judged right (in a `fewest`
question right with the fewest pieces, otherwise "fewer, please", never too little or too much);
3-5 never asks for the fewest, and the twos purse holds two € 1 coins so € 4 is 1 + 1 + 2 as well
as 2 + 2 (before it held one, so 1 + 1 + 2 could not be laid). The shopkeeper (Mark: "feedback is
iets meer shop en als het kan een diertje als winkelier") is a mouse in a sage apron (`keeperSvg`,
its colours `KEEPER`: taupe with pink ears, never black round ears, shorts or gloves; nothing from a
franchise), standing behind the counter, and says everything in a speech bubble beside it, as a shop
would; the lines are pure (`shopLine` gives a key and its values, `lineText` the text through `t()`,
every sentence with a capital; tested in both languages for every kind): a greeting with the price
at the start of a question ("Goedemorgen! Een vlieger, dat is € 6.", `winkel.hi.*` in turn and the
thing with its article `winkel.a.<id>`; after a try the price again without a greeting), in a
`fewest` question plainly up front ("Kun je betalen met zo min mogelijk munten en briefjes?"), in change "Tel jij
wat je terugkrijgt?", for a budget "Welke twee neem je mee?". Nothing is ever wrong (`judge`): too
little shows what is missing (the coins that would make it as dashed ghosts, "Nog € 1, alsjeblieft.";
when the purse cannot make the rest, like € 3 from the twos purse with both € 1 laid, `swapFor`
marks the fewest pieces to take back and shows the ghosts of a right answer: "Pak eerst € 1 terug en
ruil."), too much marks what is over (the pieces that make it, if any: "Dat is € 1 te veel. Pak die
maar terug."; none, like € 3 paid 2 + 2: "Dat is € 1 te veel. Kun je het precies betalen?" with
`swapFor` marking what to take back and ghosting what goes on instead, the simplest swap among the
fewest pieces back; change: "... Dat mag terug in de kassa."), the right amount with too many pieces
says "Het klopt! Kan het ook met minder munten en briefjes?";
right is thanked ("Dank je wel! Veel plezier met je vlieger!", food `ITEMS[].food`: "Smullen maar
van je appel!"; change: "Dat klopt! Dit krijg je terug.") while the thing goes into a paper bag on
the shelf (`bagSvg`) and the shopkeeper bobs slowly (CSS only, still with reduced motion; no
flashing, no voice); the same counter paid again counts nothing; after `MAX_TRIES` the shop lays the right
money (small coins first) or picks a pair that fits; a child who leaves in the pause before that
sees it on "Verder spelen" before the next question. An amount comes back in a round only when its
kind has run out of others (tested). `starsFor` counts mistakes only. The money is our
own (`art.js`): copper 1, 2 and 5 cent, gold 10, 20 and 50 cent, € 1 a gold ring round silver and € 2 a
silver ring round gold, the real sizes relative to each other (`SIZE_MM`), notes grey, red and blue with a band and
soft circles, the value large; never the real designs (no national side, no map or stars, no banknote
architecture, no ECB marks; tested). Prices through `money()`: "€ 2,50" in Dutch, "€ 2.50" in English,
whole euros "€ 3" (8-10 always with cents). The youngest see every coin on the counter on its own; 6-7
and 8-10 see a pile per coin with its count (so the counter never outgrows a phone), and the
ghosts as a small ghost per coin with its count, first on the counter so they stay in sight. Sideways phones
put the shop over the whole width (shelf left, shopkeeper right over the counter) and the sum of two
things on the counter (`#wk-sum-side`). The keeper, the till and the bag have no ids, `url(#)`,
styles or text (tested). No timers, no voice;
the sounds are the shell's (`plink`, `click`, `boop`, `bounce`, `chime`). Every coin, note, thing and
button 48 px or more. Free: tier 1 (`meta.freeTiers`); the full version adds tiers 2 and 3 and random
rounds (`randomCard`, `recordRandomSolved`). Saved: stars per round, random rounds per tier, the how-to
cards seen and the last tier (all shapes `sanitizePayload` already knows; a transfer round trip is
tested). New things need a drawing in `ITEM_ART`, a price range in `ITEMS` (and `food` if eaten),
`winkel.item.<id>` and `winkel.a.<id>` in both languages.
**Notes and US dollars** (Mark's playtest, 5 Dec 2026: "Geen optie om met Amerikaans geld te betalen
en geen biljetten"), each behind a release flag: `winkel-briefjes` brings the note of 5 to 3-5 (kind
`notes`: € 5 to € 9 from a purse of one note and four € 1 coins, so the note is always needed; in
round t1-2 and the random rounds, `KINDS_NOTES`; "Een briefje van 5 telt voor vijf!") and lets 8-10
pay with a note of 20 for something of € 10 or more and count the change (from the same till); `winkel-dollar` adds the money cards Euro / Dollar
at the top of the menu (saved as `currency`, anything else is euro: `cleanCurrency`; a round
in the other money is dropped on a switch). In dollars (`WALLETS_USD`, `CURRENCIES.usd`): coins 1,
5, 10 and 25 cent, bills of 1, 5, 10 and 20; 3-5 pays with $1 bills and the $5 bill (`twos` becomes
`notes`, there is no 2), 6-7 with quarters, 8-10 the same kinds; "$2.50" in English, "$ 2,50" in
Dutch. The bills are a toy look of our own (`NOTE_USD`, each bill its own soft colour, as wide as the
box in its real proportions), never a portrait, seal, building or the words of a real bill (tested,
as for the euro). `tests/winkel.solvable.test.js` plays every fixed and 200 random rounds per tier in
both currencies, with and without the notes. While a flag is off the game is exactly as before.

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the cheese's holes sit in the cheese, the carrot's leaves grow out of it, the kite's bows sit on its string.
