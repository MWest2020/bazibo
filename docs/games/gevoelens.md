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
- 3-5 (free): a tiny picture story ("Het ijsje van Bol valt op de grond") and three faces of that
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
  it glows ("zo voelen de meeste kinderen zich dan"). A mixed story gives its own hint first ("Wat is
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
  gevoelens-spelletje voor age 4-5"; release flag `gevoelens-ok`, `'test'`). "Gewoon oké" (EN "okay", DE
  "ganz okay") is a seventh face in Hoe voel jij je vandaag? and Teken een gevoel: open eyes, soft brows,
  light cheeks and a small, flat, gentle smile, drawn in code like the other faces (`art.js`
  `feelingFace('oke')`). It sits after the nice faces and before the difficult ones (`PICK_ORDER_OK`:
  blij, trots, verrast, oké, verdrietig, boos, bang); on a phone the faces stand four over three. Bol's
  line: "Bol voelt zich ook gewoon oké. Een gewone dag is ook fijn." The pick is a mirror moment like the
  others: never stored or sent.

  Oké is **not** a feeling of the picture stories. A story's face must clearly fit, so that most children
  name the same one. An ordinary moment that feels "oké" lies too close to blij for that, and Bol would
  then sometimes "not fit" for a child who sees it as happy. So `OK` is not in `FEELINGS` and never an
  option in a round. **For the 2:1 rule oké counts on the nice side** (`POSITIVE`, like rustig: neutral and
  calm, never a difficult feeling). Because it only appears where the child picks a face for itself, the
  balance of every round stays as it was (tested).
- Rounds of 6 stories, 6 rounds per age. Free: 3-5 (`meta.freeTiers`); the full version adds 6-7 and
  8-10.
- Release flag `gevoelens` (`'test'` in `web/js/release.js`): on the acceptance site and in the PR
  previews, off for players until Mark says "live".

Tests: `tests/gevoelens.test.js` (data, words in both languages, 200 seeds per tier, a tap, the drawings,
the free part, a transfer, privacy), `tests/gevoelens.solvable.test.js` (every menu round and 300 seeded
rounds per tier played to the end through `choose`), smoke part `gevoelens`.
