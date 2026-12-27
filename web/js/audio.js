// All sound effects here are synthesised with the Web Audio API, no sound files. The one set of sound files the app ships
// is Boerderijgeluiden's animal calls (CC0 recordings, web/games/geluiden/sounds/, played by its own sounds.js).
// The context is created on the first touch/click (browsers require a user gesture).

let ac = null;
let master = null;
let noise = null;
let muted = false;
const VOLUME = 0.9;

export function setMuted(m) {
  muted = !!m;
  if (master) master.gain.setTargetAtTime(muted ? 0 : VOLUME, ac.currentTime, 0.02);
}

export function isMuted() {
  return muted;
}

export function unlock() {
  try {
    // iOS (16.4+): ambient, so the ring/silent switch mutes the game sounds and other audio keeps playing
    if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient';
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : VOLUME;
      // soft clipping instead of a compressor: a single pop passes almost untouched (a compressor
      // squashed it to a fifth of full scale), a long chain of overlapping pops cannot clip
      const pre = ac.createGain();
      pre.gain.value = 1 / 3;
      const clip = ac.createWaveShaper();
      clip.curve = softClipCurve();
      clip.oversample = '2x';
      master.connect(pre).connect(clip).connect(ac.destination);
      noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 1), ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    // WebKit also has 'interrupted' (a call, Siri): resume from anything that is not running
    if (ac.state !== 'running') ac.resume().catch?.(() => {});
  } catch {
    ac = null;
  }
}

const on = () => ac && !muted;

/** tanh over the shaper's [-1, 1] input, which `pre` maps from [-3, 3]. */
export function softClipCurve(n = 2048) {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) c[i] = Math.tanh(((i / (n - 1)) * 2 - 1) * 3);
  return c;
}

/**
 * Keeps many pops close together from turning into noise: a sound is let through only when at
 * least `gap` seconds have passed since the last one that was let through. Pure, so it is tested.
 */
export function makeLimiter() {
  let last = -Infinity;
  return (now, gap) => {
    if (now - last < gap) return false;
    last = now;
    return true;
  };
}
const popGate = makeLimiter();

// Fast attack, then a natural exponential fade that is still about -30 dB after `decay` seconds
// (a ramp straight down to silence made sounds only ~1/3 of their length audible).
const TAIL = 1.5; // sources stop at attack + decay * TAIL, when the fade is about -50 dB
function env(g, t, peak, attack, decay) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.setTargetAtTime(0.0001, t + attack, decay / 4);
}

function tone(type, f0, f1, t, dur, peak, attack = 0.004) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, peak, attack, dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + attack + dur * TAIL + 0.02);
}

function hiss(t, dur, peak, filterType, f0, f1, q = 1) {
  const src = ac.createBufferSource();
  src.buffer = noise;
  const f = ac.createBiquadFilter();
  f.type = filterType;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain();
  env(g, t, peak, 0.002, dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * 0.5, dur * TAIL + 0.02);
}

/**
 * A bubble pop. `i` is the position in a chain: later pops climb a little in pitch. `gap` is the
 * shortest time (s) since the previous pop; closer pops are skipped (falling bubbles use a long
 * gap so a lost level does not turn into a hailstorm).
 * The pitch sits around 0.5-1.5 kHz so small phone speakers still carry it.
 */
export function pop(i = 0, vol = 1, gap = 0.03) {
  if (!on() || !popGate(ac.currentTime, gap)) return;
  const t = ac.currentTime + 0.005;
  const f = 640 * 2 ** ((Math.random() - 0.5) * 0.4) * 2 ** (Math.min(i, 12) * 0.06);
  tone('sine', f * 0.75, f * 2, t, 0.11, 0.75 * vol, 0.003); // the "blop" sweeping up
  tone('triangle', f * 1.5, f * 3, t, 0.06, 0.22 * vol, 0.002); // brightness for small speakers
  hiss(t, 0.05, 0.35 * vol, 'bandpass', f * 4.5, f * 2.5, 1.3); // the film snapping
}

export function stick() {
  if (!on()) return;
  const t = ac.currentTime + 0.005;
  tone('sine', 420, 220, t, 0.09, 0.4);
}

export function shoot() {
  if (!on()) return;
  const t = ac.currentTime + 0.005;
  hiss(t, 0.14, 0.5, 'bandpass', 700, 2600, 0.9);
  tone('sine', 380, 760, t, 0.1, 0.25);
}

export function tick() {
  if (!on()) return;
  tone('triangle', 1100, 820, ac.currentTime + 0.003, 0.06, 0.3);
}

export function bounce() {
  if (!on()) return;
  tone('sine', 320, 170, ac.currentTime + 0.003, 0.09, 0.22);
}

export function lid() {
  if (!on()) return;
  const t = ac.currentTime + 0.005;
  tone('triangle', 150, 110, t, 0.18, 0.25);
  tone('triangle', 110, 80, t + 0.12, 0.22, 0.22);
}

export function click() {
  if (!on()) return;
  tone('sine', 660, 880, ac.currentTime + 0.003, 0.05, 0.12);
}

export function win() {
  if (!on()) return;
  const t = ac.currentTime + 0.02;
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone('triangle', f, f, t + i * 0.1, 0.35, 0.18));
}

export function lose() {
  if (!on()) return;
  const t = ac.currentTime + 0.02;
  [392, 329.63, 261.63].forEach((f, i) => tone('sine', f, f * 0.97, t + i * 0.16, 0.3, 0.16));
}

// Dogudoku: a soft, cartoon "woof" (a buzzy tone through a vowel-like filter, falling in pitch).
function bark(t, f0, f1, dur, peak) {
  const o = ac.createOscillator();
  const f = ac.createBiquadFilter();
  const lp = ac.createBiquadFilter();
  const g = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  f.type = 'bandpass';
  f.Q.value = 1.6;
  f.frequency.setValueAtTime(1100, t);
  f.frequency.exponentialRampToValueAtTime(650, t + dur);
  lp.type = 'lowpass';
  lp.frequency.value = 2400;
  env(g, t, peak, 0.012, dur);
  o.connect(f).connect(lp).connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.012 + dur * TAIL + 0.02);
  hiss(t, dur * 0.6, peak * 0.35, 'bandpass', 900, 600, 1.2);
}

/** A puppy placed: one tiny, high yip. */
export function yip() {
  if (!on()) return;
  bark(ac.currentTime + 0.005, 950, 640, 0.07, 0.16);
}

/** A puzzle solved: "woof woof", quiet and friendly. */
export function woof() {
  if (!on()) return;
  const t = ac.currentTime + 0.02;
  bark(t, 520, 300, 0.14, 0.3);
  bark(t + 0.24, 600, 330, 0.13, 0.26);
  [784, 988, 1175].forEach((f, i) => tone('triangle', f, f, t + 0.5 + i * 0.09, 0.25, 0.1));
}

// Picturedoku: every picture has its own soft note (a pentatonic scale, so any mix sounds friendly).
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];

/** A picture placed: a short, soft bell note for picture v (1..9, higher wraps round). */
export function plink(v = 1) {
  if (!on()) return;
  // a whole note number: PENTA[0.1] is undefined, and a non-finite frequency throws in the browser
  const k = Number.isFinite(Number(v)) ? Math.max(1, Math.round(Number(v))) : 1;
  const f = PENTA[(k - 1) % PENTA.length];
  const t = ac.currentTime + 0.004;
  tone('sine', f, f, t, 0.22, 0.16);
  tone('triangle', f * 2, f * 2, t, 0.12, 0.04);
}

/** A puzzle solved: a gentle rising chime. */
export function chime() {
  if (!on()) return;
  const t = ac.currentTime + 0.02;
  [659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
    tone('sine', f, f, t + i * 0.11, 0.5, 0.14);
    tone('triangle', f * 2, f * 2, t + i * 0.11, 0.25, 0.035);
  });
}

// Vier op een rij: a token landing in its hole. `depth` 0..1 (top..bottom row): lower holes sound a
// little deeper, like a longer fall.
export function thud(depth = 1) {
  if (!on()) return;
  const t = ac.currentTime + 0.004;
  const f = 330 - depth * 90;
  tone('sine', f, f * 0.55, t, 0.12, 0.42, 0.003); // the "tok"
  tone('triangle', f * 2.2, f * 1.4, t, 0.05, 0.12, 0.002); // a bit of click for small speakers
  tone('sine', f * 0.9, f * 0.6, t + 0.09, 0.07, 0.12, 0.003); // the little bounce
}

// Slangetje: a soft double "munch" for a right bite (two little chomps), and a gentle "boop" for a
// wrong one (never a harsh buzzer).
export function munch() {
  if (!on()) return;
  const t = ac.currentTime + 0.005;
  for (const k of [0, 0.09]) {
    tone('triangle', 280, 170, t + k, 0.06, 0.32, 0.002);
    hiss(t + k, 0.045, 0.22, 'bandpass', 1900, 1200, 1.2);
  }
}

// Tafels › Blikjes spuiten: the toy squirter's soft "pssht" of water, and the splash with the tin can's light "tonk"
// as it is hit, and its "klonk" as it lands on the grass (our own synthesised sounds; never a bang).
export function squirt() {
  if (!on()) return;
  const t = ac.currentTime + 0.005;
  hiss(t, 0.32, 0.32, 'lowpass', 2600, 900, 0.8);
  hiss(t, 0.18, 0.14, 'bandpass', 3400, 2200, 1.4);
}

export function splash() {
  if (!on()) return;
  const t = ac.currentTime + 0.005;
  hiss(t, 0.22, 0.3, 'bandpass', 1500, 600, 0.9); // the water
  tone('triangle', 880, 700, t + 0.02, 0.16, 0.16, 0.002); // the tin
  tone('sine', 1320, 1180, t + 0.02, 0.12, 0.06, 0.002);
}

/** The tin can landing on the grass, a hollow "klonk" (`v` 0..1: softer for the bounce after it). */
export function canLand(v = 1) {
  if (!on()) return;
  const t = ac.currentTime + 0.004;
  tone('triangle', 520, 360, t, 0.16, 0.34 * v, 0.002); // the tin
  tone('sine', 1180, 940, t, 0.1, 0.1 * v, 0.002); // its ring
  tone('sine', 190, 120, t, 0.12, 0.3 * v, 0.003); // the thump on the ground
}

export function boop() {
  if (!on()) return;
  const t = ac.currentTime + 0.005;
  tone('sine', 380, 250, t, 0.22, 0.26, 0.012);
}

// Klok kijken: a soft wooden "tick" and "tock" while a hand turns (alternating, like a real
// clock), rate-limited so a fast spin does not rattle.
const tickGate = makeLimiter();
export function ticktock(i = 0) {
  if (!on() || !tickGate(ac.currentTime, 0.045)) return;
  const t = ac.currentTime + 0.003;
  const f = i % 2 ? 1250 : 1650;
  tone('sine', f, f * 0.8, t, 0.035, 0.12, 0.002);
  hiss(t, 0.02, 0.06, 'bandpass', f * 1.6, f * 1.2, 2);
}

// Klok kijken, Wekker zetten: the alarm clock rings, friendly: two soft "tring" bursts of a small
// bell (quick little strikes of two notes a third apart), never a harsh buzzer, about a second.
export function alarmBell() {
  if (!on()) return;
  const t = ac.currentTime + 0.01;
  for (const burst of [0, 0.55]) {
    for (let k = 0; k < 5; k++) {
      const f = k % 2 ? 1318.51 : 1046.5;
      const at = t + burst + k * 0.07;
      tone('sine', f, f, at, 0.16, 0.1, 0.002);
      tone('triangle', f * 2, f * 2, at, 0.05, 0.02, 0.001);
    }
  }
}

// Piano: a toy-piano / marimba note at `f` Hz. A struck sine with a quick bright overtone (the
// mallet), a fourth partial that dies fast (the wooden "tok") and a soft body; about a second of
// tail. No limiter: two fingers may press two keys at the same moment.
export function pianoNote(f, vol = 1) {
  if (!on() || !(f > 0)) return;
  const t = ac.currentTime + 0.004;
  tone('sine', f, f, t, 1.1, 0.5 * vol, 0.003); // the note itself
  tone('triangle', f, f, t, 0.5, 0.12 * vol, 0.003); // body for small speakers
  tone('sine', f * 2, f * 2, t, 0.35, 0.12 * vol, 0.002); // the octave, like a struck rod
  tone('sine', f * 3.98, f * 3.98, t, 0.09, 0.1 * vol, 0.001); // the marimba overtone, short
  hiss(t, 0.018, 0.06 * vol, 'bandpass', f * 3, f * 2.5, 2); // the mallet touching the key
}

// Rusttafel: soft sounds for calm play where every touch answers (docs/games/rusttafel.md). One calm scale (C major
// pentatonic over two octaves, low), so any order of notes sounds fine; a slow attack (never a click), a long soft tail;
// at most CALM_VOICES sounding at once and at least CALM_GAP between two, so many hands on one tablet stay a soft hum,
// never a din (the design's soft audio limiter). The sand's "shhh" is filtered noise, quiet.
export const CALM_SCALE = Object.freeze([261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880]);
export const CALM_VOICES = 6;
const CALM_GAP = 0.07;
const calmGate = makeLimiter();
let calmEnds = [];
/** Whether one more calm sound may start at `now` (s): the voice cap and the gap. Pure on its arguments, so it is tested. */
export function calmRoom(ends, now, cap = CALM_VOICES) {
  return ends.filter((e) => e > now).length < cap;
}
function calmStart(now, dur) {
  calmEnds = calmEnds.filter((e) => e > now);
  if (!calmRoom(calmEnds, now) || !calmGate(now, CALM_GAP)) return false;
  calmEnds.push(now + dur);
  return true;
}

/** A soft note of the calm scale (step 0-9, wrapped), `vol` 0..1, about `dur` seconds of tail. */
export function calmNote(step = 0, vol = 1, dur = 1.6) {
  if (!on()) return;
  const k = Number.isFinite(Number(step)) ? Math.round(Number(step)) : 0;
  const f = CALM_SCALE[((k % CALM_SCALE.length) + CALM_SCALE.length) % CALM_SCALE.length];
  const t = ac.currentTime + 0.01;
  if (!calmStart(t, dur)) return;
  tone('sine', f, f, t, dur, 0.13 * vol, 0.06);
  tone('triangle', f * 2, f * 2, t, dur * 0.4, 0.02 * vol, 0.05);
}

/** Three notes of the scale together, softly (Lichtjes: the lights drifting apart). */
export function calmChord(step = 0, vol = 1) {
  if (!on()) return;
  const t = ac.currentTime + 0.01;
  if (!calmStart(t, 2.2)) return;
  for (const [d, k] of [[0, 1], [2, 0.8], [4, 0.6]]) {
    const n = step + d;
    const f = CALM_SCALE[((n % CALM_SCALE.length) + CALM_SCALE.length) % CALM_SCALE.length];
    tone('sine', f, f, t + d * 0.04, 2.2, 0.07 * vol * k, 0.12);
  }
}

/** The sand's soft "shhh" (`vol` 0..1): a short breath of filtered noise. */
export function shh(vol = 1) {
  if (!on()) return;
  const t = ac.currentTime + 0.01;
  if (!calmStart(t, 0.35)) return;
  hiss(t, 0.35, 0.07 * vol, 'bandpass', 2400, 1500, 0.7);
}

// Flipperkast (Pinball): our own soft table sounds, never an arcade's bells, buzzers or rattles. Each table sounds like
// itself (`fkTable`): the garden soft wood with a little chime, the sea water and bubbles, space a soft synth. A flipper's
// own click is softer than the ball meeting it (the ball is what matters; tests/flipperkast-sound.test.js). A bumper's
// note per bumper, a slingshot's twang, a star that starts to shine (a bell that climbs with every star), the spring
// letting go, and a cheerful "hop" when the next ball is there. All of them follow the sound setting (`on`).
const boingGate = makeLimiter();
let fkLook = 'tuin';
/** The table whose sounds play: 'tuin', 'zee' or 'ruimte' (anything else: the garden). */
export function fkTable(name) {
  fkLook = name === 'zee' || name === 'ruimte' ? name : 'tuin';
}

export function flipTok() {
  if (!on()) return;
  const t = ac.currentTime + 0.003;
  if (fkLook === 'zee') tone('sine', 240, 340, t, 0.04, 0.06, 0.003); // a small low bubble
  else if (fkLook === 'ruimte') {
    tone('sine', 170, 120, t, 0.04, 0.055, 0.002); // a soft synth thump
    tone('triangle', 340, 340, t, 0.02, 0.015, 0.002);
  } else {
    tone('triangle', 200, 140, t, 0.04, 0.06, 0.002); // soft wood
    hiss(t, 0.02, 0.025, 'bandpass', 1100, 800, 1.6);
  }
}

export function bumperBoing(i = 0) {
  if (!on() || !boingGate(ac.currentTime, 0.05)) return;
  const f = [392, 440, 523.25, 587.33][Math.abs(Math.round(Number(i) || 0)) % 4];
  const t = ac.currentTime + 0.003;
  if (fkLook === 'zee') {
    // a bubble's "blop" (a note sweeping up), and a smaller one just after
    tone('sine', f * 0.8, f * 1.9, t, 0.12, 0.2, 0.003);
    tone('sine', f * 1.3, f * 2.6, t + 0.05, 0.07, 0.07, 0.003);
  } else if (fkLook === 'ruimte') {
    // a soft synth pluck: two notes a hair apart, a low one under them
    tone('triangle', f, f * 0.98, t, 0.22, 0.13, 0.006);
    tone('triangle', f * 1.005, f * 0.985, t, 0.22, 0.06, 0.006);
    tone('sine', f / 2, f / 2, t, 0.2, 0.08, 0.008);
  } else {
    // a little wooden block, and a chime ringing on after it
    tone('sine', f, f * 0.94, t, 0.06, 0.18, 0.002);
    tone('triangle', f * 2, f * 1.9, t, 0.03, 0.04, 0.001);
    tone('sine', f * 2.76, f * 2.76, t + 0.01, 0.45, 0.035, 0.004);
    tone('sine', f * 5.4, f * 5.4, t + 0.01, 0.3, 0.015, 0.004);
  }
}

export function slingBoing() {
  if (!on()) return;
  const t = ac.currentTime + 0.003;
  if (fkLook === 'zee') {
    hiss(t, 0.12, 0.09, 'bandpass', 1300, 600, 0.9); // a little splash
    tone('sine', 300, 520, t, 0.06, 0.08, 0.003);
  } else if (fkLook === 'ruimte') {
    tone('sine', 300, 620, t, 0.07, 0.11, 0.003); // a soft synth "bwip"
    tone('triangle', 600, 900, t, 0.04, 0.03, 0.002);
  } else {
    tone('triangle', 520, 380, t, 0.07, 0.12, 0.002); // a wooden twang
    tone('sine', 260, 210, t, 0.06, 0.08, 0.002);
  }
}

/** Flipperkast: the spring's ratchet, a spinner turning, the lanes' lights moving: a quiet tick in the table's own sound. */
const fkTickGate = makeLimiter();
export function fkTick() {
  if (!on() || !fkTickGate(ac.currentTime, 0.045)) return;
  const t = ac.currentTime + 0.003;
  if (fkLook === 'zee') tone('sine', 1400, 1900, t, 0.025, 0.04, 0.002); // a tiny bubble
  else if (fkLook === 'ruimte') tone('triangle', 1600, 1600, t, 0.025, 0.035, 0.002); // a soft blip
  else tone('triangle', 1100, 820, t, 0.03, 0.045, 0.002); // a small wooden tick
}

/**
 * Flipperkast, the sea and space: a light added to the ring round the hole (a small note, higher with each light), and
 * the ring full, the hole sending its gift (bubbles rising; a little run of synth notes up).
 */
export function chargePip(n = 1, delay = 0.07) {
  if (!on()) return;
  const k = Math.max(0, Math.min(CALM_SCALE.length - 1, Math.round(Number(n) || 0)));
  const f = CALM_SCALE[k] * 2;
  const t = ac.currentTime + Math.max(0.004, Number(delay) || 0); // (by default just after the bumper's own note: a call and its answer)
  if (fkLook === 'zee') tone('sine', f * 0.7, f * 1.1, t, 0.06, 0.05, 0.003);
  else tone('triangle', f, f, t, 0.08, 0.04, 0.004);
}

export function chargeGo() {
  if (!on()) return;
  const t = ac.currentTime + 0.01;
  if (fkLook === 'zee') {
    [523.25, 659.25, 783.99].forEach((f, i) => tone('sine', f * 0.8, f * 1.6, t + i * 0.09, 0.1, 0.09, 0.003));
  } else {
    [392, 523.25, 659.25, 783.99].forEach((f, i) => tone('triangle', f, f, t + i * 0.07, 0.22, 0.07, 0.006));
  }
}

export function starShine(n = 1) {
  if (!on()) return;
  const k = Math.max(0, Math.min(CALM_SCALE.length - 2, Math.round(Number(n) || 0)));
  const t = ac.currentTime + 0.01;
  tone('sine', CALM_SCALE[k], CALM_SCALE[k], t, 0.4, 0.15);
  tone('sine', CALM_SCALE[k + 1] * 2, CALM_SCALE[k + 1] * 2, t + 0.09, 0.5, 0.09);
  if (fkLook === 'zee') tone('sine', CALM_SCALE[k] * 1.5, CALM_SCALE[k] * 3, t + 0.02, 0.1, 0.05, 0.003); // a bubble under the bell
  else if (fkLook === 'ruimte') tone('triangle', CALM_SCALE[k] / 2, CALM_SCALE[k] / 2, t, 0.6, 0.05, 0.03); // a soft synth pad under it
  else tone('triangle', CALM_SCALE[k + 1] * 4, CALM_SCALE[k + 1] * 4, t + 0.09, 0.2, 0.02);
}

export function springGo(p = 0.5) {
  if (!on()) return;
  const q = Math.max(0, Math.min(1, Number(p) || 0));
  const t = ac.currentTime + 0.004;
  hiss(t, 0.16, 0.16 + q * 0.14, 'bandpass', 500, 1800 + q * 900, 1);
  tone('sine', 300, 520 + q * 200, t, 0.1, 0.12);
}

export function ballHome() {
  if (!on()) return;
  const t = ac.currentTime + 0.01;
  tone('sine', 392, 392, t, 0.16, 0.15);
  tone('sine', 523.25, 523.25, t + 0.12, 0.24, 0.15);
}

/** Flipperkast: the ball dropping into the hole (a soft round "plop"), popping out again, a wall's light wooden tap. */
export function holeGulp() {
  if (!on()) return;
  const t = ac.currentTime + 0.004;
  tone('sine', 520, 180, t, 0.16, 0.22, 0.004);
  tone('sine', 260, 140, t + 0.05, 0.12, 0.12, 0.004);
}

export function holePop() {
  if (!on()) return;
  const t = ac.currentTime + 0.004;
  tone('sine', 220, 660, t, 0.12, 0.2, 0.003);
  hiss(t, 0.06, 0.06, 'bandpass', 1600, 2600, 1.4);
}

const tapGate = makeLimiter();
export function wallTap(v = 1) {
  if (!on() || !tapGate(ac.currentTime, 0.08)) return;
  const q = Math.max(0.2, Math.min(1, Number(v) || 0));
  const t = ac.currentTime + 0.003;
  if (fkLook === 'zee') tone('sine', 900, 1300, t, 0.03, 0.07 * q, 0.002); // a drip
  else if (fkLook === 'ruimte') tone('sine', 620, 520, t, 0.03, 0.07 * q, 0.002); // a soft tick
  else {
    tone('triangle', 900, 620, t, 0.03, 0.09 * q, 0.002);
    tone('sine', 300, 220, t, 0.04, 0.08 * q, 0.002);
  }
}

/** Flipperkast: a ball the saver caught bouncing back (a bright upward "boing"), and a loop over the top (four soft notes up). */
export function savedBounce() {
  if (!on()) return;
  const t = ac.currentTime + 0.005;
  tone('sine', 330, 880, t, 0.16, 0.2, 0.004);
  tone('triangle', 660, 1320, t + 0.06, 0.1, 0.06, 0.003);
}

export function loopSweep() {
  if (!on()) return;
  const t = ac.currentTime + 0.01;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone('sine', f, f, t + i * 0.07, 0.3, 0.11));
}

/**
 * Flipperkast: a garden flower growing a petal (a small bright "tip", higher with each petal), the skill shot (a
 * little run of bells up), the sea's slide (a soft watery swoosh down), space's rocket ball shooting off (a rising
 * hum). Soft and short, like the others.
 */
export function petalGrow(n = 1) {
  if (!on()) return;
  const k = Math.max(1, Math.min(3, Math.round(Number(n) || 1)));
  const t = ac.currentTime + 0.004;
  tone('sine', 660 + k * 110, 760 + k * 120, t, 0.09, 0.09, 0.003);
}

export function skillShine() {
  if (!on()) return;
  const t = ac.currentTime + 0.01;
  [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => tone('sine', f, f, t + i * 0.06, 0.28, 0.09));
  tone('triangle', 3135.96, 3135.96, t + 0.24, 0.25, 0.02);
}

export function slideWhoosh() {
  if (!on()) return;
  const t = ac.currentTime + 0.005;
  hiss(t, 0.7, 0.07, 'bandpass', 1800, 600, 0.8);
  tone('sine', 520, 260, t + 0.05, 0.6, 0.06);
}

export function rocketGo() {
  if (!on()) return;
  const t = ac.currentTime + 0.005;
  hiss(t, 0.5, 0.08, 'bandpass', 400, 1600, 0.9);
  tone('triangle', 196, 392, t, 0.45, 0.08);
}

/** Flipperkast: a flipper meeting the ball (one crisp, light tap), and the quiet help sending the ball on its way (a soft swoosh up). */
const hitGate = makeLimiter();
export function flipHit() {
  if (!on() || !hitGate(ac.currentTime, 0.06)) return;
  const t = ac.currentTime + 0.002;
  if (fkLook === 'zee') {
    tone('sine', 620, 1150, t, 0.045, 0.11, 0.002); // a water "plip"
    hiss(t, 0.02, 0.03, 'bandpass', 2400, 1800, 1.2);
  } else if (fkLook === 'ruimte') {
    tone('triangle', 880, 860, t, 0.05, 0.1, 0.002); // a soft synth blip
    tone('sine', 1320, 1320, t, 0.03, 0.03, 0.002);
  } else {
    tone('triangle', 1000, 700, t, 0.03, 0.11, 0.001); // a light wooden tap
    tone('sine', 480, 340, t, 0.03, 0.05, 0.002);
  }
}

export function helpAim() {
  if (!on()) return;
  const t = ac.currentTime + 0.005;
  hiss(t, 0.35, 0.05, 'bandpass', 700, 2100, 1);
  tone('sine', 440, 660, t + 0.04, 0.3, 0.05);
}
