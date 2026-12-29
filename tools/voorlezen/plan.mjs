// Voorlezen's own voice, step 1 of 2: what to speak (docs/reference/shell-ui.md#voorlezen). Reads every game's
// strings (web/games/<id>/strings.js) and the trial sentence, in Dutch, English and German, splits them into
// sentences the way the app does (web/js/voorlezen-clips.js), and writes the plan: per language the packs (one game's
// sentences, about a minute each) and the templates for the lines with {placeholders}, whose words between the
// placeholders become clips of their own, like the numbers 0 to 200 and the signs × · = + −.
//   node tools/voorlezen/plan.mjs > /tmp/voorlezen-plan.json
// Step 2, tools/voorlezen/render.py, speaks what is not there yet. A pack is named after its content (the voice, its
// pace, its sentences), so a pack whose sentences did not change keeps its file.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { allStrings } from '../../web/js/i18n.js';
import { BRAND } from '../../web/js/brand.js';
import { CLIP_LANGS, CLIP_VOICES, NUMBERS_UP_TO, SYMBOLS, SYMBOL_WORDS, clipCode, keyOf, sentences, spokenText, templateOf } from '../../web/js/voorlezen-clips.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const VOICES = JSON.parse(readFileSync(new URL('./voices.json', import.meta.url), 'utf8'));
/** The pronunciation list (lexicon.json): per language, and per voice (its name, which wins), a word and what the voice
 *  is given instead, Piper phonemes in [[ ]] or a respelling. A voice is fixed without retraining it; a change touches
 *  only the packs whose sentences have the word. */
export const LEXICON = JSON.parse(readFileSync(new URL('./lexicon.json', import.meta.url), 'utf8'));

/** The voice of a clip code: 'nl' is the language's default voice (VOICES.nl), 'nl-nathalie' one of VOICES.alt. */
export function voiceOf(code) {
  const v = code in (VOICES.alt || {}) ? VOICES.alt[code] : VOICES[code];
  if (!v) throw new Error(`no voice for ${code} in voices.json`);
  return v;
}

/** Every clip code with a voice: the languages, then each language's other voices (CLIP_VOICES, in the app's order). */
export function codes() {
  const out = [...CLIP_LANGS];
  for (const lang of CLIP_LANGS) for (const id of (CLIP_VOICES[lang] || []).slice(1)) out.push(clipCode(lang, id));
  return out;
}

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** `say` with the lexicon's words of the language and of the voice put in (whole words, any case; pure). */
export function withLexicon(say, lang, voiceName, lexicon = LEXICON) {
  const words = { ...(lexicon[lang] || {}), ...(lexicon[voiceName] || {}) };
  let out = say;
  for (const [w, instead] of Object.entries(words)) {
    if (w.startsWith('_')) continue; // a note
    out = out.replace(new RegExp(`(^|[^\\p{L}\\p{N}\\[])${escRe(w)}(?![\\p{L}\\p{N}\\]])`, 'giu'), (m, pre) => pre + instead);
  }
  return out;
}
/** Characters of speech per pack: about a minute (a decoded pack is about 6 MB at 24 kHz). Each sentence counts
 *  ITEM_CHARS more for its pause and margins, so a pack of short numbers is no longer than one of sentences. */
export const PACK_CHARS = 800;
export const ITEM_CHARS = 10;
/** The shell's strings that are read: only the trial sentence in Settings › Voorlezen. */
export const SHELL_READ = Object.freeze(['voorlezen.sample']);
/** Keys never read: what only a screen reader gets (aria-label), and the lines about the full version (an offer is
 *  never read: hard rule). */
// also never spoken in advance: Verhaalreis's parked train and car (release flag 'reis-reizen' off; their lines and own
// questions stay in strings.js so the flag can bring them back, the device's voice reads them then; since 28 Dec 2026 also
// the map stories of the fairy tales (reis.geitjes/bonen/terug.*), replaced by the picture books' own words, reis.boek.*)
// the second shelf of picture books (reis.boek.biggetjes.* and reis.boek.rodekip.*, their words to make, their places
// and reis.unit.cm; flag 'reis-boek-2'): the device's voice reads them while they are 'test'; they join the packs with
// the next recording, so the packs' coverage does not move for a book Mark has not seen yet
export const NOT_READ = /aria|lastFree|[lL]ocked|\.more$|fullVersion|[uU]nlock|^reis\.boek\.(biggetjes|rodekip)\.|^reis\.boek\.word\.(huis|stro|huisje|pan|soep|staart|oven|brood|tafel|witmeel)$|^reis\.boek\.spot\.(hooiberg|strohuis|steenhuis|boompje|struikje|molen|schuurtje)$|^reis\.unit\.cm$|^reis\.(trein|auto|geitjes|bonen|terug)\.|^reis\.q\.(tel\.(cadeau|schaap)|kleur\.(ballon|emmer))$/;

/** Every string table, with the game (folder) each key comes from (read from its strings.js, so it does not matter
 *  what was imported before), the shell's keys 'app': { T, owner: Map key -> owner }. */
export async function tables() {
  const T = allStrings();
  const games = new Map(); // key -> the game whose strings.js has it
  for (const g of readdirSync(`${ROOT}web/games`).sort()) {
    const f = `${ROOT}web/games/${g}/strings.js`;
    if (!existsSync(f)) continue;
    await import(pathToFileURL(f).href);
    // strings.js and the tables it imports beside it (strings-<part>.js, e.g. Verhaalreis's picture books)
    const parts = readdirSync(`${ROOT}web/games/${g}`).filter((n) => /^strings(-[\w-]+)?\.js$/.test(n)).sort();
    for (const n of parts) for (const m of readFileSync(`${ROOT}web/games/${g}/${n}`, 'utf8').matchAll(/^\s*['"]([\w.-]+)['"]\s*:/gm)) if (!games.has(m[1])) games.set(m[1], g);
  }
  const owner = new Map(Object.keys(T.nl).map((k) => [k, games.get(k) || 'app']));
  return { T, owner };
}

/** The keys that are read: every game's (not aria), and the shell's SHELL_READ. */
export function readKeys(owner) {
  return [...owner.entries()]
    .filter(([k, o]) => (o === 'app' ? SHELL_READ.includes(k) : !NOT_READ.test(k)))
    .map(([k, o]) => ({ k, o }))
    .sort((a, b) => (a.o === b.o ? (a.k < b.k ? -1 : 1) : a.o < b.o ? -1 : 1));
}

const words = (s) => s.replace(/\{brand\}/g, BRAND.name);
const stripEdges = (s) => s.replace(/^[\s\p{P}]+/u, '').replace(/[\s,;:]+$/u, '');

/** The plan for one language in one voice (the language's default without `voice`): { voice, lang, packs: [{ id,
 *  owner, items: [{ key, say }] }], t: [pieces...] }. */
export function planLang(lang, T, keys, voice = VOICES[lang]) {
  const items = new Map(); // key -> { key, say, owner }
  const templates = new Map(); // JSON -> pieces
  const add = (key, say, owner) => {
    if (!key || items.has(key)) return;
    items.set(key, { key, say: withLexicon(say, lang, voice.name), owner });
  };
  // the signs and the numbers, for the lines put together from pieces
  for (const s of SYMBOLS) add(s, SYMBOL_WORDS[lang][s], 'getallen');
  for (let n = 0; n <= NUMBERS_UP_TO; n++) add(String(n), spokenText(String(n), lang), 'getallen');
  for (const { k, o } of keys) {
    const text = T[lang][k];
    if (typeof text !== 'string') continue;
    for (const s of sentences(words(text))) {
      if (!/\{\w+\}/.test(s)) {
        add(keyOf(s), spokenText(s, lang, { end: true }), o);
        continue;
      }
      const pieces = templateOf(s);
      if (!pieces) continue;
      templates.set(JSON.stringify(pieces), pieces);
      // the words between the placeholders, each a clip of its own
      s.split(/\{\w+\}/).forEach((raw) => {
        const key = keyOf(raw);
        if (!key) return;
        add(key, SYMBOLS.includes(key) ? SYMBOL_WORDS[lang][key] : spokenText(stripEdges(raw), lang), o);
      });
    }
  }
  // packs: per game, its sentences by key, about PACK_CHARS of speech each
  const byOwner = new Map();
  for (const it of items.values()) {
    if (!byOwner.has(it.owner)) byOwner.set(it.owner, []);
    byOwner.get(it.owner).push(it);
  }
  const packs = [];
  for (const o of [...byOwner.keys()].sort()) {
    const list = byOwner.get(o).sort((a, b) => (a.key < b.key ? -1 : 1));
    let cur = [];
    let chars = 0;
    const flush = () => {
      if (!cur.length) return;
      // the voice, its pace and its sound swaps (voices.json "phonemes": none for most, so their names stay as they were)
      const h = createHash('sha1').update(`${voice.name}\0${voice.lengthScale}\0${voice.phonemes ? `${JSON.stringify(voice.phonemes)}\0` : ''}`);
      for (const it of cur) h.update(`${it.key}\t${it.say}\n`);
      packs.push({ id: `${o}-${h.digest('hex').slice(0, 10)}`, owner: o, items: cur.map(({ key, say }) => ({ key, say })) });
      cur = [];
      chars = 0;
    };
    for (const it of list) {
      const cost = it.say.length + ITEM_CHARS;
      if (chars + cost > PACK_CHARS && cur.length) flush();
      cur.push(it);
      chars += cost;
    }
    flush();
  }
  // the longest literal words first: the most specific template wins
  const lit = (p) => p.reduce((n, x) => n + (x ? x.length : 0), 0);
  const t = [...templates.values()].sort((a, b) => lit(b) - lit(a) || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  return { voice, lang, packs, t };
}

export async function plan() {
  const { T, owner } = await tables();
  const keys = readKeys(owner);
  // per clip code: 'nl', 'en', 'de' (each language's default voice) and the other voices, 'nl-nathalie'
  const langs = {};
  for (const code of codes()) {
    const v = voiceOf(code);
    langs[code] = planLang(v.lang || code, T, keys, v);
  }
  return { revision: VOICES.revision, langs };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.stdout.write(`${JSON.stringify(await plan())}\n`);
}
