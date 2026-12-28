# Gevoelens (Feelings)

Recognising feelings, in `web/games/gevoelens/` (id `gevoelens`, in Leren, ages 3-10). Proposed to Mark
on 5 Dec 2026 and approved on 7 Dec 2026 ("Gevoelens en planeten mag altijd via accept"). Blokje, Bol
and Punt, Disco's three friends (the same friends as in Disco and Aankleden, drawn from `disco/art.js`),
show a feeling: blij, verdrietig, boos, bang, verrast or trots. The stories, helpers, mixed feelings and
thermometers are data in `rules.js`, with the rounds made from them (pure and tested); the friends'
faces and poses in `art.js`; the little story and helper pictures in `pics.js` (drawn by agy from our
brief, checked by hand); the screens in `gevoelens.js`.

- **More on the positive side** (Mark, 8 Dec 2026: "Gevoelens overal mogen iets meer op het positieve, ratio
  2:1, anders kan een kind verdrietig worden als die telkens herinnerd wordt aan sad stuff"). Every round has
  at least two nice feeling moments (blij, trots, verrast, rustig; the surprises in this game are all nice
  ones) for every difficult one (verdrietig, boos, bang). It never has two difficult moments in a row, and it
  starts and ends with something nice. A round now has 6 stories (`ROUND_LEN`), each with a set mood
  (`TIERS[tier].moods`):
  - 3-5: four nice and two difficult;
  - 6-7: a face, then what helps (always a difficult feeling, which ends with the friend calm), a word, a
    face, a word for a difficult face, a face (four and two);
  - 8-10: a nice thermometer, a mixed story, a face, a mixed story, a thermometer, a face. A round either
    takes a difficult thermometer, and then both mixed stories hold two nice feelings (nine and three), or
    it takes only nice thermometers with mixed stories of one nice and one difficult feeling (ten and two).

  A thermometer counts as three moments (three little stories) and a mixed story as its two feelings
  (`moments`, `balance`). The tests check this for every menu round and 200 seeds per tier.

  The pool leans the same way: 18 nice stories against 9 difficult ones. The eight new nice stories are
  soap bubbles, a kite, a family game, a sandcastle built alone, tying shoelaces alone for the first time,
  snow overnight, a butterfly on a hand and a letter in the letterbox. There are also two mixed stories of
  two nice feelings (a surprise party: verrast and blij; the swimming certificate: blij and trots) and a
  thermometer of surprise (a rainbow, a present out of nowhere, a surprise party). The new pictures were
  drawn by agy in the house style and checked by hand. The mixed story of two difficult feelings (losing a
  game at the very end) is gone; its picture now goes with the family game.
- 3-5 (free): a tiny picture story ("Het ijsje van Bol valt op de grond") and three faces (four with oké, below) of that
  friend, each with its word: which face fits? Then the friend shows the feeling and one calm line says
  why ("Een ijsje dat valt, dat is jammer").
- 6-7: the same with four faces; the word that fits a face (the line after names what shows it: "Zie
  je de traan en de mond naar beneden?"); and **what helps** when a friend is sad, angry or scared:
  three helpers (a hug, telling someone what happened, breathing slowly, counting to five, a quiet spot,
  squeezing a pillow, holding someone's hand, switching on the light (only in the dark), asking what
  is happening...).
  Every helper offered helps, so whatever the child picks is good: the friend calms down and a line
  says why it helps.
- 8-10: **two feelings at once** (moving house: blij and verdrietig; the high diving board: bang and
  trots) — pick both; and the **feelings thermometer**: three little stories of one feeling (a pencil
  breaks, someone pushes in, a tower knocked over on purpose) put from "een beetje" to "heel erg";
  after it: "Een klein gevoel of een groot gevoel: ze mogen er allemaal zijn. Bij een groot gevoel helpt
  het om eerst rustig te worden."
- **Calm and never wrong.** A face that does not fit the story only rests (greyed, the word in the quiet
  ink) with "Kijk nog eens naar het plaatje"; after two tries, or once only the face that fits is left,
  it glows ("zo voelen de meeste kinderen zich dan"). Oké is the one exception: it is always good (below). A mixed story gives its own hint first ("Wat is
  fijn aan verhuizen, en wat is jammer?"). Nothing is counted: every finished round gets its three stars,
  progress only. The thermometer says "Iedereen voelt het een beetje anders". The child sets the pace
  with Verder; there is no clock. No voice; the shell's sounds.
- Feelings that lie close together (blij and trots, blij and verrast, bang and verrast, boos and
  verdrietig) never stand side by side when one face must fit; a mixed story never offers a feeling
  that would also fit for some children (`away`), so every face on screen is clearly in or out.
- The stories ask how a friend feels, never how the child feels.
- **Privacy.** Nothing about how the child feels, or which face or helper the child picked, is ever
  stored or sent: the answers live in the round in hand (memory) only. Saved under `games.gevoelens`:
  stars per round and the how-to cards seen, nothing else (`tests/gevoelens.test.js` checks every save
  call in the game and that its folder has no storage, network or analytics of its own).
- For everyone: never "jongens" or "meisjes", never "zijn" or "haar" for a friend, in English the name
  and never he or she (tested).
- Screen readers: in the word question the friend is a picture that says what it shows ("Bol: een traan en
  de mond naar beneden"), never the feeling's name; every option is a button named by its word (the face is `aria-hidden`), the mixed
  faces have `aria-pressed`, the line under the HUD is `aria-live`, the thermometer says how far it is
  filled; reduced motion: no glow pulse and no pop-in.
- **Hoe voel jij je vandaag?** (Mark, 7 Dec 2026: "misschien een vraag hoe ze zich voelen vandaag? Goed
  voor eigen herkenning? we doen er verder niets mee"), free, the first card of the menu: six faces of Bol
  and "Liever niet". A pick shows Bol with the same feeling and one kind line (for sad, angry and scared a
  gentle idea: a hug, breathing slowly, talking to someone you trust). A mirror moment only: the pick is
  never stored or sent, not even in the game's memory after the card (`extras.js`; the test reads the
  click handler, the smoke test compares the whole save before and after).
- **Teken een gevoel** (Mark: "we kunnen ook een smiley doen en dat het kind de emotie tekent"), free: an
  empty yellow smiley with its outline on Tekenen's drawing model (`tekenen/drawing.js`, `render.js`),
  four crayons, Eentje terug, Opnieuw; the child picks a feeling and draws the face; Klaar shows the
  drawing beside Bol with that feeling. **The drawing is never judged** (Mark, 8 Dec 2026: "De self-draw
  herkent niets ... een super happy gezicht en sad kiezen zegt hij: ja, dat is een sad gezichtje... dan de
  controle niet doen"). There is no recognition and nothing reads the drawing. The card says "Dankjewel!" and "Je koos verdrietig. Iedereen tekent het anders!", with Bol beside the drawing
  showing the feeling the child chose (the test checks that `extras.js` reads no pixels and that the
  title never names a feeling). Where the child picks a face (here and in Hoe voel jij je vandaag?) the nice
  feelings come first (`PICK_ORDER`), but all six stay, so a child who feels sad can say so. Gone when the child leaves, unless the child taps "Bewaar bij mijn
  tekeningen": then it is an ordinary drawing in Tekenen's album (Tekenen's own limits; the feeling is not
  saved with it).
- **Oké** (Mark's mail, 9 Dec 2026: "Kind vroeg ook om een ok-emotie als keuze. denk wel een goede in het
  gevoelens-spelletje voor age 4-5"; release flag `gevoelens-ok`, `true` since Mark's "Alles goed zo. Mag live allemaal." (mail of 11 Dec 2026, 11:04); `'test'` before). "Gewoon oké" (EN "okay", DE
  "ganz okay") is a seventh face in Hoe voel jij je vandaag? and Teken een gevoel: open eyes, soft brows,
  light cheeks and a small, flat, gentle smile, drawn in code like the other faces (`art.js`
  `feelingFace('oke')`). It sits after the nice faces and before the difficult ones (`PICK_ORDER_OK`:
  blij, trots, verrast, oké, verdrietig, boos, bang); on a phone the faces stand four over three. Bol's
  line: "Bol voelt zich ook gewoon oké. Een gewone dag is ook fijn." The pick is a mirror moment like the
  others: never stored or sent.

  **Oké in the rounds** (Mark's reply, 9 Dec 2026, 13:01: "Ik bedoelde een vierde optie bij de spelletjes
  zelf"; the same flag `gevoelens-ok`). In 3-5 every picture story shows four faces: the three of before
  plus oké, at a random place (so the place says nothing), two by two on a phone. Oké is the face that fits
  four new **ordinary moments** (`OK_STORIES`), each said to be everyday in the story itself:
  - "Bol wacht op de bus, zoals elke ochtend." (a bus stop with its shelter)
  - "Punt poetst de tanden, zoals elke avond." (a toothbrush, a cup, the paste)
  - "Blokje doet de jas aan, zoals elke dag." (a coat on its hook)
  - "Bol wast de handen voor het eten, zoals altijd." (a tap over a basin, a bar of soap)

  After oké the friend shows the oké face and the line is "Ja, Bol voelt zich oké. Er gebeurt niks
  bijzonders. Dat voelt vaak gewoon oké." (one line for all four; EN "Nothing special is happening. That
  often just feels okay.", DE "Es passiert nichts Besonderes. Das fühlt sich oft einfach ganz okay an.";
  since 10 Dec 2026 without "je", see below). The
  stories say "de tanden", "de jas" (never "zijn" or "haar", in English "their"). The pictures are drawn in
  code in the style of the others (agy was logged out), checked by hand next to the friends.

  So the face that fits stays clear: an oké story never shows blij or trots beside oké (`OK_AWAY`: a smile,
  and doing something alone can feel proud), only three of verdrietig, boos, bang and verrast. Oké itself
  is drawn calm and flat (open eyes, soft brows, a short flat mouth) next to blij's big curved smile with
  round cheeks.

  **Oké is altijd goed: een veilige keuze, we dwingen geen gevoel af (Mark, 9 Dec 2026).** His mail of
  18:17: "Nee, de okay optie moet altijd geaccepteerd worden. het is een safe-space voor die kleine. Iemand
  die zijn gevoelens niet anders kan uitdrukken, mag dat. Anders verplichten we tot een emotie, snap je?"
  So in every story where oké is a face (every 3-5 story with the flag), sad, angry and scary ones too, a
  tap on oké ends the question like the face that fits (`okAlways`, `accepted` in `rules.js`): it never
  rests or greys, there is no "Kijk nog eens", no glow and no "zo voelen de meeste kinderen zich dan"
  afterwards. Oké stays lit, the friend shows the oké face (never a hint of another feeling), and the line is
  "Oké is ook goed. Iedereen mag zich gewoon oké voelen." (EN "Okay is fine too. It is alright to just feel
  okay.", DE "Ganz okay ist auch gut. Jeder darf sich einfach ganz okay fühlen."). In its own ordinary-moment stories
  the line stays Bol's line above. The round goes on with Verder; the story counts for the dots and the
  stars like any answer that fits, so a child who picks oké every time finishes every round with its three
  stars (tested). The other faces keep their behaviour: the face that fits ends the question, a face that
  does not fit rests with "Kijk nog eens naar het plaatje", and after two of those the face most children
  name glows (oké, tapped then, still ends it). What glows (`expected`) is still that face, never oké. As
  ever, the pick is never stored or sent.

  **One oké story a round** (the menu rounds take them in turn, so all four come up), in a nice slot that is not the first or the last story, so a round still
  starts and ends with a real nice moment. For 2:1 oké counts on the nice side (`POSITIVE`), so the
  balance stays four nice and two difficult, never two difficult in a row (tested over every menu round and
  200 seeds, and 300 seeds per tier played to the end with the flag on).

  **6-7 and 8-10 stay as they are.** They already show four faces (and the mixed stories four), so there is
  no three-face question to add oké to; a fifth face would not fit on a phone, and their words, helpers,
  mixed stories and thermometers have no ordinary moment where oké would read naturally. With the flag on
  their rounds are the same as without it (tested), and oké is never a face there.

  The flag off: the rounds of before, the same seed giving the same round (a hash of every menu round and
  200 seeds per tier, taken before this change, is checked). One thing changes for everyone on short
  upright phones (320x568): four faces two by two (6-7, 8-10 and the mixed stories too) are drawn a little
  smaller and the options stand 8 px apart, so a long line after a story, the story card, the faces and
  Verder fit without scrolling. `gevoelens-ok live` puts both on
  for players: the seventh face in the two corners and oké in the 3-5 rounds.
- **About someone, never about the child** (Mark's mail of 10 Dec 2026, 08:44: "bij omgevallen blokjes
  staat er can make [you] really angry. beter ipv you gewoon someone zeggen"). Since #239 the questions are
  about a friend; now the lines around a story are too. The tower's line is "Als iemand expres een toren
  omgooit, kan dat iemand heel boos maken." (EN "... it can make someone really angry.", DE "... kann das
  jemanden richtig wütend machen."), and every line after a story, every hint, thermometer story, helper's
  line and answer speaks about someone, the friend by name ("Hoe voelt Bol zich vóór de sprong?", "Een
  verrassingsfeest, helemaal voor Blokje") or no one ("In het donker is niet te zien wat er is"), never
  "je", "you" or "du" (`tests/gevoelens-meer.test.js` reads them all in three languages). The how-to cards
  ("En als iemand zich zo voelt", "Soms voelt iemand twee dingen tegelijk") too. Not changed: the free
  corners Hoe voel jij je vandaag? and Teken een gevoel, which are the child's own moment, and the lines
  that tell the child what to do or look at ("Zie je de traan?", "kies ze allebei"). No flag: a fix.
- **More than one face fits** (the same mail: "Het kindje heeft net gekozen voor ik voel me ok. daarna
  surprised (wat ook een legitieme reactie is)"; release flag `gevoelens-meer`, live for players since Mark's "ja, live" of 10 Dec 2026, 11:28). Each story lists
  the other feelings that fit it for some children too (`also` in `STORIES`, added conservatively, two at
  most): sudden things can surprise (the tower knocked over: boos, verdrietig, verrast; the ice cream, the
  balloon, the cuddly toy grabbed: verrast), a sad or angry moment is often both, a nice surprise or a thing
  done yourself also makes happy. With the flag on a face question carries that list and a tap on one of
  them is accepted like the face that fits (`alsoFits`, `accepted`): never greyed, the line "Ja, dat kan
  ook! Blokje is verrast. Iedereen voelt het een beetje anders." (EN "Yes, that works too! ...", DE "Ja, das
  kann auch sein! ..."), the friend shows that face, Verder. Everything else stays: what glows after two
  tries is the face most children name (`expected`; a face that fits for some children still counts as
  left, so one miss never brings the glow), the 2:1 rule counts that face, oké stays always good,
  the faces that do not fit rest, and nothing is stored. The rounds do not change (the same seed gives the
  same round, only `also` is added), so a feeling close to the one that fits (`CLOSE`: boos and verdrietig,
  blij and verrast or trots, bang and verrast) is listed but still never on screen beside it; in practice
  verrast in the ice cream, balloon, tower and grabbed-toy stories is what a child can now pick. Round t1-3
  on the acceptance site has the tower with verrast (smoke part `gevoelens-meer`). 6-7 and 8-10: the same
  for their face questions; their words, helpers, mixed stories and thermometers are unchanged.
  Live: `gevoelens-meer` is `true` (#305), for players with the next promote; `kill=gevoelens-meer`
  (promote.yml) switches it off in minutes. It does not depend on `gevoelens-ok` (`true` too since 11 Dec 2026):
  `tests/gevoelens.solvable.test.js` plays every round with each of the four combinations. Without oké
  (what players had before 11 Dec 2026, and after a kill of `gevoelens-ok`) a face that fits too is on screen only in 3-5: in menu round t1-1 (the tower and the
  balloon, verrast) and in about 40% of the random rounds; in 6-7 and 8-10 the faces close to the one that
  fits never stand beside it, so there it does not show yet.
- Rounds of 6 stories, 6 rounds per age. Free: 3-5 (`meta.freeTiers`); the full version adds 6-7 and
  8-10.
- Release flag `gevoelens`: `true` since Mark's "Als je deze verwerkt, mag het door" (8 Dec 2026, #255).

Tests: `tests/gevoelens.test.js` (data, words in both languages, 200 seeds per tier, a tap, the drawings,
the free part, a transfer, privacy), `tests/gevoelens-ok.test.js` (oké: the pick screens, the oké stories,
four faces and one oké story a round in 3-5 over every menu round and 200 seeds, oké accepted in every
story and every round finished by oké alone, the other faces as before, 6-7 and 8-10 unchanged),
`tests/gevoelens.solvable.test.js` (every menu round and 300 seeded rounds per tier played to the end
through `choose`, with the flags off and on, with `gevoelens-ok` on also by always picking oké, with
`gevoelens-meer` on also by every other face that fits), `tests/gevoelens-meer.test.js` (the other faces:
valid, the rounds unchanged, accepted straight away and after a miss, the glow still on the face most
children name; the lines never "je", "you" or "du"), smoke part `gevoelens` (with `gevoelens_ok`,
`gevoelens_ok_rounds` and `gevoelens_meer`).

The butterfly story ("Er landt opeens een vlinder op de hand van Blokje"): #522 drew the butterfly on Blokje's own round hand
behind `'verhalen-kunst-2'`; it was taken out again before that flag went live (Mark's mail of 23 Dec 2026, 00:59: "Vlinder
snap ik nog niet?"), so the picture is as `pics.js` draws it, with the flag on or off
([Verhalen](verhalen.md#pictures-fixed-on-a-second-look-23-dec-2026-verhalen-kunst-2)).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Emotional understanding: which face fits a little story, what helps, two feelings at once.
- **Secondary:** Vocabulary for feelings: naming feelings of a friend.
- **EF:** not trained (social-emotional): talking about feelings supports self-regulation, but the game asks no EF; its own rules (oké is always right, stars always 3) keep it that way.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Gevoelens (Feelings, id `gevoelens`, in Leren; proposed 5 Dec 2026, Mark 7 Dec 2026: "Gevoelens en planeten
mag altijd via accept"): Disco's three friends (bodies, colours and legs from `disco/art.js`) show blij,
verdrietig, boos, bang, verrast or trots, each with its own face and pose (`art.js` `friendSvg`, `headSvg`,
`feelingFace`; `rustig` after something helps). The data and rounds are pure in `rules.js`: `STORIES` (a friend,
a picture, the feeling most children name), `HELPERS` (only for verdrietig, boos and bang; every helper offered
helps, so any pick is good), `MIXED` (two feelings at once; `away` lists feelings that fit for some children and
are never offered), `METERS` (three stories of one feeling from a little to a lot); `CLOSE` pairs never stand
side by side as options; `choose` never counts anything, after `MAX_TRIES` (2), or once only what fits is left, what fits glows; oké, where it is a face (3-5 with `gevoelens-ok`), is always accepted (`okAlways`, `accepted`; Mark, 9 Dec 2026: a safe choice, never a hint); `starsFor` is
always 3 (progress only). More on the positive side (Mark, 8 Dec 2026, "ratio 2:1"): a round has 6 stories,
each with a mood from `TIERS[tier].moods`, so it holds at least two nice moments (blij, trots, verrast,
rustig) for every difficult one (verdrietig, boos, bang). It never has two difficult moments in a row and
it starts and ends nice. A thermometer counts as three moments (`moments`, `balance`, tested over every
round). The pool has twice as many nice stories as difficult ones. The child goes on with Verder, never by a clock. The story and helper pictures are
drawn by agy in `pics.js`; a new story needs an entry, a picture, `gevoelens.story.<id>` and `gevoelens.why.<id>`
in both languages and must pass `tests/gevoelens.test.js`. Questions are about a friend, never about the child, and so is every line around a story (no "je", "you" or "du"; Mark, 10 Dec 2026; `tests/gevoelens-meer.test.js`).
**Nothing about how the child feels, or what the child picked, is stored or sent**: saved are only `stars` and
`howSeen`; the test reads every `store.` call in `gevoelens.js` and fails on browser storage,
network or analytics in the folder. Never "zijn"/"haar"/he/she for a friend (tested). Free: t1. Release flag
`gevoelens` (`'test'`). Smoke part `gevoelens`. Two free corners above the rounds (`extras.js`, Mark 7 Dec 2026):
"Hoe voel jij je vandaag?" (a mirror moment; the pick is never stored, sent or kept after its card: the test reads
its click handler) and "Teken een gevoel" (an empty smiley on Tekenen's drawing model; dropped on leaving unless the
child keeps it in Tekenen's album with `saveDrawing`, never with the feeling). The drawing is never judged or
recognised (Mark, 8 Dec 2026): the card thanks the child and names the feeling the child chose. Nothing in
`extras.js` reads its pixels (tested). One tile: Mark sees one emotion game.
