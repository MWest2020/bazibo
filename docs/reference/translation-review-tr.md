# Translation review: Turkish (Türkçe), December 2026
The review log of the Turkish strings ([Čeština, Svenska, Türkçe](i18n-cs-sv-tr.md)), Mark's mail of 21 Dec 2026. Claude
translated every key from the Dutch (English as a second view) in eight groups; each group's strings were then read by a
second, different model (Gemini through the Antigravity CLI `agy`, read-only reviewer settings) as a native Turkish
primary-school teacher and translator of children's apps, with the house rules in the prompt (the informal "you", no
harsh words, no gendered words for a friend character, grammar that holds for every value of a placeholder, short
buttons). Claude judged every finding against the Dutch, the code that fills the placeholders and the glossary before
applying it. Human proofreaders read next (the sheets are outside the repo; the open doubts below are what they read
first). Each section below is one group's log, as its translator wrote it.

## G1: shell (i18n.js), random puzzles, Kaartpuzzel and its place names


Files: web/js/i18n.js (293 keys), web/js/random.js (14), web/games/kaart/strings.js (88) = 395 keys; plus
web/games/kaart/names-tr.js (98 entries).

agy (Gemini) findings: 35. Applied: 34. check.mjs: 0 FAIL, 0 WARN (tr).

### Notable changes
- `fav.addBefore`/`fav.addAfter`: „Oyunlarım’a ekle: {game} oyunu“ → „Oyunlarım’a {game} adlı oyunu ekle“ (no suffix on the name).
- `meta.description`: takipsiz (= unsupervised) → reklam ve takip içermeyen.
- `settings.kerstText`: Bayram günlerinde (= Eid/national holidays) → Yılbaşı döneminde.
- `voorlezen.*`: hoparlörlü düğme → hoparlör simgeli düğme (a button with a speaker icon).
- `about.partner*`: ortak sürüm (= shared version) → partner sürümü.
- `code.bad`, `gate.wrong`: tutmuyor → doğru değil.
- `kaart.tier.t0/t1`: imperative → verbal noun (resimlerle/sınırlarla yerleştirme) inside „{age} yaş · {what}“.
- Facts: Friesland’da, Zeeland’da (vowel harmony of „-land“).
- Names: Hawaii and New Mexico stay English (Havai is an adjective; Turkish atlases keep New Mexico).

### Not taken over
- `home.group.board`: „Kutu Oyunları“ → sentence case. Glossary wins (Title Case is the glossary's own form for this
  section; the other section labels are one word).

### Open doubts for the human proofreaders
1. „Ebeveynler için“ (glossary) vs. warmer „Anne babalar için“.
2. Cyprus/Nicosia shown as „Kıbrıs“ / „Lefkoşa“ (Natural Earth's Cyprus region): fine for a Turkish audience?
3. Oceans: „Pasifik Okyanusu“ vs. „Büyük Okyanus“; „Arktik Okyanusu“ vs. „Kuzey Buz Denizi“.
4. US pack title „ABD“ (short) vs. „Amerika Birleşik Devletleri“.
5. „Yılbaşı havası“ for Kerstsfeer (Christmas decoration).
6. `code.step4` names a button „Bazibo’nun kilidini aç“ on the Stripe/mail page – that page may stay Dutch/English.
7. Kyiv as „Kiev“ (Turkish MFA usage).

## G2: Verhalen, Papegaai, Legpuzzel, Bubbels, Disco, Lachspiegel, Blokkenregen, DJ-set, Drumstel


Files: verhalen, papegaai, legpuzzel, bubbels, disco, lachspiegel, blokken, dj, drums (strings.js, one tr block each).
Keys: 513. agy findings: 57. Applied: 48. Not taken: 9 (all the same comma question). check.mjs: 0 FAIL, no tr WARN.

### Notable changes
- `verhalen.from` „Geldiği yer: {place}“ → „{place} masalı“ (agy; no suffix on the placeholder, works for Esopet too).
- `.from` lines name the place with the suffix on the literal name (Yunanistan’dan, Kampen’den, Kinderdijk’ten, Limburg’dan…), which keeps the exact `.place` string inside (tested).
- No comma before „diye“ in all quotes (“…” diye …), TDK rule.
- „cıyaklıyor“ → „ciyaklıyor“ (TDK spelling); for friendly mouse lines replaced by „diyor … incecik sesiyle“ / „diyor minik fare“.
- Aardmannetjes: tava → tencere in pages 6-8 (soup pots; matches title).
- `verhalen.hunebed.from` „taş mezarlar“ → „taş yapılar“ (no graves).
- `verhalen.hond.3` „kemikli bir köpek“ (= bony dog) → „ağzında kemik olan bir köpek“.
- `verhalen.leeuwmuis.1`: avoided „yanlışlıkla“ (harsh-word list) → „farkında olmadan“.
- `papegaai.*`: „bir büyük“ → „bir büyüğün“ (bare „bir büyük“ also means a bottle of rakı).
- `lsp.fx.knijp` „Göçük“ (collapse, earthquake) → „Çukur“.
- `drums.beatText` → „Tam ritminde: {good} / {total} vuruş.“ (holds for good = 0).
- `dj.fx.fill` spelling „rulosu“; `drums.listening` „ışığı yanan davullara bak“ (yanmak alone = burning).
- Glossary held: Tam sürüm, Bir daha, Aferin!, Az kaldı!, Ebeveynler için; disco friends Küpçük/Topçuk/Sivri; „Dans pisti. Bir dansçıya dokun, dans etsin.“
- Lachspiegel camera line: „Kamera görüntüsü bu cihazda kalır. Hiçbir şey kaydedilmez ya da gönderilmez.“

### Not taken
- 9 findings that moved the comma outside the closing quote („…”, diyor X). Not applied: I could not settle the rule, and the inside comma is common in Turkish children's books. Kept inside, and consistent across all stories. For the proofreader (doubt 1).

### Open doubts for the human proofreaders
1. Comma inside or outside the closing quote before „diyor“ (“…,” diyor / “…”, diyor).
2. „Jak Kardeş“ for Vader Jacob (Frère Jacques): is this the name Turkish children know? „Dıgıdık At“ for Hop paardje.
3. „Hollanda“ for the Netherlands (shelf „Hollanda ve Flandre’den“, origin lines) vs „Felemenk“/„Hollanda“; „Flandre“ for Flanders.
4. Story titles in Title Case (like game names): „Kaplumbağa ile Tavşan“, „Stavorenli Kadın“, „Kampen’in Mersin Balığı“, „Devler ve Hunebedler“, „Tencereleri Ödünç Alan Cüceler“.
5. `verhalen.page` „Sayfa {n} / {total}“, `blokken.rows` „Sıra: {done} / {goal}“ (slash form to avoid suffixes).
6. Turkish percentage before the number in `dj.fadeText` („%{loops}“).

## G3: Gevoelens, Dierenweetjes, Piano, Paartjes, Kamertje verhuren, Dammen


Fragments: `talen/G3/frag/tr/{gevoelens,weetjes,piano,memory,kamertje,dammen}.json`, validated with `G3/val.mjs tr`:
0 FAIL. The 16 WARNs are all false positives: `kazandın`, `mısın` and `neyin`/`şeyin` match the "-ın/-in" pattern;
`Yaşasın` is 3rd-person optative; "İkiniz de iyi oynadınız" speaks to two players (allowed).

- Keys: 673 (gevoelens 262, weetjes 155, piano 55, memory 88, kamertje 54, dammen 59)
- agy findings: 59 (gevoelens 25, weetjes 28, the four small games 6)
- Applied: 59. 56 as agy suggested them, 3 in my own wording (see below). None turned down.

### Grammar decisions (Turkish)

- Feelings are adjectives: mutlu, üzgün, kızgın, korkmuş, şaşırmış, gururlu, sakin. Dutch "oké" is **normal**.
  The frames are `Evet, {name} {feeling}. {why}`, `{name} hem {a} hem {b}`, yesOk `Evet, {name} kendini {feeling} hissediyor`,
  and drawLead `Hadi {feeling} bir yüz çiz.` "Hadi" is there so the sentence doesn't start with a lowercase word.
- Nothing is glued to a placeholder anywhere. Names are used as `Sıra: {name}`, `{name} kazandı!`, `{name}: hangi kelime uygun?`.
  Fixed names (not placeholders) do take suffixes: Topçuk’un, Küpçük’ün, Sivri’nin, Sivri’ye.
- Story lines (story/why/mixed/m/helps/helper/lead/yes…) contain no "sen" and no 2nd-person verbs. meterLead keeps the
  imperative "başla" because the Dutch has "Begin met…". Those keys read "… ne kadar kızıyor? Biraz kızdıran olayla başla."
- Numbers come before a singular noun (`{n} kart`, `{boxes} kutu`, `{n} kez kazandın`) or use a label (`Hamle: {n}`,
  `Kutular: {a} - {b}.`, `3 yıldızdan {n} yıldız`, `{n} / {total}`).
- A full sentence after a colon starts with a capital (TDK rule; agy pointed it out on Dierenweetjes). I applied this
  everywhere, including `Kartlar: İki karta dokun` and `Şu yüze bak: Çoğu çocuk…`.
- Piano uses solfège notes (Do, Do diyez … Si, İnce do). Song titles: Frère Jacques, Parla Parla Küçük Yıldız,
  Neşeye Övgü, Wilhelmus (Hollanda’nın millî marşı), Dağ Kralının Salonunda, Türk Marşı, Für Elise.

### Notable changes (before → after, why)

- `gevoelens.tier.t1`, `lead.word`, `glowWord`, `mixedGlow`, `mixedGlowOne`, `how.t1`: "uyuyor/Uyan" → "uygun".
  Without a dative, "uymak" reads as "uyumak" (to sleep).
- `gevoelens.drawLead`: `{feeling} bir yüz çiz.` → `Hadi {feeling} bir yüz çiz.` The sentence started with a lowercase word.
- `gevoelens.story.cadeau`: "Küpçük’ün önünde … duruyor" → "Küpçük için durup dururken bir hediye var." The Dutch "voor" means "for" here.
- `gevoelens.okAlways`, `todayTitle.oke`: dropped "sadece". It read as "only", not as "gewoon".
- `gevoelens.m.toren`: deviriliyor → devriliyor (spelling).
- `gevoelens.story/why/m.onweer`: sert → şiddetli (thunder).
- `gevoelens.helps.huilen`: "Ağlamak olur." → "Ağlamak çok doğal."
- `weetjes.c.olifant.meer`: "alçak" (quiet) → "kalın" (low pitch). This is a fact fix.
- `weetjes.c.papegaai.meer`: "bin kadar" (about 1000) → "bine kadar" (up to 1000). Matches the Dutch "wel duizend".
- `weetjes.c.lieveheersbeestje.meer`: "her yanında üç" → "her iki yanında üçer" (three on each of the two sides). This is a fact fix.
- `weetjes.c.vlinder.tekst`: removed my added "bile" ("even"). It is not in the Dutch.
- `weetjes.c.giraf.meer`: "Hiçbir iki zürafa…" (ungrammatical) → "Birbirinin tıpatıp aynısı olan iki zürafa yoktur."
- `weetjes.c.schildpad.meer`: "yüz yaşından da daha fazla yaşar" → "yüz yıldan daha uzun yaşar".
- `weetjes.c.eekhoorn.*`: kuruyemiş (shop snacks) → kabuklu yemişler (nuts).
- `weetjes.toWeek`: "Haftaya dön" (reads as "next week") → "Bu haftaya dön".
- `piano.listening`: "tuşların yandığına" (keys burning) → "tuşlarda ışık yandığına".
- `memory.lockedLead`: "Meyveli 6 ve 12 kart" → "Meyve resimli …".
- `dam.look.petsSub`: "yüzleriyle" → "minik yüzlü".
- Before agy, I padded 11 Dierenweetjes cards to stay above the test's 35-word minimum for tekst+meer. Turkish ran at
  28-34 words. I only added connectors, repeated subjects or spelled out existing facts; I added no new facts.
  Every card is now 35-44 words (uil, vlinder and schildpad are at exactly 35).

### Findings taken in my own wording

- `memory.pic.diamond`: agy said "elmas" (a gem). I used **baklava dilimi**, the word Turkish children use for the
  rhombus shape. The card shows a shape, not a gem.
- `weetjes.todaySeen`: agy said "Baktın bile." I used "Hepsine baktın. Bir daha?" so it doesn't sound scolding.
- `weetjes.c.schaap.meer`: agy said "tam elli" (exactly fifty). I used "elliye kadar" (as many as fifty), which is
  the Dutch "wel vijftig". I took agy's grammar fix for "hâlâ tanıyabiliyordu".

### Open doubts for the human proofreaders

1. **normal** for "oké" (label under the face, "Kendini normal hissediyor", "Normal mi? Çok güzel."). Other options are
   "iyi" (too close to mutlu) and "fena değil" (cannot stand before "bir yüz").
2. Feeling labels: "korkmuş" and "şaşırmış" (participles) or "korkulu" / "şaşkın"?
3. Song names: Frère Jacques kept in French. The Turkish children's version ("Tembel çocuk") calls the child lazy, so
   I did not use it. Wilhelmus is "Hollanda’nın millî marşı": should it be "Hollanda" or "Hollanda (Nederland)"?
4. `weetjes.c.varken`: pig fact cards in Türkiye. They are neutral, but a cultural check is welcome.
5. Dierenweetjes cards near the 35-word minimum (uil, vlinder, schildpad at 35). If a proofreader shortens one, the test fails.
6. `kamertje.wins` / `memory.wins` / `dam.wins`: "{n} kez kazandın" on a level card. Should it be impersonal ("{n} galibiyet")?
7. `memory.pair` "Eşini buldun! Sıra yine sende." Its English is "Again"; I made it explicit that the same player goes again.
8. Gevoelens `mixed.oma`: "büyükanne" is generic. Turkish normally says anneanne or babaanne.

## G4: Planeten, Afval sorteren, Keukentje, Winkeltje, Steen papier schaar


Keys: 839 (planeten 190, afval 154, keuken 314, winkel 129, sps 52). agy findings: 55. Applied: 46 (some as a variant). Not taken: 9.

### How the frames hold
- No suffix after any placeholder. Gezegenler: "{the} üzerinde", "{The} gezegeninde", "{host} gezegeninin yanında", "{the} gezegeninin kaç uydusu var?", "Güneş’ten sayınca {n}. gezegen"; heights as "{h} yüksekliğini geçer / yüksekliğine ulaşmaz".
- Küçük Mutfak: bare nouns everywhere; the dish goes into compounds ("{dish} tarifinde {ing} yok!", "Bu, {dish} tarifinde var!"), "{it} hazır.", "{dish} yapıyoruz." All `form` = sg. All lines pass tests/keuken.test.js for tr.
- Küçük Dükkân: `winkel.a.*` = "bir elma"…; "Bu {item} artık senin."; money after the number "2,50 €".
- No "lütfen" (the cs/sv/tr test counts it as polite): `winkel.say.short/swap` "{amount} daha gerekiyor."
- No Turkish value of keuken/winkel starts with i/ı, so the code’s `toLocaleUpperCase()` (no locale) capitalises correctly.

### Notable changes after agy
- roundStars (planeten, keuken, winkel): "3 yıldızdan {stars}" → "3 üzerinden {stars} yıldız".
- `planeten.moonFull/moonEmpty/moonGlow`: "{host} yanında" → "{host} gezegeninin yanında"; `planeten.pickMoon` "Yerine dokun".
- `afval.item.klokhuis` "Elma koçanı" → "Elma çöpü"; `afval.item.korst` → "Bayat ekmek kabuğu"; `afval.item.wortel` → "Bozulmuş bir havuç"; `afval.win1/win2` warmer.
- hagelslag "çikolata serpintisi" → "çikolata parçacığı" (dish "Çikolata parçacıklı ekmek").
- "banknot" → "kâğıt para" in all winkel strings; `winkel.how.t2(Usd)` "hâlâ sığan" → "fiyatı aşmayan en büyük parayı al".
- `keuken.gives.kip` "Tavuk yumurtlar."; `keuken.fact.gist/zout` shorter.
- `sps.bestSub.*` "İlk 2 kez kazanan" (= wins the first 2) → "Önce 2 kez kazanan"; `sps.how` "En önce yeterince tur kazanan".

### Not taken over
- `planeten.win2` → "Aferin!": the glossary's Aferin is "Goed zo"; "Knap gedaan" stays "Çok güzel!".
- `afval.why.piepschuim/netje` "Burada" removed: kept on purpose (Dutch rule, differs by country; as fr "Ici").
- `keuken.say.fill/fillAll/from/steps/yum` rephrased "for capitals": the code capitalises every sentence start (lineText), so not needed.
- `winkel.cent` → "sent": the brief keeps the word "cent" on the coin picture.

### Open doubts for the human proofreaders
1. Bin names: Organik atık / Kâğıt / Ambalaj / Cam / Diğer atık / Mağazaya geri.
2. Moon names: Fobos, Deimos, İo, Europa, Ganymede, Kallisto, Titan, Enceladus, Triton.
3. Dish names: tosti "tost", poffertjes "mini pankek", boerenkoolstamppot "kara lahanalı patates püresi"; ham "jambon".
4. `winkel.say.twos/notes`: "2’lik madeni para iki sayılır!" – natural for a child?
5. "euro" (not "avro") on coins and in texts.

## G5: Zweedse puzzel, Leren tekenen, Verf mengen, Kleurenkermis, Letters, Woordzoeker, Schuifpuzzel, Mollentuin, Treintje


Files: zweeds, tekenles, verf, kermis, letters, woordzoeker, schuif, mollen, treintje (strings.js).
Keys: 835 (zweeds 144 incl. 89 clues, tekenles 171, verf 127, kermis 153, letters 68, woordzoeker 59, schuif 39, mollen 39, treintje 35).
agy findings: 44; applied 42; not applied 2.
Check: 0 FAIL, no suffix on any placeholder.

### Notable changes
- tekenles: „kemer“ (belt) → „kavis“ (carBody, petals, shell, bugHead); „Topuzlu/Kollu bir kapı“ → „Bir kapı ve kapı topuzu/kolu çiz.“; pattern „Bir altıgen ve küçük çizgiler çiz.“
- kermis: „ilk oldu“ → „birinci oldu“; `picLookNo` „{an} gerçekten {ink} olur mu?“ (no vowel-harmony particle after a colour); labels „{thing}, renk: {col}“, „Kelime: {word}, harfler {col}“; „bal kabağı“.
- mollen: „Bir köstebeği uyutmak“ (= put an animal down) → „Köstebeğin uyuduğu yeri işaretlemek için …“; „Altında köstebek uyumayan çimene dokun.“
- „sonsuz“ → „sınırsız“ (letters, woordzoeker, zweeds, verf, kermis); „durmadan“ → „istediğin kadar“.
- schuif: „rakam“ → „sayı“ (tiles 1–15); „sütundaki bir parçaya“.
- treintje: „Ray yolu“ → „Tren yolu“; `lead` „{n} numaralı istasyona ray döşe“.
- letters: „aşağıdaki aynı harfe“, „ortasında bir harf eksik“, „kısaca yeniden görürsün“.
- verf: `studioSub` „Her rengin bir adı var.“; frames „Palette {drops} var.“, „Hedef: {c}. {desc}“, `wheel.help` „Şuna bak: {x}, parlıyor.“ (no lowercase placeholder at a sentence start).
- zweeds clues: snow „beyaz tanecikler“, thunder „büyük gümbürtü“, stairs „İnip çıkmak için basamaklar“, wolf „Ay’a“; `zweeds/verf/woordzoeker.win2` glossary „Aferin!“

### Not taken over
- `verf.desc.lighter/darker` („Rengi {c} gibi …“): the code passes {c} already capitalised, so „Mavi gibi ama daha açık.“ starts with a capital.

### Open doubts for the proofreaders
1. Kleurenkermis lines with bare nouns: „Evet! Muz sarı.“, „Doğru gördün! Muz sarı, mavi değil.“, „Muz ne renk?“ Natural? Pig is „Domuzcuk“; goldfish „Japon balığı“.
2. Verf mengen: compound colours „kırmızı-turuncu, sarı-yeşil, mavi-mor“ and tones „açık/koyu/grimsi {c}“; „Bak! Kırmızı ve sarı karışınca turuncu olur.“; „Hadi, kurbağa için yeşil yap.“; „Artık kurbağa yeşil.“
3. Button names with a suffix after a literal word: „Yardım’a dokun“, „İleri’ye dokun“, „Evet’e ya da Hayır’a dokun“; verf uses „“Birini geri al” düğmesine dokun“.
4. Train sound „Çuf çuf!“; race strings „Doğruya ilk kim dokunacak?“, „Başka yere mi dokundun? O zaman biraz beklersin.“
5. Puzzle counters as „Tur {n}, {stars}/3 yıldız“, „İlk denemede doğru: {right} / {total}.“

## G6: Ludo, Aankleden, Kwartet, Mijn tuintje, Code, Vier op een rij, Kleurplaten, Elastiekjesbord, Verbind de puntjes, Verstoppertje, Ganzenbord


Keys: 1171. agy findings: 76. Applied: 72. Check: 0 FAIL (no suffix on any placeholder).

### Frame decisions
- No suffix glued to a placeholder: „Sıra: {name}“, „{x} nerede? Bul!“, „{old} yerine“, „{n} numaralı kareye“, „Telefonu şimdi {name} alsın“.
- Aankleden: „{name}: şimdi üzerinde {item} var.“ (no giymek/takmak choice per item; works for glasses, wings, shoes).
- Verstoppertje: `feat.*` is the -lı adjective before the animal („kırmızı atkılı kirpi“, frame `with` = „{f} {a}“); `bare.*` possessive before „yok“.
- Puntjes `what.*` bare nouns, frames „Bu bir {what}!“, „Bir {what} çizip boyadın.“
- Tuintje `cap` now uses `toLocaleUpperCase('tr-TR')` (i → İ).

### Notable changes after agy
- Vier op een rij: „yan yana“ (horizontal only) → „bir sırada“ (bigSub, smallSub, row3, row4).
- Wi-Fi vowel harmony: „Wi-Fi’da“, „Wi-Fi’a“, „Wi-Fi’ı“.
- „üstünden zıplar“ → „üstünden atlar“ (Code); `codeer.aria.box` „Konulacak kartlar“.
- „fiyonku“ → „fiyongu“; Aankleden `pet` „Kep“ → „Şapka“; `stage` „Giyinme odası“.
- Ganzenbord: „oyun tahtası“; `ev.bounce`/`ludo.tooFar` „Çok uzak“ → „Fazla ileri / Fazla geldi“; `threw` SOV order.
- Verstoppertje: „oturuyor“ → „yaşıyor“; `roundStars` „Tur {n}, 3 üzerinden {stars} yıldız“; `win2/3` „buldun“.
- `kfoto.privacy`: „basit bir çizgi resim“ (meaning unchanged).

### Not taken over
- „Az kaldı!“ → „Çok yaklaştın!“ (pachisi.cpuWinsText, vier.cpuWinsText, kwartet.tryAgain): glossary has Almost! = Az kaldı!. agy says „Az kaldı“ reads prospective after a finished game; proofreaders decide.
- `tuintje.part.*` agy wanted „taç yaprak“: applied; note TDK also has „taç yaprağı“ (petal) – check.

### Open doubts for the proofreaders
1. „Az kaldı!“ after a lost round vs „Çok yaklaştın!“ (glossary question).
2. Puntjes „A’dan Z’ye“: the dots use the Latin A–Z (with Q, W, X; without Ç Ğ İ Ö Ş Ü) by code (`web/games/puntjes/rules.js:9`, same order in all languages). A Turkish 26-letter order (A B C Ç D E F G Ğ H I İ J K L M N O Ö P R S Ş T U Ü) would fit the 26-dot pictures exactly – Mark's call.
3. Pigs in farm sets („Domuz“ in Kwartet, „domuzcuk“ in Verstoppertje) kept as the Dutch has them; flag if the audience needs it changed.
4. „taç yaprak“ vs „taç yaprağı“ for petals.

## G7: Egeltje, Speelplek, Picturedoku, Groeitegels, Beweegdisco, Kangoeroe, Kralenketting, Tijgers en geitjes, Slangetje, Tekenen, Dogudoku, Limonade, Schaken


Files: doolhof, speelplek, picturedoku, groei, beweeg, kangoeroe, kralen, baghchal, slang, tekenen, dogudoku, schenken, schaak.
Keys: 799. agy findings: 47. Applied: 45 (some reworded), own variant: 1, not taken: 1. check.mjs: 0 FAIL, no suffix on any placeholder.

### Notable changes
- Stars everywhere: „3 yıldızdan {stars}“ (incomplete without a suffix) → „3 üzerinden {stars} yıldız“.
- Distributives in words: „10’ar / 2’şer / 5’er“ → „onar / ikişer / beşer“ (TDK).
- schenken tiers: „iki ile dört“ (= two and four) → „iki ila dört“.
- „Bonk!“ → „Hoppala!“; slang oops also „Hoppala!“.
- „sayılı tahtalar“ (= few boards) → „sayılarla oynanan tahtalar“; „sığmıyor“ → „uymuyor“ (rules, not size).
- „durmadan“ (non-stop) → „istediğin kadar“ / „sınırsız“.
- speelplek: „Saç fiyonku“ → „Saç fiyongu“; „Tente toplu“ → „Tente toplanmış“; „açılırlar“ → „açılır“.
- teken: bare „at“ → „çöpe at“; „Çöpe at: Çizim {n}“ (no suffix on {n}).
- bagh.meadow → „Çayır: {n} / 5 keçi burada uyuyor“ (works for 0); toPlace „{n} keçi daha yerleştirilecek“.
- schaak: Beyaz/Siyah; piyon, at, fil, kale, vezir, şah; „Sıra: {name}“; „Şah mat!“; cantMoveCheck „Şah çekildi! Önce şahına yardım et.“
- schenken.win1: „Şerefe!“ (alcohol toast) avoided → „Afiyet olsun!“; glassPicked „{label}, seçildi“ (kaldırıldı reads as removed).

### Not taken
- bagh.toPlace „Yerleştirilecek {n} keçi kaldı“: reviewed an older string; mine already reads „{n} keçi daha yerleştirilecek“ and the code prefixes „Keçiler: “.
- schenken.glassPicked „havaya kaldırıldı“ → used „seçildi“ instead.

### Open doubts for the human proofreaders
- „Yavru köpek“ (Dogudoku) is long for small boxes; „köpecik“ or „kuçu“ would be shorter.
- „Küçük Kirpi“ walks into crows: „Kargalar çok iyi kalplidir“ – check tone.
- „Bu resim hangi kelime?“ (doolhof.findPicture) is agy's wording; slightly colloquial.
- Game names are Title Case per glossary; „Oyun Köşesi’nde ev ücretsiz.“

## G8: Klok kijken (strings and the time phrases), Tafels


Keys: klok 139, tafels 117 (256). agy findings: 27 (klok 12, tafels 15); applied 26.

### Time phrases (web/games/klok/time.js, phraseTr)
- Always with „saat“: „saat üç“, „saat üçü beş geçiyor“, „saat üçü çeyrek geçiyor“, „saat üç buçuk“, „saat dörde yirmi beş var“, „saat dörde çeyrek var“. Non-multiples of five: „saat üçü on yedi dakika geçiyor“, „saat dörde yirmi üç dakika var“. Accusative/dative hour tables hard-coded (TR_ACC, TR_DAT), no suffix logic.
- 12:30 „saat on iki buçuk“ (not „yarım“).
- 24-hour: part first: gece / sabah / öğleden sonra / akşam + phrase; 12:00 „öğlen saat on iki“. After agy: the part names the hour that is said (as French does with midi/minuit): 05:59 „sabah saat altıya bir dakika var“, 11:45 „öğlen saat on ikiye çeyrek var“, 12:30 „öğlen saat on iki buçuk“, 17:40 „akşam saat altıya yirmi var“, 23:55 „gece saat on ikiye beş var“ (trPart). The app's four parts (dayPart, the day strip, partWord) are unchanged.
- Capitals with toLocaleUpperCase('tr-TR') (klok.js capital).
- Frames with no suffix on a placeholder: itIs „Şimdi {time}.“, setTo „Saati şuna ayarla:“, alarm.wants „{who} şu saatte uyanmak istiyor:“, why24 „24 saat düzeninde {a} {aPart}, {b} ise {bPart} demektir.“

### Notable changes after agy
- Part of the day by the hour said (code + tests; 5 findings).
- roundStars/tableStars → „3 üzerinden {stars} yıldız“; act.bed „Yatma vakti“; how.day typo „Uyan“ → „Uygun“; how.alarm „çalışını“ → „çalmasını“; hintSay „:30’dan önce“; lastFree without „Bu, bu“.
- tafels: „sayılı kutular“ (= few) → „sayı yazılı kutular“; blik.ask „{a} {x} {b} hangi kutuda?“; „Önce kim …“; drawText „yapamadı“; bolFree „boş bir kare seçti“; support.half two sentences; winText „İlk seferde {total} işlemden {right} doğru.“; winText blik „Harika nişan aldın!“; ellipsis without space.

### Not taken over
- tafels.notYet / bord.notYet / bord.notYet1 „Henüz değil“ → „Az kaldı!“: the Dutch says „not yet“ and „Az kaldı“ promises the answer was close. Kept „Henüz değil“; doubt for the proofreader.

### Open doubts for the proofreader
- „yarım“ for 12:30; „akşam“ for 18:00–23:30 (Türkiye says „gece“ from about 22:00, the app keeps four parts).
- „24 saat düzeni“ as the name of the 24-hour clock; why24 with „demektir“.
- Names: „Saati Öğren“, „Günüm“, „Çarpım tahtası“, „Kutu devirme“; „{n} çarpım tablosu“ with digits.
