# Mijn tuintje / My Garden

A garden to decorate, in `web/games/tuintje/` (id `tuintje`, in Creatief). Mark asked for it on
4 Dec 2026: "een tuintje die je kan versieren met bloemen, struiken, bomen, vogeltjes en diertjes,
etc. En dat er ook een optie is om je bloemen zelf in te kleuren." Free play: nothing to win,
nothing wrong, no timers, nothing spoken.

- **The garden:** a lawn with a path and a little fence under a soft sky with a sun and two
  clouds. Things further back are drawn a little smaller and behind the ones in front.
- **The catalog:** six tabs: flowers, bushes and trees, birds, little animals, garden things (a pond,
  a bench, a birdhouse) and "Kleur je bloem". It has 26 things. A tap puts a thing in the garden at a
  free place (the place furthest from everything already there). A finger can also drag it to where
  the child wants it. A drag along the catalog scrolls it; a drag towards the garden plants.
- **In the garden:** a tap picks a thing, and a tap again lets go. A picked thing can be dragged
  somewhere else, moved with the arrow keys, or taken away with the bin (or Delete). Dragging it back
  into the catalog also takes it away. "Alles weghalen" asks first. The garden holds 32 things; when it
  is full, a calm line says to take something away first.
- **Calm life:** birds hop now and then, the butterfly flutters and the flowers sway slowly. All
  three are CSS on the drawing only, and still with reduced motion. Nothing flashes and nothing makes
  a sound by itself.
- **Mark's playtest (5 Dec 2026):**
  - *In front of nothing but the garden:* the garden is its own stacking context (`isolation:
    isolate`), so a new thing, the picked one or the one in hand is only ever in front of other things,
    never of a card (Alles weghalen, the offer) or the bar at the top.
  - *The title in English:* the title had the same id as Treintje's (`tj-title`), so the English title
    went into Treintje's bar and the garden kept the Dutch of `index.html`. It is `tu-title` now, and
    `tests/i18n.test.js` fails on any id used twice in `index.html`; the smoke part
    `tuintje-playtest` checks that nothing on the English screen is Dutch.
  - *The pond:* a creature, bird or flower whose ground point is on the pond's water is drawn just in
    front of the pond, never behind it (`pondOf`, `drawOrder` in `garden.js`, with the garden's width
    over height, since things are drawn in units of the smaller side). A tree, a bush or a garden
    thing never sits on the water.
  - *The blackbird:* a yellow beak, eye ring and legs (Mark asked for yellow legs; a real male's legs
    are dark). Each blackbird put in the garden is a female half of the time (release flag
    `tuintje-merel`): brown, with a duller beak and a speckled throat. The choice is its id in the save
    (`merelv`, a look of `merel` in `VARIANTS`: not in the catalog, free like the blackbird), so it
    never changes on a reload or a transfer. Its name is "Merelvrouwtje" / "Female blackbird".
  - *The duck swims* (release flag `tuintje-zwemmen`): a duck on the pond's water, or just beside it,
    sits in the water (its feet under the water line, a ripple round it) and swims slowly to and fro,
    11 s a turn. With reduced motion it sits still.
  - *The night garden* (release flag `tuintje-nacht`): a round moon button in the sky's top-left corner (one name,
    "Nachttuin" / "Night garden", `aria-pressed`) turns the garden to night: a dark blue sky with stars
    and a moon, the lawn and the things a little darker, and eight fireflies that glow slowly (still
    soft dots with reduced motion). The live line says it; the garden's name says "bij nacht". Saved as
    `night` (true or false), so the garden opens as it was left.
- **Kleur je bloem:** a new tulip, daisy or round flower as a colouring page, coloured with
  Kleurplaten's palette, swatches and colour names (`web/games/kleuren/colour-in.js`, shared with
  Kleurplaten and Aankleden). Tap a colour, then a part of the page or its button below (the buttons
  are for the keyboard and screen readers too). There is undo, and Klaar plants the flower in the
  garden. Up to six flowers of your own. Each stays in the tab to plant again and can be coloured again.
- **The art:** the 26 things were drawn by agy (Google Antigravity) from our brief in the house style,
  each in its own frame standing on its ground point (`garden-art.js`, the frames measured from the
  drawings), and checked by hand in the garden. The garden itself and the flowers to colour are drawn
  in `art.js`. No ids, `url(#)`, styles or text (tested).
- **Screen readers and keyboard:** every thing in the catalog is a button with its name visible. Every
  thing in the garden is a button too ("Tulp, in de tuin"), at least 44 px, with `aria-pressed` when
  picked. A live line says what happened ("De tulp staat in de tuin.").
- **Completability** (`tests/tuintje.solvable.test.js`): every thing goes in by a tap and by a drop
  anywhere, moves and comes out. 200 random children (120 actions each) plant, move, take away and fill
  the garden: everything stays on the lawn, a full garden always has something to take away, the saved
  garden loads back the same, and from any garden everything can be taken away.
- **Release flags:** `tuintje-nacht`, `tuintje-merel` and `tuintje-zwemmen` are `true` in
  `web/js/release.js`, live for players since Mark's "Alles goed zo. Mag live allemaal." (mail of 11 Dec 2026, 11:04)
  (before that `'test'`, on acceptance only); a kill turns each off on its own; while off, there is no night button (a saved
  night shows the day), a blackbird is always the male, and a duck on the pond sits still. The fixes
  (the stacking, the English title, the pond's order, the blackbird's colours) are not behind a flag.
- **Free:** the garden with 10 things (tulip, sunflower, daisy, a bush, an apple tree, a blackbird, a
  hedgehog, a rabbit, a butterfly, the pond) and your own flowers. The full version adds the other 16.
  The catalog is a tool on the play screen: locked things come after the free ones with a padlock.
- **Saved** under `games.tuintje`: `plants` (`{ p0: 'tulp:30:70', ... }`, one option of at most 32
  small values, so it travels through Voortgang overzetten as it is; a female blackbird is `merelv`),
  `ownKinds` (which kind each own flower is), `howSeen`, `night` (the night garden is on), and the own flowers' colours as colouring pages (`art`, through `saveArt`).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Creativity: decorate a garden; colour your own flowers.
- **Secondary:** Fine motor control: dragging and placing things.
- **EF:** not trained (creative): free decorating, nothing to hold or hold back.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Mijn tuintje (My Garden, id `tuintje`, in Creatief; Mark, 4 Dec 2026: "een tuintje die je kan versieren met
bloemen, struiken, bomen, vogeltjes en diertjes, etc. En dat er ook een optie is om je bloemen zelf in te
kleuren"): the rules are pure in `garden.js` (a place is x, y in percent, on the lawn from `GROUND_TOP`, a
butterfly in the air; `plant`, `move`, `remove`, `freeSpot`, `drawOrder`; at most `MAX_PLANTS` (32), so the
garden is one option of 32 small values (`encode`/`decode`, `{ p0: 'id:x:y' }`) and travels through
`sanitizePayload` as it is). The things are drawn by agy in `garden-art.js`, each standing on its ground point
with a measured frame; a new one needs an entry in `ITEMS` (its size), a drawing and frame,
`tuintje.item.<id>` and `tuintje.the.<id>` in both languages, and must pass `tests/tuintje.test.js`. Every
thing in the garden is a button of 44 px or more (`MIN_TARGET`), picked by a tap, then dragged, moved with the
arrow keys or taken away with the bin or Delete; a drag back into the catalog takes it away. The catalog
looks like Aankleden's (its `ak-` classes; the rooms share `.ak-room`). Birds hop, the butterfly flutters,
flowers sway: CSS on the drawing only, under `prefers-reduced-motion: no-preference`. Own flowers
(`eigen1`..`eigen6`, `OWN_KINDS` tulip, daisy, round flower) are colouring pages through `colour-in.js`; a new
one is kept once it has a colour (`ownKinds`, `saveArt`). `tests/tuintje.solvable.test.js`: every thing in by
a tap and a drop, moved, out, and random children. Free: `FREE_ITEMS` (10) and the own flowers. Saved:
`plants`, `ownKinds`, `howSeen`, `art`.

## Kerstsfeer

While Kerstsfeer is on (release flag `kerst`, its date window and a parent's switch; [release flags](../reference/release-flags.md)),
the garden has a little still snow: white on the hills and the fence, a few patches on the lawn (`sceneSvg(night, true)`, drawn
on top of the same garden). Nothing falls in the garden and nothing about playing changes; without it the drawing is byte for byte
as before (`tests/kerst.test.js`).

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): in the dark look the plants and animals keep their light cards and tabs (their dark outlines vanished on the dark ones).
