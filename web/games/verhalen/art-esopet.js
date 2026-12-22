// Verhalen (Stories), the booklet "Esopet" (flag verhalen-esopet): the pictures of its fables, drawn in code in the
// house style of art.js (flat colours, a dark ink outline, dot eyes with a light, pink cheeks). Our own drawings: the
// dog, the fox, the raven, the lion and the stork are new here; the mice, the frogs, the heron, the birds, the hare
// and the tortoise of the other stories (art.js) and the cat, the log and the rope of Uit de Lage Landen (art-ll.js)
// are reused. Every animal is friendly: no teeth, no claws, nobody hurt. The fox is sly but never mean-looking.
// House rules: no ids, url(#), <use>, styles or text (tests/verhalen.test.js).
import { INK, S, S2, CHEEK, n1, place, eye, shut, smile, laugh, oh, cheek, blob, tube, note } from './draw.js';

const W = 400;
const H = 300;
const rect = (fill, y = 0, h = H) => `<rect x="0" y="${y}" width="${W}" height="${h}" fill="${fill}"/>`;
const sun = (x, y, r = 24) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd166" ${S}/>`;
const sorry = (x, y, w = 4) => `<path d="M${n1(x - w)} ${n1(y + 1)}q${w} ${-w * 0.8} ${w * 2} 0" fill="none" ${S2}/>`;

// ---------- the animals ----------

/** The dog, a friendly brown dog facing right. Poses: walk, look (head down to the water), oops (mouth open),
 *  sad (ears down, a small sorry mouth); `bone`: a bone in its mouth. */
function dog({ pose = 'walk', bone = false } = {}) {
  const c = '#c98b52';
  const d = '#8a5a3b';
  const down = pose === 'look' ? 14 : 0;
  const legs = [[-26, 0], [-12, 0], [14, 0], [28, 0]].map(([x], k) => `<rect x="${x - 5}" y="-26" width="10" height="26" rx="5" fill="${k % 2 ? c : d}" ${S2}/>`).join('');
  const face =
    pose === 'oops'
      ? `${eye(44, -58 + down, 3)}${oh(54, -46 + down, 3.2)}`
      : pose === 'sad'
        ? `${eye(44, -57 + down, 2.8)}${sorry(52, -46 + down, 3.6)}`
        : `${eye(44, -58 + down, 3)}${smile(52, -47 + down, 3.6)}`;
  const ear = pose === 'sad' ? `<path d="M28 -66q-8 10 -4 26q8 -4 10 -20z" fill="${d}" ${S}/>` : `<path d="M28 -68q-10 4 -8 22q10 -2 12 -16z" fill="${d}" ${S}/>`;
  const held = bone ? place(boneThing(), 62, -44 + down, 0.55, false, -8) : '';
  return `<path d="M-38 -40q-16 -10 -10 -28" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M-38 -40q-16 -10 -10 -28" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
    ${legs}<ellipse cx="0" cy="-36" rx="40" ry="18" fill="${c}" ${S}/><ellipse cx="4" cy="-30" rx="22" ry="8" fill="#e8c094"/>
    <g transform="translate(0 ${down})"><circle cx="40" cy="-56" r="18" fill="${c}" ${S}/><ellipse cx="56" cy="-48" rx="11" ry="8" fill="#e8c094" ${S2}/><circle cx="64" cy="-51" r="3.4" fill="${INK}"/>
    ${ear}${face}${cheek(40, -46, 3)}</g>${held}`;
}

/** The fox, orange with a white tip to its tail, facing right. Poses: stand, sit, talk (one paw up), laugh,
 *  sniff (nose up), sad (ears down); `cheese`: a piece of cheese in its mouth. */
function fox({ pose = 'stand', cheese = false } = {}) {
  const c = '#ef8a3c';
  const light = '#fff4e6';
  const sit = pose === 'sit' || pose === 'talk' || pose === 'sad';
  const up = pose === 'sniff' ? -10 : 0;
  // standing, the tail grows from the back end of the body; sitting, from the bottom of the body, curled along the ground
  // (until 13 Dec 2026 the sitting fox's tail hung in the air beside it, not attached)
  const tail = sit
    ? `<path d="M-14 -6q-30 6 -44 -22q14 10 32 4q6 0 12 2z" fill="${c}" ${S}/><path d="M-52 -22q-6 -2 -6 -6q6 2 12 2z" fill="${light}" ${S2}/>`
    : `<path d="M-30 -24q-34 -6 -40 -36q14 6 30 4" fill="${c}" ${S}/><path d="M-62 -48q-6 -6 -8 -12q8 4 14 4z" fill="${light}" ${S2}/>`;
  const body = sit
    ? `<path d="M-22 0q-6 -44 18 -54q22 10 16 54z" fill="${c}" ${S}/><path d="M-6 -4q-4 -30 8 -38q10 10 6 38z" fill="${light}"/>`
    : `${[-22, -8, 14, 26].map((x) => `<rect x="${x - 4.5}" y="-24" width="9" height="24" rx="4.5" fill="${c}" ${S2}/>`).join('')}<ellipse cx="0" cy="-32" rx="34" ry="15" fill="${c}" ${S}/><ellipse cx="6" cy="-26" rx="18" ry="6" fill="${light}"/>`;
  const hx = sit ? 6 : 34;
  const hy = (sit ? -66 : -50) + up;
  const paw = pose === 'talk' ? `<ellipse cx="${hx + 18}" cy="${hy + 24}" rx="5" ry="10" transform="rotate(-40 ${hx + 18} ${hy + 24})" fill="${c}" ${S2}/>` : '';
  const ears =
    pose === 'sad'
      ? `<path d="M${hx - 14} ${hy - 6}l-12 6 8 6z" fill="${c}" ${S}/><path d="M${hx + 6} ${hy - 14}l6 -6 4 12z" fill="${c}" ${S}/>`
      : `<path d="M${hx - 12} ${hy - 8}l-4 -20 14 10z" fill="${c}" ${S}/><path d="M${hx + 4} ${hy - 14}l8 -18 6 16z" fill="${c}" ${S}/>`;
  const face =
    pose === 'laugh'
      ? `${shut(hx - 2, hy - 2, 3)}${laugh(hx + 12, hy + 8, 4)}`
      : pose === 'sad'
        ? `${eye(hx - 1, hy - 2, 2.8)}${sorry(hx + 10, hy + 9, 3.4)}`
        : pose === 'talk'
          ? `${eye(hx - 1, hy - 3, 3)}${oh(hx + 12, hy + 8, 2.6)}`
          : `${eye(hx - 1, hy - 3, 3)}${smile(hx + 10, hy + 8, 3.4)}`;
  const held = cheese ? place(cheeseThing(), hx + 30, hy + 12, 0.5) : '';
  return `${tail}${body}${paw}${ears}<path d="M${hx - 16} ${hy}q2 -16 18 -16q14 0 18 12l14 8q-4 8 -16 10q-10 6 -20 2q-14 -4 -14 -16z" fill="${c}" ${S}/>
    <path d="M${hx + 6} ${hy + 10}q10 4 22 -4q-6 10 -16 10z" fill="${light}"/><circle cx="${hx + 34}" cy="${hy + 3}" r="3.4" fill="${INK}"/>${face}${cheek(hx + 2, hy + 6, 2.8)}${held}`;
}

/** The raven, a round dark-purple bird facing left (the scenes flip it to face the fox). Poses: sit, sing (beak open, notes), sad;
 *  `cheese`: a piece of cheese in its beak. */
function raven({ pose = 'sit', cheese = false } = {}) {
  const c = '#4a4363';
  const light = '#8a82a6';
  const open = pose === 'sing';
  const beak = open
    ? `<path d="M-12 -30l-16 -6 14 -2z" fill="#f2b33d" ${S2}/><path d="M-12 -26l-16 6 14 -1z" fill="#f2b33d" ${S2}/>`
    : `<path d="M-12 -30l-18 3 18 4z" fill="#f2b33d" ${S2}/>`;
  const face = pose === 'sing' ? shut(-4, -36, 2.8) : pose === 'sad' ? `${eye(-4, -35, 2.8)}` : eye(-4, -36, 3);
  const held = cheese && !open ? place(cheeseThing(), -30, -18, 0.42) : '';
  const notes = open ? `${note(-40, -44, 0.8)}${note(-56, -58, 0.7)}` : '';
  return `<path d="M-4 -2v4M4 -2v4" ${S2}/><path d="M14 -18l16 6 -6 -14z" fill="${c}" ${S}/>
    <ellipse cx="2" cy="-18" rx="17" ry="16" fill="${c}" ${S}/><ellipse cx="-2" cy="-12" rx="9" ry="7" fill="${light}"/>
    <ellipse cx="8" cy="-18" rx="10" ry="7" transform="rotate(20 8 -18)" fill="#3a3452" ${S2}/>
    <circle cx="-4" cy="-34" r="12" fill="${c}" ${S}/>${beak}${face}<circle cx="-2" cy="-28" r="2.4" fill="${CHEEK}"/>${held}${notes}`;
}

/** The lion, a big round golden lion facing right. Poses: sleep, stand, laugh, caught (in the rope net, a worried
 *  face), happy, hold (lying awake, one big front paw out flat in front of it: the mouse stands on it, held). */
function lion({ pose = 'stand' } = {}) {
  const c = '#f2b84b';
  const mane = '#d9822b';
  const lying = pose === 'sleep' || pose === 'caught' || pose === 'hold';
  const legs = pose === 'hold'
    ? `<ellipse cx="-20" cy="-6" rx="14" ry="7" fill="${c}" ${S2}/>${tube('M20 -16Q60 -8 100 -7', c, 13)}<ellipse cx="102" cy="-8" rx="12" ry="8" fill="${c}" ${S2}/><path d="M108 -10h4M107 -5h5" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`
    : lying
    ? `<ellipse cx="34" cy="-6" rx="16" ry="7" fill="${c}" ${S2}/><ellipse cx="-20" cy="-6" rx="14" ry="7" fill="${c}" ${S2}/>`
    : [[-30], [-14], [16], [32]].map(([x]) => `<rect x="${x - 6}" y="-30" width="12" height="30" rx="6" fill="${c}" ${S2}/>`).join('');
  const by = lying ? -22 : -42;
  const hx = lying ? 46 : 42;
  const hy = lying ? -36 : -66;
  const maneRing = Array.from({ length: 10 }, (_, k) => {
    const a = (k * 36 * Math.PI) / 180;
    return [n1(hx + Math.cos(a) * 18), n1(hy + Math.sin(a) * 18), 11];
  });
  const face =
    pose === 'sleep'
      ? `${shut(hx - 6, hy - 2, 3)}${shut(hx + 6, hy - 2, 3)}${smile(hx, hy + 8, 3)}`
      : pose === 'laugh' || pose === 'happy'
        ? `${shut(hx - 6, hy - 3, 3)}${shut(hx + 6, hy - 3, 3)}${laugh(hx, hy + 7, 4.5)}`
        : pose === 'caught'
          ? `${eye(hx - 6, hy - 3, 3)}${eye(hx + 6, hy - 3, 3)}${oh(hx, hy + 9, 3)}`
          : pose === 'hold'
            ? `${eye(hx - 5, hy - 1, 3)}${eye(hx + 7, hy - 1, 3)}${smile(hx + 1, hy + 9, 3)}`
          : `${eye(hx - 6, hy - 3, 3)}${eye(hx + 6, hy - 3, 3)}${smile(hx, hy + 8, 3.4)}`;
  return `<path d="M-44 ${by + 2}q-22 -4 -24 -24" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M-44 ${by + 2}q-22 -4 -24 -24" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
    ${blob([[-70, by - 24, 7]], mane, 2.2)}${legs}<ellipse cx="0" cy="${by}" rx="46" ry="${lying ? 18 : 22}" fill="${c}" ${S}/>
    ${blob(maneRing, mane, 2.6)}<circle cx="${hx}" cy="${hy}" r="17" fill="${c}" ${S}/>
    <circle cx="${hx - 13}" cy="${hy - 13}" r="5" fill="${c}" ${S2}/><circle cx="${hx + 13}" cy="${hy - 13}" r="5" fill="${c}" ${S2}/>
    <path d="M${hx - 3} ${hy + 3}h6l-3 3z" fill="${INK}"/>${face}${cheek(hx - 10, hy + 5, 3)}${cheek(hx + 10, hy + 5, 3)}`;
}

/** The stork, white with black wing tips and a long red beak, facing right. Poses: stand, peck (the beak down into a
 *  dish), drink (the beak down into a tall jar), sad, happy. */
function stork({ pose = 'stand' } = {}) {
  const white = '#fbfbff';
  const red = '#e8564b';
  const down = pose === 'peck' || pose === 'drink';
  const neck = pose === 'peck' ? 'M14 -60q16 -4 22 10' : pose === 'drink' ? 'M14 -62q12 -12 22 -16' : 'M14 -62q10 -18 0 -30q-8 -10 4 -18';
  const hx = pose === 'peck' ? 40 : pose === 'drink' ? 38 : 20;
  const hy = pose === 'peck' ? -40 : pose === 'drink' ? -84 : -112;
  const beak = down ? `<path d="M${hx + 6} ${hy + 4}l12 ${pose === 'drink' ? 36 : 26} -2 -26z" fill="${red}" ${S2}/>` : `<path d="M${hx + 9} ${hy - 3}l34 4 -34 6z" fill="${red}" ${S2}/>`;
  const face = pose === 'happy' ? shut(hx + 3, hy - 3, 2.8) : pose === 'sad' ? `${eye(hx + 3, hy - 2, 2.6)}` : eye(hx + 3, hy - 3, 2.8);
  return `<path d="M-6 0v-42M6 0v-42" stroke="${red}" stroke-width="3.6" stroke-linecap="round"/><path d="M-12 0h10M2 0h10" stroke="${red}" stroke-width="3" stroke-linecap="round"/>
    <path d="M-30 -54l-16 8 14 4z" fill="#3a3452" ${S}/>
    <ellipse cx="-4" cy="-56" rx="28" ry="17" transform="rotate(-12 -4 -56)" fill="${white}" ${S}/>
    <path d="M-30 -58q14 -14 34 -6q-6 14 -34 6z" fill="#3a3452" ${S2}/>
    ${tube(neck, white, 10)}<circle cx="${hx}" cy="${hy}" r="11" fill="${white}" ${S}/>${beak}${face}${cheek(hx, hy + 7, 2.6)}`;
}

// ---------- props ----------

function boneThing() {
  return `<path d="M-22 -8a6 6 0 1 1 6 -6h32a6 6 0 1 1 6 6a6 6 0 1 1 -6 6h-32a6 6 0 1 1 -6 -6z" fill="#fbf4e4" ${S}/>`;
}
function cheeseThing() {
  return `<path d="M-20 0v-16l36 -12v28z" fill="#ffd166" ${S}/><path d="M-20 -16l36 -12" fill="none" ${S2}/><circle cx="-6" cy="-8" r="3" fill="#f2b33d"/><circle cx="6" cy="-6" r="2.4" fill="#f2b33d"/><circle cx="4" cy="-16" r="2" fill="#f2b33d"/>`;
}
/** A flat dish with soup (`empty`: only a little left). */
const dish = ({ empty = false } = {}) => `<path d="M-40 -10q40 18 80 0z" fill="#9fc6e8" ${S}/>${empty ? '' : '<ellipse cx="0" cy="-9" rx="34" ry="3.4" fill="#f2b84b"/>'}<path d="M-40 -10h80" fill="none" ${S}/>`;
/** A tall narrow jar. */
const jar = () => `<path d="M-14 0v-50q0 -8 6 -12v-12h16v12q6 4 6 12v50z" fill="#c76f5a" ${S}/><path d="M-14 -30h28" stroke="#f2d0a4" stroke-width="4"/><path d="M-8 -74h16" fill="none" ${S2}/>`;
/** The rope net the lion is caught in, thrown over it (De leeuw en de muis 4): placed where the lying lion is, at its
 *  size, it lies over the lion's body and its mane and hangs down to the ground all round, a mesh of rope with a
 *  thicker rope as its edge. Until 13 Dec 2026 it was a dome of ribs standing on the ground round the lion, which read
 *  as a cage (the text says "een groot net van touw"). */
const net = () => {
  const col = '#c4a473';
  // the shape the net lies over: the lying lion's body (an ellipse) and its head with the mane (a circle), and the
  // rope hanging from them down to the ground
  const over = (x, y) => ((x / 50) ** 2 + ((y + 22) / 24) ** 2 <= 1) || ((x - 46) ** 2 + (y + 36) ** 2 <= 31 ** 2) || (x >= -50 && x <= 77 && y >= -22 && y <= 0);
  // the mesh: ropes in two directions, each drawn only where it lies on the lion; it leaves the face free (the lion's
  // worried look is the page)
  const face = (x, y) => (x - 46) ** 2 + (y + 36) ** 2 <= 15 ** 2;
  const lines = [];
  for (const dir of [1, -1]) {
    for (let c = -150; c <= 150; c += 19) {
      let seg = [];
      for (let t = -90; t <= 90; t += 2) {
        const x = c + t;
        const y = -dir * t * 0.9 - 30;
        if (over(x, y) && y <= 0 && !face(x, y)) seg.push(`${n1(x)} ${n1(y)}`);
        else if (seg.length) (lines.push(seg), (seg = []));
      }
      if (seg.length) lines.push(seg);
    }
  }
  const mesh = lines.filter((sg) => sg.length > 1).map((sg) => `M${sg[0]}L${sg[sg.length - 1]}`).join('');
  // the edge: over the top of the shape from the ground on the left to the ground on the right
  const top = [];
  for (let x = -50; x <= 77; x += 3) {
    let y = -80;
    while (!over(x, y) && y < 0) y += 1;
    top.push(`${x} ${y}`);
  }
  return `<path d="${mesh}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/><path d="M-50 0L${top.join('L')}L77 0" fill="none" stroke="${INK}" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M-50 0L${top.join('L')}L77 0" fill="none" stroke="${col}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
};
/** The net bitten through: two loose ends on the ground. */
const netOpen = () => `<path d="M-70 0q20 -16 40 -6t26 -4M10 -2q16 -12 34 -2t28 -6" fill="none" stroke="#c4a473" stroke-width="3.4" stroke-linecap="round"/>`;
/** An acorn and a few grains of barley (the field mouse's dinner). */
const acorn = () => `<ellipse cx="0" cy="-10" rx="8" ry="10" fill="#c98b52" ${S2}/><path d="M-10 -16q10 -10 20 0z" fill="#8a5a3b" ${S2}/><path d="M0 -24v-4" ${S2}/>${[16, 24, 30].map((x, k) => `<ellipse cx="${x}" cy="${-4 - (k % 2) * 3}" rx="3.4" ry="2.2" fill="#f2d07a" ${S2}/>`).join('')}`;
/** A cake on a stand (the town mouse's table). */
const cake = () => `<path d="M-24 0h48" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><rect x="-20" y="-26" width="40" height="24" rx="4" fill="#f7c6d4" ${S}/><path d="M-20 -18q10 6 20 0t20 0" fill="none" stroke="#fff" stroke-width="3"/><circle cx="0" cy="-30" r="4" fill="#e8564b" ${S2}/>`;
/** A bridge of planks over the water (seen from the side). */
// it rests on both banks of the brook (from 64 to 336 at x1.2 round 200): until 13 Dec 2026 it stopped short of them, over the water
const bridge = () => `<rect x="-118" y="-10" width="236" height="10" rx="3" fill="#b07a4f" ${S}/>${[-100, -60, -20, 20, 60, 100].map((x) => `<path d="M${x} -10v10" stroke="#8a5a3b" stroke-width="2"/>`).join('')}<path d="M-70 0v22M70 0v22" stroke="#8a5a3b" stroke-width="6" stroke-linecap="round"/>`;
/** The dog seen upside down in the water, paler, with its (bigger-looking) bone. */
const reflection = () => `<g transform="scale(1 -1)" opacity="0.45">${dog({ pose: 'look', bone: true })}</g><path d="M-40 6q20 4 40 0t40 0M-30 20q16 4 30 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8"/>`;
/** Ripples where something fell into the water. */
const ripples = () => `<ellipse cx="0" cy="0" rx="34" ry="8" fill="none" stroke="#fff" stroke-width="3"/><ellipse cx="0" cy="0" rx="18" ry="4" fill="none" stroke="#fff" stroke-width="3"/>`;
/** "Boom! Boom!": rumble marks round the mountain. */
const rumble = () => `<path d="M-60 0q-8 -10 0 -20M-74 -4q-12 -14 0 -30M60 0q8 -10 0 -20M74 -4q12 -14 0 -30" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
/** A small wooden door in the foot of the mountain, open, in the rock round it (`rock: false`: the door alone); `open: false`
 *  ('verhalen-kunst', De berg 1-3, before it opens): shut, the wooden door in its arch, its knob on the left (it opens on its hinges at the right). */
const door = ({ open = true, rock = true } = {}) =>
  `${rock ? `<path d="M-74 0q4 -48 40 -62q20 -18 44 -8q34 6 50 34q12 16 14 36z" fill="#a7bfb2" ${S}/><path d="M-40 -40l10 -6M30 -44l12 4M46 -20l10 2" stroke="#7f9a8c" stroke-width="2.4" stroke-linecap="round"/>` : ''}${open ? `<path d="M-18 0v-30q18 -22 36 0v30z" fill="#4a3426" ${S}/><path d="M18 0v-30l12 -6v40z" fill="#a0703f" ${S2}/>` : `<path d="M-18 0v-30q18 -22 36 0v30z" fill="#a0703f" ${S}/><path d="M0 -2v-38" stroke="#7a4f2a" stroke-width="2"/><circle cx="-9" cy="-16" r="2.6" fill="#ffd166" ${S2}/>`}`;
/** A tall wooden cupboard (the town house, Stadsmuis 5). */
const cupboard = () => `<rect x="-36" y="-120" width="72" height="120" rx="4" fill="#b07a4f" ${S}/><path d="M0 -116v112" stroke="${INK}" stroke-width="2.2"/><circle cx="-6" cy="-60" r="3" fill="#ffd166" ${S2}/><circle cx="6" cy="-60" r="3" fill="#ffd166" ${S2}/><path d="M-40 -122h80" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
/** A hole in the ground of the field, with a little round door (the field mouse's home). */
const mousehole = () => `<path d="M-30 0q0 -34 30 -34q30 0 30 34z" fill="#8a5a3b" ${S}/><path d="M-18 0q0 -20 18 -20q18 0 18 20z" fill="#4a3426"/>`;

/** Every thing of the booklet, by name: (options) => SVG with its feet at (0, 0). */
export const ES_THINGS = Object.freeze({
  dog,
  fox,
  raven,
  lion,
  stork,
  bone: () => boneThing(),
  cheese: () => cheeseThing(),
  dish,
  jar,
  net,
  netOpen,
  acorn,
  cake,
  bridge,
  reflection,
  ripples,
  rumble,
  door,
  mousehole,
  cupboard,
});

// ---------- backgrounds (400 x 300) ----------

const grass = (y = 232, fill = '#9fd67a', far = '#c4e6a8') => `<path d="M0 ${y - 40}q100 -40 200 -10t200 -16V${y}H0z" fill="${far}"/><path d="M0 ${y}q120 -14 220 -4t180 -6V${H}H0z" fill="${fill}" ${S}/>`;

const ES_BACKGROUNDS = Object.freeze({
  // a brook between two green banks (De hond en het bot)
  brook: () => `${rect('#cfe8ff')}${sun(330, 50)}<path d="M0 170q100 -20 200 -6t200 -12V${H}H0z" fill="#c4e6a8"/><path d="M0 214q200 -10 400 0V${H}H0z" fill="#8cc6e8" ${S}/><path d="M40 246q30 -6 60 0M230 262q30 -6 60 0M300 236q20 -4 40 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M0 214q30 -12 64 -6V300H0z" fill="#9fd67a" ${S}/><path d="M400 214q-30 -12 -64 -6V300H400z" fill="#9fd67a" ${S}/>`,
  // a big tree with a branch for the raven (De vos en de raaf)
  oak: () => `${rect('#e3f1ff')}${grass()}<path d="M70 236q10 -80 -2 -150" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/><path d="M70 236q10 -80 -2 -150" fill="none" stroke="#a0703f" stroke-width="22" stroke-linecap="round"/><path d="M72 120q60 -14 150 -10" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M72 120q60 -14 150 -10" fill="none" stroke="#a0703f" stroke-width="9" stroke-linecap="round"/>${blob([[30, 60, 44], [90, 40, 50], [160, 60, 40], [230, 80, 30]], '#6cbf5a', 2.6)}`,
  // the savanna in the sun (De leeuw en de muis)
  savanna: () => `${rect('#ffe9c2')}${sun(330, 60, 28)}<path d="M0 200q100 -24 200 -8t200 -10V${H}H0z" fill="#e8d08a"/><path d="M0 236q140 -14 400 0V${H}H0z" fill="#d9bf6a" ${S}/><path d="M300 200q0 -40 4 -60M276 150q30 -20 60 -6q-30 10 -60 6z" fill="#8cc97a" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`,
  // a field with tall grass and wheat (De stadsmuis en de veldmuis)
  wheatfield: () => `${rect('#e3f1ff')}${sun(60, 54, 22)}${grass(236, '#b8dc8a', '#e6d68a')}${[250, 280, 310, 340, 370].map((x) => `<path d="M${x} 236v-40" stroke="#c4a04a" stroke-width="2.4"/><ellipse cx="${x}" cy="194" rx="4" ry="9" fill="#f2d07a" ${S2}/>`).join('')}`,
  // a pond with reeds (De kikkers die een koning wilden)
  frogpond: () => `${rect('#d7efc9')}${sun(330, 50, 22)}<path d="M0 170q200 -20 400 0V${H}H0z" fill="#9fd67a"/><ellipse cx="200" cy="236" rx="190" ry="56" fill="#8cc6e8" ${S}/>${[30, 46, 360, 376].map((x) => `<path d="M${x} 210v-50" stroke="#5fa04a" stroke-width="3" stroke-linecap="round"/><ellipse cx="${x}" cy="160" rx="3.4" ry="9" fill="#a0703f" ${S2}/>`).join('')}`,
  // a checked cloth on the grass to eat on (De vos en de ooievaar)
  picnic: () => `${rect('#fff0d6')}${sun(70, 54, 22)}${grass(232, '#9fd67a', '#c4e6a8')}<path d="M70 250l260 0 40 40h-340z" fill="#f7d6dc" ${S}/>${[110, 160, 210, 260, 310].map((x) => `<path d="M${x} 250l${(x - 200) * 0.18} 40" stroke="#e8708a" stroke-width="5" opacity="0.6"/>`).join('')}<path d="M52 270h296" stroke="#e8708a" stroke-width="6" opacity="0.6"/>`,
});
export { ES_BACKGROUNDS };

/** The end page of a fable: the old booklet open, its left page the fable's cover picture, its right page
 *  lines of writing (no words: every word a child reads is in the page's text). `body`: the cover scene's
 *  inside (its background and things, without the outer svg). */
export function bookSvg(body) {
  const lines = [70, 92, 114, 136, 158, 180].map((y, k) => `<path d="M228 ${y}q${k % 2 ? 60 : 50} -4 ${k === 5 ? 70 : 128} 0" fill="none" stroke="#b9b2dc" stroke-width="5" stroke-linecap="round"/>`).join('');
  return `<svg class="vh-map-art" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
    <rect x="0" y="0" width="${W}" height="${H}" rx="24" fill="#efe6d6"/>
    <path d="M20 46q90 -24 180 4v226q-90 -26 -180 -4z" fill="#a8473e" ${S}/><path d="M380 46q-90 -24 -180 4v226q90 -26 180 -4z" fill="#a8473e" ${S}/>
    <path d="M30 40q84 -22 170 6v218q-86 -26 -170 -4z" fill="#fbf4e4" ${S}/><path d="M370 40q-84 -22 -170 6v218q86 -26 170 -4z" fill="#fbf4e4" ${S}/>
    <svg x="44" y="64" width="144" height="108" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${body}</svg>
    <rect x="44" y="64" width="144" height="108" rx="4" fill="none" ${S2}/>
    <path d="M52 196q60 -8 128 0M52 218q50 -6 100 0" fill="none" stroke="#b9b2dc" stroke-width="5" stroke-linecap="round"/>
    ${lines}<path d="M228 210q40 -4 80 0" fill="none" stroke="#b9b2dc" stroke-width="5" stroke-linecap="round"/>
    <path d="M200 46v218" stroke="${INK}" stroke-width="3"/>
  </svg>`;
}
