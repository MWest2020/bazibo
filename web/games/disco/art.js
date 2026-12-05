// Disco's drawings, all ours, in code (no ids, url(#), styles or text in any drawing): the three
// dancers (Blokje the cube, Bol the ball, Punt the triangle; friendly shapes with faces, arms and
// legs, nothing from a dance game or a franchise), the disco ball with its sparkles, the spotlights,
// a sign per move and per song, and the home tile. The dancers' moves are CSS on their groups
// (`dn-body`, `dn-arm-l`, `dn-arm-r`, `dn-leg-l`, `dn-leg-r`).

/** Each dancer's colours: body, its darker edge, and the cheeks. Different by shape and colour. */
export const LOOK = Object.freeze({
  blokje: Object.freeze({ body: '#ff8a5b', edge: '#c4532a', cheek: '#ff6f91' }),
  bol: Object.freeze({ body: '#56b6e8', edge: '#2a7bb0', cheek: '#ff8fb1' }),
  punt: Object.freeze({ body: '#a58cf0', edge: '#6a4fc4', cheek: '#ff8fb1' }),
});

const INK = '#28245c';

/** A face centred at (cx, cy), scaled by s: two eyes with a glint, rosy cheeks and a smile. */
export function face(cx, cy, cheek, s = 1) {
  const e = 5 * s;
  return `<circle cx="${cx - 11 * s}" cy="${cy}" r="${e}" fill="${INK}"/><circle cx="${cx + 11 * s}" cy="${cy}" r="${e}" fill="${INK}"/>
<circle cx="${cx - 12.5 * s}" cy="${cy - 2 * s}" r="${1.8 * s}" fill="#fff"/><circle cx="${cx + 9.5 * s}" cy="${cy - 2 * s}" r="${1.8 * s}" fill="#fff"/>
<circle cx="${cx - 19 * s}" cy="${cy + 9 * s}" r="${4.5 * s}" fill="${cheek}" opacity="0.7"/><circle cx="${cx + 19 * s}" cy="${cy + 9 * s}" r="${4.5 * s}" fill="${cheek}" opacity="0.7"/>
<path d="M${cx - 9 * s} ${cy + 9 * s}Q${cx} ${cy + 18 * s} ${cx + 9 * s} ${cy + 9 * s}" fill="none" stroke="${INK}" stroke-width="${3.5 * s}" stroke-linecap="round"/>`;
}

/**
 * Each dancer's build in the viewBox 0 0 100 140 (Aankleden dresses the same three, so its clothes
 * are fitted to these numbers): where the arms start (`shoulderY`, at x 20 and 80), the hips
 * (`hipX` from the middle, `hipY`), the face (`face`: x, y, scale) and the body's top and bottom.
 */
export const BUILD = Object.freeze({
  blokje: Object.freeze({ shoulderY: 56, hipX: 15, hipY: 94, face: Object.freeze([50, 58, 1]), top: 28, bottom: 94 }),
  bol: Object.freeze({ shoulderY: 58, hipX: 14, hipY: 92, face: Object.freeze([50, 60, 1]), top: 28, bottom: 96 }),
  punt: Object.freeze({ shoulderY: 66, hipX: 16, hipY: 96, face: Object.freeze([50, 70, 0.85]), top: 14, bottom: 96 }),
});

function limbs(look, shoulderY, hipX, hipY) {
  const arm = (side) => {
    const x = side < 0 ? 20 : 80;
    return `<path d="M${x} ${shoulderY}L${x + side * 16} ${shoulderY + 18}" stroke="${look.edge}" stroke-width="7" stroke-linecap="round"/><circle cx="${x + side * 17}" cy="${shoulderY + 20}" r="6" fill="${look.body}" stroke="${look.edge}" stroke-width="3"/>`;
  };
  const leg = (side) => `<path d="M${50 + side * hipX} ${hipY}L${50 + side * (hipX + 2)} 128" stroke="${look.edge}" stroke-width="7" stroke-linecap="round"/>`;
  const foot = (side) => `<ellipse cx="${50 + side * (hipX + 6)}" cy="131" rx="10" ry="5.5" fill="${INK}"/>`;
  const one = { armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1), footL: foot(-1), footR: foot(1) };
  return {
    ...one,
    arms: `<g class="dn-arm-l">${one.armL}</g><g class="dn-arm-r">${one.armR}</g>`,
    legs: `<g class="dn-leg-l">${one.legL}${one.footL}</g><g class="dn-leg-r">${one.legR}${one.footR}</g>`,
  };
}

/** A dancer's body without its face (the shape, its edge and the shine). */
export function bodyShape(id) {
  const look = LOOK[id] || LOOK.blokje;
  if (id === 'bol') return `<circle cx="50" cy="62" r="34" fill="${look.body}" stroke="${look.edge}" stroke-width="4"/><path d="M28 46Q36 34 50 32" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.6"/>`;
  if (id === 'punt') return `<path d="M50 20L86 96H14Z" fill="${look.body}" stroke="${look.edge}" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="20" r="6" fill="#ffd166" stroke="${look.edge}" stroke-width="3"/>`;
  return `<rect x="17" y="28" width="66" height="66" rx="12" fill="${look.body}" stroke="${look.edge}" stroke-width="4"/><path d="M17 40Q17 28 29 28H71" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.55"/>`;
}

/**
 * A dancer in parts, so clothes can go between them: { legs, arms, body, face } (SVG strings), and
 * each limb on its own without its group (`armL`, `armR`, `legL`, `legR`, the bare feet `footL`,
 * `footR`), so Aankleden's clothes can move with the arm or leg they are on (wardrobe.js).
 */
export function dancerParts(id) {
  const key = BUILD[id] ? id : 'blokje';
  const look = LOOK[key];
  const b = BUILD[key];
  const l = limbs(look, b.shoulderY, b.hipX, b.hipY);
  return { ...l, body: bodyShape(key), face: face(b.face[0], b.face[1], look.cheek, b.face[2]) };
}

/** A dancer, standing (viewBox 0 0 100 140, its feet at the bottom). */
export function dancerSvg(id) {
  const p = dancerParts(id);
  return `<svg class="dn-svg" viewBox="0 0 100 140" aria-hidden="true">${p.legs}<g class="dn-body">${p.arms}${p.body}${p.face}</g></svg>`;
}

/** The disco ball on its string, with sparkles round it (`dc-sparkles` turns slowly while the music plays). */
export function ballSvg() {
  let facets = '';
  for (let y = -30; y <= 30; y += 10) {
    const w = Math.sqrt(Math.max(0, 36 * 36 - y * y));
    facets += `<path d="M${-w} ${y}H${w}" stroke="#8b88b0" stroke-width="1.5"/>`;
  }
  for (const x of [-24, -12, 0, 12, 24]) facets += `<path d="M${x} -34Q${x * 1.25} 0 ${x} 34" fill="none" stroke="#8b88b0" stroke-width="1.5"/>`;
  const shine = [[-14, -16], [10, -22], [18, 6], [-6, 14], [-22, 4]].map(([x, y]) => `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" fill="#fff" transform="rotate(45 ${x} ${y})"/>`).join('');
  const sparkles = [0, 60, 120, 180, 240, 300]
    .map((a) => {
      const r = (a * Math.PI) / 180;
      const x = (Math.cos(r) * 56).toFixed(1);
      const y = (Math.sin(r) * 56).toFixed(1);
      return `<path d="M${x} ${Number(y) - 7}L${Number(x) + 2} ${Number(y) - 2}L${Number(x) + 7} ${y}L${Number(x) + 2} ${Number(y) + 2}L${x} ${Number(y) + 7}L${Number(x) - 2} ${Number(y) + 2}L${Number(x) - 7} ${y}L${Number(x) - 2} ${Number(y) - 2}Z" fill="#fff6c9"/>`;
    })
    .join('');
  return `<svg class="dc-ball-svg" viewBox="-70 -110 140 180" aria-hidden="true"><path d="M0 -110V-36" stroke="#d8d4ee" stroke-width="3"/>
<g class="dc-sparkles">${sparkles}</g><circle r="36" fill="#d9d6ea" stroke="#6f6b99" stroke-width="3"/>${facets}${shine}</svg>`;
}

/** Two soft spotlight cones from the top corners; their colour comes from the lights (CSS). */
export function spotsSvg() {
  return `<svg class="dc-spots-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
<path class="dc-spot dc-spot-a" d="M4 0L12 0L46 100L14 100Z"/><path class="dc-spot dc-spot-b" d="M88 0L96 0L86 100L54 100Z"/></svg>`;
}

const MOVE_ART = {
  // the cube doing it, small, with a line that shows the movement
  jump: `<rect x="14" y="10" width="20" height="20" rx="4" fill="${LOOK.blokje.body}" stroke="${LOOK.blokje.edge}" stroke-width="2"/><path d="M24 44V34M19 39l5-5 5 5" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  spin: `<rect x="14" y="14" width="20" height="20" rx="4" fill="${LOOK.blokje.body}" stroke="${LOOK.blokje.edge}" stroke-width="2"/><path d="M8 24a16 16 0 1 0 6-12.5" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M8 8v6h6" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  arms: `<rect x="14" y="20" width="20" height="20" rx="4" fill="${LOOK.blokje.body}" stroke="${LOOK.blokje.edge}" stroke-width="2"/><path d="M14 24L6 8M34 24l8-16" fill="none" stroke="${LOOK.blokje.edge}" stroke-width="3.5" stroke-linecap="round"/><circle cx="6" cy="7" r="3.5" fill="${LOOK.blokje.body}"/><circle cx="42" cy="7" r="3.5" fill="${LOOK.blokje.body}"/>`,
  wiggle: `<rect x="14" y="12" width="20" height="20" rx="4" fill="${LOOK.blokje.body}" stroke="${LOOK.blokje.edge}" stroke-width="2" transform="rotate(-12 24 22)"/><path d="M6 40q4-5 8 0t8 0 8 0 8 0 8 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
};

/** The sign on a move button (viewBox 0 0 48 48). */
export function moveSvg(id) {
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${MOVE_ART[id] || ''}</svg>`;
}

/** The lights button: three coloured lamps; the confetti button: falling bits. */
export function lightsSvg() {
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 8H44" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
${[['#ff8fb1', 10], ['#ffd166', 24], ['#7bdff2', 38]].map(([c, x]) => `<path d="M${x} 8v6" stroke="${INK}" stroke-width="2"/><path d="M${x - 7} 26a7 7 0 0 1 14 0Z" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="M${x - 9} 44L${x - 4} 28H${x + 4}L${x + 9} 44Z" fill="${c}" opacity="0.45"/>`).join('')}</svg>`;
}

export const CONFETTI = Object.freeze(['#ff8fb1', '#ffd166', '#7bdff2', '#b8f2a0', '#c3a6ff', '#ffb26b']);

export function confettiSvg() {
  const bits = [[8, 10, 0], [22, 6, 1], [36, 12, 2], [14, 24, 3], [30, 26, 4], [40, 32, 5], [10, 38, 1], [24, 40, 2]];
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${bits.map(([x, y, c], k) => `<rect x="${x - 3}" y="${y - 2}" width="7" height="4" rx="1.5" fill="${CONFETTI[c]}" stroke="${INK}" stroke-width="1" transform="rotate(${k * 37} ${x} ${y})"/>`).join('')}</svg>`;
}

/** A song's picture (viewBox 0 0 48 48): the cube, the disco ball, a star, a little robot. */
export function songSvg(id) {
  let s = '';
  if (id === 'blokjes') s = `<rect x="10" y="10" width="28" height="28" rx="6" fill="${LOOK.blokje.body}" stroke="${LOOK.blokje.edge}" stroke-width="2.5"/>${face(24, 22, LOOK.blokje.cheek, 0.45)}`;
  else if (id === 'discobal') s = `<path d="M24 2v8" stroke="${INK}" stroke-width="2"/><circle cx="24" cy="26" r="15" fill="#d9d6ea" stroke="#6f6b99" stroke-width="2.5"/><path d="M10 22H38M10 30H38M24 11V41M16 13Q12 26 16 39M32 13Q36 26 32 39" fill="none" stroke="#8b88b0" stroke-width="1.5"/>`;
  else if (id === 'sterretjes') s = `<path d="M24 5l5.7 11.7 12.8 1.8-9.3 9 2.2 12.8L24 34.3 12.6 40.3l2.2-12.8-9.3-9 12.8-1.8z" fill="#ffd166" stroke="#c98a00" stroke-width="2.5" stroke-linejoin="round"/>`;
  else s = `<path d="M24 4v6" stroke="${INK}" stroke-width="2.5"/><circle cx="24" cy="4" r="3" fill="#ff8fb1"/><rect x="9" y="10" width="30" height="26" rx="7" fill="#8fd3c7" stroke="#2a8f88" stroke-width="2.5"/><circle cx="18" cy="22" r="4" fill="${INK}"/><circle cx="30" cy="22" r="4" fill="${INK}"/><path d="M17 30h14" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><path d="M4 20v8M44 20v8" stroke="#2a8f88" stroke-width="4" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${s}</svg>`;
}

/** The home tile: the cube dancing under the disco ball. */
export function tileSvg() {
  return `<svg class="dc-tile-svg" viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#3b3478"/>
<path d="M60 0V18" stroke="#d8d4ee" stroke-width="2"/><circle cx="60" cy="30" r="13" fill="#d9d6ea" stroke="#6f6b99" stroke-width="2"/><path d="M48 27H72M48 33H72M60 17V43" stroke="#8b88b0" stroke-width="1.2"/>
<path d="M8 0L18 0L46 120H14Z" fill="#ff8fb1" opacity="0.28"/><path d="M102 0L112 0L106 120H74Z" fill="#7bdff2" opacity="0.28"/>
<rect x="0" y="100" width="30" height="20" fill="#ff8fb1" opacity="0.8"/><rect x="30" y="100" width="30" height="20" fill="#ffd166" opacity="0.8"/><rect x="60" y="100" width="30" height="20" fill="#7bdff2" opacity="0.8"/><rect x="90" y="100" width="30" height="20" fill="#b8f2a0" opacity="0.8"/>
<g transform="translate(33 46) scale(0.54) rotate(-8 50 70)">${dancerSvg('blokje').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`;
}
