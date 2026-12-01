// The music of Disco and DJ, synthesised with the Web Audio API: no sound files, no samples.
// One audio context of its own (as Drumstel's sound.js), a lookahead scheduler on the beat clock of
// beat.js, and a handful of instruments made in code:
//   kick, snare, clap, hat, ohat (open hi-hat), shaker   the drums (the same recipes as Drumstel)
//   bass, lead, bell, pluck, pad                          pitched (a MIDI note, a pad a chord)
//   boing, whoop, pop, chirp, cowbell                     the fun sounds
// It follows the app's sound setting through audio.js (`unlock`, `isMuted`, `softClipCurve`): with
// the sound off the music still runs (the lights and the dancers keep the beat), silently.
//
// Kid-safe loudness: the master volume is lower than Drumstel's (`VOLUME`), every channel has its
// own gain (the DJ's sliders, never above 1), and everything goes through a limiter with headroom
// (`LIMIT`, Drumstel's numbers) and then the shell's soft clipper, so the sum never gets loud or
// harsh, however many loops play at once.
//
// The background: `stopAll()` stops every player and `suspend()` lets the context sleep; the games
// call both when the app is hidden, so no music ever plays from a phone in a pocket.
import * as sfx from './audio.js';
import { makeClock, beatAt, timeAt, retempo, freq, beatsIn } from './beat.js';

let ac = null;
let master = null;
let noise = null;
const channels = new Map(); // id -> gain node (the DJ's tracks; 'main' for everything else)
const live = new Set(); // sources not yet ended: { src, start, end, gain }
const players = new Set();
export const VOLUME = 0.5;
export const LIMIT = Object.freeze({ threshold: -16, knee: 4, ratio: 12, attack: 0.002, release: 0.2 });
export const AHEAD = 0.15; // s: how far ahead notes are put on the audio clock
export const TICK_MS = 25;
export const LATE = 0.02; // s: a note more than this late is not played

/** Make (or wake) the audio context. Call it in a touch or click handler. */
export function unlock() {
  sfx.unlock();
  try {
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = sfx.isMuted() ? 0 : VOLUME;
      const limiter = ac.createDynamicsCompressor();
      limiter.threshold.value = LIMIT.threshold;
      limiter.knee.value = LIMIT.knee;
      limiter.ratio.value = LIMIT.ratio;
      limiter.attack.value = LIMIT.attack;
      limiter.release.value = LIMIT.release;
      const pre = ac.createGain();
      pre.gain.value = 1 / 3;
      const clip = ac.createWaveShaper();
      clip.curve = sfx.softClipCurve();
      clip.oversample = '2x';
      master.connect(limiter).connect(pre).connect(clip).connect(ac.destination);
      noise = ac.createBuffer(1, Math.floor(ac.sampleRate), ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume()?.catch?.(() => {});
  } catch {
    ac = null;
  }
}

/** The context's clock in seconds (0 before there is one). */
export const now = () => (ac ? ac.currentTime : 0);
export const ready = () => !!ac;
export const state = () => (ac ? ac.state : 'none');

/** The app goes to the background: let the context sleep (the next touch wakes it). */
export function suspend() {
  try {
    if (ac && ac.state === 'running') ac.suspend()?.catch?.(() => {});
  } catch {
    // nothing to do
  }
}

/** The sound setting changed. */
export function followMute() {
  if (master) master.gain.setTargetAtTime(sfx.isMuted() ? 0 : VOLUME, ac.currentTime, 0.02);
}

/** A channel's gain node (made on first use); the DJ's tracks have one each. */
function channel(id = 'main') {
  let g = channels.get(id);
  if (!g) {
    g = ac.createGain();
    g.gain.value = 1;
    g.connect(master);
    channels.set(id, g);
  }
  return g;
}

/** A channel's volume, 0 to 1 (glides over 50 ms, so a slider never clicks). */
export function setVolume(id, v) {
  if (!ac) return;
  const g = channel(id);
  g.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), ac.currentTime, 0.05);
}

/** How many sources are still sounding or waiting to (the tests read it). */
export function sounding() {
  if (!ac) return 0;
  let n = 0;
  for (const s of live) if (s.end > ac.currentTime) n++;
  return n;
}

/** For the tests: forget the context. */
export function resetForTest() {
  for (const p of [...players]) p.stop();
  scratchLive.clear();
  scratchBuffers = null;
  ac = null;
  master = null;
  noise = null;
  channels.clear();
  live.clear();
  players.clear();
}

// ---------- the instruments ----------

function env(g, t, peak, attack, decay) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.setTargetAtTime(0.0001, t + attack, decay / 4);
}

function track(src, t, end, g) {
  src.start(t);
  src.stop(end);
  const e = { src, start: t, end, gain: g };
  live.add(e);
  src.onended = () => live.delete(e);
}

/** A tone from f0 (gliding to f1), fading over `decay`. */
function tone(out, type, f0, f1, glide, t, decay, peak, attack = 0.004) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + glide);
  env(g, t, peak, attack, decay);
  o.connect(g).connect(out);
  track(o, t, t + attack + decay * 1.5 + 0.02, g);
}

/** A held note: up in `attack`, held for `len` seconds, then let go over `release`. */
function held(out, type, f, t, len, peak, { attack = 0.01, release = 0.08, filter = null, detune = 0 } = {}) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (detune) o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.setValueAtTime(peak, t + Math.max(attack, len));
  g.gain.linearRampToValueAtTime(0.0001, t + Math.max(attack, len) + release);
  let node = o;
  if (filter) {
    const f2 = ac.createBiquadFilter();
    f2.type = 'lowpass';
    f2.frequency.value = filter;
    f2.Q.value = 2;
    node = o.connect(f2);
  }
  node.connect(g).connect(out);
  track(o, t, t + Math.max(attack, len) + release + 0.02, g);
}

function hiss(out, t, decay, peak, filters, attack = 0.001) {
  const src = ac.createBufferSource();
  src.buffer = noise;
  let node = src;
  for (const [type, f, q] of filters) {
    const b = ac.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    node = node.connect(b);
  }
  const g = ac.createGain();
  env(g, t, peak, attack, decay);
  node.connect(g).connect(out);
  const len = Math.min(attack + decay * 1.5 + 0.02, noise.duration - 0.01);
  src.start(t, Math.random() * Math.max(0, noise.duration - len - 0.01));
  src.stop(t + len);
  const e = { src, start: t, end: t + len, gain: g };
  live.add(e);
  src.onended = () => live.delete(e);
}

const INSTRUMENTS = {
  kick(out, t, v) {
    tone(out, 'sine', 150, 46, 0.1, t, 0.32, 0.9 * v);
    tone(out, 'sine', 300, 90, 0.07, t, 0.08, 0.2 * v);
  },
  snare(out, t, v) {
    tone(out, 'triangle', 230, 170, 0.06, t, 0.09, 0.35 * v);
    hiss(out, t, 0.16, 0.5 * v, [['highpass', 1300, 0.7], ['bandpass', 3200, 0.8]]);
  },
  clap(out, t, v) {
    for (const d of [0, 0.012, 0.024]) hiss(out, t + d, 0.05, 0.38 * v, [['bandpass', 1500, 1.6]]);
    hiss(out, t + 0.03, 0.14, 0.3 * v, [['bandpass', 1300, 1.2]]);
  },
  hat(out, t, v) {
    hiss(out, t, 0.04, 0.28 * v, [['highpass', 7000, 0.7]]);
  },
  ohat(out, t, v) {
    hiss(out, t, 0.22, 0.22 * v, [['highpass', 6500, 0.7]]);
  },
  shaker(out, t, v) {
    hiss(out, t, 0.06, 0.2 * v, [['bandpass', 6000, 1.5]], 0.012);
  },
  bass(out, t, v, n) {
    held(out, 'sawtooth', freq(n.midi), t, n.secs * 0.85, 0.32 * v, { attack: 0.006, release: 0.05, filter: 700 });
    held(out, 'sine', freq(n.midi), t, n.secs * 0.85, 0.3 * v, { attack: 0.006, release: 0.05 });
  },
  lead(out, t, v, n) {
    held(out, 'square', freq(n.midi), t, n.secs * 0.8, 0.09 * v, { attack: 0.01, release: 0.1, filter: 2600 });
    held(out, 'triangle', freq(n.midi), t, n.secs * 0.8, 0.2 * v, { attack: 0.01, release: 0.12, detune: 6 });
  },
  bell(out, t, v, n) {
    const f = freq(n.midi);
    tone(out, 'sine', f, f, 0, t, 0.9, 0.22 * v, 0.002);
    tone(out, 'sine', f * 2.76, f * 2.76, 0, t, 0.25, 0.05 * v, 0.002);
  },
  pluck(out, t, v, n) {
    const f = freq(n.midi);
    tone(out, 'triangle', f, f, 0, t, 0.28, 0.26 * v, 0.003);
    tone(out, 'square', f, f, 0, t, 0.05, 0.05 * v, 0.002);
  },
  pad(out, t, v, n) {
    for (const m of n.chord || [n.midi]) {
      held(out, 'triangle', freq(m), t, n.secs * 0.95, 0.06 * v, { attack: 0.08, release: 0.25, detune: -5 });
      held(out, 'triangle', freq(m), t, n.secs * 0.95, 0.06 * v, { attack: 0.08, release: 0.25, detune: 5 });
    }
  },
  boing(out, t, v) {
    tone(out, 'sine', 180, 520, 0.18, t, 0.25, 0.32 * v);
    tone(out, 'triangle', 360, 900, 0.18, t, 0.16, 0.08 * v);
  },
  whoop(out, t, v) {
    tone(out, 'triangle', 300, 1200, 0.3, t, 0.35, 0.22 * v, 0.02);
  },
  pop(out, t, v, n) {
    const f = n.midi ? freq(n.midi) : 700;
    tone(out, 'sine', f * 1.6, f, 0.03, t, 0.07, 0.35 * v, 0.002);
  },
  chirp(out, t, v) {
    tone(out, 'sine', 2200, 3300, 0.06, t, 0.06, 0.12 * v, 0.003);
    tone(out, 'sine', 2400, 3600, 0.06, t + 0.09, 0.06, 0.1 * v, 0.003);
  },
  cowbell(out, t, v) {
    tone(out, 'square', 560, 560, 0, t, 0.12, 0.07 * v, 0.002);
    tone(out, 'square', 845, 845, 0, t, 0.12, 0.05 * v, 0.002);
  },
  // DJ-set's one-shot pads (Mark, 1 Dec 2026: "paar toetjes"); all made here, nothing sampled
  laser(out, t, v, n) {
    const k = n && n.midi ? freq(n.midi) / freq(76) : 1; // a key plays it higher or lower
    tone(out, 'square', 1400 * k, 140 * k, 0.22, t, 0.24, 0.04 * v, 0.002);
    tone(out, 'sine', 1800 * k, 200 * k, 0.22, t, 0.24, 0.08 * v, 0.002);
  },
  tada(out, t, v, n) {
    const r = n && n.midi ? n.midi : 72;
    for (const [d, m] of [[0, r], [0.09, r + 4], [0.18, r + 7], [0.27, r + 12]]) tone(out, 'triangle', freq(m), freq(m), 0, t + d, 0.6, 0.12 * v, 0.004);
  },
  // "oh yeah!" (Mark, 1 Dec 2026: "ik mis ... een ow yeah"): our own voice, synthesised by formants
  // (a buzzing source through three vowel filters that move from "oh" through "y" to "eah"), with a
  // falling then rising-and-falling pitch. Nobody's recording and no one's catchphrase.
  ohyeah(out, t, v, n) {
    const f0 = n && n.midi ? freq(n.midi - 24) : 150;
    const src = ac.createOscillator();
    src.type = 'sawtooth';
    const p = src.frequency;
    p.setValueAtTime(f0 * 1.15, t);
    p.linearRampToValueAtTime(f0 * 0.95, t + 0.3);
    p.linearRampToValueAtTime(f0 * 0.9, t + 0.36);
    p.linearRampToValueAtTime(f0 * 1.35, t + 0.55);
    p.linearRampToValueAtTime(f0 * 1.0, t + 0.9);
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.3 * v, t + 0.04); // "oh"
    env.gain.linearRampToValueAtTime(0.26 * v, t + 0.28);
    env.gain.linearRampToValueAtTime(0.05 * v, t + 0.36); // the little gap before "yeah"
    env.gain.linearRampToValueAtTime(0.33 * v, t + 0.44);
    env.gain.linearRampToValueAtTime(0.24 * v, t + 0.8);
    env.gain.linearRampToValueAtTime(0.0001, t + 0.95);
    // [F1, F2, F3] at the vowel points: oh, the y glide, e of yeah, the a at its end
    const steps = [[0, [450, 800, 2600]], [0.3, [430, 850, 2500]], [0.4, [300, 2200, 2900]], [0.52, [580, 1800, 2600]], [0.85, [700, 1250, 2500]]];
    const gains = [1, 0.45, 0.16]; // the higher formants soft: never harsh
    for (let k = 0; k < 3; k++) {
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = k === 0 ? 6 : 9;
      steps.forEach(([d, fs], i) => (i ? bp.frequency.linearRampToValueAtTime(fs[k], t + d) : bp.frequency.setValueAtTime(fs[k], t + d)));
      const g = ac.createGain();
      g.gain.value = gains[k];
      src.connect(bp).connect(g).connect(env);
    }
    env.connect(out);
    src.start(t);
    src.stop(t + 1);
    const e = { src, start: t, end: t + 1, gain: env };
    live.add(e);
    src.onended = () => live.delete(e);
  },
  // a snare roll that builds up (Mark: "extra snare zijn leuk"): eight hits, faster and louder
  rush(out, t, v) {
    let d = 0;
    for (let k = 0; k < 8; k++) {
      INSTRUMENTS.snare(out, t + d, v * (0.35 + 0.08 * k));
      d += 0.12 - k * 0.01;
    }
  },
  tom(out, t, v, n) {
    const f = n.midi ? freq(n.midi) : 160;
    tone(out, 'sine', f * 1.35, f, 0.08, t, 0.3, 0.7 * v);
    hiss(out, t, 0.03, 0.12 * v, [['bandpass', f * 6, 1]]);
  },
};
export const INSTRUMENT_IDS = Object.freeze(Object.keys(INSTRUMENTS));
export const PITCHED = Object.freeze(['bass', 'lead', 'bell', 'pluck', 'pad']);

/**
 * Play one note at audio time t on a channel: { inst, midi?, chord?, len (beats), vol }. `secs` is
 * the note's length in seconds (the player works it out from the tempo). Nothing while there is no
 * context. Returns true when it was put on the clock.
 */
export function play(note, t = now(), { secs = 0.25, ch = 'main' } = {}) {
  if (!ac || !INSTRUMENTS[note.inst]) return false;
  INSTRUMENTS[note.inst](channel(ch), Math.max(t, ac.currentTime), note.vol ?? 1, { ...note, secs });
  return true;
}

/**
 * A player: plays what `events(from, to)` gives (each { beat, inst, len, vol, ch? }) on the beat
 * clock, a little ahead of time. `onBeat(beat, atTime)` is called for every whole beat as it is put
 * on the clock (the game shows it at that time). The tempo can change while it plays; the music
 * goes on from where it is.
 */
export function createPlayer({ events, onBeat = () => {}, onTick = () => {} }) {
  let clock = null;
  let upTo = 0; // every beat before this is on the audio clock
  let timer = null;
  const me = {
    get playing() {
      return !!clock;
    },
    get bpm() {
      return clock ? clock.bpm : null;
    },
    /** Start at `beat` (default 0) at this tempo, in about 60 ms. */
    start(bpm, beat = 0) {
      unlock();
      if (!ac) return false;
      me.stop();
      clock = makeClock(bpm, ac.currentTime + 0.06, beat);
      upTo = beat;
      players.add(me);
      me.tick();
      timer = setInterval(() => me.tick(), TICK_MS);
      return true;
    },
    /** Put everything up to AHEAD seconds from now on the audio clock. */
    tick() {
      if (!clock || !ac) return;
      const to = beatAt(clock, ac.currentTime + AHEAD);
      if (to <= upTo) return;
      const from = upTo;
      upTo = to;
      const late = ac.currentTime - LATE;
      for (const e of events(from, to)) {
        const at = timeAt(clock, e.beat);
        if (at < late) continue; // the page stalled (a slow phone, a GC): a late note is dropped, never piled up at once
        const secs = ((e.len || 0.25) * 60) / clock.bpm;
        play(e, at, { secs, ch: e.ch || 'main' });
      }
      for (const b of beatsIn(from, to)) onBeat(b, timeAt(clock, b));
      onTick(from, to);
    },
    /** The beat at the context's time now (null when stopped). */
    beatNow() {
      return clock && ac ? beatAt(clock, ac.currentTime) : null;
    },
    /** The beat that is on the clock next (everything before it is scheduled). */
    frontier() {
      return clock ? upTo : null;
    },
    timeOf(beat) {
      return clock ? timeAt(clock, beat) : null;
    },
    /** A new tempo from the scheduling frontier on: what is already on the clock stays as it is. */
    setBpm(bpm) {
      if (clock && bpm !== clock.bpm) clock = retempo(clock, bpm, upTo);
    },
    /** Stop: nothing new is scheduled, and what was already on the clock fades out at once. */
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
      if (clock && ac) hush();
      clock = null;
      players.delete(me);
    },
  };
  return me;
}

/** Every note that is sounding or waiting fades out in about 30 ms (a stop never clicks). */
function hush() {
  const t = ac.currentTime;
  for (const e of [...live]) {
    if (e.end <= t) {
      live.delete(e);
      continue;
    }
    try {
      e.gain.gain.cancelScheduledValues(t);
      e.gain.gain.setTargetAtTime(0, t, 0.01);
      e.src.stop(t + 0.06);
    } catch {
      // older WebKit throws on a second stop(); a stop must never break
    }
    e.end = t + 0.06;
  }
}

// ---------- the scratch record (DJ-set) ----------

let scratchBuffers = null;
export const SCRATCH_SECONDS = 1.2;

/**
 * Our own short sample to scratch (no recording of anyone): a sung-like "aah" made from harmonics
 * with a vowel bump and a little vibrato, then a drum hit, so a scratch has both a voice-like sweep
 * and a click; and the same backwards, for a scratch that goes back. Made once, on the device.
 */
function scratchSample() {
  if (scratchBuffers) return scratchBuffers;
  const sr = ac.sampleRate;
  const n = Math.floor(sr * SCRATCH_SECONDS);
  const fwd = ac.createBuffer(1, n, sr);
  const back = ac.createBuffer(1, n, sr);
  const d = fwd.getChannelData(0);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const f0 = 196 * (1 + 0.025 * Math.sin(2 * Math.PI * 5.5 * t));
    let s = 0;
    for (let h = 1; h <= 14; h++) {
      const fh = h * f0;
      const formant = Math.exp(-(((fh - 800) / 260) ** 2)) + 0.6 * Math.exp(-(((fh - 1200) / 300) ** 2)) + 0.25 / h;
      s += formant * Math.sin(2 * Math.PI * fh * t);
    }
    const env = Math.min(1, t * 25) * Math.max(0, 1 - t / 0.75) ** 0.6;
    const kick = t > 0.8 && t < 1.0 ? Math.sin(2 * Math.PI * (120 - 260 * (t - 0.8)) * (t - 0.8)) * Math.exp(-(t - 0.8) * 25) : 0;
    d[i] = 0.18 * s * env + 0.6 * kick;
  }
  const b = back.getChannelData(0);
  for (let i = 0; i < n; i++) b[i] = d[n - 1 - i];
  scratchBuffers = { fwd, back };
  return scratchBuffers;
}

/**
 * A scratch voice: two looping copies of the sample (forwards and backwards) that a finger on the
 * record speeds up, slows down and turns round. `move(rate, dir)`: rate 0 (still) to MAX (fast),
 * dir 1 forwards or -1 back; `release()` lets it fade; `stop()` ends it. Quiet: under 0.5, through
 * the limiter. Returns null without a context.
 */
export const SCRATCH_GAIN = 0.45;
const scratchLive = new Set(); // every scratch voice, so stopAll() ends them too

/** Make the scratch sample ahead (the first touch then never waits for it). */
export function prepareScratch() {
  if (ac) scratchSample();
}

export function scratchVoice(ch = 'fx') {
  if (!ac) return null;
  const bufs = scratchSample();
  const out = ac.createGain();
  out.gain.value = SCRATCH_GAIN;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3200;
  lp.connect(out).connect(channel(ch));
  const make = (buf) => {
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = ac.createGain();
    g.gain.value = 0;
    src.connect(g).connect(lp);
    src.playbackRate.value = 0.0001;
    src.start();
    return { src, g };
  };
  const f = make(bufs.fwd);
  const b = make(bufs.back);
  let ended = false;
  const me = {
    move(rate, dir) {
      if (ended) return;
      const t = ac.currentTime;
      const r = Math.max(0.0001, Math.min(3, rate));
      const on = rate > 0.05 ? 1 : 0;
      for (const [v, isOn] of [[f, dir >= 0], [b, dir < 0]]) {
        v.src.playbackRate.setTargetAtTime(r, t, 0.012);
        v.g.gain.setTargetAtTime(isOn ? on : 0, t, 0.015);
      }
    },
    release() {
      if (ended) return;
      const t = ac.currentTime;
      for (const v of [f, b]) v.g.gain.setTargetAtTime(0, t, 0.03);
    },
    stop() {
      if (ended) return;
      ended = true;
      scratchLive.delete(me);
      const t = ac.currentTime;
      for (const v of [f, b]) {
        v.g.gain.cancelScheduledValues(t);
        v.g.gain.setValueAtTime(0, t);
        try {
          v.src.stop(t);
        } catch {
          // already stopped
        }
      }
    },
  };
  scratchLive.add(me);
  return me;
}

/** How many scratch voices are alive (the tests read it). */
export const scratching = () => scratchLive.size;

/** Stop every player (the app went to the background, or the child left). */
export function stopAll() {
  for (const p of [...players]) p.stop();
  for (const v of [...scratchLive]) v.stop();
  if (ac) hush();
}

/** How many players run (the tests and the smoke test read it). */
export const playing = () => players.size;
