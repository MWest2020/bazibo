// The sections of the home screen as data: GROUPS (games.js) and each game's meta.js `group` are the layout with every
// flag off; each entry of LAYOUTS changes that layout while its release flag is on, and only then. Pure, so
// tests/section-map.test.js can check it; main.js (the home screen, a game's colour, Onderdelen op het beginscherm) and
// tools/gen-site.mjs (the website's rows) ask groupOf() and sectionsFor() instead of reading `group` themselves.
//
// The first one (Mark's chat of 24 Dec 2026: "ik denk dat alles met tekennen in bazibo een aparte sectie moet worden?
// niet enkel creatieve?"; release flag 'sectie-tekenen'): a section Tekenen right after Creatief, with everything about
// drawing and colouring in it (Tekenen, Tekenles, Kleurplaten, Verf mengen, and Verbind de puntjes, where the child draws
// the picture and then colours it; Elastiekbord stays in Leren). A later new set of sections (Leren split up, say) is
// one more entry here, a colour in style.css and a mark (main.js SECTION_MARKS, section-marks.js): no new code paths. The
// sections plan of December 2026 (docs/plans/home-sections-2026-12.md, taxonomy.json) is the second entry, 'secties-v2'.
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
//   supersedes (optional) flags of earlier layouts that are out while this one is on (activeLayouts)
//   order     (optional) the default order of the sections while it is on (sectionsFor)
//   ordered   (optional) true: `games` is in tile order, and the tiles follow it (orderGames)
//   games     game id -> section id, over meta.js `group`
// A later entry wins over an earlier one for the same game. The ids of sections never change meaning (they are kept in
// the save: settings.hiddenSections, settings.sectionOrder, settings.sectionsMet).

import { GAMES, GROUPS } from './games.js';
import { isOn } from './release.js';

const freeze = (o) => Object.freeze(o);

export const LAYOUTS = freeze([
  freeze({
    flag: 'sectie-tekenen',
    sections: freeze([freeze({ id: 'tekenen', titleKey: 'home.group.tekenen', after: 'creative', from: freeze(['creative']), fold: 'creative' })]),
    games: freeze({ kleuren: 'tekenen', tekenen: 'tekenen', tekenles: 'tekenen', verf: 'tekenen', puntjes: 'tekenen' }),
  }),
  // The eleven sections of the sections plan of December 2026 (docs/plans/home-sections-2026-12.md, the recommended
  // option; Mark's mail of 24 Dec 2026, 17:03: "Akkoord. Top!"; release flag 'secties-v2'). Leren becomes Rekenen, Taal
  // and Wereld, Creatief becomes Tekenen, Muziek and Vrij spelen, and Dit ben ik is new (Gevoelens from Leren,
  // Beweegdisco from Actie, Papegaai and Lachspiegel from Creatief). Every game is named here, in its tile order
  // (docs/design/mockups-2026-12-sections/taxonomy.json, tests/section-map.test.js holds the two equal). It supersedes
  // 'sectie-tekenen': with both on, Tekenen is this layout's (behind Bordspellen, with Muziek and Vrij spelen after it).
  freeze({
    flag: 'secties-v2',
    supersedes: freeze(['sectie-tekenen']),
    remove: freeze(['learning', 'creative']),
    // the default order, Mark's (mail of 25 Dec 2026, 00:05: "mijn spelletjes, tekenen, puzzels, rekenen, taal, boekenplank,
    // dit ben ik, wereld, muziek, vrij spel en actie standaard"; Bordspellen, which he did not name, right before Actie)
    order: freeze(['tekenen', 'puzzles', 'rekenen', 'taal', 'books', 'ik', 'wereld', 'muziek', 'vrij', 'board', 'action']),
    ordered: true,
    sections: freeze([
      freeze({ id: 'rekenen', titleKey: 'home.group.rekenen', first: true, from: freeze(['learning']) }),
      freeze({ id: 'taal', titleKey: 'home.group.taal', after: 'rekenen', from: freeze(['learning']), fold: 'puzzles' }),
      freeze({ id: 'wereld', titleKey: 'home.group.wereld', after: 'taal', from: freeze(['learning']) }),
      freeze({ id: 'ik', titleKey: 'home.group.ik', after: 'wereld', from: freeze(['learning', 'creative', 'action']), fold: 'vrij' }),
      freeze({ id: 'tekenen', titleKey: 'home.group.tekenen', after: 'board', from: freeze(['creative']) }),
      freeze({ id: 'muziek', titleKey: 'home.group.muziek', after: 'tekenen', from: freeze(['creative']) }),
      freeze({ id: 'vrij', titleKey: 'home.group.vrij', after: 'muziek', from: freeze(['creative']) }),
    ]),
    games: freeze({
    // rekenen
    klok: 'rekenen', kangoeroe: 'rekenen', tafels: 'rekenen', winkel: 'rekenen', kralen: 'rekenen', eieren: 'rekenen', codeer: 'rekenen',
    // taal
    letters: 'taal', doolhof: 'taal', woordzoeker: 'taal', zweeds: 'taal',
    // wereld
    kaart: 'wereld', planeten: 'wereld', afval: 'wereld', keuken: 'wereld', voeren: 'wereld', moestuin: 'wereld', geluiden: 'wereld',
    // ik
    gevoelens: 'ik', beweeg: 'ik', papegaai: 'ik', lachspiegel: 'ik',
    // books
    verhalen: 'books', weetjes: 'books', uitleg: 'books', reis: 'books', // Verhaalreis's picture books: Mark, 28 Dec 2026, "story trip on bookshelf imho"
    // puzzles
    legpuzzel: 'puzzles', memory: 'puzzles', stapeltjes: 'puzzles', wiebijwie: 'puzzles', verstop: 'puzzles', verschillen: 'puzzles', schuif: 'puzzles', elastiek: 'puzzles', kermis: 'puzzles', picturedoku: 'puzzles', treintje: 'puzzles', trekker: 'puzzles', mollen: 'puzzles', schenken: 'puzzles', groei: 'puzzles', dogudoku: 'puzzles',
    // board
    vier: 'board', dammen: 'board', baghchal: 'board', kamertje: 'board', schaak: 'board', ganzen: 'board', pachisi: 'board', kwartet: 'board', sps: 'board',
    // tekenen
    tekenen: 'tekenen', tekenles: 'tekenen', kleuren: 'tekenen', verf: 'tekenen', puntjes: 'tekenen',
    // muziek
    piano: 'muziek', xylofoon: 'muziek', drums: 'muziek', dj: 'muziek', disco: 'muziek',
    // vrij
    aankleden: 'vrij', speelplek: 'vrij', tuintje: 'vrij', rusttafel: 'vrij',
    // action
    blokken: 'action', bubbels: 'action', glijhockey: 'action', flipperkast: 'action', slang: 'action', kleurvanger: 'action',
    }),
  }),
  // Buitenspelen (release flag 'sectie-buitenspelen', 'test'): a dedicated section after Actie for screen-free outdoor
  // games driven by big high-contrast colours and acoustic cues from a single bench-rested or parent-held device.
  freeze({
    flag: 'sectie-buitenspelen',
    sections: freeze([freeze({ id: 'buiten', titleKey: 'home.group.buiten', after: 'action', from: freeze(['action']) })]),
    games: freeze({ kleurvanger: 'buiten' }),
  }),
]);

/** The layouts that are on now (`on`: release.js isOn, or a stand-in). */
export function activeLayouts(on = isOn, layouts = LAYOUTS) {
  const live = layouts.filter((l) => on(l.flag) === true);
  // a layout that is on puts out the ones it supersedes ('secties-v2' brings its own Tekenen)
  const gone = new Set(live.flatMap((l) => l.supersedes || []));
  return live.filter((l) => !gone.has(l.flag));
}

/** The games (their metas) in the order of their tiles now: the order of the last layout that is on and `ordered`
 *  (its `games` in tile order), else as given (GAMES order). A game it does not name keeps its place behind them. */
export function orderGames(games, on = isOn, layouts = LAYOUTS) {
  const layout = activeLayouts(on, layouts).filter((l) => l.ordered && l.games).at(-1);
  if (!layout) return [...games];
  const ids = Object.keys(layout.games);
  const rank = (g) => (ids.includes(g?.id) ? ids.indexOf(g.id) : ids.length);
  return games.map((g, i) => [g, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([g]) => g);
}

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
    // a layout with a default order of its own: the sections in that order (one it does not name keeps its place behind)
    if (layout.order) {
      const rank = (id) => (layout.order.includes(id) ? layout.order.indexOf(id) : layout.order.length);
      list = list.map((g, i) => [g, i]).sort((a, b) => rank(a[0].id) - rank(b[0].id) || a[1] - b[1]).map(([g]) => g);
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

/** The flag that shows section `id` as it is now, or null (a section of GROUPS no layout that is on changes): the last
 *  layout that is on and has the section or moves a game into it, else the first layout that has the section. */
export function flagOfSection(id, on = isOn, layouts = LAYOUTS) {
  const movesIn = (l) => Object.entries(l.games || {}).some(([game, to]) => to === id && GAMES.find((g) => g.id === game)?.group !== id);
  const now = activeLayouts(on, layouts).filter((l) => (l.sections || []).some((s) => s.id === id) || movesIn(l)).at(-1);
  return now?.flag || layouts.find((l) => (l.sections || []).some((s) => s.id === id))?.flag || null;
}

/** Fewer tiles than this showing in a section with a `fold`, and its tiles join that section (the sections plan's rule). */
export const FOLD_MIN = 3;

/**
 * Which sections fold into which now: `counts` is { section id: tiles that show in it now } for the sections there (a
 * section not in `counts` is not there). A section with a `fold` and 1 to FOLD_MIN - 1 tiles showing goes into its fold,
 * or that one's fold if it folds too, as long as the one it lands in is there with tiles showing (counts > 0). It folds
 * also into a section a parent switched off: its tiles are then off with it (the review of #560: Puzzels off must not
 * make a short Taal pop out on its own; Onderdelen lists no folded section, its switch is its fold's).
 * Returns { id: the section its tiles go to }.
 */
export function foldTargets(counts, on = isOn, layouts = LAYOUTS) {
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
    if (to && counts[to] > 0 && !seen.has(to)) out[id] = to;
  }
  return out;
}

/** The games of a section-map layout's tables (and meta.js) as section-map knows them: GAMES, for the tests a stand-in. */
const gameList = (games) => (Array.isArray(games) ? games : GAMES);

/** The old sections a layout takes away (its `remove`) with the new sections that came from that one alone. */
function exclusive(layout) {
  return (layout.remove || []).map((x) => [x, (layout.sections || []).filter((s) => s.from?.length === 1 && s.from[0] === x).map((s) => s.id)]).filter(([, ids]) => ids.length);
}

/** The old sections of the layouts that are on: those they take away, those their new sections came from, and every
 *  section a game moves out of (Puzzels: Woordzoeker and Zweedse puzzel to Taal); the ones `base` keeps track of. */
export function oldSections(on = isOn, layouts = LAYOUTS, games = GAMES) {
  const out = new Set();
  for (const l of activeLayouts(on, layouts)) {
    for (const x of [...(l.remove || []), ...(l.sections || []).flatMap((s) => s.from || [])]) out.add(x);
    const without = (f) => f !== l.flag && on(f) === true;
    for (const g of gameList(games)) {
      const was = groupOf(g, without, layouts);
      if (was !== groupOf(g, on, layouts)) out.add(was);
    }
  }
  return [...out];
}

/**
 * The sections that are off as the home screen should treat them (`stored`: settings.hiddenSections). With a layout
 * off again (a kill, a rollback) an old section it took away counts as off when every new section that came from it
 * alone is off (Rekenen, Taal and Wereld off: Leren off), computed here, never stored.
 */
export function effectiveHidden(stored, on = isOn, layouts = LAYOUTS) {
  const out = (Array.isArray(stored) ? stored : []).filter((v) => typeof v === 'string');
  const live = new Set(activeLayouts(on, layouts));
  const here = new Set(sectionsFor(on, layouts).map((g) => g.id));
  for (const l of layouts) {
    if (live.has(l)) continue;
    for (const [x, all] of exclusive(l)) {
      // only the new sections that are not on the home screen now: Tekenen of 'sectie-tekenen' is a parent's own switch
      const ids = all.filter((id) => !here.has(id));
      if (ids.length && !out.includes(x) && ids.every((id) => out.includes(id))) out.push(x);
    }
  }
  return out;
}

/**
 * A parent's new list of sections that are off (`next`, from Onderdelen op het beginscherm, effectiveHidden's shape) as
 * it is stored. With a layout on, an old section it took away is kept in step with its new sections (off when all that
 * came from it alone are off), so a rollback shows what the parent last chose; with it off, an old section switched on
 * again takes its new sections with it (else effectiveHidden would keep it off).
 */
export function storeHidden(next, on = isOn, layouts = LAYOUTS, before = null) {
  let out = (Array.isArray(next) ? next : []).filter((v) => typeof v === 'string');
  const live = new Set(activeLayouts(on, layouts));
  const here = new Set(sectionsFor(on, layouts).map((g) => g.id));
  // `before` (the stored list until now): an old section counts as switched on again only when it was off before
  const wasOff = before ? effectiveHidden(before, on, layouts) : null;
  for (const l of layouts) {
    for (const [x, ids] of exclusive(l)) {
      if (live.has(l)) {
        const allOff = ids.every((id) => out.includes(id));
        if (allOff && !out.includes(x)) out.push(x);
        if (!allOff) out = out.filter((v) => v !== x);
      } else if (!out.includes(x) && (!wasOff || wasOff.includes(x))) {
        // switched on again: its new sections with it, but never one that is a section of its own now (Tekenen of
        // 'sectie-tekenen', the re-review of #567) and never a choice kept for a layout whose old section stayed on
        out = out.filter((v) => !ids.includes(v) || here.has(v));
      }
    }
    // with the layout off, an old section switched on again also takes along the layout's sections that are not on the
    // home screen now and came in part from it (Dit ben ik from Leren, Creatief and Actie): else offInLayoutOff would keep
    // their games hidden with no switch to show them (the review before 'secties-v2' went live)
    if (!live.has(l) && wasOff) {
      const onAgain = (x) => wasOff.includes(x) && !out.includes(x) && here.has(x);
      for (const s of l.sections || []) if (!here.has(s.id) && s.from?.some(onAgain)) out = out.filter((v) => v !== s.id);
    }
  }
  return out;
}

/**
 * Whether `game` stays hidden because of a layout that is off now (a kill, a rollback): in that layout it sits in a
 * section that is not on the home screen now and that a parent switched off (`stored`: settings.hiddenSections). Dit
 * ben ik or Muziek off, then 'secties-v2' off: no Papegaai, Lachspiegel or Piano in Creatief (the review before
 * 'secties-v2' went live, 25 Dec 2026). Read at each look, never stored, so the layout back on finds the choice as it was.
 */
export function offInLayoutOff(game, stored, on = isOn, layouts = LAYOUTS) {
  if (!game || !Array.isArray(stored) || !stored.length) return false;
  const live = new Set(activeLayouts(on, layouts));
  const here = new Set(sectionsFor(on, layouts).map((g) => g.id));
  for (const l of layouts) {
    if (live.has(l)) continue;
    const id = groupOf(game, (f) => f === l.flag || on(f) === true, layouts);
    if (!here.has(id) && stored.includes(id)) return true;
  }
  return false;
}

/**
 * The first start with a layout on: a new section starts switched off when a parent had switched off every section its
 * games came from (Creatief off: Tekenen off too, so nothing turns up that the parent hid). Once per section per device:
 * `met` lists the new sections this device has already started with; a parent who switches one on again later keeps it on.
 * A parent's order (`order`, as stored; empty: the default) gets each new section right where its first old one stands
 * (Leren split in three: the three where Leren was).
 *
 * A game that moves out of a section that was off into one that is on stays hidden (`hiddenGames`, the review of #560:
 * Leren off must not bring Gevoelens back in Dit ben ik, Creatief off not Papegaai's microphone or Lachspiegel's camera):
 * on the first start with the layout, and for an old section switched off later while the layout was off. `base`: the
 * old sections that were off when this last ran (null: never stored); one off since then is mapped again (its new
 * sections off where all theirs are, its games hidden), one on since then takes its new sections and games with it.
 * Returns { hidden, met, order, hiddenGames, base, changed } (new lists; the old ones are not touched).
 */
export function migrateSections({ hidden = [], met = [], order = [], hiddenGames = [], base = null } = {}, on = isOn, layouts = LAYOUTS, games = GAMES) {
  const off = Array.isArray(hidden) ? hidden.filter((v) => typeof v === 'string') : [];
  const seen = Array.isArray(met) ? met.filter((v) => typeof v === 'string') : [];
  const list = Array.isArray(order) ? order.filter((v) => typeof v === 'string') : [];
  let kept = Array.isArray(hiddenGames) ? hiddenGames.filter((v) => typeof v === 'string') : [];
  const was = Array.isArray(base) ? base.filter((v) => typeof v === 'string') : null;
  const placed = new Map(); // an old section -> the last new section put behind it in the parent's order
  const before = JSON.stringify([off, seen, list, kept]);
  const olds = oldSections(on, layouts, games);
  const newlyOff = was ? olds.filter((x) => off.includes(x) && !was.includes(x)) : [];
  const newlyOn = was ? olds.filter((x) => !off.includes(x) && was.includes(x)) : [];
  for (const layout of activeLayouts(on, layouts)) {
    const fresh = [];
    for (const s of layout.sections || []) {
      if (seen.includes(s.id)) {
        // met before (Tekenen of 'sectie-tekenen'): its siblings of this layout go behind it when it stands right behind
        // its old section (Creatief, Tekenen: Muziek and Vrij spelen behind Tekenen, as in the default order)
        const old = s.from?.find((f) => list.includes(f));
        if (old && list.indexOf(s.id) === list.indexOf(placed.get(old) || old) + 1) placed.set(old, s.id);
        // an old section switched off or on since the last run (while this layout was off): its new sections follow
        if (s.from?.some((f) => newlyOff.includes(f)) && s.from.every((f) => off.includes(f)) && !off.includes(s.id)) off.push(s.id);
        if (s.from?.some((f) => newlyOn.includes(f)) && off.includes(s.id)) off.splice(off.indexOf(s.id), 1);
        continue;
      }
      seen.push(s.id);
      fresh.push(s.id);
      if (s.from?.length && s.from.every((f) => off.includes(f)) && !off.includes(s.id)) off.push(s.id);
      // a parent's order: the new section where its first old one stands (behind the ones put there before it)
      const old = s.from?.find((f) => list.includes(f));
      if (old && !list.includes(s.id)) {
        list.splice(list.indexOf(placed.get(old) || old) + 1, 0, s.id);
        placed.set(old, s.id);
      }
    }
    // the games: where they were without this layout, and where they are with it
    const without = (f) => f !== layout.flag && on(f) === true;
    for (const g of gameList(games)) {
      const was = groupOf(g, without, layouts);
      const now = groupOf(g, on, layouts);
      if (newlyOn.includes(was)) kept = kept.filter((id) => id !== g.id);
      if (was === now || !off.includes(was) || off.includes(now) || kept.includes(g.id)) continue;
      if (fresh.length || newlyOff.includes(was)) kept.push(g.id);
    }
  }
  const nextBase = olds.filter((x) => off.includes(x));
  const changed = JSON.stringify([off, seen, list, kept]) !== before || (olds.length > 0 && JSON.stringify(nextBase) !== JSON.stringify(was));
  return { hidden: off, met: seen, order: list, hiddenGames: kept, base: nextBase, changed };
}
