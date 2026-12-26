// Groeiend plantje of diertje (groeibeloning.js; release flag 'ouders-groeien'). Only main.js calls this, and only with
// the flag on: the block in Settings › Voor ouders, its screen behind the parental gate, the little plant beside a set's
// dots and the screen reader's line are built here; nothing of it is in index.html.
//
// Settings › Voor ouders › Plantje of diertje asks a grown-up first (the gate), then opens a screen with Aan (the
// default) and Uit, and the choice of what grows (three plants, a chick and a dragon from an egg). Off: no plant, no
// animation, no sound, no empty space, no live region; nothing stored is erased.
//
// In a game the plant stands in the set's row of dots, at its end (36 px; the row centres it and grows a little, so
// it never reaches over the buttons above), and never takes a tap (pointer-events: none). It makes no sound. It grows
// with a short soft animation (400 ms, scale and fade; with reduced motion the next step simply shows). The drawing is aria-hidden; one
// polite live region says "Je plantje groeit, stap 3 van 5" after the exercise was done, never in the middle of it.

import { FLAG, SKINS, createGrowth, kindOf, readOn, readSkin } from './groeibeloning.js';
import { growSvg, grownSvg } from './groeibeloning-art.js';
import { markTest } from './release.js';

/**
 * deps: $, t, store (loadGrowOn, saveGrowOn, loadGrowSkin, saveGrowSkin, loadGrowPlants, saveGrowPlant, saveGrowDone),
 * askParent, hideOverlay, show, tap, starting, onShow.
 * Returns { render, grow(key) (a game's handle, groeibeloning.js createGrowth), on() }.
 */
export function setupGroei(deps) {
  const { $, t, store, askParent, hideOverlay, show, tap, starting, onShow } = deps;
  const on = () => readOn(store.loadGrowOn());
  const skin = () => readSkin(store.loadGrowSkin());

  // ---------- Settings: the block with its button (the tile Plantje of diertje presses it, settings-tiles.js) ----------
  const block = document.createElement('div');
  block.className = 'setting';
  block.id = 'setting-groeien';
  markTest(block, FLAG); // acceptance only: the red mark while 'ouders-groeien' is 'test' (release.js)
  const head = document.createElement('h3');
  const text = document.createElement('p');
  text.className = 'setting-text';
  const open = document.createElement('button');
  open.type = 'button';
  open.id = 'btn-groeien';
  open.className = 'btn secondary wide';
  block.append(head, text, open);
  ($('#setting-voorlezen') || $('#setting-speeltijd') || $('#setting-sections') || $('#btn-about').closest('.setting')).after(block);

  // ---------- the screen with the choices, behind the gate ----------
  const scr = document.createElement('section');
  scr.id = 'screen-groeien';
  scr.className = 'screen';
  const bar = document.createElement('header');
  bar.className = 'bar';
  const back = document.createElement('button');
  back.className = 'btn icon';
  back.type = 'button';
  back.dataset.go = 'settings';
  back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const title = document.createElement('h2');
  title.id = 'groeien-title';
  const spacer = document.createElement('span');
  spacer.className = 'bar-spacer';
  bar.append(back, title, spacer);
  scr.setAttribute('aria-labelledby', title.id);
  const scroll = document.createElement('div');
  scroll.className = 'settings-scroll groeien-scroll';
  const lead = document.createElement('p');
  lead.className = 'sections-lead';
  const row = document.createElement('div');
  row.className = 'setting';
  const seg = document.createElement('div');
  seg.className = 'seg';
  seg.setAttribute('role', 'group');
  seg.setAttribute('aria-labelledby', title.id);
  row.append(seg);
  // what grows: a button per skin with its grown picture, and how it grows (the chosen one, step by step)
  const pick = document.createElement('div');
  pick.className = 'setting groeien-pick';
  const pickHead = document.createElement('h3');
  pickHead.id = 'groeien-pick-title';
  const skins = document.createElement('div');
  skins.className = 'groeien-skins';
  skins.setAttribute('role', 'group');
  skins.setAttribute('aria-labelledby', pickHead.id);
  const how = document.createElement('p');
  how.className = 'setting-text groeien-how';
  const steps = document.createElement('div');
  steps.className = 'groeien-steps';
  steps.setAttribute('aria-hidden', 'true');
  pick.append(pickHead, skins, steps, how);
  scroll.append(lead, row, pick);
  scr.append(bar, scroll);
  $('#screen-settings').after(scr);

  function render() {
    head.textContent = t('grow.title');
    text.textContent = on() ? t('grow.textOn', { what: t(`grow.skin.${skin()}`) }) : t('grow.textOff');
    open.textContent = t('grow.open');
    back.setAttribute('aria-label', t('common.back'));
    title.textContent = t('grow.title');
    lead.textContent = t('grow.lead');
    seg.replaceChildren(
      ...[true, false].map((v) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'seg-btn';
        b.dataset.grow = v ? 'aan' : 'uit';
        b.textContent = v ? t('settings.on') : t('settings.off');
        b.setAttribute('aria-pressed', String(on() === v));
        return b;
      }),
    );
    pick.hidden = !on(); // off: nothing to choose
    pickHead.textContent = t('grow.pick');
    skins.replaceChildren(
      ...SKINS.map((s) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'groeien-skin';
        b.dataset.skin = s;
        b.setAttribute('aria-pressed', String(skin() === s));
        b.innerHTML = `<span class="groeien-skin-art">${grownSvg(s)}</span><span class="groeien-skin-name"></span>`;
        b.querySelector('.groeien-skin-name').textContent = t(`grow.skin.${s}`);
        return b;
      }),
    );
    steps.innerHTML = [0, 1, 2, 3, 4].map((k) => `<span class="groeien-step">${growSvg(skin(), k, 4)}</span>`).join('');
    how.textContent = t('grow.how');
  }

  seg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-grow]');
    if (!b || starting()) return;
    tap();
    store.saveGrowOn(b.dataset.grow === 'aan');
    if (on()) {
      view.ready();
      handle.redrawAll();
    }
    else hideAll();
    render();
    seg.querySelector(`[data-grow="${b.dataset.grow}"]`)?.focus({ preventScroll: true });
  });
  skins.addEventListener('click', (e) => {
    const b = e.target.closest('[data-skin]');
    if (!b || starting()) return;
    tap();
    store.saveGrowSkin(b.dataset.skin);
    handle.redrawAll(); // a plant on a game's screen now shows the new choice at the step it stands at
    render();
    skins.querySelector(`[data-skin="${b.dataset.skin}"]`)?.focus({ preventScroll: true });
  });
  open.addEventListener('click', () => {
    if (starting()) return;
    tap();
    askParent(() => {
      hideOverlay();
      show('groeien');
    });
  });
  onShow((name) => {
    if (name === 'settings' || name === 'groeien') render();
  });

  // ---------- in the games: the plant in the dots' row, the screen reader's line ----------
  const plants = new Map(); // key -> { el, anchor }
  const watched = new WeakSet(); // the rows whose redraws are watched
  let live = null;

  /** A game redraws its dots (box.textContent = '' or innerHTML): the plant goes back at the end of the row. */
  function watch(anchor) {
    if (watched.has(anchor) || typeof MutationObserver !== 'function') return;
    watched.add(anchor);
    new MutationObserver(() => {
      if (!on()) return;
      for (const p of plants.values()) if (p.anchor === anchor && p.el.dataset.shown === '1' && p.el.parentNode !== anchor) anchor.append(p.el);
    }).observe(anchor, { childList: true });
  }

  const view = {
    show(key, anchor, { skin: s, stage, total, grew }) {
      if (!anchor) return;
      let p = plants.get(key);
      if (!p) {
        const el = document.createElement('span');
        el.className = 'grow-plant';
        el.setAttribute('aria-hidden', 'true');
        el.addEventListener('animationend', () => el.classList.remove('grow-up'));
        p = { el, anchor };
        plants.set(key, p);
      }
      p.anchor = anchor;
      p.el.dataset.kind = kindOf(s) === 'plant' ? 'plant' : 'egg';
      p.el.dataset.shown = '1';
      p.el.innerHTML = growSvg(s, stage, total);
      markTest(p.el, FLAG);
      anchor.classList.add('grow-host'); // the row centres the plant (style.css); never added with the plant off
      if (p.el.parentNode !== anchor) anchor.append(p.el);
      watch(anchor);
      if (grew) {
        p.el.classList.remove('grow-up');
        void p.el.offsetWidth; // start the soft grow again (only without reduced motion: style.css)
        p.el.classList.add('grow-up');
      }
    },
    hide(key) {
      const p = plants.get(key);
      if (!p) return;
      p.el.dataset.shown = '';
      p.anchor?.classList.remove('grow-host');
      p.el.remove();
    },
    /** The live region, empty, made as soon as the plant is on (a screen reader skips words put in a region that was
     *  only just added). */
    ready() {
      if (live || !on()) return;
      live = document.createElement('p');
      live.className = 'sr-only';
      live.id = 'grow-live';
      live.setAttribute('aria-live', 'polite');
      $('#overlay').before(live);
    },
    say(words) {
      view.ready();
      if (live) live.textContent = words;
    },
    art: (s) => `<span class="grow-note-art" aria-hidden="true">${grownSvg(s)}</span>`,
  };

  /** Off: every plant out of the page and no live region (a set in progress keeps its step, nothing is erased). */
  function hideAll() {
    for (const key of plants.keys()) view.hide(key);
    live?.remove();
    live = null;
  }

  const handle = createGrowth({
    store,
    on,
    skin,
    view,
    words: {
      step: (kind, n, total) => t(`grow.live.${kind}`, { n, total }),
      end: (kind) => t(`grow.end.${kind}`),
    },
  });

  render();
  return { render, grow: handle, on };
}
