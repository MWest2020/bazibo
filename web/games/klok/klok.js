// Klok kijken: learn to tell the time on a friendly analogue clock.
//   Zet de klok    turn the hands (drag, or + and -) to the time in words and digits
//   Hoe laat is het?   pick the right time for the clock shown
//   Dagritme       (youngest) pick the clock for breakfast, school, bedtime, with a sun or a moon
//   Digitaal       digital clocks: to and from the analogue clock, set one with steppers, say it
//                  in words, the 24-hour clock with the parts of the day (three tiers, time.js)
//   Wekker zetten  set an alarm clock with up and down buttons to the time someone wants to wake
//                  up, given in words (and on a clock for the youngest); then it rings, softly
// Five tiers from whole hours to single minutes and the 24-hour clock; a round is 10 questions (Dagritme with
// 'klok-kunst': 5 per part of the day, 7 at random) and
// earns stars by mistakes. The time logic lives in time.js, the pictures in art.js; the shell
// (web/js/main.js) owns the overlay card, the sound settings and the purchase, passed in as `shell`.
//
// Saved (games.klok): stars per round (`stars`, only ever raised), random rounds done per mode and
// tier (`random`), and which how-to cards were seen (`howSeen`). All read from the save each time.
// An unfinished round is kept while the app stays open ("keep playing"), not across a restart.
import { meta } from './meta.js';
import {
  TIERS,
  MODES,
  ROUNDS_PER_TIER,
  makeRound,
  starsFor,
  phrase,
  digital,
  label,
  hashSeed,
  sameFace,
  minuteOf,
  hour12,
  pointAngle,
  pickHand,
  minuteDrag,
  dragHour,
  nudge,
  hintHand,
  minutePosition,
  tiersOf,
  DIG_TIERS,
  DIG_SET_KINDS,
  digLabel,
  digIs24,
  digStep,
  digital12,
  isPm,
  phrase24,
  partWord,
  partAlone,
  phraseWithPart,
  dayPart,
  stepDigit,
  ALARM_TIERS,
  alarmStep,
  stepAlarm,
  alarmRight,
  alarmDisplay,
  alarmPhrase,
} from './time.js';
import { clockSvg, setHands, modeSvg, activitySvg, digitalSvg, dayStripSvg, alarmClockSvg } from './art.js';
import { getLang, usEnglish } from '../../js/i18n.js';
import { isOn } from '../../js/release.js';
import * as store from '../../js/storage.js';
import { growHandle } from '../../js/groeibeloning.js';
import { newSeed, randomCard } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { optionCard, menuLine, levelCell } from '../../js/menu.js';
import { tagAges, shownOr, applyAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
// the alarm clock's arrows: up (later) and down (earlier)
const ARROW_UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15.5 12 8l7 7.5z" fill="currentColor"/></svg>';
const ARROW_DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8.5 12 16l7-7.5z" fill="currentColor"/></svg>';
const BULB = '<path d="M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2zm-3 18h6v1a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z"/>';

export function createKlok(shell) {
  // Groeiend plantje of diertje (flag 'ouders-groeien'): does nothing unless the shell gives it (groeibeloning.js)
  const grow = growHandle(shell, 'klok');
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const randomDone = () => store.loadRandomSolved(meta.id);

  // { mode, tier, roundId (null when random), seed, qs, i, cur, mistakes, results, waiting, done }
  let game = null;
  let plays = 0; // counts rounds started, so a late timer never acts on a newer round
  let timer = null;
  let drag = null; // { hand, id } while a finger turns a hand
  let tickN = 0;

  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const locked = (mode, tier) => meta.isLocked({ mode, tier }, shell.unlock.owned);
  const tierInfo = () => TIERS[game.tier];
  const q = () => game.qs[game.i];
  const isDig = () => game?.mode === 'dig';
  const digSetting = () => isDig() && DIG_SET_KINDS.includes(q()?.kind);
  const isAlarm = () => game?.mode === 'alarm';
  const alarm24 = () => ALARM_TIERS[game.tier].h24;
  // American English (flag 'en-us', web/js/en-us.js): a.m. and p.m. wherever the 24-hour clock is (Common Core
  // 2.MD.C.7: "to the nearest five minutes, using a.m. and p.m."); the times, rounds and answers stay the same
  const ampm = () => (usEnglish() ? [t('klok.am'), t('klok.pm')] : null);
  /** A 24-hour time in writing: "14:25", or "2:25 p.m." on en-US. */
  const d24 = (x) => digital(x, { h24: true, ampm: ampm() });
  /** A 24-hour time on a digital face: "14:25", or "02:25" with a.m. or p.m. under it on en-US. */
  const face24 = (x) => (ampm() ? { text: digital12(x), ampm: ampm()[isPm(x) ? 1 : 0] } : { text: digital(x, { h24: true }), ampm: '' });
  /** A question answered by setting a clock with its buttons: the digital set kinds and the alarm. */
  const stepping = () => digSetting() || isAlarm();

  shell.unlock.onChange(() => {
    if (onScreen('klok-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'klok-menu') renderMenu();
    if (name !== 'klok') clearTimer();
  });
  shell.onLangChange(() => {
    if (onScreen('klok-menu')) renderMenu();
    if (game && !game.done) render();
  });

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  // ---------- menu ----------

  // The menu has two levels: first the four kinds of round (the daily rhythm first, for the
  // youngest; the digital clock last, for the oldest), then the rounds of one kind by age.
  // `menuMode` is the kind being shown, or null.
  let menuMode = null;
  const MENU_ORDER = ['day', 'set', 'read', 'alarm', 'dig'];
  const modeAge = (mode) => (mode === 'day' ? '4-6' : mode === 'dig' ? '7-10' : mode === 'alarm' ? '6-10' : '5-10');
  const tierAge = (mode, tier) => (mode === 'day' ? '4-6' : mode === 'dig' ? DIG_TIERS[tier].age : mode === 'alarm' ? ALARM_TIERS[tier].age : TIERS[tier].age);
  const tierWhat = (mode, tier) => t(mode === 'day' ? 'klok.tier.day' : mode === 'dig' ? `klok.digTier.${tier}` : mode === 'alarm' ? `klok.alarmTier.${tier}` : `klok.tier.${tier}`);
  const lastTier = () => store.loadGameOption(meta.id, 'lastTier', {}) || {};

  function renderMenu() {
    const box = $('#klok-menu');
    box.textContent = '';
    $('#klok-menu-title').textContent = menuMode ? t(`klok.mode.${menuMode}`) : t('klok.menu');
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'klok-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('klok.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    if (!menuMode) {
      for (const mode of MENU_ORDER) {
        const b = optionCard({
          art: modeSvg(mode),
          title: t(`klok.mode.${mode}`),
          sub: t(`klok.mode.${mode}Sub`),
          age: t('klok.ages', { age: modeAge(mode) }),
          cls: 'wide',
        });
        b.dataset.mode = mode;
        tagAges(modeAge(mode), b); // Leeftijden (ages.js): a kind of round outside a parent's ages hides
        b.addEventListener('click', () => {
          tap();
          menuMode = mode;
          renderMenu();
          $('#screen-klok-menu .levels-scroll').scrollTop = 0;
        });
        box.appendChild(b);
      }
      applyAges(box); // this level of the menu has no fold
      return;
    }
    const mode = menuMode;
    const got = stars();
    const done = randomDone();
    const tiers = tiersOf(mode);
    const rtier = shownOr(tiers.includes(lastTier()[mode]) ? lastTier()[mode] : tiers[0], tiers, (k) => tierAge(mode, k)); // Leeftijden: never a level outside a parent's ages
    const rgrid = document.createElement('div');
    rgrid.className = 'level-grid klok-grid';
    rgrid.appendChild(
      randomCard({
        t,
        tap,
        title: tiers.length > 1 ? `${t('random.play')} · ${tierWhat(mode, rtier)}` : null,
        locked: !shell.unlock.owned,
        solved: done[`${mode}-${rtier}`] || 0,
        done: true,
        onPlay: () => playRandom(mode, rtier),
        onLocked: () => shell.offerUnlock(t('klok.randomLead')),
      }),
    );
    box.appendChild(rgrid);
    for (const tier of tiers) {
      const line = box.appendChild(menuLine(t('klok.tierLine', { age: tierAge(mode, tier), what: tierWhat(mode, tier) })));
      const grid = document.createElement('div');
      grid.className = 'level-grid klok-grid';
      grid.dataset.tier = `${mode}-${tier}`;
      tagAges(tierAge(mode, tier), line, grid); // Leeftijden (ages.js): a level outside a parent's ages hides
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${mode}-${tier}-${r}`;
        const n = got[id] || 0;
        const b = levelCell({ num: r, stars: n, locked: locked(mode, tier) });
        b.dataset.round = id;
        if (locked(mode, tier)) {
          b.setAttribute('aria-label', t('klok.roundLocked', { n: r }));
          b.addEventListener('click', () => {
            tap();
            offer();
          });
        } else {
          b.setAttribute('aria-label', n ? t('klok.roundStars', { n: r, stars: n }) : t('klok.roundOpen', { n: r }));
          b.addEventListener('click', () => {
            tap();
            startRound(id);
          });
        }
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  /** The menu's back: from one kind of round to the four kinds, from there to the home screen. */
  function menuBack() {
    if (menuMode) {
      menuMode = null;
      renderMenu();
    } else shell.show('home');
  }
  $('#klok-menu-back').addEventListener('click', () => {
    tap();
    menuBack();
  });

  function offer() {
    shell.offerUnlock(t('klok.lockedLead'));
  }

  // ---------- rounds ----------

  function startRound(id) {
    const [mode, tier, r] = id.split('-');
    if (!MODES.includes(mode) || !tiersOf(mode).includes(tier) || !(Number(r) >= 1 && Number(r) <= ROUNDS_PER_TIER)) return;
    if (locked(mode, tier)) {
      offer();
      return;
    }
    begin({ mode, tier, roundId: id, seed: hashSeed(`klok:${id}`) });
  }

  function playRandom(mode, tier, seed = null) {
    if (!shell.unlock.owned) {
      shell.offerUnlock(t('klok.randomLead'));
      return;
    }
    begin({ mode, tier, roundId: null, seed: seed ?? newSeed() });
  }

  function begin({ mode, tier, roundId, seed }) {
    plays++;
    menuMode = mode; // "Rounds" and the back button land on this kind of round
    if (lastTier()[mode] !== tier) store.saveGameOption(meta.id, 'lastTier', { ...lastTier(), [mode]: tier });
    clearTimer();
    const round = roundId ? Number(roundId.split('-')[2]) : 0;
    // the redrawn pictures ('klok-kunst') bring the daily rhythm's fifteen activities, a part of the day a round
    // (Mark, 17 Dec 2026: "Dagritme is 10 tekeningen waarvan 4 hetzelfde?"); a round then has 5 or 7 questions
    const qs = makeRound({ mode, tier, seed, lang: getLang(), round, dayParts: isOn('klok-kunst') });
    const step = mode === 'dig' ? digStep(tier, round) : mode === 'alarm' ? alarmStep(tier, round) : TIERS[tier].step; // the minute steppers of the digital clock
    game = { mode, tier, roundId, seed, qs, step, i: 0, cur: qs[0].start ?? 0, mistakes: 0, results: [], waiting: false, done: false, hint: false };
    shell.show('klok');
    render();
    grow.start(qs.length, $('#klok-dots')); // a step per question done (after the explanation too: it is done then)
    if (!seenHow()[mode]) {
      shell.showOverlay({
        art: `<span class="klok-ov">${modeSvg(mode)}</span>`,
        title: t('klok.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`klok.how.${mode}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [mode]: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function resume() {
    if (!game || game.done) return;
    shell.show('klok');
    if (game.waiting) nextQuestion(); // the explanation card was up when the child left
    else render();
  }

  /** Android back and the menu button: to the menu, the round is kept ("keep playing"). */
  function leave() {
    clearTimer();
    shell.hideOverlay();
    shell.show('klok-menu');
  }

  // ---------- one question ----------

  function render() {
    if (!game) return;
    const { mode } = game;
    $('#klok-sub').textContent = t(`klok.mode.${mode}`);
    $('#klok-title').textContent = game.roundId ? t('klok.round', { n: game.roundId.split('-')[2] }) : t('random.title');
    $('#screen-klok').dataset.mode = mode;
    $('#screen-klok').dataset.kind = q().kind || '';
    renderPrompt();
    renderFace();
    renderControls();
    renderDots();
    setStatus('');
  }

  function renderPrompt() {
    const box = $('#klok-prompt');
    box.textContent = '';
    const lang = getLang();
    const it = q();
    if (isDig()) renderDigPrompt(box, it, lang);
    else if (isAlarm()) {
      const lead = document.createElement('span');
      lead.className = 'klok-lead';
      lead.textContent = t('klok.alarm.wants', { who: t(`klok.alarm.who.${it.who}`) });
      const big = document.createElement('span');
      big.className = 'klok-target';
      big.textContent = capital(alarmPhrase(it.target, alarm24(), lang));
      box.append(lead, big);
    } else if (game.mode === 'set') {
      const lead = document.createElement('span');
      lead.className = 'klok-lead';
      lead.textContent = t('klok.setTo');
      const big = document.createElement('span');
      big.className = 'klok-target';
      const dig = document.createElement('span');
      dig.className = 'klok-digital';
      if (tierInfo().digital24) {
        big.textContent = d24(it.target);
        big.classList.add('digits');
        dig.textContent = '';
        dig.hidden = true;
      } else {
        big.textContent = capital(phrase(it.target, lang));
        dig.textContent = digital(it.target);
      }
      box.append(lead, big, dig);
    } else if (game.mode === 'read') {
      const lead = document.createElement('span');
      lead.className = 'klok-target small';
      lead.textContent = t('klok.how.read');
      box.append(lead);
    } else {
      const lead = document.createElement('span');
      lead.className = 'klok-lead';
      lead.textContent = t('klok.whenDo');
      const what = document.createElement('span');
      what.className = 'klok-target';
      what.textContent = t(`klok.act.${it.activity}`);
      box.append(lead, what);
    }
  }

  function renderFace() {
    const face = $('#klok-face');
    const it = q();
    face.dataset.face = '';
    if (isDig()) renderDigFace(face, it);
    else if (isAlarm()) renderAlarmFace(face, it);
    else if (game.mode === 'set') {
      face.innerHTML = clockSvg(game.cur, { id: 'kc' });
      face.setAttribute('aria-label', t('klok.clockAria'));
      face.classList.add('interactive');
    } else if (game.mode === 'read') {
      face.innerHTML = clockSvg(it.target, { id: 'kc', dayPart: tierInfo().dayPart });
      face.setAttribute('aria-label', `${t('klok.readAria')}`);
      face.classList.remove('interactive');
    } else {
      face.innerHTML = activitySvg(it.activity); // the daily rhythm: the picture is the question
      face.setAttribute('aria-label', t(`klok.act.${it.activity}`));
      face.classList.remove('interactive');
    }
    face.classList.toggle('activity', game.mode === 'day' || face.dataset.face === 'bed');
    face.classList.toggle('hinting', false);
  }

  function renderControls() {
    const box = $('#klok-controls');
    box.textContent = '';
    box.dataset.mode = game.mode;
    const lang = getLang();
    const it = q();
    if (isDig()) renderDigControls(box, it, lang);
    else if (isAlarm()) renderAlarmControls(box);
    else if (game.mode === 'set') {
      const step = Math.min(tierInfo().step, 60);
      const group = (hand, labelKey, minusKey, plusKey, by) => {
        const g = document.createElement('div');
        g.className = `klok-nudge ${hand}`;
        const name = document.createElement('span');
        name.className = 'klok-nudge-name';
        name.textContent = t(labelKey);
        const minus = button('−', `klok-btn round ${hand}`, () => setTime(nudge(game.cur, -by)), t(minusKey));
        const plus = button('+', `klok-btn round ${hand}`, () => setTime(nudge(game.cur, by)), t(plusKey));
        minus.dataset.nudge = `${hand}-`;
        plus.dataset.nudge = `${hand}+`;
        g.append(minus, name, plus);
        return g;
      };
      const row = document.createElement('div');
      row.className = 'klok-nudges';
      row.appendChild(group('hour', 'klok.hourHand', 'klok.hourMinus', 'klok.hourPlus', 60));
      if (step < 60) row.appendChild(group('minute', 'klok.minuteHand', 'klok.minuteMinus', 'klok.minutePlus', step));
      const check = button(t('klok.check'), 'btn big primary klok-check', check_);
      check.id = 'klok-check';
      box.append(row, check);
    } else if (game.mode === 'read') {
      const grid = document.createElement('div');
      grid.className = `klok-options n${it.options.length}`;
      grid.setAttribute('role', 'group');
      grid.setAttribute('aria-label', t('klok.options'));
      it.options.forEach((o, k) => {
        const text = label(o.t, game.tier, lang, ampm());
        const b = button(tierInfo().digital24 ? text : capital(text), `klok-option${tierInfo().digital24 ? ' digits' : ''}`, () => answer(k));
        b.dataset.option = String(k);
        grid.appendChild(b);
      });
      box.appendChild(grid);
    } else {
      const grid = document.createElement('div');
      grid.className = 'klok-options clocks';
      grid.setAttribute('role', 'group');
      grid.setAttribute('aria-label', t('klok.options'));
      it.options.forEach((o, k) => {
        const b = button('', 'klok-option clock', () => answer(k), phraseWithPart(o.t, lang));
        b.innerHTML = clockSvg(o.t, { dayPart: true, small: true });
        b.dataset.option = String(k);
        grid.appendChild(b);
      });
      box.appendChild(grid);
    }
  }

  function button(text, cls, fn, aria = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = text;
    if (aria) b.setAttribute('aria-label', aria);
    b.addEventListener('click', () => {
      if (!game || game.waiting || overlayUp()) return;
      sfx.unlock();
      fn();
    });
    return b;
  }

  function renderDots() {
    const box = $('#klok-dots');
    box.textContent = '';
    for (let k = 0; k < game.qs.length; k++) {
      const d = document.createElement('span');
      const r = game.results[k];
      d.className = `klok-dot${r === true ? ' good' : r === false ? ' bad' : ''}${k === game.i && !game.done ? ' now' : ''}`;
      box.appendChild(d);
    }
    box.setAttribute('aria-label', t('klok.progress', { done: Math.min(game.i, game.qs.length), total: game.qs.length }));
  }

  let statusText = '';
  function setStatus(text) {
    statusText = text;
    $('#klok-status').textContent = statusText;
  }

  // ---------- setting the clock ----------

  function setTime(next) {
    if (isAlarm()) return digSet(((next % 1440) + 1440) % (alarm24() ? 1440 : 720));
    if (digSetting()) return digSet(((next % 720) + 720) % 720);
    if (!game || game.mode !== 'set' || game.waiting) return;
    if (next === game.cur) return;
    game.cur = next;
    setHands($('#klok-face'), 'kc', game.cur);
    sfx.ticktock(tickN++);
    if (game.hint) showHint(); // the highlighted hand follows what is still wrong
  }

  function check_() {
    if (!game || game.waiting) return;
    if (isAlarm()) {
      const it = q();
      if (alarmRight(game.cur, it.target, alarm24())) correct();
      else wrong(() => showSetter(it.target));
      return;
    }
    if (digSetting()) {
      const it = q();
      if (sameFace(game.cur, it.target)) correct();
      else wrong(() => showSetter(it.target));
      return;
    }
    if (game.mode !== 'set') return;
    const it = q();
    if (sameFace(game.cur, it.target)) correct();
    else {
      wrong(() => {
        game.cur = it.target;
        setHands($('#klok-face'), 'kc', game.cur);
      });
    }
  }

  // Dragging a hand: pointer events on the clock. The nearer hand (by angle) follows the finger.
  const face = $('#klok-face');
  const toSvg = (e) => {
    const svg = face.querySelector('svg');
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM();
    return m ? pt.matrixTransform(m.inverse()) : null;
  };
  face.addEventListener('pointerdown', (e) => {
    if (!game || game.mode !== 'set' || game.waiting || overlayUp()) return;
    const p = toSvg(e);
    if (!p) return;
    const r = Math.hypot(p.x - 100, p.y - 100);
    if (r > 104) return; // outside the clock
    e.preventDefault();
    sfx.unlock();
    const a = pointAngle(p.x, p.y, 100, 100);
    let hand = pickHand(a, r, game.cur);
    if (hand === 'minute' && tierInfo().step >= 60) hand = 'hour'; // whole hours: the long hand stays on 12
    // the long hand follows the finger the shortest way round, also from where it lands
    drag = { hand, id: e.pointerId, md: hand === 'minute' ? minuteDrag(game.cur, a, tierInfo().step) : null };
    face.setPointerCapture?.(e.pointerId);
    face.querySelector(`#kc-${hand}`)?.classList.add('grabbed');
    setTime(drag.md ? drag.md.first : dragHour(game.cur, a));
  });
  face.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = toSvg(e);
    if (p) moveTo(pointAngle(p.x, p.y, 100, 100));
  });
  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    face.querySelector(`#kc-${drag.hand}`)?.classList.remove('grabbed');
    drag = null;
  };
  face.addEventListener('pointerup', endDrag);
  face.addEventListener('pointercancel', endDrag);
  function moveTo(a) {
    if (!drag || !game) return;
    setTime(drag.md ? drag.md.move(a) : dragHour(game.cur, a));
  }

  // ---------- answering ----------

  function answer(k) {
    if (!game || game.mode === 'set' || stepping() || game.waiting) return;
    const it = q();
    const o = it.options[k];
    const buttons = [...document.querySelectorAll('#klok-controls .klok-option')];
    if (o.correct) {
      buttons[k]?.classList.add('right');
      correct();
    } else {
      buttons[k]?.classList.add('wrong');
      const right = it.options.findIndex((x) => x.correct);
      buttons[right]?.classList.add('right');
      wrong();
    }
  }

  function correct() {
    game.results[game.i] = true;
    game.waiting = true;
    const ring = isAlarm();
    if (ring) {
      // the alarm goes off: a soft "tring tring" and the bells wiggle (not with reduced motion)
      sfx.alarmBell();
      setStatus(t('klok.alarm.rings', { who: t(`klok.alarm.who.${q().who}`) }));
      $('#klok-setter-display')?.classList.add('ringing');
    } else {
      sfx.chime();
      setStatus(t('klok.good'));
      $('#klok-face').classList.add('happy');
    }
    renderDots();
    const token = plays;
    timer = setTimeout(() => {
      timer = null;
      if (token !== plays) return;
      $('#klok-face').classList.remove('happy');
      nextQuestion();
    }, ring ? 1600 : 900);
  }

  function wrong(showRight = () => {}) {
    game.results[game.i] = false;
    game.mistakes++;
    game.waiting = true;
    sfx.boop();
    renderDots();
    showRight();
    const it = q();
    const lang = getLang();
    const dig = isDig() || isAlarm() ? digWhy(it, lang) : null;
    const time = game.mode === 'day' ? phraseWithPart(it.target, lang) : tierInfo().digital24 ? d24(it.target) : phrase(it.target, lang);
    const text = dig ? dig.text : game.mode === 'day' ? t('klok.whyDay', { what: t(`klok.act.${it.activity}`), time }) : `${t('klok.itIs', { time })} ${explain(it.target)}`;
    const token = plays;
    // a moment to see the right answer on the clock or the buttons, then the explanation
    timer = setTimeout(() => {
      timer = null;
      if (token !== plays || !onScreen('klok')) return;
      shell.showOverlay({
        art: dig ? dig.art : `<span class="klok-ov">${clockSvg(it.target, { dayPart: game.mode !== 'set' && (game.mode === 'day' || tierInfo().dayPart), small: true })}</span>`,
        title: t('klok.wrongTitle'),
        text,
        buttons: [[t('klok.goOn'), 'big primary', () => (shell.hideOverlay(), nextQuestion())]],
      });
    }, 700);
  }

  /** Why: where the hands are, and for the 24-hour clock which half of the day it is. */
  function explain(target) {
    const h = hour12(target);
    const next = h === 12 ? 1 : h + 1;
    const m = minuteOf(target);
    let why;
    if (m === 0) why = t('klok.whyWhole', { h });
    else if (minutePosition(target) !== null) why = t('klok.whyNumber', { pos: minutePosition(target), h, next });
    else {
      // between two numbers: count the little marks after the number before it
      const before = Math.floor(m / 5) || 12;
      const n = m % 5;
      why = t(n === 1 ? 'klok.whyMark1' : 'klok.whyMarks', { n, pos: before, h, next });
    }
    if (game.mode !== 'dig' && tierInfo().digital24) {
      const day = (((target % 1440) + 1440) % 1440);
      const am = day % 720;
      const pm = am + 720;
      why = `${why} ${t('klok.why24', { a: d24(am), aPart: partAlone(am, getLang()), b: d24(pm), bPart: partAlone(pm, getLang()) })}`;
    }
    return why;
  }

  function nextQuestion() {
    if (!game) return;
    if (game.waiting) grow.step(); // the question is done (answered, or explained after a miss): the plant grows
    game.waiting = false;
    game.hint = false;
    game.i++;
    if (game.i >= game.qs.length) {
      finish();
      return;
    }
    game.cur = q().start ?? game.cur;
    render();
  }

  function finish() {
    game.done = true;
    const n = starsFor(game.mistakes);
    if (game.roundId) store.recordStars(meta.id, game.roundId, n);
    else store.recordRandomSolved(meta.id, `${game.mode}-${game.tier}`);
    renderDots();
    sfx.chime();
    const right = game.results.filter(Boolean).length;
    const g = game;
    const buttons = [];
    let text = t('klok.winText', { right, total: g.qs.length });
    if (!g.roundId) {
      text = `${text} ${t('random.done', { n: randomDone()[`${g.mode}-${g.tier}`] || 1 })}`;
      buttons.push([t('random.new'), 'big primary', () => (shell.hideOverlay(), playRandom(g.mode, g.tier))]);
    } else {
      const next = nextRoundId(g.roundId);
      if (next && !locked(next.split('-')[0], next.split('-')[1])) buttons.push([t('klok.next'), 'big primary', () => (shell.hideOverlay(), startRound(next))]);
      else if (next) {
        text = `${text} ${t('klok.lastFree')}`;
        buttons.push([t('klok.more'), 'big primary', () => (shell.show('klok-menu'), offer())]);
      }
      buttons.push([t('klok.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    }
    buttons.push([t('klok.rounds'), buttons.length ? 'big secondary' : 'big primary', () => shell.show('klok-menu')]);
    shell.showOverlay(
      grow.endCard({
        art: [0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`klok.win${n}`),
        text,
        buttons,
      }),
    );
  }

  /** The next round of the same kind: the next round of this tier, then the first of the next tier. */
  function nextRoundId(id) {
    const [mode, tier, r] = id.split('-');
    if (Number(r) < ROUNDS_PER_TIER) return `${mode}-${tier}-${Number(r) + 1}`;
    const tiers = tiersOf(mode);
    const k = tiers.indexOf(tier);
    return k >= 0 && k + 1 < tiers.length ? `${mode}-${tiers[k + 1]}-1` : null;
  }

  // ---------- digital clocks ----------

  const digLabels = () => [t('klok.dig.hours'), t('klok.dig.minutes')];

  function renderDigPrompt(box, it, lang) {
    const span = (cls, text) => {
      const el = document.createElement('span');
      el.className = cls;
      el.textContent = text;
      return el;
    };
    const k = it.kind;
    if (k === 'setP') box.append(span('klok-lead', t('klok.dig.setP')), span('klok-target', capital(phrase(it.target, lang))));
    else if (k === 'write24') box.append(span('klok-lead', t('klok.dig.write24')), span('klok-target', capital(phrase24(it.target, lang))));
    else if (k === 'clock24') box.append(span('klok-lead', t('klok.dig.clock24')), span('klok-target', t('klok.dig.partIs', { part: partAlone(it.target, lang) })));
    else box.append(span('klok-target small', t(`klok.dig.${k === 'say24' ? 'say' : k}`)));
  }

  function renderDigFace(face, it) {
    const k = it.kind;
    face.classList.remove('interactive', 'activity');
    if (k === 'd2a' || k === 'say' || k === 'say24') {
      const shown = k === 'say24' ? face24(it.target) : { text: digital12(it.target), ampm: '' };
      face.innerHTML = digitalSvg(shown.text, { blink: true, ampm: shown.ampm });
      face.setAttribute('aria-label', `${t('klok.dig.clockAria')}: ${k === 'say24' ? d24(it.target) : shown.text}`);
      face.dataset.face = 'digital';
    } else if (k === 'write24' || k === 'later') {
      face.innerHTML = dayStripSvg({ part: k === 'write24' ? dayPart(it.target) : null, ampm: ampm() });
      face.setAttribute('aria-label', t('klok.dig.stripAria'));
      face.dataset.face = 'strip';
    } else {
      // the analogue clock: the question (a2d, setA, clock24), or following the steppers (setP)
      face.innerHTML = clockSvg(k === 'setP' ? game.cur : it.target, { id: 'kc' });
      face.setAttribute('aria-label', t('klok.readAria'));
      face.dataset.face = 'analog';
    }
  }

  function renderDigControls(box, it, lang) {
    const k = it.kind;
    if (DIG_SET_KINDS.includes(k)) {
      const setter = document.createElement('div');
      setter.className = 'klok-setter';
      const disp = document.createElement('div');
      disp.id = 'klok-setter-display';
      disp.className = 'klok-setter-display';
      disp.setAttribute('role', 'img');
      const steps = (part) => {
        const g = document.createElement('div');
        g.className = `klok-steps ${part}`;
        for (const dir of [1, -1]) {
          const key = `klok.dig.${part}${dir > 0 ? 'Plus' : 'Minus'}`;
          const b = button(dir > 0 ? '+' : '−', `klok-btn round ${part}`, () => digSet(stepDigit(game.cur, part, dir, game.step)), t(key));
          b.dataset.step = `${part}${dir > 0 ? '+' : '-'}`;
          g.appendChild(b);
        }
        return g;
      };
      setter.append(disp, steps('hour'), steps('minute'), sayLive());
      const check = button(t('klok.check'), 'btn big primary klok-check', check_);
      check.id = 'klok-check';
      const row = document.createElement('div');
      row.className = 'klok-setrow';
      row.append(setter, check);
      box.appendChild(row);
      showSetter(game.cur);
      return;
    }
    const grid = document.createElement('div');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', t('klok.options'));
    if (k === 'd2a') {
      grid.className = 'klok-options clocks';
      it.options.forEach((o, n) => {
        const b = button('', 'klok-option clock', () => answer(n), phrase(o.t, lang));
        b.innerHTML = clockSvg(o.t, { small: true });
        b.dataset.option = String(n);
        grid.appendChild(b);
      });
    } else if (k === 'say' || k === 'say24') {
      grid.className = `klok-options words n${it.options.length}`;
      it.options.forEach((o, n) => {
        const b = button(capital(digLabel(k, o.t, lang, ampm())), 'klok-option', () => answer(n));
        b.dataset.option = String(n);
        grid.appendChild(b);
      });
    } else {
      grid.className = `klok-options digis n${it.options.length}`;
      it.options.forEach((o, n) => {
        const text = digLabel(k, o.t, lang, ampm());
        const b = button('', 'klok-option digi', () => answer(n), text);
        const shown = digIs24(k) ? face24(o.t) : { text, ampm: '' };
        b.innerHTML = digitalSvg(shown.text, { ampm: shown.ampm });
        b.dataset.option = String(n);
        b.dataset.time = text;
        grid.appendChild(b);
      });
    }
    box.appendChild(grid);
  }

  /** The digital clock being set shows `x` (and the analogue clock follows it when it is not the question). */
  function showSetter(x) {
    const disp = $('#klok-setter-display');
    if (disp && isAlarm()) {
      const text = alarmDisplay(x, alarm24(), ampm());
      const shown = alarm24() ? face24(x) : { text, ampm: '' };
      disp.innerHTML = alarmClockSvg(shown.text, { labels: digLabels(), ampm: shown.ampm });
      disp.setAttribute('aria-label', `${t('klok.alarm.clockAria')}: ${text}`);
      disp.dataset.time = text;
    } else if (disp) {
      disp.innerHTML = digitalSvg(digital12(x), { labels: digLabels() });
      disp.setAttribute('aria-label', `${t('klok.dig.clockAria')}: ${digital12(x)}`);
      disp.dataset.time = digital12(x);
    }
    if (q()?.kind === 'setP') setHands($('#klok-face'), 'kc', x);
  }

  function digSet(next) {
    if (!game || !stepping() || game.waiting) return;
    if (next === game.cur) return;
    game.cur = next;
    showSetter(next);
    const say = $('#klok-setter-say');
    if (say) say.textContent = $('#klok-setter-display')?.dataset.time || '';
    sfx.ticktock(tickN++);
    if (game.hint) showHint(); // the highlighted steppers follow what is still wrong
  }

  /** The explanation card of a digital question: the time both ways and why. */
  function digWhy(it, lang) {
    const k = it.kind;
    if (k === 'later') {
      const early = it.options.find((o) => !o.correct).t;
      return {
        text: t('klok.dig.whyLater', { late: d24(it.target), early: d24(early), lateSay: phrase24(it.target, lang), earlySay: phrase24(early, lang) }),
        art: `<span class="klok-ov strip">${dayStripSvg({ marks: [{ t: early, text: d24(early) }, { t: it.target, text: d24(it.target), good: true }], ampm: ampm() })}</span>`,
      };
    }
    const pair = (text, mark = '') => `<span class="klok-ov pair">${clockSvg(it.target, { small: true })}${k === 'alarm' ? alarmClockSvg(text, { ampm: mark }) : digitalSvg(text, { ampm: mark })}</span>`;
    if (k === 'alarm' ? alarm24() : digIs24(k)) {
      const am = it.target % 720;
      const pm = am + 720;
      const why = t('klok.why24', { a: d24(am), aPart: partAlone(am, lang), b: d24(pm), bPart: partAlone(pm, lang) });
      const shown = face24(it.target);
      return { text: `${t('klok.dig.is', { dig: d24(it.target), say: phrase24(it.target, lang) })} ${why}`, art: pair(shown.text, shown.ampm) };
    }
    return { text: `${t('klok.dig.is', { dig: digital12(it.target), say: phrase(it.target, lang) })} ${explain(it.target)}`, art: pair(digital12(it.target)) };
  }

  function digHint(face) {
    const k = q().kind;
    document.querySelectorAll('#klok-controls [data-step]').forEach((b) => b.classList.remove('hint'));
    if (DIG_SET_KINDS.includes(k) || k === 'alarm') {
      const part = hintHand(game.cur, q().target);
      document.querySelectorAll(`#klok-controls [data-step^="${part}"]`).forEach((b) => b.classList.add('hint'));
      setStatus(t(part === 'minute' ? 'klok.dig.hintMinute' : 'klok.dig.hintHour'));
    } else if (k === 'a2d') {
      face.querySelector('#kc-minute')?.classList.add('hint');
      setStatus(t('klok.hintRead'));
    } else if (k === 'd2a') {
      face.querySelectorAll('.klok-dig-part.minute').forEach((g) => g.classList.add('hint'));
      setStatus(t('klok.dig.hintDigits'));
    } else if (k === 'say') setStatus(t('klok.dig.hintSay'));
    else if (k === 'later') setStatus(t('klok.dig.hintLater'));
    else {
      if (k === 'clock24') face.querySelector('#kc-hour')?.classList.add('hint');
      setStatus(t('klok.dig.hint24'));
    }
  }

  // ---------- Wekker zetten: the alarm clock ----------

  /** The question's picture: the clock for the youngest, a bed (12-hour) or the day (24-hour). */
  function renderAlarmFace(face, it) {
    const info = ALARM_TIERS[game.tier];
    face.classList.remove('interactive');
    if (info.clock) {
      face.innerHTML = clockSvg(it.target, { id: 'kc' });
      face.setAttribute('aria-label', `${t('klok.readAria')}: ${phrase(it.target, getLang())}`);
      face.dataset.face = 'analog';
    } else if (info.h24) {
      face.innerHTML = dayStripSvg({ part: dayPart(it.target), ampm: ampm() });
      face.setAttribute('aria-label', `${t('klok.dig.stripAria')}: ${partWord(it.target, getLang())}`);
      face.dataset.face = 'strip';
    } else {
      face.innerHTML = activitySvg('bed');
      face.setAttribute('aria-label', t('klok.alarm.asleep', { who: t(`klok.alarm.who.${it.who}`) }));
      face.dataset.face = 'bed';
    }
  }

  /** The alarm clock with an up and a down button for the hours (left) and the minutes (right). */
  function renderAlarmControls(box) {
    const h24 = alarm24();
    const setter = document.createElement('div');
    setter.className = 'klok-setter alarm';
    const disp = document.createElement('div');
    disp.id = 'klok-setter-display';
    disp.className = 'klok-setter-display';
    disp.setAttribute('role', 'img');
    const steps = (part) => {
      const g = document.createElement('div');
      g.className = `klok-steps ${part}`;
      if (part === 'minute' && game.step >= 60) return g; // whole hours: the minutes stay on 00
      for (const dir of [1, -1]) {
        const key = `klok.alarm.${part}${dir > 0 ? 'Up' : 'Down'}`;
        const b = button('', `klok-btn round arrow ${part}`, () => digSet(stepAlarm(game.cur, part, dir, game.step, h24)), t(key));
        b.innerHTML = dir > 0 ? ARROW_UP : ARROW_DOWN;
        b.dataset.step = `${part}${dir > 0 ? '+' : '-'}`;
        g.appendChild(b);
      }
      return g;
    };
    setter.append(disp, steps('hour'), steps('minute'), sayLive());
    const check = button(t('klok.check'), 'btn big primary klok-check', check_);
    check.id = 'klok-check';
    const row = document.createElement('div');
    row.className = 'klok-setrow';
    row.append(setter, check);
    box.appendChild(row);
    showSetter(game.cur);
  }

  /** A hidden line that screen readers read out when the clock being set changes (an image's name is not). */
  function sayLive() {
    const say = document.createElement('span');
    say.id = 'klok-setter-say';
    say.className = 'klok-say';
    say.setAttribute('aria-live', 'polite');
    say.setAttribute('aria-atomic', 'true');
    return say;
  }

  // ---------- hint ----------

  function showHint() {
    if (!game || game.waiting) return;
    const face = $('#klok-face');
    face.querySelectorAll('.klok-hand, .klok-dig-part').forEach((h) => h.classList.remove('hint'));
    if (isDig() || isAlarm()) digHint(face);
    else if (game.mode === 'set') {
      const hand = hintHand(game.cur, q().target);
      face.querySelector(`#kc-${hand}`)?.classList.add('hint');
      setStatus(t(hand === 'minute' ? 'klok.hintMinute' : 'klok.hintHour'));
    } else if (game.mode === 'read') {
      face.querySelector('#kc-minute')?.classList.add('hint');
      setStatus(t('klok.hintRead'));
    } else {
      document.querySelectorAll('#klok-controls .klok-daypart').forEach((d) => d.classList.add('hint'));
      setStatus(t('klok.hintDay'));
    }
  }

  $('#klok-hint').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${BULB}</svg>`;
  $('#klok-hint').addEventListener('click', () => {
    if (!game || game.done || overlayUp()) return;
    tap();
    game.hint = true;
    showHint();
  });
  $('#klok-back').addEventListener('click', () => {
    tap();
    leave();
  });
  document.addEventListener('keydown', (e) => {
    if (!game || !onScreen('klok') || overlayUp() || game.waiting) return;
    if (e.target?.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return; // the button itself does it
    if (stepping() && e.key.startsWith('Arrow')) e.preventDefault(); // the page does not scroll while a clock is set
    if (isAlarm()) {
      const h24 = alarm24();
      if (e.key === 'ArrowUp') digSet(stepAlarm(game.cur, 'hour', 1, game.step, h24));
      else if (e.key === 'ArrowDown') digSet(stepAlarm(game.cur, 'hour', -1, game.step, h24));
      else if (e.key === 'ArrowRight' && game.step < 60) digSet(stepAlarm(game.cur, 'minute', 1, game.step, h24));
      else if (e.key === 'ArrowLeft' && game.step < 60) digSet(stepAlarm(game.cur, 'minute', -1, game.step, h24));
      else if (e.key === 'Enter') check_();
    } else if (digSetting()) {
      if (e.key === 'ArrowUp') digSet(stepDigit(game.cur, 'hour', 1));
      else if (e.key === 'ArrowDown') digSet(stepDigit(game.cur, 'hour', -1));
      else if (e.key === 'ArrowRight') digSet(stepDigit(game.cur, 'minute', 1, game.step));
      else if (e.key === 'ArrowLeft') digSet(stepDigit(game.cur, 'minute', -1, game.step));
      else if (e.key === 'Enter') check_();
    } else if (game.mode === 'set') {
      const step = Math.min(tierInfo().step, 60);
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') setTime(nudge(game.cur, step));
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') setTime(nudge(game.cur, -step));
      else if (e.key === 'Enter') check_();
    } else if (/^[1-4]$/.test(e.key)) {
      const k = Number(e.key) - 1;
      if (k < q().options.length) answer(k);
    }
  });

  return {
    async init() {
      return true; // everything is made in code; nothing to load
    },
    open() {
      menuMode = null;
      shell.show('klok-menu');
    },
    leave,
    menuBack,
    testHook() {
      return {
        state: () =>
          game && {
            mode: game.mode,
            kind: game.qs[game.i]?.kind || null,
            tier: game.tier,
            roundId: game.roundId,
            i: game.i,
            cur: game.cur,
            target: game.qs[game.i]?.target,
            activity: game.qs[game.i]?.activity || null,
            len: game.qs.length,
            correctOption: game.qs[game.i]?.options?.findIndex((o) => o.correct),
            who: game.qs[game.i]?.who || null,
            step: game.step,
            mistakes: game.mistakes,
            done: game.done,
            waiting: game.waiting,
          },
        start: (id) => startRound(id),
        menu: (mode) => ((menuMode = mode || null), renderMenu()),
        random: (mode, tier) => playRandom(mode, tier),
        setTime: (x) => setTime(x),
        check: () => check_(),
        answer: (k) => answer(k),
        stars: () => stars(),
      };
    },
  };
}

/** The first letter as a capital: by the language's own rules for Czech, Swedish and Turkish (Turkish i is İ), the
 *  plain way, as always, for the others. */
const CAPITAL_LOCALE = { cs: 'cs-CZ', sv: 'sv-SE', tr: 'tr-TR' };
function capital(s) {
  const locale = CAPITAL_LOCALE[getLang()];
  if (s && locale) return s[0].toLocaleUpperCase(locale) + s.slice(1);
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
