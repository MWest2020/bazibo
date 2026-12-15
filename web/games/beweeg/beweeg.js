// Beweegdisco (Move Disco; Mark, 1 Dec 2026: "misschien disco een fitness variant maken? dat
// kinderen leren bewegen. mag onder actie"): Blokje, Disco's cube, shows a simple, safe move to one
// of Disco's songs, and the child does it in the room. A picture of a child doing the move, its
// word in big letters and eight dots that count along on the beat. It goes by itself (Mark: "moet
// vanzelf gaan"): two counts of eight, one bar showing the next move, then the next move. A warm-up
// first, a cool-down at the end, a calm mode (slower, no jumping), and a cheerful end without a
// score. No camera, no input but start and pause (a small skip button is never needed); nothing is
// measured or counted. No voice: the picture and Blokje show every move.
//
// The moves and a session are pure (plan.js), the music is Disco's songs on js/music.js (stops in
// the background and when the child leaves; a pause keeps the place).
//
// Saved (games.beweeg): the last length, mode and song (`lastLength`, `lastMode`, `lastSong`) and the
// how-to card seen (`howSeen`).
import { meta } from './meta.js';
import { MOVES, LENGTH_IDS, MODES, makeSession, bpmFor, positionAt, startOf, durationSec } from './plan.js';
import { moveSvg, howSvg } from './art.js';
import { SONGS, SONG_IDS, songById, events, LIGHTS, floorColours } from '../disco/songs.js';
import { ballSvg, spotsSvg, songSvg, CONFETTI } from '../disco/art.js';
import { newSeed } from '../../js/random.js';
import * as music from '../../js/music.js';
import * as store from '../../js/storage.js';
import { dancerFor } from '../aankleden/wardrobe.js'; // Blokje in the outfit it wears in Aankleden
import { foldLocked } from '../../js/fold.js';
import { menuHead, optionCard } from '../../js/menu.js';

const $ = (sel) => document.querySelector(sel);
const PLAY = '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/>';
const PAUSE = '<rect x="6" y="5" width="4.5" height="14" rx="1.5"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5"/>';
const NEXT = '<path d="M5 5.5v13a1 1 0 0 0 1.6.8l8.4-6.5a1 1 0 0 0 0-1.6L6.6 4.7A1 1 0 0 0 5 5.5z"/><rect x="16.5" y="5" width="3.5" height="14" rx="1.5"/>';
const TILES = 6;
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function createBeweeg(shell) {
  const { t, tap } = shell;
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const locked = (choice) => meta.isLocked(choice, shell.unlock.owned);
  const opt = (key, ok, fallback) => {
    const v = store.loadGameOption(meta.id, key, fallback);
    return ok(v) ? v : fallback;
  };
  const choice = {
    length: () => opt('lastLength', (v) => LENGTH_IDS.includes(v) && !locked({ length: v }), 'short'),
    mode: () => opt('lastMode', (v) => MODES.includes(v), 'active'),
    song: () => opt('lastSong', (v) => SONG_IDS.includes(v) && !locked({ song: v }), SONG_IDS[0]),
  };

  // { session, length, mode, song, bpm, index, base (the player's beat where the session's beat 0
  //   is), paused, done, beats (beats shown, for the tests) }
  let game = null;
  let beatsShown = 0;
  const timers = new Set();
  const player = music.createPlayer({
    events: (from, to) => (game && !game.paused ? events(songById(game.song), from, to) : []),
    onBeat: (b, at) => later(Math.max(0, (at - music.now()) * 1000), () => onBeat(b)),
  });
  let fallback = null; // a plain beat timer when there is no Web Audio (the moves still go on)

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
    if (fallback) clearInterval(fallback.id);
    fallback = null;
  }

  shell.unlock.onChange(() => {
    if (onScreen('beweeg-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'beweeg-menu') renderMenu();
    if (name === 'beweeg' || name === 'beweeg-menu') dress();
    if (name !== 'beweeg' && game && !game.paused && !game.done) pause();
  });
  shell.onLangChange(() => {
    if (onScreen('beweeg-menu')) renderMenu();
    if (game && onScreen('beweeg')) render();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#beweeg-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'beweeg-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('beweeg.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const head = document.createElement('div');
    head.className = 'bw-menu-art';
    head.innerHTML = howSvg();
    box.appendChild(head);
    const section = (title, items, cls) => {
      box.appendChild(menuHead(title));
      const row = document.createElement('div');
      row.className = `option-row ${cls}`;
      for (const it of items) row.appendChild(it);
      box.appendChild(row);
    };
    const pick = (key, value) => {
      store.saveGameOption(meta.id, key, value);
      renderMenu();
    };
    section(
      t('beweeg.pick'),
      LENGTH_IDS.map((id) => {
        const isLocked = locked({ length: id });
        const c = optionCard({ art: moveSvg(id === 'short' ? 'march' : 'star'), title: t(`beweeg.length.${id}`), sub: t(`beweeg.lengthSub.${id}`), pressed: !isLocked && choice.length() === id, locked: isLocked, cls: 'bw-length', label: isLocked ? t('beweeg.lengthLocked', { name: t(`beweeg.length.${id}`) }) : '' });
        c.dataset.length = id;
        c.addEventListener('click', () => {
          tap();
          if (locked({ length: id })) shell.offerUnlock(t('beweeg.lockedLead'));
          else pick('lastLength', id);
        });
        return c;
      }),
      'bw-lengths',
    );
    section(
      t('beweeg.mode'),
      MODES.map((id) => {
        const c = optionCard({ art: moveSvg(id === 'calm' ? 'breathe' : 'jump'), title: t(`beweeg.mode.${id}`), sub: t(`beweeg.modeSub.${id}`), pressed: choice.mode() === id, cls: 'bw-mode' });
        c.dataset.mode = id;
        c.addEventListener('click', () => {
          tap();
          pick('lastMode', id);
        });
        return c;
      }),
      'bw-modes',
    );
    section(
      t('beweeg.song'),
      SONGS.map((s) => {
        const isLocked = locked({ song: s.id });
        const c = optionCard({ art: songSvg(s.id), title: t(`disco.song.${s.id}`), pressed: !isLocked && choice.song() === s.id, locked: isLocked, cls: 'bw-song', label: isLocked ? t('beweeg.songLocked', { song: t(`disco.song.${s.id}`) }) : '' });
        c.dataset.song = s.id;
        c.addEventListener('click', () => {
          tap();
          if (locked({ song: s.id })) shell.offerUnlock(t('beweeg.lockedLead'));
          else pick('lastSong', s.id);
        });
        return c;
      }),
      'bw-songs',
    );
    const note = document.createElement('p');
    note.className = 'bw-parents';
    note.textContent = t('beweeg.parents');
    box.appendChild(note);
    const actions = document.createElement('div');
    actions.className = 'menu-actions';
    const go = document.createElement('button');
    go.type = 'button';
    go.id = 'beweeg-go';
    go.className = 'btn big primary';
    go.textContent = t('beweeg.go');
    go.addEventListener('click', () => {
      music.unlock(); // inside the click: on iOS the first sound needs a gesture
      tap();
      begin({ length: choice.length(), mode: choice.mode(), song: choice.song() });
    });
    actions.appendChild(go);
    box.appendChild(actions);
    foldLocked(box);
  }

  $('#beweeg-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- a session ----------

  function begin({ length, mode, song, seed = newSeed(), bpm: testBpm = null }) {
    if (locked({ length }) || locked({ song })) {
      shell.offerUnlock(t('beweeg.lockedLead'));
      return;
    }
    stopMusic();
    const session = makeSession({ length, mode, seed });
    const bpm = Number.isFinite(testBpm) && testBpm > 0 ? testBpm : bpmFor(songById(song).bpm, mode);
    game = { session, length, mode, song, bpm, index: 0, base: 0, paused: true, done: false, count: 0, seconds: Math.round(durationSec(session, bpm)), phase: 'move', seen: new Set() };
    shell.show('beweeg');
    render();
    const go = () => play(0);
    if (!store.loadGameOption(meta.id, 'howSeen', {})?.how) {
      shell.showOverlay({
        art: `<span class="bw-ov">${howSvg()}</span>`,
        title: t('beweeg.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t('beweeg.howText'),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              music.unlock();
              store.saveGameOption(meta.id, 'howSeen', { how: true });
              shell.hideOverlay();
              go();
            },
          ],
        ],
      });
    } else go();
  }

  /** Play from the start of move `index` (its count begins on the first beat). */
  function play(index) {
    if (!game) return;
    stopMusic();
    game.paused = false;
    game.index = index;
    game.count = 0;
    game.phase = 'move';
    game.skipUntil = -Infinity;
    room().classList.add('playing');
    room().style.setProperty('--bw-beat-ms', `${Math.round(60000 / game.bpm)}ms`);
    if (player.start(game.bpm, 0)) game.base = -startOf(game.session, index);
    else {
      // no Web Audio: a quiet beat timer keeps the moves going
      game.fb = 0;
      game.base = -startOf(game.session, index);
      const tick = () => onBeat(game ? game.fb++ : 0);
      fallback = { id: setInterval(tick, 60000 / game.bpm) };
      tick();
    }
    render();
  }

  function stopMusic() {
    player.stop();
    clearTimers();
  }

  function pause() {
    if (!game || game.paused || game.done) return;
    stopMusic();
    game.paused = true;
    room().classList.remove('playing');
    render();
  }

  function resume() {
    if (!game || game.done) return;
    shell.show('beweeg');
    render();
  }

  /** The small skip button (never needed: the moves go on by themselves): the next move, from the next beat. */
  function next() {
    if (!game || game.done) return;
    if (game.index + 1 >= game.session.length) {
      finish();
      return;
    }
    if (game.paused) {
      game.index += 1;
      render();
      return;
    }
    // the next whole beat that is not on the clock yet (beats already on it still arrive: skipped)
    const b = player.playing ? Math.ceil(player.frontier()) : (game.fb ?? 0);
    game.base = b - startOf(game.session, game.index + 1);
    game.skipUntil = b;
    game.index += 1;
    game.count = 0;
    game.phase = 'move';
    render();
  }

  function onBeat(b) {
    if (!game || game.paused || game.done || !onScreen('beweeg') || b < game.skipUntil) return;
    beatsShown++;
    const pos = positionAt(game.session, b - game.base);
    if (pos.done) {
      finish();
      return;
    }
    const moved = pos.index !== game.index || pos.phase !== game.phase;
    game.index = pos.index;
    game.phase = pos.phase;
    game.count = pos.count;
    game.left = pos.left;
    game.inMove = pos.beat;
    game.seen?.add(`${pos.index}:${pos.phase}`);
    if (moved) render();
    else renderCount();
    const scheme = LIGHTS.party;
    const cols = floorColours('party', reduced() ? 0 : b, TILES);
    [...$('#bw-floor').children].forEach((tile, k) => (tile.style.background = cols[k]));
    room().style.setProperty('--dc-spot-a', scheme[reduced() ? 0 : b % scheme.length]);
    room().style.setProperty('--dc-spot-b', scheme[reduced() ? 2 : (b + 2) % scheme.length]);
  }

  function finish() {
    if (!game || game.done) return;
    game.done = true;
    stopMusic();
    room().classList.remove('playing');
    render();
    confetti();
    music.unlock();
    music.play({ inst: 'bell', midi: 84, vol: 0.7 });
    later(250, () => music.play({ inst: 'bell', midi: 88, vol: 0.7 }));
    later(500, () => music.play({ inst: 'bell', midi: 91, vol: 0.8 }));
    const g = game;
    shell.showOverlay({
      art: `<span class="bw-ov-dancer">${dancerFor('blokje', shell.unlock.owned)}</span>`,
      title: t('beweeg.doneTitle'),
      text: t('beweeg.doneText'),
      buttons: [
        [t('beweeg.again'), 'big primary', () => (shell.hideOverlay(), music.unlock(), begin({ length: g.length, mode: g.mode, song: g.song }))],
        [t('beweeg.toMenu'), 'big secondary', () => shell.show('beweeg-menu')],
      ],
    });
  }

  function confetti() {
    const box = $('#bw-confetti');
    if (reduced()) return;
    for (let k = 0; k < 36; k++) {
      const bit = document.createElement('i');
      bit.style.left = `${4 + Math.random() * 92}%`;
      bit.style.top = `${-6 - Math.random() * 12}%`;
      bit.style.background = CONFETTI[k % CONFETTI.length];
      bit.style.setProperty('--dc-fall-ms', `${1600 + Math.random() * 1200}ms`);
      bit.style.setProperty('--dc-turn', `${Math.round(Math.random() * 720 - 360)}deg`);
      bit.addEventListener('animationend', () => bit.remove());
      setTimeout(() => bit.remove(), 3400);
      box.appendChild(bit);
    }
  }

  // ---------- drawing ----------

  const room = () => $('#bw-room');
  $('#bw-ball').innerHTML = ballSvg();
  $('#bw-spots').innerHTML = spotsSvg();
  for (let k = 0; k < TILES; k++) $('#bw-floor').appendChild(document.createElement('span'));
  $('#bw-dancer').innerHTML = '<span class="dn-move"></span>';
  let look = '';
  /** Blokje wears what it wears in Aankleden (Mark, 5 Dec 2026); redrawn only when that changed. */
  const dress = () => {
    const svg = dancerFor('blokje', shell.unlock.owned);
    if (svg !== look) $('#bw-dancer .dn-move').innerHTML = look = svg;
  };
  dress();
  for (let k = 0; k < 8; k++) $('#bw-dots').appendChild(document.createElement('i'));

  function render() {
    if (!game) return;
    const m = game.session[game.index] || game.session[game.session.length - 1];
    // the bar after a move shows the next one coming: its picture and name, Blokje resting on the beat
    const soon = game.phase === 'next' ? game.session[game.index + 1] : null;
    const move = soon ? soon.move : m.move;
    $('#bw-card').classList.toggle('upnext', !!soon);
    $('#bw-sub').textContent = t(`beweeg.part.${m.part}`);
    $('#bw-title').textContent = t('beweeg.step', { n: Math.min(game.index + 1, game.session.length), total: game.session.length });
    $('#bw-pic').innerHTML = moveSvg(move);
    $('#bw-how').textContent = game.paused && !game.done ? t('beweeg.paused') : t(`beweeg.how.${move}`);
    const up = game.session[game.index + 1];
    $('#bw-up').textContent = up && !soon ? t('beweeg.up', { move: t(`beweeg.move.${up.move}`) }) : '';
    const dancer = $('#bw-dancer');
    dancer.className = `dn dn-blokje bw-dancer pose-${soon ? 'rest' : MOVES[move].pose}`;
    dancer.setAttribute('aria-label', t('beweeg.stage'));
    room().dataset.move = move;
    const playBtn = $('#bw-play');
    playBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${game.paused ? PLAY : PAUSE}</svg>`;
    playBtn.setAttribute('aria-label', t(game.paused ? 'beweeg.play' : 'beweeg.pause'));
    playBtn.setAttribute('aria-pressed', String(!game.paused));
    const nextBtn = $('#bw-next');
    nextBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${NEXT}</svg>`;
    nextBtn.setAttribute('aria-label', t('beweeg.skip'));
    nextBtn.disabled = game.done;
    $('#bw-dots').setAttribute('aria-label', t('beweeg.count'));
    renderCount();
  }

  function renderCount() {
    if (!game) return;
    const soon = game.phase === 'next' ? game.session[game.index + 1] : null;
    // the dots: the count of eight while dancing; in the bar before the next move they count down
    [...$('#bw-dots').children].forEach((d, k) => {
      d.classList.toggle('on', !game.paused && (soon ? k < game.left : k < game.count));
      d.classList.toggle('soon', !!soon);
    });
    // dance and freeze: four beats dancing, four beats still as a statue
    const m = game.session[game.index];
    const frozen = !soon && !!m && m.move === 'freeze' && !game.paused && game.count >= 5;
    $('#bw-dancer').classList.toggle('frozen', frozen);
    const word = soon ? t('beweeg.soon', { move: t(`beweeg.move.${soon.move}`) }) : frozen ? t('beweeg.freezeNow') : t(`beweeg.move.${m ? m.move : 'march'}`);
    if ($('#bw-word').textContent !== word) $('#bw-word').textContent = word; // a live region: only a new word is read out
    $('#bw-card').classList.toggle('frozen', frozen);
  }

  $('#beweeg-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#bw-play').addEventListener('click', () => {
    music.unlock();
    tap();
    if (!game || game.done) return;
    // paused in the bar that showed the next move: go on with that move
    if (game.paused) play(game.phase === 'next' ? Math.min(game.index + 1, game.session.length - 1) : game.index);
    else pause();
  });
  $('#bw-next').addEventListener('click', () => {
    music.unlock();
    tap();
    next();
  });
  shell.onMutedChange(() => music.followMute());
  // the app goes to the background: the music stops and the session waits (pause)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    pause();
    music.suspend();
  });

  function leave() {
    pause();
    shell.hideOverlay();
    shell.show('beweeg-menu');
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('beweeg-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            moves: game.session.map((m) => m.move),
            parts: game.session.map((m) => m.part),
            index: game.index,
            move: game.session[game.index]?.move || null,
            count: game.count,
            paused: game.paused,
            done: game.done,
            mode: game.mode,
            length: game.length,
            song: game.song,
            bpm: game.bpm,
            seconds: game.seconds,
            beats: beatsShown,
            phase: game.phase,
            seen: [...(game.seen || [])],
            playing: player.playing,
            players: music.playing(),
            audio: music.state(),
            frozen: $('#bw-dancer').classList.contains('frozen'),
          },
        /** Start a session; `bpm` (tests only) plays it faster, so a whole session fits in a smoke test. */
        begin: (o) => begin(o),
        next: () => next(),
        pause: () => pause(),
        play: () => game && play(game.index),
      };
    },
  };
}
