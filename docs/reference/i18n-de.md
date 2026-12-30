# Deutsch: the German app and its glossary

German (`de`) is the third language of the app, next to Dutch and English (Mark, 6 Dec 2026:
"Do look into making German an option for bazibo. people ask for it."; the plan of 7 Dec 2026 in
four steps, each behind a flag and checked by Mark on the acceptance site first):

1. **the app in German** (this page): menus, explanations, settings, the parental gate, the end
   cards and every game's own words, and "Deutsch" in Settings;
2. the word games with German words;
3. the parents' pages (privacy, terms, questions, roadmap);
4. the store listings.

## The flag

`'taal-de': true` in `web/js/release.js`: live for players since Mark's "Top, mag door (live)!"
(8 Dec 2026); before that it was `'test'` (the acceptance site and the PR previews only). The kill
switch (`kill=taal-de`) writes `false` over it. While it is off nothing changes for players: Settings shows Nederlands and English only, a
German device gets the old fallback (Dutch), a saved or transferred `lang: 'de'` is ignored and
`?lang=de` does nothing. `availableLangs()` in `web/js/i18n.js` is the one place that asks the flag:
`pickLang` (the saved choice, `?lang=`, the device) only takes a language from that list, and
Settings shows the Deutsch button only for it.

The German strings sit at the end of each strings file, in their own `addStrings({ de: … })` (the shell's in
`web/js/i18n.js`, `web/js/random.js`, `web/js/brand.js` and `tools/test-build.on.js`; a game's in
`web/games/<id>/strings.js`). `npm test` fails on a key missing in German, on different
`{placeholders}`, and on the polite form (`tests/i18n-de.test.js`: no "Sie", "Ihnen", "Ihr", "Ihre" as a
word). A missing German key falls back to English, then Dutch, at run time; the test keeps that from
happening. The smoke part `deutsch` (`tests/smoke.py deutsch`) plays the German app in a browser at
320x568 and 390x844: no German word may stick out of its box or past the screen on the home screen,
Settings, Over Bazibo, any game's first card, menu or fold, the gate, the offer or a win card, and
axe-core checks those screens with `lang="de"`. German breaks long words by the browser's dictionary
(`hyphens: auto`, only words of 10 letters or more) and wraps a word that still does not fit.

## The word games in step 1

Games whose content is Dutch or English **words** wait for step 2: Letters, Woordzoeker and Zweedse
puzzel are hidden from the home screen while the app speaks German (`WORD_GAMES` in
`web/js/games.js`, `hiddenForLang`), and so are the word parts of mixed games (Slangetje's letter
levels, Egeltje's word mode). Why hiding and not English or Dutch words with a note: the children are
3 to 10 and mostly cannot read a note; a German child who meets "APPEL" or "APPLE" while learning to
read learns the wrong spelling, and the game would look broken. The tiles come back in step 2 with
German words. Kleurenkermis's word signs (the colour words of the Stroop part) are German already
in step 1: they are ten colour names, part of the UI table, not a word bank.

## Afval sorteren the German way

The rubbish game sorts the Dutch way in Dutch and English; with the release flag `afval-de` (live since Mark's
"alles mag live", 15 Dec 2026; off after a kill: the Dutch way everywhere), while the app speaks German, it sorts the way Germany does (Biotonne, Papier, Gelbe Tonne, Glascontainer, Restmüll,
back to the shop), after the Umweltbundesamt ([Afval sorteren](../games/afval.md)).
## The word games in step 2
With the shared release flag `woorden-de` on (live since Mark's "alles mag live" (15 Dec 2026)), the word games that have German words come
back in German (`DE_WORDS_READY` in `web/js/games.js`): **Woordzoeker** first, with German picture words and
written words for 8-10 in capitals, nothing with ä, ö, ü or ß ([Woordzoeker](../games/woordzoeker.md)). With the
shared release flag `woorden-de-2` (live since Mark's "woorden-de-2 live", 16 Dec 2026; `DE_WORDS_READY_2`) **Letters, Zweedse puzzel,
Slangetje's letter levels and Egeltje's Woordjes** come back in German too, with words from our own German
lexicon (no German word list we may use exists, so we wrote about a thousand words ourselves, CC0): German build
lists by sound, German pairs from our own words, and German written clues for the crossword
([German words](words-de.md)). Every German word of these games is in capitals; with `woorden-de-2` the games'
letters are German's own, so words with ä, ö, ü and ß are played as they are spelled (ß stays ß in capitals:
[the letters](words-de.md#the-letters-ä-ö-ü-ß)); Woordzoeker with `woorden-de` alone keeps a-z.

## Kaartpuzzel's Germany
With the release flag `kaart-de` on, a device whose language is exactly `de-DE` or `de` gets Germany's sixteen
Länder as its own map in Kaartpuzzel (never `de-AT` or `de-CH`: nobody is pushed another country's map), in
German, Dutch or English names ([Kaartpuzzel](../games/kaart.md)).

## Speech and sound

Bazibo has no speech synthesis and no recorded speech (Mark, 13 Nov 2026: no computer voice;
Papegaai plays back only the child's own voice). Songs and sounds have no words. The one exception
is Voorlezen (flag `'voorlezen'`, a grown-up's choice behind the gate, [shell UI](shell-ui.md#voorlezen)):
in German it reads with its own voice, Piper's de_DE-thorsten (CC0, spoken in advance, `web/voorlezen/de/`), and
asks the device for a `de-DE` voice (any German one after that, on the device only) for a line that voice has not got.
The German words are spoken as German writes them: "3 · 4" is "3 mal 4", "=" is "ist".

## Tone

For children from age 3: always **du**, never Sie. Short, warm and simple, like the Dutch. Never
"falsch" or "verloren": "Schau noch mal", "Fast!", "Probier es noch mal". Parents' words (the offer,
the gate, the code, Voortgang overzetten) are also *du*, friendly and plain. Numbers as digits,
ages as "3–5 Jahre" or the bare "3–5" where the Dutch has the bare range.

## Glossary

The choices Mark may want to change are marked with *.

| Nederlands | English | Deutsch |
|---|---|---|
| Volledige versie | Full version | Vollversion |
| Instellingen | Settings | Einstellungen |
| Oké | OK | OK |
| Terug | Back | Zurück |
| Later | Later | Später |
| Annuleren | Cancel | Abbrechen |
| Verder spelen | Keep playing | Weiterspielen |
| Nog een keer | Again | Nochmal |
| Willekeurig | Random | Zufall |
| Leren / Puzzels / Bordspellen / Creatief / Actie | Learning / Puzzles / Board games / Creative / Action | Lernen / Rätsel* / Brettspiele / Kreativ / Action |
| Geen reclame. Nooit. | No ads. Ever. | Keine Werbung. Niemals. |
| Voor ouders | For parents | Für Eltern |
| Vraag een volwassene | Ask a grown-up | Frag einen Erwachsenen |
| Voortgang overzetten | Move progress | Fortschritt übertragen |
| Over Bazibo | About Bazibo | Über Bazibo |
| Vragen en klachten | Questions and complaints | Fragen und Beschwerden |
| Testversie: alles ontgrendeld | Test build: everything unlocked | Testversion: alles freigeschaltet |
| ster, sterren | star, stars | Stern, Sterne |
| level | level | Level |
| ronde | round | Runde |
| speler | player | Spieler |
| de computer | the computer | der Computer |
| samen / alleen | together / alone | zusammen / allein |
| hint, hulp | hint, help | Tipp, Hilfe |
| Goed zo! | Well done! | Super! |
| Kijk nog eens | Look again | Schau noch mal |

### Game names

Proper names stay; descriptive names are translated (`games.<id>` and `<id>.menu`).

| id | Nederlands | Deutsch |
|---|---|---|
| bubbels | Bubbels schieten | Blasen schießen |
| dogudoku | Dogudoku | Dogudoku |
| picturedoku | Picturedoku | Picturedoku |
| memory | Paartjes | Pärchen* (never "Memory", a trademark) |
| legpuzzel | Legpuzzel | Puzzle |
| schuif | Schuifpuzzel | Schiebepuzzle |
| stapeltjes | Tegeltjes | Plättchen |
| verschillen | Zoek de verschillen | Finde die Unterschiede |
| verstop | Verstoppertje | Verstecken |
| treintje | Treintje | Eisenbahn* |
| codeer | Code | Code (Reihenfolge, Äpfel sammeln, Wiederholen, Wenn-dann; Egeltje keeps its name) |
| puntjes | Verbind de puntjes | Verbinde die Punkte (1 bis 10, Bis 20, Bis 30, A bis Z, Weiterzählen) |
| elastiek | Elastiekjesbord | Gummibandbrett (the pins are Stifte) |
| mollen | Mollentuin | Maulwurfsgarten |
| groei | Groeitegels | Wachsende Plättchen (Brett, Punkte, Schritt zurück) |
| schenken | Limonade | Limonade |
| woordzoeker | Woordzoeker | Wortsuche (hidden in step 1) |
| zweeds | Zweedse puzzel | Schwedenrätsel (hidden in step 1) |
| vier | Vier op een rij | Vier in einer Reihe* (not "Vier gewinnt", a trademark) |
| dammen | Dammen | Dame |
| baghchal | Tijgers en geitjes (Bagh‑Chal) | Tiger und Ziegen (Bagh‑Chal) |
| kamertje | Kamertje verhuren | Käsekästchen (the traditional German name of the paper game) |
| schaak | Schaken | Schach |
| ganzen | Ganzenbord | Gänsespiel |
| pachisi | Ludo, "met één dobbelsteen" | Ludo, "mit einem Würfel" (not "Mensch ärgere Dich nicht", a trademark) |
| kwartet | Kwartet | Quartett |
| sps | Steen, papier, schaar | Schere, Stein, Papier |
| slang | Slangetje | Schlange |
| blokken | Blokkenregen | Klötzchenregen* |
| glijhockey | Glijhockey | Gleithockey (Puck, Schieber, Tor; Bol = Kugel) |
| flipperkast | Flipperkast | Flipper (Flipperarme, Kugel, Sterne, Bahnen) |
| rusttafel | Rusttafel | Ruhetisch (Sandtisch, Teich, Lichtlein, Farbwind; Zauberlöffel; Für Betreuende) |
| beweeg | Beweegdisco | Bewegungsdisco |
| kleuren | Kleurplaten | Ausmalbilder |
| tekenen | Tekenen | Malen |
| tekenles | Leren tekenen | Zeichnen lernen |
| verf | Verf mengen | Farben mischen |
| aankleden | Aankleden | Anziehen |
| tuintje | Mijn tuintje | Mein Garten |
| speelplek | Speelplek | Spielecke (a play corner; "Spielplatz" is a playground outside) |
| piano | Piano | Klavier |
| xylofoon | Xylofoon | Xylofon |
| drums | Drumstel | Schlagzeug |
| papegaai | Papegaai | Papagei |
| lachspiegel | Lachspiegel | Lachspiegel (the German word for a fairground mirror) |
| disco | Disco | Disco |
| dj | DJ-set | DJ-Pult |
| klok | Klok kijken | Uhr lesen |
| letters | Letters | Buchstaben (hidden in step 1) |
| doolhof | Egeltje | Kleiner Igel |
| kangoeroe | Kangoeroe op de getallenlijn | Känguru auf dem Zahlenstrahl |
| tafels | Tafels | Einmaleins (the times sign written as the dot German schools use: 7 · 8) |
| keuken | Keukentje | Kleine Küche |
| afval | Afval sorteren | Müll trennen |
| voeren | Dieren voeren | Tiere füttern |
| eieren | Eieren rapen | Eier sammeln |
| wiebijwie | Wie hoort bij wie? | Wer gehört zu wem? |
| geluiden | Boerderijgeluiden | Bauernhofgeräusche |
| moestuin | Moestuin | Gemüsegarten |
| trekker | Trekkerroute | Traktorweg |
| reis | Verhaalreis | Geschichtenreise |
| winkel | Winkeltje | Kaufladen |
| kermis | Kleurenkermis | Farbenkirmes* |
| kaart | Kaartpuzzel | Kartenpuzzle |
| kralen | Kralenketting | Perlenkette |
| gevoelens | Gevoelens | Gefühle |
| planeten | Planeten | Planeten |
| verhalen | Verhalen | Geschichten |
| weetjes | Dierenweetjes | Tierwissen |
| uitleg | Zo zit dat | So geht das |

The friends keep their names where they are names (Disco, the chameleon, the cook, the shopkeeper); Disco's three friends are translated the same way in every game: Blokje = Klötzchen*, Bol = Kugel*, Punt = Dreieck*.

### Grammar in the games that build sentences

Some games put a sentence together from parts (Keukentje's cook, Winkeltje's shopkeeper,
Kleurenkermis's host, Klok kijken's times). German has three genders and cases, so:

- **Klok kijken**: `phraseDe` in `web/games/klok/time.js` says the time the way German schools teach
  it: "drei Uhr", "ein Uhr", "fünf nach drei", "Viertel nach drei", "zwanzig nach drei", "fünf vor halb
  vier", "halb vier", "fünf nach halb vier", "zwanzig vor vier", "Viertel vor vier" (other minutes
  with "Minuten": "sieben Minuten nach drei"); the parts of the day "morgens", "nachmittags",
  "abends", "nachts", and "zwölf Uhr mittags". Tested for every minute of the day like Dutch and
  English. (Regional forms such as "viertel vier" are left out.)
- **Keukentje**: the cook says "Wir machen {dish}" with the dish in the accusative
  (`keuken.make.<dish>`: "einen Salat", "Brot"), "Hmm, Ei? Das brauchen wir für den Salat!" with
  `keuken.the.<dish>` in the accusative after "für", "Jetzt haben wir die Butter" (`keuken.art.<id>`,
  accusative), and "{ing} – weißt du, woher das kommt?" so no verb has to agree with the
  ingredient. The form of an ingredient (`keuken.form.<id>`) is `sg` or `pl`: "Das kommt auch von der
  Kuh!" or "Die kommen auch von der Kuh!".
- **Winkeltje**: prices as German shops write them, "2,50 €" and "3 €" (the sign after the number,
  `money()` in `web/games/winkel/rules.js`), in dollars "2,50 $". The shopkeeper says "Ein Apfel, das
  macht 2 €." (`winkel.a.<id>`, nominative) and thanks with "Viel Spaß damit!": German leaves the
  thing's name out there (it would need "deinem" or "deiner"), the one place German drops a
  placeholder (`DROPPED` in `tests/i18n-de.test.js`).
- **Kleurenkermis**: the colours are German adjectives ("rot", "lila"), used after "ist" and on the
  sign; the things carry their article ("eine Banane ist gelb").
- **Kaartpuzzel**: the place names come from `web/games/kaart/names-de.js` (German exonyms such as
  Österreich, Wien, Nordholland, Kalifornien; Zeeland stays Zeeland, as German travel guides write it; the English name where German says it the same).
  A German device gets no country pack of its own yet (the menu starts on the continents).
- **Planeten**: numbers with a decimal comma and a dot for thousands, as in German.

## Store listing (step 4)

Mark, 10 Dec 2026, on the Play screenshots: "we hebben ook duits?". **Google Play** has a German
listing (de-DE) next to Dutch and English:

- the texts in [`store/listing-de.md`](../../store/listing-de.md): the name "Bazibo: Lernspiele für
  Kinder" (Google allows no "kostenlos" or "ohne Werbung" in a title), the short description and the
  description. Only what a German child can play: the word games are not promised (one line says
  they are in Dutch and English so far), the game names are the app's German ones (the tables above);
- 8 screenshots for the phone and 8 each for the 7" and 10" tablet, from production in German
  (`tools/store_shots.py --lang de --from <a worktree at origin/production>`), in the German frame
  `design/brand/store/screenshot-frame-de.svg`: "Spielen und lernen, ohne Werbung" and the trust row
  "PEGI 3 · keine Daten gesammelt · keine Werbung · Open Source", as outlines (Fredoka and Nunito Bold,
  `tools/store_captions.py --frames`, which also writes `feature-graphic-de.svg`). Scene 7 is Mein
  Garten instead of Woordzoeker (hidden in German) and Kartenpuzzle shows Europe with its German names
  instead of the Dutch provinces;
- the German feature graphic `store/feature-graphic-de-1024x500.png`;
- pushed by `tools/play_listing.py --lang de --commit` in one edit that changes only de-DE (it
  checks that the other listings, their images and the tracks are untouched before it commits).
  `fastlane android metadata` also carries de-DE now (`LOCALES` in `tools/store-to-fastlane.mjs`).

| Listing word | Deutsch |
|---|---|
| kids learning games | Lernspiele für Kinder |
| no ads, no tracking | keine Werbung, kein Tracking |
| works offline | funktioniert offline |
| toddlers, preschoolers | Kleinkinder, Kindergartenkinder |
| full version | Vollversion |
| free | kostenlos |
| pay once, no subscription | einmal bezahlen, kein Abo |
| a question for parents | eine Frage für Eltern |
| the device | das Gerät |
| Play and learn, with no ads | Spielen und lernen, ohne Werbung |
| PEGI 3 · no data collected · no ads · open source | PEGI 3 · keine Daten gesammelt · keine Werbung · Open Source |

**The App Store** gets its German localization with the iOS version after 1.19.2 (Mark's mail of 17 Dec 2026: the iOS
version in the EU "met dezelfde vijf taalversies"): name, subtitle ("Keine Werbung. Niemals."), keywords, promotional
text and description from `store/listing-de.md`, German screenshots for the iPhone 6.9" and iPad 13"
(`store_shots.py --lang de --sets appstore`), `LOCALES.de.apple` = `de-DE`. The listing's language line no longer names
languages (the app follows the device, or Settings), so it is true of 1.19.2 and of the version after it.
