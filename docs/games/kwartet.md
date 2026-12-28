# Kwartet

The Dutch quartets card game, in `web/games/kwartet/` (rules in `rules.js`, the computer players in
`ai.js`, the cards in `art.js`, the screens in `kwartet.js`).

- Eight sets of four cards, each card with its picture and its name: fruit, pets, vehicles, the
  garden, puppies, the zoo, the weather and toys. The pictures are the app's own: the Picturedoku
  fruit, the coloured-in Kleurplaten drawings, the Dogudoku puppies, and ten new ones drawn in the
  Picturedoku style (train, ladybird, lion, giraffe, cloud, rainbow, snowman, teddy bear, kite,
  blocks). Every set has its own colour, and its name above its row.
- With three or four players all cards are dealt. With two (where every question would get a
  yes) each gets 5, 6 or 7 cards (4, 6 or 8 sets) and the rest lies face down as the pile
  (de stapel). On your turn you ask another player for a card of a set you hold. You get it: ask
  again. You do not: with two players you take the top card of the pile (tap the glowing pile; if
  it is the very card you asked for, you may ask again), then the turn goes to the next player
  round the table; an empty pile just passes the turn. Four of a set are laid down at once as a
  kwartet (also straight after the deal). A hand that runs empty takes a card from the pile; with
  no pile left that player sits out. When every set is down, the most kwartetten wins (the same
  number is a draw). The menu says which rule applies.
- Readable for young children: your hand is shown per set as its four places, and the missing
  ones are the big buttons to ask with. Tap a player first when there is more than one. Every
  question and answer is a speech bubble with the card's picture ("Robo, heb jij de trein?", "Ja!
  Alsjeblieft."). The computers take their turns slowly, one question at a time, with the asking
  robot wobbling.
- The computers (`ai.js`) only use what everyone at the table could know (who asked for what, so
  holds a card of that set; who gave what; who said no; a card shown after a lucky draw), never
  the pile. They remember each of those things only now and then. A child who pays attention wins
  or shares about half of the games against two of them, and more than half against one with the
  pile (`npm test`). The computer draws from the pile by itself, slowly, a card back flying to it.
- Children together on one phone: a "pass the phone" card comes between their turns and hides
  every hand until the next child taps "Show my cards". While a computer plays, no hand is shown.
- Free: 4 sets (fruit, pets, vehicles, garden) with up to 3 players, any mix of children and
  computers. The full version adds a 4th player and games with 6 and 8 sets, picked from all eight
  sets. The end card offers "More sets" on a device without the full version.
- Ten sets (release flag `kwartet-tien`, his chat of 10 Dec 2026: "kwartet mag 10 set hebben voor
  alle leeftijden"; `true` since his mail of 10 Dec 2026, "kwartet-tien live", for players with the
  next promote): two more sets, the farm (koe, schaap, varken,
  kuiken) and the sea (krab, zeester, schelp, octopus), in raspberry `#b8327f` and navy `#263b80`. The
  cow is Keukentje's, the pig and the chick Kleurenkermis's, the crab and shell Verstoppertje's; the
  sheep, starfish and octopus are new in the Picturedoku style. The full version gets a fourth
  choice, 10 kwartetten (40 cards), and its 6 and 8 are picked from all ten. Two players get 8
  cards each with 10 sets (24 on the pile); three or four share all 40. For every age: no age band
  ever hid a set choice, and with the flag on the choices show only their number of cards, no "vanaf
  … jaar". The hand keeps one row per set and scrolls in the table on a phone (the ask cards keep
  their size); on a wide, tall screen (900x600 and up, a classroom display too) a hand of 10 sets
  stands in two columns. The free part stays 4 sets and up to 3 players. Off: exactly as before (the
  eight sets, 4, 6 or 8; a saved 10 opens as 8; the wins of 10 sets stay in the save as `won-10`).
- Saved under `games.kwartet`: the child's wins against the computer per number of sets (only
  games with one child, counters that only go up) and the last menu choice. A game in progress is
  kept while the app stays open ("keep playing"); a question on screen when the child leaves is
  answered at once on return.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Working memory (EF): remember who asked for which card, and who holds what.
- **Secondary:** Planning and problem solving (EF): choose whom to ask and for which set.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Kwartet: rules in `web/games/kwartet/rules.js` (pure, tested: every card dealt once, asking only
for a missing card of a set you hold and only someone with cards, a yes keeps the turn and a no
passes it round the table, a whole set is laid down at once (also after the deal), players without
cards are skipped, most kwartetten wins). Two players play with a pile (Mark, 17 Nov 2026: without
one every question gets a yes): `handSize` cards each (5, 6, 7, 8 for 4, 6, 8, 10 sets), the rest face
down; a no means `draw` (the top card; the very card asked for keeps the turn), a hand that runs
empty takes a card from the pile at once, an empty pile just passes the turn. Three or four players
share every card, no pile. The computers in `ai.js` use only what the table saw (never hidden cards
or the pile: who asked for what, who gave what, who said no, a lucky draw), remember it only now and
then, and stay gentle: 200 seeded games check that every ask is legal, every game ends, an attentive
child wins or shares at least 95 of 200 against two computers and 115 of 200 against one with the
pile (with 10 sets, `tests/kwartet-tien.test.js`: at least 100 of 200 against two, 115 against one;
measured 155 and 126). Sets in `art.js`: four cards each, each picture unique, a name and an ask
form (`kwartet.card.<id>`, `kwartet.the.<id>`: "de appel", "het lieveheersbeestje") in both
languages; long Dutch names get a soft hyphen. With more than one child the hands stay hidden
between turns (the pass card); never show one child's cards to the next (a child who draws sees
the new card until the pass card, the card is not named in the status). Free: 4 sets, up to 3
players; the full version adds 6 and 8 sets and a 4th player (and 10 sets with `kwartet-tien`:
`setCounts`, `savedSets`, `pickSets(…, tien)` in `kwartet.js`, `setIds` and the sets' `tien` in
`art.js`; the menu's offer then says "6, 8 en 10"). The new sets' colours are checked against the
eight under protan, deutan and tritan simulation (`tests/kwartet-tien.test.js`).

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the fish and the bird, the kite's bows on its string, the cloud's shade inside the cloud, the beagle's and the poodle's heads.
