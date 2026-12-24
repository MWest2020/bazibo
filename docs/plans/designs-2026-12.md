# Designs, December 2026: four new things, shown before they are built

A design round, nothing built for players. Mark's mail of 21 Dec 2026 asked for four things, and his rule is to see
designs before anything big is built:

> "Weetjes zoals [een app met korte kaartjes] voor kids: we hebben nu dierenweetjes, maar ik dacht een korte uitleg hoe
> een huis gebouwd wordt, of hoe een lichaam werkt, ook goed. Airhockey, liefst 2 spelers; weet niet of schermen zoveel
> tegelijke bewegingen aankunnen. Een [projectietafel]-sectie. Willekeurige puzzels, ook voor de jongste, nu zijn ze
> alleen 8+. Magisch zand: gevraagd, maar waar is het?"

(The products Mark named as references are left out on purpose: concepts only, our own names and looks.)

What this round delivers: this page, 18 mockups drawn for it ([the sheet](../design/mockups-2026-12/contact-sheet.png),
one PNG each in [png/](../design/mockups-2026-12/png/), their HTML in `docs/design/mockups-2026-12/src/`), the card
texts of three example sets with their sources, and one technical try-out: the **Aanraaktest**, a page on the
acceptance site only that counts how many fingers a screen follows at once ([below](#the-aanraaktest-on-acceptance)).
The visual design is by the Fable model (the HTML shares `src/kit.css` and `src/kit.js`; `render.py` and `sheet.py`
make the PNGs and the sheet again); agy (Gemini) critiqued it ([below](#critique-by-agy)).

![The 18 mockups on one sheet](../design/mockups-2026-12/contact-sheet.png)

## Recommended order

1. **Willekeurig per age in the puzzle games** (part 4): small, the pattern exists (Kralenketting's
   `'kralen-willekeurig'`), it answers "ook voor de jongste" at once. Days, not weeks.
2. **Zo zit dat** (part 1): the Dierenweetjes machinery (cards, age bands, read-aloud, sources, tests) carries most of
   it; the work is the writing, the fact review and the drawings. One set at a time.
3. **Rusttafel with the Zandtafel first** (part 3): the magic sand was asked for and does not exist; it is the
   strongest of the four calm activities and the one with the most technical risk (a sand surface that feels real on a
   cheap tablet), so its speed test (a lab page like the Aanraaktest) runs alongside step 1; if a cheap tablet cannot
   keep up, the Rusttafel opens with Vijver and Lichtjes and the sand follows.
4. **Glijhockey** (part 2): only after Mark has run the Aanraaktest on his own phone and tablet, and decided the
   speed question ([questions](#gaps-and-questions)). It rubs most against the hard rules (speed, competition).
5. **New toddler puzzles** (Vormenstoof, Schaduw zoeken): after 1, as new games, each with its own completability test.

## 1. Zo zit dat: how things work, in short card sets

### The idea

Dierenweetjes ([its page](../games/weetjes.md)) shows one fact per card about an animal. **Zo zit dat** (English
"That's how", German "So geht das"; the name is a proposal) explains one process in a short set of cards, step by step:
how a house is built, how your body works, how grain becomes bread. Each set is a small book of 4 or 5 cards; the
picture grows from card to card (the house rises, the dough swells), so the child sees the steps add up.

- **Where:** a new tile on the Boekenplank, beside Dierenweetjes and Verhalen (id `uitleg`; the name stays free to
  change). Not inside Dierenweetjes: that is a daily stack with a clear end each day; a set here is a book you open
  when you like, read to its end card and close.
- **Menu** ([e1-shelf](../design/mockups-2026-12/png/e1-shelf.png)): "Hoe oud ben je?" with 3-5, 6-7 and 8-10 (kept,
  like every menu choice), then the sets as covers with how many cards. The first set of each theme is free; the rest
  is the full version (the fold and `offerUnlock`, as Dierenweetjes' week).
- **A card** ([e2](../design/mockups-2026-12/png/e2-house-35.png), [e3](../design/mockups-2026-12/png/e3-body-67.png),
  [e4](../design/mockups-2026-12/png/e4-bread-810.png)): a strip of small step pictures on top (where in the set you
  are, also as text for screen readers: "Stap 2 van 5"), the big picture, the step's name and its text. A tap on the
  picture does one small thing (the heart beats, the pile goes down a bit, the bubbles grow), and stands still with
  reduced motion. Turning: big arrows, a swipe, the arrow keys, exactly as Dierenweetjes.
- **Age bands** as Dierenweetjes: 3-5 one short line (a grown-up reads, or Voorlezen), 6-7 two or three sentences,
  8-10 those and a few more (35-60 words). The 3-5 set may have fewer cards.
- **End card** ([e5-end](../design/mockups-2026-12/png/e5-end.png)): "Klaar! Zo zit dat." and one thing to try with
  the body or the hands (feel your pulse, knead a ball of clay, build a tower), Nog eens bekijken and Terug. No "more",
  no counter, no streak.
- **Read aloud:** Voorlezen already reads Dierenweetjes' cards (`PLAY_LINES.weetjes` in `web/js/voorlezen.js`); the new
  tile gets its own line (`#uitleg-name`, `#uitleg-text`, `#uitleg-status`) and its sentences spoken in advance with
  Piper into `web/voorlezen/`, like the others. Nothing new in the rule.
- **Pictures:** drawn in code in the app's style (ink outline, flat fills, light card), the friends Blokje, Bol and Punt
  as onlookers where it helps. Bodies are a friendly outline with no gender (the hard rule for friend characters), no
  realistic insides: a soft heart, lungs as two little trees.
- **Saves:** only the age, as Dierenweetjes. Nothing about which cards were seen.

### Kind and true

The Dierenweetjes rules hold: written by us from the sources (never shortened from another text), every fact with its
source in the cards file, no number that hangs on a few percent, nothing about hurting, illness or dying, and an
independent fact review by agy before the set goes to acceptance. Food stays neutral as in Keukentje: never good, bad,
healthy or unhealthy; yeast is "piepkleine schimmeltjes", never "cells".

### Three example sets

Dutch as it would be on the card; the English is a gloss. **Opened** = the page was opened and the sentence found on
22 Dec 2026; **search** = found through a web search summary only, to be opened before the set is built.

#### Een huis bouwen (Building a house), 5 cards

| Step | 3-5 | 6-7 (8-10 adds) |
|---|---|---|
| 1 De tekening | Eerst tekenen we het huis. | Een huis begint op papier. Op de tekening staat waar de muren, de deuren en de ramen komen. |
| 2 De fundering | Dit huis staat op lange palen, diep in de grond. (On zandgrond: a picture without piles.) | Onder elk huis zit een fundering. In Nederland is de grond op veel plekken zacht, daarom staan daar veel huizen op lange palen. (8-10: De palen gaan zo diep dat ze op een stevige laag zand staan.) |
| 3 De stenen | Bakstenen zijn van klei. | Bakstenen worden gemaakt van klei, in Nederland van klei langs de grote rivieren. De klei wordt in een oven gebakken. (8-10: In die oven wordt het 1000 tot 1200 graden.) |
| 4 De muren en de vloer | Steen op steen: zo groeit de muur. | De metselaar legt de stenen met specie ertussen. De vloer is vaak van beton. (8-10: Beton wordt hard doordat het cement met het water een nieuwe stof maakt, niet doordat het opdroogt. Het wordt zelfs hard onder water.) |
| 5 Het dak en de warmte | Het dak houdt de regen tegen. | In het dak, de muren en de vloer zit isolatie. Die houdt de warmte binnen, zoals een warme jas. |

End card: "Bouw een toren van blokken. Wat zet je onderaan?"

| Fact | Source |
|---|---|
| every building has a foundation; on the soft Dutch ground often piles; the longer piles reach the stable sand layer | Gemeente Woerden, *Richtlijnen onderzoek funderingen onder gebouwen* (opened): "Elk gebouw, elke woning heeft een fundering. In Nederland met zijn slappe bodems is dat vaak een paalfundering", "de latere langere houten palen reikten tot in de stabiele zandlaag", https://www.woerden.nl/Documenten/Richtlijnen_onderzoek_funderingen_onder_gebouwen.pdf |
| bricks from young river clay from the floodplains, fired at 1000-1200 °C | KNB (the Dutch brick makers), *Van klei tot baksteen en meer* (opened): "relatief jonge rivierklei ... in de uiterwaarden van de grote rivieren", "bij baksteen 1000 tot 1200°C", https://www.knb-keramiek.nl/media/266012/van-klei-tot-baksteen-en-meer.pdf |
| cement hardens with water, also under water | Holcim België, *Praktische gids* (search): "Cement is een hydraulisch bindmiddel ... na contact met water zal uitharden zowel boven als onder water", https://www.holcim.be/sites/belgium/files/documents/guide_pratique-nl.pdf; a second, non-brand source still to find (Febelcem) |
| insulation keeps the warmth in; the roof, walls, floor and windows | Milieu Centraal, *Isoleren en besparen* (opened): "Met isolatie pak je je huis als het ware in, zodat warmte beter vastgehouden wordt", https://www.milieucentraal.nl/energie-besparen/isoleren-en-besparen/ |
| the drawing first; the bricklayer with mortar | everyday steps without a number; a source to add before building (a builder's or a school page) |

#### Je lijf (Your body), 4 cards

| Card | 3-5 | 6-7 (8-10 adds) |
|---|---|---|
| Je hart | Je hart klopt: boem-boem. Het is zo groot als je vuist. | Je hart is ongeveer zo groot als je vuist. Het is een pomp: bij elke klop stuurt het bloed door je hele lijf. (8-10: Het bloed brengt zuurstof naar elk stukje van je lichaam. Het hart van een grote mens klopt ongeveer honderdduizend keer per dag; dat van een kind nog vaker.) |
| Je longen | Adem in, adem uit. | Als je inademt, vullen je longen zich met lucht. Als je uitademt, gaat de lucht er weer uit. (8-10: Een spier onder je longen, je middenrif, gaat omlaag als je inademt; dan stroomt de lucht naar binnen. In je longen splitsen de buisjes zich als de takken van een boom. Aan het eind zitten piepkleine zakjes: daar gaat de zuurstof je bloed in.) |
| Je botten | Botten maken je stevig. | Je botten houden je overeind. Ze beschermen ook wat erbinnen zit: je schedel beschermt je hersenen. (8-10: Een baby heeft bijna 300 botjes. Als je groeit, groeien sommige aan elkaar vast. Een volwassene heeft er meestal 206.) |
| Je tanden | Met je voortanden bijt je, met je kiezen kauw je. | Eerst krijg je 20 melktanden. Rond je zesde gaan ze één voor één los, en er komen grote tanden voor in de plaats. (8-10: Een volwassene heeft er tot 32, met de verstandskiezen. Het glazuur aan de buitenkant is het hardste stukje van je hele lichaam.) |

End card: 3-7 "Leg je hand op je borst. Voel je je hart kloppen?"; 8-10 "Leg twee vingers op je pols, aan de kant van je duim. Voel je je hart?" (the mockup e5 still shows the wrist at every age)

| Fact | Source |
|---|---|
| the heart about the size of a fist; a pump; about a hundred thousand beats a day | National Geographic Kids, *The truth about your heart* (opened): "the human heart is about the size of a fist", "an average heart beats a hundred thousand times a day", https://kids.nationalgeographic.com/science/article/the-truth-about-your-heart |
| with each beat the heart sends blood with oxygen through the body | Nemours KidsHealth, *Heart and Circulatory System* (opened): "With each heartbeat, the heart sends blood throughout your body, carrying oxygen to every cell", https://www.nemours.org/kidshealth/parents/articles/circulatory-system.html |
| the diaphragm moves down when you breathe in; the tubes branch like a tree; tiny air sacs where oxygen goes into the blood | Nemours KidsHealth, *Lungs and Respiratory System* (opened): "When you breathe in (inhalation), the diaphragm moves down", "look like the branches of a tree", "tiny air sacs called alveoli ... where the exchange of oxygen and carbon dioxide actually happens", https://www.nemours.org/kidshealth/parents/articles/respiratory-system.html |
| bones hold you up and protect the organs; the skull's plates fuse | Nemours KidsHealth, *Bones, Muscles, and Joints* (opened): "Bones provide support for our bodies", "protect the organs in our bodies", https://www.nemours.org/kidshealth/parents/articles/bones-muscles-joints.html |
| 275 to 300 bones at birth, 206 in most adults, small bones join as a baby grows | Cleveland Clinic (opened): "275 to 300 bones, while most adults have 206", "their smaller bones join together", https://health.clevelandclinic.org/how-many-bones-does-a-baby-have |
| 20 baby teeth, 32 permanent; they start to fall out around 6; enamel the hardest tissue; incisors cut, molars chew | Nemours KidsHealth, *Mouth and Teeth* (opened): "20 deciduous", "32 permanent teeth", "around 6 years old", "the hardest tissue in the body", https://www.nemours.org/kidshealth/parents/articles/mouth-teeth.html |
| the pulse at the wrist | KidsHealth for kids (search); to open before building |

A second source for each body card is still to add (a Dutch one where possible: the Hartstichting, the Longfonds,
het Ivoren Kruis), as Dierenweetjes has two for most cards.

#### Van graan tot brood (From grain to bread), 5 cards

| Step | 3-5 | 6-7 (8-10 adds) |
|---|---|---|
| 1 Het graan | Op het land groeit graan. | Brood begint op het land, met graan. Een graankorrel is een zaadje. (8-10: Een korrel heeft drie delen: de kiem, de meelkern en de zemel, het stevige jasje eromheen.) |
| 2 Malen | De molen maakt er meel van. | De korrels worden fijngemalen tot meel. (8-10: Voor bloem blijft alleen de meelkern over. Volkorenmeel heeft alle drie de delen.) |
| 3 Het deeg | Meel, water, gist en zout: kneden maar! | In het deeg gaan meel, water, gist en zout. Door het kneden wordt het deeg soepel en rekbaar. |
| 4 Rijzen | Het deeg wordt dik. | De gist (piepkleine schimmeltjes) eet de suikers in het deeg en maakt gasbelletjes. De belletjes blijven in het rekbare deeg hangen, en het deeg wordt dik. Dat heet rijzen. |
| 5 De oven | In de oven wordt het brood. | In de hete oven rijst het brood nog één keer snel. Dan wordt de korst stevig. |

End card: "Kneed samen een bolletje deeg of klei. Rekt het?"

| Fact | Source |
|---|---|
| three edible parts: germ, endosperm (meelkern), bran; bloem is only the ground meelkern; volkoren keeps all three | Nederlands Bakkerij Centrum, *Whitepaper De voordelen van volkoren* (opened): "Een graankorrel bestaat uit drie eetbare delen: de kiem, de meelkern en de zemel", "Bloem bestaat uit alleen de gemalen meelkern", "Gemalen graan is alleen volkoren als het bestaat uit de meelkern, de kiem en de zemel", https://www.nbc.nl/media/sxqmbt3d/nbc_whitepaper_volkoren_defdef_0.pdf |
| yeast is a living fungus that eats sugar and makes gas; kneading builds a web that traps it; the dough expands; in the oven a quick last rise, then the crust firms | Washington State University, *Ask Dr. Universe* (opened): "eating sugar", "burp out gases—carbon dioxide and ethanol", "their web will trap the gas inside the dough", "oven spring", https://askdruniverse.wsu.edu/2026/04/30/bread-expand-oven/ |
| the same in Dutch for children | NEMO Science Museum's yeast-and-balloon sheet (search; the link has moved, to find again) |

### More sets later

Waar komt het water uit de kraan vandaan? (needs a water company's page: groundwater, dunes, rivers), Hoe komt de
stroom in het stopcontact?, Hoe wordt papier gemaakt?, Je oren en je ogen. Each the same way: sources first.

## 2. Glijhockey: air hockey for two on one screen

### The game

A table seen from above with a goal on each short side, a puck and one round pusher per player. Slide your pusher
(it follows your finger within your own half), hit the puck, get it in the other goal. Our own name (**Glijhockey**,
"Glide Hockey", German "Gleithockey"); no arcade look, no neon, no scoreboard in the middle.

- **Together** ([a2-two-tablet](../design/mockups-2026-12/png/a2-two-tablet.png)): two children face each other across a
  tablet lying flat (landscape: one at the left, one at the right) or a phone (portrait: top and bottom). Each half has
  its own colour **and** its own sign on the pusher (colour is never the only cue). A goal is a filled dot along that
  player's own edge, turned to face them. Play to 3, 5 or 7 (a menu choice, [a1-menu](../design/mockups-2026-12/png/a1-menu.png)).
- **Against the computer** ([a3-solo-phone](../design/mockups-2026-12/png/a3-solo-phone.png)): Bol keeps the top goal. It
  moves only towards where the puck is going, with a capped speed and a little delay, and never smashes; the threshold
  is set by test like the other gentle computers (proposal: a child that only holds the pusher in front of the goal and
  pushes now and then wins 3 in 4 at the gentlest level).
- **The end** ([a4-end](../design/mockups-2026-12/png/a4-end.png)): one card shown to both sides (half of it turned):
  "Mooi gespeeld, allebei!", the dots, Nog een keer. The one who scored more is named in the dots only; no crown, no
  loser screen. Stars: none (it is a game against someone, like Steen, papier, schaar).
- **Calm within a fast game:** the puck has a top speed and slows by friction; nothing speeds up as the game goes on
  (the rule for moving things); there is no clock and no time limit; a goal gives a soft sound and the puck comes back
  slowly to the one who let it in. A pause button in a neutral corner, and the game pauses by itself in the background.
- **Accessible:** pushers at least 64 px; keyboard (two key sets: W/S and the arrows, for two on a laptop) and a live
  line for goals; with reduced motion the puck still moves (the game is motion) but nothing else does.

### Can screens follow two players at once? What we know and measured

- **Pointer Events** are the one API needed: every finger is its own `pointerId`, `touch-action: none` on the table
  stops scrolling and zooming, and each pointer is given to the half it went down in (it keeps that pusher even when it
  slides over the line). Supported in Chromium since 2016 and in Safari since iOS 13 (Apple's Safari 13 release notes:
  "Pointer Events ... touch, and Apple Pencil events", https://developer.apple.com/documentation/safari-release-notes/safari-13-release-notes).
- **The apps' web views are those same engines:** the Android app runs in Android System WebView (Chromium, updated
  through Play), the iOS app in WKWebView (Safari's WebKit). What the device's own browser does on the Aanraaktest is
  what the app's web view will do. (A `'test'` flag can never be on in an app, so the try-out cannot run inside one;
  the browser is the stand-in.)
- **How many fingers:** iPads follow up to 11 touches at once, iPhones 5 (measured by developers since 2010, no Apple
  number published; https://www.iclarified.com/9378/ipad-supports-eleven-simultaneous-touches); Android declares 5 or
  more independent pointers with the feature `android.hardware.touchscreen.multitouch.jazzhand` (fewer only on very
  old or very cheap screens: `distinct` means up to 4). Two players need 2 (4 if both use two fingers).
- **What breaks it:** the system's own gestures. iPadOS uses four- and five-finger gestures (to switch apps), some
  Android phones a three-finger swipe for a screenshot; such a gesture ends our touches with `pointercancel`. With one
  finger per player we stay under every system gesture; the game treats a cancel as a calm pause, never a goal.
- **Measured here (22 Dec 2026):** the Aanraaktest in headless Chromium with real touch events (CDP
  `Input.dispatchTouchEvent`), phone 390x844 and tablet 1180x820: 2, 4 and 10 fingers all followed at once, both halves
  moved in the same frame, 31 moves per finger per second in the simulated drag, no errors, no cancels. This proves the
  code path, **not** real glass: the real numbers come from Mark's phone and tablet ([below](#the-aanraaktest-on-acceptance)).
- **Technique for the build:** one `<canvas>`, a fixed physics step (e.g. 120 per second) independent of the frame rate,
  `getCoalescedEvents()` for fast swipes, the pusher's speed taken from the finger's last few positions and capped,
  `setPointerCapture` on the table, the loop stopped on any card, the menu and in the background.

### The Aanraaktest on acceptance

A page on the acceptance site only, at `/lab/aanraken.html` on https://bazibo-accept.pages.dev (and on a PR preview).
Its source is `tools/lab/`; `tools/stage-accept.sh` copies it into the acceptance copy, and
`tools/check-no-test-build.mjs` fails any build that ships with a `lab/` folder (tested in `tests/test-build.test.js`).
So it is never in `web/`, never on bazibo.nl and never in an app: stricter than a `'test'` flag, and no game, tile or
string had to be added for it. It has its own CSP with `connect-src 'none'`: nothing is sent or kept.

On the page: the screen in two halves (left and right when the screen lies wide, top and bottom when upright), a
coloured numbered disc under each finger, and the numbers: fingers now, the most at once, whether both halves moved
together, moves per finger per second, and how many touches the system broke off. To try: open it on the phone and on
the tablet, put two fingers down (one per half) and slide them at the same time, then try four and ten.

### Not decided

Speed is the heart of air hockey and the one place this game touches the calm rule. The proposal keeps one fixed top
speed and offers "Rustig" (slow puck, wide goals) as the default with "Wat sneller" as an opt-in, like Kleurenkermis's
race. That is Mark's to decide ([questions](#gaps-and-questions)).

**Built on 22 Dec 2026** behind `'test'` after Mark's "Aanraaktest is geslaagd" (mail of 22 Dec 2026), with the default
of question 3 (Rustig the default, Wat sneller opt-in, in the full version): [Glijhockey](../games/glijhockey.md).

## 3. Rusttafel: calm play where every touch answers

### For whom and how

From Mark's wish for a calm, projection-table style section, and the day care for people with an intellectual
disability that asked for Voorlezen (Ipse de Bruggen, 15 Dec 2026): play without a goal, without words, where every
touch anywhere does something soft and visible. For children from 3, and for adults and children who play best with
cause and effect. **Rusttafel** ("Calm Table", German "Ruhetisch"; a proposal) is a small section of four activities
([r0-section](../design/mockups-2026-12/png/r0-section.png)), in the Creatief group or as its own row on the home
screen (Mark's choice).

The same rules for all four:

- **Every touch answers** at once, anywhere on the screen, with colour, a little motion and a soft sound. Nothing to
  find, nothing to do right or wrong, nothing to finish. No text needed to play; the names under the tiles are for the
  grown-up and the screen reader.
- **Many hands:** every activity follows all fingers at once (the Aanraaktest's numbers apply), so two or three people
  can play together on a tablet on the table, or on a digibord.
- **Soft:** slow fades (a second or more), no flash, no strobe (nothing faster than 3 changes a second), sounds from
  one calm scale so any order sounds fine, no sudden loud sound, sound follows the sound setting. With reduced motion
  the effects appear and fade without travelling.
- **Ends calmly:** no end, so Rustig stoppen's zandlopertje is the way to stop when a play time is set; and a "Weer
  rustig" button that slowly brings the scene back to its start.
- **For the carer** (behind `askParent`, not for the player): sound on or off and "Zachter licht" (darker colours for
  someone sensitive to light). Nothing is saved but those two.

### The four activities

- **Zandtafel** (Sand table, [r1-sand](../design/mockups-2026-12/png/r1-sand.png)): the magic sand Mark asked for. A
  screen of warm sand. A finger draws a furrow with a light and a dark edge; deeper furrows show a second colour of sand
  underneath; a tap pours a little heap that slides out flat; three big round tools at the side: harken (rake, several
  furrows at once), strooien (pour) and gladstrijken (a slow wave that smooths everything). A soft "shhh" while the
  sand moves. Technique: a height field on a coarse grid (about 160x100), drawn with light from one side into a canvas
  with a grain texture; a furrow lowers the field and raises its edges; the field relaxes slowly. Must run at 60 frames
  on a cheap tablet: to prove with a second Aanraaktest-like lab page before building.
- **Vijver** (Pond, [r2-pond](../design/mockups-2026-12/png/r2-pond.png)): a pond from above. A touch makes rings that
  spread and cross; lily pads rock; round fish drift slowly towards the nearest finger and turn away again. Each ring
  is a soft note, its pitch by where on the pond.
- **Lichtjes** (Little lights, [r3-lights](../design/mockups-2026-12/png/r3-lights.png)): a friendly evening sky. Hold
  a finger and small warm lights gather round it; lift it and they drift apart slowly, humming a chord. Two fingers
  share the lights.
- **Kleurenwind** (Colour wind, [r4-colourwind](../design/mockups-2026-12/png/r4-colourwind.png)): a swipe leaves a
  broad ribbon of colour that fades in a few seconds; where ribbons cross, the colours mix as paint does (Verf mengen's
  rule: subtractive, never an RGB average); each colour has its own soft sound and its own pattern (dots, stripes,
  waves) so colour is not the only cue.

### The Zandtest: falling sand speed

The speed test the order above asks for, built 22 Dec 2026 as a second lab page beside the Aanraaktest:
`/lab/zand.html` on https://bazibo-accept.pages.dev (and on a PR preview), source `tools/lab/zand.html`, `zand.js` and
`zand.css`, staged by `tools/stage-accept.sh` and stopped from any shipping build by `tools/check-no-test-build.mjs`
(the `lab/` folder), with its own CSP (`connect-src 'none'`): nothing sent or kept, no sound. It tries the harder of the
two sand models: **falling sand** (each grain its own cell that falls and slides), not yet the furrow-and-height-field of
r1, which does less work per frame.

- **On the page:** a tray of 160 x 240 cells (240 x 160 on a wide screen), 4 sand colours (four round buttons, each grain
  with a shade of its own), sand poured under every finger that is down (Pointer Events, any number of fingers),
  **Schudden** (a jolt: loose grains hop up and sideways for 18 frames, then slump flatter; a small wiggle of the tray,
  none with reduced motion) and **Leeg**. Its frames per second and its work per frame are on screen.
- **How it is drawn:** one cell is one pixel of the canvas; only the rows that changed are put with `putImageData`, and
  CSS scales the canvas up (`image-rendering: pixelated`), so the enlarging is the GPU's. A settled tray does no work.
- **Measured** (22 Dec 2026, `tools/lab-zand-fps.py`): headless Chromium with the CPU slowed 4x
  (`Emulation.setCPUThrottlingRate`; a fixed JS loop took 82 ms unthrottled and 340 ms throttled, so the slowing is
  real), touch emulated, phone 390x844 at dpr 3 and tablet 1180x820 at dpr 2. Pour: two fingers pouring and moving by
  real touch events for 4 s; shake: the lower half full, then Schudden by a tap, the second after it; avalanche: the
  upper 60% full (23,040 grains) all falling at once, its first 2 s (the worst case).

| Screen | Moment | fps | frame gap p95 / max | work per frame avg / p95 / max |
| --- | --- | --- | --- | --- |
| phone 390x844 | idle | 60 | 17 / 17 ms | 0.0 / 0.1 / 0.7 ms |
| phone 390x844 | pour | 60 | 17 / 17 ms | 0.9 / 1.8 / 3.5 ms |
| phone 390x844 | shake | 60 | 17 / 17 ms | 1.7 / 5.6 / 10.1 ms |
| phone 390x844 | avalanche | 60 | 17 / 17 ms | 1.0 / 1.8 / 4.9 ms |
| tablet 1180x820 | idle | 60 | 17 / 17 ms | 0.0 / 0.2 / 0.9 ms |
| tablet 1180x820 | pour | 60 | 17 / 17 ms | 0.9 / 1.7 / 5.4 ms |
| tablet 1180x820 | shake | 60 | 17 / 17 ms | 2.1 / 8.0 / 9.9 ms |
| tablet 1180x820 | avalanche | 60 | 17 / 17 ms | 0.7 / 2.6 / 4.0 ms |

- **Reading:** 60 frames a second held in every moment at 4x slower, no frame gap over 17 ms; the heaviest frame (the
  jolt of Schudden) used about 10 of the 16.7 ms a frame has, everything else 5 ms or less. So the sand model itself is
  not the risk. What this does **not** prove: a real cheap tablet's GPU and screen (headless Chromium composites in
  software, at the display's 60 Hz; the CSS upscale and a 120 Hz screen are untested), thermal slowing over minutes, and
  sound (none yet). The real test is Mark's own phone and tablet on `/lab/zand.html`: the numbers are on the page.
- **For the build:** the jolt is the peak; spreading it over more frames (or a smaller share of grains per frame) keeps
  it well under budget. The look of r1 (lit furrows, a grain texture) costs drawing, not simulation: measure again when
  it is drawn.

### Mark's ideas after the Zandtest (22 Dec 2026): a top-down tray and a castle with water

Mark, mail of 22 Dec 2026, 13:13, after trying the Zandtest on acceptance: "Zandtafel ook een top down variant? En
kasteel met water of zo. Vind het wel leuk, maar kijk wat er verder te doen is." Design notes only, nothing built now;
the Zandtafel still waits its turn in the order above.

- **Top-down tray.** The Zandtest looks at the sand from the side (grains fall). The top-down variant looks into the
  tray from above, which is r1's model: a **height field** on a coarse grid (about 160x100), not falling grains. A
  finger digs a **furrow**: the field is lowered under the finger and the sand it moves is heaped on the furrow's
  edges; light from one side gives each furrow a light and a dark edge, so depth shows without a 3D view. Deeper
  furrows show a second colour of sand underneath. The field relaxes slowly (steep slopes slide flatter), so nothing
  stays sharp for ever. Cheaper per frame than the falling sand that already held 60 fps at 4x slower; the cost is in
  the drawing (lighting and grain), to measure on its own lab page when it is drawn.
- **A sand castle with water.** In the same tray: press a mould (a tower, a wall, a round heap) to raise a block of the
  field; dig a ring round it and pour water from a little bucket. The water is a second, thin layer that runs downhill
  over the height field and fills the low places, so a dug **moat** fills and a furrow becomes a stream; water darkens
  the sand it touches and wet sand holds a steeper slope (a castle stands better when wet). No winning, no timer; a
  slow wave (gladstrijken) or a tide washes everything flat again.
- **Open:** whether the side view (Zandtest) and the top-down tray are two modes of one Zandtafel or the top-down one
  replaces it (default: two modes, side view "Strooien", top-down "Graven en bouwen"); the water layer's cost on a
  cheap tablet (measure with the lab page first, as the Zandtest did).

### The Rusttafel, built 23 Dec 2026

Built behind `'test'` with the defaults of #513 (the plan's order; one tile inside Creatief; the lit, grainy sand):
[Rusttafel](../games/rusttafel.md). Five activities in the plan's order of value: the Zandtafel's **Strooien** (the
Zandtest's falling sand with eight colours, a pattern each, the toverlepel mixing as Verf mengen, three bottles,
Schudden) and Mark's top-down **Graven en bouwen** (furrows with lit banks, the rake, a wet-sand castle, water that runs
into the moat) as two modes of one Zandtafel (the default of the open question above), then the **Vijver**, **Lichtjes**
and **Kleurenwind**. Free: Strooien with four colours and the Vijver. Speed: see [the table](#rusttafel-speed).

#### Rusttafel speed

Measured 24 Dec 2026 with `tools/rusttafel-fps.py` (the app itself on `?test`, the full version; headless Chromium,
CPU slowed 4x with `Emulation.setCPUThrottlingRate`: a fixed JS loop took 76-85 ms unthrottled and 323-341 ms at 4x, the
same as the Zandtest's 82 / 340 ms; touch emulated, phone 390x844 at dpr 3, tablet 1180x820 at dpr 2; fingers or sand
moving in every moment, as a still scene sleeps). Goal: 55 or more in every activity.

| Screen | Activity | Moment | fps | frame gap p95 / max | work per frame avg / p95 / max |
| --- | --- | --- | --- | --- | --- |
| phone 390x844 | strooien | pour | 60 | 17 / 17 ms | 1.7 / 2.7 / 9.2 ms |
| phone 390x844 | strooien | lepel | 60 | 17 / 17 ms | 1.1 / 1.7 / 2.3 ms |
| phone 390x844 | strooien | shake | 60 | 17 / 17 ms | 2.2 / 3.1 / 6.9 ms |
| phone 390x844 | strooien | avalanche | 60 | 17 / 17 ms | 2.5 / 4.3 / 6.6 ms |
| phone 390x844 | strooien | fles | 60 | 17 / 17 ms | 1.8 / 2.3 / 3.3 ms |
| phone 390x844 | graven | dig | 60 | 17 / 17 ms | 0.8 / 1.4 / 1.5 ms |
| phone 390x844 | graven | water | 60 | 17 / 17 ms | 2.2 / 3.1 / 4.5 ms |
| phone 390x844 | graven | rustig | 59 | 17 / 33 ms | 5.1 / 13.6 / 23.7 ms |
| phone 390x844 | vijver | rings | 60 | 17 / 33 ms | 0.7 / 1.2 / 1.5 ms |
| phone 390x844 | lichtjes | gather | 60 | 17 / 17 ms | 0.8 / 1.3 / 1.7 ms |
| phone 390x844 | lichtjes | apart | 60 | 17 / 17 ms | 0.8 / 1.2 / 1.4 ms |
| phone 390x844 | kleurenwind | ribbons | 60 | 17 / 17 ms | 0.3 / 0.8 / 1.2 ms |
| tablet 1180x820 | strooien | pour | 60 | 17 / 17 ms | 1.5 / 2.3 / 2.7 ms |
| tablet 1180x820 | strooien | lepel | 60 | 17 / 17 ms | 1.0 / 1.5 / 1.6 ms |
| tablet 1180x820 | strooien | shake | 60 | 17 / 17 ms | 1.9 / 3.2 / 7.3 ms |
| tablet 1180x820 | strooien | avalanche | 60 | 17 / 17 ms | 2.3 / 2.8 / 8.8 ms |
| tablet 1180x820 | strooien | fles | 60 | 17 / 17 ms | 1.9 / 2.6 / 3.0 ms |
| tablet 1180x820 | graven | dig | 60 | 17 / 17 ms | 1.1 / 1.8 / 2.3 ms |
| tablet 1180x820 | graven | water | 60 | 17 / 17 ms | 2.0 / 3.0 / 4.4 ms |
| tablet 1180x820 | graven | rustig | 60 | 17 / 17 ms | 4.2 / 5.4 / 14.8 ms |
| tablet 1180x820 | vijver | rings | 59 | 17 / 33 ms | 0.7 / 1.4 / 3.4 ms |
| tablet 1180x820 | lichtjes | gather | 60 | 17 / 17 ms | 0.7 / 1.4 / 2.4 ms |
| tablet 1180x820 | lichtjes | apart | 60 | 17 / 17 ms | 0.7 / 1.2 / 1.5 ms |
| tablet 1180x820 | kleurenwind | ribbons | 57 | 33 / 33 ms | 0.3 / 1.0 / 1.8 ms |

- **Reading:** every activity holds 57-60 frames a second at 4x slower. The sand's model and drawing cost 1-5 ms a frame
  (the side view draws only the rows that changed, from a table worked out once per tray; the tray from above only
  where something moves); Weer rustig's wave over the whole tray is the heaviest (up to about 24 ms for single frames,
  still 59-60). The scenes cost under 2 ms of script: their limit is drawing pixels, so the Vijver and Lichtjes draw at
  most one canvas pixel per CSS pixel and at most 440,000 of them, Kleurenwind 280,000 (soft shapes, smoothed up by the
  GPU), lily pads and fish are drawn once into little canvases and stamped, a touch makes two rings (one shadow), at
  most 10 at once. Before that, device pixels gave 6-36 frames a second for the pond and the lights.
- **Not proven:** a real cheap tablet's GPU and screen (headless composites in software, at 60 Hz), warming up over
  minutes, and sound. The numbers were noisy while the machine was busy (load 15-30 on 4 cores during the first runs:
  20-50 fps); these are from a quiet machine (load about 3).
- **Version 2 (24 Dec 2026, #557):** the flat tray at 2-3 pixels a cell drawn tile by tile where its look changed,
  the castle as a picture, Weer rustig as a wave, the pond on one canvas, leaves and petals from cached sprites. The
  machine was busy all afternoon (load 6-11 on 4 cores; the fixed loop 110-260 ms unslowed instead of 76-85), so
  `tools/rusttafel-fps.py --target 340` slows the CPU only until that loop takes the reference's 340 ms. Phone 390x844:
  57-60 everywhere (strooien 60, graven dig and water 60, Weer rustig 55, vijver 58, lichtjes 60, kleurenwind ribbons
  60, leaves 52-58, drift 58-60). Tablet 1180x820: the sand 55-60; the canvas scenes 33-43, the same as `main` in the
  same minutes (vijver 36 / 37, lichtjes 37 / 39, ribbons 52 / 34 between runs): on a busy machine the software
  compositor is the limit there, not the script (under 2 ms a frame). To measure again on a quiet machine.

### Magic sand: where is it?

Nothing in the code, the docs, the issues or the git history of `MWest2020/bazibo` (searched 22 Dec 2026 for
"zand", "sand", "magisch", "kinetic"): the request was never picked up. The only sand in the app is Rustig stoppen's
hourglass. The Zandtafel above is its design; another agent is checking Mark's mail for where the request was made.

## 4. Puzzles for the youngest

### Where the youngest stand now

From each game's `meta.js` and page (22 Dec 2026). "Willekeurig" is a random puzzle made on the device each time.

| Game | Youngest level now | Random for the youngest? |
|---|---|---|
| Kralenketting | 3-5 | yes, Willekeurig · 3-5, free (`'kralen-willekeurig'`) |
| Treintje, Schuifpuzzel, Groeitegels, Mollentuin | 3-5 | yes: these are only random, per age, 3-5 free |
| Picturedoku | 4x4 (3-6; from 4 with `'picturedoku-4plus'`) | one Willekeurig card per size, open only in the full version or once the free 4x4s have stars |
| Woordzoeker, Zweedse puzzel | 4-5 | one Willekeurig card for the last age played, full version |
| Verstoppertje | tier 1 (3-5) | one card for the last tier, full version |
| Legpuzzel | 9 pieces (3+) | no: eight fixed scenes |
| Limonade | 3-5, 12 levels | no: fixed levels |
| Paartjes | 2x3 (3+) | shuffled every game already |
| Dogudoku | 5x5 (from 5, since 16 Dec 2026) | per size, as Picturedoku |

So the youngest do have random puzzles in four games, but in the classic puzzles the Willekeurig card is one card,
often locked, and sits with the older levels: that is likely the "alleen 8+" Mark saw.

### The designs

- **Willekeurig per age everywhere** ([p1-random-row](../design/mockups-2026-12/png/p1-random-row.png)): Kralenketting's
  row (Willekeurig · 3-5, · 6-7, · 8-10, each at the end of its age's rounds) in Picturedoku, Woordzoeker, Zweedse
  puzzel, Verstoppertje, Egeltje, and new in Legpuzzel (a random scene, a random size within the age) and Limonade
  (`levelFor` with a new seed within the age's tier, kept only when the solver says so). The youngest's card is free
  where its levels are free. One flag per game (`<game>-willekeurig`), each with its completability test over seeds.
- **Picturedoku 3x3 for 3-5** ([p2-doku3](../design/mockups-2026-12/png/p2-doku3.png)): three fruits, each once in every
  row and column, two or three squares open, three big fruit buttons. This goes against `'picturedoku-4plus'` (the
  game from 4): Mark's choice.
- **Vormenstoof** (Shape sorter, [p3-sorter](../design/mockups-2026-12/png/p3-sorter.png)), a new game for 3-5: a lid
  with 3 holes (later 4-6), chunky shapes in different colours to drag into their hole; the hole glows when the shape
  is over it; a wrong hole just does not take it. Random each round: which shapes, where the holes are, turned shapes
  for 4-5 (turn by tap). Never losable.
- **Schaduw zoeken** (Shadow match, [p4-shadow](../design/mockups-2026-12/png/p4-shadow.png)), a new game for 3-5:
  three silhouettes and three drawn animals or things to drag onto them, random from the app's own drawings
  (Dierenweetjes, Letters, Kwartet), never two of the same outline in a round.
- **Not proposed:** Legpuzzel with 4 pieces. Mark dropped the 4, 6, 12 and 20 piece sizes on 17 Nov 2026 ("nothing for
  two-year-olds"); 9 pieces stays the smallest.

## Critique by agy

agy (Gemini, headless, read-only, 22 Dec 2026) read this page and looked at the sheet and the single mockups, as a
children's UX designer, an accessibility reviewer and a fact checker. What changed:

- **Mockups, changed:** the body set's step icons were heart, lungs, a stomach and a bone (no teeth): now heart, lungs,
  bone, tooth (e3). Rusttafel's sound and light switches sat open on the child's screen: now one "Voor begeleiders"
  button with a padlock, behind `askParent` (r0). Glijhockey's 3, 5 and 7 dots got their numeral (7 dots is too many to
  see at a glance; a1). Picturedoku 3x3 says "In elke rij en elke kolom" and "het gekozen vakje" (p2). The dough is
  "soepel en rekbaar", not "taai" (taai also means tough or stale) (e4). The house card for 3-5 says "Dit huis staat op
  lange palen": piles are Dutch, not every house's (e2).
- **Facts, changed:** the hundred thousand beats a day are a grown-up's (a child's heart beats faster); the diaphragm
  moved to 8-10; "bijna 300" baby bones instead of a false-precise range; "tot 32" teeth (wisdom teeth vary); baby
  teeth loosen "one by one"; the floor is "often" concrete; the bricks' clay "in the Netherlands" from the rivers; the
  yeast eats "the sugars in the dough"; the end card's pulse only for 8-10 (thumb side of the wrist), a hand on the
  chest for 3-7.
- **For the build, not drawn here:** tap-to-place as well as drag in Vormenstoof and Schaduw zoeken (3-year-olds and
  children with motor difficulties), and Schaduw zoeken says "Sleep elk plaatje" when not all are animals; the
  Willekeurig cards at the end of each age's levels, not above them (p1 shows them above); Kleurenwind's pattern per
  colour (r4 shows colour only); "Weer rustig" and a held (not tapped) back button on the Rusttafel screens, so a
  whole-hand player does not leave by accident; a cap on ripples, lights and voices at once and a soft audio limiter
  when many hands play; Glijhockey's end card with Nog een keer for both and leaving by the pause card only; the
  Aanraaktest also tried with a palm resting and a drag along the edge (system edge swipes); continuous collision for
  a fast puck.
- **Kept, with reason:** "piepkleine schimmeltjes" stays: it is the rule Keukentje already follows (yeast is never
  "cells"); agy found it could sound like mould on old food, a question for Mark if he agrees. The Zandtafel's lit,
  grainy sand is softer than the flat ink style on purpose (it must feel like sand); agy found it clashes, so it is
  question 6. agy's tweak to the order (the Zandtafel's speed test alongside step 1) is taken into
  [the order](#recommended-order), step 3.

## Gaps and questions

Gaps:

1. Not measured on real glass: the multi-touch numbers come from headless Chromium and public sources; Mark's phone and
   tablet on the Aanraaktest are the real test (`/lab/aanraken.html` on acceptance).
2. Sources: the cement fact rests on a brand's guide (Holcim), the pulse and the Dutch yeast sheet on a search only;
   the drawing and the bricklayer have none yet; the body cards have one source each where Dierenweetjes has two. All
   to fix before a set is built, then agy's fact review. Done for the three sets on 22 Dec 2026, built behind `'test'`:
   [the fact pass](../games/uitleg.md#the-fact-pass-22-dec-2026) and [agy's review](../games/uitleg.md#the-independent-fact-review-agy-22-dec-2026).
3. Ipse's own feedback on calm play was not in reach; the Rusttafel follows the Voorlezen request and general
   principles (cause and effect, no text, no failure). A carer's look at the mockups would help.
4. The Zandtafel's speed on a cheap tablet: the Zandtest ([above](#the-zandtest-falling-sand-speed)) holds 60 fps at 4x
   CPU slowing in headless Chromium; still to try on Mark's own phone and tablet (`/lab/zand.html` on acceptance).
5. Names are proposals and not checked against trademarks: Zo zit dat, Glijhockey, Rusttafel, Zandtafel, Vormenstoof.

Questions for Mark:

1. Which first? Default: the order above (Willekeurig per age, then Zo zit dat with Een huis bouwen).
2. Zo zit dat as its own tile on the Boekenplank, with these names? Default: yes.
3. Glijhockey: "Rustig" as the default with an opt-in "Wat sneller", like Kleurenkermis's race? Default: yes, and only
   built after you ran the Aanraaktest on your phone and tablet.
4. Rusttafel as a row of its own on the home screen, or inside Creatief? Default: inside Creatief, one tile that opens
   the four.
5. Picturedoku 3x3 for 3-5, against 'picturedoku-4plus'? Default: no; Vormenstoof and Schaduw zoeken for 3-5 instead.
6. The Zandtafel's lit, grainy sand (r1) rather than the flat drawn style? Default: yes, the sand must feel like sand.
7. "Piepkleine schimmeltjes" for yeast in Zo zit dat too, as in Keukentje? Default: yes, one word for it in the app.
