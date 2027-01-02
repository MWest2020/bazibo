# Release flags

What a merge does, the release flags in `web/js/release.js`, the kill and roll back format, and every flag with its state and Mark's word. Steps: [web release](../how-to/web-release.md).

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

## Release, kill and the flags (full text)

- **Nothing goes live on a merge.** A merge to `main` goes to the acceptance site
  https://bazibo-accept.pages.dev; bazibo.nl (and its mirror bazibo-prod.pages.dev) change only through the workflow
  `promote`, after Mark says "live" ([web release](../how-to/web-release.md)). Never push to the
  branches `accept` or `production`, and never turn the Plesk webhook back on by hand except as
  that page says. A game already on `main` that Mark has not said "live" for is hidden with its
  release flag (`RELEASE` in `web/js/release.js`, `tests/release.test.js`): no tile, no way in, its
  Plannen / Roadmap line (`data-release`) hidden; its code, docs and smoke parts stay (the smoke
  test turns the flag on with `?test` and `window.__baziboRelease`). Turning it on is one line.
  Something live broken: switch its flag off in production within minutes with promote.yml
  `kill=<flag>` (kill only: production's own commit with that one flag false, its unit tests and a
  browser start, no smoke run; then land the flag off on `main`), or roll back with promote
  `sha=<an earlier prod/* tag>` ([kill and roll back](../how-to/web-release.md#kill-a-flag)).
  One change shared by several games may have one flag of its own, listed with its games in `SHARED` in
  `tests/release.test.js` (`eindbord`).
  A flag of the whole app is listed in `APP` there (`herstart-vangnet`, the safety net of #221).
  A flag `<game>-<part>` hides a new part of a live game; its code checks `isOn('<game>-<part>')`
  (main.js sets the page's flags with `useFlags`). A flag set to `'test'` is on on the acceptance site
  and the PR previews (the test build, `TEST_ON`; main.js `resolveFlags`) and off for players
  (Mark, 6 Dec 2026: nothing live before he has seen it on acceptance;
  [web release](../how-to/web-release.md#on-acceptance-not-in-production-test)). On since his "Alles goed zo. Mag live allemaal. Boekenplank ook leuk." (reply to the digest, mail of 11 Dec 2026, 11:04), all fifteen in one PR:
  Tekenen's Verfemmer and Gladde lijnen (`'tekenen-tools'`, #210), Tekenen's circle and square stamps
  (`'tekenen-stempels2'`) and Meer kleuren (`'tekenen-kleurwiel'`, Mark's mails of 7 Dec 2026), `'afval-meer'` (more things for 3-5 in
  Afval sorteren), Winkeltje's `'winkel-briefjes'` and `'winkel-dollar'`, Mijn tuintje's three parts, `'woordzoeker-groter'`,
  `'letters-45'`, `'gevoelens-ok'`, `'groot-scherm'`, `'instellingen-tegels'` and the game `verhalen` with its section
  Boekenplank (each paragraph below says what it is). `'test'` now, waiting: Kleurplaten's
  `'kleuren-foto'` (Van een foto, Mark's assignment of 4 Dec 2026; smoke parts `kfoto`; the second attempt of 7 Dec 2026, an experiment in `tools/foto-proef/` that is never imported from `web/`, did not get objects recognisable with faces safe without a model: proposed to park, [docs](../games/kleuren.md#second-attempt-7-december-2026)). On since Mark's "live"
  of 5 Dec 2026: `verf` (#195),
  `'aankleden-print'` (#206) and `'aankleden-friend'` (#207); since his "Top, mag door (live)!" of 8 Dec 2026:
  `'taal-de'` (the app in German, step 1 of Mark's plan of 7 Dec 2026: Deutsch in Settings, a German device gets German; [Deutsch](i18n-de.md)).
  On since Mark's "Ja, ik spreek het niet. Mag live." (mail of 15 Dec 2026, evening, on #445; on bazibo.nl with the promote after it),
  `'test'` before (previews, Mark's mail of 15 Dec 2026, "laaghangend fruit eerst"): `'taal-fr'` and `'taal-es'`, the app in
  French and in Spanish, one flag per language, the word games hidden ([Français and Español](i18n-fr-es.md)); the website
  names them with the flags (`siteLangs` in `tools/gen-site.mjs`: game pages' `inLanguage`, the teachers' pages, `llms.txt`).
  On since Mark's "turks, zweeds en fins mogen door", corrected right after: "czech bedoelde ik" (chat of 24 Dec 2026; on bazibo.nl with the promote after it), `false` before and on only
  in the separate preview https://preview.bazibo-accept.pages.dev (Mark's mail of 21 Dec 2026, 15:39: "Tsjechisch, Zweeds en
  Turks zijn gevraagd. Kun je die op aparte preview-url maken? Laat ik die proeflezen."): `'taal-cs'`, `'taal-sv'` and
  `'taal-tr'`, the app in Czech, Swedish and Turkish, one flag per language, the word games hidden
  ([Čeština, Svenska, Türkçe](i18n-cs-sv-tr.md)). The separate preview stays as a mechanism: the flags listed in
  `tools/preview-flags.txt` (now `'taal-uk'`, below) are written as `'test'` only into the copy `tools/stage-accept.sh --preview` stages,
  which ci.yml's `accept` job deploys after every merge to the Pages branch `preview` (so they carry their red marks there).
  To show one on accept too, set it to `'test'` and take it off the list; for players, `true` on Mark's "live".
  `false`, on only in the separate preview (Mark, chat of 2 Jan 2027: "kun je cortibo en bazibo oekraiens als taal
  toevoegen?"): `'taal-uk'`, the app in Ukrainian, the word games hidden ([Українська](i18n-uk.md)); going live needs his word.
  On since his "Als je deze verwerkt, mag het door" (8 Dec 2026, #255): the games `gevoelens` and `planeten`.
  On since his "Kermis en kaart ook live" (8 Dec 2026): Kleurenkermis's `'kermis-eigen'` (two players, each their own question) and `'kermis-meer'`
  (more things and words), Mark's mail of 7 Dec 2026 (smoke part `kermis_eigen`), and Kaartpuzzel's `'kaart-nl'` (the Netherlands
  for every Dutch-speaking child, 3-5 with pictures, a fact per province; Mark's mail of 7 Dec 2026).
  On since 11 Dec 2026 (above), `'test'` before: Woordzoeker's `'woordzoeker-groter'` (bigger word-list tiles, 4-5 most, and other words every play of a menu puzzle; Mark's mail of
  8 Dec 2026; smoke part `woordzoeker-groter`).
  On since Mark's "mag live" (mail of 8 Dec 2026, 22:09): `'letters-meer'`, `'zweeds-meer'`,
  `'woordzoeker-meer'` and `'doolhof-meer'`, the word bank's `BANK_MORE` (45 more things with their
  drawings, `web/games/letters/pictures-more.js`) and a fresh puzzle once a tier's levels are done
  (smoke part `woorden-meer`; the other parts of those games force them off with `MEER_OFF`).
  On since 11 Dec 2026 (above), `'test'` before (his mail of 8 Dec 2026, 22:09): `'letters-45'`, Letters for 4-5
  (Beginletter first, Kleine letter zoeken instead of tapping the same letter, every tier 4-5; smoke
  part `letters-45`; the other Letters parts force it off with `MEER_OFF`).
  On since 11 Dec 2026 (above), `'test'` before (his answer "Variant A" of 10 Dec 2026 to the proposal of issue #326):
  `'instellingen-tegels'`, Settings as tiles: Taal and Geluid on top, then two groups of tiles that press the
  buttons Settings already has, so the parental gate is unchanged ([shell UI](shell-ui.md#settings-as-tiles);
  smoke part `instellingen-tegels`; every other part that opens the app with `?test` starts with it off,
  `DEFAULTS_OFF` in `tests/smoke.py`; since it is `true` the parts without `?test`, the extra browsers and the partner emulator see the tiles).
  A flag of the whole app (`APP` in `tests/release.test.js`).
  On since his "Rest mag vannacht live" (reply of 11 Dec 2026, 13:07), `'test'` before (a parent's mail he forwarded on 11 Dec 2026, "Deze inbouwen aub"):
  `'donker-instelling'`, Licht of donker: the page's own dark colours (`:root[data-theme="dark"]` in
  style.css) and Settings › Licht of donker (Licht, Automatisch, Donker; `js/theme.js`). Licht is the default
  (Mark's mail of 11 Dec 2026, 15:15: "Ja, live. Default light. Als users automatisch hebben, dan die setting"): with
  the flag on and nothing chosen the page is light with `color-scheme: only light`, also on a dark phone; only a
  player who chose Automatisch follows the device. Off: no `data-theme`, the page exactly as before. The Android
  side (DayNight application theme, WebView darkening off said explicitly) cannot be flagged and reaches players
  only with the next Play version; the dark Android 7-11 splash was removed again with the default ([dark mode](dark-mode.md); smoke parts
  `donker_setting` and `donker_a11y`; a check of the old light-only page forces it off with `DONKER_OFF`). A flag of the whole app (`APP` in `tests/release.test.js`).
  On since his "ja, meenemen - mooi om te tonen: we listen." (mail of 11 Dec 2026, to "Zullen ze vannacht om 23:07 mee live gaan,
  met 4 van de 10 nieuwe gratis?"; #345), `'test'` before (a parent's mail he forwarded on 11 Dec 2026, "Kunnen we die achtergronden ook
  inkleuren?", and "En misschien al wat meer kleurplaten nu doen?"): Kleurplaten's `'kleuren-achtergrond'` (the white around
  and behind every page is one more part to colour, `bg`; off: the pages exactly as before) and `'kleuren-meer'` (ten more
  pictures after the thirteen, four of them free; off: the thirteen as before); smoke parts `kleuren-achtergrond` and
  `kleuren-meer`; every other part that opens the app with `?test` starts with both off, `DEFAULTS_OFF` and `KLEUR_OFF` in
  `tests/smoke.py`, and `kleuren_meer` also checks the page as shipped without `?test`) ([Kleurplaten](../games/kleuren.md#achtergrond-en-meer-kleurplaten)).
  On since 17 Dec 2026 (his "go live" in his answer to the digest of 17 Dec 2026, and "ja, gedaan" on the GoFundMe
  link; on bazibo.nl with the promote after it), `'test'` before (his chat of 9 Dec 2026), waiting for his "live" and for
  the GoFundMe link to leave the account's bio (checked gone on 17 Dec 2026: the bio and website through the Graph API
  and the public profile page): `'ouders-instagram'`, Settings › Voor ouders › Volg Bazibo op Instagram (smoke part `ouders_instagram`).
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before (his answer to the digest of 14 Dec 2026 on German, #262): `'afval-de'`, Afval sorteren
  the German way while the app speaks German: the Biotonne, Papier, the Gelbe Tonne, the Glascontainer, the Restmüll and
  back to the shop in Germany's names and colours, styrofoam packaging and the orange net in the Gelbe Tonne, after the
  Umweltbundesamt (23 Mar 2026) ([Afval sorteren](../games/afval.md)); off: the Dutch rules in every language, exactly as
  before. Smoke part `afval-de`.
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before (his answer to the digest of 14 Dec 2026 on German, #261): `'woorden-de'`, the word games
  in German, shared by the word games (`SHARED` in `tests/release.test.js`): for now Woordzoeker with German words while the
  app speaks German ([Woordzoeker](../games/woordzoeker.md), [Deutsch](i18n-de.md#the-word-games-in-step-2)); off: the word
  games hidden in German exactly as before. Smoke part `woorden-de`; the `deutsch` parts force it off (`DE_FLAGS`: every
  word game still waits there).
  `true` since 16 Dec 2026 (Mark's "woorden-de-2 live", mail of that day; `'test'` from his assignment that morning): `'woorden-de-2'`, the rest of the word games in German,
  shared by Letters, Zweedse puzzel, Slangetje and Egeltje (`SHARED` in `tests/release.test.js`; `DE_WORDS_READY_2` in
  `web/js/games.js`): their German words from our own German lexicon ([German words](words-de.md)), in capitals,
  with ä, ö, ü and ß since the per-language alphabets (`letters/alphabet.js`, 16 Dec 2026; also Woordzoeker's words
  with an umlaut or ß from 6-7 on); Zweedse puzzel's 8-10 with German written clues. Off: those games and parts hidden in
  German exactly as before (Woordzoeker stays on `'woorden-de'`, a-z only). Smoke part `woorden-de-2`; the `deutsch` parts and
  `woorden-de` force it off.
  `'test'` since 16 Dec 2026 (Mark's assignment of that day: "French lexicon ... wire French into the word games behind a
  new flag woorden-fr = 'test'"): `'woorden-fr'`, the word games in French, shared by Letters, Woordzoeker, Zweedse
  puzzel, Slangetje and Egeltje (`SHARED` in `tests/release.test.js`; `FR_WORDS_READY` in `web/js/games.js`): their
  French words from our own French lexicon ([French words](words-fr.md)), in small letters with their accents, French
  written clues for the 8-10 crossword. Off: those games and parts hidden in French exactly as before. Smoke part
  `woorden-fr`. Goes live on Mark's "woorden-fr live".
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before (his answer to the digest of 14 Dec 2026 on German, #263): `'kaart-de'`, Kaartpuzzel's
  Germany, the sixteen Länder and their capitals with a fact per Land, the own country on a device whose language is
  exactly `de-DE` or `de`, and in Ander land… ([Kaartpuzzel](../games/kaart.md)); off: no Germany anywhere, the packs
  exactly as before. Smoke part `kaart-de`; `kaart_flow` forces it off (`KAART_DE_OFF`: a de-DE device gets no country there).
  On since 15 Dec 2026 (his mail of 15 Dec 2026, 10:06, to "Bazibo: 5 previews klaar op de acceptatiesite (batch 1)":
  "Super, mag allemaal live, maar de tafels..."; on bazibo.nl with the promote after it), `'test'` before (his mail of 14 Dec 2026: "in
  instellignen de mogelijkheid hele secties aan / uit te zetten voor ouders"): `'ouders-secties'`, Settings › Voor ouders › Onderdelen op het beginscherm, behind the parental
  gate ([shell UI](shell-ui.md#onderdelen-op-het-beginscherm)); off: nothing of it is built and every section shows,
  a stored list stays as it is (a kill sets it `false`). Smoke parts `secties_hidden` (forces it off with ?test, as a
  kill leaves it), `secties_flow` (part `secties`); `instellingen_tegels` forces it off, as it counts the tiles. In the
  apps from the first store version built with it `true`.
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before (his default "gratis tonen ja" to the question in mail 1a27545f3edad678, 14 Dec 2026, #407):
  `'ouders-gratis'`, Alleen gratis spellen on the screen of `'ouders-secties'` (shows only with it): a parent hides the
  full version's choices on this device, buying stays possible in Settings ([shell UI](shell-ui.md#onderdelen-op-het-beginscherm));
  off: nothing of it is built, a stored choice does nothing. Smoke part `gratis_flow` (part `secties`).
  `true` since 16 Dec 2026 (Mark's "ouders-leeftijd live", mail of 16 Dec 2026, 10:51), `'test'` from 15 Dec 2026 (EduMilo's wish, Mark's mail of 15 Dec 2026: "in de ouder/gezag-setting van Bazibo een filter
  toepassen op leeftijd, zodat ze bij een BSO-groep de juiste content kunnen serveren"): `'ouders-leeftijd'`, Leeftijden on
  the screen of `'ouders-secties'` (shows only with it): a parent picks 3-5, 6-7 and/or 8 and up, and the home screen and
  the games' menus show only the games and age levels for those ages, on this device only
  ([shell UI](shell-ui.md#onderdelen-op-het-beginscherm)); off: nothing of it is built, a stored choice does nothing. Smoke
  part `leeftijd` (part `secties`).
  `'test'` since 24 Dec 2026 (Mark's chat of 24 Dec 2026: "ik denk dat alles met tekennen in bazibo een aparte sectie
  moet worden? niet enkel creatieve?"): `'sectie-tekenen'`, a home section Tekenen / Drawing right after Creatief with
  Tekenen, Tekenles, Kleurplaten, Verf mengen and Verbind de puntjes (Elastiekbord stays in Leren), the creative family's pink and
  the sections plan's pencil mark ([home sections plan](../plans/home-sections-2026-12.md); the logo's ring of five is unchanged); the sections are data in `web/js/section-map.js` (`LAYOUTS`:
  the flag, the new sections with their place and where their games came from, game id → section), which overrides
  meta.js `group` only while the flag is on ([shell UI](shell-ui.md#sections-as-data)). A parent who had switched Creatief
  off finds Tekenen off too, once per device (`migrateSections`, `settings.sectionsMet`). Off: the games in Creatief and
  Leren exactly as before, a stored choice for Tekenen does nothing. Smoke parts `tekenen_sectie_off`, `tekenen_sectie`
  (part `sectie-tekenen`).
  `true` since 25 Dec 2026 (Mark's mail of 25 Dec 2026, 10:31 CET, on "secties live": "Top. Mag live"; `'test'` from 24 Dec
  2026, on his chat of 24 Dec 2026: "en kan een ouder de sectie al ordenen?"): `'ouders-volgorde'`,
  Volgorde on the screen of `'ouders-secties'` (shows only with it): Omhoog / Omlaag per section and Standaardvolgorde, kept
  on this device in `settings.sectionOrder`, the home screen follows it, Mijn spelletjes stays on top
  ([shell UI](shell-ui.md#onderdelen-op-het-beginscherm)); off: nothing of it is built, the default order, a stored order
  does nothing. Smoke part `volgorde_flow` (part `volgorde`).
  `true` since 27 Dec 2026 (Mark's mail of 27 Dec 2026, 22:46 CET, answering "mogen Speelplek › Boerderij en 'Spelletjes kiezen' voor ouders ook live?": "Ja, die mogen live"), `'test'` from 26 Dec 2026 (Mark's mail of 26 Dec 2026: "Ik denk dat we de mogelijkheid willen geven een spelletje wel of
  niet te tonen? Dan maximale grip ouders."): `'ouders-spellen'`, single games on the screen of `'ouders-secties'` (shows
  only with it): each section's Spelletjes kiezen opens its games with Aan / Uit, Alles tonen under the blocks; a game
  switched off has no tile, no way in from another game, and stays off when its section goes off and on again; nothing it
  saved is touched; kept on this device in `settings.gamesOff`, never in a transfer; the last game that shows cannot be
  switched off ([shell UI](shell-ui.md#onderdelen-op-het-beginscherm)). Off: nothing of it is built, a stored list does
  nothing. Smoke part `spellen_flow` (part `spellen`).
  `true` since 25 Dec 2026 (Mark's mail of 25 Dec 2026, 10:31 CET, on "secties live": "Top. Mag live"; `'test'` from 24 Dec
  2026, on his mail of 24 Dec 2026, 17:03, on the second round of the sections plan: "Akkoord. Top!"): `'secties-v2'`, the home screen in the plan's eleven sections, in Mark's default order (mail of 25 Dec 2026,
  00:05): Tekenen, Puzzels, Rekenen, Taal, Boekenplank, Dit ben ik, Wereld, Muziek, Vrij spelen, Bordspellen, Actie ([home sections plan](../plans/home-sections-2026-12.md), the
  recommended option; one more entry of `LAYOUTS` in `web/js/section-map.js`, every game named in its tile order), each
  with its colour (`--bz-<id>-*` in style.css) and its cut-paper mark (`web/js/section-marks.js`, design.json's); the
  logo's ring is unchanged. It supersedes `'sectie-tekenen'` (with both on, Tekenen is this layout's). A parent's switches
  map forward once per device: Leren off: Rekenen, Taal and Wereld off; Creatief off: Tekenen, Muziek and Vrij spelen
  off; Dit ben ik off only when Leren, Creatief and Actie were all off; a stored order puts the new sections where
  their old one stood. Taal folds into Puzzels where fewer than three of its tiles show (French without its words,
  Spanish, Czech, Swedish, Turkish), also into a section a parent switched off (Taal is then off with Puzzels; the review of #560). Games that moved out of a section that was off stay hidden (`hiddenGames`, Onderdelen names them with Ook tonen); with the flag off an old section counts as off when all its new sections are, and a game stays hidden while the section it had with the flag on is off (Dit ben ik or Muziek off: no Papegaai, Lachspiegel or Piano in Creatief; `offInLayoutOff`, read at each look; Creatief off and on shows them again). A switch a parent makes while the save cannot be read is applied to the save once it is read as that switch only, never as the session's whole list (`noteSwitches`, `applySwitches`; the review before live, 25 Dec 2026). Off: the sections of before, meta.js
  `group` as it is, a stored choice for a new section does nothing. Live together with `'ouders-volgorde'`; `'sectie-tekenen'`
  stays `'test'` (superseded: players get this layout's Tekenen).
  Smoke parts `secties_v2_off`, `secties_v2`, `secties_v2_review` (part `secties-v2`).
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before (his "ja", reply to the digest of 14 Dec 2026, #368; separate from the closed #385):
  `'site-een-euro'`, the website says plainer "€1 voor alles, geen losse pakketten, geen abonnement, verzamelt niets over
  je kind" (the games index, every game page, a line under the home tiles on the website only); a part of the website,
  written into the pages by `gen-site.mjs` (`npm run stamp`; while `'test'` only into the acceptance copy, `--accept`)
  ([seo](seo.md#game-pages)); off: the texts as before (a kill rewrites the pages with the stamp). The store
  listings are not touched (they go with a store release, on Mark's word).
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before (the default "naast methode ja", mail 1a27545f3edad678, 14 Dec 2026, #418):
  `'site-naast-methode'`, the teachers' pages' paragraph "Naast je rekenmethode" ([seo](seo.md#game-pages)); off: the
  pages as before (a kill rewrites them with the stamp).
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)", once its hourglass #443 was merged; on bazibo.nl with the promote after it), `'test'` before (the default "stoppen ja" to the question in mail 1a27545f3edad678, 14 Dec 2026, #417):
  `'ouders-speeltijd'`, Settings › Voor ouders › Speeltijd (Rustig stoppen), behind the parental gate
  ([shell UI](shell-ui.md#rustig-stoppen)); off: nothing of it is built, a stored play time does nothing. Smoke part
  `speeltijd_flow` (part `speeltijd`). Since 15 Dec 2026 (Mark: "In de vorm van een zandlopertje dat op de voorgrond?")
  the same flag also shows the zandlopertje while a play time is set: a small hourglass in a free corner of every
  screen whose sand runs down slowly, the minutes only for a parent through the gate, switched off on the Speeltijd
  screen; smoke part `speeltijd_glas` (also alone as `zandloper`). `instellingen_tegels` forces it off (it counts the tiles).
  `true` since 26 Dec 2026 (Mark's mails of 26 Dec 2026, 21:22 and 21:24 CET, on the v2 accept mail: "Groeibeloning live.
  Zijn leuke dingen zo" / "Mag dus live."), `'test'` from 26 Dec 2026 (Mark's brief of 26 Dec 2026 and his answers, mails 09:17-09:51 CET: "Ja, werk maar uit met
  preview." / "Ja, voor ouders bedoel ik." / "Gevoelens niet. Groei enkel de leeropgaven. Kuikentje en plantje. Kan ook een
  draakje uit een ei en verschillende plantjes."): `'ouders-groeien'`, Settings › Voor ouders › Plantje of diertje behind
  the parental gate: in the learning games with a set a plant grows (or an egg hatches) one step per finished set,
  shown big above the stars on its end card, grown after 5 sets (Mark's mail of 26 Dec 2026, 18:14: "too small ... above
  the stars after a full exercise"), never smaller, kept on this device; on by default, a parent picks a sunflower, tulip,
  cactus, chick or dragon ([shell UI](shell-ui.md#groeiend-plantje-of-diertje)); off: nothing of it is built, the games
  exactly as before, a stored choice stays and does nothing. Smoke part `groeien`.
  `true` since 23 Dec 2026 as an option, off by default (Mark's mail of 23 Dec 2026, ~22:10, on the voices, Pim the
  default and Nathalie as a choice: "top. dan een post en het optioneel maken"; Nathalie's CC BY credit on the
  Voorlezen screen and the privacy pages, #536); before that `'test'` (a request of Ipse de Bruggen's day care Mark forwarded on 15 Dec 2026, "cliënten
  willen graag zelfstandig de instructie horen", and his "Kunnen we dit maken, en afschermen in het ouder / setting
  portaal?"): `'voorlezen'`, Settings › Voor ouders › Voorlezen behind the parental gate: Uit (the default), Aan, or Aan,
  en meteen voorlezen; a big speaker button on every game's how-to card, in a play screen's header and beside a menu's
  explanation, read by Bazibo's own voice (spoken in advance with Piper, `web/voorlezen/`), else the device's own
  on-device voice ([shell UI](shell-ui.md#voorlezen)); off: nothing of it is built, a stored choice does nothing.
  While it is not `true` the apps leave `web/voorlezen/` out (about 35 MB, `tools/strip-site-only.mjs`); its `true`
  puts it in the next store version. Smoke parts `voorlezen_flow`, `voorlezen_headers`, `voorlezen_own_voice` (part
  `voorlezen`).
  On since 15 Dec 2026 (his mail of 15 Dec 2026, 10:06, to "Bazibo: 5 previews klaar op de acceptatiesite (batch 1)":
  "Super, mag allemaal live, maar de tafels..."; on bazibo.nl with the promote after it), `'test'` before (his mail of 14 Dec 2026: "de mijn spelletjes
  feature"): `'home-mijn-spelletjes'`,
  Mijn spelletjes on the home screen, starred games in a section of their own at the top ([shell UI](shell-ui.md));
  off: nothing of it is built (no bar, section or star; nothing of it in `index.html`), a starred list in a save
  stays as it is. The first version (4 Dec 2026, flag `home-favorieten`) was switched off on 6 Dec (#216) and taken
  out on 7 Dec (#227). Smoke parts `fav_hidden` (forces it off with ?test, as a kill leaves it), `fav_flow`, `fav_grid`
  (part `favorites`). In the apps from the first store version built with it `true`.
  On since 11 Dec 2026 (above), `'test'` before (his mail of 9 Dec 2026, 08:58, and his reply of 13:01: "Ik bedoelde een
  vierde optie bij de spelletjes zelf"): `'gevoelens-ok'`, Gevoelens' oké ("gewoon oké", EN okay, DE ganz
  okay) as a seventh face to pick in Hoe voel jij je vandaag? and Teken een gevoel, and as the fourth face in
  every 3-5 picture story, the face that fits one ordinary-moment story a round (`OK_STORIES`; 6-7 and 8-10
  unchanged) and always accepted in every other story too (Mark's mail of 9 Dec 2026, 18:17: oké is altijd
  goed, een veilige keuze, we dwingen geen gevoel af: never greyed, no "Kijk nog eens", a warm line, the round
  goes on; `okAlways`); on the nice side of 2:1 (smoke parts `gevoelens-ok`: `gevoelens_ok` and `gevoelens_ok_rounds`;
  the other Gevoelens parts force it off with `GEVOELENS_ON`).
  On since his "ja, live" (mail of 10 Dec 2026, 11:28; asked in his mail of 08:44: the tower knocked over, the child picked
  verrast, "wat ook een legitieme reactie is"): `'gevoelens-meer'`, more than one face fits a story (`also` in
  `STORIES`, conservative): another face that fits is accepted with "Ja, dat kan ook!" and the friend shows it;
  the glow, the 2:1 rule and the rounds stay on the face most children name (smoke part `gevoelens-meer`; the other
  Gevoelens parts force it off with `GEVOELENS_ON`).
  On since his "kwartet-tien live" (mail of 10 Dec 2026; built on his chat of that day, "kwartet mag 10 set hebben
  voor alle leeftijden"): `'kwartet-tien'`, Kwartet with ten sets: farm and sea as the 9th and 10th set, a game of 10
  kwartetten in the full version (two players 8 cards each), the 6 and 8 picked from all ten, no age on the set
  choices; free stays 4 sets and up to 3 players; killed, a saved 10 opens as 8 ([Kwartet](../games/kwartet.md);
  smoke part `kwartet-tien`; `kwartet_flow` and `kwartet_layouts` force it off with `KWARTET_EIGHT`). The store
  listings name no set count since #319 (Kwartet named without one), so there is no "6 en 8" to change.
  The parents' pages Plannen and Roadmap carry both Kwartet lines, each a whole `<li>` so a kill hides the new one (`data-release-off` "6 of 8", `data-release` "6, 8 of 10").
  The website's Kwartet pages and `llms-full.txt` (`tools/gen-site.mjs`) say "6, 8 of 10" from the flag too, so a kill rewrites them
  with the stamp; the kill job lets those generated pages change (#329).
  On since his "top. even eventueel de zet ook terug kunnen doen. mag dan door live." (mail of 10 Dec 2026, 18:58, on
  a parent's tip he forwarded that morning, "Goede tip. Kunnen we dat erin verwerken?"): `'eindbord'`, the final board stays in sight in Schaken, Dammen, Tijgers en geitjes and Vier op een
  rij: no end card by a timer, the end line ("Schaakmat! Bekijk hoe het afliep.") and Verder in the side panel, never
  over the board, the card on Verder with "Bekijk het bord" back (`web/js/endboard.js`; smoke part `eindbord`; the
  older parts of the four games force it off with `EINDBORD_OFF`).
  On with it, the same mail: `'schaak-terug'`, Schaken's Zet terugnemen also after the end (against the computer
  the child's move and its answer, together the last move; one win a game; [Schaken](../games/schaak.md); smoke
  part `schaak-terug`, `schaak_flow` forces it off with `SCHAAK_TERUG_OFF`).
  `true` (Mark, 13 Dec 2026: "bouw maar alvast in"; merged only after his "ingevuld" for Play Data safety
  and App Store App Privacy, `store/forms.md`), `'test'` before (his mail of 10 Dec 2026, #174):
  `'app-code-tellen'`, the apps count a code like the website (one POST, the code and a random
  install id; offline it opens anyway and is tried once more later); a `'test'` flag is never on in an
  app, so it ships with the first store version built after it is `true`, 1.19.2 (smoke part `unlock`:
  `web_unlock_app_counted`, `web_unlock_ios_code`, `web_unlock_as_shipped`). The privacy
  pages say both versions: `data-release="app-code-tellen"` for on, `data-release-off` for off.
  On since 11 Dec 2026 (above), `'test'` before (his playtest of 5 Dec 2026): Mijn tuintje's `'tuintje-nacht'` (the night
  garden), `'tuintje-merel'` (a female blackbird half of the time) and `'tuintje-zwemmen'` (the duck
  swims on the pond). Every id in `index.html` is used once (`tests/i18n.test.js`): two games that
  share a prefix (Treintje and Tuintje are both `tj-`) once shared `tj-title`, and Tuintje's English
  title went into Treintje's bar.
  `true` with `'app-code-tellen'` (same word, same PR), `'test'` before (his mail of 10 Dec 2026, #163): `'app-code-ios'`,
  the iOS app takes a code a parent already has, in Settings only (smoke part `unlock`: `web_unlock_ios_code`);
  the website's "where the code works" (`code.whereIos`, the terms, Vragen en klachten, privacy) has its own
  flag `'app-code-ios-site'` (still `'test'`), turned on only once Apple has approved that version, 1.19.2
  (docs/how-to/ios.md).
  `'test'` (Mark's "Ja bouwen", 16 Dec 2026; [one code, all apps](one-code-all-apps.md)): `'app-code-ophalen'`, in the
  apps the code of a store purchase (Settings › Voor ouders, behind the gate; one POST of the purchase token or
  transaction id to `/bazibo/store-claim`), and `'apparaten-vergeten'`, forget devices of a code (Settings › Apparaten van
  je code and the limit message; `/bazibo/devices/forget`; `"app": "bazibo"` in the activation; the wording line on the
  code screens and the website's terms, Vragen en klachten and privacy pages). Off: no button, no call, the activation as
  before, their addresses taken out of the CSP by main.js. Neither turns `true` in an app before the issuer's calls are
  deployed and Play Data safety and App Store App Privacy are updated (`store/forms.md`).
  `'test'` (Mark's chat of 1 Jan 2027: "can we do a popup in bazibo after full version unlock asking to review?"):
  `'review-vraag'`, the review card once per device after a purchase or a new code opened the full version
  (`web/js/review-ask.js`; [the review card](full-version.md#the-review-card)). Off: Verder closes the happy card as
  before. In the apps it follows production like every flag: it reaches a store version only once it is `true`, on
  Mark's word.
  On since 24 Dec 2026 (Mark's mail: 09:27 "Code live", 10:32 "... een tile met My code, dan live"; production through
  promote, record `bz-golive39`), `'test'` before (Mark's chat of 23 Dec 2026: "als mensen hun code opzoeken dan ook
  vermelden dat het bij andere apps te gebruiken is? En daar een page voor maken op westerweel.work?"): `'code-andere-apps'`, "Deze code werkt in meerdere
  apps van ons." (no single app named: Mark's mail of 24 Dec 2026, "Niet 1 app noemen") wherever a code is (the card
  after a code opened everything, Settings › Bazibo-code, the store purchase's code card, the devices card) and a small
  block under Over Bazibo (the website always, the apps once the full version is open); on the website also "Zie welke
  apps" behind the gate to
  https://westerweel.work/code/ (English /en/code/); in the apps the line only, never a link
  ([one code, all apps](one-code-all-apps.md#the-line-about-our-other-apps)). With it the tile **Mijn code** in Voor ouders
  (Mark's mail of 24 Dec 2026, 10:32: "eenmaal unlock, zie je bij full version de code niet ... Ik denk bij For Parent (and
  caretakers) een tile met My code"), behind the gate: the code that opened the full version on this device, to copy, with
  the line (and "Zie welke apps" on the website only); after a store purchase, which has no code, a short card: Aankoop
  herstellen on another device with the same account, or mail hallo@bazibo.nl (plain text)
  ([Mijn code](one-code-all-apps.md#mijn-code)). Sends nothing. Off: none of it.
  On since 11 Dec 2026 (above), `'test'` before (his mail of 10 Dec 2026: "hebben we al gedacht aan 24 inch en 36 inch
  displaying?"): `'groot-scherm'`, classroom displays: on a screen of 1600x880 and up (portrait 1000x1600) the
  whole app is drawn 1.5x, 2x or 3x on a touch screen, as if on 1280x720 (`web/js/groot.js`; `web/css/groot.css`, generated by
  `tools/gen-groot-css.mjs` from every stylesheet: `npm run stamp` runs it, so after any CSS change it comes along;
  a px cap a game sets from JavaScript multiplies by `uiScale()`; px inside an SVG are its own units (`USER_UNITS`); smoke parts `groot`;
  [large screens](large-screens.md)).
  On since 11 Dec 2026 (his mail of 22:29: "ja lage landen live en esopet live"), `'test'` before (his reply of 11 Dec 2026, 13:07, to the research: "ja, lage landen, en deels betaald.
  deels vrij"): `'verhalen-lage-landen'`, Verhalen's second shelf Uit de Lage Landen, six stories of the Netherlands and
  Flanders (two free), the end page on Kaartpuzzel's map of the Netherlands ([Verhalen](../games/verhalen.md#uit-de-lage-landen-the-second-shelf);
  smoke part `verhalen_lage_landen`). On, it is a book of its own on the Boekenplank (a tile drawn as a book, opening its own story list), and its line on Plannen / Roadmap shows (`data-release`). Off: no such book. Smoke parts that count the books force it off where they check one book less (`VERHALEN_ON`, `ESOPET_ON`).
  On since 14 Dec 2026 (his reply to the digest of 14 Dec 2026: "Live zetten"; #342; on bazibo.nl and in the store
  version after 1.19.2), `'test'` before (his mail of 11 Dec 2026, 15:44: "moge de muizen omusubi kororin zingen (tekst zegt
  het) en het heeft een vervolg met een buurman. Die moeten we ook doen. Kiddy version"): `'verhalen-omusubi2'`, De
  rollende rijstbal with the mice's song as a sung line on pages 3, 4 and 7 and its second part, the neighbour, as a
  gentle story of its own right after it ([Verhalen](../games/verhalen.md#de-rollende-rijstbal-the-song-and-part-2); smoke
  part `verhalen_omusubi`). Off (after a kill): the first part without the song, five stories on the shelf. In the apps
  from the first store version built with it `true`, the one after 1.19.2 (1.20.0).
  On since 15 Dec 2026 (his mail of 15 Dec 2026, 10:06, to "Bazibo: 5 previews klaar op de acceptatiesite (batch 1)":
  "Super, mag allemaal live, maar de tafels..."; on bazibo.nl with the promote after it), `'test'` before (his reply to the digest of 14 Dec 2026 on #370: "ja,
  laat maar een preview zien, op boekenplank"): the game `weetjes` (Weetjeskaarten / Dierenweetjes / Animal facts / Tierwissen, on the Boekenplank
  after Verhalen's books): a finite stack of animal fact cards a day, chosen by the date on the device (3 for 3-5, 5 for
  6-7 and 8-10), "Klaar voor vandaag" with a small thing to do and no button for more; 30 cards with texts per age
  band, every fact with its source in `cards.js`; free today's stack, the full version adds this week's cards
  ([Dierenweetjes](../games/weetjes.md); smoke part `weetjes`: `weetjes_hidden` forces the flag off with ?test, as a
  kill leaves it, and checks there is no tile and no way in; the other parts force it on). On, the Boekenplank has one
  tile more, so the Verhalen parts that count the shelf's books force it off (`VERHALEN_ON`, `BOOKS_ON`, `LL_ON`,
  `ESOPET_ON`), and the home's section order counts the Boekenplank while it or Verhalen is on. Its line on Plannen /
  Roadmap shows (`data-release`); the website has its game pages (nl/spellen/dierenweetjes, en/games/animal-facts, with
  their screenshots from `tools/site_shots.py`), so a kill rewrites them with the stamp. In the apps from the first
  store version built with it `true`.
  On since 12 Dec 2026 (his mail of 12:59, after trying the boards per age and the dot-to-dot lines of #359: "Top zo
  goed, mag live"), `'test'` before (his chat of 12 Dec 2026, around 00:00: "bazibo. dots en boxes als spel. zet aub
  klaar"): the game `kamertje` (Kamertje verhuren / Dots and Boxes / Käsekästchen, in Bordspellen after Tijgers en
  geitjes): the pen-and-paper game with boards per age (3-5 3×3 and 5×5, 6-7 6×6, 8-10 8×8 and 10×10 from a tablet),
  together or against the computer at three levels, Blokje, Bol and Punt as the players; free the smallest board of
  each band (3×3, 6×6, 8×8) with Samen spelen, Makkelijk and Gemiddeld (Samen free: #352's default, closed)
  ([Kamertje verhuren](../games/kamertje.md); smoke part `kamertje`: `kamertje_hidden` forces the flag off with ?test,
  as a kill leaves it, and checks there is no tile and no way in; the other parts force it on, so they keep working
  after a kill). No other smoke part needs it off: no game or screen of before changes with it; on, Bordspellen has
  one tile more, and `tools/prod-facts.mjs` counts it in the tiles verify-production expects (every shown game one
  tile). Its line on Plannen / Roadmap shows (`data-release`), and the website has its pages
  (`tools/gen-site.mjs`: the game page nl/en with its screenshots from `tools/site_shots.py`, the games index, the
  teachers' pages, `llms.txt`, the sitemap), so a kill rewrites them with the stamp.
  On since Mark's "Leuk, maar kan het blikje vallen? Dan live." (mail of 15 Dec 2026, evening; the can falls since #450;
  on bazibo.nl with the promote after it), `'test'` before (his reply to the digest of 14 Dec 2026 on #367: "ja, laat maar een preview
  zien"): the game `tafels` (Tafels / Times Tables / Einmaleins, in Leren after Kangoeroe): the tables 1 to 10
  without a clock, the child picks which, four numbers to tap, the dots and a helping sum after a miss, Draai turns
  the dots, the answer glows after a second miss; free the tables of 1, 2, 5 and 10 ([Tafels](../games/tafels.md);
  smoke part `tafels`: `tafels_hidden` checks there is no tile and no way in while it is off, the other parts force
  it on). Off: no tile, Leren as before, its line on Plannen / Roadmap hidden (`data-release`), no website page. On:
  Leren has one tile more (`tools/prod-facts.mjs` counts it), and the website gets its game page from
  `tools/site/learn.mjs` (the line there names only the game's own page as its source; no school-year claim).
  Since 15 Dec 2026 (Mark's mail of 10:06 on the preview: "de tafels... is niet echt een spelletje? kunnen we er wat
  mee?") Tafels also holds **Tafelbord**, a board game with the tables against Bol or together, behind the same flag
  (no flag of its own: it goes live with Tafels; [Tafels](../games/tafels.md#tafelbord-the-board-game); smoke part
  `tafelbord_flow`). Also since 15 Dec 2026 (Mark: "Misschien maken we het leuk om met een waterpistool op blikjes te
  schieten") **Blikjes spuiten**: squirt the can with the answer off the fence, a kind line with the answer after
  another can (read aloud with Voorlezen on), with the chosen tables; same flag, no flag of its own
  ([Tafels](../games/tafels.md#blikjes-spuiten-the-cans); smoke part `tafelblik_flow`).
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before (his "Doe maar", reply to the digest of 14 Dec 2026, #269): `'doku-meer'`, shared by
  Dogudoku and Picturedoku (`SHARED` in `tests/release.test.js`): fresh puzzles of a size for everyone once every free
  puzzle of that size has stars ([Dogudoku](../games/dogudoku.md), [Picturedoku](../games/picturedoku.md); smoke part
  `doku_meer`); off: fresh puzzles stay the full version's.
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before (proposed in the mail of 14 Dec 2026 on the Tafels preview; no answer, so the default
  "tafels-vraag ja"; #424): `'tafels-vraag'`, Tafels' parental gate asks a written-out number to type in digits instead of a
  times sum ([Tafels](../games/tafels.md#a-note-on-the-parental-gate); smoke part `tafels_vraag`); off: the times sum in
  words, as everywhere.
  On since 11 Dec 2026 (his mail of 22:29: "ja lage landen live en esopet live"), `'test'` before (his mail of 11 Dec 2026, 15:44: "Esopet mag een eigen boekje hebben: Esopets
  fabelbundel"): `'verhalen-esopet'`, Verhalen's third shelf, the booklet Esopet: seven fables of the Middle Dutch fable
  book (about 1250) in our own words, two free, each ending on its moral and the old booklet
  ([Verhalen](../games/verhalen.md#esopet-a-booklet-of-its-own); smoke part `verhalen_esopet`). On, it is a book of its own on the Boekenplank, and its line on Plannen / Roadmap shows (`data-release`). Off: no Esopet book. Smoke parts that count the books force it off where they check one book less (`VERHALEN_ON`, `LL_ON`).
  On since 11 Dec 2026 (above; "Boekenplank ook leuk"), `'test'` before (his mail of 10 Dec 2026, 15:16: "Kunnen we een proef doen met onder action stories? ...
  korte verhaaltjes van over de wereld. Slide right voor een page turn of zo"): the game `verhalen` (Verhalen / Stories /
  Geschichten, since Mark's mail of 10 Dec 2026, 18:39 in its own home section Boekenplank / Bookshelf / Bücherregal): five short picture stories from Greece, Ghana, Japan, India and Brazil in our own words, read
  page by page by a swipe or the arrows, the end page with a pin on the world map; two stories free (smoke part `verhalen`:
  `verhalen_hidden` checks nothing shows while it is off, and says "nothing to check" while it is on; [Verhalen](../games/verhalen.md)). No other smoke part needs it
  off: no game or screen of today changes with it; on, the home screen gets the section Boekenplank with its books, since Mark's mail of 11 Dec 2026 a tile per collection drawn as a book, Van over de wereld always and the other two by their flags (off: no section at all; smoke part `verhalen_books` with every book on),
  so `home_targets` expects the sections from the flag (`home_order()`: Boekenplank after Leren while it is on).
  The website now has its pages (`tools/gen-site.mjs`: Verhalen / Stories in the group Boekenplank, with their screenshots), so a kill
  rewrites them with the stamp, as for Kwartet (#329).
  On since 13 Dec 2026 (his mail of 22:28: "Verder mag kerst live"; on bazibo.nl and in store version 1.19.2),
  `'test'` before (Mark's mail of 13 Dec 2026: "Misschien ook een kerstlayer over alles maken? Is dat doable? Dus tijdelijk
  sneeuw etc"): `kerst`, Kerstsfeer, a temporary Christmas layer. Light snow falls over the home screen, Settings, Over Bazibo
  and every game's menu (`snowScreen` in `web/js/kerst.js`), never over a play screen; a garland along the top of the home
  screen, a snow cap on the logo's b and on each section of tiles, and still snow on Mijn tuintje's hills, fence and lawn
  (`sceneSvg(night, snow)`). Only in its window of dates, `KERST_WINDOW` in `web/js/kerst.js` (13 December to 6 January, both
  included, the device's own calendar; the two dates are the only thing to change for next year). Parents switch it off in
  Settings › Kerstsfeer Aan / Uit (`settings.kerst` in the save, this device only, never transferred). The flakes are CSS
  animations of `transform` only (nothing asks for animation frames, so `home_calm` holds), paused while the page is hidden,
  fewer on a device with 2 GB or less (`flakeCount`), none with reduced motion (the static touches stay). Mark's wishes of
  13 Dec 2026 20:22 ("Sneeuw mag iets duidelijker en kan het blijven liggen zolang het scherm open is? Slinger mogen iets
  lager aan de zijkanten. En een kerstboom op de achtergrond."): bigger flakes with a blue-grey rim; snow that settles while
  the home screen is open (`#kerst-floor`, a bank along the bottom edge growing to 18 px in three minutes; a CSS transform
  on the compositor; the home screen is clipped above the bank and the safe area, never made shorter (it must stay the WebView's page scroller), it starts again when the home screen comes back,
  still at 18 px with reduced motion; the sections' snow stays still: growing it cost the main thread on a Moto G4); the
  garland lower toward the sides with a tail and bow down each, drawn around the settings button (`garlandSvg`; under the
  button the tail starts below it); a faint Christmas tree behind the home screen (`#kerst-tree`: beside the tiles on a wide
  screen, at the foot of the page on a phone, none under 340 px). Every element is
  aria-hidden with `pointer-events: none`, under every card. Off (the flag false or 'test' for players, outside the window,
  or switched off): `web/js/kerst-layer.js` is never loaded and the page is exactly as before. A flag of the whole app (`APP`
  in `tests/release.test.js`); smoke parts `kerst` (`kerst_off`, `kerst_on`, `kerst_reduced`), the other parts start with it
  off (`DEFAULTS_OFF`). In the apps from store version 1.19.2, the first built with it `true`. It returns by itself
  on 13 December next year while the flag stays `true`: decide in January whether to set it `false`.
  `true` since 28 Dec 2026 (Mark's mail of 28 Dec 2026, 13:14 CET, replying to "De rustigere sneeuw werkt nu op de website,
  Android en iOS. Het staat achter een schakelaar; live op jouw woord.": "Ok live."; `LIVE_28_DEC_RUSTIG` in
  `tests/release.test.js`), `'test'` from 28 Dec 2026 (Play vitals, Mark's mail of 27 Dec 2026: "Houden we dit bij? Ik zag problemen in dashboard
  voor bazibo?"; and his mail of 28 Dec 2026, 09:45: "Sneeuw is leuk, thema zeker zo nu en dan, maar dit moeten we altijd
  in het achterhoofd hebben. Op elk platform."): `'kerst-rustig'`, Rustige sneeuw. On every platform (website, Android,
  iOS), after a minute without a touch, a key or a scroll the falling snow fades and leaves the page (`html.kerst-rest`)
  and the settled snow stands still; the next touch, or a new screen, brings both back (`restAfterIdle` in
  `web/js/kerst.js`). Why: the snow makes the WebView draw every frame while a menu is open, and Adreno GPU driver
  crashes and ANRs in that drawing rose about fourfold from 1.19.2, the first store version with Kerstsfeer
  ([Android vitals](android-vitals.md)). Off: the snow falls as long as the screen is open, as before. A flag of the
  whole app (`APP`); its red mark is Settings' Kerstsfeer row; smoke part `kerst_rest` (a short rest through `?test`'s
  `window.__baziboKerstRestMs`). On bazibo.nl since 28 Dec 2026; in the apps from the first store version built with it
  `true` (the next one after 1.22.0).
  On since 14 Dec 2026 (his mail of 12:04: "top, mag live . kunst live"; #405; on bazibo.nl and in the store version
  after 1.19.2), `'test'` before (Mark's mail of 11 Dec 2026: "Iets meer refined images … visje met zwevende staart …
  alles langs mij laten passeren"): `'kunst-polish'`, the art of every game but Verhalen looked at picture by picture
  and its real defects redrawn in our own style: tails, legs and feet that floated (the fish, the hen), details outside
  their thing, parts cut off by a picture's edge, Legpuzzel's scenes without the strips of ground their pictures brought
  along, and in the dark look Mijn tuintje's cards and Keukentje's dish name ([art audit](../design/art-audit.md)). Each
  picture checks `isOn('kunst-polish')` when it is drawn; the two CSS fixes hang on `html[data-kunst]`, which `main.js`
  sets while the flag is on. A shared flag (`SHARED` in `tests/release.test.js`, with the games it touches). Off: every
  picture byte for byte as before (a kill sets it `false`). The home tiles (generated) are not part of it. In the apps
  from the first store version built with it `true`, the one after 1.19.2 (1.20.0).
  On since 15 Dec 2026 (his mail of 15 Dec 2026, 10:06, to "Bazibo: 5 previews klaar op de acceptatiesite (batch 1)":
  "Super, mag allemaal live, maar de tafels..."; on bazibo.nl with the promote after it), `'test'` from 14 Dec 2026 before (Mark's mail of 12 Dec 2026: "Een
  speleltjes in Bazibo met een lachspeigel. Dus gebruik van camrea, geen foto's opslaan nog."; his answer to #371: "ja,
  laat maar een preview zien"): the game `lachspiegel`
  (Lachspiegel / Funny Mirror / Lachspiegel, in Creatief after Papegaai): the front camera bent by funny effects, three free
  (Pudding, Ballonhoofd, Golven), four in the full version; the camera only after the parental gate, nothing kept or sent
  ([Lachspiegel](../games/lachspiegel.md); smoke part `lachspiegel`: `lsp_hidden` checks no tile and no way in while it
  is off, the other parts force it on). **Website only**: `meta.js` `webOnly`, so in the apps it has no tile whatever the
  flag says, until a store release brings the new iOS camera text ([website only](../games/lachspiegel.md#website-only)).
  On, Creatief has one tile more on the website; `lsp_hidden` forces it off with ?test, as a kill leaves it, and the
  large-screen parts check its menu only (its first choice asks the parent before the camera). The privacy pages and
  the schools' privacy summary name its camera use while it is on. Its line on Plannen / Roadmap shows
  (`data-release`), and the website has its game pages (nl/spellen/lachspiegel, en/games/funny-mirror, the screenshot its
  menu), so a kill rewrites them with the stamp.
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before from 14 Dec 2026 (#366; the speel123 lesson of the research of 12 Dec 2026, Mark's answer to the digest of
  14 Dec 2026: "propose en dan test-preview"): `'tafelstand'`, Tafelstand / Table mode, for two children facing each
  other across one tablet on a table. In Paartjes, Vier op een rij, Kamertje verhuren and Dammen, in a game of two
  children together (never against the computer, never Samen op twee telefoons), the header has a button Tafelstand
  (`aria-pressed`, 48 px, remembered per game as `games.<id>.tafel`, a boolean the transfer already knows); pressed,
  the turn panel (who is at the turn, the status line) turns 180 degrees while player 2, the child across, is at the
  turn, and back for player 1; at the end it faces player 1, as before. The board never turns. `web/js/tafelstand.js`,
  in style.css `.tafel-om` (no animation with reduced motion), the pressed look of `.tafel-btn` and the header's
  `tafel-hud` (the title may wrap; an undo that is off gives up its place) and `tafel-hud3` (three buttons: 48 px on phones). A shared flag (`SHARED` in
  `tests/release.test.js`); `tests/tafelstand.test.js`; smoke part `tafelstand`; `dammen_flow` forces it off (it checks the
  together game's undo in its place). Off: no button, the panels as before.
  Kleurenkermis has turned corners of its own and is not part of it.
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before from 14 Dec 2026 (#310; Mark's reply to the digest of 14 Dec 2026: "Ja, stuur maar previews. Ook zie ik soms
  dat er teveel ruimte aan weerszijden zit."): `'groot-breed'`, classroom displays without the paper on both sides: with
  `'groot-scherm'` on a screen of the large tier, the home tiles grow until the sections fill the width, and in landscape the
  app is drawn larger (`--bz-ui` 1.75 / 2.33 / 3.5) with menus 820 instead of 560 px wide
  ([large screens](large-screens.md#wider-no-paper-on-both-sides-groot-breed)). A flag of the whole app (`APP` in
  `tests/release.test.js`). Off: the tier exactly as before; phones and tablets never get it either way. Smoke parts
  `groot-breed`.
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before from 14 Dec 2026 (#278; Mark's "Als het kan, graag", reply to the digest of 14 Dec 2026): `'bubbels-stijl'`,
  Bubbels in the house style: flat bubbles with one soft inner edge, an outline and their symbols (`FLAT_COLORS`,
  `drawFlatBubble` in `web/js/bubble-art.js`) on cream paper with three cut-paper scraps, the shooter, aim and dots in
  ink (the dark look: its own paper and light ink, `FLAT_DARK` in `game.js`), the warning still red; the same game,
  levels, sounds and saves ([Bubbels](../games/bubbels.md#house-style-bubbels-stijl)). The board reads the flag and the
  theme as it is drawn. Off: `GLOSS`, every colour and drawing as before (a kill sets it `false`); Slangetje and the
  home screen keep the glossy bubbles either way, and the home tile is not part of it. Smoke part `bubbels-stijl`
  (on and off, light and dark, 390x844 and 320x568); the other Bubbels parts run with it as `release.js` ships it.
  On since 15 Dec 2026 (his "alles mag live", mail of 15 Dec 2026, 15:47, to "Bazibo: 13 previews klaar op de acceptatiesite (batch 2)"; on bazibo.nl with the promote after it), `'test'` before from 14 Dec 2026 (#366; the speel123 lesson of the research of 12 Dec 2026, Mark's answer to the digest of
  14 Dec 2026: "propose en dan test-preview"): `'peuterregel'`, the toddler rule: in a 3-5 question at most one
  choice does not fit (`web/js/peuter.js`, pure; the trim draws from a stream of its own, so with the flag off every
  round is exactly as before). Kralenketting 3-5: two beads, the right one and another (one not on the string whenever there is one);
  Keukentje 3-5 "Wat hoort erbij?": the dish's own things and one more, from another dish. The rest of the lesson was
  already true everywhere (never "wrong", no cross, the answer glows after a try or two). Left out: Kleurenkermis
  (already Ja/Nee), Gevoelens (its four faces, oké always right), Letters (harder by what must be told apart, never
  by the number of tiles), and the games where the child drags to a place. A shared flag (`SHARED` in
  `tests/release.test.js`); `tests/peuter.test.js` (200 seeds per tier, every trimmed question finishable); smoke part
  `peuterregel`. Off: every round as before. Since it is `true`, `keuken_flow` forces it off (it counts the classic 3-5 fill). In the apps from the
  first store version built with these thirteen `true`.
  On since 17 Dec 2026 (Mark's "go live" in his answer to the digest of 17 Dec 2026; on bazibo.nl with the promote after
  it), `'test'` from 15 Dec 2026 (Mark's mail of 15 Dec 2026: "Randomizer op kralenketting?"): `'kralen-willekeurig'`,
  Kralenketting's Willekeurig per age: a card at the end of every age's rounds, each press a new round of new strings
  for that age, the toddler rule included; 3-5 free like its rounds, 6-7 and 8-10 the full version's
  ([Kralenketting](../games/kralen.md#willekeurig-per-age-kralen-willekeurig)). Off: the one Willekeurig card for the
  last age, full version only, as before. Smoke part `kralen_willekeurig` (forces it on, and off once).
  `true` since 21 Dec 2026 (Mark's "live, met kanttekening zie connect the dots", mail of 21 Dec 2026, after the accept feedback of #500; on bazibo.nl with the promote after it), `'test'` from 15 Dec 2026 (his mail of 15 Dec 2026: "nog gewerkt aan ... Bazibo Code!", and
  the defaults of the analysis of 14 Dec 2026 he did not answer: in Bazibo, Egeltje, Volgorde free): the game `codeer`
  (Code, in Leren right after Egeltje; in Puzzels after Treintje until Mark's mail of 16 Dec 2026: "Het is voor mij learning of actie, niet echt een puzzel"): Egeltje walks the arrow cards a child lays, step by step; Herhaal and the
  jump card (als-dan) in the later sets; four sets of twelve puzzles, Volgorde (3-5) free ([Code](../games/codeer.md);
  smoke part `codeer`: `codeer_hidden` checks there is no tile and no way in while it is off, the other parts force it
  on). Off: no tile, Leren as before, its line on Plannen / Roadmap hidden (`data-release`), no website page. On:
  Leren has one tile more (`tools/prod-facts.mjs` counts it), and the website gets its game page from
  `tools/site/learn.mjs` (the line there names only the game's own page as its source; no school-year claim). The id
  is `codeer`, not `code`: the shell's `code.*` strings and screens are the unlock code's.
  `true` since 21 Dec 2026 (Mark's "live, met kanttekening zie connect the dots", mail of 21 Dec 2026, after the accept feedback of #500; on bazibo.nl with the promote after it), `'test'` from 17 Dec 2026 (his mails of 17 Dec 2026, 22:07 and 22:22: an easy merge-tiles
  game for kids, each new game behind its own flag, accept only): the game `groei` (Groeitegels / Grow Tiles, in
  Puzzels right after Mollentuin): slide the board, two the same grow into one; 3-5 free (3 by 3, dots up to a flower
  of 8, never stuck), 6-7 and 8-10 on 4 by 4 with numbers up to 64 and 256, Stap terug always
  ([Groeitegels](../games/groei.md); smoke part `groei`: `groei_hidden` checks there is no tile and no way in while it
  is off, `groei_flow` and `groei_more` force it on). Off: no tile, Puzzels as before, its line on Plannen / Roadmap
  hidden (`data-release`), no website page. On: Puzzels has one tile more (`tools/prod-facts.mjs` counts it), and the
  website gets its game page from `tools/site/learn.mjs` (the line names only the game's own page as its source).
  `true` since 21 Dec 2026 (Mark's "live, met kanttekening zie connect the dots", mail of 21 Dec 2026, after the accept feedback of #500; on bazibo.nl with the promote after it), `'test'` from 17 Dec 2026 (his mails of 17 Dec 2026, 22:07 and 22:22: four new games, each
  behind its own flag): the game `puntjes` (Verbind de puntjes / Connect the Dots, in Leren right after Code): numbered
  dots, later letters A-Z and counting on in jumps, that make our own drawings, then coloured in with Kleurplaten's
  colour-in; five sets of six pictures, 1 tot 10 (3-5) free ([Verbind de puntjes](../games/puntjes.md); smoke part
  `puntjes`: `puntjes_hidden` checks there is no tile and no way in while it is off, the other parts force it on). Off:
  no tile, Leren as before, its line on Plannen / Roadmap hidden (`data-release`), no website page. On: Leren has one
  tile more (`tools/prod-facts.mjs` counts it), and the website gets its game page from `tools/site/learn.mjs` (the
  line there names only the game's own page as its source; no school-year claim).
  `true` since 21 Dec 2026 (Mark's mail of 21 Dec 2026, 21:20: "Connect the dots is bij een oplossing blokkerig. Dat mag
  smooth, met de dots in lichtgrijs.", his kanttekening on the game's live): `'puntjes-glad'`, Verbind de puntjes once a
  drawing is closed. The round pictures (heart, ice cream, mushroom, cat, butterfly, fish; `ROUND` in `pictures.js`) have
  their dots on a smooth line through the outline's corners and their round parts drawn along that same line (`SMOOTH`,
  `pageOf(shape, { smooth: true })`, also on the colouring screen, the win card and the drawing kept in Tekenen); once
  closed, the joined line fades under the drawing and the dots stay, light grey ([Verbind de
  puntjes](../games/puntjes.md#rules-and-internals)). Off: every board, page and drawing exactly as before (the dots
  fade). A plain `true`, not `'test'`: a fix Mark asked for on a live game, killable with promote `kill=puntjes-glad`.
  `'test'` since 26 Dec 2026 (Mark's mail of 26 Dec 2026, 11:05, on accept: "Elastiekjes beter maar niet helemaal.
  Misschien waar hij vastloopt ook los kunnen maken? Maar zeker ruimte voor verbetering in standaardfunctionaliteit."):
  `'elastiek-losmaken'`, Elastiekjesbord round 2: a tap on a bend of the band lets it go there, a finger pulls a pin to
  another pin (off the board it lets go), a closed shape that did not fit lets go of a corner by a tap, the help points
  at a pin to let go of, a tip once; and a steadier stretch: the shape guides a shaky finger in a round, a pin beside
  one across and two down can be one only passed, the reach per age, a stretch carried on after a lift, a ring where
  the band lands, stretching on from the first pin, a tapped side reeling in ([Elastiekjesbord](../games/elastiek.md);
  smoke part `elastiek_losmaken` forces it on; the other `elastiek` parts run with it off, as before). Off: the board
  plays exactly as before (`HOOK`, `PASS_GAP_BEFORE`, no letting go, the help as before). Marked on acceptance on the
  board.
  `true` since 23 Dec 2026 (Mark's mail of 23 Dec 2026, 13:47, his answer to the digest ("Bazibo live: glijhockey live; willekeurig live (voor de vijf overige spellen); android ja"): "bazibo alles live."; on bazibo.nl with the promote after it), `'test'` from 22 Dec 2026
  (the designs of 22 Dec 2026, part 2, built on his "Aanraaktest
  is geslaagd", mail of 22 Dec 2026): the game `glijhockey` (Glijhockey / Glide Hockey, in Actie right after
  Blokkenregen): air hockey for two on one screen (a finger per half) or against gentle Bol, Rustig by default and Wat
  sneller opt-in in the full version, to 3, 5 or 7 ([Glijhockey](../games/glijhockey.md); smoke part `glijhockey`:
  `glijhockey_hidden` checks there is no tile and no way in while it is off, `glijhockey_flow` and `glijhockey_layouts`
  force it on). Off: no tile, Actie as before, its line on Plannen / Roadmap hidden (`data-release`), no website page.
  `true` since 24 Dec 2026 (Mark's mail of 24 Dec 2026, 23:54 CET: "hockey live"; `'test'` from earlier that day, on his
  chat of 24 Dec 2026: "hockey op bazibo moet ook een snellere versie hebben. nu on de
  leeftijd 6-8+ is het te langzaam. misschien mogelijkheid iets kleinere pucks?"): `'glijhockey-snel'`, Glijhockey's speeds
  by age: three speed cards, each with its age (Rustig 3-5 exactly as before, Wat sneller 6-7 quicker with a slightly
  smaller puck, Snel 8-10 a small, fast puck and a quicker Bol; [Glijhockey](../games/glijhockey.md#speeds-by-age); smoke
  part `glijhockey_snel`). Free stays Rustig. Off: the two speeds of before, exactly as they were.
  `true` since 25 Dec 2026 (Mark's "Ok. Mag allemaal live dan.", mail of 25 Dec 2026, 11:26 CET, on the US explained per
  item; on bazibo.nl with bz-golive43 and in the apps from 1.22.0), `'test'` since 24 Dec 2026 (Mark's mail of 24 Dec
  2026, 19:28, on the US analysis: "aanpassen voor de amerikaanse markt?", the default "apart"): `'en-us'`, American English on a device whose first language is en-US: US
  spelling and words (math, color, Sort the Trash, pants), Klok kijken's a.m. and p.m. wherever the 24-hour clock is, and
  Winkeltje in dollars when nothing was chosen ([American English](en-us.md)). en-GB, plain "en" and every other English
  keep British English. Off: British English everywhere, exactly as before.
  `'test'` since 24 Dec 2026 (Mark's mail of 24 Dec 2026, 19:28, on the US analysis: "3. Ok, dan dat aanpassen?"):
  `'site-privacy-us'`, the English privacy page's section For parents in the United States (COPPA, 16 CFR 312.4(d)): who we
  are, what leaves the device and what for, how we keep it from contacting or profiling anyone, the 24-month retention of
  device rows and what a parent can do. Before `true`: Mark fills in the postal address and phone number (placeholders
  now; it stayed `'test'` when the other US flags went live on 25 Dec 2026 for that reason). The retention of
  internetnl-cli #36/#37 is deployed (homelab #171, image sha-6261c69, 25 Dec 2026). Off: no such section.
  `true` since 25 Dec 2026 (Mark's "Ok. Mag allemaal live dan.", mail of 25 Dec 2026, 11:26 CET; in the apps from 1.22.0),
  `'test'` since 25 Dec 2026 (Mark's mail of 25 Dec 2026, 11:30, on the Kids category: "Ja, mag toestemming."; the gate
  first was the default for Apple's Kids category, guideline 1.3): `'app-vraag-ouder'`, the store apps only: a child who
  taps a lock (the end of a free part, a locked level or part) sees no price and no buy or restore button, only "Vraag een
  ouder om mee te kijken." with OK and under it the small button Voor ouders (the website's way); that button asks the
  parental gate, and only then comes the offer with the store's price, whose buttons do not ask a second time. Settings'
  Volledige versie asks the gate first. In the apps the gate always asks the written-out number of four digits
  (`makeNumberQuestion`, Tafels' question since `'tafels-vraag'`), never the times sum an eight-year-old can work out. The
  website is unchanged (its card, the sum). Smoke part `app_vraag_ouder`; every other part has it off (`DEFAULTS_OFF`).
  Off: the offer with its price and buttons at once, the gate before buying, the sum.
  `true` since 25 Dec 2026 (the same mail; in the apps from 1.22.0), `'test'` since 25 Dec 2026 (#540; Mark's mail of
  25 Dec 2026, 11:26: "Link. Zeker. Zit toch achter ouderslot."):
  `'app-code-link'`, the store apps open westerweel.work/code/ (`/en/code/` in every other language) where a code is, as
  the website does: "Zie welke apps" in Settings' code block, under Over Bazibo once the full version is open, and on the
  code's cards (Mijn code, Gelukt! after a code), each behind the parental gate, then the system browser. Still never on
  the paywall or the empty code card (store-compliance.md rule 6). Smoke part `mijn_code` (step 5). Off: in the apps the
  line only, no link and no address.
  Both act only in the store apps, which carry `web/` inside the package: promote's `kill=` changes the website, where
  they do nothing, never a shipped app. Switching one off for players means the flag `false` on `main` and a new store
  build. With `'app-vraag-ouder'` the apps' Over Bazibo also leaves out "De volledige versie kost eenmalig €1."
  (`about.money`, not behind the gate).
  `true` since 23 Dec 2026 (Mark's mail of 23 Dec 2026, ~22:10, on "Zoek de verschillen staat nu op accept": "live"; built
  on his mail of 23 Dec 2026: "zoek de verschillen bouwen", with the defaults of #529): the game `verschillen` (Zoek de verschillen / Spot the Difference, in Puzzels
  right after Schuifpuzzel): two of Verhalen's pictures with 3, 5 or 7 differences by age, free with the free stories'
  pictures at every age ([Zoek de verschillen](../games/verschillen.md); smoke part `verschillen`: `verschillen_hidden`
  checks there is no tile and no way in while it is off, the other parts force it on). Off: no tile, Puzzels as before,
  its line on Plannen / Roadmap hidden (`data-release`), no website page.
  `true` since 26 Dec 2026 (Mark's mail of 26 Dec 2026, 01:09 CET, on the Flipperkast on acceptance: "Ja, dit is echt heel
  leuk. ... Mag zeker live, met de rest."), `'test'` from 24 Dec 2026 (Mark's chat of 24 Dec 2026: "en een flipperkast als
  actiespelletje in bazibo"): the game `flipperkast` (Flipperkast / Pinball, in Actie right after Glijhockey): an upright
  table of our own per age, the goal to make every star shine and then shoot the ball into the glowing hole; the garden
  (3-5: big flippers, a slow ball, the ball saver always on, closed outlanes) free, the sea (6-7) and space (8-10: a
  quicker ball, open outlanes with kickbacks, three lanes) with the full version ([Flipperkast](../games/flipperkast.md); smoke part `flipperkast`: `flipperkast_hidden` checks there is
  no tile and no way in while it is off, `flipperkast_flow` and `flipperkast_layouts` force it on). Off: no tile, Actie
  as before, its line on Plannen / Roadmap hidden (`data-release`), no website page.
  `true` since 26 Dec 2026 (Mark's mail of 25 Dec 2026, 23:37 CET, on v4: "Sprinkle fles een optie maken, maar niet zo,
  want wist een bestaande tekening. ... Dat verwerken als het kan en mag live."; v5, #588: the bottle never wipes, a real
  spade, moulded sand shapes, friends that laugh), `'test'` from 23 Dec 2026 (the designs of 22 Dec 2026, part 3, with the defaults of
  #513: one tile inside Creatief, built in the plan's order, the lit and grainy sand): the game `rusttafel` (Rusttafel /
  Calm Table, in Creatief right after Speelplek): calm play where every touch answers, the Zandtafel (Strooien: falling
  sand with eight colours, the toverlepel, the bottles; Graven en bouwen: a tray from above with furrows, sand shapes
  (a tower, a sand pie, a shell, a starfish; a castle until v4) and water), the Vijver, Lichtjes and Kleurenwind; free: Strooien with four colours and the Vijver ([Rusttafel](../games/rusttafel.md);
  smoke part `rusttafel`: `rusttafel_hidden` checks there is no tile and no way in while it is off, the other parts
  force it on). Off: no tile, Creatief as before, its line on Plannen / Roadmap hidden (`data-release`), no website page.
  `true` since 22 Dec 2026 (Mark's mail of 22 Dec 2026, 19:53, on "Zo zit dat": "Ja, mooi! en de boekenplank mag gratis."; on
  bazibo.nl with the promote after it), `'test'` from earlier that day (the designs of 22 Dec 2026, #512, and the defaults of #513:
  its own tile on the Boekenplank, yeast "piepkleine schimmeltjes"): the game `uitleg` (Zo zit dat / That's How, on the
  Boekenplank after Dierenweetjes): three sets of explainer cards (Een huis bouwen, Je lijf, Van graan tot brood) at three
  ages, every fact with two or more sources and agy's fact review; the first set of each theme free ([Zo zit
  dat](../games/uitleg.md); smoke part `uitleg`: `uitleg_hidden` checks there is no tile and no way in while it is off,
  `uitleg_flow` and `uitleg_layouts` force it on). Off: no tile, the Boekenplank as before, its line on Plannen / Roadmap
  hidden (`data-release`), no website page. On: the Boekenplank has one tile more, so the Verhalen parts that count the
  shelf's books force it off, as they do Dierenweetjes.
  `true` since 22 Dec 2026, the same mail ("... en de boekenplank mag gratis."), its own flag so it can be killed alone:
  `'boekenplank-gratis'`, the whole Boekenplank free. Every game in the section Boekenplank opens all of itself without
  the full version: Verhalen's three books (De wereld, Uit de Lage Landen, Esopet: all 19 stories), Dierenweetjes'
  Kaarten van deze week, and Zo zit dat's three sets (Van graan tot brood too). Each game's `meta.js` `isLocked(item,
  owned, on = isOn)` answers false while `on('boekenplank-gratis') === true`, so its menu has no lock, no fold and no offer
  (and Alleen gratis spellen hides nothing there). Settings' full-version status and the offer opened from Settings add
  "Alles op de Boekenplank is al gratis." (`offer.booksFree`, every language; agy proofread the non-Dutch ones); the
  Plannen / Roadmap lines of the five carry both free sentences in spans (`data-release-off` / `data-release`), and the
  website (`tools/gen-site.mjs`) says it on the Boekenplank's game pages (`freeBooks`), the games index, the language
  pages' price line (`booksFree`) and `llms.txt`. Shared by `verhalen`, `weetjes` and `uitleg` (`SHARED` in
  `tests/release.test.js`). Smoke: every other part forces it off (`DEFAULTS_OFF`), so they keep checking the free parts
  of before; `boekenplank_gratis` turns it on and opens the last story of every book, the week and Van graan tot brood
  without the full version. Off (a kill): the free parts of before (two stories a book, today's cards, the first set of
  each theme) and the texts of before.
  `true` since 22 Dec 2026 (Mark's mail of 22 Dec 2026, 13:16, on "Bazibo op accept: Willekeurig per leeftijd + Zandtest": "Woordpuzzels idd leuk! Live . Schuifpuzzels live"; on bazibo.nl with the promote after it), `'test'` from 17 Dec 2026 (his mail of 17 Dec 2026, 22:07): the game `schuif`
  (Schuifpuzzel / Sliding Puzzle, in Puzzels right after Legpuzzel): our own pictures (Legpuzzel's scenes) in 3 by 3 or
  4 by 4 to slide back whole, every shuffle solvable, the eye shows the whole picture, the light bulb rings the next
  square of a sure way home; 3-5 free ([Schuifpuzzel](../games/schuif.md); smoke part `schuif`: `schuif_hidden` checks
  there is no tile and no way in while it is off, `schuif_flow` and `schuif_layouts` force it on). Off: no tile,
  Puzzels as before, its line on Plannen / Roadmap hidden (`data-release`), no website page. On: Puzzels has one tile
  more (`tools/prod-facts.mjs` counts it), and the website gets its game page from `tools/site/learn.mjs` (the line
  there names only the game's own page as its source; no school-year claim).
  `true` since 16 Dec 2026 (Mark's "ja, zet live", with the drawings redrawn in #461), `'test'` from 15 Dec 2026 (Mark's mail of 15 Dec 2026: "nog gewerkt aan bazibo draw!", on the
  proposal of 14 Dec 2026 for Bazibo Draw with its defaults: first as a game inside Bazibo behind `'test'`, 20 drawings, 6
  free): `'tekenles'`, the game Leren tekenen / Learn to draw in Creatief: twenty drawings step by step, an example
  line that draws itself, then a dotted line to draw over (or freely, or with a grid), kind words and never "wrong",
  then colouring in with Tekenen's paint bucket and brush and keeping the drawing in Tekenen's album
  ([Leren tekenen](../games/tekenles.md)). Off: no tile, its Plannen / Roadmap line hidden. Smoke parts
  `tekenles_hidden`, `tekenles_flow` and `tekenles_layouts` (part `tekenles`, the flag forced on).
  `true` since 16 Dec 2026 (Mark's "Zeker goed voor nu … Mag live.", mail of 16 Dec 2026, 18:01), `'test'` from 16 Dec 2026 (#369, lesson 4 of the competitor analysis of 12 Dec 2026; his
  "ja, laat maar een preview zien", 14 Dec 2026, and "Hoe staat het met het idee van een vrije speelplek?", 16 Dec 2026):
  `'speelplek'`, the game Speelplek / Play Spot in Creatief: a calm open place without a goal where Blokje, Bol and Punt
  and the things are dragged or tapped into place, put on a plate, in a pot, in the fridge or on a friend's head, what
  opens is opened and lamps are turned on, by day or by night, everything kept on the device per place; the house free,
  the garden and the street in the full version ([Speelplek](../games/speelplek.md)). Off: no tile, Creatief as before,
  its Plannen / Roadmap line hidden (`data-release`), no website page. Smoke part `speelplek`: `speelplek_hidden`
  checks there is no tile and no way in while it is off, the other parts force it on.
  `true` since 17 Dec 2026 (Mark's "Fix die drie en mag live.", mail of 17 Dec 2026, 07:55, once the dog's lead, the
  banana and the slippers were redrawn), `'test'` from 16 Dec 2026 (his mail of that day: "Wel speelde ik net Telling
  Time. Die images zijn wat simplistisch. Kun je samen met agy kijken?"): `'klok-kunst'`, Klok kijken's pictures redrawn
  (`web/games/klok/klok-kunst.js`, which `art.js` draws instead of its own while the flag is on): a fuller alarm clock
  (bells on stems, feet, dots and pills for the minutes, 12, 3, 6 and 9 a little bigger), hands that differ in shape as
  well as colour (a short wide orange leaf, a long slim blue arrow), answer clocks without bells and with bigger
  numbers, seven daily-rhythm scenes on a disc coloured by the time of day (no words), and the menu pictures, the
  digital clock (no unlit segments), the alarm clock and the strip of the day in the same outlines; and (Mark's mail of
  17 Dec 2026: "Dagritme is 10 tekeningen waarvan 4 hetzelfde? Wtf? En dat 3 rondes?") Dagritme in three parts: fifteen
  activities at whole hours, round 1 the morning, 2 the afternoon, 3 the evening, five each and none twice, a random
  round seven of the whole day ([Klok kijken](../games/klok.md#pictures-klok-kunst)). Off: every picture exactly as
  before, and Dagritme's seven activities in rounds of ten; the home tile is the redrawn alarm clock either way since
  the flag went live (`tools/gen-tile-art.mjs` draws it with the flag on, so a kill never makes `web/js/tile-art.js`
  stale). `tests/klok-kunst.test.js`; smoke
  part `klok-kunst` (`klok_kunst`, the flag forced on).
  `'test'` since 17 Dec 2026 (the default announced to Mark in the digest of 17 Dec 2026: "build as preview"):
  `'picturedoku-4plus'`, Picturedoku from 4: the game for 4-10 (`FLAG_AGES` in `web/js/ages.js`; a parent's 3-5 still
  shows it), the 4×4 heading "vanaf 4 jaar", and three very easy 4×4 starters (2 to 4 empty squares, free; ids 61-63,
  `starter` in `puzzles.json`, from `npm run puzzles`) first in the 4×4 list, so 13 of 63 free; the 60 puzzles keep their
  ids and stars ([Picturedoku](../games/picturedoku.md#from-4-picturedoku-4plus)). Off: everything as before (3-10, the
  starters never shown, 10 of 60 free). Tests `tests/picturedoku-4plus.test.js`; smoke part `picturedoku-4plus` (on and
  off); the other Picturedoku parts run with it off (`DEFAULTS_OFF` in `tests/smoke.py`).
  `'test'` since 22 Dec 2026 (the design round of 22 Dec 2026, [puzzles for the youngest](../plans/designs-2026-12.md#4-puzzles-for-the-youngest),
  step 1 of its order; Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook voor de jongste, nu zijn ze alleen 8+"):
  Willekeurig per age, Kralenketting's row (`'kralen-willekeurig'`) in seven more games, one flag each. A Willekeurig card
  at the end of every age's rounds, named by its age ("Willekeurig · 4-5"), as open as that age's rounds (the youngest's
  free), each press a new puzzle of that age: `'woordzoeker-willekeurig'` (4-5 across and down, three picture words),
  `'zweeds-willekeurig'` (4-5 two words of three letters; 6-7's random stays the full version's, its two free puzzles
  are menu puzzles), `'verstop-willekeurig'` (3-4 one animal; without the full version in the free garden only),
  `'doolhof-willekeurig'` (Egeltje, per kind of round), `'picturedoku-willekeurig'` (each size's card at the end of its
  puzzles; the 4×4's a very easy 4×4, 13 to 11 pictures given, `generate.js` `'s4e'`, free like the free 4×4s),
  `'legpuzzel-willekeurig'` (a row under the sizes: a random picture in a random size of the age, 3-5 9 or 16 pieces in
  the free pictures, 6-7 30 or 48, 8-10 48 or 60) and `'schenken-willekeurig'` (Limonade: the kinds of one of the age's
  menu levels, the glasses from a new seed, 3-5 never longer than its first nine levels, `rules.js` `randomLevel`). Off:
  each game exactly as before (the one card for the last age, full version only; Legpuzzel and Limonade no card).
  Tests `tests/willekeurig.test.js` (every generator per age over many seeds), `tests/schenken.solvable.test.js` and
  `tests/picturedoku.solvable.test.js` (the random levels); smoke part `willekeurig` (every game's cards at 390x844, the
  youngest's card played by real taps, a locked card offering only OK, the full version's oldest card, the flag off).
  `'woordzoeker-willekeurig'` and `'zweeds-willekeurig'` are `true` since 22 Dec 2026 (Mark's mail of 22 Dec 2026, 13:16, on "Bazibo op accept: Willekeurig per leeftijd + Zandtest": "Woordpuzzels idd leuk! Live . Schuifpuzzels live"; on bazibo.nl with
  the promote after it); the other five (`'verstop-willekeurig'`, `'doolhof-willekeurig'`, `'picturedoku-willekeurig'`,
  `'legpuzzel-willekeurig'`, `'schenken-willekeurig'`) are `true` since 23 Dec 2026 (Mark's mail of 23 Dec 2026, 13:47, his answer to the digest ("Bazibo live: glijhockey live; willekeurig live (voor de vijf overige spellen); android ja"): "bazibo alles live."; on bazibo.nl with the promote after it).
  `true` since 16 Dec 2026 on Mark's "Goed maar 5x5 mag vanaf 5. Mag live" (his chat of 16 Dec 2026: "Dogudoku is nu vet
  verwarrend. Age 3+. Geen enkel kind snapt dat.", and on dropping the 4×4: "Ja, de grotere borden zijn leuk. Die zeker
  niet weghalen."): `'dogudoku-6plus'`, Dogudoku from 5: the game for 5-10 (`FLAG_AGES` in `web/js/ages.js`; a parent's
  3-5 shows it with only the 5×5), the 4×4 with bushes no longer offered (no 4×4 puzzle or random card in the list, none
  opens), the list from 5×5 ("vanaf 5 jaar"), the 5×5 to 8×8 boards exactly as they were, and still 10 free puzzles from 5×5 up (five 5×5, three
  6×6, one 7×7, one 8×8: `free6plus` in `puzzles.json`, from `npm run puzzles`); stars earned on a 4×4 stay in the save
  ([Dogudoku](../games/dogudoku.md#from-6-dogudoku-6plus)). Off (a kill): everything as before (3-10, the 4×4, the old
  free ten). Tests `tests/dogudoku-6plus.test.js`; smoke part `dogudoku-6plus` (on and off); the other Dogudoku parts run
  with it off (`DEFAULTS_OFF` in `tests/smoke.py`). README.md's ages 5-10, `GAME_AGES` and the website's
  screenshots went with it; the store texts' "60 puzzels" become 48 with the next store release.
  On since 17 Dec 2026 (Mark's mail of 17 Dec 2026, 13:04: "I think it would be nice if we click on the sun in the garden
  for it to turn night?"): `'speelplek-zon'`, Speelplek's sun in the sky (by night the moon) a button in every place that
  turns day into night and back like the bar's button, saved the same way ([Speelplek](../games/speelplek.md#playing)). Off:
  the sky only a drawing. Smoke part `speelplek_full` (forces it on).
  `'test'` since 17 Dec 2026 (Mark's mail of 17 Dec 2026, 19:49: "Wel mag je de light/dark-knop iets groter.", "het
  koelkastraam kleurt mee?", "De autodeuren open en dicht slaan nergens op… alsof er een kofferbak opengaat in plaats van
  de deuren."): `'speelplek-fijn'`, three Speelplek fixes: the bar's day-and-night button as big as the back button (60 px,
  a 40 px sun or moon); by night the fridge, the wardrobe, the door and the rest of what opens are as dark as the room and
  the things (they stayed as bright as by day, so the closed fridge glared), while the open fridge is white and lit inside
  (no longer the windows' sky blue) and a lamp or street lamp that is on keeps its light (`#sp-light`, `lightArt`); the
  car's doors swing open on their hinges at their front edge, the seats showing through the openings, instead of a lid at
  the back; a friend stays in the car ([Speelplek](../games/speelplek.md#playing)). Off (a kill): all three exactly as
  before. Tests in `tests/speelplek.test.js`; smoke part `speelplek_fijn` (on and off).
  `true` since 27 Dec 2026 (Mark's mail of 27 Dec 2026, 22:46 CET, answering "mogen Speelplek › Boerderij en 'Spelletjes kiezen' voor ouders ook live?": "Ja, die mogen live"), `'test'` from 26 Dec 2026 (Mark's mail of 26 Dec 2026: "Vrije speelplek: boerderij. Verder boerderij spelletjes.", then
  "Bouw alle spellen, achter preview per spel."): `'speelplek-boerderij'`, Speelplek's fourth place, the farm: a barn with
  hay, the meadow with a cow, a sheep, a pig, a hen and a chick, a henhouse with eggs, a vegetable patch with its watering
  can and a tractor that drives to the other side of the meadow and back with a friend in it; in the full version like
  the garden and the street ([Speelplek](../games/speelplek.md#the-farm)). Off (a kill): the three places exactly as
  before, the farm's button gone, a saved farm kept in the save. Tests in `tests/speelplek.test.js`; smoke part
  `speelplek_boerderij` (on and off).
  `true` since 27 Dec 2026 (Mark's mail of 27 Dec 2026, 22:32 CET, replying to the farm feedback mail that listed Dieren
  voeren, Eieren rapen, Moestuin, Trekkerroute and Wie hoort bij wie?: feedback on Moestuin, Dieren voeren and the sounds,
  then "De rest is leuk en mag live."): `'eieren'`, `'trekker'` and `'wiebijwie'` (below), only these three; `'voeren'`,
  `'moestuin'` and `'geluiden'` stay `'test'` (`LIVE_27_DEC_BOERDERIJ` in `tests/release.test.js`); `'speelplek-boerderij'` and
  `'ouders-spellen'` followed on his next mail the same evening (above, `LIVE_27_DEC_BOERDERIJ_2`).
  `true` since 28 Dec 2026 (Mark's mail of 28 Dec 2026, 19:53 CET, on the farm games: "I love the games now. After fixing
  feedback, they can go live."; his four points fixed in #647: the barn's window, 3-4's desktop gap, one animal size
  table, Moestuin's three places): `'voeren'`, `'moestuin'`, `'geluiden'` and `'eieren-cijfers'` (below), only these four
  (`LIVE_28_DEC_BOERDERIJ`); `'eieren-wissel'`, `'drums-nadoen'`, `'reis'`, `'reis-boek'`, `'reis-terug'` and
  `'elastiek-losmaken'` stay `'test'`.
  `'test'` since 26 Dec 2026 (the same mails; each farm game its own flag so Mark can pick which are fun): `'voeren'`, the
  game Dieren voeren / Feed the Animals in Wereld (3-4 which food for this animal, 4-5 who eats this, 5-7 count the food
  into the trough; 3-4 free; [Dieren voeren](../games/voeren.md); `true` since 28 Dec 2026), and `'eieren'`, the game Eieren rapen / Collect the
  Eggs in Rekenen (eggs into the basket with the same colour and pattern at 3 and 4, counting 2 to 5 eggs at 4-5; age 3
  free; [Eieren rapen](../games/eieren.md); `true` since 27 Dec 2026). Off: no tile, its section as before, its Plannen / Roadmap line hidden
  (`data-release`). Smoke parts `voeren_flow` and `eieren_flow` (each off and on).
  `'test'` since 26 Dec 2026 (the same mails): `'wiebijwie'`, the game Wie hoort bij wie? / Who Belongs to Whom? in
  Puzzels (a pairs game of farm mothers and their young, alone: three pairs at 3, four at 4, six at 5; age 3 free;
  [Wie hoort bij wie?](../games/wiebijwie.md); `true` since 27 Dec 2026), and `'geluiden'`, the game Boerderijgeluiden / Farm Sounds in Wereld
  (which animal do you hear, real CC0 recordings since 27 Dec 2026 ([sound credits](sound-credits.md)); one set of four rounds of 3, 4, 5 and 6 animals since 28 Dec 2026; with the sound off its shadow; the first two rounds (3 and 4 animals) are free;
  [Boerderijgeluiden](../games/geluiden.md); `true` since 28 Dec 2026). Off: no tile, its section as before, its Plannen / Roadmap line hidden.
  Smoke parts `wiebijwie_flow` and `geluiden_flow` (each off and on).
  `'test'` since 26 Dec 2026 (the same mails): `'moestuin'`, the game Moestuin / Vegetable Garden in Wereld (which
  tool the bed needs, which bed needs this tool, a vegetable's pictures in order, mixed in three rounds per age since
  Mark's test of 27 Dec 2026; a finished round grows Groeiend plantje of diertje a step; 4-5 free;
  [Moestuin](../games/moestuin.md); `true` since 28 Dec 2026), and `'trekker'`, the game Trekkerroute / Tractor
  Route in Puzzels (the tractor's route past the cow for milk, the dairy for cheese or ice cream and on to a happy child,
  the stops in order, through every gate from 5 by 5 up, on fields of 4 by 4 to 7 by 7, every field proved solvable
  with the stops in order; 6-7 free; [Trekkerroute](../games/trekker.md); `true` since 27 Dec 2026). Off: no tile, its section as before, its Plannen /
  Roadmap line hidden. Smoke parts `moestuin_flow` and `trekker_flow` (each off and on).
  `true` since 30 Dec 2026 (Mark's mail of 29 Dec 2026, 23:33 CET, on the game on acceptance: "Mag beide live.", and 30 Dec
  2026, 01:59: "In Bazibo mag het Tegeltjes heten of zo"; `'test'` since 29 Dec 2026, Mark in chat, 29 Dec 2026: "mahjong voor
  cortibo? en misschien een makkelijkere versie voor bazibo?"): `'stapeltjes'`, the game Tegeltjes / Tiles (was Stapeltjes / Tile Stacks; Mark, 30 Dec 2026: "In Bazibo mag het Tegeltjes heten of zo") in Puzzels (after Paartjes; the old tile patience made small:
  picture tiles in one layer for 3-5, six pairs, or two layers for 6-7 and 8-10, 11 to 20 pairs; two free tiles with the same
  picture go away, a tile that is not free yet is grey; every picture one pair, so a child can never get stuck; the light
  bulb rings a pair; 3-5 free; [Tegeltjes](../games/stapeltjes.md)). Off: no tile, its section as before, its Plannen /
  Roadmap line hidden. Smoke parts `stapeltjes_hidden` (off), `stapeltjes_flow` and `stapeltjes_layouts` (on).
  `true` since 30 Dec 2026 (Mark's mail of 30 Dec 2026, 15:23 UTC, on the game on acceptance: "Xylofoon live"; `'test'` since 30 Dec
  2026, Mark's mail of 30 Dec 2026: "een xylofoon in bazibo is ook een goede"): `'xylofoon'`, the game
  Xylofoon / Xylophone in Muziek (after Piano; eight coloured bars of one pentatonic scale on a frame, so nothing sounds
  wrong; every finger its own bar, a slide a glissando; Echo plays a short tune and the child plays it back, another bar
  only sounds and the right one glows after two, no stars; the wooden xylophone free, the metal Klokkenspel with the full
  version; [Xylofoon](../games/xylofoon.md)). Off: no tile, Muziek as before, its Plannen / Roadmap line hidden. Smoke
  parts `xylofoon_hidden` (off), `xylofoon_flow` and `xylofoon_layouts` (on).
  `'test'` since 27 Dec 2026 (Mark in chat, 27 Dec 2026: "a game that progresses on each right answer. like a train or car.
  with an actual story."): `'reis'`, the game Verhaalreis / Story Trip on the Boekenplank (in Rekenen until Mark's "story trip on bookshelf imho" of 28 Dec 2026; three stories of ten steps on one
  engine: Het feesttreintje, Naar de zee, De bonenstaak; each right answer moves the train, the car or Punt one stone on,
  a wrong answer only greys that choice and never sets the child back; questions per age from Tafels, Klok kijken and
  Kleurenkermis plus counting, shapes and sums to 20; the train free at every age (from 28 Dec 2026 the fairy tales: De wolf en de zeven geitjes free, Punt en de bonenstaak; the train and the car parked behind `'reis-reizen'`); [Verhaalreis](../games/reis.md)). Off: no
  tile, its section as before, its Plannen / Roadmap line hidden. Smoke part `reis_flow` (off and on).
  `false` since 28 Dec 2026: `'reis-reizen'`, Verhaalreis's train and car stories, parked (Mark's mail of 28 Dec 2026: the
  stories must be fairy tales told from beginning to end); on: back in the menu. The fairy tales (De wolf en de zeven
  geitjes, free; Punt en de bonenstaak) are part of `'reis'`.
  `true` since 29 Dec 2026 (Mark's mail of 28 Dec 2026, 19:24 CET, on the books on acceptance: "All-in all great work. if you
  fix the feeedback, pleas ego live."; his review fixed in #650), together with `'reis'` (the game's tile; the map
  stories behind it are not shown while `'reis-boek'` is on; `'reis-terug'` stays `'test'`): `'reis-boek'`, Verhaalreis as picture books (Mark's mail of 28 Dec 2026, 09:30: "pages
  with per page some story and a question"): a shelf of two books (De wolf en de zeven geitjes, free; Punt en de
  bonenstaak), a painted page each with the story and one question about its picture
  ([Verhaalreis](../games/reis.md#the-picture-books-flag-reis-boek-28-dec-2026)). Off: the map stories. Marked on
  acceptance on the menu. Smoke part `reis-boek`.
  `'test'` since 29 Dec 2026: `'reis-boek-2'`, two more picture books on Verhaalreis's shelf (Mark's mail of 28 Dec 2026,
  19:24: "Also, more stories would be fucking awesome."): De drie biggetjes and De kleine rode kip, 11 pages each, both
  in the full version ([Verhaalreis](../games/reis.md#the-second-shelf-flag-reis-boek-2-29-dec-2026)). A part of
  `'reis-boek'`: a book names its flag in `BOOK_FLAGS` (`boek.js`), the shelf lists and opens only the books that are
  shown. Off: the shelf is the two books of `'reis-boek'`, nothing else changes. Marked on acceptance on the two
  books' headings. Smoke part `reis-boek`.
  `'test'` since 27 Dec 2026: `'reis-terug'`, Verhaalreis's fourth story De bonenstaak: terug naar beneden (Punt jumps down
  while the friendly giant plays tag, always three stones behind, never closer; full version; [Verhaalreis](../games/reis.md)).
  Off: no such story in the menu, no way to start it. Marked on acceptance on its menu heading. Smoke part `reis_flow`.
  `'test'` since 28 Dec 2026 (the executive function proposals, issue #630, Mark's default "build behind a 'test' flag";
  [executive function](executive-function.md#proposals-for-mark)), each its own flag: `'eieren-wissel'`, Eieren rapen's
  fourth row of rounds Wissel for 3-5 (first every egg by its colour, then the hen's card and the same baskets by the
  number of dots; the first wrong drop after the switch costs no star; full version; [Eieren rapen](../games/eieren.md)),
  and `'drums-nadoen'`, Drumstel's two Na-doen cards under the rhythms (4-6 rows of 2 to 4 pads, 7-10 of 3 to 6: listen,
  then play the row back from memory, order only, never timing; full version; [Drumstel](../games/drums.md)). Off: the
  menu and the rhythm list exactly as before; Wissel's stars and Na-doen's stars stay in the save. Marked on acceptance on
  Wissel's menu line and rounds, and on Na-doen's heading and cards. Smoke parts `eieren_wissel` and `drums_nadoen` (each
  off and on).
  `'test'` since 28 Dec 2026 (Mark's mail of 28 Dec 2026: "Eieren rapen tellen is saai met 6 oefeningen. Misschien ipv
  dobbelstenen een x cijfers of uitgeschreven?"): `'eieren-cijfers'`, Eieren rapen's counting row with numerals and
  words: the rounds `t3c-1` to `t3c-6` in t3's place, the basket's sign showing its number as dots, then the numeral,
  then the word (mixed in rounds 4 to 6), counts that vary more, the dots under a numeral or word not yet right; full
  version ([Eieren rapen](../games/eieren.md)); `true` since 28 Dec 2026. Off: the counting row t3 exactly as before (its counts, its dots sign,
  its stars), no way into t3c; t3c's stars stay in the save. Independent of `'eieren-wissel'` (all four combinations
  tested). Marked on acceptance on the counting row's menu line and rounds. Smoke part `eieren_cijfers` (off and on, with
  Wissel off and on).
  `true` since 21 Dec 2026 (Mark's "live, met kanttekening zie connect the dots", mail of 21 Dec 2026, after the accept feedback of #500; on bazibo.nl with the promote after it), `'test'` from 17 Dec 2026 (Mark's mails of 17 Dec 2026, 22:07 and 22:22: a geoboard, each new game behind its own
  flag on acceptance first): `'elastiek'`, the game Elastiekjesbord / Rubber Band Board in Leren right after
  Kralenketting: rubber bands stretched round the pins of a wooden board, Vrij spelen and "Maak deze vorm na" rounds
  (3-5 free; 6-7 and 8-10 in the full version), gentle checks, never wrong ([Elastiekjesbord](../games/elastiek.md)).
  Off: no tile, Leren as before, its Plannen / Roadmap line hidden (`data-release`), no website page. On: Leren has one
  tile more (`tools/prod-facts.mjs` counts it), and the website gets its game page from `tools/site/learn.mjs` (the line
  names only the game's own page as its source; no school-year claim). Smoke parts `elastiek_hidden` (no tile and no
  way in while it is off), `elastiek_flow` and `elastiek_rounds` (part `elastiek`, the flag forced on).
  `true` since 22 Dec 2026 (Mark's "... go live", mail of 22 Dec 2026, 21:32, on the visual-fix mail; on bazibo.nl with the
  promote after it), `'test'` from earlier that day, Mark's visual check (mail of 22 Dec 2026, 18:33, with screenshots), three
  flags so each can go live or be killed alone:
  `'codeer-hulp'`, Code's help after a bump: an orange star on the side of Egeltje's square it bumped into (hedge, puddle
  or the garden's end) and the same star on the card it stopped on, the line in short words that name the orange arrow
  ("Bots! Daar stopt de tuin. Verander het oranje pijltje."; `codeer.oops.*` in every language, the lines of before where a
  jump card stopped or Herhaal may be what is missing: `rules.js` `missKey`), and footprints that start on Egeltje's start
  square and point the way they go ("Volg de pootjes vanaf het begin."; `pawTrail`) (Mark: "Change a card?" on "The garden
  ends there. Change a card and try again. Look at the paw prints: Egeltje can walk this way.")
  ([Code](../games/codeer.md#help-after-a-bump-codeer-hulp)); `'egeltje-stekels'` (shared by Egeltje and Code), the
  hedgehog's spikes start inside its body, so no band of the background shows between body and spikes, in the SVG
  (`hogSvg`) and on Egeltje's board canvas (`drawHog`) (Mark: "Egeltje heeft niet zijn stekels los"); `'verhalen-kunst'`,
  Verhalen's pages drawn again where a place lost or gained things between pages and the flying heron's wings moved from
  its tail to its shoulders (`KUNST_SCENES` in `scenes.js`; [Verhalen](../games/verhalen.md#pictures-fixed-on-22-dec-2026-verhalen-kunst))
  (Mark: "Waar is de taart heen gegaan en waar kwam de kast vandaan?", "Waarom heeft hij kont vleugels"). Off (a kill):
  each exactly as before. Tests in `tests/codeer.test.js`, `tests/doolhof.test.js`, `tests/verhalen.test.js` and
  `tests/verhalen-scenes.test.js` (both variants of every scene).
  `'verhalen-kunst-2'` (`true` since Mark's mail of 23 Dec 2026, 00:59: "Die kneedhanden zijn eng. Veel te lang. Beter voor. Vlinder snap ik nog niet? De rest goed werk. Mag live.", on bazibo.nl with the promote after it;
  `'test'` from earlier that day) covers the doubtful pages
  that check left as they were, drawn again on a second look (Mark: "als we ze ontdekken, dan aanpakken? bij twijfel mij
  preview sturen"). Verhalen keeps a place's things from page to page: De kikkers' pads and log, the cat on the cradle,
  De berg's pine, bird and frog, Anansi's tree and pot, Rijstbal's bundle and bush, Stavoren's bread as a thought and its
  sandbank. Text and picture agree: Lotte's bowl on the doorstep, a village on Beiaard 7. The small flying bird's wing sits
  at its shoulders. Zo zit dat's kneading hands and Gevoelens' butterfly on Blokje's hand (#522) were taken out again before the
  live, on that mail: both as before. It builds on
  `'verhalen-kunst'` (`KUNST2_SCENES` in `scenes.js`; [Verhalen](../games/verhalen.md#pictures-fixed-on-a-second-look-23-dec-2026-verhalen-kunst-2)).
  Off (a kill): exactly as before. Tests in `tests/verhalen.test.js` and `tests/verhalen-scenes.test.js` (a third variant
  of every scene).

## Red marks on acceptance

Mark, mail of 18 Dec 2026, 19:21: "een goed idee om op accept pages een rode border met css te maken voor geteste
features, zodat we niets vergeten. Lukt dat?" On the acceptance site and the PR previews (only there) everything that is
there only because a flag is `'test'` has a dashed red border (3 px, inside its edge) and a small label "test: &lt;flag&gt;"
in a corner; every page has a thin red line across the top with a tab "Acceptatie — rood = nog niet live", so a screenshot
from acceptance is recognisable. Nothing moves or resizes: an outline takes no room, and the label and the bar let every
tap through (`pointer-events: none`); the label stays under the cards and the gate, keyboard focus turns the border solid,
and a printout carries none of it.

How it works, in one place:

- `release.js` writes `data-test-flag="<flag>"` and nothing else does. `markShownBy(el, shown)` runs the check that
  decides whether `el` is there (`shown(on)`) once with the page's flags and once per `'test'` flag taken off; each flag
  without which it would not be shown is named (shown by either of two: both); an element that no longer depends on one
  (the language changed) loses its mark. `markTest(el, flag)` is the plain case, `copyMark` lets a Settings tile take the
  mark of what it presses, `showReleased` marks a parents' page block (`data-release`) shown by a `'test'` flag.
- The marks are on only with `useFlags(flags, TEST_ON)` where `TEST_ON` is exactly true: the same value that turns the
  `'test'` flags on (`resolveFlags`). main.js: `useFlags(RELEASE_FLAGS, TEST_ON)`, `if (TEST_ON) acceptLook(document)`;
  the parents' pages: `store-links.js` with `testBuildOn(TEST_BUILD, …)`, so on acceptance their `'test'` blocks now
  show (marked), as everywhere else on acceptance. Where players are, `TEST_ON` is false and the helpers touch nothing.
- The look is `tools/test-marks.css`, outside `web/` like `tools/test-build.on.js`: `tools/stage-accept.sh` copies it to
  `css/test-marks.css` in the acceptance copy only, and `acceptLook` (`web/js/test-unlock.js`) links it. The website's own
  pages run no script: `tools/gen-site.mjs --accept` links it and writes the marks itself (`textOn` records which `'test'`
  flags a text needed; `testUsed`).
- Production has none of it: `tools/check-no-test-build.mjs` fails a build with `css/test-marks.css`, the stylesheet's
  marker, or a page with `data-test-flag` or a link to it, and main.js must call `useFlags(RELEASE_FLAGS, TEST_ON)` (or,
  in a commit from before 18 Dec 2026 that a roll back or a partner APK builds, `useFlags(RELEASE_FLAGS)`: no marks); `tests/accept-marks.test.js` proves that with
  `TEST_ON` false nothing is marked for any flag, that `web/` and the website's production pages carry no mark and no
  link to the stylesheet, and that every `'test'` flag has its mark (a new `'test'` flag that is not a game needs a line
  in its `SITES`, so nothing is forgotten). The smoke part `test_build` checks both in a browser.

A game's own flag is marked on its home tile (and its copy in Mijn spelletjes); a part or a text where it shows. The
`'test'` flags of 18 Dec 2026 and where their mark is:

| Flag | Marked on acceptance |
| --- | --- |
| (`xylofoon` (30 Dec 2026) until it went live on 30 Dec 2026, `stapeltjes` (29 Dec 2026), `reis` (27 Dec 2026), `voeren`, `geluiden` and `moestuin` (26 Dec 2026) until they went live on 28 Dec 2026, `eieren`, `wiebijwie` and `trekker` until they went live on 27 Dec 2026, and `flipperkast` and `rusttafel` until they went live on 26 Dec 2026, `verschillen` until it went live on 23 Dec 2026 (and `groei`, `codeer`, `puntjes`, `elastiek` until they went live on 21 Dec 2026, `schuif` and `uitleg` until 22 Dec 2026, `glijhockey` until 23 Dec 2026)) | the game's home tile; its Plannen / Roadmap line |
| `reis-boek` | Verhaalreis's menu (the shelf of picture books) |
| `reis-boek-2` | Verhaalreis's shelf: the headings of De drie biggetjes and De kleine rode kip |
| `reis-terug` | Verhaalreis's menu: the heading of De bonenstaak: terug naar beneden |
| `eieren-wissel` | Eieren rapen's menu: the Wissel line and its rounds |
| `drums-nadoen` | Drumstel's rhythm list: the Na-doen heading and its two cards |
| `kleuren-foto` | Kleurplaten's menu: the Van een foto card; the privacy pages' block |
| `woorden-fr` | in French: the tiles of Letters, Woordzoeker and Zweedse puzzel, Slangetje's Lettres heading, Egeltje's word card (Doolhof); the website: the French page's game count and the three games, the languages line on every language and teachers' page |
| `sectie-tekenen` | the home screen's Tekenen section (and its copy of a tile in Mijn spelletjes carries none) |
| `sectie-buitenspelen` | the home screen's Buitenspelen section after Actie (`flagOfSection`); `kleurvanger` on its home tile and Plannen / Roadmap line |
| `ouders-volgorde` | Onderdelen op het beginscherm: each section's Omhoog / Omlaag, the line above the blocks and Standaardvolgorde |
| `ouders-spellen` (until it went live on 27 Dec 2026) | Onderdelen op het beginscherm: each section's Spelletjes kiezen and its list of games, the line under the lead, Alles tonen |
| `secties-v2` | the home screen's sections that it makes or changes (Rekenen, Taal, Wereld, Dit ben ik, Puzzels, Tekenen, Muziek, Vrij spelen; `flagOfSection`) |
| `voorlezen` | Settings › Voor ouders › Voorlezen (the tile, or the block without tiles); every speaker button once a parent turned it on |
| `ouders-groeien` (until it went live on 26 Dec 2026) | Settings › Voor ouders › Plantje of diertje (the tile, or the block without tiles); the end card's line under the big plant; Aankleden's grown pieces in the catalog |
| `speelplek-fijn` | Speelplek's day-and-night button (the night colours and the car's doors are drawings: not marked) |
| `speelplek-boerderij` (until it went live on 27 Dec 2026) | Speelplek's place button Boerderij (the farm itself is a drawing: not marked) |
| `elastiek-losmaken` | Elastiekjesbord's board (`#ek-board`) while it plays by round 2's rules |
| `glijhockey-snel` | Glijhockey's menu: each of the three speed cards (Rustig, Wat sneller, Snel, each with its age) |
| `en-us` | on an en-US device only: Settings › English (the language button) |
| `site-privacy-us` | the English privacy page: the section For parents in the United States (COPPA) |
| `review-vraag` | the review card's text after "Gelukt!" › Verder (a purchase or a new code; once per device) |
| `app-vraag-ouder` | the store apps only, which show no red marks: the child's card at a lock (marks.text) |
| `app-code-link` | the store apps only, which show no red marks: Settings' "Zie welke apps" and the block under Over Bazibo |
| `picturedoku-4plus` | Picturedoku's list: the 4×4 heading ("vanaf 4 jaar") and the three starters (label "test" once, the name on the heading) |
| (`woordzoeker-willekeurig`, `zweeds-willekeurig` until they went live on 22 Dec 2026; `verstop-willekeurig`, `doolhof-willekeurig`, `picturedoku-willekeurig`, `legpuzzel-willekeurig`, `schenken-willekeurig` until 23 Dec 2026) | each game's per-age Willekeurig cards |
| (`codeer-hulp` until it went live on 22 Dec 2026) | Code's status line (the play screen) |
| (`egeltje-stekels` until 22 Dec 2026) | Code's garden; Egeltje's board |
| (`verhalen-kunst` until 22 Dec 2026) | a Verhalen page drawn again (the picture) |
| (`verhalen-kunst-2` until it went live on 23 Dec 2026) | a Verhalen page drawn again (the picture) |
| `app-code-ios-site` | the code card's line where the code works (the website's offer, behind the gate); Vragen en klachten / Help, privacy |
| `apparaten-vergeten` | Settings › Apparaten van je code and its line (only with a code entered on this device); the code card's devices line; Vragen en klachten / Help, privacy |
| `app-code-ophalen` | Settings › Mijn code (the apps only, so never on acceptance); Vragen en klachten / Help, privacy, terms |
| `code-andere-apps` | the line under "Gelukt!" after a code, Settings › Bazibo-code's line and its "Zie welke apps" button (only with a code entered on this device), the block under Over Bazibo, the tile Mijn code (with the full version open by a code or a store purchase) |
