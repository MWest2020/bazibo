// Screenshots of the named games on a Bazibo site (default the acceptance site,
// https://bazibo-accept.pages.dev) at phone size: 390x844 at 3x, so 1170x2532. For every game its
// home tile (for the carousel's chips) and one play screen. Games with a scene below are played a
// little first (with the ?test hooks, window.__bubbels.<id>); any other game gets its menu and, when
// a free choice opens a screen, that screen. A few page loads per update, never a loop, and never
// bazibo.nl unless asked with --base.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const wait = (page, ms) => page.waitForTimeout(ms);

// A stand-in for the app's store plugin that says the full version is owned (as in tests/smoke.py),
// so no locked choice and no padlock shows in a screenshot. Nothing is bought; --free leaves it out.
export const OWNED_APP = `
window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {} };
window.CdvPurchase = { LogLevel: {WARNING: 1}, Platform: {GOOGLE_PLAY: 'gp', APPLE_APPSTORE: 'as'},
  ProductType: {NON_CONSUMABLE: 'nc'}, ErrorCode: {PAYMENT_CANCELLED: 1},
  store: { verbosity: 0, register() {}, when() { const o = { approved: () => o, finished: () => o, receiptUpdated: () => o }; return o; },
    initialize: async () => [], owned: () => true, get: () => ({ pricing: { price: '1' }, getOffer: () => ({}) }),
    order: async () => null, restorePurchases: async () => null } };
`;

async function closeCard(page) {
  for (let i = 0; i < 3; i++) {
    const open = await page.evaluate(() => !document.querySelector('#overlay')?.hidden);
    if (!open) return;
    await page.click('#ov-buttons button').catch(() => {});
    await wait(page, 300);
  }
}

const screenId = (page) => page.evaluate(() => document.querySelector('.screen.active')?.id || '');

// Per game: play a little, take shots, return the file of the one to show on the phone.
// `ctx`: { page, H (evaluate), shot (name -> path), open }.
export const SCENES = {
  async treintje({ page, H, shot }) {
    await page.locator("#treintje-menu .tj-age[data-age='a3']").tap(); await wait(page, 500); await closeCard(page);
    await wait(page, 500);
    const st = await H('window.__bubbels.treintje.state()');
    const cells = st.solution.slice(0, Math.max(3, Math.ceil(st.solution.length * 0.6)));
    const at = (i) => H(`window.__bubbels.treintje.at(${i})`);
    let [x, y] = await at(cells[0]);
    await page.mouse.move(x, y); await page.mouse.down();
    for (const c of cells.slice(1)) {
      const [x1, y1] = await at(c);
      for (let k = 1; k <= 5; k++) await page.mouse.move(x + ((x1 - x) * k) / 5, y + ((y1 - y) * k) / 5);
      [x, y] = [x1, y1];
    }
    await page.mouse.up(); await wait(page, 400);
    await page.screenshot({ path: shot('treintje-play') });
    return 'treintje-play';
  },
  async blokken({ page, H, shot }) {
    await H("window.__bubbels.blokken.start('a3', 7)"); await wait(page, 400); await closeCard(page);
    await wait(page, 800);
    const plan = [['left', 'left'], ['right', 'right', 'right'], [], ['turn', 'left', 'left', 'left']];
    for (const acts of plan) {
      for (const act of acts) { await page.locator(`#bk-pad [data-act='${act}']`).tap(); await wait(page, 150); }
      await page.locator("#bk-pad [data-act='drop']").tap(); await wait(page, 900);
      await closeCard(page);
    }
    await page.screenshot({ path: shot('blokken-play') });
    return 'blokken-play';
  },
  async mollen({ page, H, shot }) {
    await H("window.__bubbels.mollen.start('a3', 5)"); await wait(page, 400); await closeCard(page);
    await wait(page, 800);
    const st = await H('window.__bubbels.mollen.state()');
    const tapCell = async (i) => {
      const r = await page.evaluate((n) => { const b = document.querySelectorAll('#ml-board button')[n].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, i);
      await page.touchscreen.tap(r[0], r[1]); await wait(page, 400);
    };
    await tapCell(Math.floor(st.h / 2) * st.w + Math.floor(st.w / 2));
    for (let i = 0; i < 5; i++) {
      const nx = await H('window.__bubbels.mollen.next()');
      if (typeof nx !== 'number' || nx < 0) break;
      await tapCell(nx);
    }
    await page.screenshot({ path: shot('mollen-play') });
    return 'mollen-play';
  },
  async sps({ page, H, shot }) {
    await H("window.__bubbels.sps.start('otter', 3)"); await wait(page, 400); await closeCard(page);
    await wait(page, 600);
    await H("window.__bubbels.sps.force('schaar')");
    await page.locator("#sps-hands [data-hand='steen']").tap({ timeout: 5000 });
    for (let i = 0; i < 40 && await H('window.__bubbels.sps.state().busy'); i++) await wait(page, 200);
    await wait(page, 300);
    await page.screenshot({ path: shot('sps-play') });
    return 'sps-play';
  },
  async kralen({ page, H, shot }) {
    await H("window.__bubbels.kralen.start('t1-1')"); await wait(page, 400); await closeCard(page);
    await wait(page, 800);
    await page.screenshot({ path: shot('kralen-play') });
    return 'kralen-play';
  },
  async disco({ page, shot }) {
    await page.locator("#dc-songs .dc-song[data-song='blokjes']").tap(); await wait(page, 1600);
    await page.locator("#dc-moves .dc-move[data-move='jump']").tap(); await wait(page, 350);
    await page.locator('#dc-confetti-btn').tap().catch(() => {}); await wait(page, 300);
    await page.screenshot({ path: shot('disco-play') });
    return 'disco-play';
  },
  async dj({ page, shot }) {
    for (const [t, n] of [['beat', 1], ['bass', 2], ['melody', 1]]) {
      await page.locator(`#dj-deck .dj-pad[data-track='${t}'][data-n='${n}']`).tap().catch(() => {}); await wait(page, 300);
      await closeCard(page);
    }
    await wait(page, 800);
    await page.screenshot({ path: shot('dj-play') });
    return 'dj-play';
  },
  async beweeg({ page, shot }) {
    await page.locator('#beweeg-go').tap(); await wait(page, 600); await closeCard(page);
    await wait(page, 3500);
    await page.screenshot({ path: shot('beweeg-play') });
    return 'beweeg-play';
  },
  async afval({ page, H, shot }) {
    await page.locator("#afval-menu .level-cell[data-round='t1-1']").tap(); await wait(page, 600); await closeCard(page);
    await wait(page, 800);
    for (let i = 0; i < 3; i++) {
      let st = await H('window.__bubbels.afval.state()');
      if (st.waiting) { await H('window.__bubbels.afval.next()'); await wait(page, 600); st = await H('window.__bubbels.afval.state()'); }
      if (!st.bin || st.done) break;
      await page.locator(`#af-bins .af-bin[data-bin='${st.bin}']`).tap(); await wait(page, 2000);
    }
    await page.screenshot({ path: shot('afval-play') });
    return 'afval-play';
  },
};

// any other game: tap the first free level, else the first free option (a menu may have two
// levels, like Klok kijken's kinds and then its rounds), then its Play button if it has one
async function generic({ page, shot, id }) {
  const menu = await screenId(page);
  for (let i = 0; i < 3 && await screenId(page) === menu; i++) {
    const free = (sel) => page.locator(`.screen.active :is(${sel}):not(.locked):visible`).first();
    const pick = (await free('.level-cell').count()) ? free('.level-cell') : free('.option-card, .seg-card');
    if (!(await pick.count())) break;
    await pick.tap().catch(() => {}); await wait(page, 400);
    const play = page.locator('.screen.active .menu-actions button:visible').last();
    if (await screenId(page) === menu && await play.count()) { await play.tap().catch(() => {}); await wait(page, 500); }
    await closeCard(page); await wait(page, 600);
  }
  if (await screenId(page) === menu) return `${id}-menu`;
  await wait(page, 400);
  await page.screenshot({ path: shot(`${id}-play`) });
  return `${id}-play`;
}

/** Shoot `ids` from `base` into `dir`. Returns { shots: { [id]: { phone, tile } } (absolute paths), errors }. */
export async function shoot(browser, base, ids, dir, { free = false } = {}) {
  mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'nl-NL' });
  if (!free) await ctx.addInitScript(OWNED_APP);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).split('\n')[0]));
  const shot = (name) => join(dir, `${name}.png`);
  const H = (expr) => page.evaluate(expr);
  const home = async () => {
    await page.goto(new URL('index.html?test', base.endsWith('/') ? base : base + '/').href, { waitUntil: 'load' });
    await page.waitForSelector("html[data-ready='1']", { timeout: 30000 });
    await wait(page, 800);
  };
  const out = {};
  await home();
  for (const id of ids) {
    try {
      const tile = page.locator(`#tile-${id}`);
      await tile.scrollIntoViewIfNeeded({ timeout: 5000 }); await wait(page, 150);
      await tile.locator('.tile-art').screenshot({ path: shot(`tile-${id}`), timeout: 5000 });
    } catch {
      errors.push(`${id}: no home tile on ${base} (not live there yet?)`);
    }
  }
  for (const id of ids) {
    let phone;
    try {
      await home();
      await page.locator(`#tile-${id}`).scrollIntoViewIfNeeded();
      await page.locator(`#tile-${id}`).tap(); await wait(page, 700);
      await page.screenshot({ path: shot(`${id}-menu`) });
      phone = await (SCENES[id] || generic)({ page, H, shot, id });
    } catch (e) {
      errors.push(`${id}: ${e.message.split('\n')[0]} (the menu is shown instead)`);
      phone = `${id}-menu`;
    }
    out[id] = { phone: shot(phone), tile: shot(`tile-${id}`) };
  }
  writeFileSync(join(dir, 'errors.txt'), errors.join('\n') + (errors.length ? '\n' : ''));
  await ctx.close();
  return { shots: out, errors };
}
