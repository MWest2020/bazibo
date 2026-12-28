# Verhalen (Stories)

Short picture stories from around the world, read page by page. A trial on Mark's mail of 10 Dec
2026: "Kunnen we een proef doen met onder action stories? Zullen vast genoeg stories zijn zonder
license. Voorkeur korte verhaaltjes van over de wereld. Slide right voor een page turn of zo. Als dat
werkt, ook feitenverhaaltjes maken". In `web/games/verhalen/` (id `verhalen`, ages 3-8, read aloud by a
grown-up or read by the child), behind the release flag `verhalen`: `true` since Mark's "Alles goed zo. Mag live allemaal." (mail of 11 Dec 2026, 11:04: "... Boekenplank ook leuk."), `'test'` (the acceptance site
and the PR previews only) before that; a kill (`kill=verhalen`) hides the section, its tile and the website's Verhalen pages.

- **Where on the home screen: its own section, Boekenplank** (EN Bookshelf, DE Bücherregal), right
  after Leren. Mark's mail of 10 Dec 2026, on the trial in Leren: "Ja, top, maar ik denk dat we dit willen
  uitwerken in een aparte sectie? Boekenplank? Bibliotheek?". Boekenplank, because it is concrete and a
  child knows one (Bibliotheek is the alternative, one string per language: `home.group.books`). The
  section (`books` in `GROUPS`) wears the brand's purple and a mark of three books on a shelf
  (`SHELF_MARK` in main.js): it is no game group of the logo's ring, so it gets no scrap of its own.
  While the flag is off there is no section at all.
- **A book per collection** (Mark's mail of 11 Dec 2026: "top, maar ik zie nu 1 boek op de shelf. er moeten dus
  meerdere boeken komen. From the world is een boek, from the low lands is een boek. Esopet is een boek, snap je?"):
  the section holds a tile per book, never one for Verhalen itself: **Van over de wereld** (EN From around the world,
  DE Aus aller Welt; the five world stories, and Rijstbal part 2 while `verhalen-omusubi2` is on), **Uit de Lage
  Landen** (only while `verhalen-lage-landen` is on) and **Esopet: fabels van Esopus** (only while `verhalen-esopet` is
  on). The books are `SHELVES` in `meta.js` (there because the home screen needs them without loading the game;
  `booksShown`, main.js `tilesOf`), each tile `#tile-verhalen-<book>` with `data-book`, its name
  `verhalen.shelf.<book>`. With only the world's flag on it is one book, never the old Verhalen tile. A tile is drawn as a
  closed book standing up (`bookTileSvg` in `art.js`, in `tile-art.js` as `verhalen-<book>`): the spine on the left, the
  pages at the right edge, its own colour (the world blue, the Low Countries orange, Esopet the red of its little books)
  and on the cover a window with the cover picture of its first story, a free one. No book shows a lock, also when most
  of its stories are behind the full version: the home screen has no locks, a locked story lives in its book's "Volledige
  versie" fold. Tapping a book opens its story list. (Until 11 Dec 2026 evening the section held one tile, Verhalen,
  which opened a picker with all the shelves under each other.)
  (Until 10 Dec 2026 evening the tile stood in Leren, beside Gevoelens and Planeten; Mark had written "onder
  action", and a calm reading game sat better with the learning games than with the fast ones.)
- **A book's story list**: the bar names the book ("Van over de wereld"), under it a cover per story of that book only
  (the scene of one of its pages, the shell's picture cards), its title and "uit Japan". The stories behind the full
  version are in the "Volledige versie" fold. "Verder lezen" opens the page where the child left off (memory only), in
  the book that story is in. Terug goes to the home screen.
- **The book**: a picture and one to three short sentences per page (sometimes a fourth of one word,
  "Verrassing!"); at most `MAX_WORDS` (24) words on a page in any language. The text is large (20 to
  28 px, 1.35 line height) and centred under the picture; on a phone held sideways the picture stands
  beside it. The bar names the story and "Bladzijde 3 van 9"; dots under the page show where you are.
- **Turning the page**: a swipe from right to left is the next page, as in a book; from left to right
  the page before (Mark: "slide right"; both directions work). The page follows the finger a little
  and slides calmly out and in (about a quarter of a second); with reduced motion it simply changes.
  Two big arrow buttons under the page do the same (84 x 64 px; keyboard and screen readers), and so
  do the arrow keys. The page has `touch-action: none`, as every pointer-driven board: with `pan-y` a
  quick swipe left Chrome flinging, and the next tap only stopped the fling (the smoke test caught it:
  Nog een verhaal right after a swipe did nothing). The first page has no "back", the end page no "next" (the arrow is quiet, not faded).
- **The end page**: "Het einde", Kaartpuzzel's world map (Natural Earth, public domain) with a pin
  where the story comes from, and one line: "Dit verhaal komt uit Japan. Daar heet het “Omusubi
  kororin”." No national flags. Then **Nog een verhaal** (the next story of the same book, after its last story its first; after the last free story
  without the full version: the story list with the offer over it, the end of the free part) and
  **Terug** (the story list, on this story's cover).
- **No voice** (the app's rule, and Mark's default for this trial: visual only), no sound but the
  shell's tap, no timer, nothing to win or lose, no stars. A word-by-word highlight was left out: with
  no voice there is nothing to follow.
- **All free**: the whole Boekenplank is free since 22 Dec 2026 (flag `'boekenplank-gratis'`, Mark's mail of 22 Dec 2026, 19:53: "de boekenplank mag gratis"): while it is on, `meta.isLocked` answers false for every story of every book without the full version, so the menu has no lock, no fold and no offer; off (a kill), the free part below as before ([release flags](../reference/release-flags.md)).
- **Free part** (with `'boekenplank-gratis'` off): the first two stories of every book (De schildpad en de haas, Anansi; on Uit de Lage
  Landen Het vrouwtje van Stavoren and De Kamper steur). The full version opens them all. That is the same split as the other games: a real taste for free, the rest for the €1. A locked story offers
  the full version with "Twee verhalen zijn gratis", true in every book.
- **Saved: nothing.** No section in the save, nothing in Voortgang overzetten; the page in hand lives
  in memory until the app closes (`tests/verhalen.test.js` reads the folder: no storage or network).
- **Offline**: every file is in `sw.js`'s `ASSETS` (`npm run stamp`), loaded on demand like every game
  (`web/js/game-loaders.js`) and precached by the worker.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Reading and stories: short picture stories from around the world.
- **Secondary:** Language: new words and places.
- **EF:** not trained (reading): a picture book; nothing to hold, switch or hold back.

## The stories and where they come from

Every text is **our own short retelling**, written for this app in Dutch, English and German. The
tales themselves are old folk tales and fables in the public domain; no sentence of any modern
translation, adaptation or picture book was used or followed. The pictures are drawn in code for this
app (`art.js`, `scenes.js`).

| Story (id) | From | Source | What we changed |
|---|---|---|---|
| De schildpad en de haas (`schildpad`) | Greece | A fable attributed to Aesop (6th century BC), among the best known of all fables | Ends kindly: the hare laughs and asks to walk back together; the moral in our own words ("Rustig doorgaan helpt ook") |
| Anansi en de pot vol slimme ideeën (`anansi`) | Ghana (the Akan / Asante) | The Anansi folk tale of the pot of wisdom; Ntikuma is Anansi's child in the tradition | The sky god of some tellings is left out (a secular telling: Anansi gathers the ideas himself); the pot is not thrown in anger: Anansi laughs, it wobbles and cracks open |
| De rollende rijstbal (`rijstbal`) | Japan | The folk tale *Omusubi kororin* ("kororin" is the sound of the rolling rice ball) | The box holds rice cakes that the old couple share with the village (in some tellings, gold). The greedy neighbour is its own story, part 2 (below; flag `verhalen-omusubi2`) |
| De rollende rijstbal, deel 2 (`rijstbal2`, flag `verhalen-omusubi2`) | Japan | The second half of *Omusubi kororin*: the greedy neighbour copies the old man, meows like a cat to scare the mice off the treasure, and is punished (in many tellings he is left in the dark underground and digs his way out like a mole, or never comes back) | See [the song and part 2](#de-rollende-rijstbal-the-song-and-part-2) |
| De olifanten en de muizen (`olifanten`) | India | The Panchatantra (written down roughly between 200 BC and 300 AD), the fable of the mice who set the elephants free | No hunters and no traps: the elephants get tangled in thick creepers; the mice nibble them free |
| Het feest in de wolken (`feest`) | Brazil | The folk tale *A festa no céu* (the party in the sky) | A heron carries the guitar (in many tellings a vulture with a viola); the toad does not land on stones: it floats into the lake, laughs and says next time it will just ask |

Cultural care: the stories are secular folk tales, not sacred stories; Anansi is a spider and the
other stories are about animals, so nobody's people are drawn as a joke; the old couple and their
neighbour in Rijstbal are plain and friendly people, no costume. The place is a pin on a map, never a flag.

## De rollende rijstbal: the song and part 2

Mark's mail of 11 Dec 2026 (15:44): "Omusubi kororin moge de muizen omusubi kororin zingen (tekst zegt het) en het heeft
een vervolg met een buurman. Die moeten we ook doen. Kiddy version." Behind the release flag `verhalen-omusubi2`
(`'test'` until 14 Dec 2026: it changes a live story, so Mark read it on the acceptance site first); live since his
reply to the digest of 14 Dec 2026, "Live zetten" (#342), on bazibo.nl and in the store version after 1.19.2. Off, the story and the shelf are
exactly as before (tested: the texts of before, five covers, Nog een verhaal from Rijstbal to De olifanten).

- **The song.** Where the text says the mice sing (pages 3, 4 and 7), the page now ends on a colon and the song
  follows as a line of its own: "Omusubi kororin, sutton ton!", between two drawn notes, in a soft pill in the shelf's
  colour, in italics (`.vh-song`; `SONGS` and `pageLines` in `stories.js`). It is the refrain of the Japanese tale
  (おむすびころりん すっとんとん, "the rice ball rolls, plop, down it goes"), kept in Japanese in all three languages, as
  "kororin" already was: it is the sound of the story and the name it has in Japan. No audio (the app's rule: no voice).
  With the flag on those three pages read `verhalen.rijstbal.<n>.sung` (the sentence that leads into the song); the
  sentence and the song stay within 24 words together (tested).
- **Part 2 as its own story, not more pages.** Every story on the shelf has 9 or 10 pages, the dots under the page
  stay one row, and a cover is how the shelf shows a story: "De rollende rijstbal, deel 2" stands right after the first
  part (`rijstbal2`, 10 pages, a story with `flag: 'verhalen-omusubi2'`; `shelvesShown` leaves it out while the flag is
  off), Nog een verhaal on the first part's end page leads to it, and it is in the full version, as the first part is.
- **What we softened in part 2.** The neighbour hears about the box and wants an even bigger one; he pushes a rice ball
  in on purpose (the song comes, page 2), does not stay to listen and crawls in himself. The mice are surprised but dance
  and sing for him anyway. He only looks at the boxes and plays a cat, "Miauw! Miauw!", thinking it a clever plan (as in
  the tale). The mice get a fright and hide; the little lamps go out; it is quiet and dark. He feels around, finds
  nothing and crawls back up with empty hands and sand in his hair. At home the old man shares his rice cakes with him:
  "De muizen zingen voor wie vriendelijk is." The next day he brings the mice a rice ball and says sorry, and the mice
  sing again. Left out: any punishment, being stuck or turned into a mole, digging in the dark, gold, and anyone laughing
  at him. The dark burrow is dim purple, not black, with the mice's ears peeping out (`burrowDark`, mouse pose `hide`);
  the neighbour is drawn with a round "oh" mouth or a small sorry mouth, never cross (person poses `meow`, `lost`,
  `sorry`).
- **Cultural care.** A Japanese folk tale (a *mukashi banashi*), not a sacred story; the people are the same plain,
  friendly old couple and neighbour of part 1, no costume and nothing of Japan drawn as a joke; the refrain is quoted as
  it is sung there, not made into a funny sound. The end line names it: "Dit is het tweede deel van “Omusubi kororin”,
  een verhaal uit Japan."

## The page turn (Mark's mail of 11 Dec 2026: "Sommige pagina's lopen niet helemaal lekker in de overgang")

Measured with Playwright (every page of a story at 390x844 with 6x CPU slowdown and at 1280x800: one sample per animation
frame of the page's opacity and text, the boxes of the picture, the text and the bar per page):

- **The picture jumped.** The text box was as high as the page's own text (at least two lines), and the picture sits right
  above it: a page with a line more pushed the picture up 29 px on a phone, the next page let it drop again (De schildpad
  en de haas: 2 to 4 lines, the picture at 254, 283 and 312 px). Now `fitText` measures every page of the story once, in
  a hidden copy of the text box at its width (again on a new width or language), and the box keeps the height of the
  longest page (`--vh-text-h`): the picture stays in one place. Not on the end page (its own layout) or on a phone on its
  side (text beside the picture).
- **The bar moved on the end page.** Its second line (the page number) was empty there and collapsed: the whole page moved
  5 px up. It keeps its height now (`#vh-sub:empty`).
- **A quick second swipe was lost.** While the page slides out it moves a third of its width away from under the finger;
  a second swipe started there landed beside the page and did nothing (measured: two quick swipes turned one page).
  The finger is now caught on the stage around the page (`#vh-stage`, also `touch-action: none`), which never moves.
- **A held press could stick.** A mouse press on the page that left it before it was a swipe (let go outside the page) was
  never ended, and every swipe after it was ignored. A new press, or the let-go anywhere on the page's document, ends it.
- **The next picture is built ahead.** Once the page has landed (when the browser is idle), the next page's picture is
  made off the page (`prepareNext`); the turn only puts it in, so nothing is parsed in the frame where the page slides in.
- The text box is measured again when the font size changes (screen height, the large-screen tier) and once the web
  font has arrived.
- No flash and no long frames were found: the old page fades fully out before the next one's text is in, and the frames
  came every 17 ms. Reduced motion: the page changes at once, nothing animates (unchanged), and the picture stays put
  there too. Smoke part `verhalen_turns` guards all of it.

## Uit de Lage Landen (the second shelf)

Mark's reply of 11 Dec 2026, 13:07, to the research into Dutch and Flemish tales (mail of that morning): "ja,
lage landen, en deels betaald. deels vrij". Behind its own release flag `'verhalen-lage-landen'`: live (`true`) since Mark's
mail of 11 Dec 2026, 22:29, "ja lage landen live en esopet live" (`'test'` before: the acceptance site and the PR
previews only); off (a kill), players do not see this book, and no story of it opens). Book `laag` in `SHELVES`, with its `flag`; the home screen shows the book
and the reader opens its stories only while `isOn(flag)` (`booksShown`, `shelvesShown`). Name: Uit de Lage Landen, EN From the Low
Countries, DE Aus den Niederlanden und Flandern.

- **Six stories**, north to south after the two free ones: Het vrouwtje van Stavoren and De Kamper steur
  (free, Mark's "deels vrij": the first two of the shelf, as on the world shelf), then De reuzen en de
  hunebedden, Het kindje en de kat, De aardmannetjes die potten leenden and Het Ros Beiaard (full version).
- **The end page** is Kaartpuzzel's map of the Netherlands (`kaart/packs/nl.js`, Natural Earth): the twelve
  provinces, Belgium and Germany grey around them, the story's province in warm yellow and the pin
  (`lowlandsSvg`, `nlPin`: the generator's own plate carrée at 52.2° N and its frame, checked against the
  capitals in the pack). Flanders needs no new map: the frame already reaches below Dendermonde (51.03° N),
  so its pin stands on the grey land south of Zeeland; Flanders has no outline of its own in the pack, so
  only the pin marks it. The map stands upright (`.vh-map-nl`). Stavoren's pin stands a step inland (5.40 E):
  the town is on the shore and the simplified coast runs through it.
- **Art**: `art-ll.js`, our own drawings in the house style (people, the giant, Beiaard, the cat, the
  sturgeon, the earth folk, the ship, the cradle and the backgrounds), plus three of Kaartpuzzel's
  province pictures (`kaart/icons.js`, ours, MIT): the hunebed (Drenthe), the windmill (Kinderdijk) and the
  Limburg hill. The shared helpers moved to `draw.js`.

| Story (id) | From | Source (plot only) | What we softened or changed |
|---|---|---|---|
| Het vrouwtje van Stavoren (`stavoren`) | Stavoren, Friesland | Frisian legend; earliest fixed form in the Grimms' *Deutsche Sagen* (1816, "Der Frauensand"); the harbour really silted up | No poverty, begging or famine, and no ring in the fish; the grain grows on the sandbank and she harvests it, bakes bread and shares it with the town: "Delen is meer waard dan goud". The end line gives the Frisian name "It wyfke fan Starum". The statue in Stavoren (1969) is not used |
| De Kamper steur (`steur`) | Kampen, Overijssel | One of the "Kamper uien", the jokes about Kampen (first written down in the 18th century; the bell story from the 19th-century collections) | The fish is never meant to be eaten (the mayor wants to show it at the feast) and never is: it swims off with its bell, the town laughs along and eats pancakes at the feast. The other Kamper uien (the cow on the tower) are left out. Nobody is called foolish |
| De reuzen en de hunebedden (`hunebed`) | Drenthe (Borger) | Johan Picardt, *Korte Beschryvinge* (1660): giants built the hunebeds; in fact people of the Funnelbeaker culture, more than 5000 years ago | No graves: "a house of stone". Two children and their grandfather; the giant is a daydream (big, round, smiling); the true answer is people pulling together with logs and ropes |
| Het kindje en de kat (`kinderdijk`) | Kinderdijk, Zuid-Holland | The legend of the St Elisabeth's flood (1421): a cradle kept afloat by a cat; the name is folk etymology ("vertellen de mensen daar") | No drowned villages or deaths: a storm, everyone goes to the dry dyke with their animals; the next morning the cradle comes; the baby is dry and warm, and a family of the village takes it home; the cat gets milk and the warmest spot |
| De aardmannetjes die potten leenden (`aardmannetjes`) | Limburg (Roggel) | H. Welters, *Limburgsche legenden, sagen, sprookjes en volksverhalen* (1875-76): earth folk borrow pots at night and bring them back scoured | No quarrels among the servants and no "never look, or else": the child looks out of the window and thanks them with porridge; they leave a tiny note. Our own earth folk: small, earth-coloured, a cap like an acorn cup, a mossy beard; never a pointed red hat (no gnome of a known illustrator) |
| Het Ros Beiaard (`beiaard`) | Dendermonde, Flanders | *Renaut de Montauban* (late 12th century) and the Dutch chapbook of the four Heemskinderen (16th century); Dendermonde's Ros Beiaard procession (UNESCO, 2005) | No Charlemagne, no war, no knights and no millstone: four brothers (the chapbook's names Reinout, Adelaert, Writsaert, Ritsaert), a magic horse that grows longer for each, a ride the village children wave at, and the horse let go freely into the Ardennes. The end line says "in Vlaanderen, in België": the map has no outline of Flanders, so the words make clear it is not in the Netherlands |

Every text is our own, written for this app from the plot in the research (no modern retelling, picture
book, Efteling or Studio 100 version was used or followed). Cultural care: the Netherlands and Flanders as
neighbours, the people plain and friendly in no costume, nobody of a town or region drawn or told as a joke;
the place is a pin, never a flag.

## Esopet: a booklet of its own

Mark's mail of 11 Dec 2026 (15:44): "Esopet mag een eigen boekje hebben: Esopets fabelbundel: Aesopus en de boog. De hond
en het bot..." Behind the release flag `verhalen-esopet`: live (`true`) since Mark's mail of 11 Dec 2026, 22:29, "ja lage landen live
en esopet live" (`'test'` before). Off (a kill): no shelf, no fable opens (tested).

- **The source.** *Esopet* is the Middle Dutch fable book of the second half of the 13th century: a rhymed prologue and 67
  rhymed fables, after a Latin Romulus collection (the "Anonymus Neveleti"), maker unknown, one manuscript. Medieval,
  so public domain. Checked fable by fable in the edition of J. te Winkel (Groningen 1881) on DBNL
  (`_eso001esop05_01`; the edition of J. de Cock, 1906, `_eso001esop04_01`, is scans only). Every text here is our own
  retelling from the plot; no sentence of a modern Dutch translation or edition was used.
- **Where on the Boekenplank.** A third book, "Esopet: fabels van Esopus" (EN "Esopet: fables of Aesop", DE "Esopet:
  Fabeln von Äsop"), after the others (`SHELVES` id `esopet`). Its covers are drawn as little books, with a red spine on
  the left (`verhalen.css`), and say "uit Esopet". A fable is a story of 5 or 6 pages (`map: 'book'`), so the reader,
  the dots, Nog een verhaal and the fold need nothing new. Its end page is the old booklet open at the fable (the
  fable's cover picture on the left page, lines of writing on the right; `bookSvg` in `art-esopet.js`), "Het einde",
  the moral in italics (`verhalen.<id>.moral`) and "Deze fabel staat in Esopet, een fabelboek uit de Lage Landen van
  zo'n 750 jaar oud."
- **Free part.** De hond en het bot and De vos en de raaf; the other five are in the full version (the first two of every
  shelf, as before). After De vos en de raaf, Nog een verhaal shows the list with the offer.

| Fable (id) | Esopet | What we softened or changed |
|---|---|---|
| De hond en het bot (`hond`) | V (the dog carries "I been", a bone) | The dog sighs and walks home; moral "Wees blij met wat je hebt." |
| De vos en de raaf (`vosraaf`) | XV (the raven holds "I case", a cheese) | The fox trots off quickly (he does not laugh at the raven); the raven "will remember that". Moral "Pas op voor mooie praatjes." |
| De leeuw en de muis (`leeuwmuis`) | XVIII (the lion caught "in I strec", a snare) | The snare is a net of rope; nobody hunts; the mouse nibbles it loose and is thanked. Moral "Ook wie klein is, kan een groot iemand helpen." |
| De stadsmuis en de veldmuis (`stadsmuis`) | XII (an acorn and a barley grain) | The cat only comes in; the mice hide behind the cupboard and the field mouse goes home. Moral "Rust en een veilig huis zijn ook veel waard." |
| De kikkers die een koning wilden (`kikkers`) | XXV (in Esopet the frogs get a serpent that devours them) | No serpent and nobody eaten: first a log that does nothing (as in the older Aesop tellings), then a bossy heron who only orders them about ("Stil, op een rij, en niet kwaken!"); they hide, miss their singing, and he flies off. Moral "Wie het samen goed heeft, heeft geen baas nodig." |
| De vos en de ooievaar (`ooievaar`) | XXXVII (the flat dish, "I coelbat", and the narrow jar) | Ends with a meal together, a dish for the fox and a jar for the stork. Moral "Behandel een ander zoals je zelf behandeld wilt worden." |
| De berg en het muisje (`berg`) | XXIX (the mountain's noise, "Mettien quam I muus daer uut") | A little door opens and a mouse waves hello; everyone laughs, the mouse too (nobody laughs at it). Moral "Veel lawaai is niet altijd iets groots." |

**Not in Esopet, so not here (yet).** "Esopus en de boog" (Aesop and the unstrung bow: rest is good too) is a fable of
Phaedrus (III.14), and "De mier en de krekel" (the ant and the grasshopper) is in the Greek Aesop and in La Fontaine;
neither is among Esopet's 67 (Esopet XL has a fly where the Latin source has an ant, but it is not that fable). Both are public domain
too, but they belong on an "Aesopus" shelf, not in a booklet called Esopet. Ready to write if Mark wants them.

**Art.** In `art-esopet.js`, the house style: a new dog, fox, raven, lion and stork (no teeth, no claws, nobody hurt; the
fox is sly but never mean-looking), the bone, the cheese, the dish and the jar, the rope net (loose, and bitten through),
a cupboard, a little door in the mountain, and six backgrounds (a brook with a bridge, an oak, the savanna, a wheat
field, a frog pond, a picnic cloth). Reused: the mice, frogs, heron, birds, hare and tortoise of `art.js` and the cat
and the log of `art-ll.js`.

## Pictures that hold together

Mark's mail of 11 Dec 2026, on De Kamper steur: "Dit kan natuurlijk niet. de vis zweeft voor de mensen... niets
houdt hem vast. dit wordt gezien als instant ai-slop." Every page of every shelf was rendered to PNG with Playwright,
looked at by eye and by a second, independent reviewer, and fixed where it did not hold together.

- **Nothing floats.** The sturgeon lies across the boat when it is caught (the sail rolled up on the mast), is carried
  to town on a pole over two fishers' shoulders in two rope loops (`yoke`, `sling`), wears its bell while they still
  carry it, and swims half under the water's surface (`water`). Birds sit on a bush, a finish post or a branch, or fly
  with their wings out; Reiger's feet grip the guitar's neck; a falling pot, sack, log or cheese lies where it landed;
  the open box's lid stands on its hinge; the mallet is in the mouse's paw; Anansi's web has threads to the trees; the
  windmills stand on a far bank, not on the water; the pole reaches the cradle; the giant's hands hold the stone; a
  net lies over the lion, not around him like a cage; the rope runs through the pullers' hands to the stone; the earth
  folk's hands hold their pans; the lion's paw the mouse stands on is his own leg; Pad dances on his legs; the baby's
  face shows over the cradle's rim (the hood hid it).
- **Things are their size.** A mouse is small next to an elephant; the earth folk are as big as their own door, and
  the farm is far off behind them; the children who wave at Beiaard are not bigger than his riders; Fenna's elephant is
  in a thought bubble, not on a cloud in the sky.
- **Text and picture agree.** De leeuw en de muis 1: the mouse runs over the lion's head (the text said nose), 2: the
  lion holds the mouse on his paw; Het Ros Beiaard 8: the brothers stroke him (they stood apart while the text said
  they hugged him). De schildpad en de haas and De berg en het muisje keep one blue bird each.
- **No filler.** Sparkles and hearts only where they mean something (an idea, the gold of Stavoren, the magic of
  Beiaard growing, a last page of friendship); the ones that just sat in the sky are gone.

**What the lint missed, found by eye (13 Dec 2026).** Mark's mail of 13 Dec 2026: "We zouden kijken naar visuele bugs.
Beiaard the horse, de broers zitten erin ipv erop gezadeld", and of Lotte at the window: "er is een zwevend raam". Both
had passed the scene lint of #349, which reads the scenes as data and cannot see a picture. Every page of every book (146)
was then rendered at phone size (`tools/verhalen_shots.py`), looked at one by one, and given to an independent second
reviewer (Gemini); both lists were merged and every real issue fixed:

- **Het Ros Beiaard 2-7**: the brothers sit *on* the horse: the body first, then one long blanket over its back, then each
  brother on top of it with his leg over the horse's side and his boot below the blanket (they were drawn sunk into the
  body, cut off at the waist, with no legs). Page 3: the stream runs under the horse in mid-leap (it ran in front of it).
- **De aardmannetjes 4**: Lotte's window is in the farmhouse's own timbered wall, which stands on the ground and runs out of
  the picture on both sides, under the eaves of the red roof, with two shutters; she stands inside, the sill in front of her.
- **The mice** stay as they were. #382 drew their raised arms over the head (dancing mice with arms up, the mallet in the
  paw, the box of Rijstbal 8 held up in two paws); Mark looked at it on accept and put them back the same day (13 Dec 2026:
  "alles goed behalve de muizenarmen. die waren voor eigenlijk beter"). The mouse of `art.js` is again exactly the one of
  before #382, and so is the box of Rijstbal 8; there is no rule for a mouse's arms.
- **De leeuw en de muis 4**: the net lies over the lion and hangs to the ground (it was a dome of ribs: a cage).
- **De vos**: the sitting fox's tail grows from its body (it hung beside it). **De reuzen 4**: the giant's arms reach its
  hands on the stone. **De hond en het bot 2-4**: the bridge rests on both banks. **Kinderdijk 2**: the cow's head shows;
  **9**: the stove pipe goes up to the ceiling. **De Kamper steur 2**: no fisher's foot under the boat; **7**: the splash is
  not cut by the water; **9**: the pancakes stand on a table, a plate's size, and the bunting hangs from two poles.
- Small ones: the mountain's snowcap stays on the mountain; the tortoise's shell lines stay on the shell; the window of the
  room keeps its frame over the hills in its pane; the ship of Stavoren 8, the cheese of De vos en de raaf 5 and the bird on
  the finish post are wholly in the picture and in front.

**The rules that came of it** (`tests/verhalen-scenes.test.js`): a thing on or held by another is drawn after it, unless it
sits in it (`in: true`, the fishers in their boat); a window seen from outside (`WALLED` in `scenes.js`) is in a wall that
stands on the ground and runs out of the picture on both sides, every part of it inside that wall; a horse's riders come
after its body and blanket, each with a leg over the side.

**Golden copies** (`tests/golden/verhalen/`, `tests/verhalen-golden.test.js`): a PNG of every page's picture (400 x 300) and
`scenes.json`, the hash of the SVG each was made from. `npm test` fails when a picture changes and its PNG is not made
again, so every change to a picture shows in the PR as a changed image: run
`timeout -s KILL 900 systemd-run --user --scope -q -p MemoryMax=2000M -p MemorySwapMax=0 uv run -q --with playwright==1.65.2 python tools/verhalen_shots.py --golden tests/golden/verhalen`
and look at what changed. `--out <dir>` renders each page as a phone shows it (390 px wide, the text under the picture),
for looking at a whole story or handing to a second reviewer.

**The guard** (`tests/verhalen-scenes.test.js`): every thing in a scene stands on the ground of its background, lies
in its water, or says in its options what holds it (`on: 'water' | 'air' | 'on' | 'held' | 'perch' | 'wall'`, with
`by` naming the holder; `scenes.js`). The backgrounds say where their ground, far ground, water, branch and wall are
(`FLOORS`, the same paths they fill); clouds, notes and hearts weigh nothing (`MARKS`); a thing may be in the air only
in a flying, jumping or falling pose; a thing on the far ground is drawn small (`FAR_SCALE`); a held pose without a
holder fails. Per story: one bird is one colour, the people are drawn from their cast and never coloured in a scene,
the mice and the earth folk keep their few colours. It cannot see whether a hand reaches a handle: that stays for the
eye, so a new scene is rendered and looked at before it ships.

## Pictures fixed on 22 Dec 2026 ('verhalen-kunst')

Mark's visual check of 22 Dec 2026 (mail 18:33, with screenshots): "Waar is de taart heen gegaan en waar kwam de kast
vandaan?" (De stadsmuis 4 to 5) and "Waarom heeft hij kont vleugels" (Het feest 4). Every page of every story was rendered
at 390x844 and looked at, by eye and by a second reviewer, for things that vanish or appear between pages in one place,
anatomy, detached parts and text about things not in the picture. Behind the release flag `'verhalen-kunst'` (`'test'`;
`KUNST_SCENES` in `scenes.js` replaces those pages while it is on; off, every picture exactly as before, the golden copies
unchanged):

- the flying heron's wings start at its shoulders, just behind the neck, not at its tail (Het feest 4 and 7, De kikkers 6);
- De stadsmuis 4 and 5: one room, the table with the cake and the treats and the cupboard by the wall on both pages;
- De berg en het muisje 1-3: the little door is in the mountain from the first page, shut until it opens on page 4;
- Het feest 5: the guitar Toad jumps out of lies under Toad (it stood by the parrot, as if it were the parrot's);
- De rollende rijstbal, deel 2, 6 and 7: the three boxes the neighbour looked at stay where they were (one was left);
- De Kamper steur 4 and 5: the fishers keep carrying the sturgeon on the pole until it goes into the river on page 7 (it
  swam in the river on page 4, was gone on page 5 and back on the pole on page 6).

## Pictures fixed on a second look, 23 Dec 2026 ('verhalen-kunst-2')

The check of 22 Dec 2026 left some doubtful pages as they were and noted them for Mark. His answer (mail of 22 Dec 2026)
was: "als we ze ontdekken, dan aanpakken? bij twijfel mij preview sturen". So they were looked at again and drawn again behind
the release flag `'verhalen-kunst-2'` (`'test'`). The flag is shared with Zo zit dat and Gevoelens, where the same check found
the last two items. `KUNST2_SCENES` in `scenes.js` replaces those pages while the flag is on. It builds on `'verhalen-kunst'`:
its pages also carry that flag's fixes, such as De berg's door. With the flag off, every picture is exactly as before and the
golden copies do not change.

- **De kikkers 1-6**: one pond. The three lily pads stay in the same places on every page, and the log stays in the water
  from page 2, where it falls in. On page 5 the frogs hide under the pads, with only their eyes showing over the edge.
- **Het kindje en de kat 3-4**: the cat sits on the cradle from the first time we see the cradle. Before, it appeared on
  page 5.
- **De berg en het muisje 1-5**: the pine stands on every page. The bird flies on page 2, sits on the pine while the
  mountain rumbles (pages 3-4) and flies again on page 5. The frog is there on page 4 too.
- **Anansi 3-9**: the tallest tree stands in one place from page 3 to page 8, and Ntikuma stays on the left. On page 8
  Anansi is still up the tree when the pot on his back cracks open (`spider` `pot: 'cracked'`). Before, the tree and the
  forest were gone on that page. On page 9 the empty pot lies by them.
- **The small flying bird** (De berg 2 and 5, De vos en de raaf 1): its wing rises from its shoulders, on top of the body
  behind the head. Before, it grew from the tail. A sitting bird (De schildpad en de haas 3 and 8) has a folded wing and a
  tail, and stays as it was.
- **Het vrouwtje van Stavoren 5**: the captain's bread is a thought, in a bubble. Before, a basket stood by him on that page
  only. On **page 9** the people stand to the left, so the sandbank with its grain shows.
- **De aardmannetjes 8-9**: the bowl stands on a stone step at the farmhouse door ("op de stoep"; `farmhouse` `step`).
- **Het Ros Beiaard 7**: "over velden en door dorpen": a village stands on the far field (background `village`).
- **De rollende rijstbal 2, 4, 5**: the old man's red bundle (he carries it on page 1) lies open on the grass by him, with a
  rice ball on it (`bundle`). The bush of page 3 stays on pages 4 and 5. **Deel 2, 3**: the pine stays.
- **Zo zit dat, Van graan tot brood 3** and **Gevoelens, "vlinder"**: drawn again in #522 (kneading hands in sleeves; the
  butterfly on Blokje's own hand), taken out again before the live on Mark's mail of 23 Dec 2026, 00:59: "Die kneedhanden zijn eng. Veel te lang. Beter voor. Vlinder snap ik nog niet? De rest goed werk. Mag live." Both are drawn as before, also with the flag
  on.

`'verhalen-kunst-2'` is `true` since that mail (on bazibo.nl with the promote after it).

Before/after pairs of every page are in Mark's preview folder (`~/.local/state/experiments/bazibo-visual-1223/`).
To render a flagged page yourself: `tools/verhalen_shots.py --out <dir> --flags verhalen-kunst,verhalen-kunst-2`.
For Mark's preview, because they are matters of taste: the kneading hands, Blokje's hand, and Anansi 8 now set up the tree.

## Later: true stories ("feitenverhaaltjes")

Mark's mail: "Als dat werkt, ook feitenverhaaltjes maken". The reader does not care what kind of story
it shows: a story is data (`stories.js`: an id, a place on the map and a number of pages), each page a
scene (`scenes.js`) and a text (`strings.js`). A true story is one more entry, its scenes and its
strings; a book "Echt gebeurd" (or "Weetjes") is one more entry in `SHELVES` (meta.js), `{ id: 'echt', stories:
[...] }`, with its name `verhalen.shelf.echt`, its colour in `bookTileSvg` and `npm run tiles`: the home
screen shows it as one more book, with its own story list. Facts need a source per page,
as Planeten's facts do.

## Rules and internals

- `meta.js`: the free part (`freeStories`). `stories.js` (pure): `STORIES`, `MAX_WORDS`, `turn` (never
  before the first page or past the end page), `swipeDir` (right to left is next), `nextStory`,
  `mapPin` (Natural Earth projection, checked against the oceans' points of Kaartpuzzel's map),
  `SHELVES` (re-exported from `meta.js`: the Boekenplank's books, each story in exactly one).
  `scenes.js`: every page's picture as data. `art.js`: the backgrounds and the things (hare, tortoise,
  spider, pot, mice, elephant, people, toad, heron, guitar, birds, trees and small marks), the cover,
  the map and the tile; no ids, `url(#)`, `<use>`, styles or text. `verhalen.js`: the screens.
- A new story: its entry in `STORIES` and in one book in `SHELVES` (and `meta.freeStories` only if Mark wants it free), its scenes
  `<id>.1` ... `<id>.<n>`, and `verhalen.<id>.title`, `.place`, `.from`, `.1` ... `.<n>` in all three
  languages. `tests/verhalen.test.js` fails on a missing text, a page over `MAX_WORDS`, a missing scene or
  thing, a pin off its continent, scary words, or a drawing against the house rules.
- Tests: `tests/verhalen-scenes.test.js` (nothing floats, the characters keep their colours, in front of what holds it, a
  window in a wall, riders on the horse: [Pictures that hold together](#pictures-that-hold-together));
  `tests/verhalen-golden.test.js` (a golden PNG of every picture, made again when it changes); `tests/verhalen.test.js` (the books: `booksShown` against every set of flags, the world always and the others
  only with their flag `true`, the same books as the reader's, each name in every language, each picture its first free
  story's cover, main.js's tile per book and no Verhalen tile, the website naming only books a player sees, also in
  `tests/site.test.js`; with Esopet: the flag, the seven fables in order, two free, every moral and source
  line in every language, gentle words, the booklet end page, the art's names, offline; with Rijstbal's song and part 2: the flag, off the shelf and texts as before, the song on
  its pages within 24 words, the gentle words, the dim dark burrow; with the Lage Landen shelf: the flag and `shelvesShown`, the free two, the
  map's projection against the pack's capitals, each pin inside its province and Dendermonde on the grey land
  of Flanders, the art's names, offline in `sw.js`); `back`, `i18n`, `release`; smoke part `verhalen` (`verhalen_lage_landen`:
  off one shelf; on the second shelf, its covers and fold, the offer, De Kamper steur by real swipes to the map,
  every page of the six at 360x640 and Het Ros Beiaard in English and German at 320x568; `verhalen_omusubi`: off
the story as before, on the cover of part 2, the song on the right pages by real swipes, all of part 2, axe, German at
320x568 and English at 844x390; `verhalen_esopet`: off no shelf, on its covers with the spine and the fold, the offer,
De hond en het bot by real swipes to the booklet and its moral, the end of the free part after De vos en de raaf,
every page of every fable at 360x640, German and English, axe; `verhalen_turns`: the picture, text box and bar in place on every page, no flash, the next
picture built ahead, two quick swipes, a press let go outside the page, reduced motion; `verhalen_books`: every book's flag on, the three books in order, each drawn as a book with its name and no lock,
  no Verhalen tile, each opening its own list and Terug home, at 390x844, 360x640, 320x568 in German, 844x390 in English,
  1080p with the large-screen tier and in the dark theme, axe; `verhalen_hidden`:
  nothing while the flag is off; `verhalen_flow`: the world's book alone in its own section Boekenplank right after Leren, the book's name in the bar, the covers and the fold, a story
  read to the end by real swipes, the arrows and the keys, the end page, Nog een verhaal, the offer at
  the end of the free part, the Android back, axe; `verhalen_layouts`: every page of a story at 360x640,
  320x568, 844x390, 768x1024 and on a 1080p touch display with the large-screen tier, nothing off
  screen and no sideways scroll, every story's end page).
