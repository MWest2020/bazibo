// Kleurvanger (Colour Catcher, ages 3-5): an outdoor game for Bazibo's Buitenspelen section.
// Zero sensors, zero microphone, zero camera, zero GPS, zero network. One phone or tablet rests on
// a bench or stays in a parent's hand as referee, timer and acoustic sound maker while children run
// outside to touch something of the called colour and hurry back.
//
// Saved (games.kleurvanger): lastLength, lastPace, lastColours, howSeen.
import { meta } from './meta.js';
import {
  COLOURS,
  COLOUR_IDS,
  FREE_COLOURS,
  LENGTH_IDS,
  MIN_COLOURS,
  PACE_IDS,
  cleanColours,
  colourById,
  durationSec,
  makeRound,
  phaseAt,
  stepStartMs,
  toggleColour,
} from './plan.js';
import { benchSvg, colourIconSvg, doneSvg, lengthSvg, paceSvg, restSvg, swatchSvg } from './art.js';
import * as sound from './sound.js';
import { newSeed } from '../../js/random.js';
import * as store from '../../js/storage.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, optionCard } from '../../js/menu.js';

const $ = (sel) => document.querySelector(sel);
const PLAY = '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/>';
const PAUSE = '<rect x="6" y="5" width="4.5" height="14" rx="1.5"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5"/>';
const CONFETTI = ['#0b5e2e', '#ffd60a', '#0b4da2', '#a81226', '#ff8c1a', '#ffffff'];
const READY_BG = { bg: '#163d28', fg: '#ffffff', edge: '#0c2417' };
const REST_BG = { bg: '#1b2b59', fg: '#ffffff', edge: '#101b3a' };
const TICK_INTERVAL_MS = 100;
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function createKleurvanger(shell) {
  const { t, tap } = shell;
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const locked = (choice) => meta.isLocked(choice, shell.unlock.owned);
  const allowedColours = () => (shell.unlock.owned ? COLOUR_IDS : FREE_COLOURS);
  const opt = (key, ok, fallback) => {
    const v = store.loadGameOption(meta.id, key, fallback);
    return ok(v) ? v : fallback;
  };
  const choice = {
    length: () => opt('lastLength', (v) => LENGTH_IDS.includes(v) && !locked({ length: v }), 'medium'),
    pace: () => opt('lastPace', (v) => PACE_IDS.includes(v), 'calm'),
    colours: () => cleanColours(store.loadGameOption(meta.id, 'lastColours', FREE_COLOURS), allowedColours()),
  };

  // Active round state: { round, elapsedMs, lastTickAt, speed, paused, done, phase, index, tickIndex }
  let game = null;
  let timerId = null;
  let wakeLock = null;
  let soundChecked = false;
  let minNotice = false;

  // ---------- wake lock (best-effort, zero permissions, released on pause/leave/background) ----------

  async function holdWake() {
    if (wakeLock || document.hidden || !navigator.wakeLock?.request) return;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener?.('release', () => {
        wakeLock = null;
      });
    } catch {
      wakeLock = null;
    }
  }
  function dropWake() {
    const wl = wakeLock;
    wakeLock = null;
    wl?.release?.().catch?.(() => {});
  }

  // ---------- shell hooks ----------

  shell.unlock.onChange(() => {
    if (onScreen('kleurvanger-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'kleurvanger-menu') renderMenu();
    if (name === 'kleurvanger') renderMuted();
    if (name !== 'kleurvanger' && game && !game.paused && !game.done) pause();
  });
  shell.onLangChange(() => {
    if (onScreen('kleurvanger-menu')) renderMenu();
    if (game && onScreen('kleurvanger')) render();
  });
  shell.onMutedChange(() => {
    sound.followMute();
    renderMuted();
    if (onScreen('kleurvanger-menu')) renderMenu();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    pause();
    sound.suspend();
    dropWake();
  });

  // ---------- menu ----------

  function renderMuted() {
    const bar = $('#klv-muted');
    if (bar) bar.hidden = !shell.isMuted();
  }

  function renderMenu() {
    const box = $('#kleurvanger-menu');
    box.textContent = '';

    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'kleurvanger-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('kleurvanger.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }

    // Reassurance & device-placement banner for parents
    const banner = document.createElement('div');
    banner.className = 'klv-banner';
    const art = document.createElement('span');
    art.className = 'klv-banner-art';
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML = benchSvg();
    const copy = document.createElement('div');
    copy.className = 'klv-banner-copy';
    const badge = document.createElement('p');
    badge.className = 'klv-badge';
    badge.textContent = t('kleurvanger.badge');
    const note = document.createElement('p');
    note.className = 'klv-parents';
    note.textContent = t('kleurvanger.parents');
    copy.append(badge, note);
    banner.append(art, copy);
    box.appendChild(banner);

    // Pre-round sound check (helps parents check outdoor volume / mute before starting)
    const soundRow = document.createElement('div');
    soundRow.className = 'klv-sound-row';
    const testBtn = document.createElement('button');
    testBtn.type = 'button';
    testBtn.id = 'kleurvanger-sound-test';
    testBtn.className = 'btn secondary klv-sound-btn';
    testBtn.textContent = shell.isMuted() ? t('kleurvanger.soundOn') : t('kleurvanger.soundCheck');
    testBtn.addEventListener('click', () => {
      if (shell.isMuted()) shell.setMuted(false);
      sound.unlock();
      sound.testSound();
      soundChecked = true;
      renderMenu();
    });
    soundRow.appendChild(testBtn);
    if (shell.isMuted()) {
      const m = document.createElement('p');
      m.className = 'klv-sound-note';
      m.textContent = t('kleurvanger.muted');
      soundRow.appendChild(m);
    } else if (soundChecked) {
      const ok = document.createElement('p');
      ok.className = 'klv-sound-note';
      ok.textContent = t('kleurvanger.soundTested');
      soundRow.appendChild(ok);
    }
    box.appendChild(soundRow);

    const pick = (key, value) => {
      store.saveGameOption(meta.id, key, value);
      renderMenu();
    };

    // Round length
    box.appendChild(menuHead(t('kleurvanger.pickLength')));
    const lenRow = document.createElement('div');
    lenRow.className = 'option-row klv-lengths';
    for (const id of LENGTH_IDS) {
      const isLocked = locked({ length: id });
      const c = optionCard({
        art: lengthSvg(id),
        title: t(`kleurvanger.length.${id}`),
        sub: t(`kleurvanger.lengthSub.${id}`),
        pressed: !isLocked && choice.length() === id,
        locked: isLocked,
        cls: 'klv-length',
        label: isLocked ? t('kleurvanger.lengthLocked', { name: t(`kleurvanger.length.${id}`) }) : '',
      });
      c.dataset.length = id;
      c.addEventListener('click', () => {
        tap();
        if (locked({ length: id })) shell.offerUnlock(t('kleurvanger.lockedLead'));
        else pick('lastLength', id);
      });
      lenRow.appendChild(c);
    }
    box.appendChild(lenRow);

    // Pace
    box.appendChild(menuHead(t('kleurvanger.pickPace')));
    const paceRow = document.createElement('div');
    paceRow.className = 'option-row klv-paces';
    for (const id of PACE_IDS) {
      const c = optionCard({
        art: paceSvg(id),
        title: t(`kleurvanger.pace.${id}`),
        sub: t(`kleurvanger.paceSub.${id}`),
        pressed: choice.pace() === id,
        cls: 'klv-pace',
      });
      c.dataset.pace = id;
      c.addEventListener('click', () => {
        tap();
        pick('lastPace', id);
      });
      paceRow.appendChild(c);
    }
    box.appendChild(paceRow);

    // Colours in the area (toggleable, at least 2)
    box.appendChild(menuHead(t('kleurvanger.pickColours')));
    const active = choice.colours();
    const colRow = document.createElement('div');
    colRow.className = 'klv-colours';
    for (const col of COLOURS) {
      const isLocked = locked({ colour: col.id });
      const pressed = !isLocked && active.includes(col.id);
      const c = optionCard({
        art: swatchSvg(col.id),
        title: t(`kleurvanger.colour.${col.id}`),
        pressed,
        locked: isLocked,
        cls: 'klv-colour',
        label: isLocked ? t('kleurvanger.colourLocked', { name: t(`kleurvanger.colour.${col.id}`) }) : '',
      });
      c.dataset.colour = col.id;
      c.addEventListener('click', () => {
        tap();
        if (locked({ colour: col.id })) {
          shell.offerUnlock(t('kleurvanger.lockedLead'));
          return;
        }
        const next = toggleColour(choice.colours(), col.id, allowedColours());
        minNotice = next.length === choice.colours().length && active.length === MIN_COLOURS && active.includes(col.id);
        store.saveGameOption(meta.id, 'lastColours', next);
        renderMenu();
      });
      colRow.appendChild(c);
    }
    box.appendChild(colRow);
    if (minNotice) {
      const warn = document.createElement('p');
      warn.className = 'klv-min-note';
      warn.setAttribute('role', 'status');
      warn.textContent = t('kleurvanger.minColours');
      box.appendChild(warn);
    }

    // Start button bar
    const actions = document.createElement('div');
    actions.className = 'menu-actions';
    const go = document.createElement('button');
    go.type = 'button';
    go.id = 'kleurvanger-go';
    go.className = 'btn big primary';
    go.textContent = t('kleurvanger.go');
    go.addEventListener('click', () => {
      sound.unlock();
      tap();
      begin({ length: choice.length(), pace: choice.pace(), colours: choice.colours() });
    });
    actions.appendChild(go);
    box.appendChild(actions);

    foldLocked(box);
  }

  $('#kleurvanger-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- round lifecycle ----------

  function stopTicker() {
    if (timerId !== null) clearInterval(timerId);
    timerId = null;
  }

  function begin({ length = choice.length(), pace = choice.pace(), colours = choice.colours(), seed = newSeed(), speed = 1 } = {}) {
    if (locked({ length })) {
      shell.offerUnlock(t('kleurvanger.lockedLead'));
      return;
    }
    const cleanCols = cleanColours(colours, allowedColours());
    stopTicker();
    const round = makeRound({ length, pace, colours: cleanCols, seed });
    game = {
      round,
      elapsedMs: 0,
      lastTickAt: 0,
      speed: Number.isFinite(speed) && speed > 0 ? speed : 1,
      paused: true,
      done: false,
      phase: 'ready',
      index: 0,
      tickIndex: -1,
      seenPhases: new Set(),
      seconds: durationSec(round),
    };
    shell.show('kleurvanger');
    renderMuted();
    render();
    const startPlay = () => play(true);
    if (!store.loadGameOption(meta.id, 'howSeen', {})?.how) {
      shell.showOverlay({
        art: `<span class="klv-ov">${benchSvg()}</span>`,
        title: t('kleurvanger.howTitle'),
        speak: true, // Voorlezen: speaker button on the how-to card (flag 'voorlezen')
        text: t('kleurvanger.howText'),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              sound.unlock();
              store.saveGameOption(meta.id, 'howSeen', { how: true });
              shell.hideOverlay();
              startPlay();
            },
          ],
        ],
      });
    } else {
      startPlay();
    }
  }

  function play(fresh = false) {
    if (!game || game.done) return;
    stopTicker();
    game.paused = false;
    game.lastTickAt = performance.now();
    holdWake();
    if (fresh) {
      sound.chimeReady();
      game.seenPhases.add('ready:0');
    }
    timerId = setInterval(tick, TICK_INTERVAL_MS);
    render();
  }

  function pause() {
    if (!game || game.paused || game.done) return;
    stopTicker();
    game.paused = true;
    dropWake();
    render();
  }

  function resume() {
    if (!game || game.done) return;
    shell.show('kleurvanger');
    renderMuted();
    render();
  }

  /** Advance calmly to the next phase when kids are already back at the bench (giant bottom button). */
  function advance() {
    if (!game || game.done) return;
    const cur = phaseAt(game.round, game.elapsedMs);
    if (cur.phase === 'ready') {
      game.elapsedMs = stepStartMs(game.round, 0, 'find');
    } else if (cur.phase === 'find') {
      if (cur.index + 1 >= game.round.steps.length) {
        game.elapsedMs = game.round.totalMs;
      } else {
        game.elapsedMs = stepStartMs(game.round, cur.index, 'rest');
      }
    } else if (cur.phase === 'rest') {
      game.elapsedMs = stepStartMs(game.round, cur.index + 1, 'find');
    }
    game.lastTickAt = performance.now();
    syncPhase(true);
  }

  function tick() {
    if (!game || game.paused || game.done || !onScreen('kleurvanger')) return;
    const now = performance.now();
    const dt = Math.max(0, Math.min(500, now - game.lastTickAt));
    game.lastTickAt = now;
    game.elapsedMs += dt * game.speed;
    syncPhase(false);
  }

  function syncPhase(manual) {
    if (!game) return;
    const st = phaseAt(game.round, game.elapsedMs);
    const phaseChanged = st.phase !== game.phase || st.index !== game.index;
    const tickChanged = st.phase === 'find' && st.tickIndex !== game.tickIndex;
    game.phase = st.phase;
    game.index = st.index;
    game.tickIndex = st.tickIndex;
    if (st.phase === 'done') {
      finish();
      return;
    }
    game.seenPhases.add(`${st.phase}:${st.index}`);
    if (phaseChanged) {
      if (st.phase === 'find') sound.chimeColour(st.colour);
      else if (st.phase === 'rest') sound.gatherBell();
      render();
    } else {
      if (tickChanged && !manual && st.tickIndex > 0) sound.woodblock(st.tickIndex % 2 === 0);
      renderProgress(st);
    }
  }

  function finish() {
    if (!game || game.done) return;
    game.done = true;
    game.phase = 'done';
    stopTicker();
    dropWake();
    render();
    confetti();
    sound.unlock();
    sound.fanfare();
    const g = game;
    shell.showOverlay({
      art: `<span class="klv-ov">${doneSvg()}</span>`,
      title: t('kleurvanger.doneTitle'),
      text: t('kleurvanger.doneText'),
      buttons: [
        [
          t('kleurvanger.again'),
          'big primary',
          () => {
            shell.hideOverlay();
            sound.unlock();
            begin({ length: g.round.length, pace: g.round.pace, colours: [...g.round.colours] });
          },
        ],
        [t('kleurvanger.toMenu'), 'big secondary', () => shell.show('kleurvanger-menu')],
      ],
    });
  }

  function confetti() {
    const box = $('#klv-confetti');
    if (!box || reduced()) return;
    for (let k = 0; k < 32; k++) {
      const bit = document.createElement('i');
      bit.style.left = `${4 + Math.random() * 92}%`;
      bit.style.top = `${-6 - Math.random() * 12}%`;
      bit.style.background = CONFETTI[k % CONFETTI.length];
      bit.style.setProperty('--klv-fall-ms', `${1600 + Math.random() * 1100}ms`);
      bit.style.setProperty('--klv-turn', `${Math.round(Math.random() * 720 - 360)}deg`);
      bit.addEventListener('animationend', () => bit.remove());
      setTimeout(() => bit.remove(), 3200);
      box.appendChild(bit);
    }
  }

  // ---------- rendering ----------

  function applyPalette(pal) {
    const screen = $('#screen-kleurvanger');
    screen.style.setProperty('--klv-bg', pal.bg);
    screen.style.setProperty('--klv-fg', pal.fg);
    screen.style.setProperty('--klv-edge', pal.edge);
    screen.dataset.fg = pal.fg === '#111111' ? 'dark' : 'light';
  }

  function render() {
    if (!game) return;
    const screen = $('#screen-kleurvanger');
    const st = phaseAt(game.round, game.elapsedMs);
    screen.dataset.phase = game.paused ? 'paused' : st.phase;

    const shownIndex = Math.min(st.index + 1, st.total);
    $('#klv-sub').textContent = t('kleurvanger.menu');
    $('#klv-title').textContent = t('kleurvanger.step', { n: shownIndex, total: st.total });

    const iconEl = $('#klv-icon');
    const nameEl = $('#klv-name');
    const promptEl = $('#klv-prompt');
    const actionBtn = $('#klv-action');

    if (game.paused && !game.done) {
      applyPalette(REST_BG);
      iconEl.innerHTML = restSvg();
      nameEl.textContent = t('kleurvanger.pausedTitle');
      promptEl.textContent = t('kleurvanger.pausedPrompt');
      actionBtn.hidden = false;
      actionBtn.textContent = t('kleurvanger.play');
    } else if (st.phase === 'ready') {
      applyPalette(READY_BG);
      iconEl.innerHTML = benchSvg();
      nameEl.textContent = t('kleurvanger.readyTitle');
      promptEl.textContent = t('kleurvanger.readyPrompt');
      actionBtn.hidden = true;
    } else if (st.phase === 'find') {
      const col = colourById(st.colour);
      applyPalette(col);
      iconEl.innerHTML = colourIconSvg(col.id);
      nameEl.textContent = t(`kleurvanger.colour.${col.id}`);
      const line = t(`kleurvanger.touch.${col.id}`);
      if (promptEl.textContent !== line) promptEl.textContent = line;
      actionBtn.hidden = false;
      actionBtn.textContent = t('kleurvanger.foundBtn');
    } else if (st.phase === 'rest') {
      applyPalette(REST_BG);
      iconEl.innerHTML = restSvg();
      nameEl.textContent = t('kleurvanger.restTitle');
      const line = t('kleurvanger.restPrompt');
      if (promptEl.textContent !== line) promptEl.textContent = line;
      actionBtn.hidden = false;
      actionBtn.textContent = t('kleurvanger.nextBtn');
    } else {
      applyPalette(READY_BG);
      iconEl.innerHTML = doneSvg();
      nameEl.textContent = t('kleurvanger.doneTitle');
      promptEl.textContent = t('kleurvanger.doneText');
      actionBtn.hidden = true;
    }

    const pauseBtn = $('#klv-pause');
    pauseBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${game.paused ? PLAY : PAUSE}</svg>`;
    pauseBtn.setAttribute('aria-label', t(game.paused ? 'kleurvanger.play' : 'kleurvanger.pause'));
    pauseBtn.setAttribute('aria-pressed', String(!game.paused));

    renderProgress(st);
  }

  function renderProgress(st) {
    const track = $('#klv-track');
    const fill = $('#klv-fill');
    if (!track || !fill) return;
    track.setAttribute('aria-label', t('kleurvanger.progress'));
    const left = st.phase === 'done' ? 0 : Math.max(0, Math.min(1, 1 - st.progress));
    fill.style.transform = `scaleX(${left.toFixed(4)})`;
  }

  // ---------- events ----------

  $('#kleurvanger-back').addEventListener('click', () => {
    tap();
    leave();
  });

  $('#klv-pause').addEventListener('click', () => {
    sound.unlock();
    tap();
    if (!game || game.done) return;
    if (game.paused) play(false);
    else pause();
  });

  $('#klv-action').addEventListener('click', () => {
    sound.unlock();
    tap();
    if (!game || game.done) return;
    if (game.paused) play(false);
    else advance();
  });

  $('#klv-sound-on').addEventListener('click', () => {
    shell.setMuted(false);
    sound.unlock();
    renderMuted();
  });

  function leave() {
    pause();
    shell.hideOverlay();
    shell.show('kleurvanger-menu');
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('kleurvanger-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            phase: game.phase,
            index: game.index,
            total: game.round.steps.length,
            steps: [...game.round.steps],
            colour: phaseAt(game.round, game.elapsedMs).colour,
            length: game.round.length,
            pace: game.round.pace,
            colours: [...game.round.colours],
            paused: game.paused,
            done: game.done,
            elapsedMs: Math.round(game.elapsedMs),
            seconds: game.seconds,
            seen: [...game.seenPhases],
          },
        begin: (o) => begin(o),
        advance: () => advance(),
        pause: () => pause(),
        play: () => play(false),
      };
    },
  };
}
