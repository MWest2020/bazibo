// Zo zit dat (That's how): explainer cards on the Boekenplank, a set at a time (docs/plans/designs-2026-12.md, part 1;
// Mark's defaults in #513: its own tile on the Boekenplank, yeast "piepkleine schimmeltjes" as in Keukentje).
//
// The menu: the child's age (3-5: a picture and one line; 6-7: two or three short sentences; 8-10: more), then the sets
// as covers with how many cards. A set is a small book: a strip of step pictures on top (where in the set you are), the
// big picture (a tap does one small thing: the heart beats, the piles go down a bit, the bubbles grow), the step's name
// and its text. The big arrows, a swipe or the arrow keys turn the cards, exactly as Dierenweetjes. After the last card
// "Klaar! Zo zit dat." with one thing to try with the body or the hands, Nog eens bekijken and Terug: no "more", no
// counter, no streak. The first set of each theme is free; the others are the full version (the menu's fold, the offer
// over the menu).
//
// Saved: only the age band chosen (`age`), as every game keeps its menu choice. Nothing about which cards or sets a
// child saw, how long, or how often. The set in hand lives in memory only.
import { meta } from './meta.js';
import { SETS, SET_IDS, setById } from './cards.js';
import { pictureSvg, stepSvg, coverSvg, ageSvg, endSvg } from './art.js';
import * as store from '../../js/storage.js';
import { optionCard, menuHead, menuLine } from '../../js/menu.js';
import { foldLocked } from '../../js/fold.js';
import { markShownBy } from '../../js/release.js';

const $ = (sel) => document.querySelector(sel);
const TAP_MS = 900;
const SWIPE_PX = 50;
/** The age bands, as Dierenweetjes': which texts a card shows. */
export const AGES = Object.freeze({ t1: '3-5', t2: '6-7', t3: '8-10' });
const AGE_IDS = Object.keys(AGES);

export function createUitleg(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const locked = (set) => meta.isLocked({ set }, owned());
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const age = () => {
    const v = store.loadGameOption(meta.id, 'age', 't1');
    return AGE_IDS.includes(v) ? v : 't1';
  };

  // { set, i: the card in hand (cards.length = the end card), age } — memory only
  let view = null;
  let tapTimer = 0;
  let swipe = null; // a finger across the card: { id, x, y }

  shell.unlock.onChange(() => {
    // the full version gone (a refund) while a set of it is open: back to the menu, never a locked set on screen
    if (view && locked(view.set)) {
      view = null;
      if (onScreen('uitleg')) shell.show('uitleg-menu');
    }
    if (onScreen('uitleg-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'uitleg-menu') renderMenu();
  });
  shell.onLangChange(() => {
    if (onScreen('uitleg-menu')) renderMenu();
    if (view) render();
  });

  const cards = () => setById(view.set).cards;
  const key = (card, part) => `uitleg.c.${view.set}.${card}.${part}`;

  // ---------- the menu ----------

  function renderMenu() {
    const box = $('#uitleg-menu');
    box.textContent = '';
    box.appendChild(menuLine(t('uitleg.lead'), { cls: 'ul-lead' }));
    box.appendChild(menuHead(t('uitleg.ageHead')));
    const row = document.createElement('div');
    row.className = 'option-row ul-ages';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', t('uitleg.ageHead'));
    for (const id of AGE_IDS) {
      const b = optionCard({ art: ageSvg(id), title: t('uitleg.age', { age: AGES[id] }), sub: t(`uitleg.ageSub.${id}`), pressed: age() === id, cls: `ul-age age-${id}` });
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
    box.appendChild(menuHead(t('uitleg.setsHead')));
    for (const s of SETS) {
      const b = optionCard({ art: coverSvg(s.id), title: t(`uitleg.s.${s.id}.name`), sub: t('uitleg.count', { n: s.cards.length }), locked: locked(s.id), cls: 'wide ul-set' });
      b.dataset.set = s.id;
      b.addEventListener('click', () => {
        tap();
        if (locked(s.id)) offer();
        else openSet(s.id);
      });
      box.appendChild(b);
    }
    foldLocked(box);
  }

  $('#uitleg-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('uitleg.lockedLead'));
  }

  // ---------- the cards ----------

  function openSet(set) {
    if (!SET_IDS.includes(set)) return;
    if (locked(set)) {
      // never the offer over a card: over the menu
      view = null;
      shell.show('uitleg-menu');
      return offer();
    }
    view = { set, i: 0, age: age() };
    shell.show('uitleg');
    render();
    $('#ul-next').focus({ preventScroll: true });
  }

  /** Back from a card or the end card: to the menu. */
  function leave() {
    clearTimeout(tapTimer);
    swipe = null;
    shell.hideOverlay();
    view = null;
    shell.show('uitleg-menu');
  }
  $('#uitleg-back').addEventListener('click', () => {
    tap();
    leave();
  });

  const atDone = () => !!view && view.i >= cards().length;

  function render() {
    if (!view) return;
    const screen = $('#screen-uitleg');
    screen.dataset.age = view.age;
    screen.dataset.set = view.set;
    const done = atDone();
    const list = cards();
    $('#ul-card').hidden = done;
    $('#ul-done').hidden = !done;
    $('#ul-title').textContent = t(`uitleg.s.${view.set}.name`);
    $('#ul-sub').textContent = done ? t('uitleg.doneTitle') : t('uitleg.stepOf', { n: view.i + 1, total: list.length });
    // the end card is said aloud once it shows (the card's own live words are hidden there)
    $('#ul-status').textContent = done ? `${t('uitleg.doneTitle')} ${t('uitleg.doHead')}: ${doText()}` : '';
    if (done) renderDone();
    else renderCard(list[view.i]);
    renderSteps();
    $('#ul-prev').disabled = view.i <= 0;
    $('#ul-next').disabled = done;
  }

  const doText = () => (view.set === 'lijf' && view.age === 't3' ? t('uitleg.s.lijf.doOud') : t(`uitleg.s.${view.set}.do`));

  function renderCard(card) {
    $('#ul-card').scrollTop = 0; // a new card starts at its picture
    const art = $('#ul-art');
    clearTimeout(tapTimer);
    art.classList.remove('go');
    art.innerHTML = pictureSvg(view.set, card.id);
    // acceptance only: the red mark on the dough card's kneading hands while 'verhalen-kunst-2' is 'test' (release.js)
    markShownBy(art, (on) => card.id !== 'deeg' || on('verhalen-kunst-2'));
    art.dataset.card = card.id;
    art.dataset.tap = card.tap;
    art.setAttribute('aria-label', t('uitleg.tap', { name: t(key(card.id, 'name')) }));
    $('#ul-name').textContent = t(key(card.id, 'name'));
    const a = view.age;
    $('#ul-text').textContent = t(key(card.id, a === 't1' ? 'kort' : 'tekst'));
    const more = $('#ul-more');
    more.hidden = a !== 't3';
    more.textContent = a === 't3' ? t(key(card.id, 'meer')) : '';
    $('#ul-card').dataset.card = card.id;
  }

  function renderDone() {
    $('#ul-done').scrollTop = 0;
    $('#ul-done-art').innerHTML = endSvg(view.set, view.age === 't3');
    $('#ul-do-text').textContent = doText();
  }

  /** The strip of step pictures: the steps done, the one in hand, the ones to come (memory of nothing: it is the
   *  set's own order). On the end card every step is done. */
  function renderSteps() {
    const box = $('#ul-steps');
    const list = cards();
    if (box.dataset.set !== view.set || box.childElementCount !== list.length) {
      box.textContent = '';
      for (const c of list) {
        const li = document.createElement('li');
        li.className = 'ul-step';
        li.innerHTML = stepSvg(view.set, c.id);
        box.appendChild(li);
      }
      box.dataset.set = view.set;
    }
    [...box.children].forEach((li, k) => {
      li.classList.toggle('done', k < view.i);
      li.classList.toggle('now', k === view.i);
    });
  }

  /** The next (+1) or previous (-1) card; after the last one the end card. */
  function go(dir) {
    if (!view) return false;
    const to = Math.max(0, Math.min(cards().length, view.i + dir));
    if (to === view.i) return false;
    const had = document.activeElement;
    view.i = to;
    render();
    if (had && $('#screen-uitleg').contains(had) && (had.disabled || had.closest('[hidden]'))) focusArrow(dir);
    return true;
  }

  /** The focus to an arrow that is on (the way the child went if it can), or to Nog eens bekijken on the end card. */
  function focusArrow(dir) {
    if (atDone()) return $('#ul-again').focus({ preventScroll: true });
    const want = dir < 0 ? '#ul-prev' : '#ul-next';
    const other = dir < 0 ? '#ul-next' : '#ul-prev';
    $($(want).disabled ? other : want).focus({ preventScroll: true });
  }

  $('#ul-prev').addEventListener('click', () => {
    tap();
    go(-1);
  });
  $('#ul-next').addEventListener('click', () => {
    tap();
    go(1);
  });
  $('#ul-again').addEventListener('click', () => {
    tap();
    view.i = 0;
    render();
    $('#ul-next').focus({ preventScroll: true });
  });
  $('#ul-done-back').addEventListener('click', () => {
    tap();
    leave();
  });
  // a tap on the picture: its one small thing (standing still with reduced motion, uitleg.css); not the tap that ends a
  // swipe across the picture (the card turned under it)
  let swiped = 0;
  $('#ul-art').addEventListener('click', () => {
    if (performance.now() - swiped < 400) return;
    const art = $('#ul-art');
    art.classList.remove('go');
    void art.offsetWidth; // start the animation again on a second tap
    art.classList.add('go');
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => art.classList.remove('go'), TAP_MS);
  });

  // a swipe across the card or the end card: from right to left the next card, the other way back. One finger; let go
  // anywhere ends it.
  const stage = $('#ul-stage');
  stage.addEventListener('pointerdown', (e) => {
    if (!view || e.isPrimary === false || e.target.closest('button:not(#ul-art)') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  document.addEventListener('pointerup', (e) => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    swipe = null;
    if (!view || !onScreen('uitleg')) return;
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped = performance.now();
      tap();
      go(dx < 0 ? 1 : -1);
    }
  });
  document.addEventListener('pointercancel', (e) => {
    if (swipe && e.pointerId === swipe.id) swipe = null;
  });
  // a sideways finger is ours (no browser gesture that would swallow the next tap on an arrow); up and down stays the
  // browser's, so a long 8-10 text still scrolls
  let touch0 = null;
  stage.addEventListener('touchstart', (e) => {
    touch0 = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  stage.addEventListener('touchmove', (e) => {
    if (!touch0 || !view || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touch0.x;
    const dy = e.touches[0].clientY - touch0.y;
    if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) && e.cancelable) e.preventDefault();
  }, { passive: false });

  document.addEventListener('keydown', (e) => {
    if (!view || !onScreen('uitleg') || !$('#overlay').hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (go(e.key === 'ArrowRight' ? 1 : -1)) e.preventDefault();
    }
  });

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('uitleg-menu');
    },
    leave,
    testHook() {
      return {
        state: () => view && { set: view.set, i: view.i, n: cards().length, done: atDone(), age: view.age },
        open: (set) => openSet(set),
        go: (dir) => go(dir),
      };
    },
  };
}
