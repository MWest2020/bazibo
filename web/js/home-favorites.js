// "Mijn spelletjes" on the home screen (favorites.js; Mark, 4 Dec 2026, and back on acceptance on his
// mail of 14 Dec 2026). Only main.js calls this, and only while the release flag 'home-mijn-spelletjes' is
// on: everything here is built by script, nothing of it is in index.html, so with the flag off not a
// pixel of it can show, not even before the script runs (Mark, 6 Dec 2026, after a flash on an incognito
// page: "tijdelijk volledig weg. 0 restant").
//
// Choosing is a mode, not a small button on every tile: "Mijn spelletjes kiezen" turns every tile into a
// star toggle (aria-pressed; the whole tile is the target, so a small finger cannot miss the star and open
// the game, and outside the mode a tap always opens the game and never stars it) until Klaar. The starred
// games stand in their own section at the top, in the order they were starred, and stay in their own
// sections too (with a small gold star there). A starred tile that is not on the home screen now (a word
// game in German, a section a parent switched off, a game whose flag is off) is kept in the list but not
// shown.

import { favKey, shownFavorites, toggleFavorite } from './favorites.js';

export const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5-4.9-4.5 6.6-.8z"/></svg>';

/** The tile key of a home tile (its id without `tile-`; favorites.js favKey). */
export const keyOf = (tile) => tile.dataset.fav || favKey(tile.dataset.game, tile.dataset.book);

/**
 * Sets up Mijn spelletjes on the home screen. `deps`: $, t, store (loadFavorites, saveFavorites),
 * layoutTiles, tap, starting, onShow, currentScreen, overlayState, clearOpening (a game still loading from a
 * tap does not open over the choosing mode), onEnd (choosing ended: a waiting update may reload now). Returns { render, editing, end }:
 * render() after the tiles changed (their drawings, the language, a section shown or hidden), editing()
 * whether the choosing mode is on, end() Klaar (main.js's Android back).
 */
export function setupFavorites(deps) {
  const { $, t, store, layoutTiles, tap, starting, onShow, currentScreen, overlayState, clearOpening = () => {}, onEnd = () => {} } = deps;
  const box = $('#tile-groups');
  const screen = $('#screen-home');
  let editing = false;
  // While choosing, the section keeps every tile it showed (an unstarred one stays, with an empty star,
  // until Klaar): nothing moves under a finger that taps twice, and focus stays on its tile.
  let pinned = [];
  let sayTimer = 0;

  // the bar above the tiles: a hint while choosing and the button (Mijn spelletjes kiezen / Klaar)
  const bar = document.createElement('div');
  bar.className = 'fav-bar';
  bar.id = 'fav-bar';
  const hint = document.createElement('p');
  hint.className = 'fav-hint';
  hint.id = 'fav-hint';
  hint.hidden = true;
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'btn-fav-edit';
  button.className = 'btn secondary fav-edit';
  button.innerHTML = STAR_SVG;
  const label = document.createElement('span');
  label.id = 'fav-edit-text';
  button.append(label);
  bar.append(hint, button);
  const live = document.createElement('p');
  live.className = 'sr-only';
  live.id = 'fav-status';
  live.setAttribute('aria-live', 'polite');
  box.before(bar, live);

  /** Every home tile gets its key, its star and the words that make its name "Zet Treintje bij Mijn
   *  spelletjes" while choosing (shown only then, for screen readers). */
  function decorate(tile) {
    if (tile.querySelector('.fav-star')) return;
    tile.dataset.fav = keyOf(tile);
    const before = document.createElement('span');
    before.className = 'fav-words';
    const after = before.cloneNode();
    const star = document.createElement('span');
    star.className = 'fav-star';
    star.setAttribute('aria-hidden', 'true');
    star.innerHTML = STAR_SVG;
    tile.prepend(before);
    tile.append(after, star);
  }
  for (const tile of box.querySelectorAll('.tile[data-game]')) decorate(tile);

  const source = (key) => box.querySelector(`.tile-group:not(.fav-group) .tile[data-fav="${key}"]`);
  // on the home screen now: not hidden itself (a word game in German) and its section not hidden
  const onHome = (tile) => !!tile && !tile.hidden && !tile.closest('.tile-group')?.hidden;
  const nameOf = (key) => (source(key)?.querySelector('.tile-name')?.textContent || key).replace(/\u00AD/g, '');

  /** A copy of a tile for Mijn spelletjes: the same drawing (a canvas copied pixel by pixel), its own id
   *  and its own ids inside (Legpuzzel's clip paths), with every reference to them. */
  function copyOf(src) {
    const tile = src.cloneNode(true);
    tile.id = `fav-${src.id}`;
    tile.classList.remove('row-in');
    tile.classList.add('fav-copy');
    tile.hidden = false;
    for (const el of tile.querySelectorAll('[id]')) el.id = `fav-${el.id}`;
    for (const el of tile.querySelectorAll('*')) {
      for (const a of [...el.attributes]) {
        let v = a.value.replace(/url\((['"]?)#/g, 'url($1#fav-');
        if (a.localName === 'href' && v.startsWith('#')) v = `#fav-${v.slice(1)}`;
        if (v !== a.value) el.setAttributeNS(a.namespaceURI, a.name, v);
      }
    }
    const from = src.querySelectorAll('canvas');
    tile.querySelectorAll('canvas').forEach((c, i) => {
      try {
        c.getContext('2d')?.drawImage(from[i], 0, 0);
      } catch {
        // an empty canvas is only a missing picture; the name is still there
      }
    });
    return tile;
  }

  /** The Mijn spelletjes section (only with a starred game on the home screen, or while choosing), the
   *  stars and the toggle state of every tile, then the grid again (balanced rows with the new section). */
  function render() {
    const list = store.loadFavorites();
    const known = [...box.querySelectorAll('.tile-group:not(.fav-group) .tile[data-fav]')].filter(onHome).map((tile) => tile.dataset.fav);
    const shown = shownFavorites(editing ? pinned : list, known);
    // the focus on a tile of the old section goes to the same tile of the new one
    const focused = document.activeElement?.closest?.('#fav-group [data-fav]')?.dataset.fav;
    $('#fav-group')?.remove();
    if (shown.length || editing) {
      const section = document.createElement('section');
      section.className = 'tile-group fav-group';
      section.id = 'fav-group';
      section.dataset.group = 'mine';
      const top = document.createElement('div');
      top.className = 'group-head';
      const mark = document.createElement('span');
      mark.className = 'group-mark fav-mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.innerHTML = STAR_SVG;
      const head = document.createElement('h2');
      head.className = 'group-name';
      head.id = 'group-mine';
      head.textContent = t('fav.title');
      top.append(mark, head);
      section.append(top);
      if (shown.length) {
        const tiles = document.createElement('div');
        tiles.className = 'tiles';
        tiles.setAttribute('role', 'group');
        tiles.setAttribute('aria-labelledby', head.id);
        for (const key of shown) tiles.append(copyOf(source(key)));
        section.append(tiles);
      } else {
        const empty = document.createElement('p');
        empty.className = 'fav-empty';
        empty.textContent = t('fav.empty');
        section.append(empty);
      }
      box.prepend(section);
    }
    for (const tile of box.querySelectorAll('.tile[data-fav]')) {
      const on = list.includes(tile.dataset.fav);
      tile.classList.toggle('fav', on);
      if (editing) {
        // one name in both states ("Zet Treintje bij Mijn spelletjes"); pressed says whether it is there
        tile.setAttribute('aria-pressed', String(on));
        const [before, after] = tile.querySelectorAll('.fav-words');
        before.textContent = `${t('fav.addBefore')} `;
        after.textContent = ` ${t('fav.addAfter')}`;
      } else {
        tile.removeAttribute('aria-pressed');
      }
    }
    hint.textContent = t('fav.hint');
    label.textContent = t(editing ? 'fav.done' : 'fav.choose');
    box.classList.toggle('fav-editing', editing);
    screen.classList.toggle('fav-choosing', editing);
    if (focused) ($(`#fav-group [data-fav="${focused}"]`) || source(focused))?.focus({ preventScroll: true });
    layoutTiles();
  }

  function say(text) {
    live.textContent = '';
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => (live.textContent = text), 30); // the same words twice are still read
  }

  /** Star or unstar the game of this tile, say so, and keep the tapped tile where it was on the screen
   *  (a new star can add a row to the section above it). */
  function toggle(tile) {
    const key = tile.dataset.fav;
    const inMine = !!tile.closest('#fav-group');
    const y = tile.getBoundingClientRect().top;
    const before = store.loadFavorites();
    const list = toggleFavorite(before, key);
    if (list.length === before.length) return; // the list is full (FAV_MAX): nothing changed, nothing to say
    store.saveFavorites(list);
    const on = list.includes(key);
    if (on && !pinned.includes(key)) pinned = [...pinned, key];
    render();
    const again = (inMine && $(`#fav-group [data-fav="${key}"]`)) || source(key);
    if (again) {
      screen.scrollTop += again.getBoundingClientRect().top - y;
      again.focus({ preventScroll: true });
    }
    say(t(on ? 'fav.added' : 'fav.removed', { name: nameOf(key) }));
  }

  function setEditing(on) {
    if (editing === on) return;
    editing = on;
    pinned = on ? store.loadFavorites() : [];
    if (on) clearOpening(); // a game tapped just before (its code still loading) does not open over the choosing
    else {
      clearTimeout(sayTimer);
      live.textContent = '';
    }
    bar.classList.toggle('editing', on);
    hint.hidden = !on;
    button.classList.toggle('primary', on);
    button.classList.toggle('secondary', !on);
    render();
    if (on) say(t('fav.hint'));
  }

  /** Klaar (the button, Escape or the Android back): back to the top, where Mijn spelletjes now shows
   *  what was chosen and the button (with the focus) is on screen again. */
  function end() {
    if (!editing) return;
    setEditing(false);
    screen.scrollTop = 0;
    button.focus({ preventScroll: true }); // the button is on screen again at the top: the focus goes there, never to a tile far below
    onEnd();
  }

  button.addEventListener('click', () => {
    if (starting()) return;
    tap();
    if (editing) end();
    else setEditing(true);
  });
  // while choosing, a tap on a tile stars it and never opens the game (before main.js's own listener)
  box.addEventListener(
    'click',
    (e) => {
      if (!editing) return;
      const tile = e.target.closest('.tile[data-fav]');
      if (!tile || starting()) return;
      e.stopImmediatePropagation();
      tap();
      toggle(tile);
    },
    true,
  );
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || !editing || currentScreen() !== 'home' || overlayState() !== 'none') return;
    e.preventDefault();
    end();
  });
  // leaving the home screen (the gear, a game) ends choosing
  onShow((name) => {
    if (name !== 'home' && editing) {
      setEditing(false);
      onEnd();
    }
  });
  render();
  return { render, editing: () => editing, end };
}
