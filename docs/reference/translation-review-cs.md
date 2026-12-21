# Translation review: Czech (Čeština), December 2026
The review log of the Czech strings ([Čeština, Svenska, Türkçe](i18n-cs-sv-tr.md)), Mark's mail of 21 Dec 2026. Claude
translated every key from the Dutch (English as a second view) in eight groups; each group's strings were then read by a
second, different model (Gemini through the Antigravity CLI `agy`, read-only reviewer settings) as a native Czech
primary-school teacher and translator of children's apps, with the house rules in the prompt (the informal "you", no
harsh words, no gendered words for a friend character, grammar that holds for every value of a placeholder, short
buttons). Claude judged every finding against the Dutch, the code that fills the placeholders and the glossary before
applying it. Human proofreaders read next (the sheets are outside the repo; the open doubts below are what they read
first). Each section below is one group's log, as its translator wrote it.

## G1: shell (i18n.js), random puzzles, Kaartpuzzel and its place names


Files: web/js/i18n.js (293 keys), web/js/random.js (14), web/games/kaart/strings.js (88) = 395 keys; plus
web/games/kaart/names-cs.js (place names by English name, 116 entries + CS_POINT_NAMES for the city Lucemburk).

agy (Gemini) findings: 58 (56 strings, 2 place names). Applied: 54. check.mjs: 0 FAIL, 7 WARN (cs), all kept on purpose.

### Notable changes
- `kaart.where`: Kde je {name}? → Najdi: {name} — plural place names (Atény, Helsinky, Brémy, Drážďany) break „je“.
- `kaart.thatIs`: To je {name}. → Na tomto místě: {name}. ; `kaart.goodName`: Tady je {name}. → Správné místo: {name}. (same reason).
- `fav.added`/`fav.removed`: {name} je … → Hra {name} je … — plural game names (Omalovánky, Šachy).
- `devices.count`, `transfer.part`, `transfer.progress`, `kaart.progress`, `kaart.winText`: „1 z {n}“ → label or {a}/{b} form (z/ze vocalisation before 2, 3, 4, 7…).
- `about.how`: které běží → kteří běží (agenti, masc. animate).
- Colloquial out: Tuhle/Tohle/Takhle → Tuto/Toto/Takto, moc → příliš/tak, třeba → například, taky → také, nesedí → není správný/nesouhlasí.
- `meta.description`: hodiny → určování času (clock reading, not „hours/lessons“).
- `settings.insta`: Sleduj {brand} → Sleduj aplikaci {brand} (keeps {brand} in apposition, nominative).
- Facts: Utrecht and Limburg now named in the nominative; „Flevoland býval mořem“; „Lüneburské vřesoviště“ (singular).
- Names: Alaska → Aljaška.

### Not taken over
- `appCode.link`, `appCode.orCode`, `appCode.restoreNone`, (part of) `appCode.noStore`: tady → zde. „tady“ is standard (not colloquial) and warmer; „zde“ reads official.
- name Georgia: Georgie → Georgia. Kept „Georgie“ (Czech Wikipedia, atlases use it for the US state); doubt below.

### Conscious WARNs
- `speeltijd.minutes`/`textOn`: {n} is only 10, 20, 30 (minut/minutách right).
- `speeltijd.left`: „asi {n} min.“ abbreviation works for every n (1 has its own key).
- `transfer.capNote`: {n} is always 30. `devices.count`, `kaart.roundStars`: word after the number is a preposition.

### Open doubts for the human proofreaders
1. Game name „Mapové puzzle“ and „skládání“ for the puzzle tiers; „hádanka“ (glossary for puzzle) in random.js reads as „riddle“ – fine for Picturedoku/Dogudoku/Treintje?
2. `kaart.where` „Najdi: {name}“ / `kaart.thatIs` „Na tomto místě: {name}.“ – acceptable, or rather case forms per name?
3. Parents' texts in „ty“ (as briefed); „Pro rodiče“ texts fine in ty?
4. „Kamarádi brzy půjdou spát“ (speeltijd.almost/glassText): masculine generic plural for the friend shapes – OK, or „tvary“ everywhere?
5. `code.step4` names a button „Odemknout Bazibo“ on the Stripe/mail page – that page may stay Dutch/English.
6. Names: Georgie vs Georgia (US state); Limburg/Zeeland/Gelderland kept Dutch; Frísko; Kyjev; Severní ledový oceán.
7. Thousand separator in facts („5 000“, „1 141 metrů“): brief rule; Czech 4-digit numbers often written without it.

## G2: Verhalen, Papegaai, Legpuzzel, Bubbels, Disco, Lachspiegel, Blokkenregen, DJ-set, Drumstel


Files: verhalen, papegaai, legpuzzel, bubbels, disco, lachspiegel, blokken, dj, drums (strings.js, one cs block each).
Keys: 513 (verhalen 234, papegaai 32, legpuzzel 31, bubbels 30, disco 25, lachspiegel 33, blokken 35, dj 41, drums 52).
agy findings: 38. Applied: 37. Not taken: 1. check.mjs: 0 FAIL; WARNs read and kept (see below).

### Notable changes
- Verhalen `.from` lines: `Domovem tohoto příběhu je <place>.` (nominative), because the test needs the exact `.place` string inside `.from` and „z Řecka“ would not contain „Řecko“. `verhalen.from` = „Odkud: {place}“, map labels „… se špendlíkem. Místo: {place}“.
- Esopet `.from`: „Tato bajka je z knihy Esopet. Je to kniha bajek z Nizozemska a Flander, stará asi 750 let.“
- `verhalen.schildpad.3`: „Připravit? Start!“ → „Připraveni? Start!“ (agy: infinitive does not work as a question).
- Mice: pípají → piští / zapiští everywhere (agy: mice squeak „pištět“; „pípat“ is birds).
- `verhalen.feest.2`: „chce … moc ráda“ → „by … moc ráda šla“ (agy: chtít + rád is ungrammatical).
- `verhalen.aardmannetjes.6-8`: pánve → hrnce (the Dutch pannen are cooking pots for soup; matches the title).
- `verhalen.hunebed.7`: rewritten to „Valili je po kmenech stromů, pomáhali si silnými lany a spoustou rukou … Táhli všichni spolu!“.
- `verhalen.leeuwmuis.3`: „Ty, a pomoci mně?“ → „Ty že mi pomůžeš?“
- `verhalen.kikkers.moral`: → „Když je nám spolu dobře, nepotřebujeme žádného pána.“
- `bubbels.win1`/`drums.win1` „Dobrá práce!“ → „Výborně!“ (glossary); win2 → „Skvěle!“.
- `disco.song.discobal` „Disko koule“ → „Diskokoule“.
- `papegaai.say.ready` „Hotovo!“ → „Můžeme!“ (Klaar here = ready, not done).
- `drums.rhythm.jacob*` = „Bratře Kubo“ (the Czech Frère Jacques); `paard1` = „Koníček hopsá“.
- Gender: no past tense for the child or the parrot (bubbels.allFree „Všechny úrovně zdarma jsou hotové!“, drums.winText „Zahráno: {rhythm}!“, papegaai.say.nothing „Nic nebylo slyšet.“, listeningTap „Až domluvíš…“). Disco: „Klepni na postavičku a začne tančit“ (no tanečník/he).
- Lachspiegel camera line kept exact in meaning: „Obraz z kamery zůstává v tomto zařízení. Nic se neukládá ani neodesílá.“ (the camera image stays on this device; nothing is kept or sent).

### Not taken
- `blokken.clearedMany` „Hurá, {n} řady najednou!“: in 8-10 all shapes are in play, so {n} can be 5 (a five-long piece) → „5 řady“ would be wrong. Kept „Hurá, řad najednou: {n}!“.

### WARNs kept
- `puzzel.pieces`/`puzzel.winText` „{n} dílků“: {n} is only 9, 16, 25, 30, 48, 60 → always 5+.
- `drums.beatText` „z {total} úderů“: genitive plural after „z“ holds for every total ≥ 2.
- `verhalen.page`, `levelStars`, `rhythmStars`: number is a label value („Stránka 3 z 9“, „hvězdy: 2 ze 3“).

### Open doubts for the human proofreaders
1. `verhalen.from` „Odkud: {place}“ and the `.from` frame „Domovem tohoto příběhu je …“: natural enough for a parent reading aloud?
2. Story names: „Koulející se rýžová kulička“, „Obři a hunebedy“, „Kouzelný kůň Beiaard“, „Skřítci, kteří si půjčují hrnce“.
3. Fables keep natural grammar: liška (f) in Liška a havran / Liška a čáp, while the Dutch fox is male; havran (m) though the Dutch raven is female.
4. „Kinderdijk, Dětská hráz“ (added gloss of the name in page 9).
5. DJ: „toetjes“ = „zvuková tlačítka“, „toetsen“ = „klávesy“; drum pads „Činel crash/ride“, „Kotel“ (floor tom).
6. „Koníček hopsá“ for Hop paardje; „Bratře Kubo“.
7. `blokken.solved` „Dokončeno: {n}×“.

## G3: Gevoelens, Dierenweetjes, Piano, Paartjes, Kamertje verhuren, Dammen


- Keys: 673 (gevoelens 262, weetjes 155, piano 55, memory 88, kamertje 54, dammen 59).
- agy (Gemini) proofread: 5 batches, 67 findings; 64 applied (5 of them in my own wording), 3 not taken.
- `val.mjs cs`: 0 FAIL. The 12 WARNs left are "number before a word" hits that are labels, dot names (A1),
  fixed values of 5 and up (`{n} kartiček` 6-24, `{boxes} čtverečků` 9-100) or "ze 3".

### Grammar choices (frames)

- Feelings are nouns whose accusative is the same as the nominative (radost, smutek, zlost, strach, překvapení,
  hrdost, klid), so `{name} cítí {feeling}` works for all of them. Oké is `v pohodě`, and it only reaches
  `yesOk` (`{name} je {feeling}`) and the drawing lines, which use a colon (`Pocit: {feeling}`). The labels under
  the faces are nouns, so they never show whether the child is a boy or a girl.
- `{name}` is only ever in the nominative: as the subject or after a colon (`{name}: které slovo se hodí?`,
  `Na tahu: {name}`, `{name} má čtvereček!`, `{name} vyhrává!`).
- No past tense for the child (`Vyhráváš!`, `Tvůj pocit: …`, `Písnička „{song}“ je dohraná!`, `Sólo` and not
  `Sám`). No past tense for the friends either (the stories are in the present).
- Numbers carry a label (`Hvězdy: {n} ze 3`, `Výhry: {n}`, `Tahy: {n}`, `Čtverečky: {a} proti {b}`). Counts
  of the form "n of total" use a slash (`{n} / {total}`), because the Czech preposition is `z` or `ze`
  depending on the number.

### Notable changes after agy (key: before → after, why)

- `gevoelens.mixedHint.school`, `mixedWhy.school`, `mixedWhy.duikplank`: `napínavé` → `z toho jde (trochu) strach`.
  Czech `napínavé` means exciting or suspenseful and does not point to the "scared" face (Dutch `spannend`).
- `gevoelens.meterLead.verdrietig`: `má smutek` → `cítí smutek`, because `mít smutek` means being in mourning.
- `gevoelens.today.trots`: `ti fandí a má z tebe radost` → `{name} je na tebe hrdá`. This keeps the word
  "proud". `hrdá` agrees with the grammatical gender of Kulička (Bol's name, the only filler), which the brief
  allows.
- `gevoelens.helper/helps.knuffel`, `today.verdrietig`: `obejmutí` → `objetí`, the common word for a hug.
- `gevoelens.mixed.anders`, `mixedHint.anders`: `není to to, v co Špička doufá` → `ale ne ten, který si Špička přeje`.
- `gevoelens.winText`, `mixedWhy.anders`, `okAlways`: the calque `smí být` / `je taky dobře` → `je v pořádku`.
- `gevoelens.progress`, `weetjes.cardOf`, `piano.progress`, `memory.found`: `{n} z {total}` → `{n} / {total}`
  (`z` or `ze`, depending on the number).
- `weetjes.c.koe.kort`: `dvakrát` → `ještě jednou` (the Dutch says "again", not "twice").
- `weetjes.c.uil.kort`: `úplně potichu` → `hodně potichu` (the Dutch says "very quietly", not "silently").
- `weetjes.c.hond.meer`, `schildpad.meer`, `papegaai.tekst`, `bij.tekst`, `lieveheersbeestje.meer`: case errors
  fixed (`Tepla se zbavuje`, `dožívají víc než sta let`, `Tomu, co říkají…`, `se spoustou nektaru`, dropped `jich`).
- `*.duoSub` (3 games): `po řadě` → `střídáte se na jedné obrazovce`.
- `kamertje.friendsHead`: `Kdo hraje s kým?` → `Kdo hraje za koho?` (which character each player is).
- `kamertje.drawText`: `Dobře zahráno vám oběma!` (ungrammatical) → `Skvělá hra od obou!`.
- `piano.lockedLead(Big)`: song titles in „…“, because `Blikej, blikej, hvězdičko` contains commas.

### Before agy, my own fixes

- Fact cards made longer, without new facts, where Czech fell under 35 words for `tekst` plus `meer`
  (leeuw, kip, egel, eekhoorn, schaap, muis, vlinder, vleermuis, octopus).
- `weetjes.c.hond.meer`: "wel kleine zweetklieren in zijn voetkussentjes" is kept as "has some", not "only".
- `weetjes.c.leeuw.meer`: `kočkovité šelmy` → `kočky` (šelma sounds like "beast of prey").

### Findings not taken over

- `weetjes.c.kikker.meer`: `taky` → `také`. `taky` is standard Czech (spisovné hovorové) and it is kept
  throughout the app's tone.
- `weetjes.c.geit.meer`: `zem` → `země`. `zem` is standard, and `země` could be read as the planet Earth.
- `weetjes.c.vleermuis.tekst`: `nechá se padat` → `padá`. `nechat se padat` is idiomatic Czech, and it is closer
  to the Dutch "laat zich vallen".

### Open doubts for the human proofreaders

1. `Hráč 1` / `Hráč 2` (Dvojice, Tečky a čtverečky) is the generic masculine form. Is it acceptable, or should it
   be something neutral?
2. `gevoelens.m.weg` `Nejlepší kamarád se stěhuje daleko` uses the generic masculine. Dutch `vriendje` is neutral.
3. `gevoelens.feeling.oke` = `v pohodě`. It is slightly informal. Is it fine as a face label for children?
4. `gevoelens.today.trots` `{name} je na tebe hrdá`. This is feminine because the name is Kulička. It would need
   a change if Bol's Czech name changes.
5. `gevoelens.drawKeptText` names Tekenen's album as „Moje kresby“ in Kreslení. Check this against the Czech
   strings of Tekenen, which another group translates.
6. Level names `Lehká / Střední / Těžká` (feminine, short for obtížnost) in Tečky a čtverečky and Dáma. Should
   they match the other games' Czech level names?
7. Song titles: `Bratře Kubo` (Frère Jacques), `Blikej, blikej, hvězdičko`, `Pro Elišku` (Für Elise),
   `V jeskyni krále hor`.
8. The thermometer level words `trochu / docela dost / hodně moc`.

### Coordinator changes after the proofread

- `gevoelens.story.cadeau`: „Před Kostičkou najednou leží dárek, jen tak.“ → „Najednou je tu dárek pro Kostičku, jen tak.“ (the Dutch and every other language say *for* Blokje, not *in front of*)
- `weetjes.c.vlinder.tekst`: „ochutnávat konečky svých nohou“ (tastes its own leg tips) → „ochutnávat špičkami svých nohou“ (tastes *with* them)

## G4: Planeten, Afval sorteren, Keukentje, Winkeltje, Steen papier schaar


Files: web/games/planeten, afval, keuken, winkel, sps (strings.js). Keys: 839 (planeten 190, afval 154, keuken 314, winkel 129, sps 52).
agy findings: 56. Applied: 49 (some as a variant). Not taken: 7.

### How the frames were made to hold
- Planety: every `{the}`/`{The}` is a nominative subject or stands after a colon ("{The}: tam vyskočíš výš než {h}."); `{host}` is an apposition after "planety" ("u planety {host}", "měsíc planety {host}"), which stays nominative for every planet. "Sem patří {hint}." makes every hint a nominative subject. Counts as labels ("Kolo {n}, hvězdy: {stars} ze 3", "Měsíce: {n}", "Výhry: {n}"); n of x as "{n}/{total}" (agy: "z" would need "ze" before 2, 3, 4, 6, 7). Fact numbers checked against facts.js: degrees ≥ 65 (stupňů), millions ≥ 58 (milionů), days ≥ 88 (dní), years ≥ 12 (let), billions are decimals (miliardy).
- Kuchyňka: the item strings carry the case of their frame: `make.*` accusative ("Děláme pizzu"), `the.*` genitive after "do" ("To patří do pizzy", "Vejce do pizzy nepatří"), `art.*` accusative ("Teď máme mouku"), `some.*` nominative. `form`: těstoviny and fazolky are 'pl' ("Ty patří…"), the rest 'sg'. All lines pass tests/keuken.test.js (capital, ≤ 75 characters) for cs.
- Obchůdek: `winkel.a.*` nominative ("Jablko, to stojí 2 €."); thanks lines put the bare name after a colon ("Tady to máš: {item}.").
- No past tense for the child or a friend character anywhere (winText: "Skvělá hra! Ty máš {kid}, {friend} má {them}.").
- No-break space after one-letter prepositions/conjunctions added by script.

### Notable changes after agy
- `*.progress`, `afval.dots`, `keuken.bowls/slots/winText`, `winkel.pips/progress/winText`, `sps.score`: "{n} z {total}" → "{n}/{total}" (z/ze vocalisation depends on the number).
- `planeten.notToScale`, `planeten.how.explore`: "ve skutečné velikosti" → "v měřítku" (meaning).
- `planeten.orbit`: "otáčej s ní" → "otáčej jí". `planeten.moonFact.phobos`: "skála" → "kus skály". `planeten.fact.jump`: + "do výšky".
- Colloquial forms out: taky → také, můžou → mohou, Děkuju → Děkuji, tohle/takhle/tyhle → toto/takto/tyto, Nejradši → Nejraději, Prima → Skvěle (keuken.say.yum, a neutral "nice", never "tasty"), Sedí to → Správně.
- `keuken.say.from`: "odkud se bere" → "odkud pochází".
- `sps.winText`/`sps.friendAria`: dropped "Soupeř" (a masculine noun for the otter/owl/frog).

### Not taken over
- `planeten.win2`, `keuken.win2`, `winkel.win2` → "Výborně!": the glossary's Výborně is for "Goed zo"; these keys are "Knap gedaan"/"Goed gedaan" and stay a set (Povedlo se / Dobrá práce / Skvělá práce) per game.
- `afval.bin.pmd` "Obaly" → "Plast, kov a nápojové kartony": too long for a bin label; kept the neutral name as fr "Emballages" (see doubts).
- `afval.tier.t3` zpátky → zpět: "zpátky" is standard Czech, kept.
- `keuken.fact.gist` shortening: it fit (facts may be 120 characters), and "Droždí jsou…" would break agreement.
- `winkel.tierLine` "{age} let" → "Věk {age}": the ages are ranges (3–5, 6–7, 8–10), all with "let".

### Open doubts for the human proofreaders
1. `afval.bin.pmd` "Obaly": a child may put a cardboard box or a jar there too ("obal"); Czech yellow bins say "Plasty". Alternative "Plasty a kovy" (then why-lines change).
2. `keuken.cook` "Kuchař" is a masculine noun (aria only); no neutral word found.
3. Dish names for Dutch dishes: tosti "toast se sýrem", poffertjes "lívanečky", boerenkoolstamppot "bramborová kaše s kadeřávkem", hagelslag "čokoládový posyp".
4. "Klepni" used for "tik" throughout (other groups may have chosen "Ťukni").
5. `winkel.say.twos/notes`: "Mince s dvojkou platí za dvě!", "Bankovka s pětkou platí za pět!" – natural?
6. Turkish/Czech capitalisation in keuken/winkel lines uses `toLocaleUpperCase()` without a locale; no Czech value is affected.

## G5: Zweedse puzzel, Leren tekenen, Verf mengen, Kleurenkermis, Letters, Woordzoeker, Schuifpuzzel, Mollentuin, Treintje


Files: zweeds, tekenles, verf, kermis, letters, woordzoeker, schuif, mollen, treintje (strings.js).
Keys: 835 (zweeds 144 incl. 89 clues, tekenles 171, verf 127, kermis 153, letters 68, woordzoeker 59, schuif 39, mollen 39, treintje 35).
agy findings: 47; applied 44 (some in my own wording); not applied 3.
Check: 0 FAIL; WARNs are `{a} a {b}` (colours, not numbers) and fixed labels.

### Notable changes
- Counters with "z {total}": `zweeds.progress`, `letters.progress`, `woordzoeker.progress`, `verf.progress`, `kermis.progress`, `treintje.count`, `tekenles.stepOf` → `{n} / {total}`; `kermis.winText`, `kermis.winTogether`, `letters.winText` → „Napoprvé správně: {right} (celkem {total}).“ (z/ze changes with the number: ze 2, ze 4, ze 6, ze 7).
- `*.lockedLead` (schuif, mollen, treintje): „je zdarma, kolikrát chceš“ → „je zdarma a můžeš hrát, kolikrát chceš“.
- „nekonečně nových …“ → „nekonečně mnoho nových …“ (zweeds, woordzoeker, verf).
- treintje: „kolem stanic“ (= going around them) → „přes stanice“; „Tú tú“ (car horn) → „Hú hú“; `treintje.lost` „trať nedojede“ → „Takhle se trať nedá dostavět.“
- kermis: „Dobře vidíš!“ → „Dobrý postřeh!“; `stroopWord` → „To je napsané slovo.“; `raceText` → „Všem to šlo skvěle!“
- schuif: „číslíčka“ → „čísílka“; `win2` → „Šikovně posouváš!“; „ve stejné řadě nebo ve stejném sloupci“.
- zweeds clues: instrumental of means without „s“ (Uděláš jím…, Stříháš jimi…, Utíráš se jím, Češeš si jím…); river/lake/mountain no calques („Velká voda“ means a flood); duck „kvá, kvá“.
- tekenles: `do.carBody` kvádr → obdélník; `do.dogEars` → „svěšené uši“; `do.spiral` → „veď čáru dokola až doprostřed“.
- `zweeds/verf/woordzoeker.win2` „Knap gedaan / Well done“ → glossary „Výborně!“

### Not taken over
- `verf.desc.lighter/darker` („Jako {c}, ale světlejší“): the code passes {c} already capitalised (cap(base)), so „Modrá, ale světlejší.“ is right.
- `kermis.thing.paddenstoel` „Muchomůrka“: the Dutch is the generic „paddenstoel“ / „deze paddenstoel“; kept „Houba“ / „barva téhle houby“.

### Design choices to check (open doubts for the proofreaders)
1. Verf mengen: colour names are feminine nominatives (barva implied: červená, světle modrá, tmavě zelená, našedle modrá). Every frame keeps them in the nominative: „{a} a {b}: vznikne z nich {c}.“, „Namíchej barvu: {c}. Potřebuje ji {the}.“, „Teď má {the} svou barvu.“, „Přidej trochu barvy: {c}.“, „Tahle barva sem nepatří: {c}.“, „Leží mezi těmito dvěma: {a} a {b}.“ Natural enough for a child?
2. Verf drops: „žlutá (kapky: 5) a modrá (1 kapka)“ (kapky/kapek would change with the number).
3. Kleurenkermis: the thing is given as „barva banánu“ etc. so every frame agrees: „Ano! Barva banánu je žlutá.“, „Je barva banánu opravdu modrá?“, „Jaká je barva banánu?“; the letters „Písmena jsou žlutá.“ (neuter plural = -á). The written colour words are feminine („červená“).
4. Glossary „hádanka“ for the puzzles of Obrázková křížovka, Osmisměrka and Vláček („Hádanka 3“); „křížovka“/„osmisměrka“ would be more usual there.
5. „Jeden hráč“ for „Alleen“ (to avoid the gendered „sám/sama“); race: „Ťuknutí vedle? Pak chvilinku počkáš.“
6. Lesson steps use „Nakresli X: popis“ with the description in the accusative („Nakresli hlavu: velký kruh.“, „Nakresli loďku: nahoře širokou, dole úzkou.“).
7. tekenles `keptText` „ve hře {game}, ve složce {album}“ relies on teken.mine being a nominative title (other group); `keep` says „Uložit k mým kresbám“ without the title.

## G6: Ludo, Aankleden, Kwartet, Mijn tuintje, Code, Vier op een rij, Kleurplaten, Elastiekjesbord, Verbind de puntjes, Verstoppertje, Ganzenbord


Files: pachisi, aankleden, kwartet, tuintje, codeer, vier, kleuren (incl. kfoto), elastiek, puntjes, verstop, ganzen.
Keys: 1171 (all Dutch keys of these 11 files). agy findings: 58. Applied: 38 (plus the same "Ťukni pro změnu" fix carried to pachisi/kwartet/vier/ganzen slot labels). Check: 0 FAIL.

### Frame decisions (deliberate)
- `aankleden.the.*` and `kwartet.the.*` are **accusative** (every frame uses them as an object: „má na sobě {item}“, „sundává {item}“, „zdobí {item}“, „Máš {card}?“, „Řekni si o {card}“).
- Verstoppertje: `the.*`/`an.*` nominative, frames ask „Kde je {a}? Hledej!“; `feat.*` carries its own preposition + instrumental („se žlutou mašlí“, so s/se is right), frame `with` = „{a} {f}“; `bare.*` is genitive after „bez“.
- Tuintje `the.*` nominative subject (capitalised by `cap`, now locale-aware).
- Counts as labels: „Výhry: {n}“, „Zbývá hodů: {left}“, „Kvarteta: {n}“, „karty: {n}“, „hvězdy: {stars} ze 3“.
- No past tense/adjective showing the child's or a friend's sex: „Počítat“ (not „Počítám sám“), „Nalezeno!“, „Pamatuješ si to dobře!“, „Přesně tuhle kartu!“.
- Vier coop: the friend is „druhý telefon“ (Czech has no neutral word for friend).

### Notable changes after agy
- `kwartet.ask`: „{name}, máš {card}?“ → „Má {name} {card}?“ (no vocative needed for Robo/Píp/Hráč 2).
- `kwartet.no` „Ne, tu nemám!“ → „Ne, nemám!“; `kwartet.lucky` → „Přesně tuhle kartu!“ (card gender).
- `pachisi.homeCount` „z {all}“ → „ze {all}“ ({all} is 2 or 4).
- `pachisi.limitText` → „vyhrává, kdo je nejdál“ (no masculine „ten, kdo došel“).
- `tuintje.selected` „Táhni“ → „Přetáhni to“ (bare „Táhni“ = go away).
- Ganzenbord: „deska“ → „herní plán“ (boardHead, classicSub, lockedBoard, boardLabel).
- `kfoto.privacy`: „čárovou kresbu“, „kdy uděláš fotku“ (meaning unchanged: stays on device, wiped at once, never sent).
- `vier.coop.*`: „Připoj se“, „Nedaří se připojit“.

### Not taken over
- Egeltje → „Ježeček“ (11 findings): glossary says Egeltje keeps its name. Note: indeclinable in „Kód s Egeltje“, „před Egeltje“.
- „Hádanka“ → „Úkol“ in Code (10 findings): glossary has puzzle = hádanka. agy's point is real (hádanka = verbal riddle); proofreaders decide.

### Open doubts for the proofreaders
1. Code: „Hádanka {n}“ vs „Úkol {n}“ / „Hlavolam {n}“ for coding levels (glossary vs meaning).
2. Egeltje undeclined in Czech sentences („s Egeltje“, „před Egeltje“): acceptable?
3. „Hráč 1/2“, „Hráč {n}“ is generic masculine (no neutral alternative); same for „dospělý“ style words.
4. `kwartet.ask` lost the direct address („Má Robo psa?“) – fine as a game line?
5. Board word: „deska“ kept for Ludo/Pachisi, Vier op een rij and Elastiekjesbord, „herní plán“ only in Husí hra.
6. Aankleden: friend dropped as „postavička“ in howText/menuBtn (kamarád would be masculine).
7. kleur.colour.* in feminine (barva) form as labels, also after „{part}:“ in Aankleden/Tuintje/Puntjes.

## G7: Egeltje, Speelplek, Picturedoku, Groeitegels, Beweegdisco, Kangoeroe, Kralenketting, Tijgers en geitjes, Slangetje, Tekenen, Dogudoku, Limonade, Schaken


Files: doolhof, speelplek, picturedoku, groei, beweeg, kangoeroe, kralen, baghchal, slang, tekenen, dogudoku, schenken, schaak (web/games/<id>/strings.js).
Keys: 799. agy findings: 52. Applied: 47 (some in my own wording), not taken: 4, own variant instead: 1. check.mjs: 0 FAIL; remaining WARNs read and kept (labels/"ze 3"/"z 5", goalDots).

### Notable changes
- Progress/score strings `{done} z {total}` (doolhof.progress, wordLabel, winText; kangoeroe.progress, pips, winText; beweeg.step; kralen.progress; slang.progress): → `{done}/{total}` (`Hned napoprvé správně: {right}/{total}.`), because z/ze depends on the number (ze 2, ze 3…).
- kangoeroe.lead.count: `Kolik skoků je z {a} na {b}?` → `Kolik skoků je od {a} do {b}?` (same z/ze problem).
- slang.lockedLead → `Úrovně hry Hádek zdarma: {free} (celkem {total}), …` (no z/ze; genitive "Hádka" would read as hádka = quarrel).
- pdoku/dogudoku.hintsLeft: `zbývá {n}` → `ještě {n}` (zbývají for 2-4).
- pdoku.stuck/stuck1/hintOnly: vejít se → hodit se (rules fit, not size).
- speelplek.sproeier: Kropicí hadice → Zavlažovač (it is a sprinkler).
- beweeg.parents: kolem sebe → kolem dítěte; klouzavé → kluzké ponožky. beweeg.howText: „pokračuje to samo“. beweeg.doneTitle → „Skvělý pohyb!“.
- slang colours: neuter adjectives (modré, žluté…) so „Jez jen {color}“, „Teď {color}!“ work for every colour.
- bagh.wins / schaak.wins → lowercase „výhry: {n}“ (code builds „Lehká, výhry: 3“).
- schaak.turn → „{name} je na tahu“ (Bílý/Černý first, no capital mid-sentence).
- kralen beads: every shape string is a masculine „korálek“ phrase (kulatý/hranatý/srdíčkový/hvězdičkový korálek), colours masculine, so „{c} {s}“ and „malý {c} {s}“ agree for every combination.
- Standard forms: můžou → mohou, kyblík → kbelík; „Dobrá práce/Skvělá práce“ for nl „Goed/Knap gedaan“ → Výborně! (glossary).

### Not taken
- doolhof.tierLine, doolhof.ages, kangoeroe.tierLine („Věk: {age}“): every age value in these games is a range ending in 5 or more (4-5, 5-6, 6-8, 5-6, 6-7, 7-8), so „{age} let“ is right.
- groei.goalDots „s {n} tečkami“: the only value is 8 (tier a3 goal), „s 8 tečkami“ is right.
- bagh.toPlace „Kozy k položení: {n}“: the code already prefixes the side name („Kozy: …“); used „ještě položit: {n}“ instead.

### Open doubts for the human proofreaders
- „Hádanka“ (glossary puzzle) for Picturedoku/Dogudoku grids: a Czech teacher might prefer „úloha“ or „mřížka“.
- „Deska“ for the Groeitegels board; „Ťukni“ throughout (some other files use „Klepni“).
- Kralen: „srdíčkový / hvězdičkový korálek“ are common in shops, but check they read well for 3-year-olds.
- Swedish-style labels like „tečky: {n}“ in groei.cell.dots / grewDots read a bit technical; they avoid the 2-4/5+ forms.
- teken.lockedLead/fullLead use „(nejvýš {free})“, „(nejvýš {max})“ to dodge number agreement; natural Czech today would be „3 kresby / 100 kreseb“ (constants FREE_DRAWINGS=3, MAX_DRAWINGS=100).
- beweeg moves mix nouns (Pochodování, Tleskání) and imperatives (Natáhni se), like the Dutch.

## G8: Klok kijken (strings and the time phrases), Tafels


Keys: klok 139, tafels 117 (256). agy findings: 25 (klok 18, tafels 7); applied 22.

### Time phrases (web/games/klok/time.js, phraseCs)
- Whole hours with their own noun: jedna hodina / dvě–čtyři hodiny / pět–dvanáct hodin.
- :15 „čtvrt na“ + accusative (čtvrt na jednu … na dvanáct), :30 „půl“ + genitive ordinal (půl jedné, půl druhé, půl třetí … půl dvanácté), :45 „tři čtvrtě na“ + accusative.
- Every other minute: „tři hodiny a pět minut“ (hour + „a“ + minutes; NBSP after „a“). Minute noun: 1 minuta, 2–4 minuty, 5–20 minut; compounds: 21/31/41/51 „dvacet jedna minut“ (genitive plural, agy), 22–24 „dvacet dvě minuty“ (agreement with the last word).
- 24-hour: phrase + part: v noci (0–6), ráno (6–9), dopoledne (9–12), odpoledne (12–18), večer (18–24). Morning is one part of the day in the app; only the word changes at 9. 12:00 is „dvanáct hodin v poledne“. On its own (klok.dig.partIs) the same words: „Je to v noci.“
- Frames rewritten so no case is forced on a phrase: itIs „Hodiny ukazují: {time}.“, setTo „Nastav hodiny takto:“, alarm.wants „{who} se chce probudit v tento čas:“, dig.is „{dig} se řekne: {say}.“, whyLater „Nejdřív: {earlySay}. Potom: {lateSay}.“

### Notable changes after agy
- minutes 21/31/41: „dvacet jedna minuta“ → „dvacet jedna minut“ (code + test).
- „24hodinové hodiny“ → „24hodinový čas“ (lockedLead, why24 „Ve 24hodinovém čase…“, digTier.t3, write24, clock24, alarmTier.t3 „budík s 24hodinovým časem“): tautology.
- klok.progress „{done} z {total}“ → „{done}/{total}“ and winText „Správně: {right}, celkem úkolů: {total}.“: {total} can be 7 → „ze 7“.
- klok.mode.setSub otoč → posuň; how.alarm „na dřív“ → „nastavíš pozdější nebo dřívější čas“; alarm.minuteUp/Down → Minuty dopředu/zpět; lastFree „Tohle bylo…“ → „To bylo poslední kolo tohoto druhu zdarma.“
- tafels.bord.notYet „skupin je {a}, v každé je {b}“ → „{a} {x} {b} znamená {a}krát po {b}“ (2–4 need „jsou“); support.one / notYet1 „jedna skupina po {b}“; support.swap „vyjde stejně jako“; bord.line/how „… jako první“; blik.winText „Skvěle namířeno!“.

### Not taken over
- klok.howTitle „Jak se hraje“ → „Jak na to“: „Jak se hraje“ is a normal heading.
- agy flagged a missing NBSP in hintSay: fixed in the generator, not a wording change.

### Open doubts for the proofreader
- Minutes other than quarters: „tři hodiny a dvacet pět minut“ chosen over „pět minut po třetí“ / „za pět minut půl čtvrté“. Is this what 2nd-grade books use?
- „dvacet dvě minuty“ vs „dvacet dva minut“.
- Splitting the morning at 9 (ráno / dopoledne). 0:00 is „dvanáct hodin v noci“ (not „půlnoc“).
- whyMark1/whyMarks: „Velká ručička je 1 čárku / 2 čárky za 5“: maybe „o 1 čárku dál než 5“.
- Times sign „·“ (as Czech schools write it); „Násobilka {n}“ with digits; „Násobilková deska“, „Sestřel plechovky“ names.
- Activity names (Snídaně, Do školy, Ovocná svačina, Venčení pejska…), sleepers (Kytička, Králíček, Dědeček…).
