// Kleurenkermis (Colour Fair): the rounds, what a tap means and the race, pure (no DOM, no sound,
// no clock: time is passed in) so the tests can play them. The game is about the Stroop effect (a
// colour word in another ink), made our own and calm. Harder by what must be told apart, never by
// speed:
//   t1 (3-5)   a thing in a colour ("klopt deze kleur?"): Ja or Nee; things with one clear colour
//   t2 (6-7)   a short colour word (rood, blauw, geel, groen) in its own or another ink: Ja or Nee
//   t3 (8-10)  the real Stroop task: tap the colour of the letters, not the word, from 4 colours
// In tiers 1 and 2 every round has as many Ja as Nee; in tier 3 the word is its own ink in at most
// a third of the questions (CONGRUENT of ROUND_LEN).
// Rustig (calm, the default): no time; a tap that does not fit is greyed with a short line, after
// MAX_TRIES the answer glows; stars by mistakes only. Race (the full version; Mark, 26 Nov 2026: the
// only Bazibo game with a race): 1 to 4 children on one tablet, each with their own corner, all at
// once; the first right tap wins the question's point; a wrong tap gives only that child a short
// pause (PAUSE_MS), never minus points. Guessing never wins by elimination: after `triesFor` wrong
// taps (one on Ja/Nee, two of four colours) that child is out of the question; when everyone is out
// the answer is shown and nobody gets the point. Alone, a child races the little turtle (turtlePlan).
import { INKS, WORD_COLOURS, WORD_COLOURS_MORE, STROOP_COLOURS, THINGS, THING_IDS, THING_IDS_MORE } from './colours.js';
import { getLang } from '../../js/i18n.js';

// a capital in the language's own way (Turkish i -> İ); undefined keeps nl/en/de/fr/es as before
const UPPER_LOCALE = { cs: 'cs-CZ', sv: 'sv-SE', tr: 'tr-TR', uk: 'uk-UA' };

export const TIER_IDS = Object.freeze(['t1', 't2', 't3']);
export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '3-5', kind: 'pic' }),
  t2: Object.freeze({ age: '6-7', kind: 'word' }),
  t3: Object.freeze({ age: '8-10', kind: 'stroop' }),
});
export const MODES = Object.freeze(['calm', 'race']);
// 1 or 2 children (Mark's playtest, 5 Dec 2026: "Optie om met 4 mensen te spelen is onnodig en niet te
// doen op laptop/computer. Hou het bij 1-2 mensen."); a save from before with 3 or 4 plays with 2.
export const PLAYER_COUNTS = Object.freeze([1, 2]);
/** The players, by corner: Zon bottom left, Maan top right (far apart), then Wolk, Bloem. */
export const PLAYER_IDS = Object.freeze(['zon', 'maan', 'wolk', 'bloem']);
export const SLOTS = Object.freeze(['bl', 'tr', 'br', 'tl']);

/** The number of players from a save (anything): 1 or 2; 3 or 4 (an older version's choice) become 2. */
export function cleanPlayers(v) {
  if (PLAYER_COUNTS.includes(v)) return v;
  return v === 3 || v === 4 ? 2 : 1;
}
export const ROUNDS_PER_TIER = 3;
export const ROUND_LEN = 8;
export const MAX_TRIES = 2; // wrong taps on one question before the answer glows (tier 3)
export const CONGRUENT = 2; // tier 3: questions per round where the word is its own ink
export const STROOP_OPTIONS = 4;
/** Race: how long a wrong tap pauses that child (ms), and the beat before the next question. */
export const PAUSE_MS = 1500;
export const NEXT_MS = 1600;
/** The turtle (racing a child who plays alone): when it taps, per tier (ms after the question). */
export const TURTLE = Object.freeze({
  t1: Object.freeze({ from: 2600, spread: 2200, right: 0.8 }),
  t2: Object.freeze({ from: 2900, spread: 2400, right: 0.8 }),
  t3: Object.freeze({ from: 3400, spread: 2600, right: 0.75 }),
});

/** Stars by mistakes (questions with a wrong tap): none 3, one or two 2, more 1. Never time. */
export const starsFor = (mistakes) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);

export function hashSeed(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const pick = (list, rand) => list[Math.floor(rand() * list.length)];
const YES_NO = Object.freeze(['yes', 'no']);

/** Half Ja and half Nee, shuffled, never more than three of one in a row. */
function balanced(rand, len = ROUND_LEN) {
  for (;;) {
    const a = shuffle([...Array(len / 2).fill(true), ...Array(len / 2).fill(false)], rand);
    if (!a.some((v, i) => i >= 3 && a[i - 1] === v && a[i - 2] === v && a[i - 3] === v)) return a;
  }
}

/** A tier 1 question: a thing, shown in its own colour (Ja) or in one that is plainly wrong (Nee). */
export function picQuestion(thing, match, rand) {
  const own = THINGS[thing].ink;
  const ink = match ? own : pick(THINGS[thing].not, rand);
  return { kind: 'pic', thing, ink, own, answer: match ? 'yes' : 'no', options: [...YES_NO] };
}

/** A tier 2 question: a colour word in its own ink (Ja) or in another of the four (Nee; of the six with kermis-meer). */
export function wordQuestion(word, match, rand, words = WORD_COLOURS) {
  const ink = match ? word : pick(words.filter((c) => c !== word), rand);
  return { kind: 'word', word, ink, answer: match ? 'yes' : 'no', options: [...YES_NO] };
}

/** A tier 3 question: tap the ink; the four colours always hold the ink and the word's colour. */
export function stroopQuestion(word, ink, rand) {
  const set = new Set([ink, word]);
  for (const c of shuffle(STROOP_COLOURS, rand)) if (set.size < STROOP_OPTIONS) set.add(c);
  return { kind: 'stroop', word, ink, answer: ink, options: STROOP_COLOURS.filter((c) => set.has(c)) };
}

const sameAs = (a, b) => a && b && a.kind === b.kind && a.word === b.word && a.ink === b.ink && a.thing === b.thing;

/**
 * The things of a round: `len` of them, none twice. Without `avoid` exactly as before (a shuffle of
 * the list); with it (the things shown lately in this game, oldest first) the ones not shown lately
 * come first and the oldest of the rest after them, then shuffled, so a game repeats as little as it can.
 */
function pickThings(list, len, rand, avoid = []) {
  if (!avoid.length) return shuffle(list, rand).slice(0, len);
  return shuffle(dealOrder(list, rand, avoid).slice(0, len), rand);
}

/** The whole list in the order to take things from: the fresh ones shuffled, then the lately shown ones, oldest first. */
function dealOrder(list, rand, avoid = []) {
  const seen = avoid.filter((id, k) => list.includes(id) && avoid.lastIndexOf(id) === k); // each once, at its latest
  const fresh = list.filter((id) => !seen.includes(id));
  return [...shuffle(fresh, rand), ...seen];
}

/**
 * The questions of a round: ROUND_LEN of them, the same for the same seed. Options (all off by
 * default, which gives exactly the rounds of before):
 *   more    the more things and words (release flag kermis-meer)
 *   len     another length (an even number; two children taking turns get half a round each)
 *   avoid   things shown lately in this game, oldest first: those come last
 *   things  the things of this round, already dealt (makeRounds), in any order
 *   others  the rounds of the other children, so a question never shows the same word as theirs at
 *           the same moment (tiers 2 and 3)
 *   turns   the rounds are played in turns (takeTurns): a question also differs from the other
 *           child's next one, the question that comes right after it (in tier 3 also by ink)
 * The rounds of the others are a wish, not a must: after many draws a question that only clashes
 * with them is taken (it never happens with two children, but it can never loop).
 */
export function makeRound({ tier, seed, more = false, len = ROUND_LEN, avoid = [], things = null, others = [], turns = false }) {
  const rand = rng(seed);
  let draws = 0;
  const clash = (word, ink, i) => {
    if (++draws > 200) return false;
    const near = others.flatMap((o) => (turns ? [o[i], o[i + 1]] : [o[i]])).filter(Boolean);
    return near.some((x) => x.word === word || (turns && ink !== null && x.ink === ink));
  };
  if (tier === 't1') {
    const list = things ? shuffle(things, rand) : pickThings(more ? THING_IDS_MORE : THING_IDS, len, rand, avoid);
    return balanced(rand, len).map((m, i) => picQuestion(list[i], m, rand));
  }
  if (tier === 't2') {
    const words = more ? WORD_COLOURS_MORE : WORD_COLOURS;
    const out = [];
    for (const m of balanced(rand, len)) {
      let q;
      draws = 0;
      // in turns the second child's own questions are never next to each other (the first child's
      // are in between, and those it must differ from); the first child keeps its own rule
      const prev = turns && others.length ? null : out[out.length - 1];
      do q = wordQuestion(pick(words, rand), m, rand, words);
      while (sameAs(q, prev) || q.word === prev?.word || clash(q.word, null, out.length));
      out.push(q);
    }
    return out;
  }
  if (tier === 't3') {
    // the word its own ink in CONGRUENT of ROUND_LEN questions; in a shorter round as big a part
    const n = len === ROUND_LEN ? CONGRUENT : Math.max(1, Math.round((CONGRUENT * len) / ROUND_LEN));
    const congruent = new Set(shuffle([...Array(len).keys()], rand).slice(0, n));
    const out = [];
    for (let i = 0; i < len; i++) {
      const prev = turns && others.length ? null : out[i - 1];
      let word, ink;
      draws = 0;
      do {
        word = pick(STROOP_COLOURS, rand);
        ink = congruent.has(i) ? word : pick(STROOP_COLOURS.filter((c) => c !== word), rand);
      } while ((prev && (word === prev.word || ink === prev.ink)) || clash(word, ink, i));
      out.push(stroopQuestion(word, ink, rand));
    }
    return out;
  }
  throw new Error(`unknown tier ${tier}`);
}

/**
 * Two children, each a task of their own (Mark's mail, 7 Dec 2026: with two players Kleurenkermis
 * showed both the same thing, "dat haalt de twee-speler modus onderuit"; release flag kermis-eigen):
 * `n` rounds of `len`, each from its own seeded stream, just as fair: the same tier, the same count,
 * in tiers 1 and 2 each half Ja and half Nee, in tier 3 each as many words in their own ink. In tier
 * 1 they never share a thing (the things are dealt from one shuffled list), in tiers 2 and 3 never
 * the same word at the same moment.
 */
export function makeRounds({ tier, seed, n = 2, len = ROUND_LEN, more = false, avoid = [], turns = false }) {
  let dealt = null;
  if (tier === 't1') {
    const list = more ? THING_IDS_MORE : THING_IDS;
    if (list.length < n * len) throw new Error(`${n} rounds of ${len} need ${n * len} things, there are ${list.length}`);
    // the things for everyone, then shuffled before they are shared out, so no child gets all the
    // fresh ones and the other the ones just seen
    const r = rng(seed);
    dealt = shuffle(dealOrder(list, r, avoid).slice(0, n * len), r);
  }
  const out = [];
  for (let k = 0; k < n; k++) {
    const own = (seed ^ hashSeed(`kermis:player:${k}`)) >>> 0 || 1;
    out.push(makeRound({ tier, seed: own, more, len, things: dealt && dealt.slice(k * len, (k + 1) * len), others: out, turns }));
  }
  return out;
}

/** Two children taking turns (Rustig together), each from their own round: Zon, Maan, Zon, Maan... */
export function takeTurns(rounds) {
  const out = [];
  for (let i = 0; i < rounds[0].length; i++) for (const r of rounds) if (r[i]) out.push(r[i]);
  return out;
}

// ---------- Rustig: a tap ----------

export const startState = () => ({ tried: [] });

/**
 * What a tap on answer `a` means: { ok: true } when right; { ok: false, why } when not ('word': it
 * is the colour of the word, not of the letters; 'look' otherwise), with the state that remembers
 * it; { ok: null } for a tap that counts nothing (already tried, or not an answer here).
 */
export function tapAnswer(q, st, a) {
  if (!q.options.includes(a) || st.tried.includes(a)) return { ok: null, st };
  if (a === q.answer) return { ok: true, st };
  const why = q.kind === 'stroop' && a === q.word ? 'word' : 'look';
  return { ok: false, why, st: { tried: [...st.tried, a] } };
}

/** What still glows as help: the answer. */
export const answerOf = (q) => q.answer;

// ---------- Race ----------

/**
 * Wrong taps a child may make on a question before they are out of it: one on Ja/Nee, two of four
 * colours. So guessing never wins by elimination (tapping everything leaves only the answer).
 */
export const triesFor = (q) => Math.max(1, q.options.length - 2);
/** Is player `p` out of this question (as many wrong taps as triesFor)? */
export const isOut = (st, p, q) => st.tried[p].length >= triesFor(q);
/** Is every player out (then nobody gets this question's point)? */
export const allOut = (st, q) => st.tried.every((_, p) => isOut(st, p, q));

/** A race of `n` players at the start of a question: points, pauses (until when) and what each tried. */
export function raceStart(n) {
  return { scores: Array(n).fill(0), paused: Array(n).fill(0), tried: Array.from({ length: n }, () => []), winner: null };
}

/** The next question: nobody has won it, nobody is paused, nothing is tried; the points stay. */
export function raceNext(st) {
  return { scores: [...st.scores], paused: st.paused.map(() => 0), tried: st.tried.map(() => []), winner: null };
}

/**
 * Player `p` taps answer `a` on question `q` at time `now` (ms). Returns { st, res }:
 *   'closed'  the question was won already (nothing changes)
 *   'paused'  this player is still in their pause after a wrong tap (nothing changes)
 *   'same'    an answer this player tried already (nothing changes)
 *   'out'     this player is out of the question (triesFor wrong taps; nothing changes)
 *   'right'   first right tap: the point, and the question is over
 *   'wrong'   a pause for this player only, until now + PAUSE_MS; nobody loses a point (and after
 *             triesFor of them the player is out of the question: isOut)
 */
export function raceTap(st, p, a, q, now) {
  if (st.winner !== null) return { st, res: 'closed' };
  if (p < 0 || p >= st.scores.length || !q.options.includes(a)) return { st, res: 'closed' };
  if (isOut(st, p, q)) return { st, res: 'out' };
  if (now < st.paused[p]) return { st, res: 'paused' };
  if (st.tried[p].includes(a)) return { st, res: 'same' };
  if (a === q.answer) {
    const scores = [...st.scores];
    scores[p]++;
    return { st: { ...st, scores, winner: p }, res: 'right' };
  }
  const paused = [...st.paused];
  paused[p] = now + PAUSE_MS;
  const tried = st.tried.map((x, k) => (k === p ? [...x, a] : x));
  return { st: { ...st, paused, tried }, res: 'wrong' };
}

/** Is player `p` paused at `now`? */
export const isPaused = (st, p, now) => now < st.paused[p];

/** Everyone's place by points: the same points share a place (5, 5, 3 points: 1st, 1st, 3rd). */
export function places(scores) {
  return scores.map((s) => 1 + scores.filter((x) => x > s).length);
}

/**
 * The turtle's taps on a question (a child alone races it): when (ms after the question is shown)
 * and what, seeded. Mostly right; when not, on four colours it tries the right one after its pause,
 * on Ja/Nee it is out of the question like a child.
 */
export function turtlePlan(q, tier, seed) {
  const cfg = TURTLE[tier];
  const rand = rng(seed);
  const at = Math.round(cfg.from + rand() * cfg.spread);
  if (rand() < cfg.right) return [{ at, a: q.answer }];
  const wrong = q.options.filter((o) => o !== q.answer);
  const first = { at, a: pick(wrong, rand) };
  // on Ja/Nee one wrong tap puts it out of the question, like a child
  if (triesFor(q) <= 1) return [first];
  return [first, { at: at + PAUSE_MS + Math.round(500 + rand() * 900), a: q.answer }];
}

// ---------- what the chameleon says ----------

/**
 * What the chameleon says, as { key, vars, help } for t(). Every value in `vars` is another key; null
 * is left out (no greeting after the first question).
 *   say 'hello'  at the start of question `i`; `who` the player whose turn it is (calm together), or
 *                `race` true
 *   say 'try'    after a tap on `a`: `res` is what tapAnswer said
 *   say 'won'    in a race, player `who` was first ('turtle', 'you' for a child alone, or a player id)
 *   say 'nobody' in a race, everyone was out of the question (`own`: each child had their own, so
 *                no thing or colour is named; what lights up in each corner shows it)
 */
export function hostLine(q, { say, i = 0, who = null, race = false, res = null, a = null, help = false, own = false } = {}) {
  const col = (c) => `kermis.col.${c}`;
  if (say === 'hello') {
    const hi = race ? (i <= 0 ? 'kermis.raceHi' : null) : who ? `kermis.turn.${who}` : i <= 0 ? 'kermis.hi' : null;
    return { key: `kermis.say.${q.kind}`, vars: { hi } };
  }
  if (say === 'won') return who === 'turtle' ? { key: 'kermis.wonTurtle', vars: {} } : who === 'you' ? { key: 'kermis.wonYou', vars: {} } : { key: 'kermis.won', vars: { who: `kermis.p.${who}` } };
  if (say === 'nobody' && own) return { key: 'kermis.nobodyOwn', vars: {} };
  if (say === 'nobody') return q.kind === 'pic' ? { key: 'kermis.nobodyPic', vars: { an: `kermis.an.${q.thing}`, col: col(q.own) } } : { key: 'kermis.nobodyInk', vars: { col: col(q.ink) } };
  if (say !== 'try' || !res || res.ok === null) throw new Error(`unknown line ${say}`);
  let line;
  if (q.kind === 'pic') {
    const vars = { an: `kermis.an.${q.thing}`, col: col(q.own), ink: col(q.ink) };
    if (res.ok) return { key: q.answer === 'yes' ? 'kermis.picYes' : 'kermis.picNo', vars };
    line = { key: q.answer === 'yes' ? 'kermis.picLookYes' : 'kermis.picLookNo', vars };
  } else if (q.kind === 'word') {
    const vars = { word: col(q.word), col: col(q.ink) };
    if (res.ok) return { key: q.answer === 'yes' ? 'kermis.wordYes' : 'kermis.wordNo', vars };
    line = { key: q.answer === 'yes' ? 'kermis.wordLookYes' : 'kermis.wordLookNo', vars };
  } else {
    if (res.ok) return { key: 'kermis.stroopYes', vars: { col: col(q.ink) } };
    line = { key: res.why === 'word' ? 'kermis.stroopWord' : 'kermis.stroopLook', vars: {} };
  }
  return help ? { ...line, help: true } : line;
}

/** Every key a line may use, for the strings test. */
export const LINE_KEYS = Object.freeze([
  'kermis.hi',
  'kermis.raceHi',
  'kermis.help',
  'kermis.won',
  'kermis.wonTurtle',
  'kermis.wonYou',
  'kermis.nobodyPic',
  'kermis.nobodyInk',
  'kermis.nobodyOwn',
  ...['pic', 'word', 'stroop'].map((k) => `kermis.say.${k}`),
  ...['picYes', 'picNo', 'picLookYes', 'picLookNo', 'wordYes', 'wordNo', 'wordLookYes', 'wordLookNo', 'stroopYes', 'stroopWord', 'stroopLook'].map((k) => `kermis.${k}`),
  ...PLAYER_IDS.flatMap((p) => [`kermis.turn.${p}`, `kermis.p.${p}`]),
  ...Object.keys(INKS).map((c) => `kermis.col.${c}`),
  ...THING_IDS_MORE.flatMap((id) => [`kermis.an.${id}`, `kermis.thing.${id}`]),
]);

/**
 * A line as text through `t`: spaces left by a greeting that is left out dropped, and every
 * sentence starting with a capital ("Een banaan is geel.").
 */
export function lineText(line, t) {
  const vars = {};
  for (const [k, v] of Object.entries(line.vars)) vars[k] = v === null ? '' : t(v);
  let s = t(line.key, vars);
  if (line.help) s = `${s} ${t('kermis.help')}`;
  s = s.replace(/ {2,}/g, ' ').trim();
  return s.replace(/(^|[.!?] )(\p{Ll})/gu, (_, a, b) => a + b.toLocaleUpperCase(UPPER_LOCALE[getLang()]));
}
