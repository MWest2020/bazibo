// Boerderijgeluiden (Farm Sounds; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes.", "Bouw alle spellen,
// achter preview per spel."; release flag 'geluiden'). Which animal do you hear? A farm animal calls (a real CC0 recording
// shipped with the app, sounds.js: no voice, no microphone, nothing from the network); the child taps the animal it belongs to, among three
// (age 3), four (4), then five and six (5): one set of four rounds that grows, each with its own animals (rules.js). The
// big speaker button plays the call again. With the app's sound off the question
// becomes a picture: the animal is shown as a shadow ("Wie is dit?"), and the line says the sound is off. Right: the
// animal hops and the line says what it says ("Ja! De koe zegt boe."). Not right: that animal goes quiet with a kind
// line; after two tries the right one glows. Never "wrong", no timers; Voorlezen reads the question line when a
// grown-up turned it on (never the call itself, which is a sound, not speech).
//
// The rounds and a choice are pure (rules.js), the calls in sounds.js, the drawings in art.js. Saved (games.geluiden):
// stars per round (only ever raised; the set's ids 's1-1' to 's1-4'), the how-to cards seen (per round) and the last tier.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, SET, ROUND_LEN, fixedRound, nextRoundId, roundNumber, startQuestion, tryChoice, starsFor } from './rules.js';
import { animalSvg, howSvg, SPEAKER, stageSvg } from './art.js';
import { shadowSvg } from './shadow-art.js';
import * as sound from './sounds.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell } from '../../js/menu.js';
import { tagAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const NEXT_MS = 2200;
/** An age as an exact range for Leeftijden ('3' is '3-3'). */
const exact = (age) => (String(age).includes('-') ? age : `${age}-${age}`);

export function createGeluiden(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (tier) => meta.isLocked({ tier }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const muted = () => (typeof shell.isMuted === 'function' ? shell.isMuted() : sfx.isMuted());
  // the shadow is the question: with the sound off, or when the child (or a phone on silent) asked for it this round
  // (the review of #604: an iPhone's silent switch mutes the calls without the app's setting)
  const shadowNow = () => muted() || !!game?.shadow;

  // { tier, roundId, qs, i, st, mistakes, results, line, waiting, done }
  let game = null;
  let plays = 0;
  let timer = null;
  let calls = 0; // the calls played (the tests read it)

  shell.unlock.onChange(() => {
    if (onScreen('geluiden-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'geluiden-menu') renderMenu();
    if (name !== 'geluiden') {
      clearTimer();
      sound.suspend(); // the context sleeps too (it wakes on the next tap)
    }
  });
  shell.onLangChange(() => {
    if (onScreen('geluiden-menu')) renderMenu();
    if (game && onScreen('geluiden')) render();
  });
  shell.onMutedChange?.(() => {
    sound.followMute();
    if (game && !muted()) game.shadow = false; // the sound on again: the speaker comes back (also after Ik hoor niets)
    if (game && onScreen('geluiden')) render(); // the speaker or the shadow
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // in the background nothing goes on: no next question, no call (it would sound when the app comes back)
      clearTimer();
      sound.suspend();
    } else if (game && !game.done && game.waiting && onScreen('geluiden')) later(NEXT_MS, next); // never a call outside a tap at once
  });

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }
  function later(ms, fn) {
    clearTimer();
    const token = plays;
    timer = setTimeout(() => {
      timer = null;
      if (token === plays && game && onScreen('geluiden') && !document.hidden) fn();
    }, ms);
  }

  // ---------- menu ----------

  const tierLine = (tier) => t('geluiden.tierLine', { age: TIERS[tier].age, what: t(`geluiden.tier.${tier}`) });

  function renderMenu() {
    const box = $('#geluiden-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'geluiden-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('geluiden.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const head = document.createElement('div');
    head.className = 'gl-menu-art';
    head.innerHTML = howSvg();
    box.appendChild(head);
    const got = stars();
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(tierLine(tier)));
      const grid = document.createElement('div');
      tagAges(exact(TIERS[tier].age), line, grid); // Leeftijden (ages.js): exactly this age (a bare '3' means 3 and up)
      grid.className = 'level-grid gl-grid';
      grid.dataset.tier = tier;
      grid.dataset.foldHead = tierLine(tier);
      for (const { id } of SET.filter((x) => x.tier === tier)) {
        const r = roundNumber(id);
        const isLocked = locked(tier);
        const n = isLocked ? 0 : got[id] || 0;
        const b = levelCell({ num: r, stars: n, locked: isLocked });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('geluiden.roundLocked', { n: r }) : n ? t('geluiden.roundStars', { n: r, stars: n }) : t('geluiden.roundOpen', { n: r }));
        b.addEventListener('click', () => {
          tap();
          sound.unlock(); // a touch: the calls may sound from now on
          if (locked(tier)) offer();
          else startRound(id);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#geluiden-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('geluiden.lockedLead'));
  }

  // ---------- a round ----------

  function startRound(id) {
    const round = fixedRound(id);
    if (!round) return;
    if (locked(round.tier)) {
      offer();
      return;
    }
    plays++;
    clearTimer();
    if (store.loadGameOption(meta.id, 'lastTier', 't1') !== round.tier) store.saveGameOption(meta.id, 'lastTier', round.tier);
    game = { tier: round.tier, roundId: id, qs: round.questions, i: 0, st: startQuestion(), mistakes: 0, results: [], line: null, waiting: false, done: false };
    shell.show('geluiden');
    build();
    if (!seenHow()[id]) {
      shell.showOverlay({
        art: `<span class="gl-ov">${howSvg()}</span>`,
        title: t('geluiden.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: muted() ? t('geluiden.howShadow') : t(`geluiden.how.${round.questions[0].options.length}`), // "Nu zijn er vier dieren."
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [id]: true });
              shell.hideOverlay();
              sound.unlock();
              call(); // the first call once the card is gone
            },
          ],
        ],
      });
    } else call();
  }

  function resume() {
    if (!game || game.done) return;
    shell.show('geluiden');
    build();
    if (game.waiting) next(); // left in the pause after the last answer: the next question, or the end card
    else call();
  }

  function leave() {
    clearTimer();
    sound.suspend();
    shell.hideOverlay();
    shell.show('geluiden-menu');
  }
  $('#geluiden-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  const q = () => game.qs[game.i];
  const name = (a) => t(`geluiden.n.${a}`);

  /** The call of the question now (nothing while the sound is off: the shadow is the question then). */
  function call() {
    if (!game || game.done || !q() || shadowNow()) return;
    sound.unlock();
    const g = game;
    sound.play(q().animal, {
      // the speaker shows it sounds only once the call really starts (its file decoded)
      started: () => {
        calls++;
        const b = $('#gl-play');
        b.classList.remove('sounding');
        void b.offsetWidth;
        b.classList.add('sounding');
      },
      // the file did not come or does not decode here: the shadow, as with Ik hoor niets (never a silent speaker)
      failed: () => {
        if (game !== g || g.done || shadowNow()) return;
        g.shadow = true;
        render();
      },
    });
  }

  function build() {
    const opts = $('#gl-options');
    opts.textContent = '';
    if (!game.done && q()) {
      opts.dataset.n = String(q().options.length);
      for (const a of q().options) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'gl-animal';
        b.dataset.animal = a;
        b.innerHTML = `<span class="gl-animal-art">${animalSvg(a, '', { among: q().options })}</span><span class="gl-name"></span>`;
        b.addEventListener('click', () => choose(a));
        opts.appendChild(b);
      }
    }
    render();
  }

  function render() {
    if (!game) return;
    const x = q();
    const off = shadowNow();
    $('#gl-sub').textContent = t('geluiden.age', { age: TIERS[game.tier].age });
    $('#gl-title').textContent = t('geluiden.title', { n: roundNumber(game.roundId) });
    $('#gl-say').textContent = game.line ? game.line() : off ? t('geluiden.askShadow') : t('geluiden.ask'); // a closure: a language change says it again
    $('#gl-say').classList.toggle('why', !!game.line);
    // the question: the speaker (sound on) or the animal's shadow (sound off)
    const play = $('#gl-play');
    const shadow = $('#gl-shadow');
    play.hidden = off || game.done;
    shadow.hidden = !off || game.done;
    if (!play.firstElementChild) play.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SPEAKER}</svg><span class="gl-play-text"></span>`;
    play.querySelector('.gl-play-text').textContent = t('geluiden.again');
    play.removeAttribute('aria-label'); // its visible words are its name (label in name)
    const see = $('#gl-see');
    see.textContent = t('geluiden.showShadow');
    see.hidden = off || game.done;
    if (x && off) {
      if (shadow.dataset.animal !== x.animal || game.waiting !== (shadow.dataset.shown === '1')) {
        shadow.innerHTML = shadowSvg(x.animal); // its line is the stylesheet's (non-scaling, 3 px); the dog's own shadow shapes
        shadow.dataset.animal = x.animal;
      }
      shadow.classList.toggle('shown', game.waiting); // the shadow gets its colours once found
      shadow.dataset.shown = game.waiting ? '1' : '0';
      shadow.setAttribute('aria-label', game.waiting ? name(x.animal) : t('geluiden.shadowAria'));
    }
    for (const b of document.querySelectorAll('#gl-options .gl-animal')) {
      const a = b.dataset.animal;
      b.querySelector('.gl-name').textContent = name(a);
      b.setAttribute('aria-label', name(a));
      const tried = game.st.tried.includes(a);
      b.classList.toggle('tried', tried && !game.waiting);
      b.disabled = (tried && !game.waiting) || game.waiting;
      b.classList.toggle('help', !!x && game.st.help && !game.waiting && a === x.animal);
      b.classList.toggle('right', !!x && game.waiting && a === x.animal);
    }
    const dots = $('#gl-dots');
    dots.textContent = '';
    for (let k = 0; k < ROUND_LEN; k++) {
      const d = document.createElement('span');
      const r = game.results[k];
      d.className = `klok-dot${r === true ? ' good' : r === false ? ' bad' : ''}${k === game.i && !game.done ? ' now' : ''}`;
      dots.appendChild(d);
    }
    dots.setAttribute('aria-label', t('geluiden.dots', { done: Math.min(game.i + (game.waiting ? 1 : 0), ROUND_LEN), total: ROUND_LEN }));
  }

  $('#gl-play').addEventListener('click', () => {
    if (!game || game.done) return;
    tap();
    call();
  });

  // ---------- a choice ----------

  function choose(a) {
    if (!game || game.done || game.waiting) return;
    const x = q();
    const r = tryChoice(game.st, x, a);
    if (r.again) return;
    tap();
    sound.unlock();
    if (r.right) {
      game.results[game.i] = game.st.tried.length === 0;
      game.waiting = true;
      game.line = () => t(`geluiden.yes.${a}`);
      const el = $(`#gl-options .gl-animal[data-animal="${CSS.escape(a)}"] .gl-animal-art`);
      el?.classList.remove('hop');
      void el?.offsetWidth;
      el?.classList.add('hop');
      if (!shadowNow()) sound.play(a); // its call once more, now with its picture (not in a round the child asked to be quiet)
      render();
      $('#gl-play:not([hidden])')?.focus({ preventScroll: true }); // the options are quiet now: the focus waits on the speaker
      later(NEXT_MS, next);
    } else {
      if (r.counted) game.mistakes++;
      game.st = r.st;
      game.line = () => t(shadowNow() ? 'geluiden.noShadow' : 'geluiden.no', { animal: t(`geluiden.the.${a}`) }); // heard or seen, as it is now
      // the right one glows after two tries: a screen reader hears which
      if (game.st.help) game.line = () => t('geluiden.helpLine', { animal: name(x.animal) });
      sfx.boop();
      render();
      keepFocus();
    }
  }

  function next() {
    clearTimer();
    game.waiting = false;
    game.i++;
    game.st = startQuestion();
    game.line = null;
    if (game.i >= ROUND_LEN) {
      finish();
      return;
    }
    build();
    keepFocus();
    call();
  }

  /** The focus was on an animal that is quiet now (or replaced): it goes to the first one that can be tapped. */
  function keepFocus() {
    const a = document.activeElement;
    if (a && a !== document.body && !a.closest?.('#gl-options') && a.isConnected) return;
    if (a && a.closest?.('#gl-options') && !a.disabled) return;
    $('#gl-options .gl-animal:not(:disabled)')?.focus({ preventScroll: true });
  }

  function finish() {
    game.done = true;
    sound.stop();
    const n = starsFor(game.mistakes);
    store.recordStars(meta.id, game.roundId, n);
    build();
    sfx.chime();
    const g = game;
    const buttons = [];
    let text = t('geluiden.winText');
    const nx = nextRoundId(g.roundId);
    if (nx && !locked(fixedRound(nx).tier)) buttons.push([t('geluiden.next'), 'big primary', () => (shell.hideOverlay(), startRound(nx))]);
    else if (nx) {
      text = `${text} ${t('geluiden.lastFree')}`;
      buttons.push([t('geluiden.more'), 'big primary', () => (shell.show('geluiden-menu'), offer())]);
    }
    buttons.push([t('geluiden.againRound'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    buttons.push([t('geluiden.rounds'), 'big secondary', () => shell.show('geluiden-menu')]);
    shell.showOverlay({
      art: `<span class="gl-ov-end"><span class="gl-ov-animal">${animalSvg(g.qs[ROUND_LEN - 1].animal)}</span><span class="gl-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</span></span>`,
      title: t(`geluiden.win${n}`),
      text,
      buttons,
    });
  }

  $('#gl-options').addEventListener('animationend', (e) => e.target.classList?.remove('hop'));
  $('#gl-play').addEventListener('animationend', () => $('#gl-play').classList.remove('sounding'));

  // "Ik hoor niets": the shadow for this round (a phone on silent, a child who cannot hear it now)
  const see = document.createElement('button');
  see.type = 'button';
  see.id = 'gl-see';
  see.className = 'btn secondary gl-see';
  see.hidden = true;
  document.querySelector('#screen-geluiden .gl-hear')?.after(see);
  see.addEventListener('click', () => {
    if (!game || game.done) return;
    tap();
    game.shadow = true;
    sound.stop();
    render();
    $('#gl-options .gl-animal:not(:disabled)')?.focus({ preventScroll: true }); // the button is gone: the focus on the first answer
  });

  // the stage's farm sky behind the speaker or the shadow (decoration)
  const stage = document.querySelector('#screen-geluiden .gl-hear');
  if (stage && !stage.querySelector('.gl-stage-art')) {
    const sky = document.createElement('span');
    sky.className = 'gl-stage-art';
    sky.setAttribute('aria-hidden', 'true');
    sky.innerHTML = stageSvg();
    stage.prepend(sky);
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('geluiden-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            tier: game.tier,
            roundId: game.roundId,
            i: game.i,
            q: q() ? JSON.parse(JSON.stringify(q())) : null,
            tried: game.st.tried.slice(),
            help: game.st.help,
            mistakes: game.mistakes,
            waiting: game.waiting,
            done: game.done,
            line: game.line ? game.line() : null,
            muted: muted(),
            calls,
          },
        start: (id) => startRound(id),
        next: () => game?.waiting && next(),
        stars: () => stars(),
      };
    },
  };
}
