// Mijn tuintje (My Garden; Mark, 4 Dec 2026: "een tuintje die je kan versieren met bloemen,
// struiken, bomen, vogeltjes en diertjes, etc. En dat er ook een optie is om je bloemen zelf in te
// kleuren"): the child decorates a garden. A tap on a thing in the catalog puts it in the garden
// (at a free place), or it is dragged to where the child wants it. A thing in the garden is picked
// with a tap (then dragged, moved with the arrow keys, or taken away with the bin), or dragged back
// into the catalog to take it away. "Kleur je bloem" colours a flower of your own with Kleurplaten's
// palette. Birds hop now and then, the butterfly flutters, flowers sway: calm, slow, and still with
// reduced motion. Nothing to win, nothing wrong, no timers, nothing spoken. Kept on the device.
//
// The rules are pure in garden.js, the drawings in art.js and garden-art.js. Saved (games.tuintje):
// `plants` (the garden, { p0: 'id:x:y', ... }), `ownKinds` (which kind each own flower is),
// `howSeen`, `night` (the night garden is on); the own flowers' colours as colouring pages (`art`,
// through saveArt like Kleurplaten).
//
// Release flags (web/js/release.js; Mark's playtest of 5 Dec 2026): 'tuintje-nacht' the night
// garden, 'tuintje-merel' a female blackbird half of the time, 'tuintje-zwemmen' the duck swimming
// on the pond. While a flag is off, that part is as before.
import { meta } from './meta.js';
import { TABS, ITEMS, OWN_KINDS, OWN_IDS, MAX_OWN, MAX_PLANTS, removeAll, itemById, tabItems, tabOf, plant, move, remove, freeSpot, drawOrder, depthScale, encode, decode, unknownPlants, unknownOwnKinds, cleanOwnKinds, nextOwnId, clampSpot, isOwnId, FREE_ITEMS, lookOf, pondOf, swims } from './garden.js';
import { sceneSvg, skySvg, firefliesSvg, MOON_ICON, itemSvg, itemBox, howSvg, OWN_PAGES, ownRegions } from './art.js';
import { isOn } from '../../js/release.js';
import { getLang } from '../../js/i18n.js';
import { renderPalette, markPalette, paintPart, undoPart, cleanFills, pageSvg, PALETTE, WHITE } from '../kleuren/colour-in.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { withTrash, askThrowAway } from '../../js/menu.js';

const $ = (sel) => document.querySelector(sel);
const LOCK = '<path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/>';
const PENCIL = '<path d="M4 20l1-4.5L15.5 5a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19z" fill="#ffd23f" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M13.5 7l3.5 3.5" stroke="currentColor" stroke-width="2"/>';
const BIN = '<path d="M6 7h12l-1 13a1.5 1.5 0 0 1-1.5 1.4h-7A1.5 1.5 0 0 1 7 20z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M4 7h16M9.5 7V4.5h5V7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
const SWEEP = '<path d="M14 3l-4 9M6 12h8l2 9H4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 16v4M10 16v4M13 16v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';
const UNDO = '<path d="M9 7 4.5 11.5 9 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>';
const DONE = '<path d="M4.5 12.5 9.5 17.5 19.5 6.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>';
const SAVE_DELAY = 400;
const DRAG_START = 10; // px before a press on the catalog becomes a drag
const MOVE_START = 6; // px before a press on a thing in the garden moves it
const KEY_STEP = 3; // percent a thing moves with an arrow key
const MIN_TARGET = 44; // px: every thing in the garden is at least this big to tap

export function createTuintje(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const locked = (id) => meta.isLocked(id, owned());
  const onScreen = (name) => $(`#screen-${name}`)?.classList.contains('active');

  let kinds = {}; // own flower id -> kind
  let own = {}; // own flower id -> fills
  let garden = [];
  let night = false; // the night garden (only while its release flag is on)
  let tab = TABS[0].id;
  let selected = -1; // index in the garden of the picked thing
  // colouring
  let colourId = null;
  let colourKind = null;
  let colourNew = false;
  let colour = 0;
  let undo = [];
  let saveTimer = 0;
  let dirty = false;
  // a press: on the catalog (to plant by dragging) or on a thing in the garden (to move it)
  let press = null;

  function load() {
    const rawKinds = store.loadGameOption(meta.id, 'ownKinds', {});
    kinds = cleanOwnKinds(rawKinds);
    keptKinds = unknownOwnKinds(rawKinds);
    const art = store.loadArt(meta.id);
    own = {};
    for (const id of Object.keys(kinds)) own[id] = cleanFills(art[id]?.f, ownRegions(kinds[id]));
    const rawPlants = store.loadGameOption(meta.id, 'plants', {});
    garden = decode(rawPlants, (id) => !!kinds[id]);
    keptPlants = unknownPlants(rawPlants, (id) => !!kinds[id], (id) => id in keptKinds);
    night = store.loadGameOption(meta.id, 'night', false) === true;
  }
  const isNight = () => night && isOn('tuintje-nacht');
  // what a newer version saved that this one does not know: written back as it was (a rollback
  // must never take a child's things out of the garden)
  let keptPlants = [];
  let keptKinds = {};
  const saveKinds = () => store.saveGameOption(meta.id, 'ownKinds', { ...keptKinds, ...kinds });
  load();

  const nameOf = (id) => (isOwnId(id) ? t('tuintje.ownFlower', { n: OWN_IDS.indexOf(id) + 1 }) : t(`tuintje.item.${id}`));
  const theOf = (id) => (isOwnId(id) ? t('tuintje.ownThe', { n: OWN_IDS.indexOf(id) + 1 }) : t(`tuintje.the.${id}`));
  // Czech, Swedish and Turkish capitalise with their own locale (Turkish i -> İ); the others as before
  const CAP_LOCALE = { cs: 'cs-CZ', sv: 'sv-SE', tr: 'tr-TR', uk: 'uk-UA' };
  const cap = (s) => {
    const locale = CAP_LOCALE[getLang()];
    return locale ? s.charAt(0).toLocaleUpperCase(locale) + s.slice(1) : s.charAt(0).toUpperCase() + s.slice(1);
  };
  const ownArt = (id) => (isOwnId(id) ? { kind: kinds[id], fills: own[id] } : null);
  /** What this device may show: a thing locked after a refund is kept but not drawn. */
  const visible = () => garden.map((p, i) => [p, i]).filter(([p]) => !locked(p.id));

  function saveGarden() {
    store.saveGameOption(meta.id, 'plants', encode(garden, keptPlants));
  }

  shell.unlock.onChange(() => {
    if (!onScreen('tuintje')) return;
    endPress(false);
    renderAll();
  });
  shell.onShow((name) => {
    if (name === 'tuintje') requestAnimationFrame(() => {
      layout();
      renderGarden();
    });
  });
  shell.onLangChange(() => {
    if (onScreen('tuintje')) {
      endPress(false);
      renderAll();
    }
    if (onScreen('tuintje-kleur')) renderColour();
  });
  window.addEventListener('resize', () => {
    if (!onScreen('tuintje')) return;
    endPress(false);
    layout();
    renderGarden();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flushOwn();
      endPress(false);
    }
  });

  // the garden can change size under the things (a line of text wrapping, a turned phone): place them again.
  // `placed` is the size they were last placed at. The observer only sees a change from one frame to the
  // next, and the live line under the garden is set right after renderGarden (it can wrap to two lines
  // and shrink the garden within the same frame), so renderGarden also looks once more in the next frame.
  let placed = '';
  const gardenSize = () => {
    const r = $('#tj-garden').getBoundingClientRect();
    return `${Math.round(r.width)}x${Math.round(r.height)}`;
  };
  function placeAgainIfResized() {
    const size = gardenSize();
    if (size === placed || !onScreen('tuintje') || press) return;
    placed = size;
    for (const b of document.querySelectorAll('#tj-plants .tj-plant')) if (garden[Number(b.dataset.i)]) placeEl(b, garden[Number(b.dataset.i)]);
  }
  new ResizeObserver(placeAgainIfResized).observe($('#tj-garden'));

  let drawnNight = null;
  // Kerstsfeer (release flag 'kerst', js/kerst-layer.js sets `html.kerst` while it is on): a little still snow on the lawn
  const snowy = () => document.documentElement.classList.contains('kerst');
  /** The sky and the lawn by day or by night (with a moon, stars and fireflies), with Kerstsfeer's snow. */
  function renderScene() {
    const n = isNight();
    const drawn = `${n}|${snowy()}`;
    $('#tj-garden').classList.toggle('night', n);
    const b = $('#tj-night');
    b.hidden = !isOn('tuintje-nacht');
    b.setAttribute('aria-pressed', String(n));
    b.setAttribute('aria-label', t('tuintje.night'));
    if (drawnNight === drawn) return;
    drawnNight = drawn;
    $('#tj-scene').innerHTML = sceneSvg(n, snowy());
    $('#tj-sky').innerHTML = skySvg(n);
    $('#tj-fireflies').innerHTML = n ? firefliesSvg() : '';
  }
  renderScene();
  // Kerstsfeer coming or going while the garden is open (its layer loads after the start; a parent's switch; a new day)
  document.addEventListener('kerstchange', renderScene);

  function setNight(on) {
    if (!isOn('tuintje-nacht')) return;
    night = !!on;
    store.saveGameOption(meta.id, 'night', night);
    renderScene();
    renderGarden();
    say(t(night ? 'tuintje.nightOn' : 'tuintje.dayOn'));
  }

  function open() {
    load();
    selected = -1;
    $('#tj-say').textContent = '';
    shell.show('tuintje');
    layout();
    renderAll();
    if (!store.loadGameOption(meta.id, 'howSeen', {})?.seen) {
      shell.showOverlay({
        art: howSvg(),
        title: t('tuintje.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t('tuintje.howText'),
        buttons: [
          [
            t('tuintje.howOk'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...(store.loadGameOption(meta.id, 'howSeen', {}) || {}), seen: true }); // other flags kept
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function renderAll() {
    $('#tu-title').textContent = t('tuintje.title');
    renderScene();
    $('#tj-remove').setAttribute('aria-label', t('tuintje.remove'));
    $('#tj-clear').setAttribute('aria-label', t('tuintje.clear'));
    renderTabs();
    renderItems();
    renderGarden();
  }

  // ---------- the garden ----------

  /** The size of a garden unit in px (things are drawn in units; see garden.js). */
  function unit() {
    const r = $('#tj-garden').getBoundingClientRect();
    return Math.max(0.6, Math.min(r.width, r.height * 1.3) / 220);
  }

  function placeEl(el, p) {
    const u = unit();
    const box = itemBox(p.id);
    const it = itemById(p.id);
    const grow = Math.max(1, 22 / Math.max(it.w, it.h, 1)); // only the tiniest creatures a little bigger
    const s = depthScale(p.y) * grow;
    const w = box.w * u * s;
    const h = box.h * u * s;
    const r = $('#tj-garden').getBoundingClientRect();
    const X = (p.x / 100) * r.width;
    const Y = (p.y / 100) * r.height;
    // the button is at least MIN_TARGET, the drawing inside it standing on (X, Y)
    const bw = Math.max(w, MIN_TARGET);
    const bh = Math.max(h, MIN_TARGET);
    // never cut off by the garden's edge: the box is kept inside it (only the very top may go behind the sky's edge)
    const left = Math.min(Math.max(X - box.left * w - (bw - w) / 2, 2), Math.max(2, r.width - bw - 2));
    const top = Math.min(Y - (1 - box.below) * h - (bh - h), r.height - bh - 2);
    el.style.width = `${bw}px`;
    el.style.height = `${bh}px`;
    el.style.left = `${left}px`;
    el.style.top = `${Math.max(top, -bh * 0.25)}px`;
    const art = el.querySelector('.tj-art');
    art.style.width = `${w}px`;
    art.style.height = `${h}px`;
  }

  function renderGarden() {
    if (selected >= 0 && (!garden[selected] || locked(garden[selected].id))) selected = -1;
    const box = $('#tj-plants');
    box.textContent = '';
    const shown = visible();
    const list = shown.map(([p]) => p);
    const r = $('#tj-garden').getBoundingClientRect();
    const aspect = r.width && r.height ? r.width / r.height : 1;
    placed = gardenSize(); // the size placeEl below uses
    requestAnimationFrame(placeAgainIfResized);
    const order = drawOrder(list, aspect);
    order.forEach((k, z) => {
      const [p, i] = shown[k];
      const it = itemById(p.id);
      const b = document.createElement('button');
      b.type = 'button';
      // a big thing (a tree) takes taps on its drawing only, so the things beside and behind it stay reachable;
      // a thing on the pond sits in front of it, and a duck there swims (never with reduced motion)
      const onPond = pondOf(list, k, aspect) >= 0;
      const swim = isOn('tuintje-zwemmen') && swims(list, k, aspect);
      b.className = `tj-plant kind-${it.kind}${it.flies ? ' flies' : ''}${it.kind === 'tree' ? ' big' : ''}${onPond ? ' on-pond' : ''}${swim ? ' swims' : ''}`;
      b.dataset.i = String(i);
      b.dataset.item = p.id;
      b.style.zIndex = String(z + 1);
      b.style.setProperty('--tj-delay', `${((i * 1.7) % 5).toFixed(1)}s`);
      b.setAttribute('aria-pressed', String(i === selected));
      b.setAttribute('aria-label', t('tuintje.plantAria', { item: nameOf(p.id) }));
      b.innerHTML = `<span class="tj-art">${itemSvg(p.id, ownArt(p.id))}</span>`;
      const act = () => {
        tap();
        select(selected === i ? -1 : i);
      };
      onTap(b, act);
      b.addEventListener('keydown', (e) => plantKey(e, i));
      b.addEventListener('pointerdown', (e) => startPress(e, { kind: 'move', i, el: b, act }));
      box.appendChild(b);
      placeEl(b, p);
    });
    const n = shown.length;
    const nt = isNight() ? 'Night' : '';
    $('#tj-garden').setAttribute('aria-label', n ? t(`tuintje.garden${nt}`, { n }) : t(`tuintje.gardenEmpty${nt}`));
    $('#tj-remove').disabled = selected < 0;
    $('#tj-clear').disabled = !n;
  }

  function select(i, focus = false, silent = false) {
    selected = i;
    for (const b of document.querySelectorAll('#tj-plants .tj-plant')) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === selected));
    if (document.activeElement === $('#tj-remove') && selected < 0) $(`#tj-plants .tj-plant`)?.focus();
    $('#tj-remove').disabled = selected < 0;
    if (selected >= 0) {
      if (!silent) say(t('tuintje.selected', { item: cap(theOf(garden[selected].id)) }));
      if (focus) $(`#tj-plants .tj-plant[data-i="${selected}"]`)?.focus();
    } else {
      $('#tj-say').textContent = '';
    }
  }

  function say(text) {
    const el = $('#tj-say');
    el.textContent = el.textContent === text ? `${text} ` : text;
  }

  /** Put a thing in the garden at (x, y), or at a free place. */
  function plantAt(id, x = null, y = null) {
    if (!itemById(id) || locked(id)) return false;
    id = isOn('tuintje-merel') ? lookOf(id) : id; // a blackbird is a female half of the time, kept as its id
    if (garden.length + keptPlants.length >= MAX_PLANTS && visible().length < garden.length) garden = garden.filter((p) => !locked(p.id)); // room from what this device may not show
    const spot = x === null ? freeSpot(garden, id) : [x, y];
    // things a newer version planted take their place too (kept, not shown): never pushed out
    const next = garden.length + keptPlants.length < MAX_PLANTS ? plant(garden, id, spot[0], spot[1]) : null;
    if (!next) {
      say(t('tuintje.full'));
      sfx.boop?.();
      return false;
    }
    garden = next;
    saveGarden();
    sfx.plink(5);
    selected = -1;
    renderGarden();
    say(t('tuintje.planted', { item: cap(theOf(id)) }));
    return true;
  }

  function moveTo(i, x, y, silent = false) {
    if (!garden[i]) return;
    garden = move(garden, i, x, y);
    saveGarden();
    renderGarden();
    if (!silent) say(t('tuintje.moved', { item: cap(theOf(garden[i].id)) }));
  }

  function takeAway(i) {
    if (!garden[i]) return;
    const id = garden[i].id;
    const hadFocus = document.activeElement?.closest?.('#tj-plants, #tj-remove');
    garden = remove(garden, i);
    selected = -1;
    saveGarden();
    sfx.plink(2);
    renderGarden();
    say(t('tuintje.removed', { item: cap(theOf(id)) }));
    if (hadFocus) ($('#tj-plants .tj-plant') || $('#tj-tabs .ak-tab[aria-pressed="true"]'))?.focus();
  }

  function plantKey(e, i) {
    const p = garden[i];
    if (!p) return;
    const d = { ArrowLeft: [-KEY_STEP, 0], ArrowRight: [KEY_STEP, 0], ArrowUp: [0, -KEY_STEP], ArrowDown: [0, KEY_STEP] }[e.key];
    if (d) {
      e.preventDefault();
      selected = i;
      moveTo(i, p.x + d[0], p.y + d[1]);
      select(i, true, true);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      takeAway(i);
    }
  }

  function clearAll() {
    shell.showOverlay({
      title: t('tuintje.clearTitle'),
      text: t('tuintje.clearText'),
      buttons: [
        [
          t('tuintje.clearYes'),
          'big secondary',
          () => {
            shell.hideOverlay();
            garden = garden.filter((p) => locked(p.id)); // what this device may not show stays kept
            selected = -1;
            saveGarden();
            renderGarden();
            say(t('tuintje.cleared'));
            $('#tj-tabs .ak-tab[aria-pressed="true"]')?.focus();
          },
        ],
        [t('common.cancel'), 'big primary', shell.hideOverlay],
      ],
    });
  }

  // ---------- the catalog ----------

  function renderTabs() {
    const box = $('#tj-tabs');
    box.textContent = '';
    box.setAttribute('aria-label', t('tuintje.tabs'));
    for (const tb of TABS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `ak-tab tab-${tb.id}`;
      b.dataset.tab = tb.id;
      b.setAttribute('aria-pressed', String(tb.id === tab));
      b.setAttribute('aria-label', t(`tuintje.tab.${tb.id}`));
      b.innerHTML = tb.own ? `<svg viewBox="0 0 24 24" aria-hidden="true">${PENCIL}</svg>` : itemSvg(tabItems(tb.id)[0]);
      b.addEventListener('click', () => {
        tap();
        selectTab(tb.id);
      });
      box.appendChild(b);
    }
  }

  function selectTab(id) {
    tab = TABS.some((x) => x.id === id) ? id : tab;
    for (const b of document.querySelectorAll('#tj-tabs .ak-tab')) b.setAttribute('aria-pressed', String(b.dataset.tab === tab));
    renderItems();
    $('#tj-items').scrollTo?.(0, 0);
  }

  function itemButton(id, label = null, art = null) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ak-item tj-item';
    b.dataset.item = id;
    const isLocked = locked(id);
    b.innerHTML = `<span class="ak-item-art" aria-hidden="true">${art || itemSvg(id, ownArt(id))}</span><span class="ak-item-name"></span>${isLocked ? `<svg class="ak-lock" viewBox="0 0 24 24" aria-hidden="true">${LOCK}</svg>` : ''}`;
    b.querySelector('.ak-item-name').textContent = label || nameOf(id);
    if (isLocked) {
      b.classList.add('locked');
      b.setAttribute('aria-label', t('tuintje.itemLocked', { item: nameOf(id) }));
    }
    const act = () => {
      tap();
      if (isLocked) offer();
      else plantAt(id);
    };
    onTap(b, act);
    b.addEventListener('pointerdown', (e) => startPress(e, { kind: isLocked ? 'tap' : 'plant', id, el: b, act }));
    return b;
  }

  function renderItems() {
    const box = $('#tj-items');
    box.textContent = '';
    box.dataset.tab = tab;
    box.setAttribute('aria-label', t(`tuintje.tab.${tab}`));
    $('#tj-tabname').textContent = t(`tuintje.tab.${tab}`);
    if (tab !== 'own') {
      for (const id of tabItems(tab)) box.appendChild(itemButton(id));
      return;
    }
    // your own flowers: a new one of each kind, then the ones you made (each to plant, and to colour again)
    for (const kind of OWN_KINDS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ak-item tj-item tj-new';
      b.dataset.newKind = kind;
      b.innerHTML = `<span class="ak-item-art" aria-hidden="true"><svg viewBox="30 4 140 190">${pageSvg(OWN_PAGES[kind], {}, {}).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></span><span class="ak-item-name"></span>`;
      b.querySelector('.ak-item-name').textContent = t(`tuintje.newFlower.${kind}`);
      b.setAttribute('aria-label', t(`tuintje.newFlowerAria.${kind}`));
      const act = () => {
        tap();
        newFlower(kind);
      };
      onTap(b, act);
      b.addEventListener('pointerdown', (e) => startPress(e, { kind: 'tap', el: b, act }));
      box.appendChild(b);
    }
    for (const id of OWN_IDS.filter((x) => kinds[x])) {
      const wrap = document.createElement('div');
      wrap.className = 'ak-own';
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'btn secondary ak-colour-btn';
      c.dataset.colour = id;
      c.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${PENCIL}</svg><span></span>`;
      c.querySelector('span').textContent = t('tuintje.colourBtn');
      c.setAttribute('aria-label', t('tuintje.colourIt', { n: OWN_IDS.indexOf(id) + 1 }));
      c.addEventListener('click', () => {
        tap();
        openColour(id, kinds[id], false);
      });
      const n = OWN_IDS.indexOf(id) + 1;
      wrap.append(withTrash(itemButton(id), { label: t('tuintje.throwAway', { n }), onTrash: () => throwAwayOwn(id) }), c);
      box.appendChild(wrap);
    }
  }

  /** The bin on an own flower: asks first (menu.js), then the flower is gone, from the garden too. */
  function throwAwayOwn(id) {
    tap();
    askThrowAway(shell, {
      art: itemSvg(id, ownArt(id)),
      onYes: () => {
        const { [id]: _gone, ...rest } = kinds;
        kinds = rest;
        delete own[id];
        saveKinds();
        store.deleteArt(meta.id, id);
        garden = removeAll(garden, id);
        selected = -1;
        saveGarden();
        sfx.plink(1);
        renderItems();
        renderGarden();
      },
    });
  }

  function offer() {
    shell.offerUnlock(t('tuintje.lockedLead', { free: FREE_ITEMS.length, total: ITEMS.length }));
  }

  // ---------- dragging: from the catalog into the garden, or a thing within the garden ----------

  /**
   * A tap is done on the finger's pointerup (Chrome sends no click for the first touch after a drag,
   * as in Winkeltje), and the click that may follow is eaten; a click with no press before it (the
   * keyboard) still does it.
   */
  function onTap(b, act) {
    b.addEventListener('click', act);
  }

  /** Eat the click that may follow a finger's tap or drop, wherever it lands (the screen may have changed under it). */
  function eatNextClick(x, y) {
    const block = (e) => {
      if (!e.isTrusted || !e.detail || Math.hypot(e.clientX - x, e.clientY - y) > 30) return; // a real tap elsewhere, or the keyboard
      e.stopPropagation();
      e.preventDefault();
      stop();
    };
    const stop = () => {
      document.removeEventListener('click', block, true);
      clearTimeout(timer);
    };
    const timer = setTimeout(stop, 350);
    document.addEventListener('click', block, true);
  }

  function startPress(e, what) {
    if (e.button > 0 || press) return;
    press = { ...what, pointerId: e.pointerId, x0: e.clientX, y0: e.clientY, active: false, ghost: null };
    if (what.kind === 'move' && garden[what.i]) {
      // where the finger holds the thing (a tree by its crown): it moves with the finger, never jumps to it
      const [fx, fy] = gardenPoint(e.clientX, e.clientY);
      press.grab = [garden[what.i].x - fx, garden[what.i].y - fy];
    }
    document.addEventListener('pointermove', onMove, { passive: false });
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
  }
  function onUp(e) {
    if (press && e.pointerId === press.pointerId) endPress(true, e);
  }
  function onCancel(e) {
    if (press && e.pointerId === press.pointerId) endPress(false);
  }

  const inside = (sel, x, y) => {
    const r = $(sel).getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  function gardenPoint(x, y) {
    const r = $('#tj-garden').getBoundingClientRect();
    return [((x - r.left) / r.width) * 100, ((y - r.top) / r.height) * 100];
  }

  function onMove(e) {
    if (!press || e.pointerId !== press.pointerId) return;
    const dx = e.clientX - press.x0;
    const dy = e.clientY - press.y0;
    if (!press.active) {
      if (Math.hypot(dx, dy) < (press.kind === 'move' ? MOVE_START : DRAG_START)) return;
      if (press.kind === 'tap') {
        endPress(false); // a finger that moves on a button that cannot be dragged: no tap (the catalog scrolls)
        return;
      }
      if (press.kind === 'plant') {
        // towards the garden starts a drag; along the catalog is the catalog scrolling
        const side = $('#tj-room').classList.contains('side');
        if (side ? Math.abs(dx) <= Math.abs(dy) : Math.abs(dy) <= Math.abs(dx)) {
          endPress(false);
          return;
        }
        const g = document.createElement('div');
        g.className = 'ak-ghost';
        g.setAttribute('aria-hidden', 'true');
        g.innerHTML = itemSvg(press.id, ownArt(press.id));
        document.body.appendChild(g);
        press.ghost = g;
      } else {
        press.el.classList.add('moving');
        if (selected !== press.i) select(-1); // the bin is never aimed at another thing than the one in hand
      }
      press.active = true;
      try {
        press.el.setPointerCapture(e.pointerId);
      } catch {
        // the pointer may already be gone
      }
    }
    e.preventDefault();
    if (press.kind === 'plant') {
      press.ghost.style.transform = `translate(${e.clientX - 36}px, ${e.clientY - 60}px)`;
      $('#tj-garden').classList.toggle('drop-over', inside('#tj-garden', e.clientX, e.clientY));
    } else {
      const p = garden[press.i];
      if (!p) return;
      const [fx, fy] = gardenPoint(e.clientX, e.clientY);
      const [x, y] = clampSpot(p.id, fx + press.grab[0], fy + press.grab[1]);
      placeEl(press.el, { ...p, x, y });
      $('#tj-catalog').classList.toggle('drop-away', inside('#tj-catalog', e.clientX, e.clientY));
    }
  }

  function endPress(drop, e = null) {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onCancel);
    if (!press) return;
    const p = press;
    press = null;
    $('#tj-garden').classList.remove('drop-over');
    $('#tj-catalog').classList.remove('drop-away');
    if (!p.active) {
      if (drop && p.act) {
        // a tap: done now, its click (if one comes) eaten
        eatNextClick(e.clientX, e.clientY);
        p.act();
      }
      requestAnimationFrame(placeAgainIfResized); // a size change while the finger was down was skipped
      return;
    }
    p.ghost?.remove();
    p.el.classList.remove('moving');
    if (e) eatNextClick(e.clientX, e.clientY);
    if (p.kind === 'plant') {
      if (drop && e && inside('#tj-garden', e.clientX, e.clientY)) plantAt(p.id, ...gardenPoint(e.clientX, e.clientY));
    } else if (drop && e && inside('#tj-catalog', e.clientX, e.clientY)) {
      takeAway(p.i);
    } else if (drop && e) {
      const [fx, fy] = gardenPoint(e.clientX, e.clientY);
      moveTo(p.i, fx + p.grab[0], fy + p.grab[1]);
    } else {
      renderGarden();
    }
  }

  /** Sideways the catalog stands beside the garden, upright below it. */
  function layout() {
    $('#tj-room').classList.toggle('side', window.innerWidth > window.innerHeight * 1.15);
  }

  // ---------- colouring your own flower ----------

  function newFlower(kind) {
    const id = nextOwnId({ ...keptKinds, ...kinds });
    if (!id) {
      say(t('tuintje.ownFull', { n: MAX_OWN }));
      sfx.boop?.();
      return;
    }
    openColour(id, kind, true);
  }

  function openColour(id, kind, isNew) {
    endPress(false);
    colourId = id;
    colourKind = kind;
    colourNew = isNew;
    if (colour === WHITE) colour = 0; // a new page never starts with the eraser
    undo = [];
    dirty = false;
    if (isNew) own[id] = {};
    $('#tj-kleur-say').textContent = '';
    renderColour();
    shell.show('tuintje-kleur');
  }

  function renderColour() {
    if (!colourId) return;
    const page = OWN_PAGES[colourKind];
    $('#tj-kleur-title').textContent = colourNew ? t(`tuintje.newFlower.${colourKind}`) : nameOf(colourId);
    $('#tj-kleur-sub').textContent = t('tuintje.colourSub');
    $('#tj-kleur-page').innerHTML = pageSvg(page, own[colourId], { live: true, cls: 'ak-kleur-svg' });
    $('#tj-kleur-page').setAttribute('aria-label', t('tuintje.colourPage'));
    renderPalette($('#tj-palette'), t, (i) => {
      sfx.unlock();
      colour = i;
      markPalette($('#tj-palette'), colour, t);
    });
    markPalette($('#tj-palette'), colour, t);
    const parts = $('#tj-parts');
    parts.textContent = '';
    parts.setAttribute('aria-label', t('tuintje.parts'));
    for (const r of page.regions) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ak-part';
      b.dataset.part = r.id;
      b.innerHTML = '<span class="ak-part-dot" aria-hidden="true"></span><span class="ak-part-name"></span>';
      b.querySelector('.ak-part-name').textContent = t(`tuintje.part.${r.id}`);
      b.addEventListener('click', () => {
        tap();
        paint(r.id);
      });
      parts.appendChild(b);
    }
    paintDots();
    $('#tj-undo').setAttribute('aria-label', t('tuintje.undo'));
    $('#tj-done').setAttribute('aria-label', t('tuintje.done'));
    $('#tj-undo').disabled = !undo.length;
  }

  function paintDots() {
    for (const b of document.querySelectorAll('#tj-parts .ak-part')) {
      const c = own[colourId]?.[b.dataset.part];
      b.style.setProperty('--ak-dot', Number.isInteger(c) ? PALETTE[c] : '#ffffff');
      b.setAttribute('aria-label', t('tuintje.partNow', { part: t(`tuintje.part.${b.dataset.part}`), colour: t(`kleur.colour.${Number.isInteger(c) ? c : WHITE}`) }));
    }
  }

  function say2(text) {
    text = cap(text);
    const el = $('#tj-kleur-say');
    el.textContent = el.textContent === text ? `${text} ` : text;
  }

  function paint(region) {
    if (!colourId) return false;
    const r = paintPart(own[colourId] || {}, region, colour);
    if (!r) return false;
    own[colourId] = r.fills;
    undo.push(r.change);
    if (!kinds[colourId]) {
      // a new flower is yours from its first colour
      kinds = { ...kinds, [colourId]: colourKind };
      saveKinds();
    }
    afterChange(region);
    sfx.plink((colour % 9) + 1);
    const part = t(`tuintje.part.${region}`);
    say2(r.change[2] === undefined ? t('tuintje.cleared1', { part }) : t('tuintje.painted', { part, colour: t(`kleur.colour.${colour}`) }));
    return true;
  }

  function afterChange(region) {
    const el = $(`#tj-kleur-page path[data-r="${CSS.escape(region)}"]`);
    const c = own[colourId][region];
    if (el) el.setAttribute('fill', Number.isInteger(c) ? PALETTE[c] : '#ffffff');
    paintDots();
    if (!undo.length && document.activeElement === $('#tj-undo')) $('#tj-done').focus();
    $('#tj-undo').disabled = !undo.length;
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushOwn, SAVE_DELAY);
  }

  function undoLast() {
    const last = undo.pop();
    if (!last || !colourId) return;
    own[colourId] = undoPart(own[colourId] || {}, last);
    afterChange(last[0]);
    const part = t(`tuintje.part.${last[0]}`);
    say2(last[1] === undefined ? t('tuintje.cleared1', { part }) : t('tuintje.painted', { part, colour: t(`kleur.colour.${last[1]}`) }));
  }

  /** Keep the colours: a new flower becomes yours once it has a colour. */
  function flushOwn() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    if (!colourId || !dirty) return;
    dirty = false;
    if (kinds[colourId]) store.saveArt(meta.id, colourId, { f: own[colourId] || {} });
  }

  /** Back from colouring; Klaar also plants a new flower in the garden. */
  function leaveColour(done = false) {
    if (done && colourId && !kinds[colourId]) {
      // Klaar on a flower left white: it is kept, white
      kinds = { ...kinds, [colourId]: colourKind };
      saveKinds();
      dirty = true;
    }
    flushOwn();
    const id = colourId;
    colourId = null;
    if (id && !kinds[id]) delete own[id]; // a new flower without any colour is not kept
    tab = 'own';
    renderAll();
    shell.show('tuintje');
    if (done && id && kinds[id] && !garden.some((p) => p.id === id)) plantAt(id); // into the garden, unless it is there already
  }

  $('#tj-kleur-page').addEventListener('click', (e) => {
    const path = e.target.closest?.('path[data-r]');
    if (!path) return;
    sfx.unlock();
    paint(path.dataset.r);
  });
  $('#tj-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#tj-remove').addEventListener('click', () => {
    tap();
    if (selected >= 0) takeAway(selected);
  });
  $('#tj-clear').addEventListener('click', () => {
    tap();
    clearAll();
  });
  $('#tj-night').addEventListener('click', () => {
    tap();
    setNight(!night);
  });
  $('#tj-kleur-back').addEventListener('click', () => {
    tap();
    leaveColour(false);
  });
  $('#tj-undo').addEventListener('click', () => {
    tap();
    undoLast();
  });
  $('#tj-done').addEventListener('click', () => {
    tap();
    leaveColour(true);
  });
  // a tap on the lawn (not on a thing) lets go of the picked thing
  $('#tj-garden').addEventListener('click', (e) => {
    if (!e.target.closest('.tj-plant, #tj-night') && selected >= 0) select(-1); // the night button keeps the picked thing and its live line
  });
  $('#tj-remove').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${BIN}</svg>`);
  $('#tj-clear').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${SWEEP}</svg>`);
  $('#tj-night').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${MOON_ICON}</svg>`);
  $('#tj-undo').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${UNDO}</svg>`);
  $('#tj-done').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${DONE}</svg>`);

  function leave() {
    endPress(false);
    flushOwn();
    shell.show('home');
  }

  return {
    open,
    leave,
    leaveColour: () => leaveColour(false),
    async init() {
      return true; // everything is drawn in code: nothing to load
    },
    testHook() {
      return {
        open: () => open(),
        tab: (id) => selectTab(id),
        tabOf: (id) => tabOf(id),
        plant: (id, x, y) => plantAt(id, x ?? null, y ?? null),
        move: (i, x, y) => moveTo(i, x, y),
        remove: (i) => takeAway(i),
        select: (i) => select(i),
        night: (on) => setNight(on),
        newFlower: (kind) => newFlower(kind),
        colour: (id) => openColour(id, kinds[id], false),
        pick: (c) => {
          colour = c;
          markPalette($('#tj-palette'), colour, t);
        },
        paint: (r) => paint(r),
        done: () => leaveColour(true),
        state: () => ({ garden: garden.map((p) => ({ ...p })), selected, tab, night: isNight(), kinds: { ...kinds }, own: JSON.parse(JSON.stringify(own)), colourId, colourKind, undo: undo.length }),
        items: () => ITEMS.map((i) => ({ id: i.id, tab: tabOf(i.id), locked: locked(i.id) })),
      };
    },
  };
}
