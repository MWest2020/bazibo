// Words for the older children (8-10) of the word puzzles (Woordzoeker; Mark, 4 Dec 2026:
// "latere leeftijden mag wel met woorden, maar passend voor de leeftijdscategorie"): shown as
// written words, not pictures, so they go beyond the picture bank (bank.js). Everyday words a child
// of 8 to 10 knows from school, the weather, nature, space, sport, music, home, travel, animals and
// stories. Plain data, no DOM. Mark checks these lists.
//
// The same rules as the bank (tested in tests/words.test.js): a-z only, lowercase, no lange ij at
// all, 4 to 9 letters, nothing on the bank's BLOCKLIST (not even inside the word, forwards or
// backwards, because a word search can be read both ways), no word of the bank twice, Dutch spelled
// as the Woordenlijst has it (OpenTaal) and English as British schools spell it (12dicts):
// `node tools/check-older-words.mjs` checks the spelling against the same pinned lists as
// tools/gen-word-pairs.mjs.

/** [id, Dutch, English]: one line per word. */
export const OLDER_WORDS = Object.freeze([
  // school
  ['school', 'school', 'school'],
  ['diary', 'agenda', 'diary'],
  ['chair', 'stoel', 'chair'],
  ['ruler', 'liniaal', 'ruler'],
  ['scissors', 'schaar', 'scissors'],
  ['puzzle', 'puzzel', 'puzzle'],
  ['backpack', 'rugzak', 'rucksack'],
  ['notebook', 'schrift', 'notebook'],
  // weather and seasons
  ['rain', 'regen', 'rain'],
  ['wind', 'wind', 'wind'],
  ['storm', 'storm', 'storm'],
  ['snow', 'sneeuw', 'snow'],
  ['hail', 'hagel', 'hail'],
  ['thunder', 'donder', 'thunder'],
  ['winter', 'winter', 'winter'],
  ['summer', 'zomer', 'summer'],
  ['autumn', 'herfst', 'autumn'],
  ['spring', 'lente', 'spring'],
  // nature
  ['mountain', 'berg', 'mountain'],
  ['river', 'rivier', 'river'],
  ['island', 'eiland', 'island'],
  ['beach', 'strand', 'beach'],
  ['volcano', 'vulkaan', 'volcano'],
  ['cave', 'grot', 'cave'],
  ['lake', 'meer', 'lake'],
  ['hill', 'heuvel', 'hill'],
  ['jungle', 'oerwoud', 'jungle'],
  // space
  ['planet', 'planeet', 'planet'],
  ['comet', 'komeet', 'comet'],
  ['astronaut', 'astronaut', 'astronaut'],
  ['universe', 'heelal', 'universe'],
  // sport and play
  ['football', 'voetbal', 'football'],
  ['tennis', 'tennis', 'tennis'],
  ['hockey', 'hockey', 'hockey'],
  ['bicycle', 'fiets', 'bicycle'],
  ['swing', 'schommel', 'swing'],
  ['sandpit', 'zandbak', 'sandpit'],
  // people at work
  ['baker', 'bakker', 'baker'],
  ['doctor', 'dokter', 'doctor'],
  ['pilot', 'piloot', 'pilot'],
  ['farmer', 'boer', 'farmer'],
  ['painter', 'schilder', 'painter'],
  // music
  ['guitar', 'gitaar', 'guitar'],
  ['drum', 'trommel', 'drum'],
  ['violin', 'viool', 'violin'],
  ['flute', 'fluit', 'flute'],
  ['trumpet', 'trompet', 'trumpet'],
  ['music', 'muziek', 'music'],
  ['song', 'liedje', 'song'],
  // at home
  ['kitchen', 'keuken', 'kitchen'],
  ['attic', 'zolder', 'attic'],
  ['stairs', 'trap', 'stairs'],
  ['window', 'raam', 'window'],
  ['lamp', 'lamp', 'lamp'],
  ['pillow', 'kussen', 'pillow'],
  ['blanket', 'deken', 'blanket'],
  ['mirror', 'spiegel', 'mirror'],
  ['clock', 'klok', 'clock'],
  ['garden', 'tuin', 'garden'],
  ['towel', 'handdoek', 'towel'],
  ['brush', 'borstel', 'brush'],
  // travel
  ['aeroplane', 'vliegtuig', 'aeroplane'],
  ['tractor', 'tractor', 'tractor'],
  ['ship', 'schip', 'ship'],
  ['tram', 'tram', 'tram'],
  ['taxi', 'taxi', 'taxi'],
  ['bridge', 'brug', 'bridge'],
  ['harbour', 'haven', 'harbour'],
  // animals
  ['whale', 'walvis', 'whale'],
  ['shark', 'haai', 'shark'],
  ['otter', 'otter', 'otter'],
  ['zebra', 'zebra', 'zebra'],
  ['camel', 'kameel', 'camel'],
  ['wolf', 'wolf', 'wolf'],
  ['deer', 'hert', 'deer'],
  ['swan', 'zwaan', 'swan'],
  ['duck', 'eend', 'duck'],
  ['spider', 'spin', 'spider'],
  ['snake', 'slang', 'snake'],
  ['pelican', 'pelikaan', 'pelican'],
  ['crocodile', 'krokodil', 'crocodile'],
  ['panda', 'panda', 'panda'],
  ['koala', 'koala', 'koala'],
  ['gorilla', 'gorilla', 'gorilla'],
  // stories
  ['dragon', 'draak', 'dragon'],
  ['knight', 'ridder', 'knight'],
  ['crown', 'kroon', 'crown'],
  ['princess', 'prinses', 'princess'],
  ['king', 'koning', 'king'],
  ['pirate', 'piraat', 'pirate'],
  ['treasure', 'schat', 'treasure'],
]);

/**
 * German older words (#261, release flag woorden-de), by id: the same rules, and only words without ä, ö,
 * ü or ß (Frühling, Höhle, Küche, Fußball, König ... have none here), shown in capitals like every German
 * word of the games.
 */
export const OLDER_DE = Object.freeze({
  school: 'schule', diary: 'tagebuch', chair: 'stuhl', ruler: 'lineal', scissors: 'schere', puzzle: 'puzzle', backpack: 'rucksack',
  notebook: 'heft', rain: 'regen', wind: 'wind', storm: 'sturm', snow: 'schnee', hail: 'hagel', thunder: 'donner', winter: 'winter',
  summer: 'sommer', autumn: 'herbst', mountain: 'berg', river: 'fluss', island: 'insel', beach: 'strand', volcano: 'vulkan',
  jungle: 'dschungel', planet: 'planet', comet: 'komet', astronaut: 'astronaut', universe: 'weltall', tennis: 'tennis', hockey: 'hockey',
  bicycle: 'fahrrad', swing: 'schaukel', doctor: 'arzt', pilot: 'pilot', farmer: 'bauer', painter: 'maler', guitar: 'gitarre',
  drum: 'trommel', violin: 'geige', trumpet: 'trompete', music: 'musik', song: 'lied', attic: 'dachboden', stairs: 'treppe',
  window: 'fenster', lamp: 'lampe', pillow: 'kissen', blanket: 'decke', mirror: 'spiegel', garden: 'garten', towel: 'handtuch',
  aeroplane: 'flugzeug', tractor: 'traktor', ship: 'schiff', taxi: 'taxi', harbour: 'hafen', otter: 'otter', zebra: 'zebra',
  camel: 'kamel', wolf: 'wolf', deer: 'hirsch', swan: 'schwan', duck: 'ente', spider: 'spinne', snake: 'schlange', pelican: 'pelikan',
  crocodile: 'krokodil', panda: 'panda', koala: 'koala', gorilla: 'gorilla', dragon: 'drache', knight: 'ritter', crown: 'krone',
  pirate: 'pirat', treasure: 'schatz',
});

/**
 * German older words with an umlaut or ß (Woordzoeker's 8-10 and 9-10, the release flag woorden-de-2): the
 * games' tiles have German's own letters since then (alphabet.js), so these are no longer left out.
 */
export const OLDER_DE_ACCENT = Object.freeze({
  spring: 'frühling', cave: 'höhle', hill: 'hügel', football: 'fußball', baker: 'bäcker', flute: 'flöte', kitchen: 'küche',
  brush: 'bürste', bridge: 'brücke', king: 'könig',
});

/** Every older word of a language, in the list's order (German: only the ids OLDER_DE has). */
export const olderWordsOf = (lang) =>
  lang === 'de' ? OLDER_WORDS.filter(([id]) => OLDER_DE[id]).map(([id]) => OLDER_DE[id]) : OLDER_WORDS.map(([, nl, en]) => (lang === 'en' ? en : nl));
