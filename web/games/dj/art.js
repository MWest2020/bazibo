// DJ-set's drawings, all ours, in code (no ids, url(#), styles or text in any drawing): a sign per
// track (a drum for the beat, a speaker for the bass, notes for the melody, a funny face for the
// fun sounds), the pads' dots (one, two or three: which loop), the turtle and the hare of the tempo
// slider, the record and play-your-set signs and the home tile.

/** Each track's colours (pad, its pressed edge, the sign), different by colour and by sign. */
export const TRACK_LOOK = Object.freeze({
  beat: Object.freeze({ pad: '#ffb38f', edge: '#d9663f', ink: '#7a2f12' }),
  bass: Object.freeze({ pad: '#9fd3f2', edge: '#2a7bb0', ink: '#163f63' }),
  melody: Object.freeze({ pad: '#a8e3bf', edge: '#2f8f5b', ink: '#14482b' }),
  fun: Object.freeze({ pad: '#ffe08a', edge: '#c98a00', ink: '#5c3d00' }),
});

const SIGNS = {
  beat: (c) => `<ellipse cx="24" cy="15" rx="15" ry="6" fill="#fff" stroke="${c}" stroke-width="2.5"/><path d="M9 15v16c0 3.3 6.7 6 15 6s15-2.7 15-6V15" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M14 20l6 14M34 20l-6 14" stroke="${c}" stroke-width="2"/><path d="M30 3l-6 9M38 6l-9 7" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>`,
  bass: (c) => `<rect x="10" y="4" width="28" height="40" rx="5" fill="#fff" stroke="${c}" stroke-width="2.5"/><circle cx="24" cy="30" r="9" fill="none" stroke="${c}" stroke-width="2.5"/><circle cx="24" cy="30" r="3" fill="${c}"/><circle cx="24" cy="13" r="4" fill="none" stroke="${c}" stroke-width="2.5"/>`,
  melody: (c) => `<path d="M17 36V10l20-5v26" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="12" cy="36" rx="6" ry="4.5" fill="${c}"/><ellipse cx="32" cy="31" rx="6" ry="4.5" fill="${c}"/><path d="M17 16l20-5" stroke="${c}" stroke-width="3"/>`,
  fun: (c) => `<circle cx="24" cy="24" r="17" fill="#fff" stroke="${c}" stroke-width="2.5"/><circle cx="18" cy="20" r="3" fill="${c}"/><path d="M27 20h6" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M15 28q9 9 18 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M34 6l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="${c}"/>`,
};

/** A track's sign (viewBox 0 0 48 48). */
export function trackSvg(track) {
  const look = TRACK_LOOK[track] || TRACK_LOOK.beat;
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${(SIGNS[track] || SIGNS.beat)(look.ink)}</svg>`;
}

/** A pad's face: the track's sign, small, and n dots (which loop of the track). */
export function padSvg(track, n) {
  const look = TRACK_LOOK[track] || TRACK_LOOK.beat;
  const dots = [];
  for (let k = 0; k < n; k++) dots.push(`<circle cx="${24 + (k - (n - 1) / 2) * 11}" cy="40" r="4" fill="${look.ink}"/>`);
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><g transform="translate(10 2) scale(0.58)">${(SIGNS[track] || SIGNS.beat)(look.ink)}</g>${dots.join('')}</svg>`;
}

/** The slow and the fast end of the tempo slider: a turtle and a hare. */
export function turtleSvg() {
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="22" cy="28" rx="14" ry="10" fill="#8fd3a0" stroke="#2f8f5b" stroke-width="2.5"/><path d="M14 26l8-6 8 6-8 6z" fill="none" stroke="#2f8f5b" stroke-width="2"/><circle cx="40" cy="27" r="5" fill="#8fd3a0" stroke="#2f8f5b" stroke-width="2.5"/><circle cx="41.5" cy="26" r="1.2" fill="#28245c"/><path d="M12 36v5M30 36v5" stroke="#2f8f5b" stroke-width="3" stroke-linecap="round"/></svg>`;
}

export function hareSvg() {
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="22" cy="30" rx="13" ry="9" fill="#e9d9c4" stroke="#8a6a45" stroke-width="2.5"/><circle cx="36" cy="22" r="6.5" fill="#e9d9c4" stroke="#8a6a45" stroke-width="2.5"/><path d="M34 16l-3-12M39 16l2-12" stroke="#8a6a45" stroke-width="3.5" stroke-linecap="round"/><circle cx="38" cy="21" r="1.3" fill="#28245c"/><path d="M14 38l-6 4M28 38l4 5" stroke="#8a6a45" stroke-width="3" stroke-linecap="round"/><path d="M2 24h6M1 30h5" stroke="#8a6a45" stroke-width="2" stroke-linecap="round" opacity="0.6"/></svg>`;
}

/** Record (a red dot), stop recording (a square in it), play your set (a disc with a play sign). */
export function recSvg(on) {
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="#fff" stroke="#9d4524" stroke-width="2.5"/>${on ? '<rect x="17" y="17" width="14" height="14" rx="2.5" fill="#d9363e"/>' : '<circle cx="24" cy="24" r="9" fill="#d9363e"/>'}</svg>`;
}

export function setSvg(on) {
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="#3b3478"/><circle cx="24" cy="24" r="12" fill="none" stroke="#6f66c4" stroke-width="1.5"/><circle cx="24" cy="24" r="6" fill="#ffd166"/>${on ? '<rect x="20" y="20" width="8" height="8" rx="1.5" fill="#3b3478"/>' : '<path d="M22 20.5v7l6-3.5z" fill="#3b3478"/>'}</svg>`;
}

/** The home tile: a DJ desk with two records and four lit pads. */
export function tileSvg() {
  const pads = ['beat', 'bass', 'melody', 'fun']
    .map((tr, k) => `<rect x="${14 + k * 24}" y="78" width="20" height="20" rx="5" fill="${TRACK_LOOK[tr].pad}" stroke="${TRACK_LOOK[tr].edge}" stroke-width="2"/>`)
    .join('');
  const disc = (cx) => `<circle cx="${cx}" cy="44" r="22" fill="#3b3478"/><circle cx="${cx}" cy="44" r="15" fill="none" stroke="#6f66c4" stroke-width="1.5"/><circle cx="${cx}" cy="44" r="6" fill="#ffd166"/>`;
  return `<svg class="dj-tile-svg" viewBox="0 0 120 120" aria-hidden="true"><rect x="4" y="14" width="112" height="94" rx="16" fill="#efeaff" stroke="#c8c2f0" stroke-width="3"/>${disc(34)}${disc(86)}${pads}</svg>`;
}
