# Translation review, December 2026 (EN, DE, FR, ES)

Mark, mail of 17 Dec 2026, 15:56: "Ik check dat niet, hè? Ik spreek geen Frans. Laat anders een tweede agent ernaar
kijken. Zelfde voor alle talen." The English, German, French and Spanish texts were written by Claude from the Dutch;
a second, different model read all of them. The proofreaders in January ([Français and Español](i18n-fr-es.md)) still
come; this review is what can be done before them.

## How

- **Reviewer:** Gemini (Google's model, through the Antigravity CLI `agy` on Mark's Ultra login, read-only reviewer
  settings), as a native-speaker translator and proofreader for each language, with the Dutch as the source and the
  house rules in the prompt (du / tu / tú everywhere, en-GB, es-ES, the typography the tests already enforce).
- **Then Claude checked every finding** against the Dutch, the code that fills the placeholders and the tests before
  changing anything. About one in six findings was not taken over (list below); where the reviewer's wording broke a
  rule (a line too long for the bubble, a word the answer contains, a sentence-initial "Sie"), Claude adjusted it.
- **What was read:** every key of every string table (`web/js/i18n.js` and each `web/games/*/strings.js`, 5177 keys
  per language, 37 chunks of about 50 KB), the Zweedse puzzel's written clues (`web/games/zweeds/clues.js`), Klok
  kijken's spoken times (every minute of three hours, the 24-hour clock with the parts of the day) and the parental
  gate's written numbers, the website's language pages (`/en/ /de/ /fr/ /es/`, `tools/gen-site.mjs`), the store
  listings (`store/listing-*.md`), the 1.20.0 release notes and the five-language reel caption in
  `social/queue.json` (the only caption that is not Dutch-only).

## What changed (511 strings and 18 store lines)

| | Strings | Kinds |
|---|---|---|
| English | 222 | Dutch-English phrasing ("Well moved!", "Good looking!" for "Knap gezocht!", "Hop 3 on", "To payment", "Keep again", "the cards of the last seven days"); "keep" → "save" for drawings; Tafels' Bol and Blokje → Ball and Cube as everywhere else; British "daily routine", "PE lesson", "telling the time" |
| German | 108 | 40× "Nochmal" → "noch mal" (the app said both); "offen" → "freigeschaltet"; capital after a colon before a full sentence; "putzt sich die Zähne"; Pfannen → Töpfe (Erdmännlein); "an allen Äpfeln vorbei" (= avoid them) → "zu allen Äpfeln"; Bol → Kugel in Tafels |
| French | 116 | "1 étoiles sur 3" and other plurals after a number (now "étoiles : 1 sur 3"); "c’est juste" (= only just) in Klok kijken's score; "Touché à côté ?" → "Pas la bonne ?"; "app" → "appli"; "boutons sons" → "boutons sonores"; "les plus grands animaux" → "les plus gros" (elephant, the giraffe is taller) |
| Spanish | 65 | plurals after a number ("1 parejas", "1 veces"); "desde 4 años" kept on the narrow level cells (the longer "a partir de" overflowed at 320 px, smoke talen_layouts); Speeltijd said the child sees no clock (it sees an hourglass); "presas" → "diques" (Deltawerken); "Huelen muy bien" (= they smell nice) → "Tienen muy buen olfato"; es-ES "¡Lo has logrado!" |

Tests changed with the text: `tests/keuken.test.js`, `tests/winkel.test.js` and `tests/lachspiegel.test.js` pin
three English or German lines word for word. The own read-aloud voice (`web/voorlezen/`) was rendered again for the
changed English and German sentences (`tools/voorlezen/plan.mjs`, `render.py`).

**Store texts (repo only; the stores keep the old text until they are uploaded again):** `store/listing-en.md` (4
lines: "daily routine", "in hops", "lay one track ... sets off", "unlocks everything"), `listing-de.md` (4: Gefühle
line without the unexplained "Kugel", Farben mischen no longer gives the answer, "schaltet ... frei" twice),
`listing-fr.md` (4: Petite boutique: the child counts the change it gets back, not gives it; "grilles" for Dogudoku and
Picturedoku, not "puzzles" (= jigsaws); "toujours de nouveaux"), `listing-es.md` (4: the same change point, "los
momentos del día", "el siguiente tambor", "rondas nuevas sin fin"), `release-notes.md` 1.20.0 de-DE and fr-FR
("Dogudoku est maintenant dès 5 ans" was ungrammatical).

## Not taken over

- **"Egeltje" in Code (all four languages)**: the reviewer wants "Little Hedgehog" / "le petit hérisson" / "Ericito"
  as in the maze game. Every language keeps Egeltje as the character's name, so it looks deliberate; a question below.
- **Checkers / Draughts**: British English calls the game Draughts; the app and the store say Checkers. A name
  change touches the store and the website; a question below.
- **Historic present in the stories** ("Long ago, a big storm blows over Holland"): the stories are told in the
  present throughout; one sentence in the past would break that.
- **Clue ambiguity and style**: "Start over" (British English uses it too), "alright", "rooster", "Große Knöpfe",
  "9 par 9", "jeux de mots" (Google Play's own French name for word games), "{age} years" labels, "horloge de 24
  heures": correct as they are.
- **Euro coins say "cent"** (`winkel.cent`, French and Spanish): the word on the coin picture is the coin's own.
- **The website pages' English** ("everything in every game opens", "in French and Spanish still without the word
  games"): understandable, and a change regenerates some 60 pages and their tests; left for a site pass.

## Later: Schuifpuzzel (22 Dec 2026)

Schuifpuzzel (`web/games/schuif/strings.js`) was written on 18 Dec 2026, after this review, so before it went live
its English, German, French and Spanish were read the same way (agy, Gemini, the Dutch as the source, the house rules
in the prompt; Czech, Swedish and Turkish were already read in their own reviews). 25 findings; Claude took over 24:
Dutch calques ("Well slid!", "Das Bild ist ganz!", "L’image est entière", "¡Bien deslizado!" → "Great sliding!",
"Das Bild ist wieder ganz!", "L’image est complète", "¡Muy bien hecho!"), German stative passives in the screen-reader
lines ("{n} ist verschoben" → "Teil {n} wurde verschoben"), "durcheinandergeschoben" as one word, "rutschen
gemeinsam" (not "zusammen", which means "collapse"), "de petits chiffres". Not taken over: French "est gratuit,
autant que tu veux" (`schuif.lockedLead`) stays as in the six other games' `lockedLead`, which this review kept.

## Open doubts (for the January proofreaders, or Mark)

1. **The parts of the day in Klok kijken** follow the Dutch four (night until 6, evening from 18). Spanish says "las
   seis de la tarde" (the app: "de la noche") and "las doce y media del mediodía" (the app: "de la tarde"); German
   "halb eins mittags" (the app: "nachmittags"); French "une heure du matin" is more usual than "de la nuit". Changing it
   changes the game's rounds, so it waits for the proofreaders (it is already in [i18n-fr-es](i18n-fr-es.md)).
2. **German minutes 21–29 and 31–39**: "neun Minuten vor halb zwei" is how some regions teach it; the reviewer prefers
   "einundzwanzig Minuten nach eins". Regional; left as is.
3. **"tu" to parents in French** (store listing, website, settings): a deliberate app-wide choice with a test, but a
   French parent may expect "vous" on a website and in a store text. The German "du" is usual; the French one is less so.
4. **Egeltje** in Code: keep the Dutch name in every language, or "Little Hedgehog" etc. as in the maze game?
5. **Checkers or Draughts** for the British English name.
6. **"Bol" and "Blokje"** were Dutch in Tafels' English and German only; now Ball/Cube and Kugel/Klötzchen like the
   rest of the app. If the Dutch names in Tafels were meant, revert those 14 strings.
7. **Hagelslag in French** ("tartine aux vermicelles"): "vermicelles au chocolat" is clearer in France but does not
   fit the cook's speech bubble; left as is.
