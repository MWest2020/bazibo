# Store-Text (Deutsch)

The German store listing (step 4 of the plan in [Deutsch](../docs/reference/i18n-de.md)). Google
Play takes the name, the short description and the description (`tools/play_listing.py --lang
de`); the App Store fields below are a proposal only, for when App Store Connect gets a German
localization (Mark decides). The store's limit is in brackets. Always "du", never "Sie"; the game
names exactly as the app shows them in German. The word games (Buchstaben, Wortsuche,
Schwedenrätsel and the word parts of Schlange and Kleiner Igel) are hidden while the app speaks
German, so this text does not promise them. The brand name lives in `web/js/brand.js`.

## Name (30)

Bazibo: Lernspiele für Kinder

Google allows no "kostenlos" or "ohne Werbung" in the title; the promise is in the short
description.

## Untertitel, nur App Store (30)

Keine Werbung. Niemals.

## Kurzbeschreibung, nur Play (80)

Kinderspiele ohne Werbung: Puzzles, Zahlen, Uhr lesen, Malen. Auch offline.

## Werbetext, nur App Store (170)

Über 40 Spiele wie Blasen schießen, Pärchen, Puzzle, Disco, DJ-Pult, Dame, Klavier und Uhr lesen: spielen und lernen, 3–10 Jahre, ohne Werbung.

## Schlüsselwörter, nur App Store (100, Kommas ohne Leerzeichen)

lernspiele,puzzle,pärchen,quartett,klavier,sudoku,dame,schach,ausmalbilder,uhr lesen,kinderspiele

## Beschreibung (4000)

Kinderspiele ohne Werbung und ohne Tracking: über 40 Spiele für Kinder von 3 bis 10 Jahren. Puzzles, Brettspiele, Malen, Musik und Lernspiele für Zahlen, Geld, Gefühle und die Uhr. Funktioniert offline.

LERNEN
• Planeten: ein Sonnensystem zum Anfassen. Bring jeden Planeten auf seine Bahn.
• Gefühle: Wie fühlt sich Kugel? Gefühle erkennen in kleinen Geschichten.
• Uhr lesen: Stell die Uhr auf „halb drei“ oder sag, wie spät es ist, bis zur 24-Stunden-Uhr.
• Känguru auf dem Zahlenstrahl: Plus und Minus mit Sprüngen, wie in der Schule.
• Kaufladen: Bezahl die Maus mit Euromünzen, später mit Scheinen und Wechselgeld.
• Kleine Küche: Der Koch fragt, was in Brot, Pfannkuchen oder Pizza gehört.
• Kartenpuzzle: Leg die Kontinente, Europa, die Niederlande, die USA oder Großbritannien.
• Farbenkirmes: Stimmt die Farbe? Allein in Ruhe oder zu zweit.
• Kleiner Igel, Müll trennen und Perlenkette: das Alphabet und Zahlen im Labyrinth, den Müll in die richtige Tonne, Muster fortsetzen.

RÄTSEL
• Dogudoku: Versteck die Hündchen, eins pro Reihe und Spalte, nie nebeneinander. 60 Rätsel.
• Picturedoku: Sudoku mit Bildern, ab 3 Jahren ohne Zahlen oder Lesen. 60 Rätsel.
• Pärchen: allein, zusammen oder gegen den Computer.
• Puzzle: 9, 16 und 25 Teile; Vollversion: bis 60 Teile.
• Verstecken: Schau hinter einen Busch: Wo ist der Igel?
• Eisenbahn: Leg eine Strecke durch jedes Feld, und der kleine Zug fährt los.
• Maulwurfsgarten und Limonade: zwei ruhige Knobelspiele.

BRETTSPIELE: ZUSAMMEN ODER GEGEN DEN COMPUTER
• Vier in einer Reihe, auch auf einem kleinen Brett.
• Dame: Hündchen gegen Kätzchen oder klassisch.
• Tiger und Ziegen (Bagh-Chal), ein altes Spiel aus Nepal.
• Käsekästchen: abwechselnd einen Strich ziehen; wer ein Kästchen schließt, bekommt es.
• Schach mit allen echten Regeln: Tipp eine Figur an und sieh, wohin sie darf.
• Gänsespiel: Dein Kind zählt jedes Feld selbst.
• Ludo mit einem Würfel, und Pachisi, das Original aus Indien.
• Quartett und Schere, Stein, Papier.

KREATIV
• Ausmalbilder: 23 Bilder ab 3 Jahren, Mandalas ab 7.
• Malen: mit dem Finger, allen Farben und einem Radiergummi.
• Farben mischen: Wie wird aus Gelb und Blau Grün?
• Anziehen und Mein Garten: Zieh Discos Freunde an und gestalte deinen eigenen Garten.
• Klavier und Schlagzeug: Spiel mit, die nächste Taste oder Trommel leuchtet auf.
• Papagei: Sag etwas, und der Papagei spricht es nach. Deine Stimme bleibt auf dem Gerät.
• Disco und DJ-Pult: Lieder, Tänzer, Lichter, Loops und Regler.

ACTION
• Blasen schießen: Ziel, lass los, und drei gleiche Farben platzen. 30 Level.
• Schlange: Friss die Zahlen der Reihe nach. Ein Fehler ist nie „Game over“.
• Klötzchenregen und Bewegungsdisco.

FÜR KINDER GEMACHT
• Jede Farbe hat ein eigenes Symbol oder Muster, auch für farbenblinde Kinder.
• Große Knöpfe, kurze Texte, auf Deutsch, Niederländisch oder Englisch. Die Wortspiele (Buchstaben, Wortsuche, Schwedenrätsel) gibt es bisher nur auf Niederländisch und Englisch.

KEINE WERBUNG, KEIN TRACKING
• Keine Werbung, kein Konto, keine Tracker: Die App sammelt keine Daten. PEGI 3.
• Jedes Spiel hat einen kostenlosen Teil. Einmal bezahlen öffnet alles in jedem Spiel, auch spätere Spiele, dazu endlos neue Rätsel, Mandalas und Runden. Kein Abo. Kaufen geht nur nach einer Frage für Eltern.

Datenschutz und Pläne: https://bazibo.nl
Open Source (MIT): https://github.com/MWest2020/bazibo

## In-App-Produkt

- Produkt-ID: `unlock_all` (the same product; Play translates nothing here, its German name and
  description are set in Play Console under the product if Mark wants them)
- Name: Vollversion
- Beschreibung: Alles in allen Spielen offen. Einmal bezahlen, kein Abo.
