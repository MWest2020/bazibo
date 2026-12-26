// Wie hoort bij wie? (Who Belongs to Whom?; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes.", "Bouw alle
// spellen, achter preview per spel."; release flag 'wiebijwie'). A pairs game of farm mothers and their young, alone:
// turn two cards; the cow and her calf, the hen and her chick (and the sheep and lamb, pig and piglet, horse and foal,
// duck and duckling) belong together and stay up; any other two turn back after a moment (or at the next tap).
// Three pairs at 3, four at 4, six at 5. No clock, nothing to lose; stars count the turns. Nothing spoken (Voorlezen
// reads the line when a grown-up turned it on).
//
// The rounds and a turn are pure (rules.js), the drawings in art.js. Saved (games.wiebijwie): stars per round (only
// ever raised), the how-to card seen and the last tier.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, ROUNDS_PER_TIER, fixedRound, startGame, flip, hide, mustHide, canFlip, starsFor, familyOf } from './rules.js';
import { faceSvg, backSvg, howSvg } from './art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell } from '../../js/menu.js';
import { tagAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const HIDE_MS = 1500; // two that do not belong together stay up this long (or until the next tap)
const END_MS = 700; // the last pair a moment in view before the end card
/** An age as an exact range for Leeftijden ('3' is '3-3'). */
const exact = (age) => (String(age).includes('-') ? age : `${age}-${age}`);

export function createWiebijwie(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (tier) => meta.isLocked({ tier }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');

  // { tier, roundId, round, g, line, done }
  let game = null;
  let plays = 0;
  let timer = null;

  shell.unlock.onChange(() => {
    if (onScreen('wiebijwie-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'wiebijwie-menu') renderMenu();
    if (name !== 'wiebijwie') clearTimer();
  });
  shell.onLangChange(() => {
    if (onScreen('wiebijwie-menu')) renderMenu();
    if (game && onScreen('wiebijwie')) render();
  });

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  // ---------- menu ----------

  const tierLine = (tier) => t('wiebijwie.tierLine', { age: TIERS[tier].age, what: t(`wiebijwie.tier.${tier}`) });

  function renderMenu() {
    const box = $('#wiebijwie-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'wiebijwie-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('wiebijwie.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const head = document.createElement('div');
    head.className = 'wb-menu-art';
    head.innerHTML = howSvg();
    box.appendChild(head);
    const got = stars();
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(tierLine(tier)));
      const grid = document.createElement('div');
      tagAges(exact(TIERS[tier].age), line, grid); // Leeftijden (ages.js): exactly this age (a bare '3' means 3 and up)
      grid.className = 'level-grid wb-grid';
      grid.dataset.tier = tier;
      grid.dataset.foldHead = tierLine(tier);
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier);
        const n = isLocked ? 0 : got[id] || 0;
        const b = levelCell({ num: r, stars: n, locked: isLocked });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('wiebijwie.roundLocked', { n: r }) : n ? t('wiebijwie.roundStars', { n: r, stars: n }) : t('wiebijwie.roundOpen', { n: r }));
        b.addEventListener('click', () => {
          tap();
          if (locked(tier)) offer();
          else startRound(id);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#wiebijwie-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('wiebijwie.lockedLead'));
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
    game = { tier: round.tier, roundId: id, round, g: startGame(round), line: null, done: false };
    shell.show('wiebijwie');
    build();
    if (!seenHow().seen) {
      shell.showOverlay({
        art: `<span class="wb-ov">${howSvg()}</span>`,
        title: t('wiebijwie.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t('wiebijwie.how'),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), seen: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function resume() {
    if (!game || game.done) return;
    if (mustHide(game.g)) {
      game.g = hide(game.g);
      game.line = null;
    }
    shell.show('wiebijwie');
    build();
    if (game.g.over) finish(); // left in the moment before the end card: it comes now (never a dead end)
  }

  function leave() {
    clearTimer();
    shell.hideOverlay();
    shell.show('wiebijwie-menu');
  }
  $('#wiebijwie-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  const name = (a) => t(`wiebijwie.n.${a}`);

  function build() {
    const board = $('#wb-board');
    board.textContent = '';
    const cols = TIERS[game.tier].cols;
    board.dataset.cols = String(cols);
    board.dataset.n = String(game.round.cards.length);
    board.style.setProperty('--cols', String(cols));
    board.style.setProperty('--rows', String(Math.ceil(game.round.cards.length / cols)));
    game.round.cards.forEach((animal, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wb-card';
      b.dataset.i = String(i);
      b.innerHTML = `<span class="wb-inner"><span class="wb-back">${backSvg()}</span><span class="wb-face">${faceSvg(animal)}</span></span>`;
      b.addEventListener('click', () => turn(i));
      board.appendChild(b);
    });
    render();
  }

  function render() {
    if (!game) return;
    const g = game.g;
    $('#wb-sub').textContent = t('wiebijwie.age', { age: TIERS[game.tier].age });
    $('#wb-title').textContent = t('wiebijwie.title', { n: Number(game.roundId.split('-')[1]) });
    $('#wb-say').textContent = game.line ? game.line() : t('wiebijwie.ask'); // a closure: a language change says it again in the new one
    $('#wb-say').classList.toggle('why', !!game.line);
    for (const b of document.querySelectorAll('#wb-board .wb-card')) {
      const i = Number(b.dataset.i);
      const c = g.cards[i];
      const up = c.found || g.open.includes(i);
      b.classList.toggle('up', up);
      b.classList.toggle('found', c.found);
      b.setAttribute('aria-label', c.found ? t('wiebijwie.cardFound', { n: i + 1, animal: name(c.animal) }) : up ? t('wiebijwie.cardUp', { n: i + 1, animal: name(c.animal) }) : t('wiebijwie.cardDown', { n: i + 1 }));
      b.setAttribute('aria-disabled', String(c.found || g.over));
    }
    const found = g.cards.filter((c) => c.found).length / 2;
    const pairs = game.round.cards.length / 2;
    const dots = $('#wb-dots');
    dots.textContent = '';
    for (let k = 0; k < pairs; k++) {
      const d = document.createElement('span');
      d.className = `klok-dot${k < found ? ' good' : ''}${k === found && !g.over ? ' now' : ''}`;
      dots.appendChild(d);
    }
    dots.setAttribute('aria-label', t('wiebijwie.dots', { done: found, total: pairs }));
  }

  // ---------- a turn ----------

  function turn(i) {
    if (!game || game.done) return;
    if (mustHide(game.g)) {
      // a tap while two stay up: they turn back at once, and the tapped card turns over (if it may)
      clearTimer();
      game.g = hide(game.g);
      game.line = null;
    }
    if (!canFlip(game.g, i)) {
      render();
      return;
    }
    tap();
    sfx.unlock();
    const r = flip(game.g, i);
    game.g = r.game;
    const card = game.g.cards[i];
    if (r.result === 'first') {
      game.line = () => t('wiebijwie.first', { animal: name(card.animal) });
      sfx.plink(2);
    } else if (r.result === 'pair' || r.result === 'over') {
      const fam = familyOf(card.animal);
      game.line = () => t(`wiebijwie.pair.${fam.id}`);
      sfx.plink();
    } else if (r.result === 'miss') {
      game.line = () => t('wiebijwie.miss', { animal: name(card.animal) }); // a screen reader hears the second card too
      sfx.boop();
      const token = plays;
      timer = setTimeout(() => {
        timer = null;
        if (token !== plays || !game || !mustHide(game.g)) return;
        game.g = hide(game.g);
        game.line = null; // they have turned back: the line says what to do again
        render();
      }, HIDE_MS);
    }
    render();
    document.querySelector(`#wb-board .wb-card[data-i="${i}"]`)?.focus({ preventScroll: true });
    if (r.result === 'over') {
      const token = plays;
      clearTimer();
      timer = setTimeout(() => {
        timer = null;
        if (token === plays && game && !game.done && onScreen('wiebijwie')) finish();
      }, END_MS);
    }
  }

  function finish() {
    if (!game || game.done) return;
    clearTimer();
    game.done = true;
    const pairs = game.round.cards.length / 2;
    const n = starsFor(game.g.turns, pairs);
    store.recordStars(meta.id, game.roundId, n);
    render();
    sfx.chime();
    const g = game;
    const buttons = [];
    let text = t('wiebijwie.winText', { n: g.g.turns });
    const nx = nextRoundId(g.roundId);
    if (nx && !locked(nx.split('-')[0])) buttons.push([t('wiebijwie.next'), 'big primary', () => (shell.hideOverlay(), startRound(nx))]);
    else if (nx) {
      text = `${text} ${t('wiebijwie.lastFree')}`;
      buttons.push([t('wiebijwie.more'), 'big primary', () => (shell.show('wiebijwie-menu'), offer())]);
    }
    buttons.push([t('wiebijwie.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    buttons.push([t('wiebijwie.rounds'), 'big secondary', () => shell.show('wiebijwie-menu')]);
    const fam = g.round.families[0];
    const f = familyOf(fam);
    shell.showOverlay({
      art: `<span class="wb-ov-end"><span class="wb-ov-pair"><span>${faceSvg(f.mother)}</span><span>${faceSvg(f.young)}</span></span><span class="wb-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</span></span>`,
      title: t(`wiebijwie.win${n}`),
      text,
      buttons,
    });
  }

  function nextRoundId(id) {
    const [tier, r] = id.split('-');
    if (Number(r) < ROUNDS_PER_TIER) return `${tier}-${Number(r) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('wiebijwie-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            tier: game.tier,
            roundId: game.roundId,
            cards: game.round.cards.slice(),
            found: game.g.cards.map((c) => c.found),
            open: game.g.open.slice(),
            turns: game.g.turns,
            over: game.g.over,
            done: game.done,
            line: game.line ? game.line() : null,
          },
        start: (id) => startRound(id),
        stars: () => stars(),
      };
    },
  };
}
