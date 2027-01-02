// What a child practises in each game, for the game pages on bazibo.nl (tools/gen-site.mjs). One
// short line per language, in our own words, true to the game's page in docs/games/ and to the
// parents' pages Plannen / Roadmap (which give what the child does and what is free).
// `area`: the learning area of the Dutch kerndoelen it fits by topic, only where the game is about
// that topic itself; our own reading, never reviewed by SLO, and no kerndoel numbers on the page
// (docs/reference/ai-search.md#kerndoelen). `agesEn`: the ages for an English reader where they differ
// from the README's. `school`: [from, to], the groepen in which Dutch schools teach what the game
// practises, shown instead of the groep derived from the age; only with a source that says so
// (Mark, 12 Dec 2026: "Klokkijken snappen kinderen wel tegen groep 5, niet zeven. Dit soort zaken
// moeten dubbelgecheckt worden.").
//
// Every claim is sourced, and tests/site.test.js fails on one without a source: `src.learn` is the
// game's own page in docs/games/ (what the game really does), `src.area` the kerndoel the topic fits
// (a link to the official text, the kerndoel named in the note), `src.school` where the groep range
// comes from (links). The audit of 12 Dec 2026, with old and new wording, sources and confidence per
// claim, is in docs/reference/site-facts.md.
export const SOURCES = Object.freeze({
  // Besluit kerndoelen primair onderwijs (Staatsblad 2005, 551; the kerndoelen of 2006): the learning
  // areas Oriëntatie op jezelf en de wereld (34-53), Kunstzinnige oriëntatie (54-56), Bewegingsonderwijs (57-58)
  kerndoelen2006: 'https://zoek.officielebekendmakingen.nl/stb-2005-551.pdf',
  // Besluit kerndoelen primair en speciaal onderwijs 2026 (Staatsblad 2026, 198), in force 1 Aug 2026:
  // the renewed kerndoelen Nederlands and rekenen en wiskunde (kerndoel 11: tijd and geld among the
  // quantities a pupil measures and calculates with)
  kerndoelen2026: 'https://zoek.officielebekendmakingen.nl/stb-2026-198.pdf',
  // SLO, Tussendoelen rekenen-wiskunde voor het primair onderwijs (2017), the goals per end of groep
  // 2 to 8: Meten: tijd and Meten: geld on pp. 51-52 of the PDF, Verbanden (patterns) p. 69,
  // Optellen en aftrekken p. 23
  sloRekenen: 'https://www.slo.nl/publish/pages/3176/tussendoelen-rekenen-wiskunde-po-2017_1.pdf',
  // Ouders van Nu, "Klokkijken leren": groep 3 whole then half hours, groep 4 quarters (sometimes
  // five past / to the half), groep 5 minutes and the digital clock
  oudersKlok: 'https://www.oudersvannu.nl/kind/school/klokkijken-leren',
});
const S = SOURCES;
const doc = (id) => `docs/games/${id}.md`;

export const AREAS = Object.freeze({
  rekenen: { nl: 'Rekenen/wiskunde', en: 'Mathematics', src: [S.kerndoelen2006, S.kerndoelen2026] },
  taal: { nl: 'Nederlands', en: 'Dutch language', src: [S.kerndoelen2006, S.kerndoelen2026] },
  orientatie: { nl: 'Oriëntatie op jezelf en de wereld', en: 'Orientation on yourself and the world', src: [S.kerndoelen2006] },
  kunst: { nl: 'Kunstzinnige oriëntatie', en: 'Arts', src: [S.kerndoelen2006] },
  bewegen: { nl: 'Bewegingsonderwijs', en: 'Physical education', src: [S.kerndoelen2006] },
});

export const LEARN = Object.freeze({
  bubbels: { nl: 'Mikken, kleuren herkennen en vooruitdenken.', en: 'Aiming, matching colours and thinking ahead.', src: { learn: doc('bubbels') } },
  dogudoku: { nl: 'Logisch redeneren: elke rij en kolom één hondje, nooit naast elkaar.', en: 'Logical reasoning: one puppy in every row and column, never side by side.', src: { learn: doc('dogudoku') } },
  picturedoku: { nl: 'Logisch redeneren met plaatjes, ook voor wie nog niet leest of telt.', en: 'Logical reasoning with pictures, for children who cannot read or count yet too.', src: { learn: doc('picturedoku') } },
  memory: { nl: 'Onthouden, om de beurt spelen en kijken wat er al omgedraaid is.', en: 'Remembering, taking turns and keeping track of what was turned over.', src: { learn: doc('memory') } },
  legpuzzel: { nl: 'Vormen en plaatjes passen, ruimtelijk kijken en volhouden.', en: 'Fitting shapes and pictures, seeing in space and keeping at it.', src: { learn: doc('legpuzzel') } },
  verstop: { nl: 'Goed kijken en onthouden waar je al hebt gezocht.', en: 'Looking carefully and remembering where you already searched.', src: { learn: doc('verstop') } },
  treintje: { nl: 'Plannen en ruimtelijk denken: één route door alle vakjes, de stations op volgorde.', en: 'Planning and spatial thinking: one route through every square, the stations in order.', src: { learn: doc('treintje') } },
  codeer: { nl: 'Een eerste stap in programmeren: kaartjes in de goede volgorde leggen, later herhalen en als-dan.', en: 'A first step in coding: cards in the right order, later repeating and if-then.', src: { learn: doc('codeer') } },
  groei: { nl: 'Tellen en verdubbelen: twee dezelfde tegels worden samen één, 1 en 1 is 2, 2 en 2 is 4.', en: 'Counting and doubling: two of the same tiles become one, 1 and 1 make 2, 2 and 2 make 4.', src: { learn: doc('groei') } },
  puntjes: { nl: 'Tellen, het alfabet en verder tellen met sprongen: punten op volgorde verbinden tot een tekening, daarna inkleuren.', en: 'Counting, the alphabet and counting on in jumps: joining dots in order into a picture, then colouring it in.', src: { learn: doc('puntjes') } },
  stapeltjes: { nl: 'Goed kijken en een regel volgen: twee dezelfde plaatjes zoeken die vrij liggen, en zien wat er vrijkomt als ze weg zijn.', en: 'Looking closely and following a rule: finding two of the same pictures that are free, and seeing what comes free once they are gone.', src: { learn: doc('stapeltjes') } },
  schuif: { nl: 'Ruimtelijk denken en vooruitdenken: stukjes schuiven tot het plaatje weer heel is.', en: 'Spatial thinking and planning ahead: sliding pieces until the picture is whole again.', src: { learn: doc('schuif') } },
  wiebijwie: { nl: 'Onthouden en koppelen: bij elke moeder op de boerderij haar eigen jong vinden.', en: 'Remembering and matching: finding each farm mother her own young.', src: { learn: doc('wiebijwie') } },
  geluiden: { nl: 'Goed luisteren: een dier herkennen aan zijn geluid (of aan zijn schaduw als het geluid uit staat).', en: 'Listening carefully: knowing an animal by its call (or by its shadow with the sound off).', src: { learn: doc('geluiden') } },
  moestuin: { nl: 'Hoe groente groeit: zaaien, water geven en oogsten in de goede volgorde.', en: 'How vegetables grow: sowing, watering and harvesting in the right order.', src: { learn: doc('moestuin') } },
  trekker: { nl: 'Vooruit denken: een route plannen langs de stops in de goede volgorde, door de hekjes en om dingen heen.', en: 'Thinking ahead: planning a route past the stops in the right order, through the gates and around things.', src: { learn: doc('trekker') } },
  voeren: { nl: 'Welk dier eet wat, en tellen: precies zoveel eten in de voerbak als gevraagd.', en: 'Which animal eats what, and counting: just as much food in the trough as asked.', src: { learn: doc('voeren') } },
  eieren: { nl: 'Sorteren op kleur en patroon, en tellen: precies zoveel eieren in het mandje als het bordje zegt.', en: 'Sorting by colour and pattern, and counting: just as many eggs in the basket as the sign shows.', src: { learn: doc('eieren') } },
  reis: { nl: 'Tellen, vergelijken, sommen, geld, uren, klokkijken en meters, gevraagd door het sprookje zelf: De wolf en de zeven geitjes en Punt en de bonenstaak.', en: 'Counting, comparing, sums, money, hours, telling the time and metres, asked by the fairy tale itself: The Wolf and the Seven Little Goats and Tri and the Beanstalk.', src: { learn: doc('reis') } },
  verschillen: { nl: 'Goed kijken en vergelijken: zoeken wat er anders is in twee bijna gelijke plaatjes.', en: 'Looking closely and comparing: finding what is different in two almost identical pictures.', src: { learn: doc('verschillen') } },
  elastiek: { nl: 'Vormen en hoeken: elastiekjes om spijkertjes spannen, een vorm nadoen en later spiegelen.', en: 'Shapes and corners: stretching rubber bands round pins, copying a shape and later mirroring it.', src: { learn: doc('elastiek') } },
  mollen: { nl: 'Tellen en logisch redeneren: de stippen en cijfers zeggen hoeveel mollen ernaast slapen.', en: 'Counting and logical reasoning: the dots and numbers say how many moles sleep next to a square.', src: { learn: doc('mollen') } },
  schenken: { nl: 'Vooruitdenken en ordenen: welke stap eerst?', en: 'Thinking ahead and sorting: which step comes first?', src: { learn: doc('schenken') } },
  woordzoeker: { nl: 'Woorden terugvinden in een rooster van letters: eerst bij een plaatje, later bij het geschreven woord.', en: 'Finding words in a grid of letters: first for a picture, later from the written word.', area: 'taal', src: { learn: doc('woordzoeker'), area: `${S.kerndoelen2026} (Nederlands: reading)` } },
  zweeds: { nl: 'Woordjes bij een plaatje maken met letters op grote toetsen; later spellen, ook bij een zinnetje.', en: 'Making little words for a picture from letters on big keys; later spelling, for a short sentence too.', area: 'taal', src: { learn: doc('zweeds'), area: `${S.kerndoelen2026} (Nederlands: spelling)` } },
  vier: { nl: 'Vooruitdenken en om de beurt spelen.', en: 'Thinking ahead and taking turns.', src: { learn: doc('vier') } },
  dammen: { nl: 'Een bordspel met echte regels: vooruitdenken, slaan en om de beurt spelen.', en: 'A board game with real rules: thinking ahead, capturing and taking turns.', src: { learn: doc('dammen') } },
  baghchal: { nl: 'Samen insluiten of springen: twee kanten met elk eigen regels.', en: 'Hemming in or jumping: two sides with rules of their own.', src: { learn: doc('baghchal') } },
  kamertje: { nl: 'Vooruitdenken, tellen en om de beurt spelen: geef je tegenstander geen hokje cadeau.', en: 'Thinking ahead, counting and taking turns: never hand your opponent a box.', src: { learn: doc('kamertje') } },
  schaak: { nl: 'Schaken met alle regels: elk stuk laat zien waar het heen mag.', en: 'Chess with every rule: each piece shows where it may go.', src: { learn: doc('schaak') } },
  ganzen: { nl: 'Tellen met twee dobbelstenen en vakjes aftellen.', en: 'Counting two dice and counting the squares.', area: 'rekenen', src: { learn: doc('ganzen'), area: `${S.sloRekenen} (end of groep 2: dice patterns, counting on)` } },
  pachisi: { nl: 'Ogen van de dobbelsteen tellen, om de beurt spelen en tegen je verlies kunnen.', en: 'Counting the dots on a die, taking turns and being a good sport.', src: { learn: doc('pachisi') } },
  lachspiegel: { nl: 'Spelen met je eigen spiegelbeeld: zien hoe je er gek vervormd uitziet, en ontdekken wat elk effect doet.', en: 'Playing with your own mirror image: seeing yourself bent in funny ways, and finding out what each effect does.', src: { learn: doc('lachspiegel') } },
  kwartet: { nl: 'Groeperen in sets, vragen wat je mist en onthouden wie wat heeft.', en: 'Grouping into sets, asking for what you miss and remembering who has what.', src: { learn: doc('kwartet') } },
  sps: { nl: 'Wie wint van wie: een plaatje laat zien waarom.', en: 'Who beats whom: a picture shows why.', src: { learn: doc('sps') } },
  slang: { nl: 'Getallen op volgorde, de letters van een woord en kleuren herkennen.', en: 'Numbers in order, the letters of a word and recognising colours.', src: { learn: doc('slang') } },
  blokken: { nl: 'Vormen draaien en passen in een rij.', en: 'Turning shapes and fitting them into a row.', src: { learn: doc('blokken') } },
  glijhockey: { nl: 'Samen spelen op één scherm: om de beurt raken, mikken en de schijf volgen.', en: 'Playing together on one screen: hitting, aiming and following the puck.', src: { learn: doc('glijhockey') } },
  flipperkast: { nl: 'Kijken en op tijd reageren: de bal volgen en links of rechts tikken.', en: 'Watching and reacting in time: following the ball and tapping left or right.', src: { learn: doc('flipperkast') } },
  beweeg: { nl: 'Bewegen op muziek: nadoen wat Blokje voordoet, met opwarmen en afbouwen.', en: 'Moving to music: copying what Cube shows, with a warm-up and a cool-down.', area: 'bewegen', src: { learn: doc('beweeg'), area: `${S.kerndoelen2006} (Bewegingsonderwijs: moving to music, kerndoelen 57-58)` } },
  kleurvanger: { nl: 'Buiten bewegen en kleuren herkennen: ren naar iets in de gevraagde kleur en kom terug bij de bel.', en: 'Moving outdoors and spotting colours: run to touch something of the called colour and hurry back at the bell.', area: 'bewegen', src: { learn: doc('kleurvanger'), area: `${S.kerndoelen2006} (Bewegingsonderwijs: safe movement and play, kerndoelen 57-58)` } },
  kleuren: { nl: 'Kleuren kiezen en vlakken inkleuren; mandala\'s voor oudere kinderen.', en: 'Choosing colours and filling shapes; mandalas for older children.', area: 'kunst', src: { learn: doc('kleuren'), area: `${S.kerndoelen2006} (kerndoel 54: images to express and communicate)` } },
  tekenen: { nl: 'Vrij tekenen met je vinger.', en: 'Free drawing with a finger.', area: 'kunst', src: { learn: doc('tekenen'), area: `${S.kerndoelen2006} (kerndoel 54: images)` } },
  tekenles: { nl: 'Stap voor stap een tekening maken: eerst de grote vormen, dan de kleine, en dan inkleuren.', en: 'Making a drawing step by step: the big shapes first, then the small ones, then colouring in.', area: 'kunst', src: { learn: doc('tekenles'), area: `${S.kerndoelen2006} (kerndoel 54: images)` } },
  verf: { nl: 'Hoe verf mengt: twee kleuren maken een derde, lichter met wit, donkerder met zwart.', en: 'How paint mixes: two colours make a third, lighter with white, darker with black.', area: 'kunst', src: { learn: doc('verf'), area: `${S.kerndoelen2006} (kerndoel 54: images; the possibilities of materials)` } },
  aankleden: { nl: 'Combineren en zelf ontwerpen: kies kleren en kleur je eigen shirt in.', en: 'Combining and designing: pick clothes and colour your own top.', area: 'kunst', src: { learn: doc('aankleden'), area: `${S.kerndoelen2006} (kerndoel 54: images, designing)` } },
  speelplek: { nl: 'Vrij spelen zonder doel: verhaaltjes bedenken met Blokje, Bol en Punt in een huis, een tuin, een straat en op de boerderij.', en: 'Free play without a goal: making up little stories with Cube, Ball and Tri in a house, a garden, a street and on the farm.', src: { learn: doc('speelplek') } },
  rusttafel: { nl: 'Rustig spelen met oorzaak en gevolg: elke aanraking laat zand vallen, water kringelen of lichtjes komen.', en: 'Calm play with cause and effect: every touch makes sand fall, water ripple or little lights come.', src: { learn: doc('rusttafel') } },
  tuintje: { nl: 'Zelf een tuin inrichten met planten en dieren.', en: 'Making your own garden with plants and animals.', area: 'kunst', src: { learn: doc('tuintje'), area: `${S.kerndoelen2006} (kerndoel 54: images, designing)` } },
  piano: { nl: 'Liedjes naspelen: de volgende toets licht op.', en: 'Playing songs: the next key lights up.', area: 'kunst', src: { learn: doc('piano'), area: `${S.kerndoelen2006} (kerndoel 54: music)` } },
  xylofoon: { nl: 'Muziek maken en goed luisteren: vrij spelen op staafjes die altijd mooi samen klinken, en een kort deuntje naspelen.', en: 'Making music and listening carefully: playing freely on bars that always sound good together, and playing back a short tune.', area: 'kunst', src: { learn: doc('xylofoon'), area: `${S.kerndoelen2006} (kerndoel 54: music)` } },
  drums: { nl: 'Ritme: speel een ritme mee, eerst in je eigen tempo, later op de maat.', en: 'Rhythm: play along with a rhythm, first at your own pace, later on the beat.', area: 'kunst', src: { learn: doc('drums'), area: `${S.kerndoelen2006} (kerndoel 54: music)` } },
  papegaai: { nl: 'Spelen met je eigen stem: de papegaai zegt het na.', en: 'Playing with your own voice: the parrot says it back.', src: { learn: doc('papegaai') } },
  disco: { nl: 'Muziek en beweging kiezen: liedjes, dansjes en lichtjes.', en: 'Choosing music and moves: songs, dances and lights.', src: { learn: doc('disco') } },
  dj: { nl: 'Muziek opbouwen in lagen: ritme, bas en melodie die in de maat blijven.', en: 'Building music in layers: beat, bass and melody that stay in time.', area: 'kunst', src: { learn: doc('dj'), area: `${S.kerndoelen2006} (kerndoel 54: music)` } },
  klok: { nl: 'Klokkijken: hele en halve uren, kwartieren, minuten, digitaal en de 24-uursklok.', en: 'Telling the time: whole and half hours, quarters, minutes, digital and the 24-hour clock.', area: 'rekenen', school: [3, 5],
    schoolText: { nl: 'Op de meeste scholen, naar de tussendoelen van SLO: hele uren in groep 3, halve uren in groep 3–4, kwartieren in groep 4, en in groep 5 alle tijden op de minuut, analoog en digitaal. Het spel gaat door tot 10 jaar om te blijven oefenen.', en: 'At most Dutch schools, after SLO\'s interim goals: whole hours in groep 3, half hours in groep 3–4, quarters in groep 4, and in groep 5 every time to the minute, analogue and digital. The game goes on to age 10 for more practice.' },
    src: { learn: doc('klok'), area: `${S.kerndoelen2026} (kerndoel 11: tijd); ${S.sloRekenen} (Meten: tijd)`, school: [`${S.sloRekenen} (Meten: tijd: whole hours end of groep 3, half hours and quarters end of groep 4, every time to the minute, analogue and digital, and the 24 hours of a day end of groep 5)`, S.oudersKlok] } },
  letters: { nl: 'Letters herkennen, de begin- en middenletter van een woord en een woordje maken.', en: 'Recognising letters, the first and middle letter of a word and building a word.', area: 'taal', src: { learn: doc('letters'), area: `${S.kerndoelen2026} (Nederlands, kerndoel 6A: letterklanken)` } },
  doolhof: { nl: 'Het alfabet, de letters van een woord en getallen op volgorde.', en: 'The alphabet, the letters of a word and numbers in order.', area: 'taal', src: { learn: doc('doolhof'), area: `${S.kerndoelen2026} (Nederlands, kerndoel 6A: letterklanken, and the letters of a word; its numbers-in-order rounds are rekenen, the area names its main topic)` } },
  kangoeroe: { nl: 'Plussen en minnen op de getallenlijn, tot 10, 20 en 100.', en: 'Adding and taking away on the number line, up to 10, 20 and 100.', area: 'rekenen', src: { learn: doc('kangoeroe'), area: `${S.sloRekenen} (Optellen en aftrekken; the number line)` } },
  tafels: { nl: 'De tafels van 1 tot en met 10 oefenen, zonder klok: met stippen en een hulpsom als het nog niet lukt.', en: 'Practising the times tables 1 to 10 without a clock: with dots and a helping sum when it is not there yet.', src: { learn: doc('tafels') } },
  keuken: { nl: 'Wat er in een gerecht gaat, waar het vandaan komt en de stappen van een recept.', en: 'What goes into a dish, where it comes from and the steps of a recipe.', area: 'orientatie', src: { learn: doc('keuken'), area: `${S.kerndoelen2006} (the area's text names (food) safety and health; kerndoel 34: health, 44: products from their own surroundings; no kerndoel names food itself, so: medium)` } },
  afval: { nl: 'Afval scheiden in de Nederlandse bakken, met een korte uitleg waarom.', en: 'Sorting rubbish into the Dutch bins, with a short reason why.', area: 'orientatie', src: { learn: doc('afval'), area: `${S.kerndoelen2006} (kerndoel 39: care for the environment)` } },
  winkel: { nl: 'Rekenen met geld: euro\'s tellen, later centen en wisselgeld.', en: 'Counting money: whole euros, later cents and change.', area: 'rekenen', src: { learn: doc('winkel'), area: `${S.kerndoelen2026} (kerndoel 11: geld); ${S.sloRekenen} (Meten: geld)` } },
  kermis: { nl: 'Kleuren en kleurwoorden; vanaf 8 jaar de kleur van de letters en niet het woord.', en: 'Colours and colour words; from age 8 the colour of the letters, not the word.', src: { learn: doc('kermis') } },
  // the 3-5 tier with pictures is for the Dutch map only (kaart's PICTURE_PACKS): an English reader's country starts at 6
  kaart: { nl: 'Topografie: werelddelen, Europa en je eigen land, met provincies, landen en hoofdsteden.', en: 'Geography: continents, Europe and your own country, with provinces, countries and capitals.', area: 'orientatie', agesEn: [6, 12], src: { learn: doc('kaart'), area: `${S.kerndoelen2006} (kerndoel 50: map and atlas, basic topography of the Netherlands, Europe and the world)` } },
  kralen: { nl: 'Patronen zien en afmaken: kleuren, vormen, grootte en getallen.', en: 'Seeing and finishing patterns: colours, shapes, sizes and numbers.', area: 'rekenen', src: { learn: doc('kralen'), area: `${S.kerndoelen2026} (kerndoel 13: continue patterns in rows of numbers and figures); ${S.sloRekenen} (end of groep 2: continue a pattern, as with beads, under Meetkunde p. 65 and Verbanden p. 69; patterns in rows of numbers, Verbanden, end of groep 5)` } },
  gevoelens: { nl: 'Gevoelens herkennen en benoemen, en wat helpt als je je zo voelt.', en: 'Recognising and naming feelings, and what helps when you feel like that.', area: 'orientatie', src: { learn: doc('gevoelens'), area: `${S.kerndoelen2006} (kerndoel 34: physical and psychological health of themselves and others)` } },
  weetjes: { nl: 'Lezen over dieren: elke dag een paar kaarten met een echt weetje, bij een plaatje.', en: 'Reading about animals: a few cards a day, each with a real fact and a picture.', src: { learn: doc('weetjes') } },
  uitleg: { nl: 'Lezen hoe iets werkt: korte kaarten, stap voor stap, over een huis, je lijf en brood.', en: 'Reading how things work: short cards, step by step, about a house, your body and bread.', src: { learn: doc('uitleg') } },
  verhalen: { nl: 'Voorlezen en zelf lezen: korte verhaaltjes van over de hele wereld, bladzijde voor bladzijde.', en: 'Being read to and reading: short stories from around the world, page by page.', src: { learn: doc('verhalen') } },
  planeten: { nl: 'Het zonnestelsel: de planeten op volgorde, groot en klein, warm en koud, manen.', en: 'The solar system: the planets in order, big and small, warm and cold, moons.', area: 'orientatie', src: { learn: doc('planeten'), area: `${S.kerndoelen2006} (Natuur en techniek, kerndoel 46: the earth and the sun; narrower than the whole solar system, so: medium)` } },
});
