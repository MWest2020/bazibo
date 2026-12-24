#!/usr/bin/env python3
"""The per-game check of the sections plan, second round (Mark's mail of 24 Dec 2026: "Gevoelens is geen wereld en
elastiekje is geen rekenen. Graag een check"). One row per game: what the child does, what it trains, the section.
Written from each game's meta.js, its code and how-to strings, and its first level played in Chromium.

usage: check.py            writes check-nl.csv, check-en.csv and check.html (for check-nl.png, see shoot-check.py)
       check.py --md       prints the English table for docs/plans/home-sections-2026-12.md
It also checks that every game in web/games/ has exactly one row and that taxonomy.json ('aanbevolen') agrees."""
import csv, html, json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
GAMES_DIR = HERE.parents[2] / 'web/games'

SECTION_NAMES = {
    'rekenen': ('Rekenen', 'Numbers'), 'taal': ('Taal', 'Words'), 'wereld': ('Wereld', 'Our world'),
    'ik': ('Dit ben ik', 'All about me'), 'books': ('Boekenplank', 'Bookshelf'), 'puzzles': ('Puzzels', 'Puzzles'),
    'board': ('Bordspellen', 'Board games'), 'tekenen': ('Tekenen', 'Drawing'), 'muziek': ('Muziek', 'Music'),
    'vrij': ('Vrij spelen', 'Just play'), 'action': ('Actie', 'Action'),
}
CONF = {'high': 'hoog', 'medium': 'midden', 'low': 'laag'}

# id, name (nl), section, section in the first round (#552), confidence after the two reviews,
# (what the child does, skill, why) in English, then the same in Dutch
ROWS = [
    # Rekenen
    ('klok', 'Klok kijken', 'rekenen', 'rekenen', 'high',
     ('Turns the hands, reads analogue and digital clocks, sets an alarm, matches a clock to breakfast or bedtime', 'Telling the time', 'Time is part of rekenen-wiskunde (meten) in every Dutch method; every round is reading or setting a clock.'),
     ('Draait de wijzers, leest analoge en digitale klokken, zet een wekker, kiest de klok bij ontbijt of bedtijd', 'Klokkijken', 'Tijd hoort bij rekenen-wiskunde (meten); elke ronde is een klok lezen of zetten.')),
    ('kangoeroe', 'Kangoeroe op de getallenlijn', 'rekenen', 'rekenen', 'high',
     ('Makes a kangaroo hop along a number line (+1, -1, +10, over the ten) and taps Hier!', 'Adding and taking away on the number line', 'Number work exactly as groep 3-4 teaches it.'),
     ('Laat een kangoeroe springen op de getallenlijn (+1, −1, +10, over de 10) en tikt Hier!', 'Optellen en aftrekken op de getallenlijn', 'Rekenen zoals groep 3-4 het leert.')),
    ('tafels', 'Tafels', 'rekenen', 'rekenen', 'high',
     ('Taps the answer to times-table sums; dots and a helping sum when stuck', 'Times tables', 'Plain arithmetic.'),
     ('Tikt het antwoord op keersommen; stippen en een hulpsom als het niet lukt', 'Tafels', 'Gewoon rekenen.')),
    ('winkel', 'Winkeltje', 'rekenen', 'rekenen', 'high',
     ('Pays for a thing with coins and notes, later gives change and keeps to a budget', 'Money: counting, counting on', 'The shop is only the setting: every tap is counting money, and geld is part of rekenen.'),
     ('Betaalt iets met munten en briefjes, later wisselgeld en een budget', 'Geld: tellen en aanvullen', 'De winkel is alleen het decor: elke tik is geld tellen, en geld hoort bij rekenen.')),
    ('kralen', 'Kralenketting', 'rekenen', 'rekenen', 'medium',
     ('Picks the bead that continues a pattern: colours (3-5), shapes and sizes (6-7), number sequences and growing patterns (8-10)', 'Patterns and sequences', 'From 8 the beads are number sequences (+2, +3) and growing patterns; patterns are a kleuter rekenen goal. For 3-5 (colours only, the free part) it reads as a puzzle, so Puzzels is the alternative (agy).'),
     ('Kiest de kraal die het patroon voortzet: kleuren (3-5), vormen en maten (6-7), getalreeksen en groeiende patronen (8-10)', 'Patronen en reeksen', 'Vanaf 8 zijn het getalreeksen (+2, +3) en groeiende patronen; patronen zijn een rekendoel bij kleuters. Voor 3-5 (alleen kleuren, het gratis deel) leest het als een puzzel, dus Puzzels is het alternatief.')),
    ('codeer', 'Code', 'rekenen', 'puzzles', 'medium',
     ('Lays arrow cards (later Herhaal and the jump card) so Egeltje walks to the apple, then taps Lopen', 'Directions and steps on a grid, order, loops, if-then', 'Mark (16 Dec 2026, in codeer/meta.js): "Het is voor mij learning of actie, niet echt een puzzel" (round one put it back in Puzzels). Of the learning sections Rekenen fits: every arrow is one step, Herhaal is 2x and 3x, and routes on a grid are ruimtelijke orientatie, where a Bee-Bot sits in groep 1-2. Actie does not fit: nothing moves until the child taps Lopen.'),
     ('Legt pijlkaartjes (later Herhaal en het springkaartje) zodat Egeltje naar de appel loopt, en tikt Lopen', 'Richting en stapjes op een rooster, volgorde, herhalen, als-dan', 'Mark (16 dec): "Het is voor mij learning of actie, niet echt een puzzel" (de eerste ronde zette het terug bij Puzzels). Van de leersecties past Rekenen: elk pijltje is één stapje, Herhaal is 2× en 3×, en een route op een rooster is ruimtelijke oriëntatie, waar ook de Bee-Bot in groep 1-2 zit. Actie past niet: er beweegt niets tot het kind op Lopen tikt.')),
    # Taal
    ('letters', 'Letters', 'taal', 'taal', 'high',
     ('Taps the same letter, the small letter for a capital, the missing first or middle letter, builds a word', 'Letter knowledge, first reading', 'The core of learning to read.'),
     ('Tikt dezelfde letter, de kleine letter bij de hoofdletter, de ontbrekende begin- of middenletter, bouwt een woord', 'Letterkennis, beginnend lezen', 'De kern van leren lezen.')),
    ('doolhof', 'Egeltje', 'taal', 'taal', 'medium',
     ('Walks a hedgehog through a garden maze and picks up the letters in alphabet order, the letters of a pictured word, or numbers in order', 'Alphabet order and spelling (two of three kinds); counting (one)', 'Played: "Zoek de a" with look-alike letters lying about; the maze is the way, the letters are the task. Two of its three kinds are letters; the third (Tellen) keeps it at medium.'),
     ('Loopt met een egel door een doolhof en raapt de letters op alfabetvolgorde op, de letters van een woord, of getallen op volgorde', 'Alfabet en spelling (twee van de drie soorten); tellen (één)', 'Gespeeld: "Zoek de a" tussen andere letters; het doolhof is de weg, de letters zijn de opdracht. Twee van de drie soorten zijn letters; de derde (Tellen) maakt het "midden".')),
    ('woordzoeker', 'Woordzoeker', 'taal', 'taal', 'high',
     ('Finds the pictured words in a grid of letters by dragging from first to last letter', 'Recognising and spelling words', 'Reading words; a parent looks for it under language.'),
     ('Zoekt de woorden bij de plaatjes in een letterrooster en sleept van eerste naar laatste letter', 'Woorden herkennen en spellen', 'Woorden lezen; een ouder zoekt het onder taal.')),
    ('zweeds', 'Zweedse puzzel', 'taal', 'taal', 'high',
     ('Types the word for each picture into a small crossword', 'Spelling', 'Writing words letter by letter.'),
     ('Typt het woord bij elk plaatje in een kleine kruiswoordpuzzel', 'Spelling', 'Woorden letter voor letter schrijven.')),
    # Wereld
    ('kaart', 'Kaartpuzzel', 'wereld', 'wereld', 'high',
     ('Drags countries, provinces or continents to their place; later "Waar ligt...?" and capitals', 'Topography', 'Aardrijkskunde.'),
     ('Sleept landen, provincies of werelddelen naar hun plek; later "Waar ligt...?" en hoofdsteden', 'Topografie', 'Aardrijkskunde.')),
    ('planeten', 'Planeten', 'wereld', 'wereld', 'high',
     ('Drags the planets to their orbit and the moons to their planet, taps a planet for its facts, a quiz', 'The solar system', 'Natuur en techniek.'),
     ('Sleept planeten naar hun baan en manen naar hun planeet, tikt een planeet voor weetjes, een quiz', 'Het zonnestelsel', 'Natuur en techniek.')),
    ('afval', 'Afval sorteren', 'wereld', 'wereld', 'high',
     ('Drags each thing to the right bin: gft, paper, pmd, glass, rest, back to the shop', 'Sorting waste, the environment', 'Natuur en milieu, after the real Dutch rules.'),
     ('Sleept elk ding naar de goede bak: gft, papier, pmd, glas, rest, terug naar de winkel', 'Afval scheiden, milieu', 'Natuur en milieu, naar de echte regels.')),
    ('keuken', 'Keukentje', 'wereld', 'wereld', 'medium',
     ('Taps what a dish needs (a sandwich with peanut butter: bread, peanut butter, not lettuce); later which dish, where an ingredient comes from, recipe steps, the odd one out', 'Food and where it comes from; order of steps', 'Played: a quiz in a kitchen, with rounds and stars, not pretend play. The questions are about food, from field to plate. Could be Vrij spelen if it were free cooking; it is not.'),
     ('Tikt wat er in een gerecht hoort (boterham met pindakaas: brood, pindakaas, geen sla); later welk gerecht, waar iets vandaan komt, de stappen, wat er niet bij hoort', 'Eten en waar het vandaan komt; volgorde', 'Gespeeld: een quiz in een keuken, met rondes en sterren, geen fantasiespel. De vragen gaan over eten, van land tot bord.')),
    # Dit ben ik
    ('gevoelens', 'Gevoelens', 'ik', 'wereld', 'high',
     ('Picks the face that fits a little story (Bol gets a medal: trots); names a feeling and what helps; two feelings at once, the thermometer; "Hoe voel jij je vandaag?" and "Teken een gevoel"', 'Recognising and naming feelings (social-emotional)', 'Mark: not Wereld. It is about what happens inside the child, so it leads a section about the child itself.'),
     ('Kiest het gezichtje dat bij een verhaaltje past (Bol krijgt een medaille: trots); het woord bij een gevoel en wat helpt; twee gevoelens tegelijk, de thermometer; "Hoe voel jij je vandaag?" en "Teken een gevoel"', 'Gevoelens herkennen en benoemen (sociaal-emotioneel)', 'Mark: geen Wereld. Het gaat over wat er in het kind gebeurt, dus hoort het in een sectie over het kind zelf.')),
    ('beweeg', 'Beweegdisco', 'ik', 'muziek', 'medium',
     ('Copies the move Blokje shows (march, arms up, star jump, stand still like a statue), eight counts each, with a warm-up and a cool-down', 'Moving the whole body, body awareness', 'The child plays no music here: it moves its own body. Next to feelings it is "how my body feels". It could stay in Muziek (it uses Disco\'s songs); Mark first put it under Actie.'),
     ('Doet de beweging van Blokje na (marcheren, armen omhoog, stersprong, stilstaan als een standbeeld), acht tellen per beweging, met opwarmen en afkoelen', 'Bewegen met je hele lijf', 'Het kind maakt hier geen muziek: het beweegt zijn eigen lijf. Naast gevoelens is het "hoe voelt mijn lijf". Kan ook bij Muziek blijven (de liedjes van Disco).')),
    ('papegaai', 'Papegaai', 'ik', 'vrij', 'medium',
     ('Says something into the microphone; the parrot says it back in the child\'s own voice, then as a mouse, a bear, backwards, with an echo', 'Hearing and playing with your own voice', 'Its subject is the child\'s own voice, as the mirror\'s is its face. It could stay in Vrij spelen as a toy without a goal.'),
     ('Zegt iets in de microfoon; de papegaai zegt het terug met de eigen stem van het kind, dan als muis, beer, achterstevoren, met echo', 'Je eigen stem horen en ermee spelen', 'Het onderwerp is de eigen stem, zoals bij de spiegel het eigen gezicht. Kan ook bij Vrij spelen blijven.')),
    ('lachspiegel', 'Lachspiegel', 'ik', 'vrij', 'medium',
     ('Looks at itself in the front camera, bent by a funny effect (pudding, balloon head, twin); a tap is the next mirror', 'Seeing your own face and body, laughing at yourself', 'The mirror is the classic of the kleuter theme "Ik". Website only, so it never counts for the apps.'),
     ('Kijkt naar zichzelf in de camera, vervormd door een gekke spiegel (pudding, ballonhoofd, tweeling)', 'Je eigen gezicht en lijf zien, om jezelf lachen', 'De spiegel is een klassieker van het kleuterthema "Ik". Alleen op de website, telt dus niet mee in de apps.')),
    # Boekenplank
    ('verhalen', 'Verhalen (drie boeken: De wereld, Uit de Lage Landen, Esopet)', 'books', 'books', 'high',
     ('Reads or is read picture stories, page by page', 'Reading and listening for pleasure', "Mark's own section (10 Dec 2026)."),
     ('Leest (of krijgt voorgelezen) prentverhalen, bladzijde voor bladzijde', 'Lezen en luisteren voor het plezier', 'Marks eigen sectie (10 dec).')),
    ('weetjes', 'Dierenweetjes', 'books', 'books', 'high',
     ('Turns a small stack of animal fact cards, new ones each day', 'Reading, knowing animals', "Its content is Wereld, but it is read like a book, a few cards a day; Mark put it on the Boekenplank (14 Dec 2026)."),
     ('Bladert een klein stapeltje kaarten met dierenweetjes, elke dag nieuwe', 'Lezen, dieren kennen', 'De inhoud is Wereld, maar je leest het als een boekje; Mark zette het op de Boekenplank (14 dec).')),
    ('uitleg', 'Zo zit dat', 'books', 'books', 'high',
     ('Turns explainer cards: building a house, your body, from grain to bread', 'Reading, how things work', "As Dierenweetjes: read like a book; Mark's choice in #513."),
     ('Bladert uitlegkaarten: een huis bouwen, je lijf, van graan tot brood', 'Lezen, hoe dingen werken', 'Net als Dierenweetjes: je leest het als een boekje; Marks keuze in #513.')),
    # Puzzels
    ('legpuzzel', 'Legpuzzel', 'puzzles', 'puzzles', 'high',
     ('Drags the pieces of a picture to their place (9 to 60 pieces)', 'Looking, shapes, perseverance', 'A jigsaw.'),
     ('Sleept de stukjes van een plaatje naar hun plek (9 tot 60 stukjes)', 'Kijken, vormen, doorzetten', 'Een legpuzzel.')),
    ('memory', 'Paartjes', 'puzzles', 'puzzles', 'medium',
     ('Turns two cards at a time to find pairs; alone, together or against the computer', 'Memory', 'Alone (the first choice) it is a memory puzzle. Played together it is a family game, so Bordspellen would also do.'),
     ('Draait steeds twee kaarten om en zoekt paartjes; alleen, samen of tegen de computer', 'Geheugen', 'Alleen (de eerste keuze) is het een geheugenpuzzel. Samen gespeeld is het een gezelschapsspel; Bordspellen kan dus ook.')),
    ('verstop', 'Verstoppertje', 'puzzles', 'puzzles', 'high',
     ('Lifts stones, bushes and little doors to find the animal shown at the top; later two animals and "where did the frog live?"', 'Looking carefully, remembering', 'A looking puzzle.'),
     ('Tilt stenen, struiken en luikjes op om het dier van bovenaan te vinden; later twee dieren en "waar woonde de kikker?"', 'Goed kijken, onthouden', 'Een zoekpuzzel.')),
    ('verschillen', 'Zoek de verschillen', 'puzzles', 'puzzles', 'high',
     ('Taps what is different between two pictures', 'Looking carefully', 'A looking puzzle.'),
     ('Tikt aan wat er anders is tussen twee plaatjes', 'Goed kijken', 'Een zoekpuzzel.')),
    ('schuif', 'Schuifpuzzel', 'puzzles', 'puzzles', 'high',
     ('Slides squares into the gap until the picture is whole', 'Planning moves, looking', 'A sliding puzzle.'),
     ('Schuift vakjes in het lege plekje tot het plaatje heel is', 'Zetten vooruit denken, kijken', 'Een schuifpuzzel.')),
    ('elastiek', 'Elastiekjesbord', 'puzzles', 'rekenen', 'high',
     ('Stretches rubber bands from pin to pin to copy a shape (a square, a house, an arrow) or its mirror image; one free board besides', 'Copying shapes, mirroring, a steady hand', 'Mark: not Rekenen. All 30 rounds are "Maak deze vorm na" or a mirror round, checked by corners with stars, like a pinboard with task cards next to the tangram in a kleuter class. No pencil, nothing goes into the drawings album, so not Tekenen (both reviewers).'),
     ('Spant elastiekjes van spijkertje naar spijkertje om een vorm na te maken (vierkant, huis, pijl) of te spiegelen; daarnaast één vrij bord', 'Vormen nadoen, spiegelen, een vaste hand', 'Mark: geen Rekenen. Alle 30 rondes zijn "Maak deze vorm na" of spiegelen, nagekeken op de hoeken, met sterren: een spijkerplank met opdrachtkaarten, zoals in de kleuterklas naast de tangram. Geen potlood en niets in het tekeningenalbum, dus geen Tekenen (beide reviewers).')),
    ('kermis', 'Kleurenkermis', 'puzzles', 'puzzles', 'medium',
     ('Taps Ja or Nee: is the lemon the right colour (3-5), does the word have that colour (6-7); taps the colour of the letters, not the word (8-10)', 'Attention and not being fooled (Stroop); colours, colour words', 'A brain teaser: the reading from 6 is the trap, not the lesson, and at 3-5 there is nothing to read. Could be Taal from 6.'),
     ('Tikt Ja of Nee: heeft de citroen de goede kleur (3-5), heeft het woord die kleur (6-7); tikt de kleur van de letters, niet het woord (8-10)', 'Opletten en je niet laten foppen (Stroop); kleuren, kleurwoorden', 'Een denkspelletje: het lezen vanaf 6 is de valkuil, niet de les, en bij 3-5 valt er niets te lezen. Vanaf 6 kan Taal ook.')),
    ('picturedoku', 'Picturedoku', 'puzzles', 'puzzles', 'high',
     ('Puts each picture once in every row, column and box', 'Logic', 'A sudoku.'),
     ('Zet elk plaatje één keer in elke rij, kolom en vak', 'Logisch denken', 'Een sudoku.')),
    ('treintje', 'Treintje', 'puzzles', 'puzzles', 'high',
     ('Lays one track through every square, past the stations in order', 'Logic, planning a route', 'A path puzzle.'),
     ('Legt één spoor door alle vakjes, langs de stations op volgorde', 'Logisch denken, een route plannen', 'Een routepuzzel.')),
    ('mollen', 'Mollentuin', 'puzzles', 'puzzles', 'high',
     ('Lifts the grass where no mole sleeps; the dots or numbers say how many moles are next to it', 'Logic (minesweeper)', 'A logic puzzle.'),
     ('Tilt het gras op waar geen mol slaapt; stippen of getallen zeggen hoeveel mollen ernaast slapen', 'Logisch denken (mijnenveger)', 'Een logische puzzel.')),
    ('schenken', 'Limonade', 'puzzles', 'puzzles', 'high',
     ('Pours lemonade from glass to glass until every glass holds one kind', 'Planning moves, sorting', 'A sorting puzzle.'),
     ('Schenkt limonade van glas naar glas tot elk glas één soort heeft', 'Vooruit denken, sorteren', 'Een sorteerpuzzel.')),
    ('groei', 'Groeitegels', 'puzzles', 'puzzles', 'medium',
     ('Swipes so two equal tiles merge: dots that grow into a flower (3-5), numbers up to 64 or 256 (6+)', 'Planning moves; doubling', 'The play is sliding and planning ahead; the numbers are the reward. From 6 (1 and 1 is 2, 2 and 2 is 4) Rekenen could be argued.'),
     ('Veegt zodat twee dezelfde tegels samen één worden: stippen die een bloem worden (3-5), getallen tot 64 of 256 (6+)', 'Vooruit denken; verdubbelen', 'Het spel is schuiven en vooruit denken; de getallen zijn de beloning. Vanaf 6 (1 en 1 is 2) is Rekenen te verdedigen.')),
    ('dogudoku', 'Dogudoku', 'puzzles', 'puzzles', 'high',
     ('Places one puppy per row, column and colour, puppies never touching', 'Logic', 'A logic puzzle.'),
     ('Zet één hondje per rij, kolom en kleur, hondjes raken elkaar niet', 'Logisch denken', 'Een logische puzzel.')),
    # Bordspellen
    ('vier', 'Vier op een rij', 'board', 'board', 'high', ('Drops tokens to get four in a row, against the computer or together', 'Strategy, taking turns', 'A board game.'), ('Laat fiches vallen tot er vier op een rij liggen, tegen de computer of samen', 'Strategie, om de beurt', 'Een bordspel.')),
    ('dammen', 'Dammen', 'board', 'board', 'high', ('Plays draughts', 'Strategy', 'A board game.'), ('Speelt dammen', 'Strategie', 'Een bordspel.')),
    ('baghchal', 'Tijgers en geitjes', 'board', 'board', 'high', ('Plays the goats or the tigers of Bagh-Chal', 'Strategy', 'A board game.'), ('Speelt de geitjes of de tijgers van Bagh-Chal', 'Strategie', 'Een bordspel.')),
    ('kamertje', 'Kamertje verhuren', 'board', 'board', 'high', ('Draws lines between dots; whoever closes a box gets it', 'Strategy', 'A paper-and-pencil game for two.'), ('Trekt lijntjes tussen stippen; wie een hokje dichtmaakt krijgt het', 'Strategie', 'Een spel voor twee.')),
    ('schaak', 'Schaken', 'board', 'board', 'high', ('Plays chess', 'Strategy', 'A board game.'), ('Speelt schaak', 'Strategie', 'Een bordspel.')),
    ('ganzen', 'Ganzenbord', 'board', 'board', 'high', ('Throws the dice and walks the goose, can count every square itself', 'Taking turns, counting on', 'A board game.'), ('Gooit de dobbelstenen en loopt met de gans, kan zelf de vakjes tellen', 'Om de beurt, doortellen', 'Een bordspel.')),
    ('pachisi', 'Ludo', 'board', 'board', 'high', ('Plays Ludo or the Indian Pachisi', 'Taking turns, counting on', 'A board game.'), ('Speelt Mens-erger-je-niet (Ludo) of het Indiase Pachisi', 'Om de beurt, doortellen', 'Een bordspel.')),
    ('kwartet', 'Kwartet', 'board', 'board', 'high', ('Asks the others for cards to make sets of four', 'Taking turns, remembering who has what', 'A card game played against others; parents find it with the board games.'), ('Vraagt anderen om kaarten tot er een kwartet is', 'Om de beurt, onthouden wie wat heeft', 'Een kaartspel tegen anderen; ouders zoeken het bij de bordspellen.')),
    ('sps', 'Steen, papier, schaar', 'board', 'board', 'medium', ('Picks rock, paper or scissors against an animal, best of three', 'Taking turns, spotting a habit', 'Not on a board, but a game against someone like the rest of the section.'), ('Kiest steen, papier of schaar tegen een dier, wie het eerst twee wint', 'Om de beurt, een gewoonte doorzien', 'Niet op een bord, maar wel een spel tegen iemand, zoals de rest van de sectie.')),
    # Tekenen
    ('tekenen', 'Tekenen', 'tekenen', 'tekenen', 'high', ('Draws freely with a finger: brushes, paint bucket, mirror mode, stamps', 'Drawing', 'Drawing.'), ('Tekent vrij met een vinger: kwasten, verfemmer, spiegelen, stempels', 'Tekenen', 'Tekenen.')),
    ('tekenles', 'Leren tekenen', 'tekenen', 'tekenen', 'high', ('Draws a picture step by step over a dotted line, then colours it in', 'Drawing', 'Drawing.'), ('Tekent stap voor stap een tekening over een stippellijn en kleurt hem in', 'Tekenen', 'Tekenen.')),
    ('kleuren', 'Kleurplaten', 'tekenen', 'tekenen', 'high', ('Taps a colour, then a part of the picture; mandalas; a colouring page of a photo', 'Colouring', 'Colouring.'), ('Tikt een kleur en dan een vlak; mandala\'s; een kleurplaat van een foto', 'Kleuren', 'Kleuren.')),
    ('verf', 'Verf mengen', 'tekenen', 'tekenen', 'high', ('Mixes paint pots on a palette: two colours make a new one; drops to a target; the colour wheel', 'Mixing colours', 'Paint, as in the art lesson; next to colouring.'), ('Mengt verf op een palet: twee kleuren worden een nieuwe; druppels naar een doelkleur; de kleurencirkel', 'Kleuren mengen', 'Verf, zoals bij handvaardigheid en tekenen.')),
    ('puntjes', 'Verbind de puntjes', 'tekenen', 'tekenen', 'medium', ('Taps the dots 1, 2, 3... (later A to Z, counting in jumps); the lines make a drawing, which it then colours in', 'Counting order, a steady hand, colouring', 'What the child makes is a drawing that it colours in, and Mark asked for "alles met tekenen" together. The dots themselves are counting, so Rekenen could be argued.'), ('Tikt de punten 1, 2, 3... (later A tot Z, met sprongen); de lijnen worden een tekening die het daarna inkleurt', 'Volgorde tellen, een vaste hand, kleuren', 'Wat het kind maakt is een tekening die het inkleurt, en Mark vroeg "alles met tekenen" bij elkaar. De punten zelf zijn tellen, dus Rekenen is te verdedigen.')),
    # Muziek
    ('piano', 'Piano', 'muziek', 'muziek', 'high', ('Plays the keys freely or plays along with a song', 'Music', 'An instrument.'), ('Speelt vrij op de toetsen of speelt een liedje mee', 'Muziek', 'Een instrument.')),
    ('drums', 'Drumstel', 'muziek', 'muziek', 'high', ('Plays the drums freely or plays a rhythm along', 'Rhythm', 'An instrument.'), ('Speelt vrij op de trommels of speelt een ritme mee', 'Ritme', 'Een instrument.')),
    ('dj', 'DJ-set', 'muziek', 'muziek', 'high', ('Switches loops on and off (beat, bass, melody), records a set', 'Making music', 'Making music.'), ('Zet loops aan en uit (ritme, bas, melodie), neemt een set op', 'Muziek maken', 'Muziek maken.')),
    ('disco', 'Disco', 'muziek', 'muziek', 'medium', ('Picks a song, makes the dancers dance, changes the lights, throws confetti', 'Music and dance', 'A music toy: it is about the songs. Could be Vrij spelen.'), ('Kiest een liedje, laat de dansers dansen, verandert de lichtjes, gooit confetti', 'Muziek en dans', 'Een muziekspeeltje: het draait om de liedjes. Vrij spelen kan ook.')),
    # Vrij spelen
    ('aankleden', 'Aankleden', 'vrij', 'vrij', 'high', ('Dresses a friend from a wardrobe, colours its own top', 'Pretend play, choosing', 'No goal, nothing wrong.'), ('Kleedt een vriendje aan uit een kast, kleurt een eigen shirt', 'Fantasiespel, kiezen', 'Geen doel, niets fout.')),
    ('speelplek', 'Speelplek', 'vrij', 'vrij', 'high', ('Moves the friends and things around a house, opens the fridge, turns day into night', 'Pretend play', 'No goal: a dollhouse.'), ('Zet de vriendjes en spullen neer in een huis, doet de koelkast open, maakt het nacht', 'Fantasiespel', 'Geen doel: een poppenhuis.')),
    ('tuintje', 'Mijn tuintje', 'vrij', 'vrij', 'high', ('Puts flowers, trees and animals in a garden, colours its own flower', 'Pretend play, arranging', 'No goal.'), ('Zet bloemen, bomen en diertjes in een tuin, kleurt een eigen bloem', 'Fantasiespel, inrichten', 'Geen doel.')),
    ('rusttafel', 'Rusttafel', 'vrij', 'vrij', 'high', ('Touches sand, a pond, lights, ribbons of colour; every touch answers softly', 'Calm cause-and-effect play', 'No goal, no end: free play in its purest form. (Not live yet.)'), ('Raakt zand, een vijver, lichtjes, linten van kleur aan; elke aanraking doet iets zachts', 'Rustig spelen, oorzaak en gevolg', 'Geen doel, geen einde: vrij spel. (Nog niet live.)')),
    # Actie
    ('blokken', 'Blokkenregen', 'action', 'action', 'high', ('Turns and slides falling shapes to fill rows', 'Timing, space', 'It moves by itself and asks for timing, however slow.'), ('Draait en schuift vallende vormen tot een rij vol is', 'Timing, ruimte', 'Het beweegt vanzelf en vraagt timing, hoe rustig ook.')),
    ('bubbels', 'Bubbels schieten', 'action', 'action', 'high', ('Aims and shoots bubbles to make groups of one colour', 'Aiming', 'An arcade game.'), ('Mikt en schiet bubbels tot groepjes van één kleur', 'Mikken', 'Een arcadespel.')),
    ('glijhockey', 'Glijhockey', 'action', 'action', 'high', ('Plays air hockey together or against Bol', 'Reacting, hand-eye', 'An action game.'), ('Speelt airhockey samen of tegen Bol', 'Reageren, oog-hand', 'Een actiespel.')),
    ('slang', 'Slangetje', 'action', 'action', 'medium', ('Steers a snake to eat numbers in order, the letters of a word, or fruit of one colour', 'Steering and timing; counting, letters', 'The play is steering in real time; the numbers and letters are what it eats. A parent who switches Actie off wants this off too.'), ('Stuurt een slang die getallen op volgorde eet, de letters van een woord, of fruit van één kleur', 'Sturen en timing; tellen, letters', 'Het spel is sturen terwijl het beweegt; de getallen en letters zijn wat de slang eet. Wie Actie uitzet, wil dit ook uit.')),
]

ORDER = ['rekenen', 'taal', 'wereld', 'ik', 'books', 'puzzles', 'board', 'tekenen', 'muziek', 'vrij', 'action']


def check():
    ids = sorted(p.name for p in GAMES_DIR.iterdir() if (p / 'meta.js').exists())
    rows = [r[0] for r in ROWS]
    assert sorted(rows) == ids, (set(ids) - set(rows), set(rows) - set(ids), len(rows))
    tax = json.loads((HERE / 'taxonomy.json').read_text())['aanbevolen']
    in_tax = {g: sid for sid, fam, games in tax for g in games}
    for gid, name, sec, *_ in ROWS:
        assert in_tax.get(gid) == sec, (gid, sec, in_tax.get(gid))
    assert [s for s, f, g in tax] == ORDER, [s for s, f, g in tax]


def main():
    check()
    if '--md' in sys.argv:
        print('| Game | What the child does | What it trains | Section | First round | Sure | Why |')
        print('|---|---|---|---|---|---|---|')
        for gid, name, sec, prev, conf, en, nl in ROWS:
            moved = '' if sec == prev else ' (moved)'
            print(f'| {name.split(" (")[0]} | {en[0]} | {en[1]} | **{SECTION_NAMES[sec][1]}**{moved} | {SECTION_NAMES[prev][1]} | {conf} | {en[2]} |')
        return
    for lang, idx in (('nl', 0), ('en', 1)):
        with (HERE / f'check-{lang}.csv').open('w', newline='') as f:
            w = csv.writer(f)
            w.writerow(['spel', 'wat doet het kind', 'wat oefent het', 'sectie', 'eerste ronde', 'zeker', 'waarom'] if lang == 'nl'
                       else ['game', 'what the child does', 'what it trains', 'section', 'first round', 'sure', 'why'])
            for gid, name, sec, prev, conf, en, nl in ROWS:
                t = nl if lang == 'nl' else en
                w.writerow([name, t[0], t[1], SECTION_NAMES[sec][idx], SECTION_NAMES[prev][idx], CONF[conf] if lang == 'nl' else conf, t[2]])
    # the Dutch table as a page, for check-nl.png
    out = ['<!DOCTYPE html><html lang="nl"><meta charset="utf-8"><title>Bazibo: elk spel nagelopen</title><style>',
           'body{font:13px/1.35 system-ui,sans-serif;margin:24px;color:#232043;background:#fbf7f0;width:1500px}',
           'h1{font-size:20px;margin:0 0 4px}p{margin:0 0 14px}table{border-collapse:collapse;width:100%}',
           'th,td{border-bottom:1px solid #e4dccd;padding:5px 7px;text-align:left;vertical-align:top}th{background:#efe7d8}',
           'td.sec{font-weight:700;white-space:nowrap}tr.moved td{background:#fff2c9}tr.head td{background:#232043;color:#fff;font-weight:700}',
           'td.c-hoog{color:#276b42}td.c-midden{color:#8a5a00}</style>',
           '<h1>Bazibo: elk spel nagelopen (sectievoorstel, tweede ronde, 24 dec 2026)</h1>',
           '<p>Per spel: wat het kind doet, wat het oefent, de sectie. Geel: verplaatst ten opzichte van de eerste ronde.</p>',
           '<table><tr><th>Spel</th><th>Wat doet het kind</th><th>Wat oefent het</th><th>Sectie</th><th>Was</th><th>Zeker</th><th>Waarom</th></tr>']
    last = None
    for gid, name, sec, prev, conf, en, nl in sorted(ROWS, key=lambda r: ORDER.index(r[2])):
        if sec != last:
            n = sum(1 for r in ROWS if r[2] == sec) + (2 if sec == 'books' else 0)
            out.append(f'<tr class="head"><td colspan="7">{SECTION_NAMES[sec][0]} ({n} tegels)</td></tr>')
            last = sec
        cls = ' class="moved"' if sec != prev else ''
        out.append(f'<tr{cls}><td><b>{html.escape(name)}</b></td><td>{html.escape(nl[0])}</td><td>{html.escape(nl[1])}</td>'
                   f'<td class="sec">{SECTION_NAMES[sec][0]}</td><td>{SECTION_NAMES[prev][0]}</td><td class="c-{CONF[conf]}">{CONF[conf]}</td><td>{html.escape(nl[2])}</td></tr>')
    out.append('</table></html>')
    (HERE / 'check.html').write_text('\n'.join(out))
    print('rows', len(ROWS))


if __name__ == '__main__':
    main()
