// The sections of the home screen as data: GROUPS (games.js) and each game's meta.js `group` are the layout with every
// flag off; each entry of LAYOUTS changes that layout while its release flag is on, and only then. Pure, so
// tests/section-map.test.js can check it; main.js (the home screen, a game's colour, Onderdelen op het beginscherm) and
// tools/gen-site.mjs (the website's rows) ask groupOf() and sectionsFor() instead of reading `group` themselves.
//
// The first one (Mark's chat of 24 Dec 2026: "ik denk dat alles met tekennen in bazibo een aparte sectie moet worden?
// niet enkel creatieve?"; release flag 'sectie-tekenen'): a section Tekenen right after Creatief, with everything about
// drawing and colouring in it (Tekenen, Tekenles, Kleurplaten, Verf mengen, and Verbind de puntjes, where the child draws
// the picture and then colours it; Elastiekbord stays in Leren). A later new set of sections (Leren split up, say) is
// one more entry here, a colour in style.css and a mark in main.js (SECTION_MARKS): no new code paths.
//
// A layout entry:
//   flag      the release flag (release.js) that turns it on
//   sections  new sections: { id, titleKey, after, from }
//               after  the section it stands right behind in the default order (missing: at the end)
//               from   the sections its games came from: on this device's first start with the layout on, a new section
//                      starts switched off when a parent had switched off every one of them (migrateSections)
//   remove    (optional) ids of sections that are no longer there while it is on (their games moved elsewhere)
//   games     game id -> section id, over meta.js `group`
// A later entry wins over an earlier one for the same game. The ids of sections never change meaning (they are kept in
// the save: settings.hiddenSections, settings.sectionOrder, settings.sectionsMet).

import { GROUPS } from './games.js';
import { isOn } from './release.js';

const freeze = (o) => Object.freeze(o);

export const LAYOUTS = freeze([
  freeze({
    flag: 'sectie-tekenen',
    sections: freeze([freeze({ id: 'drawing', titleKey: 'home.group.drawing', after: 'creative', from: freeze(['creative']) })]),
    games: freeze({ kleuren: 'drawing', tekenen: 'drawing', tekenles: 'drawing', verf: 'drawing', puntjes: 'drawing' }),
  }),
]);

/** The layouts that are on now (`on`: release.js isOn, or a stand-in). */
export const activeLayouts = (on = isOn, layouts = LAYOUTS) => layouts.filter((l) => on(l.flag) === true);

/** The sections of the home screen in their default order, as { id, titleKey } (GROUPS with the layouts that are on). */
export function sectionsFor(on = isOn, layouts = LAYOUTS) {
  let list = GROUPS.map((g) => ({ id: g.id, titleKey: g.titleKey }));
  for (const layout of activeLayouts(on, layouts)) {
    const gone = new Set(layout.remove || []);
    list = list.filter((g) => !gone.has(g.id));
    let prev = null;
    for (const s of layout.sections || []) {
      if (list.some((g) => g.id === s.id)) continue;
      // two new sections behind the same one keep their own order
      const anchor = prev && prev.after === s.after ? prev.id : s.after;
      const at = list.findIndex((g) => g.id === anchor);
      list.splice(at < 0 ? list.length : at + 1, 0, { id: s.id, titleKey: s.titleKey });
      prev = s;
    }
  }
  return list;
}

/** The section of game `game` (its meta) now: the last layout that is on and moves it, else its meta.js `group`. */
export function groupOf(game, on = isOn, layouts = LAYOUTS) {
  let group = game?.group;
  for (const layout of activeLayouts(on, layouts)) if (layout.games && Object.prototype.hasOwnProperty.call(layout.games, game?.id)) group = layout.games[game.id];
  return group;
}

/** Every section id any layout can have (a stored choice for one that is not there now stays as it is). */
export const ALL_SECTION_IDS = freeze([...new Set([...GROUPS.map((g) => g.id), ...LAYOUTS.flatMap((l) => (l.sections || []).map((s) => s.id))])]);

/** The flag that shows section `id` (one of a layout), or null (a section of GROUPS). */
export function flagOfSection(id, layouts = LAYOUTS) {
  return layouts.find((l) => (l.sections || []).some((s) => s.id === id))?.flag || null;
}

/**
 * The first start with a layout on: a new section starts switched off when a parent had switched off every section its
 * games came from (Creatief off: Tekenen off too, so nothing turns up that the parent hid). Once per section per device:
 * `met` lists the new sections this device has already started with; a parent who switches one on again later keeps it on.
 * Returns { hidden, met, changed } (new lists; the old ones are not touched).
 */
export function migrateSections({ hidden = [], met = [] } = {}, on = isOn, layouts = LAYOUTS) {
  const off = Array.isArray(hidden) ? hidden.filter((v) => typeof v === 'string') : [];
  const seen = Array.isArray(met) ? met.filter((v) => typeof v === 'string') : [];
  let changed = false;
  for (const layout of activeLayouts(on, layouts)) {
    for (const s of layout.sections || []) {
      if (seen.includes(s.id)) continue;
      seen.push(s.id);
      changed = true;
      if (s.from?.length && s.from.every((f) => off.includes(f)) && !off.includes(s.id)) off.push(s.id);
    }
  }
  return { hidden: off, met: seen, changed };
}
