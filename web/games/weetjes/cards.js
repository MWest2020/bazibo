// Weetjeskaarten (Fact cards): the 30 animal cards, their pictures and the sources of every fact.
//
// The texts are our own (strings.js: `weetjes.c.<id>.name`, `.kort` for 3-5, `.tekst` for 6-7, `.meer` added for
// 8-10), written from the sources below, never translated or shortened from another text. Each card names the pages
// its facts come from (`src`); every source was opened and read on 14 Dec 2026 and says what the card says
// (`says`: the claims it backs, in short). tests/weetjes.test.js fails on a card without a source, on a source that
// is not an https link, and on a claim without a source. Nothing about eating other animals, hurting or dying:
// the cards are about bodies, senses, homes and how animals live together. No number that hangs on a few percent.
//
// The pictures are drawings the app already has (the word pictures of Letters, which reuse Kwartet, Verstoppertje,
// Kleurenkermis and others; Kwartet's sea and garden cards), so the cards keep the app's one drawing style.

const ZOD = 'https://www.zodion.nl/zoogdiersoorten/'; // Zodion (formerly the Zoogdiervereniging), Dutch mammal society
const SDZ = 'https://animals.sandiegozoo.org/animals/'; // San Diego Zoo Wildlife Alliance, Animals and Plants

export const CARDS = Object.freeze([
  {
    id: 'olifant',
    pic: ['word', 'elephant'],
    src: [
      { url: 'https://nationalzoo.si.edu/animals/asian-elephant', says: 'trunk is a fusion of nose and upper lip; takes up water and squirts it into the mouth; largest living land animal; low-pitched sounds barely audible to humans' },
      { url: `${SDZ}elephant`, says: 'trunk is upper lip and nose; grabs, holds, picks up; sucks water part way up the trunk, to drink; some sounds too low for people to hear' },
    ],
  },
  {
    id: 'leeuw',
    pic: ['word', 'lion'],
    src: [
      { url: `${SDZ}lion`, says: 'the only cats that live in social groups called prides; a roar heard up to 4.8 km away; much of its life spent sleeping and resting' },
      { url: 'https://www.nationalgeographic.com/animals/mammals/facts/african-lion', says: 'the only cats that live in groups (prides); roars heard from five miles away' },
    ],
  },
  {
    id: 'giraf',
    pic: ['word', 'giraffe'],
    src: [
      { url: `${SDZ}giraffe`, says: 'tallest land animals; high branches with young leaves to themselves; seven neck vertebrae, as humans; markings as individual as fingerprints' },
      { url: 'https://www.nationalgeographic.com/animals/mammals/facts/giraffe', says: "the world's tallest mammals; browse leaves in treetops; no two have exactly the same pattern" },
    ],
  },
  {
    id: 'koe',
    pic: ['word', 'cow'],
    src: [
      { url: 'https://ansci.wsu.edu/2022/08/02/myth-cattle-have-four-stomachs/', says: 'not four stomachs but one with four compartments; the rumen is the large storage compartment and the main site of microbial digestion' },
      { url: 'https://vetmed.tamu.edu/news/pet-talk/the-remarkable-ruminant-digestive-system', says: 'cows chew their cud ("ruminating"); ruminants can live on grass and water' },
    ],
  },
  {
    id: 'kip',
    pic: ['word', 'hen'],
    src: [
      { url: 'https://www.purinamills.com/chicken-feed/education/detail/do-chickens-need-grit-learn-how-happy-healthy-chickens-digest-food', says: "chickens don't have teeth; the gizzard is a muscle for grinding food; grit helps it grind" },
      { url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7666813', says: 'many birds keep grit in the gizzard to break down food, like the teeth of mammals (Takasaki and others 2020, domestic chickens)' },
    ],
  },
  {
    id: 'egel',
    pic: ['word', 'hedgehog'],
    src: [
      { url: `${ZOD}egel`, says: '5000 to 8000 spines; rolls up into a ball in danger; a real hibernation from about November to April; active at dusk and at night; good smell and hearing' },
      { url: `${SDZ}hedgehog`, says: 'curls into a complete ball; active at night; excellent smell; good hearing' },
    ],
  },
  {
    id: 'konijn',
    pic: ['word', 'rabbit'],
    src: [
      { url: `${ZOD}konijn`, says: 'social animals that live as a family in burrows; dig burrows in sandy soil; clean their fur with tongue, teeth and nails' },
      { url: 'https://vetmed.illinois.edu/pet-health-columns/dental-problems-pet-rabbits/', says: 'teeth grow throughout their life; the fibrous diet (grass, hay) grinds them down' },
    ],
  },
  {
    id: 'eekhoorn',
    pic: ['word', 'squirrel'],
    src: [
      { url: `${ZOD}eekhoorn`, says: 'hides food in the ground, under leaves, in tree holes; finds it again by smell; does not find all of it, and so spreads tree seeds' },
      { url: 'https://www.natuurmonumenten.nl/dieren/eekhoorn', says: 'in autumn squirrels lay in a food store for the winter, hidden under leaves and soil; they always forget some; the seeds grow into a new plant or tree in spring' },
    ],
  },
  {
    id: 'uil',
    pic: ['word', 'owl'],
    src: [
      { url: `${SDZ}owl`, says: 'most are nocturnal; eyes so big they cannot move them, so they move the whole head; soft-edged feathers for silent flight' },
      { url: 'https://www.rspb.org.uk/birds-and-wildlife/barn-owl', says: 'silent flight (barn owl)' },
    ],
  },
  {
    id: 'krab',
    pic: ['word', 'crab'],
    src: [
      { url: 'https://www.mcsuk.org/news/crab-facts/', says: 'most crabs move much faster sideways than forward because of how their legs are hinged' },
      { url: 'https://www.discoverwildlife.com/animal-facts/marine-animals/why-crabs-walk-sideways', says: 'walking sideways is much quicker for crabs' },
      { url: 'https://evolution.berkeley.edu/the-basics-of-molting', says: 'an animal with a hard outer skeleton grows by molting it and making a new, bigger one' },
    ],
  },
  {
    id: 'varken',
    pic: ['word', 'pig'],
    src: [
      { url: 'https://kids.nationalgeographic.com/animals/mammals/facts/pig', says: 'rolls in mud to cool off; poor eyesight, great sense of smell; sensitive snout used to root for food' },
      { url: 'https://www.livescience.com/13953-pigs-evolved-mud-wallowing.html', says: 'few sweat glands; wallowing keeps pigs cool, mud cools longer than water' },
    ],
  },
  {
    id: 'schaap',
    pic: ['kwartet', 'sheep'],
    src: [
      { url: 'https://www.cam.ac.uk/research/news/sheep-are-able-to-recognise-human-faces-from-photographs', says: 'sheep recognise other sheep as well as familiar humans' },
      { url: 'https://www.scientificamerican.com/article/study-shows-sheep-have-ke/', says: 'sheep remember as many as 50 sheep faces; recognised them in profile and for up to two years (Kendrick and others, 2001)' },
    ],
  },
  {
    id: 'slak',
    pic: ['word', 'snail'],
    src: [
      { url: 'https://mdc.mo.gov/discover-nature/field-guide/land-snails-and-slugs', says: 'the upper, longer tentacles bear the eyes, the lower ones taste and smell; moves on a muscular foot with a layer of mucus' },
      { url: 'https://fieldofmar-e.schools.nsw.gov.au/fact-sheets/invertebrates/snail-fact-sheet', says: 'a shell for protection; pulls head and foot inside when disturbed or too dry; mucus to glide' },
    ],
  },
  {
    id: 'muis',
    pic: ['word', 'mouse'],
    src: [
      { url: `${ZOD}huismuis`, says: 'poor eyesight, finds the way in the dark by feeling with its whiskers; front teeth grow all its life and are kept short by gnawing; tail about as long as the body' },
    ],
  },
  {
    id: 'kikker',
    pic: ['word', 'frog'],
    src: [
      { url: 'https://australian.museum/learn/teachers/learning/frog-life-cycle/', says: 'egg, tadpole, adult; tadpoles breathe with gills and swim with a tail; hind legs first, then front legs; the tail is absorbed; adults breathe with lungs and moist skin' },
      { url: 'https://www.livescience.com/animals/frogs/how-do-frogs-breathe-and-drink-through-their-skin', says: 'frogs breathe and drink through their thin skin' },
    ],
  },
  {
    id: 'vlinder',
    pic: ['word', 'butterfly'],
    src: [
      { url: 'https://www.bnnvara.nl/vroegevogels/artikelen/de-bijzondere-zintuigen-van-de-vlinder', says: 'butterflies taste with the ends of their legs (tarsi), not with their tongue; they do have a tongue to eat with: a roltong' },
      { url: 'https://cdn3.schooltv.nl/fileadmin/week27_dagvlinder_soortsafari_lesbrief_docent.pdf', says: 'butterflies taste with their legs whether a plant is right for their eggs' },
    ],
  },
  {
    id: 'flamingo',
    pic: ['word', 'flamingo'],
    src: [
      { url: 'https://www.smithsonianmag.com/smithsonian-institution/ask-smithsonian-why-flamingos-stand-one-leg-180956323/', says: 'known for standing on one leg; why is not settled' },
      { url: 'https://seaworld.org/animals/all-about/flamingos/diet/', says: 'the pink comes from carotenoid pigments in the diet (algae); zoos feed a diet that keeps them pink' },
      { url: 'https://www.discoverwildlife.com/animal-facts/birds/why-are-flamingos-pink', says: 'the colour comes from carotenoid pigments in the algae in their diet' },
    ],
  },
  {
    id: 'gans',
    pic: ['word', 'goose'],
    src: [
      { url: 'https://www.audubon.org/magazine/why-birds-fly-v-formation-migration-science', says: 'geese fly in a V to save energy; the lead is the hardest place and birds take turns' },
      { url: 'https://www.gi.alaska.edu/alaska-science-forum/why-birds-fly-vees', says: 'each bird flies in the upwash of its neighbour, so less lifting power is needed' },
    ],
  },
  {
    id: 'mol',
    pic: ['word', 'mole'],
    src: [
      { url: `${ZOD}mol`, says: 'front feet made into digging hands; digs tunnels; small eyes but not blind; hairs set in different directions, so it moves forward and backward in its tunnels' },
      { url: 'https://mammal.org.uk/british-mammals/mole', says: 'lives almost all its life underground in tunnels; molehills of loose soil; spade-like forelimbs; tiny eyes; velvety fur' },
    ],
  },
  {
    id: 'geit',
    pic: ['word', 'goat'],
    src: [
      { url: 'https://news.berkeley.edu/2015/08/07/pupil-shape-and-ecological-niche/', says: 'grazing animals such as goats have horizontal pupils that widen their field of view; when a goat lowers its head to eat, its eyes rotate to keep the pupils level with the ground (Banks and others, Science Advances 2015)' },
    ],
  },
  {
    id: 'papegaai',
    pic: ['word', 'parrot'],
    src: [
      { url: `${SDZ}parrot`, says: 'parrots mimic sounds and "talk" but mostly do not know what they say; live in flocks, sometimes up to 1,000 birds; zygodactyl feet hold nuts and fruit' },
    ],
  },
  {
    id: 'bij',
    pic: ['word', 'bee'],
    src: [
      { url: 'https://askabiologist.asu.edu/bee-dance-game/introduction.html', says: 'bees tell the place of flowers with dances in the hive; the dancer smells of the flowers and gives a taste of the nectar' },
      { url: 'https://content.ces.ncsu.edu/honey-bee-dance-language', says: 'the dance gives the distance and direction to a patch of flowers; recruits then fly there' },
    ],
  },
  {
    id: 'vos',
    pic: ['word', 'fox'],
    src: [
      { url: `${ZOD}vos`, says: 'thick tail; good hearing and smell; digs a den (burcht), used by the vixen when she has young' },
      { url: 'https://www.nationalgeographic.com/animals/mammals/facts/red-fox', says: 'the tail is a warm cover in cold weather and a signal flag to other foxes' },
    ],
  },
  {
    id: 'vleermuis',
    pic: ['word', 'bat'],
    src: [
      { url: `${SDZ}bat`, says: 'the only mammals capable of true flight; roost upside down; take off by dropping from hanging; echolocation' },
      { url: `${ZOD}gewone-dwergvleermuis`, says: 'bats are actively flying mammals; they use echolocation to find their way' },
    ],
  },
  {
    id: 'mier',
    pic: ['word', 'ant'],
    src: [
      { url: `${SDZ}ant`, says: 'colonies; antennae for touching, smelling and tasting and to talk to each other; scent trails lead other workers to food' },
    ],
  },
  {
    id: 'schildpad',
    pic: ['word', 'turtle'],
    src: [
      { url: 'https://www.nationalgeographic.com/science/article/how-the-turtle-got-its-shell-through-skeletal-shifts-and-muscular-origami', says: "the shell is made of ribs fused to the backbone; unlike in cartoons you couldn't pull a turtle out of its shell" },
      { url: 'https://ucmp.berkeley.edu/anapsids/testudines/testudinesmm.html', says: 'the shell plates are fused with the ribs and the vertebrae' },
      { url: 'https://www.columbuszoo.org/animals/aldabra-tortoise', says: 'the Aldabra tortoise can easily live over 100 years; growth rings on the shell show how old they are' },
    ],
  },
  {
    id: 'zeester',
    pic: ['kwartet', 'starfish'],
    src: [
      { url: 'https://oceanconservancy.org/blog/2019/01/03/7-facts-sea-stars-world/', says: 'not fish: no gills, scales or fins; most have five arms, some 10, 20 or 50; up to 15,000 tube feet per arm; eye spots in each arm' },
      { url: 'https://www.nps.gov/articles/000/creaturefeatureacadiaseastar.htm', says: 'eye spots instead of eyes; tube feet under each arm to move' },
    ],
  },
  {
    id: 'octopus',
    pic: ['kwartet', 'octopus'],
    src: [
      { url: 'https://www.smithsonianmag.com/science-nature/ten-curious-facts-about-octopuses-7625828/', says: 'three hearts and blue blood; masters of camouflage; two-thirds of its neurons are in its arms' },
      { url: 'https://www.montereybayaquarium.org/animals/animals-a-to-z/giant-pacific-octopus', says: 'like all octopuses a boneless mollusc; eight arms with suction cups; camouflage' },
    ],
  },
  {
    id: 'lieveheersbeestje',
    pic: ['kwartet', 'ladybug'],
    src: [
      { url: 'https://kids.nationalgeographic.com/animals/invertebrates/facts/ladybug', says: 'lady beetles; colourful to tell predators they taste terrible; about 5,000 species with spots, stripes or no markings; the seven-spotted has three spots a side and one in the middle' },
      { url: 'https://www.colorado.edu/asmagazine/2020/07/21/ladybugs-bright-colors-advertise-toxic-chemical-defenses', says: 'bright colours warn predators of chemical defences' },
    ],
  },
  {
    id: 'hond',
    pic: ['word', 'dog'],
    src: [
      { url: 'https://www.akc.org/expert-advice/health/do-dogs-sweat/', says: 'sweat glands in the paw pads, damp paw prints in warm weather; dogs cool mainly by panting' },
    ],
  },
].map((c) => Object.freeze({ ...c, pic: Object.freeze(c.pic), src: Object.freeze(c.src.map(Object.freeze)) })));

export const CARD_IDS = Object.freeze(CARDS.map((c) => c.id));
export const cardById = (id) => CARDS.find((c) => c.id === id) || null;

/** The small things to do after today's stack (strings `weetjes.do.<n>`), safe for a child with a grown-up near. */
export const DO_TASKS = 8;
