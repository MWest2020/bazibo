// Kleurplaten: tap a colour, tap a part of the picture, and it is coloured. Pictures for the
// youngest (pictures.js), mandalas for older children (mandala.js; in the full version endless new
// ones). Every page is saved as it is coloured (storage.js saveArt), so "Mijn kleurplaten" shows it
// again later. No reading is needed: the list is pictures, the palette is colours.
// The shell (web/js/main.js) owns the overlay card, the sound settings and the purchase.
import { meta } from './meta.js';
import { MANDALA_TIERS, FREE_MANDALAS } from './mandala.js';
import { pageFor, pictureKey, mandalaKey, FREE_MANDALA_KEYS, targets, pictureList, freePictureCount, BG } from './pages.js';
import { PALETTE, WHITE, pageSvg, ICONS } from './art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { newSeed, randomCard } from '../../js/random.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, withTrash, askThrowAway } from '../../js/menu.js';
import { renderPalette as renderPaletteButtons } from './colour-in.js';
import { createFoto, FOTO_FLAG, CAMERA_ART } from './foto.js';
import { isOn, markTest } from '../../js/release.js';
import { uiScale } from '../../js/groot.js';
import { tagAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const LOCK = '<path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/>';
const CHECK = '<path d="M4.5 12.5 9.5 17.5 19.5 6.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>';
const SAVE_DELAY = 400; // ms after the last tap before the page is written
const totalPages = () => pictureList().length + FREE_MANDALAS.length;

export function createKleuren(shell) {
  const { t, tap } = shell;
  let page = null; // the page on the screen (pages.js pageFor)
  let fills = {}; // region id -> palette index (white is never stored)
  let done = false;
  let undo = []; // [[[region, before, after], ...], ...]
  let colour = 0; // the chosen palette index
  let mirror = false; // mandalas: colour all copies at once
  let zoomed = false;
  let saveTimer = 0;
  let plays = 0; // a late "done" card never lands on a newer page

  const owned = () => shell.unlock.owned;
  const locked = (p) => !p.free && !owned();
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  // Whether `f` colours a part this page draws, the background aside: a page with only its background
  // (or, with 'kleuren-achtergrond' off, with only a background colour from a save) is not coloured yet
  // and not done; its colours are still kept as they are (pages.js BG).
  const coloured = (p, f) => Object.keys(f || {}).some((id) => id !== BG && p.regions.some((r) => r.id === id));
  const nameOf = (p) => (p.kind === 'picture' ? t(`kleur.pic.${p.name}`) : t('kleur.mandala'));
  // Van een foto (foto.js): a part of Kleurplaten behind its own release flag, in the full version
  const foto = createFoto(shell, { owned, offer: () => offer() });

  shell.unlock.onChange(() => onScreen('kleuren-list') && renderList());
  shell.onShow((name) => {
    if (name === 'kleuren-list') renderList();
    if (name === 'kleuren') requestAnimationFrame(fit);
  });
  shell.onLangChange(() => {
    if (onScreen('kleuren-list')) renderList();
    if (page) renderHud();
  });
  window.addEventListener('resize', () => onScreen('kleuren') && fit());
  document.addEventListener('visibilitychange', () => document.hidden && flush());

  // ---------- the list ----------

  function card(p, saved, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'kleur-card';
    b.dataset.page = p.key;
    const isLocked = locked(p);
    b.innerHTML = pageSvg(p, saved?.f || {}, { cls: 'kleur-thumb' });
    if (isLocked) {
      b.classList.add('locked');
      b.insertAdjacentHTML('beforeend', `<svg class="kleur-badge lock" viewBox="0 0 24 24" aria-hidden="true">${LOCK}</svg>`);
      b.setAttribute('aria-label', t('kleur.pageLocked', { name: nameOf(p) }));
    } else {
      const shown = saved && Object.keys(saved.f || {}).some((id) => p.regions.some((r) => r.id === id)); // a colour this page draws
      if (shown && saved.done) b.insertAdjacentHTML('beforeend', `<svg class="kleur-badge check" viewBox="0 0 24 24" aria-hidden="true">${CHECK}</svg>`);
      const state = shown && saved.done ? 'kleur.pageDone' : shown ? 'kleur.pageBusy' : 'kleur.pageNew';
      b.setAttribute('aria-label', t(state, { name: nameOf(p) }));
    }
    b.addEventListener('click', () => {
      tap();
      if (isLocked) offer();
      else onClick();
    });
    return b;
  }

  function section(title, age, cls = '', from = null) {
    const head = menuHead(title, { age }); // "my pictures" has no age
    const grid = document.createElement('div');
    grid.className = `level-grid kleur-grid ${cls}`;
    if (from !== null) tagAges(from, head, grid); // Leeftijden (ages.js): a section for older children than a parent's ages hides
    $('#kleur-list').append(head, grid);
    return grid;
  }

  function renderList() {
    const box = $('#kleur-list');
    box.textContent = '';
    const art = store.loadArt(meta.id);
    // my pictures: everything coloured so far, newest first (new mandalas can only be found here)
    const mine = Object.entries(art)
      .filter(([key, saved]) => {
        const p = pageFor(key);
        return p && Object.keys(saved?.f || {}).some((id) => p.regions.some((r) => r.id === id)); // something this page draws
      })
      .sort((a, b) => (b[1]?.t || 0) - (a[1]?.t || 0));
    if (mine.length) {
      const grid = section(t('kleur.mine'), '', 'kleur-mine keep-grid');
      for (const [key, saved] of mine) {
        const p = pageFor(key);
        const c = card(p, saved, () => openPage(key));
        // a locked page (after a refund) goes into the fold on its own: it gets no bin
        if (locked(p)) grid.appendChild(c);
        else
          grid.appendChild(
            withTrash(c, {
              label: t('kleur.throwAway', { name: nameOf(p) }),
              onTrash: () => {
                tap();
                throwAway(key);
              },
            }),
          );
      }
    }
    const pics = section(t('kleur.pictures'), t('kleur.picturesAge'), '', 3);
    for (const pic of pictureList()) {
      const key = pictureKey(pic.id);
      pics.appendChild(card(pageFor(key), art[key], () => openPage(key)));
    }
    const mand = section(t('kleur.mandalas'), t('kleur.mandalasAge'), '', 7);
    for (const key of FREE_MANDALA_KEYS) mand.appendChild(card(pageFor(key), art[key], () => openPage(key)));
    const solved = store.loadRandomSolved(meta.id);
    for (const tier of Object.keys(MANDALA_TIERS)) {
      const age = MANDALA_TIERS[tier].age;
      const c = randomCard({
        t,
        tap,
        title: t(age === 7 ? 'kleur.newShort7' : 'kleur.newShort9'),
        locked: !owned(),
        done: true,
        solved: solved[tier] || 0,
        onPlay: () => newMandala(tier),
        onLocked: offer,
      });
      c.setAttribute('aria-label', `${t(age === 7 ? 'kleur.newMandala7' : 'kleur.newMandala9')}${owned() ? '' : `, ${t('random.full')}`}`);
      c.dataset.tier = tier;
      tagAges(age, c); // from 7 or from 9
      mand.appendChild(c);
    }
    if (isOn(FOTO_FLAG)) {
      const grid = section(t('kfoto.section'), t('kfoto.sectionAge'), 'kf-grid');
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'kleur-card kf-card';
      c.innerHTML = `<svg class="kleur-thumb" viewBox="0 0 48 48" aria-hidden="true">${CAMERA_ART}</svg>`;
      if (!owned()) {
        c.classList.add('locked');
        c.insertAdjacentHTML('beforeend', `<svg class="kleur-badge lock" viewBox="0 0 24 24" aria-hidden="true">${LOCK}</svg>`);
      }
      c.setAttribute('aria-label', owned() ? t('kfoto.card') : t('kleur.pageLocked', { name: t('kfoto.card') }));
      c.addEventListener('click', () => {
        tap();
        foto.open();
      });
      markTest(c, FOTO_FLAG); // acceptance only: the red mark while 'kleuren-foto' is 'test' (release.js)
      grid.appendChild(c);
    }
    foldLocked(box);
  }

  /**
   * The bin on a page in "my pictures": a short card with the page asks first (menu.js
   * askThrowAway), then storage.js deleteArt throws its colours away. A picture or free mandala
   * stays in its own section, blank again; a new mandala is gone.
   */
  function throwAway(key) {
    const p = pageFor(key);
    const saved = store.loadArtPage(meta.id, key);
    if (!p || !saved) {
      renderList();
      return;
    }
    askThrowAway(shell, {
      art: pageSvg(p, saved.f, { cls: 'ov-kleur' }),
      onYes: () => {
        if (page?.key === key) {
          // the page still held: nothing waiting to be written may bring its colours back
          clearTimeout(saveTimer);
          saveTimer = 0;
          dirty = false;
          fills = {};
          done = false;
          undo = [];
        }
        if (store.deleteArt(meta.id, key)) sfx.plink(1);
        renderList();
      },
    });
  }

  function offer() {
    shell.offerUnlock(t('kleur.lockedLead', { free: freePictureCount() + FREE_MANDALAS.length, total: totalPages() }));
  }

  // ---------- colouring ----------

  function openPage(key) {
    const p = pageFor(key);
    if (!p) return;
    if (locked(p)) {
      offer();
      return;
    }
    flush();
    plays++;
    page = p;
    const saved = store.loadArtPage(meta.id, key);
    fills = { ...(saved?.f || {}) };
    done = !!saved?.done;
    undo = [];
    dirty = false;
    mirror = p.kind === 'mandala' && p.symmetry;
    zoomed = false;
    renderHud();
    renderPage();
    renderTools();
    shell.show('kleuren');
  }

  function newMandala(tier, seed = null) {
    if (!owned()) {
      offer();
      return;
    }
    openPage(mandalaKey(tier, seed ?? newSeed() % 1e9));
  }

  function renderHud() {
    $('#kleur-title').textContent = nameOf(page);
    $('#kleur-sub').textContent = page.kind === 'picture' ? t('kleur.pictures') : t(page.tier === 'm1' ? 'kleur.newMandala7' : 'kleur.newMandala9').replace(/^[^,]*, /, '');
  }

  function renderPage() {
    const box = $('#kleur-page');
    box.innerHTML = pageSvg(page, fills, { live: true, cls: `kleur-svg ${page.kind}` });
    box.classList.toggle('zoom', zoomed);
    box.scrollTo?.(0, 0);
  }

  function paintRegion(id, c) {
    const el = $(`#kleur-page path[data-r="${CSS.escape(id)}"]`);
    if (el) el.setAttribute('fill', Number.isInteger(c) ? PALETTE[c] : '#ffffff');
  }

  /** Colour region `id` (and its copies when mirroring) with the chosen colour. */
  function paint(id) {
    if (!page) return false;
    const ids = targets(page, id, mirror);
    const next = colour === WHITE ? undefined : colour;
    const changes = ids.map((r) => [r, fills[r], next]).filter(([, before, after]) => before !== after);
    if (!changes.length) return false;
    undo.push(changes); // first, so the undo button is lit when apply() redraws the tools
    apply(changes, 2);
    sfx.plink((colour % 9) + 1);
    return true;
  }

  /** Apply changes: k = 2 sets the "after" colour, k = 1 the "before" one (undo). */
  function apply(changes, k) {
    for (const ch of changes) {
      const c = ch[k];
      if (c === undefined) delete fills[ch[0]];
      else fills[ch[0]] = c;
      paintRegion(ch[0], c);
    }
    if (!hasColour()) done = false; // a page made blank again is not done any more
    renderTools();
    scheduleSave();
  }

  function undoLast() {
    const last = undo.pop();
    if (!last) return;
    apply(last, 1);
  }

  function restart() {
    shell.showOverlay({
      title: t('kleur.restartTitle'),
      text: t('kleur.restartText'),
      buttons: [
        [
          t('kleur.restartYes'),
          'big primary',
          () => {
            shell.hideOverlay();
            const drawn = new Set(page.regions.map((r) => r.id)); // a colour this page does not draw stays kept
            const changes = Object.entries(fills).filter(([r]) => drawn.has(r)).map(([r, c]) => [r, c, undefined]);
            done = false;
            if (changes.length) {
              undo.push(changes); // undo brings the colours back
              apply(changes, 2);
            }
          },
        ],
        [t('common.cancel'), 'big secondary', shell.hideOverlay],
      ],
    });
  }

  function scheduleSave() {
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, SAVE_DELAY);
  }

  /**
   * Write the page now (after a pause in tapping, when leaving, when the app goes to the
   * background). Only if something changed; a page without colour is never stored (saveArt).
   */
  let dirty = false;
  function flush() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    if (!page || !dirty) return;
    dirty = false;
    store.saveArt(meta.id, page.key, { f: fills, done });
  }

  const hasColour = () => !!page && coloured(page, fills);

  function finish() {
    if (!hasColour()) return; // a blank page is not "done" (the button is off then too)
    done = true;
    dirty = true;
    flush();
    if (page.random && !store.artCounted(meta.id, page.key)) {
      // a new mandala counts once, however often it is finished again
      store.recordRandomSolved(meta.id, page.tier);
      store.saveArt(meta.id, page.key, { f: fills, done, counted: true });
    }
    sfx.chime();
    const stage = $('#kleur-page');
    stage.classList.remove('sparkle');
    void stage.offsetWidth;
    stage.classList.add('sparkle');
    const token = plays;
    const finished = page;
    setTimeout(() => {
      if (token !== plays || !onScreen('kleuren')) return;
      stage.classList.remove('sparkle');
      doneCard(finished);
    }, 1100);
  }

  function doneCard(p) {
    const buttons = [];
    if (p.kind === 'picture') {
      const next = pictureList().slice(p.index + 1).map((x) => pageFor(pictureKey(x.id))).find((x) => !locked(x));
      if (next) buttons.push([t('kleur.next'), 'big primary', () => openPage(next.key)]);
    } else if (owned()) {
      buttons.push([t('kleur.newOne'), 'big primary', () => newMandala(p.tier)]);
    }
    buttons.push([t('kleur.list'), buttons.length ? 'big secondary' : 'big primary', leave]);
    shell.showOverlay({ art: pageSvg(p, fills, { cls: 'ov-kleur' }), title: t('kleur.doneTitle'), text: t('kleur.doneText'), buttons });
  }

  function leave() {
    flush();
    shell.show('kleuren-list');
  }

  // ---------- palette and tools ----------

  function renderPalette() {
    renderPaletteButtons($('#kleur-palette'), t, (i) => {
      sfx.unlock();
      colour = i;
      renderTools();
    });
  }

  function renderTools() {
    for (const b of document.querySelectorAll('#kleur-palette .swatch')) b.setAttribute('aria-pressed', String(Number(b.dataset.c) === colour));
    $('#kleur-undo').disabled = !undo.length;
    $('#kleur-done').disabled = !page || !hasColour();
    const isMandala = page?.kind === 'mandala';
    $('#kleur-mirror').hidden = !isMandala;
    $('#kleur-mirror').setAttribute('aria-pressed', String(mirror));
    $('#kleur-zoom').setAttribute('aria-pressed', String(zoomed));
  }

  /** The page as large as fits: square, beside or above the palette. */
  function fit() {
    const stage = $('#kleur-stage');
    const side = window.innerWidth > window.innerHeight * 1.2;
    stage.classList.toggle('side', side);
    const panel = $('#kleur-stage .kleur-side');
    const w = stage.clientWidth - 24 - (side ? panel.offsetWidth + 16 : 0);
    const h = stage.clientHeight - 16 - (side ? 0 : panel.offsetHeight + 12);
    const k = uiScale(); // larger on a classroom display (js/groot.js)
    const size = Math.max(160 * k, Math.floor(Math.min(w, h, 720 * k)));
    const el = $('#kleur-page');
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
  }

  $('#kleur-page').addEventListener('click', (e) => {
    const path = e.target.closest?.('path[data-r]');
    if (!path) return;
    sfx.unlock();
    paint(path.dataset.r);
  });
  $('#kleur-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#kleur-undo').addEventListener('click', () => {
    tap();
    undoLast();
  });
  $('#kleur-restart').addEventListener('click', () => {
    tap();
    restart();
  });
  $('#kleur-mirror').addEventListener('click', () => {
    tap();
    mirror = !mirror;
    renderTools();
  });
  $('#kleur-zoom').addEventListener('click', () => {
    tap();
    zoomed = !zoomed;
    const box = $('#kleur-page');
    box.classList.toggle('zoom', zoomed);
    if (zoomed) {
      // open on the middle of the page
      box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2;
      box.scrollTop = (box.scrollHeight - box.clientHeight) / 2;
    }
    renderTools();
  });
  $('#kleur-done').addEventListener('click', () => {
    tap();
    finish();
  });
  for (const [id, icon] of [['#kleur-undo', ICONS.undo], ['#kleur-restart', ICONS.restart], ['#kleur-mirror', ICONS.mirror], ['#kleur-zoom', ICONS.zoom], ['#kleur-done', ICONS.done]]) {
    $(id).insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>`);
  }
  renderPalette();
  onLangPalette();
  function onLangPalette() {
    shell.onLangChange(() => {
      for (const b of document.querySelectorAll('#kleur-palette .swatch')) b.setAttribute('aria-label', t(`kleur.colour.${b.dataset.c}`));
    });
  }

  return {
    open() {
      shell.show('kleuren-list');
    },
    leave,
    fotoBack: () => foto.back(),
    async init() {
      return true; // everything is drawn in code: nothing to load
    },
    testHook() {
      return {
        open: (key) => openPage(key),
        newMandala: (tier, seed) => newMandala(tier, seed),
        paint: (id) => paint(id),
        pick: (c) => {
          colour = c;
          renderTools();
        },
        mirror: (on) => {
          mirror = !!on;
          renderTools();
        },
        undo: () => undoLast(),
        finish: () => finish(),
        flush: () => flush(),
        state: () => ({ key: page?.key || null, kind: page?.kind || null, fills: { ...fills }, done, undo: undo.length, colour, mirror, zoomed, regions: page ? page.regions.map((r) => r.id) : [] }),
        art: () => store.loadArt(meta.id),
        foto: foto.testHook(),
      };
    },
  };
}
