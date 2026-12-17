// Settings › Voor ouders: "Volg Bazibo op Instagram" (Mark, 9 Dec 2026: "misschien in de settings
// pagina doorverwijzen naar onze instagram? eventueel achter ouder lock?"; flag 'ouders-instagram').
// A plain way out for parents: the exact address, only through the parental gate, the same way out as
// the maker's line (main.js openOutside), and nothing of Instagram in the app: no embed, no script,
// no picture, no tracking parameters, no CSP change. The smoke part `ouders_instagram` taps it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INSTAGRAM_URL } from '../web/js/store-links.js';
import { RELEASE, released, resolveFlags, TEST } from '../web/js/release.js';
import { allStrings } from '../web/js/i18n.js';

const STRINGS = allStrings();

const WEB = fileURLToPath(new URL('../web/', import.meta.url));
const read = (p) => readFileSync(join(WEB, p), 'utf8');
const files = (dir = '') =>
  readdirSync(join(WEB, dir)).flatMap((f) => {
    const p = join(dir, f);
    return statSync(join(WEB, p)).isDirectory() ? files(p) : [p];
  });
const HTML = read('index.html');
const MAIN = read('js/main.js');

test('the address is exactly the account, https, without tracking parameters or a fragment', () => {
  assert.equal(INSTAGRAM_URL, 'https://www.instagram.com/bazibo_app/');
  const u = new URL(INSTAGRAM_URL);
  assert.equal(u.protocol, 'https:');
  assert.equal(u.hostname, 'www.instagram.com');
  assert.equal(u.search, '');
  assert.equal(u.hash, '');
  assert.ok(!/utm_|igsh|fbclid|ref=/i.test(INSTAGRAM_URL));
});

// 'test' from 9 Dec 2026 until the bio's GoFundMe link was gone; live on Mark's "go live" (digest answer of 17 Dec
// 2026): true, or false after a kill (promote.yml), never back to 'test'
test("behind the flag ouders-instagram: live (true), or false after a kill; never 'test' again", () => {
  assert.ok([true, false].includes(RELEASE['ouders-instagram']));
  assert.notEqual(RELEASE['ouders-instagram'], TEST);
  if (RELEASE['ouders-instagram'] === true) {
    assert.equal(released('ouders-instagram'), true, 'on where players are');
    assert.equal(resolveFlags(RELEASE, false)['ouders-instagram'], true, 'on for players and in the apps');
  }
  // main.js shows the block by the flag, and the block ships hidden (with scripts off, or the flag off, nothing)
  assert.match(MAIN, /\$\('#setting-parents'\)\.hidden = !isOn\('ouders-instagram'\);/);
  assert.match(HTML, /<div id="setting-parents" class="setting" hidden>/);
});

test('a button in Settings, never a bare link: the address is in no page, only in the code', () => {
  const block = HTML.slice(HTML.indexOf('<div id="setting-parents"'), HTML.indexOf('</div>', HTML.indexOf('<div id="setting-parents"')));
  assert.ok(HTML.indexOf('id="setting-parents"') > HTML.indexOf('id="screen-settings"'), 'in Settings');
  assert.ok(HTML.indexOf('id="setting-parents"') < HTML.indexOf('id="screen-about"'), 'in Settings');
  assert.match(block, /<button id="btn-instagram" class="btn secondary wide" type="button" data-i18n="settings.insta">/);
  assert.ok(!/<a\b|<img\b|<svg\b|<iframe\b|<script\b/.test(block), 'no link, picture, logo, frame or script');
  for (const f of files().filter((p) => p.endsWith('.html'))) assert.ok(!/instagram\.com/i.test(read(f)), `${f} names instagram.com`);
});

test('the tap asks the parental gate first, then leaves the way the maker\'s line does', () => {
  const at = MAIN.indexOf("$('#btn-instagram').addEventListener('click'");
  assert.ok(at > 0);
  const body = MAIN.slice(at, MAIN.indexOf('\n});', at));
  assert.match(body, /askParent\(\(\) => \{\s*hideOverlay\(\);\s*openOutside\(INSTAGRAM_URL\);\s*\}\);/);
  assert.equal(body.match(/openOutside|window\.open|location\.href/g).length, 1, 'the only way out is inside the gate');
  // openOutside: a top-level navigation in the app (Capacitor hands it to the system), a new tab without an opener on the website
  const fn = MAIN.slice(MAIN.indexOf('function openOutside(url)'), MAIN.indexOf('\n}', MAIN.indexOf('function openOutside(url)')));
  assert.match(fn, /if \(inApp\(window\)\) \{\s*location\.href = url;/);
  assert.match(fn, /window\.open\(url, '_blank'\);\s*if \(w\) w\.opener = null;/);
  assert.match(HTML, /<meta name="referrer" content="no-referrer">/, 'no referrer goes along');
});

test('nothing of Instagram is loaded or measured: one address in one module, the CSP as it was', () => {
  const hits = files().filter((p) => /\.(js|html|css|json|webmanifest)$/.test(p) && /instagram\.com/i.test(read(p)));
  assert.deepEqual(hits, ['js/store-links.js']);
  assert.equal(read('js/store-links.js').match(/instagram\.com/gi).length, 1);
  const csp = HTML.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(!/instagram|facebook|fbcdn|cdninstagram/i.test(csp));
  assert.match(csp, /img-src 'self' data:;.*script-src 'self';.*connect-src 'self' https:\/\/api\.westerweel\.work\/bazibo\/activate https:\/\/api\.westerweel\.work\/bazibo\/devices\/forget https:\/\/api\.westerweel\.work\/bazibo\/store-claim;/);
  assert.ok(!/fbevents|connect\.facebook|instagram\.com\/embed/i.test(MAIN));
});

test('no GoFundMe anywhere in what ships', () => {
  for (const f of files().filter((p) => /\.(js|html|css|json|txt|webmanifest)$/.test(p))) assert.ok(!/gofund/i.test(read(f)), `${f} mentions GoFundMe`);
});

test('the words in Dutch, English and German, the brand from brand.js', () => {
  const want = {
    nl: ['Voor ouders', 'Nieuwe spelletjes en updates, voor ouders.', 'Volg {brand} op Instagram'],
    en: ['For parents', 'New games and updates, for parents.', 'Follow {brand} on Instagram'],
    de: ['Für Eltern', 'Neue Spiele und Updates, für Eltern.', 'Folge {brand} auf Instagram'],
  };
  for (const [lang, [head, text, button]] of Object.entries(want)) {
    assert.equal(STRINGS[lang]['settings.parents'], head, lang);
    assert.equal(STRINGS[lang]['settings.instaText'], text, lang);
    assert.equal(STRINGS[lang]['settings.insta'], button, lang);
  }
  assert.ok(!/\bSie\b|\bIhr\b/.test(STRINGS.de['settings.insta'] + STRINGS.de['settings.instaText']), 'German says du');
});
