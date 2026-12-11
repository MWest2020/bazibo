// What a child practises in each game, for the game pages on bazibo.nl (tools/gen-site.mjs). One
// short line per language, in our own words, true to the game's page in docs/games/ and to the
// parents' pages Plannen / Roadmap (which give what the child does and what is free).
// `area`: the learning area of the Dutch kerndoelen it fits by topic, only where the game is about
// that topic itself; our own reading, never reviewed by SLO, and no kerndoel numbers
// (docs/reference/ai-search.md#kerndoelen). `agesEn`: the ages for an English reader where they differ
// from the README's. tests/site.test.js: every game in js/games.js has a line.
export const AREAS = Object.freeze({
  rekenen: { nl: 'Rekenen/wiskunde', en: 'Mathematics' },
  taal: { nl: 'Nederlands', en: 'Dutch language' },
  orientatie: { nl: 'Oriëntatie op jezelf en de wereld', en: 'Orientation on yourself and the world' },
  kunst: { nl: 'Kunstzinnige oriëntatie', en: 'Arts' },
  bewegen: { nl: 'Bewegingsonderwijs', en: 'Physical education' },
});

export const LEARN = Object.freeze({
  bubbels: { nl: 'Mikken, kleuren herkennen en vooruitdenken.', en: 'Aiming, matching colours and thinking ahead.' },
  dogudoku: { nl: 'Logisch redeneren: elke rij en kolom één hondje, nooit naast elkaar.', en: 'Logical reasoning: one puppy in every row and column, never side by side.' },
  picturedoku: { nl: 'Logisch redeneren met plaatjes, ook voor wie nog niet leest of telt.', en: 'Logical reasoning with pictures, for children who cannot read or count yet too.' },
  memory: { nl: 'Onthouden, om de beurt spelen en kijken wat er al omgedraaid is.', en: 'Remembering, taking turns and keeping track of what was turned over.' },
  legpuzzel: { nl: 'Vormen en plaatjes passen, ruimtelijk kijken en volhouden.', en: 'Fitting shapes and pictures, seeing in space and keeping at it.' },
  verstop: { nl: 'Goed kijken en onthouden waar je al hebt gezocht.', en: 'Looking carefully and remembering where you already searched.' },
  treintje: { nl: 'Plannen en ruimtelijk denken: één route door alle vakjes, de stations op volgorde.', en: 'Planning and spatial thinking: one route through every square, the stations in order.' },
  mollen: { nl: 'Tellen en logisch redeneren: de stippen en cijfers zeggen hoeveel mollen ernaast slapen.', en: 'Counting and logical reasoning: the dots and numbers say how many moles sleep next to a square.' },
  schenken: { nl: 'Vooruitdenken en ordenen: welke stap eerst?', en: 'Thinking ahead and sorting: which step comes first?' },
  woordzoeker: { nl: 'Woorden lezen en letters in een rooster terugvinden.', en: 'Reading words and finding letters in a grid.', area: 'taal' },
  zweeds: { nl: 'Woorden spellen bij een plaatje, later bij een zinnetje.', en: 'Spelling words for a picture, later for a short sentence.', area: 'taal' },
  vier: { nl: 'Vooruitdenken en om de beurt spelen.', en: 'Thinking ahead and taking turns.' },
  dammen: { nl: 'Een bordspel met echte regels: vooruitdenken, slaan en om de beurt spelen.', en: 'A board game with real rules: thinking ahead, capturing and taking turns.' },
  baghchal: { nl: 'Samen insluiten of springen: twee kanten met elk eigen regels.', en: 'Hemming in or jumping: two sides with rules of their own.' },
  kamertje: { nl: 'Vooruitdenken, tellen en om de beurt spelen: geef je tegenstander geen hokje cadeau.', en: 'Thinking ahead, counting and taking turns: never hand your opponent a box.' },
  schaak: { nl: 'Schaken met alle regels: elk stuk laat zien waar het heen mag.', en: 'Chess with every rule: each piece shows where it may go.' },
  ganzen: { nl: 'Tellen met twee dobbelstenen en vakjes aftellen.', en: 'Counting two dice and counting the squares.', area: 'rekenen' },
  pachisi: { nl: 'Ogen van de dobbelsteen tellen, om de beurt spelen en tegen je verlies kunnen.', en: 'Counting the dots on a die, taking turns and being a good sport.' },
  kwartet: { nl: 'Groeperen in sets, vragen wat je mist en onthouden wie wat heeft.', en: 'Grouping into sets, asking for what you miss and remembering who has what.' },
  sps: { nl: 'Wie wint van wie: een plaatje laat zien waarom.', en: 'Who beats whom: a picture shows why.' },
  slang: { nl: 'Getallen op volgorde, de letters van een woord en kleuren herkennen.', en: 'Numbers in order, the letters of a word and recognising colours.' },
  blokken: { nl: 'Vormen draaien en passen in een rij.', en: 'Turning shapes and fitting them into a row.' },
  beweeg: { nl: 'Bewegen op muziek: nadoen wat Blokje voordoet, met opwarmen en afbouwen.', en: 'Moving to music: copying what Cube shows, with a warm-up and a cool-down.', area: 'bewegen' },
  kleuren: { nl: 'Kleuren kiezen en vlakken inkleuren; mandala\'s voor oudere kinderen.', en: 'Choosing colours and filling shapes; mandalas for older children.', area: 'kunst' },
  tekenen: { nl: 'Vrij tekenen met je vinger.', en: 'Free drawing with a finger.', area: 'kunst' },
  verf: { nl: 'Hoe verf mengt: twee kleuren maken een derde, lichter met wit, donkerder met zwart.', en: 'How paint mixes: two colours make a third, lighter with white, darker with black.', area: 'kunst' },
  aankleden: { nl: 'Combineren en zelf ontwerpen: kies kleren en kleur je eigen shirt in.', en: 'Combining and designing: pick clothes and colour your own top.', area: 'kunst' },
  tuintje: { nl: 'Zelf een tuin inrichten met planten en dieren.', en: 'Making your own garden with plants and animals.', area: 'kunst' },
  piano: { nl: 'Liedjes naspelen: de volgende toets licht op.', en: 'Playing songs: the next key lights up.', area: 'kunst' },
  drums: { nl: 'Ritme: speel een ritme mee, eerst in je eigen tempo, later op de maat.', en: 'Rhythm: play along with a rhythm, first at your own pace, later on the beat.', area: 'kunst' },
  papegaai: { nl: 'Spelen met je eigen stem: de papegaai zegt het na.', en: 'Playing with your own voice: the parrot says it back.' },
  disco: { nl: 'Muziek en beweging kiezen: liedjes, dansjes en lichtjes.', en: 'Choosing music and moves: songs, dances and lights.' },
  dj: { nl: 'Muziek opbouwen in lagen: ritme, bas en melodie die in de maat blijven.', en: 'Building music in layers: beat, bass and melody that stay in time.', area: 'kunst' },
  klok: { nl: 'Klokkijken: hele en halve uren, kwartieren, minuten, digitaal en de 24-uursklok.', en: 'Telling the time: whole and half hours, quarters, minutes, digital and the 24-hour clock.', area: 'rekenen' },
  letters: { nl: 'Letters herkennen, de begin- en middenletter van een woord en een woordje maken.', en: 'Recognising letters, the first and middle letter of a word and building a word.', area: 'taal' },
  doolhof: { nl: 'Het alfabet, de letters van een woord en getallen op volgorde.', en: 'The alphabet, the letters of a word and numbers in order.', area: 'taal' },
  kangoeroe: { nl: 'Plussen en minnen op de getallenlijn, tot 10, 20 en 100.', en: 'Adding and taking away on the number line, up to 10, 20 and 100.', area: 'rekenen' },
  keuken: { nl: 'Wat er in een gerecht gaat, waar het vandaan komt en de stappen van een recept.', en: 'What goes into a dish, where it comes from and the steps of a recipe.', area: 'orientatie' },
  afval: { nl: 'Afval scheiden in de Nederlandse bakken, met een korte uitleg waarom.', en: 'Sorting rubbish into the Dutch bins, with a short reason why.', area: 'orientatie' },
  winkel: { nl: 'Rekenen met geld: euro\'s tellen, later centen en wisselgeld.', en: 'Counting money: whole euros, later cents and change.', area: 'rekenen' },
  kermis: { nl: 'Kleuren en kleurwoorden; vanaf 8 jaar de kleur van de letters en niet het woord.', en: 'Colours and colour words; from age 8 the colour of the letters, not the word.' },
  // the 3-5 tier with pictures is for the Dutch map only (kaart's PICTURE_PACKS): an English reader's country starts at 6
  kaart: { nl: 'Topografie: werelddelen, Europa en je eigen land, met provincies, landen en hoofdsteden.', en: 'Geography: continents, Europe and your own country, with provinces, countries and capitals.', area: 'orientatie', agesEn: [6, 12] },
  kralen: { nl: 'Patronen zien en afmaken: kleuren, vormen, grootte en getallen.', en: 'Seeing and finishing patterns: colours, shapes, sizes and numbers.', area: 'rekenen' },
  gevoelens: { nl: 'Gevoelens herkennen en benoemen, en wat helpt als je je zo voelt.', en: 'Recognising and naming feelings, and what helps when you feel like that.', area: 'orientatie' },
  verhalen: { nl: 'Voorlezen en zelf lezen: korte verhaaltjes van over de hele wereld, bladzijde voor bladzijde.', en: 'Being read to and reading: short stories from around the world, page by page.' },
  planeten: { nl: 'Het zonnestelsel: de planeten op volgorde, groot en klein, warm en koud, manen.', en: 'The solar system: the planets in order, big and small, warm and cold, moons.', area: 'orientatie' },
});
