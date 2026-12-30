# Čeština, Svenska, Türkçe: the app in Czech, Swedish and Turkish

Mark, mail of 21 Dec 2026, 15:39: "Tsjechisch, Zweeds en Turks zijn gevraagd. Kun je die op aparte preview-url maken?
Laat ik die proeflezen." Built the way French and Spanish were ([Français and Español](i18n-fr-es.md)), but shown on a
separate preview only, not on the acceptance site and not for players, so that proofreaders can read them first.

**Live for players since Mark's "turks, zweeds en fins mogen door", corrected right after: "czech bedoelde ik" (chat of 24 Dec 2026)**: `'taal-cs'`, `'taal-sv'` and `'taal-tr'` are `true`, off
`tools/preview-flags.txt`, on bazibo.nl with the promote after it. The word games stay hidden; the store listings and the
apps follow with the next store build (see "Not yet").

## Where to see it

On https://bazibo.nl and the acceptance site since 24 Dec 2026. Before: **https://preview.bazibo-accept.pages.dev** — the acceptance build (everything unlocked, the Testversie badge, the red
marks) with the three languages on. Settings › Taal › Čeština, Svenska or Türkçe; or a Czech, Swedish or Turkish phone;
or `?lang=cs`, `?lang=sv`, `?lang=tr` after the address. The website's language pages are there too: `/cs/`, `/sv/`,
`/tr/`.

## The flags and the preview

`'taal-cs'`, `'taal-sv'` and `'taal-tr'` in `web/js/release.js`, one per language, **true** since 24 Dec 2026 (before:
false, on only in the separate preview). While a flag is off (the kill switch), nothing changes: Settings shows no button for it, a
Czech, Swedish or Turkish device gets the old fallback (English if the device lists it, else Dutch), a saved or
transferred `lang: 'cs'` is ignored and `?lang=cs` does nothing; the website has no `/cs/` page and names only the
other languages.

The separate preview is a general mechanism ([test links](../how-to/test-links.md)): every flag in
`tools/preview-flags.txt` must be `false` in `release.js`; `tools/stage-accept.sh <dir> --preview` stages the
acceptance copy and writes each listed flag as `'test'` into that copy only (and passes them to `gen-site.mjs`, so the
website pages in the copy have them too). ci.yml's `accept` job deploys that copy to the Cloudflare Pages branch
`preview` after every merge to `main`; `preview-cleanup` never deletes it and no PR branch may take its alias
(`tests/test-build.test.js`). Next steps, each one line: on accept too = `'test'` (and off the list); for players =
`true` on Mark's "live"; the kill switch works on them like on any flag.

## What is translated

Every string of the app, as in French and Spanish: menus, the how-to cards, the parents' texts in Settings, the
parental gate (the sum in words: „Kolik je sedm krát osm?“, ”Vad är sju gånger åtta?”, “Yedi kere sekiz kaç eder?”,
and Tafels' written-out number: „osm tisíc čtyři sta padesát sedm“, ”åttatusen fyrahundrafemtiosju”, “sekiz bin dört
yüz elli yedi”), the offer and purchase texts, the end cards, every game's own words, Verhalen's stories and
Dierenweetjes' cards, the test build's badge, the brand's tagline and the website's language pages. A `cs`/`sv`/`tr`
block at the end of each strings file (`addStrings({ cs, sv, tr })`); a missing key falls back to English, then Dutch.

`npm test` (`tests/i18n-cs-sv-tr.test.js`) fails on a key missing in any of the three, a different `{placeholder}`, the
polite form (Czech Vás/Váš…, Swedish Ni/Er, Turkish siz/lütfen), "wrong" or "lost" words, a soft hyphen copied from
Dutch, a long sentence left in Dutch or English, a straight double quote, and a Turkish suffix glued to a placeholder.
The smoke part `talen3` (`talen3_off`, `talen3-cs`, `talen3-sv`, `talen3-tr`) plays the app on cs-CZ, sv-SE and tr-TR
devices under the real CSP like `talen` does for French and Spanish.

## Grammar: never a template that breaks

Czech has three noun forms after a number (1 hvězda, 2–4 hvězdy, 5+ hvězd) and seven cases; Turkish puts suffixes
on the word itself, with vowel harmony that depends on the word (üçü, dördü, beşi; Bazibo’yu); Swedish has one and
many (1 stjärna, 2 stjärnor) and en/ett. So no string glues a number or a name into a frame whose grammar depends on it:

- a number goes after a label („Hvězdy: 2 ze 3“, ”Stjärnor: 2 av 3”) or stands where the form is the same for every
  number (Turkish nouns after a number stay singular: “3 yıldız”);
- a name, thing or colour goes where its dictionary form is right (after a colon, as the subject), never with a Czech
  case ending or a Turkish suffix after `{placeholder}` (`tests/i18n-cs-sv-tr.test.js` catches the Turkish ones);
- where a sentence is built from parts (Keukentje, Winkeltje, Kleurenkermis, Kralenketting, Verstoppertje), the item
  strings carry their own form, as in French and Spanish;
- Klok kijken's times are hard-coded tables, not templates (Turkish hours in the accusative and dative: üçü çeyrek
  geçiyor, dörde çeyrek var; Czech čtvrt na čtyři, půl čtvrté, tři čtvrtě na čtyři; Swedish kvart över tre, halv fyra,
  fem i halv fyra);
- capitals are Turkish capitals: `toLocaleUpperCase('tr-TR')` wherever code capitalises a word (i → İ, ı → I).


## What is hidden or left as it is

- **The word games** (Letters, Woordzoeker, Zweedse puzzel) have no tile in Czech, Swedish or Turkish, and Slangetje's
  letter levels and Egeltje's word rounds are hidden inside those games (`NO_WORDS_LANGS` in `web/js/games.js`): there
  is no Czech, Swedish or Turkish lexicon, and a child learning to read would learn Dutch or English spelling. Their
  strings are translated already. Everything else is played in all three.
- **Verbind de puntjes' A tot Z** uses the 26 letters A-Z in every language (`LETTERS` in `puntjes/rules.js`, as for
  Spanish without Ñ): Turkish has no Q, W, X and has Ç Ğ İ Ö Ş Ü. A proofreader point; the Turkish alphabet would fit
  the 26 dots exactly.
- **The parents' pages** (privacy, terms, questions, roadmap, the game pages) stay Dutch and English; the language
  pages `/cs/`, `/sv/`, `/tr/` link the English ones (" (anglicky)", " (på engelska)", " (İngilizce)"). The home screen's
  search-engine address stays nl, en.
- **Kaartpuzzel**: place names in `names-cs.js`, `names-sv.js`, `names-tr.js` (by the English name; Czech has one more
  table for points, `CS_POINT_NAMES`: Lucemburk the city, Lucembursko the country). A Czech, Swedish or Turkish device
  gets no country pack of its own: the menu starts on the world.
- **Afval sorteren** keeps the Dutch rules with neutral bin names, "Tady" / "Här" / "Burada" where the rule is Dutch,
  as French and Spanish do.
- **Winkeltje and the website price**: "2,50 €", "3 €", "2,50 $" (the sign after the number). **Planeten**: numbers by
  `cs-CZ`, `sv-SE`, `tr-TR`.
- **Voorlezen**: the device's own voice (`cs-CZ`, `sv-SE`, `tr-TR`) where the device has one; no recorded voice.
- **The error card** of a start that failed (`herstart.js`) stays English for these devices, as for French and Spanish.
- **The store listings and the apps**: nothing yet; the apps get the three languages with their next store build (built from
  `production`), the listings are not there yet.

## Klok kijken

`web/games/klok/time.js` (`phraseCs`, `phraseSv`, `phraseTr`, `tests/klok-cs-sv-tr.test.js`; the five older languages
byte for byte as before, a hash over every minute in the test):

- **Czech**: "tři hodiny" (jedna hodina, dvě hodiny, pět hodin), "čtvrt na čtyři", "půl čtvrté", "tři čtvrtě na čtyři";
  other minutes "tři hodiny a pět minut" (minuta, minuty, minut by the number). Parts of the day: v noci, ráno (6-9),
  dopoledne (9-12), odpoledne, večer; noon "dvanáct hodin v poledne".
- **Swedish**: "tre", "fem över tre", "kvart över tre", "fem i halv fyra", "halv fyra", "fem över halv fyra", "kvart i
  fyra"; single minutes around the half hour from :21 to :39 ("åtta minuter i halv fyra"). Parts: på natten, på
  morgonen (6-9), på förmiddagen (9-12), på eftermiddagen, på kvällen; noon "tolv mitt på dagen".
- **Turkish**: "saat üç", "saat üçü çeyrek geçiyor", "saat üç buçuk", "saat dörde çeyrek var", "saat dörde yirmi üç
  var", from hard-coded tables of the hours in the accusative and the dative (never a templated suffix); 12:30 "saat on
  iki buçuk". The part of the day goes first and follows the hour that is said ("akşam saat yediye on var").
- The frames around a time never make it take a case: Czech "Hodiny ukazují: {time}.", Turkish "Şimdi {time}.".


## The glossary

| | nl | cs | sv | tr |
|---|---|---|---|---|
| Full version | Volledige versie | Plná verze | Fullversion | Tam sürüm |
| Settings | Instellingen | Nastavení | Inställningar | Ayarlar |
| OK | Oké | OK | OK | Tamam |
| Back / Later / Cancel | Terug / Later / Annuleren | Zpět / Později / Zrušit | Tillbaka / Senare / Avbryt | Geri / Sonra / İptal |
| Again | Nog een keer | Znovu | Igen | Bir daha |
| Ready/Done | Klaar | Hotovo | Klar | Bitti |
| Well done! / Look again | Goed zo! / Kijk nog eens | Výborně! / Podívej se znovu | Bra gjort! / Titta igen | Aferin! / Bir daha bak |
| Almost! | Bijna! | Skoro! | Nästan! | Az kaldı! |
| No ads. Ever. | Geen reclame. Nooit. | Žádné reklamy. Nikdy. | Ingen reklam. Aldrig. | Reklam yok. Asla. |
| For parents | Voor ouders | Pro rodiče | För föräldrar | Ebeveynler için |
| Ask a grown-up | Vraag een volwassene | Zeptej se dospělého | Fråga en vuxen | Bir büyüğüne sor |
| Move progress | Voortgang overzetten | Přenést postup | Flytta framsteg | İlerlemeyi aktar |
| the computer | de computer | počítač | datorn | bilgisayar |
| level / round / puzzle | level / ronde / puzzel | úroveň / kolo / hádanka | nivå / omgång / pussel | seviye / tur / bulmaca |
| free | gratis | zdarma | gratis | ücretsiz |
| star(s) | ster(ren) | hvězda/hvězdy | stjärna/stjärnor | yıldız |
| from age 4 | vanaf 4 jaar | od 4 let | från 4 år | 4 yaş ve üstü |
| ages 3-5 | 3-5 jaar | 3–5 let | 3–5 år | 3-5 yaş |
| Sections | Leren / Boekenplank / Puzzels / Bordspellen / Creatief / Actie / Overig | Učení / Knihovnička / Hlavolamy / Deskové hry / Tvoření / Akce / Ostatní | Lära / Bokhyllan / Pussel / Brädspel / Skapa / Action / Övrigt | Öğrenme / Kitaplık / Bulmacalar / Kutu Oyunları / Yaratıcılık / Aksiyon / Diğer |
| Disco friends Blokje / Bol / Punt (en Cube / Ball / Tri) | | Kostička / Kulička / Špička | Kuben / Bollen / Spetsen | Küpçük / Topçuk / Sivri |
| Egeltje in Code (the character) | Egeltje | Egeltje | Egeltje | Egeltje |

Game names (`games.<id>`; Turkish game names in Title Case, Czech and Swedish in sentence case):

| id | nl | cs | sv | tr |
|---|---|---|---|---|
| bubbels | Bubbels schieten | Střílení bublin | Skjut bubblor | Baloncuk Atma |
| kleuren | Kleurplaten | Omalovánky | Målarbilder | Boyama Sayfaları |
| kfoto | Kleurplaat van een foto | Omalovánka z fotky | Målarbild från ett foto | Fotoğraftan Boyama |
| aankleden | Aankleden | Oblékání | Klä på | Giydirme |
| afval | Afval sorteren | Třídění odpadu | Sortera skräpet | Çöp Ayırma |
| voeren | Dieren voeren | Krmení zvířat | Mata djuren | Hayvanları besle |
| wiebijwie | Wie hoort bij wie? | Kdo ke komu patří? | Vem hör ihop med vem? | Kim kime ait? |
| geluiden | Boerderijgeluiden | Zvuky statku | Bondgårdsljud | Çiftlik sesleri |
| moestuin | Moestuin | Zeleninová zahrádka | Grönsaksland | Sebze Bahçesi |
| trekker | Trekkerroute | Cesta traktoru | Traktorväg | Traktör Yolu |
| reis | Verhaalreis | Cesta s příběhem | Sagoresan | Hikâye Yolculuğu |
| eieren | Eieren rapen | Sbírání vajíček | Plocka ägg | Yumurtaları topla |
| baghchal | Tijgers en geitjes (Bagh-Chal) | Tygři a kozy (Bagh‑Chal) | Tigrar och getter (Bagh‑Chal) | Kaplanlar ve Keçiler (Bagh‑Chal) |
| beweeg | Beweegdisco | Pohybová diskotéka | Rörelsedisco | Hareket Diskosu |
| blokken | Blokkenregen | Padající kostky | Blockregn | Blok Yağmuru |
| glijhockey | Glijhockey | Klouzavý hokej | Glidhockey | Kaydırmalı Hokey |
| flipperkast | Flipperkast | Pinball (pálky, míček, hvězdy, dráhy) | Flipper (flipprar, kula, stjärnor, banor) | Pinball (paletler, top, yıldızlar, kulvarlar) |
| rusttafel | Rusttafel | Klidný stůl | Lugna bordet | Sakin Masa |
| dammen | Dammen | Dáma | Dam | Dama |
| disco | Disco | Disko | Disco | Disko |
| dj | DJ-set | DJ pult | DJ-bord | DJ Masası |
| doolhof | Egeltje | Ježeček | Lilla igelkotten | Küçük Kirpi |
| drums | Drumstel | Bicí | Trummor | Davul Seti |
| elastiek | Elastiekjesbord | Deska s gumičkami | Gummibandsbräde | Lastik Tahtası |
| ganzen | Ganzenbord | Husí hra | Gåsspelet | Kaz Oyunu |
| gevoelens | Gevoelens | Pocity | Känslor | Duygular |
| groei | Groeitegels | Rostoucí dlaždice | Växande brickor | Büyüyen Kareler |
| kaart | Kaartpuzzel | Mapové puzzle | Kartpussel | Harita Yapbozu |
| kamertje | Kamertje verhuren | Tečky a čtverečky | Prickar och rutor | Noktalar ve Kutular |
| kangoeroe | Kangoeroe op de getallenlijn | Klokaní skoky | Kängurusprång | Kanguru Zıplaması |
| kermis | Kleurenkermis | Barevná pouť | Färgtivoli | Renk Panayırı |
| keuken | Keukentje | Kuchyňka | Lilla köket | Küçük Mutfak |
| klok | Klok kijken | Kolik je hodin | Lär dig klockan | Saati Öğren |
| kralen | Kralenketting | Navlékání korálků | Pärlhalsband | Boncuk Dizme |
| kwartet | Kwartet | Kvarteto | Kvartett | Dörtlü Kartlar |
| lachspiegel | Lachspiegel | Legrační zrcadlo | Skrattspegeln | Komik Ayna |
| legpuzzel | Legpuzzel | Skládačka | Pussel | Yapboz |
| letters | Letters | Písmena | Bokstäver | Harfler |
| memory | Paartjes (never "Memory"/"Pexeso") | Dvojice | Hitta par | Eşini Bul |
| mollen | Mollentuin | Krtčí zahrada | Mullvadsträdgården | Köstebek Bahçesi |
| pachisi | Ludo (never "Člověče, nezlob se", "Fia med knuff", "Kızma Birader") | Ludo | Ludo | Ludo |
| papegaai | Papegaai | Papoušek | Papegojan | Papağan |
| piano | Piano | Klavír | Piano | Piyano |
| xylofoon | Xylofoon | Xylofon | Xylofon | Ksilofon |
| planeten | Planeten | Planety | Planeterna | Gezegenler |
| puntjes | Verbind de puntjes | Spoj tečky | Förbind prickarna | Noktaları Birleştir |
| schaak | Schaken | Šachy | Schack | Satranç |
| schenken | Limonade | Limonáda | Lemonad | Limonata |
| schuif | Schuifpuzzel | Posuvné puzzle | Skjutpussel | Kaydırmalı Yapboz |
| stapeltjes | Tegeltjes | Destičky | Brickor | Taş Eşleştirme |
| verschillen | Zoek de verschillen | Najdi rozdíly | Hitta skillnaderna | Farkları Bul |
| slang | Slangetje | Hádek | Ormen | Yılan |
| speelplek | Speelplek | Hrací koutek | Lekhörnan | Oyun Köşesi |
| sps | Steen, papier, schaar | Kámen, nůžky, papír | Sten, sax, påse | Taş, Kâğıt, Makas |
| tafels | Tafels | Násobilka | Gångertabeller | Çarpım Tablosu |
| tekenen | Tekenen | Kreslení | Rita | Çizim |
| tekenles | Leren tekenen | Učíme se kreslit | Lär dig rita | Çizmeyi Öğren |
| treintje | Treintje | Vláček | Tågbanan | Tren Yolu |
| codeer | Code | Kód | Kod | Kod |
| tuintje | Mijn tuintje | Moje zahrádka | Min trädgård | Bahçem |
| verf | Verf mengen | Míchání barev | Blanda färger | Boya Karıştır |
| verhalen | Verhalen | Pohádky | Sagor | Masallar |
| verstop | Verstoppertje | Na schovávanou | Kurragömma | Saklambaç |
| vier | Vier op een rij (never "Connect Four"/"Piškvorky") | Čtyři v řadě | Fyra i rad | Dörtlü Sıra |
| weetjes | Dierenweetjes | Zvířecí zajímavosti | Djurfakta | Hayvan Bilgileri |
| uitleg | Zo zit dat | Jak to funguje | Så funkar det | İşte Böyle |
| winkel | Winkeltje | Obchůdek | Lilla affären | Küçük Dükkân |
| woordzoeker | Woordzoeker | Osmisměrka | Ordjakt | Kelime Avı |
| zweeds | Zweedse puzzel | Obrázková křížovka | Bildkryss | Resimli Bulmaca |
| picturedoku / dogudoku | Picturedoku / Dogudoku | same | same | same |

When a string names another game, use these names. Brand names, trademarks and franchise names never appear
(AGENTS.md "Names, trademarks, look").

Games' own names for characters and things are in each game's strings; Czech item strings carry the case of the frame
they go into (Keukentje, Aankleden, Kwartet), Swedish their article, Turkish none is needed (no suffix on a
placeholder). The tap verb is "Ťukni" / "Tryck" / "Dokun" everywhere.

## The review and the proofreaders

Each of the eight translation groups had its strings read by a second model (Gemini through `agy`, as a native
primary-school teacher and translator per language); Claude judged every finding before applying it. What changed,
what was not taken over and the open doubts per language: [Czech](translation-review-cs.md),
[Swedish](translation-review-sv.md), [Turkish](translation-review-tr.md). Findings: Czech 401 (355 applied), Swedish 348
(335), Turkish 400 (373).

Mark has human proofreaders read next: one sheet per language (key | Dutch | English | the language | correction |
comment, with the gate's sums, the numbers in words and the clock phrases on top), kept outside the repo, and the
preview to see each string in place. Their corrections come back as edits to the `cs`/`sv`/`tr` blocks.

## Not yet

- The human proofreading (Mark went live before it, 24 Dec 2026, as with French and Spanish); corrections come back as
  edits to the `cs`/`sv`/`tr` blocks.
- Word lists for the word games in any of the three.
- The parents' pages, the store listings and the apps in these languages.
