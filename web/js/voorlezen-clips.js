// Voorlezen's own voice (release flag 'voorlezen'; Mark, 15 Dec 2026, after trying it on the acceptance site: "Ik hoor
// de stem niet voor de uitleg. mind you: is dit mogelijk in nederlands?"). Many devices have no voice of their own for
// Dutch (a computer's Chrome, most Android WebViews), so every sentence a game can show was spoken in advance, offline,
// with Piper (tools/voorlezen/: nl_NL-pim, nl_BE-nathalie as a choice, de_DE-thorsten, en_GB-cori; CREDITS.md) and
// ships with the app as small Ogg Opus files in web/voorlezen/<lang>/ (packs of about a minute, one game's sentences
// each) with an index web/voorlezen/<lang>.json. Nothing is made or sent at run time: the index and a pack are fetched
// from the app's own files (the website: its own origin) only when a speaker button is pressed, and played with the
// Web Audio API. A line with a number in it ("3 × 4 is 12") is put together from its pieces: the words around the
// number, and the number itself (0 to 200), each spoken on its own. What the index does not cover goes to the
// device's own voice (voorlezen.js), if it has one.
//
// The pure part (sentences, keys, templates, the plan) is shared with tools/voorlezen/plan.mjs, so the app looks a
// sentence up exactly the way the tool stored it.

import { cleanText } from './voorlezen.js';
import { usEnglish } from './i18n.js';
import { britishSpelling } from './en-us.js';

/** The languages with a voice of their own (an index and packs in web/voorlezen/). */
export const CLIP_LANGS = Object.freeze(['nl', 'en', 'de']);
/** The voices a grown-up can choose per language (Settings › Voorlezen › Stem), the default first: its packs are
 *  web/voorlezen/<lang>/, another voice's web/voorlezen/<lang>-<voice>/ (clipCode). Dutch: Pim (nl_NL-pim, Mark on
 *  23 Dec 2026: "Pim denk ik voor nu beter"), and Nathalie, Flemish ("Kunnen we haar als optie doen?"). */
export const CLIP_VOICES = Object.freeze({ nl: Object.freeze(['pim', 'nathalie']) });
/** A language's voice by its stored id: the default for anything unknown (pure). */
export const voiceId = (lang, id) => {
  const list = CLIP_VOICES[lang];
  return list ? (list.includes(id) ? id : list[0]) : null;
};
/** The name of a voice's index and packs: the language itself for its default voice, else "<lang>-<voice>" (pure). */
export const clipCode = (lang, id) => {
  const v = voiceId(lang, id);
  return !v || v === CLIP_VOICES[lang][0] ? lang : `${lang}-${v}`;
};
/** Where the index and the packs are, relative to the page. */
export const CLIP_BASE = 'voorlezen/';
/** The signs that are read as a word (Tafels, Verf mengen, Kangoeroe): a key keeps them, the voice says the word. A
 *  middle dot between two numbers (German's times sign, "3 · 4") is the times sign ×; any other is a separator. */
export const SYMBOLS = '×=+−';
export const SYMBOL_WORDS = Object.freeze({
  nl: Object.freeze({ '×': 'keer', '=': 'is', '+': 'plus', '−': 'min' }),
  en: Object.freeze({ '×': 'times', '=': 'is', '+': 'plus', '−': 'minus' }),
  de: Object.freeze({ '×': 'mal', '=': 'ist', '+': 'plus', '−': 'minus' }),
});
/** The numbers spoken on their own, for the lines put together from pieces. */
export const NUMBERS_UP_TO = 200;
/** At most this many pieces for a line put together from known words and phrases alone (no template). */
export const MAX_PIECES = 6;
/** Pauses, in seconds: between two sentences, and between two pieces of one sentence. */
export const SENTENCE_GAP = 0.32;
export const PIECE_GAP = 0.06;

/** The sentences of a text, as written (pure): split after . ! ? or … and a space. */
export function sentences(text) {
  return cleanText(text)
    .replace(/([.!?…])\s+/gu, '$1\n') // no lookbehind: Safari before 16.4 cannot parse one
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * The key a sentence is stored and looked up by (pure): lower case, only letters, digits and the signs in SYMBOLS
 * (each sign a word of its own), one space between words. "Goed zo! 3 × 4 = 12." -> "goed zo 3 × 4 = 12"; German's
 * "3 · 4" -> "3 × 4"; a placeholder's braces count as digits there ("{a} · {b}" -> "a × b").
 */
export function keyOf(text) {
  return cleanText(text)
    .replace(/[\u00AD\u200B]/g, '') // a soft hyphen or a zero-width space splits no word
    .replace(/([\d}])\s*·\s*(?=[\d{])/g, '$1 × ')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}×=+−]+/gu, ' ')
    .replace(/([×=+−])/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * A sentence with {placeholders} as a template (pure): the keys of the words between them, null for each placeholder.
 * Null when it has no placeholder, or nothing but placeholders (it would match any line).
 */
export function templateOf(sentence) {
  const parts = String(sentence).split(/\{(\w+)\}/);
  if (parts.length < 2) return null;
  const pieces = parts.map((p, i) => (i % 2 ? null : keyOf(p)));
  return pieces.some((p) => p) ? pieces : null;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const compiled = new WeakMap();
function regexOf(pieces) {
  let re = compiled.get(pieces);
  if (!re) {
    const src = pieces.filter((p) => p !== '').map((p) => (p === null ? '(.+?)' : esc(p))).join(' ');
    re = new RegExp(`^${src}$`, 'u');
    compiled.set(pieces, re);
  }
  return re;
}

/** The clip keys for a value: the value itself, or each of its words (pure). Null when any is missing. */
function valueKeys(value, has) {
  if (has(value)) return [value];
  const words = value.split(' ');
  return words.every(has) ? words : null;
}

/** The clip keys for a sentence key through one template, or null (pure). */
export function fromTemplate(pieces, key, has) {
  const m = regexOf(pieces).exec(key);
  if (!m) return null;
  const out = [];
  let g = 1;
  for (const p of pieces) {
    if (p === '') continue;
    if (p === null) {
      const v = valueKeys(m[g++], has);
      if (!v) return null;
      out.push(...v);
    } else {
      if (!has(p)) return null;
      out.push(p);
    }
  }
  return out;
}

/** The clip keys for a sentence key made of known phrases only, the longest first, at most MAX_PIECES (pure). */
export function fromPhrases(key, has) {
  const words = key.split(' ');
  const out = [];
  for (let i = 0; i < words.length; ) {
    let j = words.length;
    while (j > i && !has(words.slice(i, j).join(' '))) j--;
    if (j === i) return null;
    out.push(words.slice(i, j).join(' '));
    if (out.length > MAX_PIECES) return null;
    i = j;
  }
  return out.length ? out : null;
}

/**
 * What to play for `text` with an index (pure): per sentence the clip keys, in order; `missing` counts the sentences
 * no clip covers (they are left out). index: { s: { key: [pack, startMs, durMs] }, t: [pieces, ...] }.
 */
export function planText(text, index, alt = null) {
  const has = (k) => !!k && Object.prototype.hasOwnProperty.call(index.s, k);
  const out = [];
  let missing = 0;
  for (const s of sentences(text)) {
    let key = keyOf(s);
    if (!key) continue;
    // American English ('en-us'): a sentence that differs from the British one only by a spelling that sounds the same
    // (color, gray, center) is read with the British sentence's clip; other US words have no clip (missing)
    if (alt && !has(key) && has(keyOf(alt(s)))) key = keyOf(alt(s));
    if (has(key)) {
      out.push([key]);
      continue;
    }
    let keys = null;
    for (const pieces of index.t || []) {
      keys = fromTemplate(pieces, key, has);
      if (keys) break;
    }
    keys ||= fromPhrases(key, has);
    if (keys) out.push(keys);
    else missing += 1;
  }
  return { sentences: out, missing };
}

const NL_ONES = 'nul één twee drie vier vijf zes zeven acht negen tien elf twaalf'.split(' ');
const NL_TEENS = 'dertien veertien vijftien zestien zeventien achttien negentien'.split(' ');
const NL_TENS = '_ tien twintig dertig veertig vijftig zestig zeventig tachtig negentig'.split(' ');
/** A Dutch number up to 999 in words, one word as it is written ("vierenzestig"); a counted 1 is "één" (pure). */
export function nlNumber(n) {
  if (n < 13) return NL_ONES[n];
  if (n < 20) return NL_TEENS[n - 13];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    if (!u) return NL_TENS[t];
    return `${u === 1 ? 'een' : NL_ONES[u]}${u === 2 || u === 3 ? 'ën' : 'en'}${NL_TENS[t]}`;
  }
  const h = Math.floor(n / 100);
  const r = n % 100;
  return `${h === 1 ? 'honderd' : `${NL_ONES[h]}honderd`}${r ? nlNumber(r).replace('één', 'een') : ''}`;
}
/** A letter on its own, by its Dutch name (Piper says a lone "g" badly, or not at all). */
export const NL_LETTERS = Object.freeze({
  a: 'aa', b: 'bee', c: 'cee', d: 'dee', e: 'ee', f: 'ef', g: 'gee', h: 'haa', i: 'ie', j: 'jee', k: 'kaa', l: 'el', m: 'em',
  n: 'en', o: 'oo', p: 'pee', q: 'kuu', r: 'er', s: 'es', t: 'tee', u: 'uu', v: 'vee', w: 'wee', x: 'iks', y: 'ypsilon', z: 'zet',
});

/**
 * The Dutch text rules for the voice (pure; docs/plans/voice-2027.md, the bake-off's norm.py): a range "3-5" said "3 tot
 * 5" (Piper said "drie, vijf"), every whole number up to 999 written out (not a time "13:00", a decimal "2,50", an
 * ordinal "1e" or a placeholder), a letter on its own by its name ("de letter g" -> "de letter gee"), and with `end` a
 * full stop after a sentence without an end mark (Piper's tune falls only at the end of a sentence).
 */
export function nlSpoken(text, { end = false } = {}) {
  // no lookbehind (Safari before 16.4 cannot parse one): the character before is matched and put back
  let t = String(text)
    .replace(/(^|[^\d.,:])(\d+)\s*[-–]\s*(\d+)(?![.,:]?\d)/g, '$1$2 tot $3')
    .replace(/(^|[^\p{L}\d.,:{])(\d+)(?![\p{L}\d}]|[.,:]\d)/gu, (m, pre, d) => pre + (Number(d) < 1000 ? nlNumber(Number(d)) : d))
    .replace(/(^|[^\p{L}\p{N}'’{-])([a-zA-Z])(?![\p{L}\p{N}'’}])/gu, (m, pre, c) => pre + NL_LETTERS[c.toLowerCase()])
    .replace(/\s+/g, ' ')
    .trim();
  if (end && t && !/[.!?…:;]["”’)]*$/.test(t)) t += '.';
  return t;
}

/** The words a voice is given for a sentence (pure, the tool's): the signs as words, where they stand for a sum; in
 *  Dutch the text rules of nlSpoken too (`end`: a whole sentence, not a piece between placeholders). */
export function spokenText(sentence, lang, { end = false } = {}) {
  const said = signsSpoken(sentence, lang);
  return lang === 'nl' ? nlSpoken(said, { end }) : said;
}

function signsSpoken(sentence, lang) {
  const w = SYMBOL_WORDS[lang] || SYMBOL_WORDS.nl;
  return cleanText(sentence)
    .replace(/[\u00AD\u200B]/g, '')
    .replace(/\u2011/g, '-')
    .replace(/×/g, ` ${w['×']} `)
    .replace(/(\d|\})\s*·\s*(?=\d|\{)/g, `$1 ${w['×']} `)
    .replace(/\s·(?=\s|$)/g, ',')
    .replace(/(^|\s)=(?=\s|$)/g, `$1${w['=']}`)
    .replace(/(^|\s)\+(?=[\s\d.,!?]|$)/g, `$1${w['+']} `)
    .replace(/(^|\s)−(?=[\s\d.,!?]|$)/g, `$1${w['−']} `)
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/,$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The player: fetches a language's index and its packs from the app's own files, only when asked, and plays clips
 * with the Web Audio API. win: window (its AudioContext, fetch and document); voice(lang): the voice a grown-up chose
 * for the language (an id of CLIP_VOICES, or nothing: the default). Returns { usable(lang), ready(lang), load(lang),
 * plan(lang, text), play(plan, onEnd) -> stop() | null, prime(), forget() }.
 */
export function createClipPlayer({ win, base = CLIP_BASE, voice = () => null } = {}) {
  let AC = null;
  let canOgg = false;
  try {
    AC = win.AudioContext || win.webkitAudioContext || null;
    const a = win.document?.createElement?.('audio');
    canOgg = !!(a && typeof a.canPlayType === 'function' && a.canPlayType('audio/ogg; codecs="opus"'));
  } catch {
    /* no Web Audio or no Ogg Opus (older Safari): the device's voice reads */
  }
  const indexes = new Map(); // code (clipCode: 'nl', 'nl-nathalie') -> index | Promise | null (failed)
  // the chosen voice's code; the language's default voice when that one is not there (an app without its packs)
  const codeOf = (lang) => {
    let code = lang;
    try {
      code = clipCode(lang, voice(lang));
    } catch {
      /* no choice to read: the default */
    }
    return indexes.get(code) === null ? lang : code;
  };
  const packs = new Map(); // url -> Promise<AudioBuffer>, the last few
  const KEEP = 6;
  let ctx = null;

  const usable = (lang) => !!AC && canOgg && CLIP_LANGS.includes(lang) && indexes.get(codeOf(lang)) !== null;
  const ready = (lang) => {
    const i = indexes.get(codeOf(lang));
    return !!i && typeof i.then !== 'function';
  };

  function load(lang) {
    if (!usable(lang)) return Promise.resolve(null);
    const code = codeOf(lang);
    const have = indexes.get(code);
    if (have) return Promise.resolve(have);
    const p = win
      .fetch(`${base}${code}.json`)
      .then((r) => {
        if (r.ok) return r.json();
        if (r.status === 404 || r.status === 410) return null; // not there (an app without the voice): never again
        throw new Error(`voorlezen: ${code}.json ${r.status}`); // offline or a passing error: tried again later
      })
      .then((idx) => {
        const ok = idx && idx.s && Array.isArray(idx.packs) ? idx : null;
        indexes.set(code, ok);
        // a chosen voice that is not there: the language's default voice instead
        return ok || (code !== lang ? load(lang) : null);
      })
      .catch(() => {
        indexes.delete(code); // offline before it was ever fetched: tried again on the next press
        return null;
      });
    indexes.set(code, p);
    return p;
  }

  function context() {
    if (!ctx) {
      try {
        ctx = new AC({ sampleRate: 24000 }); // the packs' own rate: half the memory of 48 kHz
      } catch {
        ctx = new AC();
      }
    }
    // 'suspended' before a tap, 'interrupted' after iOS sent the app to the background or took the audio
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }

  function decode(c, buf) {
    return new Promise((resolve, reject) => {
      const p = c.decodeAudioData(buf, resolve, reject); // the callback form for older Safari, the promise for the rest
      if (p && typeof p.then === 'function') p.then(resolve, reject);
    });
  }

  function pack(c, code, name) {
    const url = `${base}${code}/${name}.ogg`;
    let p = packs.get(url);
    if (p) {
      packs.delete(url);
      packs.set(url, p); // the most recent last
      return p;
    }
    p = win
      .fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`voorlezen: ${url} ${r.status}`);
        return r.arrayBuffer();
      })
      .then((buf) =>
        decode(c, buf).catch(() => {
          throw Object.assign(new Error('voorlezen: no decode'), { decode: true });
        }),
      );
    p.catch(() => {
      if (packs.get(url) === p) packs.delete(url);
    });
    packs.set(url, p);
    while (packs.size > KEEP) packs.delete(packs.keys().next().value);
    return p;
  }

  /** The plan for `text` in `lang` in its chosen voice (the index must be loaded): { lang, code, sentences, missing,
   *  count }. */
  function plan(lang, text) {
    const code = codeOf(lang);
    const idx = indexes.get(code);
    if (!idx || typeof idx.then === 'function') return null;
    const p = planText(text, idx, lang === 'en' && usEnglish() ? britishSpelling : null);
    return { ...p, lang, code, count: p.sentences.reduce((n, s) => n + s.length, 0) };
  }

  /** The context running, or a short wait for it (a resume the browser holds back never comes): true when it runs. */
  function running(c) {
    if (c.state === 'running') return Promise.resolve(true);
    return Promise.race([
      c.resume().then(
        () => c.state === 'running',
        () => false,
      ),
      new Promise((r) => setTimeout(() => r(c.state === 'running'), 600)),
    ]);
  }

  /**
   * Plays a plan; `onEnd(failed)` runs once when it is done (false), is stopped (false) or cannot play (true: a pack
   * that does not come, sound that does not decode or a context that does not run). Call it in the tap (the audio
   * context starts there). Returns stop(), or null when there is nothing to play.
   */
  function play(p, onEnd) {
    const code = p && (p.code || p.lang);
    const idx = p && indexes.get(code);
    if (!p || !p.count || !idx || typeof idx.then === 'function') return null;
    let c;
    try {
      c = context();
    } catch {
      return null; // no audio context here: the device's voice reads
    }
    const sources = [];
    let done = false;
    let guard = null;
    const end = (failed = false) => {
      if (done) return;
      done = true;
      clearTimeout(guard);
      for (const s of sources) {
        try {
          s.onended = null;
          s.stop();
        } catch {
          /* not started or already ended */
        }
      }
      onEnd?.(failed === true);
    };
    const names = [...new Set(p.sentences.flat().map((k) => idx.packs[idx.s[k][0]]))];
    Promise.all([Promise.all(names.map((n) => pack(c, code, n))), running(c)])
      .then(([bufs, ok]) => {
        if (done) return;
        if (!ok) return end(true);
        const byName = new Map(names.map((n, i) => [n, bufs[i]]));
        let at = c.currentTime + 0.05;
        let last = null;
        p.sentences.forEach((keys, si) => {
          if (si) at += SENTENCE_GAP;
          keys.forEach((k, ki) => {
            const [pi, startMs, durMs] = idx.s[k];
            const src = c.createBufferSource();
            src.buffer = byName.get(idx.packs[pi]);
            src.connect(c.destination);
            if (ki) at += PIECE_GAP;
            src.start(at, startMs / 1000, durMs / 1000);
            at += durMs / 1000;
            sources.push(src);
            last = src;
          });
        });
        if (last) {
          last.onended = () => end();
          // never stuck on Stop: a context that stops on its way (iOS) ends the run a little after its last clip
          guard = setTimeout(() => end(), (at - c.currentTime + 2) * 1000);
        } else end();
      })
      .catch((e) => {
        if (e && e.decode) canOgg = false; // this browser cannot decode the packs: from now on the device reads
        end(true);
      });
    return () => end();
  }

  /** In the tap: the audio context made or woken (a browser lets sound start only after one). */
  function prime() {
    try {
      if (AC) context();
    } catch {
      /* no audio here: play() fails and the device's voice reads */
    }
  }

  /** The decoded packs let go (a language change, the background): they are fetched again when needed. */
  const forget = () => packs.clear();

  return { usable, ready, load, plan, play, prime, forget };
}
