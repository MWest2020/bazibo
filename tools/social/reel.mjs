// The pure parts of the reel recorder (record-reel.mjs): scene checks, the frame timeline, the WAV
// writer, the ffmpeg arguments, the title cards as HTML and the two scripts the recorder puts into
// the page (the audio tap and the finger dot). No browser, no ffmpeg, so tests/reel.test.js checks
// them in npm test. How: docs/how-to/social.md, "Reels".
import { C, CSS, ASSETS, GROUP_IDS, esc, ftr, hdr } from './layout.mjs';

export const VIEW = { width: 360, height: 640, scale: 3 }; // a phone in portrait; x3 = 1080x1920 (9:16)
export const OUT = { width: VIEW.width * VIEW.scale, height: VIEW.height * VIEW.scale, fps: 30 };
// Mark asked for short reels: 15-30 s in all, cards included (Instagram takes 3 s to 15 min). A scene
// with several games may ask for up to 60 s (`maxSeconds`): Mark, 11 Dec 2026 (23:53), on the first updates
// reel of 28 s, "gaat allemaal iets te snel. het tempo ligt te hoog om het goed te volgen"; the slower
// one is 40-55 s. 60 is also the queue's own limit for a reel (mp4.mjs REEL; Instagram allows 90)
export const LENGTH = { min: 15, max: 30, longest: 60, intro: 2.2, outro: 2.6 };
/** The longest this scene's reel may be, in seconds. */
export const maxSeconds = (scene) => scene?.maxSeconds ?? LENGTH.max;

// Reading time for a card: about 2.5 words a second, plus 1 s to see that it is there, at least 2.5 s
// (the same mail of Mark). A say card's kicker ("Op verzoek van een ouder") is a short label,
// read at a glance, so only its main text counts.
export const READ = { wordsPerSecond: 2.5, plus: 1, min: 2.5 };
/** Seconds to read these texts comfortably. */
export function readSeconds(...texts) {
  return Math.max(READ.min, READ.plus + countWords(...texts) / READ.wordsPerSecond);
}
const countWords = (...texts) => texts.filter(Boolean).join(' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
// pace 'calm' (a scene of several games, for parents who watch it once): the title card and the card
// after held by the reading rule, and a pause before and after every touch the viewer sees (not under
// a say card), so each tap can be followed and each result seen. Drags and lines take longer too.
export const CALM = { before: 400, after: 350, dragMs: 1100, pathMs: 1100 };
// pace 'steady', between the first quick reel and 'calm' (Mark, 12 Dec 2026, 09:00, on the 55 s calm
// updates reel: "Dit is weer te langzaam als de vorige 28 was, probeer 35 seconden. Dan is het 25%
// i.p.v. gelijk 100%"): the title card and the card after 3 s each, a say card 2 s plus 0.1 s for
// each word over four, at most 2.5 s, and shorter pauses around a touch the viewer sees. Drags and lines
// between the default (700 and 900 ms) and calm (1100 ms).
export const STEADY = { before: 200, after: 150, dragMs: 850, pathMs: 1000, card: 3, say: { min: 2, perWord: 0.1, freeWords: 4, max: 2.5 } };
/** The pauses of a scene's pace ({ before, after, dragMs, pathMs } in ms), or null for the quick default. */
export const paceOf = (pace) => (pace === 'calm' ? CALM : pace === 'steady' ? STEADY : null);
/** How long a say card stays up at least, in ms, when its step sets no `hold`. */
export function sayHold(text, pace) {
  if (pace !== 'steady') return Math.round(readSeconds(text) * 1000);
  const h = STEADY.say;
  return Math.round(Math.min(h.max, h.min + Math.max(0, countWords(text) - h.freeWords) * h.perWord) * 1000);
}
/** How long the cards before and after this scene's game are on, in seconds. */
export function cardSeconds(scene) {
  if (scene?.pace === 'steady') return { intro: STEADY.card, outro: STEADY.card };
  if (scene?.pace !== 'calm') return { intro: LENGTH.intro, outro: LENGTH.outro };
  return {
    intro: Math.max(LENGTH.intro, readSeconds(scene.intro?.title, scene.intro?.lead)),
    outro: Math.max(LENGTH.outro, readSeconds(scene.outro?.title, scene.outro?.lead)),
  };
}

const STEP_KEYS = { open: 'string', tap: 'string', drag: 'string', path: 'string', wait: 'number', card: 'boolean', scroll: 'string', say: 'string', unsay: 'boolean', lang: 'string' };
/** The languages a `lang` step can pick: the buttons of Settings › Taal (web/index.html). */
export const REEL_LANGS = Object.freeze(['nl', 'en', 'de', 'fr', 'es']);

/**
 * Problems with a scene (empty when fine). A scene: { id (the queue post id, also its folder under
 * social/img/), games (home tile ids that must be on the site: only what is live), intro: { tag,
 * group, title, lead? }, outro: { title, lead? }, steps: [...] }. A step is one of
 *   { open: '<game id>', fast? }           from the home screen: scroll to its tile and tap it (fast:
 *                                          no smooth scroll, for under a say card)
 *   { tap: '<selector>', at?, quick? }     tap the first visible match (at: [x, y], fractions of its
 *                                          box; default its centre; quick: no calm or steady pauses, for the
 *                                          first half of one move, like picking up a chess piece)
 *   { drag: '<selector>', to: '<selector>', dy?, ms? }   a finger drag; dy: px below the target's
 *                                          centre to let go (a game that lifts a dragged piece)
 *   { path: '<selector>', points: [[x, y], ...], ms? }   a finger line through points given as
 *                                          fractions of the element's box (drawing)
 *   { scroll: '<selector>' }               scroll it into view, smoothly
 *   { card: true }                         close the how-to card if one is up (tap its button)
 *   { say: '<text>', kicker?, hold? }      a card over the whole screen, in the reel cards' deep
 *                                          blue: the text big, the kicker small above it ("Op
 *                                          verzoek van een ouder"); it stays while the next steps
 *                                          run under it (open the next game unseen), until
 *   { unsay: true }                        it fades away, but never before it was up `hold` ms
 *                                          (default: the reading rule, readSeconds of its text;
 *                                          with pace 'steady' 2-2.5 s, sayHold)
 *   { lang: 'nl'|'en'|'de'|'fr'|'es' }   the app's language, as Settings › Taal sets it (a click on that
 *                                          button, which need not be on screen): only under a say card, so
 *                                          the screen that shows changes language unseen (an open game
 *                                          stays open: its onLangChange draws it again)
 *   { wait: <ms> }
 * and every step may also have `wait` (ms after it). Optional: `maxSeconds` (at most 60) for a
 * scene of several games, `pace: 'calm'` (CALM: cards by the reading rule, pauses around each tap)
 * or `pace: 'steady'` (STEADY: 3 s cards, say cards of 2-2.5 s, shorter pauses),
 * `intro.dark` for a title card on ink, like the card after, and `intro.mark` for the Bazibo mark on
 * it instead of the first game's tile.
 */
export function sceneProblems(scene) {
  const errs = [];
  if (!scene || typeof scene !== 'object') return ['a scene is an object'];
  if (!/^reel-[a-z0-9-]+$/.test(scene.id || '')) errs.push('id is reel-<name> (a-z, 0-9, -): the queue post id and its folder');
  // a tile id is a game id, or <game>-<book> for a book of Verhalen on the Boekenplank (#347)
  if (!Array.isArray(scene.games) || !scene.games.length || scene.games.some((g) => !/^[a-z0-9]+(-[a-z0-9]+)?$/.test(g))) errs.push('games lists the home tile ids the reel shows');
  const i = scene.intro || {};
  if (!i.title || !i.tag) errs.push('intro needs a title and a tag');
  if (i.group && !GROUP_IDS.includes(i.group)) errs.push(`intro.group is one of ${GROUP_IDS.join(', ')}`);
  for (const k of ['dark', 'mark']) if (i[k] !== undefined && typeof i[k] !== 'boolean') errs.push(`intro.${k} is true or false`);
  if (!scene.outro?.title) errs.push('outro needs a title');
  if (scene.pace !== undefined && !['calm', 'steady'].includes(scene.pace)) errs.push("pace is 'calm', 'steady' or left out");
  if (scene.maxSeconds !== undefined && !(Number.isFinite(scene.maxSeconds) && scene.maxSeconds >= LENGTH.min && scene.maxSeconds <= LENGTH.longest)) errs.push(`maxSeconds is ${LENGTH.min}-${LENGTH.longest}`);
  if (!Array.isArray(scene.steps) || !scene.steps.length) return [...errs, 'steps is a non-empty list'];
  scene.steps.forEach((s, n) => {
    const at = `step ${n + 1}`;
    const kinds = Object.keys(STEP_KEYS).filter((k) => k in s && k !== 'wait');
    if (kinds.length > 1) errs.push(`${at}: one of ${Object.keys(STEP_KEYS).join(', ')} per step, not ${kinds.join(' and ')}`);
    if (!kinds.length && typeof s.wait !== 'number') errs.push(`${at}: nothing to do`);
    for (const k of Object.keys(s)) {
      if (!(k in STEP_KEYS) && !['to', 'dy', 'ms', 'points', 'at', 'kicker', 'fast', 'hold', 'quick'].includes(k)) errs.push(`${at}: unknown key ${k}`);
      else if (STEP_KEYS[k] && typeof s[k] !== STEP_KEYS[k]) errs.push(`${at}: ${k} is a ${STEP_KEYS[k]}`);
    }
    if (s.open && !scene.games?.includes(s.open)) errs.push(`${at}: open ${s.open} is not in games`);
    if ('drag' in s && typeof s.to !== 'string') errs.push(`${at}: a drag needs to: '<selector>'`);
    if ('path' in s && !(Array.isArray(s.points) && s.points.length >= 2 && s.points.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => v >= 0 && v <= 1)))) {
      errs.push(`${at}: a path needs points: [[x, y], ...] (two or more, fractions 0-1 of the element)`);
    }
    if ('at' in s && !('tap' in s && Array.isArray(s.at) && s.at.length === 2 && s.at.every((v) => v >= 0 && v <= 1))) errs.push(`${at}: at is [x, y] (fractions 0-1) on a tap`);
    if (typeof s.wait === 'number' && !(s.wait >= 0 && s.wait <= 10000)) errs.push(`${at}: wait is 0-10000 ms`);
    if ('kicker' in s && !('say' in s && typeof s.kicker === 'string')) errs.push(`${at}: kicker is a text on a say step`);
    if ('fast' in s && !('open' in s && s.fast === true)) errs.push(`${at}: fast is true on an open step`);
    if ('quick' in s && !('tap' in s && s.quick === true)) errs.push(`${at}: quick is true on a tap step`);
    if ('hold' in s && !('say' in s && Number.isFinite(s.hold) && s.hold >= 0 && s.hold <= 10000)) errs.push(`${at}: hold is 0-10000 ms on a say step`);
    if ('say' in s && !s.say.trim()) errs.push(`${at}: say needs a text`);
    if ('lang' in s && !REEL_LANGS.includes(s.lang)) errs.push(`${at}: lang is one of ${REEL_LANGS.join(', ')}`);
  });
  // a say card must be taken away again, or the reel ends on it
  let up = false;
  scene.steps.forEach((s, n) => {
    // a second say over the first would cut the first one's reading time short
    if ('say' in s && up) errs.push(`step ${n + 1}: a say card is already up: unsay it first`);
    // the switch itself is not filmed: the viewer never sees a button pressed that no finger touched
    if ('lang' in s && !up) errs.push(`step ${n + 1}: a lang step only runs under a say card`);
    if ('say' in s) up = true;
    if (s.unsay) up = false;
  });
  if (up) errs.push('a say card is still up at the end: add { unsay: true }');
  return errs;
}

/**
 * The ffconcat list for the frames of a screencast: [{ file, t (s) }] (in any order) shown from
 * `start` to `end` (s, same clock), each frame until the next one. A frame from before `start` is
 * the first picture (the screen does not change until something moves). Cards go before and after:
 * { file, seconds }. Returns { text, seconds } (the total length).
 */
export function concatList(frames, { start, end, intro, outro }) {
  const sorted = [...frames].sort((a, b) => a.t - b.t);
  const before = sorted.filter((f) => f.t <= start).at(-1);
  const inside = sorted.filter((f) => f.t > start && f.t < end);
  const shown = before ? [{ ...before, t: start }, ...inside] : inside;
  if (!shown.length) throw new Error('no frames between start and end');
  const lines = ['ffconcat version 1.0'];
  const add = (file, d) => { lines.push(`file '${String(file).replace(/'/g, "'\\''")}'`, `duration ${d.toFixed(4)}`); };
  let total = 0;
  if (intro) { add(intro.file, intro.seconds); total += intro.seconds; }
  // the first shown frame starts at `start` even when the screencast's first frame came later
  shown[0] = { ...shown[0], t: start };
  shown.forEach((f, k) => { const d = (k + 1 < shown.length ? shown[k + 1].t : end) - f.t; if (d > 0) { add(f.file, d); total += d; } });
  if (outro) { add(outro.file, outro.seconds); total += outro.seconds; }
  // the concat demuxer needs the last file once more for the last duration to count
  lines.push(lines.at(-2));
  return { text: lines.join('\n') + '\n', seconds: total };
}

/** A 16-bit PCM WAV of interleaved samples (Int16Array). */
export function wav(samples, rate, channels = 2) {
  const data = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(channels, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * channels * 2, 28); h.writeUInt16LE(channels * 2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

/**
 * The ffmpeg arguments for the final encode: the concat list as video, each audio track (a WAV
 * that starts `delay` seconds into the reel), mixed, faded out with the game part and cut to the
 * length; without audio a silent track (a reel with sound off still has one). H.264 High, yuv420p,
 * 30 fps, closed GOPs of 2 s, AAC 128 kbps 48 kHz stereo, moov first, no edit list: Instagram's
 * reel specs (checked 10 Dec 2026).
 */
export function encodeArgs({ list, audio = [], seconds, gameEnd, out }) {
  const args = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list];
  for (const a of audio) args.push('-i', a.file);
  const fadeAt = Math.max(0, gameEnd - 0.6).toFixed(3);
  let filter;
  if (audio.length) {
    // skip: seconds of a track from before the filming started (cut, so the sound stays in step)
    const parts = audio.map((a, k) => `[${k + 1}:a]${a.skip > 0 ? `atrim=start=${a.skip.toFixed(3)},asetpts=PTS-STARTPTS,` : ''}aresample=48000,aformat=channel_layouts=stereo,adelay=${Math.round(a.delay * 1000)}:all=1[a${k}]`);
    const mix = audio.length > 1 ? `${audio.map((_, k) => `[a${k}]`).join('')}amix=inputs=${audio.length}:normalize=0:duration=longest` : '[a0]anull';
    filter = `${parts.join(';')};${mix},afade=t=out:st=${fadeAt}:d=0.6,apad,atrim=0:${seconds.toFixed(3)}[aout]`;
  } else {
    args.push('-f', 'lavfi', '-t', seconds.toFixed(3), '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');
  }
  args.push(
    // the screencast's JPEGs are full range BT.601: to TV range BT.709, as players expect
    '-filter_complex', `[0:v]fps=${OUT.fps},scale=${OUT.width}:${OUT.height}:flags=lanczos:out_range=tv:out_color_matrix=bt709,setsar=1,format=yuv420p[vout]${filter ? `;${filter}` : ''}`,
    '-map', '[vout]', '-map', audio.length ? '[aout]' : `${1}:a`,
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '22', '-maxrate', '6M', '-bufsize', '12M',
    '-g', String(OUT.fps * 2), '-keyint_min', String(OUT.fps * 2), '-sc_threshold', '0', '-x264-params', 'open-gop=0',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-r', String(OUT.fps), '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2',
    '-t', seconds.toFixed(3), '-movflags', '+faststart', '-use_editlist', '0', out,
  );
  return args;
}

const groupColor = (g) => C[g] || C.brand;

/** The title card before the game (also the reel's cover): header, the game's tile, title, lead, footer. 1080x1920. */
export function introCard({ tag, group, title, lead, dark = false, mark = false }, { tile } = {}) {
  const color = groupColor(group);
  // mark: the Bazibo mark instead of a game's tile (a reel about the app, not one game)
  if (mark) tile = ASSETS.mark;
  return card(`<div class="post${dark ? ' dark' : ''} reel">${hdr(dark, tag, color)}<div class="main reel-mid">
    <div class="reel-art">
      <svg class="scrap" style="left:-60px;top:-40px;width:520px;height:480px;transform:rotate(-4deg)" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="2,7 96,0 100,84 61,100 0,93" fill="${color}"/></svg>
      ${tile ? `<img class="reel-tile" src="${esc(tile)}">` : ''}
    </div>
    <h1 class="reel-h1">${esc(title)}</h1>
    ${lead ? `<p class="lead reel-lead">${esc(lead)}</p>` : ''}
  </div>${ftr()}</div>`);
}

/** The card after the game, on ink: the call to play, the mark, the footer. 1080x1920. */
export function outroCard({ title, lead }) {
  return card(`<div class="post dark reel">${hdr(true)}<div class="main reel-mid">
    <img class="reel-mark" src="${ASSETS.mark}">
    <h1 class="reel-h1">${esc(title)}</h1>
    ${lead ? `<p class="lead reel-lead">${esc(lead)}</p>` : ''}
  </div>${ftr()}</div>`);
}

// the kit's CSS, 1920 high; what matters sits in the middle, where the feed (1:1) and the grid (3:4)
// crop a reel's cover, and clear of Instagram's buttons and caption at the bottom
const card = (body) => `<!doctype html><html lang="nl"><meta charset="utf-8"><style>${CSS}
.post.reel { height: ${OUT.height}px; padding: 110px 84px 150px; }
.reel-mid { justify-content: center; align-items: center; text-align: center; gap: 0; }
.reel-art { position: relative; width: 400px; height: 400px; margin-bottom: 70px; }
.reel-tile { position: relative; z-index: 2; width: 400px; height: 400px; border-radius: 72px; background: #fff; box-shadow: 0 24px 50px rgba(29,26,71,.22); object-fit: contain; }
.reel-mark { width: 260px; height: 260px; margin-bottom: 70px; }
.reel-h1 { font: 600 92px/1.05 "Fredoka"; letter-spacing: -0.5px; text-wrap: balance; max-width: 900px; }
.reel-lead { margin-top: 40px; font-size: 40px; max-width: 860px; text-wrap: balance; }
</style>${body}</html>`;

// Put into the page before any of its scripts: every AudioContext the app makes also feeds a tap
// (a ScriptProcessor on a bus in front of the speakers), which keeps the samples and when they were
// played (performance.timeOrigin based ms, the screencast's clock). The app's own sound, nothing else.
export const AUDIO_TAP = `(() => {
  const Orig = window.AudioContext || window.webkitAudioContext;
  if (!Orig || window.__reelAudio) return;
  const caps = (window.__reelAudio = []);
  const connect = AudioNode.prototype.connect;
  class Tapped extends Orig {
    constructor(...a) {
      super(...a);
      const bus = this.createGain();
      const sp = this.createScriptProcessor(4096, 2, 2);
      const mute = this.createGain();
      mute.gain.value = 0;
      connect.call(bus, this.destination); connect.call(bus, sp); connect.call(sp, mute); connect.call(mute, this.destination);
      const cap = { rate: this.sampleRate, first: null, out: null, chunks: [] };
      caps.push(cap);
      sp.onaudioprocess = (e) => {
        // when this block plays, on the page's clock: now, plus how far ahead of the context's clock it
        // is (getOutputTimestamp can still say 0 before the first block reached the output, so it is
        // kept only to compare)
        if (cap.first === null) {
          cap.first = performance.timeOrigin + performance.now() + (e.playbackTime - this.currentTime) * 1000;
          const ts = this.getOutputTimestamp();
          if (ts.performanceTime > 0) cap.out = performance.timeOrigin + ts.performanceTime + (e.playbackTime - ts.contextTime) * 1000;
        }
        const b = e.inputBuffer;
        cap.chunks.push([b.getChannelData(0).slice(), b.getChannelData(b.numberOfChannels > 1 ? 1 : 0).slice()]);
      };
      Object.defineProperty(this, '__reelBus', { value: bus });
    }
  }
  AudioNode.prototype.connect = function (dest, ...rest) {
    const ctx = this.context;
    if (dest && ctx && dest === ctx.destination && ctx.__reelBus && this !== ctx.__reelBus) return connect.call(this, ctx.__reelBus, ...rest);
    return connect.call(this, dest, ...rest);
  };
  window.AudioContext = Tapped;
  if (window.webkitAudioContext) window.webkitAudioContext = Tapped;
  // the samples as base64 16-bit stereo, per context: [{ rate, first, b64, peak }]
  window.__reelAudioTake = () => caps.map((c) => {
    const n = c.chunks.reduce((s, [l]) => s + l.length, 0);
    const pcm = new Int16Array(n * 2);
    let i = 0, peak = 0;
    for (const [l, r] of c.chunks) for (let k = 0; k < l.length; k++) {
      peak = Math.max(peak, Math.abs(l[k]), Math.abs(r[k]));
      pcm[i++] = Math.max(-1, Math.min(1, l[k])) * 32767; pcm[i++] = Math.max(-1, Math.min(1, r[k])) * 32767;
    }
    const bytes = new Uint8Array(pcm.buffer);
    let s = '';
    for (let k = 0; k < bytes.length; k += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(k, k + 0x8000));
    return { rate: c.rate, first: c.first, out: c.out, peak, b64: btoa(s) };
  });
})();`;

// A soft dot where the "finger" touches, so a viewer sees what is tapped and dragged. Drawn over
// the page, never in its way (pointer-events: none). Only in the recording.
export const FINGER_DOT = `(() => {
  const dot = document.createElement('div');
  dot.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid rgba(29,26,71,.35);box-shadow:0 4px 14px rgba(29,26,71,.25);pointer-events:none;z-index:2147483647;opacity:0;transition:opacity .18s,transform .18s;transform:scale(.6)';
  const put = () => { if (!dot.isConnected) document.documentElement.appendChild(dot); };
  let down = false;
  const at = (e) => { dot.style.left = e.clientX + 'px'; dot.style.top = e.clientY + 'px'; };
  addEventListener('pointerdown', (e) => { if (document.documentElement.hasAttribute('data-reel-say')) return; put(); down = true; at(e); dot.style.opacity = '1'; dot.style.transform = 'scale(1)'; }, true);
  addEventListener('pointermove', (e) => { if (down) at(e); }, true);
  // the dot never shows over a say card (the next game opens unseen under it)
  addEventListener('reel-say', () => up());
  const up = () => { down = false; dot.style.opacity = '0'; dot.style.transform = 'scale(.6)'; };
  addEventListener('pointerup', up, true);
  addEventListener('pointercancel', up, true);
})();`;

/**
 * The say card (a `say` step): over the whole screen, in the deep blue of the reel's cards, the kicker
 * small in a light accent and the text big in Fredoka (`fontB64`: the kit's font as base64, loaded with
 * the FontFace API from bytes, as the app does not serve it). Styled through the CSSOM only: the app's
 * CSP allows no inline <style>. Put into the page before its scripts; the recorder calls
 * window.__reelSay(text, kicker) and window.__reelUnsay(). Only in the recording, never in the way of a
 * tap (pointer-events: none), and the finger dot hides while it is up.
 */
export const sayScript = (fontB64 = '') => `(() => {
  const B64 = ${JSON.stringify(fontB64)};
  let box = null;
  let fontOk = false;
  const loadFont = () => {
    if (!B64 || fontOk) return;
    try {
      const bin = atob(B64); const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const f = new FontFace('ReelFredoka', bytes.buffer, { weight: '300 700' });
      document.fonts.add(f); f.load().catch(() => {}); fontOk = true;
    } catch (e) { /* the app's own font then */ }
  };
  const put = (el, css) => { for (const [k, v] of Object.entries(css)) el.style.setProperty(k, v); };
  const make = () => {
    loadFont();
    box = document.createElement('div'); box.id = 'reel-say'; box.setAttribute('aria-hidden', 'true');
    put(box, { position: 'fixed', inset: '0', 'z-index': '2147483646', display: 'flex', 'flex-direction': 'column', 'align-items': 'center', 'justify-content': 'center', gap: '14px', padding: '0 30px', background: '${C.inkDeep}', color: '#fff', 'text-align': 'center', 'pointer-events': 'none', opacity: '0', transition: 'opacity .28s ease', 'box-sizing': 'border-box' });
    const k = document.createElement('div'); k.className = 'k';
    put(k, { font: '700 17px/1.25 "Bazibo Sans", sans-serif', color: '${C.booksN}', 'letter-spacing': '.2px', 'text-wrap': 'balance', 'max-width': '300px' });
    const t = document.createElement('div'); t.className = 't';
    put(t, { font: '600 38px/1.08 "ReelFredoka", "Bazibo Sans", sans-serif', 'text-wrap': 'balance', 'max-width': '300px' });
    const bar = document.createElement('div');
    put(bar, { width: '64px', height: '6px', 'border-radius': '3px', background: '${C.learningN}', 'margin-top': '8px' });
    box.append(k, t, bar);
    document.documentElement.appendChild(box);
  };
  window.__reelSay = (text, kicker) => {
    if (!box) make();
    const k = box.querySelector('.k');
    k.textContent = kicker || '';
    k.style.display = kicker ? '' : 'none';
    box.querySelector('.t').textContent = text;
    document.documentElement.setAttribute('data-reel-say', '1');
    dispatchEvent(new Event('reel-say'));
    requestAnimationFrame(() => { box.style.opacity = '1'; });
  };
  window.__reelUnsay = () => {
    if (box) box.style.opacity = '0';
    document.documentElement.removeAttribute('data-reel-say');
  };
})();`;
