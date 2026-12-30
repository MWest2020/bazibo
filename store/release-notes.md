# Release notes ("Wat is er nieuw" / "What's new")

The text that goes with each store release, Dutch and English. Google Play allows 500 characters
per language. It is uploaded with the release (the Play API's `releaseNotes`), not by
`fastlane android metadata`. The App Store's "What's New" comes from here too, from the second
iOS version on (the first version has none). Newest first. Only what a child or parent sees in
the app; web-only changes (the website's code card, the acceptance site) stay out.

## 1.23.0 (version code 28, 30 Dec 2026; iOS 1.23.0)

Mark's mail of 30 Dec 2026, 09:05 UTC, replying to "Bazibo winkelversie 1.23.0 … Antwoord: 1.23 ja": "Bazibo laatste
versie live." Built from `production` 4816f705 (promote run 52677361429, bz-golive50: Tegeltjes live), what bazibo.nl
players have since 30 Dec 2026, so everything that went live after 1.22.0 (652bffa3) is in: Rusttafel and Flipperkast
(#590), Groeiend plantje of diertje (#613), the farm games Eieren rapen, Trekkerroute, Wie hoort bij wie?, Speelplek's
farm and Spelletjes kiezen for parents (#625), Dieren voeren, Moestuin, Boerderijgeluiden and Eieren rapen's counting with
numerals and words (#648), Rustige sneeuw on every platform (#644, the snow rests after a minute without a touch),
Verhaalreis's picture books on the Boekenplank (#651) and Tegeltjes in Puzzels (#664), with the Android vitals fixes
(#632: the WebView's metrics opt-out and no Safe Browsing of our own pages; #633: a fresh start when the WebView's renderer
is gone). 69 games for players (59 in 1.22.0). Nothing on `'test'` is in the apps (`tools/check-no-test-build.mjs`; the
AAB's `release.js` is production's byte for byte). The store listing check: the count (over 65), the promotional text and
the new games in all six descriptions (shorter lines elsewhere to stay within 4000), and new screenshots from production
4816f705 in five languages (scene 5 Dieren voeren and scene 6 a Verhaalreis picture book in the place of Kleurenkermis and
Tekenen; the home screen with the new tiles). Prices unchanged since 25 Dec 2026. Data safety and App Privacy unchanged
(as since 1.19.2: the code count only, no tracking, nothing about the child; no new address, flag or native permission).
The notes below were proofread by agy (Gemini, a second model) on 30 Dec 2026. The App Store's "What's New" is the same
without the Android line.

- Google Play: the AAB (version code 28, sha256 1548ccb0…, signed with the upload key) to internal (completed) and
  production, **staged at 20 %** (docs/release.md section 6; haltable), with the six notes and the six listings' texts and
  phone, 7" and 10" screenshots, in one edit (08512172053555097123), committed with `ERROR_IF_IN_REVIEW` once a dry run of
  the same edit had validated; nothing was in review before it. Read back: production 1.23.0 `inProgress` 0.2 and
  IN_REVIEW, 1.22.0 `completed` and PUBLISHED for the other users; internal 1.23.0 PUBLISHED. The watcher `bz-1230-watch`
  publishes the partner APK once Play says PUBLISHED and completes the rollout to everyone 24 hours later, unless 1.23.0
  was halted.
- App Store: iOS build 17.1 (ios run 52724354263 from 4816f705, VALID), version 1.23.0
  (bcce40b8-fc63-4ee0-9278-588fdccdbd36) with the six "What's New" texts, the new descriptions and promotional texts, the
  96 new iPhone 6.9" and iPad 13" screenshots, review notes (1.22.0's Guideline 1.3 answers first, then what is new in
  1.23.0) and a fresh review code (`app-review-1.23.0`); submitted for App Review through the API (review submission
  a9f5373b-b5cf-4e58-afab-eb7a8b5ab9ce, WAITING_FOR_REVIEW); nothing else was in review. Release after approval
  (`AFTER_APPROVAL`).
- The partner APK follows (`store/1.23.0` on 4816f705, partner-apk.yml run 52742376204, the draft).
- Google Play approved it the same day: production 1.23.0 PUBLISHED on 30 Dec 2026, 13:18 CET (12:18 UTC), for 20 % of
  users (`inProgress` 0.2, read back); `bz-1230-watch` published the partner release `partner-1.23.0` as Latest
  (partner-apk.yml run 52748410138) and completes the rollout from 31 Dec 2026, 13:18 CET.

nl-NL:

> Nieuw: zes boerderijspellen (Dieren voeren, Eieren rapen, Wie hoort bij wie?, Boerderijgeluiden, Moestuin en Trekkerroute) en de boerderij in Speelplek. Prentenboeken op de Boekenplank, met een vraag op elke bladzijde. Ook nieuw: Tegeltjes, Flipperkast en de Rusttafel. Voor ouders: zet losse spellen aan of uit. In de leerspellen groeit een plantje of diertje mee. Op Android: minder vastlopers.

en-GB:

> New: six farm games (Feed the Animals, Collect the Eggs, Who Belongs to Whom?, Farm Sounds, Vegetable Garden and Tractor Route) and a farm in Play Spot. Picture books on the Bookshelf, with a question on every page. Also new: Tiles, Pinball and the Calm Table. For parents: switch individual games on or off. In the learning games, a little plant or animal grows as you play. On Android: fewer freezes.

en-US:

> New: six farm games (Feed the Animals, Collect the Eggs, Who Belongs to Whom?, Farm Sounds, Vegetable Garden, and Tractor Route) and a farm in Play Spot. Picture books on the Bookshelf, with a question on every page. Also new: Tiles, Pinball, and the Calm Table. For parents: turn individual games on or off. In the learning games, a little plant or animal grows as you play. On Android: fewer freezes.

de-DE:

> Neu: sechs Bauernhofspiele (Tiere füttern, Eier sammeln, Wer gehört zu wem?, Bauernhofgeräusche, Gemüsegarten und Traktorweg) und ein Bauernhof in der Spielecke. Bilderbücher im Bücherregal, mit einer Frage auf jeder Seite. Auch neu: Plättchen, Flipper und der Ruhetisch. Für Eltern: einzelne Spiele ein- oder ausblenden. In den Lernspielen wächst eine Pflanze oder ein Tier mit. Unter Android: weniger Hänger.

fr-FR:

> Nouveau : six jeux de la ferme (Nourrir les animaux, Ramasser les œufs, Qui va avec qui ?, Les bruits de la ferme, Potager et Chemin du tracteur) et une ferme dans le Coin de jeu. Des albums dans la Bibliothèque, avec une question à chaque page. Et aussi : Tuiles, Flipper et la Table calme. Pour les parents : afficher ou masquer chaque jeu. Une plante ou un animal grandit dans les jeux éducatifs. Sur Android : moins de blocages.

es-ES:

> Novedades: seis juegos de granja (Dar de comer a los animales, Recoger los huevos, ¿Quién va con quién?, Sonidos de la granja, Huerto y Ruta del tractor) y una granja en el Rincón de juego. Libros ilustrados en la Biblioteca, con una pregunta en cada página. Además: Fichas, Pinball y la Mesa tranquila. Para adultos: mostrar u ocultar cada juego. En los juegos educativos crece una planta o un animalito. En Android: menos bloqueos.

## 1.22.0 (version code 27, 25 Dec 2026; iOS 1.22.0)

Mark's mails of 25 Dec 2026, 11:26-11:30 CET: "android ja. Ook appstore apple", "Ok. Mag allemaal live dan." (the US
explained per item), "Ja, mag toestemming." (Kids category) and "Ja, voor vs mag dat. Eu 1 euro." Built from `production`
652bffa3 (`prod/2026-12-25T163034Z`, promote run 51814745497, bz-golive43: en-us, app-vraag-ouder and app-code-link live),
which carries the home screen in eleven sections and a parent's own order (bz-golive42), Glijhockey's speeds by age,
Czech, Swedish and Turkish, the one-code line, and on Android also Zoek de verschillen and Voorlezen (both new there since
1.21.0). In the apps a child at a padlock now sees only "Vraag een ouder" (no price before the gate, which asks a number
written out in words), and where a code is, "Zie welke apps" opens westerweel.work/code/ behind the gate (#540).

- Google Play: version code 27 to internal and production (full rollout) in one edit (14898961994462857692), committed
  with `ERROR_IF_IN_REVIEW` once Play had finished reviewing the listing changes of the same evening; before it the six
  listings (nl-NL, en-GB new with the British text, en-US now `store/listing-en-us.md`, de-DE, fr-FR, es-ES) got the new
  screenshots (from production 262fd2c, the eleven sections) and their texts, one edit each. The notes below, nl-NL,
  en-GB, en-US, de-DE, fr-FR, es-ES, the Android line at the end; proofread by agy (Gemini, a second model) on 25 Dec 2026
  (all changed a little). Play prices: US $0.99 (was $1.09), € 1,00 in every euro region (already).
- App Store: iOS build 16.1 (ios run 51815772211, VALID), version 1.22.0 (c1314be1-b09f-454e-87c2-a3b28bd1b4f2) with an
  en-GB localization next to en-US (US text), the six "What's New" texts (the same without the Android line), the new
  iPhone and iPad screenshots, review notes on the gate path, the number question and the link behind the gate, a fresh
  review code (`app-review-1.22.0`), and `kidsAgeBand` SIX_TO_EIGHT ("Made for Kids", ages 6-8; once approved it cannot be
  undone); submitted for App Review (review submission 597c2854-6165-452f-9f27-7ad95d100e7a, WAITING_FOR_REVIEW); nothing
  else was in review. App Store prices: $0.99 in the US (now the base territory), € 1,00 in the 25 euro territories
  (was € 0,99), every other territory as before.
- The partner APK follows (`store/1.22.0`, partner-apk.yml); the watcher `bz-1220-watch` publishes it once Play says
  PUBLISHED.
- App Store, again: App Review asked the Kids-category Guideline 1.3 questions and Mark's account took 1.22.0 out of
  review on 28 Dec 2026 (DEVELOPER_REJECTED). On Mark's mail of 28 Dec 2026, 20:31 CET ("Opnieuw indienen, als je dit
  soort dingen kan doen, altijd doen." and "De store teksten mogen geüpdatet worden.") the same build 16.1 went back to
  review through the API (review submission debc9763-61f6-4051-a9a3-e6cd11961163, WAITING_FOR_REVIEW), with review
  notes that answer 1.3 first (no third-party analytics or ads, nothing shared with third parties, the code check as the
  one request with data, the purchase through Apple, links and the purchase only behind the gate), and in nl-NL, en-US
  and en-GB the promotional text about the eleven sections (it still named the news of 1.21.1) and "links out of the
  app" next to buying in the description (`store/listing-nl.md`, `listing-en-us.md`, `listing-en.md`). A featuring
  nomination for 1.22.0 (APP_ENHANCEMENTS, a6d69788-10ac-4604-8afb-adfa35b8bb1b) went in through the API the same
  evening.

nl-NL:

> Nieuw: het beginscherm in elf onderdelen, zoals Rekenen, Taal, Wereld en Dit ben ik. Bij Instellingen › Voor ouders kies je welke onderdelen zichtbaar zijn en in welke volgorde. Glijhockey heeft een snelheid per leeftijd. Bazibo spreekt nu ook Tsjechisch, Zweeds, Turks en Amerikaans Engels. Tikt je kind op een slotje, dan staat er alleen 'Vraag een ouder': de prijs komt pas na de vraag voor ouders. Ook nieuw op Android: Zoek de verschillen en Voorlezen (als optie).

en-GB:

> New: the home screen in eleven sections, such as Numbers, Words, Our world and All about me. In Settings › For parents, you choose which sections appear and in what order. Glide Hockey has a speed for each age. Bazibo now also speaks Czech, Swedish, Turkish and American English. When your child taps a padlock, it only says 'Ask a parent': the price isn't shown until after the question for parents. New on Android too: Spot the Difference and Read aloud (optional).

en-US:

> New: the home screen in eleven sections, such as Numbers, Words, Our world, and All about me. In Settings › For parents, you choose which sections appear and in what order. Glide Hockey has a speed for each age. Bazibo now also speaks Czech, Swedish, Turkish, and American English. When your child taps a padlock, it only says “Ask a parent”: the price isn’t shown until after the question for parents. New on Android too: Spot the Difference and Read aloud (optional).

de-DE:

> Neu: der Startbildschirm in elf Bereichen, etwa Rechnen, Wörter, Unsere Welt und Das bin ich. Unter Einstellungen › Für Eltern wählst du die sichtbaren Bereiche und ihre Reihenfolge. Gleithockey hat eine Geschwindigkeit pro Alter. Bazibo spricht nun auch Tschechisch, Schwedisch, Türkisch und amerikanisches Englisch. Tippt dein Kind auf ein Schloss, heißt es nur, Erwachsene zu fragen: Der Preis folgt erst nach der Elternfrage. Auch neu auf Android: Finde die Unterschiede und Vorlesen (optional).

fr-FR:

> Nouveau : l’écran d’accueil en onze rubriques, comme Nombres, Mots, Notre monde et Tout sur moi. Dans Réglages › Pour les parents, choisissez les rubriques affichées et leur ordre. Hockey glisse a une vitesse par âge. Bazibo parle désormais aussi tchèque, suédois, turc et anglais américain. Toucher un cadenas affiche seulement « Demande à un parent » : le prix n’apparaît qu’après la question pour les parents. Nouveau aussi sur Android : Jeu des différences et Lecture à voix haute (en option).

es-ES:

> Novedades: la pantalla de inicio en once secciones, como Números, Palabras, Nuestro mundo y Todo sobre mí. En Ajustes › Para madres y padres, eliges qué secciones se ven y en qué orden. Hockey deslizante tiene una velocidad por edad. Bazibo ya habla también checo, sueco, turco e inglés americano. Al tocar un candado, solo aparece «Pide a una persona adulta»: el precio se muestra solo tras la pregunta para adultos. También nuevo en Android: Busca las diferencias y Leer en voz alta (opcional).

## 1.21.1 (iOS, 23 Dec 2026)

Mark's mail of 23 Dec 2026, ~22:10, his answer to the digest ("Wil je ook een nieuwe iOS-versie? Antwoord dan 'ios ja'"):
"ios ja". Built from `production` after bz-golive37 (Zoek de verschillen live, Mark's "live") and bz-golive38 (Voorlezen
live as an option, off by default, Mark's "top. dan een post en het optioneel maken"): everything live on bazibo.nl since
iOS 1.20.1 (541d8da) is in: Schuifpuzzel, Zo zit dat, Glijhockey, Zoek de verschillen, the whole Boekenplank free,
Willekeurig per age in seven games, the fixed Verhalen pictures, Code's help, Egeltje's spikes, and Voorlezen (with its
voices in the app, `web/voorlezen/`, since the flag is `true`). Named 1.21.1, not 1.21.0: Android 1.21.0 (85390fb) has
neither Zoek de verschillen nor Voorlezen, so one version name stays one content. The App Store texts (description,
promotional text) and the iPhone and iPad screenshots were brought up to date for this version (store listing check). The
en-US, de-DE, fr-FR and es-ES notes were proofread by agy (Gemini, a second model) on 23 Dec 2026 (all four changed a
little). Android gets the same with 1.21.1 or later (version code 27 or higher).
Built from `production` f532a21 (prod/2026-12-24T013018Z, promote run 51482849738): iOS build 15.1 (ios run 51484048112,
VALID), App Store version 1.21.1 (45e0b746-1d09-46ff-8bc3-a71a7cab1d0d) with these five "What's New" texts, the new
descriptions and promotional texts, the 80 new screenshots (iPhone 6.7"/6.9" and iPad 13", five languages), review notes
on what is new (Voorlezen off by default, bundled audio, nothing sent) and a fresh review code (`app-review-1.21.1`);
submitted for App Review through the API on 24 Dec 2026 (review submission e7171306-803f-4862-bc73-b12ba8a803df,
WAITING_FOR_REVIEW); nothing else was in review. Apple approved it and 1.21.1 was released in the App Store on 24 Dec
2026, 06:37 UTC (Apple lookup). No Android 1.21.1 and no partner APK for it (iOS only, as 1.20.1).

nl-NL:

> Nieuw: Zoek de verschillen, Glijhockey (samen op één scherm of tegen Bol), Schuifpuzzel en Zo zit dat. Voorlezen, als je dat wilt: zet het aan bij Instellingen › Voor ouders, met een Nederlandse of een Vlaamse stem. Alles op de Boekenplank is nu gratis: alle Verhalen, Dierenweetjes en Zo zit dat. Willekeurig per leeftijd in zeven spellen, ook voor de jongsten. En mooiere plaatjes in Verhalen.

en-US:

> New: Spot the Difference, Glide Hockey (two players on one screen or against Ball), Sliding Puzzle, and That’s How. Read aloud, if you want it: a parent can turn it on in Settings › For parents to hear the game instructions. Everything on the Bookshelf is now free: all Stories, Animal facts, and That’s How. “Random” by age in several games, for the youngest kids too. And nicer pictures in Stories.

de-DE:

> Neu: Finde die Unterschiede, Gleithockey (zu zweit auf einem Bildschirm oder gegen Kugel), Schiebepuzzle und So geht das. Vorlesen, wenn du willst: Eltern können es unter Einstellungen › Für Eltern einschalten – dann wird die Anleitung in den Spielen vorgelesen. Alles im Bücherregal ist jetzt gratis: alle Geschichten, Tierwissen und So geht das. „Zufall“ nach Alter in mehreren Spielen, auch für die Jüngsten. Und schönere Bilder in den Geschichten.

fr-FR:

> Nouveau : Jeu des différences, Hockey glisse (à deux sur un seul écran ou contre Boule), Taquin et Comment ça marche. Lecture à voix haute, si tu le souhaites : un parent peut l’activer dans Réglages › Pour les parents pour entendre les explications des jeux. Toute la Bibliothèque est désormais gratuite : toutes les Histoires, les Fiches animaux et Comment ça marche. « Au hasard » selon l’âge dans plusieurs jeux, même pour les plus petits. Et de plus belles images dans les Histoires.

es-ES:

> Novedades: Busca las diferencias, Hockey deslizante (dos jugadores en una sola pantalla o contra Bola), Puzle deslizante y Así funciona. «Leer en voz alta», si quieres: una madre o un padre puede activarlo en Ajustes › Para madres y padres; así escucharás las explicaciones de los juegos. Ahora toda la Biblioteca es gratis: todos los Cuentos, las Curiosidades animales y Así funciona. «Al azar» según la edad en varios juegos, también para los más pequeños. Y dibujos más bonitos en los Cuentos.

## 1.21.0 (version code 26, 23 Dec 2026; Android only)

Mark's mail of 23 Dec 2026, 13:47, his answer to the digest ("Bazibo live: glijhockey live; willekeurig live (voor de vijf
overige spellen); android ja (voor de Android-update)"): "bazibo alles live." Built from `production` 85390fb7 (the promote
of #532, `prod/2026-12-23T161137Z`, promote run 51378083674): what bazibo.nl players have since 23 Dec 2026, so everything that went live after 1.20.0 (31607b3) is in:
Groeitegels, Code, Verbind de puntjes, Elastiekjesbord, Schuifpuzzel, Zo zit dat, Glijhockey, the whole Boekenplank free,
Willekeurig per age in seven games, the fixed Verhalen pictures, Code's help and Egeltje's spikes. Android version code 26
to internal and production (full rollout, like 1.20.0) in one Play edit (edit 09154121581357600853; IN_REVIEW, then PUBLISHED the same evening), nothing else in that edit, committed
with `ERROR_IF_IN_REVIEW`; nothing was in review on Play before it. No iOS 1.21.0 (Mark named Android only). The en-US,
de-DE, fr-FR and es-ES notes were proofread by agy (Gemini, a second model) on 23 Dec 2026 (en-US and es-ES changed, de-DE
and fr-FR OK). The partner APK follows (`store/1.21.0`, partner-apk.yml).

nl-NL:

> Nieuw: Glijhockey (samen op één scherm of tegen Bol), Schuifpuzzel, Zo zit dat, Groeitegels, Code, Verbind de puntjes en Elastiekjesbord. Alles op de Boekenplank is nu gratis: alle Verhalen, Dierenweetjes en Zo zit dat. Willekeurig per leeftijd, ook voor de jongsten, in Woordzoeker, Zweedse puzzel, Verstoppertje, Egeltje, Picturedoku, Legpuzzel en Limonade. En mooiere plaatjes in Verhalen.

en-US:

> New: Glide Hockey (two players on one screen or against Ball), Sliding Puzzle, That’s How, Grow Tiles, Code, Connect the Dots and Rubber Band Board. Everything on the Bookshelf is now free: all Stories, Animal facts and That’s How. Random by age, for the youngest kids too, in Word Search, Picture Crossword, Hide and Seek, Little Hedgehog, Picturedoku, Jigsaw and Lemonade. And nicer pictures in Stories.

de-DE:

> Neu: Gleithockey (zu zweit auf einem Bildschirm oder gegen Kugel), Schiebepuzzle, So geht das, Wachsende Plättchen, Code, Verbinde die Punkte und Gummibandbrett. Alles im Bücherregal ist jetzt gratis: alle Geschichten, Tierwissen und So geht das. Zufall nach Alter, auch für die Jüngsten, in Wortsuche, Schwedenrätsel, Verstecken, Kleiner Igel, Picturedoku, Puzzle und Limonade. Und schönere Bilder in den Geschichten.

fr-FR:

> Nouveau : Hockey glisse (à deux sur un seul écran ou contre Boule), Taquin, Comment ça marche, Tuiles qui poussent, Code, Relie les points et Planche à élastiques. Toute la Bibliothèque est désormais gratuite : toutes les Histoires, les Fiches animaux et Comment ça marche. « Au hasard » par âge, aussi pour les plus petits, dans Mots cachés, Mots fléchés en images, Cache-cache, Petit hérisson, Picturedoku, Puzzle et Limonade. Et de plus belles images dans les Histoires.

es-ES:

> Novedades: Hockey deslizante (dos jugadores en una sola pantalla o contra Bola), Puzle deslizante, Así funciona, Fichas que crecen, Código, Une los puntos y Tablero de gomas. Toda la Biblioteca es ahora gratis: todos los Cuentos, las Curiosidades animales y Así funciona. «Al azar» por edad, también para los más pequeños, en Sopa de letras, Crucigrama con dibujos, Escondite, Ericito, Picturedoku, Puzle y Limonada. Y dibujos más bonitos en los Cuentos.

## 1.20.1 (iOS only, #501)

The App Store purchase stays open after the app is closed (#501: since 1.19.x every iOS buyer was locked again at the
next start). Google Play is not affected and gets no 1.20.1. Prepared on 21 Dec 2026; submitted on Mark's "dan zsm, live naar
Apple Store" (mail of 21 Dec 2026). Built from `production` with the four games that went live the same day (Mark's "live, met
kanttekening zie connect the dots", #500): Groeitegels, Code, Verbind de puntjes and Elastiekjesbord, so the notes name them.
The added sentence in de, en, fr and es was proofread by agy (Gemini) on 21 Dec 2026.
Built from `production` 541d8da (promote run 50908165658): iOS build 14.1 (ios run 50909451142, VALID), App Store version
1.20.1 with these five "What's New" texts, review notes on the fix and a fresh review code (`app-review-1.20.1`), submitted
for App Review through the API on 21 Dec 2026 (review submission d58953ff-7efb-4198-bbca-8caab9eb2433, WAITING_FOR_REVIEW).
No Android 1.20.1 and no partner APK for it.

nl-NL:

> Opgelost: de volledige versie die je in de App Store kocht, blijft nu open, ook nadat je de app helemaal hebt gesloten. Was hij weer op slot? Open de app opnieuw. Blijft hij dicht, tik dan op een slotje en kies Aankoop herstellen. Vier nieuwe spelletjes: Groeitegels, Code, Verbind de puntjes en Elastiekjesbord.

en-US:

> Fixed: the full version you bought in the App Store now stays unlocked, even after you close the app completely. Was it locked again? Open the app again. If it stays locked, tap a padlock and choose Restore purchase. Four new games: Grow Tiles, Code, Connect the Dots, and Rubber Band Board.

de-DE:

> Behoben: Die im App Store gekaufte Vollversion bleibt jetzt freigeschaltet, auch nachdem du die App ganz geschlossen hast. War sie wieder gesperrt? Öffne die App noch einmal. Bleibt sie gesperrt, tippe auf ein Schloss und wähle Kauf wiederherstellen. Vier neue Spiele: Wachsende Plättchen, Code, Verbinde die Punkte und Gummibandbrett.

fr-FR:

> Corrigé : la version complète achetée sur l’App Store reste désormais débloquée, même après avoir complètement fermé l’appli. Elle s’est de nouveau verrouillée ? Rouvre l’appli. Si elle reste verrouillée, touche un cadenas et choisis Restaurer l’achat. Quatre nouveaux jeux : « Tuiles qui poussent », « Code », « Relie les points » et « Planche à élastiques ».

es-ES:

> Corregido: la versión completa que compraste en el App Store ahora permanece desbloqueada, incluso después de cerrar la app del todo. ¿Se volvió a bloquear? Abre la app de nuevo. Si sigue bloqueada, toca un candado y elige Restaurar la compra. Cuatro nuevos juegos: «Fichas que crecen», «Código», «Une los puntos» y «Tablero de gomas».

## 1.20.0 (version code 25, 18 Dec 2026; iOS 1.20.0)

Mark's mail of 18 Dec 2026, 16:10, answering "bazibo stores ja": "En ja, de laatste versie mag door, inclusief een
partner-apk bouw en een mailtje naar tygo." Built from `production` 31607b3 (`prod/2026-12-18T111148Z`, #492 "vanaf 3 jaar";
what bazibo.nl players have), so Tafels, Français and Español, the play time with the hourglass and "vanaf 3 jaar" are in.
Android version code 25 to internal and production (full rollout) in one Play edit with the fr-FR and es-ES listing
(#478); iOS 1.20.0, the version prepared on 17 Dec 2026 (#479), with the new build from the same commit, submitted for
App Review. Earlier 1.20.0 builds from fd0b117 (AAB code 25 never uploaded, iOS build 12.1) never reached a store.

The fr-FR and es-ES notes below were proofread by agy (Gemini, a second model) on 18 Dec 2026; the first wording had not
been. On Google Play the corrected texts replaced the first ones in edit 16254205291388236968 (18 Dec 2026): only the
fr-FR and es-ES `releaseNotes` of the completed release [25] on production and internal, nothing else, committed with
`ERROR_IF_IN_REVIEW`. **iOS 1.20.0 keeps the first fr/es wording**: it was WAITING_FOR_REVIEW and a version in review is
never pulled for this. The next iOS version sets its French and Spanish "What's New" from this file (its own notes),
never from what App Store Connect carries over from 1.20.0.

nl-NL:

> Nieuw: Tafels oefenen, ook met Tafelbord en Blikjes spuiten. Bazibo spreekt nu ook Frans en Spaans: kies je taal bij Instellingen. Voor ouders: een speeltijd met een rustig zandlopertje. Bazibo is er vanaf 3 jaar, voor kinderen van alle leeftijden.

en-US:

> New: practise the times tables, also with Times board and Can splash. Bazibo now speaks French and Spanish too: pick your language in Settings. For parents: a play time with a calm little hourglass. Bazibo is from age 3, for kids of all ages.

de-DE:

> Neu: das Einmaleins üben, auch mit Einmaleins-Brett und Dosen spritzen. Bazibo spricht jetzt auch Französisch und Spanisch: Wähl deine Sprache in den Einstellungen. Für Eltern: eine Spielzeit mit einer ruhigen kleinen Sanduhr. Bazibo ist ab 3 Jahren, für Kinder jeden Alters.

fr-FR:

> Nouveau : les tables de multiplication, avec notamment « Plateau des tables » et « Arrose les canettes ». Bazibo parle maintenant français et espagnol : choisis ta langue dans les Réglages. Pour les parents : un temps de jeu calme avec un petit sablier. Bazibo, c’est dès 3 ans, pour les enfants de tous âges.

es-ES:

> Novedad: las tablas de multiplicar, también en «Tablero de multiplicar» y «Moja las latas». Bazibo ya habla francés y español: elige tu idioma en Ajustes. Para madres y padres: un tiempo de juego tranquilo con un pequeño reloj de arena. Bazibo, a partir de los 3 años, para niños y niñas de todas las edades.

## 1.19.2 (version code 24, 14 Dec 2026; iOS 1.19.2)

Rebuilt on 14 Dec 2026 from `production` e6971ab (#399: Kerstsfeer as Mark asked in his mail of 13 Dec 2026, 20:22:
"Sneeuw mag iets duidelijker en kan het blijven liggen zolang het scherm open is? Slinger mogen iets lager aan de
zijkanten. En een kerstboom op de achtergrond."; promote run 49281899414, `prod/2026-12-14T121545Z`, verify-production
49284553653 green): clearer snow, snow that settles on the home screen, the garland lower toward the sides, a
Christmas tree behind the home screen. Version code 24 rebuilt from e6971ab (AAB sha256 b49688e5…3412, upload key
8A:B3…02:02), iOS build 10.2 (ios run 49271693091, second attempt after a runner-capacity cancel, VALID in App Store
Connect); the 69b4ac7 builds (AAB f9445420…7216, iOS 9.1) were never sent. The tag `store/1.19.2` moved to e6971ab and
the partner draft of 69b4ac7 was deleted (never published) and made again from e6971ab (partner-apk run 49285625073, versionCode 1000024). The store notes below are unchanged (they already say "sneeuw en kerstversiering").

Before that: built from `production` 69b4ac7 (the merge of #395, the Kerstsfeer flag `kerst: true`, Mark's mail of 13 Dec 2026,
22:28: "Verder mag kerst live"; promote run 49172585986, `prod/2026-12-13T222837Z`, verify-production green), on top of 0dc83c9 (the merge of #388, promoted on Mark's "Ingevuld." of 13 Dec
2026, 19:49: Play Data safety and App Store App Privacy filled in with the answers in `store/forms.md`). The changes
since 1.19.1: `app-code-tellen` and `app-code-ios` are on, and so is `kerst`. In the Android app a code a parent
already has is counted (one request to our own server with the code and a random install number); the iPhone and
iPad app takes such a code too, behind the parental gate, counted the same way. Kerstsfeer: snow and Christmas
decorations from 13 December to 6 January; parents can switch it off in Settings › Kerstsfeer. The first 1.19.2 builds from
0dc83c9 (Android version code 24 never uploaded, iOS build 8.1 never attached) were replaced before any went to a
store: version code 24 rebuilt from 69b4ac7 (AAB sha256 f9445420…7216, upload key 8A:B3…02:02), iOS build 9.1 (ios run
49170036441, dispatched with ref 69b4ac7 right after the merge, VALID in App Store Connect). The tag `store/1.19.2` moved to 69b4ac7, and the partner draft of 0dc83c9 was
deleted (never published) and made again from 69b4ac7 (partner-apk run 49172748936, versionCode 1000024). The watcher `bz-1192-watch` on the agent host submits each store; no version in review is cancelled or replaced.

Google Play: once production 1.19.1 is PUBLISHED (still in review on 13 Dec 2026), one edit with the AAB, internal and
production completed at 100 % like 1.19.1, committed with `ERROR_IF_IN_REVIEW`. App Store: Apple approved 1.19.1 on
13 Dec 2026 (READY_FOR_SALE), so version 1.19.2 with build 10.2, these notes and the review notes from `store/forms.md`
(the code text and a review code), release after approval, automatically, goes in as soon as the App Review code is
minted. That mint runs on the cluster through jumpy, which is off for about two days from 13 Dec (Mark); there is no
route without jumpy that stays read-only, so the iOS submission waits for it.
After Apple approves 1.19.2, `app-code-ios-site` goes on (#388, step 6).
The same notes go to both stores (coordinator's wording, 13 Dec 2026). On Android a code already worked since 1.17;
the note is still true there.

nl-NL:

> Kerstsfeer: tot 6 januari sneeuw en kerstversiering; uitzetten bij Instellingen.
> Heb je al een code van de website? Die werkt nu ook in de app.

en-US:

> Christmas look: snow and Christmas decorations until 6 January; switch it off in Settings.
> Already have a code from the website? It now works in the app too.

de-DE:

> Weihnachtszauber: bis zum 6. Januar Schnee und Weihnachtsschmuck; ausschalten in den Einstellungen.
> Hast du schon einen Code von der Website? Der funktioniert jetzt auch in der App.

## 1.19.1 (version code 23, 13 Dec 2026; iOS 1.19.1)

Built from `production` 60dc766 (#382's corrected Verhalen pictures with the mice as before, #386), on Mark's
"verhalen correctie alles goed behalve de muizenarmen. die waren voor eigenlijk beter. zsm naar store" (13 Dec
2026, ~14:00). The only change a child or parent sees since 1.19.0: the Verhalen pictures (Kerstsfeer #383 is on
`'test'`, off in the apps; `app-code-tellen` and `app-code-ios` stay `'test'`).

Google Play: Play edit 15225114202867293506 (13 Dec 2026: the AAB, internal and production completed at 100 %, like 1.19.0,
these notes; no listing change; committed with `ERROR_IF_IN_REVIEW`). App Store: on Mark's "apple nu" (13 Dec 2026,
~14:15) the review submission of 1.19.0 (5d277344-4263-4a57-87a2-c6a0cc6ae543) was cancelled and the same App Store
version (64899725-6108-4150-b520-1356e09bfbf4) became 1.19.1 with build 7.1 (ios run 49119917319), review
submission 1afd48bd-689c-46a8-8081-a18cc9b8fa86; release after approval, automatically.

nl-NL:

> Gecorrigeerde tekeningen in Verhalen: bij Het Ros Beiaard zitten de broers nu echt op het paard, Lotte kijkt uit een raam in de muur van de boerderij, en nog veel meer plaatjes kloppen nu beter.

en-US:

> Corrected pictures in Stories: in Beiaard, the Magic Horse the brothers now really sit on the horse, Lotte looks out of a window in the farmhouse wall, and many more pictures fit better.

de-DE:

> Korrigierte Bilder in Geschichten: In „Das Ross Beiaard“ sitzen die Brüder jetzt wirklich auf dem Pferd, Lotte schaut aus einem Fenster in der Wand des Bauernhofs, und viele weitere Bilder passen jetzt besser.

## 1.19.0 (version code 22, 13 Dec 2026; iOS 1.19.0)

Built from `production` e2240ac (what bazibo.nl players have since 12 Dec), not from main: the parts
still on `'test'` there stay off in the apps too, among them `app-code-tellen` and `app-code-ios` (no
code counting in the Android app and no code entry in the iOS app until Mark confirms Data safety and
App Privacy). Since 1.18.0: Kamertje verhuren (#359, #360), Verhalen and the Boekenplank with Uit de
Lage Landen and Esopet, Kleurplaten with the background and ten more pages, Kwartet with ten sets,
Schaken's take-back and end board, Licht of donker with light as the default (#335, #339, with the
native DayNight theme), Settings as tiles, Tekenen's tools, stamps and colour wheel, Mijn tuintje at
night, Winkeltje's notes and dollars, more Afval, Woordzoeker's bigger tiles, Letters 4-5, Gevoelens
oké and more faces, large classroom screens, the start safety net, and the Klok/Wekker age labels (#361).

Google Play: Play edit 17262691118677254751 (13 Dec 2026, one edit: the AAB, internal and production
completed at 100 %, these notes, and the nl/en/de listing texts with Kamertje and 23 Kleurplaten; committed
with `ERROR_IF_IN_REVIEW`, #378). App Store: version 64899725-6108-4150-b520-1356e09bfbf4 with build 6.1
(ios run 49088522999), review submission 5d277344-4263-4a57-87a2-c6a0cc6ae543, with the App Store description
and promotional text from `store/`; release after approval, automatically.

nl-NL:

> Nieuw: Kamertje verhuren, en de Boekenplank met Verhalen: verhaaltjes uit de wereld, uit de Lage Landen en de fabels van Esopet. Kleurplaten heeft 10 nieuwe platen en je kleurt nu ook de achtergrond. Kwartet heeft 10 sets, en bij Schaken kun je een zet terugnemen. Onder Instellingen kies je Licht of donker. Verder: nieuwe gereedschappen en stempels bij Tekenen, de nacht in Mijn tuintje, briefgeld bij Winkeltje en een oké-gezichtje bij Gevoelens.

en-US:

> New: Dots and Boxes, and the Bookshelf with Stories: stories from around the world, from the Low Countries and the fables of Esopet. Colouring has 10 new pictures, and you can now colour the background too. Quartets has 10 sets, and in Chess you can take back a move. In Settings you choose Light or dark. Also: new tools and stamps in Drawing, night time in My Garden, banknotes in Little Shop and an okay face in Feelings.

de-DE:

> Neu: Käsekästchen und das Bücherregal mit Geschichten: Geschichten aus aller Welt, aus den Niederlanden und Flandern und die Fabeln von Esopet. Bei den Ausmalbildern gibt es 10 neue Bilder, und jetzt malst du auch den Hintergrund aus. Quartett hat 10 Sätze, und beim Schach kannst du einen Zug zurücknehmen. In den Einstellungen wählst du Hell oder dunkel. Außerdem: neue Werkzeuge und Stempel beim Malen, die Nacht in Mein Garten, Geldscheine im Kaufladen und ein Okay-Gesicht bei Gefühle.

## 1.18.0 (version code 21, 9 Dec 2026; iOS 1.18.0)

Built from `production` 8e7b847 (what bazibo.nl players have since 9 Dec), not from main: the parts
still on `'test'` there stay off in the apps too. Since 1.17.0 on Android (1.16.0 on iOS): Planeten
(#238, #249, #252), Gevoelens (#239, #246, #253), Verf mengen (#195), Aankleden with prints and the
friend (#197, #206, #207), Mijn tuintje (#199), Woordzoeker (#193, #200), Zweedse puzzel (#196,
#201), Kaartpuzzel NL (#254), Kleurenkermis two players (#213, #251), more words in the word games
(#192, #198, #270, #276), Deutsch (#259, #272), faster first load
(#250), the dead-end hints (#181, #182). Mijn spelletjes is out (#227).

nl-NL:

> Nieuw: Planeten (een zonnestelsel om aan te raken), Gevoelens, Verf mengen, Aankleden, Mijn tuintje, Woordzoeker en Zweedse puzzel. De Kaartpuzzel heeft Nederland met een weetje per provincie, en bij Kleurenkermis krijgen twee spelers elk een eigen vraag. Letters, Egeltje en de woordpuzzels hebben veel meer woorden met plaatjes. Bazibo kan nu ook in het Duits. En de app start sneller op.

en-US:

> New: Planets (a solar system to touch), Feelings, Mixing Paint, Dress Up, My Garden, Word Search and Picture Crossword. Map Puzzle has the Netherlands with a fact for every province, and in Colour Fair two players each get their own question. Letters, Little Hedgehog and the word puzzles have many more words with pictures. Bazibo now also speaks German. And the app starts faster.

de-DE:

> Neu: Planeten (ein Sonnensystem zum Anfassen), Gefühle, Farben mischen, Anziehen, Mein Garten, Wortsuche und Schwedenrätsel. Das Kartenpuzzle hat die Niederlande mit einer Info zu jeder Provinz, und bei der Farbenkirmes bekommen zwei Spieler je eine eigene Frage. Buchstaben, Kleiner Igel und die Worträtsel haben viel mehr Wörter mit Bildern. Bazibo gibt es jetzt auch auf Deutsch. Und die App startet schneller.

## 1.17.0 (version code 20, 3 Dec 2026)

Since 1.16.0 (2 Dec): entering a Bazibo code a parent already has (#175, wording without the
website #184), Treintje and Limonade never lost without knowing (#177), one word bank of 114 words
(#179), Klok kijken: Wekker zetten (#178), where each purchase works (#180), the accessibility
guard (#176).

nl-NL:

> Nieuw: heb je al een Bazibo-code? Vul hem in onder Instellingen › Al een code? (achter de oudervraag). Treintje en Limonade zijn altijd uit te spelen: loopt het vast, dan wijst een oranje hint hoe je terugkomt. Letters, Egeltje en Slangetje hebben veel meer woorden (114). En in Klok kijken zit een nieuw spel: Wekker zetten, zet de wekker op de tijd dat iemand op wil staan.

en-US:

> New: already have a Bazibo code? Enter it in Settings › Already have a code? (behind the parents' question). Train Tracks and Lemonade can always be finished: if you get stuck, an orange hint shows how to get back. Letters, Little Hedgehog and Snake have many more words (114). And Telling Time has a new game: Set the alarm, set the alarm clock to the time someone wants to wake up.

## 1.16.0 (version code 19, 2 Dec 2026)

Since 1.15.0 (29 Nov): the games of #136 (#138, #139, #143) with Mark's playtest changes (#142,
#144, #145, #152, #153, #156), Treintje's fences (#137, checked by #149), and Over Bazibo (#159).

nl-NL:

> Nieuw: Disco, DJ-set (met scratchplaat, toetjes en een crossfader), Beweegdisco (bewegen op muziek), Afval sorteren met Bloempje, Limonade (schenkpuzzel, diertjes drinken mee), Kralenketting met vogeltje Pip, Blokkenregen, Mollentuin en Steen, papier, schaar. Treintje heeft nu hekjes voor elke leeftijd, en onder Instellingen staat Over Bazibo.

en-US:

> New: Disco, DJ Set (with a scratch record, sound pads and a crossfader), Move Disco (moving to music), Sort the Rubbish with a happy flower, Lemonade (a pouring puzzle, animals drink along), Bead Patterns with Pip the bird, Block Rain, Mole Garden and Rock, Paper, Scissors. Train Tracks now has fences at every age, and Settings has About Bazibo.

## 1.15.0 (version code 18, 29 Nov 2026)

nl-NL:

> Nieuw: Treintje (leg een spoor door elk vakje, langs de stations op volgorde), Winkeltje (betalen met euromunten bij een muisje achter de toonbank, met wisselgeld voor de groten) Keukentje (wat zit er in brood, pannenkoeken en pizza, en waar komt het vandaan?) en Kleurenkermis (klopt de kleur? rustig, of als race met z'n allen op één tablet).

en-US:

> New: Train Tracks (lay one railway through every square, past the stations in order), Little Shop (pay with euro coins at a mouse's counter, with change for older kids) Little Kitchen (what goes into bread, pancakes and pizza, and where does it come from?) and Colour Fair (does the colour match? calm, or as a race together on one tablet).
