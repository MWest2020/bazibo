// Voorlezen / Read aloud (release flag 'voorlezen'; a day-care's request Mark forwarded on 15 Dec 2026: "cliënten
// willen graag zelfstandig de instructie horen, als ze minder goed kunnen lezen", and his "Kunnen we dit maken, en
// afschermen in het ouder / setting portaal?"). The pure part and the speech: voorlezen-ui.js builds the Settings
// screen and the buttons, and only main.js sets that up, only with the flag on.
//
// A grown-up turns it on in Settings › Voor ouders › Voorlezen (behind the parental gate). Then a big speaker button
// sits on every game's how-to card, in the header of a game's play screen (it reads the line that tells the child
// what to do now) and beside the few explanations in a game's menu. With "Aan, meteen voorlezen" a how-to card is
// read as soon as it opens. Nothing else is ever read: no gate question, no offer, no price.
//
// The voice is Bazibo's own: every sentence spoken in advance, offline, and shipped as small sound files with the app
// (voorlezen-clips.js; Mark, 15 Dec 2026: "Ik hoor de stem niet voor de uitleg. mind you: is dit mogelijk in
// nederlands?"). Where those do not cover a line, or cannot play (an older Safari has no Ogg Opus), the device's own
// voice reads (the Web Speech API's speechSynthesis), only a voice that runs on the device (`localService`): a voice
// that sends the text to a server (Chrome's "Google …" voices on a computer) is never used. Nothing is sent, nothing
// stored but the choice (this device only, never transferred), nothing counted. Without either voice for the app's
// language the buttons are not there, and Settings says why.

export const READ_ALOUD = 'voorlezen'; // the release flag
export const CHOICES = Object.freeze(['uit', 'aan', 'auto']); // off (the default), on, on and read a how-to card at once

/** The stored choice, cleaned: anything unknown is off. */
export const readChoice = (v) => (CHOICES.includes(v) ? v : 'uit');

/** The language tag to ask a voice for, per app language. English: a British voice first, any English after. */
export const SPEECH_LANG = Object.freeze({ nl: 'nl-NL', de: 'de-DE', en: 'en-GB', fr: 'fr-FR', es: 'es-ES', cs: 'cs-CZ', sv: 'sv-SE', tr: 'tr-TR', uk: 'uk-UA' });
export const speechLang = (lang) => SPEECH_LANG[lang] || SPEECH_LANG.nl;

const norm = (tag) => String(tag || '').replace(/_/g, '-').toLowerCase();

/**
 * The voice to read with (pure): only voices on the device (`localService === true`), never one that sends the text
 * to a server. The exact tag first (nl-NL), then the same language (nl-BE, nl); among equals the device's default.
 * Null when there is none.
 */
export function pickVoice(voices, lang) {
  const want = norm(speechLang(lang));
  const base = want.split('-')[0];
  const local = Array.from(voices || []).filter((v) => v && v.localService === true && typeof v.lang === 'string');
  const rank = (v) => {
    const tag = norm(v.lang);
    if (tag === want) return 0;
    if (tag === base || tag.startsWith(`${base}-`)) return 1;
    return 9;
  };
  let best = null;
  for (const v of local) {
    const r = rank(v);
    if (r > 1) continue;
    if (!best || r < best.r || (r === best.r && v.default && !best.v.default)) best = { v, r };
  }
  return best ? best.v : null;
}

/** The words to read (pure): one line, no pictures (emoji), no runs of spaces. */
export function cleanText(text) {
  return String(text || '')
    .replace(/[\p{Extended_Pictographic}️‍]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const CHUNK = 180; // characters per utterance: some engines stop a long one halfway (Chrome after about 15 s)

/** The text in pieces of at most CHUNK characters, at the end of a sentence where it can, else at a space (pure). */
export function chunks(text, max = CHUNK) {
  const out = [];
  let rest = cleanText(text);
  while (rest.length > max) {
    const part = rest.slice(0, max + 1);
    let cut = Math.max(part.lastIndexOf('. '), part.lastIndexOf('! '), part.lastIndexOf('? '), part.lastIndexOf(': '));
    if (cut > 0) cut += 1;
    else cut = part.lastIndexOf(' ');
    if (cut <= 0) cut = max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

/**
 * The play screens whose line tells the child what to do now (the screen's name, without `screen-`), and the elements
 * read, in order. Papegaai is never here (a speaking device would be recorded: every voice there is the child's own),
 * nor Van een foto (a parent's camera screen) or Samen op twee telefoons (a spike).
 */
export const PLAY_LINES = Object.freeze({
  dogudoku: ['#dogu-status'],
  picturedoku: ['#pdoku-status'],
  memory: ['#memory-status'],
  legpuzzel: ['#legpuzzel-status'],
  schuif: ['#sf-status'],
  stapeltjes: ['#st-status'],
  verschillen: ['#vd-status'],
  vier: ['#vier-status'],
  dammen: ['#dammen-status'],
  baghchal: ['#baghchal-status'],
  kamertje: ['#kamertje-status'],
  schaak: ['#schaak-status'],
  pachisi: ['#pachisi-status'],
  ganzen: ['#ganzen-status'],
  kwartet: ['#kwartet-status'],
  klok: ['#klok-status'],
  letters: ['#letters-status'],
  verstop: ['#vz-status'],
  keuken: ['#ke-say'],
  kermis: ['#kk-say'],
  winkel: ['#wk-say'],
  kangoeroe: ['#kg-status'],
  tafels: ['#tf-status'],
  'tafels-bord': ['#tb-status'], // Tafelbord, a part of Tafels
  'tafels-blik': ['#tk-status'], // Blikjes spuiten, a part of Tafels
  kaart: ['#km-ask', '#km-status'],
  treintje: ['#tj-status'],
  codeer: ['#cd-status'],
  puntjes: ['#pj-status'],
  elastiek: ['#ek-status'],
  blokken: ['#bk-status'],
  mollen: ['#ml-status'],
  groei: ['#gr-status'],
  sps: ['#sps-status'],
  woordzoeker: ['#wz-status'],
  aankleden: ['#ak-say'],
  'aankleden-kleur': ['#ak-kleur-say'],
  'aankleden-print': ['#ak-print-say'],
  tuintje: ['#tj-say'],
  'tuintje-kleur': ['#tj-kleur-say'],
  zweeds: ['#zw-bar'],
  kralen: ['#kr-status'],
  gevoelens: ['#gv-status'],
  'gevoelens-teken': ['#gv-draw-status'],
  tekenles: ['#tl-status', '#tl-cheer'], // Leren tekenen: the step's words, then the kind words after a line
  verf: ['#vm-status'],
  planeten: ['#pl-q', '#pl-status'],
  verhalen: ['#vh-text'],
  weetjes: ['#wj-name', '#wj-text', '#wj-more', '#wj-status'],
  uitleg: ['#ul-name', '#ul-text', '#ul-more', '#ul-status'], // Zo zit dat: the step, its text, the end card
  piano: ['#piano-status'],
  xylofoon: ['#xy-status'],
  beweeg: ['#bw-word'],
  kleurvanger: ['#klv-prompt'],
  dj: ['#dj-status'],
  afval: ['#af-say'],
  voeren: ['#vo-say'],
  eieren: ['#eg-say'],
  moestuin: ['#ms-say'],
  trekker: ['#tw-say'],
  reis: ['#rs-say', '#rs-q'], // Verhaalreis: the story's line, then the question
  'reis-boek': ['#rb-text', '#rb-q'], // Verhaalreis's picture books: the page's story, then its question
  wiebijwie: ['#wb-say'],
  geluiden: ['#gl-say'],
  schenken: ['#sk-status'],
  drums: ['#drums-status'],
  lachspiegel: ['#lsp-say'],
});

/** Games with no words on their play screen to read (their how-to card, where they have one, still has the button). */
export const NO_PLAY_LINE = Object.freeze(['bubbels', 'slang', 'kleuren', 'tekenen', 'doolhof', 'disco', 'papegaai', 'speelplek', 'glijhockey', 'rusttafel', 'flipperkast']); // Speelplek: no text to play, so no line to read (#369); Rusttafel: no text to play, nothing to read while playing; Glijhockey: a table without a header, its one hint is shown, not read (the how-to card is); Flipperkast: a table without a header, its short hints are shown, not read (the how-to card is)

/** The words of a card or a play line: the pieces that are there, joined (pure). */
export const joinText = (parts) => cleanText((parts || []).map((p) => cleanText(p)).filter(Boolean).join('. ').replace(/([.!?:])\.\s/g, '$1 '));

/**
 * The reader: Bazibo's own voice (`clips`, voorlezen-clips.js: sentences spoken in advance, in the app's files) where
 * it covers the text, else the device's speech. `synth` and `Utterance` are window.speechSynthesis and
 * window.SpeechSynthesisUtterance (absent in some WebViews), `lang()` the app's language now, `clips` the clip player
 * (or null). Returns { available, voice, ownVoice, speak, stop, speaking, onVoices }.
 *
 * Which voice: the own voice when it covers every sentence; else the device's voice, if it has one for the language
 * (one voice for the whole text); else the own voice for the sentences it has.
 */
export function createReader({ synth, Utterance, lang, clips = null }) {
  let current = null; // the run now: { id, onEnd, cancel }
  let runs = 0;
  const ok = !!(synth && typeof synth.speak === 'function' && typeof synth.getVoices === 'function' && typeof Utterance === 'function');
  const voice = () => {
    if (!ok) return null;
    try {
      return pickVoice(synth.getVoices(), lang());
    } catch {
      return null;
    }
  };
  /** Bazibo's own voice can read in the app's language here (Web Audio and Ogg Opus, an index for it). */
  const ownVoice = () => !!clips?.usable(lang());
  const finish = (id) => {
    if (!current || current.id !== id) return;
    const { onEnd } = current;
    current = null;
    onEnd?.();
  };
  function stop() {
    const was = current;
    current = null;
    try {
      was?.cancel?.();
    } catch {
      /* already ended */
    }
    if (ok) {
      try {
        synth.cancel();
      } catch {
        /* nothing to stop */
      }
    }
    was?.onEnd?.();
  }
  /** The device's speech for the run `id`. */
  function device(text, v, id) {
    const parts = chunks(text);
    // the utterances stay referenced until the run ends (Chromium may drop an unreferenced one, and its onend with it)
    const queue = [];
    current.queue = queue;
    try {
      parts.forEach((part, i) => {
        const u = new Utterance(part);
        u.voice = v;
        u.lang = v.lang || speechLang(lang());
        u.rate = 0.9; // a little slower than the device's own pace: for children who read less well
        // any piece that fails ends the run (an engine may drop the rest without a word)
        u.onerror = () => {
          if (current?.id === id) stop();
        };
        if (i === parts.length - 1) u.onend = () => finish(id);
        queue.push(u);
        synth.speak(u);
      });
    } catch {
      // a WebView whose speech throws: quiet, and the card it was asked for still opens
      if (current?.id === id) stop();
      return false;
    }
    // an engine that ended (or failed) at once, inside speak(), already ended the run
    return current?.id === id;
  }
  /** Bazibo's own voice for the run `id`: false when there is nothing to play. When it cannot play after all (a pack
   *  that does not come offline, sound this browser cannot decode), the device's voice `v` reads `text`, if there is
   *  one. */
  function own(plan, id, text, v) {
    if (!plan?.count) return false;
    const cancel = clips.play(plan, (failed) => {
      if (failed && v && current?.id === id) {
        current.cancel = null;
        if (!device(text, v, id) && current?.id === id) finish(id);
      } else finish(id);
    });
    if (!cancel) return false;
    if (current?.id === id) current.cancel = cancel;
    return current?.id === id;
  }
  /** Reads `text`; a run already going stops first. False when there is no voice or no words. */
  function speak(text, { onEnd } = {}) {
    stop();
    if (!cleanText(text)) return false;
    const L = lang();
    const v = voice();
    const id = ++runs;
    if (ownVoice()) {
      clips.prime?.(); // the audio starts in the tap (browsers allow sound only after one)
      if (clips.ready(L)) {
        const plan = clips.plan(L, text);
        if (plan?.count && (!plan.missing || !v)) {
          current = { id, onEnd, cancel: null };
          if (own(plan, id, text, v)) return true;
          current = null;
          if (!v) return false;
        }
      } else if (!v) {
        // the first press, its index still on the way: it reads as soon as that is there, unless stopped meanwhile
        current = { id, onEnd, cancel: null };
        clips.load(L).then(() => {
          if (current?.id !== id) return;
          if (!own(clips.ready(L) ? clips.plan(L, text) : null, id, text, null)) finish(id);
        });
        return true;
      } else {
        clips.load(L); // the device reads this once; the own voice from the next press
      }
    }
    if (!v || !chunks(text).length) return false;
    current = { id, onEnd, cancel: null };
    return device(text, v, id);
  }
  return {
    available: () => ownVoice() || !!voice(),
    voice,
    ownVoice,
    speak,
    stop,
    speaking: () => !!current,
    /** Some engines load their voices later (Chrome): `fn` runs when the list changes. */
    onVoices(fn) {
      if (!ok) return;
      try {
        if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', fn);
        else synth.onvoiceschanged = fn;
      } catch {
        /* no event: the list stays as it is */
      }
    },
  };
}

// A game's menu asks for a speaker button beside an explanation (Schaken, Tijgers en geitjes, Ludo) through this,
// without importing the shell: voorlezen-ui.js registers the maker only with the flag on, so with it off, or with
// Voorlezen off, `speakerFor` gives null and the menu is exactly as before.
let maker = null;
/** voorlezen-ui.js only. */
export function registerSpeaker(fn) {
  maker = typeof fn === 'function' ? fn : null;
}
/** A speaker button that reads what `text()` gives now, or null (flag off, Voorlezen off, no voice). */
export const speakerFor = (text) => (maker ? maker(text) : null);
