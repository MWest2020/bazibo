// Verhalen (Stories): every story has its text in Dutch, English and German on every page, no page
// over MAX_WORDS words, every page has its scene and every scene draws only things and backgrounds
// that exist; the page turn (swipe and arrows) never goes before the first page or past the end page;
// the end page's pin lands on Kaartpuzzel's world map where the story comes from; the drawings keep
// the house rules (no ids, url(#), <use>, styles or text); the free part; and nothing is saved or sent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { STORIES, STORY_IDS, MAX_WORDS, storyById, scenesOf, pageKey, wordCount, turn, swipeDir, nextStory, mapPin, SWIPE_PX } from '../web/games/verhalen/stories.js';
import { SCENES } from '../web/games/verhalen/scenes.js';
import { THINGS, BACKGROUND_IDS, sceneSvg, coverSvg, worldSvg, tileSvg } from '../web/games/verhalen/art.js';
import { meta } from '../web/games/verhalen/meta.js';
import continents from '../web/games/kaart/packs/continents.js';
import { shapeOf, insideRings } from '../web/games/kaart/map.js';
import { allStrings, LANGS } from '../web/js/i18n.js';
import '../web/games/verhalen/strings.js';

const T = allStrings();
const DIR = new URL('../web/games/verhalen/', import.meta.url);

test('five stories from five places, 6 to 10 pages each, every id once', () => {
  assert.equal(STORIES.length, 5);
  assert.equal(new Set(STORY_IDS).size, STORY_IDS.length);
  assert.equal(new Set(STORIES.map((s) => s.place)).size, STORIES.length, 'every story from another place');
  for (const s of STORIES) {
    assert.ok(s.pages >= 6 && s.pages <= 10, `${s.id}: ${s.pages} pages`);
    assert.ok(s.cover >= 1 && s.cover <= s.pages, `${s.id}: its cover is one of its pages`);
    assert.equal(storyById(s.id), s);
  }
  assert.equal(storyById('nope'), null);
});

test('every page has its text in every language, short: at most MAX_WORDS words, 1 to 4 short sentences', () => {
  assert.deepEqual([...LANGS].sort(), ['de', 'en', 'nl']);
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
    tileSvg(),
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

test('the free part: the first two stories; the full version opens every story; a free story leads to a locked one (the offer at the end of the free part)', () => {
  assert.deepEqual([...meta.freeStories], STORY_IDS.slice(0, 2));
  for (const id of STORY_IDS) {
    assert.equal(meta.isLocked({ story: id }, true), false, `${id} with the full version`);
    assert.equal(meta.isLocked({ story: id }, false), !meta.freeStories.includes(id), id);
  }
  assert.equal(meta.isLocked({ story: nextStory(meta.freeStories.at(-1)) }, false), true);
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
  const CONTINENT = { schildpad: 'eu', anansi: 'af', rijstbal: 'as', olifanten: 'as', feest: 'sa' };
  for (const s of STORIES) {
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
