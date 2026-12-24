// Voorlezen / Read aloud (voorlezen.js; release flag 'voorlezen'). Only main.js calls this, and only with the flag on:
// the block in Settings › Voor ouders, its screen with the choices (behind the parental gate), the speaker button on a
// how-to card (showOverlay's `speak`), in a play screen's header (PLAY_LINES) and beside a menu's explanation
// (speakerFor). Nothing of it is in index.html.
//
// The voice: Bazibo's own (voorlezen-clips.js, sentences spoken in advance and shipped in web/voorlezen/), the
// device's own where that has no line (voorlezen.js createReader).
//
// One line is read by itself: Blikjes spuiten's kind answer after a can that is not the answer (`say`, Tafels).
// Never read: the gate (askParent's card has no `speak`), an offer, a price, Settings. Speech stops whenever the card
// closes, the screen changes, the language changes or the app goes to the background.

import { CHOICES, PLAY_LINES, READ_ALOUD, createReader, joinText, readChoice, registerSpeaker } from './voorlezen.js';
import { markTest } from './release.js';
import { CLIP_VOICES, createClipPlayer, voiceId } from './voorlezen-clips.js';

// a speaker with its sound waves, and a square for Stop (no ids, url(#), <use>, styles or text)
const SPEAKER =
  '<svg class="voorlees-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 9.5h4l5-4.5v14l-5-4.5H3z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const STOP = '<svg class="voorlees-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';

/** The words of an element as a screen reader has them: hidden parts and aria-hidden pictures left out. */
export function visibleText(el) {
  if (!el || el.hidden || el.getAttribute?.('aria-hidden') === 'true') return '';
  let out = '';
  for (const n of el.childNodes) {
    if (n.nodeType === 3) out += n.textContent;
    else if (n.nodeType === 1) out += ` ${visibleText(n)} `;
  }
  return out;
}

/**
 * deps: $, t, store (loadReadAloud, saveReadAloud, loadReadAloudVoice, saveReadAloudVoice), askParent, hideOverlay, show, tap, starting, onShow, lang() (the app's
 * language now), win (window: its speechSynthesis and SpeechSynthesisUtterance).
 * Returns { render, card({ speak, title, text, steps }) (showOverlay calls it), stop, reader }.
 */
export function setupVoorlezen(deps) {
  const { $, t, store, askParent, hideOverlay, show, tap, starting, onShow, lang, win = window } = deps;
  let synth = null;
  let Utterance = null;
  try {
    synth = win.speechSynthesis || null;
    Utterance = win.SpeechSynthesisUtterance || null;
  } catch {
    /* a WebView without speech: nothing is available */
  }
  // Bazibo's own voice (sentences spoken in advance, in web/voorlezen/), the device's voice where that has no line
  // the voice a grown-up chose for the language (Settings › Voorlezen › Stem; Pim when none)
  const chosenVoice = (l) => voiceId(l, store.loadReadAloudVoice?.(l));
  const clips = createClipPlayer({ win, voice: chosenVoice });
  const reader = createReader({ synth, Utterance, lang, clips });
  const choice = () => readChoice(store.loadReadAloud());
  const on = () => choice() !== 'uit' && reader.available();
  let pressed = null; // the button whose words are being read

  function mark(btn, speaking) {
    if (speaking) pressed = btn;
    else if (pressed === btn) pressed = null;
    // an action button, not a toggle: its name says what a tap does now (Lees voor, or Stop while it reads)
    btn.classList.toggle('speaking', speaking);
    const words = btn.querySelector('.voorlees-word');
    btn.querySelector('.voorlees-ico')?.remove();
    btn.insertAdjacentHTML('afterbegin', speaking ? STOP : SPEAKER);
    if (words) words.textContent = speaking ? t('voorlezen.stop') : t('voorlezen.read');
    else btn.setAttribute('aria-label', speaking ? t('voorlezen.stop') : t('voorlezen.read'));
  }

  /** Reads `text` for `btn`; a second tap on the button that is reading stops it. */
  function readFor(btn, text) {
    if (pressed === btn && reader.speaking()) {
      reader.stop();
      return;
    }
    reader.stop();
    if (reader.speak(text, { onEnd: () => mark(btn, false) })) mark(btn, true);
  }

  /** A speaker button. kind: 'card' (words and picture, on a how-to card), 'bar' (a header's icon button), 'inline'
   *  (words and picture, beside a menu's explanation). `text()` gives the words when it is pressed. */
  function speaker(kind, text) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = kind === 'bar' ? 'btn icon voorlees-btn voorlees-bar' : `btn voorlees-btn voorlees-${kind}`;
    b.dataset.voorlees = kind;
    if (kind !== 'bar') {
      const w = document.createElement('span');
      w.className = 'voorlees-word';
      b.append(w);
    }
    mark(b, false);
    markTest(b, READ_ALOUD); // acceptance only: the red mark while 'voorlezen' is 'test' (release.js)
    b.addEventListener('click', (e) => {
      e.stopPropagation(); // a menu's card around it never opens a game
      tap();
      readFor(b, text());
    });
    return b;
  }

  // ---------- Settings: the block, and the screen with the choices behind the gate ----------
  const block = document.createElement('div');
  block.className = 'setting';
  block.id = 'setting-voorlezen';
  markTest(block, READ_ALOUD);
  const head = document.createElement('h3');
  const blockText = document.createElement('p');
  blockText.className = 'setting-text';
  const open = document.createElement('button');
  open.type = 'button';
  open.id = 'btn-voorlezen';
  open.className = 'btn secondary wide';
  block.append(head, blockText, open);
  ($('#setting-speeltijd') || $('#setting-sections') || $('#setting-parents') || $('#btn-about').closest('.setting')).after(block);

  const scr = document.createElement('section');
  scr.id = 'screen-voorlezen';
  scr.className = 'screen';
  const bar = document.createElement('header');
  bar.className = 'bar';
  const back = document.createElement('button');
  back.className = 'btn icon';
  back.type = 'button';
  back.dataset.go = 'settings';
  back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const title = document.createElement('h2');
  title.id = 'voorlezen-title';
  const spacer = document.createElement('span');
  spacer.className = 'bar-spacer';
  bar.append(back, title, spacer);
  scr.setAttribute('aria-labelledby', title.id);
  const scroll = document.createElement('div');
  scroll.className = 'settings-scroll voorlezen-scroll';
  const lead = document.createElement('p');
  lead.className = 'sections-lead';
  const row = document.createElement('div');
  row.className = 'setting';
  const seg = document.createElement('div');
  seg.className = 'seg voorlezen-seg';
  seg.setAttribute('role', 'group');
  seg.setAttribute('aria-labelledby', title.id);
  row.append(seg);
  // Stem: which of the own voices reads (only for a language with more than one, and only with the own voice there)
  const voiceRow = document.createElement('div');
  voiceRow.className = 'setting voorlezen-voice';
  const voiceHead = document.createElement('h3');
  voiceHead.id = 'voorlezen-voice-title';
  const voiceSeg = document.createElement('div');
  voiceSeg.className = 'seg voorlezen-seg';
  voiceSeg.setAttribute('role', 'group');
  voiceSeg.setAttribute('aria-labelledby', voiceHead.id);
  // Nathalie's voice model was fine-tuned from a base model trained on Hi-Fi TTS (CC BY 4.0): the credit beside the choice
  // (#536; AGENTS.md: a CC BY voice is credited in the app and on the privacy pages, CREDITS.md has the full row)
  const voiceCredit = document.createElement('p');
  voiceCredit.id = 'voorlezen-credit';
  voiceCredit.className = 'voorlezen-note voorlezen-credit';
  voiceRow.append(voiceHead, voiceSeg, voiceCredit);
  const note = document.createElement('p');
  note.id = 'voorlezen-note';
  note.className = 'voorlezen-note';
  const trial = speaker('inline', () => t('voorlezen.sample'));
  trial.id = 'btn-voorlezen-try';
  scroll.append(lead, row, voiceRow, note, trial);
  scr.append(bar, scroll);
  $('#screen-settings').after(scr);

  /** The own voice's index for the language now (the app's own file, nothing sent); without one after all, Settings
   *  says which voice reads instead, or why there is none. */
  function loadIndex() {
    clips.load(lang()).then(() => {
      if (!reader.ownVoice()) render();
    });
  }

  const LABEL = { uit: 'settings.off', aan: 'voorlezen.on', auto: 'voorlezen.auto' };
  let cardBtn = null; // the speaker on the card now
  const barBtns = new Map(); // screen name -> its header button, only while Voorlezen is on

  function render() {
    const c = choice();
    const own = reader.ownVoice();
    const voice = reader.voice();
    // with Voorlezen on, the index of the own voice comes before the first press (the app's own file, nothing sent)
    if (own && (c !== 'uit' || scr.classList.contains('active'))) loadIndex();
    head.textContent = t('voorlezen.title');
    blockText.textContent = !own && !voice ? t('voorlezen.noVoiceShort') : c === 'auto' ? t('voorlezen.textAuto') : c === 'aan' ? t('voorlezen.textOn') : t('voorlezen.text');
    open.textContent = t('voorlezen.open');
    back.setAttribute('aria-label', t('common.back'));
    title.textContent = t('voorlezen.title');
    lead.textContent = t('voorlezen.lead');
    seg.replaceChildren(
      ...CHOICES.map((k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'seg-btn';
        b.dataset.readAloud = k;
        b.textContent = t(LABEL[k]);
        b.setAttribute('aria-pressed', String(c === k));
        return b;
      }),
    );
    const L = lang();
    const voices = CLIP_VOICES[L] || [];
    voiceRow.hidden = !own || voices.length < 2;
    voiceHead.textContent = t('voorlezen.voiceLabel');
    voiceCredit.textContent = t('voorlezen.credit');
    voiceSeg.replaceChildren(
      ...(voiceRow.hidden ? [] : voices).map((id) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'seg-btn';
        b.dataset.voice = id;
        b.textContent = t(`voorlezen.voice.${id}`);
        b.setAttribute('aria-pressed', String(chosenVoice(L) === id));
        return b;
      }),
    );
    // Bazibo's own voice, else the voice of this device, or why there is no button
    note.textContent = own ? t('voorlezen.ownVoice') : voice ? t('voorlezen.voice', { voice: voice.name || voice.lang }) : t('voorlezen.noVoice');
    trial.hidden = !own && !voice;
    // the words of every button in the language now (a language change stopped the reading first)
    for (const b of [trial, cardBtn, ...barBtns.values()]) if (b && b !== pressed) mark(b, false);
    bars();
  }

  seg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-read-aloud]');
    if (!b || starting()) return;
    tap();
    reader.stop();
    store.saveReadAloud(readChoice(b.dataset.readAloud));
    render();
    seg.querySelector(`[data-read-aloud="${choice()}"]`)?.focus({ preventScroll: true });
  });
  voiceSeg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-voice]');
    if (!b || starting()) return;
    tap();
    reader.stop();
    store.saveReadAloudVoice?.(lang(), b.dataset.voice);
    clips.forget(); // the other voice's packs
    loadIndex();
    render();
    voiceSeg.querySelector(`[data-voice="${chosenVoice(lang())}"]`)?.focus({ preventScroll: true });
  });
  open.addEventListener('click', () => {
    if (starting()) return;
    tap();
    askParent(() => {
      hideOverlay();
      show('voorlezen');
    });
  });

  // ---------- the how-to card (showOverlay with `speak`) ----------
  /** showOverlay calls this for every card: only a card with `speak` gets the button; any other card (the gate, an
   *  offer) stops what was being read and has none. "Aan, meteen voorlezen" reads a how-to card as it opens. */
  function card({ speak = false, title: cardTitle = '', text = '', steps = null } = {}) {
    reader.stop();
    cardBtn?.remove();
    cardBtn = null;
    if (!speak || !on()) return;
    const words = () => joinText([cardTitle, text, ...(steps || [])]);
    cardBtn = speaker('card', words);
    cardBtn.id = 'ov-voorlees';
    $('#ov-title').after(cardBtn);
    if (choice() === 'auto') readFor(cardBtn, words());
  }
  // the card closed in any way (hideOverlay, a new screen, a game's own `hidden = true`): quiet
  new MutationObserver(() => {
    if ($('#overlay').hidden) reader.stop();
  }).observe($('#overlay'), { attributes: true, attributeFilter: ['hidden'] });

  // ---------- the play screens' headers ----------
  function bars() {
    const want = on();
    for (const [name, sels] of Object.entries(PLAY_LINES)) {
      const header = $(`#screen-${name}`)?.querySelector(':scope > header.bar');
      if (!header) continue;
      let b = barBtns.get(name);
      if (want && !b) {
        b = speaker('bar', () => joinText(sels.map((sel) => visibleText($(sel)))));
        b.dataset.voorleesScreen = name;
        header.append(b); // always top right; a spacer there gives up its place (style.css .voorlees-hud)
        barBtns.set(name, b);
      } else if (!want && b) {
        b.remove();
        barBtns.delete(name);
      }
      header.classList.toggle('voorlees-hud', want);
      // four buttons in one header (Dogudoku, Picturedoku, Legpuzzel, Mijn tuintje, Schenken): compact on phones
      header.classList.toggle('voorlees-hud4', want && header.querySelectorAll(':scope > .btn.icon:not([hidden])').length >= 4);
    }
  }

  // ---------- a menu's explanation (speakerFor) ----------
  const menuWords = (text) => joinText([typeof text === 'function' ? text() : text]);
  registerSpeaker((text) => (on() ? speaker('inline', () => menuWords(text)) : null));

  // quiet on a new screen, in the background and on leaving; a new voice list (Chrome loads it later) or language redraws
  onShow((name) => {
    reader.stop();
    if (name === 'settings' || name === 'voorlezen') render();
    else bars();
    if (name === 'voorlezen' && reader.ownVoice()) loadIndex(); // Probeer de stem with the own voice, also while Uit
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      reader.stop();
      clips.forget(); // the decoded packs are not kept in the background
    }
  });
  win.addEventListener?.('pagehide', () => reader.stop());
  reader.onVoices(() => render());
  render();
  return {
    render() {
      reader.stop();
      clips.forget(); // a language change: another language's packs
      render();
    },
    card,
    /** One line a game reads by itself as it appears (Tafels › Blikjes spuiten: the kind answer after a can that is not
     *  the answer, Mark's "uitkomst vertellen"), only with Voorlezen on and only on a play screen with a header speaker,
     *  which shows Stop while it reads; an empty text stops it. Returns whether it reads. */
    say(text, screen) {
      if (!text) {
        // empty: what it was reading by itself stops (the child went on)
        if (pressed === barBtns.get(screen)) reader.stop();
        return false;
      }
      const b = barBtns.get(screen);
      if (!on() || !b || !$(`#screen-${screen}`)?.classList.contains('active')) return false;
      reader.stop();
      if (!reader.speak(joinText([text]), { onEnd: () => mark(b, false) })) return false;
      mark(b, true);
      return true;
    },
    stop: () => reader.stop(),
    reader,
  };
}
