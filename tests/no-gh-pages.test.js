// The game is never hosted on GitHub Pages (Mark, 6 Dec 2026: "we moeten ervoor zorgen het ook niet
// via GitHub Pages te laten gaan ... niet dat we terms en conditions schenden"; GitHub's terms do not
// allow Pages as free hosting for a site that sells something). Production goes to the branch
// `production` (Plesk, bazibo.nl) and to Cloudflare Pages (bazibo-prod) through promote.yml; the old
// address mwest2020.github.io/bazibo/ serves only the redirect in tools/gh-pages-redirect/
// (pages-redirect.yml). docs/how-to/web-release.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { checkDir } from '../tools/check-no-test-build.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const STUB = 'tools/gh-pages-redirect';
const STUB_FILES = ['404.html', 'go.js', 'index.html', 'sw.js'];
const WORKFLOWS = readdirSync(join(ROOT, '.github/workflows')).filter((f) => /\.ya?ml$/.test(f));

/** Every `uses:` of an action in a workflow with the `path:` given to it (if any). */
function uses(text) {
  const out = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const m = line.match(/^(\s*)(-\s+)?uses:\s*([^\s#]+)/);
    if (!m) return;
    // the step's keys stand at this indent (`- uses:` or `uses:` under `- name:`/`- if:`)
    const keys = m[1].length + (m[2] ? m[2].length : 0);
    let path = null;
    for (let j = i + 1; j < lines.length; j++) {
      const ind = lines[j].match(/^(\s*)/)[1].length;
      if (lines[j].trim() && (ind < keys || (ind === keys && /^\s*-/.test(lines[j])))) break; // the next step
      const p = lines[j].match(/^\s*path:\s*(\S+)/);
      if (p) path = p[1];
    }
    out.push({ action: m[3].split('@')[0], path });
  });
  return out;
}

test('the step reader finds an upload\'s path however the step is written', () => {
  const steps = [
    '      - uses: actions/upload-pages-artifact@v3\n        with:\n          path: web\n',
    '      - name: up\n        if: always()\n        uses: actions/upload-pages-artifact@v3\n        with:\n          path: web\n',
    '      - id: x\n        uses: actions/upload-pages-artifact@v3\n        with: { path: web }\n',
  ];
  assert.deepEqual(uses(steps[0]), [{ action: 'actions/upload-pages-artifact', path: 'web' }]);
  assert.deepEqual(uses(steps[1]), [{ action: 'actions/upload-pages-artifact', path: 'web' }]);
  // a flow mapping is not read: it counts as "no path", which the check below refuses too
  assert.deepEqual(uses(steps[2] + '      - uses: actions/checkout@v4\n        with:\n          path: other\n'), [
    { action: 'actions/upload-pages-artifact', path: null },
    { action: 'actions/checkout', path: 'other' },
  ]);
});

test('no workflow uploads anything but the redirect to GitHub Pages', () => {
  for (const f of WORKFLOWS) {
    const text = read(`.github/workflows/${f}`);
    for (const u of uses(text)) {
      if (u.action === 'actions/upload-pages-artifact') assert.equal(u.path, STUB, `${f} uploads ${u.path} to GitHub Pages`);
      assert.ok(!/gh-pages|github-pages-deploy/i.test(u.action), `${f} uses ${u.action}`);
    }
    // never pushed to a gh-pages branch either (the classic Pages source)
    assert.ok(!/(refs\/heads\/|:)gh-pages\b/.test(text), `${f} pushes to gh-pages`);
    if (/actions\/deploy-pages/.test(text)) {
      assert.equal(f, 'pages-redirect.yml', `${f} deploys to GitHub Pages`);
      assert.ok(uses(text).some((u) => u.action === 'actions/upload-pages-artifact'), `${f} deploys something it did not upload`);
    }
  }
});

test('promote deploys production to the branch production and Cloudflare Pages, never GitHub Pages', () => {
  const text = read('.github/workflows/promote.yml');
  const actions = uses(text).map((u) => u.action);
  assert.ok(!actions.includes('actions/upload-pages-artifact') && !actions.includes('actions/deploy-pages') && !actions.includes('actions/configure-pages'));
  assert.ok(!/pages:\s*write/.test(text), 'promote asks for the Pages permission');
  assert.match(text, /refs\/heads\/production/);
  assert.match(text, /tools\/stage-prod\.sh "\$RUNNER_TEMP\/site" promoted\/web/);
  assert.match(text, /node tools\/check-no-test-build\.mjs "\$RUNNER_TEMP\/site"/);
  assert.match(text, /wrangler@[\d.]+ pages deploy "\$RUNNER_TEMP\/site" --project-name bazibo-prod\s*\\\s*\n\s*--branch production/);
  // ci.yml deploys only the acceptance copy to Cloudflare, never to the production project
  assert.ok(!/--project-name bazibo-prod/.test(read('.github/workflows/ci.yml')));
});

test('the redirect folder holds only the redirect, not the game', () => {
  const files = readdirSync(join(ROOT, STUB)).sort();
  assert.deepEqual(files, STUB_FILES);
  const size = files.reduce((n, f) => n + statSync(join(ROOT, STUB, f)).size, 0);
  assert.ok(size < 12000, `the redirect is ${size} bytes`);
  for (const f of ['index.html', '404.html']) {
    const html = read(`${STUB}/${f}`);
    assert.match(html, /<meta name="robots" content="noindex">/);
    assert.match(html, /<link rel="canonical" href="https:\/\/bazibo\.nl\/">/);
    assert.match(html, /<script src="\/bazibo\/go\.js"><\/script>/); // absolute: 404.html answers any depth
    assert.match(html, /<noscript><meta http-equiv="refresh" content="0; url=https:\/\/bazibo\.nl\/"><\/noscript>/);
    assert.ok(!/stripe|buy\.|pay|€/i.test(html), `${f} sells something`);
  }
  assert.equal(read(`${STUB}/index.html`), read(`${STUB}/404.html`));
});

function loadGo() {
  const module = { exports: {} };
  vm.runInNewContext(read(`${STUB}/go.js`), { module });
  return module.exports;
}

const CODE = `BZB1.${'A'.repeat(22)}.${'b'.repeat(86)}`;
const save = (code) => JSON.stringify({ version: 9, games: {}, webUnlock: { code, activated: true } });

test('every old address goes to the same page on bazibo.nl', () => {
  const { target } = loadGo();
  const go = (pathname, search = '', hash = '', saved = null) => target({ pathname, search, hash }, saved);
  assert.equal(go('/bazibo/'), 'https://bazibo.nl/');
  assert.equal(go('/bazibo'), 'https://bazibo.nl/');
  assert.equal(go('/bazibo/index.html'), 'https://bazibo.nl/index.html');
  assert.equal(go('/bazibo/nl/privacy/'), 'https://bazibo.nl/nl/privacy/');
  assert.equal(go('/bazibo/en/roadmap/index.html'), 'https://bazibo.nl/en/roadmap/index.html');
  assert.equal(go('/bazibo/', '?lang=en'), 'https://bazibo.nl/?lang=en');
  assert.equal(go('/bazibo/', '', `#unlock=${CODE}`), `https://bazibo.nl/#unlock=${CODE}`);
  assert.equal(go('/bazibo/', `?unlock=${CODE}`), `https://bazibo.nl/?unlock=${CODE}`);
  // never anywhere but bazibo.nl
  assert.equal(go('/bazibo//evil.example/x'), 'https://bazibo.nl//evil.example/x');
  assert.equal(go('/other/'), 'https://bazibo.nl/');
  assert.equal(go('/bazibox/'), 'https://bazibo.nl/');
  for (const p of ['/bazibo/', '/bazibo//evil.example', '/bazibo/@evil.example', '/bazibo/%2F%2Fevil']) {
    assert.equal(new URL(go(p)).host, 'bazibo.nl', p);
  }
});

test('a web code bought on the old copy goes along, as the mail link does', () => {
  const { target } = loadGo();
  const loc = (search = '', hash = '') => ({ pathname: '/bazibo/', search, hash });
  assert.equal(target(loc(), save(CODE)), `https://bazibo.nl/#unlock=${CODE}`);
  assert.equal(target(loc('?lang=en'), save(CODE)), `https://bazibo.nl/?lang=en#unlock=${CODE}`);
  assert.equal(target(loc('', '#x=1'), save(CODE)), `https://bazibo.nl/#x=1&unlock=${CODE}`);
  assert.equal(target({ pathname: '/bazibo/index.html', search: '', hash: '' }, save(CODE)), `https://bazibo.nl/index.html#unlock=${CODE}`);
  // only to the home screen, which takes it out of the address; never to a parents' page
  for (const [pathname, hash] of [['/bazibo/nl/privacy/', ''], ['/bazibo/nl/vragen/', '#klachten'], ['/bazibo/en/terms/index.html', '']]) {
    assert.equal(target({ pathname, search: '', hash }, save(CODE)), `https://bazibo.nl${pathname.slice(7)}${hash}`);
  }
  // a code in the link wins; nothing kept, a broken save or anything not shaped like a code: nothing
  const other = `BZB1.${'C'.repeat(22)}.${'d'.repeat(86)}`;
  assert.equal(target(loc('', `#unlock=${other}`), save(CODE)), `https://bazibo.nl/#unlock=${other}`);
  for (const s of [null, '', '{', 'null', save(undefined), save('BZB1.x.y'), save(`${CODE}#evil`), save(`${CODE}&a=b`), JSON.stringify({ webUnlock: 5 })]) {
    assert.equal(target(loc(), s), 'https://bazibo.nl/', String(s));
  }
});

test('the old service worker is replaced by one that clears Bazibo and steps aside', () => {
  const sw = read(`${STUB}/sw.js`);
  assert.ok(!/addEventListener\(\s*['"]fetch/.test(sw), 'no fetch handler: everything from the network');
  assert.match(sw, /skipWaiting\(\)/);
  assert.match(sw, /k\.startsWith\('bubbels'\)/); // only Bazibo's caches; the origin is shared
  assert.match(sw, /registration\.unregister\(\)/);
  // the reloads are started inside waitUntil, so the worker is not stopped before them
  const activate = sw.slice(sw.indexOf("addEventListener('activate'"));
  assert.match(activate, /event\.waitUntil\([\s\S]*clients\.matchAll[\s\S]*c\.navigate\(reloadUrl\(c\.url\)\)[\s\S]*\);\n  \}\);/);
  const ctx = { URL };
  vm.runInNewContext(`${sw}\nthis.reloadUrl = reloadUrl;`, ctx);
  const B = 'https://mwest2020.github.io/bazibo/';
  assert.equal(ctx.reloadUrl(B), B);
  assert.equal(ctx.reloadUrl(`${B}nl/vragen/#klachten`), `${B}nl/vragen/`); // a fragment alone would not reload
  assert.equal(ctx.reloadUrl(`${B}?lang=en#unlock=${CODE}`), `${B}?lang=en&unlock=${CODE}`);
  assert.equal(ctx.reloadUrl(`${B}#x=1&unlock=${CODE}`), `${B}?unlock=${CODE}`);
  // the game's worker is at the same place and its caches have that name
  assert.match(read('web/sw.js'), /^const VERSION = 'bubbels-/m);
  assert.match(read('web/js/main.js'), /register\(\s*['"](\.\/)?sw\.js['"]/);
});

test('production on Cloudflare: the app unchanged, noindex only on the pages.dev mirror', () => {
  const out = mkdtempSync(join(tmpdir(), 'bazibo-prod-'));
  try {
    const site = join(out, 'site');
    execFileSync('sh', [join(ROOT, 'tools/stage-prod.sh'), site]);
    assert.deepEqual(checkDir(site), []);
    const added = ['_headers', '_redirects'];
    const list = (dir, pre = '') => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? list(join(dir, f), `${pre}${f}/`) : [`${pre}${f}`]));
    const web = list(join(ROOT, 'web')).sort();
    assert.deepEqual(list(site).filter((f) => !added.includes(f)).sort(), web);
    for (const f of web) assert.ok(readFileSync(join(site, f)).equals(readFileSync(join(ROOT, 'web', f))), f);
    const headers = readFileSync(join(site, '_headers'), 'utf8');
    const rules = headers.split('\n').filter((l) => l && !/^\s/.test(l));
    assert.deepEqual(rules, ['/*', 'https://bazibo-prod.pages.dev/*', 'https://:version.bazibo-prod.pages.dev/*']);
    assert.match(headers, /X-Robots-Tag: noindex/);
    // the security headers bazibo.nl's Plesk sends, on every address (a move of bazibo.nl keeps them)
    const all = `${headers.split('\n\n')[0]}\n`;
    assert.doesNotMatch(all, /X-Robots-Tag/, 'no noindex for bazibo.nl itself');
    for (const h of ['Strict-Transport-Security: max-age=31536000', 'X-Content-Type-Options: nosniff', 'X-Frame-Options: DENY', 'Referrer-Policy: strict-origin-when-cross-origin', 'Permissions-Policy: accelerometer=(), camera=(self), geolocation=(), gyroscope=(), magnetometer=(), microphone=(self), payment=(), usb=()']) assert.ok(all.includes(`  ${h}\n`), h);
    const meta = /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(read('web/index.html'))[1];
    assert.ok(all.includes(`  Content-Security-Policy: ${meta}; frame-ancestors 'none'\n`), 'the CSP header is the meta CSP plus frame-ancestors');
    assert.match(readFileSync(join(site, '_redirects'), 'utf8'), /^\/nl\/privacy\/index\.html \/nl\/privacy\/ 200$/m);
    assert.equal(readFileSync(join(site, 'robots.txt'), 'utf8'), read('web/robots.txt'));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('nothing for players points at the GitHub Pages address any more', () => {
  const dirs = ['web', 'store', 'fastlane', 'android/app/src/main', 'ios/App/App'].filter((d) => existsSync(join(ROOT, d)));
  const files = (dir) => readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (['public', 'node_modules', 'vendor', 'build'].includes(f)) return [];
    return statSync(p).isDirectory() ? files(p) : [p];
  });
  for (const d of dirs) {
    for (const f of files(join(ROOT, d))) {
      if (!/\.(html|js|json|md|txt|xml|yml|rb|plist|strings|kt|java|swift)$/.test(f)) continue;
      assert.ok(!/github\.io/i.test(readFileSync(f, 'utf8')), `${f} names github.io`);
    }
  }
  for (const f of ['README.md', 'AGENTS.md', 'docs/how-to/web-release.md', 'docs/explanation/about.md', 'docs/release.md']) {
    assert.ok(!/also at https:\/\/mwest2020\.github\.io|https:\/\/bazibo\.nl\/ and https:\/\/mwest2020\.github\.io/.test(read(f)), `${f} offers GitHub Pages as a place to play`);
  }
});
