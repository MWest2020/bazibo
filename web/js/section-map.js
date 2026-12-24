// The sections of the home screen as data: GROUPS (games.js) and each game's meta.js `group` are the layout with every
// flag off; each entry of LAYOUTS changes that layout while its release flag is on, and only then. Pure, so
// tests/section-map.test.js can check it; main.js (the home screen, a game's colour, Onderdelen op het beginscherm) and
// tools/gen-site.mjs (the website's rows) ask groupOf() and sectionsFor() instead of reading `group` themselves.
//
// The first one (Mark's chat of 24 Dec 2026: "ik denk dat alles met tekennen in bazibo een aparte sectie moet worden?
// niet enkel creatieve?"; release flag 'sectie-tekenen'): a section Tekenen right after Creatief, with everything about
// drawing and colouring in it (Tekenen, Tekenles, Kleurplaten, Verf mengen, and Verbind de puntjes, where the child draws
// the picture and then colours it; Elastiekbord stays in Leren). A later new set of sections (Leren split up, say) is
// one more entry here, a colour in style.css and a mark in main.js (SECTION_MARKS): no new code paths. The sections plan
// of December 2026 (docs/plans/home-sections-2026-12.md, taxonomy.json: Leren into rekenen, taal and wereld, Creatief into
// tekenen, muziek and vrij) is such an entry once Mark chooses: `remove: ['learning', 'creative']`, the new sections with
// `from`, and `fold` where a section can run short (Taal in French: fewer than three tiles, so into Puzzels).
//
// A layout entry:
//   flag      the release flag (release.js) that turns it on
//   sections  new sections: { id, titleKey, after, from, fold }
//               after  the section it stands right behind in the default order (missing: at the end; `first: true`
//                      instead: at the front)
//               from   the sections its games came from: on this device's first start with the layout on, a new section
//                      starts switched off when a parent had switched off every one of them, and in a parent's order
//                      it takes their place (migrateSections)
//               fold   (optional) the section its tiles join while fewer than FOLD_MIN of them show (the language, the
//                      ages a parent chose); its heading is not shown then (foldTargets)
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
    sections: freeze([freeze({ id: 'tekenen', titleKey: 'home.group.tekenen', after: 'creative', from: freeze(['creative']), fold: 'creative' })]),
    games: freeze({ kleuren: 'tekenen', tekenen: 'tekenen', tekenles: 'tekenen', verf: 'tekenen', puntjes: 'tekenen' }),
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
      const at = s.first ? -1 : list.findIndex((g) => g.id === anchor);
      list.splice(s.first ? 0 : at < 0 ? list.length : at + 1, 0, { id: s.id, titleKey: s.titleKey });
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

/** Fewer tiles than this showing in a section with a `fold`, and its tiles join that section (the sections plan's rule). */
export const FOLD_MIN = 3;

/**
 * Which sections fold into which now: `counts` is { section id: tiles that show in it now } for the sections there (a
 * section not in `counts` is not there). A section with a `fold` and 1 to FOLD_MIN - 1 tiles showing goes into its fold,
 * or that one's fold if it folds too, as long as the one it lands in is there (`open(id)`: not switched off by a parent).
 * Returns { id: the section its tiles go to }.
 */
export function foldTargets(counts, on = isOn, layouts = LAYOUTS, open = () => true) {
  const fold = new Map();
  for (const l of activeLayouts(on, layouts)) for (const s of l.sections || []) if (s.fold) fold.set(s.id, s.fold);
  const short = (id) => fold.has(id) && counts[id] > 0 && counts[id] < FOLD_MIN;
  const out = {};
  for (const id of Object.keys(counts)) {
    if (!short(id)) continue;
    let to = fold.get(id);
    const seen = new Set([id]);
    while (to && short(to)) {
      if (seen.has(to)) to = null; // a loop: stays where it is
      else {
        seen.add(to);
        to = fold.get(to);
      }
    }
    if (to && to in counts && !seen.has(to) && open(to)) out[id] = to;
  }
  return out;
}

/**
 * The first start with a layout on: a new section starts switched off when a parent had switched off every section its
 * games came from (Creatief off: Tekenen off too, so nothing turns up that the parent hid). Once per section per device:
 * `met` lists the new sections this device has already started with; a parent who switches one on again later keeps it on.
 * A parent's order (`order`, as stored; empty: the default) gets each new section right where its first old one stands
 * (Leren split in three: the three where Leren was).
 * Returns { hidden, met, order, changed } (new lists; the old ones are not touched).
 */
export function migrateSections({ hidden = [], met = [], order = [] } = {}, on = isOn, layouts = LAYOUTS) {
  const off = Array.isArray(hidden) ? hidden.filter((v) => typeof v === 'string') : [];
  const seen = Array.isArray(met) ? met.filter((v) => typeof v === 'string') : [];
  const list = Array.isArray(order) ? order.filter((v) => typeof v === 'string') : [];
  const placed = new Map(); // an old section -> the last new section put behind it in the parent's order
  let changed = false;
  for (const layout of activeLayouts(on, layouts)) {
    for (const s of layout.sections || []) {
      if (seen.includes(s.id)) continue;
      seen.push(s.id);
      changed = true;
      if (s.from?.length && s.from.every((f) => off.includes(f)) && !off.includes(s.id)) off.push(s.id);
      // a parent's order: the new section where its first old one stands (behind the ones put there before it)
      const old = s.from?.find((f) => list.includes(f));
      if (old && !list.includes(s.id)) {
        list.splice(list.indexOf(placed.get(old) || old) + 1, 0, s.id);
        placed.set(old, s.id);
      }
    }
  }
  return { hidden: off, met: seen, order: list, changed };
}
