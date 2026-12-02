#!/usr/bin/env node
// One Instagram post (or a carousel of 2-3) for an update of Bazibo, in the style of the kit Mark
// liked on 2 Dec 2026, with a draft caption. How and when: docs/how-to/social-post.md.
//
//   npm run social -- --update treintje-hekjes --games treintje --title "Treintje heeft hekjes" --tag Verbeterd
//
// Writes tools/social/out/<slug>/ (gitignored): the images (1080x1350), shots/ (the screenshots)
// and caption.md (caption, hashtags, alt text per image, the content checks). Mark posts by hand.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { C, GROUP_IDS, H, OVERFLOW_CHECK, ROOT, W, page, slides } from './layout.mjs';
import { captionMarkdown, cleanText, lint, loadGames } from './caption.mjs';

export const DEFAULT_BASE = 'https://bazibo-accept.pages.dev';
const USAGE = `npm run social -- --update <slug> --games <id>[,<id>,<id>] --title "<kop>" [options]

  --update <slug>     name of this update, also the output folder (a-z, 0-9, -)
  --games a,b,c       1 to 3 game ids (folders in web/games/); 1 = one post, 2-3 = a carousel
  --title "…"         the heading on the first image and the first line of the caption
  --tag "…"           the coloured label in the header (default: Nieuw)
  --note "…"          one line for parents on what changed (under the title and in the caption)
  --desc id="…"       replace a game's description from its strings (repeatable)
  --hashtags a,b      extra hashtags (the tool picks 5-10 in all)
  --theme ink|cream   the background; default: the opposite of the last update, so the grid alternates
  --tag-color <group> learning, puzzles, board, creative or action (default: Nieuw pink, else the first game's)
  --base <url>        site to shoot (default ${DEFAULT_BASE})
  --free              shoot the free web version (default: as the full version, so no padlocks show)
  --no-shoot          reuse the screenshots already in the output folder
  --out <dir>         output root (default tools/social/out)`;

export function parseCli(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      update: { type: 'string' }, games: { type: 'string' }, title: { type: 'string' }, tag: { type: 'string', default: 'Nieuw' },
      note: { type: 'string' }, desc: { type: 'string', multiple: true, default: [] }, hashtags: { type: 'string', default: '' },
      theme: { type: 'string', default: 'auto' }, 'tag-color': { type: 'string' }, base: { type: 'string', default: DEFAULT_BASE },
      'no-shoot': { type: 'boolean', default: false }, free: { type: 'boolean', default: false }, out: { type: 'string' }, help: { type: 'boolean', short: 'h', default: false },
    },
  });
  if (values.help) return { help: true };
  const fail = (m) => { throw new Error(`${m}\n\n${USAGE}`); };
  if (!values.update || !/^[a-z0-9][a-z0-9-]*$/.test(values.update)) fail('--update <slug> is needed: lower case letters, digits and -');
  const games = (values.games || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (games.length < 1 || games.length > 3) fail('--games takes 1 to 3 game ids');
  if (new Set(games).size !== games.length) fail('--games names a game twice');
  if (!values.title) fail('--title is needed');
  if (!['auto', 'ink', 'cream'].includes(values.theme)) fail('--theme is ink, cream or auto');
  if (values['tag-color'] && !GROUP_IDS.includes(values['tag-color'])) fail(`--tag-color is one of ${GROUP_IDS.join(', ')}`);
  const desc = {};
  for (const d of values.desc) {
    const m = /^([a-z0-9-]+)=(.+)$/s.exec(d);
    if (!m || !games.includes(m[1])) fail(`--desc wants <id>="text" for one of --games, got ${JSON.stringify(d)}`);
    desc[m[1]] = m[2].trim();
  }
  let base;
  try { base = new URL(values.base).href; } catch { fail(`--base is not a URL: ${values.base}`); }
  return {
    slug: values.update, games, title: values.title.trim(), tag: values.tag.trim(), note: values.note?.trim() || '', desc,
    extraTags: values.hashtags.split(',').map((s) => s.trim()).filter(Boolean), theme: values.theme,
    tagColor: values['tag-color'], base, shoot: !values['no-shoot'], free: values.free, out: resolve(values.out || join(ROOT, 'tools/social/out')),
  };
}

/** ink or cream: the opposite of the newest other update in `outRoot`, so the feed alternates. */
export function pickTheme(outRoot, slug, asked) {
  if (asked !== 'auto') return asked;
  const read = (d) => { try { return JSON.parse(readFileSync(join(outRoot, d, 'post.json'), 'utf8')); } catch { return null; } };
  const mine = read(slug);
  if (mine?.theme) return mine.theme;
  const last = (existsSync(outRoot) ? readdirSync(outRoot) : []).filter((d) => d !== slug).map(read).filter((p) => p?.theme && p.made)
    .sort((a, b) => b.made.localeCompare(a.made))[0];
  // the kit's last post (Afval sorteren) was cream, so the first update is ink
  return last ? (last.theme === 'ink' ? 'cream' : 'ink') : 'ink';
}

export const tagColorFor = (tag, games, asked) => C[asked || (/^nieuw$/i.test(tag) ? 'creative' : games[0].group)];

async function main() {
  let opt;
  try { opt = parseCli(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(2); }
  if (opt.help) { console.log(USAGE); return; }
  const dir = join(opt.out, opt.slug);
  const shotsDir = join(dir, 'shots');
  mkdirSync(dir, { recursive: true });

  const games = await loadGames(opt.games);
  for (const g of games) if (opt.desc[g.id]) g.text = cleanText(opt.desc[g.id]);

  const { launch } = await import('./browser.mjs');
  const browser = await launch(['--allow-file-access-from-files']);
  const warnings = [];
  try {
    if (opt.shoot) {
      const { shoot } = await import('./shoot.mjs');
      console.log(`shooting ${opt.games.join(', ')} on ${opt.base} ...`);
      const { shots, errors } = await shoot(browser, opt.base, opt.games, shotsDir, { free: opt.free });
      warnings.push(...errors.map((e) => `shoot: ${e}`));
      for (const g of games) Object.assign(g, shots[g.id]);
    } else {
      for (const g of games) {
        const play = join(shotsDir, `${g.id}-play.png`);
        Object.assign(g, { phone: existsSync(play) ? play : join(shotsDir, `${g.id}-menu.png`), tile: join(shotsDir, `tile-${g.id}.png`) });
      }
    }
    for (const g of games) {
      if (!existsSync(g.phone)) throw new Error(`no screenshot for ${g.id} in ${shotsDir}`);
      g.phone = pathToFileURL(g.phone).href;
      g.tile = existsSync(g.tile) ? pathToFileURL(g.tile).href : '';
    }

    const theme = pickTheme(opt.out, opt.slug, opt.theme);
    const dark = theme === 'ink';
    const list = slides({ title: opt.title, tag: opt.tag, tagColor: tagColorFor(opt.tag, games, opt.tagColor), dark, lead: opt.note, games });
    const files = list.map((s) => (list.length === 1 ? `${opt.slug}.png` : `${opt.slug}-${s.key}.png`));
    const own = new RegExp(`^${opt.slug}(-[abc])?\\.png$`);
    for (const f of readdirSync(dir)) if (own.test(f)) rmSync(join(dir, f)); // no stale slides from an earlier run (only our own files)

    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    const tmp = join(dir, '.slide.html');
    for (let i = 0; i < list.length; i++) {
      writeFileSync(tmp, page(list[i].html));
      await pg.goto(pathToFileURL(tmp).href);
      await pg.evaluate(() => document.fonts.ready);
      await pg.evaluate(() => Promise.all([...document.images].map((im) => im.decode().catch(() => {}))));
      await pg.waitForTimeout(150);
      for (const w of await pg.evaluate(OVERFLOW_CHECK)) warnings.push(`${files[i]}: ${w} (shorten --title, --note or --desc)`);
      await pg.screenshot({ path: join(dir, files[i]), clip: { x: 0, y: 0, width: W, height: H } });
    }
    rmSync(tmp, { force: true });
    await ctx.close();

    const date = new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD, local
    const { md, warnings: rules } = captionMarkdown({ slug: opt.slug, title: opt.title, note: opt.note, games, dark, files, base: opt.base, date, extraTags: opt.extraTags });
    warnings.push(...rules.map((r) => `caption: ${r}`), ...lint(opt.title).map((r) => `title: ${r}`));
    writeFileSync(join(dir, 'caption.md'), md);
    writeFileSync(join(dir, 'post.json'), JSON.stringify({ slug: opt.slug, theme, games: opt.games, title: opt.title, tag: opt.tag, base: opt.base, files, made: new Date().toISOString() }, null, 2) + '\n');

    console.log(`\n${list.length === 1 ? 'one post' : `carousel of ${list.length}`} (${theme}) in ${dir}`);
    for (const f of [...files, 'caption.md']) console.log(`  ${join(dir, f)}`);
    if (warnings.length) console.log('\ncheck:\n' + warnings.map((w) => `  - ${w}`).join('\n'));
  } finally {
    await browser.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => { console.error(e.message || e); process.exit(1); });
}
