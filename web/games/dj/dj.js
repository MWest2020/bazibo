// DJ-set (Mark, 1 Dec 2026: "Djset"): a kids' DJ desk. Four rows of pads (beat, bass, melody, fun
// sounds), three loops each; a tap switches a loop on (the same pad again: off; another pad of the
// row: that one instead) on the next half beat, so everything stays in step on one tempo. Every
// track has its own volume slider, and a tempo slider (a turtle and a hare) sets the speed for all.
// "Opnemen" records the set (the mix at the start and every change after it, by beat); the record
// sign plays it back. The set is kept on the device only (`games.dj.set`), never sent anywhere.
//
// The loops and the mix are pure (mix.js), the clock in js/beat.js, the sound in js/music.js
// (synthesised, kid-safe loud, follows the sound setting). Nothing to win or lose, no timers on
// screen, no voice. Everything stops when the child leaves and when the app goes to the background
// (a recording is kept up to there).
import { meta } from './meta.js';
import { TRACK_IDS, LOOPS_PER_TRACK, MIN_BPM, MAX_BPM, START_BPM, VOLUME_STEPS, MAX_SET_BEATS, emptyMix, anyOn, tapLoop, switchLoop, setVolume, mixEvents, newSet, record, endSet, setText, parseSet, startMix, playSet } from './mix.js';
import { TRACK_LOOK, trackSvg, padSvg, turtleSvg, hareSvg, recSvg, setSvg, recordSvg, fxSvg, KEY_COLOURS } from './art.js';
import { angleOf, deltaAngle, scratchRate, smooth, FX, KEYS, fillEvents, TURN_BEATS, keySound, keyNote, crossfade, FADER_START } from './scratch.js';
import { clampBpm, nextOnGrid } from '../../js/beat.js';
import * as music from '../../js/music.js';
import * as store from '../../js/storage.js';
import { uiScale } from '../../js/groot.js';

const $ = (sel) => document.querySelector(sel);
const LOCK = '<path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/>';
const OFF = '<path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/>';

/** A slider of our own (role slider): big thumb, any direction (it lies along its longer side). */
function makeSlider({ cls, min, max, value, onInput, onEnd = () => {} }) {
  const el = document.createElement('div');
  el.className = `dj-slider ${cls}`;
  el.tabIndex = 0;
  el.setAttribute('role', 'slider');
  el.setAttribute('aria-valuemin', String(min));
  el.setAttribute('aria-valuemax', String(max));
  el.innerHTML = '<span class="sl-track"><span class="sl-fill"></span></span><span class="sl-thumb"></span>';
  let v = value;
  const show = () => {
    el.style.setProperty('--sl-pos', String((v - min) / (max - min)));
    el.setAttribute('aria-valuenow', String(v));
  };
  const set = (n, user = true) => {
    const nv = Math.max(min, Math.min(max, Math.round(n)));
    if (nv === v) return;
    v = nv;
    show();
    if (user) onInput(v);
  };
  const fromPoint = (e) => {
    const r = el.getBoundingClientRect();
    const across = r.width >= r.height;
    const thumb = 44;
    const f = across ? (e.clientX - r.left - thumb / 2) / Math.max(1, r.width - thumb) : 1 - (e.clientY - r.top - thumb / 2) / Math.max(1, r.height - thumb);
    set(min + Math.max(0, Math.min(1, f)) * (max - min));
  };
  let held = null;
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    music.unlock();
    held = e.pointerId;
    el.setPointerCapture?.(e.pointerId);
    el.classList.add('held');
    fromPoint(e);
  });
  el.addEventListener('pointermove', (e) => {
    if (held === e.pointerId) fromPoint(e);
  });
  const lift = (e) => {
    if (held !== e.pointerId) return;
    held = null;
    el.classList.remove('held');
    onEnd(v);
  };
  el.addEventListener('pointerup', lift);
  el.addEventListener('pointercancel', lift);
  el.addEventListener('keydown', (e) => {
    const big = Math.max(1, Math.round((max - min) / 10));
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: big, PageDown: -big }[e.key];
    if (d) {
      e.preventDefault();
      set(v + d);
      onEnd(v);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      set(e.key === 'Home' ? min : max);
      onEnd(v);
    }
  });
  show();
  return { el, get: () => v, set: (n) => set(n, false) };
}

export function createDj(shell) {
  const { t, tap } = shell;
  const onScreen = () => $('#screen-dj').classList.contains('active');
  const locked = (n) => meta.isLocked(n, shell.unlock.owned);
  const savedSet = () => parseSet(store.loadGameOption(meta.id, 'set', null));

  let mix = emptyMix();
  let bpm = clampBpm(store.loadGameOption(meta.id, 'bpm', START_BPM), MIN_BPM, MAX_BPM);
  let mode = 'live'; // live | set (playing a recorded set back)
  let rec = null; // { set, at } while recording
  let playback = null; // { set, at } while a set plays
  let line = null; // the status line's key (null: what to do)
  let beatsShown = 0;
  const timers = new Set();
  const player = music.createPlayer({
    events: (from, to) => {
      if (mode === 'set' && playback) {
        const r = playSet(playback.set, mix, playback.at, from, to);
        mix = r.mix;
        for (const c of r.changes) at(c.beat, () => showChange(c));
        if (r.bpm) {
          bpm = r.bpm;
          player.setBpm(bpm);
        }
        if (r.ended) at(playback.at + playback.set.length / 4, () => stopSet(true));
        return r.notes;
      }
      return mixEvents(mix, from, to);
    },
    onBeat: (b, when) => later(Math.max(0, (when - music.now()) * 1000), () => showBeat(b)),
    onTick: (from, to) => {
      if (rec && to - rec.at >= MAX_SET_BEATS) stopRecording();
    },
  });

  // the crossfader (Mark: "ik mis een fader"): the loops on one side, the record and the pads on the other
  let fader = FADER_START;
  function setTrackVolume(tr, vol) {
    music.setVolume(tr, (vol / VOLUME_STEPS) * crossfade(fader).loops);
  }
  function applyVolumes() {
    for (const tr of TRACK_IDS) setTrackVolume(tr, mix[tr].vol);
    music.setVolume('fx', crossfade(fader).fx);
  }

  function later(ms, fn) {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  }
  function at(beat, fn) {
    const when = player.timeOf(beat);
    later(when === null ? 0 : Math.max(0, (when - music.now()) * 1000), fn);
  }
  function clearTimers() {
    for (const id of timers) clearTimeout(id);
    timers.clear();
  }

  // ---------- the desk ----------

  const deck = $('#dj-deck');
  const pads = {}; // `${track}${n}` -> button
  const volumes = {};
  const heads = {};
  for (const tr of TRACK_IDS) {
    const row = document.createElement('div');
    row.className = `dj-track dj-${tr}`;
    row.dataset.track = tr;
    row.style.setProperty('--dj-pad', TRACK_LOOK[tr].pad);
    row.style.setProperty('--dj-edge', TRACK_LOOK[tr].edge);
    const head = document.createElement('span');
    head.className = 'dj-head';
    head.setAttribute('role', 'img');
    head.innerHTML = trackSvg(tr);
    heads[tr] = head;
    row.appendChild(head);
    for (let n = 1; n <= LOOPS_PER_TRACK; n++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn dj-pad';
      b.dataset.track = tr;
      b.dataset.n = String(n);
      b.addEventListener('click', () => padTap(tr, n));
      pads[`${tr}${n}`] = b;
      row.appendChild(b);
    }
    const s = makeSlider({ cls: 'dj-vol', min: 0, max: VOLUME_STEPS, value: mix[tr].vol, onInput: (v) => volumeTo(tr, v) });
    volumes[tr] = s;
    row.appendChild(s.el);
    deck.appendChild(row);
  }
  const tempo = makeSlider({ cls: 'dj-tempo', min: MIN_BPM, max: MAX_BPM, value: bpm, onInput: (v) => tempoTo(v), onEnd: () => saveBpm() });
  $('#dj-tempo-box').append(tempo.el);
  $('#dj-slow').innerHTML = turtleSvg();
  $('#dj-fast').innerHTML = hareSvg();

  function renderPads() {
    for (const tr of TRACK_IDS) {
      heads[tr].setAttribute('aria-label', t(`dj.track.${tr}`));
      for (let n = 1; n <= LOOPS_PER_TRACK; n++) {
        const b = pads[`${tr}${n}`];
        const isLocked = locked(n);
        b.classList.toggle('locked', isLocked);
        b.classList.toggle('on', mix[tr].n === n);
        b.setAttribute('aria-pressed', String(mix[tr].n === n));
        b.innerHTML = `${padSvg(tr, n)}${isLocked ? `<svg class="lock" viewBox="0 0 24 24" aria-hidden="true">${LOCK}</svg>` : ''}`;
        const name = t(`dj.track.${tr}`);
        b.setAttribute('aria-label', isLocked ? t('dj.padLocked', { track: name, n }) : t('dj.pad', { track: name, n }));
      }
      volumes[tr].el.setAttribute('aria-label', t('dj.volume', { track: t(`dj.track.${tr}`) }));
      volumes[tr].set(mix[tr].vol);
    }
    tempo.set(bpm);
    tempo.el.setAttribute('aria-label', t('dj.tempo'));
    $('#dj-slow').setAttribute('aria-label', t('dj.slow'));
    $('#dj-fast').setAttribute('aria-label', t('dj.fast'));
    deck.setAttribute('aria-label', t('dj.deck'));
  }

  function renderBar() {
    const recBtn = $('#dj-rec');
    recBtn.innerHTML = recSvg(!!rec);
    recBtn.setAttribute('aria-label', t(rec ? 'dj.recordStop' : 'dj.record'));
    recBtn.setAttribute('aria-pressed', String(!!rec));
    recBtn.classList.toggle('recording', !!rec);
    const setBtn = $('#dj-set');
    const has = !!savedSet();
    setBtn.innerHTML = setSvg(mode === 'set');
    setBtn.setAttribute('aria-label', t(mode === 'set' ? 'dj.stopSet' : has ? 'dj.playSet' : 'dj.noSet'));
    setBtn.setAttribute('aria-pressed', String(mode === 'set'));
    setBtn.classList.toggle('empty', !has);
    const off = $('#dj-off');
    off.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${OFF}</svg>`;
    off.setAttribute('aria-label', t('dj.stopAll'));
    const lead = $('#screen-dj').dataset.view === 'record' ? 'dj.scratchLead' : 'dj.lead';
    $('#dj-status').textContent = t(rec ? 'dj.recording' : mode === 'set' ? 'dj.playing' : line || lead);
    $('#dj-muted').hidden = !shell.isMuted();
    $('#screen-dj').dataset.mode = rec ? 'rec' : mode;
  }

  function render() {
    renderPads();
    renderBar();
    layout();
  }

  /**
   * The pads as big as fit (48 to 84 px): in a column per track, under the sign and above the
   * volume slider (at least MIN_SLIDER tall); on short sideways phones in a row per track.
   */
  const MIN_SLIDER = 96;
  function layout() {
    if (!onScreen()) return;
    const cs = getComputedStyle(deck);
    const w = deck.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = deck.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    if (w <= 0 || h <= 0) return;
    const rows = cs.gridTemplateRows.split(' ').length > 1 && cs.gridTemplateColumns.split(' ').length === 1;
    const head = heads.beat.offsetParent ? heads.beat.offsetHeight : 0;
    const k = uiScale(); // larger on a classroom display (js/groot.js)
    let size;
    if (rows) size = Math.min(64 * k, (h - 3 * 4) / 4, (w - (heads.beat.offsetParent ? heads.beat.offsetWidth : 0) - 4 * (parseFloat(getComputedStyle(heads.beat.parentElement).columnGap) || 8) - 100 * k) / 3); // the volume slider keeps 100 px
    else size = Math.min(84 * k, (w - 3 * 8) / 4, (h - head - (head ? 4 : 3) * 8 - MIN_SLIDER) / 3);
    deck.style.setProperty('--dj-size', `${Math.max(48 * k, Math.floor(size))}px`);
  }
  window.addEventListener('resize', () => {
    if (onScreen()) layout();
  });

  function showBeat(b) {
    beatsShown++;
    turnOnBeat();
    const dots = $('#dj-beat').children;
    const k = ((b % 4) + 4) % 4;
    [...dots].forEach((d, i) => d.classList.toggle('on', i === k));
    for (const tr of TRACK_IDS) {
      const n = mix[tr].n;
      if (!n) continue;
      const p = pads[`${tr}${n}`];
      p.classList.remove('pulse');
      void p.offsetWidth;
      p.classList.add('pulse');
    }
  }

  /** A change of a set reaches the speakers: the pads and the sliders follow it. */
  function showChange(c) {
    if (c.kind === 'vol') {
      setTrackVolume(c.track, c.value);
      volumes[c.track].set(c.value);
    } else if (c.kind === 'bpm') tempo.set(c.value);
    renderPads();
  }

  // ---------- what a finger does ----------

  /** The transport runs while something plays, records or a set plays; otherwise it rests. */
  function ensureRunning() {
    if (player.playing) return true;
    applyVolumes();
    return player.start(bpm, 0);
  }

  function restIfQuiet() {
    if (player.playing && mode === 'live' && !rec && !anyOn(mix)) {
      // let the last loops play to their switch-off, then rest
      const f = player.frontier();
      const until = Math.max(...TRACK_IDS.map((tr) => mix[tr].until));
      at(Math.max(f, until) + 0.25, () => {
        if (mode === 'live' && !rec && !anyOn(mix)) {
          player.stop();
          clearTimers();
          mix = emptyMixKeepVolumes();
          renderPads();
        }
      });
    }
  }

  function emptyMixKeepVolumes() {
    const m = emptyMix();
    for (const tr of TRACK_IDS) m[tr].vol = mix[tr].vol;
    return m;
  }

  function padTap(tr, n) {
    music.unlock();
    if (locked(n)) {
      tap();
      shell.offerUnlock(t('dj.lockedLead'));
      return;
    }
    if (mode === 'set') stopSet(false); // playing along with your set: you take over from here
    if (!ensureRunning()) {
      mix = switchLoop(mix, tr, mix[tr].n === n ? 0 : n, 0); // no Web Audio: the pads still light up
      renderPads();
      return;
    }
    const before = mix[tr].n;
    mix = tapLoop(mix, tr, n, player.frontier());
    if (rec) record(rec.set, mix[tr].since - rec.at, 'loop', tr, mix[tr].n);
    line = null;
    renderPads();
    renderBar();
    if (before && !mix[tr].n) restIfQuiet();
  }

  function volumeTo(tr, v) {
    mix = setVolume(mix, tr, v);
    setTrackVolume(tr, mix[tr].vol);
    if (mode === 'set') stopSet(false);
    if (rec && player.playing) record(rec.set, player.frontier() - rec.at, 'vol', tr, mix[tr].vol);
  }

  function tempoTo(v) {
    bpm = clampBpm(v, MIN_BPM, MAX_BPM);
    if (mode === 'set') stopSet(false);
    if (player.playing) player.setBpm(bpm);
    if (rec && player.playing) record(rec.set, player.frontier() - rec.at, 'bpm', null, bpm);
  }

  /** The tempo is kept once the finger lets go (not on every step of a drag). */
  function saveBpm() {
    if (store.loadGameOption(meta.id, 'bpm', null) !== bpm) store.saveGameOption(meta.id, 'bpm', bpm);
  }

  function allOff() {
    endScratch();
    if (rec) stopRecording();
    if (mode === 'set') stopSet(false);
    player.stop();
    clearTimers();
    mix = emptyMixKeepVolumes();
    line = null;
    render();
  }

  // ---------- recording and playing back ----------

  function startRecording() {
    if (mode === 'set') stopSet(false);
    if (!ensureRunning()) return;
    const at0 = nextOnGrid(player.frontier(), 0.25);
    rec = { set: newSet(mix, bpm), at: at0 };
    line = null;
    renderBar();
  }

  function stopRecording() {
    if (!rec) return;
    const r = rec;
    rec = null;
    const f = player.frontier();
    endSet(r.set, (f ?? r.at) - r.at);
    store.saveGameOption(meta.id, 'set', setText(r.set));
    line = 'dj.saved';
    renderBar();
    restIfQuiet();
  }

  /** A set made with the full version (it can come in through Voortgang overzetten) plays on a free
   *  device without the locked loops: those are off there. */
  function playable(set) {
    if (shell.unlock.owned) return set;
    const free = (n) => (locked(n) ? 0 : n);
    return { ...set, start: { ...set.start, loops: set.start.loops.map(free) }, events: set.events.map((e) => (e.kind === 'loop' ? { ...e, value: free(e.value) } : e)) };
  }

  function playMySet() {
    const kept = savedSet();
    if (!kept) return;
    const set = playable(kept);
    if (rec) stopRecording();
    player.stop();
    clearTimers();
    mode = 'set';
    bpm = set.bpm;
    mix = startMix(set, 0);
    applyVolumes();
    playback = { set, at: 0 };
    line = null;
    if (!player.start(bpm, 0)) mode = 'live';
    render();
  }

  /** The set ends (at its end, or the child takes over): `quiet` true stops the music too. */
  function stopSet(quiet) {
    if (mode !== 'set') return;
    mode = 'live';
    playback = null;
    if (quiet) {
      player.stop();
      clearTimers();
      mix = emptyMixKeepVolumes();
    }
    render();
  }

  $('#dj-rec').addEventListener('click', () => {
    music.unlock();
    tap();
    if (rec) stopRecording();
    else startRecording();
  });
  $('#dj-set').addEventListener('click', () => {
    music.unlock();
    tap();
    if (mode === 'set') stopSet(true);
    else if (savedSet()) playMySet();
    else {
      line = 'dj.noSet';
      renderBar();
    }
  });
  $('#dj-off').addEventListener('click', () => {
    tap();
    allOff();
  });
  $('#dj-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });
  $('#dj-sound-on').addEventListener('click', () => {
    music.unlock();
    shell.setMuted(false);
    tap();
  });
  shell.onMutedChange(() => {
    music.followMute();
    if (onScreen()) renderBar();
  });
  shell.unlock.onChange(() => {
    if (onScreen()) renderPads();
  });
  shell.onShow((name) => {
    if (name !== 'dj') {
      endScratch(true);
      if (player.playing || rec) allOff();
    } else {
      line = null;
      render();
      requestAnimationFrame(layout);
    }
  });
  shell.onLangChange(() => {
    if (onScreen()) render();
  });
  // the app goes to the background: everything stops (a recording is kept up to here)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    endScratch(true);
    if (player.playing || rec) allOff();
    music.suspend();
  });

  // ---------- the scratch record and the toetjes (Mark, 1 Dec 2026) ----------

  let view = 'pads'; // pads | record
  const disc = $('#dj-record-disc');
  const recordEl = $('#dj-record');
  disc.innerHTML = recordSvg();
  let rot = 0; // the record's turn in degrees (it only ever adds up)
  let held = null; // { id, last (angle), t, speed, voice }
  let scratches = 0;
  const RECORD_GLIDE = 'transform 0.3s ease-out';

  function setRot(deg, transition = 'none') {
    rot = deg;
    disc.style.transition = reducedMotion() ? 'none' : transition;
    disc.style.transform = `rotate(${rot.toFixed(1)}deg)`;
  }

  /** While the music plays the record turns a quarter on every beat (once a bar), unless held. */
  function turnOnBeat() {
    if (held || view !== 'record') return;
    setRot(Math.round(rot / (360 / TURN_BEATS)) * (360 / TURN_BEATS) + 360 / TURN_BEATS, `transform ${Math.round(60000 / bpm)}ms linear`);
  }

  function centre() {
    const r = recordEl.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }

  /** The angle the record shows now (mid-turn on a beat), read from its transform. */
  function shownRot() {
    const m = getComputedStyle(disc).transform;
    const mm = /matrix\(([^,]+),\s*([^,]+)/.exec(m || '');
    if (!mm) return rot;
    const a = (Math.atan2(Number(mm[2]), Number(mm[1])) * 180) / Math.PI;
    return rot + deltaAngle(((rot % 360) + 360) % 360, (a + 360) % 360);
  }
  const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  recordEl.addEventListener('pointerdown', (e) => {
    if (held || e.button) return;
    e.preventDefault();
    music.unlock();
    recordEl.setPointerCapture?.(e.pointerId);
    const [cx, cy] = centre();
    held = { id: e.pointerId, last: angleOf(cx, cy, e.clientX, e.clientY), t: e.timeStamp, speed: 0, voice: music.scratchVoice('fx'), rest: null };
    scratches++;
    recordEl.classList.add('held');
    setRot(shownRot());
    // a finger that rests sends no events: the scratch slows down to still by itself
    held.rest = setInterval(() => {
      if (!held || performance.now() - held.seen < 60) return;
      held.speed = smooth(held.speed, 0, 0.5);
      const s = scratchRate(held.speed, bpm);
      held.voice?.move(s.rate, s.dir);
    }, 50);
    held.seen = performance.now();
  });
  recordEl.addEventListener('pointermove', (e) => {
    if (!held || held.id !== e.pointerId) return;
    const [cx, cy] = centre();
    const r = recordEl.getBoundingClientRect();
    if (Math.hypot(e.clientX - cx, e.clientY - cy) < r.width * 0.12) return; // near the middle a tiny move is a huge turn
    held.seen = performance.now();
    const a = angleOf(cx, cy, e.clientX, e.clientY);
    const d = deltaAngle(held.last, a);
    const dt = Math.max(0.008, (e.timeStamp - held.t) / 1000);
    held.speed = smooth(held.speed, d / dt);
    held.last = a;
    held.t = e.timeStamp;
    setRot(rot + d);
    const s = scratchRate(held.speed, bpm);
    held.voice?.move(s.rate, s.dir);
  });
  function endScratch(now = false) {
    if (!held) return;
    const v = held.voice;
    clearInterval(held.rest);
    held = null;
    recordEl.classList.remove('held');
    if (now) v?.stop();
    else {
      v?.release();
      setTimeout(() => v?.stop(), 200);
    }
    // spin back into the beat: to the nearest quarter, then on with the music
    setRot(Math.round(rot / (360 / TURN_BEATS)) * (360 / TURN_BEATS), RECORD_GLIDE);
  }
  const lift = (e) => {
    if (held && held.id === e.pointerId) endScratch();
  };
  recordEl.addEventListener('pointerup', lift);
  recordEl.addEventListener('pointercancel', lift);
  recordEl.addEventListener('lostpointercapture', lift);
  // the keyboard: the arrows give a short scratch each way
  recordEl.addEventListener('keydown', (e) => {
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!dir || e.repeat) return;
    e.preventDefault();
    music.unlock();
    const v = music.scratchVoice('fx');
    v?.move(1.5, dir);
    setRot(rot + dir * 45, RECORD_GLIDE);
    setTimeout(() => (v?.release(), setTimeout(() => v?.stop(), 150)), 180);
    scratches++;
  });

  const fxBox = $('#dj-fx');
  const fxBtns = {};
  for (const id of FX) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn dj-fxpad';
    b.dataset.fx = id;
    b.innerHTML = fxSvg(id);
    b.addEventListener('click', () => playFx(id));
    fxBox.appendChild(b);
    fxBtns[id] = b;
  }
  const keyBox = $('#dj-keys');
  const keyBtns = KEYS.map((m, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn dj-key';
    b.dataset.key = String(k);
    b.style.setProperty('--dj-keyc', KEY_COLOURS[k]);
    b.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      e.preventDefault();
      playKey(k);
    });
    b.addEventListener('click', (e) => {
      if (e.detail === 0) playKey(k); // the keyboard (a pointer already played it)
    });
    keyBox.appendChild(b);
    return b;
  });
  let fxPlayed = 0;
  function flash(el) {
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
  }
  const lastHit = new Map();
  /** A pad or key mashed: at most one sound every 120 ms each, so sounds never pile up. */
  function tooSoon(key) {
    const now = performance.now();
    if (now - (lastHit.get(key) || -Infinity) < 120 || music.sounding() > 64) return true;
    lastHit.set(key, now);
    return false;
  }
  let loaded = 'none'; // the pad whose sound the keys play
  function playFx(id) {
    music.unlock();
    if (tooSoon(id)) return;
    fxPlayed++;
    flash(fxBtns[id]);
    loadKeys(id);
    if (id === 'fill') {
      // the drum fill lands on the beat while the music plays
      if (player.playing) {
        const at = nextOnGrid(player.frontier(), 1);
        for (const e of fillEvents(at)) music.play(e, player.timeOf(e.beat), { ch: 'fx', secs: 0.15 });
      } else {
        const t0 = music.now();
        for (const e of fillEvents(0)) music.play(e, t0 + (e.beat * 60) / bpm, { ch: 'fx', secs: 0.15 });
      }
      return;
    }
    music.play({ inst: id, vol: 0.8 }, music.now(), { ch: 'fx', secs: 0.5 });
  }
  function playKey(k) {
    music.unlock();
    if (tooSoon(`k${k}`)) return;
    fxPlayed++;
    flash(keyBtns[k]);
    const sound = keySound(loaded);
    music.play({ inst: sound, midi: keyNote(sound, k), vol: 0.9 }, music.now(), { ch: 'fx', secs: 0.5 });
  }
  for (const el of [...Object.values(fxBtns), ...keyBtns]) el.addEventListener('animationend', () => el.classList.remove('hit'));

  /** "misschien de toetsen de ingeladen 3 4 en 5 doen": the last pad tapped is loaded into the keys. */
  function loadKeys(id) {
    if (loaded === id) return;
    loaded = id;
    for (const [fid, b] of Object.entries(fxBtns)) b.classList.toggle('loaded', fid === id);
    keyBtns.forEach((b) => (b.innerHTML = loaded === 'none' ? '' : fxSvg(loaded)));
  }

  // the crossfader between the loops and the record with its pads, above them
  const fade = makeSlider({ cls: 'dj-fader', min: 0, max: 10, value: Math.round(FADER_START * 10), onInput: (v) => {
    fader = v / 10;
    applyVolumes();
    fadeText();
  } });
  function fadeText() {
    const c = crossfade(fader);
    fade.el.setAttribute('aria-valuetext', t('dj.fadeText', { loops: Math.round(c.loops * 100), fx: Math.round(c.fx * 100) }));
  }
  $('#dj-fader-box').append(fade.el);
  $('#dj-fade-loops').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2" fill="#ffb38f"/><rect x="13" y="3" width="8" height="8" rx="2" fill="#9fd3f2"/><rect x="3" y="13" width="8" height="8" rx="2" fill="#a8e3bf"/><rect x="13" y="13" width="8" height="8" rx="2" fill="#ffe08a"/></svg>`;
  $('#dj-fade-fx').innerHTML = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="92" fill="#231f52"/><circle r="34" fill="#ffd166"/><circle r="8" fill="#231f52"/></svg>`;

  function renderView() {
    $('#dj-deck').hidden = view !== 'pads';
    $('#dj-extra').hidden = view !== 'record';
    $('#screen-dj').dataset.view = view;
    const btn = $('#dj-view');
    btn.innerHTML = view === 'pads' ? `<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="92" fill="#231f52"/><circle r="34" fill="#ffd166"/><circle r="8" fill="#231f52"/></svg>` : `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2" fill="#ffb38f"/><rect x="13" y="3" width="8" height="8" rx="2" fill="#9fd3f2"/><rect x="3" y="13" width="8" height="8" rx="2" fill="#a8e3bf"/><rect x="13" y="13" width="8" height="8" rx="2" fill="#ffe08a"/></svg>`;
    btn.setAttribute('aria-label', t(view === 'pads' ? 'dj.toRecord' : 'dj.toPads'));
    $('#dj-extra').setAttribute('aria-label', t('dj.toRecord'));
    recordEl.setAttribute('aria-label', t('dj.disc'));
    fxBox.setAttribute('aria-label', t('dj.fxAria'));
    keyBox.setAttribute('aria-label', t('dj.keysAria'));
    for (const [id, b] of Object.entries(fxBtns)) b.setAttribute('aria-label', t(`dj.fx.${id}`));
    keyBtns.forEach((b, k) => b.setAttribute('aria-label', t('dj.keyAria', { n: k + 1 })));
    fade.el.setAttribute('aria-label', t('dj.fader'));
    fadeText();
    $('#dj-fade-loops').setAttribute('aria-label', t('dj.fadeLoops'));
    $('#dj-fade-fx').setAttribute('aria-label', t('dj.fadeFx'));
    if (view === 'pads') requestAnimationFrame(layout);
    renderBar();
  }
  $('#dj-view').addEventListener('click', () => {
    tap();
    endScratch();
    view = view === 'pads' ? 'record' : 'pads';
    music.unlock();
    applyVolumes();
    if (view === 'record') music.prepareScratch();
    renderView();
  });
  shell.onLangChange(() => renderView());
  renderView();

  return {
    async init() {
      render();
      return true;
    },
    open() {
      music.unlock(); // inside the tile's click: on iOS the first sound needs a gesture
      shell.show('dj');
    },
    testHook() {
      return {
        state: () => ({
          mode,
          recording: !!rec,
          playing: player.playing,
          bpm,
          beat: player.beatNow(),
          frontier: player.frontier(),
          loops: Object.fromEntries(TRACK_IDS.map((tr) => [tr, mix[tr].n])),
          vols: Object.fromEntries(TRACK_IDS.map((tr) => [tr, mix[tr].vol])),
          beats: beatsShown,
          set: store.loadGameOption(meta.id, 'set', null),
          audio: music.state(),
          players: music.playing(),
          sounding: music.sounding(),
        }),
        tap: (tr, n) => padTap(tr, n),
        volume: (tr, v) => {
          volumes[tr].set(v);
          volumeTo(tr, v);
        },
        tempo: (v) => {
          tempo.set(v);
          tempoTo(v);
          saveBpm();
        },
        record: () => (rec ? stopRecording() : startRecording()),
        playSet: () => playMySet(),
        off: () => allOff(),
        view: () => view,
        disc: () => ({ rot, held: !!held, scratches, fxPlayed, sounding: music.sounding(), loaded, fader }),
      };
    },
  };
}
