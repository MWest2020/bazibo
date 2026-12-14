import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { siteFiles } from '../tools/gen-site.mjs';
import { RELEASE } from '../web/js/release.js';
import { allStrings } from '../web/js/i18n.js';

// #368 (Mark's "ja", 14 Dec 2026): the website says plainer "€1 voor alles, geen losse pakketten, verzamelt niets",
// behind the release flag 'site-een-euro'.

test("the flag: test only; the pages for players stay as they are, the acceptance copy has the texts", () => {
  assert.equal(RELEASE['site-een-euro'], 'test');
  const plain = siteFiles();
  const acc = siteFiles({ accept: true });
  for (const f of ['nl/spellen/index.html', 'en/games/index.html']) {
    assert.doesNotMatch(plain[f], /losse pakketten|separate packs/, `${f} for players`);
    assert.match(acc[f], f.startsWith('nl') ? /<strong>€1 voor alles\.<\/strong>.*Geen losse pakketten, geen abonnement\. Bazibo verzamelt niets over je kind\./ : /<strong>€1 for everything\.<\/strong>.*No separate packs, no subscription\./, f);
  }
  const game = Object.keys(acc).find((f) => /^nl\/spellen\/[a-z-]+\/index\.html$/.test(f));
  assert.match(acc[game], /€1 voor alles: één keer betalen/);
  assert.doesNotMatch(plain[game], /€1 voor alles/);
  // only the texts differ, nothing else of the site
  assert.deepEqual(Object.keys(acc).sort(), Object.keys(plain).sort());
});

test('the acceptance copy is written by stage-accept.sh only, never into web/', () => {
  const stage = readFileSync(new URL('../tools/stage-accept.sh', import.meta.url), 'utf8');
  assert.match(stage, /node tools\/gen-site\.mjs --accept "\$out"/);
  const prod = readFileSync(new URL('../tools/stage-prod.sh', import.meta.url), 'utf8');
  assert.doesNotMatch(prod, /--accept/);
  const gen = readFileSync(new URL('../tools/gen-site.mjs', import.meta.url), 'utf8');
  assert.match(gen, /resolve\(out\) === resolve\(WEB\)/, 'refuses web/ itself');
});

test('the home line: website only, only with the flag; words in every language, no price word in the apps', () => {
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /if \(isOn\('site-een-euro'\) && !inApp\(window\)\) \{/);
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /home-one-euro/);
  for (const lang of ['nl', 'en', 'de']) assert.ok(allStrings()[lang]['home.oneEuro'], lang);
  assert.doesNotMatch(allStrings().de['home.oneEuro'], /\bSie\b|\bIhr\b/);
});
