# Українська: the app in Ukrainian

Mark, chat of 2 Jan 2027: "kun je cortibo en bazibo oekraiens als taal toevoegen?". Built the way Czech, Swedish and
Turkish were ([Čeština, Svenska, Türkçe](i18n-cs-sv-tr.md)), and like them first on the separate preview only, not on the
acceptance site and not for players, so that a native speaker can read it first. Going live needs Mark's word.

## Where to see it

**https://preview.bazibo-accept.pages.dev**: the acceptance build (everything unlocked, the Testversie badge, the red
marks) with Ukrainian on. Settings › Taal › Українська; or a Ukrainian phone; or `?lang=uk` after the address. The
website's language page is there too: `/uk/`.

## The flag and the preview

`'taal-uk'` in `web/js/release.js`, **false**, listed in `tools/preview-flags.txt`: `tools/stage-accept.sh --preview`
writes it as `'test'` into the preview's copy only ([test links](../how-to/test-links.md)). While it is off (on `main`,
on accept, for players) nothing changes: Settings shows no Українська, a Ukrainian device gets the old fallback (English
if the device lists it, else Dutch), a saved or transferred `lang: 'uk'` is ignored, `?lang=uk` does nothing, and the
website has no `/uk/` page and does not name Ukrainian. Next steps, each one line: on accept too = `'test'` (and off the
list); for players = `true` on Mark's "live"; the kill switch works on it like on any flag.

## What is translated

Every string of the app (the same keys as every other language, `tests/i18n-uk.test.js`): menus, the how-to cards, the
parents' texts in Settings, the parental gate (the sum in words: „Скільки буде сім помножити на вісім?“; Tafels'
written-out number: „вісім тисяч чотириста п’ятдесят сім“), the offer and purchase texts, the end cards, every game's own
words, Verhalen's stories and Dierenweetjes' cards, the test build's badge, the brand's tagline and the website's
language page. A `uk` block at the end of each strings file (`addStrings({ uk })`); a missing key falls back to English,
then Dutch. Kaartpuzzel's place names in `web/games/kaart/names-uk.js` (every name: Ukrainian writes them all in
Cyrillic), Zoek de verschillen's thing names in the ninth column of its `THINGS`.

`npm test` (`tests/i18n-uk.test.js`) fails on a missing key, a different `{placeholder}`, the polite form (Ви, Вас,
Ваш…, or the plural imperative Натисніть, Спробуйте outside the stories), "wrong" or "lost" words (неправильно,
помилка, програв, поразка), a soft hyphen copied from Dutch, a long sentence left in Dutch or English, a straight quote,
**Russian**: any ы, э, ё or ъ, in every string, the test build, the brand, the clock, the gate and the map, the commonest
Russian words and surzhyk (пожалуйста, что, это, слідуючий, приймати участь…), and a table without і ї є ґ or the
apostrophe in its sentences; a noun glued after a count and a name after a preposition that would ask for another case.
The smoke part `talen-uk` (`talen_uk_off`, `talen_uk`) plays the app on a uk-UA device under the real CSP like `talen3`.

## Grammar: never a template that breaks

Ukrainian has three noun forms after a number (1 зірка, 2–4 зірки, 5+ зірок), seven cases and past tenses that agree
with the gender. So no string glues a number or a name into a frame whose grammar depends on it:

- a count goes after a label („Зірки: 2 з 3“, „Зібрано: {n}“); "Рівень {n}" is fine (the number is a name);
- a name, thing or colour goes where its nominative is right (after a colon, as the subject), never after для, з, у, від…;
- no past tense with the subject `{name}` (виграв / виграла): "Перемога: {name}!";
- where a sentence is built from parts (Keukentje, Winkeltje, Kleurenkermis, Kralenketting, Verstoppertje), the item
  strings carry their own form, as in Czech;
- Klok kijken's times are hard-coded tables, not templates (below);
- single-letter prepositions and conjunctions (в, у, з, і, й, а, о) keep to the next word with a no-break space.

## Klok kijken

`web/games/klok/time.js` (`phraseUk`, `tests/klok-uk.test.js`, every 5-minute step of every hour and every single minute
of one hour; the older languages byte for byte as before, the hash in `tests/klok-cs-sv-tr.test.js`). As Ukrainian
schools teach it, the hour is an ordinal and the minutes count toward the next hour:

- "третя година" (3:00), "п’ять хвилин на четверту" (3:05), "чверть на четверту", "пів на четверту", "за двадцять хвилин
  четверта" (3:40), "за чверть четверта"; the ordinal in the accusative after "на" and the nominative after "за", from
  tables (`UK_NOM`, `UK_ACC`);
- single minutes with the noun form the number asks for: одна хвилина, дві хвилини, п’ять хвилин, двадцять одна
  хвилина; after "за" the accusative: за одну хвилину, за двадцять одну хвилину;
- the part of the day in the genitive after the time, of the hour the phrase names (as Turkish does): ночі (0–6), ранку
  (6–12), дня (12–18), вечора (18–24): 17:40 "за двадцять хвилин шоста вечора", 11:45 "за чверть дванадцята дня";
  on its own in the nominative ("Зараз день.", "14:00 — це день"): ніч, ранок, день, вечір.

## Numbers, prices, capitals

- The gate: 6..12 times 3..9 in words; Tafels' number 2000..9999 with тисяча / тисячі / тисяч and the feminine дві
  (`ukThousands`, `UK_HUNDREDS` in `web/js/parental-gate.js`).
- Winkeltje and the website price: "2,50 €", "3 €", "2,50 $" (the sign after the number). Planeten: numbers by `uk-UA`
  (a space between thousands).
- Capitals by `toLocaleUpperCase('uk-UA')` where code capitalises a word (Klok kijken, Dierenweetjes, Mijn tuintje,
  Verf mengen, Kleurenkermis).
- Hyphenation: `html:lang(uk)` hyphenates by the browser's dictionary, like Czech.

## The font

Nunito (the app's "Bazibo Sans") has Cyrillic upstream, but the app's file was cut to Latin only. `tools/subset_font.py`
now writes a second file from the same source, `web/fonts/bazibo-sans-cyrillic.woff2` (U+0400-045F, U+0490-0491,
U+2116, 22 KB), named in `style.css` with a `unicode-range`: a browser fetches it only for a page with Cyrillic on it,
and the Latin file and every other language stay byte for byte the same. The service worker precaches it, so Ukrainian
plays offline too. CREDITS.md has its hash.

## What is hidden or left as it is

- **The word games** (Letters, Woordzoeker, Zweedse puzzel) have no tile in Ukrainian, and Slangetje's letter levels
  and Egeltje's word rounds are hidden inside those games (`NO_WORDS_LANGS` in `web/js/games.js`): there is no Ukrainian
  lexicon, and a child learning to read would learn Dutch or English spelling. Their strings are translated already.
- **Verbind de puntjes' A tot Z** uses the 26 letters A-Z, as in every language.
- **The parents' pages** (privacy, terms, questions, roadmap, the game pages) stay Dutch and English; `/uk/` links the
  English ones (" (англійською)").
- **Kaartpuzzel**: a Ukrainian device gets no country pack of its own: the menu starts on the world (the pack `uk` is the
  United Kingdom, for `en-GB`; a `uk` language tag never picks it).
- **Afval sorteren** keeps the Dutch rules with neutral bin names, as the other languages do.
- **Voorlezen**: the device's own voice (`uk-UA`) where the device has one; no recorded voice.
- **The error card** of a start that failed stays English, as for the other new languages.
- **The store listings and the apps**: nothing yet.

## The glossary

| | nl | uk |
|---|---|---|
| Full version | Volledige versie | Повна версія |
| Settings | Instellingen | Налаштування |
| Back / Later / Cancel | Terug / Later / Annuleren | Назад / Пізніше / Скасувати |
| Again | Nog een keer | Ще раз |
| Well done! / Look again / Almost! | Goed zo! / Kijk nog eens / Bijna! | Молодець! / Подивись ще раз / Майже! |
| For parents / Ask a grown-up | Voor ouders / Vraag een volwassene | Для батьків / Попроси дорослого |
| level / round / puzzle / jigsaw | level / ronde / puzzel / legpuzzel | рівень / раунд / головоломка / пазл |
| star, free | ster, gratis | зірка, безкоштовно |
| tap, drag | tik, sleep | торкнися, перетягни |

Game and section names: the `games.*` and `home.group.*` keys of the `uk` block in `web/js/i18n.js` (Казки, Розмальовки,
Пінбол, Аерохокей, Котра година, Таблиця множення, Лудо…); a string that names another game uses them.

## The review

agy (Gemini, a separate model) drafted every string in 32 batches from the Dutch, the English and the Czech (a related
Slavic language whose grammar choices around placeholders were a guide), with the rules above in the prompt; Claude read
and fixed them (the checks in the tests, the grammar around every placeholder, the clock and gate frames, the game
names); then agy read the edited Ukrainian a second time as a native primary-school teacher in Kyiv, and Claude judged
every finding before applying it. The log and the open doubts for a native speaker: [translation review: Ukrainian](translation-review-uk.md).

## Not yet

- A native speaker's read, then Mark's word for accept and for players.
- Word lists for the word games; the parents' pages, the store listings and the apps in Ukrainian.
