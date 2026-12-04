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
- **Free:** the garden with 10 things (tulip, sunflower, daisy, a bush, an apple tree, a blackbird, a
  hedgehog, a rabbit, a butterfly, the pond) and your own flowers. The full version adds the other 16.
  The catalog is a tool on the play screen: locked things come after the free ones with a padlock.
- **Saved** under `games.tuintje`: `plants` (`{ p0: 'tulp:30:70', ... }`, one option of at most 32
  small values, so it travels through Voortgang overzetten as it is), `ownKinds` (which kind each own
  flower is), `howSeen`, and the own flowers' colours as colouring pages (`art`, through `saveArt`).
