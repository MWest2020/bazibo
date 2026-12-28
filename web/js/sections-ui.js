// Onderdelen op het beginscherm (sections.js; Mark's mail of 14 Dec 2026: "in instellignen de mogelijkheid hele
// secties aan / uit te zetten voor ouders"). Only main.js calls this, and only while the release flag
// 'ouders-secties' is on: the block in Settings and the screen with the switches are built here, nothing of
// it is in index.html.
//
// Settings › Voor ouders › Onderdelen kiezen asks a grown-up first (the parental gate), then opens a screen with
// one block per section of the home screen (its mark, its name, the games in it, Aan / Uit). A switch takes effect
// at once and is kept on this device. The last section that shows cannot be switched off: its Uit says so in a
// calm line instead.
//
// Volgorde (flag 'ouders-volgorde'; Mark's chat of 24 Dec 2026: "en kan een ouder de sectie al ordenen?"): each block gets
// Omhoog / Omlaag (real buttons, 48 px, a name that says which section; the first one's Omhoog and the last one's Omlaag
// are quiet), and under the blocks Standaardvolgorde. A move takes effect at once, is kept on this device and is said
// in the live region ("Tekenen staat nu op plek 3 van 7."); the focus stays on the button that was pressed.

import { canHide, canMove, isDefaultOrder, moveSection, orderedSections, placeSection, readHidden, setSection, shownSections } from './sections.js';
import { markTest } from './release.js';
import { BANDS, bandOn, readAges, setBand } from './ages.js';

/**
 * deps: $, t, store (loadHiddenSections, saveHiddenSections), groups (SECTIONS of main.js: { id, titleKey } in the default
 * order), known (optional: every section id a stored choice may name, section-map.js ALL_SECTION_IDS), present() (the ids of
 * the sections the home screen has now, in order), namesOf(id) (the names of its tiles now), markOf(id) (its mark, an SVG
 * string), askParent, hideOverlay, show, tap, starting, onShow, onChange(hidden) (the home screen again).
 * onlyFree (optional, only with the flag 'ouders-gratis'): { get(), set(on), hidden() }, Alleen gratis spellen (#407): a
 * block under the sections with Aan / Uit, hidden while hidden() (the full version owned).
 * ages (optional, only with the flag 'ouders-leeftijd'): { get(), set(list) }, Leeftijden (ages.js): a block under the
 * sections with one toggle per age band (3-5, 6-7, 8 and up), at least one on.
 * order (optional, only with the flag 'ouders-volgorde'): { get(), set(list), flag, mine }, the order a parent chose (sections.js);
 *   `mine`: Mijn spelletjes is on the home screen (its line "stays on top" is said only then).
 * kept (optional): { groups(), show(from) }, the games kept hidden because a parent had switched their old section off
 * before they moved (section-map.js migrateSections hiddenGames; the review of #560): a note per old section with its
 * games and Ook tonen. Switching the section they are in now off and on again shows them too (main.js sectionsStore).
 * games (optional, only with the flag 'ouders-spellen'; Mark's mail of 26 Dec 2026: "een spelletje wel of niet te tonen"):
 *   { flag, list(id) -> [{ id, name, off }] (the games of section `id` now), set(id, on) -> false when refused (the last
 *   game that shows), reset() (Alles tonen), anyOff(), last(), showsIn(section) (whether a game of it is not switched
 *   off) }: each section's block opens a list of its games with Aan / Uit.
 * Returns { hidden(): the list now, order(): the stored order (null without the flag), render }.
 */
export function setupSections(deps) {
  const { $, t, store, groups, present, namesOf, markOf, askParent, hideOverlay, show, tap, starting, onShow, onChange, onlyFree = null, ages = null, order = null, kept = null, games = null } = deps;
  // Section `id` may go off only while another section that is on still shows a game: with single games (games.showsIn)
  // a section whose games are all switched off does not count, so the last section that really shows games keeps its
  // Aan (the review before live, bz-golive46: else every switched-off game came back while Onderdelen said Uit)
  const hideable = (ids, hidden, id) => canHide(ids, hidden, id) && (!games?.showsIn || shownSections(ids, hidden).some((other) => other !== id && games.showsIn(other)));
  const known = deps.known || groups.map((g) => g.id);
  // read from the save every time (never a copy): a save read late (storage.js adopt) is the truth at once
  const current = () => readHidden(store.loadHiddenSections(), known);

  // Settings: the block with its button (the tiles of 'instellingen-tegels' press it, settings-tiles.js)
  const block = document.createElement('div');
  block.className = 'setting';
  block.id = 'setting-sections';
  const head = document.createElement('h3');
  const text = document.createElement('p');
  text.className = 'setting-text';
  const open = document.createElement('button');
  open.type = 'button';
  open.id = 'btn-sections';
  open.className = 'btn secondary wide';
  block.append(head, text, open);
  ($('#setting-parents') || $('#btn-about').closest('.setting')).after(block);

  // the screen with the switches
  const screen = document.createElement('section');
  screen.id = 'screen-sections';
  screen.className = 'screen';
  const bar = document.createElement('header');
  bar.className = 'bar';
  const back = document.createElement('button');
  back.className = 'btn icon';
  back.type = 'button';
  back.dataset.go = 'settings';
  back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const title = document.createElement('h2');
  title.id = 'sections-title';
  const spacer = document.createElement('span');
  spacer.className = 'bar-spacer';
  bar.append(back, title, spacer);
  screen.setAttribute('aria-labelledby', title.id);
  const scroll = document.createElement('div');
  scroll.className = 'settings-scroll sections-scroll';
  const lead = document.createElement('p');
  lead.className = 'sections-lead';
  const list = document.createElement('div');
  list.className = 'sections-list';
  // a list (a screen reader says "1 of 11"); with Volgorde each block also shows its number (Mark's mail of 24 Dec 2026,
  // 19:30: "voor de ouders een drag en drop, of in elk geval een nummering")
  list.setAttribute('role', 'list');
  const note = document.createElement('p');
  note.className = 'sections-note';
  note.id = 'sections-note';
  // what a tap on the quiet Uit says again, for a screen reader (the line under the section stays as it is)
  const say = document.createElement('p');
  say.className = 'sections-say';
  say.setAttribute('aria-live', 'polite');
  let sayTimer = 0;
  // Alleen gratis spellen (#407, flag 'ouders-gratis'): one more block, only when main.js passed it
  const free = onlyFree ? document.createElement('div') : null;
  if (free) {
    free.className = 'setting sections-free';
    free.id = 'sections-free';
  }
  // Leeftijden (flag 'ouders-leeftijd'): one more block, only when main.js passed it
  const agesBox = ages ? document.createElement('div') : null;
  if (agesBox) {
    agesBox.className = 'setting sections-ages';
    agesBox.id = 'sections-ages';
  }
  // Volgorde (flag 'ouders-volgorde'): a line under the lead, and Standaardvolgorde under the blocks
  const orderText = order ? document.createElement('p') : null;
  const orderBox = order ? document.createElement('div') : null;
  const reset = order ? document.createElement('button') : null;
  if (order) {
    orderText.className = 'sections-lead sections-order-text';
    orderText.id = 'sections-order-text';
    orderBox.className = 'sections-order-reset';
    reset.type = 'button';
    reset.id = 'btn-sections-order-reset';
    reset.className = 'btn secondary wide';
    orderBox.append(reset);
    markTest(orderText, order.flag);
    markTest(orderBox, order.flag);
  }
  // the games kept hidden since an "off" of before: one note per old section, above the blocks
  const keptBox = kept ? document.createElement('div') : null;
  if (keptBox) {
    keptBox.className = 'sections-kept';
    keptBox.id = 'sections-kept';
  }
  // single games (flag 'ouders-spellen'): the sections whose list of games is open, a line under the lead, Alles tonen
  const openGames = new Set();
  const gamesText = games ? document.createElement('p') : null;
  const gamesBox = games ? document.createElement('div') : null;
  const gamesReset = games ? document.createElement('button') : null;
  if (games) {
    gamesText.className = 'sections-lead sections-games-text';
    gamesText.id = 'sections-games-text';
    gamesBox.className = 'sections-games-reset';
    gamesReset.type = 'button';
    gamesReset.id = 'btn-sections-games-reset';
    gamesReset.className = 'btn secondary wide';
    gamesBox.append(gamesReset);
    markTest(gamesText, games.flag);
    markTest(gamesBox, games.flag);
  }
  scroll.append(lead, ...(games ? [gamesText] : []), ...(order ? [orderText] : []), ...(keptBox ? [keptBox] : []), list, ...(order ? [orderBox] : []), ...(games ? [gamesBox] : []), ...(agesBox ? [agesBox] : []), ...(free ? [free] : []), say);
  screen.append(bar, scroll);
  $('#screen-settings').after(screen);

  /** A line for screen readers in the live region (said again when it is the same). */
  function announce(text) {
    say.textContent = '';
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => (say.textContent = text), 30);
  }

  // six dots, the usual sign of a handle that drags
  const GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    [7, 12, 17].map((y) => `<circle cx="9" cy="${y}" r="1.9" fill="currentColor"/><circle cx="15" cy="${y}" r="1.9" fill="currentColor"/>`).join('') + '</svg>';
  const ARROW = {
    up: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 15l7-7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  /** One block per section the home screen has now: mark, name, the games in it, Aan / Uit (and with Volgorde, in the
   *  parent's order, Omhoog / Omlaag). */
  function render() {
    head.textContent = t('sections.title');
    text.textContent = t('sections.text');
    open.textContent = t('sections.open');
    back.setAttribute('aria-label', t('common.back'));
    title.textContent = t('sections.title');
    lead.textContent = t('sections.lead');
    const ids = present();
    const hidden = current();
    const shown = shownSections(ids, hidden);
    const stored = order ? order.get() : [];
    const rows = order ? orderedSections(ids, stored) : ids;
    list.replaceChildren();
    note.remove();
    if (games) {
      gamesText.textContent = t('sections.games.text');
      gamesReset.textContent = t('sections.games.reset');
      if (games.anyOff()) gamesReset.removeAttribute('aria-disabled');
      else gamesReset.setAttribute('aria-disabled', 'true'); // nothing switched off: quiet, still focusable
    }
    if (order) {
      // the line about Mijn spelletjes only while it is there (flag 'home-mijn-spelletjes'; a kill takes the section away)
      orderText.textContent = order.mine ? `${t('sections.order.text')} ${t('sections.order.mine')}` : t('sections.order.text');
      reset.textContent = t('sections.order.reset');
      // the default order already: nothing to do (quiet, still focusable)
      if (isDefaultOrder(ids, stored)) reset.setAttribute('aria-disabled', 'true');
      else reset.removeAttribute('aria-disabled');
    }
    rows.forEach((id, place) => {
      const group = groups.find((g) => g.id === id);
      const row = document.createElement('div');
      row.className = 'setting sections-row';
      row.setAttribute('role', 'listitem');
      row.dataset.section = id;
      row.dataset.group = id;
      const top = document.createElement('div');
      top.className = 'sections-head';
      if (order) {
        // the grip to drag the block by (a pointer only; the keyboard and a screen reader use Omhoog / Omlaag)
        const grip = document.createElement('span');
        grip.className = 'sections-grip';
        grip.dataset.grip = id;
        grip.setAttribute('aria-hidden', 'true');
        grip.innerHTML = GRIP;
        const num = document.createElement('span');
        num.className = 'sections-num';
        num.setAttribute('aria-hidden', 'true');
        num.textContent = String(place + 1);
        markTest(grip, order.flag);
        top.append(grip, num);
      }
      const mark = document.createElement('span');
      mark.className = 'group-mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.innerHTML = markOf(id);
      const name = document.createElement('h3');
      name.id = `sections-name-${id}`;
      name.textContent = t(group.titleKey);
      top.append(mark, name);
      if (order) {
        const moves = document.createElement('div');
        moves.className = 'sections-move';
        for (const [dir, by] of [['up', -1], ['down', 1]]) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn icon sections-move-btn';
          b.dataset.move = dir;
          b.innerHTML = ARROW[dir];
          b.setAttribute('aria-label', t(`sections.order.${dir}`, { name: t(group.titleKey) }));
          if (!canMove(ids, stored, id, by)) b.setAttribute('aria-disabled', 'true');
          moves.append(b);
        }
        markTest(moves, order.flag);
        top.classList.add('sections-head-moves');
        top.append(moves);
      }
      const count = document.createElement('p');
      count.className = 'setting-text';
      count.textContent = namesOf(id).join(', ');
      const seg = document.createElement('div');
      seg.className = 'seg';
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-labelledby', name.id);
      const on = shown.includes(id);
      for (const [key, value] of [['settings.on', true], ['settings.off', false]]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'seg-btn';
        b.dataset.sectionOn = String(value);
        b.textContent = t(key);
        b.setAttribute('aria-pressed', String(on === value));
        // the last section that shows: its Uit cannot be pressed, and says why (aria-describedby)
        if (!value && on && !hideable(ids, hidden, id)) {
          b.setAttribute('aria-disabled', 'true');
          b.setAttribute('aria-describedby', note.id);
        }
        seg.append(b);
      }
      row.append(top, count, seg);
      if (games) row.append(...gamesOf(id, group));
      // the last section that shows: the line why its Uit is quiet stands right under it (and is its description)
      if (on && !hideable(ids, hidden, id)) {
        note.textContent = t('sections.last');
        row.append(note);
      }
      list.append(row);
    });
    if (agesBox) renderAges();
    if (free) renderFree();
    if (keptBox) renderKept();
  }

  /** A section's games (flag 'ouders-spellen'): a button that opens or closes the list, and the list, each game with its
   *  name and Aan / Uit. A game switched off says so in the button's line ("2 uit"). */
  function gamesOf(id, group) {
    const all = games.list(id);
    const offN = all.filter((g) => g.off).length;
    const open = openGames.has(id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn secondary sections-games-btn';
    btn.dataset.gamesOpen = id;
    btn.id = `sections-games-btn-${id}`;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-controls', `sections-games-${id}`);
    btn.textContent = offN ? t('sections.games.openOff', { n: offN }) : t('sections.games.open');
    btn.setAttribute('aria-describedby', `sections-name-${id}`); // the section's name (its heading) says whose games
    markTest(btn, games.flag);
    const box = document.createElement('div');
    box.className = 'sections-games';
    box.id = `sections-games-${id}`;
    box.setAttribute('role', 'list');
    box.hidden = !open;
    markTest(box, games.flag);
    if (open) {
      for (const g of all) {
        const item = document.createElement('div');
        item.className = 'sections-game';
        item.setAttribute('role', 'listitem');
        item.dataset.game = g.id;
        const name = document.createElement('span');
        name.className = 'sections-game-name';
        name.id = `sections-game-name-${g.id}`;
        name.textContent = g.name;
        const seg = document.createElement('div');
        seg.className = 'seg sections-game-seg';
        seg.setAttribute('role', 'group');
        seg.setAttribute('aria-labelledby', name.id);
        const isLast = !g.off && games.last?.() === g.id;
        const why = isLast ? document.createElement('p') : null;
        if (why) {
          why.className = 'sections-note';
          why.id = `sections-game-last-${g.id}`;
          why.textContent = t('sections.games.last');
        }
        for (const [key, value] of [['settings.on', true], ['settings.off', false]]) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'seg-btn';
          b.dataset.gameOn = String(value);
          b.textContent = t(key);
          b.setAttribute('aria-pressed', String(!g.off === value));
          // the last game that shows: its Uit cannot be pressed, and the line under it says why
          if (!value && why) {
            b.setAttribute('aria-disabled', 'true');
            b.setAttribute('aria-describedby', why.id);
          }
          seg.append(b);
        }
        item.append(name, seg, ...(why ? [why] : []));
        box.append(item);
      }
    }
    return [btn, box];
  }
  list.addEventListener('click', (e) => {
    if (!games || starting()) return;
    const opener = e.target.closest('[data-games-open]');
    if (opener) {
      tap();
      const id = opener.dataset.gamesOpen;
      if (openGames.has(id)) openGames.delete(id);
      else openGames.add(id);
      render();
      list.querySelector(`[data-games-open="${id}"]`)?.focus({ preventScroll: true });
      return;
    }
    const b = e.target.closest('[data-game-on]');
    if (!b) return;
    tap();
    const game = b.closest('[data-game]').dataset.game;
    const on = b.dataset.gameOn === 'true';
    if (b.getAttribute('aria-pressed') === 'true') return;
    if (b.getAttribute('aria-disabled') === 'true') {
      announce(t('sections.games.last'));
      return;
    }
    const name = b.closest('[data-game]').querySelector('.sections-game-name').textContent;
    if (games.set(game, on) === false) {
      announce(t('sections.games.last'));
      return;
    }
    // the home screen first, then the list: games.last() reads the tiles as they are after the change (the review
    // before live, bz-golive46: else a game's Uit stayed quiet after another game came back)
    onChange(current());
    render();
    list.querySelector(`[data-game="${game}"] [data-game-on="${on}"]`)?.focus({ preventScroll: true });
    announce(t(on ? 'sections.games.shown' : 'sections.games.hidden', { name }));
  });
  gamesReset?.addEventListener('click', () => {
    if (starting()) return;
    tap();
    if (gamesReset.getAttribute('aria-disabled') === 'true') return;
    games.reset();
    onChange(current());
    render();
    gamesReset.focus({ preventScroll: true });
    announce(t('sections.games.resetDone'));
  });

  /** The games kept hidden: per old section a line with their names and Ook tonen (nothing when there are none). */
  function renderKept() {
    const rows = kept.groups();
    keptBox.hidden = !rows.length;
    keptBox.replaceChildren(...rows.map((r) => {
      const row = document.createElement('div');
      row.className = 'setting sections-kept-row';
      row.dataset.kept = r.from;
      const text = document.createElement('p');
      text.className = 'setting-text';
      text.id = `sections-kept-${r.from}`;
      text.textContent = t('sections.kept.text', { name: r.title, games: r.games.join(', ') });
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn secondary';
      b.dataset.keptShow = r.from;
      b.textContent = t('sections.kept.show');
      b.setAttribute('aria-describedby', text.id);
      row.append(text, b);
      return row;
    }));
  }
  keptBox?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-kept-show]');
    if (!b || starting()) return;
    tap();
    kept.show(b.dataset.keptShow);
    onChange(current());
    render();
    announce(t('sections.kept.shown'));
    (keptBox.querySelector('[data-kept-show]') || list.querySelector('button'))?.focus({ preventScroll: true });
  });

  /** Leeftijden: its name, what it does, a toggle per band; the last band on is quiet and says why. */
  function renderAges() {
    const name = document.createElement('h3');
    name.id = 'sections-ages-name';
    name.textContent = t('sections.ages.title');
    const text = document.createElement('p');
    text.className = 'setting-text';
    text.textContent = t('sections.ages.text');
    const seg = document.createElement('div');
    seg.className = 'seg sections-ages-seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-labelledby', name.id);
    const chosen = readAges(ages.get());
    const onCount = BANDS.filter((b) => bandOn(chosen, b.id)).length;
    const last = document.createElement('p');
    last.className = 'sections-note';
    last.id = 'sections-ages-last';
    for (const band of BANDS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg-btn';
      b.dataset.band = band.id;
      b.textContent = t(`sections.ages.band.${band.id}`);
      const on = bandOn(chosen, band.id);
      b.setAttribute('aria-pressed', String(on));
      if (on && onCount === 1) {
        b.setAttribute('aria-disabled', 'true');
        b.setAttribute('aria-describedby', last.id);
        last.textContent = t('sections.ages.last');
      }
      seg.append(b);
    }
    agesBox.replaceChildren(name, text, seg, ...(last.textContent ? [last] : []));
  }
  agesBox?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-band]');
    if (!b || starting()) return;
    tap();
    const id = b.dataset.band;
    if (b.getAttribute('aria-disabled') === 'true') {
      say.textContent = '';
      clearTimeout(sayTimer);
      sayTimer = setTimeout(() => (say.textContent = t('sections.ages.last')), 30);
      return;
    }
    const before = readAges(ages.get());
    const next = setBand(before, id, b.getAttribute('aria-pressed') !== 'true');
    if (next.join() === before.join()) return;
    ages.set(next);
    render(); // the sections' game lists and the last section's guard follow the ages too
    agesBox.querySelector(`[data-band="${id}"]`)?.focus({ preventScroll: true });
  });

  /** Alleen gratis spellen: its name, what it does, Aan / Uit. */
  function renderFree() {
    // the full version owned: nothing is locked, so nothing to hide (and nothing to buy)
    free.hidden = !!onlyFree.hidden?.();
    if (free.hidden) return free.replaceChildren();
    const name = document.createElement('h3');
    name.id = 'sections-free-name';
    name.textContent = t('sections.free.title');
    const text = document.createElement('p');
    text.className = 'setting-text';
    text.textContent = t('sections.free.text');
    const seg = document.createElement('div');
    seg.className = 'seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-labelledby', name.id);
    const on = onlyFree.get();
    for (const [key, value] of [['settings.on', true], ['settings.off', false]]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg-btn';
      b.dataset.freeOn = String(value);
      b.textContent = t(key);
      b.setAttribute('aria-pressed', String(on === value));
      seg.append(b);
    }
    free.replaceChildren(name, text, seg);
  }
  free?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-free-on]');
    if (!b || starting()) return;
    tap();
    const on = b.dataset.freeOn === 'true';
    if (on === onlyFree.get()) return;
    onlyFree.set(on);
    renderFree();
    free.querySelector(`[data-free-on="${on}"]`)?.focus({ preventScroll: true });
  });

  list.addEventListener('click', (e) => {
    const m = e.target.closest('[data-move]');
    if (m && order) {
      if (starting()) return;
      tap();
      if (m.getAttribute('aria-disabled') === 'true') return;
      const id = m.closest('[data-section]').dataset.section;
      const dir = m.dataset.move;
      const ids = present();
      const next = moveSection(ids, order.get(), id, dir === 'up' ? -1 : 1);
      order.set(next);
      render();
      const now = orderedSections(ids, next);
      const group = groups.find((g) => g.id === id);
      // the focus stays on the button pressed (quiet now at the top or the bottom, still focusable)
      list.querySelector(`[data-section="${id}"] [data-move="${dir}"]`)?.focus({ preventScroll: false });
      announce(t('sections.order.moved', { name: t(group.titleKey), n: now.indexOf(id) + 1, total: now.length }));
      onChange(current());
      return;
    }
    const b = e.target.closest('[data-section-on]');
    if (!b || starting()) return;
    tap();
    const id = b.closest('[data-section]').dataset.section;
    const on = b.dataset.sectionOn === 'true';
    const ids = present();
    if (!on && b.getAttribute('aria-disabled') === 'true') {
      // said again (the live region), next to the section
      say.textContent = '';
      clearTimeout(sayTimer);
      sayTimer = setTimeout(() => (say.textContent = t('sections.last')), 30);
      return;
    }
    const hidden = current();
    if (!on && !hideable(ids, hidden, id)) return;
    const next = setSection(ids, hidden, id, on);
    if (next.join() === hidden.join()) return;
    store.saveHiddenSections(next, known);
    // the home screen first, then the blocks: games.last() reads the tiles as they are after the change (bz-golive46)
    onChange(next);
    render();
    list.querySelector(`[data-section="${id}"] [data-section-on="${on}"]`)?.focus({ preventScroll: true });
  });

  // drag and drop by the grip (pointer events: a finger, a mouse, a pen): the block follows the pointer through the
  // list, the page scrolls near its top and bottom edge, and on letting go the order is stored and said (as Omhoog does)
  let drag = null;
  function scroller() {
    for (let el = list.parentElement; el; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) return el;
    }
    return document.scrollingElement || document.documentElement;
  }
  function dragTo(y) {
    const rows = [...list.children].filter((el) => el.dataset.section);
    const others = rows.filter((el) => el !== drag.row);
    // the first block whose middle is below the pointer: the dragged one goes before it
    const next = others.find((el) => {
      const r = el.getBoundingClientRect();
      return y < r.top + r.height / 2;
    });
    if (next !== drag.row.nextElementSibling || (!next && list.lastElementChild !== drag.row)) {
      if (next) list.insertBefore(drag.row, next);
      else list.append(drag.row);
      [...list.children].filter((el) => el.dataset.section).forEach((el, i) => {
        const n = el.querySelector('.sections-num');
        if (n) n.textContent = String(i + 1);
      });
    }
  }
  function autoScroll() {
    if (!drag) return;
    const box = drag.scroll;
    const r = box === document.scrollingElement || box === document.documentElement ? { top: 0, bottom: window.innerHeight } : box.getBoundingClientRect();
    const edge = 72;
    let by = 0;
    // faster the nearer the edge (at most 40 px a frame): eleven blocks are a few screens on a phone
    if (drag.y < r.top + edge) by = -Math.min(40, Math.ceil((r.top + edge - drag.y) / 3));
    else if (drag.y > r.bottom - edge) by = Math.min(40, Math.ceil((drag.y - (r.bottom - edge)) / 3));
    if (by) {
      box.scrollTop += by;
      dragTo(drag.y);
    }
    drag.frame = requestAnimationFrame(autoScroll);
  }
  function endDrag(keep) {
    if (!drag) return;
    const { id, row, frame, before } = drag;
    cancelAnimationFrame(frame);
    row.classList.remove('sections-dragging');
    list.classList.remove('sections-list-dragging');
    drag = null;
    const ids = present();
    const now = [...list.children].map((el) => el.dataset.section).filter(Boolean);
    const to = now.indexOf(id);
    if (!keep || to === before) return render();
    const next = placeSection(ids, order.get(), id, to);
    order.set(next);
    render();
    const placed = orderedSections(ids, next);
    const group = groups.find((g) => g.id === id);
    list.querySelector(`[data-section="${id}"] [data-move="up"]`)?.focus({ preventScroll: true });
    announce(t('sections.order.moved', { name: t(group.titleKey), n: placed.indexOf(id) + 1, total: placed.length }));
    onChange(current());
  }
  list.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('[data-grip]');
    if (!grip || !order || drag || starting() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    const row = grip.closest('[data-section]');
    const rows = [...list.children].filter((el) => el.dataset.section);
    drag = { id: row.dataset.section, row, y: e.clientY, before: rows.indexOf(row), scroll: scroller(), frame: 0, pointer: e.pointerId };
    // on the window, not by pointer capture: moving the block in the list would end a capture
    window.addEventListener('pointermove', onDragMove, { passive: false });
    window.addEventListener('pointerup', onDragUp);
    window.addEventListener('pointercancel', onDragCancel);
    row.classList.add('sections-dragging');
    list.classList.add('sections-list-dragging');
    drag.frame = requestAnimationFrame(autoScroll);
  });
  function onDragMove(e) {
    if (!drag || e.pointerId !== drag.pointer) return;
    e.preventDefault();
    drag.y = e.clientY;
    dragTo(e.clientY);
  }
  function stopListening() {
    window.removeEventListener('pointermove', onDragMove);
    window.removeEventListener('pointerup', onDragUp);
    window.removeEventListener('pointercancel', onDragCancel);
  }
  function onDragUp(e) {
    if (!drag || e.pointerId !== drag.pointer) return;
    stopListening();
    endDrag(true);
  }
  function onDragCancel(e) {
    if (!drag || e.pointerId !== drag.pointer) return;
    stopListening();
    endDrag(false);
  }

  reset?.addEventListener('click', () => {
    if (starting()) return;
    tap();
    if (reset.getAttribute('aria-disabled') === 'true') return;
    order.set([]);
    render();
    reset.focus({ preventScroll: true });
    announce(t('sections.order.resetDone'));
    onChange(current());
  });

  open.addEventListener('click', () => {
    if (starting()) return;
    tap();
    askParent(() => {
      hideOverlay();
      show('sections');
    });
  });
  onShow((name) => {
    if (name === 'sections' || name === 'settings') render();
  });
  render();
  return { hidden: current, order: order ? () => order.get() : null, render };
}
