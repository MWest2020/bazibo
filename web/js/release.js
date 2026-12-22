// Release flags: a game that is merged (and on the acceptance site) but not yet live on Mark's word.
// A game set to false here keeps its code, its tests and its docs, but players never see it: no
// home tile, no way in (main.js only opens what a tile shows, and a starred id stays stored but is
// not shown), and its line on the parents' pages Plannen / Roadmap (`data-release="<id>"`, shipped
// `hidden`) stays hidden. Turning a game on is one line: `verf: true` (or the line removed).
// Any game can be hidden: main.js draws every tile through tileArt(), which allows for a missing tile
// (tests/kill-flag.test.js checks it).
// The kill switch (promote.yml, input `kill`; docs/how-to/web-release.md#kill-a-flag) switches one
// flag here off in production within minutes, without the smoke test: tools/kill-flag.mjs writes
// `false` and nothing else, so keep this block one flag per line, `name: true|false|'test',`.
// The smoke test forces a flag on with ?test and `window.__baziboRelease` (main.js), so a hidden
// game is still played start to finish in CI and does not rot.
// A flag set to 'test' (Mark, 6 Dec 2026: "ik zeg niets live voor ik niets ervan zie op de accept
// pages") is on in the test builds only: the acceptance site and the PR previews, where
// tools/stage-accept.sh puts the test build in (#209) and main.js's TEST_ON is true. Everywhere
// players are (bazibo.nl, GitHub Pages, the apps: TEST_BUILD is null there, and
// tools/check-no-test-build.mjs fails a build that ships with it) it is off, exactly like false:
// released() and isOn() say false for it unless main.js resolved it with resolveFlags(…, TEST_ON).
// On Mark's "live" it becomes true; the kill switch writes false over it like over true.
// A flag is a game id, or `<game>-<part>` for a new part of a live game, which the code of that part
// checks with isOn().
export const RELEASE = Object.freeze({
  verf: true, // Verf mengen (#195): Mark's "live" 5 Dec 2026
  'aankleden-print': true, // Aankleden, Uit mijn tekeningen (#206): Mark's "live" 5 Dec 2026
  'aankleden-friend': true, // the dressed-up friend in Disco, Beweegdisco and on 3 end cards (#207): Mark's "live" 5 Dec 2026
  // 'test' on the acceptance site first; live, with the other parts marked 11 Dec 2026, on Mark's reply to the digest:
  // "Alles goed zo. Mag live allemaal. Boekenplank ook leuk." (mail of 11 Dec 2026, 11:04)
  'tekenen-tools': true, // Tekenen's Verfemmer and Gladde lijnen (#210); live on Mark's "Mag live allemaal." (11 Dec 2026)
  'tekenen-stempels2': true, // Tekenen's circle and square stamps (Mark's mail, 7 Dec 2026); live on Mark's "Mag live allemaal." (11 Dec 2026)
  'tekenen-kleurwiel': true, // Tekenen's Meer kleuren: a sheet of big named swatches (Mark's mail, 7 Dec 2026); live on Mark's "Mag live allemaal." (11 Dec 2026)
  'tuintje-nacht': true, // Mijn tuintje, the night garden (playtest 5 Dec 2026); live on Mark's "Mag live allemaal." (11 Dec 2026)
  'tuintje-merel': true, // Mijn tuintje, a female blackbird half of the time; live on Mark's "Mag live allemaal." (11 Dec 2026)
  'tuintje-zwemmen': true, // Mijn tuintje, the duck swims on the pond; live on Mark's "Mag live allemaal." (11 Dec 2026)
  'afval-meer': true, // Afval sorteren, more things for 3-5 (Mark's playtest, 5 Dec 2026); live on Mark's "Mag live allemaal." (11 Dec 2026)
  // Winkeltje, Mark's playtest of 5 Dec 2026
  'winkel-briefjes': true, // the notes of 5 and 20 in more rounds (3-5 pays with a note of 5, change for a note of 20); live on Mark's "Mag live allemaal." (11 Dec 2026)
  'winkel-dollar': true, // the money setting in the menu: euros or US dollars; live on Mark's "Mag live allemaal." (11 Dec 2026)
  gevoelens: true, // Gevoelens / Feelings, a new game in Leren (Mark, 7 Dec 2026: "mag altijd via accept"); live on Mark's "Als je deze verwerkt, mag het door" (8 Dec 2026)
  planeten: true, // Planeten / Planets, a touchable solar system (Mark's OK to build it, 7 Dec 2026); live on Mark's "Als je deze verwerkt, mag het door" (8 Dec 2026)
  'kleuren-foto': 'test', // Kleurplaten, Van een foto (Mark's assignment of 4 Dec 2026)
  'kleuren-achtergrond': true, // Kleurplaten: the white around and behind every page is a part to colour too (a parent's mail Mark forwarded on 11 Dec 2026: "Kunnen we die achtergronden ook inkleuren?"); off: no background part, the pages exactly as before; live on Mark's "ja, meenemen - mooi om te tonen: we listen." (mail of 11 Dec 2026)
  'kleuren-meer': true, // Kleurplaten: ten more pictures (balloon, planet, whale, snowman free; tractor, cake, castle, dinosaur, owl, cow in the full version) after the thirteen (Mark's mail of 11 Dec 2026: "En misschien al wat meer kleurplaten nu doen?"); off: the thirteen as before; live on Mark's "ja, meenemen" (mail of 11 Dec 2026), 4 of the 10 free (#345)
  'taal-de': true, // Deutsch: the app in German, step 1 (Mark's mail of 6 Dec 2026; docs/reference/i18n-de.md); live on Mark's "Top, mag door (live)!" (8 Dec 2026)
  'taal-fr': true, // Français: the app in French, the word games hidden until there are French words (Mark's mail of 15 Dec 2026: requests for French, Czech, Swedish, Spanish; "laaghangend fruit eerst"; docs/reference/i18n-fr-es.md); off: no Français in Settings, a French device gets the old fallback, a saved 'fr' is ignored; live on Mark's "Ja, ik spreek het niet. Mag live." (mail of 15 Dec 2026, evening, on PR #445)
  'taal-es': true, // Español: the app in Spanish, the same way (Mark's mail of 15 Dec 2026; docs/reference/i18n-fr-es.md); off: no Español in Settings, a Spanish device gets the old fallback, a saved 'es' is ignored; live on Mark's "Mag live." (mail of 15 Dec 2026, evening, on PR #445)
  // Čeština, Svenska, Türkçe (Mark's mail of 21 Dec 2026, 15:39: "Tsjechisch, Zweeds en Turks zijn gevraagd. Kun je die op
  // aparte preview-url maken? Laat ik die proeflezen."; docs/reference/i18n-cs-sv-tr.md): false here, so neither players
  // nor the acceptance site see them; on only in the separate preview https://preview.bazibo-accept.pages.dev, which
  // tools/stage-accept.sh --preview stages with every flag in tools/preview-flags.txt as 'test' (ci.yml, after accept).
  // Off: no Čeština / Svenska / Türkçe in Settings, a Czech, Swedish or Turkish device gets the old fallback, a saved
  // 'cs' / 'sv' / 'tr' is ignored, ?lang=cs does nothing, no /cs/ /sv/ /tr/ page on the website
  'taal-cs': false, // Čeština: the app in Czech, the word games hidden; the preview only (tools/preview-flags.txt)
  'taal-sv': false, // Svenska: the app in Swedish, the word games hidden; the preview only (tools/preview-flags.txt)
  'taal-tr': false, // Türkçe: the app in Turkish, the word games hidden; the preview only (tools/preview-flags.txt)
  'kaart-nl': true, // Kaartpuzzel: the Netherlands for every Dutch-speaking child, 3-5 with pictures, a fact per province (Mark's mail, 7 Dec 2026); live on Mark's "Kermis en kaart ook live" (8 Dec 2026)
  'kermis-eigen': true, // Kleurenkermis with two players: each their own question (Mark's mail, 7 Dec 2026); live on Mark's "Kermis en kaart ook live" (8 Dec 2026)
  'kermis-meer': true, // Kleurenkermis: more things and words, other things every play (Mark's mail, 7 Dec 2026); live on Mark's "Kermis en kaart ook live" (8 Dec 2026)
  'woordzoeker-groter': true, // Woordzoeker: bigger word-list tiles (4-5 most) and other words every play of a menu puzzle (Mark's mail, 8 Dec 2026); live on Mark's "Mag live allemaal." (11 Dec 2026)
  // more words and pictures in the word games, and a fresh puzzle once a tier's levels are done (Mark's mail, 8 Dec 2026);
  // live on Mark's "mag live" (mail of 8 Dec 2026, 22:09)
  'letters-meer': true, // Letters: about 40 words to build for 4-5 (was 12 / 14), the new pictures in every kind of round
  'zweeds-meer': true, // Zweedse puzzel: about 40 words for 4-5 (was 12 / 14), and the 6-7 pool
  'woordzoeker-meer': true, // Woordzoeker: the new words for 4-5 and 6-7
  'doolhof-meer': true, // Egeltje: the new words in Woordjes tiers 1 and 2
  'letters-45': true, // Letters for 4-5: Beginletter first, a capital and its small letter instead of the same letter, every tier 4-5 (Mark's mail, 8 Dec 2026 22:09); live on Mark's "Mag live allemaal." (11 Dec 2026)
  'ouders-instagram': true, // Settings › Voor ouders: Volg Bazibo op Instagram, behind the parental gate (Mark's chat, 9 Dec 2026); live on his "go live" in the digest answer of 17 Dec 2026 and "ja, gedaan" (no donation link left on the account: @bazibo_app's bio and website checked through the Graph API and the public page on 17 Dec 2026)
  'ouders-secties': true, // Settings › Voor ouders › Onderdelen op het beginscherm: a parent switches whole sections of the home screen on or off, behind the parental gate, on this device only, at least one stays on (Mark's mail of 14 Dec 2026: "in instellignen de mogelijkheid hele secties aan / uit te zetten voor ouders"); off: nothing of it is built and every section shows; live on Mark's "Super, mag allemaal live" (mail of 15 Dec 2026, 10:06)
  'ouders-gratis': true, // Settings › Voor ouders › Onderdelen op het beginscherm: Alleen gratis spellen, a parent hides everything of the full version on this device (no fold, no padlocks, no offer at the end of a free part; buying stays possible in Settings), shown with 'ouders-secties' (#407; Mark's answer default "gratis tonen ja", mail of 14 Dec 2026); off: nothing of it is built, a stored choice stays as it is and does nothing; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  'ouders-leeftijd': true, // Settings › Voor ouders › Onderdelen op het beginscherm: Leeftijden, a parent picks the ages (3-5, 6-7, 8 and up, one or more) and the home screen and the games' menus show only the games and age levels for them, on this device only (EduMilo's wish for after-school groups, Mark's mail of 15 Dec 2026: "in de ouder/gezag-setting van Bazibo een filter toepassen op leeftijd, zodat ze bij een BSO-groep de juiste content kunnen serveren"; js/ages.js), shown with 'ouders-secties'; off: nothing of it is built, a stored choice does nothing; live on Mark's "ouders-leeftijd live" (mail of 16 Dec 2026, 10:51)
  'site-naast-methode': true, // the teachers' page: a paragraph "Naast je rekenmethode" (Bazibo replaces no method, tests and keeps nothing per pupil, fits next to the school's maths method; no method or publisher named) (#418; the default "naast methode ja", mail 1a27545f3edad678, 14 Dec 2026); written into the pages by tools/gen-site.mjs (npm run stamp; as 'test' only in the acceptance copy); off: the page as before; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  'site-een-euro': true, // the website says plainer what the price is: "€1 voor alles", no separate packs, no subscription, collects nothing about the child (#368; Mark's "ja", reply to the digest of 14 Dec 2026): a line under the home tiles on the website only, the games index and every game page (written by tools/gen-site.mjs, npm run stamp; as 'test' only in the acceptance copy); off: the texts as before; never in the apps; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  'ouders-speeltijd': true, // Settings › Voor ouders › Speeltijd (Rustig stoppen): a parent picks 10, 20 or 30 minutes behind the parental gate; when it is up Bazibo shows one calm closing card at the next menu or home screen (never in a game), a grown-up opens it again; the clock is never shown, everything stays on this device (#417; the default "stoppen ja" to the question in mail 1a27545f3edad678, 14 Dec 2026); off: nothing of it is built, a stored choice does nothing; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2) with its hourglass (#443)
  'home-mijn-spelletjes': true, // Mijn spelletjes: star games and find them in a section of their own at the top of the home screen (Mark's mail of 14 Dec 2026: "de mijn spelletjes feature"; the first version of 4 Dec 2026 was taken out on 6-7 Dec, #216/#227); off: nothing of it is built, a starred list in the save stays as it is; live on Mark's "Super, mag allemaal live" (mail of 15 Dec 2026, 10:06)
  'gevoelens-ok': true, // Gevoelens: oké ("gewoon oké") as a face to pick in Hoe voel jij je vandaag? and Teken een gevoel (Mark's mail, 9 Dec 2026: "Kind vroeg ook om een ok-emotie als keuze"), and the fourth face in the 3-5 rounds with its ordinary-moment stories (his reply of 13:01: "Ik bedoelde een vierde optie bij de spelletjes zelf"); live on Mark's "Mag live allemaal." (11 Dec 2026)
  'gevoelens-meer': true, // Gevoelens: more than one face fits a story (Mark's mail of 10 Dec 2026: the tower knocked over, the child picked verrast, "wat ook een legitieme reactie is"): the other faces that fit are accepted with "Ja, dat kan ook!"; live on Mark's "ja, live" (mail of 10 Dec 2026, 11:28)
  'herstart-vangnet': true, // the safety net of a start whose code did not come (js/herstart.js: one reload before the home screen works, then a calm card) and of a game's code that did not come (one more try, then Opnieuw in the page, never a reload); built as quality by default on Mark's "Bouwen" (#221, 10 Dec 2026), a flag only to kill it
  'groot-scherm': true, // classroom touch displays of 24" and up, 1080p and 4K: the whole app larger, as if on a 1280x720 screen (Mark's mail of 10 Dec 2026: "hebben we al gedacht aan 24 inch en 36 inch displaying?"; docs/reference/large-screens.md); live on Mark's "Mag live allemaal." (11 Dec 2026)
  eindbord: true, // Schaken, Dammen, Tijgers en geitjes, Vier op een rij: the final board stays in sight, the end card on Verder (a parent's tip Mark forwarded, 10 Dec 2026: "Goede tip. Kunnen we dat erin verwerken?"); live on Mark's "top. even eventueel de zet ook terug kunnen doen. mag dan door live." (mail of 10 Dec 2026, 18:58), with schaak-terug
  'schaak-terug': true, // Schaken: Zet terugnemen also after the end, against the computer the child's move and its answer, together the last move; one win a game (Mark's mail of 10 Dec 2026 on the end board: "top. even eventueel de zet ook terug kunnen doen. mag dan door live.")
  'app-code-tellen': true, // the apps count a code like the website: one POST to /bazibo/activate with the code and a random install id, retried once (#174; Mark's mail of 10 Dec 2026: "Mag, we tracken geen user-gebruik. codes voor unlock is een ander verhaal"); off: the app checks a code offline only and its CSP allows nothing outside; on with 'app-code-ios' in the store version after Mark's "ingevuld" (Play Data safety and App Store App Privacy filled in, store/forms.md)
  'app-code-ios': true, // the iOS app takes a code a parent already has too (Settings › Al een code?), next to Apple's own purchase (#163; Mark's mail of 10 Dec 2026: "Ja, dit willen we"; App Store guideline 3.1.3(b)); counted like the Android app with 'app-code-tellen'; on with it (Mark: "bouw maar alvast in", 13 Dec 2026), merged only after his "ingevuld"
  'app-code-ios-site': 'test', // the website says the code works in the iPhone and iPad app from 1.19.2 (code.whereIos, terms, Vragen en klachten, privacy): on only once Apple approved that version (#163)
  'app-code-ophalen': 'test', // one code for all our apps (Mark's "Ja bouwen", 16 Dec 2026; docs/reference/one-code-all-apps.md): in the Android and iOS app a parent whose full version comes from the store purchase gets its Bazibo code (Settings › Voor ouders › Mijn code voor de website en andere apparaten, behind the parental gate): one POST of the store's purchase token or transaction id to /bazibo/store-claim, nothing else; no price, link or word about buying elsewhere; off: no button, no call, the address taken out of the CSP. On only after Play Data safety and App Store App Privacy are updated (store/forms.md)
  'apparaten-vergeten': 'test', // forget devices of a code yourself (Mark, 16 Dec 2026): Settings › Apparaten van je code (behind the parental gate) and the "used on 10 devices" message offer Andere apparaten vergeten / Dit apparaat vergeten, one POST to /bazibo/devices/forget; the activation body says "app": "bazibo" and Settings shows "Dit apparaat is 1 van N"; the wording line (10 in the code's home app, 3 in the other) on the code screens and the site's terms, help and privacy pages; off: none of it, the activation body as before, the address taken out of the CSP
  'kwartet-tien': true, // Kwartet with ten sets: farm and sea as the 9th and 10th set, a game of 10 kwartetten in the full version, no age on the set choices (Mark's chat of 10 Dec 2026: "kwartet mag 10 set hebben voor alle leeftijden"); off: the eight sets and 4, 6 or 8 of before; live on Mark's "kwartet-tien live" (mail of 10 Dec 2026)
  'instellingen-tegels': true, // Settings as tiles, Variant A: Taal and Geluid on top, then two groups of tiles that press the buttons Settings already has, the parental gate unchanged (Mark's mail of 10 Dec 2026, "Doe een voorstel", and his answer to issue #326: "Variant A"); live on Mark's "Mag live allemaal." (11 Dec 2026)
  'donker-instelling': true, // Licht of donker: Settings › Licht / Automatisch / Donker and the app's own dark colours; Licht the default, only Automatisch follows the device (Mark's mail of 11 Dec 2026, 15:15: "Default light"; js/theme.js; a parent's mail Mark forwarded on 11 Dec 2026, "Deze inbouwen aub"); off: no attribute, the page exactly as before; live on Mark's "Rest mag vannacht live" (mail of 11 Dec 2026, 13:07)
  verhalen: true, // Verhalen / Stories, short picture stories from around the world, page by page (a trial: Mark's mail of 10 Dec 2026, "Kunnen we een proef doen met ... stories?"); live on Mark's "Mag live allemaal." (11 Dec 2026)
  'verhalen-lage-landen': true, // Verhalen, the shelf Uit de Lage Landen: six stories of the Netherlands and Flanders, two free, the end page on Kaartpuzzel's map of the Netherlands (Mark's reply of 11 Dec 2026, 13:07, to the research: "ja, lage landen, en deels betaald. deels vrij"); on, a book of its own on the Boekenplank; live on Mark's "ja lage landen live en esopet live" (mail of 11 Dec 2026, 22:29); off: no such book, the world's book alone
  'verhalen-omusubi2': true, // Verhalen, De rollende rijstbal: the mice's song shown as a sung line ("Omusubi kororin, sutton ton!") and its second part, the neighbour, as a gentle story of its own right after it (Mark's mail of 11 Dec 2026: "moge de muizen omusubi kororin zingen (tekst zegt het) en het heeft een vervolg met een buurman. Die moeten we ook doen. Kiddy version"); off: the story as before, five stories on the shelf; live on Mark's "Live zetten" (reply to the digest, 14 Dec 2026), on bazibo.nl and in the store version after 1.19.2
  kamertje: true, // Kamertje verhuren / Dots and Boxes / Käsekästchen, a board game against the computer or together, in Bordspellen (Mark's chat of 12 Dec 2026, around 00:00: "bazibo. dots en boxes als spel. zet aub klaar"); live on Mark's "Top zo goed, mag live" (mail of 12 Dec 2026, 12:59)
  tafels: true, // Tafels / Times Tables / Einmaleins, a new game in Leren: the tables 1 to 10 without a clock, the child picks which, the dots and a helping sum after a miss, Draai shows 3 × 8 = 8 × 3 (#367; Mark's reply to the digest, 14 Dec 2026: "ja, laat maar een preview zien"); off: no tile; live with Tafelbord and Blikjes spuiten on Mark's "Leuk, maar kan het blikje vallen? Dan live." (mail of 15 Dec 2026, evening; the can falls since #450)
  'doku-meer': true, // Dogudoku and Picturedoku: once every free puzzle of a size has stars, fresh puzzles of that size for everyone, like the word games after their levels (#269; Mark's "Doe maar", reply to the digest of 14 Dec 2026, to "ook na de gratis levels een nieuwe puzzel?"); off: fresh puzzles stay the full version's; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  'tafels-vraag': true, // Tafels: its parental gate asks a written-out number to type in digits ("achtduizend vierhonderdzevenenvijftig") instead of a times sum, which a child practising the tables could answer (the proposal in the mail of 14 Dec 2026 on the Tafels preview; default "tafels-vraag ja", no answer meant ja); off: the times sum in words as everywhere; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  'verhalen-esopet': true, // Verhalen, the booklet Esopet: seven fables of the Middle Dutch fable book Esopet (about 1250) in our own words, a book of its own on the Boekenplank, two free (Mark's mail of 11 Dec 2026: "Esopet mag een eigen boekje hebben: Esopets fabelbundel"); live on Mark's "ja lage landen live en esopet live" (mail of 11 Dec 2026, 22:29); off: no Esopet book
  weetjes: true, // Weetjeskaarten / Dierenweetjes (Animal facts): a finite stack of fact cards a day on the Boekenplank, 30 animals at three ages, every fact with its source (#370; Mark's "ja, laat maar een preview zien, op boekenplank", reply to the digest of 14 Dec 2026); off: no tile; live on Mark's "Super, mag allemaal live" (mail of 15 Dec 2026, 10:06)
  uitleg: 'test', // Zo zit dat / That's How: explainer cards on the Boekenplank, three sets (Een huis bouwen, Je lijf, Van graan tot brood) at three ages, every fact with its source and an independent fact review (docs/plans/designs-2026-12.md part 1; Mark's defaults in #513); off: no tile
  kerst: true, // Kerstsfeer: a temporary Christmas layer, snow over the home screen and the menus (never a play screen), a garland, a snow cap on the logo, snow in Mijn tuintje, Settings › Kerstsfeer Aan / Uit; only in its weeks (js/kerst.js KERST_WINDOW) (Mark's mail of 13 Dec 2026: "Misschien ook een kerstlayer over alles maken? Is dat doable? Dus tijdelijk sneeuw etc"); off: nothing loads, the app exactly as before; live on Mark's "Verder mag kerst live" (mail of 13 Dec 2026, 22:28), on bazibo.nl and in store version 1.19.2
  'kunst-polish': true, // the art of every game but Verhalen looked at picture by picture and its real defects redrawn in our own style: the fish's floating tail, the hen's legs, the cheese's holes and more (Mark's mail of 11 Dec 2026: "Iets meer refined images … visje met zwevende staart", "alles langs mij laten passeren"; tools/kunst_shots.py, tests/kunst-golden.test.js); off: every picture exactly as before; live on Mark's "top, mag live . kunst live" (mail of 14 Dec 2026, 12:04), on bazibo.nl and in the store version after 1.19.2
  tafelstand: true, // Tafelstand / Table mode: in Paartjes, Vier op een rij, Kamertje verhuren and Dammen with two children together, a header button turns the turn panel 180 degrees to face the child whose turn it is, for two children facing each other across one tablet; the board never turns (#366, the speel123 lesson of 12 Dec 2026; Mark's "propose en dan test-preview", reply to the digest of 14 Dec 2026); js/tafelstand.js; off: no button, the panel as before; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  'groot-breed': true, // classroom displays, wider (#310; Mark's reply to the digest of 14 Dec 2026: "Ook zie ik soms dat er teveel ruimte aan weerszijden zit"): with 'groot-scherm' on a large touch screen, the home tiles fill the width, and in landscape the app is drawn as if on about 1100x620 instead of 1280x720 with menus 820 instead of 560 px wide; off: the large-screen tier exactly as before; phones and tablets never get it; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  'bubbels-stijl': true, // Bubbels in the house style: flat bubbles with their symbols on cream paper (the dark look its own paper), ink shooter and aim, the same game and levels (#278; Mark's "Als het kan, graag", reply to the digest of 14 Dec 2026); off: Bubbels exactly as before (glossy bubbles, sky, purple); live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  peuterregel: true, // Peuterregel / toddler rule: in a 3-5 question at most one choice that does not fit: Kralenketting two beads, Keukentje's "Wat hoort erbij?" the dish's own things and one more (#366, the speel123 lesson of 12 Dec 2026; Mark's "propose en dan test-preview", reply to the digest of 14 Dec 2026); js/peuter.js; off: every round exactly as before; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  'afval-de': true, // Afval sorteren the German way while the app speaks German: the Biotonne (brown), Altpapier, the Gelbe Tonne (yellow), Altglas, Restmüll and back to the shop, after the Umweltbundesamt (2026), so styrofoam packaging and a fruit net go into the Gelbe Tonne (#262; Mark's answer to the digest, 14 Dec 2026); off: the Dutch rules in every language, exactly as before; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  'woorden-de': true, // the word games in German, step 2 of German (#261; Mark's answer to the digest, 14 Dec 2026): Woordzoeker with German words (pictures and written words, in capitals, nothing with ä, ö, ü or ß) while the app speaks German; Letters, Zweedse puzzel, Slangetje's letters and Egeltje's words still wait (games.js DE_WORDS_READY); off: the word games hidden in German exactly as before; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  'woorden-de-2': true, // the rest of the word games in German (Mark's assignment of 16 Dec 2026): Letters, Zweedse puzzel (with German written clues for 8-10), Slangetje's letter levels and Egeltje's Woordjes with German words from our own German lexicon (games/letters/lexicon-de.js, about a thousand words, CC0; docs/reference/words-de.md), in capitals, with ä, ö, ü and ß as German's own letters (games/letters/alphabet.js; also Woordzoeker's umlaut words from 6-7 on); off: those games and parts hidden in German exactly as before, Woordzoeker a-z (games.js DE_WORDS_READY_2); live on Mark's "woorden-de-2 live" (mail of 16 Dec 2026)
  'woorden-fr': 'test', // the word games in French (Mark's assignment of 16 Dec 2026): Letters, Woordzoeker, Zweedse puzzel (with French written clues for 8-10), Slangetje's letter levels and Egeltje's Woordjes with French words from our own French lexicon (games/letters/lexicon-fr.js, about a thousand words, CC0; docs/reference/words-fr.md), in small letters with their accents (games/letters/alphabet.js); off: those games and parts hidden in French exactly as before (games.js FR_WORDS_READY)
  'kaart-de': true, // Kaartpuzzel: Germany with its 16 Länder and their capitals, a fact per Land, for a device whose language is exactly de-DE or de (never de-AT or de-CH), and in Ander land… (#263; Mark's answer to the digest, 14 Dec 2026); off: no Germany anywhere, the packs exactly as before; live on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, batch 2)
  voorlezen: 'test', // Voorlezen / Read aloud: Settings › Voor ouders › Voorlezen (behind the parental gate) puts a big speaker button on every game's how-to card, in a play screen's header (the line that says what to do) and beside a menu's explanation; Bazibo's own voice (sentences spoken in advance with Piper, web/voorlezen/, fetched only from the app's own files), else the device's own on-device voice; nothing is sent; Uit / Aan / Aan, meteen voorlezen (a day-care's request Mark forwarded on 15 Dec 2026: "cliënten willen graag zelfstandig de instructie horen", and his "Kunnen we dit maken, en afschermen in het ouder / setting portaal?"); off: nothing of it is built, a stored choice does nothing
  lachspiegel: true, // Lachspiegel / Funny Mirror, a new game in Creatief: the front camera bent by funny effects, nothing kept or sent, the camera only after the parental gate (Mark's mail of 12 Dec 2026: "Een speleltjes in Bazibo met een lachspeigel. Dus gebruik van camrea, geen foto's opslaan nog."; his "ja, laat maar een preview zien", 14 Dec 2026, #371); website only (meta.js webOnly): even once true never in the apps until a store release with the new iOS camera text; live on Mark's "Super, mag allemaal live" (mail of 15 Dec 2026, 10:06)
  speelplek: true, // Speelplek / Play Spot, a new game in Creatief: a calm open place without a goal (a house free; a garden and a street in the full version) where Blokje, Bol and Punt and the things are moved, opened, filled and dressed, day or night, everything kept on the device (#369, from the competitor analysis of 12 Dec 2026; Mark's "ja, laat maar een preview zien", 14 Dec 2026; his "Hoe staat het met het idee van een vrije speelplek?", 16 Dec 2026); on acceptance only until Mark's "live"; live on Mark's "Zeker goed voor nu … Mag live." (mail of 16 Dec 2026, 18:01)
  'speelplek-zon': true, // Speelplek: a tap on the sun in the sky (by night the moon) turns day into night and back, like the bar's button (Mark's mail of 17 Dec 2026, 13:04: "I think it would be nice if we click on the sun in the garden for it to turn night?"); off: the sky only a drawing, as before
  'speelplek-fijn': 'test', // Speelplek, Mark's mail of 17 Dec 2026, 19:49: the bar's day-and-night button as big as the back button (60 px, a 40 px sun or moon: "Wel mag je de light/dark-knop iets groter."); by night the fridge, the wardrobe, the door and the rest of what opens are as dark as the room (they stayed as bright as by day), while the open fridge is white and lit inside and a lamp or street lamp that is on keeps its light ("het koelkastraam kleurt mee?"); the car's doors swing open on their hinges at their front edge, the seats showing through the openings ("alsof er een kofferbak opengaat in plaats van de deuren"); off: all three exactly as before; on acceptance only until Mark's "live"
  groei: true, // Groeitegels / Grow Tiles, a new game in Puzzels right after Mollentuin (Mark's mail of 17 Dec 2026, 22:07/22:22: an easy merge-tiles game for kids, our own name and look): slide the board, two the same grow into one; 3-5 free (3 by 3, dots up to 8, never stuck), 6-7 and 8-10 on 4 by 4 with numbers up to 64 and 256; Stap terug always; live on Mark's "live, met kanttekening zie connect the dots" (mail of 21 Dec 2026, on the accept feedback of #500)
  codeer: true, // Code / Code / Code, a new game in Leren right after Egeltje (Mark's mail of 15 Dec 2026: "nog gewerkt aan ... Bazibo Code!"; the defaults of the analysis of 14 Dec 2026; moved out of Puzzels on his mail of 16 Dec 2026: "Het is voor mij learning of actie, niet echt een puzzel"): Egeltje walks the cards a child lays, four sets of twelve puzzles, Volgorde free; live on Mark's "live, met kanttekening zie connect the dots" (mail of 21 Dec 2026, on the accept feedback of #500)
  puntjes: true, // Verbind de puntjes / Connect the Dots, a new game in Leren right after Code (Mark's mails of 17 Dec 2026, 22:07 and 22:22): numbered dots (later letters and counting on in jumps) that make our own drawings, then coloured in with Kleurplaten's palette; 1 tot 10 (3-5) free; live on Mark's "live, met kanttekening zie connect the dots" (mail of 21 Dec 2026, on the accept feedback of #500)
  'puntjes-glad': true, // Verbind de puntjes: once a drawing is closed, its round parts (heart, scoop, cap, cat, wings, fish) drawn smooth instead of as a polygon, the joined line gone under it and the dots kept in light grey (Mark's mail of 21 Dec 2026, 21:20: "Connect the dots is bij een oplossing blokkerig. Dat mag smooth, met de dots in lichtgrijs.", his kanttekening on the game's live); off: exactly as before
  elastiek: true, // Elastiekjesbord / Rubber Band Board, a new game in Leren after Kralenketting (Mark's mail of 17 Dec 2026, 22:07/22:22): stretch rubber bands round the pins, free play and "Maak deze vorm na" rounds (3-5 free), gentle checks, never wrong; live on Mark's "live, met kanttekening zie connect the dots" (mail of 21 Dec 2026, on the accept feedback of #500)
  tekenles: true, // Leren tekenen / Learn to draw, a new game in Creatief: twenty drawings step by step (an example line that draws itself, then a dotted line to draw over, kind words, never "wrong"), then colouring in with Tekenen's bucket and brush and keeping it in Tekenen's album; six free (Mark's mail of 15 Dec 2026: "nog gewerkt aan bazibo draw!", the proposal of 14 Dec 2026 with its defaults: first as a game in Bazibo behind 'test', 20 drawings, 6 free); off: no tile; live on Mark's "ja, zet live" (16 Dec 2026), with the v2 drawings of #461
  'kralen-willekeurig': true, // Kralenketting: a Willekeurig card under every age's rounds (3-5, 6-7, 8-10), each press a new round of new strings for that age, the toddler rule included; 3-5 free like its rounds, 6-7 and 8-10 with the full version (Mark's mail of 15 Dec 2026: "Randomizer op kralenketting?"); off: the one Willekeurig card for the last age, full version only, as before; live on Mark's "go live" (digest answer of 17 Dec 2026)
  'klok-kunst': true, // Klok kijken: the pictures redrawn (Mark, 16 Dec 2026: "Wel speelde ik net Telling Time. Die images zijn wat simplistisch. Kun je samen met agy kijken?"): a fuller alarm clock with dots and pills for the minutes, 12, 3, 6 and 9 bigger, hands that differ in shape as well as colour (a short wide orange leaf, a long slim blue arrow), small answer clocks without bells and with bigger numbers, seven daily-rhythm scenes on a disc coloured by the time of day, the menu pictures, digital clock, alarm clock and strip of the day in the same outlines (web/games/klok/klok-kunst.js); off: every picture exactly as before; live on Mark's "Fix die drie en mag live." (mail of 17 Dec 2026, 07:55, after the dog's lead, the banana and the slippers were redrawn), the home tile the redrawn alarm clock with it
  'dogudoku-6plus': true, // Dogudoku from 5: the game for 5-10 (Leeftijden: shown for a parent's 3-5 with its 5×5 only, like Klok kijken's 5-10), the 4×4 with bushes no longer offered (no 4×4 puzzles and no random 4×4 card in its list), the list starts at 5×5 ("vanaf 5 jaar"), and the free part stays 10 puzzles from 5×5 up (five 5×5, three 6×6, one 7×7, one 8×8; puzzles.json `free6plus`); stars earned on a 4×4 stay in the save (Mark's chat of 16 Dec 2026: "Dogudoku is nu vet verwarrend. Age 3+. Geen enkel kind snapt dat.", and on dropping the 4×4: "Ja, de grotere borden zijn leuk. Die zeker niet weghalen."); off: everything as before, 3-10 with the 4×4; live on Mark's "Goed maar 5x5 mag vanaf 5. Mag live" (mail of 16 Dec 2026)
  schuif: true, // Schuifpuzzel / Sliding Puzzle, a new game in Puzzels right after Legpuzzel (Mark's mail of 17 Dec 2026, 22:07): our own pictures (Legpuzzel's scenes) in 3 by 3 or 4 by 4, every shuffle solvable, the eye shows the whole picture, the light bulb rings the next piece; 3-5 free; live on Mark's mail of 22 Dec 2026 ('Woordpuzzels idd leuk! Live . Schuifpuzzels live')
  'picturedoku-4plus': 'test', // Picturedoku from 4: the 4×4 says "vanaf 4 jaar" and the game is 4-10 (Leeftijden, ages.js FLAG_AGES), and three very easy 4×4 starters (2 to 4 empty squares, free, puzzles.json ids 61-63 `starter`, made by tools/gen-picturedoku.mjs) come first in the 4×4 list, so 13 of 63 are free; the 60 puzzles keep their ids and stars (the default announced to Mark in the digest of 17 Dec 2026: "build as preview"); off: everything as before, 3-10, the starters never shown, 10 of 60 free; on acceptance only until Mark's "live"
  'woordzoeker-willekeurig': true, // Woordzoeker: a Willekeurig card at the end of every age's puzzles (4-5, 6-7, 8-10, 9-10), each press a new puzzle of that age, 4-5 free like its puzzles (across and down, three picture words), the rest with the full version (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md part 4, step 1 of its order; Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook voor de jongste, nu zijn ze alleen 8+"); off: the one Willekeurig card for the last age, full version only, as before; live on Mark's mail of 22 Dec 2026 ('Woordpuzzels idd leuk! Live . Schuifpuzzels live')
  'zweeds-willekeurig': true, // Zweedse puzzel: a Willekeurig card at the end of every age's minis (4-5, 6-7, 8-10), each press a new mini of that age, 4-5 free like its minis (two words of three letters), the rest with the full version (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md part 4, step 1 of its order; Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook voor de jongste, nu zijn ze alleen 8+"); off: the one Willekeurig card for the last age, full version only, as before; live on Mark's mail of 22 Dec 2026 ('Woordpuzzels idd leuk! Live . Schuifpuzzels live')
  'verstop-willekeurig': 'test', // Verstoppertje: a Willekeurig card at the end of every age's rounds (3-4, 4-6, 5-7), each press a new round of that age in a new place, 3-4 free in the garden like its rounds, the rest with the full version (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md part 4, step 1 of its order; Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook voor de jongste, nu zijn ze alleen 8+"); off: the one Willekeurig card for the last age, full version only, as before; on acceptance only until Mark's "live"
  'doolhof-willekeurig': 'test', // Egeltje: a Willekeurig card at the end of every age's rounds of each kind (4-5, 5-6, 6-8), each press a new garden of that age, 4-5 free like its rounds, the rest with the full version (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md part 4, step 1 of its order; Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook voor de jongste, nu zijn ze alleen 8+"); off: the one Willekeurig card for the last age, full version only, as before; on acceptance only until Mark's "live"
  'picturedoku-willekeurig': 'test', // Picturedoku: each size's Willekeurig card at the end of its puzzles, named by its age (3-5, 6-7, 8-10); the 4×4's a very easy 4×4 (13 to 11 pictures given, generate.js 's4e') and free like the free 4×4s, the 6×6's and 9×9's as before (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md part 4, step 1 of its order; Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook voor de jongste, nu zijn ze alleen 8+"); off: the cards of before (the 4×4's as hard as its puzzles, open only in the full version or once the free 4×4s have stars); on acceptance only until Mark's "live"
  'legpuzzel-willekeurig': 'test', // Legpuzzel: under the sizes a Willekeurig card per age (3-5, 6-7, 8-10), each press a random picture in a random size of that age (3-5: 9 or 16 pieces, free in the free pictures; 6-7: 30 or 48, 8-10: 48 or 60, full version) (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md part 4, step 1 of its order; Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook voor de jongste, nu zijn ze alleen 8+"); off: no cards, the menu as before; on acceptance only until Mark's "live"
  'schenken-willekeurig': 'test', // Limonade: a Willekeurig card at the end of every age's levels (3-5, 6-7, 8-10), each press a new level of that age with the kinds of one of its menu levels, 3-5 free and never harder than its first nine levels (rules.js randomLevel), the rest with the full version (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md part 4, step 1 of its order; Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook voor de jongste, nu zijn ze alleen 8+"); off: no cards, the menu as before; on acceptance only until Mark's "live"
});

/** The value that shows a flag in the test builds only (see above). */
export const TEST = 'test';

/** Whether game `id` (or a part) is shown: every game is, unless its flag is false, or 'test' (off
 *  until resolveFlags turned it on for a test build). Any other value is off too (fail closed). */
export const released = (id, flags = RELEASE) => {
  const v = Object.prototype.hasOwnProperty.call(flags, id) ? flags[id] : undefined;
  return v === undefined || v === true;
};

/** The flags of this page: each 'test' flag on when `testOn` (main.js's TEST_ON: a test build on the
 *  acceptance host) is exactly true, else off; the rest as they are. */
export function resolveFlags(flags = RELEASE, testOn = false) {
  const out = {};
  for (const [k, v] of Object.entries(flags)) out[k] = v === TEST ? testOn === true : v;
  return Object.freeze(out);
}

/** The names of the flags set to 'test'. */
export const testFlags = (flags = RELEASE) => Object.keys(flags).filter((k) => flags[k] === TEST);

let current = RELEASE;
// The red marks of the acceptance site (Mark, 18 Dec 2026: "een goed idee om op accept pages een rode border met css te
// maken voor geteste features, zodat we niets vergeten"): on only where the 'test' flags are on, with exactly the same
// TEST_ON (main.js useFlags(RELEASE_FLAGS, TEST_ON); store-links.js on the parents' pages). Everywhere players are it
// stays false, and markShownBy() and markTest() then touch nothing. The look is tools/test-marks.css, copied into the
// acceptance copy only (tools/stage-accept.sh; docs/reference/release-flags.md#red-marks-on-acceptance).
let marks = false;
/** main.js: the flags of this page (RELEASE, or with ?test the smoke test's own on top), and `testOn` (TEST_ON, the same
 *  value resolveFlags got): the red marks on the acceptance site only when it is exactly true. */
export function useFlags(flags, testOn = false) {
  current = flags && typeof flags === 'object' ? flags : RELEASE;
  marks = testOn === true;
}
/** Whether a game or a part of one is on for players now (the flags main.js set, else RELEASE). */
export const isOn = (id) => released(id, current);

/** Whether this page shows the red marks (the acceptance site; never where players are). */
export const testMarks = () => marks;

/** Sets the red mark of `el` to `flags` (none: no mark). The one place that writes `data-test-flag`. */
function setMark(el, flags) {
  if (!marks || !el?.dataset) return;
  if (flags.length) el.dataset.testFlag = flags.join(' ');
  else delete el.dataset.testFlag;
}

/**
 * The red mark on the acceptance site: `el` is shown only because a flag set to 'test' in RELEASE is on. `shown(on)` is
 * the check that decides whether `el` is there (with `on`: isOn, or isOn with flags taken off); each 'test' flag
 * without which it would not be shown is named in `data-test-flag` (shown by either of two: both), and an element that
 * no longer depends on one (a language changed) loses its mark. Nowhere but the acceptance site does this do anything. Returns `el`.
 */
export function markShownBy(el, shown) {
  if (!marks || !el) return el;
  if (!shown(isOn)) return setMark(el, []), el;
  const tests = testFlags(RELEASE).filter((f) => isOn(f));
  const without = (off) => (id) => !off.includes(id) && isOn(id);
  // each flag it needs; or, shown by either of two (Settings' code block), every one that alone would show it
  let flags = tests.filter((f) => !shown(without([f])));
  if (!flags.length && !shown(without(tests))) flags = tests.filter((f) => shown(without(tests.filter((x) => x !== f))));
  setMark(el, flags);
  return el;
}

/** markShownBy for the plain case: `el` exists only while flag `flag` is on (a falsy `flag`: no mark). Returns `el`. */
export const markTest = (el, flag) => markShownBy(el, (on) => !flag || on(flag));

/** Settings' tiles: a tile takes the mark of the element it presses (or a block around it). */
export function copyMark(from, to) {
  if (!marks || !to) return to;
  const f = from?.closest?.('[data-test-flag]')?.dataset.testFlag;
  setMark(to, f ? f.split(' ') : []);
  return to;
}

/** On a parents' page: shows each `data-release` block of a released game; the rest stay hidden. A
 *  `data-release-off` block is the other way round: what the page says while that flag is off (the
 *  privacy pages: the app that counts no code, #174), hidden once it is on. It ships visible. */
export function showReleased(doc, flags = RELEASE) {
  if (!doc) return 0;
  let shown = 0;
  for (const el of doc.querySelectorAll('[data-release]')) {
    el.hidden = !released(el.dataset.release, flags);
    if (!el.hidden) shown += 1;
    // the acceptance site (useFlags with TEST_ON): a block shown because of a 'test' flag gets the red mark
    setMark(el, !el.hidden && RELEASE[el.dataset.release] === TEST ? [el.dataset.release] : []);
  }
  for (const el of doc.querySelectorAll('[data-release-off]')) el.hidden = released(el.dataset.releaseOff, flags);
  return shown;
}
