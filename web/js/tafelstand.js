// Tafelstand (table mode, release flag 'tafelstand'): two children facing each other across one tablet on a
// table (#366; the speel123 lesson of the research of 12 Dec 2026, Mark's "propose en dan test-preview",
// 14 Dec 2026). In Paartjes, Vier op een rij, Kamertje verhuren and Dammen, when two children play together
// (never against the computer), the header has a button Tafelstand (aan/uit, remembered per game on this
// device). With it on, the turn panel (who is at the turn, the status line) turns 180 degrees to face the
// child whose turn it is: player 2 is the child across the table. At the end it faces player 1 again, as
// before. The board never turns, so nothing moves under a finger. Kleurenkermis has its own turned corners.
import { isOn } from './release.js';
import { t } from './i18n.js';
import * as store from './storage.js';

export const TAFELSTAND = 'tafelstand';
export const TAFEL_KEY = 'tafel'; // games.<id>.tafel: true / false
export const TAFEL_GAMES = Object.freeze(['memory', 'vier', 'kamertje', 'dammen']);

/** Whether the turn panel faces the child across the table (pure): only with table mode on, in a game of two
 *  children together, while it is not over and it is the other child's turn. */
export const facesAcross = ({ on, duo, across, over }) => !!(on && duo && across && !over);

const ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9a7 7 0 0 1 12.2-3.2M19 15a7 7 0 0 1-12.2 3.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M17.8 2.6v3.6h-3.6M6.2 21.4v-3.6h3.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/**
 * The Tafelstand button of one game's play screen, put in its header (before the last button or spacer).
 * `side`: the turn panel to turn; `tap`: the shell's tap sound. With the button shown the title may wrap (`tafel-hud`),
 * an undo that is off in a game together (`.off`) gives up its place, and with three buttons (`tafel-hud3`) the
 * header is compact on phones (48 px buttons). Returns `update({ duo, across, over })`, to call whenever the turn or the
 * game changes; it shows the button only in a game of two children with the flag on, and turns the panel.
 */
export function tafelstand({ gameId, header, side, tap = () => {} }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn icon tafel-btn';
  btn.dataset.tafel = gameId; // not data-game: that marks a home tile (kamertje_hidden, the tile click)
  btn.innerHTML = ICON;
  btn.hidden = true;
  const last = header.lastElementChild;
  const spacer = last && last.classList.contains('bar-spacer') ? last : null;
  header.insertBefore(btn, last);
  let state = { duo: false, across: false, over: false };
  const saved = () => store.loadGameOption(gameId, TAFEL_KEY, false) === true;
  const label = () => btn.setAttribute('aria-label', t('tafel.button'));
  function update(next = state) {
    state = { ...state, ...next };
    const show = isOn(TAFELSTAND) && !!state.duo;
    btn.hidden = !show;
    if (spacer) spacer.hidden = show; // Paartjes: the button takes the spacer's place
    // Vier and Dammen: the undo is off (invisible) in a game together; it gives the button its place
    const after = btn.nextElementSibling;
    if (after && after !== spacer) after.hidden = show && after.classList.contains('off');
    header.classList.toggle('tafel-hud', show);
    // Kamertje keeps its undo in a game together: three buttons, compact on phones
    header.classList.toggle('tafel-hud3', show && !!after && after !== spacer && !after.hidden);
    const on = show && saved();
    label();
    btn.setAttribute('aria-pressed', String(on));
    side.classList.toggle('tafel-om', facesAcross({ on, ...state }));
  }
  btn.addEventListener('click', () => {
    tap();
    store.saveGameOption(gameId, TAFEL_KEY, !saved());
    update();
  });
  return update;
}
