# Make a picture book (Verhaalreis)

How a new picture book for Verhaalreis is made, from the tale to the acceptance site, and how the pictures of an
existing book are changed. Written after Mark's review of 28 Dec 2026 (19:24), whose points are the checklist below: a
jar nobody understands, a cow smaller than Punt, arms and heads that float, a hen bigger than a castle, a kid behind a
door that is shut, a cupboard bigger inside than outside, a story that jumps. What a book is and how the code reads it:
[Verhaalreis](../games/reis.md#the-picture-books-flag-reis-boek-28-dec-2026); the look in full:
[the style bible](../reference/reis-boek-style.md).

A book is four things: **the story** (words in `web/games/reis/strings-boek.js`), **the pages** (data in
`web/games/reis/boek.js`), **the painted backgrounds** (`web/games/reis/boek/<img>.webp`, made with agy) and **the
drawings over them** (`web/games/reis/boek-art.js`). Nobody and nothing a question is about is ever painted: it is
drawn in code, so the answer changes with every reading and is always really in the picture.

## 1. The story

1. **Pick a tale in the public domain** (a folk tale, Grimm, Jacobs, Aesop) and **retell it in our own words**: no
   sentence taken from a book or a film, no character design from one (concepts, not copies). Say where the tale comes
   from in a comment above the book in `boek.js`.
2. **Ten to twelve pages.** Write the whole tale first as one paragraph, then cut it into pages. Each page is one
   moment in one place: one to three short sentences, at most about 140 characters in Dutch (German and French run
   longer; the smoke test checks 320x568).
3. **Bridge every page to the next** (Mark: "think about bridging words and sentences"). Read two pages after each
   other without the pictures: does the second follow from the first? A page begins with a word that ties it to the
   one before (*daarom*, *maar*, *thuis*, *de volgende morgen*, *dan*, *boven*, *binnen*) and names where we are when
   the place changes ("Punt loopt achter de kip aan naar binnen"). If something has to happen between two pictures (a
   mother who is not glad before she throws the beans out, a hen that asks to come along before the giant calls after
   her), that is a page of its own, not half a sentence.
4. **A place that changes is told, not painted twice.** A house that is blown away, a field that is mown: show the
   moment before (the wolf at the straw house) and tell the result on the next page, at the next place ("Pffff, daar
   vliegt het stro. Het biggetje holt naar het huisje van takken"), with what is left of it drawn in code (wisps of
   straw in the wind). What grows or appears on a place that stays (the wheat on the field, the pot on the fire) is
   drawn in code over one painted picture.
5. **A happy end, always, and nothing that frightens.** The wolf swallows the kids whole ("Hap, slok!") and they jump
   out "heel en vrolijk"; the wolf falls in the well and runs off dripping, nobody is hurt, nobody dies. The giant
   wants to play tag. No stealing that the story rewards: the hen asks to come along and the giant visits her.
6. **The same words for every age**; only the question differs. No "hij", "zij", "zijn" or "haar" for a friend (Punt)
   and, as the tests ask it of every `reis.*` line, for nobody in Dutch and English: repeat the name. Never a word
   that hurries (*snel*, *vlug*, *quick*). Never the name of a skill. Mind *zijn*: `tests/reis.test.js` takes it for a
   possessive unless *dat*, *er*, *ze*, *het* or a number follows ("De takken die over zijn, liggen" fails: write
   "die overblijven").
7. **The end card** has one closing sentence (`reis.boek.<book>.end`) that says how everyone is.

## 2. A question per page

One question about the picture of that page, per age band (`t1` 3-5, `t2` 6-7, `t3` 8-10). The kinds (`boek.js`):

| Kind | What the child does | Fits a page where | Ages |
| --- | --- | --- | --- |
| `tel` | counts things in the picture | there are several of something the story names | t1 (to 7), t2 (to 12) |
| `som` | two kinds together | two kinds stand in one place (kids and hens) | t2 |
| `rest` | some of a known number are in the picture: how many are not | the story has said how many there are (seven kids, six in the belly) | t2 |
| `rijen` | things in rows | things that lie or grow in rows (beans on a table, lettuce in a bed, apples) | t3 |
| `keer` | each of the ones in the picture gets or gives {c} of something | a kind act at the end (kisses, apples for all seven) | t3 |
| `klok` | reads the room's clock | the story says a moment (mother leaves, the giant sleeps); the picture has a clock | t1 hours (faces), t2 half hours, t3 five minutes |
| `zoek` | taps who hides | somebody hides or looks for somebody; the picture has three or four real hiding places | all |
| `hoogst` | taps the highest | things of clearly different height | t1 |
| `letter` / `spel` | first letter / builds the word from tiles | the page has one thing whose word is short and plain a-z in Dutch and English | t1 letter, t2 4 letters, t3 5 to 7 |
| `geld` | adds 1 and 2 euro coins | the story is about money (never in a tale without it: no euros for the goats) | t2, t3 |
| `meten` | reads a ruler | something is climbed or grows: Punt on the stalk, the wolf on a ladder (`climb: 'ladder'`, a rung at every mark), wheat (`climb: 'graan'`); `meten(step, min, max, box, 'cm')` for centimetres | all |

Rules that came out of the reviews:

- **The question belongs to the story's sentence on that page.** "De kip verstopt zich. Waar zit de kip?", not a loose
  "Zoek de kip!". Money is named for what it is: "Punt krijgt deze munten voor het gouden ei. Hoeveel euro is dat?"
- **A word to make always has its subject** (Mark: "Spell the word in the picture left" or "the building in the
  cloud"): first a question about the picture or the story, then the task, and never the word itself: "Wat gooit
  moeder uit het raam? Maak het woord." The picture beside the tiles shows the thing. A spelling page has an `alt`
  question (a count) for the languages without words.
- **Plan the kinds as a table before writing a page**: pages down, the three ages across (as the tables of the second
  shelf in [Verhaalreis](../games/reis.md#the-second-shelf-flag-reis-boek-2-29-dec-2026)). "No kind twice in a row" is
  per age, and one page's choice moves its neighbours': a book of mostly counting pages for 3-5 needs a clock, a seek,
  a highest or a ruler page between every two of them, so decide where those fall first (the clock where the story
  says a moment, the seek where somebody hides) and fill the counts in around them.
- **Vary**: no kind twice in a row, at most two spelling pages and two clocks in a book, every age at least four
  different kinds. A 3-to-5-year-old must be able to relate to what is asked: things, animals, a clock face, never an
  empty jar that stands for "no money".
- Counted things need room: a box on a real surface of the picture, at least 40 units per thing at the most there can
  be (`thingSize`), at most the size the same thing has elsewhere (`SIZE_CAP`). The layout makes as many columns as
  `sqrt(n * width / height)`: a low box (a windowsill, a table top: 50 to 60 high) keeps everything in one row, a
  higher one makes a second row that is half as big. Try the most and the fewest there can be before measuring further.
- A unit must be believable beside the picture: metres for a beanstalk or a tall chimney, centimetres for wheat.
- Two clock pages in one room only go on in time (`makeBook` swaps them if need be); the pages of that room that do not
  ask the clock show it ten minutes before the first, halfway between the two, ten minutes after the last.

## 3. The pictures

### The style lock

Every background is **Bazibo's house style**: cut-paper flat shapes; the ground, sky, hills, floors and walls plain
colour fields without an outline; only things have the ink outline `#28245c`, thick, rounded, one weight; flat fills;
few, big shapes; a child's eye level, rooms as a doll's house; **no text, numbers, people or animals**. The two style
lines (`style-bazibo` for a new picture, `style-edit` for an edit) are in `tools/reis-boek-prompts.txt`; end every
prompt with one of them, word for word.

### References

The image tool gets reference pictures, and the order matters:

1. for a **new** picture: a composition to redraw if there is one, then `store/screenshots/de/play-phone-1080x1920/7-tuintje.png`
   (Mijn tuintje, the garden cut out of it: the style), then the already made picture of the same place (the goats'
   house `g-door`, its room `g-room`, Punt's cottage `b-window`, the castle `b-giantroom`). A new book has **no
   composition to redraw**: the first reference is then a finished page of the series of the same kind (outside:
   `g-meadow`; a room: `g-room`; a cover: `g-cover`), named in the prompt as "use it only for the camera, the calm and
   the scale", so the style line's "second reference image" is still Mijn tuintje (template below);
2. for an **edit** (something must go or change): only the current picture of that page, and a prompt that begins
   "Edit the reference image. Keep ... exactly as they are" and then lists what changes.

A place that comes back is described with the same canon sentence every time (`canon-goathouse`,
`canon-puntcottage`, `canon-castle` in the prompts file); a new book adds its own canon lines.

### Prompt templates

New picture:

> Redraw the first reference image in the house style of the second reference image. Keep the first image's
> composition and what it shows, each thing in the same place at the same size: *(the scene: every thing, where it
> stands, how big; what stays EMPTY for the drawings: "a wide, flat, completely empty grass field filling the lower
> half")*. *(The canon sentence of a place that comes back: "The cottage must be the very same cottage as in the third
> reference image: ...")* Simplify everything to the house style. *(style-bazibo)*

New picture of a new book (no composition yet):

> Draw a new picture for the same picture-book series as the first reference image (use the first image only for how
> a finished page of the series looks: its camera, its calm and its scale), in the house style of the second reference
> image. The new picture shows: *(the scene, from left to right, each thing with its size as a part of the picture and
> every colour that matters as a hex value; what stays EMPTY)*. *(For a place that comes back: "It must be the very
> same house as in the third reference image:" and its canon sentence.)* Simplify everything to the house style.
> *(style-bazibo)*

Make the picture of a place first (the brick house from near), pick it, and only then the pictures that show the place
again (from far, on the cover) with the picked one as the third reference.

Edit:

> Edit the reference image (*what it is*, already in the house style). Keep *(everything that stays)* exactly as they
> are, in the same place at the same size. *(Each change, with sizes as parts of the picture: "about half the picture
> wide", "almost as tall as the door".)* *(style-edit)*

What to ask for, so the drawings fit later:

- **empty surfaces** where things will be counted (a table top seen a little from above, a bed of earth seen from the
  front, a lawn), and say "completely empty";
- **hiding places that can be true**: a wardrobe with doors, a table with nothing under it, curtains down to the
  floor, a clock or a barrel big enough for whoever hides; never a door shut in its wall;
- **furniture of one scale**: "a cup about one fifth of the table's width", "a bed about half the picture wide";
- a **blank clock face** ("completely blank white, no hands, no numbers") if the page reads a clock; or, simpler and
  never wrong in size, **no clock at all** and "the wall above the table is completely empty": the room's clock is then
  drawn whole (`SCENES[img]: { clock: [x, y, r], rim: true }`, r at least 90);
- **nothing the story adds or takes away**: an empty fireplace (the pot and its fire are drawn, so the wolf can sit in
  the soup behind the pot's front wall), a bare field (the wheat, the sheaves and the seedlings are drawn), an empty
  windowsill (the loaves);
- for a page with a ruler, **an empty half**: the pole stands at the right edge and whoever is measured beside it, so
  ask for the house or the tree in the left half and "the whole right half empty";
- for a "which is highest" page, **three things of clearly different height** with their tops named as parts of the
  picture ("its top at about half the picture's height", "only about one fifth of the picture high").

### Making them

```
W=~/.local/state/experiments/<run>      # prompts/<id>.txt, ref/, raw/, pick/
tools/reis-boek-gen.sh $W <id>-a $W/prompts/<id>.txt $W/ref/<first>.jpg $W/ref/<second>.png ...
```

`tools/reis-boek-gen.sh` makes one `generate_image` call through agy (Mark's Antigravity login; it runs agy from the
run folder and tells it to pass the prompt word for word and the references in order) and copies the picture to
`$W/raw/`. One call takes a minute or two; run them one after another, never two at once (the login is shared). The
image model has **a quota of its own**: when it is used up the call fails with "image generation quota exceeded ...
Your quota will reset after 1h30m" (the script prints `FAIL <id>` and that line). Stop the batch, do not retry in a
loop, and use the wait for what needs no picture: the pages as data with estimated places, the drawings (looked at
alone, section 4), the words and their translations (the text model has a quota of its own), the tests and the docs;
a loop that sleeps until the reset and then runs the batch can wait for you. A book of six pictures and a cover, two
candidates each, is about fourteen calls: write every prompt before the first call. Make **two candidates** per picture (`-a`,
`-b`), look at both, copy the better one to `pick/<id>.jpg`, then:

```
uv run --with pillow --with numpy python tools/reis-boek-images.py $W/pick     # cut to 4:3, 960x720, palette, WebP
```

Add the picture's id to `MATCH` in that script if it has a daytime sky or grass, and its prompt to
`tools/reis-boek-prompts.txt` (`<id>: ...`; a test fails without it). A background is at most 160 KB.

### Measuring

Everything drawn stands on something painted, so every picture is measured in the scene's own space of 1000 by 750:
lay a grid over it (`uv run --with pillow python tools/reis-boek-grid.py out.png web/games/reis/boek/<img>.webp`: a line
every 50 units) and write down

- the **surfaces**: a page's `floor` (the y where the front row of counted things stands) and the box they are laid
  out in;
- the **clock** (`SCENES[img].clock`: middle and radius of the blank face);
- the **hiding places** (`SCENES[img].spots`): the box to tap and where the one who hides looks out: over a top edge,
  past a side (the x of that edge **at the height of the face**: a trunk leans), `under`, in a `bed`, or `in` a door,
  with the door **as it is painted** (`hole`);
- where the **cast** stands (`cast: ['who@x,y']`, the point the feet touch).

## 4. The drawings

`boek-art.js`: the ink outline at the same weight at every size (`pen(k)`), flat fills with one shade, a contact
shadow under whatever stands. A new character is drawn upright and dressed if the tale gives it a house (the little pigs:
the kid's body plan with a head of its own, the same 104); farm animals come from `speelplek/farm-art.js` as they are
(`farm(id, x, y, k, left, shade)` in `boek-ui.js`: the cow at 4, the dog 2.9, the cat 2.6, the duckling 3.6 times
their own size), Punt from the friends (`punt()` in `boek-ui.js`, which sets the arms on the body). A character that
exists is reused, not redrawn: the pigs' wolf is the goats' wolf, the red hen the beanstalk's hen with a colour
option (and a test that the old one did not change). Look at every new drawing alone on a plain ground before it goes
on a page (`draw.mjs` and `svgshot.py` of a run folder: every new thing on one sheet beside a kid, a hen and the wolf
shows a wrong size or a wrong line weight at once). A thin thing (a stalk, a stick, a wisp) is a line of colour
inside the ink (`limbPath`), its ink never wider than the colour.

Somebody **in** something (the wolf in the soup pot) is drawn between its back and its front: the back, then the one
inside cut off by a clip, then the front wall over the rest (`soupPot`), as `inDoor` does for a wardrobe.

## 5. The checklist that would have caught Mark's points

Go through every page at every age, with at least three seeds, on the phone size (390x844). A page fails if any
answer is no.

**Scale**

- [ ] Is everyone the size they are on the other pages? One table: a kid 104, mother goat 270, the wolf about 250,
      Punt 190, Punt's mother 250, the hen 90, an egg at most 62, the cow 240 (bigger than Punt), the giant's head
      alone wider than Punt.
- [ ] Is whoever hides the same size as when standing (`PEEK_SIZE`: a kid's face 0.5)? Is a kid in the clock as big
      as the kid on the page before?
- [ ] Do painted things fit each other and the cast (a cup on a table, a bed a giant fits in, a jar)?
- [ ] Are counted things no bigger than the same thing in the cast, and big enough to count at the most there can be?

**Grounding**

- [ ] Does everything stand, lie or hang on something painted: feet on the floor, eggs **on** the table top (not in
      front of its edge), a climber on a leaf, a bird in the sky or on a branch?
- [ ] Is every character whole: arms at the body, a neck under a head, no paw, head or hand alone?
- [ ] Does a back row lie on the same surface as the front row (a nest deep enough for two rows)?

**Frames**

- [ ] Does whoever looks out come from **behind** the thing: cut off exactly at its painted edge, not on top of it,
      no sliver of wall between?
- [ ] Could they really be there? Behind a curtain to the floor, under a table with room, in a wardrobe whose door
      stands open on exactly the painted door. Never behind a shut door, never in something smaller than they are,
      never an inside bigger than its outside.
- [ ] Is nobody cut off by the picture's edge (a cow's nose), and does nothing lie over a face?

**The page as a whole**

- [ ] Is the clock never blank? Does the time only go on through the book?
- [ ] Can a child of the youngest age say what everything in the picture is and why it is there?
- [ ] Does the question ask about this picture, in the story's own words, and is the answer really in it?
- [ ] Does the page follow from the page before (read the two aloud)? Does a face fit the sentence (a mother who is
      "niet blij" does not smile)?
- [ ] Is everyone the sentence names in the picture, doing what it says (the man at the market, kids at the door
      that opens), and is nobody there the sentence has sent away (Punt in the garden while "Punt gaat naar bed")?
- [ ] Does only what is asked look like what is asked? Nobody of the counted kind stands in the cast of that page (a
      child counts every kid it sees); what was sold or eaten is gone.
- [ ] Is the text true at every age? "Een gouden ei" above a count of three is not.

What the reviews of the second shelf (29 Dec 2026) added, each a page that failed:

- [ ] Does a page where somebody refuses look different from the page where they join in? "Ik niet" and "Ik!" over
      the same staging is the opposite of the text: idle by the fence, then at the work, turned to it.
- [ ] Is one counted thing one thing? A wisp drawn as three stalks is counted as three.
- [ ] Does a picture card of a word show that word and nothing nearer (a flour sack with an ear of wheat on it reads
      "graan")? White things need a tinted card.
- [ ] Can the cast use the furniture (a table no higher than they are), and is a door the same height inside and out?
- [ ] Could whoever hides reach where the face shows? A cat on the ground does not look over a haystack; nobody's
      face lies over a fence that stands in front of the hiding place.
- [ ] Is nobody's tail, ear or paw over another's face, cut by a clip, or at the picture's edge? Leave 20 units of air.
- [ ] Do two pages agree about a size or a number (the wheat that is measured and the wheat that is mown, the loaves
      that are baked and the loaf that is eaten, four eaters and four plates)?
- [ ] Is a unit believable beside the picture (a ladder's rungs are not metres apart), and a time beside the sentence
      (dinner at five or six: `clockAt` on the page)?

The first independent reviews of round 3 scored the books 4.5 and 5.5 on their weakest point although every one of
Mark's points was done: a review finds what the maker no longer sees (a head cut 18 units beside its curtain, a
second clock that showed an earlier hour, a kid too many beside the ones to count). Plan for two rounds.

`tests/reis-boek.test.js` holds what can be counted (sizes, floors, openings, subjects of spelling questions, one
right answer on 300 seeds); the rest is looking.

## 6. Words in eight languages

Write the Dutch. The other seven are drafted by agy from the Dutch with the rules (Punt's name per language: Tri,
Dreieck, Pointu, Picudo, Špička, Spetsen, Sivri; "du"/"tu"/"tú"/"ty"/"sen"; no suffix on a `{placeholder}`; no skill
named; a spelling question never holds its word), then read again. Words to spell exist only in Dutch and English; give the translator a glossary of the tale's own words and say that
nobody gets a pronoun, in any language. What the tests then still catch: an English word that is British only
(`tests/en-us.test.js`), a German *Sie*, a French `?` without its non-breaking space or a straight apostrophe, a word
to make inside its own question (English "pot" in "spot").
After changing strings that Voorlezen reads: `node tools/voorlezen/plan.mjs` and `render.py`
([Voorlezen](../reference/shell-ui.md#voorlezen)); until then the device's voice reads the new lines.

## 7. Wiring a new book

A book is more than its four parts. The places that must know it, in the order to do them:

1. **A flag of its own** if the shelf it joins may go live without it: `web/js/release.js` (`'test'`, a comment that
   quotes Mark), `BOOK_FLAGS` in `boek.js` (the shelf and `open()` follow it), a line in
   `docs/reference/release-flags.md` (the list and the table of marks) and in `tests/accept-marks.test.js` (`SITES`).
2. `boek.js`: the id in `BOOK_IDS` (the tale's source in a comment), its pages, `BOOKS`, `PAGE_COUNT`, `COVERS`, `ENDS`,
   `SCENES` for every picture with a clock or places, `PEEK_SIZE`, `SIZE_CAP` and `FOOT` for new things.
3. `boek-ui.js`: `castArt` (who stands on a page), `thingArt` (what is counted), a picture for every word to make
   (`WORD_ART` in `boek-art.js`).
4. `reis.css`: the book's colour (`--rb-cover` for its `data-book`).
5. `meta.js`: free or the full version (only the goats are free; say the choice in the PR).
6. The pictures: `web/games/reis/boek/<img>.webp`, each added **by hand** to `ASSETS` in `web/sw.js`, its prompt in
   `tools/reis-boek-prompts.txt`, its id in `MATCH` of `tools/reis-boek-images.py` if it has a daytime sky or grass;
   then `git add` and `npm run stamp`.
7. The words (section 6), and `NOT_READ` in `tools/voorlezen/plan.mjs` while the voice packs do not hold them.
8. `tests/reis-boek.test.js` (the counts, `CAST`, the seek pictures, what is the book's own) and
   `reis_boek_flow` in `tests/smoke.py` (the shelf with the flag off and on, the book to its end at every age).
9. The docs: `docs/games/reis.md`, the style bible (characters, places, canon lines), `docs/reference/roadmap.yml`.

## 8. Review, then acceptance

1. `npm test`, `uv run --with playwright python tests/smoke.py reis-boek` (run Chrome with a memory cap:
   `systemd-run --user --scope -p MemoryMax=1500M -p MemorySwapMax=0 ...`).
2. A sheet of every page per book and age; **two independent reviews** (Opus and agy) with the rubric below, each
   given the sheets and the checklist, not our own verdict. The goal is 8 out of 10 from both; fix what they find and
   ask again. The goal is not a gate: Mark sees the book on acceptance early.
3. The book goes in behind a flag at `'test'`; it is live only on Mark's word, book by book.

### The review rubric

Each out of 10, with the pages it is about; the score of the book is the lowest of the first four and the average of
all seven, both given.

| | 10 means |
| --- | --- |
| Story | a child who does not know the tale can follow it from the pages alone; every page follows from the last; a happy end |
| Scale | nobody and nothing changes size between pages; things fit each other |
| Grounding and frames | nothing floats, nothing is cut wrongly, every hiding place could be true |
| Questions | each is about its picture and its sentence, right for its age, varied; a word to make has its subject |
| One book | one house, one palette, one line on every page; drawn and painted cannot be told apart |
| Bazibo | it looks like Mijn tuintje and the farm, not like another app; calm pages |
| The words | short, warm, read-aloud Dutch (and a second language checked); no skill named, nothing hurried |
