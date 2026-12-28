// Moestuin (Vegetable Garden; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes.", "Bouw alle spellen, achter
// preview per spel."; release flag 'moestuin'). Sow, water, harvest, in that order. Three kinds of step, mixed in a round
// (Mark, 27 Dec 2026: the sequence "werkt maar voor elke groente 1x. Geen 6 rondes."; rules.js says which round has which):
//   tool   one bed and three tools (a seed packet, the watering can, the basket): which does the bed need now? Drag the
//          tool to the bed, or tap it. A seed sows, water makes the vegetable grow, the basket harvests it.
//   bed    two or three beds at different stages and one tool: which bed needs it? Drag the tool there, or tap the bed.
//          On an upright screen the beds stand above each other, big ("scherm wordt niet goed benut. Figuurtje mag
//          groter of als het kan de kaarten", the same mail).
//   order  a vegetable's pictures from seed to harvest, shuffled: tap them in order.
// Each kind's how-to card shows the first time a round reaches it.
// The basket on a grown bed pulls the vegetable up out of the soil and into the basket (Mark's mail of 26 Dec 2026:
// "Oogsten kan duidelijker en de groente laten zien."); a happy farmer in the garden ("Ook een blije boer kan mooi
// werken.") cheers at a right step, tilts his head at one that does not fit, and is happy on the end card (a picture only).
// A choice that does not fit changes nothing, with a kind line; after two tries the right one glows. Never "wrong", no
// timers, nothing spoken (Voorlezen reads the line when a grown-up turned it on). A finished round grows Groeiend
// plantje of diertje ('ouders-groeien', groeibeloning.js, through its own handle) a step on its end card.
//
// The rounds and a choice are pure (rules.js), the drawings in art.js. Saved (games.moestuin): stars per round (only
// ever raised; the retired t1-t3 rounds keep theirs), the how-to cards seen (per kind, HOW_KEY) and the last tier.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, ROUND_LEN, TOOLS, HOW_KEY, fixedRound, nextRoundId, startStep, choose as decide, answerOf, after, starsFor, harvestOf, endBasket } from './rules.js';
import { bedSvg, toolSvg, lifeSvg, howSvg, skySvg, farmerSvg, harvestSvg } from './art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell } from '../../js/menu.js';
import { tagAges } from '../../js/ages.js';
import { growHandle } from '../../js/groeibeloning.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const NEXT_MS = 1800;
const MOVE_START = 6;

export function createMoestuin(shell) {
  const { t, tap } = shell;
  const grow = growHandle(shell, 'moestuin'); // Groeiend plantje of diertje: a step per step done (does nothing with the flag off)
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (tier) => meta.isLocked({ tier }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');

  // { tier, roundId, steps, i, st, stage (tool: the bed now; bed: the beds' stages), mistakes, results, line, waiting, done,
  //   harvest (the vegetables harvested this round), pull (the bed being harvested now: 'bed' or its index, drawn once),
  //   farmer (his reaction now: '', 'cheer' or 'puzzled') }
  let game = null;
  let plays = 0;
  // How the last thing was activated: a pointer (a tap, a click, a drag), or a key or a screen reader (a click with
  // detail 0: Enter, Space, NVDA's or JAWS's browse mode, which send no keydown). keepFocus() moves the focus only for the
  // second, so after a tap no choice ever looks picked (the review of round 2).
  let byPointer = true;
  window.addEventListener('pointerdown', () => (byPointer = true), true);
  window.addEventListener('click', (e) => e.detail === 0 && (byPointer = false), true);
  window.addEventListener('keydown', () => {
    byPointer = false;
    // a key with the focus nowhere on this screen: to the first choice (a keyboard child never has to find the game)
    if (game && onScreen('moestuin') && (!document.activeElement || document.activeElement === document.body) && document.querySelector('#overlay')?.hidden !== false) keepFocus();
  }, true);
  let timer = null;
  let drag = null;

  shell.unlock.onChange(() => {
    if (onScreen('moestuin-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'moestuin-menu') renderMenu();
    if (name !== 'moestuin') {
      clearTimer();
      endDrag(false);
    }
  });
  shell.onLangChange(() => {
    if (onScreen('moestuin-menu')) renderMenu();
    if (game && onScreen('moestuin')) render();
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
      if (token === plays && game && onScreen('moestuin')) fn();
    }, ms);
  }

  // ---------- menu ----------

  const tierLine = (tier) => t('moestuin.tierLine', { age: TIERS[tier].age, what: t(`moestuin.tier.${tier}`) });

  function renderMenu() {
    const box = $('#moestuin-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'moestuin-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('moestuin.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const head = document.createElement('div');
    head.className = 'ms-menu-art';
    head.innerHTML = howSvg();
    box.appendChild(head);
    const got = stars();
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(tierLine(tier)));
      const grid = document.createElement('div');
      tagAges(TIERS[tier].age, line, grid); // Leeftijden (ages.js)
      grid.className = 'level-grid ms-grid';
      grid.dataset.tier = tier;
      grid.dataset.foldHead = tierLine(tier);
      for (let r = 1; r <= TIERS[tier].rounds; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier);
        const n = isLocked ? 0 : got[id] || 0;
        const b = levelCell({ num: r, stars: n, locked: isLocked });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('moestuin.roundLocked', { n: r }) : n ? t('moestuin.roundStars', { n: r, stars: n }) : t('moestuin.roundOpen', { n: r }));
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

  $('#moestuin-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('moestuin.lockedLead'));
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
    if (store.loadGameOption(meta.id, 'lastTier', 'm1') !== round.tier) store.saveGameOption(meta.id, 'lastTier', round.tier);
    game = { tier: round.tier, roundId: id, steps: round.steps, i: 0, st: startStep(), mistakes: 0, results: [], line: null, waiting: false, done: false, harvest: [], pull: null, farmer: '' };
    setStage();
    shell.show('moestuin');
    build();
    grow.start(); // Groeiend plantje of diertje: a finished round grows the plant a step on its end card
    howCard();
  }

  /** The how-to card of the step's kind, the first time a round reaches that kind (HOW_KEY: its string and saved key). */
  function howCard() {
    const s = step();
    const key = s && HOW_KEY[s.kind];
    if (!key || seenHow()[key]) return;
    shell.showOverlay({
      art: `<span class="ms-ov">${howSvg()}</span>`,
      title: t('moestuin.howTitle'),
      speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
      text: t(`moestuin.how.${key}`),
      buttons: [
        [
          t('common.ok'),
          'big primary',
          () => {
            store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [key]: true });
            shell.hideOverlay();
            keepFocus(); // the card's button went: back to the game's first choice (keys and screen readers only)
          },
        ],
      ],
    });
  }

  /** The beds as the step now shows them (they change when a tool is used). */
  function setStage() {
    const s = game.steps[game.i];
    if (!s) return;
    if (s.kind === 'tool') game.stage = s.stage;
    if (s.kind === 'bed') game.stages = s.beds.map((b) => b.stage);
  }

  function resume() {
    if (!game || game.done) return;
    shell.show('moestuin');
    if (game.waiting) next(); // left in the pause after a step: go on (the last one brings the end card)
    else build();
  }

  function leave() {
    clearTimer();
    endDrag(false);
    shell.hideOverlay();
    shell.show('moestuin-menu');
  }
  $('#moestuin-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  const step = () => game.steps[game.i];
  const vegName = (v) => t(`moestuin.veg.${v}`);
  const stageName = (st) => t(`moestuin.stage.${st}`);
  const toolName = (tool) => t(`moestuin.tool.${tool}`);

  function ask() {
    const s = step();
    if (!s) return '';
    if (s.kind === 'tool') return t(`moestuin.askTool.${s.veg}`);
    if (s.kind === 'bed') return t(`moestuin.askBed.${s.tool}`);
    return game.st.placed ? t('moestuin.askOrderNext', { n: game.st.placed + 1 }) : t(`moestuin.askOrder.${s.veg}`); // after a placed card: the next place by its number (a new line, so it is said again)
  }

  function build() {
    const beds = $('#ms-beds');
    const opts = $('#ms-options');
    beds.textContent = '';
    opts.textContent = '';
    const s = step();
    beds.className = `ms-beds ms-k-${s?.kind || 'none'}`;
    opts.className = `ms-options ms-k-${s?.kind || 'none'}`;
    opts.dataset.n = s?.kind === 'order' ? String(s.cards.length) : ''; // sideways: three pictures in a row, four two by two (moestuin.css)
    beds.dataset.n = opts.dataset.n; // three places one under the other beside the farmer, as a bed step's beds (moestuin.css)
    $('#ms-stage').dataset.kind = s?.kind || ''; // the layout per kind of step (moestuin.css)
    if (!s || game.done) return render();
    {
      // the garden's sky behind every kind, the order of 6-7 too (the review of #609)
      const sky = document.createElement('div');
      sky.className = 'ms-sky';
      sky.setAttribute('aria-hidden', 'true');
      sky.innerHTML = skySvg();
      beds.appendChild(sky);
      // the farmer in the garden's corner (a picture only; his reactions are classes, react())
      const farmer = document.createElement('div');
      farmer.className = `ms-farmer${game.farmer ? ` ${game.farmer}` : ''}`;
      farmer.setAttribute('aria-hidden', 'true');
      farmer.innerHTML = farmerSvg();
      beds.appendChild(farmer);
    }
    if (s.kind === 'tool') {
      const bed = document.createElement('div');
      bed.className = 'ms-bed big';
      bed.dataset.zone = 'bed';
      bed.setAttribute('role', 'img');
      beds.appendChild(bed);
      for (const tool of TOOLS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ms-tool ms-drag';
        b.dataset.choice = tool;
        b.innerHTML = `<span class="ms-tool-art">${toolSvg(tool)}</span><span class="ms-name"></span>`;
        b.addEventListener('click', () => {
          if (wasDrag(b)) return;
          pick(tool);
        });
        opts.appendChild(b);
      }
    } else if (s.kind === 'bed') {
      const card = document.createElement('div');
      card.className = 'ms-card ms-drag';
      card.setAttribute('role', 'img');
      card.innerHTML = `<span class="ms-tool-art">${toolSvg(s.tool)}</span><span class="ms-name"></span>`;
      opts.appendChild(card);
      s.beds.forEach((bd, k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ms-bed';
        b.dataset.zone = String(k);
        b.dataset.choice = String(k);
        b.innerHTML = '<span class="ms-bed-art"></span><span class="ms-name"></span>';
        b.addEventListener('click', () => {
          if (wasDrag(b)) return;
          pick(k);
        });
        beds.appendChild(b);
      });
    } else {
      const row = document.createElement('div');
      row.className = 'ms-row';
      row.dataset.n = String(s.cards.length); // three one under the other, four two by two (moestuin.css)
      row.setAttribute('role', 'list');
      s.cards.forEach(() => {
        const slot = document.createElement('div');
        slot.className = 'ms-slot';
        slot.setAttribute('role', 'listitem');
        row.appendChild(slot);
      });
      beds.appendChild(row);
      for (const c of s.shown) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ms-life';
        b.dataset.choice = c;
        b.innerHTML = `<span class="ms-life-art">${lifeSvg(s.veg, c)}</span>`;
        b.addEventListener('click', () => pick(c));
        opts.appendChild(b);
      }
    }
    render();
    keepFocus();
  }

  /** Keyboard and screen readers: when the focus was in the game (or nowhere) and its button went (replaced, disabled,
   *  hidden), it goes to the first choice that can be pressed now, never back to the page's start. Only after a key: after
   *  a tap or a drag nothing is focused, so no choice ever looks picked for a child (the review of round 2). */
  function keepFocus() {
    const a = document.activeElement;
    if (byPointer || !onScreen('moestuin')) return;
    const lost = !a || a === document.body || !a.isConnected || a.disabled || a.hidden || !!a.closest('[hidden]'); // gone, or in a card that closed
    if (!lost) return;
    $('#ms-options button:not(:disabled):not([hidden]), #ms-beds button:not(:disabled)')?.focus({ preventScroll: true });
  }

  function render() {
    if (!game) return;
    $('#ms-sub').textContent = t('moestuin.age', { age: TIERS[game.tier].age });
    $('#ms-title').textContent = t('moestuin.title', { n: Number(game.roundId.split('-')[1]) });
    const say = game.line ? game.line() : ask();
    if ($('#ms-say').textContent !== say) $('#ms-say').textContent = say; // a live region: only a new line is said
    $('#ms-say').classList.toggle('why', !!game.line);
    renderDots();
    const s = step();
    if (!s || game.done) return;
    const right = answerOf(s, game.st.placed);
    const pull = game.pull; // the harvest is pulled up once; drawn again (a language change) the basket is simply full
    game.pull = null;
    if (s.kind === 'tool') {
      const bed = $('#ms-beds .ms-bed');
      bed.innerHTML = `<span class="ms-bed-art">${bedSvg(s.veg, game.stage, { pull: pull === 'bed', label: true })}</span>`; // bare: the plant label shows the vegetable
      bed.setAttribute('aria-label', t('moestuin.bedAria', { veg: vegName(s.veg), stage: stageName(game.stage) }));
      for (const b of document.querySelectorAll('#ms-options .ms-tool')) {
        const tool = b.dataset.choice;
        b.querySelector('.ms-name').textContent = toolName(tool);
        b.setAttribute('aria-label', toolName(tool));
        mark(b, tool, right);
      }
    } else if (s.kind === 'bed') {
      const card = $('#ms-options .ms-card');
      card.querySelector('.ms-name').textContent = toolName(s.tool);
      card.setAttribute('aria-label', toolName(s.tool));
      card.classList.toggle('given', game.waiting);
      for (const b of document.querySelectorAll('#ms-beds .ms-bed')) {
        const k = Number(b.dataset.choice);
        const bd = s.beds[k];
        b.querySelector('.ms-bed-art').innerHTML = bedSvg(bd.veg, game.stages[k], { pull: pull === k });
        b.querySelector('.ms-name').textContent = vegName(bd.veg);
        b.setAttribute('aria-label', t('moestuin.bedAria', { veg: vegName(bd.veg), stage: stageName(game.stages[k]) }));
        mark(b, k, right);
      }
    } else {
      const slots = document.querySelectorAll('#ms-beds .ms-slot');
      slots.forEach((slot, k) => {
        const c = k < game.st.placed ? s.cards[k] : null;
        slot.innerHTML = c ? `<span class="ms-life-art">${lifeSvg(s.veg, c)}</span>` : `<span class="ms-slot-num" aria-hidden="true">${k + 1}</span>`;
        slot.classList.toggle('filled', !!c);
        slot.setAttribute('aria-label', c ? t('moestuin.slotAria', { n: k + 1, card: t(`moestuin.life.${c}`) }) : t('moestuin.slotEmpty', { n: k + 1 }));
      });
      for (const b of document.querySelectorAll('#ms-options .ms-life')) {
        const c = b.dataset.choice;
        const placed = s.cards.indexOf(c) < game.st.placed;
        b.hidden = placed;
        b.setAttribute('aria-label', t(`moestuin.life.${c}`));
        mark(b, c, right);
      }
    }
  }

  /** A choice's button: quiet once tried for this step, glowing when it is the right one after two tries. */
  function mark(b, choice, right) {
    const tried = game.st.tried.includes(choice);
    b.classList.toggle('tried', tried && !game.waiting);
    b.disabled = (tried && !game.waiting) || game.waiting;
    b.classList.toggle('help', game.st.help && !game.waiting && choice === right);
  }

  /** The farmer's reaction (a picture only): the class again from the start, so a second puzzled tilt or cheer shows. */
  function react(kind) {
    game.farmer = kind;
    const f = $('#ms-beds .ms-farmer');
    if (!f) return;
    f.classList.remove('cheer', 'puzzled');
    void f.offsetWidth; // the animation starts again
    f.classList.add(kind);
  }

  function renderDots() {
    const box = $('#ms-dots');
    box.textContent = ''; // Groeiend plantje of diertje puts its plant back itself (groeibeloning-ui.js)
    for (let k = 0; k < ROUND_LEN; k++) {
      const d = document.createElement('span');
      const r = game.results[k];
      d.className = `klok-dot${r === true ? ' good' : r === false ? ' bad' : ''}${k === game.i && !game.done ? ' now' : ''}`;
      box.appendChild(d);
    }
    box.setAttribute('aria-label', t('moestuin.dots', { done: Math.min(game.i, ROUND_LEN), total: ROUND_LEN }));
  }

  // ---------- a choice ----------

  function pick(choice, fromDrag = false) {
    if (!game || game.done || game.waiting) return false;
    const s = step();
    const r = decide(s, game.st, choice);
    if (r.again) return false;
    if (!fromDrag) tap();
    sfx.unlock();
    if (r.counted) game.mistakes++;
    game.st = r.st;
    if (!r.right) {
      game.line = () => (s.kind === 'tool' ? t('moestuin.noTool', { tool: toolName(choice) }) : s.kind === 'bed' ? t('moestuin.noBed') : t('moestuin.noCard'));
      sfx.boop();
      react('puzzled');
      render();
      keepFocus();
      return true;
    }
    sfx.plink();
    react('cheer');
    const veg = harvestOf(s);
    if (veg) {
      game.harvest.push(veg); // the end card's basket
      game.pull = s.kind === 'tool' ? 'bed' : choice; // render() draws it pulled up out of the soil and into the basket
    }
    if (s.kind === 'tool') game.stage = after(game.stage);
    if (s.kind === 'bed') game.stages[choice] = after(game.stages[choice]);
    if (!r.done) {
      game.line = null;
      render();
      keepFocus();
      return true;
    }
    game.results[game.i] = !game.st.counted;
    game.waiting = true;
    game.line = () => (s.kind === 'order' ? t(`moestuin.yesOrder.${s.veg}`) : veg ? t(`moestuin.yesHarvest.${veg}`) : t(`moestuin.yes.${s.kind === 'tool' ? answerOf(s) : s.tool}`)); // a closure: a language change says it again in the new language; the basket always harvests (harvestOf), so moestuin.yes.* is only the seeds' and the water's
    render();
    keepFocus();
    later(NEXT_MS, next);
    return true;
  }

  function next() {
    clearTimer();
    game.waiting = false;
    game.i++;
    game.st = startStep();
    game.line = null;
    game.farmer = '';
    if (game.i >= ROUND_LEN) {
      finish();
      return;
    }
    const kind = game.steps[game.i - 1]?.kind;
    setStage();
    build();
    if (step().kind !== kind) howCard(); // a new kind of step: its how-to card the first time
  }

  function finish() {
    game.done = true;
    const n = starsFor(game.mistakes);
    store.recordStars(meta.id, game.roundId, n);
    build();
    sfx.chime();
    const g = game;
    const buttons = [];
    let text = t('moestuin.winText');
    const nx = nextRoundId(g.roundId);
    if (nx && !locked(nx.split('-')[0])) buttons.push([t('moestuin.next'), 'big primary', () => (shell.hideOverlay(), startRound(nx), keepFocus())]);
    else if (nx) {
      text = `${text} ${t('moestuin.lastFree')}`;
      buttons.push([t('moestuin.more'), 'big primary', () => (shell.show('moestuin-menu'), offer())]);
    }
    buttons.push([t('moestuin.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId), keepFocus())]);
    buttons.push([t('moestuin.rounds'), 'big secondary', () => shell.show('moestuin-menu')]);
    shell.showOverlay(grow.endCard({
      // the happy farmer beside the round's harvest in its basket
      art: `<span class="ms-ov-end"><span class="ms-ov-top"><span class="ms-ov-farmer">${farmerSvg()}</span><span class="ms-ov-basket">${harvestSvg(endBasket(g.steps, g.harvest))}</span></span><span class="ms-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</span></span>`,
      title: t(`moestuin.win${n}`),
      text,
      buttons,
    }));
  }

  // ---------- dragging (a tool to the bed, or the tool to a bed) ----------

  let dragEnded = 0;
  let dragged = null;
  const wasDrag = (el = null) => performance.now() - dragEnded < 400 && (!el || el === dragged);
  function zoneUnder(x, y) {
    for (const z of document.querySelectorAll('#screen-moestuin [data-zone]')) {
      const r = z.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return z;
    }
    return null;
  }
  function endDrag(drop, e = null) {
    if (!drag) return;
    const d = drag;
    drag = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    for (const z of document.querySelectorAll('#screen-moestuin [data-zone].over')) z.classList.remove('over');
    d.el.classList.remove('held');
    if (!d.moved) return;
    dragEnded = performance.now();
    dragged = d.el;
    d.el.style.removeProperty('transform');
    if (!drop || !e || !game) return;
    const z = zoneUnder(e.clientX, e.clientY);
    const s = step();
    if (!z || !s) return;
    if (s.kind === 'tool' && z.dataset.zone === 'bed') pick(d.el.dataset.choice, true);
    else if (s.kind === 'bed' && z.dataset.zone !== 'bed') pick(Number(z.dataset.zone), true);
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) < MOVE_START) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.el.classList.add('held');
    }
    e.preventDefault();
    drag.el.style.transform = `translate(${dx}px, ${dy}px)`;
    const over = zoneUnder(e.clientX, e.clientY);
    for (const z of document.querySelectorAll('#screen-moestuin [data-zone]')) z.classList.toggle('over', z === over && !z.disabled);
  }
  const onUp = (e) => e.pointerId === drag?.id && endDrag(true, e);
  const onCancel = (e) => e.pointerId === drag?.id && endDrag(false);
  $('#screen-moestuin').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.ms-drag');
    if (!el || drag || !game || game.waiting || game.done || el.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: e.pointerId, el, x0: e.clientX, y0: e.clientY, moved: false };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  });

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('moestuin-menu');
    },
    leave,
    testHook() {
      return {
        state: () => {
          if (!game) return null;
          const s = step();
          return {
            tier: game.tier,
            roundId: game.roundId,
            i: game.i,
            step: s ? JSON.parse(JSON.stringify(s)) : null,
            right: s ? answerOf(s, game.st.placed) : null,
            placed: game.st.placed,
            tried: game.st.tried.slice(),
            help: game.st.help,
            mistakes: game.mistakes,
            waiting: game.waiting,
            done: game.done,
            line: game.line && game.line(),
            harvest: game.harvest.slice(),
            farmer: game.farmer,
            grow: grow.state(),
          };
        },
        start: (id) => startRound(id),
        pick: (c) => pick(c),
        next: () => game?.waiting && next(),
        stars: () => stars(),
      };
    },
  };
}
