# German words: our own lexicon for the word games

Mark's assignment of 16 Dec 2026: German word games. The research of December 2026 found no child word list
we may use in a paid app (childLex is GPL, SUBTLEX-DE needs written permission, Wiktionary and the frequency
lists are CC BY-SA, Leipzig forbids commercial use), so Bazibo has **its own German lexicon**, written for it.

- **Licence:** own work, dedicated to the public domain under **CC0 1.0** (the head of
  [`lexicon-de.js`](../../web/games/letters/lexicon-de.js)). Nothing is copied from a word list or a dictionary;
  the words, plurals, tiers and clues were written by us and reviewed by a native-quality check (below).
- **Flag:** `'woorden-de-2'` (shared by Letters, Zweedse puzzel, Slangetje and Egeltje, and Woordzoeker's words
  with an umlaut or ß; `true` since Mark's "woorden-de-2 live" (mail of 16 Dec 2026), `'test'` on the acceptance site before). Woordzoeker keeps its own a-z German
  words behind `'woorden-de'` (live), unchanged while `'woorden-de-2'` is off.

## The lexicon

[`web/games/letters/lexicon-de.js`](../../web/games/letters/lexicon-de.js), 1046 words, one row each:
`[word, article, plural, age, spelling, category, picture, pictureShowsPlural]`.

| Field | What |
|---|---|
| word | as German writes it: a noun with its capital, ä ö ü ß kept (Schmetterling, Fuß) |
| article | `der` / `die` / `das` (of the singular; `die` for a plural-only word such as Pommes) |
| plural | the plural, or `null` where it is not useful (Milch, Sand) |
| age | `1` = 4-6, `2` = 7-10 |
| spelling | 1-4 from `spellTierDe` (tested): **1** every letter its own sound (Hase, Igel, Hut, Tomate); **2** the common letter groups (sch, ch, ck, tz, ei, ie, au, eu, a doubled letter, a final b/d/g that sounds p/t/k, sp/st at the start, a lengthening h, v); **3** ä, ö, ü or 9-12 letters; **4** ß, 13 letters or more, a hyphen, or a borrowed spelling (`LOANWORDS_DE`: Baby, Clown, Computer, Pizza) |
| category | one of 20 (`CATEGORIES_DE`: animals, food, body, clothes, home, kitchen, bathroom, school, toys, nature, weather, vehicles, people, music, sport, tools, town, party, stories, things) |
| picture | the id of a drawing the word games already have (`letters/pictures.js`), or `null`; 154 words have one |
| pictureShowsPlural | `true` when that drawing shows several (Kirschen, Trauben, Nudeln, Erbsen): the games use the plural |

Counts (16 Dec 2026):

| | spelling 1 | 2 | 3 | 4 | all |
|---|---|---|---|---|---|
| age 4-6 | 110 | 306 | 173 | 31 | **620** |
| age 7-10 | 57 | 189 | 133 | 47 | **426** |

Each word has a short written clue for the crossword in
[`web/games/zweeds/clues-de.js`](../../web/games/zweeds/clues-de.js) (CC0 like the lexicon; "du", never the
answer or a part of it, at most 80 characters). They are content, not interface text, so they are not
`t()` strings (a German-only clue would fail the five-language rule for strings, and a clue belongs to its word).

Rules a row keeps (`tests/lexicon-de.test.js`): every word once and every picture once; a word a child can
point at or picture; nothing on the bank's `BLOCKLIST` or `BLOCKLIST_DE` (rude, teasing, scary, violent,
alcohol, tobacco, the hurtful old words for people, which are also never part of a word); no brand
(Thermoskanne and Frisbee were taken out at the review); the German words Woordzoeker already shows
(`bank.js DE_BANK`) are the lexicon's words for the same pictures.

## What the games take

[`web/games/letters/words-de.js`](../../web/games/letters/words-de.js) picks from the lexicon what each game can
use. The games' letters are German's own (a-z with ä, ö, ü and ß, [the letters](#the-letters-ä-ö-ü-ß) below), so
every word reaches a game as it is spelled (Löwe, Käse, Küken, Tür, Straße); only words with a hyphen (T-Shirt) stay
out. German words are **always shown in capitals** (HUND, KÄSE): a German noun starts with a capital, so "hund"
would be a wrong spelling, and capitals are how Woordzoeker and Slangetje already write German.

| Game | German words |
|---|---|
| Letters | the 154 picture words (`DE_PICTURE_WORDS`, 12 with an umlaut or ß: Löwe, Käse, Küken, Tür, Mücke, Würfel ...). Beginletter: 42 in tier 1 (up to 4 letters), 134 in tiers 2-3; Middenletter: 27 / 96 / 143 (tier 1 only a plain vowel, so never an umlaut gap); Woordje maken: tier 1 16 words spelled as they sound (`DE_BUILD.t1`: Hut, Ast, Bus, Tor, Hase, Igel, Dose, Keks, Pilz, Salz, Saft, Zelt, Gans, Glas, Brot, Herz), tiers 2-3 41 words (`DE_BUILD.t2`, Woordzoeker's clear pictures, and Käse and Löwe). The word rounds are always in capitals; Kleine letter zoeken keeps the aA option (tier 3 also Ä/ä, Ö/ö, Ü/ü; never ß, which has no capital to match), and its example reads "Apfel" with small tiles. |
| Zweedse puzzel | 4-5: two words of 3-4 letters (`TIERS_DE`: German has few three-letter picture nouns) from `DE_BUILD.t1`, 16 words, no umlaut; 6-7: 78 picture words (`DE_BUILD.t2`, `DE_LONG`, `DE_CROSS`; 5 with an umlaut: Käse, Löwe, Tür, Küken, Mücke); 8-10: 617, of them 513 lexicon words of 4-7 letters with their written clue (`text`), 61 with an umlaut or ß (Brücke, Straße, Fußball). The grid and keys show capitals (the keys in German order, ä after a), the status names a word as German writes it (Hund); a device keyboard's ä, ö, ü and ß type too. |
| Woordzoeker | German words are live with `'woorden-de'` (a-z only, unchanged without `'woorden-de-2'`). With `'woorden-de-2'` from 6-7 on also the picture words with an umlaut (Löwe, Käse, Küken, Tür, Mücke, Würfel, Fächer) and at 8-10 the older words Frühling, Höhle, Hügel, Fußball, Bäcker, Flöte, Küche, Bürste, Brücke, König (`older.js OLDER_DE_ACCENT`); the grid's filler then has an ä, ö or ü now and then, so a word's umlaut is not the only one. 4-5 stays plain. |
| Slangetje | the letters levels' pictures in German (`SLANG_DE`, at most 7 letters: EI, SONNE, BALL ... KAROTTE, LÖWE, KÄSE, KÜKEN); German random rounds pick by the German length (`WORDS_BY_TIER_DE`: 19 / 43 / 48), only Schnecke (8 letters) left out. Dutch and English rounds are exactly as before (tested). |
| Egeltje | Woordjes: tiers 1-2 the build lists above (Käse and Löwe from tier 2), tier 3 31 long picture words (`DE_LONG`, with Küken and Würfel); letters in capitals. The other kinds (ABC, numbers) keep the Dutch gardens. |

### German phonics in Letters

The Dutch game asks for sounds through letters (no voice), and the same works for German, which is spelled
far more regularly than English. What changes (`bank.js`, the `lang === 'de'` branches):

- **Beginletter** never asks a word that does not start with the plain sound of its letter (`oddStart`): sch,
  ch, sh, th, sp and st (they sound "schp", "scht"), ei, ai, eu, au, ie, aa, ee, oo, qu, pf, ph, and c, v (Vogel
  sounds like f), x, y.
  Letters a child cannot hear apart at the start are never offered side by side (`CONFUSABLE_DE`: f/v, k/c/q/g,
  d/t, b/p, z/c/s).
- **Middenletter** never leaves out half of a group that makes one sound (`gapsOf`: sch, chs, ch, ck, tz, dt, th,
  sh, ng, nk, pf, ph, qu, ei, ai, ie, eu, au, aa, ee, oo, a vowel with a lengthening h as in Kuh), a doubled letter, c, v, x, y,
  the e of an unstressed -el, -en, -er, or the p/t of an sp/st at the start. Tier 1 only a vowel between two
  consonants, never before an r (Tor) or an h (`plainVowel`): a German vowel letter sounds as itself, long or short.
- **Pairs:** a letter that would spell another word is never offered (Hund: no M for Mund; H_nd: no a for
  Hand; Katze: never the o that spells a rude word). [`pairs-de.js`](../../web/games/letters/pairs-de.js) is
  written by [`tools/gen-word-pairs-de.mjs`](../../tools/gen-word-pairs-de.mjs) (`--check` in `npm test`) from
  words that are all our own: the lexicon's words and plurals, the blocklists and
  [`tools/de-words-extra.txt`](../../tools/de-words-extra.txt) (everyday words that are not things, plus the
  one-letter neighbours of the picture words the review named). A missing word there can only mean one more
  letter offered, never a wrong answer marked right.

- **Umlauts:** äu, äh, öh and üh make one sound like au and ah (Häuser, Zähne), so they are never half a gap, and
  a word starting with äu is never asked in Beginletter. An umlaut sounds different from its plain vowel, but a
  child who is still sounding out cannot be expected to tell Ä from A on a tile by ear: see the letters below.

What German cannot do well yet, so it is left out rather than shipped weak: mixed case (Hund with a capital H and
small letters), because the tiles have one case per round; words with a hyphen (T-Shirt).

## The letters (ä, ö, ü, ß)

Mark's assignment of 16 Dec 2026: the word games' tiles, keys and letter pools come from the language a round is
played in ([`letters/alphabet.js`](../../web/games/letters/alphabet.js), `tests/alphabet.test.js`). German has
a-z with **ä, ö, ü and ß**, each right after its plain letter on the keys (a ä b ... o ö ... s ß t u ü). Dutch and
English keep exactly a-z: every Dutch and English round, puzzle and garden is byte for byte what it was
(`tests/words-golden.test.js`, fingerprints recorded on 60f4736).

- **An umlaut against its plain letter.** ä and a, ö and o, ü and u, ß and s (`siblings`) are never offered
  against each other for a sound in a word (Beginletter, Middenletter, Woordje maken's extra tiles: they count as
  letters that sound alike, `confusable`), and never in the easiest tier of any game (Egeltje's tier 1,
  Zweedse puzzel's 4-7 keys, Woordzoeker's 4-5 grid has no umlaut at all). Only the older tiers put one next to the
  other as a look-alike: Kleine letter zoeken's tier 3, Egeltje's tiers 2-3, Zweedse puzzel's 8-10 keys (Käse:
  an a key next to the ä). ß also looks like a B, so ß and b are look-alikes too. ä also sounds like e (Käse, Fächer) and ß
  like s, z or c, so those are never offered for each other in a word either (`CONFUSABLE_DE`, the review of #457).
  The capital-ß choice was checked with agy as a German primary-school teacher (the review of #457): FUß is the
  least harmful for Grundschule children; SS teaches the wrong ss/ß rule, ẞ is not taught and looks like a B.
- **Capitals and ß.** German words are in capitals, and **ß stays ß** in them (FUß, STRAßE, KÄSE), never SS or
  ẞ. Why: German primary schools teach ß as a letter of its own that has no capital partner (it never starts a
  word, so the school alphabet and the sound charts show it as a small letter only); the capital ẞ is allowed in
  official spelling since 2017 but is not taught at primary school, and to a child who is learning to read it
  looks like a B; and SS, the official way to write ß in capitals, changes the number of letters and teaches a
  different spelling (FUSS: two tiles for one letter, the Swiss spelling). `upper` in alphabet.js does this for
  every game. Kleine letter zoeken never asks ß (it has no capital to find).
- **Screen readers** hear an umlaut tile by its name: "Buchstabe A-Umlaut", ß "scharfes S" (`letterName`), in
  Letters' tiles and big letter, Zweedse puzzel's keys and squares, Woordzoeker's squares and Slangetje's next letter.
- **The device keyboard** in Zweedse puzzel types ä, ö, ü and ß where the keyboard has them.

## The review

The whole list (word, article, plural, age, category, clue) went to agy in six batches of about 175, as "a
native German primary-school teacher" (16 Dec 2026): spelling, gender, plural, age, suitability, regional use in
Germany, Austria and Switzerland, and the clue. It found no spelling mistake and no wrong article in the words
that stayed. Applied: 288 changes (better clues where shorter than 80 characters and not giving the answer
away; Klasse, Pause, Wort, Spiel, Karren, Pausenbrot, Lesebuch, Blockflöte and T-Shirt to 7-10, Bäuerin to 4-6;
Kastanie to nature (the conker is not food), Knochen to animals, Kreis, Dreieck and Quadrat to things; Papier
without a plural; Thermoskanne and Frisbee (brands) and Kokos taken out). Then every clue was checked again by
the test (56 rewritten by hand because they held a part of their answer).

### Disputed (kept as they are, for Mark)

| Word | Review | Kept, because |
|---|---|---|
| Paprika | "der Paprika" is Duden's first form and Austria's | "die Paprika" is what German children say for the vegetable; the article is not shown in a game |
| Karte | 7-10 | it has a picture (the map) that Letters uses for 4-7, and Woordzoeker already shows it |
| 132 clue suggestions | longer, richer sentences | over 80 characters or holding a part of the answer; the shorter clue was kept (`clues-de.js`) |

### Regional words (Austria, Switzerland, north and south)

The games use the standard German of Germany. These notes are for a later Austrian or Swiss variant; none
changes a word now (the most visible: Karotte/Möhre/Rüebli, Tomate/Paradeiser, Kartoffel/Erdapfel,
Brötchen/Semmel, Sahne/Obers/Rahm, Schrank/Kasten, Stuhl/Sessel, Fahrrad/Velo, Pfannkuchen/Palatschinke/Eierkuchen,
Mütze/Haube, Kappe/Kapperl, Eimer/Kübel, Tasse (in Austria also a tray), Topf and Pfanne swapped in Switzerland,
Schulranzen/Schultasche/Thek, Federmäppchen/Federpennal/Etui). All 136 notes, as the review gave them:

| Word | Note |
|---|---|
| Mücke | In Österreich meist Gelse (in Teilen Süddeutschlands auch Schnake); Mücke bezeichnet dort oft allgemein Fliegen. |
| Blaubeere | In Süddeutschland, Österreich und der Schweiz heißt sie meist Heidelbeere (in Österreich auch Schwarzbeere). |
| Pflaume | In Süddeutschland, Österreich und der Schweiz ist Zwetschge (Österreich: Zwetschke) viel gebräuchlicher. |
| Möhre | Vor allem in Nord- und Mitteldeutschland üblich; in Österreich und Süddeutschland heißt sie Karotte (oder Gelbe Rübe), in der Schweiz Karotte oder Rüebli. |
| Tomate | In Österreich (besonders im Osten) auch Paradeiser. |
| Kartoffel | In Österreich meist Erdapfel (Pl. Erdäpfel); in der Schweiz mundartlich Herdöpfel, schriftsprachlich aber Kartoffel. |
| Bohne | In Österreich heißen grüne Bohnen Fisolen. |
| Paprika | In der Schweiz heißt das Gemüse Peperoni (Paprika ist dort nur das Gewürz); in Österreich „der Paprika“ (Pl. Paprika). |
| Lauch | In Nord- und Mitteldeutschland auch „Porree“ |
| Brötchen | In Österreich „Semmel“ oder „Weckerl“, in der Schweiz „Brötli“ oder „Weggli“, in Süddeutschland „Semmel“, „Weck(en)“ oder „Weckle“ |
| Brezel | In Bayern und Österreich meist „Breze“ oder „Brezn“, in der Schweiz auch „das Brezel“ oder „Bretzel“ |
| Joghurt | In Österreich und der Schweiz meist „das Joghurt“ statt „der Joghurt“ |
| Marmelade | In der Schweiz „Konfitüre“ („Konfi“) |
| Nudel | In der Schweiz meist „Teigwaren“ oder „Pasta“ |
| Keks | In der Schweiz „Guetzli“, in Österreich auch „das Keks“ statt „der Keks“ |
| Pfannkuchen | In Berlin und Ostdeutschland „Eierkuchen“ („Pfannkuchen“ bedeutet dort Berliner/Krapfen), in Österreich „Palatschinke“, in der Schweiz meist „Omelette“ oder „Crêpe“ |
| Eis | In der Schweiz für Speiseeis meist „Glace“ |
| Lutscher | In Österreich auch „Schlecker“, in der Schweiz „Schleckstängel“ oder „Lolli“ |
| Bonbon | In Österreich „Zuckerl“, in der Schweiz „Zältli“ oder „Täfeli“ |
| Ketchup | In Österreich und der Schweiz meist „das Ketchup“ statt „der Ketchup“ |
| Kakao | In der Schweiz für das Getränk meist „Schoggi“ oder „Schoggimilch“ |
| Müsli | In der Schweiz „Müesli“ |
| Quark | In Österreich „Topfen“ |
| Sahne | In Österreich „Obers“ oder „Schlagobers“, in der Schweiz und Teilen Süddeutschlands „Rahm“ oder „Schlagrahm“ |
| Kartoffelbrei | In Österreich „Erdäpfelpüree“, in der Schweiz „Kartoffelstock“, in Deutschland auch „Kartoffelpüree“ |
| Nachtisch | In Österreich „Nachspeise“, in der Schweiz „Dessert“ |
| Zeh | In Österreich, der Schweiz und Süddeutschland meist „die Zehe“ statt „der Zeh“ |
| Rock | In der Schweiz meist „Jupe“ |
| Mütze | In Österreich „Haube“, in der Schweiz oft „Kappe“ |
| Kappe | In Österreich „Schildkappe“ oder „Kapperl“, in Norddeutschland oft „Schirmmütze“ oder „Cappy“, in der Schweiz „Dächlikappe“ oder „Cap“ („Kappe“ meint dort oft eine Wollmütze) |
| Schlafanzug | In Österreich und der Schweiz sehr häufig „Pyjama“ |
| Hausschuh | In Österreich auch „Patschen“, in der Schweiz „Finken“, in Teilen Deutschlands auch „Pantoffel“ |
| Lätzchen | In der Schweiz „Lätzli“ |
| Weste | In Österreich und der Schweiz für die ärmellose Variante oft „Gilet“ („Weste“ bedeutet in Österreich oft eine Jacke mit Ärmeln) |
| Schleife | In Österreich „Masche“ oder „Mascherl“, in der Schweiz „Schlaufe“ oder „Masche“ |
| Treppe | In Österreich sehr häufig „Stiege“ |
| Schornstein | In Österreich „Rauchfang“ oder „Kamin“, in der Schweiz und Süddeutschland „Kamin“ |
| Stuhl | In Österreich „Sessel“ |
| Sessel | In Österreich „Fauteuil“ oder „Polstersessel“ („Sessel“ bedeutet dort normaler Stuhl) |
| Schrank | In Österreich und Teilen Süddeutschlands oft „Kasten“ |
| Kissen | In Österreich „Polster“ (Kopfpolster) |
| Radio | In Österreich, der Schweiz und Süddeutschland umgangssprachlich oft „der Radio“ (Standard: „das Radio“). |
| Klingel | In Österreich und der Schweiz häufig „die Glocke“ oder „die Türglocke“. |
| Karton | In Österreich und der Schweiz bezeichnet „Karton“ meist das Material Pappe; für die Kiste sagt man dort eher „die Schachtel“. |
| Eimer | In Österreich und der Schweiz sagt man „der Kübel“ (in der Schweiz auch „der Kessel“). |
| Wäscheklammer | In Österreich „die Kluppe“ oder „Wäschekluppe“, in der Schweiz auch „Wäschekluppe“ oder „Chlüppli“. |
| Mülleimer | In Österreich „der Mistkübel“, in der Schweiz „der Abfalleimer“, „Kehrichteimer“ oder „Güselkübel“. |
| Briefumschlag | In Österreich und der Schweiz häufig „das Kuvert“ (in Österreich auch „das Briefkuvert“). |
| Fensterbank | In Süddeutschland und Österreich oft „das Fensterbrett“, in der Schweiz „das/der Fenstersims“. |
| Topf | In der Schweiz sagt man für einen Kochtopf meist „die Pfanne“. |
| Pfanne | In der Schweiz meint „Pfanne“ meist einen Kochtopf; zum Braten sagt man dort „die Bratpfanne“. |
| Tasse | In Österreich bedeutet „Tasse“ im Alltag oft „Tablett“; für die Trinktasse sagt man dort häufig „das Häferl“ oder „die Schale“. |
| Strohhalm | In der Schweiz häufig „das Röhrli“ (oder „Trinkhalm“). |
| Nudelholz | In Österreich „der Nudelwalker“, in der Schweiz „das Wallholz“, in Teilen Deutschlands auch „die Teigrolle“ oder „das Wellholz“. |
| Schneebesen | In der Schweiz „der Schwingbesen“. |
| Spüle | In Österreich „die Abwasch“, in der Schweiz „das Spülbecken“ oder „der Schüttstein“. |
| Tablett | In Österreich im Alltag oft „die Tasse“ („Tablett“ wird aber verstanden). |
| Brotdose | In Österreich „die Jausenbox“ oder „Jausendose“, in der Schweiz „die Znünibox“ oder „das Znüniböxli“, in Süddeutschland „die Vesperdose“ oder „Brotzeitbox“. |
| Waschbecken | In der Schweiz häufig „das Lavabo“. |
| Buntstift | In der Schweiz und häufig auch in Österreich sagt man „der Farbstift“. |
| Kleber | In der Schweiz bedeutet „Kleber“ meist „Aufkleber“; zum Kleben sagt man dort „der Leim“ oder „der Klebstoff“ (in Österreich meist „der Klebstoff“). |
| Radiergummi | In Süddeutschland, Österreich und der Schweiz häufig auch „das Radiergummi“. |
| Spitzer | In Nord- und Mitteldeutschland sagt man meist „der Anspitzer“ („Spitzer“ ist Süddeutschland, Österreich und Schweiz). |
| Federmäppchen | Stark regional: in Österreich „das Federpennal“ oder „Pennal“, in der Schweiz „das Etui“ oder „Schuletui“, in Teilen Deutschlands „die Federtasche“, „Federmappe“ oder „das Mäppchen“. |
| Schulranzen | Stark regional: in Österreich „die Schultasche“, in der Schweiz „der Schulthek“ oder „Thek“, in Teilen Deutschlands auch „die Schultasche“ oder „der Tornister“. |
| Schultüte | In Ostdeutschland oft „die Zuckertüte“; in der Schweiz ist der Brauch deutlich weniger verbreitet. |
| Bücherei | In der Schweiz (und oft auch in Österreich und Deutschland) ist „die Bibliothek“ gebräuchlicher. |
| Knete | In Österreich meist „die Knetmasse“ oder „das Plastilin“, in der Schweiz auch „das Knet“ oder „Plastilin“. |
| Kuscheltier | In Österreich und der Schweiz sind „das Stofftier“ oder „das Plüschtier“ gebräuchlicher. |
| Roller | In der Schweiz „das Trottinett“ („Trotti“), in Österreich oft „der Scooter“ oder „Tretroller“. |
| Fahrrad | In der Schweiz sagt man „das Velo“. |
| Rutsche | In Österreich und der Schweiz oft auch „die Rutschbahn“. |
| Sandkasten | In Österreich sagt man „die Sandkiste“. |
| Murmel | In Österreich „die Glaskugel“ oder „das Glaskugerl“, in der Schweiz „das Chugeli“ oder „die Glaskugel“, in Teilen Deutschlands auch „der Klicker“ oder „Knicker“. |
| Springseil | In Österreich oft „die Springschnur“. |
| Schnuller | In der Schweiz sagt man „der Nuggi“. |
| Kasperle | Süddeutsche Form; in Norddeutschland „der Kasper“, in Österreich „der Kasperl“, in der Schweiz „der Kasperli“. |
| Pfütze | In Österreich meist „Lacke“, in der Schweiz auch „Glungge“ („Pfütze“ ist aber bekannt). |
| Hubschrauber | In der Schweiz ist „Helikopter“ deutlich gebräuchlicher als „Hubschrauber“. |
| Laster | Vor allem in Nord- und Mitteldeutschland üblich; in Süddeutschland, Österreich und der Schweiz sagt man meist „Lastwagen“ oder „LKW“ (CH auch „Camion“). |
| Krankenwagen | In Österreich meist „Rettung“ oder „Rettungsauto“, in der Schweiz auch „Ambulanz“. |
| Straßenbahn | In der Schweiz heißt sie „Tram“ (ohne „ß“), in Österreich oft ebenfalls „Tram“ oder „Bim“. |
| Karren | Vor allem in Süddeutschland, Österreich und der Schweiz gebräuchlich; in Nord- und Mitteldeutschland sind „Karre“, „Schubkarre“ oder „Bollerwagen“ üblicher. |
| Schlitten | In Österreich oft „Rodel“; im Hinweis ist „rodelst“ in der Schweiz weniger üblich (dort sagt man „schlitteln“). |
| Reifen | In der Schweiz ist daneben „Pneu“ sehr gebräuchlich. |
| Zebrastreifen | In Österreich „Schutzweg“, in der Schweiz „Fussgängerstreifen“. |
| Müllauto | In der Schweiz „Kehrichtwagen“ oder „Abfallwagen“ („Müll“ ist dort unüblich), in Österreich auch „Müllwagen“. |
| Postbote | In Österreich meist „Briefträger“ oder „Postler“, in der Schweiz „Pöstler“ oder „Briefträger“. |
| Postbotin | In Österreich meist „Briefträgerin“ oder „Postlerin“, in der Schweiz „Pöstlerin“ oder „Briefträgerin“. |
| Friseur | In der Schweiz heißt der Beruf „Coiffeur“. |
| Friseurin | In der Schweiz heißt der Beruf „Coiffeuse“. |
| Schreiner | Vor allem in Süd- und Westdeutschland sowie der Schweiz üblich; in Nord- und Ostdeutschland und in Österreich sagt man „Tischler“. |
| Rechen | In Nord- und Mitteldeutschland sagt man meist „Harke“, in Süddeutschland, Österreich und der Schweiz „Rechen“. |
| Schubkarre | In Österreich sagt man meist „Scheibtruhe“, in der Schweiz auch „Garette“, in Süddeutschland oft „der Schubkarren“. |
| Laden | In Österreich sagt man meist „Geschäft“ statt „Laden“. |
| Krankenhaus | In Österreich und der Schweiz sagt man meist „Spital“. |
| Kasse | In Österreich ist auch „Kassa“ üblich. |
| Karussell | In Österreich sagt man häufig „Ringelspiel“. |
| Aprikose | In Österreich sagt man „Marille“. |
| Johannisbeere | In Österreich sagt man „Ribisel“. |
| Zucchini | In der Schweiz sagt man „Zucchetti“ (meist im Plural). |
| Kohl | In Österreich sagt man meist „Kraut“ (Weißkraut, Rotkraut), in der Schweiz auch „Kabis“/„Chabis“. |
| Blumenkohl | In Österreich sagt man „Karfiol“. |
| Sellerie | In Österreich und der Schweiz oft mit Artikel „die Sellerie“ statt „der Sellerie“. |
| Soße | In der Schweiz schreibt man „Sauce“ oder „Sosse“ (kein ß), auch in Österreich ist „Sauce“ üblich. |
| Frikadelle | Stark regional: in Berlin/Ostdeutschland „Bulette“, in Süddeutschland „Fleischpflanzerl“ oder „Fleischküchle“, in Österreich „Faschierte Laibchen“, in der Schweiz „Hacktätschli“. |
| Würstchen | In Österreich sagt man „Würstel“, in der Schweiz „Würstli“. |
| Hähnchen | In Süddeutschland und Österreich sagt man „Hendl“, in der Schweiz „Poulet“ oder „Güggeli“. |
| Krapfen | Stark regional: in Bayern und Österreich „Krapfen“, in Nord-/Westdeutschland und der Schweiz „Berliner“, in Berlin/Ostdeutschland „Pfannkuchen“, in Hessen „Kräppel“. |
| Plätzchen | In Österreich sagt man „Kekse“ (Weihnachtskekse), in der Schweiz „Guetzli“. |
| Croissant | In der Schweiz sagt man „Gipfeli“, in Österreich oft „Kipferl“ (wobei „Croissant“ überall verstanden wird). |
| Pausenbrot | Vor allem in Deutschland gebräuchlich; in Österreich: Jause (Jausenbrot), in der Schweiz: Znüni, in Süddeutschland oft: Brotzeit oder Vesper. |
| Zuckerguss | In Österreich meist: Zuckerglasur (oder Glasur). |
| Flur | Vor allem in Deutschland gebräuchlich; in Österreich: Vorzimmer oder Gang, in der Schweiz: Gang oder Korridor, in Süddeutschland oft: Diele. |
| Kopfkissen | In Österreich meist: Polster oder Kopfpolster. |
| Tüte | Vor allem in Deutschland gebräuchlich; in Österreich: Sackerl, in der Schweiz: Sack oder Tragtasche. |
| Fußmatte | In Österreich meist: Fußabstreifer oder Abstreifer (in der Schweiz: Fussmatte). |
| Grill | In Österreich oft: Griller. |
| Fliese | In der Schweiz meist: Plättli. |
| Backofen | In Österreich meist: Backrohr (oder Rohr). |
| Tuschkasten | Vor allem in Nord- und Mitteldeutschland; in Süddeutschland, Österreich und der Schweiz meist: Malkasten, Farbkasten oder Wasserfarben. |
| Wachsmaler | Vor allem in Deutschland umgangssprachlich; sonst meist: Wachsmalstift, Wachsmalkreide oder Ölkreide (AT). |
| Filzstift | In der Schweiz oft: Filzschreiber. |
| Kaufladen | In Österreich, der Schweiz und Teilen Deutschlands meist: Kaufmannsladen (in der Schweiz auch: Lädeli). |
| Fahrkarte | In der Schweiz meist: Billett, in Österreich oft: Fahrschein oder Ticket. |
| Gehweg | In Österreich: Gehsteig, in der Schweiz: Trottoir, in Teilen Deutschlands auch: Bürgersteig. |
| Spielstraße | Vor allem in Deutschland gebräuchlich; in Österreich: Wohnstraße, in der Schweiz: Begegnungszone. |
| Eisdiele | Vor allem in Deutschland gebräuchlich; in Österreich: Eissalon, in der Schweiz: Gelateria oder Glacediele (Eis heißt dort Glace). |
| Freibad | In der Schweiz meist: Badi. |
| Rummel | Vor allem in Nord- und Ostdeutschland; in West- und Süddeutschland: Kirmes, Jahrmarkt, Volksfest oder Kirchweih; in Österreich: Kirtag oder Jahrmarkt; in der Schweiz: Chilbi. |
| Fahrradhelm | In der Schweiz: Velohelm. |
| Bürgermeisterin | In der Schweiz: Stadtpräsidentin oder Gemeindepräsidentin. |
| Schaffner | In der Schweiz meist: Kondukteur, in Österreich (und heute auch in Deutschland) meist: Zugbegleiter. |
| Torwart | In Österreich meist: Tormann oder Torhüter, in der Schweiz oft: Goalie oder Torhüter. |
| Torwartin | Im ganzen DACH-Raum unüblich; meist: Torhüterin oder Torfrau (in der Schweiz auch: Goalie). |
| Trikot | In Österreich oft: Dress, in der Schweiz oft: Leibchen. |

## French and Spanish next

The same format: `lexicon-fr.js` and `lexicon-es.js` with `[word, article, plural, age, spelling, category,
picture]` (article `le/la/l'/les`, `el/la/los/las`), their own `spellTier` (French: regular CV words first, then
silent endings, é/è/ê/ç, nasal vowels; Spanish: ñ, accents, ch/ll/rr, the silent h, b/v), their own clues, a
`words-fr.js` / `words-es.js` with the games' lists, a pairs generator from their own extra words, and per-language
branches in `gapsOf`, `oddStart` and `plainVowel`. Each needs a native-quality review (Spanish: from Spain and
Latin America). Their accented letters are ready ([the letters](#the-letters-ä-ö-ü-ß), `alphabet.js`): French
a-z with é è ê ë à â ç ù û ô î ï, Spanish with ñ á é í ó ú ü, with their screen-reader names; French and Spanish
words are shown in small letters like Dutch (their schools teach reading in small letters).
