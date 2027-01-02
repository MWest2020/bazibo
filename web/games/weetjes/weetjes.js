// Weetjeskaarten / Dierenweetjes (Animal facts): a small stack of fact cards a day, on the Boekenplank (#370; the
// research on Mark's mail of 12 Dec 2026, "Ipv doomscrollen de usecase van Deepstash, maar dan goed uitgewerkt";
// his "ja, laat maar een preview zien, op boekenplank", 14 Dec 2026).
//
// The menu: the child's age (3-5: a picture and one line; 6-7: two or three short sentences; 8-10: more), then
// "Kaarten van vandaag". A card is one animal: its picture (a tap makes it wiggle), its name and its fact. The big
// arrows, a swipe or the arrow keys go to the next card; after the last one "Klaar voor vandaag!" with one small
// thing to do, and no button for more cards: the stack is finite and chosen by the date alone (rules.js). The full
// version adds "Kaarten van deze week": the cards of the last seven days to look at again, a finite list.
//
// Saved: only the age band chosen (`age`), as every game keeps its menu choice. Nothing about which cards a child saw,
// how long, or how often: no counter, no streak, no reminder. The stack in hand lives in memory only.
import { meta } from './meta.js';
import { CARD_IDS, DO_TASKS } from './cards.js';
import { AGES, AGE_IDS, dayNumber, dailyStack, weekCards, doTask } from './rules.js';
import { pictureSvg, ageSvg, weekSvg } from './art.js';
import * as store from '../../js/storage.js';
import { getLang } from '../../js/i18n.js';
import { optionCard, menuHead, menuLine } from '../../js/menu.js';
import { foldLocked } from '../../js/fold.js';

const $ = (sel) => document.querySelector(sel);
const WIGGLE_MS = 700;
const SWIPE_PX = 50;

export function createWeetjes(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const locked = (part) => meta.isLocked({ part }, owned());
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const age = () => {
    const v = store.loadGameOption(meta.id, 'age', 't1');
    return AGE_IDS.includes(v) ? v : 't1';
  };
  let dayOverride = null; // the smoke test's day (testHook), never set by a player
  const today = () => (dayOverride === null ? dayNumber(new Date()) : dayOverride);

  // { mode: 'today' | 'week', list: card ids, i: the card in hand (list.length = the done card, 'today' only),
  //   day, age } — or { mode: 'grid', day, age } for the week's cards as a grid. Memory only.
  let view = null;
  let doneToday = null; // `${day}|${age}` of a stack seen to its end in this session (memory only): "Nog eens?"
  let wiggleTimer = 0;
  let swipe = null; // a finger across the card: { id, x, y }

  shell.unlock.onChange(() => {
    // the full version gone (a refund) while this week's cards are open: back to the menu, never a locked part on screen
    if (view && (view.mode === 'grid' || view.mode === 'week') && locked('week')) {
      view = null;
      if (onScreen('weetjes')) shell.show('weetjes-menu');
    }
    if (onScreen('weetjes-menu')) renderMenu();
    if (view && onScreen('weetjes')) render();
  });
  // the app woken up on another day: the menu shows that day's first card
  let shownDay = null;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && onScreen('weetjes-menu') && shownDay !== today()) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'weetjes-menu') renderMenu();
  });
  shell.onLangChange(() => {
    if (onScreen('weetjes-menu')) renderMenu();
    if (view) render();
  });

  const name = (id) => t(`weetjes.c.${id}.name`);
  // Czech, Swedish and Turkish by their own rules (Turkish i → İ: inek → İnek); the others exactly as before
  const UPPER = { cs: 'cs-CZ', sv: 'sv-SE', tr: 'tr-TR', uk: 'uk-UA' };
  const cap = (s) => (s ? s[0].toLocaleUpperCase(UPPER[getLang()]) + s.slice(1) : s);

  // ---------- the menu ----------

  function renderMenu() {
    const box = $('#weetjes-menu');
    box.textContent = '';
    box.appendChild(menuLine(t('weetjes.lead'), { cls: 'wj-lead' }));
    box.appendChild(menuHead(t('weetjes.ageHead')));
    const row = document.createElement('div');
    row.className = 'option-row wj-ages';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', t('weetjes.ageHead'));
    for (const id of AGE_IDS) {
      const b = optionCard({ art: ageSvg(id), title: t('weetjes.age', { age: AGES[id].age }), sub: t(`weetjes.ageSub.${id}`), pressed: age() === id, cls: `wj-age age-${id}` });
      b.dataset.age = id;
      b.addEventListener('click', () => {
        tap();
        if (age() !== id) store.saveGameOption(meta.id, 'age', id);
        renderMenu();
        box.querySelector(`[data-age="${id}"]`)?.focus({ preventScroll: true });
      });
      row.appendChild(b);
    }
    box.appendChild(row);

    const day = today();
    shownDay = day;
    const first = dailyStack(CARD_IDS, day, age())[0];
    const seen = doneToday === `${day}|${age()}`;
    const start = optionCard({
      art: pictureSvg(first),
      title: t('weetjes.today'),
      sub: seen ? t('weetjes.todaySeen') : t('weetjes.todaySub', { n: AGES[age()].perDay }),
      cls: 'wide lead wj-start',
    });
    start.id = 'weetjes-start';
    start.addEventListener('click', () => {
      tap();
      openToday();
    });
    box.appendChild(start);

    const week = optionCard({ art: weekSvg(), title: t('weetjes.week'), sub: t('weetjes.weekSub'), locked: locked('week'), cls: 'wide wj-week-opt' });
    week.id = 'weetjes-week';
    week.addEventListener('click', () => {
      tap();
      if (locked('week')) offer();
      else openGrid();
    });
    box.appendChild(week);
    foldLocked(box);
  }

  $('#weetjes-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('weetjes.lockedLead'));
  }

  // ---------- the cards ----------

  function openToday() {
    const day = today();
    view = { mode: 'today', list: dailyStack(CARD_IDS, day, age()), i: 0, day, age: age() };
    shell.show('weetjes');
    render();
    $('#wj-next').focus({ preventScroll: true });
  }

  function openGrid(focusId = null) {
    if (locked('week')) {
      // never the offer over a card: over the menu
      view = null;
      shell.show('weetjes-menu');
      return offer();
    }
    const day = today();
    view = { mode: 'grid', day, age: age() };
    shell.show('weetjes');
    render();
    $('#wj-grid').scrollTop = 0;
    const target = (focusId && $(`#wj-grid [data-card="${focusId}"]`)) || $('#wj-grid button');
    target?.focus({ preventScroll: false });
  }

  function openWeekCard(id) {
    const list = weekCards(CARD_IDS, view.day, view.age);
    view = { mode: 'week', list, i: Math.max(0, list.indexOf(id)), day: view.day, age: view.age };
    render();
    focusArrow(1);
  }

  /** Back from the card screen: a card of the week to the week's grid, everything else to the menu. */
  function leave() {
    clearTimeout(wiggleTimer);
    swipe = null;
    shell.hideOverlay();
    if (view && view.mode === 'week' && !locked('week')) {
      const id = view.list[view.i];
      openGrid(id);
      return;
    }
    view = null;
    shell.show('weetjes-menu');
  }
  $('#weetjes-back').addEventListener('click', () => {
    tap();
    leave();
  });

  const atDone = () => view && view.mode === 'today' && view.i >= view.list.length;

  function render() {
    if (!view) return;
    const screen = $('#screen-weetjes');
    screen.dataset.age = view.age;
    screen.dataset.mode = view.mode;
    const grid = view.mode === 'grid';
    const done = atDone();
    $('#wj-card').hidden = grid || done;
    $('#wj-done').hidden = !done;
    $('#wj-grid').hidden = !grid;
    $('#wj-nav').hidden = grid;
    $('#wj-title').textContent = grid || view.mode === 'week' ? t('weetjes.weekHead') : t('weetjes.today');
    // Terug from a card of the week goes back to the week, and says so
    $('#weetjes-back').setAttribute('aria-label', t(view.mode === 'week' ? 'weetjes.toWeek' : 'weetjes.menuBtn'));
    // the end card is said aloud once it shows (the card's own live words are hidden there)
    $('#wj-status').textContent = done ? `${t('weetjes.doneTitle')} ${t('weetjes.doneText')} ${t('weetjes.doHead')}: ${t(`weetjes.do.${doTask(view.day, DO_TASKS)}`)}` : '';
    if (grid) return renderGrid();
    const total = view.list.length;
    $('#wj-sub').textContent = done ? '' : t('weetjes.cardOf', { n: view.i + 1, total });
    if (done) renderDone();
    else renderCard(view.list[view.i]);
    $('#wj-prev').disabled = view.i <= 0;
    $('#wj-next').disabled = view.mode === 'today' ? done : view.i >= total - 1;
    renderDots();
  }

  function renderCard(id) {
    $('#wj-card').scrollTop = 0; // a new card starts at its picture, never scrolled down like the one before
    const art = $('#wj-art');
    art.innerHTML = pictureSvg(id);
    art.dataset.card = id;
    art.classList.remove('wiggle');
    art.setAttribute('aria-label', t('weetjes.wiggle', { name: name(id) }));
    $('#wj-name').textContent = cap(name(id));
    const a = view.age;
    $('#wj-text').textContent = t(`weetjes.c.${id}.${a === 't1' ? 'kort' : 'tekst'}`);
    const more = $('#wj-more');
    more.hidden = a !== 't3';
    more.textContent = a === 't3' ? t(`weetjes.c.${id}.meer`) : '';
    $('#wj-card').dataset.card = id;
  }

  function renderDone() {
    $('#wj-done').scrollTop = 0;
    doneToday = `${view.day}|${view.age}`;
    $('#wj-do-text').textContent = t(`weetjes.do.${doTask(view.day, DO_TASKS)}`);
    // the way to this week's cards: the full version's part, so at the end of the free part it shows its lock
    const box = $('#wj-done-week');
    box.textContent = '';
    const week = optionCard({ art: weekSvg(), title: t('weetjes.week'), sub: t('weetjes.weekSub'), locked: locked('week'), cls: 'wide wj-week-opt' });
    week.id = 'wj-to-week';
    week.addEventListener('click', () => {
      tap();
      if (locked('week')) {
        // the end of the free part: the offer over the menu, never over the card
        view = null;
        shell.show('weetjes-menu');
        offer();
        return;
      }
      openGrid();
    });
    box.appendChild(week);
  }

  function renderGrid() {
    $('#wj-sub').textContent = '';
    const box = $('#wj-grid');
    box.textContent = '';
    const lead = menuLine(t('weetjes.weekSub'));
    box.appendChild(lead);
    const grid = document.createElement('div');
    grid.className = 'pic-grid wj-week-grid';
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', t('weetjes.weekHead'));
    for (const id of weekCards(CARD_IDS, view.day, view.age)) {
      const card = optionCard({ art: pictureSvg(id), title: cap(name(id)), cls: 'pic wj-thumb' });
      card.dataset.card = id;
      card.addEventListener('click', () => {
        tap();
        openWeekCard(id);
      });
      grid.appendChild(card);
    }
    box.appendChild(grid);
  }

  function renderDots() {
    const dots = $('#wj-dots');
    const total = view.list.length + (view.mode === 'today' ? 1 : 0);
    if (dots.childElementCount !== total) {
      dots.textContent = '';
      for (let k = 0; k < total; k++) {
        const i = document.createElement('i');
        if (view.mode === 'today' && k === view.list.length) i.className = 'wj-dot-end';
        dots.appendChild(i);
      }
    }
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === view.i));
    dots.setAttribute('aria-label', atDone() ? t('weetjes.doneTitle') : t('weetjes.cardOf', { n: view.i + 1, total: view.list.length }));
  }

  /** The next (+1) or previous (-1) card; after today's last card, "Klaar voor vandaag". */
  function go(dir) {
    if (!view || view.mode === 'grid') return false;
    const max = view.mode === 'today' ? view.list.length : view.list.length - 1;
    const to = Math.max(0, Math.min(max, view.i + dir));
    if (to === view.i) return false;
    const had = document.activeElement;
    view.i = to;
    render();
    if (had && $('#screen-weetjes').contains(had) && (had.disabled || had.closest('[hidden]'))) focusArrow(dir);
    return true;
  }

  /** The focus to an arrow that is on (the way the child went if it can), or to Nog eens bekijken on the end card. */
  function focusArrow(dir) {
    if (atDone()) return $('#wj-again').focus({ preventScroll: true });
    const want = dir < 0 ? '#wj-prev' : '#wj-next';
    const other = dir < 0 ? '#wj-next' : '#wj-prev';
    $($(want).disabled ? other : want).focus({ preventScroll: true });
  }

  $('#wj-prev').addEventListener('click', () => {
    tap();
    go(-1);
  });
  $('#wj-next').addEventListener('click', () => {
    tap();
    go(1);
  });
  $('#wj-again').addEventListener('click', () => {
    tap();
    view.i = 0;
    render();
    $('#wj-next').focus({ preventScroll: true });
  });
  $('#wj-done-back').addEventListener('click', () => {
    tap();
    leave();
  });
  // a tap on the picture: the animal wiggles a moment (standing still with reduced motion, weetjes.css); not the tap
  // that ends a swipe across the picture (the card turned under it)
  let swiped = 0;
  $('#wj-art').addEventListener('click', () => {
    if (performance.now() - swiped < 400) return;
    const art = $('#wj-art');
    art.classList.remove('wiggle');
    void art.offsetWidth; // start the animation again on a second tap
    art.classList.add('wiggle');
    clearTimeout(wiggleTimer);
    wiggleTimer = setTimeout(() => art.classList.remove('wiggle'), WIGGLE_MS);
  });

  // a swipe across the card or the end card: from right to left the next card, the other way back. One finger; let go
  // anywhere (also past the stage's edge) ends it.
  const stage = $('#wj-stage');
  stage.addEventListener('pointerdown', (e) => {
    if (!view || view.mode === 'grid' || e.isPrimary === false || e.target.closest('button:not(#wj-art)') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  document.addEventListener('pointerup', (e) => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    swipe = null;
    if (!view || !onScreen('weetjes')) return;
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped = performance.now();
      tap();
      go(dx < 0 ? 1 : -1);
    }
  });
  document.addEventListener('pointercancel', (e) => {
    if (swipe && e.pointerId === swipe.id) swipe = null;
  });
  // a sideways finger is ours: the browser makes no gesture of it, whose end would swallow the next tap on an arrow as a
  // "stop the fling" tap (as Verhalen found); up and down stays the browser's, so a long 8-10 text still scrolls
  let touch0 = null;
  stage.addEventListener('touchstart', (e) => {
    touch0 = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  stage.addEventListener('touchmove', (e) => {
    if (!touch0 || !view || view.mode === 'grid' || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touch0.x;
    const dy = e.touches[0].clientY - touch0.y;
    if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) && e.cancelable) e.preventDefault();
  }, { passive: false });

  document.addEventListener('keydown', (e) => {
    if (!view || !onScreen('weetjes') || !$('#overlay').hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (go(e.key === 'ArrowRight' ? 1 : -1)) e.preventDefault();
    }
  });

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('weetjes-menu');
    },
    leave,
    testHook() {
      return {
        state: () => view && { mode: view.mode, list: view.list ? view.list.slice() : null, i: view.i, done: atDone(), day: view.day, age: view.age },
        setDay: (d) => (dayOverride = d == null ? null : Math.floor(d)),
        stack: (d, a) => dailyStack(CARD_IDS, d, a),
        week: (d, a) => weekCards(CARD_IDS, d, a),
        go: (dir) => go(dir),
      };
    },
  };
}
