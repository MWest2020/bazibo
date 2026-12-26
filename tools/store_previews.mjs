#!/usr/bin/env node
// App Store app previews (the short videos on the product page; docs/release.md, "App previews"): real footage of the
// app, filmed with Chrome's screencast at the exact size Apple takes (iPhone 6.9"/6.7"/6.5": 886x1920, iPad 13":
// 1200x1600, both portrait), five short parts in one take each (the home screen, Glijhockey together, Flipperkast,
// the Rusttafel's pond, Tekenen with the mirror), played by real touches (CDP touch events) on a copy of
// origin/production served on 127.0.0.1, in the full version (an App Store stand-in that owns the purchase, so no
// padlock shows), without Kerstsfeer (no seasonal layer in store media). The game's own sound is taken from its
// Web Audio graph (tools/social/reel.mjs AUDIO_TAP), a calm bed of the app's own instruments (js/music.js, the pad
// and the bell, rendered offline) goes under it, a caption per part in the store language, the purchase line on
// the last part (App Review 2.3.2), no price, no link, no store name.
// Encoded to Apple's app preview specification (H.264 High, level 4.0, 30 fps, 11 Mbps CBR (flat UI would land under
// Apple's 10-12 Mbps target otherwise), AAC 256 kbps 48 kHz
// stereo, 15-30 s), plus a poster frame PNG and the part timings in <out>/<name>.json.
//
//   node tools/store_previews.mjs --device iphone|ipad --lang nl|en-GB|en-US [--web DIR | --ref REF] [--out DIR] [--peek]
//
// --peek: only a screenshot of each part's first frame (to check the layout and the captions' place).
// Run under the memory cap, one browser at a time: timeout -s KILL 900 systemd-run --user --scope -q -p MemoryMax=2000M
// -p MemorySwapMax=0 node tools/store_previews.mjs ...
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { launch } from './social/browser.mjs';
import { serve, play } from './social/record-reel.mjs';
import { AUDIO_TAP, concatList, wav } from './social/reel.mjs';

const ROOT = resolve(new URL('..', import.meta.url).pathname);

// Apple's accepted portrait sizes (App Store Connect Help, "App preview specifications", checked 26 Dec 2026), and a
// CSS viewport of the same shape at a whole or exact scale, so the screencast is the app's own pixels, not a zoom
export const DEVICES = Object.freeze({
  iphone: { css: { width: 443, height: 960 }, scale: 2, out: { width: 886, height: 1920 }, previewType: 'IPHONE_67' },
  ipad: { css: { width: 768, height: 1024 }, scale: 1.5625, out: { width: 1200, height: 1600 }, previewType: 'IPAD_PRO_3GEN_129' },
});
export const FPS = 30;
export const XFADE = 0.35; // s, between two parts
export const END_SECONDS = 2.8; // the last line (no ads, the purchase) over the end of the last part

// the captions: short, no price, no "free", nothing seasonal (Apple's app preview guidelines); the last line says
// that a purchase opens part of it (App Review 2.3.2). The English is the same for en-GB and en-US (no word that
// differs); proofread by a second model (agy) on 26 Dec 2026.
export const CAPTIONS = Object.freeze({
  nl: {
    home: 'Meer dan 50 spellen, vanaf 3 jaar',
    hockey: 'Glijhockey: samen op één scherm',
    pinball: 'Flipperkast voor kleine handen',
    pond: 'Rusttafel: tik zachtjes op de vijver',
    draw: 'Tekenen: één lijn wordt een bloem',
    end: ['Geen reclame. Nooit.', 'Een deel van de spellen en levels zit in de volledige versie (eenmalige aankoop).'],
  },
  en: {
    home: 'Over 50 games for ages 3+',
    hockey: 'Glide Hockey: two players, one screen',
    pinball: 'Pinball for little hands',
    pond: 'Calm Table: tap the pond gently',
    draw: 'Drawing: one line becomes a flower',
    end: ['No ads. Ever.', 'Some games and levels require the full version (one-time in-app purchase).'],
  },
});
const APP_LANG = { nl: 'nl', 'en-GB': 'en', 'en-US': 'en' };
const LOCALE = { nl: 'nl-NL', 'en-GB': 'en-GB', 'en-US': 'en-US' };

// the App Store app with the purchase owned (as tools/social/record-reel.mjs OWNED_APP, on iOS): no padlock shows
const OWNED_IOS = `
window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {} };
window.CdvPurchase = { LogLevel: {WARNING: 1}, Platform: {GOOGLE_PLAY: 'gp', APPLE_APPSTORE: 'as'},
  ProductType: {NON_CONSUMABLE: 'nc'}, ErrorCode: {PAYMENT_CANCELLED: 1},
  store: { verbosity: 0, register() {},
    // an App Store transaction of the product, as Apple confirms it (billing-native.js confirmedByApple)
    localReceipts: [{ platform: 'as', transactions: [{ transactionId: '2000000000000001', products: [{ id: 'unlock_all' }], state: 'finished' }] }],
    when() { const o = { approved: () => o, finished: () => o, receiptUpdated: () => o }; return o; },
    initialize: async () => [], owned: () => true, get: () => ({ pricing: { price: '1' }, getOffer: () => ({}) }),
    order: async () => null, restorePurchases: async () => null } };
`;

// a soft dot under every finger (Apple allows touch hotspots in a preview), one per touch, so two players show two
const FINGER_DOTS = `(() => {
  const dots = new Map();
  const dot = (id) => {
    let d = dots.get(id);
    if (!d) {
      d = document.createElement('div');
      d.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid rgba(29,26,71,.35);box-shadow:0 4px 14px rgba(29,26,71,.25);pointer-events:none;z-index:2147483647;opacity:0;transition:opacity .18s,transform .18s;transform:scale(.6)';
      dots.set(id, d);
    }
    if (!d.isConnected) document.documentElement.appendChild(d);
    return d;
  };
  const at = (d, e) => { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; };
  addEventListener('pointerdown', (e) => { const d = dot(e.pointerId); at(d, e); d.style.opacity = '1'; d.style.transform = 'scale(1)'; }, true);
  addEventListener('pointermove', (e) => { const d = dots.get(e.pointerId); if (d && d.style.opacity === '1') at(d, e); }, true);
  const up = (e) => { const d = dots.get(e.pointerId); if (d) { d.style.opacity = '0'; d.style.transform = 'scale(.6)'; } };
  addEventListener('pointerup', up, true);
  addEventListener('pointercancel', up, true);
})();`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const touches = (cdp, type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([id, x, y]) => ({ id, x, y, radiusX: 8, radiusY: 8, force: 1 })) });
const tap = async (page, cdp, sel) => {
  const el = page.locator(sel).filter({ visible: true }).first();
  await el.waitFor({ state: 'visible', timeout: 8000 });
  await el.scrollIntoViewIfNeeded();
  const b = await el.boundingBox();
  await touches(cdp, 'touchStart', [[1, b.x + b.width / 2, b.y + b.height / 2]]);
  await sleep(90);
  await touches(cdp, 'touchEnd', []);
};
const closeCard = async (page, cdp) => {
  await page.waitForTimeout(350);
  if (await page.evaluate(() => !document.querySelector('#overlay')?.hidden)) await tap(page, cdp, '#ov-buttons button');
  await page.waitForTimeout(250);
};
const openGame = async (page, cdp, id) => {
  await page.locator(`#tile-${id}`).evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await page.waitForTimeout(150);
  await tap(page, cdp, `#tile-${id}`);
  await page.waitForTimeout(500);
};

/**
 * The five parts: `seconds` is the part's length in the preview (the crossfades overlap), `prepare` gets the screen
 * ready off camera, `act` is filmed and runs by the clock for about `seconds` + the crossfade. `caption` names the
 * caption, `at` where it sits per device: the pill's top as a share of the height, or (negative) its bottom's distance
 * from the bottom, chosen from the peek shots so it covers no play (--peek).
 */
export const PARTS = [
  {
    id: 'home', seconds: 3.8, at: { iphone: -0.06, ipad: -0.05 },
    async prepare() {},
    async act(page, _cdp, ms) {
      // the home screen, its sections scrolled through slowly (as a child looks), back at a resting place
      await page.waitForTimeout(1100);
      await page.evaluate((dur) => new Promise((done) => {
        const sc = document.querySelector('#screen-home');
        const to = Math.min(sc.scrollHeight - sc.clientHeight, sc.clientHeight * 1.25);
        const t0 = performance.now();
        const step = (now) => {
          const u = Math.min(1, (now - t0) / dur);
          sc.scrollTop = to * (0.5 - Math.cos(Math.PI * u) / 2);
          if (u < 1) requestAnimationFrame(step); else done();
        };
        requestAnimationFrame(step);
      }), ms - 1700);
      await page.waitForTimeout(500);
    },
  },
  {
    id: 'hockey', seconds: 4.4, gain: -3, at: { iphone: 0.012, ipad: 0.2 },
    async prepare(page, cdp) {
      await openGame(page, cdp, 'glijhockey');
      await tap(page, cdp, '#gh-play'); // Samen, Rustig, to 5: the menu's own defaults
      await closeCard(page, cdp);
    },
    async act(page, cdp, ms) {
      // two children, one finger each: each pusher goes to the puck when it is in its half, else back to its goal
      const at = (x, y) => page.evaluate(([x, y]) => window.__bubbels.glijhockey.at(x, y), [x, y]);
      const pos = { a: { x: 300, y: 860 }, b: { x: 300, y: 140 } };
      const start = async () => touches(cdp, 'touchStart', [[1, ...await at(pos.a.x, pos.a.y)], [2, ...await at(pos.b.x, pos.b.y)]]);
      await start();
      const t0 = Date.now();
      let k = 0;
      while (Date.now() - t0 < ms) {
        const st = await page.evaluate(() => window.__bubbels.glijhockey.state());
        const p = st.puck;
        for (const side of ['a', 'b']) {
          const mine = side === 'a' ? p.y > 500 : p.y < 500;
          const home = side === 'a' ? { x: 300 + 60 * Math.sin(k / 9), y: 880 } : { x: 300 + 60 * Math.cos(k / 11), y: 120 };
          // behind the puck (on the own goal's side), a little past it, so the push sends it over the line
          const aim = mine ? { x: p.x + (p.x - 300) * 0.15, y: p.y + (side === 'a' ? -30 : 30) } : home;
          const q = pos[side];
          const f = mine ? 0.28 : 0.12;
          q.x += (aim.x - q.x) * f;
          q.y += (aim.y - q.y) * f;
          q.y = side === 'a' ? Math.max(560, Math.min(950, q.y)) : Math.max(50, Math.min(440, q.y));
          q.x = Math.max(60, Math.min(540, q.x));
        }
        await touches(cdp, 'touchMove', [[1, ...await at(pos.a.x, pos.a.y)], [2, ...await at(pos.b.x, pos.b.y)]]);
        k += 1;
        await sleep(16);
      }
      await touches(cdp, 'touchEnd', []);
    },
  },
  {
    id: 'pinball', seconds: 4.4, gain: 3, at: { iphone: -0.016, ipad: -0.012 },
    async prepare(page, cdp) {
      await openGame(page, cdp, 'flipperkast');
      await tap(page, cdp, "#flipperkast-menu .fk-age[data-age='a3']"); // the garden table, 3-5
      await closeCard(page, cdp);
    },
    async act(page, cdp, ms) {
      const vw = page.viewportSize();
      const L = [3, vw.width * 0.2, vw.height * 0.82];
      const R = [4, vw.width * 0.8, vw.height * 0.82];
      const t0 = Date.now();
      // the spring: a press on the right half, held, let go
      await page.waitForTimeout(250);
      await touches(cdp, 'touchStart', [R]);
      await sleep(650);
      await touches(cdp, 'touchEnd', []);
      let down = null;
      let since = 0;
      while (Date.now() - t0 < ms) {
        const st = await page.evaluate(() => window.__bubbels.flipperkast.state());
        const b = st.ball;
        if (down && Date.now() - since > 170) { await touches(cdp, 'touchEnd', []); down = null; }
        else if (!down && st.phase === 'ready') { await touches(cdp, 'touchStart', [R]); await sleep(500); await touches(cdp, 'touchEnd', []); }
        else if (!down && st.gate && b.vy > 0 && b.y > 800 && b.y < 900) {
          down = b.x < 252 ? L : R;
          since = Date.now();
          await touches(cdp, 'touchStart', [down]);
        }
        await sleep(12);
      }
      if (down) await touches(cdp, 'touchEnd', []);
    },
  },
  {
    id: 'pond', seconds: 4.4, gain: 6, at: { iphone: 0.115, ipad: 0.12 },
    async prepare(page, cdp) {
      await openGame(page, cdp, 'rusttafel');
      await tap(page, cdp, "#rusttafel-menu .rt-act[data-act='vijver']"); // the pond, in the free part
      await closeCard(page, cdp);
    },
    async act(page, cdp, ms) {
      // a few calm taps make rings on the water, then a finger held still draws a fish nearer
      const at = (fx, fy) => page.evaluate(([fx, fy]) => window.__bubbels.rusttafel.at(fx, fy), [fx, fy]);
      const t0 = Date.now();
      await sleep(350);
      for (const [fx, fy] of [[0.32, 0.42], [0.68, 0.55], [0.45, 0.7]]) {
        await touches(cdp, 'touchStart', [[1, ...await at(fx, fy)]]);
        await sleep(110);
        await touches(cdp, 'touchEnd', []);
        await sleep(650);
      }
      await touches(cdp, 'touchStart', [[1, ...await at(0.5, 0.5)]]);
      while (Date.now() - t0 < ms - 350) await sleep(50);
      await touches(cdp, 'touchEnd', []);
    },
  },
  {
    id: 'draw', seconds: 7.5, at: { iphone: 0.535, ipad: 0.585 }, end: true, poster: true,
    async prepare(page, cdp) {
      await openGame(page, cdp, 'tekenen');
      await tap(page, cdp, '#teken-list .teken-new');
      await page.waitForTimeout(500);
      await closeCard(page, cdp);
      await tap(page, cdp, '#teken-mirror');
      await page.waitForTimeout(400);
      await tap(page, cdp, "#teken-tray [data-n='8']");
      await page.waitForTimeout(400);
      await tap(page, cdp, ".teken-size[data-z='2']");
      await page.waitForTimeout(200);
    },
    async act(page, cdp) {
      // the flower of the Tekenen reel (tools/social/reels/tekenen-spiegel.mjs): eight petals from one line
      const canvas = '#teken-canvas';
      await play(page, cdp, [
        { tap: "#teken-palette [data-c='9']", wait: 100 },
        { path: canvas, points: [[0.5, 0.47], [0.57, 0.36], [0.58, 0.22], [0.5, 0.12], [0.42, 0.22], [0.43, 0.36], [0.5, 0.47]], ms: 1000, wait: 150 },
        { tap: "#teken-palette [data-c='8']", wait: 100 },
        { path: canvas, points: [[0.5, 0.3], [0.53, 0.24], [0.5, 0.19], [0.47, 0.24], [0.5, 0.3]], ms: 650, wait: 150 },
        { tap: "#teken-palette [data-c='2']", wait: 100 },
        { path: canvas, points: [[0.5, 0.5], [0.56, 0.47], [0.58, 0.42]], ms: 450, wait: 3600 },
      ]);
    },
  },
];

function findFfmpeg() {
  for (const exe of [process.env.FFMPEG, 'ffmpeg'].filter(Boolean)) {
    const r = spawnSync(exe, ['-hide_banner', '-encoders'], { encoding: 'utf8' });
    if (r.status === 0 && /libx264/.test(r.stdout)) return exe;
  }
  const r = spawnSync('uv', ['run', '-q', '--with', 'imageio-ffmpeg', 'python', '-I', '-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' });
  if (r.status === 0 && r.stdout.trim()) return r.stdout.trim();
  throw new Error('no ffmpeg with libx264: set FFMPEG=<path>');
}

/** The music bed: the app's own pad and bell (js/music.js), a slow I-vi-IV-V in C, rendered offline in the page. */
async function renderMusic(page, seconds) {
  const b64 = await page.evaluate(async (secs) => {
    const rate = 48000;
    const off = new OfflineAudioContext(2, Math.ceil(rate * secs), rate);
    window.AudioContext = function () { return off; };
    const music = await import('./js/music.js');
    music.unlock();
    const beat = 60 / 72;
    const bars = [[48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62]];
    const tune = [76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, 69, 72, 74];
    let t = 0.05, k = 0;
    while (t < secs - 2) {
      const chord = bars[k % 4];
      music.play({ inst: 'pad', chord: chord.slice(1), vol: 0.9 }, t, { secs: beat * 4 });
      music.play({ inst: 'bell', midi: chord[0] + 12, vol: 0.35 }, t, { secs: beat });
      for (let n = 0; n < 4; n += 1) {
        if ((k * 4 + n) % 3 === 2) continue; // a rest now and then: calm, not busy
        music.play({ inst: 'bell', midi: tune[(k * 4 + n) % tune.length], vol: 0.45 }, t + n * beat, { secs: beat });
      }
      t += beat * 4;
      k += 1;
    }
    music.play({ inst: 'pad', chord: [60, 64, 67, 72], vol: 0.9 }, t, { secs: Math.max(1, secs - t - 0.3) });
    music.play({ inst: 'bell', midi: 72, vol: 0.4 }, t, { secs: 1 });
    const buf = await off.startRendering();
    const l = buf.getChannelData(0), r = buf.getChannelData(1);
    const pcm = new Int16Array(l.length * 2);
    for (let i = 0; i < l.length; i += 1) { pcm[2 * i] = Math.max(-1, Math.min(1, l[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; }
    const bytes = new Uint8Array(pcm.buffer);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }, seconds);
  const pcm = Buffer.from(b64, 'base64');
  return wav(new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2), 48000);
}

/** A caption as a transparent PNG of the whole frame: a paper pill with ink text in Fredoka, at `at` (see PARTS). */
function captionHtml(text, sub, at, out, fontUrl) {
  const s = out.width / 443; // the iPhone's CSS width as the unit, so both devices look alike
  const iPad = out.width > out.height * 0.6;
  const k = iPad ? s * 0.62 : s;
  const place = at < 0 ? `bottom:${Math.round(out.height * -at)}px` : `top:${Math.round(out.height * at)}px`;
  return `<!doctype html><html><meta charset="utf-8"><style>
@font-face { font-family: F; src: url("${fontUrl}"); font-weight: 300 700; }
html, body { margin: 0; background: transparent; }
.box { position: absolute; left: 0; right: 0; ${place}; display: flex; justify-content: center; }
.pill { max-width: ${Math.round(out.width * (iPad ? 0.7 : 0.86))}px; padding: ${Math.round(12 * k)}px ${Math.round(22 * k)}px ${Math.round(14 * k)}px; border-radius: ${Math.round(22 * k)}px;
  background: rgba(255, 250, 240, 0.96); color: #1d1a47; text-align: center; box-shadow: 0 ${Math.round(6 * k)}px ${Math.round(22 * k)}px rgba(29, 26, 71, 0.28); }
.t { font: 600 ${Math.round(27 * k)}px/1.12 F; text-wrap: balance; }
.s { font: 500 ${Math.round(17 * k)}px/1.25 F; margin-top: ${Math.round(8 * k)}px; text-wrap: balance; color: #3c3970; }
</style><div class="box"><div class="pill"><div class="t">${text}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div></div></html>`;
}

export async function main(argv = process.argv.slice(2)) {
  const { values: o } = parseArgs({ args: argv, options: { device: { type: 'string', default: 'iphone' }, lang: { type: 'string', default: 'nl' }, web: { type: 'string' }, ref: { type: 'string' }, out: { type: 'string' }, peek: { type: 'boolean', default: false }, keep: { type: 'boolean', default: false } } });
  const dev = DEVICES[o.device];
  if (!dev) throw new Error(`--device is ${Object.keys(DEVICES).join(' or ')}`);
  if (!APP_LANG[o.lang]) throw new Error(`--lang is ${Object.keys(APP_LANG).join(', ')}`);
  const cap = CAPTIONS[APP_LANG[o.lang]];
  const busy = spawnSync('pgrep', ['-c', 'chrome-headless'], { encoding: 'utf8' });
  if (busy.status === 0 && Number(busy.stdout.trim()) > 0) throw new Error('another headless Chrome is running: one browser at a time on this host');
  const ffmpeg = findFfmpeg();
  const name = `bazibo-preview-${o.device}-${o.lang}`;
  const outDir = resolve(o.out || join(ROOT, 'tools', 'social', 'out', 'previews'));
  const work = mkdtempSync(join(tmpdir(), `${name}-`));
  mkdirSync(outDir, { recursive: true });
  let tmpWeb = null;
  let site = null;
  let browser = null;
  try {
    let web = o.web && resolve(o.web);
    if (!web) {
      const ref = o.ref || 'origin/production';
      tmpWeb = mkdtempSync(join(tmpdir(), 'bazibo-preview-web-'));
      execFileSync('tar', ['-x', '-C', tmpWeb], { input: execFileSync('git', ['-C', ROOT, 'archive', '--format=tar', ref, 'web'], { maxBuffer: 1 << 30 }) });
      web = join(tmpWeb, 'web');
      console.log(`playing ${ref} (${execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', ref], { encoding: 'utf8' }).trim()})`);
    }
    site = await serve(web);
    browser = await launch([`--force-device-scale-factor=${dev.scale}`, '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=512']);
    const ctx = await browser.newContext({ viewport: dev.css, deviceScaleFactor: dev.scale, bypassCSP: true, isMobile: true, hasTouch: true, locale: LOCALE[o.lang], reducedMotion: 'no-preference' });
    await ctx.addInitScript(OWNED_IOS);
    await ctx.addInitScript(AUDIO_TAP);
    await ctx.addInitScript(FINGER_DOTS);
    // no Kerstsfeer (a seasonal layer; Apple: nothing in a preview that ages it): a date outside its window through
    // main.js's ?test hook, as tools/store_shots.py does
    await ctx.addInitScript("window.__baziboKerstDate = '2026-11-15T10:00:00';");
    await ctx.addInitScript(`localStorage.setItem('bubbels.settings.v1', ${JSON.stringify(JSON.stringify({ lang: APP_LANG[o.lang] }))})`);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).split('\n')[0]));
    const home = async () => {
      await page.goto(new URL('index.html?test=1', site.url).href, { waitUntil: 'load' });
      await page.waitForSelector("html[data-ready='1']", { timeout: 30000 });
      await page.waitForFunction(() => window.__bubbels && window.__bubbels.full(), null, { timeout: 10000 });
      if (await page.evaluate(() => !document.querySelector('#overlay')?.hidden)) await page.click('#ov-buttons button');
      await page.waitForTimeout(700);
    };
    const cdp = await ctx.newCDPSession(page);
    const shot = [];
    cdp.on('Page.screencastFrame', (f) => {
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
      if (!shot.dir) return;
      const file = join(shot.dir, `${String(shot.length).padStart(5, '0')}.jpg`);
      writeFileSync(file, Buffer.from(f.data, 'base64'));
      shot.push({ file, t: f.metadata.timestamp });
    });
    const parts = [];
    for (const part of PARTS) {
      await home();
      await part.prepare(page, cdp);
      if (o.peek) {
        await page.screenshot({ path: join(outDir, `${name}-peek-${part.id}.png`) });
        continue;
      }
      const dir = join(work, part.id);
      mkdirSync(dir, { recursive: true });
      shot.length = 0;
      shot.dir = dir;
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: dev.out.width, maxHeight: dev.out.height, everyNthFrame: 1 });
      await page.waitForTimeout(400);
      const start = Date.now() / 1000;
      const want = (part.seconds + XFADE) * 1000;
      await part.act(page, cdp, want);
      const left = want - (Date.now() / 1000 - start) * 1000;
      if (left > 0) await page.waitForTimeout(left);
      const end = start + want / 1000;
      await page.waitForTimeout(150);
      await cdp.send('Page.stopScreencast');
      shot.dir = null;
      const frames = [...shot];
      const { text, seconds } = concatList(frames, { start, end });
      writeFileSync(join(dir, 'list.ffconcat'), text);
      const sounds = await page.evaluate(() => (window.__reelAudioTake ? window.__reelAudioTake() : []));
      const audio = [];
      for (const [k, s] of sounds.entries()) {
        if (!s.first || s.peak < 1e-4) continue;
        const file = join(dir, `audio-${k}.wav`);
        const pcm = Buffer.from(s.b64, 'base64');
        writeFileSync(file, wav(new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2), s.rate));
        const at = s.first / 1000 - start;
        audio.push({ file, delay: Math.max(0, at), skip: Math.max(0, -at) });
      }
      const fps = frames.filter((f) => f.t > start && f.t < end).length / seconds;
      console.log(`${part.id}: ${seconds.toFixed(2)} s, ${frames.length} frames (${fps.toFixed(0)} fps captured), ${audio.length} sound track(s)`);
      parts.push({ ...part, dir, seconds: part.seconds, take: seconds, audio, fps });
    }
    if (errors.length) throw new Error(`the page had errors:\n  ${errors.join('\n  ')}`);
    if (o.peek) return 0;

    // the captions and the music, rendered in the browser (Fredoka from the social kit; the app's own instruments)
    const total = parts.reduce((s, p) => s + p.seconds, 0) + XFADE;
    await page.goto(new URL('robots.txt', site.url).href); // a fresh page of the site: music.js not yet loaded
    writeFileSync(join(work, 'music.wav'), await renderMusic(page, total));
    const capPage = await (await browser.newContext({ viewport: dev.out, deviceScaleFactor: 1 })).newPage();
    const fontUrl = pathToFileURL(join(ROOT, 'tools', 'social', 'fonts', 'Fredoka.ttf')).href;
    for (const p of parts) {
      const html = join(work, `cap-${p.id}.html`);
      writeFileSync(html, captionHtml(cap[p.id], null, p.at[o.device], dev.out, fontUrl));
      await capPage.goto(pathToFileURL(html).href);
      await capPage.evaluate(() => document.fonts.ready);
      await capPage.screenshot({ path: join(work, `cap-${p.id}.png`), omitBackground: true });
      if (p.end) {
        writeFileSync(html, captionHtml(cap.end[0], cap.end[1], p.at[o.device], dev.out, fontUrl));
        await capPage.goto(pathToFileURL(html).href);
        await capPage.evaluate(() => document.fonts.ready);
        await capPage.screenshot({ path: join(work, 'cap-end.png'), omitBackground: true });
      }
    }
    await browser.close();
    browser = null;

    // 1. each part to 30 fps at the exact size, near lossless; its sound to one WAV of the part's length
    const W = dev.out.width, H = dev.out.height;
    for (const p of parts) {
      const len = (p.seconds + XFADE).toFixed(3);
      execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(p.dir, 'list.ffconcat'),
        '-vf', `fps=${FPS},scale=${W}:${H}:flags=lanczos,setsar=1,format=yuv420p`, '-t', len, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', join(p.dir, 'part.mp4')]);
      const args = ['-hide_banner', '-loglevel', 'error', '-y'];
      for (const a of p.audio) args.push('-i', a.file);
      args.push('-f', 'lavfi', '-t', len, '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');
      const chains = p.audio.map((a, k) => `[${k}:a]${a.skip > 0 ? `atrim=start=${a.skip.toFixed(3)},asetpts=PTS-STARTPTS,` : ''}aresample=48000,aformat=channel_layouts=stereo,adelay=${Math.round(a.delay * 1000)}:all=1[a${k}]`);
      const n = p.audio.length;
      const mix = `${p.audio.map((_, k) => `[a${k}]`).join('')}[${n}:a]amix=inputs=${n + 1}:normalize=0:duration=longest,volume=${p.gain || 0}dB,atrim=0:${len},afade=t=in:d=0.15,afade=t=out:st=${(p.seconds + XFADE - 0.3).toFixed(3)}:d=0.3[out]`;
      execFileSync(ffmpeg, [...args, '-filter_complex', [...chains, mix].join(';'), '-map', '[out]', '-c:a', 'pcm_s16le', join(p.dir, 'part.wav')]);
    }

    // 2. the parts crossfaded, the captions faded in and out over their part, the game sound over the music bed
    const args = ['-hide_banner', '-loglevel', 'error', '-y'];
    for (const p of parts) args.push('-i', join(p.dir, 'part.mp4'));
    for (const p of parts) args.push('-loop', '1', '-t', String(total), '-framerate', String(FPS), '-i', join(work, `cap-${p.id}.png`));
    args.push('-loop', '1', '-t', String(total), '-framerate', String(FPS), '-i', join(work, 'cap-end.png'));
    for (const p of parts) args.push('-i', join(p.dir, 'part.wav'));
    args.push('-i', join(work, 'music.wav'));
    const n = parts.length;
    const f = [];
    let prev = '[0:v]';
    let t = 0;
    const starts = [];
    for (let k = 0; k < n; k += 1) {
      starts.push(t);
      if (k > 0) {
        f.push(`${prev}[${k}:v]xfade=transition=fade:duration=${XFADE}:offset=${t.toFixed(3)}[x${k}]`);
        prev = `[x${k}]`;
      }
      t += parts[k].seconds;
    }
    // captions: in 0.25 s after the part (and its crossfade) starts, out as it ends; the last line over the last END_SECONDS
    const capWin = parts.map((p, k) => {
      const a = starts[k] + (k ? XFADE : 0) + 0.25;
      const b = p.end ? total - END_SECONDS - 0.15 : starts[k] + p.seconds - 0.05;
      return [a, b];
    });
    const endWin = [total - END_SECONDS, total];
    const fadeCap = (inp, [a, b], label) => `[${inp}:v]format=rgba,fade=t=in:st=${a.toFixed(3)}:d=0.25:alpha=1,fade=t=out:st=${(b - 0.25).toFixed(3)}:d=0.25:alpha=1[${label}]`;
    parts.forEach((p, k) => {
      f.push(fadeCap(n + k, capWin[k], `c${k}`));
      f.push(`${prev}[c${k}]overlay=0:0:eof_action=pass:enable='between(t,${capWin[k][0].toFixed(3)},${capWin[k][1].toFixed(3)})'[o${k}]`);
      prev = `[o${k}]`;
    });
    f.push(fadeCap(2 * n, [endWin[0], endWin[1] + 1], 'ce'));
    f.push(`${prev}[ce]overlay=0:0:eof_action=pass:enable='gte(t,${endWin[0].toFixed(3)})',fade=t=in:st=0:d=0.3,format=yuv420p,trim=0:${total.toFixed(3)}[v]`);
    // sound: each part's game sound at its start (its own gain), the music at -8 dB under it, the whole to about -16 LUFS, peaks
    // under -1.5 dBFS
    const aIn = 2 * n + 1;
    parts.forEach((p, k) => f.push(`[${aIn + k}:a]adelay=${Math.round(starts[k] * 1000)}:all=1[g${k}]`));
    f.push(`[${aIn + n}:a]volume=-8dB,afade=t=in:d=0.6,afade=t=out:st=${(total - 1.4).toFixed(3)}:d=1.4[m]`);
    f.push(`${parts.map((_, k) => `[g${k}]`).join('')}[m]amix=inputs=${n + 1}:normalize=0:duration=longest,atrim=0:${total.toFixed(3)},loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]`);
    const out = join(outDir, `${name}.mp4`);
    execFileSync(ffmpeg, [...args, '-filter_complex', f.join(';'), '-map', '[v]', '-map', '[a]',
      '-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.0', '-preset', 'slow', '-b:v', '11M', '-minrate', '11M', '-maxrate', '11M', '-bufsize', '22M', '-x264-params', 'nal-hrd=cbr',
      '-r', String(FPS), '-g', String(FPS), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2', '-t', total.toFixed(3), '-movflags', '+faststart', out]);
    const meta = { name, device: o.device, lang: o.lang, previewType: dev.previewType, size: dev.out, seconds: Number(total.toFixed(3)),
      parts: parts.map((p, k) => ({ id: p.id, start: Number(starts[k].toFixed(3)), seconds: p.seconds, capturedFps: Number(p.fps.toFixed(1)), sounds: p.audio.length, caption: cap[p.id] })),
      // the poster: the finished flower with its caption, just before the caption starts to fade (the last line follows)
      poster: (() => { const k = parts.findIndex((p) => p.poster); const t = capWin[k][1] - 0.4; const fr = Math.round(t * FPS); return { seconds: Number((fr / FPS).toFixed(3)), part: parts[k].id, timecode: `00:00:${String(Math.floor(fr / FPS)).padStart(2, '0')}:${String(fr % FPS).padStart(2, '0')}` }; })(),
      end: cap.end, ref: o.web ? `web ${o.web}` : o.ref || 'origin/production' };
    writeFileSync(join(outDir, `${name}.json`), `${JSON.stringify(meta, null, 2)}\n`);
    // the poster frame (shown where autoplay is off), as the frame App Store Connect takes from that time code
    execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(meta.poster.seconds), '-i', out, '-frames:v', '1', join(outDir, `${name}-poster.png`)]);
    console.log(`wrote ${out} (${total.toFixed(2)} s)`);
    return 0;
  } finally {
    await browser?.close();
    site?.close();
    if (tmpWeb) rmSync(tmpWeb, { recursive: true, force: true });
    if (!o.keep) rmSync(work, { recursive: true, force: true });
    else console.log(`kept ${work}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().then((c) => process.exit(c), (e) => { console.error(e.message || e); process.exit(1); });
}
