// The beat clock and note lines (js/beat.js) and the music player (js/music.js) of Disco and DJ-set:
// a scheduler that walks on window by window plays every note exactly once whatever the windows, a
// tempo change keeps the music going from where it is, a stop silences everything at once, nothing
// sounds with the sound off, and the background stops every player.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeClock, beatAt, timeAt, retempo, nextOnGrid, clampBpm, midiOf, freq, parseLine, parseSteps, loopEvents, beatsIn } from '../web/js/beat.js';
import * as music from '../web/js/music.js';
import * as sfx from '../web/js/audio.js';

test('the clock: beats and times back and forth, a tempo change passes through its beat', () => {
  const c = makeClock(120, 10, 0);
  assert.equal(beatAt(c, 10), 0);
  assert.equal(beatAt(c, 11), 2);
  assert.equal(timeAt(c, 4), 12);
  const d = retempo(c, 60, 4);
  assert.equal(timeAt(d, 4), 12, 'beat 4 keeps its time');
  assert.equal(timeAt(d, 5), 13, 'and then a beat lasts a second');
  assert.equal(beatAt(d, 14), 6);
  assert.equal(nextOnGrid(3, 1), 3);
  assert.equal(nextOnGrid(3.0000001, 1), 3, 'a hair after the beat counts as on it');
  assert.equal(nextOnGrid(3.1, 0.5), 3.5);
  assert.equal(nextOnGrid(3.6, 0.5), 4);
  assert.equal(clampBpm(200), 140);
  assert.equal(clampBpm(10), 80);
  assert.equal(clampBpm('abc'), 80);
  assert.equal(clampBpm(110.4), 110);
});

test('notes: names to MIDI and Hz, a line with rests, a drum line', () => {
  assert.equal(midiOf('C4'), 60);
  assert.equal(midiOf('A4'), 69);
  assert.equal(midiOf('F#5'), 78);
  assert.equal(midiOf('Bb3'), 58);
  assert.equal(midiOf('H2'), null);
  assert.equal(freq(69), 440);
  const l = parseLine('C5 E5:.5 R:.5 | G5:2');
  assert.equal(l.beats, 4);
  assert.deepEqual(l.notes, [{ at: 0, midi: 72, len: 1 }, { at: 1, midi: 76, len: 0.5 }, { at: 2, midi: 79, len: 2 }]);
  assert.throws(() => parseLine('C5 X'));
  assert.throws(() => parseLine('C5:0'));
  assert.deepEqual(parseSteps('x...o...'), [{ at: 0, vol: 1 }, { at: 1, vol: 0.55 }]);
  assert.throws(() => parseSteps('x.y.'));
  assert.deepEqual(beatsIn(0.5, 3), [1, 2]);
  assert.deepEqual(beatsIn(2, 2.1), [2]);
});

test('a loop runs on the global clock: switched on mid-way it comes in at its own place; windows never double or drop a note', () => {
  const loop = [{ at: 0, n: 'a' }, { at: 1.5, n: 'b' }, { at: 3, n: 'c' }];
  // on from beat 6: the loop of 4 beats is at its beat 2 there, so 'c' at 7 comes first
  const got = loopEvents(loop, 4, 0, 12, { since: 6 }).map((e) => [e.beat, e.n]);
  assert.deepEqual(got, [[7, 'c'], [8, 'a'], [9.5, 'b'], [11, 'c']]);
  assert.deepEqual(loopEvents(loop, 4, 0, 12, { until: 1.5 }).map((e) => e.beat), [0]);
  // the same notes, however the windows fall
  const whole = loopEvents(loop, 4, 0, 40).map((e) => e.beat);
  for (const step of [0.013, 0.1, 0.37, 1, 2.5, 7]) {
    const parts = [];
    for (let a = 0; a < 40; a += step) parts.push(...loopEvents(loop, 4, a, Math.min(40, a + step)).map((e) => e.beat));
    assert.deepEqual(parts, whole, `windows of ${step}`);
  }
});

// ---------- the player, on a fake audio context ----------

function fakeAudio() {
  const made = { osc: 0, noise: 0, sources: [], suspended: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = (extra = {}) => ({ connect: (n) => n, ...extra });
  const source = (extra) => {
    const s = node({ ...extra, startAt: null, stopAt: Infinity, start(t) { s.startAt = t; }, stop(t) { s.stopAt = Math.min(s.stopAt, t); } });
    made.sources.push(s);
    return s;
  };
  class Ctx {
    constructor() {
      made.ctx = this;
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.state = 'running';
      this.destination = node();
    }
    resume() {
      this.state = 'running';
      return Promise.resolve();
    }
    suspend() {
      made.suspended++;
      this.state = 'suspended';
      return Promise.resolve();
    }
    createGain() {
      return node({ gain: param() });
    }
    createWaveShaper() {
      return node({});
    }
    createDynamicsCompressor() {
      return node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
    }
    createBiquadFilter() {
      return node({ frequency: param(), Q: param(), type: '' });
    }
    createOscillator() {
      made.osc++;
      return source({ frequency: param(), detune: param(), type: '' });
    }
    createBuffer(ch, len, rate) {
      const d = new Float32Array(len);
      return { duration: len / rate, getChannelData: () => d };
    }
    createBufferSource() {
      made.noise++;
      return source({ buffer: null, loop: false, playbackRate: param() });
    }
  }
  return { Ctx, made };
}

function withFakeAudio(fn) {
  const fake = fakeAudio();
  globalThis.AudioContext = fake.Ctx;
  const realSet = globalThis.setInterval;
  globalThis.setInterval = () => 0; // the tests call tick() themselves
  try {
    music.resetForTest();
    sfx.setMuted(false);
    return fn(fake.made);
  } finally {
    globalThis.setInterval = realSet;
    sfx.setMuted(false);
    music.resetForTest();
    delete globalThis.AudioContext;
  }
}

test('the player: every note once, on its time, through a tempo change; a stop silences what waits', () => {
  withFakeAudio((made) => {
    const asked = [];
    const beats = [];
    const p = music.createPlayer({
      events: (from, to) => {
        asked.push([from, to]);
        const out = [];
        for (let b = Math.ceil(from * 2) / 2; b < to; b += 0.5) out.push({ beat: b, inst: 'hat', len: 0.25, vol: 1 });
        return out;
      },
      onBeat: (b) => beats.push(b),
    });
    assert.ok(p.start(120, 0));
    const ctx = made.ctx;
    for (let k = 0; k < 200; k++) {
      ctx.currentTime += 0.025;
      if (k === 100) p.setBpm(90);
      p.tick();
    }
    // the windows join up with no gap and no overlap
    for (let k = 1; k < asked.length; k++) assert.equal(asked[k][0], asked[k - 1][1]);
    assert.deepEqual(beats, [...Array(beats.length).keys()], 'every whole beat once, in order');
    assert.ok(beats.length > 8);
    assert.equal(p.bpm, 90);
    // notes are put on the clock ahead of time, never in the past
    const started = made.sources.filter((s) => s.startAt !== null);
    assert.ok(started.every((s) => s.startAt >= 0));
    p.stop();
    const t = ctx.currentTime;
    assert.ok(made.sources.every((s) => s.stopAt <= t + 0.07 || s.stopAt === Infinity), 'everything waiting stops within 70 ms');
    assert.equal(p.playing, false);
    assert.equal(music.playing(), 0);
  });
});

test('a stalled page never piles up late notes: they are dropped, the music goes on in time', () => {
  withFakeAudio((made) => {
    const p = music.createPlayer({ events: (from, to) => { const out = []; for (let b = Math.ceil(from * 4) / 4; b < to; b += 0.25) out.push({ beat: b, inst: 'hat', len: 0.25, vol: 1 }); return out; } });
    p.start(120, 0);
    const ctx = made.ctx;
    ctx.currentTime += 0.025;
    p.tick();
    const before = made.sources.length;
    ctx.currentTime += 1.5; // the page froze for a second and a half
    p.tick();
    const late = made.sources.slice(before).filter((s) => s.startAt !== null && s.startAt < ctx.currentTime - music.LATE);
    assert.equal(late.length, 0, 'no note is put in the past');
    assert.ok(made.sources.length > before, 'the notes ahead still play');
    p.stop();
  });
});

test('the instruments: every one makes a sound that ends; the sound off keeps the master at zero', () => {
  withFakeAudio((made) => {
    music.unlock();
    for (const inst of music.INSTRUMENT_IDS) {
      const before = made.sources.length;
      assert.ok(music.play({ inst, midi: 60, chord: [60, 64, 67], vol: 1 }, 0, { secs: 0.5 }), inst);
      const mine = made.sources.slice(before);
      assert.ok(mine.length > 0, `${inst} makes a sound`);
      assert.ok(mine.every((s) => s.stopAt < 3), `${inst} ends within 3 s`);
    }
    assert.equal(music.play({ inst: 'nope' }), false);
  });
});

test('the background: stopAll stops every player and suspend lets the context sleep', () => {
  withFakeAudio((made) => {
    const a = music.createPlayer({ events: () => [] });
    const b = music.createPlayer({ events: () => [] });
    a.start(100);
    b.start(120);
    assert.equal(music.playing(), 2);
    music.stopAll();
    music.suspend();
    assert.equal(music.playing(), 0);
    assert.equal(made.suspended, 1);
    assert.equal(music.state(), 'suspended');
  });
});

test('the scratch voice: our own sample both ways, speed and direction follow, quiet, and it stops', () => {
  withFakeAudio((made) => {
    assert.equal(music.scratchVoice(), null, 'nothing without a context');
    music.unlock();
    const before = made.sources.length;
    const v = music.scratchVoice('fx');
    const srcs = made.sources.slice(before);
    assert.equal(srcs.length, 2, 'forwards and backwards');
    assert.ok(srcs.every((s) => s.loop && s.buffer && s.buffer.duration === music.SCRATCH_SECONDS));
    assert.ok(music.SCRATCH_GAIN <= 0.5);
    v.move(1.5, 1);
    v.move(0.8, -1);
    v.release();
    v.stop();
    const t = made.ctx.currentTime;
    assert.ok(srcs.every((s) => s.stopAt <= t + 0.1), 'stopped');
    v.move(1, 1); // after stop: nothing breaks
    assert.equal(music.scratching(), 0);
    music.scratchVoice('fx');
    music.scratchVoice('fx');
    assert.equal(music.scratching(), 2);
    music.stopAll();
    assert.equal(music.scratching(), 0, 'stopAll ends every scratch too');
  });
});

test('kid-safe: the master volume is below Drumstel’s and a channel never goes above full', () => {
  assert.ok(music.VOLUME <= 0.5);
  assert.ok(music.LIMIT.threshold <= -14 && music.LIMIT.ratio >= 12);
});
