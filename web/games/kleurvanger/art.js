// Bold, sunlight-proof SVG drawings for Kleurvanger (Colour Catcher): colourblind-friendly silhouette
// icons for every outdoor colour, menu icons, the bench placement card and the home tile.
// Presentation attributes only: no ids, no url(#), no <use>, no style attributes, no <text>.
import { COLOURS, colourById } from './plan.js';

/** Pure silhouette shape paths inside a 0..100 viewBox for each outdoor colour (colourblind-safe). */
export const ICON_SHAPES = Object.freeze({
  // Leaf (groen): broad leaf with central vein cut
  leaf: (fg, bg) =>
    `<path d="M22 76C22 40 44 18 80 18C80 54 58 78 24 78Z" fill="${fg}"/>` +
    `<path d="M18 82L64 36" fill="none" stroke="${bg}" stroke-width="5.5" stroke-linecap="round"/>` +
    `<path d="M38 62L38 46M50 50L64 50" fill="none" stroke="${bg}" stroke-width="4.5" stroke-linecap="round"/>`,
  // Sun (geel): bold disc + 8 thick rays
  sun: (fg) =>
    `<circle cx="50" cy="50" r="22" fill="${fg}"/>` +
    `<path d="M50 10V21M50 79V90M10 50H21M79 50H90M22 22L30 30M70 70L78 78M78 22L70 30M30 70L22 78" fill="none" stroke="${fg}" stroke-width="8" stroke-linecap="round"/>`,
  // Wave (blauw): three bold water waves
  wave: (fg) =>
    `<path d="M12 34Q25 20 38 34T64 34T90 34" fill="none" stroke="${fg}" stroke-width="9" stroke-linecap="round"/>` +
    `<path d="M12 56Q25 42 38 56T64 56T90 56" fill="none" stroke="${fg}" stroke-width="9" stroke-linecap="round"/>` +
    `<path d="M12 78Q25 64 38 78T64 78T90 78" fill="none" stroke="${fg}" stroke-width="9" stroke-linecap="round"/>`,
  // Berry (rood): plump strawberry/berry with calyx crown + seeds
  berry: (fg, bg) =>
    `<path d="M50 26C30 26 20 40 24 58C28 74 42 86 50 86C58 86 72 74 76 58C80 40 70 26 50 26Z" fill="${fg}"/>` +
    `<path d="M36 27L44 17L50 24L56 17L64 27L50 31Z" fill="${fg}"/>` +
    `<circle cx="40" cy="48" r="3.5" fill="${bg}"/><circle cx="60" cy="48" r="3.5" fill="${bg}"/><circle cx="50" cy="60" r="3.5" fill="${bg}"/><circle cx="42" cy="70" r="3.2" fill="${bg}"/><circle cx="58" cy="70" r="3.2" fill="${bg}"/>`,
  // Flower (oranje): 5 big rounded petals + center
  flower: (fg, bg) =>
    `<circle cx="50" cy="24" r="14" fill="${fg}"/>` +
    `<circle cx="74" cy="42" r="14" fill="${fg}"/>` +
    `<circle cx="65" cy="70" r="14" fill="${fg}"/>` +
    `<circle cx="35" cy="70" r="14" fill="${fg}"/>` +
    `<circle cx="26" cy="42" r="14" fill="${fg}"/>` +
    `<circle cx="50" cy="51" r="14" fill="${bg}"/>` +
    `<circle cx="50" cy="51" r="7" fill="${fg}"/>`,
  // Acorn (bruin): classic acorn cap + nut
  acorn: (fg, bg) =>
    `<path d="M50 14C50 14 54 14 55 22" fill="none" stroke="${fg}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M22 44C22 28 34 21 50 21C66 21 78 28 78 44Z" fill="${fg}"/>` +
    `<path d="M28 50H72V56C72 72 60 84 50 87C40 84 28 72 28 56Z" fill="${fg}"/>` +
    `<path d="M22 45H78" fill="none" stroke="${bg}" stroke-width="4.5"/>`,
});

/** Large high-contrast silhouette icon for the active play screen. */
export function colourIconSvg(id) {
  const c = colourById(id);
  const draw = ICON_SHAPES[c.icon] || ICON_SHAPES.leaf;
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${draw(c.fg, c.bg)}</svg>`;
}

/** Coloured rounded swatch badge with the colour's silhouette icon (for menu options). */
export function swatchSvg(id) {
  const c = colourById(id);
  const draw = ICON_SHAPES[c.icon] || ICON_SHAPES.leaf;
  return (
    `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">` +
    `<rect x="6" y="6" width="88" height="88" rx="22" fill="${c.bg}" stroke="#28245c" stroke-width="4"/>` +
    `<g transform="translate(14 14) scale(0.72)">${draw(c.fg, c.bg)}</g>` +
    `</svg>`
  );
}

/** Round length icon: colourful dots showing short (5), medium (8) or long (12). */
export function lengthSvg(id) {
  const palette = ['#0b5e2e', '#ffd60a', '#0b4da2', '#a81226', '#ff8c1a', '#5c3415'];
  const coords =
    id === 'short'
      ? [[26, 36], [50, 36], [74, 36], [38, 64], [62, 64]]
      : id === 'long'
        ? [[20, 26], [40, 26], [60, 26], [80, 26], [20, 50], [40, 50], [60, 50], [80, 50], [20, 74], [40, 74], [60, 74], [80, 74]]
        : [[20, 36], [40, 36], [60, 36], [80, 36], [20, 64], [40, 64], [60, 64], [80, 64]];
  const r = id === 'long' ? 7.5 : 9;
  const dots = coords.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${palette[i % palette.length]}" stroke="#28245c" stroke-width="2.6"/>`).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${dots}</svg>`;
}

/** Pace icon: calm breathing cloud/sun vs lively running wave/spark. */
export function paceSvg(id) {
  if (id === 'calm') {
    return (
      `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">` +
      `<circle cx="50" cy="48" r="24" fill="#ffd60a" stroke="#28245c" stroke-width="4"/>` +
      `<path d="M22 72C22 62 30 56 39 58C43 50 57 50 61 58C70 56 78 62 78 72C78 80 71 84 62 84H38C29 84 22 80 22 72Z" fill="#e1f3e5" stroke="#28245c" stroke-width="4" stroke-linejoin="round"/>` +
      `</svg>`
    );
  }
  return (
    `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">` +
    `<path d="M16 42H62C70 42 74 36 74 30C74 23 68 18 61 18C55 18 51 22 50 26" fill="none" stroke="#0b4da2" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M12 58H74C82 58 88 64 88 71C88 78 82 84 74 84C68 84 64 80 62 75" fill="none" stroke="#0b5e2e" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M26 74H48" fill="none" stroke="#a81226" stroke-width="7" stroke-linecap="round"/>` +
    `</svg>`
  );
}

/** Placement badge / how-to illustration: a wooden park bench with a phone sending warm sound waves outdoors. */
export function benchSvg() {
  return (
    `<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false">` +
    `<ellipse cx="60" cy="80" rx="50" ry="7" fill="#a8dfb5"/>` +
    `<rect x="18" y="42" width="84" height="12" rx="4" fill="#c98b55" stroke="#28245c" stroke-width="3"/>` +
    `<rect x="14" y="56" width="92" height="10" rx="4" fill="#b3743f" stroke="#28245c" stroke-width="3"/>` +
    `<path d="M24 66V79M96 66V79M26 42V56M94 42V56" stroke="#28245c" stroke-width="4.5" stroke-linecap="round"/>` +
    `<rect x="49" y="31" width="22" height="28" rx="5" fill="#28245c"/>` +
    `<rect x="52" y="35" width="16" height="20" rx="2.5" fill="#ffd60a"/>` +
    `<path d="M36 27C31 32 31 40 36 45M28 21C20 29 20 43 28 51" fill="none" stroke="#0b5e2e" stroke-width="3.6" stroke-linecap="round"/>` +
    `<path d="M84 27C89 32 89 40 84 45M92 21C100 29 100 43 92 51" fill="none" stroke="#0b5e2e" stroke-width="3.6" stroke-linecap="round"/>` +
    `</svg>`
  );
}

/** Calm breather icon: gentle smiling clouds & breeze while children catch their breath. */
export function restSvg() {
  return (
    `<svg viewBox="0 0 120 100" aria-hidden="true" focusable="false">` +
    `<circle cx="60" cy="48" r="28" fill="#ffd60a" stroke="#28245c" stroke-width="4.5"/>` +
    `<path d="M60 8V15M60 81V88M20 48H27M93 48H100M32 20L37 25M83 71L88 76M88 20L83 25M37 71L32 76" fill="none" stroke="#ffd60a" stroke-width="6" stroke-linecap="round"/>` +
    `<circle cx="51" cy="44" r="3.2" fill="#28245c"/><circle cx="69" cy="44" r="3.2" fill="#28245c"/>` +
    `<path d="M51 55C55 60 65 60 69 55" fill="none" stroke="#28245c" stroke-width="3.8" stroke-linecap="round"/>` +
    `</svg>`
  );
}

/** End-of-round celebration illustration: colourful outdoor bunting under a smiling sun. */
export function doneSvg() {
  return (
    `<svg viewBox="0 0 120 96" aria-hidden="true" focusable="false">` +
    `<circle cx="60" cy="24" r="14" fill="#ffd60a" stroke="#28245c" stroke-width="3.2"/>` +
    `<path d="M10 40Q60 62 110 40" fill="none" stroke="#28245c" stroke-width="3.5" stroke-linecap="round"/>` +
    `<polygon points="18,44 36,50 25,70" fill="#0b5e2e" stroke="#28245c" stroke-width="3" stroke-linejoin="round"/>` +
    `<polygon points="41,51 59,53 50,74" fill="#ffd60a" stroke="#28245c" stroke-width="3" stroke-linejoin="round"/>` +
    `<polygon points="61,53 79,51 70,74" fill="#0b4da2" stroke="#28245c" stroke-width="3" stroke-linejoin="round"/>` +
    `<polygon points="84,50 102,44 95,70" fill="#a81226" stroke="#28245c" stroke-width="3" stroke-linejoin="round"/>` +
    `</svg>`
  );
}

/** Home screen tile art: four bold sunlit outdoor colour badges (green leaf, yellow sun, blue wave, red berry). */
export function tileSvg() {
  const four = [
    [COLOURS[0], 8, 8],
    [COLOURS[1], 52, 8],
    [COLOURS[2], 8, 52],
    [COLOURS[3], 52, 52],
  ];
  const cells = four
    .map(([c, x, y]) => {
      const draw = ICON_SHAPES[c.icon];
      return (
        `<rect x="${x}" y="${y}" width="40" height="40" rx="11" fill="${c.bg}" stroke="#28245c" stroke-width="3"/>` +
        `<g transform="translate(${x + 6} ${y + 6}) scale(0.28)">${draw(c.fg, c.bg)}</g>`
      );
    })
    .join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${cells}</svg>`;
}
