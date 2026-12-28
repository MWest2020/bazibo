# Verhaalreis picture books: the style bible

The two picture books (`web/games/reis/boek*.js`, flag `reis-boek`) are painted backgrounds with everything a question
is about drawn over them in code. This page is what keeps them one book: a reader must see the same house on every page
it is in, and must not be able to tell what was painted from what was drawn. A new page or drawing follows it; the
prompts are in `tools/reis-boek-prompts.txt`, the drawings in `web/games/reis/boek-art.js`.

## Line, colour, light

| | |
| --- | --- |
| Outline | one dark navy, `#28245c`, rounded, the same weight everywhere: about 4.6 units of the 1000 by 750 scene (`LINE`). A drawing keeps that weight at every size (`pen(k)` divides by its scale); inner detail 3 units. Never a brown or black line. |
| Fills | flat pastel, at most one flat shade shape per object. No gradients, no texture, no light beams. |
| Light | soft daylight from the upper left; the evening pages (g-home, b-window) a peach sky; b-night the one night. |
| Camera | a child's eye level, straight on, the horizon at about 45% of the height; rooms as a doll's house. |
| Sky | `#cfe8f3` by day, white clouds with the outline. |
| Grass | `#b3d188`. |
| Walls | cream `#fbf0d9` (both cottages, inside and out). |
| Never | text, letters, numbers, people, animals or brands in a painted picture: everyone is drawn in code. |

`tools/reis-boek-images.py` holds the palette too: after cutting and scaling it turns the darkest pixels into the navy
and moves the sky and the grass of the daytime pictures to the two colours above.

## The places and what never changes about them

**The goats' house** (reference picture `g-door`; also on `g-cover`, `g-meadow`, `g-home`, far away on `g-tree`):
one storey, cream walls, a red scalloped-tile gable roof `#e8635a` with one brick chimney on the right, an arched brown
plank door `#b9824f` with a round brass knob in the middle, one square window with four sky-blue panes, a white frame
and sill on each side of the door, a small brass bell on a bracket between the door and the right window, a rain
barrel left of the door, a round bush right of it, the big tree at the far left, a low red-brick wall at the far right.
Inside (`g-room`, `g-kitchen`): cream walls, a honey-coloured plank floor, the same arched door, four-pane windows with
flowered curtains (the same curtains in `g-window`, seen from outside), the tall clock right of the bed.

**Punt's cottage** (reference `b-window`; also on `b-cover`, `b-garden`, `b-morning`, tiny on `b-waydown`): cream walls,
a rose-pink scalloped roof `#e79aa0` with one brick chimney, a plain rectangular plank door, a window with rose
shutters and a flower box, a plank base, a picket fence and a vegetable patch of dark earth. Inside (`b-home`,
`b-night`): a plank floor, cream curtains; the bedroom is lilac because it is night.

**The giant's castle** (outside on `b-cover` and `b-clouds`: lilac stone, purple roofs, pink flags; inside, reference
`b-giantroom`, also `b-hall` and `b-henroom`): pale blue-grey stone blocks, a floor of big grey flagstones, small
arched windows with a stone surround.

## What is drawn over a picture

- The same outline and palette as the paintings (above); the white of the goats is `#fffaf0`, the wolf `#9aa0b5`, the
  mother goat's neckerchief the red of her roof.
- Nothing floats. Whatever stands or lies on something has a contact shadow (`shadow()`: navy at 17%) and touches its
  surface: a page names its `floor` (the table top, the earth of the flower box, the straw) and the front row of counted
  things stands on it, the full row in front, a row that is not full behind it; a `slope` follows a surface that runs
  across the picture (`placed()` in `boek.js`, tested). Things in the air have wings; apples hang by a stalk.
- Whoever hides looks out from behind the thing: over its top edge or past its side, cut off at that edge (`peeker()`).
- A clock painted on a page keeps its painted rim: only its face and hands are drawn (`wallClock(..., { bare })`); a
  small one gets a looking glass with the same hands. The short orange hand is the hours, the long blue one the minutes,
  as in Klok kijken.
- Farm animals from the farm games (the cow) are used as they are; the app's friend Punt as in every game.

## A page and the book

A page is a leaf (the picture, the story under it, the page number at its foot) and, apart from it, the question about
the picture with its answers. The cover is a hard cover in the book's colour (the goats red `#e8635a`, the beanstalk
green `#6dbb62`) with the title on a cream plate; the end page is the last picture with everyone in it and the stars
on a ribbon. On a phone on its side the leaf is on the left and the question beside it.
