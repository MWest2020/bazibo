# Art audit: every game's pictures, December 2026

Mark's mail of 11 Dec 2026: "Iets meer refined images … visje met zwevende staart … graag google ai als peer reviewer,
maar alles langs mij laten passeren. de overall feeling … aanhouden. Uiteindelijk een educatieve toca-boca."

Verhalen had its own audit (13 Dec 2026, [Verhalen](../games/verhalen.md#pictures-that-hold-together)). This one covers
every other game, the same way: render every picture, look at each one, have a second reviewer look independently,
merge the two lists, reject what is not a defect with its reason, and redraw only what is really wrong, in our own
style, keeping the character of the art. Everything redrawn sits behind the release flag `'kunst-polish'`
([release flags](../reference/release-flags.md)); with the flag off every picture is byte for byte what production draws
(checked over all 1261 SVG pictures on 14 Dec 2026). Live since Mark's mail of 14 Dec 2026, 12:04: "top, mag live .
kunst live" (#405), on bazibo.nl and in the store version after 1.19.2.

## How it was looked at

- `tools/kunst-catalog.js` lists every picture of every game but Verhalen (1272, 1261 of them SVG: the home tiles, characters, animals,
  cards, pages, items, menu and how-to pictures, the canvas art of Bubbels, Egeltje and Slangetje).
  `tools/kunst_shots.py` renders that list from a copy of `web/` (production's, for the "before"), never the website:
  contact sheets per game (`--sheets`), single pictures at 360 px (`--big`), and the golden copies (`--golden`).
- Every game's menu and first play screen at 390 x 844, light and dark, from the same local copy.
- Looked at by eye, sheet by sheet, then each suspect at 360 px; the second reviewer (Gemini through agy, headless)
  got the same sheets without our list. It flagged 123 lines, many of them repeats of one cause (the eleven chess
  pieces, the eight Limonade signs, the seven straws) or artefacts of the contact sheet itself.

## What was redrawn

Certain (a real defect):

1. The fish's tail hung on its body by one point (Kleurplaten, and with it the fish in Letters, Paartjes, Kwartet and
   Legpuzzel's sea); the same for the bird (Kleurplaten, Letters, Paartjes, Kwartet) and the little fish on the whale
   page. The tails now reach into the body along their base (`POLISHED` in `web/games/kleuren/pictures.js`, the same
   region ids, so a saved colouring keeps its colours).
2. Picturedoku's fish (also Slangetje's and Vier op een rij's token): its tail joined at a pinch and its back fin was
   drawn over the body; now a joined tail and the fin behind the body.
3. Legs, feet and leaves that floated: the hen (Keukentje, Letters, Slangetje), the ladybug, the frog and the mole's
   paw (Verstoppertje, Letters, Slangetje), the bath's feet (Klok kijken), the carrot's leaves (Winkeltje), the wheat
   above its ground and the leek's root (Keukentje, Letters), the fire engine's ladder above its roof (Kleurenkermis).
4. Kites whose bows hung beside the string (Kwartet, Letters, Slangetje; Winkeltje).
5. Details outside their thing: the cheese's holes (Winkeltje), the sun's rays over the drawing's frame (Afval, Letters),
   a line of the net bag (Afval), the maze's walls past its border (Ganzenbord).
6. Shapes that were wrong: the cereal box's side leaning against its top (Afval), the bee's sting the wrong way round
   (Kleurenkermis, Letters), the log's mushroom upside down (Verstoppertje, Letters), the whisk in front of the bowl
   (Keukentje), the beagle's blaze and the poodle's top-knot breaking the head's outline (Dogudoku, Kwartet, Vier op een
   rij, Slangetje).
7. Cut off by the picture's edge: the third piece on Blokkenregen's how-to card, the tall child's hands (Beweegdisco),
   a pawn on Pachisi's menu board, the fruit on Slangetje's Kleuren card, the grapes' last grape (Verf mengen), the bush
   on Verstoppertje's how-to card.
8. Limonade's straw went into the glass through its side; it bends over the rim now.
9. Legpuzzel's scenes pasted each picture with the strip of ground it brought along (a grass patch over the meadow, a
   strip of grass on the road, the boat on a sea of its own), and the cat and the bird hung in the sky. The pictures
   stand in the scene without their strip (`scenePictureSvg` in `web/games/letters/art.js`), the bird sits in the tree,
   the cat on the pavement, the boat on the water (the sea scene, whose sun came with the boat, gets a sun of its own
   and no longer has the bird hanging in its sky).
10. Dark look: Mijn tuintje's plants and animals are drawn with a dark ink outline for a light card and vanished on the
    dark cards (the blackbird all but invisible); Keukentje's dish name was light ink on the kitchen's light board.
    Both keep the light look's paper and ink (`style.css`, on `html[data-kunst]`, which `main.js` sets while the flag
    is on).

A judgement call (fixed, Mark may undo any of them):

- Verstoppertje's advent window: its handle, a bar next to the number, read as a 1 ("4 |" as 41); a round knob now.
- Dogudoku's spaniel: the top curl of each ear had lost its outline and the forehead patch broke the head's outline.
- Kleurenkermis's broccoli: the stalk's outline was paler than the florets'.
- Keukentje: the yeast's crumbs lay over the plate's rim; the two loose peanuts over the shell's outline (also Letters,
  Slangetje).
- Kwartet's cloud: its shade was a loose bar under the cloud; now inside it.
- The watermelon's cut top had no outline (Paartjes, Letters).
- Verstoppertje's lamb had a cheek on one side only (also Letters).

## What was not changed, and why

- Not a defect in the game: a part past the picture's edge where the game draws with `overflow: visible` (Afval's
  flower, Klok kijken's day badge, Limonade's glass straw and party sparkles); the contact sheet's own mistakes (chess
  pieces all pawns, Limonade's signs, Zweedse puzzel's arrows, a "happy" mole and "sad" otter that do not exist, the
  trophy and the HTML home tiles out of their context, the canvas drawings off their cell).
- Deliberate style: Verstoppertje's upturned flower pot (an animal hides under it, so it is also Letters' "pot"), the
  torch's glint, Verf's brush handle, the flamingo's leg without an outline, Aankleden's thick lines on the small
  accessories, Letters' two inks (Kleurplaten's purple next to the other games' brown: each picture keeps its own game's
  ink).
- Fine as it is: the whale's tail and the tortoise's tail (joined), the chick's feet (they touch), the cow's horns and
  the owl's tufts (they sit on the head), a tree cut by Legpuzzel's frame, stars over the moon in space, a dress hiding
  the friend's legs above its feet, the apple standing in Winkeltje's bag.
- The home tiles are generated once (`tools/gen-tile-art.mjs`), so they stay as they are; Legpuzzel's tile still shows
  the house with its grass patch and the drum kit's cymbal touches its tile's edge. Both can follow when the flag goes
  live.

## Kept

- `tests/golden/kunst/`: a PNG of every picture the flag changes (83, made with the flag on) and `kunst.json` with the
  hash of each one's SVG; `tests/kunst-golden.test.js` fails when one changes without its PNG, or when the flag no
  longer changes it.
- `tests/kunst-attached.test.js`: the one class that is mechanical. Every Kleurplaten part that hangs on another (a tail,
  a fin, a leg, an ear) must be joined to it along at least a quarter of its own size, measured on a raster of the page;
  the point-joined tails measured 0.10-0.19, every other part 0.27 or more.
