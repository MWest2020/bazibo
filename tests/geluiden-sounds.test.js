// Boerderijgeluiden's player (web/games/geluiden/sounds.js) with a fake audio context and a fake fetch: only the app's
// own files are fetched, a call starts at once when its file is decoded, `started` runs only when it really starts,
// `failed` when the file does not come (the game then shows the shadow), and a call asked again, stopped or too late
// never sounds after the fact.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const started = [];
let sources = 0;
let wakes = 0;
class FakeContext {
  constructor() {
    this.state = 'running';
    this.currentTime = 0;
    this.sampleRate = 44100;
    this.destination = {};
  }
  param() {
    return { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} };
  }
  createGain() {
    return { gain: this.param(), connect: (x) => x };
  }
  createDynamicsCompressor() {
    const p = () => this.param();
    return { threshold: p(), knee: p(), ratio: p(), attack: p(), release: p(), connect: (x) => x };
  }
  createBuffer(ch, len) {
    return { len };
  }
  createBufferSource() {
    sources++;
    const src = {
      connect() {},
      start: () => (src.buffer?.len === 1 ? wakes++ : started.push(src.buffer)),
      stop() {},
    };
    return src;
  }
  resume() {
    return Promise.resolve();
  }
  decodeAudioData(bytes, ok) {
    const buf = { from: bytes.url };
    ok(buf);
    return Promise.resolve(buf);
  }
}
globalThis.AudioContext = FakeContext;
const asked = [];
let mode = 'hold'; // 'hold': the files never come; 'fail': they are refused; 'ok': they come
const held = [];
globalThis.fetch = (url) => {
  asked.push(url);
  if (mode === 'fail') return Promise.resolve({ ok: false, status: 404 });
  const res = { ok: true, arrayBuffer: () => Promise.resolve({ url }) };
  if (mode === 'ok') return Promise.resolve(res);
  return new Promise((resolve) => held.push(() => resolve(res)));
};
const tick = () => new Promise((r) => setTimeout(r, 0));

const S = await import('../web/games/geluiden/sounds.js');

test('the player: own files only, started only when it starts, failed when the file does not come, never late', async () => {
  // a refused file: asked for (true), then `failed`, never `started`
  mode = 'fail';
  S.unlock();
  assert.equal(wakes, 1, 'one silent frame inside the first tap (older iOS)');
  await tick();
  const hooks = { s: 0, f: 0 };
  assert.equal(S.play('koe', { started: () => hooks.s++, failed: () => hooks.f++ }), true);
  await tick();
  await tick();
  assert.deepEqual(hooks, { s: 0, f: 1 });
  assert.equal(started.length, 0);
  // still loading, then another call asked: the first never sounds; the second starts once its file comes
  mode = 'hold';
  const a = { s: 0, f: 0 };
  const b = { s: 0, f: 0 };
  S.play('kip', { started: () => a.s++, failed: () => a.f++ });
  S.play('eend', { started: () => b.s++, failed: () => b.f++ });
  for (const go of held.splice(0)) go();
  await tick();
  await tick();
  assert.deepEqual(a, { s: 0, f: 0 }, 'the call asked first stays quiet');
  assert.deepEqual(b, { s: 1, f: 0 });
  assert.deepEqual(started.map((x) => x.from), ['games/geluiden/sounds/eend.mp3']);
  // stopped while loading: it never sounds
  const c = { s: 0, f: 0 };
  S.play('paard', { started: () => c.s++, failed: () => c.f++ });
  S.stop();
  for (const go of held.splice(0)) go();
  await tick();
  await tick();
  assert.deepEqual(c, { s: 0, f: 0 });
  // decoded: `started` at once, inside play
  mode = 'ok';
  S.unlock();
  await tick();
  await tick();
  const d = { s: 0, f: 0 };
  assert.equal(S.play('koe', { started: () => d.s++, failed: () => d.f++ }), true);
  assert.deepEqual(d, { s: 1, f: 0 });
  assert.equal(wakes, 1, 'the silent frame only once');
  // only the app's own eight files, by a relative path
  const files = new Set(asked);
  for (const u of files) assert.match(u, /^games\/geluiden\/sounds\/(koe|schaap|varken|kip|eend|paard|hond|kat)\.mp3$/);
  assert.equal(files.size, 8);
  assert.ok(sources > 0);
});
