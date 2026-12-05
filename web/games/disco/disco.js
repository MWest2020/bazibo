// Disco (Mark, 1 Dec 2026, "I dance cube", then: "een disco die wat liedjes afspeelt"): a little
// disco with a disco ball, soft spotlights, a floor that changes colour on the beat and three
// dancers of our own (Blokje the cube in the middle, Bol and Punt). Free play: the child picks a
// song, taps a dancer (it does the next move) or a move button (all three do it together), changes
// the lights or throws confetti. No goal, no score, nothing to lose, no voice.
//
// The songs are written for this app and synthesised on the device (songs.js, pure; the sound in
// js/music.js, which follows the sound setting and stays kid-safe loud). A move's sound comes on the
// next half beat while a song plays, so it is always in time. The lights change at most once a beat
// (never a strobe) and stand still with reduced motion. The music stops when the child leaves and
// when the app goes to the background.
//
// Saved (games.disco): the last song (`lastSong`), so the play button starts that one.
import { meta } from './meta.js';
import { SONGS, SONG_IDS, songById, events, DANCERS, MOVES, MOVE_IDS, nextMove, moveBeat, LIGHT_IDS, LIGHTS, floorColours } from './songs.js';
import { ballSvg, spotsSvg, moveSvg, lightsSvg, confettiSvg, songSvg, CONFETTI } from './art.js';
import * as music from '../../js/music.js';
import * as store from '../../js/storage.js';
import { dancerFor } from '../aankleden/wardrobe.js'; // each friend in the outfit it wears in Aankleden

const $ = (sel) => document.querySelector(sel);
const PLAY = '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/>';
const STOP = '<rect x="5.5" y="5.5" width="13" height="13" rx="2.5"/>';
const LOCK = '<path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/>';
const TILES = 6;
const QUIET_BEAT_MS = 500; // how long a beat lasts for a move when no song plays (120 per minute)
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function createDisco(shell) {
  const { t, tap } = shell;
  const onScreen = () => $('#screen-disco').classList.contains('active');
  const locked = (id) => meta.isLocked(id, shell.unlock.owned);
  const lastSong = () => {
    const v = store.loadGameOption(meta.id, 'lastSong', SONG_IDS[0]);
    return SONG_IDS.includes(v) && !locked(v) ? v : SONG_IDS[0];
  };

  let song = null; // the song playing (or null)
  let lights = 0; // index into LIGHT_IDS
  let beats = 0; // beats shown on the floor (the test hook reads it)
  let lastBeat = 0;
  const moved = Object.fromEntries(DANCERS.map((d) => [d, null])); // each dancer's last move
  let movesDone = 0;
  const timers = new Set();
  const player = music.createPlayer({
    events: (from, to) => (song ? events(song, from, to) : []),
    onBeat: (b, at) => later(Math.max(0, (at - music.now()) * 1000), () => showBeat(b)),
  });

  function later(ms, fn) {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  }
  function clearTimers() {
    for (const id of timers) clearTimeout(id);
    timers.clear();
  }

  // ---------- the room ----------

  const room = $('#dc-room');
  $('#dc-ball').innerHTML = ballSvg();
  $('#dc-spots').innerHTML = spotsSvg();
  const floor = $('#dc-floor');
  for (let k = 0; k < TILES; k++) floor.appendChild(document.createElement('span'));
  const dancerEls = {};
  for (const id of DANCERS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `dn dn-${id}`;
    b.dataset.id = id;
    b.innerHTML = `<span class="dn-move">${dancerFor(id, shell.unlock.owned)}</span>`;
    b.addEventListener('click', () => {
      music.unlock();
      const m = nextMove(moved[id]);
      dance([id], m);
    });
    $('#dc-dancers').appendChild(b);
    dancerEls[id] = b;
  }

  const looks = {}; // the drawing each dancer shows now
  /** Each friend wears what it wears in Aankleden (Mark, 5 Dec 2026); a dance going on keeps going. */
  function dress() {
    for (const [id, el] of Object.entries(dancerEls)) {
      const svg = dancerFor(id, shell.unlock.owned);
      if (looks[id] !== svg) {
        el.querySelector('.dn-move').innerHTML = svg; // only when the outfit changed
        looks[id] = svg;
      }
    }
  }

  function paintLights(beat = lastBeat) {
    const scheme = LIGHT_IDS[lights];
    const cols = floorColours(scheme, reduced() ? 0 : beat, TILES);
    [...floor.children].forEach((tile, k) => (tile.style.background = cols[k]));
    room.style.setProperty('--dc-spot-a', LIGHTS[scheme][reduced() ? 0 : beat % LIGHTS[scheme].length]);
    room.style.setProperty('--dc-spot-b', LIGHTS[scheme][reduced() ? 2 : (beat + 2) % LIGHTS[scheme].length]);
    room.dataset.lights = scheme;
  }

  /** A beat of the song reaches the speakers: the floor changes colour and the dancers bob. */
  function showBeat(b) {
    if (!song || !onScreen()) return;
    beats++;
    lastBeat = b;
    paintLights(b);
    if (reduced()) return;
    for (const el of Object.values(dancerEls)) {
      if (el.dataset.moving) continue;
      el.classList.remove('bob');
      void el.offsetWidth; // restart the bob
      el.classList.add('bob');
    }
  }

  // ---------- moves ----------

  function beatMs() {
    return song ? 60000 / song.bpm : QUIET_BEAT_MS;
  }

  /** These dancers do a move; its sound is on the next half beat while a song plays. */
  function dance(ids, m) {
    if (!MOVES[m]) return;
    movesDone++;
    const ms = MOVES[m].beats * beatMs();
    for (const id of ids) {
      const el = dancerEls[id];
      moved[id] = m;
      el.classList.remove('bob', ...MOVE_IDS.map((x) => `mv-${x}`));
      el.style.setProperty('--dc-move-ms', `${Math.round(ms)}ms`);
      void el.offsetWidth;
      el.classList.add(`mv-${m}`);
      el.dataset.moving = m;
      const token = (el.dataset.token = String(movesDone));
      later(ms + 30, () => {
        if (el.dataset.token !== token) return;
        el.classList.remove(`mv-${m}`);
        delete el.dataset.moving;
      });
    }
    const note = { inst: MOVES[m].sound, vol: 0.8 };
    if (player.playing) music.play(note, player.timeOf(moveBeat(player.beatNow())));
    else music.play(note);
    renderMoveButtons(m);
  }

  // ---------- the controls ----------

  const movesBox = $('#dc-moves');
  const moveBtns = {};
  for (const m of MOVE_IDS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn dc-btn dc-move';
    b.dataset.move = m;
    b.innerHTML = moveSvg(m);
    b.addEventListener('click', () => {
      music.unlock();
      dance(DANCERS, m);
    });
    movesBox.appendChild(b);
    moveBtns[m] = b;
  }
  const lightsBtn = document.createElement('button');
  lightsBtn.type = 'button';
  lightsBtn.className = 'btn dc-btn dc-fx';
  lightsBtn.id = 'dc-lights';
  lightsBtn.innerHTML = lightsSvg();
  lightsBtn.addEventListener('click', () => {
    tap();
    lights = (lights + 1) % LIGHT_IDS.length;
    paintLights();
  });
  const confettiBtn = document.createElement('button');
  confettiBtn.type = 'button';
  confettiBtn.className = 'btn dc-btn dc-fx';
  confettiBtn.id = 'dc-confetti-btn';
  confettiBtn.innerHTML = confettiSvg();
  confettiBtn.addEventListener('click', () => {
    music.unlock();
    confetti();
  });
  movesBox.append(lightsBtn, confettiBtn);

  function renderMoveButtons(last = null) {
    for (const [m, b] of Object.entries(moveBtns)) {
      b.setAttribute('aria-label', t(`disco.move.${m}`));
      b.classList.toggle('last', m === last);
    }
    lightsBtn.setAttribute('aria-label', t('disco.lights'));
    confettiBtn.setAttribute('aria-label', t('disco.confetti'));
    for (const [id, el] of Object.entries(dancerEls)) el.setAttribute('aria-label', t('disco.dancerAria', { name: t(`disco.dancer.${id}`) }));
    movesBox.setAttribute('aria-label', t('disco.moves'));
    room.setAttribute('aria-label', t('disco.floor'));
  }

  let confettiCount = 0;
  function confetti() {
    const box = $('#dc-confetti');
    const still = reduced();
    for (let k = 0; k < 28; k++) {
      const bit = document.createElement('i');
      bit.className = still ? 'still' : '';
      bit.style.left = `${4 + Math.random() * 92}%`;
      bit.style.top = still ? `${10 + Math.random() * 60}%` : `${-6 - Math.random() * 12}%`;
      bit.style.background = CONFETTI[k % CONFETTI.length];
      bit.style.setProperty('--dc-fall-ms', `${1400 + Math.random() * 900}ms`);
      bit.style.setProperty('--dc-turn', `${Math.round(Math.random() * 720 - 360)}deg`);
      bit.addEventListener('animationend', () => bit.remove());
      setTimeout(() => bit.remove(), 3200); // also when no animation runs (not in `timers`: stop() keeps it)
      box.appendChild(bit);
    }
    confettiCount++;
    music.play({ inst: 'pop', midi: 84, vol: 0.6 });
  }

  const songsBox = $('#dc-songs');
  const playBtn = $('#dc-play');
  function renderSongs() {
    songsBox.textContent = '';
    // free songs first; a locked song is never between two free ones
    const order = [...SONGS].sort((a, b) => locked(a.id) - locked(b.id));
    for (const s of order) {
      const b = document.createElement('button');
      b.type = 'button';
      const isLocked = locked(s.id);
      b.className = `btn dc-btn dc-song${isLocked ? ' locked' : ''}`;
      b.dataset.song = s.id;
      b.setAttribute('aria-pressed', String(song?.id === s.id));
      b.innerHTML = `${songSvg(s.id)}${isLocked ? `<svg class="lock" viewBox="0 0 24 24" aria-hidden="true">${LOCK}</svg>` : ''}`;
      b.setAttribute('aria-label', isLocked ? t('disco.songLocked', { song: t(`disco.song.${s.id}`) }) : t(`disco.song.${s.id}`));
      b.addEventListener('click', () => {
        music.unlock();
        tap();
        if (locked(s.id)) {
          stop();
          shell.offerUnlock(t('disco.lockedLead'));
        } else if (song?.id === s.id) stop();
        else start(s.id);
      });
      songsBox.appendChild(b);
    }
    songsBox.setAttribute('aria-label', t('disco.songs'));
    playBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${song ? STOP : PLAY}</svg>`;
    playBtn.setAttribute('aria-label', t(song ? 'disco.stop' : 'disco.play'));
    playBtn.setAttribute('aria-pressed', String(!!song));
    $('#dc-sub').textContent = song ? t(`disco.song.${song.id}`) : t('disco.quiet');
    room.classList.toggle('playing', !!song);
    $('#dc-muted').hidden = !shell.isMuted();
  }
  playBtn.addEventListener('click', () => {
    music.unlock();
    tap();
    if (song) stop();
    else start(lastSong());
  });

  // ---------- the music ----------

  function start(id) {
    const s = songById(id);
    if (!s || locked(id)) return;
    if (song) stop();
    song = s;
    if (store.loadGameOption(meta.id, 'lastSong', null) !== id) store.saveGameOption(meta.id, 'lastSong', id);
    if (!player.start(s.bpm)) song = null; // no Web Audio: the disco stays quiet, the dancers still dance
    room.style.setProperty('--dc-beat-ms', `${Math.round(60000 / s.bpm)}ms`);
    renderSongs();
  }

  function stop() {
    player.stop();
    clearTimers();
    for (const el of Object.values(dancerEls)) {
      el.classList.remove('bob', ...MOVE_IDS.map((x) => `mv-${x}`));
      delete el.dataset.moving;
    }
    song = null;
    renderSongs();
  }

  $('#disco-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });
  $('#dc-sound-on').addEventListener('click', () => {
    music.unlock();
    shell.setMuted(false);
    tap();
  });
  shell.onMutedChange(() => {
    music.followMute();
    if (onScreen()) $('#dc-muted').hidden = !shell.isMuted();
  });
  shell.unlock.onChange(() => {
    if (onScreen()) renderSongs();
  });
  shell.onShow((name) => {
    if (name !== 'disco') {
      if (song) stop();
    } else {
      dress();
      renderSongs();
      renderMoveButtons();
      paintLights();
    }
  });
  shell.onLangChange(() => {
    renderMoveButtons();
    renderSongs();
  });
  // the app goes to the background (home button, a call, the screen off): the music stops
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (song) stop();
    music.suspend();
  });
  // a computer keyboard: 1-4 the moves, the space bar the music
  document.addEventListener('keydown', (e) => {
    if (!onScreen() || !$('#overlay').hidden || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ' && !e.target.closest?.('button')) {
      e.preventDefault();
      music.unlock();
      if (song) stop();
      else start(lastSong());
      return;
    }
    const k = '1234'.indexOf(e.key);
    if (k >= 0) {
      e.preventDefault();
      music.unlock();
      dance(DANCERS, MOVE_IDS[k]);
    }
  });

  return {
    async init() {
      renderMoveButtons();
      return true;
    },
    open() {
      music.unlock(); // inside the tile's click: on iOS the first sound needs a gesture
      shell.show('disco');
    },
    testHook() {
      return {
        state: () => ({
          song: song?.id || null,
          playing: player.playing,
          beat: player.beatNow(),
          bpm: player.bpm,
          beats,
          lights: LIGHT_IDS[lights],
          floor: [...floor.children].map((el) => el.style.background),
          moving: Object.fromEntries(DANCERS.map((d) => [d, dancerEls[d].dataset.moving || null])),
          moves: movesDone,
          confetti: confettiCount,
          audio: music.state(),
          players: music.playing(),
          sounding: music.sounding(),
        }),
        play: (id) => start(id),
        stop: () => stop(),
        songs: () => SONG_IDS.slice(),
      };
    },
  };
}
