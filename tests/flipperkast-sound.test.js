import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as sfx from '../web/js/audio.js';

// Flipperkast's sounds (web/js/audio.js, docs/games/flipperkast.md): each table sounds like itself (the garden soft wood
// and a chime, the sea water and bubbles, space a soft synth), a flipper's own click is softer than the ball meeting it,
// and nothing plays with the sound off. Measured on a stand-in AudioContext that keeps what each sound asks for: every
// voice's kind, its first pitch and its loudest point.

function fakeAudio() {
  const voices = [];
  const ctx = {};
  const param = (rec) => ({
    value: 0,
    setValueAtTime(v) {
      if (rec) rec.f0 ??= v;
    },
    exponentialRampToValueAtTime(v) {
      if (rec && rec.gain) rec.peak = Math.max(rec.peak, v);
    },
    setTargetAtTime() {},
    linearRampToValueAtTime() {},
    cancelScheduledValues() {},
  });
  const node = (extra = {}) => ({ connect: (n) => n, ...extra });
  class Ctx {
    constructor() {
      ctx.now = this;
      this.currentTime = 1;
      this.sampleRate = 8000;
      this.state = 'running';
      this.destination = node();
    }
    resume() {
      return Promise.resolve();
    }
    createGain() {
      const rec = { gain: true, peak: 0 };
      const g = node({ gain: param(rec) });
      g.rec = rec;
      return g;
    }
    createWaveShaper() {
      return node({});
    }
    createBiquadFilter() {
      return node({ frequency: param(), Q: param(), type: '' });
    }
    createOscillator() {
      const v = { kind: 'osc', type: '', f0: undefined, peak: 0 };
      voices.push(v);
      const o = node({ frequency: param(v), start() {}, stop() {} });
      Object.defineProperty(o, 'type', { set: (x) => (v.type = x), get: () => v.type });
      // the gain it goes through holds its loudness
      o.connect = (g) => {
        v.gainRec = g.rec;
        return g;
      };
      return o;
    }
    createBuffer(ch, len, rate) {
      const d = new Float32Array(len);
      return { duration: len / rate, getChannelData: () => d };
    }
    createBufferSource() {
      const v = { kind: 'noise', type: 'noise', f0: 0, peak: 0 };
      voices.push(v);
      return node({
        buffer: null,
        start() {},
        stop() {},
        connect: (f) => ({ connect: (g) => ((v.gainRec = g.rec), g) }),
      });
    }
  }
  return { Ctx, voices, ctx };
}

let fake = null;
function setup() {
  if (fake) return fake;
  fake = fakeAudio();
  globalThis.window ??= globalThis;
  if (typeof globalThis.navigator === 'undefined') globalThis.navigator = {}; // (older Node has none)
  globalThis.AudioContext = fake.Ctx;
  sfx.setMuted(false);
  sfx.unlock();
  return fake;
}

/** What one call asks for: [{ type, f0, peak }] (peak read from the gain each voice goes through). */
function record(fn) {
  const f = setup();
  f.ctx.now.currentTime += 1; // (a second later each time: no sound's own limiter holds it back)
  f.voices.length = 0;
  fn();
  return f.voices.map((v) => ({ type: v.type, f0: Math.round(v.f0 || 0), peak: v.gainRec ? v.gainRec.peak : 0 }));
}
const loud = (vs) => vs.reduce((n, v) => n + v.peak, 0);
const sig = (vs) => vs.map((v) => `${v.type}:${v.f0}`).join(' ');

test('every table sounds like itself: its bumpers, flippers, slingshots and walls each its own', () => {
  const by = {};
  for (const table of ['tuin', 'zee', 'ruimte']) {
    sfx.fkTable(table);
    by[table] = {
      bumper: sig(record(() => sfx.bumperBoing(1))),
      tok: sig(record(() => sfx.flipTok())),
      hit: sig(record(() => sfx.flipHit())),
      sling: sig(record(() => sfx.slingBoing())),
      tick: sig(record(() => sfx.fkTick())),
    };
    for (const [k, v] of Object.entries(by[table])) assert.ok(v.length, `${table}: ${k} makes a sound`);
  }
  for (const k of ['bumper', 'tok', 'sling', 'tick']) {
    assert.notEqual(by.tuin[k], by.zee[k], `${k}: the garden and the sea differ`);
    assert.notEqual(by.zee[k], by.ruimte[k], `${k}: the sea and space differ`);
    assert.notEqual(by.tuin[k], by.ruimte[k], `${k}: the garden and space differ`);
  }
  // the sea's bubbles sweep up; the garden's wood block falls a little; space's synth holds its note
  sfx.fkTable('zee');
  const bub = record(() => sfx.bumperBoing(0));
  assert.ok(bub.length >= 2, 'a bubble and a small one after');
  sfx.fkTable('tuin');
  const wood = record(() => sfx.bumperBoing(0));
  assert.ok(wood.some((v) => v.f0 > 1000 && v.type === 'sine'), 'the garden: a chime rings on');
  // anything else: the garden
  sfx.fkTable('elders');
  assert.equal(sig(record(() => sfx.bumperBoing(1))), by.tuin.bumper);
});

test("a flipper's click is never louder than the ball meeting the flipper, on every table", () => {
  for (const table of ['tuin', 'zee', 'ruimte']) {
    sfx.fkTable(table);
    const tok = loud(record(() => sfx.flipTok()));
    const hit = loud(record(() => sfx.flipHit()));
    assert.ok(hit > 0, `${table}: the ball's hit sounds`);
    assert.ok(tok <= hit * 0.75, `${table}: the click ${tok.toFixed(3)} against the hit ${hit.toFixed(3)}`);
    // and the click stays soft beside a bumper
    // the spring's ratchet, a spinner's turn, the lanes moving: a tick quieter still
    const tick = loud(record(() => sfx.fkTick()));
    assert.ok(tick > 0 && tick <= hit * 0.5, `${table}: the tick (${tick.toFixed(3)}) sounds, under the ball's hit`);
    const bump = loud(record(() => sfx.bumperBoing(2)));
    assert.ok(tok < bump, `${table}: the click under a bumper's note`);
  }
});

test('the ring round the hole: a small note per light, a little run when full; nothing at all with the sound off', () => {
  for (const table of ['zee', 'ruimte']) {
    sfx.fkTable(table);
    assert.ok(record(() => sfx.chargePip(3)).length >= 1);
    assert.ok(record(() => sfx.chargeGo()).length >= 3);
  }
  sfx.setMuted(true);
  try {
    for (const table of ['tuin', 'zee', 'ruimte']) {
      sfx.fkTable(table);
      const all = record(() => {
        sfx.flipTok();
        sfx.flipHit();
        sfx.bumperBoing(0);
        sfx.slingBoing();
        sfx.wallTap(1);
        sfx.starShine(2);
        sfx.chargePip(1);
        sfx.chargeGo();
        sfx.fkTick();
      });
      assert.equal(all.length, 0, `${table}: silent with the sound off`);
    }
  } finally {
    sfx.setMuted(false);
    sfx.fkTable('tuin');
  }
});
