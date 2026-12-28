# Aankleden / Dress Up

Dressing up Disco's three friends, in `web/games/aankleden/` (id `aankleden`, in Creatief). Mark
asked for it on 4 Dec 2026: "Die ene poppetjes die je hebt kan je kleren voor maken en kinderen
kunnen hem verschillende broekjes, shirts, jurken of accessoires (stropdas, strikjes, haarclipjes,
vleugels, staarten, etc) bijvoorbeeld geven. Bij de catalog kan je ook doen dat er een optie is om
je eigen shirt of broek in te kleuren voor je poppetje." Free play: nothing to win, nothing wrong,
no timers, nothing spoken.

- **The friends:** Blokje the cube, Bol the ball and Punt the triangle, the dancers of
  [Disco](disco.md) and the friend of [Beweegdisco](beweeg.md), drawn from the same parts
  (`dancerParts` and `BUILD` in `web/games/disco/art.js`), so they look the same in all three games.
  The menu asks "Wie ga je aankleden?" with the three, each in the outfit they wear now.
- **The catalog:** seven tabs (tops, trousers and skirts, dresses, accessories, wings and tails,
  shoes, and "Kleur zelf"), 34 ready-made pieces and three of your own. A tap on a piece puts it on,
  a tap again takes it off; or drag it onto the friend. One piece per slot: a new top takes the old
  one off, a dress takes off the top and the trousers (and the other way round), a crown and hair
  clips can go together. "Alles uit" takes everything off. A tap on the friend makes it hop and says
  what it wears.
- **For everyone:** any piece on any friend; the catalog is sorted by kind of clothing, never by
  "boys" and "girls" (tested: no such words in the strings, and no "zijn" or "haar" for a friend).
- **Kleur zelf:** "Mijn shirt", "Mijn broek" and "Mijn jurk" are colouring pages with Kleurplaten's
  palette, swatches and colour names (`web/games/kleuren/colour-in.js`, shared with Kleurplaten).
  Tap a colour, then a part on the big page or its button below (the buttons are for the keyboard
  and screen readers too); the friend beside the page shows it at once. Undo, and Klaar puts it on.
- **Uit mijn tekeningen** (release flag `RELEASE['aankleden-print']` in `web/js/release.js`, on since Mark's
  "live" of 5 Dec 2026; while off no card and no print drawn; Mark, 5 Dec 2026, after the first version: "tof zou het zijn als we het
  ook kunnen overbrengen, na opslaan in vrij tekenen"): the last card under Kleur zelf opens the
  drawings kept in [Tekenen](tekenen.md) ("mijn tekeningen", newest first). Pick "Mijn shirt" or
  "Mijn jurk", then a drawing (or "Geen tekening"): it becomes a print on the shirt below the
  neckline or on the dress's skirt, clipped to the garment's own outline, over the colours the child
  gave it (the page's white stays clear, the eraser takes paint away). Only the part of the page that
  was drawn on counts, scaled to fill the print area but never more than 1.35 times the size where all
  of it fits (`print.js`: `contentBox`, `placement`, tested), so it is big and cut off by the
  garment's edge and still shows what was drawn. It is drawn on a canvas and goes into the friend as
  an `<image>` with a `data:` URL (the CSP allows data images; no clipPath, ids or `url(#)`). Klaar
  puts the piece on; back keeps the print. Tekenen already kept drawings (3 free, 100 in the full
  version), so nothing new is stored but which drawing is on which piece. With no drawings yet the
  screen says to make one in Tekenen first.
- **The art:** the body-fitted pieces (tops, trousers, skirts, dresses, the own clothes) are cut by
  `fit.js` from each friend's own outline (`halfWidth`): a shirt starts at the arm line with a
  neckline under the face, so the cheeks and smile stay free; sleeves start at the body's edge on the
  arm; trousers follow the legs. The accessories (hats, bows, clips, glasses, ties, scarf, wings,
  cape, tails, shoes) were drawn by agy (Google Antigravity) from our brief in the house style, each
  in its own small frame (`items-art.js`), then checked on all three friends and placed at each
  friend's anchors (`ANCHORS`). Tested: glasses on the eyes, hats on the head, shoes on the ankles,
  shirts inside the body and under the smile, nothing outside the dressing room's window, no ids,
  `url(#)`, styles or text.
- **Screen readers and keyboard:** every piece is a real button with its name visible under its
  picture and `aria-pressed` while worn; a locked piece says "volledige versie". A live line says each
  change ("Blokje heeft nu de stropdas aan."). The friend is a button that says the whole outfit. The
  hop is off with reduced motion.
- **Completability** (`tests/aankleden.solvable.test.js`): every piece goes on every friend and comes
  off again, over every other piece too, and random children (200 seeds per friend, 60 taps each)
  never reach an outfit that breaks a rule or a piece that cannot come off.
- **Free:** the three friends, 13 ready-made pieces (two tops, trousers and a skirt, a dress, a hair
  bow, clips, a crown, a tie, a bow tie, glasses, butterfly wings, a cat tail, trainers) and colouring
  your own top, trousers and dress. The full version adds the other 21. The catalog is a tool on the
  play screen (like Tekenen's stamps): locked pieces come after the free ones in their tab, with a
  padlock; a tap offers the full version.
- **Saved** under `games.aankleden`: `outfits` (per friend, the piece ids; a piece locked after a
  refund is kept but not drawn), `lastFriend`, `howSeen`, and the own clothes' colours as colouring
  pages (`art`, through `saveArt`, so a transfer and a merge treat them like Kleurplaten's), and
  `prints` (`{ mijnshirt, mijnjurk }`: the id of a drawing in Tekenen's album; a drawing thrown
  away there simply stops showing).
- **The friend in other games** (release flag `RELEASE['aankleden-friend']` in `web/js/release.js`, on since
  Mark's "live" of 5 Dec 2026; while off Disco, Beweegdisco and the end cards are as before, which
  `friend_hidden` checks only then; Mark, 5 Dec 2026: "Het figuurtje dat we aankleden ook leuk terug te
  zien in sommige games (maar nooit tamagotchi achtige dingen)"): Blokje, Bol and Punt wear their
  saved outfit wherever they already are: the three dancers of [Disco](disco.md) and Blokje in
  [Beweegdisco](beweeg.md) (`dressedDancerSvg` draws the outfit in Disco's own groups, so a sleeve
  moves with its arm, a trouser leg and a shoe with their leg, and every move still works; with
  nothing on it is exactly Disco's dancer, tested). The friend dressed last cheers quietly on the end
  card of [Woordzoeker](woordzoeker.md), [Zweedse puzzel](zweeds.md) and [Legpuzzel](legpuzzel.md):
  small, beside the stars or the picture, arms up, two little hops when the card appears and still
  with reduced motion; a picture only (`aria-hidden`, not a button, the card's words unchanged).
  Never a care mechanic: no needs, hunger, moods, reminders, streaks or anything that waits for the
  child; nobody dressed means no cameo. `wardrobe.js` only reads the save (tested: no writes, no
  clock, no words or buttons of its own). Smoke part `friend`.
- **Grown in the learning games** (flag `'ouders-groeien'`, [Groeiend plantje of diertje](../reference/shell-ui.md#groeiend-plantje-of-diertje);
  Mark, 26 Dec 2026: "En die weer vrijspelen op de kleding of zo."): what a child fully grew on this device
  (`settings.growDone`) becomes a piece in the accessories tab, deterministically and free (never bought, never
  random, never a count or a collection screen): the sunflower and the tulip as a hair clip (slot `clip`, where the
  hair flower goes), the cactus, the chick and the dragon as a little friend on the floor beside the friend (slot
  `buddy`, one at a time, drawn from the same pictures as the games' plant, `groeibeloning-art.js`). Until grown,
  with the flag off, or while a parent has switched Groeiend plantje off, such a piece is not in the catalog at all (no padlock, no hint; `meta.isLocked`, `tabItems`) and,
  if an outfit holds it, it is kept but not drawn. The little friend stays in the dressing room (not on Disco's dancers);
  a clip dances along. The live line says it stands next to the friend ("Bol heeft nu het kuikentje naast zich."); it is not counted
  as worn (the menu's count, the stage's line, the end-card cameo). Not counted in the pieces to buy (`meta.total`, the
  offer's number). Smoke part `groeien_aankleden`.
- **Voortgang overzetten:** the outfits, own colours and prints travel as they are (small options and
  colouring pages, `sanitizePayload`), Mijn tuintje's garden too; the drawings themselves travel
  with Tekenen, up to `DRAWINGS_BUDGET` characters per code, newest first. When the drawings do not
  all fit the codes the oldest are left out and the card says how many; a print whose drawing stayed
  behind is not drawn on the other device (tested in `tests/aankleden.test.js` through a whole code).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Creativity: choosing and combining clothes, colouring your own top.
- **Secondary:** Fine motor control: dragging and placing pieces.
- **EF:** not trained (creative): free dressing up with nothing to hold in mind or hold back; adding a task would take the free play away.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Aankleden (Dress Up, id `aankleden`, in Creatief; Mark, 4 Dec 2026: "Die ene poppetjes die je hebt kan je
kleren voor maken ... broekjes, shirts, jurken of accessoires (stropdas, strikjes, haarclipjes, vleugels,
staarten, etc)" and "een optie om je eigen shirt of broek in te kleuren"): the child dresses Disco's three
friends, drawn from Disco's own parts (`dancerParts`, `BUILD` in `disco/art.js`; keep `dancerSvg`'s output the
same when you touch them). The catalog and its rules are pure in `catalog.js` (one piece per slot, a dress
instead of a top and trousers, `toggle`/`wear`/`cleanOutfit`); body-fitted pieces are cut by `fit.js` from
each friend's outline (`halfWidth`; a shirt from the arm line with the neckline under the face, sleeves from
the body edge, trousers on the legs); accessories are drawn in their own frame in `items-art.js` (drawn by
agy from our brief, checked by hand) and placed at `ANCHORS`. A new piece needs an entry in `ITEMS`, a drawing
(a case in `garmentLayers` or a fragment with its frame), `aankleden.item.<id>` and `aankleden.the.<id>` in
both languages, and must pass `tests/aankleden.test.js` (inside the window, glasses on the eyes, hats on the
head, no ids/url(#)/styles/text). For everyone: never "boys" or "girls", never "zijn" or "haar" for a friend
(tested). The own clothes (`mijnshirt`, `mijnbroek`, `mijnjurk`) are colouring pages coloured through
`colour-in.js`, the same part ids on the page and on every friend, saved with `saveArt`. Tap or drag a piece
on (taps on click; a drag starts after `DRAG_START` px, `touch-action` pan-x upright and pan-y sideways so the
catalog still scrolls, the click after a drag eaten), a tap again takes it off; every piece a button with its
name visible and `aria-pressed`, a live line for every change. `tests/aankleden.solvable.test.js`: every
piece on and off on every friend, over every other piece, and random children. Free: `FREE_ITEMS` (13
pieces) and the own clothes; locked pieces come after the free ones in their tab with a padlock (a tool on
the play screen, no fold). Saved: `outfits` (per friend), `lastFriend`, `howSeen`, `art` (the own clothes),
`prints`. "Uit mijn tekeningen" (Mark, 5 Dec 2026: "overbrengen, na opslaan in vrij tekenen"; its release flag
`RELEASE['aankleden-print']` in `web/js/release.js`, checked with `isOn`, on since his "live"), the last card
under Kleur zelf, puts a drawing from Tekenen's album on `mijnshirt` (below the neckline, `printBox`) or
`mijnjurk` (the skirt) as a print (`PRINT_ON`): `prints` keeps only the drawing's id; `print.js` draws the
drawn part (`contentBox`) scaled by `placement` (fill, at most `GROW` times "all fits") on a canvas clipped to
the garment path and hands art.js an `<image>` with a `data:` URL (never a clipPath or id); art.js redraws the
outline over it. Without a canvas (the tests) nothing is drawn. The friend in other games (Mark, 5 Dec 2026: "ook
leuk terug te zien in sommige games (maar nooit tamagotchi achtige dingen)"; its release flag
`RELEASE['aankleden-friend']` in `web/js/release.js`, on since his "live"; while off every friend is drawn as before and no cameo): `wardrobe.js` (read only: no writes,
no clock, no words or buttons, tested) gives Disco's three dancers and Beweegdisco's Blokje their saved outfit
(`dressedDancerSvg`: sleeves in `dn-arm-*`, trouser legs and shoes in `dn-leg-*`, the rest in `dn-body`; with
nothing on exactly `dancerSvg`) and the friend dressed last a cheering cameo on the end cards of Woordzoeker,
Zweedse puzzel and Legpuzzel (`cameoSvg`, aria-hidden, `.bz-cameo` in style.css, still with reduced motion; none
when nobody is dressed). Never a care mechanic: no needs, hunger, moods, reminders or streaks. Smoke part `friend`.
