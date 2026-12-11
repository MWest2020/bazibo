// Verhalen (Stories): the stories as data, and the pure rules of the reader (tests/verhalen.test.js).
//
// A story is data: an id, the place it comes from (a point on the world map of the end page) and its
// pages. Page n of story `id` shows the scene `<id>.<n>` (scenes.js, drawn by art.js) and the text
// `verhalen.<id>.<n>` (strings.js, Dutch, English and German). Its title is `verhalen.<id>.title`,
// the place `verhalen.<id>.place` and the last line `verhalen.<id>.from` ("Dit verhaal komt uit ...").
// A new story, or later a true story ("feitenverhaaltje", Mark's mail of 10 Dec 2026), is one entry
// here, its scenes and its strings: nothing in the reader changes.
//
// Every text is our own short retelling of a folk tale or fable that is itself public domain (the
// sources on docs/games/verhalen.md); no sentence of a modern translation or adaptation is used.

/** No page has more words than this, in any language (tested): 1 to 3 short sentences. */
export const MAX_WORDS = 24;

const story = (id, { place, at = null, pages, cover, map = 'world', region = null, flag = null }) => Object.freeze({ id, place, at: at && Object.freeze(at), pages, cover, map, region, flag });

// `at`: [longitude, latitude] of the pin on the end page's map; `pages`: how many; `cover`: the page
// whose scene is the cover in the menu.
export const STORIES = Object.freeze([
  story('schildpad', { place: 'greece', at: [22.4, 38.6], pages: 9, cover: 4 }), // Aesop, ancient Greece
  story('anansi', { place: 'ghana', at: [-1.6, 6.7], pages: 9, cover: 7 }), // the Akan, Ghana (West Africa)
  story('rijstbal', { place: 'japan', at: [138.3, 36.2], pages: 9, cover: 3 }), // Omusubi kororin, Japan
  // its second half, the greedy neighbour, in a gentle telling (flag verhalen-omusubi2; Mark's mail of 11 Dec 2026: "het heeft een
  // vervolg met een buurman. Die moeten we ook doen. Kiddy version"): a story of its own right after the first, so each keeps 9-10 pages
  story('rijstbal2', { place: 'japan', at: [138.3, 36.2], pages: 10, cover: 6, flag: 'verhalen-omusubi2' }),
  story('olifanten', { place: 'india', at: [78.9, 22.6], pages: 9, cover: 8 }), // the Panchatantra, India
  story('feest', { place: 'brazil', at: [-47.9, -15.8], pages: 9, cover: 5 }), // Festa no céu, Brazil
  // Uit de Lage Landen (flag verhalen-lage-landen; Mark's answer of 11 Dec 2026 to the research: "ja, lage
  // landen, en deels betaald. deels vrij"): `map: 'nl'`, the end page shows Kaartpuzzel's map of the
  // Netherlands with the pin in `region` (a province's code in kaart/packs/nl.js, or VL: Flanders, in the
  // grey land around). The first two of the shelf are free (meta.js).
  story('stavoren', { place: 'stavoren', at: [5.4, 52.89], pages: 9, cover: 2, map: 'nl', region: 'FR' }), // Het vrouwtje van Stavoren, Friesland (Stavoren is at 5.36 E on the shore: the pin a step inland, where the simplified map has land)
  story('steur', { place: 'kampen', at: [5.91, 52.56], pages: 9, cover: 6, map: 'nl', region: 'OV' }), // De Kamper steur, Overijssel
  story('hunebed', { place: 'drenthe', at: [6.79, 52.92], pages: 9, cover: 4, map: 'nl', region: 'DR' }), // De reuzen en de hunebedden, Borger (Drenthe)
  story('kinderdijk', { place: 'kinderdijk', at: [4.64, 51.89], pages: 9, cover: 5, map: 'nl', region: 'ZH' }), // Het kindje en de kat, Kinderdijk (Zuid-Holland)
  story('aardmannetjes', { place: 'limburg', at: [5.92, 51.27], pages: 9, cover: 5, map: 'nl', region: 'LI' }), // De aardmannetjes, Roggel (Limburg)
  story('beiaard', { place: 'dendermonde', at: [4.1, 51.03], pages: 9, cover: 6, map: 'nl', region: 'VL' }), // Het Ros Beiaard, Dendermonde (Flanders)
  // Esopet (flag verhalen-esopet; Mark's mail of 11 Dec 2026: "Esopet mag een eigen boekje hebben"): fables of the Middle Dutch
  // fable book Esopet (about 1250, 67 fables in rhyme, public domain), in our own words. `map: 'book'`: no pin, the end page shows
  // the old booklet open at the fable (its cover picture), the moral (`verhalen.<id>.moral`) and where it comes from. 4 to 6
  // pages each, the number of the fable in Esopet with each. The first two are free (meta.js).
  story('hond', { place: 'esopet', pages: 5, cover: 3, map: 'book' }), // V: the dog and its reflection
  story('vosraaf', { place: 'esopet', pages: 5, cover: 4, map: 'book' }), // XV: the fox and the raven
  story('leeuwmuis', { place: 'esopet', pages: 5, cover: 5, map: 'book' }), // XVIII: the lion and the mouse
  story('stadsmuis', { place: 'esopet', pages: 6, cover: 4, map: 'book' }), // XII: the town mouse and the country mouse
  story('kikkers', { place: 'esopet', pages: 6, cover: 4, map: 'book' }), // XXV: the frogs who wanted a king
  story('ooievaar', { place: 'esopet', pages: 5, cover: 4, map: 'book' }), // XXXVII: the fox and the stork
  story('berg', { place: 'esopet', pages: 5, cover: 4, map: 'book' }), // XXIX: the mountain that rumbled and the mouse
]);
export const STORY_IDS = Object.freeze(STORIES.map((s) => s.id));

// The shelves of the Boekenplank (Mark's mail of 10 Dec 2026: its own section), each a row of covers
// under its name in the picker (`verhalen.shelf.<id>`). A shelf with a `flag` shows only while that release
// flag is on (isOn): Uit de Lage Landen behind 'verhalen-lage-landen'. True stories ("feitenverhaaltjes",
// his mail of 10 Dec) would be one more, e.g. { id: 'echt', stories: [...] } ("Echt gebeurd"). Every story
// is on exactly one shelf (tests/verhalen.test.js).
export const SHELVES = Object.freeze([
  Object.freeze({ id: 'wereld', stories: Object.freeze(['schildpad', 'anansi', 'rijstbal', 'rijstbal2', 'olifanten', 'feest']) }),
  Object.freeze({ id: 'laag', flag: 'verhalen-lage-landen', stories: Object.freeze(['stavoren', 'steur', 'hunebed', 'kinderdijk', 'aardmannetjes', 'beiaard']) }),
  // Esopet, a booklet of its own (flag verhalen-esopet): its covers look like little books (a spine, verhalen.css)
  Object.freeze({ id: 'esopet', flag: 'verhalen-esopet', stories: Object.freeze(['hond', 'vosraaf', 'leeuwmuis', 'stadsmuis', 'kikkers', 'ooievaar', 'berg']) }),
]);

/** The story with this id, or null. */
export const storyById = (id) => STORIES.find((s) => s.id === id) || null;

/** Is this story shown? One with a `flag` only while that release flag is on (`on(flag) === true`). */
export const storyShown = (s, on) => !!s && (!s.flag || on(s.flag) === true);

/**
 * The shelves to show: those without a flag, and those whose flag `on(flag)` says is on; on each, only the
 * stories shown (De rollende rijstbal, deel 2 only while 'verhalen-omusubi2' is on). A shelf left empty is not shown.
 */
export const shelvesShown = (on) =>
  SHELVES.filter((sh) => !sh.flag || on(sh.flag) === true)
    .map((sh) => Object.freeze({ ...sh, stories: Object.freeze(sh.stories.filter((id) => storyShown(storyById(id), on))) }))
    .filter((sh) => sh.stories.length > 0);

// The mice's song in De rollende rijstbal (Mark's mail of 11 Dec 2026: "moge de muizen omusubi kororin zingen (tekst zegt
// het)"): on these pages the text is followed by the song, `verhalen.rijstbal.song` ("Omusubi kororin, sutton ton!", the
// refrain of the Japanese tale, the same in every language), shown as a sung line between notes. In the first part only
// while 'verhalen-omusubi2' is on, and then its page reads `verhalen.rijstbal.<n>.sung` (the sentence that leads into the
// song); off, the page is as before. Text and song together stay within MAX_WORDS (tested).
export const SONG_KEY = 'verhalen.rijstbal.song';
export const SONGS = Object.freeze({
  rijstbal: Object.freeze({ flag: 'verhalen-omusubi2', pages: Object.freeze([3, 4, 7]), sung: true }),
  rijstbal2: Object.freeze({ pages: Object.freeze([2, 4, 10]), sung: false }),
});

/**
 * What page `n` (1-based) of story `id` shows: `{ text, song }`, the string keys of its text and of the song
 * under it (null: no song on this page). `on(flag)`: the release flags.
 */
export function pageLines(id, n, on) {
  const sg = SONGS[id];
  if (!sg || !sg.pages.includes(n) || (sg.flag && on(sg.flag) !== true)) return { text: pageKey(id, n), song: null };
  return { text: sg.sung ? `${pageKey(id, n)}.sung` : pageKey(id, n), song: SONG_KEY };
}

/** The scene ids of a story's pages, in order. */
export const scenesOf = (s) => Array.from({ length: s.pages }, (_, k) => `${s.id}.${k + 1}`);

/** The string key of page `n` (1-based) of story `id`. */
export const pageKey = (id, n) => `verhalen.${id}.${n}`;

/** The number of words in a text (a word is anything between spaces; quotes and dashes are not words). */
export const wordCount = (text) => String(text).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/**
 * Where the reader goes from page `page` (0-based; `pages` is the end page with the map) by `dir`
 * (+1 forward, -1 back): never before the first page or past the end page.
 */
export function turn(page, dir, pages) {
  const to = page + (dir > 0 ? 1 : dir < 0 ? -1 : 0);
  return Math.max(0, Math.min(pages, to));
}

// A swipe: the finger moved at least this far sideways (px, or this share of the page's width if
// that is less), and more sideways than up or down.
export const SWIPE_PX = 56;
export const SWIPE_SHARE = 0.18;

/**
 * What a finger that moved (dx, dy) over a page `width` px wide asks for, as in a book: from right to
 * left (dx < 0) the next page (+1), from left to right the page before (-1), else nothing (0).
 */
export function swipeDir(dx, dy, width) {
  const need = Math.min(SWIPE_PX, Math.max(24, (width || 0) * SWIPE_SHARE));
  if (Math.abs(dx) < need || Math.abs(dx) < Math.abs(dy) * 1.2) return 0;
  return dx < 0 ? 1 : -1;
}

/**
 * "Nog een verhaal": the story after `id` in the list (after the last one, the first), or null when
 * there is no other story. A next story behind the full version is still returned: the reader then
 * shows the menu with the offer over it (the end of the free part). `ids`: the stories on the shelves
 * shown, in order (a shelf whose flag is off has none).
 */
export function nextStory(id, ids = STORY_IDS) {
  const k = ids.indexOf(id);
  if (k < 0 || ids.length < 2) return null;
  return ids[(k + 1) % ids.length];
}

// The end page's world map is Kaartpuzzel's map of the continents (web/games/kaart/packs/continents.js,
// Natural Earth, public domain), drawn in the Natural Earth projection with this scale and centre
// (tools/gen-kaart.mjs; tests/verhalen.test.js checks it against the oceans' points in that pack).
const RAD = Math.PI / 180;
export const MAP_SCALE = 178.99;
export const MAP_CX = 500;
export const MAP_CY = 249.45;

/** [x, y] on the continents map (1000 wide) of a place at [longitude, latitude]. */
export function mapPin([lon, lat]) {
  const l = lon * RAD;
  const p = lat * RAD;
  const p2 = p * p;
  const p4 = p2 * p2;
  const x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
  const y = -p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
  return [MAP_CX + MAP_SCALE * x, MAP_CY + MAP_SCALE * y];
}

// The end page of a story of the Low Countries is Kaartpuzzel's map of the Netherlands (web/games/kaart/packs/nl.js,
// Natural Earth, public domain): tools/gen-kaart.mjs projects it plate carrée at 52.2° N (x = lon · cos 52.2°,
// y = -lat), fits the provinces' box with a 4% margin into 1000 wide with a 6 px pad. These are that box and
// scale, computed from the same Natural Earth files (tests/verhalen.test.js checks them against the capitals
// in the pack). Dendermonde (51.03 N, 4.10 E) lies inside the frame, on the grey land of Flanders.
export const NL_X0 = 1.958515;
export const NL_Y0 = -53.652457;
export const NL_SCALE = 387.775522;
const NL_PAD = 6;
const NL_COS = Math.cos(52.2 * RAD);

/** [x, y] on the map of the Netherlands (1000 x 1175) of a place at [longitude, latitude]. */
export function nlPin([lon, lat]) {
  return [(lon * NL_COS - NL_X0) * NL_SCALE + NL_PAD, (-lat - NL_Y0) * NL_SCALE + NL_PAD];
}
