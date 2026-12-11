// Verhalen (Stories): the drawing helpers every picture shares (art.js for the world stories, art-ll.js for the
// Low Countries shelf): the ink, the outline strokes, eyes, mouths, cheeks and a few shapes. No ids, url(#),
// <use>, styles or text (tests/verhalen.test.js).
export const INK = '#3a2f6b';
export const SW = 3;
export const S = `stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"`;
export const S2 = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
export const CHEEK = '#f7b3c2';
export const SKIN = '#f1c9a5';
export const n1 = (v) => Math.round(v * 10) / 10;

/** A thing placed at (x, y) (its feet), scaled by s, mirrored when it faces left, turned by r degrees. */
export const place = (body, x, y, s = 1, flip = false, r = 0) => `<g transform="translate(${n1(x)} ${n1(y)})${r ? ` rotate(${r})` : ''} scale(${flip ? -s : s} ${s})">${body}</g>`;

export const eye = (x, y, r = 3.4) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${INK}"/><circle cx="${n1(x + r * 0.35)}" cy="${n1(y - r * 0.4)}" r="${n1(r * 0.38)}" fill="#fff"/>`;
export const shut = (x, y, w = 3.6) => `<path d="M${n1(x - w)} ${n1(y)}q${w} ${n1(w * 0.9)} ${n1(w * 2)} 0" fill="none" ${S2}/>`;
export const smile = (x, y, w = 5) => `<path d="M${n1(x - w)} ${n1(y)}q${w} ${n1(w * 0.85)} ${n1(w * 2)} 0" fill="none" ${S2}/>`;
export const laugh = (x, y, w = 6) => `<path d="M${n1(x - w)} ${n1(y)}q${w} ${n1(w * 1.3)} ${n1(w * 2)} 0z" fill="#e8708a" ${S2}/>`;
export const oh = (x, y, r = 3) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${r}" ry="${n1(r * 1.25)}" fill="#e8708a" ${S2}/>`;
export const cheek = (x, y, r = 4) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${CHEEK}"/>`;
/** Round shapes with one outline round all of them (each drawn with a stroke, then again without). */
export const blob = (circles, fill, sw = SW) =>
  circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw * 2}"/>`).join('') +
  circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
/** A thick line with an outline (a trunk, a neck): the ink a little wider, the colour on top. */
export const tube = (d, fill, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + SW * 2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const star4 = (x, y, r = 8, fill = '#ffd166') => `<path d="M${x} ${y - r}L${n1(x + r * 0.28)} ${n1(y - r * 0.28)}L${x + r} ${y}L${n1(x + r * 0.28)} ${n1(y + r * 0.28)}L${x} ${y + r}L${n1(x - r * 0.28)} ${n1(y + r * 0.28)}L${x - r} ${y}L${n1(x - r * 0.28)} ${n1(y - r * 0.28)}Z" fill="${fill}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
export const note = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="5.5" ry="4.2" transform="rotate(-20)" fill="${INK}"/><path d="M4.6 -1.5V-20q7 2 9 9" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/></g>`;
