import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteFiles } from '../tools/gen-site.mjs';
import { RELEASE } from '../web/js/release.js';

// The website names the app's languages by their release flags ('taal-de', 'taal-fr', 'taal-es'; tools/gen-site.mjs
// siteLangs): a killed language leaves every page again. Explicit flags, so the tests stay green after a kill.

const NL = 'nl/leerkrachten/index.html';
const EN = 'en/teachers/index.html';
const as = (on) => ({ ...RELEASE, 'taal-de': on.includes('de'), 'taal-fr': on.includes('fr'), 'taal-es': on.includes('es') });
const inLanguage = (html) => JSON.parse(html.match(/"inLanguage":\s*(\[[^\]]*\])/)[1]);

test('all five on: the teachers\' pages, llms.txt and a game page name them; the word games only Dutch and English', () => {
  const f = siteFiles({ flags: as(['de', 'fr', 'es']) });
  assert.match(f[NL], /<strong>Vijf talen\.<\/strong> Nederlands, Engels, Duits, Frans en Spaans \(in het Duits, Frans en Spaans nog zonder de woordspellen\)\./);
  assert.match(f[EN], /<strong>Five languages\.<\/strong> Dutch, English, German, French and Spanish \(in German, French and Spanish still without the word games\)\./);
  assert.match(f['llms.txt'], /- Languages: Dutch, English, German, French and Spanish \(the word games are not in German, French or Spanish yet\)\./);
  assert.match(f['llms.txt'], /In Dutch, English, German, French and Spanish\./);
  assert.deepEqual(inLanguage(f['nl/spellen/kralenketting/index.html'] ?? f['nl/spellen/tafels/index.html']), ['nl', 'en', 'de', 'fr', 'es']);
  assert.deepEqual(inLanguage(f['nl/spellen/woordzoeker/index.html']), ['nl', 'en']);
});

test("a killed language is gone; 'test' is not for players", () => {
  const killed = siteFiles({ flags: as(['de', 'es']) });
  assert.match(killed[NL], /<strong>Vier talen\.<\/strong> Nederlands, Engels, Duits en Spaans /);
  assert.doesNotMatch(killed['llms.txt'], /French/);
  const none = siteFiles({ flags: as([]) });
  assert.match(none[NL], /<strong>Twee talen\.<\/strong> Nederlands en Engels\.<\/li>/);
  assert.match(none['llms.txt'], /- Languages: Dutch and English\.\n/);
  const test_ = siteFiles({ flags: { ...as(['de']), 'taal-fr': 'test' } });
  assert.doesNotMatch(test_[EN], /French/);
});
