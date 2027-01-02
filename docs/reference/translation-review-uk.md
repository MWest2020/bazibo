# Translation review: Ukrainian (Українська), January 2027

The review log of the Ukrainian strings ([Українська](i18n-uk.md)), Mark's chat of 2 Jan 2027 ("kun je cortibo en
bazibo oekraiens als taal toevoegen?"). Mark's rule for translations: agy drafts, a second model reviews. So the roles
were the other way round from the Czech, Swedish and Turkish work: Gemini (through the Antigravity CLI `agy`, headless,
never with skip-permissions) drafted every key from the Dutch and the English, with the Czech as a guide to the grammar
around placeholders (a related Slavic language); Claude read, checked and fixed the drafts; then agy read Claude's edited
version a second time, as a native primary-school teacher in Kyiv and translator of children's apps, and Claude judged
every finding before applying it. A native speaker reads next (the open doubts below are what they read first).

## The draft

- 6,967 keys in 32 batches (about 220 keys each), every batch with the same rules in the prompt: Ukrainian and never
  Russian (no ы э ё ъ, no Russianisms or surzhyk), the informal "ти" also to parents, never "wrong" or "lost", every
  placeholder kept, a count after a label (1 зірка, 2–4 зірки, 5+ зірок), a name in the nominative, no past tense that
  agrees with the gender of a `{name}`, item strings that carry the case their frame needs, «…» and ’.
- First a glossary batch: the 70 game names and 15 section names (`games.*`, `home.group.*`), then given to every batch.
  Changed by Claude: Пінбол (not Кульковий автомат), Аерохокей (not Ковзний хокей), Казки for Verhalen (as Pohádky,
  Sagor, Masallar), Казкова подорож for Verhaalreis.
- The rest outside the string tables, drafted the same way: Kaartpuzzel's 250 place names (`names-uk.js`), Zoek de
  verschillen's 88 thing names (the ninth column of `THINGS`; Claude: коромисло for the carrying pole). Written by Claude:
  the clock (`phraseUk`), the numbers of the gate, the website's `/uk/` texts, the test build's badge, the brand's lines.

## Claude's read

Every batch parsed with all its keys and exactly the Dutch placeholders; then `tests/i18n-uk.test.js` and the games'
own tests on the Ukrainian. What Claude changed (34 keys):

- `vier.coop.failed`: „Ви в одній мережі Wi-Fi?“ (reads as the polite Ви) → „Обидва пристрої в одній мережі Wi-Fi?“.
- `gevoelens.helps.praten` spoke to the child („ти вже не наодинці“; the stories speak about a friend, #239) →
  „Коли про це розповідають, уже не так самотньо.“; `gevoelens.mixedHint.diploma` without „вона“.
- Dierenweetjes: five cards one sentence longer (leeuw, egel, eekhoorn, schaap, vlinder), as the 8-10 text reads 35-70
  words and Ukrainian, without articles, came out shorter.
- Esopet stays „Esopet“ (the book's name, in every language), and the Japanese refrain „Omusubi kororin, sutton ton!“
  stays as it is sung, in Latin letters.
- The end line of six stories names the place in the nominative, as the map does („Батьківщина цієї казки — Греція.“,
  not „із Греції“).
- Keukentje: „Готуємо {dish}.“ instead of „Ми готуємо {dish}.“, so every line fits the cook's bubble (75 characters).
- `about.what`: Bagh-Chal with a plain hyphen, as Over Bazibo names it.

Checked and kept as agy wrote them: the item strings in the case of their frame (Aankleden's `the.*` in the accusative
after надягає / знімає / прикрашає, Keukentje's `the.*` in the genitive after для, `make.*` in the accusative after
готуємо, Verstoppertje's `bare.*` in the genitive after без); "{n} хв" for minutes (the short form needs no plural);
no gendered past tense for the child anywhere.

## agy's second read

26 batches of Claude's edited strings, then the website, the brand, the test build, the gate and the clock. Findings:
303 on the strings, 300 applied (3 not: keys Claude had just fixed for a test, see above); 9 on the rest, 8 applied.

By kind: calques 99, wording 78, Russianisms or surzhyk 54, mistranslations 28, grammar or case 22, consistency 12,
typography 10. Most in Verhaalreis (31), Gevoelens (26), Dierenweetjes (15), Vier op een rij (12), Verf mengen (11),
Afval sorteren (10).

### Notable changes

- Russianisms: „мішок від пилососа“, „пакет від молока“ → „з-під“ / „із“ (afval); „по порядку“ → „за порядком“
  (Egeltje); „Йде запис“ → „Триває запис“ (DJ-set); „містечко“ (a small town) → „місце“ (Dogudoku); „обробляється“ → „опрацьовується“ (a payment);
  „підписка“ → „передплата“ (the website).
- Meaning: „Програти свій сет“ (reads as "lose your set") → „Увімкнути свій сет“; „Магазин … зараз працює“ (is open) →
  „зайнятий“ (busy); „Спочатку“ (at first) → „Почати спочатку“ (start over); „Повно!“ (plenty) → „Заповнено!“ (Pinball).
- Game words: checkers capture is „бити“ („Бий далі!“, not „Стрибай далі!“); drum sequences are „серії“, not „ряди“;
  „Потруси руками й ногами“ (Beweegdisco), not „Струси“ (shake off).
- Clothes: „надягнуто“ (put on), not „одягнено“ (dressed), in Aankleden, as the game's other lines say.
- The test build: „заблоковано“ / „Заблокуй“ (software), not „зачинено“ (a door or a shop).
- Typography: „Якщо — то“ with spaced dashes (Code); «гра» in quotes in the brand's line.

### Not taken over

- The gate sample: agy read „сім помножити на чотири“ against Claude's note "seven times eight"; the note was wrong
  (the sample was 7 × 4), the Ukrainian right.

## Open doubts for a native speaker

1. Klok kijken says the traditional school way, toward the next hour: „п’ять хвилин на четверту“ (3:05), „за двадцять
   хвилин четверта“ (3:40). For odd minutes after the half this gives „за двадцять дев’ять хвилин четверта“ (3:31):
   correct, but would a teacher rather say „третя година тридцять одна хвилина“ there?
2. The part of the day follows the hour the phrase names (11:45 „за чверть дванадцята дня“, 17:40 „за двадцять хвилин
   шоста вечора“), as Turkish does; the day strip still calls 17:40 afternoon („день“). Natural, or confusing for a child?
3. „пів на четверту“ for 3:30 (and not „половина четвертої“); „дванадцята година ночі“ for midnight (not „північ“).
4. Game names: Пінбол, Аерохокей, Кротячий сад, Плитки, що ростуть, Казкова подорож, Спокійний столик, Крапки та
   квадратики (Kamertje verhuren).
5. The gate: „Скільки буде сім помножити на вісім?“ (or „…сім на вісім?“).
6. Verhalen are „Казки“ and the stories call themselves „історія“ or „казка“ by kind: consistent enough?
7. Kaartpuzzel: Zeeland „Зеландія“ (as the Danish island), Saarland „Саар“, Friesland „Фрисландія“, 's-Hertogenbosch
   „Гертогенбос“.
8. The parents' texts use „застосунок“ (app) and „обліковий запис“ (account), the current standard words; too formal for
   parents?
9. Esopet and „Omusubi kororin“ stay in Latin letters inside Ukrainian sentences.
