# Verf mengen (Mixing Paint)

**Live since Mark's "live" of 5 Dec 2026** ("verf mengen mag live"): `RELEASE.verf = true` in
`web/js/release.js`. Before that it was hidden (no tile, no way in, no line on Plannen / Roadmap);
the smoke parts below still turn the flag on for their own page, and `verf_hidden` checks the
hidden state again whenever the flag is set back to `false`.

How paint colours mix (Mark's idea of 4 Dec 2026: "iets van een verf meng spelletje. leren kinderen
hoe dat werkt."), in `web/games/verf/` (id `verf`, ages 3-10, in Creatief next to Kleurplaten and
Tekenen). The paint model in `mix.js`, the rounds in `rules.js` (both pure and tested); every drawing
in code in `art.js`; the screens in `verf.js`. Pots of paint stand under a wooden palette: a tap on a
pot, or a drag onto the palette, puts its paint on, and the colours swirl into a new one with its
name under it. Harder by what must be known, never by speed:

- 3-5 (free): two pots, put both on the palette and see what they make (nothing can go wrong); then a
  goal card, "Maak groen" with a frog in paper white, three pots (red, yellow, blue): pick the two
  that make it, and the frog colours in. Only the three primary mixes: red + yellow = orange,
  yellow + blue = green, red + blue = purple. The pictures: the frog, leaf, orange and carrot from
  Kleurenkermis, grapes and a violet drawn here.
- 6-7: drops count. A target card with the colour, its name and words for it ("Geeloranje: tussen geel
  en oranje in", "Lichtblauw: blauw, maar lichter"), five pots (red, yellow, blue, white, black):
  2 yellow + 1 red is yellow-orange, white makes lighter, black darker, white and black grey. A calm
  meter of five steps says how close (Nog ver weg, Een beetje in de buurt, Dichterbij, Bijna!, Raak!);
  the line names the mix after every drop and, once close, what to add ("Doe er wat geel bij"). A pot
  that does not belong: "Hier hoort geen blauw in", with Eentje terug and Schoonmaken. After 8 drops
  or a clean, a tip gives the recipe.
- 8-10: the colour wheel of 12 (red, red-orange, orange, ... red-purple): mix an in-between colour from
  a primary and the secondary beside it (red + orange = red-orange, the target ringed on the wheel);
  "which two colours made this brown?" (three pairs, one of them complementary: red + green,
  blue + orange or yellow + purple); and the empty place on the wheel (three names to choose from).
- Vrij mengen / Mixing studio (full version): red, yellow, blue, white and black, every mix named and
  ringed on the wheel (or "brown is not on the wheel").
- Never wrong: a pair or option that is not it is named ("Rood en geel maken oranje") and counted
  once per question; after one try the right pots or option glow. Stars count mistakes only (a pair
  that was not it, Eentje terug, Schoonmaken or the tip). Rounds of 5, 6 rounds per age, random rounds
  in the full version.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Science: colour mixing: two colours make a third, white and black, the colour wheel.
- **Secondary:** Reasoning about colour: which two pots make green.
- **EF:** not trained (knowledge): knowing how paint mixes; nothing to hold, switch or hold back.

## The paint model

Paint mixes subtractively, so plain RGB averaging is wrong (yellow + blue would be grey, red + green
a dull yellow). `mix.js` is our own small model of the painter's wheel, in the spirit of the RYB cube
of Gossett and Chen (2004); no library:

1. Hue: each coloured pot is a point in a red-yellow-blue cube (red `(1,0,0)`, orange `(1,1,0)`...). A
   mix is the drop-weighted average, scaled back so its strongest pigment is 1 (only the ratio
   counts), turned into a colour by trilinear interpolation between eight hand-picked corners: the
   primaries, the secondaries and brown where all three are full. So complementary pairs and all
   three primaries head for brown.
2. Tone: white and black are mixed in by amount, black twice as strong.

The name (`nameOf`) is the hue's step on the 12-step wheel (or brown when all three pigments are
strong, ¾ or more; greyish when all three are there but not that strong), with licht / donker /
grijsachtig for white and black (black weighed by its strength; licht + rood is roze), or wit,
zwart, grijs. The patterns follow the name, so name and pattern never disagree (tested over every
two-primary mix up to 12 drops). The line's next step also knows a second recipe: red-orange from
red and yellow (2:1) as well as from red and orange. A target is matched when the mix is within CIE76 ΔE 8 and has the same name, so the
name decides as well: a child who cannot tell the colours apart plays by the names and the meter.

## Colour-blind play

Every colour is named on screen (under the palette, on every pot and option) and in the live line
(screen readers), every target is described in words, and **Patronen op de verf** (in the menu,
saved) gives every paint the marks of its pigments: red dots, yellow stripes one way, blue the other
way, bold for a strong pigment and thin for a weak one. Orange is dots and stripes, green a
cross-hatch, brown all three; every step of the wheel has its own pattern (tested). The meter has
steps and words, never only a colour. No voice (Mark, 13 Nov 2026: no computer voice); "spoken"
means the live line read by a screen reader.

## Tests

- `tests/verf.test.js`: the primary mixes by hue (orange 20-45°, green 90-160°, purple 260-320°),
  paint against RGB averaging, all three and every complementary pair brown, 2 yellow + 1 red between
  orange and yellow, white lighter and black darker, the wheel in order, every name in both languages,
  every match close and with the target's name over every mix of up to 6 drops, 200 seeds per tier,
  the patterns, the drawings (no ids, `url(#)`, style attributes or text), the free part and a
  transfer.
- `tests/verf.solvable.test.js`: every round of the menu and 200 random rounds per tier played to the
  end with the game's own rules; random children who then follow the line always reach the colour.
- Smoke (`tests/smoke.py verf`): the tile in Creatief, the fold, t1-1 by real taps and a drag with one
  pair that is not it, the end card and save, back + keep playing, the free part's end; in the full
  version a 6-7 target by real taps with Eentje terug and the meter, an 8-10 brown and wheel question,
  the studio and Patronen; axe on the play screens; the layouts at 320x568, 390x844 (English),
  844x390, 768x1024 and desktop.

Saved under `games.verf`: stars per round, random rounds per tier, the how-to cards seen (per tier
and `studio`), the last tier and `patterns`.
- **Groeiend plantje of diertje** (flag `'ouders-groeien'`, a parent's choice in Settings › Voor ouders; [shell UI](../reference/shell-ui.md#groeiend-plantje-of-diertje)): every finished round grows a plant (or hatches an egg) one step, shown big above the stars on the end card; grown after 5 rounds in this game. not in the Atelier; Nothing shows while the child plays; mistakes do not matter, a round left halfway does not count.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Verf mengen (Mixing Paint, id `verf`; Mark, 4 Dec 2026: "iets van een verf meng spelletje. leren
kinderen hoe dat werkt."), in Creatief: paint mixes subtractively, never by RGB averaging (yellow +
blue would be grey). `mix.js` is our own model (no library): each coloured pot is a point in a
red-yellow-blue cube, a mix the drop-weighted average scaled so its strongest pigment is 1 (only the
ratio counts), turned into a colour between eight hand-picked `CORNERS` (brown where all three are
full, so complementary pairs and all three primaries head for brown); white and black mixed in by
amount, black twice as strong. Every colour has a name (`nameOf`: the step of the 12-step wheel or
bruin only when all three pigments are ¾ or more, greyish below that, with licht/donker/grijsachtig, black weighed by its strength, roze for light red, wit/zwart/grijs; the patterns follow the name); a target matches only
within ΔE `TOLERANCE` and with the same name. `tests/verf.test.js` checks the key mixes by hue
(red + yellow orange, yellow + blue green, red + blue purple, all three and every complementary pair
brown, 2 yellow + 1 red between orange and yellow, white lighter, black darker) and that every match
has the target's name; change a corner or the model only with those tests green. Rounds in
`rules.js` (5 questions, 6 rounds per age): t1 (3-5, free) two pots to see what they make and goal
cards ("Maak groen" with a frog that colours in), the three primary mixes only; t2 (6-7) a target
drop by drop with red, yellow, blue, white and black, the calm meter (`meterLevel`, five steps with
words), the line naming the mix and the next step (`nextStep`: add, or take a pot away, or start
again), the tip (the recipe) after `TIP_AFTER` drops or a clean; t3 (8-10) the tertiaries with the
wheel, "which two colours made this brown?" (one complementary pair among `BRIGHT_PAIRS`) and the
empty place on the wheel; the studio (full version). Never wrong: a pair or option that is not it
is named and counted once; after `MAX_TRIES` the right pots or option glow; stars count mistakes
(a wrong pair, Eentje terug, Schoonmaken, the tip). Colour-blind playable: every colour named on
screen and in the live line (no voice: "spoken" is the screen reader), every target in words, and
Patronen (menu, `patterns`) marks each pigment (red dots, yellow /, blue \, bold or thin by
strength; every wheel step its own pattern, tested). The swirl and the colouring-in are still with
reduced motion. Drawings in `art.js` (no ids, `url(#)`, style attributes or text; the goal
pictures are Kleurenkermis's `thingSvg` plus our grapes and violet; the CSP allows no style
attribute, so `--kk-ink` is set from code). The completability proof is `tests/verf.solvable.test.js`.
Free: t1 (`meta.freeTiers`); the full version adds t2, t3, the studio and random rounds. Saved:
stars per round, random rounds per tier, `howSeen` (per tier and `studio`), `lastTier`, `patterns`
(shapes `sanitizePayload` already knows; a transfer round trip is tested).

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the grapes' last grape is no longer cut off.
