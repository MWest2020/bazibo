// Groeiend plantje of diertje (groeibeloning.js; release flag 'ouders-groeien'). Only main.js calls this, and only with
// the flag on: the block in Settings › Voor ouders, its screen behind the parental gate, the big plant on a set's end card
// and the screen reader's line are built here; nothing of it is in index.html.
//
// Settings › Voor ouders › Plantje of diertje asks a grown-up first (the gate), then opens a screen with Aan (the
// default) and Uit, and the choice of what grows (three plants, a chick and a dragon from an egg). Off: no plant, no
// animation, no sound, no empty space, no live region; nothing stored is erased.
//
// Nothing shows while a child plays. When a set is finished, its end card shows the plant big and centred above the stars
// (#ov-grow, made here before #ov-art; about 170 px, smaller on short screens, beside the card's words on a short
// landscape screen), growing softly from the step it stood at to the new one (style.css: a slow cross-fade and grow, an
// egg rocks once; with reduced motion the new step simply shows). It makes no sound and takes no tap. The drawing is
// aria-hidden; a polite live region in the card says "Je plantje groeit, stap 3 van 5" just after the card opened.

import { FLAG, SETS, SKINS, createGrowth, kindOf, readOn, readSkin } from './groeibeloning.js';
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
    steps.innerHTML = Array.from({ length: SETS }, (_, k) => `<span class="groeien-step">${growSvg(skin(), k + 1, 6)}</span>`).join('');
    how.textContent = t('grow.how', { n: SETS });
  }

  seg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-grow]');
    if (!b || starting()) return;
    tap();
    store.saveGrowOn(b.dataset.grow === 'aan');
    render();
    seg.querySelector(`[data-grow="${b.dataset.grow}"]`)?.focus({ preventScroll: true });
  });
  skins.addEventListener('click', (e) => {
    const b = e.target.closest('[data-skin]');
    if (!b || starting()) return;
    tap();
    store.saveGrowSkin(b.dataset.skin);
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

  // ---------- the end card: the big plant above the stars, the screen reader's line ----------
  // the place for it in the card (showOverlay fills it with a card's `grow`, empties and hides it for every other card)
  const slot = document.createElement('div');
  slot.id = 'ov-grow';
  slot.className = 'ov-grow';
  slot.hidden = true;
  $('#ov-art').before(slot);

  const view = {
    /** The picture growing from step `from` to `to`, and the empty live region (filled by say once the card is up). */
    card(s, from, to) {
      const kind = kindOf(s) === 'plant' ? 'plant' : 'egg';
      return `<div class="grow-pic" data-kind="${kind}" aria-hidden="true"><span class="grow-from">${growSvg(s, from)}</span>`
        + `<span class="grow-to">${growSvg(s, to)}</span></div><p class="sr-only" id="grow-live" aria-live="polite"></p>`;
    },
    /** The line for a screen reader, put in the card's live region once the card is on the page (a region filled in the
     *  same moment it appears is often not read), two frames later. */
    say(words) {
      const put = () => {
        const live = document.querySelector('#ov-grow #grow-live');
        if (live && !live.textContent) live.textContent = words;
      };
      requestAnimationFrame(() => requestAnimationFrame(put));
    },
  };

  const handle = createGrowth({
    store,
    on,
    skin,
    view,
    words: {
      step: (kind, n, total) => t(`grow.live.${kind}`, { n, total }),
      card: (kind) => t(kind === 'plant' ? 'grow.card.plant' : 'grow.card.egg'),
      end: (kind) => t(`grow.end.${kind}`),
    },
  });

  render();
  return { render, grow: handle, on };
}
