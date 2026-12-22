// Verhalen (Stories), the shelf "Uit de Lage Landen" (flag verhalen-lage-landen): the pictures of its six
// stories, drawn in code in the house style of art.js (flat colours, a dark ink outline, dot eyes with a light,
// pink cheeks). Our own drawings; three of Kaartpuzzel's province pictures are reused where they fit (the
// hunebed, the windmill and the Limburg hill: kaart/icons.js, ours, MIT).
//
// The people are plain and friendly, in simple clothes of no particular century; nobody is drawn as a
// joke about a town or a region. The earth folk of the Limburg tale are our own design: small, round and
// earth-coloured, with a cap like an acorn cup and a mossy beard, never a pointed red hat. The giant is a
// child's daydream: big, round and smiling. Beiaard is a friendly long horse; no armour, no swords.
// House rules: no ids, url(#), <use>, styles or text (tests/verhalen.test.js).
import { INK, S, S2, SKIN, n1, place, eye, shut, smile, laugh, oh, cheek, blob, tube, star4 } from './draw.js';
import { iconInner } from '../kaart/icons.js';

const W = 400;
const H = 300;
const rect = (fill, y = 0, h = H) => `<rect x="0" y="${y}" width="${W}" height="${h}" fill="${fill}"/>`;
const sun = (x, y, r = 24) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd166" ${S}/>`;
const cloud = (fill = '#fff') => blob([[-30, -10, 18], [-8, -20, 24], [18, -14, 20], [36, -8, 14]], fill, 2.4);
const quiet = (x, y, w = 4) => `<path d="M${n1(x - w)} ${n1(y)}h${n1(w * 2)}" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
const waveLine = (y, x0 = 0, x1 = W, step = 40, col = '#fff') =>
  `<path d="M${x0} ${y}${Array.from({ length: Math.ceil((x1 - x0) / step) }, () => `q${step / 4} -6 ${step / 2} 0t${step / 2} 0`).join('')}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`;

// ---------- people ----------

const FACES = {
  smile: (y) => `${eye(-6, y, 2.8)}${eye(6, y, 2.8)}${smile(0, y + 9, 4.4)}`,
  happy: (y) => `${shut(-6, y, 3.2)}${shut(6, y, 3.2)}${laugh(0, y + 9, 5)}`,
  oh: (y) => `${eye(-6, y, 3.2)}${eye(6, y, 3.2)}${oh(0, y + 10, 3)}`,
  quiet: (y) => `${eye(-6, y + 1, 2.6)}${eye(6, y + 1, 2.6)}${quiet(0, y + 10, 3.6)}`,
  sleep: (y) => `${shut(-6, y, 3)}${shut(6, y, 3)}${smile(0, y + 9, 3.6)}`,
};

/**
 * A grown-up or a child of the stories, facing us, feet at (0, 0). Options: `coat` (colour), `hair`
 * (colour), `style` ('short', 'bun', 'long', 'curly', 'bald'), `beard`, `hat` ('cap', 'captain', 'brim'),
 * `dress` (a long skirt instead of legs), `chain` (a gold chain over the coat), `kid` (smaller, a bigger
 * head), `pose` ('stand', 'wave', 'point', 'up', 'hold', 'pull', 'think', 'share'), `face` (FACES).
 */
function folk({ coat = '#5b7fc7', hair = '#6b4a2f', style = 'short', beard = false, hat = '', dress = false, chain = false, kid = false, pose = 'stand', face = 'smile', trousers = '#5a5a78' } = {}) {
  const k = kid ? 0.72 : 1;
  const hy = kid ? -60 : -78; // the head's centre
  const hr = kid ? 16 : 18;
  const sy = kid ? -42 : -56; // the shoulders
  const sleeve = (x, y, r) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${n1(x - 6 * k)}" y="${y}" width="${n1(12 * k)}" height="${n1(26 * k)}" rx="${n1(6 * k)}" fill="${coat}" ${S}/><circle cx="${x}" cy="${n1(y + 28 * k)}" r="${n1(5.5 * k)}" fill="${SKIN}" ${S2}/></g>`;
  const ax = n1(19 * k);
  const arms = {
    wave: `${sleeve(-ax, sy, 20)}${sleeve(ax, sy, -150)}`,
    point: `${sleeve(-ax, sy, 14)}${sleeve(ax, sy, -100)}`,
    up: `${sleeve(-ax, sy, 150)}${sleeve(ax, sy, -150)}`,
    hold: `${sleeve(-ax, sy, -50)}${sleeve(ax, sy, 50)}`,
    share: `${sleeve(-ax, sy, -60)}${sleeve(ax, sy, 60)}`,
    pull: `${sleeve(-ax, sy, -80)}${sleeve(ax, sy, -100)}`,
    think: `${sleeve(-ax, sy, 14)}${sleeve(ax, sy, -165)}`,
  }[pose] || `${sleeve(-ax, sy, 14)}${sleeve(ax, sy, -14)}`;
  const legs = dress
    ? `<path d="M${n1(-20 * k)} ${n1(-34 * k)}L${n1(-28 * k)} -2h${n1(56 * k)}L${n1(20 * k)} ${n1(-34 * k)}z" fill="${coat}" ${S}/><ellipse cx="-9" cy="-1" rx="7" ry="3.6" fill="#6b4128" ${S2}/><ellipse cx="9" cy="-1" rx="7" ry="3.6" fill="#6b4128" ${S2}/>`
    : `<rect x="${n1(-13 * k)}" y="${n1(-26 * k)}" width="${n1(11 * k)}" height="${n1(24 * k)}" rx="5" fill="${trousers}" ${S}/><rect x="${n1(2 * k)}" y="${n1(-26 * k)}" width="${n1(11 * k)}" height="${n1(24 * k)}" rx="5" fill="${trousers}" ${S}/>
       <ellipse cx="${n1(-8 * k)}" cy="-2" rx="${n1(9 * k)}" ry="4.5" fill="#6b4128" ${S2}/><ellipse cx="${n1(8 * k)}" cy="-2" rx="${n1(9 * k)}" ry="4.5" fill="#6b4128" ${S2}/>`;
  const by = kid ? -18 : -24;
  const body = `<path d="M${n1(-22 * k)} ${by}q${n1(-2 * k)} ${n1(-38 * k)} ${n1(22 * k)} ${n1(-40 * k)}q${n1(24 * k)} ${n1(2 * k)} ${n1(22 * k)} ${n1(40 * k)}z" fill="${coat}" ${S}/>`;
  const gold = chain ? `<path d="M${n1(-12 * k)} ${n1(sy - 4)}q${n1(12 * k)} 22 ${n1(24 * k)} 0" fill="none" stroke="#ffd166" stroke-width="4"/><circle cx="0" cy="${n1(sy + 12)}" r="4.5" fill="#ffd166" ${S2}/>` : '';
  const top =
    style === 'bun'
      ? `<circle cx="0" cy="${hy - hr - 4}" r="9" fill="${hair}" ${S}/><path d="M${-hr} ${hy - 2}q0 ${-hr - 4} ${hr} ${-hr - 4}q${hr} 0 ${hr} ${hr + 4}q-6 -12 ${-hr} -12q${-hr + 6} 0 ${-hr} 12z" fill="${hair}" ${S}/>`
      : style === 'long'
        ? `<path d="M${-hr - 2} ${hy + 18}q-4 ${-hr - 22} ${hr + 2} ${-hr - 22}q${hr + 6} 0 ${hr + 2} ${hr + 22}q-4 -10 -6 -22q-8 -6 ${-hr + 2} -8q${-hr + 4} 2 ${-hr + 2} 8q-2 12 -6 22z" fill="${hair}" ${S}/>`
        : style === 'curly'
          ? blob([[-12, hy - 12, 8], [0, hy - 17, 9], [12, hy - 12, 8], [-16, hy - 2, 6], [16, hy - 2, 6]], hair, 2.2)
          : style === 'bald'
            ? `<path d="M${-hr} ${hy - 4}q-6 -2 -6 6q4 6 8 4z" fill="${hair}" ${S}/><path d="M${hr} ${hy - 4}q6 -2 6 6q-4 6 -8 4z" fill="${hair}" ${S}/>`
            : `<path d="M${-hr - 1} ${hy + 2}q-2 ${-hr - 8} ${hr + 1} ${-hr - 8}q${hr + 3} 0 ${hr + 1} ${hr + 8}q-6 -12 ${-hr - 1} -12q${-hr + 5} 0 ${-hr - 1} 12z" fill="${hair}" ${S}/>`;
  const whiskers = beard ? `<path d="M-12 ${hy + 6}q12 22 24 0q-2 10 -12 12q-10 -2 -12 -12z" fill="${hair}" ${S2}/>` : '';
  const cap =
    hat === 'captain'
      ? `<path d="M-19 ${hy - 8}q19 -22 38 0z" fill="#2f3f6e" ${S}/><path d="M-22 ${hy - 8}h30" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="${hy - 16}" r="3" fill="#ffd166"/>`
      : hat === 'brim'
        ? `<path d="M-14 ${hy - 12}q2 -16 14 -16q12 0 14 16z" fill="#4a3f6b" ${S}/><path d="M-26 ${hy - 11}h52" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M-25 ${hy - 11}h50" stroke="#4a3f6b" stroke-width="2.4" stroke-linecap="round"/>`
        : hat === 'cap'
          ? `<path d="M-17 ${hy - 6}q0 -18 17 -18q17 0 17 18z" fill="#e8b04f" ${S}/><path d="M6 ${hy - 7}h20" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
          : '';
  const lean = pose === 'pull' ? -10 : 0;
  return `<g transform="rotate(${lean})">${legs}${body}${gold}${arms}<circle cx="0" cy="${hy}" r="${hr}" fill="${SKIN}" ${S}/>${whiskers}${top}${cap}${(FACES[face] || FACES.smile)(hy - 2)}${cheek(-11, hy + 5, 3.4)}${cheek(11, hy + 5, 3.4)}</g>`;
}

// the cast: each story's people keep their look on every page (the options of folk, a pose and a face from the scene)
const CAST = Object.freeze({
  lady: { coat: '#8a5cc2', hair: '#7a4a2a', style: 'bun', dress: true, chain: true },
  captain: { coat: '#3f5a9a', hair: '#dcd8e6', beard: true, hat: 'captain' },
  townA: { coat: '#4bb08a', hair: '#4a3f6b', style: 'short' },
  townB: { coat: '#e09a4f', hair: '#c9a26b', style: 'long', dress: true },
  townC: { coat: '#d9736b', hair: '#3a2f4b', style: 'curly' },
  mayor: { coat: '#c4543f', hair: '#8a7a6a', style: 'bald', chain: true, hat: 'brim' },
  fisherA: { coat: '#f2c14e', hair: '#6b4a2f', hat: 'cap', trousers: '#4f6a8f' },
  fisherB: { coat: '#f2c14e', hair: '#c9a26b', style: 'long', trousers: '#4f6a8f' },
  grandpa: { coat: '#5b7fc7', hair: '#dcd8e6', style: 'bald', beard: true },
  fenna: { coat: '#e85d75', hair: '#e0b04a', style: 'long', kid: true, trousers: '#4f6a8f' },
  jelle: { coat: '#4f8fe0', hair: '#6b4a2f', style: 'short', kid: true },
  lotte: { coat: '#f59a2e', hair: '#5a3a2a', style: 'curly', kid: true, trousers: '#6a5a8f' },
  mum: { coat: '#4bb08a', hair: '#5a3a2a', style: 'bun', dress: true },
  dad: { coat: '#7a6ac2', hair: '#5a3a2a', style: 'short', beard: true },
  kidA: { coat: '#b06ad9', hair: '#3a2f4b', style: 'curly', kid: true },
  kidB: { coat: '#4bbf6a', hair: '#e0b04a', style: 'short', kid: true, trousers: '#6a5a8f' },
  // the four brothers of Beiaard, in the colours they wear on the horse (horse())
  reinout: { coat: '#4f8fe0', hair: '#6b4a2f', style: 'short', trousers: '#4a3f6b' },
  adelaert: { coat: '#f2c14e', hair: '#c9a26b', style: 'short', trousers: '#4a3f6b' },
  writsaert: { coat: '#4bb08a', hair: '#3a2f4b', style: 'curly', trousers: '#4a3f6b' },
  ritsaert: { coat: '#e85d75', hair: '#8a5a3b', style: 'short', trousers: '#4a3f6b' },
});

/** One of the cast (CAST) in a pose with a face: { who, pose, face }. */
const who = ({ who: id = 'townA', pose, face } = {}) => folk({ ...CAST[id], ...(pose ? { pose } : {}), ...(face ? { face } : {}) });

/** The giant of a child's daydream (Hunebedden 3-4): big, round and smiling, lifting a stone like a marble. */
function giant({ pose = 'lift' } = {}) {
  const coat = '#7fb069';
  // lifting: the stone held up between its two hands, high over its head (the hands on the stone's sides)
  const stone = pose === 'lift' ? `<ellipse cx="0" cy="-250" rx="30" ry="19" fill="#adb5c2" ${S}/><path d="M-16 -256q10 -6 22 -4" fill="none" stroke="#fff" stroke-width="3" opacity="0.6"/><circle cx="-31" cy="-247" r="11" fill="${SKIN}" ${S}/><circle cx="31" cy="-247" r="11" fill="${SKIN}" ${S}/>` : '';
  const arms = pose === 'lift' ? `${tube('M-34 -150q-22 -50 3 -97', coat, 20)}${tube('M34 -150q22 -50 -3 -97', coat, 20)}` : `${tube('M-36 -150q-22 30 -16 60', coat, 20)}${tube('M36 -150q22 30 16 60', coat, 20)}`;
  return `<rect x="-30" y="-60" width="24" height="58" rx="10" fill="#8a6a4a" ${S}/><rect x="6" y="-60" width="24" height="58" rx="10" fill="#8a6a4a" ${S}/>
    <ellipse cx="-18" cy="-2" rx="20" ry="8" fill="#6b4128" ${S}/><ellipse cx="18" cy="-2" rx="20" ry="8" fill="#6b4128" ${S}/>
    <path d="M-46 -50q-6 -100 46 -106q52 6 46 106z" fill="${coat}" ${S}/><path d="M-40 -70h80" stroke="#5f8f4c" stroke-width="8"/>
    ${arms}${stone}<circle cx="0" cy="-176" r="30" fill="${SKIN}" ${S}/>
    ${blob([[-22, -196, 12], [-6, -206, 14], [12, -204, 13], [26, -192, 10]], '#b5674a', 2.6)}
    ${shut(-10, -178, 4)}${shut(10, -178, 4)}${laugh(0, -164, 7)}${cheek(-18, -168, 5)}${cheek(18, -168, 5)}`;
}

/** Beiaard, the magic horse that grows longer for every brother (Het Ros Beiaard). `riders` 0-4 brothers
 *  on its back; the body is longer for each; `pose`: 'stand', 'jump' (front legs tucked), 'run'. Facing right.
 *  The brothers sit ON the horse (Mark, 13 Dec 2026: "de broers zitten erin ipv erop gezadeld"): the body first,
 *  then one long blanket over the back, then each brother sitting on top of it, his leg hanging down over the
 *  horse's side and his boot below the blanket. Nothing of a rider is drawn before the body (tests/verhalen-scenes.test.js). */
function horse({ riders = 0, pose = 'stand' } = {}) {
  const c = '#b9773f';
  const dark = '#6b4128';
  const len = 90 + Math.max(0, riders - 1) * 46; // a horse's body for one, longer for each brother
  const x0 = -len / 2;
  const x1 = len / 2;
  const back = -110; // the top of the body, where the blanket lies and the brothers sit
  const legY = -62;
  const leg = (x, r) => `<rect x="${n1(x - 7)}" y="${legY}" width="14" height="58" rx="6" transform="rotate(${r} ${x} ${legY})" fill="${c}" ${S}/><rect x="${n1(x - 8)}" y="-10" width="16" height="9" rx="3" transform="rotate(${r} ${x} ${legY})" fill="${dark}" ${S2}/>`;
  const spread = pose === 'run' ? [24, -20, 20, -24] : pose === 'jump' ? [30, 20, -40, -50] : [0, 0, 0, 0];
  const legs = `${leg(x0 + 14, spread[0])}${leg(x0 + 34, spread[1])}${leg(x1 - 30, spread[2])}${leg(x1 - 10, spread[3])}`;
  const tail = `<path d="M${x0 + 4} -96q-26 6 -30 44q14 -14 26 -16q-8 -14 4 -28z" fill="${dark}" ${S}/>`;
  const body = `<rect x="${x0}" y="${back}" width="${len}" height="52" rx="26" fill="${c}" ${S}/>`;
  const neck = `<path d="M${x1 - 26} -100q10 -46 40 -58l18 14q-24 14 -26 54z" fill="${c}" ${S}/>`;
  const head = `<g transform="translate(${x1 + 20} -150) rotate(28)"><rect x="-14" y="-16" width="54" height="32" rx="15" fill="${c}" ${S}/><ellipse cx="36" cy="4" rx="6" ry="4" fill="${dark}"/><path d="M-6 -16l-4 -16 12 8z" fill="${c}" ${S2}/></g>`;
  const mane = `<path d="M${x1 - 20} -100q6 -40 34 -56q-2 10 4 12q-22 14 -24 44z" fill="${dark}" ${S2}/>`;
  const face = `${eye(x1 + 26, -162, 3.4)}${smile(x1 + 44, -136, 4)}${cheek(x1 + 34, -146, 3.6)}`;
  // a saddle for no rider (a short one where he will sit); with riders one long blanket from the first to the last,
  // lying over the back and hanging a little down the side, with a gold edge
  const bx0 = riders ? x1 - 64 - (Math.min(4, riders) - 1) * 46 : x1 - 66;
  const bx1 = x1 - 18;
  const blanket = `<path d="M${n1(bx0)} ${back - 3}H${n1(bx1)}q8 0 8 8v14q-4 6 -10 6H${n1(bx0 + 2)}q-6 0 -10 -6v-14q0 -8 8 -8z" fill="#e85d75" ${S}/><path d="M${n1(bx0 - 6)} ${back + 20}H${n1(bx1 + 4)}" stroke="#ffd166" stroke-width="3.4" stroke-linecap="round"/>`;
  const tunic = ['#4f8fe0', '#f2c14e', '#4bb08a', '#e85d75'];
  const hairs = ['#6b4a2f', '#c9a26b', '#3a2f4b', '#8a5a3b'];
  const trousers = '#4a3f6b'; // the brothers' own (CAST)
  // a brother, sitting: his seat on the blanket, the near leg over the side: the thigh forward along the back, the
  // knee bent, the shin down the horse's side, a boot under the blanket's edge; the near arm forward to the one in front
  const brother = (i) => {
    const bx = n1(x1 - 40 - i * 46);
    const legPath = 'M-2 -4Q12 -4 14 6L13 40';
    return `<g transform="translate(${bx} ${back - 2})"><path d="M-14 0q-2 -30 14 -32q16 2 14 32z" fill="${tunic[i]}" ${S}/>
      ${tube(legPath, trousers, 10)}<ellipse cx="17" cy="43" rx="9" ry="5" fill="${dark}" ${S2}/>
      <path d="M8 -22l14 8" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M8 -22l14 8" stroke="${tunic[i]}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="0" cy="-44" r="13" fill="${SKIN}" ${S}/><path d="M-14 -44q-2 -16 14 -16q16 0 14 16q-6 -8 -14 -8q-8 0 -14 8z" fill="${hairs[i]}" ${S2}/>
      ${shut(-5, -46, 2.6)}${shut(5, -46, 2.6)}${laugh(0, -38, 4)}${cheek(-8, -40, 2.6)}${cheek(8, -40, 2.6)}</g>`;
  };
  // drawn from the back to the front
  const brothers = Array.from({ length: Math.min(4, riders) }, (_, i) => i).reverse().map(brother).join('');
  const lift = pose === 'jump' ? -20 : 0;
  return `<g transform="translate(0 ${lift})">${tail}${legs}${body}${neck}${mane}${head}${face}${blanket}${brothers}</g>`;
}

// ---------- animals ----------

/** The cat of Kinderdijk, an orange tabby, facing us. Poses: sit, jump (in the air, paws out), nuzzle. */
function cat({ pose = 'sit' } = {}) {
  const c = '#f2a65a';
  const d = '#d9823a';
  const lift = pose === 'jump' ? -22 : 0;
  const paws = pose === 'jump' ? `<ellipse cx="-20" cy="-26" rx="5" ry="10" transform="rotate(-50 -20 -26)" fill="${c}" ${S2}/><ellipse cx="20" cy="-26" rx="5" ry="10" transform="rotate(50 20 -26)" fill="${c}" ${S2}/>` : `<ellipse cx="-8" cy="-3" rx="6" ry="4" fill="${c}" ${S2}/><ellipse cx="8" cy="-3" rx="6" ry="4" fill="${c}" ${S2}/>`;
  const face = pose === 'nuzzle' ? `${shut(-6, -44, 3)}${shut(6, -44, 3)}` : `${eye(-6, -44, 3.2)}${eye(6, -44, 3.2)}`;
  return `<g transform="translate(0 ${lift})"><path d="M14 -10q26 -4 20 -30q-2 -8 6 -10" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M14 -10q26 -4 20 -30q-2 -8 6 -10" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="0" cy="-18" rx="17" ry="18" fill="${c}" ${S}/><path d="M-8 -30q8 4 16 0M-10 -22q10 4 20 0" fill="none" stroke="${d}" stroke-width="2.4"/>${paws}
    <path d="M-16 -50l-4 -20 14 10z" fill="${c}" ${S}/><path d="M16 -50l4 -20 -14 10z" fill="${c}" ${S}/><path d="M-14 -54l-2 -9 6 5zM14 -54l2 -9 -6 5z" fill="#f7b3c2"/>
    <circle cx="0" cy="-44" r="17" fill="${c}" ${S}/>${face}<path d="M-2 -38h4l-2 3z" fill="#e86f8b"/><path d="M0 -35q-3 4 -7 2M0 -35q3 4 7 2" fill="none" ${S2}/>
    <path d="M-6 -37h-12M-6 -35l-11 3M6 -37h12M6 -35l11 3" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>${cheek(-10, -38, 2.8)}${cheek(10, -38, 2.8)}</g>`;
}

/** The sturgeon of Kampen, a long friendly fish facing right, with the row of little plates on its back;
 *  `bell`: the little bell round its neck. Poses: swim, held (straight, for the fishers to hold). */
function sturgeon({ bell = false, pose = 'swim' } = {}) {
  const c = '#9fb4c7';
  const light = '#d6e2ec';
  const bend = pose === 'swim' ? -6 : 0;
  const plates = Array.from({ length: 6 }, (_, k) => `<path d="M${-46 + k * 16} -38l5 -7 5 7z" fill="#7f95ab" ${S2}/>`).join('');
  const ring = bell ? `<path d="M30 -40q5 14 0 26" fill="none" stroke="#e85d75" stroke-width="4"/><path d="M20 2q0 -20 10 -20q10 0 10 20z" fill="#ffd166" ${S2}/><circle cx="30" cy="5" r="3" fill="${INK}"/>` : '';
  return `<g transform="rotate(${bend})"><path d="M-62 -24l-24 -18v36z" fill="${c}" ${S}/><path d="M-66 -24q10 -18 56 -16q40 0 60 10q14 6 22 8q-8 2 -22 6q-20 10 -60 10q-46 0 -56 -18z" fill="${c}" ${S}/>
    <path d="M-60 -22q40 8 104 0" fill="none" stroke="${light}" stroke-width="7" stroke-linecap="round"/>${plates}
    <path d="M-10 -12l8 14 10 -12z" fill="#7f95ab" ${S2}/><path d="M40 -14q4 6 0 10M46 -14q4 6 0 10" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    ${eye(50, -30, 3.2)}${smile(62, -22, 3)}${cheek(52, -20, 3)}${ring}</g>`;
}

/** A cow (Kinderdijk 2), facing right: white with brown patches. */
function cow() {
  const c = '#fbf7f0';
  const p = '#a0703f';
  return `${[-30, -14, 14, 30].map((x) => `<rect x="${x - 6}" y="-34" width="12" height="34" rx="5" fill="${c}" ${S}/>`).join('')}
    <rect x="-44" y="-74" width="88" height="46" rx="22" fill="${c}" ${S}/><path d="M-20 -72q10 14 -4 28q-12 -8 -10 -26z" fill="${p}"/><path d="M14 -60q14 0 14 12q-10 6 -18 -2z" fill="${p}"/>
    <path d="M-44 -60q-14 4 -12 22" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <rect x="34" y="-96" width="34" height="34" rx="14" fill="${c}" ${S}/><ellipse cx="58" cy="-68" rx="14" ry="9" fill="#f7c6c6" ${S2}/><circle cx="54" cy="-68" r="1.8" fill="${INK}"/><circle cx="62" cy="-68" r="1.8" fill="${INK}"/>
    <path d="M36 -94l-10 -8M64 -94l8 -10" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M32 -88q-10 2 -12 8q8 2 14 -2z" fill="${p}" ${S2}/>${eye(46, -82, 2.8)}${cheek(40, -74, 3)}`;
}

/** A hen (Kinderdijk 2), facing right. */
function hen() {
  return `<path d="M-6 0v-10M6 0v-10" stroke="#e8a33c" stroke-width="3" stroke-linecap="round"/><path d="M-22 -26q-4 -20 14 -22q8 -14 22 -6q8 6 4 16q8 14 -6 22q-20 6 -34 -10z" fill="#fff" ${S}/>
    <path d="M-20 -30l-10 -8 2 12z" fill="#fff" ${S2}/><path d="M10 -54q2 -8 8 -4q4 -6 8 0" fill="#e85d56" ${S2}/><path d="M22 -42l8 3 -8 3z" fill="#f2c14e" ${S2}/>${eye(16, -45, 2.4)}<path d="M18 -36q2 6 -2 8" fill="#e85d56" ${S2}/>`;
}

/** The earth folk of the Limburg tale (our own design: small and round, earth-coloured, a cap like an
 *  acorn cup, a mossy beard, never a pointed hat). `coat` changes the jacket; `carry`: 'pan' or 'bowl';
 *  poses: walk, polish, wave. */
function earthling({ coat = '#8a6a4a', pose = 'walk', carry = '' } = {}) {
  const arm = (x, r) => `<g transform="rotate(${r} ${x} -30)"><rect x="${x - 4}" y="-30" width="8" height="16" rx="4" fill="${coat}" ${S2}/><circle cx="${x}" cy="-13" r="3.6" fill="${SKIN}" ${S2}/></g>`;
  const arms = pose === 'wave' ? `${arm(-12, 20)}${arm(12, -150)}` : pose === 'polish' ? `${arm(-12, -60)}${arm(12, 60)}` : `${arm(-12, -40)}${arm(12, 40)}`;
  const pan = carry === 'pan' ? `<g transform="translate(0 -20)"><path d="M-14 0h28l-3 10h-22z" fill="#b8c2cc" ${S2}/><path d="M14 2h12" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M-8 3h10" stroke="#fff" stroke-width="2" opacity="0.7"/><circle cx="-14" cy="2" r="3.8" fill="${SKIN}" ${S2}/><circle cx="20" cy="2" r="3.8" fill="${SKIN}" ${S2}/></g>` : '';
  const shine = pose === 'polish' ? `${star4(18, -36, 5, '#fff3b0')}` : '';
  return `<ellipse cx="-5" cy="-2" rx="6" ry="3.4" fill="#5a3a2a" ${S2}/><ellipse cx="5" cy="-2" rx="6" ry="3.4" fill="#5a3a2a" ${S2}/>
    <path d="M-13 -4q-2 -26 13 -28q15 2 13 28z" fill="${coat}" ${S}/>${arms}${pan}
    <circle cx="0" cy="-40" r="11" fill="${SKIN}" ${S}/><path d="M-10 -36q10 18 20 0q-2 10 -10 12q-8 -2 -10 -12z" fill="#7fa65a" ${S2}/>
    <path d="M-12 -44q0 -12 12 -12q12 0 12 12z" fill="#a0703f" ${S2}/><path d="M-11 -48q11 -4 22 0M-10 -52q10 -3 20 0" fill="none" stroke="#7a4f2a" stroke-width="1.6"/><path d="M0 -56v-5" stroke="#7a4f2a" stroke-width="2.6" stroke-linecap="round"/>
    ${eye(-4, -42, 2)}${eye(4, -42, 2)}<circle cx="0" cy="-39" r="2" fill="#e8a08a"/>${smile(0, -35, 3)}${cheek(-7, -38, 2)}${cheek(7, -38, 2)}${shine}`;
}

// ---------- things ----------

/** A merchant ship of long ago (a cog): a round hull, one mast, a cream square sail with a stripe;
 *  `load`: sacks of grain on deck. Facing right. */
function ship({ load = false } = {}) {
  const sacks = load ? [-30, -12, 6].map((x) => sack({ open: false }, x, -40, 0.55)).join('') : '';
  return `<path d="M-4 -40v-120" stroke="#8a5a3b" stroke-width="6" stroke-linecap="round"/><path d="M-50 -150q46 -10 92 0v72q-46 10 -92 0z" fill="#fbf2dc" ${S}/><path d="M-50 -120q46 -10 92 0v18q-46 10 -92 0z" fill="#e85d75"/>
    <path d="M-50 -150q46 -10 92 0v72q-46 10 -92 0z" fill="none" ${S}/><path d="M-4 -160l22 6 -22 6z" fill="#ffd166" ${S2}/>${sacks}
    <path d="M-80 -44q80 8 160 0l-14 34q-66 14 -132 0z" fill="#a0703f" ${S}/><path d="M-72 -30q72 8 144 0" fill="none" stroke="#7a4f2a" stroke-width="2.4"/><path d="M80 -44l8 -12" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
}

/** A sack of grain; `open`: grain spilling from it. Drawn at (x, y) scaled by s when given. */
function sack({ open = false } = {}, x = 0, y = 0, s = 1) {
  const body = `<path d="M-16 0q-6 -20 4 -34l-2 -6h28l-2 6q10 14 4 34z" fill="#d9b26f" ${S}/><path d="M-12 -38q12 4 24 0" fill="none" stroke="#a0703f" stroke-width="3"/>${open ? `<circle cx="-6" cy="-46" r="3" fill="#f2c14e" ${S2}/><circle cx="4" cy="-50" r="3" fill="#f2c14e" ${S2}/><circle cx="12" cy="-44" r="3" fill="#f2c14e" ${S2}/>` : ''}`;
  return x || y || s !== 1 ? place(body, x, y, s) : body;
}

/** Golden stalks of grain, a little bunch. */
const wheat = () =>
  [-14, 0, 14].map((x, i) => `<path d="M${x} 0q${-4 + i * 4} -30 ${-2 + i * 2} -56" fill="none" stroke="#c9a03f" stroke-width="3" stroke-linecap="round"/>${[0, 1, 2, 3].map((k) => `<ellipse cx="${x - 2 + i * 2}" cy="${-46 - k * 6}" rx="3.4" ry="5" fill="#f2c14e" ${S2}/>`).join('')}`).join('');

/** The sandbank in the harbour; `sprouts`: green shoots of grain on it. */
function sandbank({ sprouts = false } = {}) {
  const shoots = sprouts ? [-50, -30, -10, 10, 30, 50].map((x, i) => `<path d="M${x} -10q${i % 2 ? 4 : -4} -12 0 -22M${x} -12q6 -8 10 -8" fill="none" stroke="#5fa04a" stroke-width="3" stroke-linecap="round"/>`).join('') : '';
  return `<path d="M-90 0q20 -22 90 -22q70 0 90 22z" fill="#f2dca0" ${S}/>${shoots}`;
}

/** Loaves of bread in a basket (Stavoren 9). */
const bread = () =>
  `<path d="M-30 -20h60l-8 20h-44z" fill="#c4874f" ${S}/><path d="M-26 -12h52M-24 -6h48" stroke="#9b6a3c" stroke-width="2"/>${blob([[-14, -26, 10], [2, -30, 11], [18, -25, 9]], '#e0a45a', 2.6)}<path d="M-18 -30l4 -4M0 -36l4 -4M16 -30l4 -4" stroke="#b5743a" stroke-width="2.4" stroke-linecap="round"/>`;

/** A little bell with sound lines (Kamper steur 6). */
const bell = () => `<path d="M-10 0q0 -24 10 -24q10 0 10 24z" fill="#ffd166" ${S}/><circle cx="0" cy="3" r="3" fill="${INK}"/><path d="M-20 -22q-6 8 0 16M20 -22q6 8 0 16M-28 -28q-10 14 0 28M28 -28q10 14 0 28" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;

/** A plate stacked with pancakes (Kamper steur 9). */
const pancakes = () => `<ellipse cx="0" cy="-3" rx="34" ry="8" fill="#fff" ${S}/>${[0, 1, 2, 3].map((k) => `<ellipse cx="0" cy="${-10 - k * 6}" rx="26" ry="6" fill="${k % 2 ? '#f2c14e' : '#e8b04f'}" ${S2}/>`).join('')}<path d="M-6 -32q6 -6 12 0q-6 4 -12 0z" fill="#fff3b0" ${S2}/>`;

/** A fishing boat (Kamper steur 1-2), facing right; `sail: false`: the sail taken down while they fish (a bare mast with its pennant). */
const boat = ({ sail = true } = {}) =>
  `<path d="M-6 -30v-70" stroke="#8a5a3b" stroke-width="5" stroke-linecap="round"/>${sail ? `<path d="M-2 -96q40 30 40 60h-40z" fill="#fbf2dc" ${S}/>` : `<path d="M-4 -100l16 5 -16 5z" fill="#e85d75" ${S2}/>`}<path d="M-70 -32q70 6 140 0l-12 28q-58 10 -116 0z" fill="#4f8fe0" ${S}/><path d="M-62 -20q62 6 124 0" fill="none" stroke="#fff" stroke-width="3"/>`;

/** The carrying pole of Kampen (Kamper steur 3 and 6): a pole `w` wide that rests on two fishers' shoulders, its
 *  middle at (0, 0), with two ropes hanging `h` down to the sturgeon that lies in their loops (`sling`). */
const yoke = ({ w = 150, h = 26 } = {}) =>
  `<path d="M-26 0V${h + 4}M26 0V${h + 4}" stroke="#8a5a3b" stroke-width="3" stroke-linecap="round"/><path d="M${-w / 2 - 10} 0H${w / 2 + 10}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M${-w / 2 - 10} 0H${w / 2 + 10}" stroke="#c4874f" stroke-width="5" stroke-linecap="round"/>`;

/** The front of the two rope loops, drawn over the sturgeon so it lies in them: from `h` under the pole round a fish `fh` high. */
const sling = ({ h = 26, fh = 34 } = {}) => [-26, 26].map((x) => `<path d="M${x - 6} ${h}V${h + fh}q6 8 12 0V${h}" fill="none" stroke="#8a5a3b" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`).join('');

/** River water drawn over the lower half of something swimming in it (Kamper steur 4 and 7), `w` wide. */
const water = ({ w = 120, col = '#7fb8e0' } = {}) => `<path d="M${-w / 2} 0q${w / 8} -6 ${w / 4} 0t${w / 4} 0t${w / 4} 0t${w / 4} 0V22H${-w / 2}z" fill="${col}"/><path d="M${-w / 2} 0q${w / 8} -6 ${w / 4} 0t${w / 4} 0t${w / 4} 0t${w / 4} 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;

/** A thought, as a cloud with little bubbles down to the one who thinks it (Hunebedden 6): the bubbles go down
 *  and to the left, so the one thinking stands below-left of it. */
const dream = () => `${blob([[-36, -6, 22], [-10, -22, 28], [22, -16, 26], [44, -2, 18], [0, 4, 24]], '#fff', 2.4)}<circle cx="-46" cy="34" r="7" fill="#fff" ${S2}/><circle cx="-62" cy="52" r="4.6" fill="#fff" ${S2}/>`;

/** The wooden cradle of Kinderdijk, side view; `baby`: the baby asleep in it, warm under a blanket;
 *  `float`: ripples round it on the water. */
function cradle({ baby = false, float = false } = {}) {
  const kid = baby ? `<circle cx="-22" cy="-40" r="11" fill="${SKIN}" ${S}/>${shut(-26, -41, 2.4)}${shut(-18, -41, 2.4)}${cheek(-28, -37, 2.4)}${cheek(-16, -37, 2.4)}<path d="M-30 -48q8 -8 16 0" fill="none" stroke="#c9a26b" stroke-width="3" stroke-linecap="round"/><path d="M-14 -38q24 -14 46 -2v6h-46z" fill="#f49ac1" ${S}/><path d="M-6 -36l4 4M8 -40l4 4M20 -38l4 4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` : '';
  const ripples = float ? `<path d="M-70 4q14 -6 28 0t28 0t28 0t28 0t28 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` : '';
  const hood = `<path d="M-52 -34v-22q0 -22 24 -22q16 0 20 16l-4 28z" fill="#f3d9a8" ${S}/><path d="M-44 -38q2 -22 18 -28M-34 -36q0 -18 12 -26" fill="none" stroke="#d9b26f" stroke-width="2.2" stroke-linecap="round"/>`;
  return `${hood}${kid}<path d="M-50 -34h96q4 26 -14 34h-68q-18 -8 -14 -34z" fill="#c4874f" ${S}/>
    <path d="M-40 -18h72" stroke="#9b6a3c" stroke-width="2.4"/><path d="M-36 0q-14 6 -20 -2M32 0q14 6 20 -2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>${ripples}`;
}

/** A long pole held out over the water (Kinderdijk 7), from the hands at (0, 0) to (dx, dy), with a hook at its end. */
const pole = ({ dx = 130, dy = -40 } = {}) => `<path d="M0 0L${dx} ${dy}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M0 0L${dx} ${dy}" stroke="#c4874f" stroke-width="4" stroke-linecap="round"/><path d="M${dx} ${dy}q10 4 6 14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;

/** A saucer of milk (Kinderdijk 9). */
const milk = () => `<ellipse cx="0" cy="-4" rx="22" ry="6" fill="#4f8fe0" ${S}/><ellipse cx="0" cy="-6" rx="15" ry="3.4" fill="#fff"/>`;

/** The stove in the warm room (Kinderdijk 9). */
const stove = () => `<rect x="-26" y="-60" width="52" height="60" rx="6" fill="#5a5a78" ${S}/><rect x="-16" y="-40" width="32" height="22" rx="4" fill="#f59a2e" ${S2}/><path d="M-8 -22q4 -12 8 -4q4 -10 8 4" fill="#ffd166"/><path d="M-6 -60v-240" stroke="${INK}" stroke-width="10"/><path d="M-6 -60v-240" stroke="#7a7a96" stroke-width="5"/>`;

/** Grey boulders (Hunebedden): a few big round stones. */
const stones = () => blob([[-30, -16, 18], [0, -22, 24], [30, -14, 16]], '#adb5c2', 2.8) + `<path d="M-6 -36q8 -6 18 -4M-36 -26q6 -4 12 -2" fill="none" stroke="#fff" stroke-width="3" opacity="0.6" stroke-linecap="round"/>`;

/** A tree trunk lying down (Hunebedden 7), to roll a stone on. */
const log = () => `<rect x="-60" y="-20" width="120" height="20" rx="10" fill="#a0703f" ${S}/><ellipse cx="60" cy="-10" rx="7" ry="10" fill="#d9b26f" ${S2}/><circle cx="60" cy="-10" r="3" fill="none" stroke="#a0703f" stroke-width="1.6"/><path d="M-40 -14h30M0 -8h34" stroke="#7a4f2a" stroke-width="2"/>`;

/** A thick rope, pulled taut to the right. */
const rope = ({ len = 120 } = {}) => `<path d="M0 0q${len / 2} -10 ${len} -4" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M0 0q${len / 2} -10 ${len} -4" fill="none" stroke="#e0c08a" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 4"/>`;

/** A pebble rolling on two twigs (Hunebedden 8). */
const pebble = () => `<path d="M-30 0h24M6 0h24" stroke="#8a5a3b" stroke-width="5" stroke-linecap="round"/><ellipse cx="0" cy="-12" rx="16" ry="11" fill="#adb5c2" ${S}/><path d="M-6 -18q6 -4 12 -2" fill="none" stroke="#fff" stroke-width="2.4" opacity="0.7" stroke-linecap="round"/>`;

/** Pots and pans on a kitchen shelf; `empty`: only the shelf (Aardmannetjes 2). */
function shelf({ empty = false } = {}) {
  const pans = empty ? '' : `<path d="M-60 -30h30l-3 22h-24z" fill="#b8c2cc" ${S2}/><path d="M-20 -24h30l-2 16h-26z" fill="#d98b4f" ${S2}/><path d="M10 -18h-6" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M24 -34h34v26h-34z" fill="#b8c2cc" ${S2}/><path d="M30 -38h22" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${star4(-40, -38, 5, '#fff3b0')}${star4(44, -44, 5, '#fff3b0')}`;
  const hooks = empty ? [-50, -6, 40].map((x) => `<path d="M${x} -8v-6" stroke="${INK}" stroke-width="2"/>`).join('') : '';
  return `${pans}${hooks}<rect x="-74" y="-8" width="148" height="10" rx="3" fill="#b07a4f" ${S}/><path d="M-60 2l10 14M60 2l-10 14" stroke="#8a5a3b" stroke-width="5" stroke-linecap="round"/>`;
}

/** A bowl of porridge on the doorstep (Aardmannetjes 8-9); `empty`: licked clean; `note`: a tiny folded note beside it. */
function bowl({ empty = false, note = false } = {}) {
  const pap = empty ? '' : `<ellipse cx="0" cy="-16" rx="16" ry="4" fill="#fbf2dc" ${S2}/><path d="M-4 -24q2 -8 6 -6q-2 4 2 8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
  const paper = note ? `<g transform="translate(30 -2) rotate(-8)"><rect x="-10" y="-12" width="20" height="13" rx="1.5" fill="#fff" ${S2}/><path d="M-6 -8q3 -2 6 0t6 0M-6 -4q3 -2 6 0" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>${star4(9, -14, 3.4, '#f49ac1')}</g>` : '';
  return `<path d="M-20 -16q0 16 20 16q20 0 20 -16z" fill="#4f8fe0" ${S}/>${pap}<path d="M-14 -8q14 6 28 0" fill="none" stroke="#fff" stroke-width="2" opacity="0.7"/>${paper}`;
}

/** A Limburg farmhouse: white walls with a brown timber frame, a red tiled roof; `step`: a stone step in front of the door
 *  ('verhalen-kunst-2': Lotte puts the bowl "op de stoep"). */
const farmhouse = ({ step = false } = {}) => `<rect x="-60" y="-60" width="120" height="60" fill="#fbf7f0" ${S}/><path d="M-60 -30h120M-20 -60v60M20 -60v60M-60 -60l40 30M20 -30l40 -30" stroke="#7a4f2a" stroke-width="4"/>
  <path d="M-72 -58l72 -44 72 44z" fill="#c4543f" ${S}/><rect x="-10" y="-30" width="20" height="30" rx="2" fill="#7a4f2a" ${S2}/><rect x="30" y="-24" width="18" height="14" fill="#cfe8ff" ${S2}/><rect x="-48" y="-24" width="18" height="14" fill="#cfe8ff" ${S2}/>${step ? `<rect x="-26" y="-5" width="52" height="9" rx="2" fill="#c9c2b8" ${S2}/>` : ''}`;

/** A window of the farmhouse at night, seen from outside (Aardmannetjes 4): the lit room behind the panes, in the
 *  farmhouse's own white wall with its timber frame, the wall standing on the ground and running out of the picture on
 *  both sides, the eaves of the red roof over it, two shutters open beside the window. Never a window on its own: Mark,
 *  13 Dec 2026, "er is een zwevend raam" (the wall was a slab hanging in the night sky). `sill`: the sill and the
 *  wall under it, drawn over the child who looks out (only her head and shoulders show above it). */
const nightWindow = ({ sill = false } = {}) =>
  sill
    ? `<rect x="-79" y="-32" width="158" height="42" fill="#fbf7f0"/><rect x="-88" y="-44" width="176" height="14" rx="3" fill="#fbf7f0" ${S}/>`
    : `<rect x="-240" y="-196" width="480" height="206" fill="#fbf7f0" ${S}/>
    <path d="M-240 -110h126M114 -110h126M-150 -196v206M150 -196v206M-240 -196l90 86M240 -196l-90 86" stroke="#7a4f2a" stroke-width="6"/>
    <path d="M-250 -192h500l-14 -28h-472z" fill="#c4543f" ${S}/><path d="M-226 -206h452" stroke="#a5402f" stroke-width="2.4"/>
    <rect x="-112" y="-156" width="34" height="122" rx="3" fill="#5f8f4c" ${S}/><rect x="78" y="-156" width="34" height="122" rx="3" fill="#5f8f4c" ${S}/>
    <path d="M-95 -144v98M95 -144v98" stroke="#4a7a3c" stroke-width="2.4"/>
    <rect x="-76" y="-162" width="152" height="132" rx="4" fill="#7a4f2a" ${S}/><rect x="-66" y="-152" width="132" height="112" rx="4" fill="#ffe8b0" ${S}/><path d="M-66 -96h132" stroke="${INK}" stroke-width="4"/>`;

/** The hill of the earth folk, with a round little door in it (Aardmannetjes 6). */
const hillDoor = () => `<rect x="40" y="-92" width="16" height="30" rx="3" fill="#a8a0b8" ${S2}/><path d="M44 -98q-6 -8 0 -14t0 -14M54 -98q-6 -8 0 -14t0 -14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M-110 0q40 -90 110 -90q70 0 110 90z" fill="#8bd17c" ${S}/><path d="M-22 0v-40q22 -26 44 0v40z" fill="#a0703f" ${S}/><circle cx="12" cy="-18" r="3" fill="#ffd166"/><path d="M-60 -30l6 -10 6 10M50 -40l5 -8 5 8" fill="none" stroke="#5fa04a" stroke-width="2.4" stroke-linecap="round"/>`;

/** A stream across the meadow (Beiaard 3). */
const stream = () => `<path d="M-200 -10q100 -14 200 -4t200 -6v26q-100 10 -200 4t-200 4z" fill="#8cc6e8" ${S}/><path d="M-150 0q20 -6 40 0M10 2q20 -6 40 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;

/** Rain: slanted lines (Kinderdijk 1). */
const rain = () => Array.from({ length: 18 }, (_, k) => `<path d="M${(k % 6) * 66 - 170} ${Math.floor(k / 6) * 70 - 200}l-8 22" stroke="#e3eefa" stroke-width="3" stroke-linecap="round"/>`).join('');

/** A Kaartpuzzel province picture (kaart/icons.js) standing on the ground: `id` DR (a hunebed), ZH (a
 *  windmill) or LI (the Limburg hill), its box 0 0 100 100 placed with its foot at (0, 0). */
const icon = ({ id = 'ZH' } = {}) => `<g transform="translate(-50 -88)">${iconInner(id)}</g>`;

/** A pennant line across the square for the feast (Kamper steur 9). */
function garland() {
  const cols = ['#e85d75', '#ffd166', '#4f8fe0', '#4bbf6a'];
  return `<path d="M-180 0q180 40 360 0" fill="none" stroke="${INK}" stroke-width="2"/>${Array.from({ length: 9 }, (_, k) => {
    const x = -160 + k * 40;
    const y = n1(14 * Math.sin(((k + 0.5) / 9) * Math.PI));
    return `<path d="M${x - 10} ${y}h20l-10 18z" fill="${cols[k % 4]}" ${S2}/>`;
  }).join('')}`;
}

/** A heart (thanks, warmth). */
const love = () => `<path d="M0 0c-14 -10 -16 -22 -8 -26c4 -2 8 0 8 4c0 -4 4 -6 8 -4c8 4 6 16 -8 26z" fill="#f49ac1" ${S2}/>`;

/** Every thing of this shelf, by name: (options) => SVG with its feet at (0, 0). */
export const LL_THINGS = Object.freeze({
  folk: who,
  giant,
  horse,
  cat,
  sturgeon,
  cow,
  hen,
  earthling,
  ship,
  sack: (o) => sack(o),
  wheat,
  sandbank,
  bread,
  bell,
  pancakes,
  boat,
  cradle,
  pole,
  yoke,
  sling,
  water,
  dream,
  milk,
  stove,
  stones,
  log,
  rope,
  pebble,
  shelf,
  bowl,
  farmhouse,
  nightWindow,
  stream,
  hillDoor,
  rain,
  icon,
  garland,
  love,
});

// ---------- backgrounds (400 x 300) ----------

/** A row of gabled houses of a town by the water, from x0, with their bases at y. */
function gables(x0, y, n, s = 1) {
  const cols = ['#e8c8a0', '#d98b6a', '#f3e3c6', '#c9a0b8', '#e0b070'];
  return Array.from({ length: n }, (_, k) => {
    const x = x0 + k * 44 * s;
    const h = (60 + (k % 3) * 12) * s;
    const w = 40 * s;
    return `<path d="M${n1(x)} ${y}v${n1(-h)}l${n1(w / 2)} ${n1(-18 * s)}l${n1(w / 2)} ${n1(18 * s)}v${n1(h)}z" fill="${cols[k % cols.length]}" ${S}/><rect x="${n1(x + w * 0.3)}" y="${n1(y - h + 14 * s)}" width="${n1(w * 0.4)}" height="${n1(14 * s)}" fill="#cfe8ff" ${S2}/><rect x="${n1(x + w * 0.32)}" y="${n1(y - 22 * s)}" width="${n1(w * 0.36)}" height="${n1(22 * s)}" fill="#7a4f2a" ${S2}/>`;
  }).join('');
}

/** Town towers of long ago on the far bank (Kampen): simple and friendly, no real building copied. */
const towers = (x, y) => `<rect x="${x}" y="${y - 70}" width="26" height="70" fill="#d9b8a0" ${S}/><path d="M${x - 4} ${y - 70}l17 -26 17 26z" fill="#4f6a8f" ${S}/><rect x="${x + 40}" y="${y - 50}" width="60" height="50" fill="#e8c8a0" ${S}/><path d="M${x + 40} ${y - 50}l30 -20 30 20z" fill="#c4543f" ${S}/><rect x="${x + 112}" y="${y - 90}" width="22" height="90" fill="#d9b8a0" ${S}/><path d="M${x + 108} ${y - 90}l15 -30 15 30z" fill="#4f6a8f" ${S}/>`;

/** The dyke on the left with people's dry ground on top, the high water on the right; `storm`: a grey, rainy sky. */
const dyke = (storm) =>
  `${rect(storm ? '#9aa5bf' : '#ffe6c4')}${storm ? `${place(cloud('#c9cfdd'), 300, 50, 1.3)}${place(rain(), 260, 200, 1)}` : sun(360, 60, 24)}<path d="M160 186q120 -8 240 -4v14H160z" fill="${storm ? '#7fae6a' : '#9fd67a'}" ${S}/>${place(icon({ id: 'ZH' }), 330, 188, 0.5)}<path d="M0 196q200 -10 400 0V${H}H0z" fill="${storm ? '#6f98bf' : '#8cc6e8'}" ${S}/>${waveLine(232, 150, 400, 40, storm ? '#dfe8f2' : '#fff')}${waveLine(266, 170, 400, 40, storm ? '#dfe8f2' : '#fff')}<path d="M0 186q80 -8 140 4l40 110H0z" fill="#9fd67a" ${S}/>`;

/** A small birch on the heath: a white trunk with dark marks and a light green crown. */
const birch = (x, y) => `<path d="M${x} ${y}v-46" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M${x} ${y}v-46" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M${x - 2} ${y - 12}h4M${x - 2} ${y - 26}h4M${x - 2} ${y - 38}h4" stroke="${INK}" stroke-width="1.6"/>${blob([[x - 12, y - 52, 12], [x + 2, y - 62, 15], [x + 14, y - 50, 11]], '#a8d07a', 2.2)}`;

const heather = (y) => [30, 90, 170, 250, 330, 380].map((x, i) => blob([[x - 8, y + (i % 2) * 6, 7], [x + 4, y - 4 + (i % 2) * 6, 8], [x + 14, y + 2 + (i % 2) * 6, 6]], '#b88ac9', 2)).join('');

/** A small house of a village far off (Beiaard 7): a wall, a red roof, a door and a window, its feet at (0, 0). */
const villageHouse = () => `<rect x="-20" y="-28" width="40" height="28" fill="#f3e3c6" ${S}/><path d="M-26 -26l26 -22 26 22z" fill="#c4543f" ${S}/><rect x="-6" y="-16" width="12" height="16" fill="#a0703f" ${S2}/>`;
/** The village church's tower, far off: a tall wall and a pointed spire. */
const churchTower = () => `<rect x="-14" y="-64" width="28" height="64" fill="#e8dcc6" ${S}/><path d="M-18 -62l18 -46 18 46z" fill="#6b6fa8" ${S}/><rect x="-5" y="-50" width="10" height="14" rx="5" fill="#a0703f" ${S2}/>`;

const LL_BACKGROUNDS = Object.freeze({
  // Stavoren: the harbour, the town on the quay
  harbour: () => `${rect('#cfe8ff')}${sun(330, 50)}${place(cloud(), 110, 60, 0.8)}${gables(6, 176, 4)}<rect x="0" y="176" width="190" height="14" fill="#c9b08a" ${S}/><path d="M0 190h190q100 -14 210 -14V246H0z" fill="#7fb8e0" ${S}/>${waveLine(206, 200, 400)}${waveLine(228)}<path d="M0 244h${W}V${H}H0z" fill="#c9b08a" ${S}/><path d="M0 268h400M60 244v24M150 244v24M240 244v24M330 244v24M100 268v32M200 268v32M300 268v32" stroke="#a8906a" stroke-width="2"/>`,
  sea: () => `${rect('#cfe8ff')}${sun(60, 54)}${place(cloud(), 300, 60, 0.9)}<path d="M0 190q200 -12 400 0V${H}H0z" fill="#7fb8e0" ${S}/>${waveLine(214)}${waveLine(250)}${waveLine(284)}`,
  // Drenthe: the heath
  heath: () => `${rect('#e3f1ff')}${sun(330, 56)}${place(cloud(), 90, 70, 0.8)}<path d="M0 196q120 -30 220 -8t180 -12V${H}H0z" fill="#c9b3d9"/><path d="M0 236q140 -16 240 -4t160 -6V${H}H0z" fill="#a8c98a" ${S}/>${birch(40, 200)}${birch(366, 196)}${heather(214)}`,
  // Kampen: the IJssel, the town on the far bank
  river: () => `${rect('#e3f1ff')}${place(cloud(), 320, 50, 0.8)}${towers(40, 168)}${gables(200, 168, 4, 0.7)}<path d="M0 166h400v14H0z" fill="#9fd67a" ${S}/><path d="M0 180h400V${H}H0z" fill="#7fb8e0"/>${waveLine(206)}${waveLine(232)}<path d="M0 254q200 -10 400 0V${H}H0z" fill="#9fd67a" ${S}/>`,
  // Kampen: the market square, the feast
  square: () => `${rect('#fde3ee')}${gables(4, 210, 9)}<path d="M0 210h400V${H}H0z" fill="#d9c4a0" ${S}/><path d="M0 240h400M0 270h400M60 210v90M150 210v90M250 210v90M340 210v90" stroke="#c4ad88" stroke-width="2"/><path d="M20 36V216M380 36V216" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M20 36V216M380 36V216" stroke="#c4874f" stroke-width="3" stroke-linecap="round"/>${place(garland(), 200, 40, 1)}`,
  // Kinderdijk: the storm, the high water the morning after, the dyke
  storm: () => `${rect('#9aa5bf')}${place(cloud('#c9cfdd'), 90, 60, 1.2)}${place(cloud('#c9cfdd'), 300, 50, 1.3)}<path d="M0 186q200 -10 400 0v20H0z" fill="#7fae6a" ${S}/><path d="M0 204q200 -10 400 0V${H}H0z" fill="#6f98bf" ${S}/>${waveLine(224, 0, 400, 40, '#dfe8f2')}${waveLine(258, 0, 400, 40, '#dfe8f2')}`,
  flood: () => `${rect('#ffe6c4')}${sun(320, 70, 26)}<path d="M0 150h400v30H0z" fill="#9fd67a"/>${place(icon({ id: 'ZH' }), 70, 168, 0.55)}${place(icon({ id: 'ZH' }), 150, 166, 0.45)}${place(icon({ id: 'ZH' }), 340, 168, 0.5)}<path d="M0 172q200 -6 400 0V${H}H0z" fill="#8cc6e8" ${S}/>${waveLine(206)}${waveLine(244)}`,
  dyke: () => dyke(false),
  dykestorm: () => dyke(true),
  warmroom: () => `${rect('#f3e3c6')}<rect x="0" y="236" width="${W}" height="64" fill="#d9b987" ${S}/><rect x="40" y="50" width="100" height="80" rx="4" fill="#cfe8ff" ${S}/><path d="M90 50v80M40 90h100" stroke="${INK}" stroke-width="2.4"/>${place(icon({ id: 'ZH' }), 70, 126, 0.3)}`,
  // Limburg: the hills, the kitchen, the night
  hills: () => `${rect('#e3f1ff')}${sun(340, 50)}${place(cloud(), 100, 56, 0.8)}<path d="M0 170q70 -50 140 -10t130 -20t130 10V${H}H0z" fill="#b8dc8a" ${S}/><path d="M0 220q100 -40 200 -10t200 -6V${H}H0z" fill="#9fd67a" ${S}/>`,
  kitchen: () => `${rect('#f6ead2')}<rect x="0" y="236" width="${W}" height="64" fill="#c9a37a" ${S}/><path d="M0 268h400" stroke="#a8825a" stroke-width="2"/><rect x="290" y="50" width="80" height="70" rx="4" fill="#cfe8ff" ${S}/><path d="M330 50v70M290 85h80" stroke="${INK}" stroke-width="2.4"/>`,
  nighthills: () => `${rect('#3d3d7a')}${[[40, 30], [110, 60], [200, 24], [290, 50], [360, 28], [70, 100], [330, 96]].map(([x, y]) => star4(x, y, 5, '#fff3b0')).join('')}<circle cx="330" cy="70" r="20" fill="#fff3b0" ${S}/><path d="M0 200q70 -50 140 -10t130 -20t130 10V${H}H0z" fill="#4f7a5a" ${S}/><path d="M0 240q100 -30 200 -6t200 -6V${H}H0z" fill="#5f8f5a" ${S}/>`,
  dawn: () => `${rect('#ffe0c8')}${sun(330, 120, 30)}<path d="M0 170q70 -50 140 -10t130 -20t130 10V${H}H0z" fill="#b8dc8a" ${S}/><path d="M0 220q100 -40 200 -10t200 -6V${H}H0z" fill="#9fd67a" ${S}/>`,
  // Dendermonde: the fields, the forest of the Ardennes
  // the fields with a village on the far ground ('verhalen-kunst-2', Beiaard 7: "over velden en door dorpen"): small houses and
  // a church tower standing on the far field, drawn small for the distance
  village: () => `${LL_BACKGROUNDS.fields()}${[[88, 0.46], [302, 0.46], [330, 0.52]].map(([x, s]) => place(villageHouse(), x, 201, s)).join('')}${place(churchTower(), 114, 201, 0.55)}`,
  fields: () => `${rect('#dff0ff')}${sun(320, 54)}${place(cloud(), 100, 60, 0.8)}<path d="M0 196q200 -24 400 0V${H}H0z" fill="#c4e6a8"/><path d="M0 230q200 -20 400 0V${H}H0z" fill="#9fd67a" ${S}/>${[30, 70, 350].map((x) => `<path d="M${x} 200v-30" stroke="#8a5a3b" stroke-width="4"/><ellipse cx="${x}" cy="160" rx="10" ry="26" fill="#6cbf5a" ${S2}/>`).join('')}`,
  ardennes: () => `${rect('#ffe6c4')}${sun(80, 150, 30)}<path d="M0 180q100 -70 200 -40t200 -30V${H}H0z" fill="#7fae7a" ${S}/>${[180, 230, 280, 330, 370].map((x, i) => `<path d="M${x} ${170 - (i % 2) * 14}l-18 34h36z" fill="#4f9a5f" ${S2}/><path d="M${x} ${150 - (i % 2) * 14}l-14 28h28z" fill="#4f9a5f" ${S2}/>`).join('')}<path d="M0 234q200 -20 400 0V${H}H0z" fill="#9fd67a" ${S}/>`,
});
export { LL_BACKGROUNDS };
