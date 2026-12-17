import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLAY_URL, APP_STORE_URL, inApp, showStoreLinks, hideSales } from '../web/js/store-links.js';

const WEB = fileURLToPath(new URL('../web/', import.meta.url));
const read = (p) => readFileSync(join(WEB, p), 'utf8');
const htmlFiles = (dir = '') =>
  readdirSync(join(WEB, dir)).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(join(WEB, p)).isDirectory()) return htmlFiles(p);
    return p.endsWith('.html') ? [p] : [];
  });

test('the app is recognised: the Capacitor bridge or the app\'s own address', () => {
  assert.equal(inApp({ Capacitor: { isNativePlatform: () => true }, location: { protocol: 'https:', hostname: 'bazibo.nl' } }), true);
  assert.equal(inApp({ location: { protocol: 'https:', hostname: 'localhost' } }), true); // Android
  assert.equal(inApp({ location: { protocol: 'capacitor:', hostname: 'localhost' } }), true); // iOS
  assert.equal(inApp({ location: { protocol: 'https:', hostname: 'bazibo.nl' } }), false);
  assert.equal(inApp({ location: { protocol: 'https:', hostname: 'mwest2020.github.io' } }), false);
  assert.equal(inApp({ location: { protocol: 'http:', hostname: '127.0.0.1' } }), false); // local dev
  assert.equal(inApp({ Capacitor: { isNativePlatform: () => false }, location: { protocol: 'https:', hostname: 'bazibo.nl' } }), false);
});

test('the store links are shown on the website and stay hidden in the app', () => {
  const els = [{ hidden: true }, { hidden: true }];
  const doc = { querySelectorAll: (sel) => (sel === '[data-store-links], [data-web-only]' ? els : []) };
  assert.equal(showStoreLinks(doc, { location: { protocol: 'https:', hostname: 'localhost' } }), false);
  assert.ok(els.every((e) => e.hidden));
  assert.equal(showStoreLinks(doc, { location: { protocol: 'https:', hostname: 'bazibo.nl' } }), true);
  assert.ok(els.every((e) => !e.hidden));
});

test('the App Store address: Bazibo\'s app page without a country and without tracking parameters', () => {
  assert.equal(APP_STORE_URL, 'https://apps.apple.com/app/id6842174422');
  assert.doesNotMatch(APP_STORE_URL, /[?#]/);
  assert.doesNotMatch(PLAY_URL, /[&#]|utm_|referrer/);
});

test('the home screen, the parents\' pages and the language pages link to Google Play and the App Store', () => {
  const pages = {
    'index.html': ['Download in Google Play', 'Download in de App Store'],
    'nl/plannen/index.html': ['Download in Google Play', 'Download in de App Store'],
    'en/roadmap/index.html': ['Get it on Google Play', 'Download on the App Store'],
    'nl/index.html': ['Download in Google Play', 'Download in de App Store'],
    'en/index.html': ['Get it on Google Play', 'Download on the App Store'],
    'de/index.html': ['Jetzt bei Google Play', 'Laden im App Store'],
  };
  for (const [page, texts] of Object.entries(pages)) {
    const html = read(page);
    for (const text of texts) assert.ok(html.includes(text), `${page}: "${text}" is missing`);
    assert.ok(html.includes(`href="${PLAY_URL}"`), `${page}: no link to the Play store page`);
    assert.ok(html.includes(`href="${APP_STORE_URL}"`), `${page}: no link to the App Store page`);
    assert.doesNotMatch(html, /binnenkort|coming soon/i, `${page}: still "coming soon"`);
    assert.match(html, /store-links\.js|main\.js/, `${page}: nothing shows the store links`);
  }
  for (const page of ['nl/plannen/index.html', 'en/roadmap/index.html']) {
    assert.match(read(page), /script-src 'self'/, `${page}: the CSP blocks store-links.js`);
    assert.match(read(page), /<script type="module" src="\.\.\/\.\.\/js\/store-links\.js"><\/script>/);
  }  for (const page of ['nl/index.html', 'en/index.html', 'de/index.html']) {
    assert.match(read(page), /<script type="module" src="\.\.\/js\/store-links\.js"><\/script>/, `${page}: nothing shows the store links`);
  }
  // the apps in the stores do not speak French or Spanish yet (STORE_LANGS in tools/gen-site.mjs): no store link there
  for (const page of ['fr/index.html', 'es/index.html']) {
    assert.doesNotMatch(read(page), /play\.google\.com|apps\.apple\.com|store-links\.js/, page);
  }
});

test('every store link ships hidden inside a data-store-links block, opens a new tab, noopener', () => {
  // the same files go into the Android and iOS apps: hidden until store-links.js says "website"
  let count = 0;
  for (const page of htmlFiles()) {
    const html = read(page);
    for (const m of html.matchAll(/<a\b[^>]*(?:play\.google\.com|apps\.apple\.com)[^>]*>/g)) {
      count++;
      assert.match(m[0], /target="_blank"/, `${page}: ${m[0]}`);
      assert.match(m[0], /rel="noopener"/, `${page}: ${m[0]}`);
      const before = html.slice(0, m.index);
      const open = before.lastIndexOf('data-store-links');
      assert.ok(open >= 0, `${page}: a store link outside a data-store-links block`);
      const tagStart = before.lastIndexOf('<', open);
      const tag = html.slice(tagStart, html.indexOf('>', open) + 1);
      assert.match(tag, /\shidden[\s>]/, `${page}: the store block does not ship hidden: ${tag}`);
      const tagName = tag.match(/^<(\w+)/)[1];
      assert.ok(!before.slice(tagStart).includes(`</${tagName}>`), `${page}: a store link outside its block`);
    }
    // an App Store address only in such a link (no bare one in text the app could show)
    const apple = (html.match(/apps\.apple\.com/g) || []).length;
    const appleLinks = (html.match(/<a\b[^>]*href="https:\/\/apps\.apple\.com[^>]*>/g) || []).length;
    assert.equal(apple, appleLinks, `${page}: an App Store address outside a store link`);
  }
  assert.ok(count >= 6);
});

test('the parents\' pages hide what they say about buying only in an app that sells nothing', () => {
  const doc = () => { const els = [{ hidden: false }, { hidden: false }]; return { els, querySelectorAll: (sel) => (sel === '[data-sales]' ? els : []) }; };
  const ios = { Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios' }, location: { protocol: 'capacitor:', hostname: 'localhost' } };
  const android = { Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' }, location: { protocol: 'https:', hostname: 'localhost' } };
  const web = { location: { protocol: 'https:', hostname: 'bazibo.nl' } };
  // switched off (IOS_STORE_PURCHASE = false) the iOS app hides them
  let d = doc();
  assert.equal(hideSales(d, ios, false), 2);
  assert.ok(d.els.every((e) => e.hidden));
  d = doc();
  assert.equal(hideSales(d, ios, true), 0, 'the iOS app with its purchase on keeps them');
  assert.equal(hideSales(d, ios), 0, 'the purchase is on (3 Dec 2026), so by default iOS keeps them');
  assert.equal(hideSales(d, android, false), 0, 'the iOS switch never touches Android');
  assert.equal(hideSales(d, web, false), 0);
  assert.equal(hideSales(d, { location: { protocol: 'https:', hostname: 'localhost' } }, false), 0, 'Android without its bridge keeps them');
  assert.ok(d.els.every((e) => !e.hidden));
  assert.equal(hideSales(doc(), { location: { protocol: 'capacitor:', hostname: 'localhost' } }, false), 2, 'iOS without its bridge hides them (switched off)');
});
