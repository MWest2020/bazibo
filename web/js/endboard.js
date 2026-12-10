// Eindbord: the final board stays in sight (release flag 'eindbord'). A parent's tip that Mark forwarded on
// 10 Dec 2026 ("Goede tip. Kunnen we dat erin verwerken?"): "Als de computer je schaakmat heeft gezet, zie je
// (in ieder geval mobiel) het speelveld niet meer door het menu dat meteen in beeld komt! Het zou leerzaam
// zijn voor de kids als je nog kunt kijken hoe het geëindigd is."
//
// Schaken, Dammen, Tijgers en geitjes and Vier op een rij end the same way: with the flag on the end card no
// longer comes up by itself over the board. The side panel (beside the board sideways, under it upright:
// never over it) says how the game ended and "Bekijk hoe het afliep.", with one button, Verder
// (`#<game>-end`), that opens the end card; the end card has "Bekijk het bord" to come back to the board.
// The move that ended the game keeps its glow (in chess also the king that is mate). Nothing is timed:
// the child decides when to go on. With the flag off: the end card after a moment, as before.
import { isOn } from './release.js';

export const EINDBORD = 'eindbord';
/** Whether the final board stays in sight (the release flag). */
export const endBoardOn = () => isOn(EINDBORD);

/**
 * Wire a game's end button (in its side panel): a tap opens the end card. Returns `sync(over)`, which shows
 * the button while the game in hand is over (and the flag is on) and hides it otherwise; true when that
 * changed, so the caller fits its board again to the panel's new size.
 */
export function endButton(btn, { tap, open }) {
  btn.addEventListener('click', () => {
    if (btn.hidden) return;
    tap();
    open();
  });
  return (over) => {
    const show = !!over && endBoardOn();
    if (btn.hidden === !show) return false;
    btn.hidden = !show;
    return true;
  };
}

/** The end line in the side panel: how it ended (a title, a full stop added when it has none, like "De
 *  computer wint") and "Bekijk hoe het afliep." */
export const endLine = (t, title) => {
  const head = String(title).trim();
  return `${/[.!?…]$/.test(head) ? head : `${head}.`} ${t('end.look')}`;
};

/** The end card's button back to the final board (hides the card; the panel's Verder opens it again). */
export const boardButton = (t, back) => [t('end.board'), 'big secondary', back];
