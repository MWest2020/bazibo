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
- **Uit mijn tekeningen** (hidden from players until Mark says "live": `RELEASE['aankleden-print'] = false` in
  `web/js/release.js`; no card and no print drawn while off; the smoke parts turn it on for their page; Mark, 5 Dec 2026, after the first version: "tof zou het zijn als we het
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
- **The friend in other games** (hidden from players until Mark says "live": `RELEASE['aankleden-friend'] = false`
  in `web/js/release.js`; while off Disco, Beweegdisco and the end cards are as before; smoke `friend` turns it on
  for its pages after `friend_hidden`; Mark, 5 Dec 2026: "Het figuurtje dat we aankleden ook leuk terug te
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
- **Voortgang overzetten:** the outfits, own colours and prints travel as they are (small options and
  colouring pages, `sanitizePayload`), Mijn tuintje's garden too; the drawings themselves travel
  with Tekenen, up to `DRAWINGS_BUDGET` characters per code, newest first. When the drawings do not
  all fit the codes the oldest are left out and the card says how many; a print whose drawing stayed
  behind is not drawn on the other device (tested in `tests/aankleden.test.js` through a whole code).
