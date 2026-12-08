# Kleurenkermis (Colour Fair)

A colour game about the Stroop effect (a colour word in another ink), our own and calm (Mark, 26 Nov
2026), in `web/games/kermis/` (id `kermis`, ages 3-10; the colours and things in `colours.js`, the
rounds, taps and race in `rules.js`, both pure and tested; every drawing in code in `art.js`; the
screens in `kermis.js`). A chameleon at a little fair stall shows the question on its sign and says
every line in a speech bubble. Harder by what must be told apart, never by speed:

- 3-5: a thing in a colour (a banana in blue): "Klopt deze kleur?", Ja or Nee with big buttons.
  Sixteen things with one clear colour (25 with `kermis-meer`); a "Nee" shows a colour that is plainly wrong for it.
- 6-7: rood, blauw, geel or groen in its own or another ink: does the word match the colour?
- 8-10: the real Stroop task: tap the colour of the letters, not the word, from four colours.
- Rustig (the default): no time; a tap that does not fit is greyed with "kijk nog eens", stars by
  mistakes only. Together (2 children on one tablet) each child has a corner and they take turns;
  the far corner faces the other way and the sign shows the question twice. One or two players
  only (Mark's playtest, 5 Dec 2026: "Optie om met 4 mensen te spelen is onnodig en niet te doen op
  laptop/computer. Hou het bij 1-2 mensen."); a save from before with 3 or 4 players plays with 2
  (`cleanPlayers`).
- Race (full version, the only Bazibo game with one): both children at once in their own corner, by
  multi-touch; the first right tap wins the star, a wrong tap only pauses that child for a moment
  (never minus points) and a wrong guess puts that child out of the question, so guessing never wins
  by elimination; alone, a race against a little turtle; a cheerful end with everyone placed.
- Colour-blind safe: the colours that can meet in a question are far apart also for colour-blind
  eyes (tested by simulation), red and green differ in lightness, every colour button has its own
  shape and name, and Ja/Nee are a tick and a cross, never green and red.
- Rounds of 8. Free: 3-5 in Rustig, alone or together; 6-7, 8-10, random rounds and the race in the
  full version.
- **Each their own, and more things** (Mark's mail, 7 Dec 2026: "colour fair bij 2 spelers dezelfde
  items toont: dat haalt de twee-speler modus onderuit. Verder, meer verschillende items natuurlijk
  goed"), behind two release flags, `'test'` (on on the acceptance site, off for players):
  - `kermis-eigen`: two children each get a round of their own, from their own seeded stream and just
    as fair (the same tier and count; each half Ja and half Nee; in 8-10 each two words in their own
    ink). In 3-5 they never share a thing, in 6-7 and 8-10 never the same word at the same moment. In
    the race each corner has its own question at the same time and the sign copy facing each child
    shows theirs; the first right tap on your own question wins the star; when both are out each
    corner lights its own answer. Taking turns (Rustig), each child gets half a round of their own.
  - `kermis-meer`: nine more things for 3-5 (sunflower, bee, cherry, toadstool, fire engine, pumpkin,
    goldfish, crocodile, hedgehog: 25 in all), oranje and roze for 6-7 too, other things every time a
    round is played, and the things shown lately come last, so a game repeats as little as it can.
  With both off every round is exactly as before (`tests/kermis.test.js`).
- Saved under `games.kermis`: stars per round, random rounds per tier, the how-to cards seen, the
  last tier, mode and number of players.

**Words** (Mark's mail of 8 Dec 2026 on the smallest word pools): the signs of 6-7 and 8-10 are colour
words, four (six with `kermis-meer`), on purpose: the game is about a colour word in another ink, so
it gets no more words. Its things are pictures, and `kermis-meer` (#251) already gave 3-5 nine more
and other things every play.
