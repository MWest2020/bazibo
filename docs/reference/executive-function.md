# Executive function in Bazibo games

Mark's mail of 27 Dec 2026, about a picture of eight play activities that build executive function: "Looks legit.
Can we learn something? Maybe set up some rules/guidelines for all our bazibo games to have something of it, or when
we exclude, do it for a reason?" This page is that guideline: what the research says, what each skill looks like in a
calm Bazibo game per age, the patterns to build it with, the rule every game page follows, the audit of every game
of 28 Dec 2026, the gaps, and proposals for Mark to choose from. Concepts only: nothing of the picture's art or text
is used, and its source is not named.

## What executive function is

Executive functions (EF) are the skills we use to keep information in mind, hold back an automatic response and
switch between rules. The research names three core skills, and builds the higher ones on them (Diamond 2013):

- **Working memory**: holding information in mind and working with it (where a card lay, what comes next).
- **Inhibitory control**: holding back the response that comes first, to do what the task asks (wait, look at the
  ink and not the word, block before you build).
- **Cognitive flexibility**: switching rules or ways of seeing (sort by colour, now by shape; try another way).
- From these, **planning, reasoning and problem solving** (Diamond 2013's "higher-order" EFs). In this guideline
  they are one skill, *Planning and problem solving*: think before you move, lay a plan, then carry it out.

The Harvard Center on the Developing Child's activity guide (2014) lists play by age that exercises these skills:
for 3-5, sorting and matching by one rule and then switching to another, puzzles, movement songs and freeze games;
for 5-7, card games that ask where a card was, matching by suit or number, strategy board games, copy and
call-and-response games, clapping rhythms, mazes and logic puzzles; for 7-12, card and strategy games that ask to
hold several moves in mind, music, and puzzles. Much of Bazibo already fits this list (pairs games, strategy board
games, logic puzzles).

### Honest limits

- **Transfer is narrow.** People get better at what they practise, and at tasks that use those same skills; wide
  transfer to school or life in general "does not seem to occur" (Diamond and Ling 2016). A Bazibo game practises a
  skill in play; we never claim it improves a child's executive function, attention or school results.
- **Not everything is proven.** The Harvard guide says itself that studies "have not yet proven the effectiveness of
  all these suggestions": it is expert judgment about good practice.
- **Challenge must grow, in small steps.** EFs "need to be continually challenged to see improvements", not just used
  (Diamond and Ling 2016); a game that never gets harder asks little. Bazibo's age tiers already do this; a pattern
  that grows by one step after a success (see [pattern repeat](#pattern-repeat)) does it within a round.
- **Age matters.** A switch of rules is a 3-5 activity in the Harvard guide, but the youngest need the switch to be
  plain and announced; holding several moves ahead belongs to the older groups.
- **Calm helps.** Stress, sadness and loneliness impair EF, and enjoyment matters (Diamond and Ling 2016). Bazibo's
  rules (no timers, no losing, nothing harsh) are on the side of the evidence.
- **Speed is left out on purpose.** Some activities in the guides train inhibition through fast responses (snap
  games, quick stop-and-go games). Bazibo keeps the *waiting* and drops the *speed*: nothing here measures or rewards
  how fast a child reacts.

What we may say, on bazibo.nl's parent pages only (see [not in the app](#not-in-the-app)): a game "asks a child to
remember where a card was" or "to plan the way first" (what the child does). Not: "trains the brain", "improves
executive function" or "better at school". Website claims go through [site facts](site-facts.md), which needs a source
for every learning claim.

## Not in the app

Mark, 28 Dec 2026: "Niet direct noemen in de app. Kan bij de info over games op bazibo.nl, maar Bazibo zelf is voor de
kinderen."

- The app never names a skill: no "traint werkgeheugen", "working memory", "executive function", "impulse control" or
  "flexible thinking" label on a tile, menu, card, end card or anywhere else a child looks. The `## Skills` section and
  this page are for us, in `docs/`, which is never served. The store texts do not name them either.
- The skills may appear only on bazibo.nl's parent-facing pages about the games (the generated game pages and the
  teachers' pages), in plain, honest words about what the child does, each claim through
  [site facts](site-facts.md) with its source. Never a promise of an effect.
- `tests/skills.test.js` fails when `web/js/i18n.js`, a game's `strings.js`, `web/index.html` or a store listing holds an EF skill name
  (in any of the app's languages) or "brain training". A string about the device's memory says "geheugen van dit
  toestel", never "werkgeheugen".

## The skills per age

What each skill looks like in a calm Bazibo game, with no timer and no losing.

| Skill | 3-5 | 6-7 | 8-10 |
|---|---|---|---|
| Working memory | find pairs among 6-12 cards; remember where an animal hid once the spots close; one thing to remember, always visible again on a tap | 16-20 cards; a list of 3-4 things to collect, shown and then put away; repeat a rhythm of 3-4 pads | track who asked for what (Kwartet); hold a recipe or a list of 5-6 in mind; a rhythm of 5-6 |
| Inhibitory control | wait for a calm signal before going on; freeze when the music stops; never fast, never punished | match a word against its ink; block before you build; skip what is not next | tap the ink, not the word; a capture that must be taken; do the opposite of what is shown |
| Cognitive flexibility | sort by one rule, then the rule changes once, announced by a picture card | the rule changes every few things, the sign shows which; colour and shape changing together | a rule per thing (a cue says which); two patterns at once; play the other side |
| Planning and problem solving | lay a short way of 3-4 steps before going; put things in order | plan a route through gates before driving; logic puzzles of 5x5 | plan several moves ahead; deduce from several rules; rebuild when a piece is gone |

## Design patterns

Each pattern with the guardrails that keep it a Bazibo game.

### Rule switch

Sort or match by one rule, then the rule changes mid-round (colour, now pattern or number). Harvard's classic
activity for 3-5.

- The switch is announced: a card with a picture of the new rule, and the labels on the baskets or bins change where
  the child sees it. For 3-5 one switch per round; for 6-7 every few things, the sign showing the rule now; for 8-10 a
  rule per thing, given by a cue on the thing.
- A thing sorted by the old rule goes back with a kind line ("Nu kijken we naar het patroontje"), never "wrong". For
  3-5 the first try after a switch costs no star: sticking to the old rule is what three-year-olds do.
- Colour is never the only cue (AGENTS.md): a colour rule uses colours that pass the colour-blind tests, each with
  its own mark.

### Hide and recall

Something is shown, then hidden, then asked: "Waar was de kikker?", a list put away, a recipe card turned over.

- The child decides when it hides (a button "Ik weet het", or the first move), never a countdown.
- A peek is always there; it counts like the light bulb (help), never as a mistake.
- Start small (2-3 things for 3-5) and never more than the age's tier asks.

### Wait for the signal

The child waits for a sign (a lamp turns green, the bell rings) before going on: inhibition without speed.

- A tap before the signal does nothing but a kind line ("Wacht op groen"): no star, no sound of failure, nothing
  counted.
- After the signal nothing hurries: the green stays until the child taps, there is no "too slow", and how long the
  child took is never measured, shown or saved. It must never become a reaction-speed test.
- The wait is short and calm (about one to three seconds), the change is a soft fade, never a flash; with reduced
  motion it simply changes. The signal differs by shape and place as well as colour (a hand and an arrow, top and
  bottom).

### Plan, then go

First the plan, then it runs: lay the arrow cards, then Lopen (Code); draw the route, then drive.

- Planning has no consequences: any card or line can be moved until Go.
- The run goes at one calm pace and stops at the first problem with the plan still there to change (Code's wiggle);
  never a reset of the whole plan.
- The youngest get short plans (3-4 steps) and a way to try one step first.

### Pattern repeat

Watch or listen to a short pattern, then repeat it: pads of a drum, keys, lights.

- Only the order counts, never the timing (timing is a music goal, not an EF goal).
- The pattern grows by one after a repeat that is right and gets one shorter after two that are not, within the
  age's range; that is the "continually challenged" of the research. It lives in memory during the round only: the
  save keeps stars, as now, never a measure of the child.
- "Luister nog eens" is there at any moment; after two tries the glow shows the way.

### Rebuild and undo

Something the child built loses a piece, or a way gets stuck: find another way (flexible problem solving).

- There is always another way (a solver proves it, as the solvable tests do now), always an undo, and a way back
  shown when the child is stuck (the orange ring).
- Nothing falls down with a crash or breaks; a taken piece is borrowed by a friend and given back at the end.

## The rules that stay

Everything in [AGENTS.md](../../AGENTS.md) holds; the guideline adds nothing that bends it. In short: no timers and
nothing harder by speed; never wrong and never lost; calm sounds and motion, no strobe (prikkelarm); every level can
be finished; no tracking of what a child does: no measure of memory, reaction or progress leaves the device or is
kept beyond the stars and choices every game saves now. A game that would need any of that does not get the pattern.

## The rule

Every game names what it practises. Its page `docs/games/<id>.md` has a `## Skills` section:

```markdown
## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): lay one track through every square, past the stations in order.
- **Secondary:** Cognitive flexibility (EF): when the way runs into a dead end, go back and find another.
```

- **Primary** and **Secondary** are always there: the skill, a colon, and how this game practises it. An EF skill is
  written exactly as one of the four above with "(EF)": *Working memory (EF)*, *Inhibitory control (EF)*,
  *Cognitive flexibility (EF)*, *Planning and problem solving (EF)*. Any other learning goal is written plainly
  (Number sense, Literacy, Creativity).
- A skill counts only when the game's own play asks for it and gets harder with it, not when a child might use it
  by the way.
- When neither skill is an EF skill, a third line says why EF does not apply:
  `- **EF:** not trained (<reason>): <why, in a sentence>`. Excluding is fine with a reason. The reasons:
  - `creative`: drawing, colouring, decorating, dressing up; a task would take the freedom away.
  - `free play`: play without a goal (Speelplek, Papegaai, Lachspiegel).
  - `calm`: rest games on purpose (Rusttafel).
  - `music`: music and dance for their own sake (a play-along that follows a glow holds nothing in mind).
  - `motor`: real-time action, where EF would mean reaction speed.
  - `luck`: the dice decide; nothing to plan.
  - `social-emotional`: feelings and friends (Gevoelens).
  - `knowledge`: facts and school skills where the question stays on screen (topography, the clock, the tables).
  - `reading`: picture books and cards to read.
- A skill that only a part behind its own release flag practises says so with the flag, as in "(flag `eieren-wissel`,
  'test')", and while the flag is not `true` the audit row below names it too, so the overview never counts a part
  players do not have yet as if they had it.
- `tests/skills.test.js` fails when a game page lacks the section, names an unknown EF skill, has no reason when it
  trains no EF (or one when it does), when the audit table below does not match the page, or when a flag named for a
  skill is unknown or missing from its audit row. So a new game says what it practises, or why EF does not apply,
  before it merges.

## Audit of 28 Dec 2026

Every game in `web/games/` with its release flag (live: on for players; test: on the acceptance site only). Ages as
in the README. EF: WM working memory, IC inhibitory control, CF cognitive flexibility, PL planning and problem
solving (primary first); `-` with the reason when the game trains no EF.

| Game | Group | Flag | Ages | Primary | Secondary | EF |
|---|---|---|---|---|---|---|
| [Klok kijken](../games/klok.md) | Learning | live | 5-10 | Telling time | Daily rhythm | - (knowledge) |
| [Letters](../games/letters.md) | Learning | live | 4-7 | Literacy | Visual discrimination | - (knowledge) |
| [Egeltje](../games/doolhof.md) | Learning | live | 4-8 | Literacy and number order | Planning and problem solving | PL |
| [Code](../games/codeer.md) | Learning | live | 3-10 | Planning and problem solving | Working memory | PL, WM |
| [Verbind de puntjes](../games/puntjes.md) | Learning | live | 3-10 | Number and letter order | Creativity | - (knowledge) |
| [Elastiekjesbord](../games/elastiek.md) | Learning | live | 3-10 | Spatial reasoning and geometry | Working memory | WM |
| [Kangoeroe op de getallenlijn](../games/kangoeroe.md) | Learning | live | 5-8 | Arithmetic | Planning and problem solving | PL |
| [Tafels](../games/tafels.md) | Learning | live | 6-10 | Arithmetic | Number sense | - (knowledge) |
| [Keukentje](../games/keuken.md) | Learning | live | 3-10 | Food knowledge | Planning and problem solving | PL |
| [Afval sorteren](../games/afval.md) | Learning | live | 3-10 | World knowledge | Sorting by category | - (knowledge) |
| [Dieren voeren](../games/voeren.md) | Learning | test | 3-7 | World knowledge | Counting | - (knowledge) |
| [Boerderijgeluiden](../games/geluiden.md) | Learning | test | 3-5 | Auditory discrimination | World knowledge | - (knowledge) |
| [Eieren rapen](../games/eieren.md) | Learning | live | 3-5 | Sorting and counting | Cognitive flexibility (Wissel, `eieren-wissel`: test) | CF |
| [Verhaalreis](../games/reis.md) | Learning | test | 3-10 | Arithmetic and knowledge | Sustained attention | - (knowledge) |
| [Moestuin](../games/moestuin.md) | Learning | test | 4-7 | Nature knowledge | Planning and problem solving | PL |
| [Winkeltje](../games/winkel.md) | Learning | live | 3-10 | Money and number | Planning and problem solving | PL |
| [Kleurenkermis](../games/kermis.md) | Learning | live | 3-10 | Inhibitory control | Colour words | IC |
| [Kaartpuzzel](../games/kaart.md) | Learning | live | 3-12 | Geography | Spatial reasoning | - (knowledge) |
| [Kralenketting](../games/kralen.md) | Learning | live | 3-10 | Patterns (early algebra) | Cognitive flexibility | CF |
| [Gevoelens](../games/gevoelens.md) | Learning | live | 3-10 | Emotional understanding | Vocabulary for feelings | - (social-emotional) |
| [Planeten](../games/planeten.md) | Learning | live | 3-10 | Science knowledge | Comparing quantities | - (knowledge) |
| [Verhalen](../games/verhalen.md) | Bookshelf | live | 3-8 | Reading and stories | Language | - (reading) |
| [Dierenweetjes](../games/weetjes.md) | Bookshelf | live | 3-10 | World knowledge | Reading | - (reading) |
| [Zo zit dat](../games/uitleg.md) | Bookshelf | live | 3-10 | World knowledge | Reading and listening | - (reading) |
| [Dogudoku](../games/dogudoku.md) | Puzzles | live | 5-10 | Planning and problem solving | Working memory | PL, WM |
| [Picturedoku](../games/picturedoku.md) | Puzzles | live | 3-10 | Planning and problem solving | Working memory | PL, WM |
| [Paartjes](../games/memory.md) | Puzzles | live | 3+ | Working memory | Turn-taking | WM |
| [Wie hoort bij wie?](../games/wiebijwie.md) | Puzzles | live | 3-5 | Working memory | World knowledge | WM |
| [Legpuzzel](../games/legpuzzel.md) | Puzzles | live | 3-10 | Visual-spatial skills | Working memory | WM |
| [Schuifpuzzel](../games/schuif.md) | Puzzles | live | 3-10 | Planning and problem solving | Working memory | PL, WM |
| [Tegeltjes](../games/stapeltjes.md) | Puzzles | live | 3-10 | Inhibitory control | Visual search and matching | IC |
| [Zoek de verschillen](../games/verschillen.md) | Puzzles | live | 3-10 | Visual attention | Working memory | WM |
| [Verstoppertje](../games/verstop.md) | Puzzles | live | 3-7 | Visual search | Working memory | WM |
| [Treintje](../games/treintje.md) | Puzzles | live | 3-10 | Planning and problem solving | Cognitive flexibility | PL, CF |
| [Trekkerroute](../games/trekker.md) | Puzzles | live | 6-10 | Planning and problem solving | Cognitive flexibility | PL, CF |
| [Mollentuin](../games/mollen.md) | Puzzles | live | 3-10 | Planning and problem solving | Working memory | PL, WM |
| [Groeitegels](../games/groei.md) | Puzzles | live | 3-10 | Planning and problem solving | Number sense | PL |
| [Limonade](../games/schenken.md) | Puzzles | live | 3-10 | Planning and problem solving | Cognitive flexibility | PL, CF |
| [Woordzoeker](../games/woordzoeker.md) | Puzzles | live | 4-10 | Literacy | Working memory | WM |
| [Zweedse puzzel](../games/zweeds.md) | Puzzles | live | 4-10 | Literacy and spelling | Planning and problem solving | PL |
| [Vier op een rij](../games/vier.md) | Board games | live | 3+ | Planning and problem solving | Inhibitory control | PL, IC |
| [Dammen](../games/dammen.md) | Board games | live | - | Planning and problem solving | Inhibitory control | PL, IC |
| [Tijgers en geitjes (Bagh-Chal)](../games/baghchal.md) | Board games | live | - | Planning and problem solving | Cognitive flexibility | PL, CF |
| [Kamertje verhuren](../games/kamertje.md) | Board games | live | 3+ | Planning and problem solving | Inhibitory control | PL, IC |
| [Schaken](../games/schaak.md) | Board games | live | - | Planning and problem solving | Working memory | PL, WM |
| [Ganzenbord](../games/ganzen.md) | Board games | live | - | Number sense | Turn-taking | - (luck) |
| [Ludo](../games/pachisi.md) | Board games | live | - | Number sense | Planning and problem solving | PL |
| [Kwartet](../games/kwartet.md) | Board games | live | - | Working memory | Planning and problem solving | WM, PL |
| [Steen, papier, schaar](../games/sps.md) | Board games | live | - | Planning and problem solving | Working memory | PL, WM |
| [Kleurplaten](../games/kleuren.md) | Creative | live | 3-10 | Creativity | Fine motor control | - (creative) |
| [Tekenen](../games/tekenen.md) | Creative | live | - | Creativity | Fine motor control | - (creative) |
| [Leren tekenen](../games/tekenles.md) | Creative | live | 4-8 | Drawing skills | Fine motor control | - (creative) |
| [Verf mengen](../games/verf.md) | Creative | live | 3-10 | Science | Reasoning about colour | - (knowledge) |
| [Mijn tuintje](../games/tuintje.md) | Creative | live | 3-10 | Creativity | Fine motor control | - (creative) |
| [Speelplek](../games/speelplek.md) | Creative | live | 3-8 | Pretend play | Language and story | - (free play) |
| [Rusttafel](../games/rusttafel.md) | Creative | live | - | Calming down | Sensory exploration | - (calm) |
| [Aankleden](../games/aankleden.md) | Creative | live | 3-10 | Creativity | Fine motor control | - (creative) |
| [Piano](../games/piano.md) | Creative | live | 4-10 | Music | Listening | - (music) |
| [Xylofoon](../games/xylofoon.md) | Creative | live | 3-10 | Music | Working memory (Echo) | WM |
| [Drumstel](../games/drums.md) | Creative | live | 4-10 | Rhythm and beat | Working memory (Na-doen, `drums-nadoen`: test) | WM |
| [Papegaai](../games/papegaai.md) | Creative | live | - | Language and voice play | Cause and effect | - (free play) |
| [Lachspiegel](../games/lachspiegel.md) | Creative | live | 3+ | Play and self-image | Cause and effect | - (free play) |
| [Disco](../games/disco.md) | Creative | live | - | Music and rhythm | Cause and effect | - (music) |
| [DJ-set](../games/dj.md) | Creative | live | - | Musical creativity | Beat and tempo | - (music) |
| [Bubbels schieten](../games/bubbels.md) | Action | live | - | Visual-motor aiming | Planning and problem solving | PL |
| [Slangetje](../games/slang.md) | Action | live | 3-10 | Number and letter order | Inhibitory control | IC |
| [Blokkenregen](../games/blokken.md) | Action | live | 3-10 | Spatial reasoning | Planning and problem solving | PL |
| [Glijhockey](../games/glijhockey.md) | Action | live | - | Hand-eye coordination | Playing together | - (motor) |
| [Flipperkast](../games/flipperkast.md) | Action | live | 3-10 | Hand-eye coordination | Cause and effect | - (motor) |
| [Beweegdisco](../games/beweeg.md) | Action | live | 3-10 | Gross motor skills | Inhibitory control | IC |
| [Kleurvanger](../games/kleurvanger.md) | Action | test | 3-5 | Gross motor skills | Colour recognition | - (motor) |

### In numbers

As audited on 28 Dec 2026, with the two proposals built that day behind their `'test'` flags (Eieren rapen's Wissel and
Drumstel's Na-doen, [below](#proposals-for-mark)) counted:

- **38 of 68 games train an EF skill**, 30 give a reason why not (36 and 32 before the two proposals).
- **Planning and problem solving** in 25 games (15 as primary): the board games, the logic puzzles, the route
  games, Code.
- **Working memory** in 16 (primary in Paartjes, Wie hoort bij wie? and Kwartet); Drumstel's Na-doen is the first that holds a
  sequence.
- **Inhibitory control** in 6 (primary only in Kleurenkermis).
- **Cognitive flexibility** in 6, none as primary; three of them (Limonade, Treintje, Trekkerroute) only by trying
  another way after an undo. A true rule switch is in Kralenketting (6-10), Bagh-Chal (playing the other side),
  Slangetje's older colour levels and, for 3-5, Eieren rapen's Wissel.
- **Not trained, with a reason**: knowledge 11, creative 5, music 3, free play 3, reading 3, motor 2, calm 1, luck
  1, social-emotional 1. Of the seven farm and story games audited on acceptance, Trekkerroute, Wie hoort bij wie?, Moestuin
  (its order) and Eieren rapen (its Wissel, still `'test'`) train EF; Boerderijgeluiden, Dieren voeren and Verhaalreis
  are knowledge games. Eieren rapen, Trekkerroute and Wie hoort bij wie? went live on Mark's mail of 27 Dec 2026 (#625).

## Gaps per age

Where an EF skill is asked for at an age (the tier that asks it, not the whole game's range):

| Skill | 3-5 | 6-7 | 8-10 |
|---|---|---|---|
| Working memory | 12 games | 15 | 14 |
| Inhibitory control | 4 (clearly only Beweegdisco's freeze) | 6 | 6 |
| Cognitive flexibility | 3 (undo only, and Eieren rapen's Wissel) | 5 | 5 |
| Planning and problem solving | 17 | 24 | 24 |

1. **Cognitive flexibility for 3-5 is missing.** No game switches a rule for the youngest, while sorting by one rule
   and then another is the best-known activity for this age. The sorting games (Eieren rapen, Afval sorteren) keep
   one rule all round. Eieren rapen's Wissel (proposal 1, built behind `eieren-wissel` on 28 Dec 2026) is the first,
   on acceptance until Mark's "live".
2. **Inhibitory control for 3-5 is thin**, and outside the board games and Kleurenkermis it is only Beweegdisco's
   freeze. No calm "wait for the signal" anywhere.
3. **Working memory is only "where was it".** Every working-memory game is visual and spatial (cards, hiding spots,
   pictures). Nothing asks to hold a sequence (a rhythm, a melody), a list or instructions of two steps or more:
   Drumstel and Piano play along by a glow, and every instruction stays on screen. Drumstel's Na-doen (proposal 3,
   built behind `drums-nadoen` on 28 Dec 2026) holds a row of pads, on acceptance until Mark's "live".
4. **Plan-then-go is only in Code.** Treintje, Trekkerroute and Egeltje are planned one step at a time.
5. **Rebuild after something is taken away** is nowhere as such; undo after getting stuck is (Limonade, Treintje).
6. **The knowledge games** (12, many of them new farm games) train no EF; that is fine, but some take a small
   addition well (a rule switch in Eieren rapen, a signal in Verhaalreis).

## Proposals for Mark

Mark's default for 1-3 in issue #630: build behind a `'test'` flag; nothing goes live without his "live". Built on
28 Dec 2026, each behind its own flag: 1 (Eieren rapen, Wissel) and 3 (Drumstel, Na-doen). Effort includes the strings in every language, the tests (and the
solvable test), a smoke part, a release flag (`'test'` first) and the game page. S is about a day, M two to three
days, L about a week.

Small improvements to existing games:

1. **Eieren rapen, "Wissel"** (CF, 3-5; S-M): a round where the eggs go by colour, then the hen shows a card with a
   new rule and the labels change to the number of dots (1-3); one switch per round, the first try after it costs no
   star. Needs egg kinds that cross colour and dots, colours that pass the colour-blind tests. Flag `eieren-wissel`.
   **Built** behind `eieren-wissel` (`'test'`), 28 Dec 2026: a fourth row of rounds for 3-5, yellow and blue eggs each
   with its own band and 1 to 3 dots ([Eieren rapen](../games/eieren.md)).
2. **Trekkerroute, "Eerst plannen"** (PL, 6-10; M): draw the whole route on the field as a dotted line, then Rijden;
   the tractor stops kindly at the first problem with the plan still there to change. Flag `trekker-plan`.
3. **Drumstel, "Na-doen"** (WM, 4-10; S-M): "Luister" plays 2-4 pads (5-6 for 7-10), then the child repeats them in
   order without the glow; one longer after a right repeat, one shorter after two misses; order only, never timing.
   Piano can take the same later. Flag `drums-nadoen`. **Built** behind `drums-nadoen` (`'test'`), 28 Dec 2026: two
   cards, 4-6 (2 to 4 pads) and 7-10 (3 to 6), six rows a round ([Drumstel](../games/drums.md)).
4. **Verhaalreis, "Wacht op groen"** (IC, 3-7; S): at two stops of the party train a signal; the train goes on after
   the child's tap once the lamp is green. A tap on red: "Wacht op groen", nothing else. Green stays until the tap;
   nothing measures the wait. Flag `reis-sein`.
5. **Keukentje, "Onthoud het recept"** (WM, 6-10; M): the recipe card shows the ingredients, the child turns it over
   and fills the bowls from memory; a peek is the light bulb. Flag `keuken-onthoud`.

New games (designs first, as in the design rounds):

6. **Sorteerschuur** (CF primary, IC secondary; 3-10; L): a farm sorting game built on the rule switch: 3-5 one
   announced switch, 6-7 a sign that changes every few things, 8-10 a rule per thing and the "opposite" round (put
   the day picture on the night). Fills gaps 1 and 2 at every age.
7. **Picknickmand** (WM primary, PL secondary; 3-10; M-L): a list is shown, then put away, and the child packs the
   basket from memory; each round one more thing, for 8-10 in the list's order or the alphabet's. Reuses Winkeltje's
   and Keukentje's art. Fills gap 3.
8. **Bruggetje** (PL primary, CF secondary; 4-10; L): build a little bridge of blocks for Blokje; a friendly beaver
   borrows one block and the child finds another way with what is left; a solver proves every bridge has one. Fills
   gap 5 (and 4, with a plan-then-cross mode).

## Sources

- Diamond, A. (2013). Executive functions. *Annual Review of Psychology*, 64, 135-168.
  https://doi.org/10.1146/annurev-psych-113011-143750, free at https://pmc.ncbi.nlm.nih.gov/articles/PMC4084861/
- Diamond, A. and Ling, D. S. (2016). Conclusions about interventions, programs, and approaches for improving
  executive functions that appear justified and those that, despite much hype, do not. *Developmental Cognitive
  Neuroscience*, 18, 34-48. https://doi.org/10.1016/j.dcn.2015.11.005, free at
  https://pmc.ncbi.nlm.nih.gov/articles/PMC5108631/
- Center on the Developing Child at Harvard University (2014). *Enhancing and Practicing Executive Function Skills
  with Children from Infancy to Adolescence* (activity guide).
  https://developingchild.harvard.edu/resources/handouts-tools/activities-guide-enhancing-and-practicing-executive-function-skills/
