# Kangoeroe op de getallenlijn

Adding and taking away on a number line, the way Dutch schools teach it in groep 3-4, in
`web/games/kangoeroe/` (ages 5-8; the questions and hops in `hops.js`, pure and tested; the
kangaroo in `art.js`; the screens in `kangoeroe.js`). A kangaroo stands on the line and the child
decides the hops: +1 / −1 (and +10 / −10, or 2s and 5s, on 0-100), each drawn as an arc, or a tap
on the line for one big jump; then **Hier!** ("Here!"). "How many hops?" questions are answered by
picking the number. No timers and no losing: a wrong answer bounces the kangaroo back to the start
and draws the way as dashed arcs (over 10: to the ten, then on); after a second one the kangaroo
hops the way itself. Nothing is spoken.

- t1 (5-6): 0-10, forward only. "Van 3 naar 7: hoeveel sprongen?" and "3 + 4 = ?" with the four
  hops as pips.
- t2 (6-7): 0-20, forward and back, mostly over 10, and the missing number ("5 + ? = 12").
- t3 (7-8): 0-100 with the tens marked: hops of ten, over a ten, two steps ("37 + 20 + 5"),
  counting by 2s and 5s, + and − mixed. A phone shows a window of the line with a map above it.
- Rounds of 8 with stars by mistakes. Free: tier 1; tiers 2-3 and random rounds in the full
  version.
- Saved under `games.kangoeroe`: stars per round, random rounds per tier, the how-to cards seen
  and the last tier.
- **Groeiend plantje of diertje** (flag `'ouders-groeien'`, a parent's choice in Settings › Voor ouders; [shell UI](../reference/shell-ui.md#groeiend-plantje-of-diertje)): every finished round grows a plant (or hatches an egg) one step, shown big above the stars on the end card; grown after 5 rounds in this game. Nothing shows while the child plays; mistakes do not matter, a round left halfway does not count.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Arithmetic: adding and taking away on the number line.
- **Secondary:** Planning and problem solving (EF): decide all the hops before Hier!, and later two steps (37 + 20 + 5).

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Kangoeroe op de getallenlijn (Kangaroo Hops, id `kangoeroe`): the questions, the hops and the
view on the line are pure in `web/games/kangoeroe/hops.js` (tested over 200 seeds per tier: every
number on the line and never below 0, the way (`hint`) joins up from the start to the answer, over
10 it is two arcs via the ten, every question solvable with the buttons it offers, a "how many
hops?" question reached in exactly its answer). Three tiers by the maths, never by speed (Mark, 18
Nov 2026): t1 0-10 forward only ("from 3 to 7, how many hops?", "3 + 4" with pips), t2 0-20 forward
and back with the missing number and "via 10", t3 0-100 with hops of 10, via a ten, two steps
("37 + 20 + 5") and counting by 2s and 5s. A question is `land` (hop there, then Hier!) or `count`
(pick the number; only the hop towards the flag, which stops there). A tap on the line moves the
kangaroo there in one jump, it never answers by itself. No timers, no losing: a wrong answer
bounces the kangaroo to the start and draws the way dashed (over the kangaroo, so never hidden);
after `MAX_TRIES` it hops the way itself. `starsFor` counts mistakes only. On 0-100 a phone shows a
window of 20-100 numbers (`viewSize`, 8 px or more apart) with a map above it; `followView` keeps
the kangaroo in sight. Nothing is spoken; the sounds are the shell's (`plink`, `boop`, `chime`).
Every target 48 px or more. Free: tier 1; the full version adds tiers 2 and 3 and random rounds.
Saved: stars per round, random rounds per tier, the how-to cards seen and the last tier.
