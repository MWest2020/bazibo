import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assets, currentVersion, expectedVersion, webFiles, currentHashes, expectedHashes } from '../tools/sw-version.mjs';

test('the service worker caches every file the game ships', () => {
  const listed = new Set(assets());
  for (const f of webFiles()) assert.ok(listed.has(f), `web/${f} is missing from ASSETS in web/sw.js`);
  assert.ok(listed.has('./'));
});

test('the cache name and the per-file hashes match the content (run `npm run stamp` after changing web/)', () => {
  assert.equal(currentVersion(), expectedVersion());
  assert.deepEqual(currentHashes(), expectedHashes(), 'HASHES in web/sw.js: one per ASSETS entry, in its order, of its bytes');
});

// A new version must reach a returning visitor at once (27 Nov 2026: a browser that had visited
// bazibo.nl before kept the old cached build, without the code entry, until a second reload).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const WEB = new URL('../web/', import.meta.url);
const bytesOf = (url) => readFileSync(new URL(url === './' ? 'index.html' : url, WEB));

/**
 * The worker in a sandbox, with fake caches (name -> Map of url -> { body, status }) and a fake
 * network: `serve(url, mode, n)` answers a request ({ status, body }, or throws for no network);
 * by default every file's own bytes. It records every request and how many were open at once.
 */
function loadWorker({ cacheNames = [], caches: stored = {}, serve, setTimeout: timer = setTimeout } = {}) {
  const listeners = {};
  const deleted = [];
  const pages = [];
  const store = new Map(Object.entries(stored).map(([name, files]) => [name, new Map(Object.entries(files))]));
  for (const n of cacheNames) if (!store.has(n)) store.set(n, new Map());
  const net = { requests: [], open: 0, most: 0, sleeps: [] };
  const self = {
    location: { origin: 'https://bazibo.test' },
    addEventListener: (type, fn) => (listeners[type] = fn),
    skipWaiting: async () => {},
    clients: { claim: async () => {}, matchAll: async () => pages },
  };
  const toResponse = (e) => new Response(e.body, { status: e.status || 200 });
  const caches = {
    open: async (name) => {
      if (!store.has(name)) store.set(name, new Map());
      const m = store.get(name);
      return {
        match: async (url) => (m.has(url) ? toResponse(m.get(url)) : undefined),
        put: async (url, res) => void m.set(typeof url === 'string' ? url : url.url, { body: new Uint8Array(await res.arrayBuffer()), status: res.status }),
      };
    },
    keys: async () => [...store.keys()],
    delete: async (name) => (deleted.push(name), store.delete(name)),
    match: async () => undefined,
  };
  class Request {
    constructor(url, init = {}) {
      this.url = url;
      this.cache = init.cache;
    }
  }
  const answer = serve || ((url) => ({ status: 200, body: bytesOf(url) }));
  const fetch = async (req) => {
    net.requests.push({ url: req.url, mode: req.cache });
    net.open += 1;
    net.most = Math.max(net.most, net.open);
    try {
      await new Promise((r) => setTimeout(r, 1)); // a real round trip, so requests overlap
      const n = net.requests.filter((r) => r.url === req.url).length;
      const a = answer(req.url, req.cache, n);
      return new Response(a.body, { status: a.status });
    } finally {
      net.open -= 1;
    }
  };
  const sleep = (fn, ms) => (net.sleeps.push(ms), timer === setTimeout ? setTimeout(fn, ms) : timer(fn, ms));
  const ctx = { self, caches, Request, Response, fetch, crypto: globalThis.crypto, MessageChannel, setTimeout: sleep, clearTimeout, Promise, URL, URLSearchParams, Date };
  vm.runInNewContext(readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8'), ctx);
  const fire = async (type) => {
    let wait = Promise.resolve();
    listeners[type]({ waitUntil: (p) => (wait = p) });
    await wait;
  };
  const cached = (name) => store.get(name);
  return { fire, deleted, pages, ctx, net, cached };
}

function page(url, { answers, visible = true }) {
  const p = { url, navigated: [], messages: [], visibilityState: visible ? 'visible' : 'hidden' };
  p.navigate = async (u) => p.navigated.push(u);
  p.postMessage = (data, [port]) => {
    p.messages.push(data);
    if (answers) port.postMessage('later');
  };
  return p;
}

const FAST = (fn) => setImmediate(fn); // the worker's pauses, recorded but not waited for
const ALL = assets();
const OUR = currentVersion();
const same = (entry, url) => Buffer.from(entry.body).equals(bytesOf(url));

// Mark, 6 Dec 2026: bazibo.nl's host (Plesk behind Cloudflare, static files not cached at the edge)
// answered his address with 403 after an update fetched every file at once, past every cache.
test('a first install: every file once, never more than 6 requests at a time, every byte checked', async () => {
  const w = loadWorker({ setTimeout: FAST });
  await w.fire('install');
  assert.equal(w.net.requests.length, ALL.length, 'one request per file');
  assert.ok(w.net.most <= 6, `${w.net.most} requests at once`);
  assert.equal(w.net.most, 6, 'and the 6 are used');
  assert.ok(w.net.requests.every((r) => r.mode === 'default'), 'the HTTP cache may answer first (its bytes are checked)');
  for (const url of ALL) assert.ok(same(w.cached(OUR).get(url), url), url);
  assert.deepEqual(w.net.sleeps, [], 'no pause without a failure');
});

test('a stale copy from the HTTP cache is fetched again past it, so the new cache never holds an old file', async () => {
  const stale = new Set(['js/main.js', 'index.html', 'games/winkel/winkel.js']);
  const w = loadWorker({ setTimeout: FAST, serve: (url, mode) => ({ status: 200, body: stale.has(url) && mode === 'default' ? Buffer.from('old version') : bytesOf(url) }) });
  await w.fire('install');
  for (const url of stale) assert.deepEqual(w.net.requests.filter((r) => r.url === url).map((r) => r.mode), ['default', 'reload'], url);
  for (const url of ALL) assert.ok(same(w.cached(OUR).get(url), url), `${url} is this version's`);
  assert.ok(w.net.most <= 6);
});

test('an update fetches only the files that changed: the rest is copied from the old cache, byte for byte', async () => {
  const old = Object.fromEntries(ALL.map((url) => [url, { body: bytesOf(url), status: 200 }]));
  const changed = ['js/main.js', 'css/style.css', 'games/tekenen/tekenen.js'];
  for (const url of changed) old[url] = { body: Buffer.from(`/* the previous ${url} */`), status: 200 };
  const w = loadWorker({ setTimeout: FAST, caches: { 'bubbels-old': old } });
  await w.fire('install');
  assert.deepEqual(w.net.requests.map((r) => r.url).sort(), [...changed].sort(), 'only what changed');
  for (const url of ALL) assert.ok(same(w.cached(OUR).get(url), url), url);
  assert.ok(same(w.cached('bubbels-old').get('js/main.js'), 'js/main.js') === false, 'the old cache is left as it was (activate deletes it)');
});

test('an install that stopped half way goes on where it was: what this version already has is not fetched again', async () => {
  const half = Object.fromEntries(ALL.slice(0, 200).map((url) => [url, { body: bytesOf(url), status: 200 }]));
  half[ALL[5]] = { body: Buffer.from('broken'), status: 200 }; // a wrong copy is never kept
  const w = loadWorker({ setTimeout: FAST, caches: { [OUR]: half } });
  await w.fire('install');
  assert.deepEqual(w.net.requests.map((r) => r.url).sort(), [ALL[5], ...ALL.slice(200)].sort());
  for (const url of ALL) assert.ok(same(w.cached(OUR).get(url), url), url);
});

test('a server that says no (403) gets pauses, longer each time, and the install stops after a few tries: no flood', async () => {
  const w = loadWorker({ setTimeout: FAST, serve: () => ({ status: 403, body: 'banned' }) });
  await assert.rejects(w.fire('install'), /failed 4 times \(403\)/);
  await new Promise((r) => setTimeout(r, 50)); // nothing else starts afterwards
  assert.ok(w.net.requests.length <= 6 * 4, `${w.net.requests.length} requests to a server that refuses (of ${ALL.length} files)`);
  assert.ok(w.net.most <= 6);
  assert.deepEqual([...new Set(w.net.sleeps)].sort((a, b) => a - b), [1500, 3000, 6000], 'pauses of 1.5, 3 and 6 s');
});

test('a short refusal (the first requests get 429 or no network) pauses and then fills the cache', async () => {
  let n = 0;
  const w = loadWorker({
    setTimeout: FAST,
    serve: (url) => {
      n += 1;
      if (n <= 4) return { status: 429, body: 'slow down' };
      if (n <= 6) throw new TypeError('Failed to fetch');
      return { status: 200, body: bytesOf(url) };
    },
  });
  await w.fire('install');
  for (const url of ALL) assert.ok(same(w.cached(OUR).get(url), url), url);
  assert.ok(w.net.sleeps.length >= 1 && Math.max(...w.net.sleeps) >= 1500, 'every request waits out the pause');
  assert.ok(w.net.requests.filter((r, i) => i >= 6).every((r) => r.mode === 'reload' || w.net.requests.filter((q) => q.url === r.url).length === 1));
  assert.ok(w.net.most <= 6);
});

test('a page the server sends changed every time (a CDN that rewrites it) is kept as it comes, after one more try', async () => {
  const w = loadWorker({ setTimeout: FAST, serve: (url) => ({ status: 200, body: url === 'nl/privacy/index.html' ? Buffer.from('rewritten by the CDN') : bytesOf(url) }) });
  await w.fire('install');
  assert.deepEqual(w.net.requests.filter((r) => r.url === 'nl/privacy/index.html').map((r) => r.mode), ['default', 'reload', 'reload']);
  assert.equal(Buffer.from(w.cached(OUR).get('nl/privacy/index.html').body).toString(), 'rewritten by the CDN');
  assert.ok(w.net.sleeps.length >= 1 && w.net.sleeps.every((ms) => ms <= 1500), 'one short pause before the one more try');
});

test('sw.js has no cache: \'reload\' for every file at once any more (the stampede of 6 Dec 2026)', () => {
  const sw = readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');
  assert.doesNotMatch(sw, /addAll\(/);
  assert.match(sw, /const BATCH = 6;/);
});

test('a first install reloads nothing; an update tells every page, and reloads the pages too old to answer', async () => {
  const first = loadWorker();
  const fresh = page('https://bazibo.test/', { answers: false });
  first.pages.push(fresh);
  await first.fire('activate');
  assert.deepEqual(fresh.messages, []);
  assert.deepEqual(fresh.navigated, []);

  const w = loadWorker({ cacheNames: ['bubbels-old'] });
  const current = page('https://bazibo.test/?x', { answers: true });
  const old = page('https://bazibo.test/#unlock=BZB1.x', { answers: false });
  const asleep = page('https://bazibo.test/', { answers: false, visible: false });
  const safari = page('https://bazibo.test/', { answers: false });
  safari.navigate = undefined; // no WindowClient.navigate: nothing breaks
  w.pages.push(current, old, asleep, safari);
  await w.fire('activate');
  assert.deepEqual(w.deleted, ['bubbels-old']);
  assert.deepEqual(old.messages, [], 'the pages are told after activation, not inside it');
  await new Promise((r) => setTimeout(r, 3300));
  assert.equal(current.messages[0]?.type, 'bazibo-updated');
  assert.deepEqual(current.navigated, [], 'a page that answers reloads itself, at a calm moment');
  assert.deepEqual(old.navigated, ['https://bazibo.test/?unlock=BZB1.x'], 'an old page is reloaded, its #unlock= as ?unlock=');
  assert.deepEqual(asleep.navigated, [], 'a hidden page is left alone');
});

test('the reload address never keeps a #fragment (that would not reload)', () => {
  const { ctx } = loadWorker();
  assert.equal(ctx.reloadUrl('https://bazibo.nl/'), 'https://bazibo.nl/');
  assert.equal(ctx.reloadUrl('https://bazibo.nl/#unlock=BZB1.a.b'), 'https://bazibo.nl/?unlock=BZB1.a.b');
  assert.equal(ctx.reloadUrl('https://x.github.io/bazibo/index.html?test#unlock=BZB1.c'), 'https://x.github.io/bazibo/index.html?test&unlock=BZB1.c');
  assert.equal(ctx.reloadUrl('https://bazibo.nl/#other'), 'https://bazibo.nl/');
});

test('main.js reloads after an update only at a calm moment, never while a code is checked', () => {
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /e\.data\?\.type !== 'bazibo-updated'/);
  assert.match(main, /e\.ports\?\.\[0\]\?\.postMessage\('later'\)/);
  assert.match(main, /if \(!updateReady \|\| redeeming\) return;/);
  assert.match(main, /const calm = currentScreen\(\) === 'home' && \$\('#overlay'\)\.hidden;/);
  assert.doesNotMatch(main, /document\.hidden/, 'a hidden tab is no calm moment');
  // a code taken from the address holds the reload until it is being checked
  assert.match(main, /if \(holdForCode\) redeeming \+= 1;/);
  assert.match(main, /redeeming \+= 1; \/\/ gone from the address/);
  assert.match(main, /function hideOverlay\(\) \{\s*\$\('#overlay'\)\.hidden = true;\s*reloadIfUpdated\(\);/);
});
