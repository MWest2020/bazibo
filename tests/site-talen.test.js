import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteFiles } from '../tools/gen-site.mjs';
import { RELEASE } from '../web/js/release.js';

// The website names the app's languages by their release flags ('taal-de', 'taal-fr', 'taal-es'; tools/gen-site.mjs
// siteLangs): a killed language leaves every page again. Explicit flags, so the tests stay green after a kill.

const NL = 'nl/leerkrachten/index.html';
const EN = 'en/teachers/index.html';
// the word games' own words off unless named (`words`: 'woorden-de', 'woorden-de-2', 'woorden-fr')
const as = (on, words = []) => ({
  ...RELEASE, 'taal-de': on.includes('de'), 'taal-fr': on.includes('fr'), 'taal-es': on.includes('es'),
  'woorden-de': words.includes('woorden-de'), 'woorden-de-2': words.includes('woorden-de-2'), 'woorden-fr': words.includes('woorden-fr'),
});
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

test('the word games in German (woorden-de, woorden-de-2): German leaves the waiting list, the word game pages name it', () => {
  const f = siteFiles({ flags: as(['de', 'fr', 'es'], ['woorden-de', 'woorden-de-2']) });
  assert.match(f[NL], /<strong>Vijf talen\.<\/strong> Nederlands, Engels, Duits, Frans en Spaans \(in het Frans en Spaans nog zonder de woordspellen\)\./);
  assert.match(f[EN], /<strong>Five languages\.<\/strong> Dutch, English, German, French and Spanish \(in French and Spanish still without the word games\)\./);
  assert.match(f['llms.txt'], /- Languages: Dutch, English, German, French and Spanish \(the word games are not in French or Spanish yet\)\./);
  for (const g of ['woordzoeker', 'letters', 'zweedse-puzzel']) assert.deepEqual(inLanguage(f[`nl/spellen/${g}/index.html`]), ['nl', 'en', 'de'], g);
  // Woordzoeker alone (woorden-de): German still waits for Letters and Zweedse puzzel
  const one = siteFiles({ flags: as(['de'], ['woorden-de']) });
  assert.match(one[NL], /\(in het Duits nog zonder de woordspellen\)\./);
  assert.deepEqual(inLanguage(one['nl/spellen/woordzoeker/index.html']), ['nl', 'en', 'de']);
  for (const g of ['letters', 'zweedse-puzzel']) assert.deepEqual(inLanguage(one[`nl/spellen/${g}/index.html`]), ['nl', 'en'], g);
  // German killed (taal-de false): no German anywhere, whatever the word flags say
  const noDe = siteFiles({ flags: as(['fr', 'es'], ['woorden-de', 'woorden-de-2']) });
  for (const g of ['woordzoeker', 'letters', 'zweedse-puzzel']) assert.deepEqual(inLanguage(noDe[`nl/spellen/${g}/index.html`]), ['nl', 'en'], g);
  assert.doesNotMatch(noDe['llms.txt'], /German/);
  // the live flags as they are: German is played in every word game (a kill would put it back on the list)
  const live = siteFiles({ flags: { ...RELEASE } });
  if (RELEASE['woorden-de'] === true && RELEASE['woorden-de-2'] === true && RELEASE['taal-de'] === true) {
    assert.doesNotMatch(live['llms.txt'], /not in German/);
  }
});
