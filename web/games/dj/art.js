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

// ---------- the scratch record and the one-shot pads ----------

/** The record (viewBox -100 -100 200 200): grooves, a label with a star, a white mark that shows it turning. */
export function recordSvg() {
  let grooves = '';
  for (let r = 42; r <= 92; r += 7) grooves += `<circle r="${r}" fill="none" stroke="#4b4291" stroke-width="1.5"/>`;
  return `<svg class="dj-record-svg" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="98" fill="#231f52"/>${grooves}
<path d="M-60 -60A85 85 0 0 1 30 -80" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.25"/>
<circle r="34" fill="#ffd166" stroke="#c98a00" stroke-width="3"/><path d="M0 -22l6.5 13.2 14.5 2.1-10.5 10.2 2.5 14.5L0 11.2l-13 6.8 2.5-14.5L-21 -6.7l14.5-2.1z" fill="#ff8a5b" stroke="#c4532a" stroke-width="2"/>
<rect x="-4" y="-96" width="8" height="26" rx="4" fill="#ffffff"/><circle r="4" fill="#231f52"/></svg>`;
}

const FX_ART = {
  rush: `<ellipse cx="28" cy="30" rx="18" ry="7" fill="#fff" stroke="#c4532a" stroke-width="2.5"/><path d="M10 30v10c0 4 8 7 18 7s18-3 18-7V30" fill="#ffb38f" stroke="#c4532a" stroke-width="2.5"/><path d="M8 18l4 4M16 12l3 5M26 9l1 5M36 10l-1 5M46 14l-3 4" stroke="#7a2f12" stroke-width="2.5" stroke-linecap="round"/>`,
  ohyeah: `<path d="M8 10h40a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H26l-10 8v-8H8a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" fill="#ffd166" stroke="#c98a00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="20" cy="20" r="3" fill="#7a2f12"/><circle cx="36" cy="20" r="3" fill="#7a2f12"/><path d="M17 27q11 12 22 0z" fill="#7a2f12"/><path d="M48 4l3 4M54 10l-4 2" stroke="#f08a2c" stroke-width="2.5" stroke-linecap="round"/>`,
  fill: `<ellipse cx="18" cy="38" rx="11" ry="5" fill="#ff8a5b" stroke="#c4532a" stroke-width="2"/><path d="M7 38v6c0 3 5 5 11 5s11-2 11-5v-6" fill="#ffb38f" stroke="#c4532a" stroke-width="2"/><ellipse cx="38" cy="32" rx="9" ry="4" fill="#ff8a5b" stroke="#c4532a" stroke-width="2"/><path d="M29 32v5c0 2 4 4 9 4s9-2 9-4v-5" fill="#ffb38f" stroke="#c4532a" stroke-width="2"/><path d="M14 8l8 18M44 6l-6 18" stroke="#7a2f12" stroke-width="3" stroke-linecap="round"/>`,
  laser: `<path d="M6 40L40 20" stroke="#ff6f91" stroke-width="5" stroke-linecap="round"/><path d="M40 20l8-4M42 26l8 2M36 14l2-8" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>`,
  tada: `<path d="M28 6l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#ffd166" stroke="#c98a00" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 44q6-6 10 0M34 46q6-6 10 0" fill="none" stroke="#a58cf0" stroke-width="3" stroke-linecap="round"/>`,
};

/** A one-shot pad's sign (viewBox 0 0 56 56). */
export function fxSvg(id) {
  return `<svg viewBox="0 0 56 56" aria-hidden="true">${FX_ART[id] || ''}</svg>`;
}

/** The colours of the five keys (the same order as the notes, low to high). */
export const KEY_COLOURS = Object.freeze(['#ff8a5b', '#ffd166', '#a8e3bf', '#7bdff2', '#a58cf0']);
