# Home sections, December 2026: splitting Leren and Creatief

A design proposal, nothing built for players. Mark's chat of 24 Dec 2026:

> "ik denk dat alles met tekenen in bazibo een aparte sectie moet worden? niet enkel creatieve? en kan een ouder de
> sectie al ordenen?"
>
> "misschien andere secties ook onderzoeken op splitsing? learning is nu ook wat mengelmoesje"

The Tekenen section and the parents' ordering are being built separately (behind flags, with a data-driven
game-to-section table). This page looks at **all** the sections: what goes where, how many sections a phone home screen
can carry, the colours and marks, and how the age filter and Mijn spelletjes behave with the split. Mockups of the
recommended option are in [design/mockups-2026-12-sections/](../design/mockups-2026-12-sections/). The names and the
visual feel came from the Fable model; agy (Gemini) critiqued the split from a Dutch teacher's and parent's point of view
([below](#critique-by-agy)).

![The home at 390x844, recommended split](../design/mockups-2026-12-sections/home-390x844.png)

## Where we are

Six sections today (`GROUPS` in `web/js/games.js`), each game picks one with `group` in its `meta.js`:

| Section | Tiles | What is in it |
|---|---|---|
| Leren | 16 | clock, letters, maths, money, maps, planets, rubbish, kitchen, feelings, patterns, code, dots, geoboard, colour fair: a mixed bag |
| Boekenplank | 5 | three story books, Dierenweetjes, Zo zit dat (all free) |
| Puzzels | 13 | picture puzzles, logic puzzles and two word games |
| Bordspellen | 9 | board and card games against the computer or together |
| Creatief | 14 (13 in the apps) | drawing, music, dress-up, garden, play spot, parrot, mirror, calm table |
| Actie | 5 | bubbles, snake, blocks, hockey, move disco |

Leren and Creatief each hold three different kinds of thing. A parent looking for "something with sums" or "something
to draw" has to read 16 or 14 tile names. Puzzels hides the word games, which a parent looks for under language.

## 1. The recommended split: ten sections

| # | Section (NL / EN) | Games, in tile order | Tiles | Ages |
|---|---|---|---|---|
| 1 | **Rekenen** / Numbers | Klok kijken, Kangoeroe, Tafels, Winkeltje, Kralenketting, Elastiekjesbord | 6 | 3-10 |
| 2 | **Taal** / Words | Letters, Egeltje, Woordzoeker, Zweedse puzzel | 4 | 4-10 |
| 3 | **Wereld** / Our world | Kaartpuzzel, Planeten, Afval sorteren, Keukentje, Gevoelens | 5 | 3-12 |
| 4 | **Boekenplank** / Bookshelf | De wereld, Uit de Lage Landen, Esopet, Dierenweetjes, Zo zit dat | 5 | 3-10 |
| 5 | **Puzzels** / Puzzles | Legpuzzel, Paartjes, Verstoppertje, Zoek de verschillen, Schuifpuzzel, Kleurenkermis, Picturedoku, Treintje, Mollentuin, Limonade, Groeitegels, Code, Dogudoku | 13 | 3-10 |
| 6 | **Bordspellen** / Board games | Vier op een rij, Dammen, Tijgers en geitjes, Kamertje verhuren, Schaken, Ganzenbord, Ludo, Kwartet, Steen papier schaar | 9 | 3+ |
| 7 | **Tekenen** / Drawing | Tekenen, Leren tekenen, Kleurplaten, Verf mengen, Verbind de puntjes | 5 | 3-10 |
| 8 | **Muziek** / Music | Piano, Drumstel, DJ-set, Disco, Beweegdisco | 5 | 3+ |
| 9 | **Vrij spelen** / Just play | Aankleden, Speelplek, Mijn tuintje, Papegaai, Rusttafel, Lachspiegel | 6 (4 live in the apps) | 3+ |
| 10 | **Actie** / Action | Blokkenregen, Bubbels schieten, Glijhockey, Slangetje | 4 | 3+ |

All 60 games are placed exactly once (checked against `web/games/*/meta.js`). The default order keeps "learning first
for the teachers" (Bazibo 2.0, v2-proposal.md): the three school sections, the books, then the play sections.

### Why each section

- **Rekenen.** Dutch school's rekenen-wiskunde, including what kleuters do before sums: patterns (Kralenketting) and
  shapes, mirroring and corners (Elastiekjesbord) are part of it (agy agreed). Winkeltje is money, Klok is time.
- **Taal.** Letters and words. The two word games leave Puzzels: a parent looks for them under language. Egeltje goes
  here because its first and main mode is the alphabet and words (it also has numbers in order).
- **Wereld.** The world around the child: maps, the solar system, rubbish, food, and Gevoelens. Gevoelens is the one
  game for sociaal-emotionele ontwikkeling; alone it would be a section of one tile, and "Wereld" (short for wereldoriëntatie) is wide enough to
  hold "what happens inside you" next to "what happens around you" ([borderline](#borderline-games-and-the-call-made)).
- **Boekenplank.** Unchanged: Mark's own section (10 Dec 2026), all free, the brand violet and the three-books mark.
  It stays apart from Taal: reading for pleasure, free, and a parent may want only the books on at bedtime.
- **Puzzels.** Every puzzle in one place, now without the word games, with Code and Kleurenkermis from Leren: both are
  thinking puzzles more than school subjects (Code is computational thinking: arrows, loops; Kleurenkermis trains
  looking carefully and not being fooled). The order inside goes from looking (jigsaw, pairs, hide and seek) to
  thinking (picture sudoku, train, moles, lemonade, grow tiles, code, Dogudoku), so the youngest find theirs first.
- **Bordspellen.** Unchanged. Nine tiles make three tidy rows on a phone.
- **Tekenen.** Mark's wish, the same five as the Tekenen section being built: free drawing, the drawing lessons,
  colouring pages, mixing paint and connect-the-dots (which ends in colouring the picture).
- **Muziek.** The instruments, the DJ-set and both discos. Beweegdisco leaves Actie: it is dancing to music
  (kunstzinnige oriëntatie and bewegingsonderwijs both), and a parent who switches off the arcade games keeps it.
- **Vrij spelen.** The toys without a goal: dress-up, the play spot, the garden, the parrot, the calm table and the
  funny mirror. "Vrij spel" is the word kleuterleidsters use for it. Papegaai and Lachspiegel are silly rather than
  pretend, but they share the point: no level, no stars, just play.
- **Actie.** The four arcade games that are left, all calm by the hard rules (one pace, never faster).

### How many sections a phone carries

Ten is the recommendation; eleven is the most we would go. The argument:

- **Space is not the limit.** A section costs one header line (about 40 px) and its padding; the home is a scrolling
  list either way (about 25 rows of tiles on a 390 px phone). Ten sections instead of six add roughly one screen of
  scrolling in total, spread over the whole list.
- **Scanning is the limit.** The headers are the table of contents. With ten, every header names one kind of thing a
  parent recognises from school or home; past about ten, headers start to look alike (Denkpuzzels, Kijkpuzzels,
  Denkspellen) and a parent reads names again instead of headers.
- **The parents' screen** (Onderdelen op het beginscherm) gets one switch per section: ten switches still fit on two
  phone screens, and switching off "Actie" or "Muziek" now means something precise.
- **No tiny sections.** The smallest has four tiles (Taal, Actie); a section of one or two would look like a mistake.
  On a phone 4 tiles are two rows of two, 5 are 3 + 2, 6 are 3 + 3 (the home grid's balanced rows, `home-grid.js`).

### Age filter and Mijn spelletjes

- **Leeftijden** (3-5, 6-7, 8+) hardly changes the home: nearly every game spans 3-10 and its levels do the work inside
  the menu. Counted with `ages.js`: the only tiles that drop are Tafels for 3-5 (Rekenen 6 → 5), Letters and
  Verstoppertje for 8+ (Taal 4 → 3, Puzzels 13 → 12). No section gets thin or empty in any band.
- **Languages without words** are the real edge case. In a language whose word games wait for their words (French live
  without `woorden-fr`, Spanish; Czech, Swedish and Turkish on the preview), Letters, Woordzoeker and Zweedse puzzel have
  no tile, so **Taal would be Egeltje alone**. The rule we propose: a section with fewer than three visible tiles folds
  into the section its table names as `fold` (Taal → Puzzels), and its header is not shown. In Dutch, English and
  German nothing folds. The same rule protects any later combination of a parent's ages and a short section.
- **Mijn spelletjes** stays the first section, above all others, and is not affected: its copies follow the tiles. A
  starred game keeps its star when it moves to another section (favourites are game ids, not sections).
- **Onderdelen op het beginscherm**: a parent who has switched off an old section today must not see it come back.
  Stored ids map forward once: `learning` off → Rekenen, Taal and Wereld off; `creative` off → Tekenen, Muziek and
  Vrij spelen off; `puzzles`, `board`, `books` and `action` keep their ids (Actie loses Beweegdisco, which follows its new
  section Muziek). The new parent ordering stores section ids too, so it should ship with the new ids or map them the
  same way.

### Borderline games and the call made

| Game | Could go | Call | Why |
|---|---|---|---|
| Gevoelens | its own section, Vrij spelen | Wereld | a section of one tile is not worth it; it is a game with stories and stars, not free play |
| Egeltje | Rekenen (numbers in order) | Taal | its first tier is the alphabet, then words; numbers come later |
| Kralenketting, Elastiekjesbord | Puzzels | Rekenen | patterns and shapes are kleuter rekenen in Dutch school; they keep Rekenen full for the youngest |
| Code | a section Programmeren | Puzzels | one tile alone; computational thinking sits well with logic puzzles |
| Kleurenkermis | Taal (the 6-7 tier reads colour words), Actie (its race) | Puzzels | for 3-5 and 8+ it is looking and not being fooled; the race is opt-in |
| Verbind de puntjes | Rekenen (counting) | Tekenen | it ends in a drawing to colour; the Tekenen section being built has it |
| Beweegdisco | Actie | Muziek | dancing to music; it stays on when the arcade games are off |
| Papegaai | Muziek | Vrij spelen | a voice toy, not an instrument |
| Winkeltje | Wereld (daily life) | Rekenen | the play is counting and paying |
| Groeitegels | Rekenen (numbers up to 256) | Puzzels | the play is sliding and merging; the numbers are the reward |

## 2. The alternatives

| Option | Sections | What changes compared with the recommendation |
|---|---|---|
| **klein** | 8 | Rekenen and Taal are one section, "Rekenen en taal" (10); Muziek and Vrij spelen stay one section "Creatief" (10); Beweegdisco stays in Actie. Only Mark's two asks, nothing more. |
| **aanbevolen** | 10 | This page. |
| **groot** | 11 | Puzzels split in two: Denkpuzzels (Picturedoku, Treintje, Mollentuin, Limonade, Groeitegels, Code, Dogudoku, Kleurenkermis: 8) and Kijkpuzzels (Legpuzzel, Paartjes, Verstoppertje, Zoek de verschillen, Schuifpuzzel: 5). |

Considered and left out: splitting Bordspellen into strategy (Dammen, Schaken, Tijgers en geitjes, Vier op een rij,
Kamertje verhuren) and family games (Ganzenbord, Ludo, Kwartet, Steen papier schaar). Nine tiles are three tidy rows,
and parents look for "a board game", not for a kind of board game.

**Recommendation: aanbevolen (10).** It answers both of Mark's asks (Tekenen apart, Leren no longer a mixed bag), every
section is one thing a parent can name, and it stays at ten. "groot" splits Puzzels on a line parents do not draw
themselves (agy: "Kijkpuzzels" sounds invented and a jigsaw is not a looking game); "klein" keeps two mixed bags
(Rekenen en taal, Creatief) of ten each.

## 3. Colours and marks

![Colours and marks, light and dark, and the marks at 110, 48 and 26 px](../design/mockups-2026-12-sections/colours-and-marks.png)

**The logo ring stays as it is.** Its five scraps are the five families of play (board, action, puzzles, learning,
creative) and Boekenplank stays violet outside it, so the logo, the icon and the store set do not change. Ten sections
become ten marks, not ten logo colours.

**Families with a nuance.** The first section of a family keeps the family's exact colour (Rekenen ochre, Puzzels teal,
Tekenen pink; Bordspellen and Actie unchanged). Its siblings get a nuance one step round the colour wheel, each with its
own accent, tint and ink in the light and the dark look: Taal cinnamon, Wereld olive, Muziek orchid, Vrij spelen rose.
Without the nuance three ochre cards and three pink cards would stack on the home and read as the old mixed bag again;
with it neighbours differ visibly while each stays nearer its family than any other colour.

| Section | Light acc / tint / ink | Dark acc / tint / ink | Light: acc on white / on paper / ink on tint |
|---|---|---|---|
| Rekenen | `#b97f0a` `#f7edd4` `#7d5606` (today's Leren) | `#d9a234` `#3a2e14` `#f3cf86` | 3.44 / 3.22 / 5.62 |
| Taal | `#b9742c` `#fbe7d5` `#824c16` | `#dd9850` `#3d2616` `#f6c6a0` | 3.75 / 3.51 / 5.84 |
| Wereld | `#8b8e1c` `#edf1d0` `#5c5f0c` | `#b3b548` `#2f3013` `#dcdd94` | 3.51 / 3.29 / 5.84 |
| Boekenplank | today's brand violet | today's | 7.16 / 6.71 / 8.71 |
| Puzzels | `#2a8f88` `#e2f1ef` `#1d6b66` (today's) | today's | 3.90 / 3.65 / 5.40 |
| Bordspellen | today's terracotta | today's | 3.55 / 3.32 / 5.35 |
| Tekenen | `#c8508a` `#fae4ef` `#993963` (today's Creatief) | today's | 4.23 / 3.96 / 5.58 |
| Muziek | `#b257b4` `#f4e4f7` `#843a87` | `#cf87d6` `#351e3b` `#ebbcf0` | 4.27 / 4.00 / 5.89 |
| Vrij spelen | `#d4526c` `#fde6e4` `#a23448` | `#ee8296` `#3e1c23` `#f9b7c2` | 4.02 / 3.77 / 5.64 |
| Actie | today's blue | today's | 3.80 / 3.55 / 5.66 |

Every accent is 3:1 or more on white and on the paper, every ink 4.5:1 or more on its tint (the brand rule,
`tests/brand.test.js`); in the dark look every accent is 5.7:1 or more and every ink 7.8:1 or more. The ratios are
Fable's own WCAG 2 calculation (`design/brand/tools/palette_check.py` imports a module that is not on this host); the
build checks them again in `tests/brand.test.js`. The alternatives' extra colours are in
[design.json](../design/mockups-2026-12-sections/design.json).

**Marks.** One mark per section in the logo's cut-paper language: a scrap in the section's accent, cut with eight
strokes, no two edges parallel, each scrap its own shape, with a cream pictogram cut out of it: 1+2 (Rekenen), a speech
bubble with an a (Taal), a globe (Wereld), three books (Boekenplank), a jigsaw piece (Puzzels), a pawn (Bordspellen), a
pencil (Tekenen), two notes (Muziek), a kite (Vrij spelen), a flash (Actie). Paths and presentation attributes only, no
ids, `url(#)`, `<use>`, style or text (the drawing rule). They read at 26 px, the size of a section head. The b on a
family scrap (`markSvg`) stays the brand mark for the header, the icon and shared screens; it is no longer a section
head (with ten sections three ochre b's in a row would say nothing). Boekenplank's violet is too dark on its dark tint
(1.83:1, today's shelf mark has the same problem): the dark look gets a lighter violet scrap (`#7a6ee6`, 3.24:1).

**No family labels on the home.** A "Leren" label above Rekenen, Taal and Wereld would add a third level of reading
(label, section, tile) on a screen that must stay calm. The family shows quietly: siblings stand together in the
default order, share a base colour, and (optional, in the build) stand a little closer together than to the next
family (8 px against 18 px). The family names do help on the parents' screen: its switches and the ordering are grouped
under Leren, Puzzels, Creatief and so on there.

## 4. Mockups

Made with the real app: a copy of `web/` with only the section table, the names, the colours and the marks changed
([build.py](../design/mockups-2026-12-sections/build.py) with [taxonomy.json](../design/mockups-2026-12-sections/taxonomy.json)
and [design.json](../design/mockups-2026-12-sections/design.json); [shoot.py](../design/mockups-2026-12-sections/shoot.py)
takes the shots). Everything else is the app's own CSS, home grid and tile drawings, rendered in Chromium at 390x844
(twice the pixels) and 1280x800, the Christmas layer off, nothing starred, the flags as players have them (so Rusttafel,
still on acceptance only, is not in Vrij spelen yet; Lachspiegel is, as on the website). No page errors.

| Phone, 390x844 | Desktop, 1280x800 |
|---|---|
| [whole home](../design/mockups-2026-12-sections/home-390x844.png), [first screen](../design/mockups-2026-12-sections/home-390x844-top.png) | [whole home](../design/mockups-2026-12-sections/home-1280x800.png), [first screen](../design/mockups-2026-12-sections/home-1280x800-top.png) |

## Critique by agy

agy (Gemini) read the draft as a Dutch teacher of groep 1-6 and a parent of a 4- and an 8-year-old. What it said, and
what changed because of it:

- **Kralenketting and Elastiekjesbord in Rekenen: right.** Patterns and spatial reasoning are kleuter rekenen-wiskunde.
- **Code with the puzzles: right.** A Programmeren section of one tile is overkill.
- **Boekenplank apart from Taal: right.** "Parents love turning off games at bedtime while leaving reading on."
- **Beweegdisco in Muziek: right.** Muziek and dans, and it stays on when a parent switches off Actie.
- **Kleurenkermis is not a looking puzzle.** It trains inhibition, not searching. Taken: with Puzzels whole this no
  longer matters; in "groot" it goes to Denkpuzzels.
- **Gevoelens is odd under a world section.** Not taken: free play is the wrong home for a game with stories and stars,
  and a section of one is worse ([the call](#borderline-games-and-the-call-made)).
- **"Kijkpuzzels" sounds invented**, and a jigsaw or pairs is not a looking game. **It picked "midden" (10):** "keeping
  Puzzels unified removes the awkward Kijkpuzzels split", and nine board games need no split. Taken: the draft
  recommended eleven with the puzzle split; the recommendation is now ten, and the split is the "groot" option.
- **Age bands.** It feared thin sections for 3-5 and 8+. Counted with `ages.js`, that does not happen (nearly every
  game spans 3-10, [above](#age-filter-and-mijn-spelletjes)). Its point that Woordzoeker and Zweedse puzzel at 4 are hard
  before groep 3 holds only for their written levels: both start with pictures.

Fable changed two names of the draft: "Ontdekken" became **Wereld** (every section is discovering; "wereld" is what
school calls this mix, wereldoriëntatie) and the English of Vrij spelen is **Just play**, not "Free play" (in an app with
a paid unlock "free" reads as gratis). For "groot" it advises Strategie and Familiespellen should Bordspellen ever be
split, and advises against that split.

## Building it (after Mark's answer)

- One flag, `'secties-2'` (`'test'` first): with it off, `GROUPS` and every game's `group` are exactly as today.
- A data table instead of `group` in each `meta.js`: `SECTIONS` (id, title key, family colour, mark, `fold`) and
  `SECTION_OF` (game id → section id), in one pure module next to `games.js`, tested: every game in exactly one section,
  no section under four tiles in Dutch, the fold rule. The Tekenen section being built already moves this way.
- A game's screens take the colour of its section (`data-group` = the section id, its tokens in `style.css`), so a game
  in Taal is cinnamon inside too, as Fable advised; `meta.group` stays as the fallback and for the website.
- `sections.js` maps old stored ids forward (above); the website's pages (`tools/gen-site.mjs`, `groupTitle`) name the
  section in each game's page and its "more like this" list, so they follow the table too.
- Strings for the new names in all eight languages; the marks in `design/brand/` first, then in code (presentation
  attributes only, `tests/brand.test.js` for the contrasts).

## Gaps and questions

1. Mark: aanbevolen, klein or groot (or changes)? Default if no answer: **aanbevolen**, built behind `'secties-2'` on
   acceptance.
2. Gevoelens in Wereld is a compromise; if a second game about feelings or friends comes, it gets a section of its own.
3. The tile Tekenen sits in the section Tekenen; Fable suggests naming the tile "Vrij tekenen". Default: the tile
   keeps its name (a rename touches strings in eight languages and the website pages).
4. The fold rule hides Taal in French and Spanish until their words are in; Egeltje then sits in Puzzels.
