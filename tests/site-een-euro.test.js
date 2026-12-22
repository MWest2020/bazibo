import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { siteFiles, textOn, insideWeb } from '../tools/gen-site.mjs';
import { RELEASE } from '../web/js/release.js';
import { allStrings } from '../web/js/i18n.js';

// #368 (Mark's "ja", 14 Dec 2026): the website says plainer "€1 voor alles, geen losse pakketten, verzamelt niets",
// behind the release flag 'site-een-euro'. The tests pass explicit flags, so they stay green after a kill.

const F = 'site-een-euro';
// 'boekenplank-gratis' off here: the Boekenplank's game pages then say what every game page says (its own test below)
const as = (v) => ({ ...RELEASE, [F]: v, 'boekenplank-gratis': false });

test("the flag: live since Mark's \"alles mag live\" (15 Dec 2026), or false after a kill; textOn in every state", () => {
  assert.ok(RELEASE[F] === true || RELEASE[F] === false);
  assert.equal(textOn(F, as(true), false), true);
  assert.equal(textOn(F, as('test'), false), false, 'test: not for players');
  assert.equal(textOn(F, as('test'), true), true, 'test: in the acceptance copy');
  assert.equal(textOn(F, as(false), true), false, 'killed: off everywhere');
});

test('players see the texts as before, the acceptance copy has them on the index and every game page', () => {
  const plain = siteFiles({ flags: as('test') });
  const acc = siteFiles({ accept: true, flags: as('test') });
  const killed = siteFiles({ accept: true, flags: as(false) });
  for (const f of ['nl/spellen/index.html', 'en/games/index.html']) {
    assert.doesNotMatch(plain[f], /losse pakketten|separate packs/, `${f} for players`);
    assert.doesNotMatch(killed[f], /losse pakketten|separate packs/, `${f} killed`);
    assert.match(acc[f], f.startsWith('nl') ? /<strong>€1 voor alles\.<\/strong>.*Geen losse pakketten, geen abonnement\. Bazibo verzamelt niets over je kind\./ : /<strong>€1 for everything\.<\/strong>.*No separate packs, no subscription\./, f);
  }
  const games = Object.keys(acc).filter((f) => /^(nl\/spellen|en\/games)\/[a-z0-9-]+\/index\.html$/.test(f));
  assert.ok(games.length > 40);
  for (const f of games) {
    assert.match(acc[f], f.startsWith('nl') ? /€1 voor alles: één keer betalen/ : /€1 for everything: pay once/, f);
    assert.doesNotMatch(plain[f], /€1 voor alles|€1 for everything/, f);
  }
  assert.deepEqual(Object.keys(acc).sort(), Object.keys(plain).sort(), 'only texts differ');
  // the same rules as every page of the site (tests/site.test.js): no script (but store-links.js on a language
  // page, which shows its store links), no inline style, no mailto
  for (const [f, html] of Object.entries(acc)) {
    if (!f.endsWith('.html')) continue;
    const rest = /^(?:nl|en|de|fr|es)\/index\.html$/.test(f) ? html.replace('<script type="module" src="../js/store-links.js"></script>', '') : html;
    assert.doesNotMatch(rest, /<script(?! type="application\/ld\+json")|style="|mailto:/, f);
    assert.match(html, /http-equiv="Content-Security-Policy"/, f);
  }
});

test('--accept writes into a staged copy only, never into web/ or anything inside it', () => {
  for (const bad of ['web', 'web/nl', '--check']) {
    const r = spawnSync(process.execPath, ['tools/gen-site.mjs', '--accept', bad], { encoding: 'utf8' });
    assert.equal(r.status, 2, bad);
  }
  assert.equal(insideWeb('web/nl/spellen'), true);
  const dir = mkdtempSync(join(tmpdir(), 'bz-accept-'));
  try {
    assert.equal(insideWeb(dir), false);
    const r = spawnSync(process.execPath, ['tools/gen-site.mjs', '--accept', dir], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(existsSync(join(dir, 'nl/spellen/index.html')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const stage = readFileSync(new URL('../tools/stage-accept.sh', import.meta.url), 'utf8');
  assert.match(stage, /node tools\/gen-site\.mjs --accept "\$out"/);
  assert.match(stage, /cat tools\/test-build\.on\.js tools\/test-marks\.css tools\/gen-site\.mjs( tools\/preview-flags\.txt)? \| cksum/, 'a new website text (or a new look of the red marks) alone is a new cache on accept');
  assert.doesNotMatch(readFileSync(new URL('../tools/stage-prod.sh', import.meta.url), 'utf8'), /--accept/);
});

test('the home line: website only, only with the flag; words in every language with {brand}', () => {
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /if \(isOn\('site-een-euro'\) && !inApp\(window\)\) \{/);
  assert.doesNotMatch(readFileSync(new URL('../web/index.html', import.meta.url), 'utf8'), /home-one-euro/);
  for (const lang of ['nl', 'en', 'de']) {
    assert.match(allStrings()[lang]['home.oneEuro'], /\{brand\}/, lang);
    assert.doesNotMatch(allStrings()[lang]['home.oneEuro'], /Bazibo/, `${lang}: the brand only from brand.js`);
  }
  assert.doesNotMatch(allStrings().de['home.oneEuro'], /\bSie\b|\bIhr\b/);
});

// 'boekenplank-gratis' (Mark's mail of 22 Dec 2026, 19:53: "de boekenplank mag gratis"): the Boekenplank's game pages,
// the games index, the language pages and llms.txt say that everything on it is free; killed, the texts of before.
test("the whole Boekenplank free on the website: on, the books' pages, the games index and llms.txt say it (not the language pages); killed, nothing of it", () => {
  const on = siteFiles({ flags: { ...RELEASE, 'boekenplank-gratis': true } });
  const off = siteFiles({ flags: { ...RELEASE, 'boekenplank-gratis': false } });
  const books = ['nl/spellen/verhalen/index.html', 'nl/spellen/dierenweetjes/index.html', 'en/games/stories/index.html'];
  for (const f of books.filter((x) => on[x])) {
    assert.match(on[f], f.startsWith('nl') ? /Alles op de Boekenplank is gratis, ook zonder de volledige versie/ : /Everything on the Bookshelf is free, even without the full version/, f);
    assert.doesNotMatch(off[f], /Alles op de Boekenplank is gratis|Everything on the Bookshelf is free/, f);
  }
  assert.ok(books.filter((x) => on[x]).length >= 2, 'the Boekenplank has game pages');
  assert.match(on['nl/spellen/verhalen/index.html'], /Alle verhalen zijn gratis, net als de rest van de Boekenplank\./);
  assert.doesNotMatch(on['nl/spellen/verhalen/index.html'], /Twee verhalen zijn gratis|data-release/);
  assert.match(off['nl/spellen/verhalen/index.html'], /Twee verhalen zijn gratis; in de volledige versie lees je ze allemaal\./);
  assert.match(on['nl/spellen/index.html'], /Alles op de Boekenplank is gratis\./);
  assert.doesNotMatch(off['nl/spellen/index.html'], /Alles op de Boekenplank is gratis/);
  assert.match(on['llms.txt'], /Everything on the Bookshelf \(the stories, Animal facts and That’s How\) is free\./);
  assert.doesNotMatch(off['llms.txt'], /Everything on the Bookshelf/);
  // the language pages stay as they are: a kill may change only the pages `npm run stamp` writes into nl/spellen,
  // en/games, the teachers' pages and llms*.txt (promote.yml), so the flag keeps out of them
  for (const f of ['nl/index.html', 'en/index.html', 'de/index.html', 'fr/index.html', 'es/index.html']) if (on[f]) assert.equal(on[f], off[f], f);
  // a game page off the Boekenplank says what it said
  assert.equal(on['nl/spellen/bubbels-schieten/index.html'] ?? null, off['nl/spellen/bubbels-schieten/index.html'] ?? null);
});
