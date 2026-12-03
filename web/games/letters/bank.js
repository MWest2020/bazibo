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

/** Every word of a language as [word, picture], in the bank's order. */
export const wordsOf = (lang) => BANK.map(([pic, nl, en]) => [lang === 'en' ? en : nl, pic]);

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
  en: Object.freeze({
    t1: Object.freeze(['sun', 'cat', 'dog', 'car', 'hen', 'pig', 'box', 'tin', 'log', 'bed', 'bus', 'mug', 'cap', 'pot']),
    t2: Object.freeze(['sun', 'cat', 'dog', 'car', 'fish', 'boat', 'ball', 'hen', 'pig', 'box', 'tin', 'log', 'egg', 'bed', 'bus', 'mug', 'cap',
      'pot', 'coat', 'milk', 'salt', 'soup', 'leek', 'cow', 'tree', 'leaf', 'book', 'crab', 'frog', 'goat', 'owl', 'mole', 'bush', 'star', 'moon',
      'kite', 'drop', 'jar']),
  }),
});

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

/** The indexes of `word` (in `lang`) that may be left out as a gap. */
export function gapsOf(lang, word) {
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
  if ('rlwy'.includes(word[k + 1] ?? '#')) return false;
  if (lang === 'en' && (word.endsWith('e') || word === 'bush')) return false;
  if (lang === 'nl' && word.length >= 4 && k === word.length - 2 && word[k] === 'e' && 'lnr'.includes(word.at(-1))) return false;
  return true;
}
