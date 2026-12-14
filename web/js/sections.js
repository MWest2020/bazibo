// Onderdelen op het beginscherm: a parent switches whole sections of the home screen on or off (Mark's mail of
// 14 Dec 2026: "in instellignen de mogelijkheid hele secties aan / uit te zetten voor ouders"; release flag
// 'ouders-secties'). Pure, so tests/sections.test.js can check it; the list lives in the save document as
// settings.hiddenSections (storage.js), on this device only (never in a transfer), and main.js hides the
// sections on the home screen.
//
// The list holds the ids of the sections that are off (GROUPS in games.js: learning, books, puzzles, board,
// creative, action; Mijn spelletjes is not a section a parent switches off). At least one section of the home
// screen always stays on: a parent can never empty it.

import { GROUPS } from './games.js';

const KNOWN = new Set(GROUPS.map((g) => g.id));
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
