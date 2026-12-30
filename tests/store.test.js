import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listing, check, LOCALES, EN_US_LIVE } from '../tools/store-to-fastlane.mjs';
import { IOS_STORE_PURCHASE } from '../web/js/billing-native.js';

// The texts fastlane pushes to Google Play and the App Store must fit the stores' limits.
for (const lang of Object.keys(LOCALES)) {
  test(`store: the ${lang} listing has every field and fits the limits`, () => {
    const f = listing(lang);
    assert.deepEqual(check(f, lang), []);
    assert.ok(f.full.length > 200);
    // the App Store text while the iOS purchase is off: no word about a full version or buying,
    // and the note above it in the listing file is not part of it
    // (only while the switch is off; with it on, the section goes and iOS gets the normal text)
    if (!IOS_STORE_PURCHASE && LOCALES[lang].apple) {
      assert.ok(f.ios.length > 200);
      assert.doesNotMatch(f.ios, /volledige versie|full version|betal|paying|kopen|buying|IOS_STORE_PURCHASE/i);
      assert.ok(f.ios.startsWith(lang === 'nl' ? 'Kinderspelletjes' : 'Kids games'), f.ios.slice(0, 60));
    }
    // without the section the check still passes and iOS falls back to the normal description
    assert.deepEqual(check({ ...f, ios: '' }, lang), []);
  });
}

test('store: iPhone and iPad screenshots both survive in the App Store folder', async () => {
  const { main } = await import('../tools/store-to-fastlane.mjs');
  const { mkdtempSync, readdirSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const out = mkdtempSync(join(tmpdir(), 'bubbels-meta-'));
  try {
    const log = console.log;
    console.log = () => {};
    try {
      assert.equal(main(out), true);
    } finally {
      console.log = log;
    }
    // five languages in both stores (Mark's mail of 17 Dec 2026), English as en-GB and en-US (24 Dec 2026)
    const locs = Object.values(LOCALES).map((l) => l.apple);
    assert.deepEqual(readdirSync(join(out, 'ios')).sort(), [...locs].sort());
    for (const loc of locs) {
      const files = readdirSync(join(out, 'ios-screenshots', loc));
      // 8 per device: the home screen, Planeten, Gevoelens, Kaartpuzzel, Dieren voeren, a Verhaalreis picture book,
      // Woordzoeker and Aankleden (Google Play takes at most 8 per device; the App Store up to 10)
      assert.equal(files.filter((f) => f.startsWith('iphone-')).length, 8);
      assert.equal(files.filter((f) => f.startsWith('ipad-')).length, 8);
      for (const set of ['phoneScreenshots', 'sevenInchScreenshots', 'tenInchScreenshots']) {
        assert.equal(readdirSync(join(out, 'android', loc, 'images', set)).length, 8, `${loc} ${set}`);
      }
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('store: every screenshot has its folder\'s pixel size and no alpha channel', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const root = join(import.meta.dirname, '..', 'store', 'screenshots');
  for (const lang of new Set(Object.values(LOCALES).map((l, k) => l.shots ?? Object.keys(LOCALES)[k]))) {
    for (const dir of readdirSync(join(root, lang))) {
      const [w, h] = dir.match(/(\d+)x(\d+)$/).slice(1).map(Number);
      for (const file of readdirSync(join(root, lang, dir))) {
        const png = readFileSync(join(root, lang, dir, file));
        // IHDR: width and height at bytes 16 and 20, the colour type at 25 (2 = RGB, the App Store refuses alpha)
        assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20), png[25]], [w, h, 2], `${lang}/${dir}/${file}`);
      }
    }
  }
});

test('store: every release note has Dutch and English, each within Google Play\'s 500 characters', async () => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const md = readFileSync(join(import.meta.dirname, '..', 'store', 'release-notes.md'), 'utf8');
  const versions = md.split(/^## /m).slice(1);
  assert.ok(versions.length >= 2);
  for (const v of versions) {
    const name = v.split('\n')[0];
    for (const lang of ['nl-NL', 'en-US']) {
      // the note: every "> " line after the language, up to the next blank line
      const m = v.match(new RegExp(`^${lang}:\\n\\n((?:> .*(?:\\n|$))+)`, 'm'));
      assert.ok(m, `${name}: no ${lang} note`);
      const note = m[1].split('\n').filter(Boolean).map((l) => l.slice(2)).join(' ');
      assert.ok([...note].length <= 500, `${name} ${lang}: ${[...note].length} characters`);
    }
  }
});

// Mark's mail of 17 Dec 2026: the store texts in five languages, Dogudoku's 48 puzzles (not 60), and never a word about
// buying anywhere but in the app (Google Play's payments policy, App Store guideline 3.1.1).
test('store: five languages (English as en-GB and en-US), Dogudoku has 48 puzzles, nothing about buying elsewhere, the familiar form', () => {
  // English as en-GB and en-US only once the app speaks American English ('en-us' true); before that en is en-US
  if (EN_US_LIVE) {
    assert.deepEqual(Object.keys(LOCALES), ['nl', 'en', 'en-us', 'de', 'fr', 'es']);
    assert.deepEqual([LOCALES.en.play, LOCALES.en.apple, LOCALES['en-us'].play, LOCALES['en-us'].apple], ['en-GB', 'en-GB', 'en-US', 'en-US']);
  } else {
    assert.deepEqual(Object.keys(LOCALES), ['nl', 'en', 'de', 'fr', 'es']);
    assert.deepEqual([LOCALES.en.play, LOCALES.en.apple], ['en-US', 'en-US']);
  }
  // the American listing is checked either way, so it is ready when the flag goes on
  const us = listing('en-us');
  assert.deepEqual(check(us, 'en-us'), []);
  assert.doesNotMatch(Object.values(us).join('\n'), /\bcode\b|website|webshop|stripe|€|\$|colour|maths|rubbish|adverts/i, 'en-us: a price, a code or British English');
  for (const lang of Object.keys(LOCALES)) {
    const f = listing(lang);
    const all = Object.values(f).join('\n');
    assert.match(f.full, /Dogudoku[^\n]*\b48\b/, `${lang}: Dogudoku's 48 puzzles`);
    assert.doesNotMatch(all, /Dogudoku[^\n]*\b60\b/, `${lang}: Dogudoku still says 60`);
    assert.doesNotMatch(all, /\bcode\b|website|webshop|stripe|site web|sitio web|página web|webseite|€|\$/i, `${lang}: a word about buying elsewhere or a price`);
  }
  const fr = Object.values(listing('fr')).join('\n');
  const es = Object.values(listing('es')).join('\n');
  assert.doesNotMatch(fr, /\b(?:vous|votre|vos)\b/i, 'French: tu, never vous');
  assert.doesNotMatch(fr.replace(/https?:\/\/\S+/g, ''), /[^\u00a0][:;?!](?:\s|$)/m, 'French: a non-breaking space before : ; ? !');
  assert.doesNotMatch(fr, /'/, "French: the curly apostrophe");
  assert.doesNotMatch(es, /\b(?:usted|ustedes|vosotros|vuestro)\b/i, 'Spanish: tú');
  for (const m of es.matchAll(/[^.!?:\n]*\?/g)) assert.match(m[0], /¿/, `Spanish: ${m[0]} without ¿`);
  for (const lang of ['fr', 'es']) {
    // the word games wait for their French and Spanish words: never promised
    const f = listing(lang).full;
    assert.doesNotMatch(f, lang === 'fr' ? /Mots cachés|Mots fléchés|\bLettres\b/ : /Sopa de letras|Crucigrama|\bLetras\b/, `${lang}: a word game`);
  }
});
