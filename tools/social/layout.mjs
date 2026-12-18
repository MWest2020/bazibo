// The Bazibo Instagram style as HTML (from the style kit Mark liked on 2 Dec 2026): 1080x1350
// posts on paper (cream) or ink, the header (the mark, the wordmark and a coloured tag), 84 px
// side margins, Fredoka for headings and Nunito for text, a cut-paper colour block behind the
// phone, and the footer "bazibo.nl · vanaf 3 jaar · zonder reclame". Pure: it only builds strings, so
// tests/social.test.js checks it without a browser; tools/social/social.mjs renders it.
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const tokens = JSON.parse(readFileSync(new URL('../../design/brand/tokens.json', import.meta.url), 'utf8'));
const G = tokens.color.groups;

export const W = 1080;
export const H = 1350;
export const MARGIN = 84;

// brand colours from design/brand/tokens.json; the deep ink, the light "neon" accents for text on
// ink and the soft text colours on ink are the kit's own
export const C = {
  base: tokens.color.base, ink: tokens.color.ink, inkSoft: tokens.color['ink-soft'], brand: tokens.color.brand,
  inkDeep: '#1d1a47',
  learning: G.learning.accent, puzzles: G.puzzles.accent, board: G.board.accent, creative: G.creative.accent, action: G.action.accent,
  learningN: '#e9b43f', puzzlesN: '#4cc0b4', boardN: '#f08a5e', creativeN: '#ef84b6', actionN: '#74b4ea',
  // Boekenplank (Verhalen) is no group of the logo's ring: the brand's purple, as on the home screen
  books: tokens.color.brand, booksN: '#a79ef0',
};
export const GROUP_IDS = ['learning', 'puzzles', 'board', 'creative', 'action'];

const fileUrl = (p) => pathToFileURL(p).href;
export const ASSETS = {
  mark: fileUrl(ROOT + 'design/brand/logo/mark.svg'),
  wordmark: fileUrl(ROOT + 'design/brand/logo/wordmark.svg'),
  wordmarkDark: fileUrl(ROOT + 'design/brand/logo/wordmark-dark.svg'),
  fredoka: fileUrl(ROOT + 'tools/social/fonts/Fredoka.ttf'),
  nunito: fileUrl(ROOT + 'web/fonts/bazibo-sans.woff2'),
};

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// escaped text that keeps the soft hyphens of the game names (Picture­doku) as break points
const txt = (s) => esc(s).replace(/­/g, '&shy;');

export const CSS = `
@font-face { font-family: "Fredoka"; src: url("${ASSETS.fredoka}"); font-weight: 300 700; font-stretch: 75% 125%; }
@font-face { font-family: "Nunito"; src: url("${ASSETS.nunito}"); font-weight: 400 900; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: ${C.base}; }
body { font-family: "Nunito", sans-serif; color: ${C.ink}; -webkit-font-smoothing: antialiased; }
.post { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; padding: 76px ${MARGIN}px 70px; display: flex; flex-direction: column; background: ${C.base}; }
.post.dark { background: ${C.ink}; color: ${C.base}; }
.hdr { display: flex; align-items: center; gap: 16px; height: 64px; position: relative; z-index: 3; }
.hdr .mk { height: 64px; }
.hdr .wm { height: 44px; margin-top: 4px; }
.tag { margin-left: auto; font: 600 30px/1 "Fredoka"; padding: 14px 26px 15px; border-radius: 999px; color: #fff; letter-spacing: .3px; }
.main { flex: 1; position: relative; display: flex; flex-direction: column; z-index: 2; min-height: 0; }
.ftr { display: flex; align-items: baseline; justify-content: space-between; height: 44px; position: relative; z-index: 3; }
.ftr .url { font: 600 34px/1 "Fredoka"; }
.ftr .promise { font: 700 26px/1 "Nunito"; color: ${C.inkSoft}; }
.dark .ftr .promise { color: #c9c4ef; }
h1 { font: 600 82px/1.04 "Fredoka"; letter-spacing: -0.5px; text-wrap: balance; }
h1.m { font-size: 72px; }
h1.s { font-size: 62px; }
.lead { font: 600 34px/1.35 "Nunito"; color: ${C.inkSoft}; }
.dark .lead { color: #dcd8f6; }
.scrap { position: absolute; z-index: 1; }
.phone { position: relative; border-radius: 58px; background: ${C.inkDeep}; padding: 14px; box-shadow: 0 30px 60px rgba(29,26,71,.28); }
.dark .phone { box-shadow: 0 30px 70px rgba(0,0,0,.45); background: #121033; }
.crop { position: relative; overflow: hidden; }
.crop img { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.cols { display: flex; gap: 44px; margin-top: 40px; height: 100%; }
.cols .text { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.cols .side { position: relative; flex: none; width: 430px; margin-top: 6px; }
`;

// a cut-paper scrap: five or six scissor cuts, no two edges parallel (like the logo)
const SCRAPS = ['2,7 96,0 100,84 61,100 0,93', '5,0 100,6 95,100 30,96 0,80', '0,10 70,0 100,14 97,100 4,95', '3,3 92,0 100,62 88,100 0,97'];
export function scrap(color, { left, top, width, height, v = 0, rot = 0 }) {
  return `<svg class="scrap" style="left:${left}px;top:${top}px;width:${width}px;height:${height}px;transform:rotate(${rot}deg)" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="${SCRAPS[v % SCRAPS.length]}" fill="${color}"/></svg>`;
}

// a phone screenshot (390x844 at 3x: 1170 x 2532) in a phone frame, shown `width` wide
const SHOT_W = 1170;
const SHOT_H = 2532;
export function phone(src, width) {
  const s = width / SHOT_W;
  return `<div class="phone"><div class="crop" style="width:${width}px;height:${Math.round(SHOT_H * s)}px;border-radius:45px"><img src="${esc(src)}" style="width:${SHOT_W}px;transform:scale(${s})"></div></div>`;
}

const arrow = (color) => `<svg width="34" height="24" viewBox="0 0 34 24" style="vertical-align:-2px;margin-left:6px"><path d="M2 12h28M20 3l10 9-10 9" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const hdr = (dark, tag, tagColor) => `<div class="hdr"><img class="mk" src="${ASSETS.mark}"><img class="wm" src="${dark ? ASSETS.wordmarkDark : ASSETS.wordmark}">${tag ? `<span class="tag" style="background:${tagColor}">${txt(tag)}</span>` : ''}</div>`;
export const FOOTER_URL = 'bazibo.nl';
export const FOOTER_PROMISE = 'vanaf 3 jaar · zonder reclame';
export const ftr = () => `<div class="ftr"><span class="url">${FOOTER_URL}</span><span class="promise">${FOOTER_PROMISE}</span></div>`;
export const post = (dark, tag, tagColor, body) => `<div class="post${dark ? ' dark' : ''}">${hdr(dark, tag, tagColor)}<div class="main">${body}</div>${ftr()}</div>`;

// a heading size that keeps long titles inside the text column (430 px of phone beside it)
export const titleClass = (title) => (String(title).length > 34 ? 's' : 'm');

const phoneSide = (src, color, v, rot) => `<div class="side">
        ${scrap(color, { left: -40, top: 60, width: 500, height: 860, v, rot })}
        <div style="position:relative;z-index:2">${phone(src, 402)}</div>
      </div>`;

const chip = (game, dark) => `<div style="display:flex;align-items:center;gap:18px"><div style="width:96px;height:96px;border-radius:26px;overflow:hidden;background:#fff;flex:none">${game.tile ? `<img src="${esc(game.tile)}" style="width:96px;height:96px;object-fit:cover;display:block">` : ''}</div><div style="font:600 40px/1.05 Fredoka;color:${dark ? C[game.group + 'N'] : C[game.group]}">${txt(game.name)}</div></div>`;

const COUNT = { 2: 'beide', 3: 'alle drie' };

/**
 * The slides of one update. `u`: { title, tag, tagColor, dark, lead, games: [{ id, name, group,
 * text, phone, tile }] } with 1 to 3 games. One game: one post (the title, the lead or the game's
 * text, the phone). Two or three: a carousel, the cover (title, a chip per game, the first game's
 * phone) and then one slide per further game (its name, its text, its phone).
 * Returns [{ key: 'a'|'b'|'c', html }].
 */
export function slides(u) {
  const { games, dark, tag, tagColor } = u;
  if (!games.length || games.length > 3) throw new Error('an update shows 1 to 3 games');
  const head = (title, color) => `<h1 class="${titleClass(title)}"${color ? ` style="color:${color}"` : ''}>${txt(title)}</h1>`;
  if (games.length === 1) {
    const g = games[0];
    const lead = u.lead || g.text;
    return [{ key: 'a', html: post(dark, tag, tagColor, `
    <div class="cols">
      <div class="text">
        ${head(u.title)}
        ${lead ? `<p class="lead" style="margin-top:34px;font-size:32px">${txt(lead)}</p>` : ''}
      </div>
      ${phoneSide(g.phone, C[g.group], 3, 2)}
    </div>`) }];
  }
  const swipe = `Swipe voor ${COUNT[games.length]}`;
  const out = [{ key: 'a', html: post(dark, tag, tagColor, `
    <div class="cols">
      <div class="text">
        ${head(u.title)}
        ${u.lead ? `<p class="lead" style="margin-top:28px;font-size:30px">${txt(u.lead)}</p>` : ''}
        <div style="display:flex;flex-direction:column;gap:26px;margin-top:52px">
          ${games.map((g) => chip(g, dark)).join('\n          ')}
        </div>
        <p class="lead" style="margin-top:auto;margin-bottom:46px;font-size:30px">${swipe}${arrow(dark ? '#dcd8f6' : C.inkSoft)}</p>
      </div>
      ${phoneSide(games[0].phone, C[games[0].group], 0, 3)}
    </div>`) }];
  games.slice(1).forEach((g, i) => {
    out.push({ key: 'bc'[i], html: post(dark, tag, tagColor, `
    <div class="cols">
      <div class="text">
        ${head(g.name, dark ? C[g.group + 'N'] : null)}
        ${g.text ? `<p class="lead" style="margin-top:34px;font-size:32px">${txt(g.text)}</p>` : ''}
      </div>
      ${phoneSide(g.phone, C[g.group], i + 1, -2)}
    </div>`) });
  });
  return out;
}

/** A whole page for the renderer. */
export const page = (body) => `<!doctype html><html lang="nl"><meta charset="utf-8"><style>${CSS}</style>${body}</html>`;

// run in the page after rendering: what sticks out of its box (text too long for the slide)
export const OVERFLOW_CHECK = `(() => {
  const out = [];
  const main = document.querySelector('.main');
  if (main && main.scrollHeight > main.clientHeight + 1) out.push('the text and pictures are taller than the slide');
  const text = document.querySelector('.cols .text');
  if (text && text.scrollHeight > text.clientHeight + 1) out.push('the text column runs over');
  for (const el of document.querySelectorAll('.cols .text > *')) {
    if (el.scrollWidth > el.clientWidth + 1) out.push('a word is wider than the column: ' + el.textContent.trim().slice(0, 40));
  }
  return out;
})()`;
