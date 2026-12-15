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
  assert.deepEqual(currentHashes(), expectedHashes(), 'HASHES in web/sw.js: one per ASSETS entry, of its bytes');
  assert.deepEqual(Object.keys(currentHashes()), assets(), 'in the order of ASSETS');
});

// A new version must reach a returning visitor at once (27 Nov 2026: a browser that had visited
// bazibo.nl before kept the old cached build, without the code entry, until a second reload).
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const WEB = new URL('../web/', import.meta.url);
const bytesOf = (url) => readFileSync(new URL(url === './' ? 'index.html' : url, WEB));

/**
 * The worker in a sandbox, with fake caches (name -> Map of url -> { body, status }) and a fake
 * network: `serve(url, mode, n)` answers a request ({ status, body }, or throws for no network);
 * by default every file's own bytes. It records every request and how many were open at once.
 */
/** A virtual clock: timers run in order of when they are due, and Date.now() is that time. */
function virtualClock() {
  let now = 0;
  let seq = 0;
  let pumping = false;
  const due = [];
  const pump = () => {
    pumping = false;
    if (!due.length) return;
    due.sort((a, b) => a.at - b.at || a.seq - b.seq);
    const t = due.shift();
    now = Math.max(now, t.at);
    t.fn();
    kick();
  };
  const kick = () => {
    if (!pumping && due.length) {
      pumping = true;
      setImmediate(pump);
    }
  };
  return {
    now: () => now,
    setTimeout: (fn, ms = 0) => {
      due.push({ at: now + ms, seq: seq++, fn });
      kick();
    },
  };
}

function loadWorker({ cacheNames = [], caches: stored = {}, serve, clock = null } = {}) {
  const listeners = {};
  const deleted = [];
  const pages = [];
  const store = new Map(Object.entries(stored).map(([name, files]) => [name, new Map(Object.entries(files))]));
  for (const n of cacheNames) if (!store.has(n)) store.set(n, new Map());
  const net = { requests: [], open: 0, most: 0, sleeps: [], inPause: [], pauseEnd: 0, pauseFrom: 0, fails: {} };
  const timer = clock ? clock.setTimeout : setTimeout;
  const now = clock ? clock.now : Date.now;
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
  // a failed answer pauses the worker's requests (1.5 s, doubled per failure of that file): a request
  // that starts later than that failure but before the pause has ended is recorded in net.inPause (one
  // that starts at the very same moment had already passed its check: no time went by)
  const failedAt = (url) => {
    const n = (net.fails[url] = (net.fails[url] || 0) + 1);
    const end = now() + 1500 * 2 ** (n - 1);
    if (end > net.pauseEnd) [net.pauseEnd, net.pauseFrom] = [end, now()];
  };
  const fetch = async (req) => {
    net.requests.push({ url: req.url, mode: req.cache, at: now() });
    if (now() < net.pauseEnd && now() > net.pauseFrom) net.inPause.push({ url: req.url, at: now(), until: net.pauseEnd });
    net.open += 1;
    net.most = Math.max(net.most, net.open);
    let a;
    try {
      await new Promise((r) => timer(r, clock ? 20 : 1)); // a round trip, so requests overlap
      const n = net.requests.filter((r) => r.url === req.url).length;
      try {
        a = answer(req.url, req.cache, n);
      } catch (e) {
        failedAt(req.url);
        throw e;
      }
      if (a.status < 200 || a.status > 299) failedAt(req.url);
      return new Response(a.body, { status: a.status, headers: a.type ? { 'content-type': a.type } : {} });
    } finally {
      net.open -= 1;
    }
  };
  const sleep = (fn, ms) => (net.sleeps.push(ms), timer(fn, ms));
  const VDate = clock ? { now: clock.now } : Date;
  // SHA-256 that settles in a microtask: WebCrypto's digest runs on libuv's thread pool, so on a busy
  // machine the virtual clock's next timer (a pause) fired before a hash came back and the order of
  // requests changed from run to run (8 Dec 2026, CI: "10 failures in all" instead of 12; locally 25
  // of 60 runs on one shared CPU). Only work the sandbox awaits in microtasks keeps the clock exact.
  const subtle = { digest: async (alg, buf) => {
    assert.equal(alg, 'SHA-256');
    const h = createHash('sha256').update(new Uint8Array(buf)).digest();
    return h.buffer.slice(h.byteOffset, h.byteOffset + h.byteLength);
  } };
  const ctx = { self, caches, Request, Response, fetch, crypto: { subtle }, MessageChannel, setTimeout: sleep, clearTimeout, Promise, URL, URLSearchParams, Date: VDate };
  vm.runInNewContext(readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8'), ctx);
  const fire = async (type) => {
    let wait = Promise.resolve();
    listeners[type]({ waitUntil: (p) => (wait = p) });
    await wait;
  };
  const cached = (name) => store.get(name);
  return { fire, deleted, pages, ctx, net, cached, now };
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

const ALL = assets();
const OUR = currentVersion();
const same = (entry, url) => Buffer.from(entry.body).equals(bytesOf(url));

// Mark, 6 Dec 2026: bazibo.nl's host (Plesk behind Cloudflare, static files not cached at the edge)
// answered his address with 403 after an update fetched every file at once, past every cache.
test('a first install: every file once, never more than 6 requests at a time, every byte checked', async () => {
  const w = loadWorker({ clock: virtualClock() });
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
  const w = loadWorker({ clock: virtualClock(), serve: (url, mode) => ({ status: 200, body: stale.has(url) && mode === 'default' ? Buffer.from('old version') : bytesOf(url) }) });
  await w.fire('install');
  for (const url of stale) assert.deepEqual(w.net.requests.filter((r) => r.url === url).map((r) => r.mode), ['default', 'reload'], url);
  for (const url of ALL) assert.ok(same(w.cached(OUR).get(url), url), `${url} is this version's`);
  assert.ok(w.net.most <= 6);
});

test('an update fetches only the files that changed: the rest is copied from the old cache, byte for byte', async () => {
  const old = Object.fromEntries(ALL.map((url) => [url, { body: bytesOf(url), status: 200 }]));
  const changed = ['js/main.js', 'css/style.css', 'games/tekenen/tekenen.js'];
  for (const url of changed) old[url] = { body: Buffer.from(`/* the previous ${url} */`), status: 200 };
  const w = loadWorker({ clock: virtualClock(), caches: { 'bubbels-old': old } });
  await w.fire('install');
  assert.deepEqual(w.net.requests.map((r) => r.url).sort(), [...changed].sort(), 'only what changed');
  for (const url of ALL) assert.ok(same(w.cached(OUR).get(url), url), url);
  assert.ok(same(w.cached('bubbels-old').get('js/main.js'), 'js/main.js') === false, 'the old cache is left as it was (activate deletes it)');
});

test('an install that stopped half way goes on where it was: what this version already has is not fetched again', async () => {
  const half = Object.fromEntries(ALL.slice(0, 200).map((url) => [url, { body: bytesOf(url), status: 200 }]));
  half[ALL[5]] = { body: Buffer.from('broken'), status: 200 }; // a wrong copy is never kept
  const w = loadWorker({ clock: virtualClock(), caches: { [OUR]: half } });
  await w.fire('install');
  assert.deepEqual(w.net.requests.map((r) => r.url).sort(), [ALL[5], ...ALL.slice(200)].sort());
  for (const url of ALL) assert.ok(same(w.cached(OUR).get(url), url), url);
});

test('a server that says no (403) gets pauses, longer each time, and the install stops after a few tries: no flood', async () => {
  const w = loadWorker({ clock: virtualClock(), serve: () => ({ status: 403, body: 'banned' }) });
  await assert.rejects(w.fire('install'), /\(403\), 12 failures in all/);
  const n = w.net.requests.length;
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(w.net.requests.length, n, 'nothing starts after the stop');
  assert.ok(n <= 12 + 6, `${n} requests to a server that refuses (of ${ALL.length} files)`);
  assert.ok(w.net.most <= 6);
  assert.deepEqual(w.net.inPause, [], 'no request starts while a pause holds');
  assert.ok(w.now() >= 1500, `a pause before the second round (${w.now()} ms)`);
});

test('a ban that lets a few through still stops: 12 failures in all, never a request inside a pause', async () => {
  let k = 0;
  const w = loadWorker({ clock: virtualClock(), serve: (url) => ((k += 1) % 3 === 0 ? { status: 200, body: bytesOf(url) } : { status: 403, body: 'banned' }) });
  await assert.rejects(w.fire('install'), /12 failures in all/);
  assert.ok(w.net.requests.length <= 12 + 12 + 6, `${w.net.requests.length} requests`);
  assert.deepEqual(w.net.inPause, []);
});

test('a short refusal (the first requests get 429 or no network) pauses and then fills the cache', async () => {
  let n = 0;
  const w = loadWorker({
    clock: virtualClock(),
    serve: (url) => {
      n += 1;
      if (n <= 4) return { status: 429, body: 'slow down' };
      if (n <= 6) throw new TypeError('Failed to fetch');
      return { status: 200, body: bytesOf(url) };
    },
  });
  await w.fire('install');
  for (const url of ALL) assert.ok(same(w.cached(OUR).get(url), url), url);
  assert.deepEqual(w.net.inPause, [], 'every request waits out the pause');
  assert.ok(w.now() >= 1500, 'and the pause was real');
  assert.ok(w.net.most <= 6);
});

test('a page the server sends changed every time (a CDN that rewrites it) is kept as it comes, after one more try', async () => {
  const w = loadWorker({ clock: virtualClock(), serve: (url) => (url === 'nl/privacy/index.html' ? { status: 200, body: 'rewritten by the CDN', type: 'text/html' } : { status: 200, body: bytesOf(url) }) });
  await w.fire('install');
  assert.deepEqual(w.net.requests.filter((r) => r.url === 'nl/privacy/index.html').map((r) => r.mode), ['default', 'reload', 'reload']);
  assert.equal(Buffer.from(w.cached(OUR).get('nl/privacy/index.html').body).toString(), 'rewritten by the CDN');
  const [, first, second] = w.net.requests.filter((r) => r.url === 'nl/privacy/index.html');
  assert.ok(second.at - first.at >= 1500, 'one pause before the one more try');
});

test('a script with other bytes is never kept (an old deploy, a portal page): the install stops, the old version stays', async () => {
  const w = loadWorker({ clock: virtualClock(), serve: (url) => (url === 'js/main.js' ? { status: 200, body: '<html>log in to the wifi</html>', type: 'text/html' } : { status: 200, body: bytesOf(url) }) });
  await assert.rejects(w.fire('install'), /js\/main\.js failed 4 times \(other bytes\)/);
  assert.equal(w.cached(OUR).has('js/main.js'), false, 'no wrong main.js in the new cache');
  assert.equal(w.net.requests.filter((r) => r.url === 'js/main.js').length, 5, 'the HTTP cache once, then 4 tries past it');
});

test('a body that breaks off counts as a failure and is tried again', async () => {
  let broke = false;
  const w = loadWorker({
    clock: virtualClock(),
    serve: (url) => {
      if (url === 'css/style.css' && !broke) {
        broke = true;
        return { status: 200, body: new ReadableStream({ start: (c) => c.error(new TypeError('connection reset')) }) };
      }
      return { status: 200, body: bytesOf(url) };
    },
  });
  await w.fire('install');
  assert.ok(same(w.cached(OUR).get('css/style.css'), 'css/style.css'));
  assert.deepEqual(w.net.requests.filter((r) => r.url === 'css/style.css').map((r) => r.mode), ['default', 'reload']);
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
  assert.match(main, /const calm = currentScreen\(\) === 'home' && \$\('#overlay'\)\.hidden( && !favorites\?\.editing\(\))?( && !speeltijd\?\.sleeping\(\))?;/);
  assert.doesNotMatch(main, /document\.hidden/, 'a hidden tab is no calm moment');
  // a code taken from the address holds the reload until it is being checked
  assert.match(main, /if \(holdForCode\) redeeming \+= 1;/);
  assert.match(main, /redeeming \+= 1; \/\/ gone from the address/);
  assert.match(main, /function hideOverlay\(\) \{\s*\$\('#overlay'\)\.hidden = true;\s*reloadIfUpdated\(\);/);
});
