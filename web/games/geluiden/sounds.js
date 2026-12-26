// Boerderijgeluiden's animal sounds, made on the device with the Web Audio API: no sound files, no samples, no voices,
// no microphone. Each sound is a few oscillators and a little noise through filters, shaped like the animal's call:
//   koe     moo: a low sawtooth gliding down, a slow vowel filter from "m" to "oo"
//   schaap  baa: a nasal sawtooth with a fast bleating wobble in loudness and pitch
//   varken  oink: two short, low grunts with noise
//   kip     cluck: four quick little clucks and a longer "bok"
//   eend    quack: two short nasal quacks, the pitch falling
//   paard   neigh: a whinny rising, then trembling down
// The game keeps its own audio context (like Drumstel), but follows the app's sound setting through js/audio.js:
// `unlock()` also unlocks the shell's sound, nothing plays while `isMuted()`, `stop()` silences what still sounds (on
// leaving, in the background, when the sound is turned off). Calm: soft, never loud, never sudden; a limiter keeps the
// peaks down.
import * as sfx from '../../js/audio.js';

let ac = null;
let master = null;
let noise = null;
const VOLUME = 0.55;
let playing = []; // the sources of the sound now (stopped by `stop`; each leaves the list when it ends by itself)
/** A source joins `playing` and leaves it when it ends (so a fade happens only while something still sounds). */
function track(src) {
  playing.push(src);
  src.onended = () => {
    playing = playing.filter((x) => x !== src);
  };
}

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
      const limit = ac.createDynamicsCompressor();
      limit.threshold.value = -16;
      limit.knee.value = 6;
      limit.ratio.value = 10;
      limit.attack.value = 0.003;
      limit.release.value = 0.2;
      master.connect(limit).connect(ac.destination);
      noise = ac.createBuffer(1, Math.floor(ac.sampleRate), ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume()?.catch?.(() => {});
  } catch {
    ac = null;
    master = null;
    noise = null;
  }
}

/** Is there a context to play in (and the sound on, and the app in view)? */
export const ready = () => !!ac && !!master && !sfx.isMuted() && !globalThis.document?.hidden;

/** The sound setting changed: what still sounds fades out (or the next sound plays again). */
export function followMute() {
  if (ac && master) master.gain.setTargetAtTime(sfx.isMuted() ? 0 : VOLUME, ac.currentTime, 0.02);
  if (sfx.isMuted()) stop();
}

/** Silence what still sounds: a quick fade (about 30 ms, never a click), then stopped, and the volume ramped back up
 *  just after. Returns the time from which a new sound may start (later only when there was something to fade). */
export function stop() {
  const now = ac ? ac.currentTime : 0;
  const busy = playing.length > 0;
  if (ac && master && busy) {
    const v = sfx.isMuted() ? 0 : VOLUME;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 0.03);
    master.gain.setValueAtTime(0, now + 0.04);
    master.gain.linearRampToValueAtTime(v, now + 0.06);
  }
  for (const src of playing) {
    try {
      src.onended = null;
      src.stop(now + 0.04);
    } catch {
      // already stopped
    }
  }
  playing = [];
  return busy ? now + 0.07 : now + 0.03;
}

/** The app goes to the background: silence, and let the context sleep. */
export function suspend() {
  stop();
  try {
    if (ac && ac.state === 'running') ac.suspend()?.catch?.(() => {});
  } catch {
    // nothing to do
  }
}

// ---------- building blocks ----------

function env(gain, t, attack, hold, release, peak) {
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + attack);
  gain.gain.setValueAtTime(peak, t + attack + hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
}

function voice(type, t, dur) {
  const o = ac.createOscillator();
  o.type = type;
  const g = ac.createGain();
  o.connect(g);
  o.start(t);
  o.stop(t + dur + 0.05);
  track(o);
  return { o, g };
}

function noiseVoice(t, dur) {
  const s = ac.createBufferSource();
  s.buffer = noise;
  s.loop = true;
  const g = ac.createGain();
  s.connect(g);
  s.start(t);
  s.stop(t + dur + 0.05);
  track(s);
  return { s, g };
}

function filter(type, f, q) {
  const b = ac.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  return b;
}

/** A slow wobble on a parameter (vibrato or tremolo): an LFO of `rate` Hz and `depth`. */
function wobble(param, t, dur, rate, depth) {
  const l = ac.createOscillator();
  l.frequency.value = rate;
  const d = ac.createGain();
  d.gain.value = depth;
  l.connect(d).connect(param);
  l.start(t);
  l.stop(t + dur + 0.05);
  track(l);
}

// ---------- the animals ----------

function moo(t) {
  const dur = 1.3;
  const { o, g } = voice('sawtooth', t, dur);
  o.frequency.setValueAtTime(128, t);
  o.frequency.linearRampToValueAtTime(118, t + 0.35);
  o.frequency.linearRampToValueAtTime(96, t + dur);
  wobble(o.frequency, t, dur, 5, 2.5);
  const f = filter('lowpass', 300, 6);
  f.frequency.setValueAtTime(300, t);
  f.frequency.linearRampToValueAtTime(820, t + 0.4);
  f.frequency.linearRampToValueAtTime(520, t + dur);
  env(g, t, 0.18, 0.7, 0.4, 0.5);
  g.connect(f).connect(master);
}

function baa(t) {
  const dur = 0.9;
  const { o, g } = voice('sawtooth', t, dur);
  o.frequency.setValueAtTime(330, t);
  o.frequency.linearRampToValueAtTime(300, t + dur);
  wobble(o.frequency, t, dur, 17, 9);
  const f = filter('bandpass', 1100, 2.2);
  const trem = ac.createGain();
  trem.gain.value = 0.75;
  wobble(trem.gain, t, dur, 17, 0.25);
  env(g, t, 0.06, 0.55, 0.3, 0.5);
  g.connect(f).connect(trem).connect(master);
}

function oink(t) {
  for (const [dt, len] of [[0, 0.17], [0.27, 0.2]]) {
    const s = t + dt;
    const { o, g } = voice('square', s, len);
    o.frequency.setValueAtTime(210, s);
    o.frequency.exponentialRampToValueAtTime(130, s + len);
    const f = filter('bandpass', 620, 3);
    env(g, s, 0.02, len * 0.4, len * 0.6, 0.35);
    g.connect(f).connect(master);
    const n = noiseVoice(s, len);
    const nf = filter('bandpass', 420, 2);
    env(n.g, s, 0.02, len * 0.3, len * 0.6, 0.18);
    n.g.connect(nf).connect(master);
  }
}

function cluck(t) {
  const hits = [0, 0.16, 0.3, 0.42];
  for (const dt of hits) {
    const s = t + dt;
    const { o, g } = voice('triangle', s, 0.08);
    o.frequency.setValueAtTime(760, s);
    o.frequency.exponentialRampToValueAtTime(430, s + 0.07);
    const f = filter('bandpass', 1300, 3);
    env(g, s, 0.005, 0.02, 0.05, 0.45);
    g.connect(f).connect(master);
  }
  const s = t + 0.62;
  const { o, g } = voice('sawtooth', s, 0.32);
  o.frequency.setValueAtTime(620, s);
  o.frequency.linearRampToValueAtTime(880, s + 0.08);
  o.frequency.exponentialRampToValueAtTime(520, s + 0.3);
  const f = filter('bandpass', 1500, 4);
  env(g, s, 0.02, 0.12, 0.18, 0.4);
  g.connect(f).connect(master);
}

function quack(t) {
  for (const dt of [0, 0.32]) {
    const s = t + dt;
    const len = 0.22;
    const { o, g } = voice('sawtooth', s, len);
    o.frequency.setValueAtTime(320, s);
    o.frequency.exponentialRampToValueAtTime(220, s + len);
    const f = filter('bandpass', 1250, 5);
    f.frequency.setValueAtTime(1600, s);
    f.frequency.exponentialRampToValueAtTime(900, s + len);
    env(g, s, 0.012, 0.08, 0.13, 0.6);
    g.connect(f).connect(master);
  }
}

function neigh(t) {
  const dur = 1.15;
  const { o, g } = voice('sawtooth', t, dur);
  o.frequency.setValueAtTime(420, t);
  o.frequency.exponentialRampToValueAtTime(980, t + 0.25);
  o.frequency.exponentialRampToValueAtTime(560, t + dur);
  wobble(o.frequency, t + 0.25, dur - 0.25, 11, 45);
  const f = filter('bandpass', 1700, 2.5);
  env(g, t, 0.05, 0.6, 0.5, 0.42);
  g.connect(f).connect(master);
}

const CALLS = Object.freeze({ koe: moo, schaap: baa, varken: oink, kip: cluck, eend: quack, paard: neigh });
/** How long each call lasts (s), for the replay button's state and the tests. */
export const LENGTHS = Object.freeze({ koe: 1.4, schaap: 1.0, varken: 0.5, kip: 1.0, eend: 0.6, paard: 1.2 });
export const SOUND_ANIMALS = Object.freeze(Object.keys(CALLS));

/** Play an animal's call (stops the one before). Returns whether it plays (false while muted or without audio). */
export function play(animal) {
  if (!ready() || !CALLS[animal]) return false;
  const at = stop(); // a call cut short fades first; the new one starts once the volume is back
  try {
    CALLS[animal](Math.max(at, ac.currentTime + 0.03));
    return true;
  } catch {
    return false;
  }
}
