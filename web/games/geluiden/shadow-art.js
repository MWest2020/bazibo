// Boerderijgeluiden's shadows (the question with the sound off): the animal's own drawing (art.js animalSvg) as one
// solid colour (geluiden.css), plus, for an animal whose outline alone is too like another's, a few shapes that only
// the shadow shows (class gl-sh, hidden once the shadow gets its colours). The review of #640: the dog's and the pig's
// shadows looked alike (both a round body, a round head with a snout, a small tail), so the dog's shadow gets a floppy
// ear hanging behind its head, a thick tail held up and a longer snout. In the dog's own units (Speelplek's farm-art.js,
// which stays as it is); all ours, no ids, url(#), styles or text.
import { animalSvg } from './art.js';

const EXTRA = Object.freeze({
  hond: [
    // the floppy ear, hanging back over the neck (above the back line, so it shows in the outline)
    'M14,-41.5 C9,-43.4 3.4,-40.4 2.4,-35.2 C1.9,-32.6 4.6,-31.4 6.8,-33.4 C8.6,-35.4 10.8,-37.6 13.4,-38 Z',
    // the tail held up, thick (the drawing's own tail is a thin line, a pig's curl in the shadow)
    'M-18.6,-27.2 C-23.8,-29.2 -27.2,-35 -26.4,-41.6 C-26,-43.8 -23.2,-44 -22.8,-41.8 C-23,-36.4 -21.4,-32 -17.2,-29.8 Z',
    // a longer snout
    'M23.6,-33 C28,-34.4 32.6,-33.8 33.6,-30.6 C34.2,-27.6 31.6,-25.2 28,-25.2 L23,-25.6 Z',
  ],
});

/** The animal as the shadow shows it (its drawing with its lines as drawn, and its shadow-only shapes). */
export function shadowSvg(animal) {
  const svg = animalSvg(animal, '', { lines: false });
  const extra = EXTRA[animal];
  if (!extra) return svg;
  // a little more room on the right, so the longer snout and its outline are never cut off
  const wider = svg.replace(/viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/, (m, x, y, w, h) => `viewBox="${x} ${y} ${+(+w + 2.5).toFixed(2)} ${h}"`);
  return wider.replace(/<\/g><\/svg>$/, `${extra.map((d) => `<path class="gl-sh" d="${d}" fill="#c98a5a"/>`).join('')}</g></svg>`);
}
export const SHADOW_EXTRA = EXTRA;
