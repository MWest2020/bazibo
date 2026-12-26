// Kralenketting (Bead Patterns): continue the pattern. A string of beads hangs across the screen with
// one empty place (a dashed ring with a question mark); the child drags the bead that belongs there
// from the tray below (or taps it). Colours for 3-5, shapes, sizes and a gap in the middle for 6-7,
// numbers, growing patterns and two patterns at once for 8-10 (rules.js, data in KINDS). A bead that
// does not fit rolls back to the tray, greyed, counted once per question; after MAX_TRIES the right one
// glows. When a string is complete, brackets show every repeat. Pip, a little bird beside the line
// (Mark: "een blij diertje"), cheers and claps for a right bead, gets a bead on its own necklace for
// every string finished, looks curious (never sad) at a bead that does not fit and has a party at the
// end of the round. No timers, no voice; the sounds are the shell's.
//
// Saved (games.kralen): stars per round (only ever raised), random rounds done per tier, the how-to
// cards seen and the last tier (`lastTier`). The round in hand is kept while the app stays open.
// Willekeurig per age (release flag 'kralen-willekeurig'; Mark, 15 Dec 2026: "Randomizer op kralenketting?"):
// a Willekeurig card under every age's rounds instead of the one card for the last age; each press is a new
// round of new strings for that age (a new seed), the toddler rule included (makeRound's `peuter`). 3-5 free like
// its rounds, 6-7 and 8-10 with the full version. Off: the one card of before, full version only.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, MAX_TRIES, starsFor, makeRound, hashSeed, judge } from './rules.js';
import { stringSvg, trayBeadSvg, tierArt, howSvg, birdSvg } from './art.js';
import * as store from '../../js/storage.js';
import { growHandle } from '../../js/groeibeloning.js';
import { newSeed, randomCard } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell } from '../../js/menu.js';
import { isOn } from '../../js/release.js';
import { PEUTERREGEL } from '../../js/peuter.js';
import { tagAges, shownOr, levelShown } from '../../js/ages.js';

const WILLEKEURIG = 'kralen-willekeurig';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const NEXT_MS = 1400;
const DRAG_PX = 8;

export function createKralen(shell) {
  // Groeiend plantje of diertje (flag 'ouders-groeien'): does nothing unless the shell gives it (groeibeloning.js)
  const grow = growHandle(shell, 'kralen');
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const randomDone = () => store.loadRandomSolved(meta.id);
  const lastTier = () => {
    const v = store.loadGameOption(meta.id, 'lastTier', 't1');
    return TIER_IDS.includes(v) ? v : 't1';
  };
  const locked = (tier) => meta.isLocked({ tier }, owned());
  const perAge = () => isOn(WILLEKEURIG); // a Willekeurig card per age, 3-5 free
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;

  // { tier, roundId, seed, qs, i, mistakes, tried (Set of option indexes), tries, help, filled, done }
  let game = null;
  let plays = 0;
  let timer = null;
  let layoutNow = null; // the string's layout as drawn (for the drop)
  let drag = null;

  shell.unlock.onChange(() => {
    if (onScreen('kralen-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'kralen-menu') renderMenu();
    if (name === 'kralen' && game) renderString();
    if (name !== 'kralen') endDrag();
  });
  shell.onLangChange(() => {
    if (onScreen('kralen-menu')) renderMenu();
    if (game) render();
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('kralen')) renderString();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#kralen-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'kralen-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('kralen.continue');
      if (TIERS[game.tier]) tagAges(TIERS[game.tier].age, cont); // Leeftijden: a round outside a parent's ages is not offered again
      cont.addEventListener('click', () => {
        tap();
        shell.show('kralen');
        if (game.filled) nextQuestion(); // a found bead is never asked again
        else render();
      });
      box.appendChild(cont);
    }
    if (!perAge()) {
      const rtier = shownOr(lastTier(), TIER_IDS, (k) => TIERS[k].age); // Leeftijden: never a level outside a parent's ages
      const rgrid = document.createElement('div');
      rgrid.className = 'level-grid klok-grid';
      rgrid.appendChild(
        randomCard({
          t,
          tap,
          title: `${t('kralen.random')} · ${t(`kralen.short.${rtier}`)}`,
          locked: !owned(),
          solved: randomDone()[rtier] || 0,
          done: true,
          onPlay: () => playRandom(rtier),
          onLocked: () => shell.offerUnlock(t('kralen.randomLead')),
        }),
      );
      box.appendChild(rgrid);
    }
    const got = stars();
    let nextMarked = false;
    for (const tier of TIER_IDS) {
      const line = menuLine(t('kralen.tierLine', { age: TIERS[tier].age, what: t(`kralen.tier.${tier}`) }));
      box.appendChild(line);
      const art = document.createElement('div');
      art.className = 'kr-tier-art';
      art.innerHTML = tierArt(tier);
      const grid = document.createElement('div');
      grid.className = 'level-grid klok-grid';
      grid.dataset.tier = tier;
      tagAges(TIERS[tier].age, line, art, grid); // Leeftijden (ages.js): a level outside a parent's ages hides
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier);
        const k = isLocked ? 0 : got[id] || 0;
        const next = !isLocked && !k && !nextMarked && levelShown(TIERS[tier].age);
        if (next) nextMarked = true;
        const b = levelCell({ num: r, stars: k, locked: isLocked, next });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('kralen.roundLocked', { n: r }) : k ? t('kralen.roundStars', { n: r, stars: k }) : t('kralen.roundOpen', { n: r }));
        b.addEventListener('click', () => {
          tap();
          if (locked(tier)) offer();
          else startRound(id);
        });
        grid.appendChild(b);
      }
      if (perAge()) {
        // Willekeurig for this age: a new round of new strings every press, a whole row under its rounds
        const card = randomCard({
          t,
          tap,
          title: `${t('kralen.random')} · ${t(`kralen.short.${tier}`)}`,
          locked: locked(tier),
          solved: randomDone()[tier] || 0,
          done: true,
          onPlay: () => playRandom(tier),
          onLocked: offer,
        });
        card.dataset.tier = tier;
        grid.appendChild(card);
      }
      if (!locked(tier)) box.appendChild(art);
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#kralen-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t(perAge() ? 'kralen.lockedLeadAge' : 'kralen.lockedLead'));
  }

  // ---------- rounds ----------

  function startRound(id) {
    const [tier, r] = String(id).split('-');
    if (!TIER_IDS.includes(tier) || !(Number(r) >= 1 && Number(r) <= ROUNDS_PER_TIER)) return;
    if (locked(tier)) return offer();
    begin({ tier, roundId: id, seed: hashSeed(`kralen:${id}`) });
  }

  function playRandom(tier, seed = null) {
    if (!TIER_IDS.includes(tier)) return;
    // per age (kralen-willekeurig): as open as that age's rounds; before, the full version's only
    if (perAge() ? locked(tier) : !owned()) return perAge() ? offer() : shell.offerUnlock(t('kralen.randomLead'));
    begin({ tier, roundId: null, seed: seed ?? newSeed() });
  }

  function begin({ tier, roundId, seed }) {
    plays++;
    clearTimeout(timer);
    endDrag();
    birdStill();
    if (lastTier() !== tier) store.saveGameOption(meta.id, 'lastTier', tier);
    game = { tier, roundId, seed, qs: makeRound({ tier, seed, peuter: isOn(PEUTERREGEL) }), i: 0, mistakes: 0, results: [], done: false };
    newQuestion();
    shell.show('kralen');
    render();
    grow.start(ROUND_LEN, $('#kr-dots')); // Groeiend plantje of diertje: a step per bead placed
    if (!seenHow()[tier]) {
      shell.showOverlay({
        art: howSvg(),
        title: t('kralen.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`kralen.how.${tier}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [tier]: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function newQuestion() {
    Object.assign(game, { tried: new Set(), tries: 0, help: false, filled: false, counted: false, said: null, mood: 'happy' });
  }

  function leave() {
    clearTimeout(timer);
    endDrag();
    birdStill();
    shell.hideOverlay();
    shell.show('kralen-menu');
  }
  $('#kralen-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  const q = () => game.qs[game.i];

  function render() {
    if (!game) return;
    $('#screen-kralen').dataset.tier = game.tier;
    $('#kr-sub').textContent = t('kralen.age', { age: TIERS[game.tier].age });
    $('#kr-title').textContent = game.roundId ? t('kralen.title', { n: game.roundId.split('-')[1] }) : t('kralen.random');
    renderString();
    renderTray();
    renderDots();
    renderBird();
    const lead = q().answer.n !== null ? t('kralen.leadNum') : t('kralen.lead');
    $('#kr-status').textContent = game.said ? t(game.said) : lead;
    $('#kr-status').classList.toggle('said', !!game.said);
  }

  function beadName(b) {
    if (b.n !== null && b.n !== undefined) return t('kralen.beadNum', { n: b.n });
    const v = { c: t(`kralen.c.${b.c}`), s: t(`kralen.s.${b.s}`) };
    return b.z === 'small' ? t('kralen.beadSmall', v) : t('kralen.beadName', v);
  }

  function renderString() {
    if (!game) return;
    const box = $('#kr-stringbox');
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (w <= 0 || h <= 0) return;
    const { svg, layout } = stringSvg(q(), w, h, { filled: game.filled, brackets: game.filled });
    const el = $('#kr-string');
    el.setAttribute('viewBox', `0 0 ${w} ${h}`);
    el.innerHTML = svg;
    el.classList.toggle('filled', game.filled);
    layoutNow = layout;
    const qq = q();
    const names = qq.seq.map((b, i) => (i === qq.gap && !game.filled ? t('kralen.gapName') : beadName(b)));
    el.setAttribute('aria-label', t('kralen.string', { beads: names.join(', ') }));
  }

  function renderTray() {
    const tray = $('#kr-tray');
    tray.textContent = '';
    tray.setAttribute('aria-label', t('kralen.tray'));
    q().options.forEach((b, k) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kr-opt';
      btn.dataset.k = String(k);
      btn.innerHTML = trayBeadSvg(b);
      btn.setAttribute('aria-label', beadName(b));
      const tried = game.tried.has(k);
      btn.disabled = tried || game.filled;
      btn.classList.toggle('tried', tried);
      btn.classList.toggle('glow', game.help && judge(q(), b) === 'right' && !game.filled);
      btn.classList.toggle('used', game.filled && judge(q(), b) === 'right');
      tray.appendChild(btn);
    });
  }

  function renderDots() {
    let s = '';
    for (let k = 0; k < ROUND_LEN; k++) s += `<i class="${k < game.i || (k === game.i && game.filled) ? 'on' : ''}${k === game.i ? ' now' : ''}"></i>`;
    $('#kr-dots').innerHTML = s;
    $('#kr-dots').setAttribute('aria-label', t('kralen.progress', { n: Math.min(game.i + 1, ROUND_LEN), total: ROUND_LEN }));
  }

  // ---------- Pip ----------

  /** Pip's necklace: a bead for every string finished in this round. */
  const birdBeads = () => (game ? game.i + (game.filled ? 1 : 0) : 0);

  function renderBird() {
    const el = $('#kr-bird');
    const key = `${birdBeads()}-${game.mood}`;
    if (el.dataset.key !== key) {
      el.innerHTML = birdSvg(birdBeads(), game.mood);
      el.dataset.key = key;
    }
    el.dataset.mood = game.mood;
    if (game.mood === 'happy') delete el.dataset.move;
    el.classList.toggle('party', game.mood === 'party');
  }

  /** A hop and a clap (a right bead) or a curious tilt (one that does not fit); still with reduced motion. */
  function birdMoves(cls) {
    const el = $('#kr-bird');
    el.classList.remove('hop', 'tilt');
    void el.offsetWidth; // start the animation again
    el.classList.add(cls);
    el.dataset.move = cls; // the last move, kept (the class goes when the animation ends)
  }
  const birdStill = () => $('#kr-bird').classList.remove('hop', 'tilt');
  // a hidden screen cancels the animation without an animationend: never replay it on coming back
  for (const type of ['animationend', 'animationcancel']) {
    $('#kr-bird').addEventListener(type, (e) => {
      if (e.animationName === 'kr-hop' || e.animationName === 'kr-tilt') birdStill();
    });
  }

  // ---------- answering ----------

  const playing = () => game && !game.done && !game.filled && onScreen('kralen') && !overlayUp();

  function answer(k) {
    if (!playing() || game.tried.has(k)) return;
    const b = q().options[k];
    if (!b) return;
    if (judge(q(), b) === 'right') {
      game.filled = true;
      game.results.push(game.tries === 0);
      game.said = 'kralen.right';
      game.mood = 'cheer';
      sfx.chime();
      render();
      grow.step(); // after the game's own words, so a screen reader hears them first
      birdMoves('hop');
      const token = plays;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (token === plays && onScreen('kralen')) nextQuestion();
      }, NEXT_MS);
      return;
    }
    game.tried.add(k);
    game.tries += 1;
    if (!game.counted) {
      game.mistakes += 1;
      game.counted = true;
    }
    if (game.tries >= MAX_TRIES[game.tier] || game.tried.size >= q().options.length - 1) game.help = true;
    game.said = game.help ? 'kralen.help' : 'kralen.try';
    game.mood = 'puzzled';
    sfx.boop();
    render();
    birdMoves('tilt');
    const btn = $(`#kr-tray .kr-opt[data-k="${k}"]`);
    btn?.classList.add('bounce');
  }

  function nextQuestion() {
    clearTimeout(timer);
    if (!game || game.done) return;
    if (game.i + 1 >= ROUND_LEN) {
      finish();
      return;
    }
    game.i += 1;
    newQuestion();
    render();
  }

  // the finger on the tray: a tap answers; a drag carries a copy of the bead, dropped on the empty
  // place it answers, anywhere else it rolls back. Taps are handled on pointerup (the click after a
  // drag does not always come), the click that follows is eaten, a click without a pointer (the
  // keyboard) answers.
  let eat = false;
  const tray = $('#kr-tray');
  tray.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.kr-opt');
    if (!btn || btn.disabled || !playing() || drag || (e.button ?? 0) > 0) return;
    e.preventDefault();
    sfx.unlock();
    tray.setPointerCapture?.(e.pointerId);
    drag = { id: e.pointerId, k: Number(btn.dataset.k), x0: e.clientX, y0: e.clientY, moving: false, btn };
  });
  tray.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    e.preventDefault();
    if (!drag.moving && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > DRAG_PX) {
      drag.moving = true;
      const ghost = $('#kr-drag');
      ghost.innerHTML = drag.btn.innerHTML;
      const r = drag.btn.getBoundingClientRect();
      ghost.style.width = `${r.width}px`;
      ghost.style.height = `${r.height}px`;
      ghost.hidden = false;
      drag.btn.classList.add('lifted');
    }
    if (drag.moving) {
      const ghost = $('#kr-drag');
      ghost.style.transform = `translate(${e.clientX - ghost.offsetWidth / 2}px, ${e.clientY - ghost.offsetHeight * 0.75}px)`;
    }
  });
  tray.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    const ghost = $('#kr-drag');
    const gr = ghost.getBoundingClientRect();
    endDrag();
    eat = true;
    if (!d.moving) {
      tap();
      answer(d.k);
      return;
    }
    const gap = gapCentre();
    if (gap && Math.hypot(gr.left + gr.width / 2 - gap[0], gr.top + gr.height / 2 - gap[1]) <= gap[2] * 2.2) answer(d.k);
    else sfx.click();
  });
  tray.addEventListener('pointercancel', endDrag);
  tray.addEventListener('click', (e) => {
    const btn = e.target.closest('.kr-opt');
    if (eat) {
      eat = false;
      return;
    }
    if (btn && !btn.disabled) {
      tap();
      answer(Number(btn.dataset.k));
    }
  });
  for (const type of ['touchstart', 'touchmove']) tray.addEventListener(type, (e) => e.cancelable && e.target.closest?.('.kr-opt') && e.preventDefault(), { passive: false });

  function endDrag() {
    if (drag?.btn) drag.btn.classList.remove('lifted');
    drag = null;
    const ghost = $('#kr-drag');
    ghost.hidden = true;
    ghost.textContent = '';
  }

  /** The empty place on screen: [x, y, r] in CSS px. */
  function gapCentre() {
    if (!game || !layoutNow) return null;
    const r = $('#kr-string').getBoundingClientRect();
    const [x, y] = layoutNow.pos[q().gap];
    return [r.left + x, r.top + y, layoutNow.r];
  }

  $('#kr-tray').addEventListener('animationend', (e) => e.target.closest?.('.kr-opt')?.classList.remove('bounce'));

  // ---------- the end of a round ----------

  function nextRoundId(id) {
    const [tier, r] = id.split('-');
    if (Number(r) < ROUNDS_PER_TIER) return `${tier}-${Number(r) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  function finish() {
    game.done = true;
    game.mood = 'party';
    renderBird();
    const n = starsFor(game.mistakes);
    if (game.roundId) store.recordStars(meta.id, game.roundId, n);
    else store.recordRandomSolved(meta.id, game.tier);
    const g = game;
    const buttons = [];
    let text = t('kralen.winText', { total: ROUND_LEN });
    if (!g.roundId) {
      text = `${text} ${t('random.done', { n: randomDone()[g.tier] || 1 })}`;
      buttons.push([t('random.new'), 'big primary', () => (shell.hideOverlay(), playRandom(g.tier))]);
    } else {
      const next = nextRoundId(g.roundId);
      if (next && !locked(next.split('-')[0])) buttons.push([t('kralen.next'), 'big primary', () => (shell.hideOverlay(), startRound(next))]);
      else if (next) {
        text = `${text} ${t('kralen.lastFree')}`;
        buttons.push([t('kralen.more'), 'big primary', () => (shell.show('kralen-menu'), offer())]);
      }
      buttons.push([t('kralen.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    }
    buttons.push([t('kralen.rounds'), buttons.length ? 'big secondary' : 'big primary', () => shell.show('kralen-menu')]);
    sfx.win();
    shell.showOverlay(grow.endCard({
      art: `<div class="kr-ov-end"><div class="kr-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</div><div class="kr-ov-bird kr-bird party">${birdSvg(ROUND_LEN, 'party')}</div></div>`,
      title: t(`kralen.win${n}`),
      text,
      buttons,
    }));
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('kralen-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            tier: game.tier,
            roundId: game.roundId,
            i: game.i,
            q: JSON.parse(JSON.stringify(q())),
            right: q().options.findIndex((b) => judge(q(), b) === 'right'),
            tried: [...game.tried],
            tries: game.tries,
            help: game.help,
            filled: game.filled,
            mistakes: game.mistakes,
            done: game.done,
            r: layoutNow?.r || 0,
            bird: { beads: birdBeads(), mood: game.mood },
          },
        start: (id) => startRound(id),
        random: (tier, seed) => playRandom(tier, seed),
        gapAt: () => gapCentre(),
        optAt: (k) => {
          const r = $(`#kr-tray .kr-opt[data-k="${k}"]`).getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        },
        saved: () => ({ stars: stars(), random: randomDone(), howSeen: seenHow(), lastTier: lastTier() }),
      };
    },
  };
}
