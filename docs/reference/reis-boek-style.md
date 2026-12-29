# Verhaalreis picture books: the style bible

The picture books (`web/games/reis/boek*.js`: two behind `reis-boek`, two more behind `reis-boek-2`) are painted backgrounds with everything a question
is about drawn over them in code. This page is what keeps them one book and a Bazibo book: Bazibo's own look (Mijn
tuintje, the farm, the friends Bol, Blokje and Punt), the same house on every page it is in, and no telling what was
painted from what was drawn. A new page or drawing follows it; the prompts are in `tools/reis-boek-prompts.txt`, the
drawings in `web/games/reis/boek-art.js`.

Mark, 28 Dec 2026, on the first books: "mooie achtergronden, maar niet echt Bazibo. Verder liet de art wat te wensen
over. Ik zag een zwevende wolfpoot en de wolf zelf meh. Moeder geit was echt een geit, terwijl in het verhaal er
antropomorfische eigenschappen zijn: ze wonen immers in een huis. Wel is het zeker de richting die we willen." And on
the map version before it: "Ik bedoel een verhaal. Een paar pagina's."

## Bazibo's house style

| | |
| --- | --- |
| Shapes | cut paper: few, big, simple, flat. The ground, the sky, hills, paths, floors and walls are plain colour fields **without an outline**; only things (a house, a tree, furniture, a character) have one. |
| Outline | Bazibo's ink, `#28245c`, thick and rounded, the same weight everywhere: about 4.6 units of the 1000 by 750 scene (`LINE`). A drawing keeps that weight at every size (`pen(k)` divides by its scale); inner detail 3 units. Never a brown or black line. |
| Fills | flat, clean and friendly, at most one flat shade shape per object. No gradients, no texture, no light beams, no tufts and no small decoration. |
| Palette | sky `#cdeefc`, grass `#b6e3a1` (Mijn tuintje's), clouds white without an outline, cream walls `#fbf0d9`, honey floors, wood `#c98a5a` / `#a06e48`; accents from Bazibo's five scraps (`#d9663f`, `#3f86d0`, `#c8508a`, `#2a8f88`, `#b97f0a`) and the app's violet. |
| A page | calm: one clear thing to look at, generous empty space, nothing in the air that should stand. A book is a few strong pages (8 and 9), not as many as the story could have. |
| Camera | a child's eye level, straight on; rooms as a doll's house. |
| Never | text, letters, numbers, people, animals or brands in a painted picture: everyone is drawn in code. |

The pictures are made by redrawing a composition with agy's image model with **a screenshot of Bazibo's own Mijn
tuintje as the style reference** and the already redrawn house as the second one (the prompts file has every prompt).
`tools/reis-boek-images.py` holds the palette too: after cutting and scaling it turns the darkest pixels into the ink
and moves the sky and the grass of the daytime pictures to the two colours above.

## The characters

As the classic illustrated tales draw them: they live in a house, so they stand upright and wear clothes.

- **Mother goat:** upright, a blue dress, a white apron with a pocket, a red shawl (the red of her roof), the market
  basket on her arm; horns, a little beard, a kind eye.
- **The seven kids:** little goats on two legs in dungarees, each in its own colour (Bazibo's five scraps, violet and
  green: `geitje0` … `geitje6`), a hand up.
- **The wolf:** an upright storybook wolf in a violet waistcoat with a bow tie, a bushy tail, half-closed sly eyes and
  a smirk; never teeth or claws, never scary. At the window he stands outside with a paw on the sill: never a paw
  alone.
- **Punt, Punt's mother, the cow, the hen, the giant:** Punt as in every game, with the arms set on the body's edge
  (`joined()` in `boek-ui.js`: the shared drawing starts them outside the triangle); mother a grown-up of Punt's own
  kind in Aankleden's dress and scarf, her mouth turned down and a frown where the story says she is not glad; the cow
  from the farm games, bigger than Punt; the giant a big friendly face in a nightcap, asleep in his own bed.

One size each, on every page of a book (Mark, 28 Dec 2026: "cow needs to be bigger", "hen too big", "the kid is a lot
smaller"): a kid 104 high (also the one that hides, is counted or stands in the clock), mother goat 270, the wolf about
250, Punt 190 (140 in the giant's castle and on the stalk), Punt's mother 250, the cow 240, the hen 90, an egg at most
62.

## The places and what never changes about them

**The goats' house** (reference picture `g-door`; also on `g-cover`, `g-meadow` and `g-home`):
one storey, cream walls, a red scalloped-tile gable roof `#e8635a` with one brick chimney on the right, an arched brown
plank door `#b9824f` with a round brass knob in the middle, one square window with four sky-blue panes, a white frame
and sill on each side of the door, a small brass bell on a bracket between the door and the right window, a rain
barrel left of the door, a round bush right of it, the big tree at the far left, a low red-brick wall at the far right.
Inside (`g-room`, `g-kitchen`): cream walls, a flat honey floor, the same arched door, four-pane windows with
flowered curtains (the same curtains in `g-window`, seen from outside; in the room they hang to the floor), a tall
wardrobe, a table with nothing under it, the tall clock right of the bed, its case big enough for a kid. Outside also
on `g-tree` (far away, beside the apple tree) and `g-well` (the well in front of it, in the evening).

**Punt's cottage** (reference `b-window`; also on `b-cover`, `b-garden`, `b-morning`, tiny on `b-waydown`): cream walls,
a rose-pink scalloped roof `#e79aa0` with one brick chimney, a plain rectangular plank door, a window with rose
shutters and a flower box, a plank base, a picket fence and a vegetable patch of dark earth. Inside (`b-home`): a honey floor, cream curtains.

**The giant's castle** (outside on `b-cover` and `b-clouds`: lilac stone, purple roofs, pink flags; inside, reference
`b-giantroom`): a pale blue-grey stone wall with a few big blocks drawn, a grey stone floor, a small arched window, the
giant's wooden bed under the big clock and a table with a cup of a size that fits it.

## The second shelf: De drie biggetjes and De kleine rode kip (`reis-boek-2`)

Mark, 28 Dec 2026, 19:24: "Also, more stories would be fucking awesome." The same house style, outline and palette;
their own people and places.

**The characters**

- **The three little pigs:** little pigs on two legs in dungarees, the farm's pink (`#ffb3c6`), each in its own colour
  (blue, green, yellow: `big0`, `big1`, `big2`), a curly tail, a hand up. **104 high**, as a kid of the goats, on every
  page, also where the three are counted.
- **The wolf:** the goats' own wolf (the violet waistcoat, the bow tie), at the goats' size (about 250, `k` 0.9), also
  where he sits in the soup pot: the pot's front wall over him, the tail over its rim, round eyes and both paws up
  ("Au, warm!"), never hurt. On the ladder (`p-roof`: the house seen from farther away, 0.76 of its size) he is 190.
- **The little red hen:** the beanstalk's hen in rust red (`#e2694b`), **90 high**; the golden hen stays golden.
- **The cat, the dog and the duck:** the farm games' cat and dog (`kat`, `hond` of `speelplek/farm-art.js`) and Mijn
  tuintje's white duck (`eend` of `tuintje/garden-art.js`: the farm's yellow duckling reads as a chick beside a hen),
  used as they are: the cat about 107 high, the dog about 127, the duck about 81. The cat that hides shows a face of
  its own grey (`peeker('kat')`, at 0.45) beside the thing, at its own height: a cat on the ground never looks over a
  haystack.
- Things: a sack 80 (grain: tied, an ear on it; flour: open, white, no ear), a loaf 64, counted things never bigger
  than `SIZE_CAP` says.
- **What the sentence says is what the picture shows** (the first reviews): the pig at the straw house's window while
  the wolf asks to come in; the three who say "Ik niet" idle by the fence or the shed, and turned to the bread, round
  the table and at the field once they join in.

**The places** (canon lines in `tools/reis-boek-prompts.txt`)

- **The straw house** (`canon-strawhouse`; `p-straw`, small on `p-cover`): a little square hut, golden-yellow straw
  walls `#f2cf6b`, a pointed thatched roof `#e0b04a`, a small plank door, one round window; beside it the haystack,
  the bush and the big tree the wolf hides behind.
- **The house of sticks** (`canon-stickhouse`; `p-sticks`, `p-cover`): a little square hut of upright brown sticks
  `#c98a5a`, a low roof of darker sticks, a small plank door, one square window; the left half of its picture is empty
  sky and grass (the sticks that are left, the straw that blows in).
- **The brick house** (`canon-brickhouse`; reference picture `p-brick`, also `p-roof`, `p-cover`): straight red-brick
  walls `#d9663f`, a blue-grey slate roof `#6b7fb3` with one tall brick chimney on the right, a teal-green arched door
  `#2a8f88` with a brass knob, a four-pane window on each side. Inside (`p-inside`): cream walls, a honey floor, the big
  open brick fireplace at the left (empty: the soup pot and its fire are drawn; big enough for the wolf in the pot), a
  low table the pigs can eat at, the same teal door at the right, as high as it is outside; the wall clock is drawn
  whole.
- **The hen's farm** (`canon-henfarm`; reference picture `k-yard`, small on `k-cover`): a farmhouse with cream walls, a
  teal scalloped roof `#2a8f88`, an ochre plank door and one wide window with a broad white sill (the loaves cool on
  it); a sand-coloured yard. Its kitchen (`k-kitchen`): the brick baking oven at the left, a low table with an empty top,
  a window with red-checked curtains; the wall clock is drawn whole. The field (`k-field`): one band of dark earth
  across the picture, a fence, the haystack, the bush, the rain barrel and the tree behind it. The mill (`k-mill`): a
  cream tower mill with a brown cap and four lattice sails, a small tree and a low shed beside it.

The covers: the pigs' book blue `#5aa0e0`, the hen's wheat yellow `#f2b23e`.

## What is drawn over a picture

- The same outline and palette as the pictures (above); the white of the goats is `#fffaf0`, the wolf `#9aa0b5`.
- Nothing floats. Whatever stands or lies on something has a contact shadow (`shadow()`: navy at 17%) and touches its
  surface: a page names its `floor` (the table top, the earth of the flower box, the straw) and the front row of counted
  things stands on it, the full row in front, a row that is not full behind it; a `slope` follows a surface that runs
  across the picture (`placed()` in `boek.js`, tested). Things in the air have wings; apples hang by a stalk.
- Money is what a child knows: 1 and 2 euro coins only (a 5 is a note), lying flat on the table, the grass or the
  jar's bottom.
- Where the story names a hiding place, the picture shows that place and whoever hides could really be there: under
  the table (sitting there), in the bed (the head on the pillow), in the wardrobe or the clock (its door open on
  exactly the painted door, the kid standing inside at its own size), behind the curtain that hangs to the floor.
  Never behind a door shut in its wall, never an opening bigger than the thing.
- Nobody hangs in the air: Punt stands on a leaf of the beanstalk; a room's clock has hands on every page.
- Whoever hides looks out from behind the thing: over its top edge or past its side, cut off cleanly at that edge
  (`peeker()`): never a loose head or paw.
- A clock painted on a page keeps its painted rim: only its face and hands are drawn (`wallClock(..., { bare })`); a
  clock to read is always big (the room has a wall clock of its own; the tall clock's little face shows the same
  time): never a looking glass over the picture. The hands end inside the ring of numbers. The short orange hand is the hours, the long blue one the minutes,
  as in Klok kijken.
- Farm animals from the farm games (the cow) are used as they are; the app's friend Punt as in every game.

## A page and the book

A page is a leaf (the picture, the story under it, the page number at its foot) and, apart from it, the question about
the picture with its answers. The cover is a hard cover in the book's colour (the goats red `#e8635a`, the beanstalk
green `#6dbb62`) with the title on a cream plate; the end page is the last picture with everyone in it and the stars
on a ribbon. On a phone on its side the leaf is on the left and the question beside it.
