// The dressed-up friend outside Aankleden (Mark, 5 Dec 2026: "Het figuurtje dat we aankleden ook
// leuk terug te zien in sommige games (maar nooit tamagotchi achtige dingen)"). Blokje, Bol and
// Punt wear their saved outfit wherever they already appear (Disco's dancers, Beweegdisco's Blokje),
// and the friend dressed last cheers quietly on the end card of Woordzoeker, Zweedse puzzel and
// Legpuzzel (`cameoSvg`). Only ever a picture: it asks nothing, needs nothing, counts nothing and
// never says it misses the child; a friend with nothing on shows no cameo at all.
//
// Read only: this module never writes the save. What a device may not show (a piece locked after a
// refund) is left out, as in Aankleden itself.
import * as store from '../../js/storage.js';
import { meta } from './meta.js';
import { FRIENDS } from './fit.js';
import { cleanOutfit, itemById, OWN_ITEMS } from './catalog.js';
import { dressedDancerSvg, ownRegions, PRINT_ITEMS } from './art.js';
import { printImage } from './print.js';
import { cleanFills } from '../kleuren/colour-in.js';
import { isOn } from '../../js/release.js';

// Waits for Mark's "live" (js/release.js): while 'aankleden-friend' is off every friend outside
// Aankleden is drawn as before and there is no cameo; while 'aankleden-print' is off no print.
const friendOn = () => isOn('aankleden-friend');

const DRAWINGS = 'tekenen';

/** The pieces `friend` wears now that this device may show. */
function wornBy(friend, owned) {
  const raw = store.loadGameOption(meta.id, 'outfits', {});
  return cleanOutfit(raw && typeof raw === 'object' ? raw[friend] : []).filter((id) => !meta.isLocked(id, owned));
}

/** What `friend` wears now, as this device may show it: { outfit, own, prints }. */
export function savedLook(friend, owned) {
  const outfit = wornBy(friend, owned);
  const own = {};
  const prints = {};
  if (outfit.some((id) => OWN_ITEMS.includes(id))) {
    const printsOn = isOn('aankleden-print');
    const art = store.loadArt(meta.id);
    for (const id of OWN_ITEMS) own[id] = cleanFills(art?.[id]?.f, ownRegions(id));
    const chosen = store.loadGameOption(meta.id, 'prints', {});
    for (const id of PRINT_ITEMS) {
      const e = printsOn && chosen && typeof chosen[id] === 'string' && outfit.includes(id) ? store.loadDrawing(DRAWINGS, chosen[id]) : null;
      if (e && typeof e.s === 'string') prints[id] = (d, box) => printImage(d, box, e.s);
    }
  }
  return { outfit, own, prints };
}

/** The friend as a dancer in its saved outfit (Disco's groups, so its moves still work). */
export function dancerFor(friend, owned, cls = 'dn-svg') {
  if (!friendOn()) return dressedDancerSvg(friend, [], {}, { cls }); // as before: nothing on
  const look = savedLook(friend, owned);
  return dressedDancerSvg(friend, look.outfit, look.own, { prints: look.prints, cls });
}

/**
 * The friend for a cameo: the one dressed last in Aankleden if it wears something, else the first
 * that does; null when nobody wears anything (then there is no cameo).
 */
export function cameoFriend(owned) {
  const last = store.loadGameOption(meta.id, 'lastFriend', null);
  const order = FRIENDS.includes(last) ? [last, ...FRIENDS.filter((f) => f !== last)] : FRIENDS;
  // a little friend beside it (Groeiend plantje of diertje) is not something worn: only real pieces count
  return order.find((f) => wornBy(f, owned).some((id) => itemById(id)?.slot !== 'buddy')) || null;
}

/**
 * A small dressed friend cheering (arms up) for an end card, or '' when nobody is dressed. A
 * picture only (aria-hidden): the card's words stay the game's own. It hops once when it appears,
 * and stands still with reduced motion (style.css `.bz-cameo`).
 */
export function cameoSvg(owned) {
  if (!friendOn()) return '';
  const f = cameoFriend(owned);
  if (!f) return '';
  return `<span class="bz-cameo bz-cameo-${f}" aria-hidden="true">${dancerFor(f, owned, 'bz-cameo-svg')}</span>`;
}
