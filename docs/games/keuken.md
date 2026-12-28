# Keukentje (Little Kitchen)

What goes into bread and other dishes, so children learn it (Mark, 25 Nov 2026), in
`web/games/keuken/` (ages 3-10; the dishes in `dishes.js`, the rounds and what a tap means in
`rules.js`, both pure and tested; every picture drawn in code in `art.js`; the screens in
`keuken.js`). The child cooks in a little kitchen: a dish with empty bowls, and the ingredients to
tap; when every bowl is full the dish is ready. Sixteen dishes Dutch children know and others know
too (bread, pancakes, a toastie, pizza, vegetable soup, apple pie, salad, yoghurt with fruit, bread
with sprinkles, poffertjes, roti, rice with vegetables, pasta with tomato sauce, stamppot, a
smoothie, a peanut butter sandwich), with the ingredients kept correct and simple: no amounts, no
brands, nothing about allergies and never "good" or "bad" food. Nothing is ever wrong: a tap that
does not fit bounces back with a short line ("Dat hoort bij de pizza!"), and after two the answer
glows. No timers, nothing spoken.

- 3-5 "Wat hoort erbij?": two or three bowls, six pictures; the others plainly from other dishes.
- 6-7: every ingredient of a bigger dish from eight pictures with look-alikes (sugar next to salt,
  yoghurt next to milk), and "which dish can you make with these?" (the dish under a cover).
- 8-10: where an ingredient comes from (milk from the cow, cheese from milk, yeast is a tiny fungus), the
  steps of a simple recipe in order, and the odd one out.
- Rounds of 6 with stars by mistakes. Free: 3-5; 6-7, 8-10 and random rounds in the full version.
- Saved under `games.keuken`: stars per round, random rounds per tier, the how-to cards seen and
  the last tier.
- **Groeiend plantje of diertje** (flag `'ouders-groeien'`, a parent's choice in Settings › Voor ouders; [shell UI](../reference/shell-ui.md#groeiend-plantje-of-diertje)): every finished round grows a plant (or hatches an egg) one step, shown big above the stars on the end card; grown after 5 rounds in this game. Nothing shows while the child plays; mistakes do not matter, a round left halfway does not count.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Food knowledge: what goes into a dish and where it comes from.
- **Secondary:** Planning and problem solving (EF): for 8-10, the steps of a simple recipe in order.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Keukentje (Little Kitchen, id `keuken`; Mark, 25 Nov 2026: "een spelletje met wat er in brood zit,
of gerechten, zodat kids dat ook leren"): the child cooks in a little kitchen drawn in code (a tiled
wall with a shelf, the counter, bowls) with a cook (Mark, 25 Nov 2026: "little kitchen kan ook een
diertje gebruiken"): a round little bear in a white chef's hat and a teal apron with a wooden spoon
(`cookSvg`, its colours `COOK`: caramel fur and a cream muzzle, no shirt, no scarf, no other hat;
never a famous chef rat or a well-known bear in a hat or a scarf, nothing from a franchise; its
colours differ from Winkeltje's mouse, tested), at the top of the kitchen, which says every line in a
speech bubble beside it (the bubble replaced the old lead and status line). The lines are pure
(`cookLine` gives a key and its values, `lineText` the text through `t()`, the soft hyphens dropped
and every sentence with a capital; tested in both languages for every kind and outcome over 200
seeds per tier, with exact texts): the task at the start of a question, "Hoi!" only on the first
("Hoi! We maken pannenkoeken. Wat hebben we nodig?", the dish as said in a sentence
`keuken.make.<dish>`, long words with a soft hyphen so a narrow bubble can break them; 6-7 "Zoek alles wat erin hoort."; "Wat kunnen we hiermee maken?"; "Weet jij waar
melk vandaan komt?" with `keuken.some.<ing>`; "We maken pizza. Wat doen we eerst?"; "Welke hoort er
niet bij?"), each right ingredient ("Fijn! Nu hebben we de melk.", `keuken.art.<ing>` with de or
het; "Fijn", never "Lekker", for flour, salt or yeast), a right step ("Ja! En wat doen we dan?"), the dish named ("Ja! Daar maken we pannenkoeken
van."), the dish ready ("Klaar! Eet smakelijk!"), the facts and groups below, and every tap that does
not fit. Lines about a tapped ingredient agree with it: `keuken.form.<ing>` per language is `sg`, `n`
(a het-word) or `pl`, and such a line has a key per form ("Hmm, boontjes? Die horen bij de roti!",
"Dat maak je ook van graan!" for bread, "Those belong with ..." for sprinkles). On a right answer the cook bobs slowly; when a dish is ready it stirs and its hat wobbles
(CSS only on its `ke-cook-hat` and `ke-cook-spoon` groups, still with reduced motion; no flashing, no
timers, no voice). The cook has no ids, `url(#)`, styles or text (tested); it is 48 px or more and
never covers a picture, bowl, slot, the dish or a button (smoke-tested at five sizes). The data is in `web/games/keuken/dishes.js`: 16 dishes Dutch
children know and others know too, each with `need` (every ingredient, the 6-7 bowls), `key` (the
two or three a young child knows it by, the 3-5 bowls; never yeast) and `maybe` (often in it but not always: ham
on a tosti, an egg in apple pie, apple or cheese in pancakes, pasta in soup, any of `VEGETABLES` with
rice), which is never offered and never a distractor; when in doubt, add it to `maybe`. Keep the ingredients correct and simple, the way children know them: no amounts, no
brands (never a brand of peanut butter or sprinkles, in code, strings or art), nothing about
allergies or diets, and never "good" or "bad", "healthy" or "unhealthy" food. Where things come from
is `ORIGINS` (the answer and an explicit `not` list of wrong options that are plainly wrong: cheese
never gets the sea, there is salt in it), the odd one out is `GROUPS` (members and an explicit `odd`
list: no peanut among "under the ground"), the recipes are `RECIPES` (steps whose order is the only
sensible one); Mark checks these lists. The rounds and what a tap means are pure in `rules.js`
(tested in `tests/keuken.test.js`: every ingredient exists, has a name in both languages and a
picture and belongs to a dish; 200 seeds per tier: every answer among the options, no duplicate
option, no distractor that is in the dish (`need` or `maybe`), 3-5 distractors never a look-alike,
6-7 fills always with a look-alike, every "which dish?" with one dish only that has all the shown
ingredients, every wrong source from the `not` list, one odd one only, steps never already in order;
the menu rounds fixed, the three 3-5 rounds showing all 16 dishes). Tiers are harder by what the
child must know, never by speed: t1 (3-5) "Wat hoort erbij?" (`key`, six pictures); t2 (6-7) every
ingredient of a dish with four or more from eight pictures with `LOOKALIKES`, and "which dish?" (the
dish under a cover until named, one of 3); t3 (8-10) where it comes from, the steps in order, the odd
one out. A "which dish?" never offers a dish beside the answer that could be made from the shown bowls
(`canMake`: nothing shown missing, or all it needs or is known by in the bowls; pancakes beside
poffertjes). Yeast is "piepkleine schimmeltjes" (a tiny fungus), never "cells". Nothing is ever wrong: a tap that does not fit bounces back with the cook's short line (`belongsTo`, the dish a
child thinks of first from `PREFERRED`, a potato says stamppot:
"Hmm, een aardappel? Dat hoort bij de boerenkoolstamppot!"; `missingIn`: "Hmm, geen ei in de pizza!", the first
shown ingredient really not in the picked dish in any form (`hasIn`: what it needs or may have, the
dish itself, and what those are made of, `MADE_OF` in `dishes.js`: bread of flour, water, yeast and
salt, cheese and butter of milk; so never "geen bloem in de tosti" or "geen brood in het brood";
tested over every dish and ingredient), which also keeps such a dish out of a "which dish?"; what the picked source gives; "Dat
komt later!"; "Die komt ook van de koe!"), counts once per question, and after `MAX_TRIES` the
answer glows. `starsFor` counts mistakes only. No timers, no voice; the shell's `plink`, `boop` and
`chime`. Every picture is ours (`art.js`): every ingredient unique by shape and colour (`LOOK`,
the colour drawn; round lumpy shapes 60 or more apart in RGB, yeast and potato 90; tested), no ids, `url(#)` or style attributes; a new ingredient, dish or source needs a picture and
`keuken.ing.` + `keuken.some.` + `keuken.art.` + `keuken.form.`/`keuken.dish.` + `keuken.the.` + `keuken.make.`/`keuken.src.` + `keuken.gives.` in both languages. Every
target 48 px or more. Free: tier 1 (`meta.freeTiers`); the full version adds tiers 2 and 3 and random
rounds. Saved: stars per round, random rounds per tier, the how-to cards seen and the last tier (all
shapes `sanitizePayload` already knows; tested through a transfer).

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the hen's legs, the wheat's stalks and the leek's root reach what they belong to, the whisk stirs inside the bowl, the yeast's crumbs and the loose peanuts lie clear of the outlines, and in the dark look the dish name keeps its dark ink.

## Peuterregel ('peuterregel')

Behind the release flag `'peuterregel'` (#366, live since Mark's "alles mag live" (15 Dec 2026); [release flags](../reference/release-flags.md)): in 3-5 "Wat hoort erbij?" shows the dish's own things and one more, plainly from another dish (three or four pictures instead of six; `makeRound({ peuter })`, trimmed by `web/js/peuter.js` from a stream of its own, so the dish and its bowls stay the same). The one more bounces back with the cook's line, as before, and once it was tried what is left glows (only one thing could not fit). Four pictures sit two by two (four in a row on wide screens). 6-7 and 8-10 never change.
