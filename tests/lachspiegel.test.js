// Lachspiegel (Funny Mirror, #371): the effects (pure), the privacy of the camera, the website-only guard and
// the release flag. The camera itself, the gate and every way the camera stops are played by the smoke part
// `lachspiegel` with Chromium's fake camera.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { meta } from '../web/games/lachspiegel/meta.js';
import { EFFECTS, RADIUS, STILL_T, warp, fragmentShader, VERTEX_SHADER, cover, rowSource, twinHalves, strength, nextEffect } from '../web/games/lachspiegel/effects.js';
import { effectSvg, tileSvg, GATE_ART } from '../web/games/lachspiegel/art.js';
import { GAMES, shownHere } from '../web/js/games.js';
import { RELEASE, released, resolveFlags } from '../web/js/release.js';
import { backAction } from '../web/js/back.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/lachspiegel/strings.js';

const DIR = new URL('../web/games/lachspiegel/', import.meta.url);
const code = (f) => readFileSync(new URL(f, DIR), 'utf8');
const noComments = (src) => src.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s\/\/ .*$/gm, '');

// ---------- the effects ----------

test('seven effects, three free (Pudding, Ballonhoofd, Golven), the rest in the full version', () => {
  assert.deepEqual(EFFECTS, ['wiebel', 'bol', 'golf', 'knijp', 'rek', 'tweeling', 'draaikolk']);
  assert.deepEqual([...meta.freeEffects], ['wiebel', 'bol', 'golf']);
  for (const id of EFFECTS) {
    assert.equal(meta.isLocked(id, true), false, `${id} owned`);
    assert.equal(meta.isLocked(id, false), !meta.freeEffects.includes(id), id);
  }
  assert.equal(meta.group, 'creative');
  assert.equal(meta.webOnly, true);
});

test('every effect stays inside the camera picture', () => {
  for (const id of EFFECTS) {
    for (const t of [0, 0.4, 1.7, 9.3]) {
      for (let i = 0; i <= 20; i++) {
        for (let j = 0; j <= 20; j++) {
          const [su, sv] = warp(id, i / 20, j / 20, t);
          assert.ok(su >= 0 && su <= 1 && sv >= 0 && sv <= 1, `${id} at ${i / 20},${j / 20}: ${su},${sv}`);
          assert.ok(Number.isFinite(su) && Number.isFinite(sv));
        }
      }
    }
  }
  assert.deepEqual(warp('nothing', 0.3, 0.6), [0.3, 0.6], 'an unknown effect shows the picture as it is');
});

test('only funny: every effect bends the picture clearly and unevenly, never a plain scale (thinner, fatter)', () => {
  for (const id of EFFECTS) {
    const most = strength(id, STILL_T);
    assert.ok(most >= 0.03, `${id} moves the picture at most ${most}: too little to be funny`);
    // uneven: a plain scale or shift moves every row the same way; these differ between rows or between columns
    const rows = [0.1, 0.3, 0.5, 0.7, 0.9].map((v) => warp(id, 0.3, v, STILL_T)[0] - 0.3);
    const cols = [0.1, 0.3, 0.5, 0.7, 0.9].map((u) => warp(id, u, 0.3, STILL_T)[1] - 0.3);
    const spread = (a) => Math.max(...a) - Math.min(...a);
    const down = [0.1, 0.2, 0.35, 0.65, 0.8, 0.9].map((v) => (warp(id, 0.3, v, STILL_T)[1] - 0.5) / (v - 0.5));
    const ratio = [0.2, 0.4, 0.6, 0.8].map((u) => (warp(id, u, 0.37, STILL_T)[0] - 0.5) / (u - 0.5));
    assert.ok(spread(rows) > 0.01 || spread(cols) > 0.01 || spread(ratio) > 0.05 || spread(down) > 0.05, `${id} bends the picture as a plain scale would`);
  }
  // the bulge and the dent are round the middle and leave the corners alone
  for (const id of ['bol', 'knijp', 'draaikolk']) {
    assert.deepEqual(warp(id, 0.02, 0.03, 1), [0.02, 0.03], `${id} leaves a corner`);
    const [a, b] = warp(id, 0.5 + RADIUS * 0.4, 0.5, STILL_T);
    assert.ok(Math.hypot(a - (0.5 + RADIUS * 0.4), b - 0.5) > 0.01, `${id} bends inside its circle`);
  }
  // the bulge shows the middle bigger (samples nearer the middle), the dent smaller
  assert.ok(warp('bol', 0.6, 0.5, STILL_T)[0] < 0.6);
  assert.ok(warp('knijp', 0.6, 0.5, STILL_T)[0] > 0.6);
  // the twin: the right half is the left half mirrored
  for (const u of [0.55, 0.7, 0.95]) assert.ok(Math.abs(warp('tweeling', u, 0.4)[0] - (1 - u)) < 1e-12);
});

test('reduced motion: at STILL_T the time stands still (the same picture every frame)', () => {
  for (const id of EFFECTS) assert.deepEqual(warp(id, 0.31, 0.62, STILL_T), warp(id, 0.31, 0.62, STILL_T));
  assert.ok(Number.isFinite(STILL_T));
  const src = code('lachspiegel.js');
  assert.match(src, /reduced\(\) \? STILL_T :/, 'the time is STILL_T with prefers-reduced-motion');
});

test('the WebGL shader has every effect, in EFFECTS order, and reads nothing back', () => {
  const fs = fragmentShader();
  EFFECTS.forEach((id, i) => assert.match(fs, new RegExp(`u_effect == ${i}\\)`), id));
  assert.doesNotMatch(fs, new RegExp(`u_effect == ${EFFECTS.length}\\)`));
  assert.match(fs, /texture2D\(u_cam, c\)/);
  assert.match(fs, /u_flip > 0\.5\) c\.x = 1\.0 - c\.x/, 'a mirror: left and right swapped');
  assert.match(fs, /precision mediump float/, 'WebGL 1');
  assert.match(VERTEX_SHADER, /a_pos/);
  // the JS and the GLSL agree on the radius
  assert.match(fs, new RegExp(`const float R = ${RADIUS.toFixed(2)};`));
});

test('cover: the camera picture fills the mirror without stretching (its sides or its top and bottom fall off)', () => {
  assert.deepEqual(cover(640, 480, 640, 480), [1, 1, 0, 0]);
  const [sx, sy, ox, oy] = cover(640, 480, 390, 600); // a wide picture in a tall mirror
  assert.equal(sy, 1);
  assert.equal(oy, 0);
  assert.ok(Math.abs((sx * 640) / (sy * 480) - 390 / 600) < 1e-9, 'the part shown has the mirror\'s shape');
  assert.ok(Math.abs(ox - (1 - sx) / 2) < 1e-12, 'centred');
  const tall = cover(480, 640, 800, 400);
  assert.equal(tall[0], 1);
  assert.ok(Math.abs((tall[0] * 480) / (tall[1] * 640) - 2) < 1e-9);
  assert.deepEqual(cover(0, 0, 300, 300), [1, 1, 0, 0], 'no picture yet');
  assert.deepEqual(cover(640, 480, 0, 10), [1, 1, 0, 0]);
});

test('the 2D way: each row a slice inside the picture, never thinner than a twentieth; the twin as two halves', () => {
  for (const id of EFFECTS) {
    for (let i = 0; i < 72; i++) {
      const r = rowSource(id, (i + 0.5) / 72, 1.2);
      assert.ok(r.v >= 0 && r.v <= 1, `${id} row ${i}: v ${r.v}`);
      assert.ok(r.u0 >= 0 && r.u1 <= 1 && r.u1 > r.u0, `${id} row ${i}: ${r.u0}..${r.u1}`);
      assert.ok(r.u1 - r.u0 >= 0.04, `${id} row ${i}: a slice of ${r.u1 - r.u0}`);
    }
  }
  // the waves slide rows left and right
  const xs = [0.2, 0.4, 0.6].map((v) => rowSource('golf', v, 0).u0);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 0.02);
  assert.deepEqual(twinHalves().map((h) => h.mirrored), [false, true]);
});

test('a tap on the mirror goes to the next effect the child may use, round and round', () => {
  const free = meta.freeEffects;
  assert.equal(nextEffect('wiebel', free), 'bol');
  assert.equal(nextEffect('golf', free), 'wiebel');
  assert.equal(nextEffect('golf', EFFECTS), 'knijp');
  assert.equal(nextEffect('draaikolk', EFFECTS), 'wiebel');
  assert.equal(nextEffect('knijp', free), 'wiebel', 'from a locked one to the first open one');
  assert.equal(nextEffect('wiebel', []), 'wiebel');
});

// ---------- privacy ----------

test('privacy: nothing in Lachspiegel stores, sends, logs, records or reads a pixel back', () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.js'));
  assert.deepEqual(files.sort(), ['art.js', 'effects.js', 'lachspiegel.js', 'meta.js', 'strings.js']);
  const banned = [
    [/storage\.js/, 'storage.js'],
    [/transfer(-ui)?\.js/, 'the transfer code'],
    [/\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|\bcaches\b|document\.cookie/, 'browser storage'],
    [/Preferences/, 'Capacitor Preferences'],
    [/\bfetch\b|['"`]fetch['"`]|XMLHttpRequest|WebSocket|sendBeacon|EventSource|RTCPeerConnection/, 'the network'],
    [/\bconsole\./, 'a log'],
    [/\bstore\./, 'the save'],
    [/\bimport\s*\(/, 'code loaded at run time'],
    [/toDataURL|toBlob|getImageData|readPixels|captureStream|MediaRecorder|ImageCapture|takePhoto|grabFrame|createImageBitmap|transferToImageBitmap|createObjectURL|FileReader|showSaveFilePicker|navigator\.share|clipboard|download\s*=|\.download\b|window\.print|\bprint\(/, 'a photo, a recording or a file'],
    [/getDisplayMedia|getUserMedia\(\s*\{[^}]*audio:\s*true|audio:\s*true/, 'the microphone or the screen'],
    [/new\s+(Shared)?Worker\b|serviceWorker/, 'a worker'],
    [/new\s+Image\b|Image\(\)|\.src\s*=/, 'an image request'],
    [/FaceDetector|mediapipe|tensorflow|faceLandmark/i, 'face detection'],
  ];
  for (const f of files) {
    const src = noComments(code(f));
    for (const [re, what] of banned) assert.doesNotMatch(src, re, `${f} touches ${what}`);
    for (const m of src.matchAll(/from\s+'([^']+)'/g)) {
      assert.ok(['./meta.js', './effects.js', './art.js', '../../js/fold.js', '../../js/menu.js', '../../js/i18n.js'].includes(m[1]), `${f} imports ${m[1]}`);
    }
  }
  const main = noComments(code('lachspiegel.js'));
  // the camera only, the front one, small, never the microphone
  assert.match(main, /CAMERA = Object\.freeze\(\{ video: \{ facingMode: 'user', width: \{ ideal: 640 \}, height: \{ ideal: 480 \}, frameRate: \{ ideal: 30, max: 30 \} \}, audio: false \}\)/);
  assert.equal((main.match(/getUserMedia\(/g) || []).length, 1, 'one request');
  assert.match(main, /getUserMedia\(CAMERA\)/);
  // WebGL never keeps a frame to read back
  assert.match(main, /preserveDrawingBuffer: false/);
  // every way out stops the camera: the tracks ended, the video emptied, the mirror cleared
  assert.match(main, /for \(const track of stream\.getTracks\(\)\) track\.stop\(\)/);
  assert.match(main, /v\.srcObject = null/);
  assert.match(main, /clearMirror\(\)/);
  assert.match(main, /addEventListener\('visibilitychange'[\s\S]{0,200}stopCamera\(\)/);
  assert.match(main, /addEventListener\('pagehide'[\s\S]{0,80}stopCamera\(\)/);
  assert.match(main, /shell\.onShow\(\(name\) => \{\s*if \(name !== 'lachspiegel' && \(stream \|\| mode !== 'off'\)\) \{\s*stopCamera\(\)/);
  for (const button of ['#lsp-back', '#lsp-done']) assert.match(main, new RegExp(`\\$\\('${button}'\\)\\.addEventListener\\('click', \\(\\) => \\{\\s*tap\\(\\);\\s*leave\\(\\);`), `${button} leaves (and leave stops the camera)`);
  assert.match(main, /function leave\(\) \{\s*shell\.hideOverlay\(\);\s*stopCamera\(\);/);
  // the camera only after the gate: startCamera is reached only from enterMirror (after gatePassed or a gate
  // already passed in this visit) and from Camera aan, which checks it
  assert.match(main, /function choose\(id\) \{[\s\S]*?if \(gateOk\) \{\s*enterMirror\(\);[\s\S]*?shell\.askParent\(gatePassed\)/);
  assert.match(main, /function gatePassed\(\) \{\s*gateOk = true;/);
  assert.match(main, /'#lsp-cam-on'\)\.addEventListener\('click', \(\) => \{\s*tap\(\);\s*if \(gateOk\) startCamera\(\);/);
  assert.equal((main.match(/startCamera\(\)[,;]/g) || []).length, 2, 'two calls: after the gate, and Camera aan with the gate passed');
  // a new visit asks again
  assert.match(main, /if \(name !== 'lachspiegel' && name !== 'lachspiegel-menu'\) gateOk = false;/);
  // no photo button, no sharing, no gallery in the page
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  const screens = html.slice(html.indexOf('<section id="screen-lachspiegel-menu"'), html.indexOf('<!-- one overlay card'));
  assert.ok(screens.length > 200);
  assert.doesNotMatch(screens, /foto|photo|snap|share|delen|download|bewaar|gallery|galerij|<audio|<input/i);
  assert.match(screens, /<video id="lsp-video" class="lsp-video" playsinline muted aria-hidden="true"><\/video>/, 'muted, no controls, never shown as is');
});

test('the effects have funny names in every language, never about being thinner, fatter, prettier or smoother', () => {
  const beauty = /\b(slank|dun|dunner|dik|dikker|mooi|mooier|glad|gladder|beauty|pretty|prettier|slim|slimmer|thin|thinner|fat|fatter|smooth|perfect|schön|schöner|schlank|dünn|dünner|dick|dicker|glatt|hübsch)\b/i;
  for (const lang of ['nl', 'en', 'de']) {
    for (const id of EFFECTS) {
      for (const k of [`lsp.fx.${id}`, `lsp.sub.${id}`]) {
        const s = allStrings()[lang][k];
        assert.ok(typeof s === 'string' && s.length, `${lang} ${k}`);
        assert.doesNotMatch(s, beauty, `${lang} ${k}: ${s}`);
      }
    }
    assert.match(allStrings()[lang]['lsp.privacy'], lang === 'nl' ? /De camera blijft op dit toestel\. Er wordt niets bewaard of verstuurd/ : lang === 'en' ? /The camera stays on this device\. Nothing is kept or sent/ : /Das Kamerabild bleibt auf diesem Gerät\. Nichts wird gespeichert oder verschickt/);
    // German: always "du"
    if (lang === 'de') for (const [k, s] of Object.entries(allStrings().de)) if (k.startsWith('lsp.')) assert.doesNotMatch(s, /\bSie\b|\bIhr(e|en)?\b/, k);
  }
});

test('the pictures: one per effect, each its own frame colour; no ids, url(#), <use>, style or text', () => {
  const frames = new Set();
  for (const id of EFFECTS) {
    const svg = effectSvg(id);
    frames.add(svg.match(/stroke="(#[0-9a-f]{6})" stroke-width="3"/)[1]);
  }
  assert.equal(frames.size, EFFECTS.length, 'every effect its own colour');
  for (const svg of [...EFFECTS.map(effectSvg), tileSvg(), GATE_ART]) {
    assert.doesNotMatch(svg, /\sid=|url\(#|<use|style=|<text/);
    assert.match(svg, /aria-hidden="true"/);
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
});

// ---------- website only, the flag, the shell ----------

test('website only: the tile and the way in never show inside the apps, whatever the flag (shownHere)', () => {
  const g = GAMES.find((x) => x.id === 'lachspiegel');
  assert.ok(g, 'in GAMES');
  assert.equal(shownHere(g, false), true, 'the website');
  assert.equal(shownHere(g, true), false, 'the Android and iOS apps');
  for (const other of GAMES.filter((x) => x.id !== 'lachspiegel')) assert.equal(shownHere(other, true), true, `${other.id} shows in the apps`);
  assert.equal(shownHere({ webOnly: 'yes' }, true), true, 'only webOnly: true hides a game');
  assert.equal(shownHere(undefined, true), true);
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /const SHOWN = orderGames\(GAMES\.filter\(\(g\) => released\(g\.id, RELEASE_FLAGS\) && shownHere\(g, inApp\(window\)\)\), isOn\);/, 'every tile and every way in goes through SHOWN');
  assert.ok(LOADERS.lachspiegel);
});

test('Lachspiegel is live on the website on Mark\'s word (true, or false after a kill); the back button', () => {
  // live on Mark's "Super, mag allemaal live" (mail of 15 Dec 2026, 10:06); never back to 'test'; in the apps
  // meta.webOnly keeps it out whatever the flag says (above)
  assert.ok(RELEASE.lachspiegel === true || RELEASE.lachspiegel === false, 'true, or false after a kill');
  assert.equal(released('lachspiegel'), RELEASE.lachspiegel, 'what the flag says, for players too');
  assert.equal(released('lachspiegel', resolveFlags(RELEASE, true)), RELEASE.lachspiegel, 'the same in a test build');
  assert.equal(released('lachspiegel', resolveFlags(RELEASE, false)), RELEASE.lachspiegel);
  assert.equal(backAction({ screen: 'lachspiegel' }), 'lachspiegel-menu', 'the mirror: back to the effects (the camera stops)');
  assert.equal(backAction({ screen: 'lachspiegel-menu' }), 'home');
  assert.equal(backAction({ screen: 'lachspiegel', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'lachspiegel-menu', overlay: 'card' }), 'close', 'the parent\'s card, the gate, the offer');
});
