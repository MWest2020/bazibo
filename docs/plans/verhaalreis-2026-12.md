# Verhaalreis: a story that moves on with every right answer (design, 27 Dec 2026)

Mark in chat, 27 Dec 2026:

> "for bazibo a game that progresses on each right answer. like a train or car. with an actual story. could also do a
> [Jack] and the giant beanstalk [sort of thing] where good answers is a further climb up or running from the giant."

He means the public-domain fairy tale (Jack and the Beanstalk, first printed in the 18th century), not any modern
book or film. Only the idea is taken: a bean, a stalk up to the clouds, a giant asleep in a castle. The story, the
characters, the drawings and the words are our own; no modern adaptation is used or named.

This page is the design; the build follows it behind the release flag `reis` (`'test'`, the acceptance site and PR
previews only) until Mark says "live". The game's own page is [docs/games/reis.md](../games/reis.md).

## The name

Three candidates (Dutch first, one string per language, `games.reis`):

1. **Verhaalreis** (EN Story Trip, DE Geschichtenreise): says both halves, a story and a journey. The default.
2. **Stapje verder** (EN One Step On): says the mechanic, every answer a step; less clear that there is a story.
3. **Op avontuur** (EN Off We Go): warm and short, but says nothing of learning or of a route.

The id is `reis`, whatever the name becomes (ids never change meaning; a rename is one string per language).

## The idea in one line

A child picks a story and an age; each right answer moves the train, the car or Punt one step along an illustrated
route of ten steps; at every second step something happens in the story; after the tenth answer comes the end scene.

## Bazibo's rules, and how this game keeps them

| Rule | Here |
| --- | --- |
| No timers, nothing faster with progress | No clock on screen, no time limit; the vehicle moves at one pace (one CSS transition), still with reduced motion. |
| No losing, never "wrong" | The route only goes forward: the position is the number of right answers, which only goes up (`answer` in `rules.js`, tested over every story, age and many seeds). A wrong answer greys that one choice and the line says something gentle that belongs to the story ("Het treintje wacht even. Probeer het nog eens."; on the beanstalk "De reus snurkt en draait zich om. Probeer het nog eens."). No red, no harsh sound, no "fout". |
| Never stuck | After two wrong tries on one question the right answer glows (as Kangoeroe, Kralenketting and the farm games do). Every question has its answer among the choices (tested). |
| No scary chase | The giant is asleep the whole climb and never moves towards Punt; at the end he wakes up, yawns, smiles and waves. Nothing can catch anyone. Mark's "running from the giant" is left out on purpose: a chase that the child "escapes" by answering only works if a wrong answer brings the giant closer, and that would be losing. |
| Nothing eaten, hurt, sad or cross | The train carries presents and balloons (no cake); the friends are never sad or cross; the giant is friendly. |
| Stars count mistakes, never time | 3 stars with no wrong try, 2 with one or two, 1 with more (the farm games' and Kangoeroe's `starsFor`). |
| Prikkelarm | One calm scene, no flashing; a soft `plink` on a step, `chime` at a story beat and at the end; sounds follow the sound setting. |
| Accessible | Real buttons with names (a picture's name, a number, a time in words); the story line and the question are an `aria-live` region; focus visible; 48 px or more for every choice. |
| Voorlezen | The play line (`#rs-say`, the story text) and the question (`#rs-q`) are in `PLAY_LINES`, the how-to card has the speaker button; Bazibo's own voice covers the sentences (`tools/voorlezen`). |
| No tracking | Nothing leaves the device; saved only through `storage.js` (`games.reis`: stars per story and age, `howSeen`, the last story and age). |
| Free part and the full version | Free: the train story, every age. The car and the beanstalk are the full version (offered at the end of the free story and on a locked card, through `offerUnlock`). |
| No franchise | Our own story; no names or looks from any modern adaptation. |

## The three stories

Each story has ten steps. The scene is one picture of the whole route (a board-game map), so a child sees at once
how far it is to the end: ten stepping stones on the way, a landmark at steps 2, 4, 6 and 8, the goal at 10. The
vehicle (or Punt) stands on the stone it has reached and moves to the next on a right answer. Reaching a landmark
says its line and the landmark does a small thing (the cows' bells swing, the windmill turns once; still with
reduced motion).

1. **Het feesttreintje** (the train; free). Blokje drives a little train with presents and balloons to Bol's birthday
   party on the hill. The station, the cows in the meadow, the bridge over the river, the tunnel through the hill, the
   windmill where Punt gets on, the party. End: Bol's party, flags, the presents.
2. **Naar de zee** (the car). Bol and Punt drive to the sea with a kite in the back. Home, the village, the farm with
   the sheep, the forest, the dunes, the beach. End: the kite in the sky over the sea.
3. **De bonenstaak** (the beanstalk, climbing). Punt's kite blew up into the clouds; Punt plants a bean and in the
   night it grows up to the sky. Each right answer is one leaf higher: past a bird's nest, above the roofs, through the
   clouds, into the cloud castle, where a big friendly giant lies asleep. The last steps are on tiptoe past him, to the
   kite. End: the giant wakes up, yawns, smiles and waves; Punt glides down with the kite.

The texts were drafted by agy (Gemini) from a brief with these rules and then edited: short sentences in the
present tense, at most about 14 words a line, never "zijn"/"haar"/"hij"/"zij" for a friend (AGENTS.md).

## The questions: what exists, and what is used

What the repo already has, pure and seeded:

| Kind | Where | Used here |
| --- | --- | --- |
| Times tables, 1 to 10, four choices with a child's slips as the others | `web/games/tafels/rules.js` `makeRound`, `distractors` | 8-10: `makeRound({ tables: TABLES, seed })` as it is. |
| Telling the time, five tiers, choices that are real slips (an hour off, hands swapped) | `web/games/klok/time.js` `randomTime`, `answerOptions`, `phrase` (all eight languages); the clock drawn by `klok/art.js` `clockSvg` | 8-10: Klok's tier `t3` (quarter hours, four choices, in words). |
| Colours, each with its own shape, colour-blind safe | `web/games/kermis/colours.js` `INKS`, `SHAPES`, `WORD_COLOURS` | 3-5: "which one is red?" over Kleurenkermis's four tier-2 colours, every swatch with its shape and its name. |
| Counting 1 to 6 | Dieren voeren, Eieren rapen (tied to their animals and baskets) | 3-5: our own small generator: count 1 to 5 things of the story (balloons, sheep, leaves). |
| Shapes | Kleurenkermis's shape marks | 3-5: "where is the circle?" (circle, square, triangle, star; one colour, so only the shape tells). |
| Number line hops, sums to 20 | `web/games/kangoeroe/hops.js` (tied to the line and its hops) | 6-7: our own small generator: plus and minus up to 20, never below 0, the other choices one or two off and the "turned" slip. |
| Words and letters | `web/games/letters/` (hidden in five languages until they have words) | Not used: a word question would hide the game in German, Spanish, Czech, Swedish and Turkish. Proposed for a later round. |

Per age (the child or a grown-up picks the age on the story card):

- **3-5** (`t1`): counting 1 to 5, colours, shapes, in turn; three choices.
- **6-7** (`t2`): plus and minus up to 20; three choices.
- **8-10** (`t3`): a times table and a clock in turn; four choices.

Each story is ten questions. A new trip gives new questions (seeded from the moment it starts); the generator is
pure, so the tests prove every seed's questions can be answered.

## Screens

1. **Menu**: three story cards (a picture of each route; a locked one has the full-version mark), then the three
   ages under the chosen story, each with its stars. "Verder spelen" while a trip is under way.
2. **The trip**: the scene on top (the map with the vehicle), the story line under it, then the question and its
   choices. On 320 x 568 the scene shrinks; sideways it sits beside the question.
3. **The end**: the end scene as the card's picture, the end text, the stars, and "Nog een keer", "Ander verhaal",
   and on the free story without the full version "Meer verhalen" (the offer).

## What gets built

- `web/games/reis/`: `meta.js` (free part), `rules.js` (the questions and a trip; pure), `stories.js` (the three
  routes: steps, landmarks, beats), `art.js` (the scenes, the vehicles, the end scenes, the tile), `reis.js` (the
  screens), `reis.css`, `strings.js` (eight languages).
- Tests: `tests/reis.test.js` (questions, options, the route never goes back, stars, strings), and
  `tests/reis.solvable.test.js` (every story, age and 300 seeds: a child who always answers right, one who first
  tries every wrong choice, and a random child all reach step ten; a wrong answer never lowers the position).
- Smoke part `reis` in `tests/smoke.py`; axe on the menu, a trip and the end card; 320 x 568 and 390 x 844.
- The flag `reis: 'test'` with its red mark, docs, roadmap item.

## Later, if Mark likes it

More stories on the same engine (a boat on the river, a balloon over the land, a rocket); a word round for 6-7
once every language has words; a picture-book page at the end that can be read again from Boekenplank.

## Round 2 (27 Dec 2026, the same evening)

After the first reviews: a line for every stone, the map reacting at the beats, four kinds for 6-7 (plus, a missing
addend, minus, a bond to ten), no trivial `± 1` or `× 1`, a bigger hero, a neutral blob for the colour question, and a
fourth story behind its own flag `'reis-terug'`: **De bonenstaak: terug naar beneden**. That is the chase Mark first
asked for, made safe: the giant plays tag and climbs after Punt always three stones behind; a wrong answer moves
nobody, so the giant never gets closer and nothing can be lost. At the bottom the giant climbs back up laughing before
Punt saws the stalk through. Details in [the game's page](../games/reis.md).

## Round 4 (28 Dec 2026): fairy tales

Mark's mail of 28 Dec 2026, 01:08, redirected the game: the story from beginning to end with the questions woven into
it (the seven kids counted, the clock the youngest hides in, Jack's night of waiting, the cow sold, the metres of the
stalk). Built that way: two fairy tales whose every question is asked by the story, the train and the car parked.
Details in [the game's page](../games/reis.md#fairy-tales-from-beginning-to-end-round-4-28-dec-2026).
