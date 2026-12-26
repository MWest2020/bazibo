// Aankleden (Dress Up; Mark, 4 Dec 2026: "Die ene poppetjes die je hebt kan je kleren voor maken en
// kinderen kunnen hem verschillende broekjes, shirts, jurken of accessoires (stropdas, strikjes,
// haarclipjes, vleugels, staarten, etc) bijvoorbeeld geven. Bij de catalog kan je ook doen dat er
// een optie is om je eigen shirt of broek in te kleuren voor je poppetje."): the child picks one of
// Disco's three friends (Blokje, Bol, Punt) and dresses it from a catalog. A tap on a piece puts it
// on (a tap again takes it off), or the piece is dragged onto the friend. "Kleur zelf" colours a top,
// trousers or a dress of your own with Kleurplaten's palette. Any piece on any friend, in any mix;
// nothing is wrong, nothing is timed, nothing to win. Each friend's outfit is kept on the device.
//
// The rules (one piece per slot, a dress instead of a top and trousers) are pure in catalog.js, the
// tailoring in fit.js, the drawings in art.js. Saved (games.aankleden): `outfits` (per friend, the
// piece ids), `lastFriend`, `howSeen`; the own clothes' colours as colouring pages (`art`, through
// saveArt like Kleurplaten's, so a transfer and a merge treat them the same way); `prints`: which
// drawing from Tekenen is on the own top and the own dress (Mark, 5 Dec 2026: "tof zou het zijn als
// we het ook kunnen overbrengen, na opslaan in vrij tekenen"; only the drawing's id, the drawing
// itself stays in Tekenen's album; print.js draws it, "Uit mijn tekeningen" under Kleur zelf picks it).
import { meta, grownHere } from './meta.js';
import { TABS, ITEMS, itemById, tabItems, tabOf, cleanOutfit, unknownPieces, KEPT_ID, KEPT_MAX, wear, takeOff, wouldReplace, OWN_ITEMS, FREE_ITEMS } from './catalog.js';
import { FRIENDS } from './fit.js';
import { friendSvg, friendCardSvg, pieceSvg, howSvg, OWN_PAGES, ownRegions, PRINT_ITEMS } from './art.js';
import { isOn, markTest } from '../../js/release.js';
import { printImage } from './print.js';
import { decode } from '../tekenen/drawing.js';
import { thumbCanvas } from '../tekenen/render.js';
import { renderPalette, markPalette, paintPart, undoPart, cleanFills, pageSvg, PALETTE, WHITE } from '../kleuren/colour-in.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { menuHead, menuLine, optionCard } from '../../js/menu.js';

const $ = (sel) => document.querySelector(sel);
const LOCK = '<path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/>';
const PENCIL = '<path d="M4 20l1-4.5L15.5 5a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19z" fill="#ffd23f" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M13.5 7l3.5 3.5" stroke="currentColor" stroke-width="2"/>';
const UNDO = '<path d="M9 7 4.5 11.5 9 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>';
const DONE = '<path d="M4.5 12.5 9.5 17.5 19.5 6.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>';
const ALL_OFF = '<path d="M12 7.5a2.2 2.2 0 1 1 2.2-2.2c0 1.2-2.2 1.6-2.2 3.2L3 15a1.3 1.3 0 0 0 .8 2.4h16.4a1.3 1.3 0 0 0 .8-2.4L12 8.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'; // an empty hanger
const FRAME = '<rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M6.5 15.5c2-4 3.5-4 5 -1s3 1 5-5" fill="none" stroke="#e5604d" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="8.5" r="1.6" fill="#ffd166"/>'; // a drawing on a page
const NONE = '<rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="#fff" stroke="currentColor" stroke-width="2"/>'; // an empty page
const DRAWINGS = 'tekenen'; // the game whose album holds the drawings
const SAVE_DELAY = 400;
const DRAG_START = 10; // px a finger moves before a tap becomes a drag
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function createAankleden(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const locked = (id) => meta.isLocked(id, owned());
  const onScreen = (name) => $(`#screen-${name}`)?.classList.contains('active');
  const nameOf = (f) => t(`disco.dancer.${f}`);
  const itemName = (id) => t(`aankleden.item.${id}`);
  const theItem = (id) => t(`aankleden.the.${id}`);
  // Uit mijn tekeningen waits for Mark's "live" (RELEASE['aankleden-print'] in js/release.js): while
  // off, no card and no print drawn (a print in a save stays stored)
  const printsOn = () => isOn('aankleden-print');

  let friend = 'blokje';
  let tab = TABS[0].id;
  // what a newer version saved that this one does not know (friends, pieces, prints): written back
  // as it was, so a rollback never takes a child's clothes off (loadOutfits and loadPrints fill these)
  let keptOutfits = {};
  let keptPrints = {};
  let outfits = loadOutfits();
  let own = loadOwn();
  let prints = loadPrints();
  // putting a drawing on an own piece
  let printItem = PRINT_ITEMS[0];
  // colouring an own piece
  let colourItem = null;
  let colour = 0;
  let undo = [];
  let saveTimer = 0;
  let dirty = false;
  // dragging a piece onto the friend
  let drag = null;
  let eatClickOn = null; // the piece whose click comes right after its drag

  function loadOutfits() {
    const raw = store.loadGameOption(meta.id, 'outfits', {});
    const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const out = {};
    keptOutfits = {};
    for (const [f, list] of Object.entries(obj).filter(([f]) => !FRIENDS.includes(f) && KEPT_ID.test(f)).slice(0, KEPT_MAX)) {
      const pieces = Array.isArray(list) ? list.filter((id) => typeof id === 'string' && KEPT_ID.test(id)).slice(0, KEPT_MAX) : [];
      if (pieces.length) keptOutfits[f] = pieces;
    }
    for (const f of FRIENDS) {
      out[f] = cleanOutfit(obj[f]);
      const unknown = unknownPieces(obj[f]);
      if (unknown.length) keptOutfits[f] = unknown;
    }
    return out;
  }
  function loadOwn() {
    const art = store.loadArt(meta.id);
    const out = {};
    for (const id of OWN_ITEMS) out[id] = cleanFills(art[id]?.f, ownRegions(id));
    return out;
  }
  function loadPrints() {
    const raw = store.loadGameOption(meta.id, 'prints', {});
    const out = {};
    keptPrints = {};
    for (const [id, v] of Object.entries(raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {})) {
      if (typeof v !== 'string' || !v) continue;
      if (PRINT_ITEMS.includes(id)) out[id] = v;
      else if (KEPT_ID.test(id) && /^[A-Za-z0-9_-]{1,40}$/.test(v) && Object.keys(keptPrints).length < KEPT_MAX) keptPrints[id] = v;
    }
    return out;
  }
  function savePrints() {
    store.saveGameOption(meta.id, 'prints', { ...keptPrints, ...prints });
  }
  /** The drawings in Tekenen's album, newest first: [{ id, s }]. */
  function drawings() {
    return Object.entries(store.loadDrawings(DRAWINGS))
      .sort((a, b) => b[1].t - a[1].t)
      .map(([id, e]) => ({ id, s: e.s }));
  }
  /** The prints to draw: per own piece whose drawing is still in the album, a function for art.js. */
  function printFns() {
    const out = {};
    if (!printsOn()) return out;
    for (const [id, did] of Object.entries(prints)) {
      const e = store.loadDrawing(DRAWINGS, did);
      if (e) out[id] = (d, box) => printImage(d, box, e.s);
    }
    return out;
  }

  /** What the friend wears that this device may show (a piece locked after a refund is not drawn). */
  const worn = (f = friend) => outfits[f].filter((id) => !locked(id));

  function saveOutfits() {
    const out = { ...keptOutfits };
    for (const f of FRIENDS) out[f] = [...(keptOutfits[f] || []), ...outfits[f]];
    store.saveGameOption(meta.id, 'outfits', out);
  }

  shell.unlock.onChange(() => {
    if (onScreen('aankleden-menu')) renderMenu();
    if (onScreen('aankleden')) renderRoom();
  });
  shell.onShow((name) => {
    if (name === 'aankleden-menu') renderMenu();
    if (name === 'aankleden') requestAnimationFrame(layout);
  });
  shell.onLangChange(() => {
    if (onScreen('aankleden-menu')) renderMenu();
    if (onScreen('aankleden')) renderRoom();
    if (onScreen('aankleden-kleur')) renderColour();
    if (onScreen('aankleden-print')) renderPrint();
  });
  window.addEventListener('resize', () => onScreen('aankleden') && layout());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flushOwn();
      endDrag(false);
    }
  });

  // ---------- the menu: who will you dress up? ----------

  function renderMenu() {
    const box = $('#aankleden-menu');
    box.textContent = '';
    box.append(menuHead(t('aankleden.who'), { age: t('aankleden.whoAge') }));
    const grid = document.createElement('div');
    grid.className = 'ak-friends';
    const fns = printFns();
    for (const f of FRIENDS) {
      const n = worn(f).filter((id) => itemById(id)?.slot !== 'buddy').length; // a little friend beside it is not worn
      const sub = n ? t(n === 1 ? 'aankleden.countOne' : 'aankleden.count', { n }) : '';
      const b = optionCard({ art: friendCardSvg(f, worn(f), own, fns), title: nameOf(f), sub, cls: `pic ak-friend friend-${f}` });
      b.dataset.friend = f;
      b.setAttribute('aria-label', n ? t(n === 1 ? 'aankleden.friendWearsOne' : 'aankleden.friendWears', { name: nameOf(f), n }) : t('aankleden.friendCard', { name: nameOf(f) }));
      b.addEventListener('click', () => {
        tap();
        openRoom(f);
      });
      grid.appendChild(b);
    }
    box.append(grid, menuLine(t('aankleden.howText')));
  }

  // ---------- the dressing room ----------

  function openRoom(f) {
    friend = FRIENDS.includes(f) ? f : 'blokje';
    store.saveGameOption(meta.id, 'lastFriend', friend);
    endDrag(false);
    $('#ak-say').textContent = '';
    renderRoom();
    shell.show('aankleden');
    if (!store.loadGameOption(meta.id, 'howSeen', {})?.seen) {
      shell.showOverlay({
        art: howSvg(),
        title: t('aankleden.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t('aankleden.howText'),
        buttons: [
          [
            t('aankleden.howOk'),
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

  function wearsLine(f = friend) {
    const list = worn(f).filter((id) => itemById(id)?.slot !== 'buddy'); // a little friend beside it is not worn
    return list.length ? t('aankleden.wearsList', { name: nameOf(f), list: list.map(theItem).join(', ') }) : t('aankleden.wearsNothing', { name: nameOf(f) });
  }

  function renderStage() {
    const st = $('#ak-friend');
    st.innerHTML = friendSvg(friend, worn(), own, { cls: 'ak-friend-svg', prints: printFns() });
    st.setAttribute('aria-label', `${t('aankleden.stage', { name: nameOf(friend) })}. ${wearsLine()}`);
    st.dataset.friend = friend;
    $('#ak-alloff').disabled = !worn().length;
  }

  function renderRoom() {
    $('#ak-title').textContent = nameOf(friend);
    $('#ak-sub').textContent = t('aankleden.menu');
    const off = $('#ak-alloff');
    off.setAttribute('aria-label', t('aankleden.allOffBtn'));
    off.querySelector('.ak-alloff-text').textContent = t('aankleden.allOffBtn');
    renderStage();
    renderTabs();
    renderItems();
  }

  function renderTabs() {
    const box = $('#ak-tabs');
    box.textContent = '';
    box.setAttribute('aria-label', t('aankleden.tabs'));
    for (const tb of TABS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `ak-tab tab-${tb.id}`;
      b.dataset.tab = tb.id;
      b.setAttribute('aria-pressed', String(tb.id === tab));
      b.setAttribute('aria-label', t(`aankleden.tab.${tb.id}`));
      const first = tabItems(tb.id)[0];
      b.innerHTML = tb.own ? `<svg viewBox="0 0 24 24" aria-hidden="true">${PENCIL}</svg>` : pieceSvg(first, friend, own);
      b.addEventListener('click', () => {
        tap();
        selectTab(tb.id);
      });
      box.appendChild(b);
    }
  }

  /** Show another tab: the tab buttons stay (so keyboard focus stays on the one pressed). */
  function selectTab(id) {
    tab = TABS.some((x) => x.id === id) ? id : tab;
    for (const b of document.querySelectorAll('#ak-tabs .ak-tab')) b.setAttribute('aria-pressed', String(b.dataset.tab === tab));
    renderItems();
    $('#ak-items').scrollTo?.(0, 0);
  }

  function itemButton(id, fns = printFns()) {
    const it = itemById(id);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ak-item';
    b.dataset.item = id;
    const isLocked = locked(id);
    const on = worn().includes(id);
    b.innerHTML = `<span class="ak-item-art" aria-hidden="true">${pieceSvg(id, friend, own, fns)}</span><span class="ak-item-name"></span>${isLocked ? `<svg class="ak-lock" viewBox="0 0 24 24" aria-hidden="true">${LOCK}</svg>` : ''}`;
    b.querySelector('.ak-item-name').textContent = itemName(id);
    if (it.grow) markTest(b, 'ouders-groeien'); // acceptance only: the red mark while the flag is 'test'
    if (isLocked) {
      b.classList.add('locked');
      b.setAttribute('aria-label', t('aankleden.itemLocked', { item: itemName(id) }));
    } else {
      b.setAttribute('aria-pressed', String(on));
    }
    b.addEventListener('click', () => {
      if (eatClickOn === b) {
        eatClickOn = null; // the click that ends a drag: the drop did the work
        return;
      }
      tap();
      if (isLocked) offer();
      else putOnOrOff(id);
    });
    if (!isLocked) b.addEventListener('pointerdown', (e) => startPress(e, id, b));
    b.addEventListener('keydown', () => (eatClickOn = null));
    if (it.own) {
      const wrap = document.createElement('div');
      wrap.className = 'ak-own';
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'btn secondary ak-colour-btn';
      c.dataset.colour = id;
      c.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${PENCIL}</svg><span></span>`;
      c.querySelector('span').textContent = t('aankleden.colourBtn');
      c.setAttribute('aria-label', t('aankleden.colourIt', { item: itemName(id) }));
      c.addEventListener('click', () => {
        tap();
        openColour(id);
      });
      wrap.append(b, c);
      return wrap;
    }
    return b;
  }

  function renderItems() {
    const box = $('#ak-items');
    box.textContent = '';
    box.setAttribute('aria-label', t(`aankleden.tab.${tab}`));
    $('#ak-tabname').textContent = t(`aankleden.tab.${tab}`);
    box.dataset.tab = tab;
    const fns = printFns();
    for (const id of tabItems(tab, grownHere)) box.appendChild(itemButton(id, fns));
    if (TABS.find((x) => x.id === tab)?.own && printsOn()) box.appendChild(fromDrawingsButton());
  }

  /** "Uit mijn tekeningen": under Kleur zelf, a drawing from Tekenen as a print on an own piece. */
  function fromDrawingsButton() {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ak-item ak-fromdrawings';
    b.id = 'ak-fromdrawings';
    b.innerHTML = `<span class="ak-item-art" aria-hidden="true"><svg viewBox="0 0 24 24">${FRAME}</svg></span><span class="ak-item-name"></span>`;
    b.querySelector('.ak-item-name').textContent = t('aankleden.fromDrawings');
    b.setAttribute('aria-label', t('aankleden.fromDrawingsBtn'));
    b.addEventListener('click', () => {
      tap();
      openPrint();
    });
    return b;
  }

  function say(text) {
    const el = $('#ak-say');
    // the same line twice in a row is still read out
    el.textContent = el.textContent === text ? `${text} ` : text;
  }

  /** Put a piece on (or take it off when it is on), save, redraw and say what changed. */
  function putOnOrOff(id, onlyOn = false) {
    if (!itemById(id) || locked(id)) return;
    const before = worn();
    const isOn = before.includes(id);
    if (isOn && onlyOn) return;
    const replaced = isOn ? [] : wouldReplace(before, id);
    // the whole outfit, so a piece kept but locked (after a refund) stays unless this one replaces it
    outfits[friend] = isOn ? takeOff(outfits[friend], id) : wear(outfits[friend], id);
    saveOutfits();
    sfx.plink(isOn ? 3 : 6);
    // a little friend beside it (Groeiend plantje of diertje) is not worn: it stands next to it
    const k = itemById(id)?.slot === 'buddy' ? { off: 'aankleden.buddyOff', swap: 'aankleden.buddySwap', on: 'aankleden.buddyOn' } : { off: 'aankleden.off', swap: 'aankleden.onSwap', on: 'aankleden.on' };
    if (isOn) say(t(k.off, { name: nameOf(friend), item: theItem(id) }));
    else if (replaced.length) say(t(k.swap, { name: nameOf(friend), item: theItem(id), old: replaced.map(theItem).join(', ') }));
    else say(t(k.on, { name: nameOf(friend), item: theItem(id) }));
    renderStage();
    markWorn();
    if (!isOn) hop();
  }

  function markWorn() {
    for (const b of document.querySelectorAll('#ak-items .ak-item[aria-pressed]')) b.setAttribute('aria-pressed', String(worn().includes(b.dataset.item)));
  }

  function allOff() {
    if (!worn().length) return;
    const hadFocus = document.activeElement === $('#ak-alloff');
    outfits[friend] = outfits[friend].filter((id) => locked(id)); // what this device may not show stays kept
    saveOutfits();
    sfx.plink(2);
    say(t('aankleden.allOff', { name: nameOf(friend) }));
    renderStage();
    markWorn();
    if (hadFocus) $('#ak-friend').focus(); // the button is off now: focus never falls to the page
  }

  function hop() {
    if (reduced()) return;
    const el = $('#ak-friend');
    el.classList.remove('hop');
    void el.offsetWidth;
    el.classList.add('hop');
  }

  function offer() {
    shell.offerUnlock(t('aankleden.lockedLead', { free: FREE_ITEMS.length - OWN_ITEMS.length, total: meta.total - OWN_ITEMS.length })); // never the grown pieces: they are not sold
  }

  // ---------- dragging a piece onto the friend ----------

  function startPress(e, id, el) {
    if (e.button > 0 || drag) return;
    drag = { id, el, pointerId: e.pointerId, x0: e.clientX, y0: e.clientY, ghost: null };
    document.addEventListener('pointermove', moveDrag, { passive: false });
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
  }
  function onUp(e) {
    if (drag && e.pointerId === drag.pointerId) endDrag(true, e);
  }
  function onCancel(e) {
    if (drag && e.pointerId === drag.pointerId) endDrag(false);
  }

  function moveDrag(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.ghost) {
      if (Math.hypot(dx, dy) < DRAG_START) return;
      // towards the friend starts a drag (up when it stands above the catalog, sideways beside it);
      // along the catalog is the catalog scrolling, so that press is let go
      const side = $('#ak-room').classList.contains('side');
      if (side ? Math.abs(dx) <= Math.abs(dy) : Math.abs(dy) <= Math.abs(dx)) {
        endDrag(false);
        return;
      }
      const g = document.createElement('div');
      g.className = 'ak-ghost';
      g.setAttribute('aria-hidden', 'true');
      g.innerHTML = pieceSvg(drag.id, friend, own, printFns());
      document.body.appendChild(g);
      drag.ghost = g;
      try {
        drag.el.setPointerCapture(e.pointerId);
      } catch {
        // the pointer may already be gone
      }
      $('#ak-friend').classList.add('drop-ready');
    }
    drag.ghost.style.transform = `translate(${e.clientX - 36}px, ${e.clientY - 36}px)`;
    $('#ak-friend').classList.toggle('drop-over', overStage(e.clientX, e.clientY));
    e.preventDefault();
  }

  function overStage(x, y) {
    const r = $('#ak-friend').getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  function endDrag(drop, e = null) {
    document.removeEventListener('pointermove', moveDrag);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onCancel);
    if (!drag) return;
    const d = drag;
    drag = null;
    $('#ak-friend').classList.remove('drop-ready', 'drop-over');
    if (!d.ghost) return; // a tap: its click does the work
    d.ghost.remove();
    eatClickOn = d.el; // only this piece's own click, right after the drop, is eaten
    setTimeout(() => eatClickOn === d.el && (eatClickOn = null), 600);
    if (drop && e && overStage(e.clientX, e.clientY)) putOnOrOff(d.id, true);
  }

  /** Sideways the catalog stands beside the friend (and scrolls up and down), upright below it. */
  function layout() {
    const room = $('#ak-room');
    room.classList.toggle('side', window.innerWidth > window.innerHeight * 1.15);
  }

  // ---------- colouring your own piece ----------

  function openColour(id) {
    if (!OWN_PAGES[id]) return;
    endDrag(false);
    colourItem = id;
    undo = [];
    dirty = false;
    $('#ak-kleur-say').textContent = '';
    renderColour();
    shell.show('aankleden-kleur');
  }

  function renderColour() {
    if (!colourItem) return;
    const page = OWN_PAGES[colourItem];
    $('#ak-kleur-title').textContent = itemName(colourItem);
    $('#ak-kleur-sub').textContent = t('aankleden.colourSub');
    $('#ak-kleur-page').innerHTML = pageSvg(page, own[colourItem], { live: true, cls: 'ak-kleur-svg' });
    $('#ak-kleur-page').setAttribute('aria-label', t('aankleden.colourPage'));
    renderPreview();
    renderPalette($('#ak-palette'), t, (i) => {
      sfx.unlock();
      colour = i;
      markPalette($('#ak-palette'), colour, t);
    });
    markPalette($('#ak-palette'), colour, t);
    const parts = $('#ak-parts');
    parts.textContent = '';
    parts.setAttribute('aria-label', t('aankleden.parts'));
    for (const r of page.regions) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ak-part';
      b.dataset.part = r.id;
      b.innerHTML = '<span class="ak-part-dot" aria-hidden="true"></span><span class="ak-part-name"></span>';
      b.querySelector('.ak-part-name').textContent = t(`aankleden.part.${r.id}`);
      b.setAttribute('aria-label', t('aankleden.partBtn', { part: t(`aankleden.part.${r.id}`) }));
      b.addEventListener('click', () => {
        tap();
        paint(r.id);
      });
      parts.appendChild(b);
    }
    paintDots();
    $('#ak-undo').setAttribute('aria-label', t('aankleden.undo'));
    $('#ak-done').setAttribute('aria-label', t('aankleden.done'));
    $('#ak-undo').disabled = !undo.length;
  }

  function renderPreview() {
    const list = wear(worn(), colourItem);
    $('#ak-kleur-preview').innerHTML = friendSvg(friend, list, own, { cls: 'ak-preview-svg', prints: printFns() });
  }

  /** Each part's button shows its colour, and says it (white when it has none yet). */
  function paintDots() {
    for (const b of document.querySelectorAll('#ak-parts .ak-part')) {
      const c = own[colourItem]?.[b.dataset.part];
      b.style.setProperty('--ak-dot', Number.isInteger(c) ? PALETTE[c] : '#ffffff');
      const part = t(`aankleden.part.${b.dataset.part}`);
      b.setAttribute('aria-label', t('aankleden.partNow', { part, colour: t(`kleur.colour.${Number.isInteger(c) ? c : WHITE}`) }));
    }
  }

  function paint(region) {
    if (!colourItem) return false;
    const r = paintPart(own[colourItem] || {}, region, colour);
    if (!r) return false;
    own[colourItem] = r.fills;
    undo.push(r.change);
    afterChange(region);
    sfx.plink((colour % 9) + 1);
    const part = t(`aankleden.part.${region}`);
    say2(r.change[2] === undefined ? t('aankleden.cleared', { part }) : t('aankleden.painted', { part, colour: t(`kleur.colour.${colour}`) }));
    return true;
  }

  function say2(text) {
    const el = $('#ak-kleur-say');
    el.textContent = el.textContent === text ? `${text} ` : text;
  }

  function afterChange(region) {
    const el = $(`#ak-kleur-page path[data-r="${CSS.escape(region)}"]`);
    const c = own[colourItem][region];
    if (el) el.setAttribute('fill', Number.isInteger(c) ? PALETTE[c] : '#ffffff');
    renderPreview();
    paintDots();
    if (!undo.length && document.activeElement === $('#ak-undo')) $('#ak-done').focus(); // never lose the focus to a button turned off
    $('#ak-undo').disabled = !undo.length;
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushOwn, SAVE_DELAY);
  }

  function undoLast() {
    const last = undo.pop();
    if (!last || !colourItem) return;
    own[colourItem] = undoPart(own[colourItem] || {}, last);
    afterChange(last[0]);
    const part = t(`aankleden.part.${last[0]}`);
    say2(last[1] === undefined ? t('aankleden.cleared', { part }) : t('aankleden.painted', { part, colour: t(`kleur.colour.${last[1]}`) }));
  }

  function flushOwn() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    if (!colourItem || !dirty) return;
    dirty = false;
    store.saveArt(meta.id, colourItem, { f: own[colourItem] || {} });
  }

  /** Back from colouring: the piece is kept as coloured; Klaar also puts it on. */
  function leaveColour(putOn = false) {
    flushOwn();
    const id = colourItem;
    colourItem = null;
    renderRoom();
    shell.show('aankleden');
    if (putOn && id && !worn().includes(id)) putOnOrOff(id);
  }

  // ---------- a drawing from Tekenen on your own top or dress ----------

  function openPrint(id = null) {
    if (!printsOn()) return; // waits for Mark's "live" (release.js)
    endDrag(false);
    // the piece the friend wears already, else the top
    printItem = PRINT_ITEMS.includes(id) ? id : PRINT_ITEMS.find((x) => worn().includes(x)) || PRINT_ITEMS[0];
    $('#ak-print-say').textContent = '';
    renderPrint();
    shell.show('aankleden-print');
  }

  /** The drawing on a piece, '' for none (or one thrown away in Tekenen since). */
  const printOn = (id) => (prints[id] && store.loadDrawing(DRAWINGS, prints[id]) ? prints[id] : '');

  function renderPrint() {
    $('#ak-print-title').textContent = t('aankleden.fromDrawings');
    $('#ak-print-sub').textContent = nameOf(friend);
    $('#ak-print-done').setAttribute('aria-label', t('aankleden.done'));
    const all = drawings();
    const empty = !all.length;
    // no drawings yet: a picture and one big way to Tekenen, nothing else to choose
    $('#ak-print-empty').hidden = !empty;
    $('#ak-print-empty-text').textContent = t('aankleden.printEmpty');
    const go = $('#ak-print-go');
    go.querySelector('.ak-print-go-text').textContent = t('aankleden.printGo');
    go.setAttribute('aria-label', t('aankleden.printGoBtn'));
    for (const sel of ['#ak-print-on', '#ak-print-list', '.ak-print-tools']) $(sel).hidden = empty;
    const on = $('#ak-print-on');
    on.textContent = '';
    on.setAttribute('aria-label', t('aankleden.printOn'));
    for (const id of PRINT_ITEMS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ak-print-target';
      b.dataset.item = id;
      b.innerHTML = '<span class="ak-print-art" aria-hidden="true"></span><span class="ak-print-name"></span>';
      b.querySelector('.ak-print-name').textContent = itemName(id);
      b.addEventListener('click', () => {
        tap();
        printItem = id;
        $('#ak-print-say').textContent = ''; // the line was about the other piece
        markPrint();
      });
      on.appendChild(b);
    }
    const list = $('#ak-print-list');
    list.textContent = '';
    list.setAttribute('aria-label', t('aankleden.printList'));
    const pick = (did, n, art) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ak-print-pick';
      b.dataset.drawing = did;
      b.setAttribute('aria-label', did ? t('aankleden.printPick', { n }) : t('aankleden.printNone'));
      b.append(...art);
      b.addEventListener('click', () => {
        tap();
        choosePrint(did, n);
      });
      list.appendChild(b);
    };
    if (!empty) {
      const none = document.createElement('span');
      none.className = 'ak-print-name';
      none.textContent = t('aankleden.printNone');
      const icon = document.createElement('span');
      icon.innerHTML = `<svg class="ak-print-none" viewBox="0 0 24 24" aria-hidden="true">${NONE}</svg>`;
      pick('', 0, [icon.firstChild, none]);
      all.forEach((d, i) => pick(d.id, i + 1, [thumbCanvas(decode(d.s), 72, 'ak-print-thumb')]));
    }
    markPrint();
  }

  /** What changes on a tap: the preview, the pieces' pictures and which buttons are pressed (the thumbnails stay). */
  function markPrint() {
    const fns = printFns();
    $('#ak-print-preview').innerHTML = friendSvg(friend, wear(worn(), printItem), own, { cls: 'ak-preview-svg', prints: fns });
    for (const b of document.querySelectorAll('#ak-print-on .ak-print-target')) {
      b.setAttribute('aria-pressed', String(b.dataset.item === printItem));
      b.querySelector('.ak-print-art').innerHTML = pieceSvg(b.dataset.item, friend, own, fns);
    }
    const now = printOn(printItem);
    for (const b of document.querySelectorAll('#ak-print-list .ak-print-pick')) b.setAttribute('aria-pressed', String(b.dataset.drawing === now));
  }

  /** Put drawing `did` ('' for none) on the piece being chosen; kept at once. */
  function choosePrint(did, n) {
    if (!PRINT_ITEMS.includes(printItem)) return;
    if (did && !store.loadDrawing(DRAWINGS, did)) return;
    if (did) prints[printItem] = did;
    else delete prints[printItem];
    savePrints();
    sfx.plink(did ? 6 : 3);
    const el = $('#ak-print-say');
    const text = did ? t('aankleden.printSet', { n, item: theItem(printItem) }) : t('aankleden.printOff', { item: theItem(printItem) });
    markPrint();
    el.textContent = el.textContent === text ? `${text} ` : text;
  }

  /** Back from the drawings: the print is kept; Klaar also puts the piece on. */
  function leavePrint(putOn = false) {
    const id = printItem;
    renderRoom();
    shell.show('aankleden');
    if (putOn && id && !worn().includes(id)) putOnOrOff(id);
  }

  $('#ak-print-back').addEventListener('click', () => {
    tap();
    leavePrint(false);
  });
  $('#ak-print-done').addEventListener('click', () => {
    tap();
    leavePrint(true);
  });
  $('#ak-print-done').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${DONE}</svg>`);
  $('#ak-print-go').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${FRAME}</svg>`);
  $('#ak-print-go').addEventListener('click', () => {
    tap();
    shell.openGame?.('tekenen');
  });

  $('#ak-kleur-page').addEventListener('click', (e) => {
    const path = e.target.closest?.('path[data-r]');
    if (!path) return;
    sfx.unlock();
    paint(path.dataset.r);
  });
  $('#ak-friend').addEventListener('click', () => {
    tap();
    hop();
    say(wearsLine());
  });
  $('#ak-alloff').addEventListener('click', () => {
    tap();
    allOff();
  });
  $('#ak-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#aankleden-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });
  $('#ak-kleur-back').addEventListener('click', () => {
    tap();
    leaveColour(false);
  });
  $('#ak-undo').addEventListener('click', () => {
    tap();
    undoLast();
  });
  $('#ak-done').addEventListener('click', () => {
    tap();
    leaveColour(true);
  });
  $('#ak-undo').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${UNDO}</svg>`);
  $('#ak-done').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${DONE}</svg>`);
  $('#ak-alloff').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${ALL_OFF}</svg>`);

  function leave() {
    endDrag(false);
    shell.show('aankleden-menu');
  }

  return {
    open() {
      outfits = loadOutfits();
      own = loadOwn();
      prints = loadPrints();
      shell.show('aankleden-menu');
    },
    leave,
    /** The Android back button on colouring or on the drawings: back to the dressing room, all kept. */
    leaveColour: () => (onScreen('aankleden-print') ? leavePrint(false) : leaveColour(false)),
    async init() {
      return true; // everything is drawn in code: nothing to load
    },
    testHook() {
      return {
        open: (f) => openRoom(f),
        tab: (id) => selectTab(id),
        tabOf: (id) => tabOf(id),
        toggle: (id) => putOnOrOff(id),
        colour: (id) => openColour(id),
        pick: (c) => {
          colour = c;
          markPalette($('#ak-palette'), colour, t);
        },
        paint: (r) => paint(r),
        done: () => leaveColour(true),
        prints: (id) => openPrint(id),
        print: (did) => choosePrint(did || '', 1),
        printDone: () => leavePrint(true),
        state: () => ({ friend, tab, worn: worn(), outfits: JSON.parse(JSON.stringify(outfits)), own: JSON.parse(JSON.stringify(own)), colourItem, colour, undo: undo.length, prints: { ...prints }, printItem }),
        // the pieces in the catalog (a grown piece only once grown here)
        items: () => ITEMS.filter((i) => !i.grow || grownHere(i.id)).map((i) => ({ id: i.id, tab: tabOf(i.id), locked: locked(i.id), own: i.own })),
      };
    },
  };
}
