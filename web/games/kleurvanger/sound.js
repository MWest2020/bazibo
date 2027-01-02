// Acoustic outdoor sound cues for Kleurvanger (Colour Catcher), synthesised with Web Audio:
// no audio files, no network, no microphone. Warm resonant mid-range timbres (marimba, woodblock,
// gathering bell, celebration fanfare) that carry across a garden or park without being shrill.
// Follows the app's sound setting through audio.js (`isMuted`, `softClipCurve`) and sleeps in the background.
import * as sfx from '../../js/audio.js';
import { colourById } from './plan.js';

let ac = null;
let master = null;
let noiseBuf = null;
export const VOLUME = 0.65;

const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

/** Wake or create the Web Audio context (call inside a user tap). */
export function unlock() {
  sfx.unlock();
  try {
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = sfx.isMuted() ? 0 : VOLUME;
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 6;
      comp.ratio.value = 10;
      comp.attack.value = 0.002;
      comp.release.value = 0.18;
      const clip = ac.createWaveShaper();
      clip.curve = sfx.softClipCurve();
      clip.oversample = '2x';
      master.connect(comp).connect(clip).connect(ac.destination);
      noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.15), ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume()?.catch?.(() => {});
    return true;
  } catch {
    ac = null;
    return false;
  }
}

export function followMute() {
  if (master && ac) master.gain.setTargetAtTime(sfx.isMuted() ? 0 : VOLUME, ac.currentTime, 0.02);
}

export function suspend() {
  try {
    if (ac && ac.state === 'running') ac.suspend()?.catch?.(() => {});
  } catch {
    // ignore
  }
}

/** Play one warm wooden marimba bar note at audio time `at`. */
function marimba(midi, at, vol = 0.45, dur = 0.42) {
  if (!ac || !master || sfx.isMuted()) return;
  const f = midiHz(midi);
  const osc = ac.createOscillator();
  const over = ac.createOscillator();
  const g = ac.createGain();
  const og = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(f, at);
  over.type = 'triangle';
  over.frequency.setValueAtTime(f * 4, at); // wooden bar fourth harmonic
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  og.gain.setValueAtTime(0.0001, at);
  og.gain.linearRampToValueAtTime(vol * 0.22, at + 0.005);
  og.gain.exponentialRampToValueAtTime(0.0001, at + dur * 0.28);
  osc.connect(g).connect(master);
  over.connect(og).connect(master);
  osc.start(at);
  over.start(at);
  osc.stop(at + dur + 0.02);
  over.stop(at + dur * 0.32);
}

/** Warm resonant brass/glockenspiel bell tone. */
function bell(midi, at, vol = 0.4, dur = 0.85) {
  if (!ac || !master || sfx.isMuted()) return;
  const f = midiHz(midi);
  for (const [mult, amp, d] of [[1, vol, dur], [2.756, vol * 0.22, dur * 0.45]]) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f * mult, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(amp, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    osc.connect(g).connect(master);
    osc.start(at);
    osc.stop(at + d + 0.02);
  }
}

/** Crisp mid-range wooden block pulse (cuts through outdoor breeze without being harsh). */
export function woodblock(high = false) {
  if (!ac || !master || sfx.isMuted()) return;
  const at = ac.currentTime + 0.01;
  const f = high ? 1040 : 820;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(f * 1.12, at);
  osc.frequency.exponentialRampToValueAtTime(f, at + 0.025);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(0.32, at + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.095);
  osc.connect(g).connect(master);
  osc.start(at);
  osc.stop(at + 0.11);
  if (noiseBuf) {
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(f * 1.5, at);
    bp.Q.value = 5;
    const ng = ac.createGain();
    ng.gain.setValueAtTime(0.14, at);
    ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
    src.connect(bp).connect(ng).connect(master);
    src.start(at);
    src.stop(at + 0.04);
  }
}

/** Intro chime when the round starts ("Klaar?"). */
export function chimeReady() {
  if (!ac || sfx.isMuted()) return;
  const t = ac.currentTime + 0.02;
  marimba(60, t, 0.42, 0.35);
  marimba(64, t + 0.14, 0.44, 0.35);
  marimba(67, t + 0.28, 0.48, 0.5);
}

/** Distinct musical chime for each colour so kids hear the new colour from 15 m away. */
export function chimeColour(colourId) {
  if (!ac || sfx.isMuted()) return;
  const notes = colourById(colourId).notes;
  const t = ac.currentTime + 0.02;
  notes.forEach((n, i) => marimba(n, t + i * 0.11, 0.48, 0.52));
  bell(notes[2] + 12, t + 0.26, 0.26, 0.75);
}

/** Warm gathering bell signalling everyone to come back to the bench. */
export function gatherBell() {
  if (!ac || sfx.isMuted()) return;
  const t = ac.currentTime + 0.02;
  bell(79, t, 0.42, 0.7);
  bell(72, t + 0.22, 0.44, 0.9);
}

/** Cheerful celebration melody at the end of a round (no winners/losers). */
export function fanfare() {
  if (!ac || sfx.isMuted()) return;
  const t = ac.currentTime + 0.02;
  [60, 64, 67, 72, 76].forEach((n, i) => marimba(n, t + i * 0.11, 0.46, 0.45));
  bell(84, t + 0.52, 0.42, 1.1);
}

/** Sample sound for the menu's pre-round sound check button. */
export function testSound() {
  if (!unlock() || !ac || sfx.isMuted()) return false;
  const t = ac.currentTime + 0.02;
  marimba(64, t, 0.46, 0.35);
  marimba(67, t + 0.13, 0.48, 0.35);
  bell(76, t + 0.28, 0.4, 0.7);
  return true;
}
