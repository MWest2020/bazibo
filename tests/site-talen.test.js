import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteFiles } from '../tools/gen-site.mjs';
import { RELEASE } from '../web/js/release.js';

// The website names the app's languages by their release flags ('taal-de', 'taal-fr', 'taal-es', 'taal-cs', 'taal-sv', 'taal-tr'; tools/gen-site.mjs
// siteLangs): a killed language leaves every page again. Explicit flags, so the tests stay green after a kill.

const NL = 'nl/leerkrachten/index.html';
const EN = 'en/teachers/index.html';
// the word games' own words off unless named (`words`: 'woorden-de', 'woorden-de-2', 'woorden-fr')
const as = (on, words = []) => ({
  ...RELEASE, 'taal-de': on.includes('de'), 'taal-fr': on.includes('fr'), 'taal-es': on.includes('es'),
  'taal-cs': on.includes('cs'), 'taal-sv': on.includes('sv'), 'taal-tr': on.includes('tr'),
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

// Czech, Swedish and Turkish (docs/reference/i18n-cs-sv-tr.md): true in release.js since 24 Dec 2026 (before: false, only
// the separate preview's copy, tools/stage-accept.sh --preview: 'test' with --accept, had their language pages).
test('Czech, Swedish and Turkish: no page while false; eight languages when on; the preview copy has /cs/ /sv/ /tr/', () => {
  const three = { 'taal-cs': true, 'taal-sv': true, 'taal-tr': true };
  const off = siteFiles({ flags: as(['de', 'fr', 'es']) });
  for (const d of ['cs', 'sv', 'tr']) assert.equal(off[`${d}/index.html`], undefined, d);
  assert.doesNotMatch(off['llms.txt'], /Czech|Swedish|Turkish/);
  const f = siteFiles({ flags: { ...as(['de', 'fr', 'es']), ...three } });
  assert.match(f[NL], /<strong>Acht talen\.<\/strong> Nederlands, Engels, Duits, Frans, Spaans, Tsjechisch, Zweeds en Turks \(in het Duits, Frans, Spaans, Tsjechisch, Zweeds en Turks nog zonder de woordspellen\)\./);
  assert.match(f[EN], /<strong>Eight languages\.<\/strong> Dutch, English, German, French, Spanish, Czech, Swedish and Turkish /);
  assert.deepEqual(inLanguage(f['nl/spellen/kralenketting/index.html']), ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']);
  assert.deepEqual(inLanguage(f['nl/spellen/woordzoeker/index.html']), ['nl', 'en']);
  const want = { cs: /<html lang="cs">/, sv: /<html lang="sv">/, tr: /<html lang="tr">/ };
  for (const [d, re] of Object.entries(want)) {
    assert.match(f[`${d}/index.html`], re, d);
    assert.match(f[`${d}/index.html`], new RegExp(`href="\\?lang=${d}"|href="\\.\\./\\?lang=${d}"`), d);
  }
  assert.match(f['cs/index.html'], /<strong>Jazyky: 8\.<\/strong> Nizozemština, angličtina, němčina, francouzština, španělština, čeština, švédština a turečtina/);
  assert.match(f['tr/index.html'], /<strong>Sekiz dil\.<\/strong> Felemenkçe, İngilizce, Almanca, Fransızca, İspanyolca, Çekçe, İsveççe ve Türkçe/);
  // the preview's copy: 'test' counts there (and only there), with its red mark
  const preview = siteFiles({ accept: true, flags: { ...RELEASE, 'taal-cs': 'test', 'taal-sv': 'test', 'taal-tr': 'test' } });
  for (const d of ['cs', 'sv', 'tr']) assert.ok(preview[`${d}/index.html`], d);
  const plain = siteFiles({ flags: { ...RELEASE, 'taal-cs': 'test' } });
  assert.equal(plain['cs/index.html'], undefined);
});

// Ukrainian (docs/reference/i18n-uk.md): false in release.js (Mark, chat of 2 Jan 2027), so on no page for players or on
// accept; the separate preview's copy (tools/stage-accept.sh --preview: 'test' with --accept) has its language page.
test('Ukrainian: no page while false; nine languages when on; the preview copy has /uk/', () => {
  const off = siteFiles({ flags: RELEASE });
  assert.equal(RELEASE['taal-uk'], false);
  assert.equal(off['uk/index.html'], undefined);
  assert.doesNotMatch(off['llms.txt'], /Ukrainian|Українська/);
  assert.doesNotMatch(off[NL], /Oekraïens/);
  const f = siteFiles({ flags: { ...RELEASE, 'taal-uk': true } });
  assert.match(f[NL], /<strong>Negen talen\.<\/strong> Nederlands, Engels, Duits, Frans, Spaans, Tsjechisch, Zweeds, Turks en Oekraïens \(in het Frans, Spaans, Tsjechisch, Zweeds, Turks en Oekraïens nog zonder de woordspellen\)\./);
  assert.match(f[EN], /<strong>Nine languages\.<\/strong> Dutch, English, German, French, Spanish, Czech, Swedish, Turkish and Ukrainian /);
  assert.deepEqual(inLanguage(f['nl/spellen/kralenketting/index.html']), ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr', 'uk']);
  const uk = f['uk/index.html'];
  assert.match(uk, /<html lang="uk">/);
  assert.match(uk, /href="\?lang=uk"|href="\.\.\/\?lang=uk"/);
  assert.match(uk, /<strong>Мови: 9\.<\/strong> Нідерландська, англійська, німецька, французька, іспанська, чеська, шведська, турецька і українська/);
  assert.match(uk, /<strong>1\u00a0€ за все\.<\/strong>/);
  assert.match(uk, /og:locale" content="uk_UA"/);
  assert.doesNotMatch(uk, /[ыэёъ]/u);
  assert.match(f['cs/index.html'], /<strong>Jazyky: 9\.<\/strong>/);
  // the preview's copy: 'test' counts there (and only there)
  const preview = siteFiles({ accept: true, flags: { ...RELEASE, 'taal-uk': 'test' } });
  assert.ok(preview['uk/index.html']);
  assert.equal(siteFiles({ flags: { ...RELEASE, 'taal-uk': 'test' } })['uk/index.html'], undefined);
});
