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

const story = (id, { place, at, pages, cover }) => Object.freeze({ id, place, at: Object.freeze(at), pages, cover });

// `at`: [longitude, latitude] of the pin on the end page's map; `pages`: how many; `cover`: the page
// whose scene is the cover in the menu.
export const STORIES = Object.freeze([
  story('schildpad', { place: 'greece', at: [22.4, 38.6], pages: 9, cover: 4 }), // Aesop, ancient Greece
  story('anansi', { place: 'ghana', at: [-1.6, 6.7], pages: 9, cover: 7 }), // the Akan, Ghana (West Africa)
  story('rijstbal', { place: 'japan', at: [138.3, 36.2], pages: 9, cover: 3 }), // Omusubi kororin, Japan
  story('olifanten', { place: 'india', at: [78.9, 22.6], pages: 9, cover: 8 }), // the Panchatantra, India
  story('feest', { place: 'brazil', at: [-47.9, -15.8], pages: 9, cover: 5 }), // Festa no céu, Brazil
]);
export const STORY_IDS = Object.freeze(STORIES.map((s) => s.id));

// The shelves of the Boekenplank (Mark's mail of 10 Dec 2026: its own section), each a row of covers
// under its name in the picker. One shelf now; true stories ("feitenverhaaltjes", his mail of that
// morning) would be a second, e.g. { id: 'echt', stories: [...] } with `verhalen.shelf.echt`
// ("Echt gebeurd"). Every story is on exactly one shelf (tests/verhalen.test.js).
export const SHELVES = Object.freeze([
  Object.freeze({ id: 'wereld', stories: STORY_IDS }),
]);

/** The story with this id, or null. */
export const storyById = (id) => STORIES.find((s) => s.id === id) || null;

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
 * shows the menu with the offer over it (the end of the free part).
 */
export function nextStory(id) {
  const k = STORY_IDS.indexOf(id);
  if (k < 0 || STORY_IDS.length < 2) return null;
  return STORY_IDS[(k + 1) % STORY_IDS.length];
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
