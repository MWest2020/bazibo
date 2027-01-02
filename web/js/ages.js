// Leeftijden (release flag 'ouders-leeftijd'): a parent shows only the games and age levels for the ages they choose,
// for instance for a group at an after-school club (EduMilo's wish, Mark's mail of 15 Dec 2026: "in de ouder/gezag-setting
// van Bazibo een filter toepassen op leeftijd, zodat ze bij een BSO-groep de juiste content kunnen serveren"). Pure but for
// the one choice in force (`useAges`), so tests/ages.test.js can check it; the choice lives in the save document as
// settings.ages (storage.js), on this device only (never in a transfer); main.js hides the tiles, fold.js the age levels
// inside a game's menu (`applyAges`, from every menu's foldLocked).
//
// Three bands, Bazibo's own levels: 3-5, 6-7 and 8 and older (the 8-10 levels, and Kaartpuzzel's up to 12). A game or a
// level shows when its ages overlap a chosen band (Kangoeroe's 5-6 shows for 3-5 and for 6-7). No choice, or every
// band, is no filter. At least one band always stays chosen: a parent can never empty the home screen.

import { isOn } from './release.js';

/** The bands a parent picks from, in order. `max` of the last: everything older (Kaartpuzzel's 9-12). */
export const BANDS = Object.freeze([
  Object.freeze({ id: '3-5', min: 3, max: 5 }),
  Object.freeze({ id: '6-7', min: 6, max: 7 }),
  Object.freeze({ id: '8-10', min: 8, max: 99 }),
]);
const IDS = BANDS.map((b) => b.id);

/** Each game's ages (README.md's table, checked by tests/ages.test.js); null: no age levels of its own, for all of
 *  Bazibo (always shown). A game not listed here is shown too. */
export const GAME_AGES = Object.freeze({
  klok: [5, 10], letters: [4, 7], doolhof: [4, 8], kangoeroe: [5, 8], tafels: [6, 10], keuken: [3, 10], afval: [3, 10], voeren: [3, 7], eieren: [3, 5], reis: [3, 10], moestuin: [4, 7], trekker: [6, 10], wiebijwie: [3, 5], geluiden: [3, 5],
  winkel: [3, 10], kermis: [3, 10], kaart: [3, 12], kralen: [3, 10], gevoelens: [3, 10], planeten: [3, 10], verhalen: [3, 8],
  weetjes: [3, 10], uitleg: [3, 10], dogudoku: [5, 10], picturedoku: [3, 10], memory: [3, 10], legpuzzel: [3, 10], schuif: [3, 10], stapeltjes: [3, 10], verschillen: [3, 10], verstop: [3, 7],
  treintje: [3, 10], codeer: [3, 10], puntjes: [3, 10], elastiek: [3, 10], mollen: [3, 10], groei: [3, 10], schenken: [3, 10], woordzoeker: [4, 10], zweeds: [4, 10], vier: [3, 10], dammen: null,
  baghchal: null, kamertje: [3, 10], schaak: null, ganzen: null, pachisi: null, kwartet: null, sps: null, kleuren: [3, 10],
  tekenen: null, verf: [3, 10], tuintje: [3, 10], speelplek: [3, 8], rusttafel: null, aankleden: [3, 10], piano: [4, 10], xylofoon: [3, 10], drums: [4, 10], papegaai: null,
  lachspiegel: [3, 10], tekenles: [4, 8], disco: null, dj: null, bubbels: null, slang: [3, 10], blokken: [3, 10], glijhockey: null, flipperkast: [3, 10], beweeg: [3, 10], kleurvanger: [3, 5],
});

/** Ages that change with a release flag: with the flag on, the game's ages are these instead of GAME_AGES's (which stay
 *  README.md's, what players have now). Dogudoku from 6 ('dogudoku-6plus', Mark's chat of 16 Dec 2026: "Dogudoku is nu
 *  vet verwarrend. Age 3+. Geen enkel kind snapt dat."; live on his "Goed maar 5x5 mag vanaf 5. Mag live", 16 Dec 2026): no 4×4
 *  board, the game for 5-10 (GAME_AGES says the same, README.md's since the flag is true). `off`: the ages while the flag is
 *  off (a kill brings back the 4×4, so 3-10 again). */
export const FLAG_AGES = Object.freeze({
  dogudoku: Object.freeze({ flag: 'dogudoku-6plus', ages: Object.freeze([5, 10]), off: Object.freeze([3, 10]) }),
  // Picturedoku from 4 ('picturedoku-4plus', the default announced to Mark in the digest of 17 Dec 2026, "build as
  // preview"): the 4×4 says 4, three very easy starters first; off: 3-10 as GAME_AGES says
  picturedoku: Object.freeze({ flag: 'picturedoku-4plus', ages: Object.freeze([4, 10]), off: Object.freeze([3, 10]) }),
});

/** Game `id`'s ages now: FLAG_AGES's while its flag is on (its `off` while it is off), else GAME_AGES's (null: for all;
 *  not listed: null). */
export function gameAges(id, on = isOn) {
  const f = Object.hasOwn(FLAG_AGES, id) ? FLAG_AGES[id] : null;
  if (f && on(f.flag)) return f.ages;
  if (f && Object.hasOwn(f, 'off')) return f.off;
  return GAME_AGES[id] ?? null;
}

/** Whatever is stored, as a clean choice: known band ids, each once, in their order. Every band (or none) is []:
 *  no filter. */
export function readAges(raw) {
  if (!Array.isArray(raw)) return [];
  const out = IDS.filter((id) => raw.includes(id));
  return out.length === IDS.length ? [] : out;
}

/** An age range from a level's text: '6-7', '6–7', '9-12', '3+', '7' (from 7: up to every age), [5, 6]. null if none. */
export function parseRange(v) {
  if (Array.isArray(v) && v.length === 2 && v.every(Number.isFinite)) return [v[0], v[1]];
  if (typeof v === 'number' && Number.isFinite(v)) return [v, 99];
  const m = String(v ?? '').match(/(\d+)\s*(?:[-–]\s*(\d+)|(\+))?/);
  if (!m) return null;
  const lo = Number(m[1]);
  return [lo, m[2] ? Number(m[2]) : 99];
}

/** Does range `range` (anything parseRange reads) overlap a chosen band? No choice: yes. No range: yes. */
export function rangeShown(range, chosen) {
  const pick = readAges(chosen);
  if (!pick.length) return true;
  const r = parseRange(range);
  if (!r) return true;
  return BANDS.some((b) => pick.includes(b.id) && r[0] <= b.max && r[1] >= b.min);
}

/** Does game `id` show on the home screen for this choice? (`on`: a release flag's state, for FLAG_AGES) */
export const gameShown = (id, chosen, on = isOn) => rangeShown(gameAges(id, on), chosen);

/** Band `id` on or off: a new choice. The last chosen band cannot be switched off; switching on the last missing
 *  one is no filter again ([]). */
export function setBand(chosen, id, on) {
  if (!IDS.includes(id)) return readAges(chosen);
  const now = readAges(chosen);
  const all = now.length ? now : [...IDS];
  const next = on ? IDS.filter((b) => all.includes(b) || b === id) : all.filter((b) => b !== id);
  if (!next.length) return now;
  return readAges(next);
}

/** Whether band `id` counts as chosen ([] is every band). */
export const bandOn = (chosen, id) => {
  const now = readAges(chosen);
  return !now.length || now.includes(id);
};

// ---------- the choice in force (main.js sets it, only with the flag on) ----------

let inForce = [];
/** main.js: the parent's choice now ([] with the flag off). */
export function useAges(chosen) {
  inForce = readAges(chosen);
}
/** The choice in force ([]: no filter). */
export const agesNow = () => inForce;
/** Does a level for ages `range` show now? */
export const levelShown = (range) => rangeShown(range, inForce);

/** A menu's level for ages `range` (its line, picture, grid, random card...): tag the elements, so `applyAges` can hide
 *  them. Returns the first element. */
export function tagAges(range, ...els) {
  const r = parseRange(range);
  if (r) for (const el of els) if (el?.dataset) el.dataset.ages = `${r[0]}-${r[1]}`;
  return els[0];
}

/** The level a random card or a remembered choice plays: `id` if it shows now, else the first of `ids` that does
 *  (`rangeOf(id)` its ages), else `id` (never none). */
export function shownOr(id, ids, rangeOf) {
  if (levelShown(rangeOf(id))) return id;
  return ids.find((k) => levelShown(rangeOf(k))) ?? id;
}

/** Something a child can play now: a button that is not locked, or one inside. */
const playable = (el) => !!(el.matches?.('button:not(.locked)') || el.querySelector?.('button:not(.locked)'));

/** Hides (class `age-off`) every tagged element in `box` outside the choice; when that would hide every tagged one, or
 *  every one a child can play now (without the full version the levels for the chosen ages may all be locked, and with
 *  Alleen gratis spellen the fold is gone too), none is hidden: never an empty menu, never a dead end. */
export function applyAges(box, chosen = inForce) {
  if (!box?.querySelectorAll) return;
  const tagged = [...box.querySelectorAll('[data-ages]')];
  const off = tagged.filter((el) => !rangeShown(el.dataset.ages, chosen));
  const free = tagged.filter(playable);
  const none = off.length === tagged.length || (free.length > 0 && free.every((el) => off.includes(el)));
  for (const el of tagged) el.classList.toggle('age-off', !none && off.includes(el));
}
