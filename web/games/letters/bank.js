// The word bank of the word games (Letters, Egeltje, Slangetje): our own list of concrete,
// everyday things a child of 4 to 8 knows, each with one picture (pictures.js) and a word in Dutch
// and in English. Plain data and pure rules, no DOM. Mark checks these lists.
//
// Rules for a word (tested in tests/words.test.js):
//   - a thing you can point at, in its everyday word: no brand names, nothing scary, violent or
//     for grown-ups, nothing that could be said meanly to a child (BLOCKLIST);
//   - Dutch spelled as the Woordenlijst (Groene Boekje) has it, English as British schools spell
//     it (tortoise, torch, biscuit, conker), lowercase, the letters a-z only: no accents, no
//     spaces, no hyphens; a Dutch word never starts with the lange ij (its capital is IJ), and the
//     words that are built letter by letter (BUILD, Egeltje, Slangetje) have no ij at all (the
//     lange ij is one letter in Dutch schools, never an i tile and a j tile);
//   - the picture plainly shows that word to a young child (tools/word-pictures.html).
// `tools/gen-word-pairs.mjs` checks the spelling against the OpenTaal word list (Dutch) and 12dicts
// (English) and writes pairs.js: per word the other words a wrong letter in a gap would spell.

/** [picture, Dutch, English]: one line per picture. */
export const BANK = Object.freeze([
  // Letters' first nineteen
  ['sun', 'zon', 'sun'],
  ['house', 'huis', 'house'],
  ['fish', 'vis', 'fish'],
  ['flower', 'bloem', 'flower'],
  ['dog', 'hond', 'dog'],
  ['car', 'auto', 'car'],
  ['cat', 'kat', 'cat'],
  ['bird', 'vogel', 'bird'],
  ['boat', 'boot', 'boat'],
  ['turtle', 'schildpad', 'tortoise'],
  ['elephant', 'olifant', 'elephant'],
  ['rocket', 'raket', 'rocket'],
  ['apple', 'appel', 'apple'],
  ['banana', 'banaan', 'banana'],
  ['grapes', 'druiven', 'grapes'],
  ['carrot', 'wortel', 'carrot'],
  ['pear', 'peer', 'pear'],
  ['mushroom', 'paddenstoel', 'mushroom'],
  ['ball', 'bal', 'ball'],
  // fruit and food
  ['strawberry', 'aardbei', 'strawberry'],
  ['cherries', 'kersen', 'cherries'],
  ['lemon', 'citroen', 'lemon'],
  ['melon', 'watermeloen', 'watermelon'],
  ['orange', 'sinaasappel', 'orange'],
  ['blueberry', 'bosbes', 'blueberry'],
  ['water', 'water', 'water'],
  ['salt', 'zout', 'salt'],
  ['milk', 'melk', 'milk'],
  ['egg', 'ei', 'egg'],
  ['bread', 'brood', 'bread'],
  ['cheese', 'kaas', 'cheese'],
  ['tomato', 'tomaat', 'tomato'],
  ['lettuce', 'sla', 'lettuce'],
  ['cucumber', 'komkommer', 'cucumber'],
  ['pasta', 'pasta', 'pasta'],
  ['leek', 'prei', 'leek'],
  ['onion', 'ui', 'onion'],
  ['garlic', 'knoflook', 'garlic'],
  ['broccoli', 'broccoli', 'broccoli'],
  ['potato', 'aardappel', 'potato'],
  ['pancakes', 'pannenkoeken', 'pancakes'],
  ['pizza', 'pizza', 'pizza'],
  ['soup', 'soep', 'soup'],
  ['pie', 'taart', 'pie'],
  ['salad', 'salade', 'salad'],
  ['peanut', 'pinda', 'peanut'],
  ['lolly', 'lolly', 'lolly'],
  ['biscuit', 'koekje', 'biscuit'],
  ['mug', 'mok', 'mug'],
  // animals
  ['cow', 'koe', 'cow'],
  ['hen', 'kip', 'hen'],
  ['chick', 'kuiken', 'chick'],
  ['pig', 'varken', 'pig'],
  ['piglet', 'big', 'piglet'],
  ['lamb', 'lam', 'lamb'],
  ['goat', 'geit', 'goat'],
  ['goose', 'gans', 'goose'],
  ['hedgehog', 'egel', 'hedgehog'],
  ['rabbit', 'konijn', 'rabbit'],
  ['squirrel', 'eekhoorn', 'squirrel'],
  ['owl', 'uil', 'owl'],
  ['crab', 'krab', 'crab'],
  ['snail', 'slak', 'snail'],
  ['mouse', 'muis', 'mouse'],
  ['frog', 'kikker', 'frog'],
  ['butterfly', 'vlinder', 'butterfly'],
  ['mole', 'mol', 'mole'],
  ['lion', 'leeuw', 'lion'],
  ['giraffe', 'giraf', 'giraffe'],
  ['flamingo', 'flamingo', 'flamingo'],
  ['parrot', 'papegaai', 'parrot'],
  // outside
  ['tree', 'boom', 'tree'],
  ['leaf', 'blad', 'leaf'],
  ['bush', 'struik', 'bush'],
  ['stone', 'steen', 'stone'],
  ['log', 'boomstam', 'log'],
  ['conker', 'kastanje', 'conker'],
  ['shell', 'schelp', 'shell'],
  ['castle', 'kasteel', 'castle'],
  ['bucket', 'emmer', 'bucket'],
  ['hay', 'hooi', 'hay'],
  ['star', 'ster', 'star'],
  ['moon', 'maan', 'moon'],
  ['cloud', 'wolk', 'cloud'],
  ['drop', 'druppel', 'drop'],
  ['rainbow', 'regenboog', 'rainbow'],
  ['snowman', 'sneeuwpop', 'snowman'],
  // things at home and to play with
  ['door', 'deur', 'door'],
  ['bed', 'bed', 'bed'],
  ['pot', 'pot', 'pot'],
  ['coat', 'jas', 'coat'],
  ['cap', 'pet', 'cap'],
  ['bus', 'bus', 'bus'],
  ['train', 'trein', 'train'],
  ['book', 'boek', 'book'],
  ['pencil', 'potlood', 'pencil'],
  ['drawing', 'tekening', 'drawing'],
  ['newspaper', 'krant', 'newspaper'],
  ['envelope', 'envelop', 'envelope'],
  ['box', 'doos', 'box'],
  ['bottle', 'fles', 'bottle'],
  ['jar', 'jampot', 'jar'],
  ['tin', 'blik', 'tin'],
  ['torch', 'zaklamp', 'torch'],
  ['phone', 'telefoon', 'phone'],
  ['balloon', 'ballon', 'balloon'],
  ['kite', 'vlieger', 'kite'],
  ['teddy', 'teddybeer', 'teddy'],
  ['blocks', 'blokken', 'blocks'],
  ['dice', 'dobbelsteen', 'dice'],
  ['heart', 'hart', 'heart'],
  ['circle', 'cirkel', 'circle'],
  ['triangle', 'driehoek', 'triangle'],
  ['square', 'vierkant', 'square'],
]);

/**
 * More words for the smallest pools (the release flags letters-meer, zweeds-meer, woordzoeker-meer
 * and doolhof-meer; Mark's mail of 8 Dec 2026: "Ja, top. En ik snap dat er meer tekeningen gemaakt
 * moeten worden. Het is wel nodig voor de speelbaarheid"): above all three-letter words for Letters'
 * "Woordje maken" tier 1 and the Zweedse puzzel for 4-5, each with a new drawing (pictures-more.js) or one another game already ships
 * (the bee of Kleurenkermis). Plain data like BANK, the same rules (tests/words.test.js); a game takes
 * them only with `more` (its code checks isOn('<game>-meer')), so with the flag off every pool is
 * exactly as before.
 */
export const BANK_MORE = Object.freeze([
  // both words three letters
  ['fox', 'vos', 'fox'],
  ['pan', 'pan', 'pan'],
  ['pen', 'pen', 'pen'],
  ['net', 'net', 'net'],
  ['bag', 'tas', 'bag'],
  ['jug', 'kan', 'jug'],
  ['top', 'tol', 'top'],
  ['ram', 'ram', 'ram'],
  ['web', 'web', 'web'],
  // a three-letter Dutch word
  ['comb', 'kam', 'comb'],
  ['doll', 'pop', 'doll'],
  ['bell', 'bel', 'bell'],
  ['gate', 'hek', 'gate'],
  ['barrel', 'ton', 'barrel'],
  ['skirt', 'rok', 'skirt'],
  ['sock', 'sok', 'sock'],
  ['bowl', 'kom', 'bowl'],
  ['branch', 'tak', 'branch'],
  ['cart', 'kar', 'cart'],
  ['juice', 'sap', 'juice'],
  ['seesaw', 'wip', 'seesaw'],
  ['scarf', 'das', 'scarf'],
  ['rubber', 'gum', 'rubber'],
  ['chef', 'kok', 'chef'],
  ['wool', 'wol', 'wool'],
  ['bone', 'bot', 'bone'],
  ['mosquito', 'mug', 'mosquito'],
  // a three-letter English word (and the Dutch kop)
  ['hat', 'hoed', 'hat'],
  ['bat', 'vleermuis', 'bat'],
  ['cup', 'kop', 'cup'],
  ['ant', 'mier', 'ant'],
  ['nut', 'noot', 'nut'],
  ['peg', 'wasknijper', 'peg'],
  ['bin', 'prullenbak', 'bin'],
  ['fan', 'waaier', 'fan'],
  ['tap', 'kraan', 'tap'],
  ['zip', 'rits', 'zip'],
  ['bib', 'slab', 'bib'],
  ['van', 'busje', 'van'],
  ['pin', 'speld', 'pin'],
  ['mop', 'zwabber', 'mop'],
  ['pod', 'peul', 'pod'],
  ['map', 'kaart', 'map'],
  // four letters
  ['tent', 'tent', 'tent'],
  ['bee', 'bij', 'bee'],
]);

/**
 * German words for the bank's pictures (#261; Mark's answer to the digest of 14 Dec 2026), behind the
 * shared release flag `woorden-de` and only while the app speaks German: by picture, the everyday word a
 * German child of 4 to 8 uses for it, checked by a native-quality review (docs/reference/i18n-de.md).
 * Stored lowercase a-z like the bank; German nouns are written with a capital, so the games show them in
 * capitals (HUND) and say them with one (Hund). Only words without ä, ö, ü or ß: the games' letters are
 * a-z, and writing "Kuken" or "Fussball" would teach a wrong spelling, so a picture whose German word has
 * one has no German word here (Schildkröte, Löwe, Käse, Tür, Würfel, Mütze ...), and neither has a picture
 * whose German word another picture already has. A game takes the German words only for the pictures
 * listed (wordsOf), so with the flag off nothing of it is used.
 */
export const DE_BANK = Object.freeze({
  // Letters' first nineteen
  sun: 'sonne', house: 'haus', fish: 'fisch', flower: 'blume', dog: 'hund', car: 'auto', cat: 'katze', bird: 'vogel', boat: 'boot',
  elephant: 'elefant', rocket: 'rakete', apple: 'apfel', banana: 'banane', grapes: 'trauben', carrot: 'karotte', pear: 'birne',
  mushroom: 'pilz', ball: 'ball',
  // fruit and food
  strawberry: 'erdbeere', cherries: 'kirschen', lemon: 'zitrone', melon: 'melone', orange: 'orange', blueberry: 'blaubeere',
  water: 'wasser', salt: 'salz', milk: 'milch', bread: 'brot', tomato: 'tomate', cucumber: 'gurke', pasta: 'nudeln',
  onion: 'zwiebel', garlic: 'knoblauch', broccoli: 'brokkoli', potato: 'kartoffel', pizza: 'pizza', soup: 'suppe', pie: 'kuchen',
  salad: 'salat', peanut: 'erdnuss', biscuit: 'keks', mug: 'becher',
  // animals
  cow: 'kuh', hen: 'huhn', pig: 'schwein', piglet: 'ferkel', lamb: 'lamm', goat: 'ziege', goose: 'gans', hedgehog: 'igel',
  rabbit: 'hase', owl: 'eule', crab: 'krabbe', snail: 'schnecke', mouse: 'maus', frog: 'frosch', mole: 'maulwurf', giraffe: 'giraffe',
  flamingo: 'flamingo', parrot: 'papagei',
  // outside
  tree: 'baum', leaf: 'blatt', bush: 'busch', stone: 'stein', log: 'baumstamm', conker: 'kastanie', shell: 'muschel', castle: 'burg',
  bucket: 'eimer', hay: 'heu', star: 'stern', moon: 'mond', cloud: 'wolke', drop: 'tropfen', rainbow: 'regenbogen', snowman: 'schneemann',
  // things at home and to play with
  bed: 'bett', pot: 'topf', coat: 'jacke', cap: 'kappe', bus: 'bus', train: 'zug', book: 'buch', pencil: 'stift', drawing: 'bild',
  newspaper: 'zeitung', box: 'kiste', bottle: 'flasche', jar: 'glas', tin: 'dose', phone: 'telefon', balloon: 'ballon', kite: 'drachen',
  teddy: 'teddy', heart: 'herz', circle: 'kreis', triangle: 'dreieck', square: 'quadrat',
});
/** The same for BANK_MORE's pictures (with `more`, the games' <game>-meer flags). */
export const DE_BANK_MORE = Object.freeze({
  fox: 'fuchs', pan: 'pfanne', net: 'netz', bag: 'tasche', jug: 'kanne', top: 'kreisel', ram: 'schaf', comb: 'kamm', doll: 'puppe',
  bell: 'glocke', gate: 'tor', barrel: 'fass', skirt: 'rock', sock: 'socke', bowl: 'schale', branch: 'ast', cart: 'karren', juice: 'saft',
  seesaw: 'wippe', scarf: 'schal', chef: 'koch', wool: 'wolle', bone: 'knochen', hat: 'hut', bat: 'fledermaus', cup: 'tasse',
  ant: 'ameise', nut: 'nuss', peg: 'klammer', pin: 'nadel', pod: 'erbsen', map: 'karte', tent: 'zelt', bee: 'biene',
});

/** The bank's rows: BANK, and with `more` (<game>-meer) BANK_MORE after it. */
export const bankRows = (more = false) => (more ? [...BANK, ...BANK_MORE] : BANK);

/** Every word of a language as [word, picture], in the bank's order (with `more`: BANK_MORE too). */
export const wordsOf = (lang, more = false) =>
  lang === 'de'
    ? bankRows(more).filter(([pic]) => DE_BANK[pic] || (more && DE_BANK_MORE[pic])).map(([pic]) => [DE_BANK[pic] || DE_BANK_MORE[pic], pic])
    : bankRows(more).map(([pic, nl, en]) => [lang === 'en' ? en : nl, pic]);

/**
 * Words to build letter by letter (Letters' "Woordje maken", Egeltje's tiers 1 and 2), with the
 * picture only from tier 2 on, so only pictures that cannot be read as another word (no door in a
 * tree stump, no haystack). Tier 1 three letters, one sound per letter (no ui, oo, sh, ck, ow, no
 * aa-sounding a as in sla, no d that sounds like t as in bed); tiers 2 and 3 three or four letters,
 * also the words children learn by heart early: common sound pairs (huis, boot, fish, boat), a
 * final d or b that sounds like t or p (hond, blad, krab), an unstressed e (egel) and English
 * spellings like kite, mole, ball, salt and soup. English "car" (an r-controlled vowel) stays in
 * tier 1 from the first list.
 */
export const BUILD_WORDS = Object.freeze({
  nl: Object.freeze({
    t1: Object.freeze(['zon', 'vis', 'kat', 'bal', 'kip', 'big', 'mol', 'mok', 'pet', 'bus', 'pot', 'jas']),
    t2: Object.freeze(['zon', 'vis', 'kat', 'bal', 'huis', 'boot', 'hond', 'peer', 'kip', 'big', 'mol', 'mok', 'pet', 'bus', 'pot', 'jas',
      'sla', 'bed', 'kaas', 'melk', 'zout', 'soep', 'koe', 'boom', 'blad', 'boek', 'doos', 'fles', 'blik', 'egel', 'krab', 'slak', 'muis', 'uil',
      'geit', 'gans', 'ster', 'maan', 'wolk', 'hart']),
  }),
  // German (woorden-de, #261): t2 only so far, the short words of Woordzoeker's 4-5 (three or four letters,
  // pictures that cannot be read as another word); t1 waits for Letters and Egeltje in German
  de: Object.freeze({
    t1: Object.freeze([]),
    t2: Object.freeze(['hund', 'haus', 'ball', 'boot', 'baum', 'maus', 'igel', 'hase', 'gans', 'lamm', 'eule', 'bett', 'topf', 'bus', 'zug',
      'buch', 'glas', 'dose', 'herz', 'mond', 'burg', 'keks', 'salz', 'brot', 'kuh', 'huhn', 'pilz', 'auto']),
  }),
  en: Object.freeze({
    t1: Object.freeze(['sun', 'cat', 'dog', 'car', 'hen', 'pig', 'box', 'tin', 'log', 'bed', 'bus', 'mug', 'cap', 'pot']),
    t2: Object.freeze(['sun', 'cat', 'dog', 'car', 'fish', 'boat', 'ball', 'hen', 'pig', 'box', 'tin', 'log', 'egg', 'bed', 'bus', 'mug', 'cap',
      'pot', 'coat', 'milk', 'salt', 'soup', 'leek', 'cow', 'tree', 'leaf', 'book', 'crab', 'frog', 'goat', 'owl', 'mole', 'bush', 'star', 'moon',
      'kite', 'drop', 'jar']),
  }),
});

/**
 * The words BUILD_WORDS gains with `more` (<game>-meer), by the same rules: tier 1 three letters with
 * one sound per letter (no final d or b that sounds like t or p, so not the Dutch "web"; no doubled
 * letter, no ck, no silent e), tiers 2 and 3 also those of three or four letters children learn by
 * heart early (bell, doll, sock, wool, gate, bone, cart, bee; hoed, mier, noot, rits, slab, peul, web).
 */
export const BUILD_MORE = Object.freeze({
  de: Object.freeze({ t1: Object.freeze([]), t2: Object.freeze(['hut', 'ast', 'tor', 'rock', 'kamm', 'netz', 'fass', 'saft', 'nuss', 'zelt', 'koch']) }),
  nl: Object.freeze({
    t1: Object.freeze(['vos', 'pan', 'pen', 'net', 'tas', 'kan', 'tol', 'ram', 'kam', 'pop', 'bel', 'hek', 'ton', 'rok', 'sok', 'kom', 'tak',
      'kar', 'sap', 'wip', 'das', 'gum', 'kok', 'wol', 'bot', 'mug', 'kop']),
    t2: Object.freeze(['web', 'hoed', 'mier', 'noot', 'rits', 'slab', 'peul', 'tent']),
  }),
  en: Object.freeze({
    t1: Object.freeze(['fox', 'pan', 'pen', 'net', 'bag', 'jug', 'top', 'ram', 'web', 'hat', 'bat', 'cup', 'ant', 'nut', 'peg', 'bin', 'fan',
      'tap', 'zip', 'bib', 'van', 'pin', 'mop', 'pod', 'map']),
    t2: Object.freeze(['bell', 'doll', 'gate', 'sock', 'bowl', 'cart', 'wool', 'bone', 'tent', 'bee']),
  }),
});

/**
 * The words to build in a tier (t1 or t2; t3 builds t2's): BUILD_WORDS, and with `more` (<game>-meer)
 * BUILD_MORE's after them. Tier 2 also takes every new tier-1 word, as it takes the old ones.
 */
export function buildWords(lang, tier, more = false) {
  const L = lang === 'en' || lang === 'de' ? lang : 'nl';
  const t = tier === 't1' ? 't1' : 't2';
  const base = BUILD_WORDS[L][t];
  if (!more) return base;
  const add = t === 't1' ? BUILD_MORE[L].t1 : [...BUILD_MORE[L].t1, ...BUILD_MORE[L].t2];
  return Object.freeze([...base, ...add.filter((w) => !base.includes(w))]);
}

/**
 * Egeltje's tier 3: longer words (5 to 8 letters), found by the picture alone (the letters lie in
 * the garden), so only pictures that plainly show one word. No lange ij.
 */
export const LONG_WORDS = Object.freeze({
  nl: Object.freeze(['bloem', 'vogel', 'appel', 'raket', 'wortel', 'banaan', 'olifant', 'kikker', 'tomaat', 'pizza', 'pasta', 'salade',
    'aardbei', 'citroen', 'ballon', 'potlood', 'vlieger', 'kasteel', 'telefoon', 'flamingo', 'papegaai', 'kuiken',
    'schelp', 'struik', 'trein', 'kersen', 'brood', 'druppel']),
  en: Object.freeze(['flower', 'apple', 'rocket', 'carrot', 'banana', 'grapes', 'elephant', 'rabbit', 'parrot', 'tomato', 'pizza', 'pasta',
    'salad', 'lemon', 'balloon', 'pencil', 'castle', 'potato', 'peanut', 'snail', 'train', 'cloud', 'shell', 'bread', 'cheese', 'flamingo',
    'squirrel']),
});

/**
 * Words that never appear on a child's screen in any word game, in either language: rude words,
 * words for the body that children use to tease, scary or violent words and brand names. A word
 * on this list may still turn up in pairs.js, which lists the words a wrong letter would spell
 * so that those letters are never offered.
 */
export const BLOCKLIST = Object.freeze([
  // rude or teasing
  'kut', 'lul', 'pik', 'tiet', 'tieten', 'kont', 'reet', 'poep', 'pies', 'pis', 'kak', 'scheet', 'hoer', 'slet', 'sukkel', 'dom', 'dik', 'lelijk',
  'stom', 'gek', 'mongool', 'homo', 'kanker', 'tering', 'tyfus', 'klote', 'shit', 'fuck', 'seks', 'sex', 'bil', 'billen', 'naakt', 'bloot',
  'ass', 'arse', 'butt', 'bum', 'tit', 'tits', 'boob', 'boobs', 'poo', 'poop', 'pee', 'wee', 'piss', 'crap', 'damn', 'hell', 'dick', 'cock',
  'cunt', 'slut', 'whore', 'fag', 'gay', 'fat', 'ugly', 'stupid', 'dumb', 'idiot', 'nude', 'naked', 'sexy',
  // scary or violent
  'dood', 'doden', 'moord', 'bloed', 'mes', 'zwaard', 'pistool', 'geweer', 'bom', 'oorlog', 'spook', 'heks', 'monster', 'graf', 'kist',
  'schedel', 'gif', 'vechten', 'slaan', 'dead', 'die', 'kill', 'murder', 'blood', 'knife', 'sword', 'gun', 'rifle', 'bomb', 'war', 'ghost',
  'witch', 'grave', 'coffin', 'skull', 'poison', 'fight', 'hit', 'nazi', 'drug', 'drugs', 'bier', 'beer', 'wijn', 'wine', 'sigaret', 'cigarette',
  // brands
  'lego', 'duplo', 'playmobil', 'barbie', 'nutella', 'cola', 'fanta', 'sprite', 'pepsi', 'nike', 'adidas', 'ipad', 'iphone', 'google',
  'youtube', 'tiktok', 'disney', 'nintendo', 'xbox', 'mcdonalds', 'hema', 'albert', 'jumbo', 'smarties', 'oreo', 'kitkat', 'mars', 'twix',
]);

/** Parts of a word that are rude wherever they appear (the rest of the blocklist is whole words only: hoera, chocolade). */
export const BLOCKED_PARTS = Object.freeze(['fuck', 'shit', 'cunt', 'nazi', 'kanker']);

// ---------- the gaps: which letter of a word may be left out ----------
// A gap is always a sound of its own: never the first or the last letter, never one letter of a
// group that makes one sound together (Dutch ui, oo, eeuw, sch, ng; English sh, ck, oa and the
// r-coloured er, ir and ur), never a doubled letter (pp, ll), never a silent one (the t of castle,
// the e of grapes), never an unstressed -le or -el at the end of an English word.

const NL_GROUPS = ['sch', 'eeuw', 'ieuw', 'aai', 'ooi', 'oei', 'ch', 'ng', 'nk', 'ij', 'ei', 'ui', 'ou', 'au', 'eu', 'oe', 'ie', 'aa', 'ee', 'oo', 'uu', 'uw', 'nj', 'sj', 'tj'];
const EN_GROUPS = ['igh', 'dge', 'tch', 'sh', 'ch', 'th', 'wh', 'ph', 'ck', 'ng', 'nk', 'gh', 'qu', 'wr', 'kn', 'ai', 'ay', 'ea', 'ee', 'ei', 'ey', 'ie', 'oa', 'oe', 'oo', 'ou', 'ow', 'oi', 'oy', 'au', 'aw', 'ew', 'ue', 'ui', 'er', 'ir', 'ur'];

/** Letters that are silent or do not sound as themselves in one word, by index. */
const ODD = Object.freeze({
  nl: { teddybeer: [4], pizza: [3] },
  en: { cheese: [4], castle: [3], onion: [1, 2, 3], lettuce: [4, 5], biscuit: [3], orange: [4], tortoise: [6] },
});

// German (the release flag woorden-de-2, docs/reference/words-de.md): sch, ch, ck, tz, ng, nk, pf, ph, qu, the
// vowel pairs ei, ai, ie, eu, au, äu and a vowel with the h that only makes it long (Kuh, Huhn, Zähne) each make one sound
const DE_GROUPS = ['tsch', 'sch', 'chs', 'ch', 'ck', 'tz', 'dt', 'th', 'sh', 'ng', 'nk', 'pf', 'ph', 'qu', 'ei', 'ai', 'ie', 'eu', 'au', 'aa', 'ee', 'oo', 'ah', 'eh', 'ih', 'oh', 'uh',
  'äu', 'äh', 'öh', 'üh'];

/** German: the indexes of `word` that may be a gap (the same idea as gapsOf; never c, v, x or y, never the e of an unstressed -el, -en, -er or -e). */
function gapsDe(word) {
  const out = new Set();
  for (let k = 1; k < word.length - 1; k++) out.add(k);
  for (let k = 0; k < word.length; k++) {
    for (const g of DE_GROUPS) if (word.startsWith(g, k)) for (let j = k; j < k + g.length; j++) out.delete(j);
    if (k > 0 && word[k] === word[k - 1]) [k, k - 1].forEach((j) => out.delete(j));
    if ('cvxy'.includes(word[k])) out.delete(k);
  }
  if (/e[lnr]$/.test(word)) out.delete(word.length - 2);
  if (/^s[pt]/.test(word)) out.delete(1); // the sp and st at the start sound "schp" and "scht" (Stern)
  return [...out].sort((a, b) => a - b);
}

// French (the release flag woorden-fr, docs/reference/words-fr.md): letter groups that make one sound together:
// euil, ouil, tion, eau, ou, oi, oê, ai, ay, oy, uy, ei, ie, au, eu, œu, ch, ph, gn, qu, gu, th, ill, the nasal vowels (a vowel before n or m that is
// not followed by a vowel: on, an, en, in, un, ain, ein, oin, ien) and the é of -er and -ez at the end
const FR_GROUPS = ['euil', 'ouil', 'tion', 'eau', 'ill', 'ou', 'oi', 'oê', 'ai', 'ay', 'oy', 'uy', 'ei', 'ie', 'au', 'eu', 'œu', 'ch', 'ph', 'gn', 'qu', 'gu', 'th'];

/** French: the indexes of `word` that may be a gap (never a group above, a doubled letter, a soft c or g, an s between vowels, h, x, y, w, the e before a silent ending). */
function gapsFr(word) {
  const out = new Set();
  const V = 'aeiouyàâéèêëîïôûù';
  for (let k = 1; k < word.length - 1; k++) out.add(k);
  for (let k = 0; k < word.length; k++) {
    for (const g of FR_GROUPS) if (word.startsWith(g, k)) for (let j = k; j < k + g.length; j++) out.delete(j);
    if (k > 0 && word[k] === word[k - 1]) [k, k - 1].forEach((j) => out.delete(j));
    // a nasal vowel: the vowel (or vowels) and the n or m
    if ('nm'.includes(word[k]) && k > 0 && V.includes(word[k - 1]) && !(word[k + 1] && V.includes(word[k + 1])) && word[k + 1] !== word[k]) {
      for (let j = k; j >= 0 && (j === k || V.includes(word[j])); j--) out.delete(j);
    }
    if ('cg'.includes(word[k]) && word[k + 1] && 'eiyéèê'.includes(word[k + 1])) out.delete(k);
    // the e that only softens a g before a, o or u (nageoire, orangeade)
    if (word[k] === 'g' && word[k + 1] === 'e' && word[k + 2] && 'aouàâôû'.includes(word[k + 2])) out.delete(k + 1);
    if (word[k] === 's' && k > 0 && V.includes(word[k - 1]) && word[k + 1] && V.includes(word[k + 1])) out.delete(k);
    if ('hxyw'.includes(word[k])) out.delete(k);
  }
  // the e before a silent ending (poulet, pieds: the e of -et, -es, -er, -ez) and the e of -ent
  if (/e[tsrzd]$/.test(word)) out.delete(word.length - 2);
  // the same before a plural s (pieds, poulets), the silent e of -es (pâtes), a silent consonant before a plural
  // s (dents, gants, doigts) and the g of -gt (doigt)
  if (/e[trdz]s$/.test(word)) out.delete(word.length - 3);
  if (/[tdpgcx]s$|es$|gt$/.test(word)) out.delete(word.length - 2);
  if (/gts$/.test(word)) out.delete(word.length - 3);
  return [...out].sort((a, b) => a - b);
}

/** The indexes of `word` (in `lang`) that may be left out as a gap. */
export function gapsOf(lang, word) {
  if (lang === 'de') return gapsDe(word);
  if (lang === 'fr') return gapsFr(word);
  const groups = lang === 'en' ? EN_GROUPS : NL_GROUPS;
  const out = new Set();
  for (let k = 1; k < word.length - 1; k++) out.add(k);
  for (let k = 0; k < word.length; k++) {
    for (const g of groups) {
      if (word.startsWith(g, k)) for (let j = k; j < k + g.length; j++) out.delete(j);
    }
    if (k > 0 && word[k] === word[k - 1]) {
      out.delete(k);
      out.delete(k - 1);
    }
  }
  if (lang === 'en') {
    // an unstressed -er, -le or -el at the end and a silent e before a final s
    if (/(er|le|el)$/.test(word)) out.delete(word.length - 2);
    if (/[aeiou][^aeiou]es$/.test(word)) out.delete(word.length - 2);
    // a c or g before e, i or y sounds like s or j
    for (let k = 0; k < word.length - 1; k++) if ('cg'.includes(word[k]) && 'eiy'.includes(word[k + 1])) out.delete(k);
    for (let k = 0; k < word.length; k++) if (word[k] === 'y') out.delete(k);
    // an r-coloured ar or or (star, torch; not carrot, parrot or orange) and the are of square
    for (let k = 0; k < word.length - 1; k++) {
      if ('ao'.includes(word[k]) && word[k + 1] === 'r' && !(word[k + 2] && 'aeiour'.includes(word[k + 2]))) [k, k + 1].forEach((j) => out.delete(j));
      if (word.startsWith('are', k)) [k, k + 1, k + 2].forEach((j) => out.delete(j));
    }
  } else {
    // a c sounds like s or k, a y like ie: never a gap of their own in a Dutch word
    for (let k = 0; k < word.length; k++) if ('cy'.includes(word[k])) out.delete(k);
  }
  for (const k of (ODD[lang] || {})[word] || []) out.delete(k);
  return [...out].sort((a, b) => a - b);
}

/**
 * Words that do not start with the plain sound of their first letter (Dutch au, ui, ei, aa, ee, the
 * soft g of giraf, the c of citroen; English ow, ch, sh, ph, the o of onion, the soft g of giraffe,
 * the c of circle): never in "first letter".
 */
export function oddStart(lang, word) {
  // German: sch, ch, the sp and st that sound "schp" and "scht", ei, eu, au, ie, qu, pf, ph, a v that sounds like f, c, x, y
  if (lang === 'de') return /^(sch|ch|sh|sp|st|th|ei|ai|eu|au|äu|ie|aa|ee|oo|qu|pf|ph|[cvxy])/.test(word);
  // French: ch, ph, gn, qu, gu, th, a silent h, ou, oi, ai, au, eau, eu, a nasal start (enfant, ongle), a soft c or g
  // (cerise, girafe), the e that sounds è (escargot), x, y, w, k
  if (lang === 'fr') return /^(ch|ph|gn|qu|gu|th|h|ou|oi|ai|au|eau|eu|œ|[aeiou][nm](?![aeiouéèê])|c[eiyéèê]|g[eiyéèê]|[exywk])/.test(word);
  if (lang === 'en') return /^(ow|ou|oi|ch|sh|th|wh|ph|kn|wr|gi|ge|c[eiy]|onion)/.test(word);
  return /^(au|ui|ei|ij|eu|ou|ch|ie|aa|ee|oo|uu|oe|c[eiy])/.test(word) || word === 'giraf';
}

/**
 * Middle letter, tier 1: may the vowel at `k` be the gap? Only a plain short vowel between two
 * consonants: never before r, l or w (car, ball, salt), never in a word ending in a silent e (kite,
 * mole), never next to another vowel (lion), never the e of an unstressed Dutch -el, -en or -er
 * (egel), never the u of bush.
 */
export function plainVowel(lang, word, k) {
  const V = 'aeiou';
  if (!V.includes(word[k]) || V.includes(word[k - 1] ?? '#') || V.includes(word[k + 1] ?? '#')) return false;
  // German: a vowel letter sounds as itself, long or short, except before an r (Tor) or a lengthening h (Kuh)
  if (lang === 'de') return !'rh'.includes(word[k + 1] ?? '#') && !(word[k] === 'e' && k === word.length - 2 && 'lnr'.includes(word.at(-1)));
  // French: only a, i, o and u (an e can sound e, é or è), never before an n or m that makes it nasal, never the u of qu or gu
  if (lang === 'fr') {
    const accented = (c) => 'àâçéèêëîïôûù'.includes(c ?? '#');
    return 'aiou'.includes(word[k]) && !('nm'.includes(word[k + 1] ?? '#') && word[k + 2] !== word[k + 1] && !'aeiouéèê'.includes(word[k + 2] ?? '#')) &&
      !(word[k] === 'u' && 'qg'.includes(word[k - 1] ?? '#')) && word[k + 1] !== 'y' && !accented(word[k - 1]) && !accented(word[k + 1]);
  }
  if ('rlwy'.includes(word[k + 1] ?? '#')) return false;
  if (lang === 'en' && (word.endsWith('e') || word === 'bush')) return false;
  if (lang === 'nl' && word.length >= 4 && k === word.length - 2 && word[k] === 'e' && 'lnr'.includes(word.at(-1))) return false;
  return true;
}
