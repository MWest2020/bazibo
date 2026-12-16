# French words: our own lexicon for the word games

Mark's assignment of 16 Dec 2026: the word games in French, the way German got them ([German words](words-de.md)).
No child word list we may use in a paid app exists for French either (the frequency lists and Wiktionary are CC BY-SA
or forbid commercial use), so Bazibo has **its own French lexicon**, written for it.

- **Licence:** own work, dedicated to the public domain under **CC0 1.0** (the head of
  [`lexicon-fr.js`](../../web/games/letters/lexicon-fr.js)). Nothing is copied from a word list or a dictionary.
- **Flag:** `'woorden-fr'` (shared by Letters, Woordzoeker, Zweedse puzzel, Slangetje's letter levels and Egeltje's
  Woordjes, `FR_WORDS_READY` in `web/js/games.js`; `'test'`: the acceptance site and PR previews only). The French
  app is live (`'taal-fr'`); its word games stay hidden for players until Mark says "woorden-fr live".

## The lexicon

[`web/games/letters/lexicon-fr.js`](../../web/games/letters/lexicon-fr.js), 1014 words, one row each:
`[word, article, plural, age, spelling, category, picture, pictureShowsPlural]`.

| Field | What |
|---|---|
| word | as French writes it, in small letters, accents kept (école, fusée, œuf); a few are two or three words (pomme de terre) or have a hyphen (arc-en-ciel): those never reach a game |
| article | `un` / `une` (the gender), `des` for a word used only in the plural (lunettes, ciseaux). The definite article is `definiteFr(row)`: le, la, l' before a vowel or a silent h, never before an h aspiré (le hibou, le hérisson, le haricot: `H_ASPIRE_FR`), les |
| plural | the plural (bateaux, chevaux, genoux, yeux), or null where it is not useful (lait, sable) |
| age | `1` = 4-6, `2` = 7-10 |
| spelling | 1-4 from `spellTierFr` (tested): **1** fully transparent, every letter its own sound, no silent letter (moto, lama, sac, bol, judo); **2** a silent ending (lune, chat, lit), é, a doubled letter, the common groups ou, on, an, en, in, oi, ai, au, eu, ch, qu, a soft c or g, an s between vowels; **3** è ê ë à â ç ù û ô î ï, gn, ill, ph, th, eau, ain, ein, oin, ien, tion, h, x, y, w, or 9-12 letters; **4** œ, a hyphen, a space or an apostrophe, 13 letters or more, or a borrowed spelling (`LOANWORDS_FR`: pizza, sandwich, football) |
| category | one of 20 (`CATEGORIES_FR`, the same as German's) |
| picture | the id of a drawing the word games already have, or `null`; 158 words have one (every picture but the lettuce, which French children call salade like the salad) |
| pictureShowsPlural | `true` when the drawing shows several (cerises, crêpes, pâtes, cubes) |

Counts (16 Dec 2026):

| | spelling 1 | 2 | 3 | 4 | all |
|---|---|---|---|---|---|
| age 4-6 | 19 | 339 | 167 | 70 | **595** |
| age 7-10 | 5 | 218 | 137 | 59 | **419** |

French has few fully transparent words (its spelling is deep: one sound, several spellings), so spelling tier 1 is
small (24); the games' easiest lists also take the words where every letter is heard but a final e (below).

Each word has a short written clue for the crossword in [`web/games/zweeds/clues-fr.js`](../../web/games/zweeds/clues-fr.js)
(CC0; "tu", never the answer or a part of it, at most 80 characters, French typography: ’ and a non-breaking space
before ? ! : ;). Content, not interface text, like the German ones.

Rules a row keeps (`tests/lexicon-fr.test.js`): every word once and every picture once; a word a child can point at or
picture; nothing on the bank's `BLOCKLIST` or `BLOCKLIST_FR` (rude, teasing, scary, violent, alcohol, tobacco, the
hurtful old words for people; `BLOCKED_PARTS_FR` never inside a word either); no brand. The magpie (pie) was left out:
its plural is a Dutch blocklist word.

## The letters

French has a-z with **é è ê ë à â ç ù û ô î ï** ([`letters/alphabet.js`](../../web/games/letters/alphabet.js), the
per-language alphabets of the [German page](words-de.md#the-letters-ä-ö-ü-ß)), each right after its plain letter on the
keys (a à â b c ç d e é è ê ë ...). **œ** is not a tile: œuf, cœur, sœur stay in the lexicon but out of the games
(writing "oeuf" would teach a wrong spelling). Screen readers hear an accented tile by its French name ("Lettre e accent
aigu", "c cédille", "i tréma").

- **Small letters.** French words are shown in small letters, as French schools teach reading (the capitals of
  maternelle are for writing one's name; CP reads in script); Letters' aA option shows capitals with their accents
  (ÉLÉPHANT), as French writes capitals. Slangetje writes every word in capitals, its letters big on the board, in
  every language: in French with their accents (FUSÉE).
- **An accent against its plain letter.** é and e, à and a, ç and c (`siblings`) are never offered for each other
  for a sound in a word, nor in the easiest tier of any game; ç also counts as an s (`CONFUSABLE_FR`). Only the
  older tiers put one next to the other as a look-alike (Kleine letter zoeken's tier 3, Egeltje's tiers 2-3, the
  Zweedse puzzel's 8-10 keys).

## What the games take

[`web/games/letters/words-fr.js`](../../web/games/letters/words-fr.js) picks from the lexicon what each game can use:
only single words spelled with French's letters.

| Game | French words |
|---|---|
| Letters | the 146 picture words (`FR_PICTURE_WORDS`, 22 with an accent: éléphant, fusée, château, chèvre, crêpes, pâtes ...). Beginletter: 17 in tier 1, 125 in tiers 2-3; Middenletter: 9 / 71 / 123 (tier 1 only a plain a, i, o or u); Woordje maken: tier 1 8 words where every letter is heard but a final e (`FR_BUILD.t1`: sac, bol, bus, sel, lune, jupe, tarte, carte), tiers 2-3 37 (chat, lit, poule, vache, poire, pomme, train, fusée, eau ...). In small letters; the aA option keeps capitals. Kleine letter zoeken's tier 3 also asks É/é, À/à, Ç/ç and the other accented letters; its example for é reads "étoile". |
| Zweedse puzzel | 4-5: two words of 3-5 letters from `FR_BUILD.t1` in a grid of 6 by 6 (`TIERS_FR`); 6-7: 46 picture words (`FR_BUILD.t2`, `FR_LONG`, `FR_CROSS`); 8-10: 605, of them 520 lexicon words of 4-7 letters with their French written clue, 87 with an accent. The keys are French's letters in French order; a device keyboard's é, è, à, ç type. |
| Woordzoeker | 4-5: the short build words (no accent, and no accent in the grid); 6-7: the picture words; 8-10 and 9-10 also 679 written words of the lexicon (`FR_WRITTEN`); from 6-7 on the filler has an é, è, à, ç or ê now and then. A French puzzle never shows a French rude, teasing or scary word in any line (`GRID_BLOCK_FR`, only for French puzzles). |
| Slangetje | the letters levels' pictures in French (`SLANG_FR`, at most 7 letters: SOLEIL, BALLON, POISSON, CHIEN ...); the egg has no French word to eat letter by letter (œuf), so in French its two levels take the bus (BUS, `SWAP_FR`); random rounds by the French length (`WORDS_BY_TIER_FR`: 8 / 36 / 41). |
| Egeltje | Woordjes: tiers 1-2 the build lists above, tier 3 34 long picture words (`FR_LONG`: banane, carotte, éléphant, château ...). The ABC and number gardens stay the Dutch ones (the same 26 letters). |

### French phonics in Letters

Letters asks for sounds through letters, with no voice. French spells many sounds in several ways (o, au, eau; é, er,
ez, ai), so what a child can be asked is narrower than in German. What the game does (`bank.js`, the `lang === 'fr'`
branches):

- **Beginletter** never asks a word whose first sound is not the plain sound of its first letter (`oddStart`): ch,
  ph, gn, qu, gu, th, a silent h (hibou), ou, oi, ai, au, eau, eu, œ, a nasal start (enfant, ongle), a soft c or g
  (cerise, girafe), an e that sounds è (escargot), x, y, w, k. Letters a child cannot hear apart at the start are
  never offered side by side (`CONFUSABLE_FR`: c/k/q, s/c/ç, z/s, g/j, f/v, b/p, d/t, i/y, and every accent sibling).
- **Middenletter** never leaves out half of a group that makes one sound (`gapsOf`: euil, ouil, tion, eau, ill, ou,
  oi, oê, ai, ay, oy, uy, ei, ie, au, eu, œu, ch, ph, gn, qu, gu, th, a nasal vowel with its n or m), a doubled letter,
  a soft c or g and the e that softens a g (nageoire), an s between vowels (it sounds z), h, x, y, w, the e before a
  silent ending (poulet, -es, -er, -ez, also before a plural s: pieds), a silent consonant before a plural s (dents,
  doigts) or the g of -gt (doigt). The last letter is never a gap, so a silent ending is never asked. Tier 1 only a
  plain a, i, o or u (an e can sound e, é or è), never next to an accented vowel, never the u of qu or gu.
- **Pairs:** a letter that would spell another word is never offered (pomme: no g for gomme; poule: no b for
  boule; sac: no l for lac). [`pairs-fr.js`](../../web/games/letters/pairs-fr.js) is written by
  [`tools/gen-word-pairs-fr.mjs`](../../tools/gen-word-pairs-fr.mjs) (`--check` in `npm test`) from words that are all
  our own: the lexicon's words and plurals, the blocklists and [`tools/fr-words-extra.txt`](../../tools/fr-words-extra.txt)
  (function words, verb forms, adjectives, and the one-letter neighbours of the short picture words, checked by hand).

**What French cannot do well**, so it is left out rather than shipped weak: a sound written with several letters
(ou, on, ch, eau) is never asked as one tile (the tiles are single letters, so "_ _ seau" for ois-eau cannot be
asked); silent letters are shown in the words but never asked; with no voice, a child who cannot yet read cannot hear
which of é, è or ê is meant, so accented letters are only asked from tier 2 on and never against their siblings;
words with œ (œuf, cœur, sœur) and compound words (pomme de terre, arc-en-ciel) are not played.

## The review

The whole list (word, articles, plural, age, category, clue) went to agy in six batches of about 170, as "a French
primary-school teacher (cycles 1 and 2)" (16 Dec 2026): spelling, gender and articles, h aspiré, plural, age,
suitability, the clue, regional use; the rows it changed and the words added went back for a second look. It found
no misspelled word and no wrong gender. Applied (about 250 changes):

- **Clues** rewritten where they were vague (a clue that fits another word of the same length: jupe/robe, rideau/volet,
  guêpe/abeille, léopard/guépard), held a word of the same family (chiot: chien, lapereau: lapin, tiroir: tire,
  crème solaire: soleil), ended on "avec", or were clumsy French ("pour te lever", "on y envoie").
- **Ages** to 4-6: moustique, requin, guêpe, limace, renne, coquille, poireau, abricot, sandwich, ketchup, épaule,
  ongle, cœur, nombril, tricycle, cerceau, dînette, tronc, portemanteau, cuisinière, infirmier, policière, fermière,
  dragon, violet, gris; to 7-10: cercle (maternelle says rond), ballon de baudruche.
- **Words:** popcorn → pop-corn; porte-manteau → portemanteau; fermeture éclair → fermeture à glissière (Éclair is a
  brand); caddie → chariot (a brand); pinces → pince; tablette → tablette de chocolat (alone it reads as a tablet
  computer); bain → peignoir (an action, not a thing); chanson → partition; épinard → épinards (eaten in the plural); the plural landaus (not landaux). Taken out as abstract or not drawable: leçon, jeu, tonnerre,
  température, conte, histoire, nombre, heure, jour, matin, soir, semaine, année, mois, paire, bruit; and pompière (rare
  in France), the doubled "myrtille sauvage". Added, concrete: biberon, tétine, doudou, poussette, landau, tabouret,
  trampoline, tirelire, jumelles, tambourin, harmonica, manchot, furet, pivert, otarie, raton laveur, scarabée,
  cornichon, pain de mie, échasses, igloo, tipi, épouvantail, ruche.
- **Articles:** yaourt and yoyo take le, not l' (`definiteFr` elides before a vowel, never before y).

### Disputed (kept as they are, for Mark)

| Word | Review | Kept, because |
|---|---|---|
| sel, lait, eau, beurre, sucre, huile, ketchup, terre, linge, vaisselle, argent, papier toilette, raisin; the colours violet, gris | mass nouns: "du sel", not "un sel"; a colour takes le | the article column is the gender (un = masculine, une = feminine); the games never show it, `definiteFr` gives le/la/l' rightly |
| élève, fleuriste | épicène (un or une) | stored as masculine; the games never show the article |
| pingouin | the bird of the ice that cannot fly is the manchot | children and picture books in France say pingouin; its clue now says "des mers froides", and manchot is added |
| bascule | alone it can read as a weighing scale | the seesaw's picture; "balançoire à bascule" has spaces and could not be played |
| cercle | maternelle says rond | rond is an adjective first; the picture word stays cercle, its age 7-10 |
| pivert | schools more often write pic vert | pivert is a correct spelling and one word, so it can be played |
| fermeture à glissière | children say fermeture éclair or zip | Éclair is a brand; the word has spaces, so it stays in the lexicon only, out of the games |
| cache-cache | "jouer à cache-cache", no article | the article is never shown |

### Regional words (Belgium, Switzerland, Québec)

The games use the French of France. Notes for a later variant, none changes a word now: myrtille/bleuet (Québec),
pastèque/melon d'eau (Québec), élan/orignal (Québec), yaourt/yogourt (Québec, Switzerland), pain au
chocolat/chocolatine (south-west France, Québec)/couque au chocolat (Belgium), goûter/quatre-heures (Belgium,
Switzerland)/collation (Québec), chaussette/bas, pull/chandail, basket/espadrille, bonnet/tuque, moufle/mitaine
(Québec), chausson/pantoufle (Belgium, Switzerland, Québec), trousse/plumier (Belgium)/étui à crayons (Québec),
gommette/autocollant, puzzle/casse-tête, toboggan/glissoire (Québec), serpillière/torchon (Belgium)/panosse
(Switzerland)/vadrouille (Québec), serviette/essuie (Belgium)/linge (Switzerland), gant de toilette/débarbouillette
(Québec), boîte à goûter/boîte à tartines (Belgium)/boîte à lunch (Québec), football/soccer (Québec), épicerie (a
supermarket in Québec).

## Spanish next

The same way: `lexicon-es.js` with `[word, article, plural, age, spelling, category, picture]` (article `un/una`,
definite el/la/los/las; `el` before a stressed a: el agua, el águila), a `spellTierEs` (Spanish is spelled very
regularly: tier 1 every letter its sound; then the silent h, b/v, ll/y, c/z/s (seseo in Latin America), g/j, qu/gu,
rr, ch; then á é í ó ú (written stress), ñ, ü (pingüino)), its own clues, `words-es.js`, a pairs generator with
`es-words-extra.txt`, and `lang === 'es'` branches in `gapsOf` (never half of ch, ll, rr, qu, gu), `oddStart` (h, ch,
ll, qu, gu, c/g before e/i, x, y, w, k) and `plainVowel`. The alphabet is ready (`ACCENTED.es`: ñ á é í ó ú ü, with
their screen-reader names, "eñe"). To decide: Spain or Latin America for words (coche/carro, gafas/lentes, zumo/jugo)
and the review by a teacher from both; whether Spanish words show in small letters (schools in Spain often start with
capitals in infantil, then small letters in primaria) or in capitals like German. A flag `woorden-es`.
