// Leren tekenen: the twenty drawings, each a lesson of 5 to 8 steps. All our own, in Bazibo's round and
// friendly style (no drawing app's or book's lessons, art or words copied; Mark, 2 Dec 2026: concepts only).
//
// A lesson is data: { id, ink, steps: [{ d, say }] }.
//   - id: never changes meaning (stars are kept under it, storage.js recordStars); a new drawing goes at the end.
//   - ink: the colour its picture in the menu is drawn in (the drawings differ by shape and by colour).
//   - d: the step's new line(s), SVG path data in a page of 100 x 100 (paths.js reads only M L H V C Q Z).
//   - say: the step's words, `tekenles.do.<say>` in strings.js (several drawings share "Teken twee oogjes.").
// Steps go from big to small: first the big shape ("een rondje: het hoofd"), then the parts on it, then the
// details, the way a child learns to see a drawing as shapes. A part behind another (an ear behind a head) is
// drawn as what shows of it: its line starts and ends on the other's outline, it never crosses it (Mark, 16 Dec
// 2026: "let wel op sommige (lelijke) overlap").
//
// The drawings are made in tools/tekenles-drawings.mjs and written out as plain data in drawings.js
// (tools/gen-tekenles.mjs), so nothing is worked out here. Tested in tests/tekenles.test.js: 5 to 8 steps, every
// path read and inside the page, no lines crossing, a word for every step in every language.
import { DRAWINGS } from './drawings.js';
import { LESSON_IDS, FREE_LESSONS, isFree } from './ids.js';

export { LESSON_IDS, FREE_LESSONS, isFree };

export const LESSONS = Object.freeze(
  DRAWINGS.map((l) => Object.freeze({ ...l, steps: Object.freeze(l.steps.map((s) => Object.freeze({ d: s.d, say: s.say }))) })),
);

/** Every step's words: `tekenles.do.<say>`. */
export const SAYS = Object.freeze([...new Set(LESSONS.flatMap((l) => l.steps.map((s) => s.say)))]);
export const lessonById = (id) => LESSONS.find((l) => l.id === id) || null;
