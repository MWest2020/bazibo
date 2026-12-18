// The social-post tool (tools/social/, docs/how-to/social-post.md): the caption template, the
// hashtags, the alt text and the content check; the slides' HTML in the kit's style; the options and
// the ink/cream alternation. No network. The browser render (a fixture slide at a quarter size) runs
// only with SOCIAL_BROWSER_TEST=1 and Playwright for Node at hand; CI's npm test has no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ASSETS, CSS, C, FOOTER_PROMISE, MARGIN, OVERFLOW_CHECK, page, slides } from '../tools/social/layout.mjs';
import { altTexts, captionMarkdown, captionText, cleanText, describe, hashtags, lint, loadGames, MAX_DESC } from '../tools/social/caption.mjs';
import { parseCli, pickTheme, tagColorFor } from '../tools/social/social.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

const GAMES = [
  { id: 'treintje', name: 'Treintje', group: 'puzzles', text: 'Sleep het spoor langs de stations.' },
  { id: 'dj', name: 'DJ-set', group: 'creative', text: 'Tik op de vakjes en maak een eigen nummer.' },
  { id: 'vier', name: 'Vier op een rij', group: 'board', text: '' },
];

test('cleanText: no placeholders, no exclamation marks, never longer than MAX_DESC', () => {
  assert.equal(cleanText('Sleep het spoor. Al {n} keer gelegd. Dan rijdt het treintje!'), 'Sleep het spoor. Dan rijdt het treintje.');
  assert.equal(cleanText('Tik op de vakjes: ritme, bas'), 'Tik op de vakjes: ritme, bas.');
  assert.equal(cleanText('Picture­doku  is\nleuk.'), 'Picturedoku is leuk.');
  assert.equal(cleanText(''), '');
  const long = cleanText('Een heel lange zin zonder einde '.repeat(20));
  assert.ok(long.length <= MAX_DESC && long.endsWith('…'), long);
});

test('describe: the how-to text first, then a line of the game screen, else nothing', () => {
  assert.equal(describe('x', { 'x.how': 'Doe dit.', 'x.lead': 'Niet dit.' }), 'Doe dit.');
  assert.equal(describe('x', { 'x.how.a3': 'Klein.', 'x.how.a6': 'Groot.' }), 'Klein.');
  assert.equal(describe('x', { 'x.how.march': 'Marcheren.', 'x.how.arms': 'Armen.' }), 'Marcheren.');
  assert.equal(describe('x', { 'x.lead': 'Leg spoor naar station {n}' }), '');
  assert.equal(describe('x', { 'y.how': 'Van een ander spel.' }), '');
  assert.equal(describe('x', { 'x.lead': 'Kies een kraal.', 'x.board': 'Het bord.' }), 'Kies een kraal.', 'the lead line when there is no how-to');
  assert.equal(describe('x', { 'x.board': 'Speelveld: sleep.' }), '', 'never a screen-reader label');
});

test('loadGames reads the name, group and description from the game\'s own meta.js and strings.js', async () => {
  const [tj, dj] = await loadGames(['treintje', 'dj']);
  assert.deepEqual([tj.id, tj.name, tj.group], ['treintje', 'Treintje', 'puzzles']);
  assert.match(tj.text, /station/);
  assert.equal(dj.name, 'DJ-set');
  assert.equal(dj.group, 'creative');
  await assert.rejects(loadGames(['nope']), /no game "nope"/);
  await assert.rejects(loadGames(['../js']), /no game/);
});

test('hashtags: 5 to 10, Bazibo first, no doubles, the groups\' own ones included', () => {
  for (const groups of [[], ['puzzles'], ['creative', 'action', 'board'], ['learning', 'puzzles', 'board', 'creative', 'action']]) {
    const tags = hashtags(groups, ['Treintje', '#treintje', 'muziek voor kinderen']);
    assert.ok(tags.length >= 5 && tags.length <= 10, `${groups}: ${tags.length}`);
    assert.equal(tags[0], '#bazibo');
    assert.equal(new Set(tags).size, tags.length);
    for (const t of tags) assert.match(t, /^#[\p{Ll}\p{N}_]+$/u);
  }
  assert.ok(hashtags(['puzzles']).includes('#denkspelletjes'));
  assert.ok(hashtags([], ['Treintje']).includes('#treintje'));
});

test('the caption template: title, note, a line per game, where to play, the hashtags', () => {
  const one = captionText({ title: 'Treintje: nu met hekjes', note: 'In elke leeftijd staan hekjes langs het spoor', games: GAMES.slice(0, 1), tags: ['#bazibo', '#puzzelen'] });
  assert.equal(one, [
    'Treintje: nu met hekjes.',
    'In elke leeftijd staan hekjes langs het spoor.',
    'Treintje: Sleep het spoor langs de stations.',
    'Speel gratis op bazibo.nl.',
    '#bazibo #puzzelen',
  ].join('\n\n'));
  const three = captionText({ title: 'Nieuw: drie spellen?', games: GAMES, tags: ['#bazibo'] });
  assert.match(three, /^Nieuw: drie spellen\?\n\n/);
  assert.match(three, /Treintje: Sleep[^\n]*\n\nDJ-set: Tik/);
  assert.ok(!three.includes('Vier op een rij:'), 'a game without a description gets no empty line');
  assert.match(three, /Swipe voor alle drie, en speel gratis op bazibo\.nl\./);
  assert.match(captionText({ title: 'Twee', games: GAMES.slice(0, 2), tags: [] }), /Swipe voor beide,/);
  assert.deepEqual(lint(one), [], 'the template itself keeps the content rules');
  const shy = { id: 'k', name: 'Kangoeroe op de getallen\u00adlijn', group: 'learning', text: 'Spring.' };
  assert.ok(!captionText({ title: 'T', games: [shy], tags: [] }).includes('\u00ad'), 'no soft hyphen in the pasted caption');
  assert.ok(!altTexts({ title: 'T', games: [shy], dark: true })[0].includes('\u00ad'), 'nor in the alt text');
});

test('alt text: one per image, says what is on it, in the slide order', () => {
  const one = altTexts({ title: 'Treintje', games: GAMES.slice(0, 1), dark: true });
  assert.equal(one.length, 1);
  assert.match(one[0], /^Donkerblauwe afbeelding met de kop Treintje\. Daaronder: Sleep het spoor/);
  assert.match(one[0], /schermafbeelding van Treintje/);
  const three = altTexts({ title: 'Drie', games: GAMES, dark: false });
  assert.equal(three.length, 3);
  assert.match(three[0], /^Crèmekleurige afbeelding met de kop Drie\. Daaronder de speltegels van Treintje, DJ-set en Vier op een rij\./);
  assert.match(three[1], /de kop DJ-set\. Tik op de vakjes/);
  assert.match(three[2], /de kop Vier op een rij\. Rechts/);
  for (const a of [...one, ...three]) assert.ok(a.includes(FOOTER_PROMISE.replace(' · ', ', ')));
});

test('the content check flags hype, pressure to buy, exclamation marks and emoji', () => {
  assert.deepEqual(lint('Rustig puzzelen met de trein.'), []);
  assert.ok(lint('Superleuk!').length >= 2);
  assert.ok(lint('Nu downloaden').some((w) => /urgency/.test(w)));
  assert.ok(lint('Alles voor €1').some((w) => /price/.test(w)));
  assert.ok(lint('Koop de volledige versie').some((w) => /price/.test(w)));
  assert.ok(lint('Hoera 🎉').some((w) => /emoji/.test(w)));
});

test('caption.md: images, caption, alt text per image, the checklist, and what is missing', () => {
  const files = ['x-a.png', 'x-b.png', 'x-c.png'];
  const { md, alts, tags } = captionMarkdown({ slug: 'x', title: 'Drie spellen', games: GAMES, dark: true, files, base: 'https://bazibo-accept.pages.dev/', date: '2026-12-02', extraTags: ['treintje'] });
  assert.equal(alts.length, 3);
  assert.ok(tags.includes('#treintje'));
  assert.match(md, /^# Drie spellen\n/);
  for (const f of files) assert.ok(md.includes(`\`${f}\``), f);
  assert.equal((md.match(/```text\n/g) || []).length, 4, 'one caption and three alt texts');
  assert.match(md, /Never real children/);
  assert.match(md, /no API/);
  assert.match(md, /\*\*To fill in:\*\* no description found in the strings of Vier op een rij/);
});

test('slides: one game is one post, two or three a carousel, in the kit\'s style', () => {
  const g = GAMES.map((x) => ({ ...x, phone: 'file:///shot.png', tile: 'file:///tile.png' }));
  const base = { title: 'Drie spellen', tag: 'Nieuw', tagColor: C.creative, dark: true };
  const one = slides({ ...base, games: g.slice(0, 1) });
  assert.deepEqual(one.map((s) => s.key), ['a']);
  const three = slides({ ...base, games: g });
  assert.deepEqual(three.map((s) => s.key), ['a', 'b', 'c']);
  assert.equal(slides({ ...base, games: g.slice(0, 2) }).length, 2);
  assert.throws(() => slides({ ...base, games: [] }));
  assert.throws(() => slides({ ...base, games: [...g, g[0]] }));
  for (const s of three) {
    assert.match(s.html, /class="post dark"/);
    assert.ok(s.html.includes(ASSETS.mark) && s.html.includes(ASSETS.wordmarkDark), 'the mark and the light wordmark on ink');
    assert.ok(s.html.includes(`<span class="tag" style="background:${C.creative}">Nieuw</span>`));
    assert.ok(s.html.includes('<span class="url">bazibo.nl</span><span class="promise">vanaf 3 jaar · zonder reclame</span>'));
    assert.match(s.html, /class="scrap"/, 'the cut-paper block behind the phone');
    assert.ok(s.html.includes('file:///shot.png'));
  }
  assert.match(three[0].html, /Swipe voor alle drie/);
  assert.ok(three[0].html.includes('file:///tile.png'), 'the cover shows each game\'s tile');
  assert.match(three[1].html, /<h1[^>]*>DJ-set<\/h1>/);
  const light = slides({ ...base, dark: false, title: 'A <b> & "c"', games: g.slice(0, 1) })[0].html;
  assert.match(light, /class="post"/);
  assert.ok(light.includes(ASSETS.wordmark) && !light.includes(ASSETS.wordmarkDark));
  assert.ok(light.includes('A &lt;b&gt; &amp; &quot;c&quot;'), 'text is escaped');
  assert.ok(CSS.includes(`padding: 76px ${MARGIN}px 70px`) && MARGIN === 84);
  assert.match(CSS, /font-family: "Fredoka"/);
  assert.match(CSS, /font-family: "Nunito"/);
});

test('the brand art and the fonts come from the repo, the fonts with their OFL licence', () => {
  for (const url of Object.values(ASSETS)) assert.ok(existsSync(fileURLToPath(url)), url);
  assert.ok(ASSETS.mark.includes('/design/brand/logo/'), 'the mark is design/brand\'s, not a copy');
  assert.ok(ASSETS.nunito.endsWith('/web/fonts/bazibo-sans.woff2'), 'Nunito is the app\'s own file');
  assert.match(readFileSync(join(ROOT, 'tools/social/fonts/OFL.txt'), 'utf8'), /SIL Open Font License, Version 1\.1/);
  assert.match(readFileSync(join(ROOT, 'CREDITS.md'), 'utf8'), /tools\/social\/fonts\/Fredoka\.ttf/);
  assert.match(readFileSync(join(ROOT, '.gitignore'), 'utf8'), /^tools\/social\/out\/$/m, 'the output is never committed');
});

test('options: one command, checked before anything runs', () => {
  const o = parseCli(['--update', 'treintje-hekjes', '--games', 'treintje', '--title', 'Treintje: nu met hekjes', '--tag', 'Verbeterd', '--desc', 'treintje=Leg het spoor.']);
  assert.equal(o.slug, 'treintje-hekjes');
  assert.deepEqual(o.games, ['treintje']);
  assert.equal(o.base, 'https://bazibo-accept.pages.dev/');
  assert.deepEqual(o.desc, { treintje: 'Leg het spoor.' });
  assert.equal(o.theme, 'auto');
  assert.equal(o.shoot, true);
  assert.equal(parseCli(['--update', 'x', '--games', 'a,b,c', '--title', 'T']).tag, 'Nieuw');
  const bad = [
    ['--games', 'treintje', '--title', 'T'],
    ['--update', 'Bad Slug', '--games', 'treintje', '--title', 'T'],
    ['--update', 'x', '--games', 'a,b,c,d', '--title', 'T'],
    ['--update', 'x', '--games', 'a,a', '--title', 'T'],
    ['--update', 'x', '--games', 'a'],
    ['--update', 'x', '--games', 'a', '--title', 'T', '--theme', 'pink'],
    ['--update', 'x', '--games', 'a', '--title', 'T', '--desc', 'b=text'],
    ['--update', 'x', '--games', 'a', '--title', 'T', '--base', 'not a url'],
    ['--update', 'x', '--games', 'a', '--title', 'T', '--tag-color', 'red'],
  ];
  for (const args of bad) assert.throws(() => parseCli(args), undefined, args.join(' '));
  assert.equal(tagColorFor('Nieuw', GAMES, undefined), C.creative);
  assert.equal(tagColorFor('Verbeterd', GAMES, undefined), C.puzzles);
  assert.equal(tagColorFor('Verbeterd', GAMES, 'action'), C.action);
});

test('the background alternates per update (ink, cream, ink...), and a re-run keeps its own', () => {
  const out = mkdtempSync(join(tmpdir(), 'social-'));
  try {
    assert.equal(pickTheme(out, 'one', 'auto'), 'ink', 'the kit ended on cream, so the first update is ink');
    const made = (slug, theme, when) => { mkdirSync(join(out, slug)); writeFileSync(join(out, slug, 'post.json'), JSON.stringify({ theme, made: when })); };
    made('one', 'ink', '2026-12-02T10:00:00Z');
    assert.equal(pickTheme(out, 'two', 'auto'), 'cream');
    assert.equal(pickTheme(out, 'one', 'auto'), 'ink', 'a re-run of the same update keeps its theme');
    made('two', 'cream', '2026-12-03T10:00:00Z');
    assert.equal(pickTheme(out, 'three', 'auto'), 'ink');
    assert.equal(pickTheme(out, 'three', 'cream'), 'cream', '--theme wins');
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

// A quarter-size render of a fixture carousel slide, all from local files.
const browserWanted = process.env.SOCIAL_BROWSER_TEST === '1';
test('a fixture slide renders at a quarter size with the fonts, inside its box', { skip: !browserWanted && 'set SOCIAL_BROWSER_TEST=1 (needs Playwright for Node and a headless Chromium)' }, async () => {
  const { launch } = await import('../tools/social/browser.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'social-render-'));
  const shot = pathToFileURL(join(ROOT, 'design/brand/store/screenshot-frame-nl.png')).href;
  const tile = pathToFileURL(join(ROOT, 'design/brand/logo/mark-96.png')).href;
  const g = GAMES.map((x) => ({ ...x, phone: shot, tile }));
  const [cover, second] = slides({ title: 'Drie spellen', tag: 'Nieuw', tagColor: C.creative, dark: false, games: g });
  const browser = await launch(['--allow-file-access-from-files']);
  try {
    const ctx = await browser.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 0.25 });
    const pg = await ctx.newPage();
    for (const [name, s] of [['a', cover], ['b', second]]) {
      const file = join(dir, `${name}.html`);
      writeFileSync(file, page(s.html));
      await pg.goto(pathToFileURL(file).href);
      await pg.evaluate(() => document.fonts.ready);
      const facts = await pg.evaluate(() => ({
        fredoka: document.fonts.check('600 72px Fredoka'),
        nunito: document.fonts.check('600 32px Nunito'),
        hdrLeft: document.querySelector('.hdr').getBoundingClientRect().left,
        imgs: [...document.images].every((i) => i.complete && i.naturalWidth > 0),
      }));
      assert.deepEqual(facts, { fredoka: true, nunito: true, hdrLeft: 84, imgs: true }, name);
      assert.deepEqual(await pg.evaluate(OVERFLOW_CHECK), [], `${name}: nothing runs over`);
      const png = join(dir, `${name}.png`);
      await pg.screenshot({ path: png, clip: { x: 0, y: 0, width: 1080, height: 1350 } });
      const b = readFileSync(png);
      assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [270, 338], `${name}: 1080x1350 at a quarter`);
    }
    await ctx.close();
  } finally {
    await browser.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
