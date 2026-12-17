#!/usr/bin/env node
// Records a reel of a Bazibo game: Playwright plays a scripted scene (tools/social/reels/<name>.mjs)
// on a phone in portrait (360x640 at 3x = 1080x1920), the page is filmed with Chrome's screencast and
// the game's own sound is taken from its Web Audio graph; ffmpeg puts a title card before and a
// card after it and encodes the reel (H.264/AAC MP4, 9:16, 15-30 s, a scene of several games up to 60 s) plus a cover JPEG into
// social/img/<scene id>/. Only the game: no people, no camera, no microphone, no user data.
// By default it plays a copy of origin/production (git archive), served on 127.0.0.1, so the flags are
// production's: what the reel shows is live on bazibo.nl. How: docs/how-to/social.md, "Reels".
//
//   npm run reel -- <scene> [--ref <git ref> | --web <dir> | --base <url>] [--out <dir>] [--free] [--no-cards] [--timing]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { launch } from './browser.mjs';
import { ROOT } from './queue.mjs';
import { videoProblems } from './mp4.mjs';
import { AUDIO_TAP, FINGER_DOT, LENGTH, OUT, VIEW, cardSeconds, concatList, encodeArgs, introCard, maxSeconds, outroCard, paceOf, sayHold, sayScript, sceneProblems, wav } from './reel.mjs';

const USAGE = `npm run reel -- <scene> [options]

  <scene>          a file in tools/social/reels/ (aankleden-disco) or a path to a scene module
  --ref <ref>      play a copy of this git ref's web/ (default origin/production: what is live)
  --web <dir>      play this folder instead (an app folder like web/)
  --base <url>     play a site instead (never bazibo.nl for a run of tries: use the default)
  --out <dir>      where reel.mp4 and cover.jpg go (default social/img/<scene id>/)
  --free           without the full version (locked items show their padlock)
  --no-cards       no title cards (to look at a scene quickly)
  --timing         print how long each step took (to see where the time goes)

Run it under the memory cap, one browser at a time (docs/how-to/social-post.md, "On this machine").`;

// as in shoot.mjs: the full version owned, so no padlock in the reel (nothing is bought)
const OWNED_APP = `
window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {} };
window.CdvPurchase = { LogLevel: {WARNING: 1}, Platform: {GOOGLE_PLAY: 'gp', APPLE_APPSTORE: 'as'},
  ProductType: {NON_CONSUMABLE: 'nc'}, ErrorCode: {PAYMENT_CANCELLED: 1},
  store: { verbosity: 0, register() {}, when() { const o = { approved: () => o, finished: () => o, receiptUpdated: () => o }; return o; },
    initialize: async () => [], owned: () => true, get: () => ({ pricing: { price: '1' }, getOffer: () => ({}) }),
    order: async () => null, restorePurchases: async () => null } };
`;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain' };

/** A static server for a folder on 127.0.0.1 (a free port). */
export function serve(root) {
  const srv = createServer((req, res) => {
    try {
      const rel = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\]*\.\.[/\\])+/, '');
      let f = join(root, rel);
      if (!f.startsWith(root)) throw new Error('outside');
      if (existsSync(f) && !extname(f)) f = join(f, 'index.html');
      const body = readFileSync(f);
      res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(body);
    } catch { res.writeHead(404); res.end('not found'); }
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, close: () => srv.close() })));
}

/** ffmpeg with libx264: FFMPEG, else ffmpeg on PATH, else the static build of the imageio-ffmpeg wheel (uv). */
function findFfmpeg() {
  const ok = (exe) => { const r = spawnSync(exe, ['-hide_banner', '-encoders'], { encoding: 'utf8' }); return r.status === 0 && /libx264/.test(r.stdout); };
  if (process.env.FFMPEG && ok(process.env.FFMPEG)) return process.env.FFMPEG;
  if (ok('ffmpeg')) return 'ffmpeg';
  const r = spawnSync('uv', ['run', '-q', '--with', 'imageio-ffmpeg', 'python', '-I', '-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' });
  const exe = r.status === 0 ? r.stdout.trim() : '';
  if (exe && ok(exe)) return exe;
  throw new Error('no ffmpeg with libx264: set FFMPEG=<path>, install ffmpeg, or install uv (the tool then uses the imageio-ffmpeg wheel)');
}

async function loadScene(name) {
  const file = existsSync(name) ? resolve(name) : join(ROOT, 'tools', 'social', 'reels', `${name.replace(/\.mjs$/, '')}.mjs`);
  if (!existsSync(file)) throw new Error(`no scene ${name} (tools/social/reels/<name>.mjs)`);
  const scene = (await import(pathToFileURL(file).href)).default;
  const errs = sceneProblems(scene);
  if (errs.length) throw new Error(`${file}:\n  ${errs.join('\n  ')}`);
  return scene;
}

/**
 * The scene's steps on the page: real taps and finger drags (CDP touch events), with waits. pace
 * 'calm' (CALM) or 'steady' (STEADY, shorter): a pause before and after each touch the viewer sees,
 * and slower drags. A say card stays up at least its `hold` (default: sayHold, by the pace) before
 * `unsay` takes it away.
 */
export async function play(page, cdp, steps, { pace, timing = false } = {}) {
  const wait = (ms) => page.waitForTimeout(ms);
  const slow = paceOf(pace); // { before, after, dragMs, pathMs } or null
  let say = null; // { at (ms, Date.now), hold (ms) } while a say card is up
  const box = async (sel) => {
    const el = page.locator(sel).filter({ visible: true }).first();
    await el.waitFor({ state: 'visible', timeout: 8000 });
    const b = await el.boundingBox();
    if (!b) throw new Error(`${sel}: not on screen`);
    return b;
  };
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 8, radiusY: 8, force: 1, id: 1 }] });
  // a finger along the points in `ms` (by the clock, so a slow machine does not make it longer)
  const line = async (pts, ms) => {
    const lens = pts.slice(1).map((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]));
    const total = lens.reduce((a, b) => a + b, 0) || 1;
    const at = (u) => {
      let d = u * total;
      for (let k = 0; k < lens.length; k++) {
        if (d <= lens[k] || k === lens.length - 1) { const f = lens[k] ? Math.min(1, d / lens[k]) : 1; return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]; }
        d -= lens[k];
      }
      return pts.at(-1);
    };
    await touch('touchStart', ...pts[0]);
    const t0 = Date.now();
    for (let u = 0; u < 1;) {
      await wait(14);
      u = Math.min(1, (Date.now() - t0) / ms);
      await touch('touchMove', ...at(u));
    }
    await touch('touchEnd');
  };
  const centre = (b) => [b.x + b.width / 2, b.y + b.height / 2];
  for (const [n, s] of steps.entries()) {
    // calm or steady: the viewer sees the screen before a finger comes, and the result after it (not under a say card)
    const seen = slow && !say && !s.quick && (s.open || s.tap || s.drag || s.path);
    // by the clock from the step's start, so finding the element on a busy machine is part of the pause
    const t0 = Date.now();
    const ready = () => (seen ? wait(Math.max(0, t0 + slow.before - Date.now())) : null);
    try {
      if (s.open) {
        const tile = page.locator(`#tile-${s.open}`);
        // fast: no smooth scroll (under a say card, where nobody sees the way there)
        await tile.evaluate((el, fast) => el.scrollIntoView({ behavior: fast ? 'instant' : 'smooth', block: 'center' }), !!s.fast);
        await wait(s.fast ? 60 : 700);
        const [x, y] = centre(await box(`#tile-${s.open}`));
        await ready();
        await touch('touchStart', x, y); await wait(90); await touch('touchEnd');
      } else if (s.tap) {
        const b = await box(s.tap);
        const [x, y] = s.at ? [b.x + s.at[0] * b.width, b.y + s.at[1] * b.height] : centre(b);
        await ready();
        await touch('touchStart', x, y); await wait(90); await touch('touchEnd');
      } else if (s.drag) {
        const from = centre(await box(s.drag));
        const [tx, ty] = centre(await box(s.to));
        await ready();
        // a little first move, so the game sees a drag and lifts the piece, then the way there
        await line([from, [from[0], from[1] - 12], [tx, ty + (s.dy || 0)]], s.ms || (slow ? slow.dragMs : 700));
      } else if (s.path) {
        const b = await box(s.path);
        await ready();
        await line(s.points.map(([u, v]) => [b.x + u * b.width, b.y + v * b.height]), s.ms || (slow ? slow.pathMs : 900));
      } else if (s.scroll) {
        await page.locator(s.scroll).first().evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }));
        await wait(600);
      } else if ('say' in s) {
        await page.evaluate(([t, k]) => window.__reelSay(t, k), [s.say, s.kicker || '']);
        await wait(300); // its fade in
        say = { at: Date.now(), hold: s.hold ?? sayHold(s.say, pace) };
      } else if (s.unsay) {
        // long enough to read, however quick the steps under it were
        if (say) await wait(Math.max(0, say.at + say.hold - Date.now()));
        say = null;
        await page.evaluate(() => window.__reelUnsay());
        await wait(300); // its fade out
      } else if (s.lang) {
        // Settings › Taal's own button, clicked where it is (under the say card; Settings need not be open)
        const ok = await page.evaluate((l) => {
          const b = document.querySelector(`#screen-settings [data-lang='${l}']`);
          if (!b || b.hidden) return false;
          b.click();
          return document.documentElement.lang === l;
        }, s.lang);
        if (!ok) throw new Error(`${s.lang}: not a language of Settings › Taal on this site (its release flag off?)`);
      } else if (s.card) {
        if (await page.evaluate(() => !document.querySelector('#overlay')?.hidden)) {
          const [x, y] = centre(await box('#ov-buttons button'));
          await touch('touchStart', x, y); await wait(90); await touch('touchEnd');
        }
      }
    } catch (e) {
      throw new Error(`step ${n + 1} (${JSON.stringify(s)}): ${e.message.split('\n')[0]}`);
    }
    if (seen) await wait(slow.after);
    if (typeof s.wait === 'number') await wait(s.wait);
    if (timing) console.log(`step ${n + 1}: ${((Date.now() - t0) / 1000).toFixed(2)} s${say ? ' (under a say card)' : ''} ${JSON.stringify(s)}`);
  }
}

export async function main(argv = process.argv.slice(2)) {
  const { values: o, positionals } = parseArgs({
    args: argv, allowPositionals: true,
    options: { ref: { type: 'string' }, web: { type: 'string' }, base: { type: 'string' }, out: { type: 'string' }, free: { type: 'boolean', default: false }, 'no-cards': { type: 'boolean', default: false }, timing: { type: 'boolean', default: false }, help: { type: 'boolean', short: 'h', default: false } },
  });
  if (o.help || !positionals[0]) { console.log(USAGE); return 0; }
  if ([o.ref, o.web, o.base].filter(Boolean).length > 1) throw new Error('one of --ref, --web, --base');
  const scene = await loadScene(positionals[0]);
  // the host rule: one browser at a time (docs/how-to/social-post.md)
  const busy = spawnSync('pgrep', ['-c', 'chrome-headless'], { encoding: 'utf8' });
  if (busy.status === 0 && Number(busy.stdout.trim()) > 0) throw new Error('another headless Chrome is running: one browser at a time on this host');
  const ffmpeg = findFfmpeg();
  const outDir = resolve(o.out || join(ROOT, 'social', 'img', scene.id));
  const work = join(ROOT, 'tools', 'social', 'out', scene.id);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(join(work, 'frames'), { recursive: true });
  mkdirSync(outDir, { recursive: true });

  let site = null;
  let tmpWeb = null;
  let browser = null;
  const notes = [];
  try {
    if (o.base) site = { url: o.base.endsWith('/') ? o.base : `${o.base}/`, close: () => {} };
    else {
      let web = o.web && resolve(o.web);
      if (!web) {
        const ref = o.ref || 'origin/production';
        tmpWeb = mkdtempSync(join(tmpdir(), 'bazibo-reel-web-'));
        const tar = execFileSync('git', ['-C', ROOT, 'archive', '--format=tar', ref, 'web'], { maxBuffer: 1 << 30 });
        execFileSync('tar', ['-x', '-C', tmpWeb], { input: tar });
        web = join(tmpWeb, 'web');
        console.log(`playing ${ref} (${execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', ref], { encoding: 'utf8' }).trim()})`);
      }
      site = await serve(web);
    }

    // --force-device-scale-factor: without it the screencast films CSS pixels (360x640), not 1080x1920
    browser = await launch([`--force-device-scale-factor=${VIEW.scale}`, '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=512']);
    const ctx = await browser.newContext({ viewport: { width: VIEW.width, height: VIEW.height }, deviceScaleFactor: VIEW.scale, isMobile: true, hasTouch: true, locale: 'nl-NL', reducedMotion: 'no-preference' });
    if (!o.free) await ctx.addInitScript(OWNED_APP);
    await ctx.addInitScript(AUDIO_TAP);
    await ctx.addInitScript(FINGER_DOT);
    // the say cards, in the kit's Fredoka (the app does not serve it)
    const fredoka = readFileSync(join(ROOT, 'tools', 'social', 'fonts', 'Fredoka.ttf')).toString('base64');
    await ctx.addInitScript(sayScript(fredoka));
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).split('\n')[0]));
    await page.goto(new URL('index.html', site.url).href, { waitUntil: 'load' });
    await page.waitForSelector("html[data-ready='1']", { timeout: 30000 });
    for (const g of scene.games) {
      if (!await page.locator(`#tile-${g}`).count()) throw new Error(`${g}: no home tile on ${site.url}, so not live there: a reel shows only what players have`);
    }
    // the first game's tile for the title card
    const tileFile = join(work, 'tile.png');
    // at 1.5x its size, so it is sharp at 400 px on the card (the page is reloaded right after)
    const art = page.locator(`#tile-${scene.games[0]} .tile-art`).first();
    await art.evaluate((el) => { el.style.zoom = String((parseFloat(getComputedStyle(el).zoom) || 1) * 1.5); });
    await art.scrollIntoViewIfNeeded();
    await art.screenshot({ path: tileFile });
    // back to the top of the home screen (fresh), where the reel starts
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector("html[data-ready='1']", { timeout: 30000 });
    await page.waitForTimeout(800);

    const cdp = await ctx.newCDPSession(page);
    const frames = [];
    cdp.on('Page.screencastFrame', (f) => {
      const file = join(work, 'frames', `${String(frames.length).padStart(5, '0')}.jpg`);
      writeFileSync(file, Buffer.from(f.data, 'base64'));
      frames.push({ file, t: f.metadata.timestamp });
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: OUT.width, maxHeight: OUT.height, everyNthFrame: 1 });
    await page.waitForTimeout(400);
    const start = Date.now() / 1000;
    await play(page, cdp, scene.steps, { pace: scene.pace, timing: o.timing });
    const end = Date.now() / 1000;
    await page.waitForTimeout(300);
    await cdp.send('Page.stopScreencast');
    const sounds = await page.evaluate(() => (window.__reelAudioTake ? window.__reelAudioTake() : []));
    if (errors.length) throw new Error(`the page had errors:\n  ${errors.join('\n  ')}`);
    console.log(`${scene.id}: ${(end - start).toFixed(1)} s of play, ${frames.length} frames (${(frames.length / (end - start)).toFixed(0)} fps)`);

    // the cards, rendered from files so the fonts and logos (file URLs) load
    const cards = !o['no-cards'];
    const cardPage = await (await browser.newContext({ viewport: { width: OUT.width, height: OUT.height }, deviceScaleFactor: 1 })).newPage();
    const render = async (html, file) => {
      const tmp = join(work, 'card.html');
      writeFileSync(tmp, html);
      await cardPage.goto(pathToFileURL(tmp).href);
      await cardPage.evaluate(() => document.fonts.ready);
      await cardPage.evaluate(() => Promise.all([...document.images].map((im) => im.decode().catch(() => {}))));
      await cardPage.waitForTimeout(150);
      await cardPage.screenshot({ path: file, type: 'jpeg', quality: 92 });
    };
    const introFile = join(work, 'intro.jpg');
    const outroFile = join(work, 'outro.jpg');
    await render(introCard(scene.intro, { tile: pathToFileURL(tileFile).href }), introFile);
    await render(outroCard(scene.outro), outroFile);

    const held = cardSeconds(scene);
    const intro = cards ? { file: introFile, seconds: held.intro } : null;
    const outro = cards ? { file: outroFile, seconds: held.outro } : null;
    const { text, seconds } = concatList(frames, { start, end, intro, outro });
    // --no-cards is a look at the scene only: no length rule then
    if (cards && (seconds < LENGTH.min || seconds > maxSeconds(scene))) throw new Error(`${seconds.toFixed(1)} s in all: this reel is ${LENGTH.min}-${maxSeconds(scene)} s. Change the waits in the scene`);
    const list = join(work, 'frames.ffconcat');
    writeFileSync(list, text);

    // the sound: each audio context's samples from when it played, after the intro card
    const offset = intro ? intro.seconds : 0;
    const audio = [];
    for (const [k, s] of sounds.entries()) {
      if (!s.first || s.peak < 1e-4) continue;
      const file = join(work, `audio-${k}.wav`);
      const pcm = Buffer.from(s.b64, 'base64');
      writeFileSync(file, wav(new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2), s.rate));
      const at = s.first / 1000 - start; // s after the filming started (< 0: the sound began before it)
      if (s.out) console.log(`audio ${k}: starts ${at.toFixed(3)} s into the filming (the output clock says ${(s.out / 1000 - start).toFixed(3)} s)`);
      audio.push({ file, delay: offset + Math.max(0, at), skip: Math.max(0, -at) });
    }
    notes.push(audio.length ? `sound: the game's own (${audio.length} audio context${audio.length > 1 ? 's' : ''}, Web Audio), no other music` : 'sound: none (the game made no sound in this scene); a silent track');
    const out = join(outDir, 'reel.mp4');
    execFileSync(ffmpeg, encodeArgs({ list, audio, seconds, gameEnd: offset + (end - start), out }), { stdio: ['ignore', 'inherit', 'inherit'] });
    const cover = join(outDir, 'cover.jpg');
    execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', introFile, '-q:v', '3', cover]);
    const problems = videoProblems(readFileSync(out), out);
    if (problems.length) throw new Error(`the reel does not meet the rules:\n  ${problems.join('\n  ')}`);
    const size = (readFileSync(out).length / 1024 / 1024).toFixed(1);
    writeFileSync(join(work, 'notes.txt'), `${notes.join('\n')}\n`);
    console.log(`reel: ${out} (${seconds.toFixed(1)} s, ${size} MB)\ncover: ${cover}\n${notes.join('\n')}`);
    return 0;
  } finally {
    await browser?.close();
    site?.close();
    if (tmpWeb) rmSync(tmpWeb, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().then((c) => process.exit(c), (e) => { console.error(e.message || e); process.exit(1); });
}
