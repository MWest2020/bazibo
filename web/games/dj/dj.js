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
import { TRACK_LOOK, trackSvg, padSvg, turtleSvg, hareSvg, recSvg, setSvg } from './art.js';
import { clampBpm, nextOnGrid } from '../../js/beat.js';
import * as music from '../../js/music.js';
import * as store from '../../js/storage.js';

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
    $('#dj-status').textContent = t(rec ? 'dj.recording' : mode === 'set' ? 'dj.playing' : line || 'dj.lead');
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
    let size;
    if (rows) size = Math.min(64, (h - 3 * 4) / 4, (w - (heads.beat.offsetParent ? heads.beat.offsetWidth : 0) - 4 * 8 - 100) / 3);
    else size = Math.min(84, (w - 3 * 8) / 4, (h - head - (head ? 4 : 3) * 8 - MIN_SLIDER) / 3);
    deck.style.setProperty('--dj-size', `${Math.max(48, Math.floor(size))}px`);
  }
  window.addEventListener('resize', () => {
    if (onScreen()) layout();
  });

  function showBeat(b) {
    beatsShown++;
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
      music.setVolume(c.track, c.value / VOLUME_STEPS);
      volumes[c.track].set(c.value);
    } else if (c.kind === 'bpm') tempo.set(c.value);
    renderPads();
  }

  // ---------- what a finger does ----------

  /** The transport runs while something plays, records or a set plays; otherwise it rests. */
  function ensureRunning() {
    if (player.playing) return true;
    for (const tr of TRACK_IDS) music.setVolume(tr, mix[tr].vol / VOLUME_STEPS);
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
    music.setVolume(tr, mix[tr].vol / VOLUME_STEPS);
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
    for (const tr of TRACK_IDS) music.setVolume(tr, mix[tr].vol / VOLUME_STEPS);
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
    if (player.playing || rec) allOff();
    music.suspend();
  });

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
      };
    },
  };
}
