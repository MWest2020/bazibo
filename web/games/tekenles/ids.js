// Leren tekenen's drawings by id, in their order, and which are free: all the shell needs (meta.js), without the
// drawings themselves (drawings.js, loaded with the game). lessons.js checks its drawings are these, in this order
// (tests/tekenles.test.js). An id never changes meaning (stars are kept under it); a new drawing goes at the end.
export const LESSON_IDS = Object.freeze([
  'zon', 'kind', 'huis', 'vis', 'kat', 'panda', 'auto', 'bloem', 'boom', 'hond',
  'vogel', 'schildpad', 'konijn', 'boot', 'raket', 'slak', 'uil', 'lieveheersbeestje', 'olifant', 'vlinder',
]);
/** The free part: the first six drawings (Mark's default, 15 Dec 2026: "gratis deel 6 tekeningen"). */
export const FREE_LESSONS = 6;
/** Is drawing `id` free? */
export const isFree = (id) => LESSON_IDS.indexOf(id) >= 0 && LESSON_IDS.indexOf(id) < FREE_LESSONS;
