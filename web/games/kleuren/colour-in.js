// Colouring one picture with Kleurplaten's palette, for the games that let a child colour a piece
// of their own (Aankleden's own clothes, and more later): the palette buttons (the same swatches,
// colours and names as Kleurplaten), a tap on a part of the page (`path[data-r]`, drawn by
// `pageSvg` in art.js), a button per part for the keyboard and screen readers, and undo. The game
// keeps the colours (`fills`: part id -> palette index; white is never stored) and saves them.
import { PALETTE, WHITE, pageSvg } from './art.js';

/** Fill `box` with one button per colour (`.swatch`, named `kleur.colour.<i>`); `onPick(i)` on a tap. */
export function renderPalette(box, t, onPick) {
  box.textContent = '';
  PALETTE.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch';
    if (i === WHITE) b.classList.add('white');
    b.style.setProperty('--c', c);
    b.dataset.c = String(i);
    b.setAttribute('aria-label', t(`kleur.colour.${i}`));
    b.addEventListener('click', () => onPick(i));
    box.appendChild(b);
  });
}

/** Mark the chosen colour (aria-pressed) and keep the names in the current language. */
export function markPalette(box, colour, t) {
  for (const b of box.querySelectorAll('.swatch')) {
    b.setAttribute('aria-pressed', String(Number(b.dataset.c) === colour));
    b.setAttribute('aria-label', t(`kleur.colour.${b.dataset.c}`));
  }
}

/**
 * The changes a tap makes: part `id` gets `colour` (white clears it). Pure: returns
 * { fills, change } with change [id, before, after], or null when nothing changes.
 */
export function paintPart(fills, id, colour) {
  const next = colour === WHITE ? undefined : colour;
  if (fills[id] === next) return null;
  const out = { ...fills };
  if (next === undefined) delete out[id];
  else out[id] = next;
  return { fills: out, change: [id, fills[id], next] };
}

/** Undo one change: the part gets its colour from before. Pure. */
export function undoPart(fills, [id, before]) {
  const out = { ...fills };
  if (before === undefined) delete out[id];
  else out[id] = before;
  return out;
}

/** Only real colours from anything (a save): part ids of `regions`, palette indices. */
export function cleanFills(fills, regions) {
  const out = {};
  const ok = new Set(regions);
  for (const [k, v] of Object.entries(fills && typeof fills === 'object' ? fills : {})) if (ok.has(k) && Number.isInteger(v) && v >= 0 && v < WHITE) out[k] = v;
  return out;
}

export { PALETTE, WHITE, pageSvg };
