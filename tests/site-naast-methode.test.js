import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteFiles } from '../tools/gen-site.mjs';
import { RELEASE } from '../web/js/release.js';

// #418: the teachers' page says Bazibo fits next to a school's maths method, behind 'site-naast-methode'.

test("test only: not on the page for players, on the acceptance copy in both languages", () => {
  assert.equal(RELEASE['site-naast-methode'], 'test');
  const plain = siteFiles();
  const acc = siteFiles({ accept: true });
  assert.doesNotMatch(plain['nl/leerkrachten/index.html'], /Naast je rekenmethode/);
  assert.doesNotMatch(plain['en/teachers/index.html'], /Next to your maths method/);
  assert.match(acc['nl/leerkrachten/index.html'], /<h2 id="naast-je-methode">Naast je rekenmethode<\/h2>/);
  assert.match(acc['en/teachers/index.html'], /<h2 id="next-to-your-method">Next to your maths method<\/h2>/);
});

test('it names no method or publisher and claims nothing better', () => {
  const acc = siteFiles({ accept: true });
  for (const f of ['nl/leerkrachten/index.html', 'en/teachers/index.html']) {
    const p = acc[f];
    assert.doesNotMatch(p, /pluspunt|rekenplein|malmberg|wereld in getallen|getal en ruimte|snappet|bingel|gynzy/i, f);
    const para = p.slice(p.indexOf('<h2 id="n'), p.indexOf('</p>', p.indexOf('<h2 id="n')));
    assert.doesNotMatch(para, /beter|better|beste|best\b|in plaats van|instead of/i, f);
  }
});
