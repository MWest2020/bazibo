// Zo zit dat (That's how): the sets of explainer cards, their steps and the sources of every fact.
//
// A set explains one process in a few cards, step by step (a house is built, your body works, grain becomes bread);
// the picture grows from card to card. The texts are our own (strings.js: `uitleg.c.<set>.<card>.name`, `.kort` for
// 3-5, `.tekst` for 6-7, `.meer` added for 8-10; the end card's thing to try `uitleg.s.<set>.do`, and `doOud` for 8-10
// where it differs), written from the sources below, never translated or shortened from another text. Each card names
// the pages its facts come from (`src`); every source was opened and read on 22 Dec 2026 and says what the card says
// (`says`: the claims it backs, in short, quoted where it could be). tests/uitleg.test.js fails on a card without a
// source, on a source that is not an https link, and on a claim without one. Nothing about illness, hurting or dying;
// no number that hangs on a few percent; food is never good, bad, healthy or unhealthy (Keukentje's rule), and yeast
// is "piepkleine schimmeltjes", never "cells" (Mark's default in #513, as in Keukentje).
//
// `theme`: the first set of a theme is free, the others are the full version (docs/plans/designs-2026-12.md):
// Een huis bouwen opens "how things are made", Je lijf "your body"; Van graan tot brood is the second of "made".
// `tap`: what a tap on the picture does (uitleg.css): the heart beats, the piles go down a bit, the bubbles grow.

const WW = 'https://maken.wikiwijs.nl/bestanden/'; // Wikiwijs (Kennisnet): Dutch open teaching material
const BOUWKUNDE = `${WW}983804/Bouwkunde%20slim%20en%20gezond.pdf`; // Wikiwijs, Bouwkunde slim en gezond (vmbo, building)
const NEMOURS = 'https://www.nemours.org/kidshealth/parents/articles/'; // Nemours KidsHealth (children's hospital)
const NBC = 'https://www.nbc.nl/media/sxqmbt3d/nbc_whitepaper_volkoren_defdef_0.pdf'; // Nederlands Bakkerij Centrum
const VC = 'https://www.voedingscentrum.nl/encyclopedie/volkoren.aspx'; // Voedingscentrum (Dutch food information body)
const ALIMENTO = 'https://www.alimento.be/sites/default/files/uploads/Bakkers_Boulanger/WEB-Functies%20van%20grondstoffen%20en%20processen%20in%20deeg.pdf'; // Alimento (Belgian food-sector training fund)
const WSU = 'https://askdruniverse.wsu.edu/2026/04/30/bread-expand-oven/'; // Washington State University, Ask Dr. Universe

export const SETS = Object.freeze([
  {
    id: 'huis',
    theme: 'maken',
    cards: [
      {
        id: 'tekening',
        tap: 'wiggle',
        src: [
          { url: 'https://bonairegov.com/fileadmin/user_upload/OLB_CHECKLIST_Bouwtekening.pdf', says: 'Openbaar Lichaam Bonaire, checklist for a building drawing: "Plattegronden", "binnenwanden en openingen", "Draairichting ramen en deuren"' },
          { url: `${WW}1151715/Wat%20staat%20er%20op%20een%20DO%20tekening1.pdf`, says: 'a design drawing has "Gevels, plattegronden en doorsnede" and shows "ramen en deuren"; the plattegrond is the plan seen from above' },
          { url: 'https://wikikids.nl/Architect', says: '"Een architect is iemand die gebouwen, zoals huizen ... ontwerpt", "tekent de ontwerpen vervolgens uit"' },
        ],
      },
      {
        id: 'fundering',
        tap: 'sink',
        src: [
          { url: 'https://www.woerden.nl/Documenten/Richtlijnen_onderzoek_funderingen_onder_gebouwen.pdf', says: 'Gemeente Woerden: "Elk gebouw, elke woning heeft een fundering. In Nederland met zijn slappe bodems is dat vaak een paalfundering"; "de latere langere houten palen reikten tot in de stabiele zandlaag"' },
          { url: BOUWKUNDE, says: '"Op een niet-draagkrachtige bodem is een fundering op staal niet mogelijk, want ... zou die fundering verzakken"; "in slappere bodems, komt daarom een paalfundering: ... palen, die tot aan de draagkrachtige laag reiken"' },
        ],
      },
      {
        id: 'stenen',
        tap: 'wiggle',
        src: [
          { url: 'https://www.knb-keramiek.nl/media/266012/van-klei-tot-baksteen-en-meer.pdf', says: 'KNB (Dutch brick makers): clay is dug "grotendeels ... in de uiterwaarden van de grote rivieren (langs de Rijn, IJssel, Waal en Maas)"; fired "bij baksteen 1000 tot 1200 °C"; "Dat klei door het te bakken hard wordt wist men al in de oudheid"' },
          { url: `${WW}570004/Bestrating%20theorie%20hoofdstuk%203%20Baksteen.pdf`, says: 'Wikiwijs, Baksteen (mbo): bricks from river clay of the uiterwaarden; "gebakken bij een temperatuur tussen de 1000° en 1200°C"' },
        ],
      },
      {
        id: 'muren',
        tap: 'drop',
        src: [
          { url: BOUWKUNDE, says: '"de woning steen voor steen gemetseld ... met metselmortel"; "Een metselmortel bestaat uit cement, kalk, zand en water"; "gebruikt de bouw nu in de meeste vloeren alleen beton, vooral voor de beganegrondvloer"' },
          { url: `${WW}876404/BBT%20H4%20jan.%202019%20De%20Lijm.pdf`, says: 'Wikiwijs, Betontechnologie, De Lijm: cement "verhardt door de reactie met water. De gevormde cementsteen behoudt zijn sterkte en stabiliteit ook onder water"; "De cementhydraten zijn het reactieproduct van cement en water"' },
          { url: 'https://febelcem.be/app/uploads/2025/10/FACT_SHEET_-_Hydraulische_bindmiddelen_3_.pdf', says: 'Febelcem (Belgian cement federation), fact sheet: hydraulic binders "net als cement ... reageren in aanwezigheid van water, zowel in de lucht als onder water; er treedt een binding op en aansluitend een geleidelijke uitharding"' },
        ],
      },
      {
        id: 'dak',
        tap: 'pulse',
        src: [
          { url: 'https://www.milieucentraal.nl/energie-besparen/isoleren-en-besparen/', says: 'Milieu Centraal: "Met isolatie pak je je huis als het ware in, zodat warmte beter vastgehouden wordt"; "er zit een dikke jas omheen"; "Een huis verliest vooral veel warmte via het dak, de muren, de ramen en de vloer"; "Hr++- en tripleglas"' },
          { url: 'https://www.milieucentraal.nl/media/4253/hoe-check-ik-het-glas-in-mijn-ramendocx.pdf', says: 'Milieu Centraal, Hoe check ik het glas in mijn ramen: double and HR++ glass have "een aluminium strip tussen twee glasplaten"; "Bij triple glas zitten er twee aluminium strips met isolerende folie tussen drie glasplaten"' },
          { url: BOUWKUNDE, says: 'a cavity wall with "isolatie ertussen"; "Bij een beganegrondvloer breng je een goede warmte- ... isolatie aan"; roof insulation: "Net als een jas is het de beschermlaag tegen kou en vocht"; rain water runs off the roof' },
        ],
      },
    ],
    // the thing to try: build a tower (what goes at the bottom) — an everyday activity, no fact
    doSrc: [],
  },
  {
    id: 'lijf',
    theme: 'lijf',
    cards: [
      {
        id: 'hart',
        tap: 'pulse',
        src: [
          { url: 'https://kids.nationalgeographic.com/science/article/the-truth-about-your-heart', says: '"the human heart is about the size of a fist"; "the heart is a pump that pushes blood throughout the body"; "an average heart beats a hundred thousand times a day"' },
          { url: 'https://health.clevelandclinic.org/facts-about-the-heart', says: '"A child\'s heart is about the size of a single fist"; "Your heart beats about 100,000 times per day"' },
          { url: `${NEMOURS}circulatory-system.html`, says: '"With each heartbeat, the heart sends blood throughout your body, carrying oxygen to every cell"' },
          { url: 'https://my.clevelandclinic.org/health/diagnostics/17402-pulse--heart-rate', says: 'Cleveland Clinic, Pulse and heart rate: "Babies and kids have higher resting heart rates than adults do" (5 to 12 years 75 to 118 a minute, adults 60 to 100)' },
        ],
      },
      {
        id: 'longen',
        tap: 'breathe',
        src: [
          { url: `${NEMOURS}respiratory-system.html`, says: 'breathing in "pulls air ... into the lungs"; "the diaphragm moves down toward the abdomen"; the bronchioles "look like the branches of a tree"; "Oxygen gets into the blood through tiny blood vessels around the alveoli"' },
          { url: 'https://www.zaansmedischcentrum.nl/sites/default/assets/File/patientfolders/documents/460/6e42309b-e0e2-4d03-9a97-5cb96fdebdd9/Document.pdf', says: 'Zaans Medisch Centrum, Werking van de longen (text of the Longfonds): "De bronchiën vertakken zich in de longen weer verder, steeds kleiner"; "Aan de uiteinden van de allerkleinste takjes zitten de longblaasjes. Het zijn een soort bolvormige zakjes"; "Via deze bloedvaatjes komt de ingeademde zuurstof in het bloed terecht"' },
        ],
      },
      {
        id: 'botten',
        tap: 'wiggle',
        src: [
          { url: `${NEMOURS}bones-muscles-joints.html`, says: '"Bones provide support for our bodies"; "Bones also protect the organs in our bodies"; "The skull protects the brain"; the skull\'s plates "fuse together as the skull finishes growing"' },
          { url: 'https://health.clevelandclinic.org/how-many-bones-does-a-baby-have', says: '"A newborn has 275 to 300 bones, while most adults have 206"; "As a baby grows, their smaller bones join together to create larger bones"' },
        ],
      },
      {
        id: 'tanden',
        tap: 'chomp',
        src: [
          { url: `${NEMOURS}mouth-teeth.html`, says: '"20 deciduous ... baby teeth"; "a set of 32 permanent teeth"; "They begin to fall out when a child is around 6 years old"; "Enamel, the hardest tissue in the body"; incisors "cut foods when we bite into them"; molars "allow for vigorous chewing"' },
          { url: 'https://www.betterhealth.vic.gov.au/health/ConditionsAndTreatments/teeth-development-in-children', says: 'Better Health Channel (Victoria State Government): "20 deciduous teeth by the age of 3 years"; "32 permanent teeth including their third molar (wisdom) teeth"; "From the age of about 6 years, deciduous teeth start to become \'wobbly\' and fall out to make way for adult teeth"; molars "grind food"' },
        ],
      },
    ],
    // the thing to try at 8-10: the pulse at the wrist, on the thumb's side, with two fingers
    doSrc: [
      { url: 'https://gpnotebook.com/nl/pages/kindergeneeskunde/doelhartslag-en-geschatte-maximale-hartslag-tijdens-inspanning-sport', says: 'GPnotebook: "Voel de polsslag op de slagader van de pols in het verlengde van de duim. Plaats de toppen van de wijs- en middelvinger over de slagader"' },
      { url: `${WW}698399/Practicum%20hard-slag.pdf`, says: 'Wikiwijs, practicum hartslag: "Zoek met je wijs- en middelvinger het uitstekende botje aan de binnenkant van je pols onder je duim"' },
    ],
  },
  {
    id: 'brood',
    theme: 'maken',
    cards: [
      {
        id: 'graan',
        tap: 'sway',
        src: [
          { url: NBC, says: 'Nederlands Bakkerij Centrum: "Graan is een verzamelnaam voor de eetbare zaden van grassen. Bekende graansoorten zijn bijvoorbeeld tarwe, maïs, rogge"; "Een graankorrel bestaat uit drie eetbare delen: de kiem, de meelkern en de zemel"' },
          { url: VC, says: 'Voedingscentrum: "Graankorrels bestaan uit 3 delen: binnenin de meelkern, onder in de kiem en eromheen de zemel"' },
        ],
      },
      {
        id: 'malen',
        tap: 'spin',
        src: [
          { url: NBC, says: '"Grote maalderijen" grind 95% of the grain, "Kleine molens of bakkerijen" the other 5%; "Bloem bestaat uit alleen de gemalen meelkern van de graankorrel"; "Gemalen graan is alleen volkoren als het bestaat uit de meelkern, de kiem en de zemel"' },
          { url: VC, says: '"Bloem ontstaat door bij het vermalen van de graankorrels de zemelen en de kiemdeeltjes er uit te zeven"; "Bij volkoren graanproducten wordt de hele graankorrel gebruikt, dus de meelkern, kiem en zemel"' },
        ],
      },
      {
        id: 'deeg',
        tap: 'squish',
        src: [
          { url: ALIMENTO, says: 'the recipe: bloem, water, gist, zout; "Het meellichaam ... bevat het eiwit dat tijdens het kneden wordt omgevormd tot het glutennetwerk"; "Kneden is het toevoegen van energie aan een water-bloemmengsel met als doel het ontwikkelen van een glutennetwerk"; salt "Bevordert de glutenvorming", "Vergroot het vermogen om gas vast te houden"' },
          { url: WSU, says: '"Kneading stretches the proteins in the dough—called gluten"; "their web will trap the gas inside the dough"' },
        ],
      },
      {
        id: 'rijzen',
        tap: 'grow',
        src: [
          { url: WSU, says: '"Yeast is a microscopic, single-celled fungus"; the yeast eat "the sugar in my mixture and burp out gases—carbon dioxide and ethanol"; "their web will trap the gas inside the dough"' },
          { url: `${WW.replace('bestanden/', '')}userfiles/2c655ef89a2a8014905b390fe5452df609106671.pdf`, says: 'Wikiwijs, Brood bakken (Voedsel Ondernemen & Technologie, 2003): the gas the dough holds "hangt namelijk af van het gehalte aan suikers", kept up by "de enzymatische afbraak van zetmeel tot suikers"' },
          { url: ALIMENTO, says: '"Gist zorgt voor de productie van koolzuurgas (CO₂) en ethanol, wat zorgt voor rijzing van het deeg"; "De ideale omgevingstemperatuur voor gist ligt tussen 25 °C en 30 °C. In deze omstandigheden is de gisting het meest actief"' },
        ],
      },
      {
        id: 'oven',
        tap: 'pulse',
        src: [
          { url: WSU, says: '"Because of the heat in the oven, there\'s a rapid rise called oven spring"; "Eventually, it develops a crust"' },
          { url: ALIMENTO, says: '"De ovenrijs is de toename in volume die in de eerste fase van het bakken plaatsvindt"; "gaan de gluten en het zetmeel uit de bloem stollen"; "zal het gevormde koolzuurgas door de stijgende temperatuur gaan uitzetten"' },
        ],
      },
    ],
    // the thing to try: knead a ball of clay or dough and stretch it — an activity, no fact
    doSrc: [],
  },
].map((s) => Object.freeze({
  ...s,
  cards: Object.freeze(s.cards.map((c) => Object.freeze({ ...c, src: Object.freeze(c.src.map(Object.freeze)) }))),
  doSrc: Object.freeze(s.doSrc.map(Object.freeze)),
})));

export const SET_IDS = Object.freeze(SETS.map((s) => s.id));
export const setById = (id) => SETS.find((s) => s.id === id) || null;
export const cardIds = (set) => (setById(set)?.cards || []).map((c) => c.id);

/** The sets that are free: the first set of each theme (in the order of SETS). */
export const FREE_SETS = Object.freeze(SETS.filter((s, i) => SETS.findIndex((o) => o.theme === s.theme) === i).map((s) => s.id));
