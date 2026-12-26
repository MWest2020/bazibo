// Onderdelen op het beginscherm: a parent switches whole sections of the home screen on or off (Mark's mail of
// 14 Dec 2026: "in instellignen de mogelijkheid hele secties aan / uit te zetten voor ouders"; release flag
// 'ouders-secties'). Pure, so tests/sections.test.js can check it; the list lives in the save document as
// settings.hiddenSections (storage.js), on this device only (never in a transfer), and main.js hides the
// sections on the home screen.
//
// The list holds the ids of the sections that are off (GROUPS in games.js: learning, books, puzzles, board,
// creative, action, and those of section-map.js's layouts: drawing; Mijn spelletjes is not a section a parent switches
// off). At least one section of the home screen always stays on: a parent can never empty it.
//
// The order (release flag 'ouders-volgorde'; Mark's chat of 24 Dec 2026: "en kan een ouder de sectie al ordenen?"):
// settings.sectionOrder, on this device only, the section ids in the order a parent put them; empty is the default
// order. A section the list does not name (a new one, or one whose flag came on) stands right behind the one before it
// in the default order, so Tekenen comes after Creatief wherever a parent put Creatief.

import { ALL_SECTION_IDS } from './section-map.js';

const KNOWN = new Set(ALL_SECTION_IDS);
const MAX = 16; // a bound on what a save can hold; more than there are sections

/** Whatever is stored, as a clean list: known section ids, each once, in their order. An id this version does
 *  not know is dropped here (it is kept in the save by storage.js until the list is written again). */
export function readHidden(raw, known = KNOWN) {
  if (!Array.isArray(raw)) return [];
  const ok = known instanceof Set ? known : new Set(known);
  const out = [];
  for (const v of raw.slice(0, MAX)) if (typeof v === 'string' && ok.has(v) && !out.includes(v)) out.push(v);
  return out;
}

/** The sections that show, of those on the home screen now (`present`, in their order). Never none: when the
 *  stored list would hide every one of them (a section a parent left on is gone now, a word section in
 *  German), they all show. */
export function shownSections(present, hidden) {
  const off = new Set(readHidden(hidden));
  const on = present.filter((id) => !off.has(id));
  return on.length ? on : [...present];
}

/** Whether section `id` may be switched off now: only while another section of the home screen stays on. */
export function canHide(present, hidden, id) {
  return shownSections(present, hidden).some((other) => other !== id) && present.includes(id);
}

/** Section `id` on or off (`on`): a new list. Switching off the last section that shows changes nothing. */
export function setSection(present, hidden, id, on) {
  const raw = readHidden(hidden);
  // a list that hides every section there now shows them all (shownSections): then they all count as on, and the
  // ids of sections not there now (a book shelf whose flag went off) are kept as they were
  const now = present.some((p) => !raw.includes(p)) ? raw : raw.filter((x) => !present.includes(x));
  if (on) return now.filter((x) => x !== id);
  if (now.includes(id) || !canHide(present, now, id)) return now;
  return [...now, id];
}

// ---------- a parent's switches in a session that could not read the save ----------
// (the review before 'secties-v2' went live, 25 Dec 2026: such a session starts from an empty list, so its whole list
// carried over would switch the stored "off"s back on, and with them the games kept hidden; only what the parent changed
// is applied to the real save once it is read, main.js applyPendingSwitches)

/** What a parent changed from `before` to `after` (lists of sections that are off), noted in `switches` (a Map: id ->
 *  true for off, false for on; the last change of an id wins). Returns `switches`. */
export function noteSwitches(switches, before, after) {
  const was = new Set(Array.isArray(before) ? before : []);
  const now = new Set(Array.isArray(after) ? after : []);
  for (const id of new Set([...was, ...now])) if (was.has(id) !== now.has(id)) switches.set(id, now.has(id));
  return switches;
}

/** A list of sections that are off with only `switches` applied: every id they do not name stays as it was. */
export function applySwitches(hidden, switches) {
  const out = (Array.isArray(hidden) ? hidden : []).filter((v) => typeof v === 'string' && switches.get(v) !== false);
  for (const [id, off] of switches) if (off && !out.includes(id)) out.push(id);
  return out;
}

// ---------- the order (flag 'ouders-volgorde') ----------

const ID = /^[a-z][a-z0-9-]{0,31}$/;

/** A stored order as a clean list: section-like ids, each once (an id this version does not know stays: a newer
 *  version may have written it, and it keeps its place). */
export function readOrder(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const v of raw.slice(0, MAX)) if (typeof v === 'string' && ID.test(v) && !out.includes(v)) out.push(v);
  return out;
}

/** `list` with each id of `base` it lacks put right behind the nearest one before it in `base` (none: at the front). */
function fillIn(list, base) {
  const out = [...list];
  base.forEach((id, i) => {
    if (out.includes(id)) return;
    let at = 0;
    for (let k = i - 1; k >= 0; k--) {
      const j = out.indexOf(base[k]);
      if (j >= 0) {
        at = j + 1;
        break;
      }
    }
    out.splice(at, 0, id);
  });
  return out;
}

/** The sections there now (`present`, in the default order) in the order a parent chose (`order`, as stored). */
export function orderedSections(present, order) {
  const mine = readOrder(order).filter((id) => present.includes(id));
  return fillIn(mine, present);
}

/** Whether section `id` can move `by` places (-1 up, +1 down) among those there now. */
export function canMove(present, order, id, by) {
  const now = orderedSections(present, order);
  const i = now.indexOf(id);
  return i >= 0 && i + by >= 0 && i + by < now.length;
}

/** Section `id` one place up (`by` -1) or down (+1) among the sections there now: the new list to store. The ids of
 *  sections that are not there now keep their places in it (a section whose flag is off comes back where it was). */
export function moveSection(present, order, id, by) {
  const stored = readOrder(order);
  const full = fillIn(stored, orderedSections(present, stored));
  const now = full.filter((x) => present.includes(x));
  const i = now.indexOf(id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= now.length || Math.abs(by) !== 1) return stored;
  const other = now[j];
  const a = full.indexOf(id);
  const b = full.indexOf(other);
  full[a] = other;
  full[b] = id;
  return full;
}

/** Whether the stored order is the default for the sections there now (then Standaardvolgorde has nothing to do). */
export function isDefaultOrder(present, order) {
  return orderedSections(present, order).join() === present.join();
}

/** Section `id` to place `to` (0-based) among the sections there now (drag and drop on Onderdelen; Mark's mail of
 *  24 Dec 2026, 19:30: "voor de ouders een drag en drop, of in elk geval een nummering"): the new list to store, built
 *  from moveSection one place at a time, so the ids of sections not there now keep their places as they do there. */
export function placeSection(present, order, id, to) {
  let list = readOrder(order);
  const now = orderedSections(present, list);
  let at = now.indexOf(id);
  const want = Math.max(0, Math.min(now.length - 1, Math.trunc(Number(to))));
  if (at < 0 || !Number.isFinite(want)) return list;
  while (at !== want) {
    const by = want > at ? 1 : -1;
    list = moveSection(present, list, id, by);
    at += by;
  }
  return list;
}

// ---------- single games (flag 'ouders-spellen') ----------
// Mark's mail of 26 Dec 2026: "Ik denk dat we de mogelijkheid willen geven een spelletje wel of niet te tonen? Dan maximale
// grip ouders." In Onderdelen op het beginscherm a parent opens a section and switches its games on or off one by one;
// settings.gamesOff (storage.js), this device only. A game switched off is gone from the home screen and its section's
// fold, and no other game opens it; nothing it saved is touched. It is a list of its own, apart from the sections: a game
// switched off stays off when its section is switched off and on again; Alles tonen empties the list.

/** The list as stored, clean: game-like ids, each once (an id this version does not know stays: a newer version's game). */
export function readGamesOff(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const v of raw.slice(0, 80)) if (typeof v === 'string' && ID.test(v) && !out.includes(v)) out.push(v);
  return out;
}

/** Whether game `id` may be switched off now: only while another game shows on the home screen (`shown`: the ids of the
 *  tiles showing now). A parent can never empty the home screen. */
export function canHideGame(shown, id) {
  return shown.includes(id) && shown.some((other) => other !== id);
}

/** Game `id` on or off (`on`): the new list. Off is refused (the list as it was) when it would empty the home screen. */
export function setGame(list, id, on, shown = null) {
  const now = readGamesOff(list);
  if (on) return now.filter((x) => x !== id);
  if (now.includes(id) || (shown && !canHideGame(shown, id))) return now;
  return [...now, id];
}
