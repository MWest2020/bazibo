# Design a Bazibo character

How to work out a character (or a whole cast) for Bazibo so that it looks like Bazibo every time: the style
lock, the prompt templates for the image model, the rules for a reference sheet, the expression set, the 48 px
test and the review. Written with the first proposal for an own cast, 28 Dec 2026.

Mark, 28 Dec 2026, on the picture books: "Love the art style this way. Doet me wel denken dat we onze eigen
characters moeten maken (Driehoekje, Bol en Vierkantje zijn een beetje oninspirationeel). Dit werk: daarvoor de
skills opslaan en een agent aanhouden."

**No new cast has been chosen.** Until Mark chooses one, Blokje, Bol and Punt stay everywhere. This page is how
to make and judge a proposal; it changes nothing in the app.

Round 1 (28 Dec) showed three directions. Mark, 29 Dec 2026, on them: "Ik denk een combo? Knipsels bij creatief.
Verder bosvrienden en prieel. En huisdieren vooral ook uitzoeken." Round 2 is that combo, written down in
[A combo: several groups, one world](#a-combo-several-groups-one-world); it is a proposal too.

## Two kinds of picture, never mixed up

| | Made by | Used for |
| --- | --- | --- |
| A **concept sheet** | the image model (agy, Google's image model, through Mark's Antigravity login) | deciding: what a character looks like, its faces, how it stands in a page. Kept outside the repo. |
| The **character in the app** | us, as SVG drawn in code | everything a child sees. A character moves, dresses, shows feelings and scales to 48 px; a painted picture can do none of that. |

A generated picture of a character never ships. The picture books keep their rule: no people, animals or
characters in a painted background, everyone is drawn in code over it
([the style bible](../reference/reis-boek-style.md)). A chosen sheet is the *model* the SVG is drawn from.

## Where the friends are today

A new cast has to work in every one of these, so a concept is judged against them:

| Place | What the friend must do there |
| --- | --- |
| Disco, Beweegdisco (`web/games/disco/art.js`, the source of the three friends) | arms and legs that show a move; drawn in parts (legs, arms, body, face) |
| Aankleden (`web/games/aankleden/`) | wear clothes, wings, tails, hats and glasses, cut from the friend's own outline (`fit.js`) |
| Gevoelens (`web/games/gevoelens/`) | six feelings a child of 3 can tell apart on the face alone |
| Kamertje verhuren, Tafelbord, Glijhockey | a pawn, a sign in a box, a face on a pusher: about 48 px, told apart by shape as well as colour |
| Speelplek, Planeten, Zo zit dat, Rusttafel, Moestuin, Tafels | a figure in a scene, to drag, to sit in a car, to point |
| Verhaalreis (`web/games/reis/`) | the hero of the trip and of the beanstalk book, on a painted page |
| Outside the app | the store screenshots and listing texts (`store/`), the flyer (`tools/flyer/`), the Instagram posts (`social/`), bazibo.nl's game pages (`tools/gen-site.mjs`), every language's name for a friend ([Deutsch](../reference/i18n-de.md)) |

A switch of cast is rolled out per game behind a [release flag](../reference/release-flags.md), never in one
go; the list above is its checklist.

## The style lock

The same lock as the picture books, so a character and a page are one drawing:

- **Outline:** Bazibo's ink `#28245c`, thick and rounded, one weight everywhere, the same weight as the things
  on the page it stands in (a thinner line looks pasted on). Never black or brown.
- **Fills:** flat, at most one flat shade shape per form. No gradient, soft shading, texture, gloss, 3D or
  sparkle.
- **Colour:** one main colour per character, from the five scraps (terracotta `#d9663f`, blue `#3f86d0`, pink
  `#c8508a`, teal `#2a8f88`, ochre `#b97f0a`) or the app's violet `#4f43c4`; cream `#fbf7f0` for a belly or a
  muzzle, never for the whole body (it disappears on the app's base colour). No two characters of a cast share
  a main colour. Colour is never the only difference: every character has its own silhouette.
- **Shape:** two to four big simple shapes, with arms and legs (a character without them cannot dance or
  dress). The silhouette alone, filled black, must say who it is.
- **Face:** two round ink dot eyes with one white glint, a small mouth, two pink cheek dots, on a part of the
  body light enough to show them. Brows only when a feeling needs them. Never teeth, claws, eyelashes or
  anything scary.
- **No built-in clothes, wings or tails** that Aankleden also hands out: a character wears what the child
  chooses.
- **Bridge to the shapes:** a character may keep a nod to the cube, the ball or the triangle (a round shell, a
  triangle beak, a folded square corner). That keeps the pawns and signs of the board games readable and makes a
  switch feel natural. A nod, not the whole idea: a shape with limbs is what we have.

## What a cast needs

- **Three or four characters**, each with a job a child feels in a game: one who **helps** (gives the hint,
  never hurries), one who **cheers** (when it works), one who is **clumsy and tries again** (so a mistake is
  normal). A fourth is small: someone to find and to count.
- **Not people.** Animals or made-up creatures: no skin colour, no boy or girl by looks, no clothes that say
  one culture. Glasses, a hearing aid or a wheelchair come from Aankleden, for any character.
- **Names:** one or two open syllables, said the same in Dutch, English, German, French and Spanish (and
  writable in Czech, Swedish and Turkish), no sound cluster a three-year-old cannot say. Not the name of an
  existing children's character, brand or toy, and no unfortunate meaning in any of the eight languages: search
  each name ("<name> kinderboek", "<name> character", the trademark registers) and ask a second model, before a
  name goes to Mark. A reviewer's memory is a first filter, not the check.
- **Names that survive five languages:** only the vowels a, i and o (the Dutch u and the French and English e
  are said differently in every language), only the consonants p, b, t, d, k, m, n, l, f and s (no r, h, j, g, v,
  w or z: rolled or not, silent in French and Spanish, or a sound a three-year-old cannot make yet). In a cast
  every name starts with a different letter, so a child who hears only the start knows who is meant. Every check
  is written down with the round, also the ones that found nothing: "no character found" is not "free to use", the
  trademark registers come before a release.
- **Our own.** Concepts, never copies: nothing that resembles an existing character, and no artist, studio,
  film, book or brand named in a prompt, ever. A reviewer is asked plainly what a character reminds them of;
  one clear "that is X" and the character is redrawn or dropped.

## A combo: several groups, one world

Round 2 (29 Dec 2026) put four groups in one cast: De Knipsels (paper scraps from the logo), de bosvrienden (forest
animals), het prieel (garden animals) and de huisdieren (pets). A combo gives **every section of the home screen a
host**, who greets, gives the hint and cheers there; the others may visit. A group hosts the sections that fit where
it lives, and one host may have two sections: **fewer characters beat one per section**. Round 2's first version had
eleven hosts, sixteen characters and three birds; both reviewers called it too many for a child of three to bond
with, and the names began to rhyme. Its third version, the proposal to Mark:

| Group | Lives | Hosts | Why |
| --- | --- | --- | --- |
| De Knipsels | on the drawing table | the square scrap: Tekenen; the triangle: Muziek | paper is what you draw on; strip legs dance in Disco |
| De bosvrienden | in the forest | the owl: Boekenplank and Taal; the otter: Wereld; the hare: Rekenen | reading aloud and letters, exploring, hopping along the number line |
| Het prieel | in the garden | the snail: Puzzels; the toad: Actie | the patient hint-giver, the one who jumps first |
| De huisdieren | at home | the dog: Dit ben ik; the cat: Bordspellen | feelings at home; the cat thinks before a move; the host heads are the pawns |

Vrij spelen and Mijn spelletjes have no host: they belong to the whole cast. Which character is the hero of a
picture book in Verhaalreis is decided per book, and the first doll of Aankleden needs a neck and a waist (both
reviewers: not a square scrap; the dog or the cat). Explored and set aside: a garden bird and a budgie (with the owl,
three birds), a worm, a guinea pig and a goldfish (no limbs or a bowl; noise at 48 px), a round scrap (its curl
read as a bomb's fuse).

A combo only works when a paper scrap and an otter can stand side by side in one picture. These rules make that so;
they **replace the face and the colour rule of the style lock for a combo**, the rest of the lock stays:

- **Cut from the same paper.** The six colours, cream only for a face patch or a muzzle, one navy outline
  of one weight. Every outline, of a scrap or of an animal, is made of short straight scissor cuts (slightly
  faceted, never smooth vector curves), and **every animal is built like a Knipsel**: two or three big flat polygons
  with hard straight corners (a head, a body, ears), the same thin strip limbs as the scraps. Round 2's first two
  versions drew ordinary storybook animals with a faceted edge; both reviewers read them as "a sticker pack sharing a
  palette" next to the scraps. Only the third, built from polygons, stood in one picture with them.
- **One fold each.** Every character has exactly one folded paper tip showing a lighter underside, always the same
  one (written in its detail list: the top right corner, the left ear tip), on the head so it still shows on a
  pawn and at 48 px (a fold on a tail or a foot was lost on every token), and never on or next to an eye (round
  2's toad had it on an eye bump: it read as a bruised or squinting eyelid). It joins in a feeling: up when happy,
  down when sorry. The face says the feeling alone too.
- **One build, one scale.** A big head and a small body, about two heads tall, short strip-like limbs of one
  thickness, the feet of a row on one line, and the paper scraps as big as the animals (crayon-sized scraps on a
  table next to child-sized animals split the world in two). The size chart is the line-up sheet; the proof is one
  page with every host on it.
- **No mascot look-alikes by colour.** The reviewers' first thought is the test: a violet owl in a learning app
  reads as a known app mascot, a blue cat as a famous picture-book cat, a round red bird with a crest as a famous
  game bird. Pick the colour and the shape away from it (round 2: an ochre barn owl, a violet cat, no red bird).
- **One face.** White oval eyes almost filled by a big navy pupil with one white glint, the same size on everyone, a
  small mouth, two pink cheek dots, on every character without exception (an owl's round eyes are the usual
  exception the model makes; hold it to the rule). Dot eyes straight on the body (the style lock) were lost on teal
  and violet in round 1; a white eye reads on every colour. An animal's face sits on one cream cut shape (muzzle or
  face patch); a cream belly is left out, so the animals stay as plain as the scraps. A small navy nose is the only
  extra.
- **Colours per group.** No two characters of one group share a main colour; across groups a colour comes back, and
  then the silhouette differs (an otter and a toad, a dog and a bird). Put the cast through `tools/colour-vision.mjs`:
  with the six colours, pink and teal lie only 5.8 apart for red-green colour blindness and terracotta and ochre
  14.4, so two characters in those colours are never told apart by colour alone (pawns, a sign in a box).
- **Nothing built in.** No clothes, scarf, bag, hat or shoes (round 1's forest friends wore them, which left
  Aankleden nothing to do), no whiskers, feather marks, spots, stripes or fur lines (noise at 48 px).
- **No limbs, no limb jobs.** A character without arms and legs (a snail, a worm, a goldfish, a confetti scrap) gets
  a job that needs none: the hint, the one to find, the calm one. It never appears in Disco, Beweegdisco or
  Aankleden, and the sheet does not give it an arm the scene then grows.
- **Pawns and tiles share one footprint.** Every host as the same round token: head only, the same face size and
  eye position in every token, long parts (ears, stalks, a shell) cut off by the edge, a tinted backing per host
  instead of cream (a cream snail vanishes on a cream token). Tested at 48 and at 32 px. A cast of whole scraps,
  round heads and tall ears cannot be pawns side by side.
- **Names as a set.** Beside the name rules above: two characters that share a colour also differ in the sound of
  their name (round 2 had Kado and Fabo both terracotta and both "a-o"), and a name is read in every language for
  what it means in the playground (a noodle dish, "fat", a tile brand: all found in round 2). A name that passed
  the web search can still be a children's series in another country (Mati: an Italian art series for children,
  found by the second reviewer): ask both reviewers, every round.
- **The 48 px version is the head.** For a scrap: the whole scrap without limbs. Long ears and eye stalks eat the
  height of a tile and shrink the face (the hare and the snail of round 2): the head grid draws the ears shorter, or
  the small version cuts them off at the tile edge. A crowd (the confetti) never goes on a tile.

A combo's prompts put one more paragraph, **ONE WORLD**, between the cast and the style line (round 2's is kept with
its pictures; `prompts/world-v3.txt` is the version that worked), and its style line says "Faces exactly as in ONE
WORLD above" instead of the dot eyes. Its sheets: the line-up of the whole cast first (all hosts, two rows, by
group), then a sheet per group that is new (made with the line-up as its first reference image), the pawn set (every
host as the same round token, 3 by 3 on cream, cut up for the 48 px test), one page with every host playing together
in one flat cut-paper place, and one scene per group in one of its sections. Ask for the place as "flat layered cut
paper, angular, no perspective lines, no gradients": a plain "garden" comes back as vector art with a drawn gazebo.

What round 2 learned about the image model:

- It gets a combo to one world, not to an own cast. Three versions scored 29, 30 and 30 of 50 (Opus) and 23, 30 and
  31 (agy): "one world" rose from 5 to 7, distinctiveness stayed at 4 to 5 ("standard cute low-poly animals"). What
  is left is a design decision for the SVG, not a prompt: one head polygon and one body polygon from a shared kit,
  a thin offset under-layer as the paper cue, a stronger own cut per animal. Stop prompting at that point.

- Once a detail is in a reference image (the budgie's feather marks, a glass fish bowl with highlights), "no feather
  marks" in the prompt does not remove it. Leave it to the SVG, or make the character again without the reference.
- A scene drifts further from the model than a sheet: smoother outlines, rounder bodies, fingers. Judge a
  character on its sheet and its head, and a scene only on scale and on being one world.
- Painted backgrounds drift toward texture (wood grain, a detailed gazebo) while the characters stay on model: ask
  for "flat" per thing in the place, or accept it, since the app's pages are painted separately anyway.
- The image model sometimes answers "no capacity" (HTTP 503): run the same prompt again a minute later.

## Prompt templates

Every prompt is: the task, then the cast, then the style line. Hex colours go in the prompt. Words between
`<>` are filled in. The prompts of a round are kept beside its pictures.

**The style line** (the last paragraph of every prompt, unchanged):

```text
STYLE (must match exactly; the background reference image is a page of the same picture book): a children's
picture-book illustration in a flat cut-paper vector style. Every character and object has one uniform, thick,
rounded dark navy outline (#28245c), the same heavy weight everywhere (as thick as the outline of the beanstalk
in the reference image); never a black or brown line. Flat clean fills with at most one flat shade shape per
form; no gradients, no soft shading, no texture, no 3D, no gloss, no sparkles. Faces: two big round dark navy
dot eyes with one small white highlight each, a small simple mouth, two soft pink cheek dots; nothing else.
Bodies are built from very few big simple shapes with short arms and legs, readable as a silhouette when tiny.
Friendly, calm, original characters that do not resemble any existing cartoon, film, game, toy or brand
character. No text, no letters, no numbers, no labels, no captions, no writing anywhere.
```

**The cast paragraph:** one sentence for the cast, then each character as `(A) NAME, a <what>: <the two or
three shapes it is built from> in <colour name> (<hex>), <one or two fixed details>; <two words of character>.`
Give each its height against the first ("half as tall as A"). Say what it must *not* have when the model keeps
adding it ("NO ears at all; it must not look like a bear").

**The sheet** (reference: one page of the picture books, for example `web/games/reis/boek/b-climb.webp`):

```text
Make a CHARACTER SHEET, landscape 4:3, on a plain flat cream background (#fbf7f0), nothing else in the
background. Top row: every character of the cast standing next to each other, full body, seen straight from the
front, neutral happy pose, all drawn at the right size relative to each other. Bottom row: the FIRST character
only, three head-and-shoulders close-ups next to each other showing three expressions from left to right:
(1) happy, cheering, mouth open; (2) thinking, eyes looking up, mouth a small line; (3) oops, a little sorry, a
small wobbly mouth and raised brows, never crying. The character must look identical in every drawing: same
colours, same proportions, same details.
```

**A scene** (references: first the chosen sheet, then the page's background):

```text
Make ONE PICTURE-BOOK PAGE, landscape 4:3, filling the picture edge to edge with no border. The FIRST reference
image is the character sheet of the cast: draw every character exactly as on that sheet (same shapes, colours,
proportions, details, and the same sizes relative to each other). The SECOND reference image is the background
of the page; keep it: <what is in it>. Add the cast into the scene, big enough to read clearly (each main
character about a quarter of the picture height): the FIRST character <does what, where>; the SECOND <...>; the
THIRD <...>. Everybody touches <the ground, the beanstalk, a leaf>: nobody floats. Add nothing else: no other
animals or characters.
```

**More of one character** (reference: the chosen sheet only): `Edit nothing of the reference image's
characters. Draw <NAME> from the reference image again, exactly the same character, <the new view or the new
faces>, on the same plain cream background.` One change per prompt; a prompt that asks for a new pose and a
new face and a new prop gets a new character.

Run a prompt from `/tmp` with agy's own permissions (never `--dangerously-skip-permissions`), and copy the
file it names:

```sh
cd /tmp && agy -p "Use your generate_image tool exactly once. Pass these files as reference images: <absolute
paths>. Use the following text verbatim as the image prompt, do not shorten or rewrite it. End your reply with
one line: IMAGE_PATH: <absolute path of the generated file>. Do nothing else.

IMAGE PROMPT:
<the prompt>"
```

## Rules for a reference sheet

1. **One sheet is the character.** The first sheet Mark chooses is frozen under a name with its date; every
   later picture has it as its first reference image. Never a chain (a picture made from a picture made from
   the sheet): the character drifts a little each step.
2. **Front view first**, the whole cast in one picture, so the sizes relative to each other are fixed (a size
   chart). Side, back and three-quarter views only for a chosen cast, each made from the frozen sheet.
3. **Plain cream background** (`#fbf7f0`), no ground, no shadow, no props that are not part of the character,
   no text: the sheet is cut up for the 48 px test and for the people who draw the SVG.
4. **A fixed detail list per character** next to the sheet (its shapes, colours with hex, the two or three
   details that never change: "the folded corner is the top right one"). A new picture is checked against that
   list, not against a feeling.
5. **Two or three candidates per prompt, the most consistent one kept**, and a person looks at every picture
   at full size. What the first round got wrong, so look for it: a size that changed between the sheet and the
   scene, a limb the character does not have, a detail that came or went (a mouth, a colour of the legs), an
   animal nobody asked for, soft shading, an outline thinner than the page's.
6. **Compare the same way every round:** the same background page, the same poses, the same three faces for
   every direction, so the directions differ only in the characters.
7. **Before a cast is approved**, not only its first character: every lead in the faces of Gevoelens, one dance
   pose and one full outfit from Aankleden. A sheet that shows one character's faces proves nothing about the
   others.

## The expression set

A sheet for choosing shows three: **happy** (cheering, mouth open), **thinking** (eyes up, mouth a small line)
and **oops** (a small wobbly mouth, raised brows; sorry, never crying). They are the three a game shows most:
right, a hint, a miss.

A chosen character gets the full set, one row per character, the same order, each made from the frozen sheet:

| Face | What changes | Used in |
| --- | --- | --- |
| neutral | a small smile | every game, the pawn |
| blij (happy) | mouth open, arms up | right answer, the end card |
| trots (proud) | eyes closed in arcs, chin up | stars, Gevoelens |
| verrast (surprised) | round mouth, eyes wide | Gevoelens, a find |
| denkt na (thinking) | eyes up, mouth a line | the hint |
| oeps (oops) | wobbly mouth, raised brows | a miss; always followed by trying again |
| verdrietig (sad) | mouth down, brows up, at most one tear | Gevoelens only |
| boos (angry) | brows down, mouth a tight line; no teeth, no red face | Gevoelens only |
| bang (afraid) | small, eyes wide, mouth a small wave | Gevoelens only |
| rustig (calm) | eyes closed, a soft smile | Rusttafel, the cool-down |

The six of Gevoelens (`FEELINGS` in `web/games/gevoelens/rules.js`) must be told apart by a child of three on
the face alone, and the pairs that lie close together (blij and trots, blij and verrast, bang and verrast, boos
and verdrietig) get a second look. A miss is never sad: "oeps" is light. A part of the body may join in (an
ear, a fold, a tuft that stands up when happy and droops when sad), as long as the face says it alone too.

## The 48 px test

Cut each character from the top row of the sheet, scale it to fit 48 by 48 px on the base colour, and look at
it at real size and enlarged four times without smoothing. It passes when, at real size: you can tell every
character of the cast from the others by its outline alone; the eyes and the mouth are still there (eyes on a
dark body are lost); no detail has turned into noise (whiskers, feather marks, a strap, spots: drop them from
the small version). The main colours of a cast are also put through `tools/colour-vision.mjs` (how far apart two
colours look with red-green colour blindness), and two characters that differ only in colour fail either way.

A character has a small version by design (the body and the face, no props) and a full one; both are in the
proposal. A group of tiny characters has one of them as its small version.

## Review, then Mark

Two reviewers who do not see each other's answer, a second model (agy) and an Opus reviewer, look at the
pictures themselves and score every direction from 1 to 10 on: appeal for children of 3 to 7, distinctiveness
(and what it reminds them of, and any trouble with a name), readability at 48 px, and fit with Bazibo (the house
style and the jobs in the table above). They get the brief and the pictures, not our favourite. Their scores,
their weaknesses and our recommendation go to Mark with one picture per direction; the choice is his, and the
default is that nothing changes.

After a choice: freeze the sheet, the full expression set, the SVG in parts as `disco/art.js` draws a dancer,
then one game at a time behind a flag, with the old friends still there when the flag is off.
