// Xylofoon's sounds, synthesised with the Web Audio API: no sound files, no samples.
//   hout    a wooden bar: a sine at the note with its tuned overtone a twelfth up (a xylophone bar's third partial),
//           a short knock an octave up and the soft click of the mallet; about half a second to a second of ring
//   metaal  a metal bar (Klokkenspel): a sine with the inharmonic partials of a free bar (2.76 and 5.4 times the
//           note) that die fast, and a long, soft ring; a tiny bright tick of the mallet
// The game keeps its own audio context (as Drumstel does), but follows the app's sound setting through js/audio.js:
// `unlock()` also unlocks the shell's sound (and on iOS the ambient audio session), a bar is silent while
// `isMuted()`, and `followMute()` fades a ringing bar out when the sound is turned off. `suspend()` lets the context
// sleep in the background.
//
// Loudness, for little ears: every bar has one voice. Striking a bar again damps its previous voice in a few ms (like a
// hand on the bar), so a child drumming one bar or sliding back and forth never stacks tails: at most one voice per
// bar rings (MAX_VOICES). A note played by a sliding finger is softer (SLIDE_VOL). The master volume is low (VOLUME),
// everything goes through a limiter (a hard compressor) with headroom and then the shell's soft clipper, so eight bars
// struck at once stay a soft chord, never a loud bang.
import * as sfx from '../../js/audio.js';

let ac = null;
let master = null;
let noise = null;
let hushed = false; // hush() faded the sound out; the next unlock() brings it back
const VOLUME = 0.55;
export const SLIDE_VOL = 0.7;
const voices = new Map(); // bar (0..7) -> { out, srcs, until }: its ringing voice, damped by the next strike
let building = null;
const CHOKE = 0.006; // s: the time constant of the damping
const TAIL = 1.5; // sources stop at attack + decay * TAIL, when the fade is about -50 dB

/** The limiter's settings (dB and seconds). */
export const LIMIT = Object.freeze({ threshold: -16, knee: 4, ratio: 12, attack: 0.002, release: 0.25 });
export const MAX_VOICES = 8;
/** The longest a strike rings (s), for the tests: nothing sounds on longer than this. */
export const LONGEST = 3;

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
      noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.25), ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    hushed = false;
    if (master) master.gain.setTargetAtTime(sfx.isMuted() ? 0 : VOLUME, ac.currentTime, 0.005); // back from hush()
    if (ac.state !== 'running') ac.resume()?.catch?.(() => {});
  } catch {
    ac = null;
  }
}

/** Leaving the game: every ringing bar fades out in a few tens of ms, then the context sleeps (unlock() wakes it). */
export function hush() {
  if (!ac || !master) return;
  hushed = true;
  master.gain.setTargetAtTime(0, ac.currentTime, 0.01);
  setTimeout(() => {
    if (hushed) suspend(); // not when the child came straight back and struck a bar
  }, 80);
}

/** The app goes to the background: let the context sleep (the next touch wakes it). */
export function suspend() {
  try {
    if (ac && ac.state === 'running') ac.suspend()?.catch?.(() => {});
  } catch {
    // nothing to do
  }
}

/** The sound setting changed: a ringing bar fades out (or the next strike sounds again). */
export function followMute() {
  if (master) master.gain.setTargetAtTime(sfx.isMuted() ? 0 : VOLUME, ac.currentTime, 0.02);
}

/** How many bars still ring at the context's time (the tests read it). */
export function ringing() {
  if (!ac) return 0;
  let n = 0;
  for (const v of voices.values()) if (v.until > ac.currentTime) n++;
  return n;
}

/** For the tests: forget the context, so the next unlock() makes a new one. */
export function resetForTest() {
  ac = null;
  master = null;
  noise = null;
  voices.clear();
}

const on = () => ac && !sfx.isMuted();

// Fast attack, then a natural exponential fade (as in js/audio.js).
function env(g, t, peak, attack, decay) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.setTargetAtTime(0.0001, t + attack, decay / 4);
}

function keep(src, end) {
  src.stop(end);
  src.end = end;
  building.srcs.push(src);
  building.until = Math.max(building.until, end);
}

function partial(f, t, decay, peak, attack = 0.002, type = 'sine') {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  env(g, t, peak, attack, decay);
  o.connect(g).connect(building.out);
  o.start(t);
  keep(o, t + attack + decay * TAIL + 0.02);
}

function click(t, decay, peak, type, f, q) {
  const src = ac.createBufferSource();
  src.buffer = noise;
  const b = ac.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  const g = ac.createGain();
  env(g, t, peak, 0.001, decay);
  src.connect(b).connect(g).connect(building.out);
  const len = Math.min(0.001 + decay * TAIL + 0.02, noise.duration);
  src.start(t, 0, len);
  keep(src, t + len);
}

/** How long a note of `hz` rings, at most `top` s: lower notes longer, as on a real bar. */
const ringOf = (hz, top) => Math.min(top, top * Math.sqrt(440 / Math.max(hz, 1)));

const VOICES = {
  hout(hz, t, v) {
    partial(hz, t, ringOf(hz, 0.75), 0.5 * v); // the note
    partial(hz * 3, t, 0.12, 0.16 * v); // a xylophone bar's tuned overtone: a twelfth up
    partial(hz * 2, t, 0.05, 0.08 * v, 0.001, 'triangle'); // the wooden knock, for small speakers
    click(t, 0.012, 0.1 * v, 'bandpass', Math.min(hz * 4, 5000), 1.5); // the mallet
  },
  metaal(hz, t, v) {
    partial(hz, t, ringOf(hz, 1.5), 0.36 * v, 0.0015); // the note, ringing long
    partial(hz * 2.76, t, 0.3, 0.09 * v, 0.001); // a free bar's partials: they die fast
    partial(hz * 5.4, t, 0.1, 0.035 * v, 0.001);
    click(t, 0.006, 0.05 * v, 'highpass', 4500, 0.7); // the mallet's tick
  },
};

/**
 * Strike bar `bar` (0..7) of instrument `kind` ('hout' or 'metaal') at `hz`, `vol` 0..1. Several fingers may strike
 * several bars at once; the same bar again damps its previous voice first. False when nothing sounds (no context yet,
 * the sound off, an unknown instrument).
 */
export function strike(kind, bar, hz, vol = 1) {
  if (!on() || !VOICES[kind] || !(hz > 0) || !Number.isInteger(bar) || bar < 0 || bar >= MAX_VOICES) return false;
  const t = ac.currentTime + 0.003;
  const old = voices.get(bar); // one voice per bar, whichever instrument struck it last
  if (old && old.until > t) {
    old.out.gain.cancelScheduledValues(t);
    old.out.gain.setTargetAtTime(0, t, CHOKE);
    for (const s of old.srcs) {
      if (s.end > t + CHOKE * 6) {
        // older WebKit throws on a second stop(); the damping must never break a strike
        try { s.stop(t + CHOKE * 6); } catch { /* already stopped */ }
      }
    }
    old.until = t + CHOKE * 6;
  }
  const out = ac.createGain();
  out.gain.value = 1;
  out.connect(master);
  building = { out, srcs: [], until: t };
  VOICES[kind](hz, t, Math.max(0, Math.min(1, vol)));
  voices.set(bar, building);
  building = null;
  return true;
}
