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
- **Groeiend plantje of diertje** (flag `'ouders-groeien'`, a parent's choice in Settings › Voor ouders; [shell UI](../reference/shell-ui.md#groeiend-plantje-of-diertje)): every finished round grows a plant (or hatches an egg) one step, shown big above the stars on the end card; grown after 5 rounds in this game. only in Rustig with one child (never in a race, never shared by two); Nothing shows while the child plays; mistakes do not matter, a round left halfway does not count.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Inhibitory control (EF): the Stroop task: from 6-7 the word against its ink, from 8-10 tap the ink, not the word (calm by default, no clock).
- **Secondary:** Colour words: reading the colour words; 3-5 says whether a thing has its own colour.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Kleurenkermis (Colour Fair, id `kermis`; Mark, 26 Nov 2026, after a C64 mini-game: a colour word in
another ink, does the word match the colour?): the Stroop effect, a generic psychology principle,
made our own. Never use the original's name ("Red is Blue") or its look or art, in code, strings or
store texts. "Kleurenkermis" / "Colour Fair" were checked: no game, app or brand by those names (26 Nov
2026). At a calm fair stall drawn in code (a cream and wood awning, no bright colours) a chameleon
(`hostSvg`, teal, a colour no answer has, tested ΔE 20+ from every ink; nothing from a franchise) says
every line in a speech bubble (`hostLine`/`lineText`, pure, tested in both languages over every line
of 200 rounds per tier, never "fout"). The rounds, a tap and the race are pure in `rules.js` (tested in
`tests/kermis.test.js`, 200 seeds per tier); the colours and things in `colours.js`; every drawing in
`art.js`. Tiers are harder by what must be told apart, never by speed: t1 (3-5) a thing in a colour,
"Klopt deze kleur?", Ja or Nee with big buttons (`THINGS`: things with one clear colour, each with a
`not` list of colours that are plainly wrong for it, never one it really comes in, like green or red
bananas, purple carrots, autumn leaves or a copper beech's purple leaves; things with many real
colours or none stay out: no tomatoes (pink, purple, brown kinds), aubergines (yellow, white) or a
drop of water (no colour, and a red drop reads as blood); Mark checks it); t2 (6-7) `rood`, `blauw`, `geel`, `groen` in their
own or another ink, Ja or Nee; t3 (8-10) the real Stroop task, "tik de kleur van de letters, niet het
woord", four colour buttons (of `STROOP_COLOURS`) that always hold the ink and the word's colour. Tiers
1 and 2 have as many Ja as Nee in every round (never four of one in a row); in tier 3 the word is its
own ink in `CONGRUENT` (2) of 8, never more than a third. A thing is drawn with `kk-body`/`kk-line`
and coloured by `--kk-ink` on its box; after the answer it turns slowly to its own colour; its details
(a stalk, spots) are never close to its own colour (tested), so a "Nee" picture never shows the right
one. The word is HTML text with a dark outline (yellow too), sized to its sign (`cqi`/`cqb`).
Colour-blind safe (tested): every pair of inks a question can put side by side (tier 2's four, tier
3's six, a thing's own colour against each of its `not` colours) is CIE76 ΔE 18 or more apart for
normal vision and simulated protanopia and deuteranopia (Machado 2009) and 15 or more for
tritanopia; red is dark and green light (20+ apart in lightness), so they never differ by hue
alone; tier 3 has pink instead of purple (blue and purple merge for many colour-blind children);
every colour button has its own shape (`SHAPES`: circle, square, triangle, diamond, hexagon, star)
and its name; Ja is a tick in a circle and Nee a cross in a square, ink on white, never green and
red; the players' corners and symbols are ink only, so nothing on screen but the question has a
colour that could hint at an answer.
Rustig (`calm`, the default): no time; alone, Ja/Nee or the colours big at the bottom; together (2
children on one tablet, Mark: "elk een hoek, om de beurt"; `PLAYER_COUNTS` is 1 or 2 since Mark's
playtest of 5 Dec 2026, "Hou het bij 1-2 mensen", and `cleanPlayers` makes a saved 3 or 4 into 2;
the code for Wolk and Bloem in the other corners stays but no menu offers it) each has a corner, Zon
bottom left, Maan top right (`SLOTS`: two children always diagonal), the top corner
turned 180 degrees and the sign shown twice (one copy upside down, `kk-faces`); they take turns, the
corner whose turn it is in the group's tint, the others dimmed and disabled; on short screens the
chameleon keeps quiet there and the lit corner says whose turn it is. A tap that does not fit is
greyed with a short line ("Kijk nog eens..."), counted once per question; when one answer is left,
or after `MAX_TRIES` in tier 3, the answer glows; `starsFor` counts mistakes only.
Race (`race`, the full version; the one documented exception to "no timers / never by speed" in the
hard rules): 1 or 2 children at once, each in their own corner, touch at once (answers on
`pointerdown`, every finger its own; the keyboard's click too). The first right tap wins the
question's point (`raceTap`, time passed in); a wrong tap pauses only that child for `PAUSE_MS` (a
quiet ring, the buttons dimmed; no sound, no red, no point lost), and after `triesFor` wrong taps (one
on Ja/Nee, two of four colours) that child is out of the question (`isOut`), so guessing never wins by
elimination: tested over 200 rounds per tier, a child tapping at once never beats one who answers
right after 2 s more than about half the time, and loses the rest. When every child is out the
answer is shown and nobody gets the point (`allOut`, "Niemand dit keer..."). `NEXT_MS` between
questions. Alone, the child ("Jij") races the little turtle (`turtlePlan`, seeded: 2.6-6 s, mostly
right; on four colours it waits out its pause and tries again, on Ja/Nee one wrong tap puts it out
like a child). Back or the app going to the background leaves a race for the menu; "Verder spelen"
goes on with the question as it was (who is out, what was tried), the turtle planning only the taps
it has not made. The end card places everyone (`places`: the same points share a
place) with "Goed gespeeld, allemaal!". A race card with Start! comes before every race. A race saves
no stars. No voice; the shell's `plink`, `boop` and `chime`. Every target 48 px or more. Free: tier 1
in Rustig, alone or together (`meta.freeTiers`, `meta.freeModes`); the full version adds tiers 2 and
3, random rounds and the race. Saved: stars per round (Rustig), random rounds per tier, `howSeen`
(per tier and `race`), `lastTier`, `lastMode` and `lastPlayers` (all shapes `sanitizePayload` already
knows; a transfer round trip is tested). A new thing needs a drawing in `THING_ART`, an entry in
`THINGS` (with `not`), `kermis.thing.<id>` and `kermis.an.<id>` in both languages, and must pass the
colour tests.
Mark's mail of 7 Dec 2026 ("colour fair bij 2 spelers dezelfde items toont: dat haalt de twee-speler
modus onderuit. Verder, meer verschillende items natuurlijk goed"), two release flags, both `'test'`:
`kermis-eigen`: two children each get a round of their own (`makeRounds`, one seeded stream per child,
just as fair: the same tier and count, each half Ja and half Nee, in tier 3 each `CONGRUENT` words in
their own ink; in tier 1 never a shared thing, in tiers 2 and 3 never the same word at the same
moment). Racing, each corner has its own question at the same time and the sign copy facing each child
(Zon below, Maan upside down) shows theirs, named "Zon: ..." for a screen reader; the first right tap
on your own question wins; when both are out, "Niemand dit keer. Kijk wat er oplicht" and each corner
lights its own answer. Taking turns (Rustig), each child gets half a round of their own, Zon, Maan,
Zon... (`takeTurns`); the sign shows the question of whose turn it is. Racing the turtle is unchanged.
`kermis-meer`: nine more things for 3-5 (`more: true` in `THINGS`: zonnebloem, bij, kers,
paddenstoel, brandweerauto, pompoen, goudvis, krokodil, egel; `THING_IDS_MORE`), oranje and roze for
6-7 too (`WORD_COLOURS_MORE`, the six of tier 3, so just as far apart), every play of a menu round
with other things (a fresh seed), and the things shown lately in the game come last (`avoid`, kept
while the app is open). With both flags off every round is exactly as before (tested).

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the fire engine's ladder stands on its roof, the bee's sting points outward, the broccoli's stalk has the florets' outline.
