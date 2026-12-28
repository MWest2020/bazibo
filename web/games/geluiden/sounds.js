// Boerderijgeluiden's animal calls: real recordings of real animals, one short file per animal in sounds/ (CC0, every
// source, author and change in docs/reference/sound-credits.md). Mark tested the first, synthesised calls on 27 Dec
// 2026: "Farm sounds btw echt vreselijk." Each file is one call, trimmed to about 1-2 s with a short fade in and out,
// cleaned (high-pass, low-pass, a light denoise) and normalised to the same loudness (-16 LUFS, true peak under
// -1.5 dBTP), so no animal is louder than another; mono MP3 at 64 kbps, which every WebView decodes (Ogg is not safe on
// older iOS).
//   koe     moo          schaap  a bleat         varken  two grunts      kip    five clucks (tok tok, no cackle)
//   eend    a few quacks paard   a whinny        hond    two barks       kat    a meow
// The files are the app's own: fetched from its own origin (relative URLs, `connect-src 'self'`) and precached by the
// service worker (sw.js ASSETS), so nothing goes over the network; decoded once with the Web Audio API
// (decodeAudioData, the callback form for older Safari) and played in the game's own audio context. No microphone, no
// speech, no other address.
// The game keeps its own audio context (like Drumstel), but follows the app's sound setting through js/audio.js:
// `unlock()` also unlocks the shell's sound, nothing plays while `isMuted()`, `stop()` silences what still sounds (on
// leaving, in the background, when the sound is turned off). Calm: soft, never loud, never sudden; a soft limiter keeps
// the peaks down.
import * as sfx from '../../js/audio.js';

/** The animal's file, relative to the page (web/index.html), like Voorlezen's clips. */
export const SOUND_BASE = 'games/geluiden/sounds/';
export const FILES = Object.freeze({
  koe: 'koe.mp3',
  schaap: 'schaap.mp3',
  varken: 'varken.mp3',
  kip: 'kip.mp3',
  eend: 'eend.mp3',
  paard: 'paard.mp3',
  hond: 'hond.mp3',
  kat: 'kat.mp3',
});
/** How long each call lasts (s; the files' lengths), for the replay button's state and the tests. */
export const LENGTHS = Object.freeze({ koe: 2.24, schaap: 1.14, varken: 1.8, kip: 0.99, eend: 1.29, paard: 1.79, hond: 0.98, kat: 0.9 });
export const SOUND_ANIMALS = Object.freeze(Object.keys(FILES));
/** A call that was asked for before its file was decoded (the very first tap) still plays when it is, but not later
 *  than this (ms): a call long after the tap would not belong to anything on the screen. */
export const LATE_MS = 1500;

let ac = null;
let master = null;
const VOLUME = 0.5;
let playing = []; // the sources of the sound now (stopped by `stop`; each leaves the list when it ends by itself)
const buffers = new Map(); // animal -> AudioBuffer, decoded once
const loading = new Map(); // animal -> Promise<AudioBuffer>
const broken = new Set(); // animals whose file this browser cannot decode (never tried again)
let asked = 0; // the latest call asked for: a call still loading plays only if nothing was asked (or stopped) since

/** A source joins `playing` and leaves it when it ends (so a fade happens only while something still sounds). */
function track(src) {
  playing.push(src);
  src.onended = () => {
    playing = playing.filter((x) => x !== src);
  };
}

/** Decode a file's bytes: the callback form for older Safari, the promise for the rest. */
function decode(bytes) {
  return new Promise((resolve, reject) => {
    try {
      const p = ac.decodeAudioData(bytes, resolve, reject);
      if (p && typeof p.then === 'function') p.then(resolve, reject);
    } catch (e) {
      reject(e);
    }
  });
}

/** The animal's decoded call: fetched from the app's own files once (a failed fetch is tried again next time). */
function load(animal) {
  if (buffers.has(animal)) return Promise.resolve(buffers.get(animal));
  if (loading.has(animal)) return loading.get(animal);
  const p = globalThis
    .fetch(SOUND_BASE + FILES[animal])
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`geluiden: ${r.status}`))))
    .then((bytes) =>
      decode(bytes).catch((e) => {
        broken.add(animal);
        throw e;
      }),
    )
    .then((buf) => {
      buffers.set(animal, buf);
      loading.delete(animal);
      return buf;
    })
    .catch((e) => {
      loading.delete(animal);
      throw e;
    });
  loading.set(animal, p);
  return p;
}

/** Make (or wake) the audio context and start decoding the calls. Call it in a touch or click handler. */
export function unlock() {
  sfx.unlock();
  try {
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = sfx.isMuted() ? 0 : VOLUME;
      // a soft limiter: the files are already even, this only catches two calls overlapping in a fade
      const limit = ac.createDynamicsCompressor();
      limit.threshold.value = -6;
      limit.knee.value = 6;
      limit.ratio.value = 8;
      limit.attack.value = 0.003;
      limit.release.value = 0.2;
      master.connect(limit).connect(ac.destination);
      // older iOS opens a context's sound only for a source started inside the tap: one silent frame, now
      const wake = ac.createBufferSource();
      wake.buffer = ac.createBuffer(1, 1, ac.sampleRate);
      wake.connect(ac.destination);
      wake.start(0);
    }
    if (ac.state !== 'running') ac.resume()?.catch?.(() => {});
    if (typeof globalThis.fetch === 'function') {
      for (const a of SOUND_ANIMALS) if (!broken.has(a)) load(a).catch(() => {});
    }
  } catch {
    ac = null;
    master = null;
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
 *  just after. A call still loading will not play. Returns the time from which a new sound may start (later only when
 *  there was something to fade). */
export function stop() {
  asked++;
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

/** Start a decoded call at `t` (the file has its own fade in and out: no click at its start or end). */
function start(buf, t, hooks) {
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.connect(master);
  src.start(t);
  track(src);
  hooks.started?.();
}

/** Play an animal's call (stops the one before). Returns whether it was asked for (false while muted, without audio,
 *  or when this browser cannot decode the file). `hooks.started()` runs when the call really starts (at once when its
 *  file is decoded); `hooks.failed()` when it cannot play (the file did not come or does not decode), so the game can
 *  show the shadow instead of a speaker that sounds like nothing. Not decoded yet: it plays as soon as it is, unless
 *  another call was asked for, the sound stopped or `LATE_MS` passed (then neither hook runs). */
export function play(animal, hooks = {}) {
  if (!ready() || !FILES[animal]) return false;
  if (broken.has(animal) || typeof globalThis.fetch !== 'function') {
    hooks.failed?.();
    return false;
  }
  const at = stop(); // a call cut short fades first; the new one starts once the volume is back
  try {
    const buf = buffers.get(animal);
    if (buf) {
      start(buf, Math.max(at, ac.currentTime + 0.03), hooks);
      return true;
    }
    const ticket = asked;
    const since = Date.now();
    load(animal).then(
      (b) => {
        if (ticket !== asked || !ready() || Date.now() - since > LATE_MS) return;
        start(b, ac.currentTime + 0.03, hooks);
      },
      () => {
        if (ticket === asked && ready()) hooks.failed?.();
      },
    );
    return true;
  } catch {
    hooks.failed?.();
    return false;
  }
}
