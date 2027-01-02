// Verhalen (Stories): every story has its text in Dutch, English and German on every page, no page
// over MAX_WORDS words, every page has its scene and every scene draws only things and backgrounds
// that exist; the page turn (swipe and arrows) never goes before the first page or past the end page;
// the end page's pin lands on Kaartpuzzel's world map where the story comes from; the drawings keep
// the house rules (no ids, url(#), <use>, styles or text); the free part; and nothing is saved or sent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { STORIES, STORY_IDS, MAX_WORDS, storyById, scenesOf, pageKey, wordCount, turn, swipeDir, nextStory, mapPin, nlPin, SHELVES, shelvesShown, storyShown, SWIPE_PX, SONGS, SONG_KEY, pageLines } from '../web/games/verhalen/stories.js';
import { SCENES } from '../web/games/verhalen/scenes.js';
import { THINGS, BACKGROUND_IDS, sceneSvg, coverSvg, worldSvg, bookTileSvg } from '../web/games/verhalen/art.js';
import { meta, booksShown } from '../web/games/verhalen/meta.js';
import continents from '../web/games/kaart/packs/continents.js';
import nl from '../web/games/kaart/packs/nl.js';
import { LL_THINGS, LL_BACKGROUNDS } from '../web/games/verhalen/art-ll.js';
import { ES_THINGS, ES_BACKGROUNDS } from '../web/games/verhalen/art-esopet.js';
import { RELEASE } from '../web/js/release.js';
import { shapeOf, insideRings } from '../web/games/kaart/map.js';
import { allStrings, LANGS } from '../web/js/i18n.js';
import '../web/games/verhalen/strings.js';
const PAID = () => false; // 'boekenplank-gratis' off (isLocked's `on`): the free parts of before

const T = allStrings();
const DIR = new URL('../web/games/verhalen/', import.meta.url);

test('nineteen stories (six from around the world, one of them the second part of Rijstbal; six from the Low Countries; seven fables of Esopet), 6 to 10 pages each (a fable 5 or 6), every id once', () => {
  assert.equal(STORIES.length, 19);
  assert.equal(STORIES.filter((s) => s.map === 'world').length, 6);
  assert.equal(STORIES.filter((s) => s.map === 'nl').length, 6);
  assert.equal(STORIES.filter((s) => s.map === 'book').length, 7);
  assert.equal(new Set(STORY_IDS).size, STORY_IDS.length);
  // every story from another place, but a second part comes from where its first part comes from, and the fables all from Esopet
  const firsts = STORIES.filter((s) => s.id !== 'rijstbal2' && s.map !== 'book');
  assert.equal(new Set(firsts.map((s) => s.place)).size, firsts.length, 'every story from another place');
  assert.equal(storyById('rijstbal2').place, storyById('rijstbal').place);
  for (const s of STORIES) {
    if (s.map === 'book') assert.ok(s.pages >= 5 && s.pages <= 6, `${s.id}: a fable of ${s.pages} pages`);
    else assert.ok(s.pages >= 6 && s.pages <= 10, `${s.id}: ${s.pages} pages`);
    assert.ok(s.cover >= 1 && s.cover <= s.pages, `${s.id}: its cover is one of its pages`);
    assert.equal(storyById(s.id), s);
  }
  assert.equal(storyById('nope'), null);
});

test('every page has its text in every language, short: at most MAX_WORDS words, 1 to 4 short sentences', () => {
  assert.deepEqual([...LANGS].sort(), ['cs', 'de', 'en', 'es', 'fr', 'nl', 'sv', 'tr', 'uk']);
  for (const s of STORIES) {
    for (const l of LANGS) {
      for (const k of ['title', 'place', 'from']) assert.ok(T[l][`verhalen.${s.id}.${k}`]?.trim(), `${l}: verhalen.${s.id}.${k}`);
      for (let n = 1; n <= s.pages; n++) {
        const text = T[l][pageKey(s.id, n)];
        assert.ok(text && text.trim(), `${l}: ${s.id} page ${n} has no text`);
        assert.ok(wordCount(text) <= MAX_WORDS, `${l}: ${s.id} page ${n} has ${wordCount(text)} words (at most ${MAX_WORDS})`);
        const sentences = text.split(/[.!?…]+[”“„"']?(?:\s|$)/).filter((x) => /[\p{L}]/u.test(x));
        assert.ok(sentences.length >= 1 && sentences.length <= 4, `${l}: ${s.id} page ${n}: ${sentences.length} sentences`);
      }
      // no page beyond the story's own
      assert.equal(T[l][pageKey(s.id, s.pages + 1)], undefined, `${l}: ${s.id} has a text after its last page`);
    }
    // the end line says where it comes from, with the place's own name in it
    for (const l of LANGS) assert.ok(T[l][`verhalen.${s.id}.from`].includes(T[l][`verhalen.${s.id}.place`]), `${l}: ${s.id}'s last line names its place`);
  }
});

test('wordCount counts words, not quotes or dashes', () => {
  assert.equal(wordCount('“Klaar? Af!”'), 2);
  assert.equal(wordCount('Haas – rent'), 2);
  assert.equal(wordCount('  '), 0);
});

test('calm and kind: no scary or violent words in any story, and no "boys" or "girls"', () => {
  const NOPE = {
    nl: /\b(dood|doden|sterft|gestorven|bloed|monster|wapen|jager|jagers|vergif|opeten|opgegeten|jongens|meisjes)\b/i,
    en: /\b(dead|dies|died|kill|killed|blood|monster|hunter|hunters|weapon|poison|boys|girls)\b/i,
    de: /\b(tot|stirbt|gestorben|Blut|Monster|Jäger|Waffe|Gift|fressen|gefressen|Jungen|Mädchen)\b/i,
    fr: /(?<!\p{L})(mort|morte|meurt|mourir|sang|monstre|chasseurs?|arme|poison|dévore|dévoré|garçons|filles)(?!\p{L})/iu,
    es: /(?<!\p{L})(muerto|muerta|muere|morir|sangre|monstruo|cazador|cazadores|arma|veneno|devora|devorado|chicos|chicas)(?!\p{L})/iu,
    cs: /(?<!\p{L})(mrtv\p{L}*|umř\p{L}*|zemř\p{L}*|smrt\p{L}*|krev|krve|krví|zabi\p{L}*|příšer\p{L}*|monstr\p{L}*|lovec|lovci|lovců|zbraň\p{L}*|jed|jedu|sežr\p{L}*|kluci|holky|chlapci|dívky)(?!\p{L})/iu,
    sv: /(?<!\p{L})(död|döda|dör|dog|döden|blod|monster|jägare|jägaren|vapen|gift|äter upp|åt upp|pojkar|flickor)(?!\p{L})/iu,
    tr: /(?<!\p{L})(öl\p{L}*|kan|canavar\p{L}*|avcı\p{L}*|silah\p{L}*|zehir\p{L}*|yiyip bitir\p{L}*|oğlanlar|kızlar|erkek çocuklar|kız çocuklar)(?!\p{L})/iu,
    uk: /(?<![\p{L}’])(мертв\p{L}*|помер\p{L}*|помира\p{L}*|смерт\p{L}*|кров|крові|кров’ю|вбив\p{L}*|убив\p{L}*|вбива\p{L}*|монстр\p{L}*|чудовиськ\p{L}*|мисливц\p{L}*|мисливець|зброя|зброї|отрут\p{L}*|пожер\p{L}*|хлопці|дівчата|хлопчики|дівчатка)(?![\p{L}’])/iu,
  };
  for (const s of STORIES) {
    for (const l of LANGS) {
      for (let n = 1; n <= s.pages; n++) assert.doesNotMatch(T[l][pageKey(s.id, n)], NOPE[l], `${l}: ${s.id} page ${n}`);
    }
  }
});

test('every page has its scene, and every scene draws things and a background that exist', () => {
  const used = new Set();
  for (const s of STORIES) {
    for (const id of scenesOf(s)) {
      const sc = SCENES[id];
      assert.ok(sc, `no scene ${id}`);
      used.add(id);
      assert.ok(BACKGROUND_IDS.includes(sc.bg), `${id}: no background ${sc.bg}`);
      assert.ok(sc.items.length >= 1, `${id}: an empty scene`);
      for (const [kind, x, y, sc2 = 1] of sc.items) {
        assert.ok(Object.hasOwn(THINGS, kind), `${id}: no thing ${kind}`);
        assert.ok(Number.isFinite(x) && Number.isFinite(y) && sc2 > 0, `${id}: ${kind} at ${x},${y} x${sc2}`);
        assert.ok(x >= -40 && x <= 440 && y >= -40 && y <= 340, `${id}: ${kind} at ${x},${y} is off the page`);
      }
      const svg = sceneSvg(id);
      assert.match(svg, /^<svg class="vh-art" viewBox="0 0 400 300"/, id);
      assert.ok(svg.length > 1500, `${id}: a scene with almost nothing in it`);
    }
  }
  assert.deepEqual(Object.keys(SCENES).sort(), [...used].sort(), 'every scene belongs to a page');
  assert.equal(sceneSvg('nope.1'), '');
});

test('the drawings keep the house rules: no ids, url(#), <use>, style attributes, text or images', () => {
  const all = [
    ...Object.keys(SCENES).map((id) => sceneSvg(id)),
    ...STORIES.map((s) => coverSvg(s)),
    ...STORIES.map((s) => worldSvg(s)),
    ...SHELVES.map(bookTileSvg),
  ];
  for (const svg of all) {
    assert.doesNotMatch(svg, /\sid=|url\(#|<use\b|\sstyle=|<text\b|<image\b|href=|NaN|undefined/, svg.slice(0, 80));
    assert.match(svg, /aria-hidden="true"/);
  }
  // no class on an SVG element inside a drawing (tools/gen-groot-css.mjs would scale it twice): only the svg itself
  for (const svg of all) assert.equal((svg.match(/\sclass=/g) || []).length <= 1, true, svg.slice(0, 80));
});

test('the page turn: forward and back one page, never before the first page or past the end page', () => {
  const pages = 9;
  assert.equal(turn(0, 1, pages), 1);
  assert.equal(turn(3, -1, pages), 2);
  assert.equal(turn(0, -1, pages), 0, 'the first page stays');
  assert.equal(turn(8, 1, pages), 9, 'the last page goes to the end page');
  assert.equal(turn(9, 1, pages), 9, 'the end page stays');
  assert.equal(turn(9, -1, pages), 8, 'back from the end page');
  assert.equal(turn(4, 0, pages), 4);
  // every story read from the first page to the end page by turning forward only
  for (const s of STORIES) {
    let p = 0;
    let steps = 0;
    while (p < s.pages && steps < 50) {
      p = turn(p, 1, s.pages);
      steps += 1;
    }
    assert.equal(p, s.pages, `${s.id} reaches its end page`);
    assert.equal(steps, s.pages);
  }
});

test('a swipe as in a book: right to left is the next page, left to right the page before', () => {
  const w = 360;
  assert.equal(swipeDir(-80, 5, w), 1, 'from right to left: next');
  assert.equal(swipeDir(80, -5, w), -1, 'from left to right: back');
  assert.equal(swipeDir(-20, 0, w), 0, 'too short');
  assert.equal(swipeDir(-80, 90, w), 0, 'more up or down than sideways');
  assert.equal(swipeDir(0, 0, w), 0);
  // never more than SWIPE_PX needed, also on a wide screen; a narrow one needs less
  assert.equal(swipeDir(-SWIPE_PX - 1, 0, 1920), 1);
  assert.equal(swipeDir(-50, 0, 200), 1);
});

test('"Nog een verhaal" goes to the next story, after the last to the first', () => {
  assert.equal(nextStory(STORY_IDS[0]), STORY_IDS[1]);
  assert.equal(nextStory(STORY_IDS.at(-1)), STORY_IDS[0]);
  assert.equal(nextStory('nope'), null);
});

test('the free part: the first two stories of every shelf (on Uit de Lage Landen De Kamper steur and Het vrouwtje van Stavoren: Mark, 11 Dec 2026); the full version opens every story; a free story leads to a locked one (the offer at the end of the free part)', () => {
  assert.deepEqual([...meta.freeStories], SHELVES.flatMap((sh) => sh.stories.slice(0, 2)));
  assert.ok(meta.freeStories.includes('steur') && meta.freeStories.includes('stavoren'));
  for (const sh of SHELVES) for (const id of sh.stories.slice(2)) assert.equal(meta.isLocked({ story: id }, false, PAID), true, `${sh.id}: ${id} is in the full version`);
  for (const sh of SHELVES) assert.equal(meta.isLocked({ story: nextStory(sh.stories[1], STORY_IDS) }, false, PAID), true, `${sh.id}: after its free stories comes a locked one`);
  for (const id of STORY_IDS) {
    assert.equal(meta.isLocked({ story: id }, true, PAID), false, `${id} with the full version`);
    assert.equal(meta.isLocked({ story: id }, false, PAID), !meta.freeStories.includes(id), id);
  }
  assert.equal(meta.isLocked({ story: nextStory(meta.freeStories.at(-1)) }, false, PAID), true);
  assert.equal(meta.group, 'books', 'its own section, Boekenplank (Mark, 10 Dec 2026)');
  assert.equal(meta.id, 'verhalen');
});

test("the end page's pin is where the story comes from, on Kaartpuzzel's world map", () => {
  // the projection matches the map: the oceans' points in the pack (given in degrees in tools/gen-kaart.mjs)
  const SEAS = { pacific: [-140, 5], atlantic: [-38, 28], indian: [78, -22], arctic: [0, 83], southern: [-90, -62] };
  for (const sea of continents.points.list) {
    const [x, y] = mapPin(SEAS[sea.id]);
    assert.ok(Math.hypot(x - sea.at[0][0], y - sea.at[0][1]) < 1, `${sea.id}: ${x},${y} vs ${sea.at[0]}`);
  }
  // each pin is on its continent (inside that region's outline as the map draws it; Kaartpuzzel's own test of a drop)
  const CONTINENT = { schildpad: 'eu', anansi: 'af', rijstbal: 'as', rijstbal2: 'as', olifanten: 'as', feest: 'sa' };
  for (const s of STORIES.filter((x) => x.map === 'world')) {
    const region = continents.regions.find((r) => r.id === CONTINENT[s.id]);
    assert.ok(region, s.id);
    const [x, y] = mapPin(s.at);
    assert.ok(insideRings(shapeOf(region).rings, x, y), `${s.id}: the pin ${x.toFixed(0)},${y.toFixed(0)} is not on ${region.en}`);
  }
});

test('nothing is saved or sent: no storage, network, voice or analytics in the folder', () => {
  for (const f of readdirSync(DIR)) {
    const src = readFileSync(new URL(f, DIR), 'utf8');
    assert.doesNotMatch(src, /storage\.js|localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|analytics|gtag|Preferences/, `${f}: no storage or network`);
    assert.doesNotMatch(src, /speechSynthesis|SpeechSynthesisUtterance|new Audio\(|<audio/, `${f}: no voice`);
    assert.doesNotMatch(src, /setInterval|setTimeout/, `${f}: no timers`);
  }
});

test('the reader turns the page by swipe, by the arrows and by the arrow keys, and respects reduced motion', () => {
  const src = readFileSync(new URL('verhalen.js', DIR), 'utf8');
  for (const want of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', "'#vh-prev'", "'#vh-next'", 'ArrowRight', 'ArrowLeft', 'prefers-reduced-motion', 'offerUnlock', 'foldLocked']) {
    assert.ok(src.includes(want), `verhalen.js: ${want}`);
  }
  const css = readFileSync(new URL('verhalen.css', DIR), 'utf8');
  assert.match(css, /\.vh-page\s*\{[^}]*touch-action:\s*none/, 'the finger is the page turn\'s: no scroll or fling that swallows the next tap');
  assert.match(css, /\.vh-stage\s*\{[^}]*touch-action:\s*none/, 'the swipe is caught on the stage, which never moves');
  assert.match(src, /stageEl\.addEventListener\('pointerdown'/, 'a second quick swipe lands on the stage, not beside a page that slid away');
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  for (const id of ['vh-prev', 'vh-next', 'vh-another', 'vh-done']) assert.match(html, new RegExp(`id="${id}"[^>]*type="button"`), id);
  assert.match(html, /id="vh-text"[^>]*aria-live="polite"/, 'a new page is read out by a screen reader');
});

test('the Boekenplank: its own section on the home screen, and every story on exactly one shelf with its name in every language (Mark, 10 Dec 2026)', async () => {
  const { SHELVES } = await import('../web/games/verhalen/stories.js');
  const { GROUPS } = await import('../web/js/games.js');
  assert.ok(GROUPS.some((g) => g.id === 'books' && g.titleKey === 'home.group.books'));
  assert.deepEqual(SHELVES.flatMap((s) => s.stories).sort(), [...STORY_IDS].sort());
  assert.equal(new Set(SHELVES.flatMap((s) => s.stories)).size, STORY_IDS.length, 'a story on two shelves');
  assert.equal(new Set(SHELVES.map((s) => s.id)).size, SHELVES.length);
});

// ---- The books (Mark's mail of 11 Dec 2026: "er moeten dus meerdere boeken komen. From the world is een boek, from the low lands is een boek. Esopet is een boek") ----

const FLAG_SETS = [[], ['verhalen-lage-landen'], ['verhalen-esopet'], ['verhalen-omusubi2'], ['verhalen-lage-landen', 'verhalen-esopet'], ['verhalen-lage-landen', 'verhalen-esopet', 'verhalen-omusubi2']];

test('the Boekenplank shows a book per collection: the world always, Uit de Lage Landen and Esopet only while their flags are on', () => {
  assert.equal(meta.shelves, SHELVES, 'the home screen reads the books from meta.js, without loading the game');
  for (const set of FLAG_SETS) {
    const on = (f) => set.includes(f);
    const books = booksShown(on).map((sh) => sh.id);
    assert.deepEqual(books, ['wereld', ...(set.includes('verhalen-lage-landen') ? ['laag'] : []), ...(set.includes('verhalen-esopet') ? ['esopet'] : [])], set.join(','));
    assert.deepEqual(books, shelvesShown(on).map((sh) => sh.id), `${set.join(',')}: the home screen's books are the reader's`);
  }
  // only `true` is on: 'test' (a player's page) and anything else hide the book
  for (const v of ['test', 1, 'true', undefined, false]) assert.deepEqual(booksShown(() => v).map((sh) => sh.id), ['wereld'], String(v));
  // the world book holds Rijstbal part 2 only while its flag is on
  assert.ok(!shelvesShown(() => false)[0].stories.includes('rijstbal2'));
  assert.ok(shelvesShown((f) => f === 'verhalen-omusubi2')[0].stories.includes('rijstbal2'));
  // every book's name in every language, and its picture on the home screen: a book, its first story's cover, no lock
  for (const sh of SHELVES) {
    for (const l of LANGS) assert.ok(T[l][`verhalen.shelf.${sh.id}`], `${sh.id} ${l}`);
    const svg = bookTileSvg(sh);
    assert.match(svg, /aria-hidden="true"/);
    const first = storyById(sh.stories[0]);
    assert.ok(svg.includes(sceneSvg(`${first.id}.${first.cover}`).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')), `${sh.id}: the cover of ${first.id}`);
    assert.equal(meta.isLocked({ story: first.id }, false, PAID), false, `${sh.id}: the cover's story is free`);
  }
  assert.deepEqual([T.nl['verhalen.shelf.wereld'], T.en['verhalen.shelf.wereld'], T.de['verhalen.shelf.wereld']], ['Van over de wereld', 'From around the world', 'Aus aller Welt']);
});

test('the home screen: a tile per book shown (its flag on), none for Verhalen itself and no lock; a book opens its own list', () => {
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.equal(meta.booksShown, booksShown);
  assert.match(main, /game\.booksShown\(isOn\)\.map/, 'a book whose flag is off has no tile');
  assert.match(main, /tile-\$\{game\.id\}-\$\{book\.id\}/);
  assert.match(main, /startGame\(game\.id, tile\.dataset\.book(, tile)?\)/);
  const src = readFileSync(new URL('verhalen.js', DIR), 'utf8');
  assert.match(src, /open\(id\) \{\s*if \(shelves\(\)\.some\(\(sh\) => sh\.id === id\)\) bookId = id;/, 'a book whose flag is off never opens (shelves() is the books shown)');
  // the website names only the books a player sees (released: a 'test' book is not named)
  const site = readFileSync(new URL('../tools/gen-site.mjs', import.meta.url), 'utf8');
  assert.match(site, /g\.booksShown\(\(flag\) => released\(flag\)\)/);
});

// ---- Uit de Lage Landen (flag verhalen-lage-landen; Mark's reply of 11 Dec 2026, 13:07: "ja, lage landen, en deels betaald. deels vrij") ----

test('Uit de Lage Landen: a second shelf behind its own flag, the six stories in order, the two free ones first; off it is not shown', () => {
  const laag = SHELVES.find((sh) => sh.id === 'laag');
  assert.ok(laag);
  assert.equal(laag.flag, 'verhalen-lage-landen');
  assert.ok(['test', true, false].includes(RELEASE['verhalen-lage-landen']), 'a release flag: test, then true on his "live", false after a kill');
  assert.deepEqual([...laag.stories], ['stavoren', 'steur', 'hunebed', 'kinderdijk', 'aardmannetjes', 'beiaard']);
  assert.ok(laag.stories.every((id) => storyById(id).map === 'nl'));
  assert.deepEqual(SHELVES.map((sh) => sh.id), ['wereld', 'laag', 'esopet'], 'the world first, as before');
  // off (as for players while the flag is 'test'): only the world shelf, and "Nog een verhaal" never reaches the Low Countries
  const off = shelvesShown(() => false);
  assert.deepEqual(off.map((sh) => sh.id), ['wereld']);
  const offIds = off.flatMap((sh) => sh.stories);
  assert.deepEqual(offIds, ['schildpad', 'anansi', 'rijstbal', 'olifanten', 'feest']);
  assert.equal(nextStory('feest', offIds), 'schildpad');
  for (const v of ['test', 1, 'true', undefined]) assert.deepEqual(shelvesShown(() => v).map((sh) => sh.id), ['wereld'], `on(flag) = ${String(v)} is off`);
  // on: both shelves, the world's last story leads to Stavoren, Beiaard back to the start
  const onIds = shelvesShown((f) => f === 'verhalen-lage-landen').flatMap((sh) => sh.stories);
  assert.deepEqual(onIds, STORY_IDS.filter((id) => id !== 'rijstbal2' && storyById(id).map !== 'book'));
  assert.equal(nextStory('feest', onIds), 'stavoren');
  assert.equal(nextStory('beiaard', onIds), 'schildpad');
  // the reader asks for the flag and opens no story of a shelf that is not shown
  const src = readFileSync(new URL('verhalen.js', DIR), 'utf8');
  assert.match(src, /shelvesShown\(isOn\)/);
  assert.match(src, /!shown\(\)\.includes\(id\)/);
  // a book's list holds that book only, and Nog een verhaal stays in it
  assert.match(src, /nextStory\(book\.id, shelf\(\)\.stories\)/);
});

test("the Low Countries' map: the projection is Kaartpuzzel's map of the Netherlands (its capitals land on their points)", () => {
  // Natural Earth's places for the capitals (tools/gen-kaart.mjs), and Lelystad placed by hand there
  const CAPITALS = { gr: [6.580001, 53.220407], fr: [5.783357, 53.250379], dr: [6.550003, 53.000001], ov: [6.096997, 52.524], fl: [5.471, 52.518], ge: [5.923, 51.987996], ut: [5.120039, 52.100346], nh: [4.629991, 52.380432], zh: [4.269961, 52.080037], ze: [3.61, 51.501996], nb: [5.316661, 51.683337], li: [5.677003, 50.852997] };
  for (const c of nl.points.list) {
    const [x, y] = nlPin(CAPITALS[c.id]);
    assert.ok(Math.hypot(x - c.at[0][0], y - c.at[0][1]) < 0.2, `${c.id}: ${x.toFixed(1)},${y.toFixed(1)} vs ${c.at[0]}`);
  }
});

test('each pin of the Low Countries lies in its province, and Dendermonde in Flanders: on the grey land south-west of the border, in no Dutch province', () => {
  const inRegion = (id, x, y) => insideRings(shapeOf(nl.regions.find((r) => r.id === id)).rings, x, y);
  const maastricht = nl.points.list.find((c) => c.id === 'li').at[0];
  for (const s of STORIES.filter((x) => x.map === 'nl')) {
    const [x, y] = nlPin(s.at);
    assert.ok(x > 0 && y > 0 && x < nl.w && y < nl.h, `${s.id}: the pin is on the map`);
    if (s.region === 'VL') {
      const provinces = nl.regions.filter((r) => inRegion(r.id, x, y)).map((r) => r.id);
      assert.deepEqual(provinces, [], `${s.id}: in no Dutch province`);
      assert.ok(insideRings(shapeOf({ d: nl.bg }).rings, x, y), `${s.id}: on the land around (Belgium)`);
      assert.ok(x < maastricht[0] && y > nl.regions.find((r) => r.id === 'ZE').c[1], `${s.id}: west of Maastricht and south of Zeeland: Flanders, not Germany`);
    } else {
      assert.ok(nl.regions.some((r) => r.id === s.region), `${s.id}: ${s.region} is a province`);
      assert.ok(inRegion(s.region, x, y), `${s.id}: the pin ${x.toFixed(0)},${y.toFixed(0)} is not in ${s.region}`);
    }
  }
  assert.deepEqual(STORIES.filter((x) => x.map === 'nl').map((s) => s.region), ['FR', 'OV', 'DR', 'ZH', 'LI', 'VL']);
});

test("the Low Countries' end page: the map of the Netherlands, the story's province marked, the pin; the world stories keep the world map", () => {
  for (const s of STORIES) {
    const svg = worldSvg(s);
    if (s.map === 'nl') {
      assert.match(svg, new RegExp(`viewBox="0 0 ${nl.w} ${nl.h}"`), s.id);
      assert.ok(svg.includes(nl.bg.slice(0, 40)), `${s.id}: the land around is drawn`);
      if (s.region !== 'VL') assert.ok(svg.includes(`<path d="${nl.regions.find((r) => r.id === s.region).d}" fill="#f2d98a"/>`), `${s.id}: its province marked`);
      else assert.ok(!svg.includes('fill="#f2d98a"'), 'Flanders has no outline of its own: no province marked');
    } else if (s.map === 'book') assert.match(svg, /viewBox="0 0 400 300"/, s.id);
    else assert.match(svg, /viewBox="0 0 1000 430"/, s.id);
  }
  const strings = { nl: 'Een kaart van Nederland en Vlaanderen, met een speld in {place}', en: 'A map of the Netherlands and Flanders, with a pin in {place}' };
  for (const [l, v] of Object.entries(strings)) assert.equal(T[l]['verhalen.mapNl'], v);
  assert.ok(T.de['verhalen.mapNl'].includes('{place}'));
  for (const l of LANGS) assert.ok(T[l]['verhalen.shelf.laag'], l);
  assert.equal(T.nl['verhalen.shelf.laag'], 'Uit de Lage Landen');
  assert.equal(T.en['verhalen.shelf.laag'], 'From the Low Countries');
  assert.equal(T.de['verhalen.shelf.laag'], 'Aus den Niederlanden und Flandern');
});

test('the Low Countries art: its own things and backgrounds, none hiding one of the world stories, three Kaartpuzzel pictures reused', () => {
  const art = readFileSync(new URL('art.js', DIR), 'utf8');
  const base = art.slice(art.indexOf('export const THINGS = Object.freeze({'), art.indexOf('...LL_THINGS'));
  for (const k of Object.keys(LL_THINGS)) assert.doesNotMatch(base, new RegExp(`^\\s+${k},$`, 'm'), `${k} would replace a thing of the world stories`);
  const bases = art.slice(art.indexOf('const BACKGROUNDS = Object.freeze({'), art.indexOf('...LL_BACKGROUNDS'));
  for (const k of Object.keys(LL_BACKGROUNDS)) assert.doesNotMatch(bases, new RegExp(`^\\s+${k}: `, 'm'), `${k} would replace a background of the world stories`);
  for (const k of Object.keys(LL_THINGS)) assert.equal(THINGS[k], LL_THINGS[k], k);
  const used = new Set(Object.entries(SCENES).filter(([id]) => storyById(id.split('.')[0])?.map === 'nl').flatMap(([, sc]) => sc.items.filter(([k]) => k === 'icon').map(([, , , , o]) => o.id)));
  assert.deepEqual([...used].sort(), ['DR', 'LI', 'ZH'], 'the hunebed, the Limburg hill and the windmill of Kaartpuzzel');
  const src = readFileSync(new URL('art-ll.js', DIR), 'utf8');
  assert.match(src, /never a pointed hat/, 'the earth folk are our own design (no gnome of a known illustrator)');
});

test('the Low Countries stories are offline once opened: every file in the service worker', () => {
  const sw = readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');
  for (const f of ['games/verhalen/art-ll.js', 'games/verhalen/draw.js', 'games/kaart/icons.js', 'games/kaart/packs/nl.js', 'games/kaart/packs/continents.js']) assert.ok(sw.includes(`'${f}'`), f);
});

// ---- De rollende rijstbal: the mice's song and the second part, the neighbour (flag verhalen-omusubi2; Mark's mail of
// 11 Dec 2026: "moge de muizen omusubi kororin zingen (tekst zegt het) en het heeft een vervolg met een buurman. Die moeten
// we ook doen. Kiddy version") ----

const OMUSUBI = (f) => f === 'verhalen-omusubi2';

test("Rijstbal's second part: a story of its own right after the first, behind its own flag; off, the shelf and Nog een verhaal as before", () => {
  assert.ok([true, false].includes(RELEASE['verhalen-omusubi2']), 'live on Mark\'s "Live zetten" (14 Dec 2026): true, or false after a kill; never back to \'test\'');
  const s = storyById('rijstbal2');
  assert.equal(s.flag, 'verhalen-omusubi2');
  assert.equal(s.pages, 10);
  assert.deepEqual(s.at, storyById('rijstbal').at, 'the same pin: Japan');
  const wereld = SHELVES.find((sh) => sh.id === 'wereld');
  assert.equal(wereld.stories.indexOf('rijstbal2'), wereld.stories.indexOf('rijstbal') + 1, 'right after the first part');
  assert.equal(meta.isLocked({ story: 'rijstbal2' }, false, PAID), true, 'in the full version, as its first part');
  // off (players while it is 'test'): the world shelf exactly as before
  for (const v of ['test', 1, 'true', undefined, false]) {
    const ids = shelvesShown(() => v).flatMap((sh) => sh.stories);
    assert.deepEqual(ids, ['schildpad', 'anansi', 'rijstbal', 'olifanten', 'feest'], `on(flag) = ${String(v)} is off`);
    assert.equal(nextStory('rijstbal', ids), 'olifanten');
    assert.equal(storyShown(s, () => v), false);
  }
  // on: right after the first part, and Nog een verhaal leads there
  const on = shelvesShown(OMUSUBI).flatMap((sh) => sh.stories);
  assert.deepEqual(on, ['schildpad', 'anansi', 'rijstbal', 'rijstbal2', 'olifanten', 'feest']);
  assert.equal(nextStory('rijstbal', on), 'rijstbal2');
  assert.equal(nextStory('rijstbal2', on), 'olifanten');
  // both flags: both shelves, every story
  assert.deepEqual(shelvesShown((f) => f === 'verhalen-omusubi2' || f === 'verhalen-lage-landen').flatMap((sh) => sh.stories), STORY_IDS.filter((id) => storyById(id).map !== 'book'));
  assert.deepEqual(shelvesShown((f) => f.startsWith('verhalen-')).flatMap((sh) => sh.stories), STORY_IDS, 'every flag on: every story');
  // the reader opens only a story that is shown
  const src = readFileSync(new URL('verhalen.js', DIR), 'utf8');
  assert.match(src, /pageLines\(id, n, isOn\)/);
});

test("the mice's song: on the pages where they sing, a line of its own after the text; in the first part only while the flag is on", () => {
  for (const l of LANGS) assert.equal(T[l][SONG_KEY], 'Omusubi kororin, sutton ton!', `${l}: the refrain of the Japanese tale, the same in every language`);
  assert.deepEqual([...SONGS.rijstbal.pages], [3, 4, 7]);
  assert.equal(SONGS.rijstbal.flag, 'verhalen-omusubi2');
  // off: every page of the first part reads as before, and no song
  for (let n = 1; n <= 9; n++) assert.deepEqual(pageLines('rijstbal', n, () => 'test'), { text: pageKey('rijstbal', n), song: null });
  for (let n = 1; n <= 9; n++) assert.deepEqual(pageLines('schildpad', n, OMUSUBI), { text: pageKey('schildpad', n), song: null }, 'no other story sings');
  // on: pages 3, 4 and 7 lead into the song with their own sentence; the others are as before
  for (let n = 1; n <= 9; n++) {
    const want = SONGS.rijstbal.pages.includes(n) ? { text: `${pageKey('rijstbal', n)}.sung`, song: SONG_KEY } : { text: pageKey('rijstbal', n), song: null };
    assert.deepEqual(pageLines('rijstbal', n, OMUSUBI), want, `rijstbal page ${n}`);
  }
  for (const [id, sg] of Object.entries(SONGS)) {
    const s = storyById(id);
    for (const n of sg.pages) {
      assert.ok(n >= 1 && n <= s.pages, `${id}: page ${n}`);
      for (const l of LANGS) {
        const { text } = pageLines(id, n, OMUSUBI);
        assert.ok(T[l][text]?.trim(), `${l}: ${text}`);
        const words = wordCount(T[l][text]) + wordCount(T[l][SONG_KEY]);
        assert.ok(words <= MAX_WORDS, `${l}: ${id} page ${n} with its song has ${words} words`);
        assert.match(T[l][text], /:$/, `${l}: ${text} leads into the song`);
        assert.doesNotMatch(T[l][text], /kororin/i, `${l}: ${text}: the song is the line under it, not in the sentence`);
      }
    }
  }
  // the sung lines of the first part exist for exactly its sung pages; the texts of before stay (flag off)
  for (const l of LANGS) {
    const sung = Object.keys(T[l]).filter((k) => /^verhalen\.[a-z0-9]+\.\d+\.sung$/.test(k)).sort();
    assert.deepEqual(sung, ['verhalen.rijstbal.3.sung', 'verhalen.rijstbal.4.sung', 'verhalen.rijstbal.7.sung'], l);
  }
  assert.equal(T.nl['verhalen.rijstbal.3'], 'Het rolt in een klein holletje in de grond. Uit het holletje klinkt een liedje: “Kororin, kororin!”', 'the page as it is live, unchanged');
  // the reader draws the song as its own line between two notes, inside the text a screen reader reads
  const src = readFileSync(new URL('verhalen.js', DIR), 'utf8');
  assert.match(src, /song\.className = 'vh-song'/);
  assert.match(src, /class="vh-note"[^']*aria-hidden="true"/);
  const css = readFileSync(new URL('verhalen.css', DIR), 'utf8');
  assert.match(css, /\.vh-song\s*\{[^}]*display:\s*flex/);
});

test("Rijstbal's second part is gentle: the neighbour wants the treasure, plays a cat, the mice hide, it goes dark, he comes out empty-handed, the old man shares and he says sorry", () => {
  const nl = Array.from({ length: 10 }, (_, k) => T.nl[pageKey('rijstbal2', k + 1)]);
  assert.match(nl[1], /expres/, 'he pushes a rice ball in on purpose');
  assert.match(nl[5], /Miauw/, 'he meows like a cat, as in the tale');
  assert.match(nl[6], /verstoppen/, 'the mice hide');
  assert.match(nl[6], /donker/, 'it goes dark');
  assert.match(nl[7], /lege handen/, 'he comes out empty-handed');
  assert.match(nl[8], /deelt/, 'the old man shares');
  assert.match(nl[8], /vriendelijk/, 'kindness makes the mice sing');
  assert.match(nl[9], /sorry/);
  // no harm and no mocking, in any language: nobody is hit, bitten, stuck, punished or laughed at
  const NOPE = {
    nl: /\b(slaan|slaat|bijt|bijten|straf|gestraft|vast|klem|pijn|dom|stom|uitlachen|lachen hem uit|mol)\b/i,
    en: /\b(hit|hits|bite|bites|punish|punished|stuck|trapped|hurt|pain|stupid|silly|laugh at|mole)\b/i,
    de: /\b(schlägt|beißt|Strafe|bestraft|stecken|feststeckt|Schmerz|dumm|blöd|auslachen|Maulwurf)\b/i,
    fr: /(?<!\p{L})(frappe|frapper|mord|mordre|punition|puni|coincé|coincée|douleur|idiot|stupide|se moque\w*|taupe)(?!\p{L})/iu,
    es: /(?<!\p{L})(pega|golpea|muerde|morder|castigo|castigado|atascado|atrapado|dolor|tonto|estúpido|burla\w*|se ríen de|topo)(?!\p{L})/iu,
    cs: /(?<!\p{L})(bij\p{L}*|uhodí|kousn\p{L}*|kouše|trest\p{L}*|potrest\p{L}*|uvízl\p{L}*|bolest\p{L}*|hloup\p{L}*|vysmí\p{L}*|krtek|krtka)(?!\p{L})/iu,
    sv: /(?<!\p{L})(slår|slog|biter|bet|straff\p{L}*|fast|smärta|dum|dumma|skrattar åt|mullvad\p{L}*)(?!\p{L})/iu,
    tr: /(?<!\p{L})(vur\p{L}*|ısır\p{L}*|ceza\p{L}*|sıkış\p{L}*|acı|aptal\p{L}*|alay\p{L}*|köstebek\p{L}*)(?!\p{L})/iu,
    uk: /(?<![\p{L}’])(б’є|вдарив\p{L}*|вдарила|кусає|вкусив\p{L}*|укусив\p{L}*|покара\p{L}*|застряг\p{L}*|біль|болить|дурн\p{L}*|дурень|сміються з|насміха\p{L}*|кріт|крота)(?![\p{L}’])/iu,
  };
  for (const l of LANGS) for (let n = 1; n <= 10; n++) assert.doesNotMatch(T[l][pageKey('rijstbal2', n)], NOPE[l], `${l}: rijstbal2 page ${n}`);
  // the neighbour is drawn kind: no cross face; the burrow with its lamps out is dim, not black, and the mice peep out
  const dark = sceneSvg('rijstbal2.7');
  assert.match(dark, /#5e4a63/);
  assert.doesNotMatch(dark, /#000\b|#000000|black/);
  assert.ok(SCENES['rijstbal2.7'].items.some(([k, , , , o]) => k === 'mouse' && o?.pose === 'hide'));
  assert.ok(SCENES['rijstbal2.9'].items.some(([k, , , , o]) => k === 'person' && o?.who === 'grandpa' && o?.pose === 'give'), 'the old man shares');
});

// ---- Esopet (flag verhalen-esopet; Mark's mail of 11 Dec 2026: "Esopet mag een eigen boekje hebben: Esopets fabelbundel") ----

const ESOPET_IDS = ['hond', 'vosraaf', 'leeuwmuis', 'stadsmuis', 'kikkers', 'ooievaar', 'berg'];
// the number of each fable in Esopet (the edition of J. te Winkel, 1881, on DBNL), checked by hand there
const ESOPET_NO = { hond: 'V', vosraaf: 'XV', leeuwmuis: 'XVIII', stadsmuis: 'XII', kikkers: 'XXV', ooievaar: 'XXXVII', berg: 'XXIX' };

test('Esopet: a booklet of its own behind its own flag, seven fables of 5 or 6 pages, the first two free; off, no shelf and no fable opens', () => {
  assert.ok(['test', true, false].includes(RELEASE['verhalen-esopet']), 'a release flag: test, then true on his "live", false after a kill');
  const shelf = SHELVES.find((sh) => sh.id === 'esopet');
  assert.ok(shelf);
  assert.equal(shelf.flag, 'verhalen-esopet');
  assert.deepEqual([...shelf.stories], ESOPET_IDS);
  for (const id of ESOPET_IDS) {
    const s = storyById(id);
    assert.equal(s.map, 'book', id);
    assert.equal(s.place, 'esopet', id);
    assert.equal(s.at, null, `${id}: no pin`);
  }
  assert.deepEqual(ESOPET_IDS.filter((id) => !meta.isLocked({ story: id }, false, PAID)), ['hond', 'vosraaf'], 'two fables free');
  // off: no Esopet, whatever else is on
  for (const v of ['test', 1, 'true', undefined, false]) assert.ok(!shelvesShown((f) => (f === 'verhalen-esopet' ? v : true)).some((sh) => sh.id === 'esopet'), String(v));
  const on = shelvesShown((f) => f === 'verhalen-esopet');
  assert.deepEqual(on.map((sh) => sh.id), ['wereld', 'esopet']);
  const ids = on.flatMap((sh) => sh.stories);
  assert.equal(nextStory('feest', ids), 'hond');
  assert.equal(nextStory('vosraaf', ids), 'leeuwmuis', 'after the two free fables a locked one: the end of the free part');
  assert.equal(nextStory('berg', ids), 'schildpad');
  // the source in every comment line of the fables' strings: Esopet's own number
  const src = readFileSync(new URL('strings.js', DIR), 'utf8');
  for (const [id, no] of Object.entries(ESOPET_NO)) assert.match(src, new RegExp(`\\(Esopet ${no}[:;)]`), `${id}: Esopet ${no}`);
});

test('every fable ends on its moral and where it comes from, in every language; gentle words only', () => {
  for (const l of LANGS) {
    assert.ok(T[l]['verhalen.shelf.esopet']?.includes('Esopet'), l);
    assert.ok(T[l]['verhalen.bookArt']?.trim(), l);
    for (const id of ESOPET_IDS) {
      const moral = T[l][`verhalen.${id}.moral`];
      assert.ok(moral && wordCount(moral) <= 12, `${l}: ${id}'s moral, one short line`);
      assert.match(moral, /\.$/, `${l}: ${id}'s moral is a sentence`);
      assert.ok(T[l][`verhalen.${id}.from`].includes('Esopet') && T[l][`verhalen.${id}.from`].includes('750'), `${l}: ${id} names Esopet and its age`);
      assert.equal(T[l][`verhalen.${id}.place`], 'Esopet');
    }
  }
  assert.equal(T.nl['verhalen.shelf.esopet'], 'Esopet: fabels van Esopus');
  // gentle: nobody is eaten, bitten, hurt or killed; the frogs' king flies off; the ant-and-cricket and the bow are not
  // in Esopet (checked on DBNL), so they are not here
  const NOPE = {
    nl: /\b(eet .* op|opeten|opgegeten|bijt|gebeten|pijn|slang|doodt|gedood|vangt|verslindt)\b/i,
    en: /\b(eats? (him|her|them|it) up|eaten|bites?|bitten|hurt|snake|serpent|kills?|devour)/i,
    de: /\b(frisst|gefressen|beißt|gebissen|Schmerz|Schlange|tötet|verschlingt)\b/i,
    fr: /(?<!\p{L})((?:le|la|les) mange|dévore|dévoré|mord|mordu|douleur|serpent|tue|tué)(?!\p{L})/iu,
    es: /(?<!\p{L})((?:se lo|se la|se los) come|devora|muerde|mordido|dolor|serpiente|mata|matado)(?!\p{L})/iu,
    cs: /(?<!\p{L})(sežr\p{L}*|snědl\p{L}*|kousn\p{L}*|kouše|bolest\p{L}*|had|hada|hadem|zabi\p{L}*|zabí\p{L}*|pohltí|pohltil\p{L}*)(?!\p{L})/iu,
    sv: /(?<!\p{L})(äter upp|åt upp|uppäten|biter|bet|smärta|orm|ormen|dödar|dödade|slukar)(?!\p{L})/iu,
    tr: /(?<!\p{L})(yiyip bitir\p{L}*|yuttu|ısır\p{L}*|acı|yılan\p{L}*|öldür\p{L}*)(?!\p{L})/iu,
    uk: /(?<![\p{L}’])(з’їв\p{L}*|з’їсть|з’їдає|пожира\p{L}*|проковтн\p{L}*|кусає|вкусив\p{L}*|біль|змія|змії|змію|змією|гадюк\p{L}*|вбива\p{L}*|убива\p{L}*|вбив\p{L}*)(?![\p{L}’])/iu,
  };
  for (const l of LANGS) for (const id of ESOPET_IDS) for (let n = 1; n <= storyById(id).pages; n++) assert.doesNotMatch(T[l][pageKey(id, n)], NOPE[l], `${l}: ${id} page ${n}`);
  assert.match(T.nl[pageKey('kikkers', 6)], /vliegt weg/, 'the bossy heron flies off');
  assert.match(T.nl[pageKey('ooievaar', 5)], /samen/, 'the fox and the stork eat together in the end');
  assert.ok(!STORY_IDS.includes('mier') && !STORY_IDS.includes('boog'));
});

test("Esopet's end page: the old booklet open at the fable (its cover picture inside), named for a screen reader, the moral shown", () => {
  for (const id of ESOPET_IDS) {
    const s = storyById(id);
    const svg = worldSvg(s);
    assert.match(svg, /^<svg class="vh-map-art" viewBox="0 0 400 300"/, id);
    assert.ok(svg.includes('<svg x="44" y="64" width="144" height="108"'), `${id}: the picture on the left page`);
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
  const src = readFileSync(new URL('verhalen.js', DIR), 'utf8');
  assert.match(src, /t\('verhalen\.bookArt'\)/);
  assert.match(src, /moral\.className = 'vh-moral'/);
  const css = readFileSync(new URL('verhalen.css', DIR), 'utf8');
  assert.match(css, /\.vh-frame\.vh-map\.vh-map-book\s*\{/);
  assert.match(css, /data-shelf="esopet"\][^{]*\{[^}]*border-left/, 'the covers look like little books');
});

test("Esopet's art: its own things and backgrounds, none hiding one of another shelf; the mice, frogs, heron, birds, hare, tortoise and cat reused", () => {
  const art = readFileSync(new URL('art.js', DIR), 'utf8');
  const base = art.slice(art.indexOf('export const THINGS = Object.freeze({'), art.indexOf('...ES_THINGS'));
  for (const k of Object.keys(ES_THINGS)) {
    assert.doesNotMatch(base, new RegExp(`^\\s+${k},$`, 'm'), `${k} would replace a thing of the world stories`);
    assert.ok(!Object.hasOwn(LL_THINGS, k), `${k} would replace a thing of the Low Countries`);
    assert.equal(THINGS[k], ES_THINGS[k], k);
  }
  for (const k of Object.keys(ES_BACKGROUNDS)) assert.ok(!Object.hasOwn(LL_BACKGROUNDS, k) && !new RegExp(`^\\s+${k}: `, 'm').test(art), `${k}: a background of its own`);
  const used = new Set(Object.entries(SCENES).filter(([id]) => storyById(id.split('.')[0])?.map === 'book').flatMap(([, sc]) => sc.items.map(([k]) => k)));
  for (const k of ['mouse', 'frog', 'heron', 'bird', 'hare', 'tortoise', 'cat']) assert.ok(used.has(k), `${k} reused`);
  const src = readFileSync(new URL('art-esopet.js', DIR), 'utf8');
  assert.match(src, /no teeth, no claws, nobody hurt/);
  const sw = readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes("'games/verhalen/art-esopet.js'"), 'offline: in the service worker');
});

// Mark's visual check of 22 Dec 2026 ("Waar is de taart heen gegaan en waar kwam de kast vandaan?", "Waarom heeft hij kont
// vleugels"): behind 'verhalen-kunst' some pages are drawn again (scenes.js KUNST_SCENES) and the flying heron's wings sit at
// its shoulders; off, every picture is exactly as before (tests/verhalen-golden.test.js holds those).
test("'verhalen-kunst': the redrawn pages replace theirs only with the flag on; the heron's wings at its shoulders", async () => {
  const { KUNST_SCENES } = await import('../web/games/verhalen/scenes.js');
  const { useFlags } = await import('../web/js/release.js');
  const pages = new Set(STORIES.flatMap((s) => scenesOf(s)));
  try {
    for (const id of Object.keys(KUNST_SCENES)) {
      assert.ok(pages.has(id) && SCENES[id], `${id}: a page of a story`);
      // 'verhalen-kunst-2' off here (it draws some of these pages again on top, live since 23 Dec 2026; its own test below)
      useFlags({ ...RELEASE, 'verhalen-kunst': false, 'verhalen-kunst-2': false });
      const off = sceneSvg(id);
      useFlags({ ...RELEASE, 'verhalen-kunst': true, 'verhalen-kunst-2': false });
      assert.notEqual(sceneSvg(id), off, `${id}: redrawn with the flag on`);
      assert.doesNotMatch(sceneSvg(id), /\sid=|url\(#|<use|\sstyle=|<text/, id);
    }
    // the room of De stadsmuis keeps its things: the same table, cake, treats and cupboard on pages 4 and 5
    const things = (id) => KUNST_SCENES[id].items.filter(([k]) => ['table', 'cake', 'cakes', 'cupboard'].includes(k)).map(([k, x, y, s]) => `${k} ${x} ${y} ${s}`).sort();
    assert.deepEqual(things('stadsmuis.4'), things('stadsmuis.5'));
    assert.equal(things('stadsmuis.4').length, 4);
    // De berg: the door is in the mountain on every page
    for (let n = 1; n <= 5; n++) assert.ok(((KUNST_SCENES[`berg.${n}`] || SCENES[`berg.${n}`]).items.some(([k]) => k === 'door')), `berg.${n}`);
    // the flying heron: both wings start in the front half of the body (the body is centred at x 0, the head at the right)
    useFlags({ ...RELEASE, 'verhalen-kunst': true });
    const wings = THINGS.heron('fly').match(/<path d="M(-?[\d.]+) -?[\d.]+C/g) || [];
    assert.equal(wings.length, 2, 'two wings');
    for (const w of wings) assert.ok(+w.match(/M(-?[\d.]+)/)[1] >= -2, `a wing starts at the tail: ${w}`);
  } finally {
    useFlags(null);
  }
});

test("'boekenplank-gratis' (Mark, 22 Dec 2026: \"de boekenplank mag gratis\"): every story of every book open without the full version; off, the free part of before", () => {
  const free = (f) => f === 'boekenplank-gratis';
  for (const id of STORY_IDS) {
    assert.equal(meta.isLocked({ story: id }, false, free), false, `${id} free with the flag on`);
    assert.equal(meta.isLocked({ story: id }, false, PAID), !meta.freeStories.includes(id), `${id} with the flag off`);
  }
  for (const v of ['test', 1, 'true', undefined, false]) assert.equal(meta.isLocked({ story: 'feest' }, false, (f) => (f === 'boekenplank-gratis' ? v : true)), true, `only true opens it, not ${String(v)}`);
  assert.equal(meta.isLocked({ story: 'feest' }, false), !(RELEASE['boekenplank-gratis'] === true), 'by default what the page flags say');
});

// The second look (23 Dec 2026) at what the check of 22 Dec 2026 had left as it was (Mark: "als we ze ontdekken, dan
// aanpakken? bij twijfel mij preview sturen"): behind 'verhalen-kunst-2' more pages are drawn again (scenes.js
// KUNST2_SCENES, on top of 'verhalen-kunst'), the small flying bird's wing sits at its shoulders; off, every picture is exactly as before.
// Zo zit dat's kneading hands and Gevoelens' butterfly on Blokje's hand were taken out again on Mark's word of 23 Dec 2026.
test("'verhalen-kunst-2': the pages drawn again replace theirs only with the flag on; a place keeps its things; the bird's wing; the dough card and the butterfly as before", async () => {
  const { KUNST_SCENES, KUNST2_SCENES } = await import('../web/games/verhalen/scenes.js');
  const { useFlags } = await import('../web/js/release.js');
  const { pictureSvg } = await import('../web/games/uitleg/art.js');
  const { picSvg } = await import('../web/games/gevoelens/art.js');
  const pages = new Set(STORIES.flatMap((s) => scenesOf(s)));
  const flags = (on) => useFlags({ ...RELEASE, 'verhalen-kunst': true, 'verhalen-kunst-2': on });
  try {
    for (const id of Object.keys(KUNST2_SCENES)) {
      assert.ok(pages.has(id) && SCENES[id], `${id}: a page of a story`);
      flags(false);
      const off = sceneSvg(id);
      assert.equal(off, sceneSvg(id));
      flags(true);
      assert.notEqual(sceneSvg(id), off, `${id}: drawn again with the flag on`);
      assert.doesNotMatch(sceneSvg(id), /\sid=|url\(#|<use|\sstyle=|<text/, id);
    }
    const scene = (id) => KUNST2_SCENES[id] || KUNST_SCENES[id] || SCENES[id];
    const at = (id, kind) => scene(id).items.filter(([k]) => k === kind).map(([k, x, y, s]) => `${x} ${y} ${s}`).sort();
    // De kikkers: the same three lily pads on every page, the log in the water from page 2 on
    for (let n = 1; n <= 6; n++) assert.deepEqual(at(`kikkers.${n}`, 'lily'), at('kikkers.1', 'lily'), `kikkers.${n}`);
    for (let n = 2; n <= 6; n++) assert.equal(at(`kikkers.${n}`, 'log').length, 1, `kikkers.${n}: the log`);
    // De berg: the pine on every page, the bird and the frog with the others from page 2 on, the door as with 'verhalen-kunst'
    for (let n = 1; n <= 5; n++) assert.deepEqual(at(`berg.${n}`, 'tree'), at('berg.1', 'tree'), `berg.${n}: the pine`);
    for (let n = 2; n <= 5; n++) for (const k of ['bird', 'frog', 'door']) assert.equal(at(`berg.${n}`, k).length, 1, `berg.${n}: ${k}`);
    // Anansi: the tallest tree in one place from page 3 to 8; the pot cracks on his back up the tree and lies by them after
    for (let n = 3; n <= 8; n++) assert.deepEqual(at(`anansi.${n}`, 'tree'), at('anansi.3', 'tree'), `anansi.${n}`);
    assert.ok(scene('anansi.8').items.some(([k, , , , o = {}]) => k === 'spider' && o.pot === 'cracked' && o.by === 'tree'));
    assert.equal(at('anansi.9', 'potOpen').length, 1);
    // Kinderdijk: the cat on the cradle from the first sight of it; Stavoren: no basket by the captain, the sandbank on 9
    for (const n of [3, 4, 5]) assert.equal(at(`kinderdijk.${n}`, 'cat').length, 1, `kinderdijk.${n}`);
    assert.ok(scene('stavoren.5').items.some(([k, , , , o = {}]) => k === 'bread' && o.by === 'dream'));
    assert.equal(at('stavoren.9', 'sandbank').length, 1);
    // De aardmannetjes: the bowl on the doorstep; Beiaard 7: the village; Rijstbal: the bundle, the bush
    for (const n of [8, 9]) assert.ok(scene(`aardmannetjes.${n}`).items.some(([k, , , , o = {}]) => k === 'bowl' && o.by === 'farmhouse'), `aardmannetjes.${n}`);
    assert.ok(scene(`aardmannetjes.8`).items.some(([k, , , , o = {}]) => k === 'farmhouse' && o.step));
    assert.equal(scene('beiaard.7').bg, 'village');
    for (const n of [2, 4, 5]) assert.equal(at(`rijstbal.${n}`, 'bundle').length, 1, `rijstbal.${n}`);
    // the small flying bird: its wing starts on the front half of the body (centred at x 0, the head at the right)
    flags(false);
    const before = THINGS.bird('#4f8fe0', 'fly');
    flags(true);
    const wing = THINGS.bird('#4f8fe0', 'fly').match(/<path d="M(-?[\d.]+) -?[\d.]+q[^"]*z" fill="#4f8fe0"/g) || [];
    assert.equal(wing.length, 1, 'one wing');
    assert.ok(+wing[0].match(/M(-?[\d.]+)/)[1] >= 0, `the wing starts at the tail: ${wing[0]}`);
    assert.equal(THINGS.bird('#4f8fe0', 'sing'), (flags(false), THINGS.bird('#4f8fe0', 'sing')), 'a sitting bird stays as it is');
    flags(false);
    assert.equal(THINGS.bird('#4f8fe0', 'fly'), before);
    // Zo zit dat's dough card and Gevoelens' butterfly: drawn as before with the flag on too (Mark's mail of 23 Dec 2026,
    // 00:59: "Die kneedhanden zijn eng. Veel te lang. Beter voor. Vlinder snap ik nog niet?"), the hands beside the bowl, the
    // butterfly on the hand of before
    const deegOff = pictureSvg('brood', 'deeg');
    const vlinderOff = picSvg('vlinder');
    flags(true);
    assert.equal(pictureSvg('brood', 'deeg'), deegOff, 'the dough card as before');
    assert.doesNotMatch(pictureSvg('brood', 'deeg'), /stroke="#56b6e8"/, 'no kneading arms in sleeves');
    assert.equal(picSvg('vlinder'), vlinderOff, 'the butterfly as before');
    flags(false);
  } finally {
    useFlags(null);
  }
});
