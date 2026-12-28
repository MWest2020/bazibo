# Letters

Learn the letters by sight, in `web/games/letters/` (ages 4-7; the rounds in `round.js` and the
words in `words.js`, pure and tested; the word pictures in `pictures.js`; the mode pictures and
the tile in `art.js`; the screens in `letters.js`). Nothing is spoken: every
question is a big letter, a picture or a word to look at. (Until 13 Nov 2026 a Piper voice read
the questions aloud; Mark dropped it because children did not like the robot voice.)

- What makes a tier harder is never the number of tiles (Mark, 18 Nov 2026: "3 or 6 letters
  doesn't matter to a 4-year-old") but what the child must tell apart and how much of the word is
  given. Look-alikes come from two tables in `words.js`: `SIMILAR` (small letters that look alike
  without being mirrors: m/n, i/l/j, o/c/a, s/z; `SIMILAR_UPPER` for capitals: E/F, P/R/B, O/Q/C)
  and `LOOKALIKE` (mirror images: b/d/p/q, n/u, m/w), used from tier 3 and only on small letters
  (capital B, D, P and Q are not mirror images). Look-alikes are picked in the case the tiles are
  drawn in (the capitals option).
- Four kinds of round:
  - **Tik de letter / Tap the letter**: one big letter, tap the same one. Tier 1 draws it exactly
    like its tile, with one look-alike among the tiles (an n next to the m); tier 2 shows the
    capital, find the small letter (with the capitals option on, the other way round), again with
    a look-alike; tier 3 mixes both cases and puts two look-alikes next to every letter, a mirrored
    one for b, d, p, q, n, u, m and w (half of every round). A capital I is never offered next to a
    small l. The case is fixed when a round starts.
  - **Beginletter / First letter**: a picture with its word underneath, the first letter left
    out ("_on"); tap the missing letter. The word is shown in every tier, so a picture that could
    be two words (puppy or dog) is never a guess. Unchanged: Mark's children like it as it is.
  - **Middenletter / Middle letter**: the same with a letter inside the word left out ("k_t"),
    never the first or last letter and never one half of a pair that makes one sound (ui, oo, ee,
    sh, ck), so the gap is a sound of its own (`MIDDLE` in `words.js`, from `pairs.js`, with per
    gap the words a wrong letter would spell: k_t never offers i, o or u for kit, kot, kut). Tier 1 a vowel in a
    short word; tier 2 words up to 6 letters, any listed gap, with a look-alike among the
    choices; tier 3 every word with two look-alikes, mirrored first.
  - **Woordje maken / Build a word**: a picture, tap the word's letters in order. Tier 1 shows the
    word for 2 seconds (a tap on the picture, the eye, shows it again) and has one extra tile;
    tier 2 has the picture only, with two extra tiles of which one looks like a letter of the
    word; tier 3 the same with two look-alikes, one of them mirrored when the word has b, d, p,
    q, n, u, m or w (a d next to "bal"). Extra tiles never sound like a letter of the word.
- **The words** (Mark, 3 Dec 2026: "de woordspelletjes moeten meer woorden gaan bevatten") are
  one word bank for Letters, Egeltje and Slangetje: `bank.js`, 114 things a child of 4 to 8 knows,
  each with one picture and its Dutch and English word (19 before). Per tier, Dutch / English:

  | | before | tier 1 | tier 2 | tier 3 |
  |---|---|---|---|---|
  | Beginletter (first letter) | 8 / 9 short, 18 / 19 in all | 43 / 45 | 104 / 105 | 104 / 105 |
  | Middenletter (middle letter) | 5, 12, 16 / 6, 12, 15 | 19 / 18 | 61 / 66 | 95 / 88 |
  | Woordje maken (build) | 4 and 8 / 4 and 7 | 12 / 14 | 40 / 38 | 40 / 38 |

  The rules a word keeps are tested in `tests/words.test.js`: a concrete, everyday thing; Dutch as
  the Woordenlijst spells it, English as British schools do (tortoise, torch, biscuit, conker);
  the letters a-z only, never a Dutch word starting with the lange ij and no ij at all in a word
  to build (it is one letter in Dutch schools); nothing on `BLOCKLIST` (rude, teasing, scary or
  violent words, brand names); every word in both languages with the same picture. Tier 1 builds
  three-letter words with one sound per letter (zon, kip, mok; sun, hen, mug), tiers 2 and 3
  three or four letters, also words children learn by heart early (huis, boot, hond, krab, egel;
  fish, boat, kite, ball, soup), with the picture only, so never a picture that could be another
  word (no door in a tree stump, no haystack). "First letter" tier 1 takes the words of up to four
  letters, never one that does not start with the plain sound of its letter (`oddStart`: auto, uil,
  ei, aardbei, eekhoorn, citroen; owl, cheese, phone, onion, circle, the soft g of giraf and
  giraffe). "Middle letter" tier 1 only leaves out a plain short vowel between two consonants
  (`plainVowel`: k_t, b_d, c_t, fr_g; never b_ll, s_lt, k_te, li_n, eg_l).
- **The pictures** are drawings the app already has, from Kleurplaten, Picturedoku, Paartjes,
  Kwartet, Keukentje, Winkeltje, Afval sorteren, Verstoppertje, Kleurenkermis, Ganzenbord,
  Mollentuin, Tijgers en geitjes and Papegaai, re-wrapped in `pictures.js`; four short words got a
  new drawing in the Picturedoku style (bed, bus, pet / cap, mok / mug, jas / coat). `tools/word-pictures.html`
  shows every picture with its two words on one sheet: a picture is used only when it plainly
  shows its word.
- **The gaps and the pairs**: `gapsOf` in `bank.js` says which letters of a word may be a gap
  (never the first or last, never half of ui, oo, eeuw, sch, ng, sh, ck, oa, er, ar, or, a doubled
  or a silent letter). `tools/gen-word-pairs.mjs` writes `pairs.js`, per word the other words a wrong
  letter would spell in the first letter and in each gap, found in the OpenTaal word list (Dutch,
  the Woordenlijst's spelling, BSD, its notice kept in the head of `pairs.js`) and 12dicts
  (English, the British 2of4brif and the American 2of12, public domain; both credited in
  `CREDITS.md`), plus the rude words of the blocklist (`tests/words.test.js` checks that every
  blocklist word one wrong letter away is listed); it also fails on a word the lists do not know.
  Run it after changing the bank; never edit `pairs.js` by hand. The lists have no word
  frequencies, so a few more letters are left out than strictly needed: safe, and every question
  still has its full set of tiles (tested).
- Three tiers: the first letters (a i o m s k), more letters, the whole alphabet. Lowercase by
  default, as Dutch schools start; the "aA" button in the menu bar switches to capitals.
- "First letter" never offers letters that sound alike at the start of a word (`CONFUSABLE` in
  `words.js`: English c/k/s and g/j, Dutch k/c/q, v/f, z/s), nor a letter that would spell another
  word in the gap (`ALSO_A_WORD`, from `pairs.js`: kat/mat, huis/muis, pear/bear). The
  wrong choices come from the tier's letters plus the first letters of its words, so in tier 1
  the answer is not simply the one letter from outside a i o m s k.
- Sounds are ambient (`AVAudioSession` `.ambient` in `ios/App/App/AppDelegate.swift`,
  `audioSession.type = 'ambient'` in `audio.js`): the iPhone's silent switch mutes them and a
  parent's music keeps playing.
- A wrong tap is gentle: the tile shakes and fades, "Probeer het nog eens"; after two wrong tries
  the right letter lights up (building: the next letter goes in by itself). Stars by mistakes per
  question (counted once). The only sounds are the app's own effects (a plink per placed letter, a
  soft boop, the end chime), muted by the sound setting.
- Building a word moves a little (Mark, 4 Dec 2026: "build a word mag iets van simpel animatie als
  het kan"): a right letter hops in a small arc from its tile into its slot (under 0.4 s, `HOP_MS`;
  the game does not wait for it, so a fast child is never held up and no letter is lost), and a
  finished word makes its letters hop one after the other while the picture blooms softly with a
  green glow. With reduced motion nothing flies or moves: every letter is simply there. Smoke part
  `letters_hop` (`shots/letters-hop-*`).
- **More words** (release flag `letters-meer`, live on Mark's "mag live" of 8 Dec 2026, 22:09; Mark's mail of 8 Dec 2026: "Ja, top. En ik snap dat er meer tekeningen gemaakt
  moeten worden. Het is wel nodig voor de speelbaarheid"): the bank gets `BANK_MORE` (`bank.js`), 45
  more things, each with a drawing (44 new in `pictures-more.js`, drafted with agy from a brief per
  picture in the outline style of the five short-word drawings and checked by eye on a contact sheet,
  `tools/word-pictures.html`; the bee is Kleurenkermis's), and `BUILD_MORE` the words to build:

  | Dutch / English | before | with `letters-meer` |
  |---|---|---|
  | Woordje maken tier 1 | 12 / 14 | 39 / 39 |
  | Woordje maken tiers 2 and 3 | 40 / 38 | 74 / 73 |
  | Beginletter tier 1 / tiers 2 and 3 | 43 / 45, 104 / 105 | 79 / 81, 149 / 149 |
  | Middenletter tier 1 / 2 / 3 | 19 / 18, 61 / 66, 95 / 88 | 46 / 46, 96 / 105, 134 / 128 |

  The new tier-1 words keep the tier-1 rules (three letters, one sound each: vos, pan, tas, kam, pop,
  bel, hek, ton, rok, sok, kom, tak, wip, das, gum, kok, wol, kan, tol, bot, mug, kop; fox, pan, bag,
  jug, top, ram, web, hat, bat, cup, ant, nut, peg, bin, fan, tap, zip, bib, van, pin, mop, pod, map),
  tier 2 also bell, doll, sock, wool, gate, bone, cart, bee and hoed, mier, noot, rits, slab, peul, web,
  tent. A row of `BANK_MORE` has a word and a picture in both languages, like the bank (rubber is the
  British school word for an eraser; NL gum). `pairs.js` covers them (run `tools/gen-word-pairs.mjs`;
  every word is in OpenTaal or 12dicts). Left out: a chewing gum drawing that did not read as one, and
  pictures that read as another word (a hut as a house, a rat as a mouse, a roof, a lid, a wig).
  `tests/woorden-meer.test.js` checks the rules and the counts; every Letters round test runs every
  other round with the bigger lists. With the flag off every list is exactly as before.
- **A fresh round once the tier is done** (the same flag; Mark: "als elke keer een andere puzzel zou
  als je de levels hebt uitgespeeld de default moeten zijn"): when all three rounds of a kind and tier
  have stars, each play of one of them (from the menu, "Volgende ronde" or the end card's button, which
  then says "Nog een" instead of "Nog een keer") is a fresh round from a new seed, with the words of
  this session's rounds dealt last (a bag per kind, tier and language, kept in memory; `avoid` in
  `round.js`), so two rounds in a row share no word. Before that, a menu round is the same every time,
  so its stars mean that round; the stars of a fresh round go to the round it was opened from (only
  ever raised). Random practice (full version) takes the same bag. Smoke part `woorden-meer`.
- **Letters for 4-5** (release flag `letters-45`, `true`: live for players since Mark's "Alles goed zo. Mag live allemaal." (mail of 11 Dec 2026, 11:04),
  `'test'` on acceptance before that; Mark's mail of 8 Dec 2026, 22:09: "Tik dezelfde letter is stom. mijn
  vierjarige lacht er zelfs om. Wat wel kan... met welke letter begint dit? Of de kleine letter zoeken
  (dat is allemaal) age 4-5. De tik de letter is leuk, maar allemaal age 4-5. Dus alles in het Letters
  spelletje is age 4-5"): Beginletter comes first, with the line "met welke letter begint dit?";
  "Tik de letter" becomes **Kleine letter zoeken** (a capital, find its small letter; `TAP_CASE_45` in
  `round.js`: every question crosses the case, in every tier, so never the same letter again; with the
  capitals option the other way round, "Hoofdletter zoeken"), with its own how-to card (A and a, B and
  b) and a capital A on its card; and every card and tier line says 4-5 (the tiers stay steps: the
  first six letters, twelve, all of them with mirrored look-alikes). Nothing else changes; with the
  flag off, the menu and the rounds are as before. `tests/letters-45.test.js`, the completability test
  plays every menu round with it too; smoke part `letters-45` (`shots/letters-45-*`).
  What Letters could be for 6-7 and 8-10 is a question for Mark in issue #274 (default: Letters stays
  a game for 4-5 with three steps; the older children have Woordzoeker, the Zweedse puzzel and
  Egeltje's long words).
- **In German** (release flag `woorden-de-2`, true since Mark's "woorden-de-2 live" of 16 Dec 2026; [German words](../reference/words-de.md)): the 154
  picture words of our own German lexicon (`letters/words-de.js`), always in capitals (HUND: a German noun starts
  with a capital), with ä, ö, ü and ß as German spells them (LÖWE, KÄSE; ß stays ß in capitals; the tiles are
  German's letters, `alphabet.js`, and an umlaut is never offered against its plain vowel for a sound, nor in tier 1;
  Kleine letter zoeken's tier 3 also asks Ä, Ö and Ü; screen readers say "A-Umlaut"). Beginletter never asks a word starting with sch, ch, sp, st, ei, eu, au,
  ie, qu, pf, ph, c, v, x or y and never offers f/v, k/c/q/g, d/t, b/p or z/c/s side by side; Middenletter never
  leaves out half of sch, ch, ck, tz, ng, pf, ei, ie, au, eu, a lengthening h or a doubled letter; Woordje maken tier 1
  builds 16 words spelled as they sound (Hut, Ast, Hase, Igel, Dose ...), tiers 2-3 41 (with Käse and Löwe); the pairs from
  `pairs-de.js` (Hund: no M for Mund). Kleine letter zoeken keeps the aA option; its example reads "Apfel".
- **In French** (release flag `woorden-fr`, `'test'`, 16 Dec 2026; [French words](../reference/words-fr.md)): the 146
  picture words of our own French lexicon (`letters/words-fr.js`), in small letters with their accents (éléphant,
  fusée); Beginletter never asks a word starting with ch, ph, gn, qu, ou, oi, au, a silent h, a nasal or a soft c/g;
  Middenletter never splits a letter group or a nasal vowel, tier 1 only a plain a, i, o or u; Woordje maken tier 1
  builds sac, bol, bus, sel, lune, jupe, tarte, carte, tiers 2-3 37 words; never an accent against its plain letter for a
  sound; the pairs from `pairs-fr.js` (pomme: no g for gomme); the how-to pictures read soleil and sac.
- Free: every round of the first tier, in all four kinds. The other tiers and random practice are
  in the full version (`meta.js`).
- Saved under `games.letters`: stars per round, random rounds done, how-to cards seen, the last
  tier per kind and the capitals option.
- Completability: `tests/letters.solvable.test.js` plays every question of every menu round (both
  languages, small letters and capitals) and 300 random rounds per kind, tier and language by the
  game's own rules, and checks that together they ask every word of every list.
- **Groeiend plantje of diertje** (flag `'ouders-groeien'`, a parent's choice in Settings › Voor ouders; [shell UI](../reference/shell-ui.md#groeiend-plantje-of-diertje)): every finished round grows a plant (or hatches an egg) one step, shown big above the stars on the end card; grown after 5 rounds in this game. Nothing shows while the child plays; mistakes do not matter, a round left halfway does not count.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Literacy: letters by sight: match, first and middle letters, build a word.
- **Secondary:** Visual discrimination: telling look-alikes apart (m/n, b/d).
- **EF:** not trained (knowledge): the target letter or word stays on screen; telling letters apart is perception, not EF.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Letters: nothing is spoken, every question is seen (a big letter, a picture with its word and a
gap at the start or inside it, a word to build); the rounds are pure in
`web/games/letters/round.js`, tested per mode and tier. Four kinds: `tap`, `first`, `middle`,
`build`. A tier is harder by what must be told apart (look-alikes in `SIMILAR`/`SIMILAR_UPPER`,
mirrors in `LOOKALIKE` from tier 3, the other case) and how much of the word is given, never by
the number of tiles (Mark, 18 Nov 2026). Keep `first` as it is (Mark's children like it). In `build` a right letter hops from its tile into
its slot (`hopIn`, `HOP_MS`; the game never waits for it, a slot keeps `arriving` while its letter flies) and a
whole word waves and the picture blooms (CSS, all off with reduced motion; smoke `letters_hop`). A word
in `middle` needs its gaps in `MIDDLE` with the words a wrong letter would spell there. The Piper voice was removed on Mark's word (13 Nov 2026: children did not like the robot
voice); do not add speech back, recorded or generated, without him. The words of all three word
games (Letters, Egeltje, Slangetje) are one word bank, `web/games/letters/bank.js` (Mark, 3 Dec
2026: "de woordspelletjes moeten meer woorden gaan bevatten"): one line per picture with its Dutch
and English word, the build lists by tier, Egeltje's long words, the gap rules (`gapsOf`) and a
`BLOCKLIST` (rude, scary or violent words and brand names never reach a screen). Every picture is
an existing drawing of another game re-wrapped in `web/games/letters/pictures.js` (five new ones
there: bed, bus, cap, mug, coat), checked on `tools/word-pictures.html`. A new word goes in `BANK` with a
picture that plainly shows it, then `node tools/gen-word-pairs.mjs` (checks the spelling against
OpenTaal and 12dicts, downloaded pinned into `~/.cache/bazibo-words/`, and writes `pairs.js`: the
words a wrong letter in a gap would spell, never edited by hand). `tests/words.test.js` holds the
rules (no doubles, length and difficulty per band, a-z only, no lange ij to build, the blocklist,
NL and EN about as many per band, at least three times the words of 3 Dec 2026).

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the shared pictures follow their games (the fish, bird, hen, frog, lamb, leek, peanut, kite, bee, log, melon and the child's drawing).
