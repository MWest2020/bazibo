// American English (Mark, mail of 24 Dec 2026, on the US analysis: "aanpassen voor de amerikaanse markt", the default
// "apart": a separate en-US next to the British English of the `en` tables). Behind the release flag 'en-us'.
//
// The `en` tables stay British ("colour", "maths"; translation review: en-GB). A device whose first language is en-US
// (navigator.languages[0]: "en-US", "en-US-…") gets, while 'en-us' is on and the app speaks English, every English
// string through `americanize()`: first an explicit US line from `US_LINES` (where the words differ, not only the
// spelling: trousers → pants, Sort the Rubbish → Sort the Trash), else the British line with US spelling (`usSpelling`,
// a fixed word list, never inside a {placeholder}). Anything else (a first language en-GB, plain "en", en-AU, or any other language first) keeps
// British English exactly as before. `tests/en-us.test.js` keeps every line in step with its British original and
// fails on a British word left in any US string.
//
// Pure: no DOM, no storage. i18n.js asks `americanize` through `t()`.

/** British → American spelling, by the start of a word (colour, colours, coloured, colourful). Case is kept. */
const SPELLING = Object.freeze([
  ['colour', 'color'],
  ['favourite', 'favorite'],
  ['favour', 'favor'],
  ['flavour', 'flavor'],
  ['neighbour', 'neighbor'],
  ['harbour', 'harbor'],
  ['armour', 'armor'],
  ['behaviour', 'behavior'],
  ['honour', 'honor'],
  ['humour', 'humor'],
  ['aluminium', 'aluminum'],
  ['jewellery', 'jewelry'],
  ['pyjamas', 'pajamas'],
  ['aeroplane', 'airplane'],
  ['moustache', 'mustache'],
  ['recognis', 'recogniz'],
  ['memoris', 'memoriz'],
  ['apologis', 'apologiz'],
]);
/** Whole words only (a longer word is left alone: "greyhound" stays, "mummy" is not "mom"). */
const WORDS = Object.freeze({
  grey: 'gray',
  greys: 'grays',
  maths: 'math',
  centre: 'center',
  centres: 'centers',
  centred: 'centered',
  metre: 'meter',
  metres: 'meters',
  litre: 'liter',
  litres: 'liters',
  theatre: 'theater',
  practise: 'practice',
  practised: 'practiced',
  practising: 'practicing',
  travelled: 'traveled',
  travelling: 'traveling',
  traveller: 'traveler',
  cancelled: 'canceled',
  realise: 'realize',
  realised: 'realized',
  tyre: 'tire',
  tyres: 'tires',
  plough: 'plow',
  mum: 'mom',
  mums: 'moms',
  nappy: 'diaper',
  nappies: 'diapers',
  defence: 'defense',
  licence: 'license',
  learnt: 'learned',
  spelt: 'spelled',
  whilst: 'while',
  organise: 'organize',
  organised: 'organized',
  organising: 'organizing',
  catalogue: 'catalog',
  catalogues: 'catalogs',
  yoghurt: 'yogurt',
  yoghurts: 'yogurts',
  ladybird: 'ladybug',
  ladybirds: 'ladybugs',
  kilometre: 'kilometer',
  kilometres: 'kilometers',
  centimetre: 'centimeter',
  centimetres: 'centimeters',
  cosy: 'cozy',
  labelled: 'labeled',
  modelling: 'modeling',
  realising: 'realizing',
  cancelling: 'canceling',
  travellers: 'travelers',
  pyjama: 'pajama',
  amongst: 'among',
});

const keepCase = (from, to) =>
  from === from.toUpperCase() && from.length > 1 ? to.toUpperCase() : from[0] === from[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to;

const STEM_RE = new RegExp(`\\b(${SPELLING.map(([b]) => b).join('|')})`, 'gi');
const WORD_RE = new RegExp(`\\b(${Object.keys(WORDS).join('|')})\\b`, 'gi');
const STEMS = Object.fromEntries(SPELLING);

/** One British line in US spelling; {placeholders} are never touched. */
export function usSpelling(s) {
  return String(s)
    .split(/(\{\w+\})/)
    .map((part, k) =>
      k % 2
        ? part
        : part
            .replace(STEM_RE, (m) => keepCase(m, STEMS[m.toLowerCase()]))
            .replace(WORD_RE, (m) => keepCase(m, WORDS[m.toLowerCase()])),
    )
    .join('');
}

/**
 * Lines that differ by more than spelling: key → [the British line it replaces, the US line]. The British line is
 * here so a change to it fails the test until its US line follows (tests/en-us.test.js).
 */
export const US_LINES = Object.freeze({
  // the home screen and the search engines
  'meta.description': [
    "Kids' games with no ads and no tracking, from age 3, for kids of all ages: puzzles, letters, maths, telling time and board games. Everything unlocked for €1.",
    "Kids' games with no ads and no tracking, from age 3, for kids of all ages: puzzles, letters, math, telling time and board games. Everything unlocked for €1.",
  ],
  // Dieren voeren / Feed the Animals: the dog's biscuit is a dog treat in the US
  'voeren.f.koekje': ['Dog biscuit', 'Dog treat'],
  'voeren.u.koekje': ['Dog biscuit', 'Dog treat'],
  'voeren.q.animal.koekje': ['Who likes a dog biscuit?', 'Who likes a dog treat?'],
  'voeren.q.count.hond': ['Give the dog {n} dog biscuits.', 'Give the dog {n} dog treats.'],
  'voeren.yes.hond': ['Yes! A dog likes a dog biscuit.', 'Yes! A dog likes a dog treat.'],
  // Aankleden / Dress Up
  'aankleden.tab.bottoms': ['Trousers and skirts', 'Pants and skirts'],
  'aankleden.item.trui': ['Jumper', 'Sweater'],
  'aankleden.item.broek': ['Trousers', 'Pants'],
  'aankleden.item.ruit': ['Checked trousers', 'Plaid pants'],
  'aankleden.item.gympen': ['Trainers', 'Sneakers'],
  'aankleden.item.mijnbroek': ['My trousers', 'My pants'],
  'aankleden.the.trui': ['the jumper', 'the sweater'],
  'aankleden.the.broek': ['the trousers', 'the pants'],
  'aankleden.the.ruit': ['the checked trousers', 'the plaid pants'],
  'aankleden.the.gympen': ['the trainers', 'the sneakers'],
  'aankleden.the.mijnbroek': ['your own trousers', 'your own pants'],
  'aankleden.item.laarzen': ['Wellies', 'Rain boots'],
  'aankleden.the.laarzen': ['the wellies', 'the rain boots'],
  'afval.item.yoghurt': ['An empty yoghurt pot', 'An empty yogurt cup'],
  // Afval sorteren / Sort the Trash (the bins stay the Dutch ones of Milieu Centraal: only the words are American)
  'games.afval': ['Sort the Rubbish', 'Sort the Trash'],
  'afval.menu': ['Sort the Rubbish', 'Sort the Trash'],
  'afval.howTitle': ['Sort the Rubbish', 'Sort the Trash'],
  'afval.bin.pmd': ['Plastic, tins and cartons', 'Plastic, cans and cartons'],
  'afval.not.pmd': [
    'Hmm, that does not go with the plastic, tins and cartons. Look again!',
    'Hmm, that does not go with the plastic, cans and cartons. Look again!',
  ],
  'afval.item.blik': ['An empty tin', 'An empty can'],
  'afval.item.luier': ['A nappy', 'A diaper'],
  'afval.item.batterij': ['A flat battery', 'A dead battery'],
  'afval.item.zaklamp': ['A broken torch', 'A broken flashlight'],
  'afval.why.shampoo': [
    'An empty plastic bottle goes with the plastic, tins and cartons.',
    'An empty plastic bottle goes with the plastic, cans and cartons.',
  ],
  'afval.why.yoghurt': [
    'An empty plastic pot goes with the plastic, tins and cartons.',
    'An empty plastic tub goes with the plastic, cans and cartons.',
  ],
  'afval.why.melkpak': [
    'A milk carton is a drink carton: it goes with the plastic, tins and cartons, not with the paper.',
    'A milk carton is a drink carton: it goes with the plastic, cans and cartons, not with the paper.',
  ],
  'afval.why.blik': ['An empty tin is metal: it goes with the plastic, tins and cartons.', 'An empty can is metal: it goes with the plastic, cans and cartons.'],
  'afval.why.chips': ['An empty crisp packet goes with the plastic, tins and cartons.', 'An empty chip bag goes with the plastic, cans and cartons.'],
  'afval.why.bakje': ['An aluminium tray is metal: it goes with the plastic, tins and cartons.', 'An aluminum tray is metal: it goes with the plastic, cans and cartons.'],
  'afval.why.jampot': [
    'An empty jar goes in the bottle bank: it becomes new glass. The lid goes with the plastic, tins and cartons.',
    'An empty jar goes in the glass bin: it becomes new glass. The lid goes with the plastic, cans and cartons.',
  ],
  'afval.why.appelmoes': [
    'An empty glass jar goes in the bottle bank: it becomes new glass. The lid goes with the plastic, tins and cartons.',
    'An empty glass jar goes in the glass bin: it becomes new glass. The lid goes with the plastic, cans and cartons.',
  ],
  'afval.why.augurken': [
    'An empty glass jar goes in the bottle bank: it becomes new glass. The lid goes with the plastic, tins and cartons.',
    'An empty glass jar goes in the glass bin: it becomes new glass. The lid goes with the plastic, cans and cartons.',
  ],
  'afval.why.luier': ['A nappy is general waste.', 'A diaper goes in the trash.'],
  'afval.why.piepschuim': [
    'Polystyrene goes in general waste, not with the plastic, tins and cartons.',
    'Foam packaging goes in the trash, not with the plastic, cans and cartons.',
  ],
  'afval.why.batterij': ['Flat batteries go back to the shop: there is a box for them.', 'Dead batteries go back to the store: there is a box for them.'],
  'afval.how.t1': [
    'Drag each thing to the right bin, or tap the bin. Green is food and garden waste, blue is paper, the bottle bank is for glass.',
    'Drag each thing to the right bin, or tap the bin. Green is food and yard waste, blue is paper, the glass bin is for glass.',
  ],
  'afval.how.t2': [
    'Now with all the bins at home: food and garden, paper, the orange bin (plastic, tins and cartons), the bottle bank and general waste.',
    'Now with all the bins at home: food and yard waste, paper, the orange bin (plastic, cans and cartons), the glass bin and the trash.',
  ],
  // Afval, more of the same words
  'afval.bin.glas': ['Bottle bank', 'Glass bin'],
  'afval.bin.rest': ['General waste', 'Trash'],
  'afval.not.glas': ['Hmm, that does not go in the bottle bank. Look again!', 'Hmm, that does not go in the glass bin. Look again!'],
  'afval.not.rest': ['Hmm, that does not need to be general waste. It can go somewhere else!', 'Hmm, that does not need to go in the trash. It can go somewhere else!'],
  'afval.item.chips': ['An empty crisp packet', 'An empty chip bag'],
  'afval.why.pizzadoos': ['A clean pizza box goes with the paper. Food still on it? Then it is general waste.', 'A clean pizza box goes with the paper. Food still on it? Then it goes in the trash.'],
  'afval.why.fles': ['An empty glass sauce bottle goes in the bottle bank: it becomes new glass.', 'An empty glass sauce bottle goes in the glass bin: it becomes new glass.'],
  'afval.why.potje': ['An empty glass jar goes in the bottle bank.', 'An empty glass jar goes in the glass bin.'],
  'afval.why.olie': ['An empty glass bottle goes in the bottle bank: it becomes new glass.', 'An empty glass bottle goes in the glass bin: it becomes new glass.'],
  'afval.why.kauwgom': ['Chewing gum is general waste.', 'Chewing gum goes in the trash.'],
  'afval.why.drinkglas': ['A drinking glass is different glass from jars and bottles. Broken? Then it is general waste, not for the bottle bank.', 'A drinking glass is different glass from jars and bottles. Broken? Then it goes in the trash, not in the glass bin.'],
  'afval.why.stofzak': ['A vacuum cleaner bag is general waste.', 'A vacuum cleaner bag goes in the trash.'],
  'afval.why.netje': ['A net bag from oranges is general waste: it gets stuck in the plastic sorting machines.', 'A net bag from oranges goes in the trash: it gets stuck in the plastic sorting machines.'],
  'speelplek.howText': ['Pick up Cube, Ball, Tri or anything else and put it where you like. Tap the fridge, the wardrobe or the door: they open. There is nothing to win. Play the way you like.', 'Pick up Cube, Ball, Tri or anything else and put it where you like. Tap the fridge, the closet or the door: they open. There is nothing to win. Play the way you like.'],
  // Gevoelens / Feelings
  'gevoelens.story.brief': ['There is a letter for Tri in the letterbox!', 'There is a letter for Tri in the mailbox!'],
  'gevoelens.why.brief': ['Tri hardly ever gets post.', 'Tri hardly ever gets mail.'],
  'gevoelens.mixed.vallen': ['Ball falls off the bike and gets a plaster. Then Ball rides on anyway.', 'Ball falls off the bike and gets a bandage. Then Ball rides on anyway.'],
  // Keukentje / Little Kitchen
  'keuken.step.appeltaart.2': ['Dough into the tin', 'Dough into the pan'],
  // Klok kijken / Telling Time: on en-US the a.m./p.m. clock instead of the 24-hour clock (Common Core 2.MD.C.7)
  'klok.tier.t5': ['every minute and 24 hours', 'every minute, a.m. and p.m.'],
  'klok.lockedLead': [
    'Whole hours, half hours and the daily routine are free, on the digital clock and the alarm clock too. Quarter hours, minutes and the 24-hour clock are in the full version.',
    'Whole hours, half hours and the daily routine are free, on the digital clock and the alarm clock too. Quarter hours, minutes and a.m. and p.m. are in the full version.',
  ],
  'klok.why24': ['On the 24-hour clock, {a} is {aPart} and {b} is {bPart}.', 'With a.m. and p.m., {a} is {aPart} and {b} is {bPart}.'],
  'klok.digTier.t3': ['the 24‑hour clock', 'a.m. and p.m.'],
  'klok.dig.write24': ['What is this on the 24‑hour clock?', 'What time is this? Pick a.m. or p.m.'],
  'klok.dig.clock24': ['What time is it on the 24‑hour clock?', 'What time is it? Pick a.m. or p.m.'],
  'klok.dig.hint24': [
    'After twelve noon the hours count on: 13:00 is one o’clock, 14:00 is two o’clock in the afternoon.',
    'a.m. is from midnight to noon, p.m. is from noon to midnight: 1:00 p.m. is one o’clock in the afternoon.',
  ],
  'klok.dig.hintLater': ['Look at the hour: the bigger it is, the later in the day.', 'Look at a.m. or p.m. first: p.m. is later in the day. Then look at the hour: 12 comes first, then 1, 2, 3.'],
  'klok.alarmTier.t3': ['the 24‑hour alarm clock', 'the alarm clock with a.m. and p.m.'],
  // Rusttafel / Calm Table: a sandpit is a sandbox in the US
  'rusttafel.act.graven': ['Sandpit', 'Sandbox'],
  'rusttafel.lockedLead': [
    'Sprinkling with four colours and the Pond are free. All the colours, the magic spoon, the bottles, Sandpit, Little lights and Colour wind are in the full version.',
    'Sprinkling with four colors and the Pond are free. All the colors, the magic spoon, the bottles, Sandbox, Little lights and Color wind are in the full version.',
  ],
  // Speelplek / Playroom
  'speelplek.n.kast': ['Wardrobe', 'Closet'],
  'speelplek.on.kast': ['The wardrobe is open.', 'The closet is open.'],
  'speelplek.off.kast': ['The wardrobe is closed.', 'The closet is closed.'],
  'speelplek.at.kast': ['in the wardrobe', 'in the closet'],
  'speelplek.n.brievenbus': ['Letterbox', 'Mailbox'],
  'speelplek.on.brievenbus': ['The letterbox is open.', 'The mailbox is open.'],
  'speelplek.off.brievenbus': ['The letterbox is closed.', 'The mailbox is closed.'],
  'speelplek.at.brievenbus': ['in the letterbox', 'in the mailbox'],
  'speelplek.n.kraan': ['Tap', 'Faucet'],
  'speelplek.on.kraan': ['The tap is running.', 'The faucet is running.'],
  'speelplek.off.kraan': ['The tap is off.', 'The faucet is off.'],
  // Verhalen / Stories
  'verhalen.ooievaar.1': ['The fox invites the stork to dinner. He makes soup, in a flat dish.', 'The fox invites the stork to dinner. He makes soup, in a shallow dish.'],
  // Weetjes / Animal Facts
  'weetjes.c.eekhoorn.tekst': ['In autumn a squirrel hides nuts and seeds. It eats them in the winter.', 'In the fall a squirrel hides nuts and seeds. It eats them in the winter.'],
  // Winkeltje / Little Shop
  'winkel.a.lolly': ['a lolly', 'a lollipop'],
  'winkel.item.lolly': ['lolly', 'lollipop'],
  'winkel.a.cookie': ['a biscuit', 'a cookie'],
  'winkel.item.cookie': ['biscuit', 'cookie'],
});

/** Spellings that sound the same both ways (never math/maths): American → British, for Voorlezen's clips, which were
 *  spoken from the British lines (voorlezen-clips.js planText). */
const SAME_SOUND = Object.freeze({ color: 'colour', favorite: 'favourite', flavor: 'flavour', neighbor: 'neighbour', harbor: 'harbour', armor: 'armour', behavior: 'behaviour', honor: 'honour', humor: 'humour', gray: 'grey', center: 'centre', centered: 'centred', meter: 'metre', liter: 'litre', theater: 'theatre', organiz: 'organis', recogniz: 'recognis', memoriz: 'memoris', realiz: 'realis', yogurt: 'yoghurt', traveling: 'travelling', traveled: 'travelled', kilometer: 'kilometre' });
const SAME_RE = new RegExp(`\\b(${Object.keys(SAME_SOUND).join('|')})`, 'gi');

/** A US sentence with the British spelling of the words that sound the same (pure). */
export function britishSpelling(s) {
  return String(s).replace(SAME_RE, (m) => keepCase(m, SAME_SOUND[m.toLowerCase()]));
}

/** The US line for `key`, given its British line `en` (undefined stays undefined). */
export function americanize(key, en) {
  if (en === undefined) return en;
  const line = US_LINES[key];
  if (line && line[0] === en) return line[1];
  return usSpelling(en);
}

/** Is the device American English? Its first language is en-US (or en-US-…). */
export function isUsDevice(tags = []) {
  // the device's first language only: Chrome's default list in the Netherlands is "nl-NL, nl, en-US, en", and a Dutch
  // child who picks English keeps British English
  const t = String(tags[0] || '').replace(/_/g, '-').toLowerCase();
  return t === 'en-us' || t.startsWith('en-us-');
}

/** British words that must never reach a US screen (tests/en-us.test.js runs it over every US string). */
export const BRITISH = /\b(colour\w*|favourit\w*|flavour\w*|neighbour\w*|harbour\w*|grey|maths|centre[sd]?|rubbish|trousers|jumpers?|trainers|nappy|nappies|letterbox|biscuits?|lolly|torch|aeroplane|aluminium|tins?|crisps?|bottle bank|yoghurt|ladybirds?|wellies|general waste|wardrobe|plaster|mum|post|24[-‑]hour|autumn|practis\w*)\b/i;
