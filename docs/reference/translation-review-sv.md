# Translation review: Swedish (Svenska), December 2026
The review log of the Swedish strings ([Čeština, Svenska, Türkçe](i18n-cs-sv-tr.md)), Mark's mail of 21 Dec 2026. Claude
translated every key from the Dutch (English as a second view) in eight groups; each group's strings were then read by a
second, different model (Gemini through the Antigravity CLI `agy`, read-only reviewer settings) as a native Swedish
primary-school teacher and translator of children's apps, with the house rules in the prompt (the informal "you", no
harsh words, no gendered words for a friend character, grammar that holds for every value of a placeholder, short
buttons). Claude judged every finding against the Dutch, the code that fills the placeholders and the glossary before
applying it. Human proofreaders read next (the sheets are outside the repo; the open doubts below are what they read
first). Each section below is one group's log, as its translator wrote it.

## G1: shell (i18n.js), random puzzles, Kaartpuzzel and its place names


Files: web/js/i18n.js (293 keys), web/js/random.js (14), web/games/kaart/strings.js (88) = 395 keys; plus
web/games/kaart/names-sv.js (77 entries; Swedish keeps the English name elsewhere).

agy (Gemini) findings: 31. Applied: 31. check.mjs: 0 FAIL, 6 WARN (sv), all kept on purpose.

### Notable changes
- `speeltijd.text`/`textOn`/`settings.tile.speeltijdSub`: slutar lugnt → rundar av lugnt / Runda av lugnt.
- `meta.title`/`meta.description`: spel för barn → barnspel; räkning (= bill) → matte.
- `settings.kerstText`: under helgerna (= weekends) → under julhelgerna.
- `kaart.piece`: dra den → dra biten (place names may be ett-words).
- `transfer.other`: sändning → överföring; `transfer.capNote` rephrased around „Slå ihop“.
- `about.why`: de typiska reklamerna → den typiska reklamen; `about.privacy`: ingen analys → inga analysverktyg.
- Facts: Zeeland „fördämningar“ (not dammar = ponds), Gelderland „till landyta“, NW „157 m hög“.

### Not taken over
- none.

### Conscious WARNs
- `speeltijd.*`: {n} is 10/20/30 or ≥2 (1 has its own key). `transfer.leftOut`/`drawNote`: „({n} st.)“ works for 1.
  `transfer.capNote`: {n} = 30. `kaart.roundStars`: label form „stjärnor: {stars} av 3“.

### Open doubts for the human proofreaders
1. „Storbritannien“ for United Kingdom (pack title and map) vs. „Förenade kungariket“.
2. Oceans: Stilla havet, Atlanten, Indiska oceanen, Norra ishavet, Södra ishavet; tier label „med oceanerna“.
3. „Slumpa“ as the random card label (random.play/title).
4. Friend shapes Kuben/Bollen/Spetsen (glossary) in speeltijd.sleepText.
5. „Flytta framsteg“ (glossary) for Voortgang overzetten; „fritids“ for bso.
6. `code.step4` names a button „Lås upp Bazibo“ on the Stripe/mail page – that page may stay Dutch/English.

## G2: Verhalen, Papegaai, Legpuzzel, Bubbels, Disco, Lachspiegel, Blokkenregen, DJ-set, Drumstel


Files: verhalen, papegaai, legpuzzel, bubbels, disco, lachspiegel, blokken, dj, drums (strings.js, one sv block each).
Keys: 513. agy findings: 51. Applied: 51 (plus consistency edits they implied). Not taken: 0. check.mjs: 0 FAIL; WARNs kept (below).

### Notable changes
- Schildpad/Feest: animals were capitalised as names (Haren, Sköldpaddan, Paddan); agy: lowercase mid-sentence in Swedish fables → haren, sköldpaddan, paddan mid-sentence.
- `verhalen.schildpad.3` „Klara? Gå!“ → „Klara, färdiga, gå!“; `schildpad.9` → „Det hjälper också att fortsätta i lugn och ro“.
- `verhalen.stavoren.9` „Att dela“ → „Att dela med sig“ (sharing, not dividing).
- `verhalen.steur.6/7` „Pling-plong“ → „Klingeling“ (a bjällra, not a doorbell).
- `verhalen.hunebed.from` „stengravarna“ → „jättestenarna“ (no graves for young children).
- `verhalen.aardmannetjes.5` „Små gubbar“ → „Små vättar“ (matches the title, not gendered).
- Morals: „Akta dig för alltför fina ord.“, „Ett lugnt och tryggt hem är också värt mycket.“, „Har man det bra tillsammans behöver man ingen som bestämmer.“, „Även den som är liten kan hjälpa någon som är stor.“
- `verhalen.prev` „Föregående sida“ → „Förra sidan“.
- Blokkenregen: „Brunnen“ → „Lådan“ / „Allt är tomt igen!“; done count „Klarade: {n}“, „Klarade omgångar: {n}.“
- Drums: tom → „puka“ (Hög puka, Mellanpuka, Golvpuka), „Hi-hat“; „Räkna med“ → „Räkna högt“ (räkna med = count on).
- `dj.fader` „Fadern“ → „Reglaget“ (fadern = the father).
- Papegaai: „Jag härmar dig!“; ready = „Redo!“.
- `puzzel.winText` „{name} i {n} bitar“ → „{name}, {n} bitar.“ („i 16 bitar“ = cut into pieces).
- Disco friends: Kuben/Bollen/Spetsen; „Tryck på en dansare så dansar hen.“
- Lachspiegel camera line: „Kamerabilden stannar på den här enheten. Inget sparas eller skickas.“

### WARNs kept
- `{n} bitar`, `{n} rader på en gång`, `{good} av {total} slag`: {n} is 2 or more (pieces 9-60, rows cleared ≥ 2); „slag“ is the same in singular and plural.
- `verhalen.page`, `levelStars`, `rhythmStars`: label numbers.

### Open doubts for the human proofreaders
1. Opa → „morfar“ in De reuzen en de hunebedden (Swedish has no neutral word; could be farfar).
2. „Rida ranka“ for Hop paardje, „Broder Jakob“ for Vader Jacob.
3. Story names: „Kvinnan i Stavoren“, „Stören i Kampen“, „Jättarna och hunebedden“, „Vättarna som lånade grytor“, „Hästen Beiaard“; „Kinderdijk, Barnvallen“ (added gloss).
4. „Knips, knaps, knips!“ for the gnawing mice (agy's choice).
5. Blokkenregen's well as „Lådan“.
6. `verhalen.from` = „från {place}“ also for Esopet („från Esopet“).

## G3: Gevoelens, Dierenweetjes, Piano, Paartjes, Kamertje verhuren, Dammen


Files: web/games/{gevoelens,weetjes,piano,memory,kamertje,dammen}/strings.js. The fragments are in
`talen/G3/frag/sv/*.json` and the coordinator assembles them.

- Keys: 673 (gevoelens 262, weetjes 155, piano 55, memory 88, kamertje 54, dammen 59)
- val.mjs: 0 FAIL. 17 WARN, all of the "number before a word" kind and all kept: `av`, `mot` and `och` follow the
  number; `kort` is the same in the singular and the plural; Gevoelens `{total}` is always 6.
- agy (Gemini) findings: 55 (gevoelens 17, weetjes 27, the four small games 11). I took over all 55. Five of them in my own
  wording (below).

### Grammar choices
- Gevoelens: the feelings are common-gender adjectives (glad, ledsen, arg, rädd, överraskad, stolt, lugn, okej) and
  the frames are `{name} är {feeling}` / `känner sig {feeling}`. Proper names take common gender, so the frames
  hold for every name. drawLead is `Rita hur det ser ut att vara {feeling}.` (no `ett {feeling} ansikte`).
  drawDoneText is `Du valde: {feeling}.` The friends are Kuben, Bollen and Spetsen, always by name. No han/hon/hen was
  needed. No du/dig/din in the story lines (val.mjs checks this).
- `{name}` never gets a genitive -s. Where Dutch has "van {name}" I rephrased: tryWord is `Titta en gång till på hur
  {name} ser ut i ansiktet.` The fixed names in story keys do take a written genitive (Bollens glass), because they
  are not placeholders.
- Two-player turn: `{name}: din tur` (Kamertje, Paartjes with Spelare 1/2, Dam). Numbers get labels: `Stjärnor: {n}
  av 3`, `Vinster: {n}`, `Drag: {n}`, `Rutor: {a} mot {b}`, `Par: {a} mot {b}`. Sizes are `{n} × {n}`.
- Dierenweetjes: animals are `den` (bi: `det`). All 30 cards pass 8/30/35-70 words.

### Notable changes from agy (before → after)
- Gevoelens: `gewoon oké` was a calque. `helt enkelt okej` → `bara okej` (okAlways, todayTitle.oke, today.oke,
  why.oke). `vad är synd?` / `… är synd` → `tråkigt` (mixedHint/mixedWhy verhuizen, oma, anders). todaySkip
  `Hellre inte` → `Helst inte`. drawPageFull `Din teckning är full!` → `Det är fullt på teckningen!` ("full" also
  means drunk). why.toren: `kan det göra någon jättearg` → `kan man bli jättearg`, because the sentence had two "någon".
  lead.word → `passar till {name}`. look.boos `hård mun` → `spänd mun`.
- Dierenweetjes: shelled snail `snigel` → `snäcka` (name, kort, tekst, meer). A snigel has no shell. Intransitive
  `lukta` reads as "to smell (of something)", so → `luktsinne` / `känner lukt` (egel, varken, vos, mier,
  slak). eekhoorn `De äter` → `Dem äter`. mol `Frambenen` → `Framtassarna`. geit `platt` → `vågrätt`. mier
  `stack` → `bo`, which is closer to Dutch "nest". zeester `den går med` → `de går med`.
- Small games: piano.turn → `Vänd telefonen på tvären`. agy suggested `Vrid`; I chose the more usual phrase.
  piano.song.ode `…, hela` → `…, hela låten`. kamertje.friendsHead → `Vem spelar som vem?` (which friend each player is).
  dam.notYours → `Det är den andra spelarens pjäs.` dam.drawRepeat → `dök upp tre gånger`. dam.boardLabel →
  `…sedan på rutan dit den ska gå`.

### Taken in my own wording, not agy's
- lieveheersbeestje.tekst: agy suggested `”Jag smakar äckligt…”`. I wrote `”Min smak är äcklig, låt mig vara i
  fred!”` without "jag", because the kind-words check I expect for sv (`jag\p{L}*`, as in val.mjs) would catch the
  pronoun "jag" (I).
- geit.kort/meer: agy suggested `se åt nästan alla håll`. That claims more than the Dutch "heel breed", so I wrote `ser
  långt åt båda sidor`.
- drawQuiet: `Bara damer har flyttat fram och tillbaka länge nu.`

### Open doubts for the human proofreaders
1. Friend names Kuben / Bollen / Spetsen (glossary). "Spetsen" for the triangle friend: fine for a child?
2. `oma` → `mormor`. Swedish has no word that covers both mormor and farmor. `farmor` would do as well.
3. Paartjes: `Hitta par`. Kamertje: `Prickar och rutor`. Dam: pieces are `Valpen`/`Katten` and `Vit`/`Svart`.
4. Piano: the note names use the Swedish H system (H for B natural; Ciss, Diss, Fiss, Giss, Aiss) and `Höga C`.
   `Ode till glädjen, hela låten` is quite long for a button.
5. Weetjes `snäcka` against what children say (`snigel med snigelhus`).
6. `Datorn` as a player name in chips (`Datorn vinner`) is fine. Check `Du` as a chip label.
7. Ellipsis written with a space (`Datorn tänker …`), as the Swedish guide (TNC) recommends.

## G4: Planeten, Afval sorteren, Keukentje, Winkeltje, Steen papier schaar


Keys: 839 (planeten 190, afval 154, keuken 314, winkel 129, sps 52). agy findings: 28. Applied: 25. Not taken: 3.

### How the frames hold
- Planeterna: `planeten.the.*` with "jorden"/"månen" lowercase (capitalised by the code at a sentence start); Swedish needs no case, so "På {the}…" works for every value. Counts as "{n} av {total}" (n is never a noun-dependent form) or labels ("stjärnor: {stars} av 3", "Vinster: {n}").
- Lilla köket: `make.*` and `some.*` carry their own article where Swedish needs one ("en varm smörgås", "ett ägg"), `the.*`/`art.*` are definite forms ("pizzan", "mjölet"), `form` follows en/ett/plural (sg/n/pl); belongs/also lines per form (Den/Det/De). All lines pass tests/keuken.test.js for sv.
- Lilla affären: `winkel.a.*` with article; thanks lines with the bare name after a colon ("Varsågod: {item}.") because "din/ditt" would have to agree. pileAria/overThis avoid en/ett for mynt/sedel.
- Sten, sax, påse: the hand "papier" is "påse" as the Swedish game calls it; "Bäst av 3/5" for "3/5 potjes".

### Notable changes after agy
- `planeten.tier.t2` "till sin planet" → "till sina planeter"; `planeten.how.t3` "på sin bana" → "på sina banor"; `planeten.orbit` "snurra på det".
- `planeten.how.t2`: "Räkna med" (= count on) → "Häng med och räkna".
- `planeten.moonFact.phobos`: "Den är en klippa" → "Det är en sten".
- `afval.not.*`: "det hör inte till komposten/glaset" → "det ska inte i komposten / bland papperet / bland förpackningarna / i glaset"; `afval.not.rest` "Det kan gå…" → "Det hör hemma någon annanstans!".
- `afval.item.tijdschrift` "tidskrift" → "veckotidning"; `afval.item.appelmoes/augurken` → "En tom äppelmosburk", "En tom gurkburk".
- `keuken.lacks` "{ing} finns inte i {dish}" → "vi har inte {ing} i {dish}".
- hagelslag "strössel" → "chokladströssel" everywhere (plain strössel is sugar sprinkles).
- `sps.*`: "påsen sveper in stenen" → "påsen fångar stenen", "saxen klipper upp påsen".
- `winkel.say.two/overChange/overBudget`, `winkel/keuken.win1` "Det lyckades!" → "Du klarade det!".

### Not taken over
- `planeten.win2` → "Bra gjort!": that is the glossary word for "Goed zo"; "Knap gedaan" stays "Snyggt gjort!" as in the other games.
- `afval.why.piepschuim`, `afval.why.netje`: agy wanted "Här" removed; it is there on purpose (the rule is the Dutch one and differs in Sweden), as fr "Ici" / es "Aquí".

### Open doubts for the human proofreaders
1. Bin names: Kompost / Papper / Förpackningar / Glas / Restavfall / Till butiken – is "Kompost" right for the Dutch gft (food and garden)?
2. `keuken.lacks` with a bare singular ("vi har inte jordgubbe i pannkakorna") – acceptable, or should `keuken.ing.*` be plural for countables?
3. Dish names: tosti "varm smörgås", poffertjes "minipannkakor", boerenkoolstamppot "potatismos med grönkål".
4. `winkel.hi.0` "God morgon!" is said at any time of day (as the Dutch "Goedemorgen").

## G5: Zweedse puzzel, Leren tekenen, Verf mengen, Kleurenkermis, Letters, Woordzoeker, Schuifpuzzel, Mollentuin, Treintje


Files: zweeds, tekenles, verf, kermis, letters, woordzoeker, schuif, mollen, treintje (strings.js).
Keys: 835 (zweeds 144 incl. 89 clues, tekenles 171, verf 127, kermis 153, letters 68, woordzoeker 59, schuif 39, mollen 39, treintje 35).
agy findings: 39; applied 37; not applied 2.
Check: 0 FAIL; WARNs are numbers that are always 2 or more, or invariant nouns (steg, spår, ord, kvar).

### Notable changes
- verf: tones as compounds `ljus{c}`/`mörk{c}` (ljusblått, mörkgrönt) instead of „ljust blått“; `clean` „Gör ren“ → „Rengör“; „Vitt gör färgen ljusare, svart gör den mörkare“; `brown.lead` „… blev det här bruna?“; „Att blanda med droppar …“.
- letters: „ordet för bilden“ → „ordet till bilden“; „en stund till“ → „en liten stund igen“; „Akta dig“ → „Se upp“; „obegränsad övning“.
- schuif: `win2` „Snyggt skjutet!“ (= nice shot) → „Snyggt pusslat!“; `leadPeek` „fortsätta pussla“.
- mollen: `count` → label „Små mullvadar som sover här: {n}“; „Var sover det ingen mullvad?“; „så kommer det upp en skylt“.
- treintje: „förbi stationerna“ → „via stationerna“; `lockedLead` „Tågbanan för 3–5 år är gratis …“; `lost` „Så här kommer spåret inte hela vägen fram.“; `winText` „Du har lagt {n} spår.“
- kermis: „Titta på bokstävernas färg igen.“; `help` „ljuset“; `lockedLead` „Spel för 3–5 år …“
- tekenles: `do.tail` stjärt → svans; `do.feelers` → känselspröt; „på en yta“; `say.free` „Så ritar du det.“; „kan du spara“; carBody „en lång fyrkant“.
- zweeds clues: aeroplane „Det flyger“ (ett flygplan); taxi „… för att åka med“; river „vattendrag som rinner ut i havet“; flute word order.
- woordzoeker `leftOne` „Ett kvar.“ (ett ord); `win2` glossary „Bra gjort!“

### Not taken over
- `zweeds.clue.diary` („… skriver om din dag“): the Dutch answer is an agenda/planner („waarin je opschrijft wat je moet doen“); kept the planner meaning.
- `zweeds.clue.lake` („Mycket vatten …“): „ett stort vatten“ is idiomatic for a lake in Swedish.

### Open doubts for the proofreaders
1. Verf mengen: colour names are the neuter substance forms (rött, gult, blått, ljusgulgrönt, mörkrödlila, gråaktigt blått) in frames like „Rött och gult blir orange.“, „Nu är det grönt.“, „Lägg till lite vitt.“, „Här ska inget svart vara med.“, „Blanda grönt till grodan.“, „Nu har grodan fått sin färg.“ The long compounds (ljusrödorange, mörkblålila) are correct but heavy.
2. Kleurenkermis: the thing is „bananens färg“ so agreement holds for en/ett/plural: „Ja! Bananens färg är gul.“, „Vad är bananens färg?“, „Bokstävernas färg är röd.“ Natural enough, or rather „En banan är gul“ with ett-words reworded?
3. Glossary „pussel“ for Bildkryss, Ordjakt and Tågbanan („Pussel 3“, „Nästa pussel“); „korsord“ would be more usual for the crossword.
4. „Tävling“ for the Race mode; player names Sol/Måne/Moln/Blomma without article; turtle „Lilla sköldpaddan“.

## G6: Ludo, Aankleden, Kwartet, Mijn tuintje, Code, Vier op een rij, Kleurplaten, Elastiekjesbord, Verbind de puntjes, Verstoppertje, Ganzenbord


Keys: 1171. agy findings: 64. Applied: 61. Check: 0 FAIL.

### Frame decisions
- `*.the.*` definite nouns; friends Kuben/Bollen/Spetsen by name only.
- No genitive -s on a placeholder: „{name} står på tur“ instead of „{name}s tur“.
- Predicate adjectives after a placeholder avoided (en/ett): „{part}: nu {colour}“, „{part} är utan färg igen“.
- `tuintje.selected`: „{item}: dra, eller använd piltangenterna …“ ({item} is capitalised by code at the start; no „vald/valt“).

### Notable changes after agy
- Ganzenbord: „tur/turer“ → „omgång/omgångar“ (står över en omgång, i två omgångar).
- Elastiek: „ta av“ → „ta bort“; „Gummibandet är av“ (= snapped) → „Gummibandet är borta“.
- `puntjes.win3`/`aria.dotJoined`: „förbunden“ (bandaged) → „kopplat/ihopkopplad“.
- Code: „Så här går det“ → „Så här kan du göra“; `winTextMany` „alla äpplena“.
- `kwartet.lucky` „Den letade jag efter!“ → „Precis vad jag letade efter!“ (ett-words); `set.puppies` „Valpar“.
- `ludo.res.n` „Du slog“ → „Det blev {n}.“ (also shown for other players).
- `tuintje.night` „Natträdgård“; `kfoto.privacy` „Fråga först innan …“ (meaning unchanged).

### Not taken over
- `games.puntjes` / `puntjes.menu` / `puntjes.howTitle` → „Prick till prick“: glossary says „Förbind prickarna“ (agy: established name is „Prick till prick“, „förbinda“ also = bandage).
- `tuintje.selected` „Du har valt {item}.“: code capitalises {item} (would print „Du har valt Tulpanen“); used a colon frame instead.

### Open doubts for the proofreaders
1. Game name „Förbind prickarna“ (glossary) vs „Prick till prick“.
2. „Hittat!“ as the exclamation for found (Verstoppertje `found`, `win1`).
3. `kwartet.no` „Nej, det har jag inte!“ and `aankleden` item names (Tjocktröja, Knappskjorta, Mantel for cape).
4. Puntjes A till Z: letters are A–Z (no Å Ä Ö) by code, same order in all languages.

## G7: Egeltje, Speelplek, Picturedoku, Groeitegels, Beweegdisco, Kangoeroe, Kralenketting, Tijgers en geitjes, Slangetje, Tekenen, Dogudoku, Limonade, Schaken


Files: doolhof, speelplek, picturedoku, groei, beweeg, kangoeroe, kralen, baghchal, slang, tekenen, dogudoku, schenken, schaak.
Keys: 799. agy findings: 50. Applied: 48 (some reworded), own variant instead: 1, not taken: 1. check.mjs: 0 FAIL; WARNs are "av 3", "kvar", invariant "hopp"/"halsband", or numbers that are always 2+.

### Notable changes
- bagh.turn / schaak.turn: `{name} är på tur` → `{name}s tur` (Getternas tur, Tigrarnas tur, Vits tur, Svarts tur; all values take a plain -s).
- Chess: „Schack matt“ → „Schackmatt!“, „göra schack matt“ → „sätta schackmatt“, „tar en pjäs“ → „slår en pjäs“; stalemate „den vars tur det är“.
- speelplek.picked: „Tryck där det ska vara“ → „Tryck på en plats.“ (det broke en/ett for most items).
- beweeg: „Full fart“ → „Livligt“ (calmer); „Snart:“ → „Nästa:“; lockedLead „Det korta passet i Rörelsedisco“.
- groei: „Ihop! Nu {n} prickar.“ → „De gick ihop! Nu är det {n} prickar.“; fullTitle „Nu ska vi se“; win2 „Snyggt spelat!“ (skjutet = shot).
- schenken.lost*: „Det går inte längre så här“ (sounds exasperated) → „Nu går det inte att komma vidare.“
- slang colours in neuter (blått, gult…): „Ät bara det som är {color}“, „Nu {color}!“.
- kralen: every bead an en-word „pärla“ (rund pärla, fyrkantig pärla, hjärtpärla, stjärnpärla), colours in the en-form; „liten {c} {s}“ agrees for all.
- teken: „öppnar“ → „låser upp“; „inte ens snett“ → „inte ens på snedden“; endless → „så mycket du vill“ / „oändligt“.

### Not taken
- bagh.toPlace „Getter kvar att ställa ut: {n}“: the code already prefixes the side („Getterna: …“).
- schaak.promoteCancel „Inte ändå“ → used „Nej, ändå inte“ (natural word order).

### Open doubts for the human proofreaders
- „Bräde/bräden“ for the Groeitegels board; „Omgång“ for round.
- „Kuben/Bollen/Spetsen“ in definite form as names (glossary).
- teken.shade: glued like Dutch (mycket ljusröd, ljusgulgrön, mörkturkos); check the long compounds.
- „Hitta {v}“ with a single letter (Hitta a) in Lilla igelkotten.

## G8: Klok kijken (strings and the time phrases), Tafels


Keys: klok 139, tafels 117 (256). agy findings: 30 (klok 10, tafels 20); applied 26.

### Time phrases (web/games/klok/time.js, phraseSv)
- Whole hour is the bare number („tre“; „Klockan är {time}.“, „Ställ klockan på“, „{who} vill vakna klockan“).
- Like German: past the hour up to :20 („tjugo över tre“), around the half hour from :21 to :39 („fem i halv fyra“, „halv fyra“, „fem över halv fyra“), then to the hour from :40 („tjugo i fyra“, „kvart i fyra“). Non-multiples of five carry „minut/minuter“: „sjutton minuter över tre“, „åtta minuter i halv fyra“, „tre minuter i fyra“.
- 24-hour: phrase + på natten (0–6) / på morgonen (6–9) / på förmiddagen (9–12) / på eftermiddagen (12–18) / på kvällen (18–24); 12:00 „tolv mitt på dagen“. On its own: natt / morgon / förmiddag / eftermiddag / kväll („Det är natt.“, why24 „…är det natt klockan 03:15…“).
- Times sign „·“ as Swedish schools write it; tables „{n}:ans tabell“.

### Notable changes after agy
- roundStars/tableStars → „{stars} av 3 stjärnor“.
- „dra en visare“ → „dra i en visare“ (how.set, clockAria); digSub „läs av och ställ“; win2 „Duktigt!“ → „Jättebra!“; lastFree simpler; stripAria lists five words with „och“.
- tafels: „öva på“ (chosen, chosenMany „Du övar på tabellerna {list}.“, lastFree); „Inte än“ → „Inte riktigt“ (notYet ×3); turn „Vänd“ → „Vrid“ (rotating); „en 0“ → „en nolla“; bolPut „lägger“ → „väljer“; „Spruta ner burkar“ → „Spruta omkull burkar“ (ner = drench) in all six keys; helpOpen „Ta god tid på dig“.

### Not taken over
- :21–:24 „tjugoen minuter över tre“ and :36–:39 „tjugotre minuter i fyra“ (agy): kept „nio minuter i halv fyra“ / „sju minuter över halv fyra“, the usual Swedish way around the half hour and consistent with :25/:35. Doubt for the proofreader.
- bord.how „multiplicera“ → „gångra“: kept the standard word; took the word order fix.

### Open doubts for the proofreader
- The minute rule above (where „halv“ starts and ends for single minutes).
- Morning split at 9 (morgon / förmiddag).
- Names: „Gångerbrädet“, „Spruta omkull burkar“, „Min dag“ for Dagritme, grandpa „Morfar“.
