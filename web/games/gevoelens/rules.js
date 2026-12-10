// Gevoelens (Feelings): Disco's three friends (Blokje, Bol and Punt, the same friends as in Disco and
// Aankleden) show a feeling. Pure: the feelings, the little picture stories, what can help, the mixed
// feelings and the thermometer, and the rounds made from them (tested in tests/gevoelens.test.js and
// tests/gevoelens.solvable.test.js).
//
// Calm and never wrong (AGENTS.md, Hard rules): a feeling that does not fit the story is never
// "wrong". The line asks to look again, and after MAX_TRIES the face most children would pick glows.
// Nothing is counted: every finished round gets its three stars (progress only, like the other
// games). The answers a child gives are never stored or sent: they live in the round in hand only
// (see gevoelens.js and the privacy test in tests/gevoelens.test.js).
//
// The stories ask how a friend feels, never how the child feels. Feelings that lie close together
// (blij and trots, blij and verrast, bang and verrast, boos and verdrietig) never stand next to each
// other as options of a "which face fits" question, so the face that fits is always clear.
//
// More on the positive side (Mark, 8 Dec 2026: "Gevoelens overal mogen iets meer op het positieve, ratio
// 2:1, anders kan een kind verdrietig worden als die telkens herinnerd wordt aan sad stuff"): every round
// has at least two positive feeling moments (blij, trots, verrast, rustig) for every difficult one
// (verdrietig, boos, bang), never two difficult moments in a row, and it starts and ends positive
// (`moments`, `MOODS`; tested over every menu round and 200 seeds per tier). A thermometer counts as three
// moments (three little stories of its feeling), a mixed story as its two feelings. The pool leans the same
// way: twice as many positive stories as difficult ones. Oké (gevoelens-ok, `OK` below) counts as nice
// (neutral and calm, never difficult); with the flag on it is the fourth face in every 3-5 story and the
// face that fits one ordinary-moment story a round (`OK_STORIES`), never the first or the last. Oké is
// always good (Mark, 9 Dec 2026: "het is een safe-space voor die kleine"): picked in any story it is
// accepted like the face that fits, with a warm line and no hint (`okAlways`, `accepted`).
//
// Tiers, harder by what must be seen, never by speed:
//   t1 (3-5)  `face`: tap the face that fits a tiny picture story ("Het ijsje van Bol valt"); with
//             gevoelens-ok four faces: the three of before plus oké.
//   t2 (6-7)  `face` with four faces, `word`: which word fits this face, and `help`: what helps when
//             you feel like that (every option helps; the friend calms down whichever is picked).
//   t3 (8-10) `mixed`: two feelings at once (pick both), and `meter`: the feelings thermometer, three
//             little stories of one feeling from a little to a lot.

export const FEELINGS = Object.freeze(['blij', 'verdrietig', 'boos', 'bang', 'verrast', 'trots']);
/**
 * Oké, "gewoon oké" (Mark's mail, 9 Dec 2026: "Kind vroeg ook om een ok-emotie als keuze. denk wel een
 * goede in het gevoelens-spelletje voor age 4-5"; release flag gevoelens-ok): neutral and calm, a small
 * flat smile. A face the child picks for itself (Hoe voel jij je vandaag?, Teken een gevoel), and (Mark's
 * reply of 9 Dec 2026, 13:01: "Ik bedoelde een vierde optie bij de spelletjes zelf") the fourth face in
 * every 3-5 picture story. Not in FEELINGS: the stories of before, the words, the helpers, the mixed
 * stories and the thermometers stay as they are. It is the face that fits its own ordinary-moment stories
 * (OK_STORIES: nothing special happens), and in every other story it is always accepted too (Mark, 9 Dec
 * 2026: a safe choice, we never force a feeling; `okAlways`). For the 2:1 rule it counts on the nice side
 * (POSITIVE: never a difficult feeling), like rustig.
 */
export const OK = 'oke';
/** The feelings that feel good (verrast: the stories where it is the face most children name are nice
 *  surprises; with gevoelens-meer it is also accepted after a sudden mishap, but it never counts there; oké and rustig: neutral and
 *  calm, so never difficult) and the difficult ones. */
export const POSITIVE = Object.freeze(['blij', 'trots', 'verrast', 'rustig', OK]);
export const HARD = Object.freeze(['verdrietig', 'boos', 'bang']);
export const isPositive = (f) => POSITIVE.includes(f);
/** The order of the faces where the child picks one (Hoe voel jij je vandaag?, Teken een gevoel): the
 *  nice ones first; every feeling stays there, so a child who feels sad can say so. */
export const PICK_ORDER = Object.freeze(['blij', 'trots', 'verrast', 'verdrietig', 'boos', 'bang']);
/** The same with oké (gevoelens-ok): after the nice ones, before the difficult ones, in the middle. */
export const PICK_ORDER_OK = Object.freeze(['blij', 'trots', 'verrast', OK, 'verdrietig', 'boos', 'bang']);
/** The faces to pick from: with oké when the flag gevoelens-ok is on. */
export const pickOrder = (ok) => (ok ? PICK_ORDER_OK : PICK_ORDER);
export const FRIENDS = Object.freeze(['blokje', 'bol', 'punt']);

/** Feelings that lie close together: never options side by side when one face must fit. */
export const CLOSE = Object.freeze([
  ['blij', 'trots'],
  ['blij', 'verrast'],
  ['bang', 'verrast'],
  ['boos', 'verdrietig'],
]);
export const close = (a, b) => CLOSE.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/**
 * The picture stories: which friend, which picture (art.js PICS) and the feeling most children name.
 * Strings: `gevoelens.story.<id>` (the story) and `gevoelens.why.<id>` (one calm line after).
 *
 * `also` (release flag gevoelens-meer; Mark's mail of 10 Dec 2026: the child picked verrast when the
 * tower is knocked over, "wat ook een legitieme reactie is"): other feelings that fit the story for some
 * children too, added conservatively. With the flag on a face question carries them (`q.also`) and a tap on
 * one that is on screen is accepted like the face that fits, with its own warm line ("Ja, dat kan ook!")
 * and the friend showing that face. `feeling` stays the face most children name: what glows after two
 * tries, what the 2:1 rule counts. The options are not changed by it (the same seed gives the same round),
 * so an `also` feeling close to `feeling` (CLOSE) is listed for the story's sake but never on screen.
 */
export const STORIES = Object.freeze([
  { id: 'ijsje', friend: 'bol', pic: 'ijsje', feeling: 'verdrietig', also: ['boos', 'verrast'] },
  { id: 'ballon', friend: 'punt', pic: 'ballon', feeling: 'verdrietig', also: ['verrast'] },
  { id: 'tekening', friend: 'blokje', pic: 'tekening', feeling: 'verdrietig', also: ['boos'] },
  { id: 'toren', friend: 'blokje', pic: 'toren', feeling: 'boos', also: ['verdrietig', 'verrast'] },
  { id: 'afpakken', friend: 'bol', pic: 'afpakken', feeling: 'boos', also: ['verdrietig', 'verrast'] },
  { id: 'voordringen', friend: 'punt', pic: 'wachten', feeling: 'boos', also: ['verdrietig'] },
  { id: 'onweer', friend: 'punt', pic: 'onweer', feeling: 'bang', also: ['verrast'] },
  { id: 'spin', friend: 'bol', pic: 'spin', feeling: 'bang', also: ['verrast'] },
  { id: 'donker', friend: 'blokje', pic: 'donker', feeling: 'bang' },
  { id: 'poes', friend: 'punt', pic: 'poes', feeling: 'verrast', also: ['bang', 'blij'] },
  { id: 'regenboog', friend: 'bol', pic: 'regenboog', feeling: 'verrast', also: ['blij'] },
  { id: 'cadeau', friend: 'blokje', pic: 'cadeau', feeling: 'verrast', also: ['blij'] },
  { id: 'fiets', friend: 'punt', pic: 'fiets', feeling: 'trots', also: ['blij'] },
  { id: 'hogetoren', friend: 'blokje', pic: 'vlag', feeling: 'trots', also: ['blij'] },
  { id: 'medaille', friend: 'bol', pic: 'medaille', feeling: 'trots', also: ['blij'] },
  { id: 'zon', friend: 'bol', pic: 'zon', feeling: 'blij' },
  { id: 'schommel', friend: 'punt', pic: 'schommel', feeling: 'blij' },
  { id: 'jarig', friend: 'blokje', pic: 'taart', feeling: 'blij' },
  { id: 'puppy', friend: 'punt', pic: 'puppy', feeling: 'blij' },
  // more on the positive side (8 Dec 2026), pictures by agy like the rest
  { id: 'bellen', friend: 'bol', pic: 'bellen', feeling: 'blij' },
  { id: 'vlieger', friend: 'punt', pic: 'vlieger', feeling: 'blij', also: ['trots'] },
  { id: 'spelletje', friend: 'blokje', pic: 'spel', feeling: 'blij' },
  { id: 'zandkasteel', friend: 'blokje', pic: 'zandkasteel', feeling: 'trots', also: ['blij'] },
  { id: 'veters', friend: 'punt', pic: 'schoen', feeling: 'trots', also: ['blij'] },
  { id: 'sneeuw', friend: 'bol', pic: 'sneeuw', feeling: 'verrast', also: ['blij'] },
  { id: 'vlinder', friend: 'blokje', pic: 'vlinder', feeling: 'verrast', also: ['blij'] },
  { id: 'brief', friend: 'punt', pic: 'brief', feeling: 'verrast', also: ['blij'] },
]);
export const STORY_IDS = Object.freeze(STORIES.map((s) => s.id));
/** The other feelings that fit story `id` (gevoelens-meer); none for an unknown id or an oké story. */
export const alsoFor = (id) => (STORIES.find((s) => s.id === id)?.also || []).slice();

/**
 * The ordinary moments where oké fits (gevoelens-ok, 3-5 only): everyday, nothing special happening, said
 * so in the story ("zoals elke avond"). One of them a round, never the first or the last story. Their other
 * faces are never blij or trots (`OK_AWAY`): those lie close to oké (a smile; doing something alone can feel
 * proud), so oké is clearly the face that fits. Strings: `gevoelens.story.<id>`; the line after is one for
 * all of them, `gevoelens.why.oke` ("Er gebeurt niks bijzonders. Dat voelt vaak gewoon oké.").
 */
export const OK_STORIES = Object.freeze([
  { id: 'bus', friend: 'bol', pic: 'bushalte', feeling: OK },
  { id: 'tanden', friend: 'punt', pic: 'tandenborstel', feeling: OK },
  { id: 'jas', friend: 'blokje', pic: 'jas', feeling: OK },
  { id: 'handen', friend: 'bol', pic: 'kraan', feeling: OK },
]);
export const OK_STORY_IDS = Object.freeze(OK_STORIES.map((s) => s.id));
/** Never a face beside oké in its own stories: they lie close to it. */
export const OK_AWAY = Object.freeze(['blij', 'trots']);

/**
 * What can help with a feeling that is hard (t2 `help`). Every helper offered for a feeling helps with
 * it, so whichever the child picks is good; the friend calms down and one line says why it helps.
 * Strings: `gevoelens.helper.<id>` (on the card) and `gevoelens.helps.<id>` (why it helps).
 */
export const HELPERS = Object.freeze({
  verdrietig: Object.freeze(['knuffel', 'praten', 'huilen', 'samen']),
  boos: Object.freeze(['ademen', 'tellen', 'afkoelen', 'kussen', 'praten']),
  bang: Object.freeze(['handjes', 'lamp', 'vragen', 'ademen', 'knuffel']),
});
/** Helpers that only make sense in some stories (the light helps in the dark, not with a spider). */
export const HELPER_ONLY = Object.freeze({ lamp: Object.freeze(['donker']) });
/** The helpers offered for a story: its feeling's, without those meant for other stories. */
export const helpersFor = (story, feeling) => HELPERS[feeling].filter((h) => !HELPER_ONLY[h] || HELPER_ONLY[h].includes(story));
export const HELPER_IDS = Object.freeze([...new Set(Object.values(HELPERS).flat())]);
/** Each helper's picture in art.js PICS. */
export const HELPER_PIC = Object.freeze({
  knuffel: 'knuffel',
  praten: 'praten',
  huilen: 'huilen',
  samen: 'samen',
  ademen: 'ademen',
  tellen: 'tellen',
  afkoelen: 'afkoelen',
  kussen: 'kussen',
  handjes: 'handjes',
  lamp: 'lamp',
  vragen: 'vragen',
});
/** The stories of a hard feeling that `help` questions start from. */
export const HELP_FEELINGS = Object.freeze(Object.keys(HELPERS));

/**
 * Two feelings at once (t3 `mixed`): `ok` are the feelings that fit (pick two of them); `away` fit
 * too for some children and are therefore never offered, so every face on screen is clearly in or
 * out. Strings: `gevoelens.mixed.<id>` (the story), `gevoelens.mixedHint.<id>` (look again) and
 * `gevoelens.mixedWhy.<id>` (after).
 */
export const MIXED = Object.freeze([
  { id: 'verhuizen', friend: 'punt', pic: 'verhuizen', ok: ['blij', 'verdrietig'], away: ['bang', 'boos'] },
  { id: 'school', friend: 'blokje', pic: 'schooltas', ok: ['blij', 'bang'], away: ['verrast', 'verdrietig'] },
  { id: 'duikplank', friend: 'bol', pic: 'duikplank', ok: ['bang', 'trots'], away: ['blij', 'verrast'] },
  { id: 'oma', friend: 'blokje', pic: 'taart', ok: ['blij', 'verdrietig'], away: ['boos', 'verrast'] },
  { id: 'vallen', friend: 'bol', pic: 'pleister', ok: ['verdrietig', 'trots'], away: ['bang', 'blij'] },
  { id: 'anders', friend: 'punt', pic: 'cadeau', ok: ['verrast', 'verdrietig'], away: ['blij', 'boos'] },
  // two nice feelings at once (8 Dec 2026)
  { id: 'feest', friend: 'blokje', pic: 'feest', ok: ['verrast', 'blij'], away: ['bang', 'trots'] },
  { id: 'diploma', friend: 'bol', pic: 'diploma', ok: ['blij', 'trots'], away: ['verrast', 'bang'] },
]);
/** What a mixed story holds: two nice feelings ('pp') or one nice and one difficult ('ph'). */
export const mixedMood = (m) => (m.ok.every(isPositive) ? 'pp' : m.ok.some(isPositive) ? 'ph' : 'hh');
export const MIXED_IDS = Object.freeze(MIXED.map((m) => m.id));
export const MIXED_OPTIONS = 4;

/**
 * The feelings thermometer (t3 `meter`): three little stories of one feeling, from a little to a lot
 * (`steps`, in that order; the gaps are big, so most children agree). Strings: `gevoelens.m.<step>`
 * (on the card), `gevoelens.meterLead.<feeling>`.
 */
export const METERS = Object.freeze([
  { id: 'boos', friend: 'blokje', feeling: 'boos', steps: ['potlood', 'voordringen', 'toren'] },
  { id: 'verdrietig', friend: 'bol', feeling: 'verdrietig', steps: ['regen', 'ijsje', 'weg'] },
  { id: 'bang', friend: 'punt', feeling: 'bang', steps: ['spinnetje', 'donker', 'onweer'] },
  { id: 'blij', friend: 'bol', feeling: 'blij', steps: ['zon', 'schommel', 'jarig'] },
  { id: 'trots', friend: 'punt', feeling: 'trots', steps: ['opruimen', 'hogetoren', 'fiets'] },
  { id: 'verrast', friend: 'blokje', feeling: 'verrast', steps: ['regenboog', 'cadeautje', 'feestje'] },
]);
/** Each thermometer step's picture in art.js PICS. */
export const STEP_PIC = Object.freeze({
  potlood: 'potlood',
  voordringen: 'wachten',
  toren: 'toren',
  regen: 'regen',
  ijsje: 'ijsje',
  weg: 'verhuizen',
  spinnetje: 'spin',
  donker: 'donker',
  onweer: 'onweer',
  zon: 'zon',
  schommel: 'schommel',
  jarig: 'taart',
  opruimen: 'samen',
  hogetoren: 'vlag',
  fiets: 'fiets',
  regenboog: 'regenboog',
  cadeautje: 'cadeau',
  feestje: 'feest',
});
export const STEP_IDS = Object.freeze(Object.keys(STEP_PIC));
/** The thermometer's three marks, from a little to a lot: `gevoelens.level.<id>`. */
export const LEVELS = Object.freeze(['beetje', 'best', 'heel']);

export const ROUND_LEN = 6;
export const ROUNDS_PER_TIER = 6;
/** Taps on a face that does not fit before the one most children pick glows (or sooner, once only
 *  what fits is left to tap). The first tap only asks to look again. */
export const MAX_TRIES = 2;
/**
 * Per tier (`okFace`: with gevoelens-ok oké is a fourth face there, 3-5 only: 6-7 and 8-10 already show
 * four faces and their words, helpers, mixed stories and thermometers have no ordinary moment): the kinds
 * of question in a round, and the mood of each (`moods`: one list, or for 8-10 two
 * lists of which a round takes one): 'pos' a nice feeling, 'hard' a difficult one (a `help` question is
 * always about a difficult feeling, and ends with the friend calm), for a mixed story 'pp' or 'ph'.
 * Every list gives at least 2 nice moments for every difficult one (tested): 3-5 four and two, 6-7 four and
 * two, 8-10 nine and three (with a difficult thermometer) or ten and two.
 */
export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '3-5', faces: 3, okFace: true, plan: Object.freeze(['face', 'face', 'face', 'face', 'face', 'face']), moods: Object.freeze([Object.freeze(['pos', 'pos', 'hard', 'pos', 'hard', 'pos'])]) }),
  t2: Object.freeze({ age: '6-7', faces: 4, plan: Object.freeze(['face', 'help', 'word', 'face', 'word', 'face']), moods: Object.freeze([Object.freeze(['pos', 'hard', 'pos', 'pos', 'hard', 'pos'])]) }),
  t3: Object.freeze({
    age: '8-10',
    faces: MIXED_OPTIONS,
    plan: Object.freeze(['meter', 'mixed', 'face', 'mixed', 'meter', 'face']),
    moods: Object.freeze([Object.freeze(['pos', 'pp', 'pos', 'pp', 'hard', 'pos']), Object.freeze(['pos', 'ph', 'pos', 'ph', 'pos', 'pos'])]),
  }),
});
export const MIN_RATIO = 2;

/** The feeling moments of a question: the feelings a child dwells on (a thermometer: three stories). */
export function moments(q) {
  if (q.kind === 'face' || q.kind === 'word') return [q.right];
  if (q.kind === 'help') return [q.feeling];
  if (q.kind === 'mixed') return q.ok.slice();
  if (q.kind === 'meter') return q.order.map(() => q.feeling);
  return [];
}
/** A round's balance: { pos, hard } moments. */
export function balance(qs) {
  let pos = 0;
  let hard = 0;
  for (const q of qs) for (const f of moments(q)) (isPositive(f) ? pos++ : hard++);
  return { pos, hard };
}
export const TIER_IDS = Object.freeze(Object.keys(TIERS));

/** Every finished round: three stars. Feelings are never counted as mistakes. */
export const starsFor = () => 3;

export function hashSeed(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** A small seeded generator (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** `n` feelings for a "which one fits" question: `right` and others that are not close to it. */
function faceOptions(right, n, rand) {
  const others = shuffle(FEELINGS.filter((f) => f !== right && !close(f, right)), rand).slice(0, n - 1);
  return shuffle([right, ...others], rand);
}

/** The three faces of before with oké among them (gevoelens-ok), at a place of its own. */
function withOkFace(options, rand) {
  const out = options.slice();
  out.splice(Math.floor(rand() * (out.length + 1)), 0, OK);
  return out;
}

/** The faces of an oké story: oké and `n - 1` others, never one close to it (OK_AWAY). */
function okOptions(n, rand) {
  const others = shuffle(FEELINGS.filter((f) => !OK_AWAY.includes(f)), rand).slice(0, n - 1);
  return shuffle([OK, ...others], rand);
}

/** Takes the next item of a shuffled deck, refilling it when empty, never the same id twice in a row. */
function deck(list, rand) {
  let pile = [];
  let last = null;
  return (ok = () => true) => {
    for (let guard = 0; guard < 4; guard++) {
      if (!pile.length) pile = shuffle(list, rand);
      const k = pile.findIndex((x) => x.id !== last && ok(x));
      if (k >= 0) {
        const [x] = pile.splice(k, 1);
        last = x.id;
        return x;
      }
      pile = [];
    }
    // never anything that breaks the rule asked for (a mood, no repeat): a round that cannot be made is a bug
    const x = list.find((y) => y.id !== last && ok(y)) || list.find(ok);
    if (!x) throw new Error('gevoelens: no item fits the round');
    last = x.id;
    return x;
  };
}

/**
 * One round: ROUND_LEN questions along the tier's plan; `meer` (the flag gevoelens-meer) gives every face
 * question of a story with `also` that list (the faces on screen and the round stay the same);
 * `ok` (the flag gevoelens-ok) adds oké in a tier
 * with `okFace`: a fourth face in every story, and one oké story a round in a nice face slot that is not
 * the first or the last (the flag off: the rounds of before, the same seed giving the same round);
 * `okPick` picks that story by number (the menu rounds), else it comes from the seed.
 * Questions:
 *   face  { kind, story, friend, pic, right (a feeling), options (feelings), also? (feelings, with meer) }
 *   word  { kind, friend, right, options }
 *   help  { kind, story, friend, pic, feeling, options (helper ids) }
 *   mixed { kind, story, friend, pic, ok (feelings), options (feelings) }
 *   meter { kind, meter, friend, feeling, order (steps, a little to a lot), options (the steps shuffled) }
 */
export function makeRound({ tier, seed, ok = false, okPick = null, meer = false }) {
  const T = TIERS[tier];
  if (!T) throw new Error(`unknown tier ${tier}`);
  const rand = rng(seed);
  const stories = deck(STORIES, rand);
  const mixed = deck(MIXED, rand);
  const meters = deck(METERS, rand);
  const usedStories = new Set();
  const usedFeelings = [];
  const qs = [];
  const moods = T.moods.length > 1 ? T.moods[Math.floor(rand() * T.moods.length)] : T.moods[0];
  const fitsMood = (f, mood) => (mood === 'hard' ? !isPositive(f) : isPositive(f));
  const withOk = !!(ok && T.okFace);
  // a menu round takes its oké story by its number (okPick), so the six menu rounds show all four
  const okStories = withOk ? (Number.isInteger(okPick) ? () => OK_STORIES[okPick % OK_STORIES.length] : deck(OK_STORIES, rand)) : null;
  const okSlots = T.plan.map((kind, i) => (kind === 'face' && moods[i] === 'pos' && i > 0 && i < T.plan.length - 1 ? i : -1)).filter((i) => i >= 0);
  const okSlot = withOk ? okSlots[Math.floor(rand() * okSlots.length)] : -1;
  T.plan.forEach((kind, i) => {
    const mood = moods[i];
    if (kind === 'face' && i === okSlot) {
      const s = okStories();
      usedStories.add(s.id);
      usedFeelings.push(OK);
      qs.push({ kind, story: s.id, friend: s.friend, pic: s.pic, right: OK, options: okOptions(T.faces + 1, rand) });
    } else if (kind === 'face') {
      // a different story every time, of the slot's mood, and no feeling twice in a row
      const prev = usedFeelings[usedFeelings.length - 1];
      const s = stories((x) => !usedStories.has(x.id) && x.feeling !== prev && fitsMood(x.feeling, mood));
      usedStories.add(s.id);
      usedFeelings.push(s.feeling);
      const options = faceOptions(s.feeling, T.faces, rand);
      const q = { kind, story: s.id, friend: s.friend, pic: s.pic, right: s.feeling, options: withOk ? withOkFace(options, rand) : options };
      if (meer && s.also) q.also = s.also.slice();
      qs.push(q);
    } else if (kind === 'word') {
      const prev = usedFeelings[usedFeelings.length - 1];
      const pool = shuffle(FEELINGS.filter((f) => f !== prev && fitsMood(f, mood)), rand);
      const right = pool[0];
      usedFeelings.push(right);
      const friend = FRIENDS[Math.floor(rand() * FRIENDS.length)];
      qs.push({ kind, friend, right, options: faceOptions(right, T.faces, rand) });
    } else if (kind === 'help') {
      const s = stories((x) => HELP_FEELINGS.includes(x.feeling) && !usedStories.has(x.id) && x.feeling !== usedFeelings[usedFeelings.length - 1]);
      usedStories.add(s.id);
      usedFeelings.push(s.feeling);
      qs.push({ kind, story: s.id, friend: s.friend, pic: s.pic, feeling: s.feeling, options: shuffle(helpersFor(s.id, s.feeling), rand).slice(0, 3) });
    } else if (kind === 'mixed') {
      const m = mixed((x) => !qs.some((q) => q.story === x.id) && mixedMood(x) === mood);
      const pool = shuffle(FEELINGS.filter((f) => !m.ok.includes(f) && !m.away.includes(f)), rand);
      qs.push({ kind, story: m.id, friend: m.friend, pic: m.pic, ok: m.ok.slice(), options: shuffle([...m.ok, ...pool.slice(0, MIXED_OPTIONS - m.ok.length)], rand) });
    } else if (kind === 'meter') {
      const m = meters((x) => !qs.some((q) => q.meter === x.id) && fitsMood(x.feeling, mood));
      qs.push({ kind, meter: m.id, friend: m.friend, feeling: m.feeling, order: m.steps.slice(), options: shuffle(m.steps, rand) });
    }
  });
  return qs;
}

/** The round behind a menu cell: `t1-3` and so on (fixed, so the menu's rounds are the same each time;
 *  `ok`: the flag gevoelens-ok; `meer`: the flag gevoelens-meer). */
export const fixedRound = (id, ok = false, meer = false) => {
  const [tier, r] = String(id).split('-');
  return makeRound({ tier, seed: hashSeed(`gevoelens:${id}`), ok, okPick: Number(r) - 1, meer });
};

/**
 * One question in hand: { picked (options chosen and kept: a face, two mixed feelings, the meter's
 * steps in order), tried (options looked at again), tries, help, done }.
 */
export const startQuestion = () => ({ picked: [], tried: [], tries: 0, help: false, done: false });

/** What the face / word / mixed / meter question expects next (the options that glow on help). */
export function expected(q, st) {
  if (q.kind === 'face' || q.kind === 'word') return [q.right];
  if (q.kind === 'help') return q.options.slice();
  if (q.kind === 'mixed') return q.ok.filter((f) => !st.picked.includes(f));
  if (q.kind === 'meter') return [q.order[st.picked.length]];
  return [];
}

/**
 * Oké is always good (Mark's mail, 9 Dec 2026: "Nee, de okay optie moet altijd geaccepteerd worden. het is
 * een safe-space voor die kleine. Iemand die zijn gevoelens niet anders kan uitdrukken, mag dat. Anders
 * verplichten we tot een emotie"): wherever oké is a face on screen (the 3-5 stories with gevoelens-ok), a
 * tap on it ends the question like the face that fits: never resting, never "Kijk nog eens", no glow after.
 * `expected` stays the face most children name (what glows after two tries); this is what a tap may end with.
 */
export const okAlways = (q, opt) => opt === OK && q.kind === 'face' && q.options.includes(OK);
/** A face that fits the story for some children too (gevoelens-meer: `q.also`), on screen and not the
 *  face most children name: accepted with "Ja, dat kan ook!". */
export const alsoFits = (q, opt) => q.kind === 'face' && Array.isArray(q.also) && q.also.includes(opt) && opt !== q.right && q.options.includes(opt);
/** What a tap may end the question with now: what fits (`expected`) and, on a face question, oké and the
 *  other faces that fit too (gevoelens-meer). */
export function accepted(q, st) {
  const want = expected(q, st);
  if (q.kind !== 'face') return want;
  const more = q.options.filter((o) => !want.includes(o) && (okAlways(q, o) || alsoFits(q, o)));
  return more.length ? [...want, ...more] : want;
}

/**
 * A tap on option `opt`: returns { st (the new state), fits (it ends the question well), done }. Pure:
 * nothing is counted; a tap that does not fit only asks to look again, and after MAX_TRIES the one that
 * fits glows. Oké is always accepted (`okAlways`), and with gevoelens-meer the other faces that fit (`alsoFits`).
 */
export function choose(q, st, opt) {
  if (st.done || !q.options.includes(opt) || st.picked.includes(opt)) return { st, fits: false, done: st.done };
  const want = accepted(q, st);
  if (want.includes(opt)) {
    const picked = [...st.picked, opt];
    const done = q.kind === 'mixed' ? picked.length >= 2 : q.kind === 'meter' ? picked.length >= q.order.length : true;
    // the thermometer's next step may be a story tried too early; a face that did not fit stays resting
    return { st: { ...st, picked, tried: q.kind === 'meter' ? [] : st.tried, tries: 0, help: false, done }, fits: true, done };
  }
  const tried = st.tried.includes(opt) ? st.tried : [...st.tried, opt];
  const tries = st.tries + 1;
  // the glow comes after MAX_TRIES, or once only faces that surely fit are left: a face that fits for some
  // children too (gevoelens-meer) still counts as left, so it never brings the glow after one miss
  const sure = want.filter((o) => !alsoFits(q, o));
  const left = q.options.filter((o) => !sure.includes(o) && !tried.includes(o) && !st.picked.includes(o)).length;
  return { st: { ...st, tried, tries, help: tries >= MAX_TRIES || left === 0 }, fits: false, done: false };
}
