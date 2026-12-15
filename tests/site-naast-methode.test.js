import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteFiles } from '../tools/gen-site.mjs';
import { RELEASE } from '../web/js/release.js';

// #418: the teachers' page says Bazibo fits next to a school's maths method, behind 'site-naast-methode'. The tests
// pass explicit flags, so they stay green after a kill.

const F = 'site-naast-methode';
const as = (v) => ({ ...RELEASE, [F]: v });
const NL = 'nl/leerkrachten/index.html';
const EN = 'en/teachers/index.html';

test("live (true since Mark's \"alles mag live\", 15 Dec 2026, or false after a kill); as 'test' not for players, on the acceptance copy in both languages, off when killed", () => {
  assert.ok(RELEASE[F] === true || RELEASE[F] === false);
  const plain = siteFiles({ flags: as('test') });
  const acc = siteFiles({ accept: true, flags: as('test') });
  const killed = siteFiles({ accept: true, flags: as(false) });
  assert.doesNotMatch(plain[NL], /Naast je rekenmethode/);
  assert.doesNotMatch(plain[EN], /Next to your maths method/);
  assert.doesNotMatch(killed[NL], /Naast je rekenmethode/);
  assert.match(acc[NL], /<h2 id="naast-je-methode">Naast je rekenmethode<\/h2>/);
  assert.match(acc[EN], /<h2 id="next-to-your-method">Next to your maths method<\/h2>/);
  assert.match(siteFiles({ flags: as(true) })[NL], /Naast je rekenmethode/, 'true: for players too');
});

test('it names no method or publisher and claims nothing better', () => {
  const acc = siteFiles({ accept: true, flags: as('test') });
  for (const [f, id] of [[NL, 'naast-je-methode'], [EN, 'next-to-your-method']]) {
    const p = acc[f];
    assert.doesNotMatch(p, /pluspunt|rekenplein|malmberg|wereld in getallen|getal en ruimte|snappet|bingel|gynzy/i, f);
    const start = p.indexOf(`<h2 id="${id}">`);
    assert.ok(start >= 0, f);
    const para = p.slice(start, p.indexOf('</p>', start));
    assert.doesNotMatch(para, /beter|better|beste|best\b|in plaats van|instead of/i, f);
  }
});
