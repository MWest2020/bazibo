// Rustig stoppen (speeltijd.js; #417, release flag 'ouders-speeltijd'). Only main.js calls this, and only with the
// flag on: the block in Settings › Voor ouders, its screen with the choices, and the closing card are built here;
// nothing of it is in index.html.
//
// Settings › Voor ouders › Speeltijd asks a grown-up first (the parental gate), then opens a screen with Uit, 10, 20
// and 30 minutes. The clock runs only while the app is visible and is never shown. When the time is up the closing
// card comes at the next calm moment (calmScreen: a menu or the home screen, never in a game): three paper shapes
// asleep under a moon, one line, and a small "Voor ouders" button that asks the gate before the app opens again.

import { CHOICES, calmScreen, createClock, readChoice, resting } from './speeltijd.js';
import { GROUP_COLOURS } from './logo.js';

const WAIT_MS = 3000; // the time is up: how often a calm moment is looked for (only then)

// the closing card's picture: a moon, a blanket and three shapes with closed eyes (no ids, url(#), <use>, styles or text)
function sleepSvg() {
  const c = GROUP_COLOURS;
  const eyes = (x, y) => `<path d="M${x - 9} ${y}q4 4 8 0M${x + 1} ${y}q4 4 8 0" fill="none" stroke="#28245c" stroke-width="2.5" stroke-linecap="round"/>`;
  return `<svg class="speeltijd-art" viewBox="0 0 240 150" aria-hidden="true" focusable="false">
<rect x="4" y="4" width="232" height="142" rx="22" fill="#28245c"/>
<path d="M196 22a18 18 0 1 0 14 30a14 14 0 1 1 -14 -30z" fill="#fbf7f0"/>
<circle cx="40" cy="30" r="2.5" fill="#fbf7f0"/><circle cx="150" cy="24" r="2" fill="#fbf7f0"/><circle cx="100" cy="40" r="1.8" fill="#fbf7f0"/>
<path d="M44 74L84 70L88 112L46 114Z" fill="${c.action}"/>${eyes(66, 90)}
<circle cx="128" cy="92" r="24" fill="${c.creative}"/>${eyes(128, 92)}
<circle cx="182" cy="104" r="13" fill="${c.learning}"/><path d="M176 104q3 3 5 0M184 104q3 3 5 0" fill="none" stroke="#28245c" stroke-width="2.2" stroke-linecap="round"/>
<path d="M18 112Q120 98 222 112L222 132Q120 122 18 132Z" fill="#fbf7f0"/>
<path d="M18 112Q120 98 222 112" fill="none" stroke="${c.puzzles}" stroke-width="5" stroke-linecap="round"/>
</svg>`;
}

/**
 * deps: $, t, store (loadPlayTime, savePlayTime, loadPlayEnded, savePlayEnded), askParent, hideOverlay, show, tap,
 * starting, onShow, screen() (the name of the screen now), busy() (a card is open or a tapped game is loading), now (ms).
 * Returns { render, check, start (after the splash: the rest still on? then the card), sleeping() }.
 */
export function setupSpeeltijd(deps) {
  const { $, t, store, askParent, hideOverlay, show, tap, starting, onShow, screen, busy, now = () => Date.now() } = deps;
  const choice = () => readChoice(store.loadPlayTime());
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
  scroll.append(lead, row);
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
  }).observe($('#overlay'), { attributes: true, attributeFilter: ['hidden'] });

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
    sleepTitle.textContent = t('speeltijd.sleepTitle');
    sleepText.textContent = t('speeltijd.sleepText');
    parents.textContent = t('speeltijd.parents');
  }

  /** Everything under the card out of reach (taps and the keyboard), the cards of the shell (#overlay) not. */
  function asleep(on) {
    document.documentElement.classList.toggle('speeltijd-asleep', on);
    for (const el of app.children) if (el !== card && el.id !== 'overlay') el.inert = on;
  }

  function sleep() {
    clearTimeout(timer);
    if (!card.hidden) return;
    if (!resting(store.loadPlayEnded(), now())) store.savePlayEnded(now());
    card.hidden = false; // first, so an update waiting for a calm moment does not reload (main.js reloadIfUpdated)
    asleep(true);
    if (!$('#overlay').hidden) hideOverlay();
    parents.focus({ preventScroll: true });
  }

  function wake() {
    store.savePlayEnded(0);
    clock.reset();
    card.hidden = true;
    asleep(false);
    schedule();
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
    seg.querySelector(`[data-minutes="${m}"]`)?.focus({ preventScroll: true });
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
  });
  onShow((name) => {
    if (name === 'settings' || name === 'speeltijd') render();
    check();
  });
  render();
  schedule();
  return {
    render,
    check,
    // after the splash (main.js): the rest after the closing card is not over yet, so the app opens on it again
    start() {
      if (choice() && resting(store.loadPlayEnded(), now())) sleep();
    },
    sleeping: () => !card.hidden,
  };
}
