// Steen, papier, schaar's drawings, all in code and all our own: three hands (a fist, a flat hand, two
// fingers in a V) each with its thing in a little badge (a pebble, a sheet of paper, a pair of
// scissors), the three friends (the otter, the owl, the frog) with their own paws, the pictures that
// explain who wins (the stone blunts the scissors, the paper wraps the stone, the scissors cut the
// paper), the age-free menu picture and the home tile. Presentation attributes only.
// Hands and friends are drawn in a 100 x 100 box.

const INK = '#28245c';
export const SKIN = Object.freeze({ fill: '#f3c9a5', edge: '#b7805a' });
export const FRIEND_LOOK = Object.freeze({
  otter: { fur: '#a0704a', light: '#e9cfae', dark: '#6b4529', paw: '#b98558', pawEdge: '#6b4529' },
  uil: { fur: '#b98a5e', light: '#f1dfc4', dark: '#6e4d2e', paw: '#c99b6b', pawEdge: '#6e4d2e' },
  kikker: { fur: '#7cc35b', light: '#d8f0b8', dark: '#3f7a2c', paw: '#8fd06c', pawEdge: '#3f7a2c' },
});

// ---------- the things ----------

export function pebble(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-18 6c-3-12 6-22 18-22s22 8 20 20c-1 10-10 14-20 14S-16 16-18 6z" fill="#a7adbb" stroke="#5f6577" stroke-width="3"/><path d="M-6-8c4-3 10-3 13 0" fill="none" stroke="#d6dae3" stroke-width="3.5" stroke-linecap="round"/></g>`;
}
export function sheet(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-16-20h22l10 10v30h-32z" fill="#ffffff" stroke="#7a86a8" stroke-width="3" stroke-linejoin="round"/><path d="M6-20v10h10" fill="#e6e9f3" stroke="#7a86a8" stroke-width="2.5" stroke-linejoin="round"/><path d="M-10-6h18M-10 2h20M-10 10h14" stroke="#b3bbd3" stroke-width="2.5" stroke-linecap="round"/></g>`;
}
export function scissors(x, y, s = 1, bent = false) {
  const blade2 = bent ? 'M2 2l10-12 4 6 6-14' : 'M2 2l20-20';
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2 2l-18-20M${blade2.slice(1)}" fill="none" stroke="#8b95a8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="0" cy="2" r="2.5" fill="#5b6274"/><circle cx="-10" cy="15" r="7" fill="none" stroke="#e0607a" stroke-width="4.5"/><circle cx="10" cy="15" r="7" fill="none" stroke="#e0607a" stroke-width="4.5"/></g>`;
}
const THING = { steen: (x, y, s) => pebble(x, y, s), papier: (x, y, s) => sheet(x, y, s), schaar: (x, y, s) => scissors(x, y, s) };

// ---------- the hands ----------

function handBody(kind, fill, edge) {
  const l = `fill="${fill}" stroke="${edge}" stroke-width="3.5" stroke-linejoin="round"`;
  if (kind === 'steen') {
    return `<rect x="24" y="36" width="52" height="50" rx="18" ${l}/>
      <path d="M36 36v14M49 36v15M62 37v13" stroke="${edge}" stroke-width="3" stroke-linecap="round"/>
      <path d="M24 60c8-4 22-4 30 4" fill="none" stroke="${edge}" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  if (kind === 'papier') {
    return `<rect x="31" y="11" width="10" height="44" rx="5" ${l}/><rect x="43" y="6" width="10" height="48" rx="5" ${l}/>
      <rect x="55" y="10" width="10" height="44" rx="5" ${l}/><rect x="67" y="20" width="9" height="36" rx="4.5" ${l}/>
      <path d="M28 64c-8-6-14-14-12-18 3-5 10 0 16 8" ${l}/>
      <rect x="28" y="44" width="50" height="44" rx="16" ${l}/>`;
  }
  return `<rect x="34" y="8" width="11" height="44" rx="5.5" transform="rotate(-14 40 50)" ${l}/>
    <rect x="52" y="8" width="11" height="44" rx="5.5" transform="rotate(14 58 50)" ${l}/>
    <rect x="26" y="44" width="50" height="44" rx="17" ${l}/>
    <path d="M58 46c8-2 16 0 16 8M60 58c7-2 14 0 15 7" fill="none" stroke="${edge}" stroke-width="3" stroke-linecap="round"/>
    <path d="M26 66c8-4 18-4 24 2" fill="none" stroke="${edge}" stroke-width="3.5" stroke-linecap="round"/>`;
}

/** A hand: the child's (skin) or a friend's (its paw colour), with its thing in a badge. */
export function handSvg(kind, { friend = null, badge = true, cls = 'sps-hand-svg' } = {}) {
  const look = friend ? FRIEND_LOOK[friend] : null;
  const fill = look ? look.paw : SKIN.fill;
  const edge = look ? look.pawEdge : SKIN.edge;
  const b = badge ? `<circle cx="80" cy="80" r="17" fill="#ffffff" stroke="${INK}" stroke-width="2.5"/>${THING[kind](80, 80, 0.55)}` : '';
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${handBody(kind, fill, edge)}${b}</svg>`;
}

// ---------- the friends ----------

export function friendSvg(id, mood = '') {
  const c = FRIEND_LOOK[id];
  const l = `stroke="${c.dark}" stroke-width="3" stroke-linejoin="round"`;
  const happy = mood === 'happy';
  const oops = mood === 'oops'; // the child won the round: a surprised little O, never sad
  const mouth = happy ? `<path d="M40 70q10 10 20 0" fill="#c84a5c" ${l}/>` : oops ? `<ellipse cx="50" cy="72" rx="5" ry="6" fill="#c84a5c" ${l}/>` : `<path d="M42 70q8 6 16 0" fill="none" ${l} stroke-linecap="round"/>`;
  if (id === 'uil') {
    return `<svg class="sps-friend-svg" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M22 30l6-18 12 12M78 30l-6-18-12 12" fill="${c.fur}" ${l}/>
      <ellipse cx="50" cy="58" rx="34" ry="36" fill="${c.fur}" ${l}/>
      <ellipse cx="50" cy="72" rx="20" ry="18" fill="${c.light}"/>
      <path d="M40 70l4 4M50 74l4 4M44 80l4 4M56 70l4 4" stroke="${c.dark}" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="36" cy="44" r="14" fill="#ffffff" ${l}/><circle cx="64" cy="44" r="14" fill="#ffffff" ${l}/>
      <circle cx="37" cy="45" r="6.5" fill="${INK}"/><circle cx="63" cy="45" r="6.5" fill="${INK}"/>
      <circle cx="39" cy="42" r="2" fill="#fff"/><circle cx="65" cy="42" r="2" fill="#fff"/>
      <path d="M45 54l5 9 5-9z" fill="#f2b84b" ${l}/>
      ${oops ? `<ellipse cx="50" cy="70" rx="4" ry="5" fill="#c84a5c" ${l}/>` : ''}
      ${happy ? `<path d="M30 58q-4 4 0 6M70 58q4 4 0 6" fill="none" ${l}/>` : ''}
    </svg>`;
  }
  if (id === 'kikker') {
    return `<svg class="sps-friend-svg" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="31" cy="30" r="15" fill="${c.fur}" ${l}/><circle cx="69" cy="30" r="15" fill="${c.fur}" ${l}/>
      <ellipse cx="50" cy="62" rx="40" ry="30" fill="${c.fur}" ${l}/>
      <circle cx="31" cy="29" r="8.5" fill="#ffffff"/><circle cx="69" cy="29" r="8.5" fill="#ffffff"/>
      <circle cx="32" cy="30" r="4.5" fill="${INK}"/><circle cx="68" cy="30" r="4.5" fill="${INK}"/>
      <ellipse cx="50" cy="76" rx="22" ry="11" fill="${c.light}"/>
      <circle cx="26" cy="64" r="5" fill="#f29bb0" opacity="0.8"/><circle cx="74" cy="64" r="5" fill="#f29bb0" opacity="0.8"/>
      ${oops ? `<ellipse cx="50" cy="64" rx="6" ry="7" fill="#c84a5c" ${l}/>` : `<path d="M30 60q20 ${happy ? 18 : 10} 40 0" fill="${happy ? '#c84a5c' : 'none'}" ${l} stroke-linecap="round"/>`}
    </svg>`;
  }
  return `<svg class="sps-friend-svg" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="24" cy="30" r="9" fill="${c.fur}" ${l}/><circle cx="76" cy="30" r="9" fill="${c.fur}" ${l}/>
    <ellipse cx="50" cy="54" rx="36" ry="34" fill="${c.fur}" ${l}/>
    <ellipse cx="50" cy="66" rx="22" ry="17" fill="${c.light}"/>
    <circle cx="37" cy="48" r="5" fill="${INK}"/><circle cx="63" cy="48" r="5" fill="${INK}"/>
    <circle cx="38.5" cy="46.5" r="1.6" fill="#fff"/><circle cx="64.5" cy="46.5" r="1.6" fill="#fff"/>
    <ellipse cx="50" cy="58" rx="7" ry="5" fill="${c.dark}"/>
    <path d="M30 62h-14M30 66l-13 4M70 62h14M70 66l13 4" stroke="${c.dark}" stroke-width="2" stroke-linecap="round"/>
    ${mouth}
  </svg>`;
}

// ---------- who wins, and why ----------

/** The picture of one rule: the winning thing doing its thing to the losing one. */
export function whySvg(winner, cls = 'sps-why-svg') {
  let s;
  if (winner === 'steen') s = `${scissors(64, 50, 1.25, true)}<path d="M58 22l4-6M66 26l7-3M52 26l-6-4" stroke="#f2b84b" stroke-width="3.5" stroke-linecap="round"/>${pebble(36, 40, 1.15)}`;
  else if (winner === 'papier') s = `${sheet(50, 52, 1.6)}${pebble(50, 54, 0.85)}<path d="M26 34l14 14M74 34L60 48" stroke="#7a86a8" stroke-width="3" stroke-linecap="round"/><path d="M28 70c10 6 34 6 44 0" fill="none" stroke="#7a86a8" stroke-width="3" stroke-linecap="round"/>`;
  else s = `<g transform="rotate(-8 34 52)">${sheet(34, 52, 1.2)}</g><g transform="rotate(10 66 52)">${sheet(66, 52, 1.2)}</g><path d="M50 18v66" stroke="${INK}" stroke-width="2.5" stroke-dasharray="5 5"/>${scissors(50, 30, 1.1)}`;
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;
}

/** The three rules side by side (the menu and the how-to card). */
export function rulesSvg() {
  const one = (w, x) => `<g transform="translate(${x} 0)"><rect x="4" y="4" width="92" height="92" rx="20" fill="#ffffff" stroke="#e3dcf5" stroke-width="3"/>${whySvg(w).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  return `<svg class="sps-rules-svg" viewBox="0 0 316 100" aria-hidden="true">${one('steen', 0)}${one('papier', 108)}${one('schaar', 216)}</svg>`;
}

/** The home tile: a fist and a V facing each other, with the otter peeking in between. */
export function tileSvg() {
  const inner = (svg) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return `<svg class="sps-tile-svg" viewBox="0 0 120 100" aria-hidden="true">
    <g transform="translate(-2 30) scale(0.62)">${inner(handSvg('steen', { badge: false }))}</g>
    <g transform="translate(122 30) scale(-0.62 0.62)">${inner(handSvg('schaar', { friend: 'otter', badge: false }))}</g>
    <g transform="translate(36 0) scale(0.48)">${inner(friendSvg('otter', 'happy'))}</g>
  </svg>`;
}
