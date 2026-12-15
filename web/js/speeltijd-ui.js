// Rustig stoppen (speeltijd.js; #417, release flag 'ouders-speeltijd'). Only main.js calls this, and only with the
// flag on: the block in Settings › Voor ouders, its screen with the choices, and the closing card are built here;
// nothing of it is in index.html.
//
// Settings › Voor ouders › Speeltijd asks a grown-up first (the parental gate), then opens a screen with Uit, 10, 20
// and 30 minutes. The clock runs only while the app is visible and is never shown. When the time is up the closing
// card comes at the next calm moment (calmScreen: a menu or the home screen, never in a game): three paper shapes
// asleep under a moon, one line, and a small "Voor ouders" button that asks the gate before the app opens again.
//
// Het zandlopertje (Mark, 15 Dec 2026: "instellen schermtijd misschien als setting toevoegen. In de vorm van een
// zandlopertje dat op de voorgrond?"): while a play time is set, a small hourglass stands in a corner of every screen,
// over the game but beside its buttons (never over something to tap). Its sand runs down slowly with the play clock:
// no numbers, no ticking, no flashing, still with reduced motion. A tap asks the gate, and only then a card says the
// minutes left. A parent can switch it off on the Speeltijd screen (settings.playGlass).

import { CHOICES, GLASS_STEP_MS, almostOut, calmScreen, createClock, glassSvg, minutesLeft, readChoice, readGlass, resting, sandLeft, yawnSvg } from './speeltijd.js';
import { GROUP_COLOURS } from './logo.js';

const WAIT_MS = 3000; // the time is up: how often a calm moment is looked for (only then)
/** Where the hourglass may stand, in order: top right (in the header, where most screens have room), the header beside
 *  the back button or before the header's last button, then the bottom corners. The first that covers nothing wins. */
export const GLASS_SPOTS = Object.freeze(['tr', 'bar-r', 'bar-l', 'bl', 'br']);
/** What a child can tap (or drag) on a screen: the hourglass never stands over any of it. */
const TARGETS = 'button, a[href], summary, [role="button"], [role="slider"], input, select, textarea, canvas, [tabindex]:not([tabindex="-1"]), .tile, .level-cell, [draggable="true"]'; // and anything with a pointer cursor or its own touch handling
const ROOM = 2; // px kept free round the hourglass

// the closing card's picture: a moon, a blanket and three shapes with closed eyes, Blokje, Bol and Punt (a triangle, as in
// Disco) (no ids, url(#), <use>, styles or text)
function sleepSvg() {
  const c = GROUP_COLOURS;
  const eyes = (x, y) => `<path d="M${x - 9} ${y}q4 4 8 0M${x + 1} ${y}q4 4 8 0" fill="none" stroke="#28245c" stroke-width="2.5" stroke-linecap="round"/>`;
  return `<svg class="speeltijd-art" viewBox="0 0 240 150" aria-hidden="true" focusable="false">
<rect x="4" y="4" width="232" height="142" rx="22" fill="#28245c"/>
<path d="M196 22a18 18 0 1 0 14 30a14 14 0 1 1 -14 -30z" fill="#fbf7f0"/>
<circle cx="40" cy="30" r="2.5" fill="#fbf7f0"/><circle cx="150" cy="24" r="2" fill="#fbf7f0"/><circle cx="100" cy="40" r="1.8" fill="#fbf7f0"/>
<path d="M44 74L84 70L88 112L46 114Z" fill="${c.action}"/>${eyes(66, 90)}
<circle cx="128" cy="92" r="24" fill="${c.creative}"/>${eyes(128, 92)}
<path d="M182 68L212 122H152Z" fill="${c.learning}" stroke="${c.learning}" stroke-width="6" stroke-linejoin="round"/>${eyes(182, 100)}
<path d="M18 112Q120 98 222 112L222 132Q120 122 18 132Z" fill="#fbf7f0"/>
<path d="M18 112Q120 98 222 112" fill="none" stroke="${c.puzzles}" stroke-width="5" stroke-linecap="round"/>
</svg>`;
}

/**
 * deps: $, t, store (loadPlayTime, savePlayTime, loadPlayEnded, savePlayEnded, loadPlayGlass, savePlayGlass), askParent,
 * hideOverlay, showOverlay, show, tap, starting, onShow, screen() (the name of the screen now), busy() (a card is open or
 * a tapped game is loading), now (ms).
 * Returns { render, check, start (after the splash: the rest still on? then the card), sleeping() }.
 */
export function setupSpeeltijd(deps) {
  const { $, t, store, askParent, hideOverlay, showOverlay, show, tap, starting, onShow, screen, busy, now = () => Date.now() } = deps;
  const choice = () => readChoice(store.loadPlayTime());
  const glassOn = () => readGlass(store.loadPlayGlass());
  const clock = createClock({ now, visible: document.visibilityState !== 'hidden' });
  let timer = 0; // one timeout: when the time will be up (visible, a choice made), or the next look for a calm moment

  // Settings: the block with its button (the tile Speeltijd of 'instellingen-tegels' presses it, settings-tiles.js)
  const block = document.createElement('div');
  block.className = 'setting';
  block.id = 'setting-speeltijd';
  const head = document.createElement('h3');
  const text = document.createElement('p');
  text.className = 'setting-text';
  const open = document.createElement('button');
  open.type = 'button';
  open.id = 'btn-speeltijd';
  open.className = 'btn secondary wide';
  block.append(head, text, open);
  ($('#setting-sections') || $('#setting-parents') || $('#btn-about').closest('.setting')).after(block);

  // the screen with the choices
  const scr = document.createElement('section');
  scr.id = 'screen-speeltijd';
  scr.className = 'screen';
  const bar = document.createElement('header');
  bar.className = 'bar';
  const back = document.createElement('button');
  back.className = 'btn icon';
  back.type = 'button';
  back.dataset.go = 'settings';
  back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const title = document.createElement('h2');
  title.id = 'speeltijd-title';
  const spacer = document.createElement('span');
  spacer.className = 'bar-spacer';
  bar.append(back, title, spacer);
  scr.setAttribute('aria-labelledby', title.id);
  const scroll = document.createElement('div');
  scroll.className = 'settings-scroll speeltijd-scroll';
  const lead = document.createElement('p');
  lead.className = 'sections-lead';
  const row = document.createElement('div');
  row.className = 'setting';
  const seg = document.createElement('div');
  seg.className = 'seg';
  seg.setAttribute('role', 'group');
  seg.setAttribute('aria-labelledby', title.id);
  row.append(seg);
  // the hourglass: Aan (the default) or Uit
  const glassRow = document.createElement('div');
  glassRow.className = 'setting speeltijd-glass-setting';
  const glassHead = document.createElement('h3');
  glassHead.id = 'speeltijd-glass-title';
  const glassText = document.createElement('p');
  glassText.className = 'setting-text';
  const glassSeg = document.createElement('div');
  glassSeg.className = 'seg';
  glassSeg.setAttribute('role', 'group');
  glassSeg.setAttribute('aria-labelledby', glassHead.id);
  glassRow.append(glassHead, glassText, glassSeg);
  scroll.append(lead, row, glassRow);
  scr.append(bar, scroll);
  $('#screen-settings').after(scr);

  // the closing card: over everything, until a grown-up opens the app again
  const card = document.createElement('div');
  card.id = 'speeltijd-sleep';
  card.className = 'speeltijd-sleep';
  card.hidden = true;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'speeltijd-sleep-title');
  const inner = document.createElement('div');
  inner.className = 'speeltijd-card';
  const art = document.createElement('div');
  art.innerHTML = sleepSvg();
  const sleepTitle = document.createElement('h2');
  sleepTitle.id = 'speeltijd-sleep-title';
  const sleepText = document.createElement('p');
  const parents = document.createElement('button');
  parents.type = 'button';
  parents.id = 'btn-speeltijd-parents';
  parents.className = 'btn secondary';
  inner.append(art.firstElementChild, sleepTitle, sleepText, parents);
  card.append(inner);
  // inside #app, beside the shell's cards (#overlay), so the parental gate over it stays reachable
  const app = $('#overlay').parentElement;
  $('#overlay').before(card);
  // a gate cancelled over the card: the focus back on its button
  new MutationObserver(() => {
    if ($('#overlay').hidden && !card.hidden && !card.contains(document.activeElement)) parents.focus({ preventScroll: true });
    if (glass) glass.inert = !$('#overlay').hidden; // under a card the hourglass is out of reach (it is under it too)
    if (glass && $('#overlay').hidden && !glass.hidden) drawGlass({ place: false }); // a "bijna slapen" held back by a card
  }).observe($('#overlay'), { attributes: true, attributeFilter: ['hidden'] });

  // the hourglass in a corner, over every screen but under the cards and the closing card
  const glass = document.createElement('button');
  glass.type = 'button';
  glass.id = 'speeltijd-glass';
  glass.className = 'speeltijd-glass';
  glass.hidden = true;
  $('#overlay').before(glass);
  let glassTimer = 0; // the next redraw of the sand (only while it shows and the app is visible)
  // "bijna slapen": the friends yawn once when the sand is almost out (a quiet note, never in the way: taps go through)
  // a live region that is always there (a screen reader hears what comes into it); the note itself shows and goes inside it
  const almostLive = document.createElement('div');
  almostLive.id = 'speeltijd-bijna-live';
  almostLive.setAttribute('role', 'status');
  const almost = document.createElement('div');
  almost.id = 'speeltijd-bijna';
  almost.className = 'speeltijd-bijna';
  almost.hidden = true;
  const almostArt = document.createElement('div');
  almostArt.innerHTML = yawnSvg([GROUP_COLOURS.action, GROUP_COLOURS.creative, GROUP_COLOURS.learning]);
  const almostText = document.createElement('p');
  almost.append(almostArt.firstElementChild, almostText);
  almostLive.append(almost);
  $('#overlay').before(almostLive);
  let almostSaid = false; // once per play time (a new choice, a parent's "verder spelen" or a new session: again)
  let almostTimer = 0;
  /** The note away (its words out of the live region); `reset`: it may come again (a new play time). */
  function hideAlmost({ reset = false } = {}) {
    clearTimeout(almostTimer);
    almost.hidden = true;
    almostText.textContent = '';
    if (reset) almostSaid = false;
  }
  function showAlmost() {
    almostSaid = true;
    almost.hidden = false;
    almostText.textContent = t('speeltijd.almost');
    clearTimeout(almostTimer);
    almostTimer = setTimeout(() => hideAlmost(), ALMOST_SHOWN_MS);
  }
  const ALMOST_SHOWN_MS = 8000;
  let drawn = -1; // the share of sand drawn last (a redraw only when it moved)

  const label = (m) => (m ? t('speeltijd.minutes', { n: m }) : t('settings.off'));

  function render() {
    head.textContent = t('speeltijd.title');
    text.textContent = choice() ? t('speeltijd.textOn', { n: choice() }) : t('speeltijd.text');
    open.textContent = t('speeltijd.open');
    back.setAttribute('aria-label', t('common.back'));
    title.textContent = t('speeltijd.title');
    lead.textContent = t('speeltijd.lead');
    seg.replaceChildren(
      ...CHOICES.map((m) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'seg-btn';
        b.dataset.minutes = String(m);
        b.textContent = label(m);
        b.setAttribute('aria-pressed', String(choice() === m));
        return b;
      }),
    );
    glassHead.textContent = t('speeltijd.glassTitle');
    glassText.textContent = t('speeltijd.glassText');
    glassSeg.replaceChildren(
      ...[true, false].map((on) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'seg-btn';
        b.dataset.glass = on ? 'aan' : 'uit';
        b.textContent = on ? t('settings.on') : t('settings.off');
        b.setAttribute('aria-pressed', String(glassOn() === on));
        return b;
      }),
    );
    glass.setAttribute('aria-label', t('speeltijd.glassAria'));
    if (!almost.hidden) almostText.textContent = t('speeltijd.almost');
    sleepTitle.textContent = t('speeltijd.sleepTitle');
    sleepText.textContent = t('speeltijd.sleepText');
    parents.textContent = t('speeltijd.parents');
  }

  /** Everything under the card out of reach (taps and the keyboard), the cards of the shell (#overlay) not. */
  function asleep(on) {
    document.documentElement.classList.toggle('speeltijd-asleep', on);
    for (const el of app.children) if (el !== card && el.id !== 'overlay') el.inert = on;
  }

  /** Where the hourglass stands on the screen now: the first spot of GLASS_SPOTS where it covers nothing a child can
   *  tap or drag (a list that scrolls counts as a whole: its items pass under a corner) and no words of the header; a
   *  header slot may cover a title's empty room. No such spot (Piano's keys, Bubbels' board): it stays away on that
   *  screen, never over a control. Measured after the screen is drawn, on every new screen and size. */
  function placeGlass() {
    const scr = document.querySelector('.screen.active');
    const vw = innerWidth;
    const vh = innerHeight;
    const boxes = [];
    const words = [];
    const checked = new Set(); // ancestors already looked at for scrolling
    const counted = new Set(); // elements whose box counts (their insides need no look of their own)
    const add = (r) => {
      if (r.width >= 1 && r.height >= 1 && r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw) boxes.push(r);
    };
    if (scr) {
      for (const el of scr.querySelectorAll('*')) {
        if (counted.has(el.parentElement)) {
          counted.add(el); // inside a button or a board: its box already counts
          continue;
        }
        if (el.closest('[hidden], [inert]')) continue;
        if (el instanceof SVGElement && !(el instanceof SVGSVGElement)) continue; // a drawing's parts: its own box counts
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        if (!el.matches(TARGETS) && cs.cursor !== 'pointer' && cs.touchAction !== 'none') continue;
        counted.add(el);
        add(el.getBoundingClientRect());
        // a list that scrolls (the screen itself too): everything in its box can come under the hourglass
        for (let p = el.parentElement; p; p = p === scr ? null : p.parentElement) {
          if (checked.has(p)) break;
          checked.add(p);
          const ps = getComputedStyle(p);
          const down = /auto|scroll/.test(ps.overflowY) && p.scrollHeight > p.clientHeight + 1;
          const across = /auto|scroll/.test(ps.overflowX) && p.scrollWidth > p.clientWidth + 1;
          if (down || across) {
            add(p.getBoundingClientRect());
            break;
          }
        }
      }
      const range = document.createRange();
      for (const el of scr.querySelectorAll(':scope > header.bar :is(h2, .hud-level, .dogu-title, .bar-sub)')) {
        if (!el.textContent.trim() || getComputedStyle(el).visibility === 'hidden') continue;
        range.selectNodeContents(el);
        words.push(range.getBoundingClientRect());
      }
    }
    const bar = scr?.querySelector(':scope > header.bar');
    const barBox = bar?.getBoundingClientRect();
    const btns = bar ? [...bar.querySelectorAll(':scope > button:not([hidden]), :scope > .btn:not([hidden])')].map((b) => b.getBoundingClientRect()).filter((r) => r.width > 0) : [];
    glass.style.left = '';
    glass.style.top = '';
    glass.classList.remove('away'); // measured where it would stand (away, it has no box)
    const side = (r) => (r.left + r.right) / 2 < vw / 2; // a header button on the left half
    const spot = (c) => {
      glass.dataset.corner = c;
      if (c === 'bar-l' || c === 'bar-r') {
        const size = glass.offsetWidth;
        const mid = (r) => (r.left + r.right) / 2 < vw / 2;
        const x = c === 'bar-l' ? Math.max(...btns.filter(mid).map((r) => r.right), 0) + ROOM * 3 : Math.min(...btns.filter((r) => !mid(r)).map((r) => r.left), vw) - ROOM * 3 - size;
        glass.style.left = `${Math.round(Math.max(ROOM, Math.min(vw - size - ROOM, x)))}px`;
        glass.style.top = `${Math.round(Math.max(ROOM, barBox.top + (barBox.height - size) / 2))}px`;
      } else {
        glass.style.left = '';
        glass.style.top = '';
      }
      const r = glass.getBoundingClientRect();
      return { left: r.left - ROOM, top: r.top - ROOM, right: r.right + ROOM, bottom: r.bottom + ROOM, out: r.left < 0 || r.top < 0 || r.right > vw || r.bottom > vh };
    };
    const area = (s, list) =>
      list.reduce((sum, r) => sum + Math.max(0, Math.min(s.right, r.right) - Math.max(s.left, r.left)) * Math.max(0, Math.min(s.bottom, r.bottom) - Math.max(s.top, r.top)), 0);
    let found = null;
    for (const c of GLASS_SPOTS) {
      if (c === 'bar-l' && (!barBox || !btns.some(side))) continue; // beside a button on that side only (never in a notch)
      if (c === 'bar-r' && (!barBox || !btns.some((r) => !side(r)))) continue;
      const s = spot(c);
      if (!s.out && area(s, boxes) === 0 && area(s, words) === 0) {
        found = { c, left: glass.style.left, top: glass.style.top };
        break;
      }
    }
    glass.classList.toggle('away', !found);
    glass.dataset.corner = found ? found.c : 'away';
    glass.style.left = found ? found.left : '';
    glass.style.top = found ? found.top : '';
  }

  // a screen that changes without a new screen (a game's card closed, controls shown): placed again once it settled
  let changeTimer = 0;
  let watching = false;
  const changes = new MutationObserver((records) => {
    const scr = document.querySelector('.screen.active');
    if (glass.hidden || !scr || !records.some((r) => scr.contains(r.target))) return;
    clearTimeout(changeTimer);
    changeTimer = setTimeout(() => !glass.hidden && document.visibilityState !== 'hidden' && placeGlass(), 400);
  });
  function watchChanges(on) {
    if (on === watching) return;
    watching = on;
    if (on) changes.observe(app, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    else {
      changes.disconnect();
      clearTimeout(changeTimer);
    }
  }

  /** The hourglass: shown while a time is set, it is on and the closing card is not up; the sand as the clock stands. */
  function drawGlass({ place = true } = {}) {
    clearTimeout(glassTimer);
    const show = !!choice() && glassOn() && card.hidden && !starting();
    glass.hidden = !show;
    document.documentElement.classList.toggle('speeltijd-glass-on', show);
    const near = almostOut(clock.used(), choice());
    if (!near && clock.used() < (choice() || 0) * 60 * 1000) hideAlmost({ reset: true }); // more than 2 minutes left (again)
    watchChanges(show && document.visibilityState !== 'hidden');
    if (!show) {
      drawn = -1;
      hideAlmost();
      return;
    }
    if (place && document.visibilityState !== 'hidden') placeGlass();
    const left = Math.round(sandLeft(clock.used(), choice()) * 200) / 200;
    // almost out: the friends yawn, once, never in the background or under a card (then when the card closes)
    if (document.visibilityState === 'hidden') hideAlmost();
    else if (near && !almostSaid && $('#overlay').hidden) showAlmost();
    if (left !== drawn) {
      glass.innerHTML = glassSvg(left);
      glass.dataset.left = String(left);
      drawn = left;
    }
    // the sand only (the spot stays): drawn again slowly while it runs
    if (document.visibilityState !== 'hidden' && left > 0) glassTimer = setTimeout(() => drawGlass({ place: false }), GLASS_STEP_MS);
  }

  function sleep() {
    clearTimeout(timer);
    if (!card.hidden) return;
    if (!resting(store.loadPlayEnded(), now())) store.savePlayEnded(now());
    card.hidden = false; // first, so an update waiting for a calm moment does not reload (main.js reloadIfUpdated)
    asleep(true);
    drawGlass();
    if (!$('#overlay').hidden) hideOverlay();
    parents.focus({ preventScroll: true });
  }

  function wake() {
    store.savePlayEnded(0);
    clock.reset();
    card.hidden = true;
    asleep(false);
    schedule();
    drawGlass();
  }

  /** One timeout, only while it can matter: visible, a choice made, the card not up. Off (the default): nothing runs. */
  function schedule() {
    clearTimeout(timer);
    if (!card.hidden || !choice() || document.visibilityState === 'hidden') return;
    // the time up: look for a calm moment now and then; before: one timeout for when it will be (a new session after a
    // long time away starts the clock at zero, so nothing stays due)
    const left = clock.due(choice()) ? WAIT_MS : choice() * 60 * 1000 - clock.used();
    timer = setTimeout(check, Math.max(500, left + 50));
  }

  /** The time up? Then the card, at once on a calm screen with no card open, else at the next calm screen. */
  function check() {
    if (!card.hidden || !choice() || document.visibilityState === 'hidden') return;
    if (clock.due(choice()) && calmScreen(screen()) && !busy()) sleep();
    else schedule();
  }

  seg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-minutes]');
    if (!b || starting()) return;
    tap();
    const m = readChoice(Number(b.dataset.minutes));
    store.savePlayTime(m);
    clock.reset(); // a new choice starts counting now
    schedule();
    render();
    drawGlass();
    seg.querySelector(`[data-minutes="${m}"]`)?.focus({ preventScroll: true });
  });
  glassSeg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-glass]');
    if (!b || starting()) return;
    tap();
    store.savePlayGlass(b.dataset.glass === 'aan');
    render();
    drawGlass();
    glassSeg.querySelector(`[data-glass="${b.dataset.glass}"]`)?.focus({ preventScroll: true });
  });
  // a tap on the hourglass: only a grown-up (the gate) sees how many minutes are left
  glass.addEventListener('click', () => {
    if (starting() || !card.hidden || busy()) return;
    tap();
    askParent(() => {
      if (!card.hidden || !choice()) {
        hideOverlay(); // the time ran out or was switched off meanwhile: nothing to tell
        return;
      }
      const n = minutesLeft(clock.used(), choice());
      showOverlay({
        title: t('speeltijd.title'),
        text: n > 1 ? t('speeltijd.left', { n }) : n === 1 ? t('speeltijd.leftOne') : t('speeltijd.leftNone'),
        buttons: [[t('common.ok'), 'big primary', () => hideOverlay()]],
      });
    });
  });
  open.addEventListener('click', () => {
    if (starting()) return;
    tap();
    askParent(() => {
      hideOverlay();
      show('speeltijd');
    });
  });
  parents.addEventListener('click', () => {
    tap();
    // the gate's card shows over the closing card (.overlay is above it); only its pass opens the app again
    askParent(() => {
      hideOverlay();
      wake();
    });
  });
  document.addEventListener('visibilitychange', () => {
    const shown = document.visibilityState !== 'hidden';
    clock.visible(shown);
    // back the next morning in a tab or app kept alive: the rest is over, the app opens again by itself
    if (shown && !card.hidden && !resting(store.loadPlayEnded(), now())) wake();
    else if (shown) check();
    else schedule(); // hidden: no timeout, and never a card in the background
    drawGlass();
  });
  let placeTimer = 0;
  /** Placed again once the new screen is drawn (a game draws its menu in its own show hook) and once more when it settled. */
  function placeSoon() {
    clearTimeout(placeTimer);
    placeTimer = setTimeout(() => {
      if (glass.hidden) return;
      placeGlass();
      placeTimer = setTimeout(() => !glass.hidden && placeGlass(), 500);
    }, 60);
  }
  onShow((name) => {
    if (name === 'settings' || name === 'speeltijd') render();
    check();
    drawGlass();
    placeSoon();
  });
  addEventListener('resize', placeSoon);
  // a screen that changes without a new screen (a game's card closed, controls shown): placed again once it settled
  // (only while the hourglass shows and the app is visible; only changes on the screen that shows count)
  render();
  schedule();
  drawGlass();
  return {
    render,
    check,
    // after the splash (main.js): the rest after the closing card is not over yet, so the app opens on it again
    start() {
      if (choice() && resting(store.loadPlayEnded(), now())) sleep();
      drawGlass(); // after the splash: the hourglass (never during the splash)
      placeSoon();
    },
    sleeping: () => !card.hidden,
  };
}
