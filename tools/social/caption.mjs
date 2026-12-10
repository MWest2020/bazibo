// The words of a social post: each game's name, group and a short description from its own
// meta.js and strings.js, the Dutch caption from a small template, 5-10 hashtags, alt text per
// image, and a check against the content rules (docs/how-to/social-post.md). Pure apart from
// loadGames(), which imports the games' files; tests/social.test.js checks the rest.
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ROOT, FOOTER_PROMISE } from './layout.mjs';

export const GROUP_NAMES = { learning: 'Leren', books: 'Boekenplank', puzzles: 'Puzzels', board: 'Bordspellen', creative: 'Creatief', action: 'Actie' };

// first one that exists wins: the how-to card (then any other how-to text, then the game's lead line)
const DESC_KEYS = (id) => [`${id}.how`, `${id}.how.a3`, `${id}.how.t1`, `${id}.how.free`];
export const MAX_DESC = 260;

/** Clean a strings.js text for a caption: no {placeholders}, no exclamation marks, at most MAX_DESC. */
export function cleanText(s) {
  if (!s) return '';
  const sentences = String(s).replace(/­/g, '').replace(/\s+/g, ' ').trim()
    .split(/(?<=[.!?])\s+/)
    .filter((x) => x && !/[{}]/.test(x))
    .map((x) => x.replace(/!+/g, '.').replace(/\.\.+$/, '.'));
  let out = '';
  for (const x of sentences) {
    const next = out ? `${out} ${x}` : x;
    if (next.length > MAX_DESC && out) break;
    out = next;
  }
  if (out.length > MAX_DESC) out = out.slice(0, MAX_DESC - 1).replace(/\s+\S*$/, '') + '…';
  return out && !/[.?…]$/.test(out) ? out + '.' : out;
}

/** The description of game `id` from its Dutch strings (`nl`: key -> text), '' when it has none. */
export function describe(id, nl) {
  for (const k of DESC_KEYS(id)) if (nl[k]) { const t = cleanText(nl[k]); if (t) return t; }
  const how = Object.keys(nl).filter((k) => k.startsWith(`${id}.how.`)); // in the order the game lists them
  for (const k of how) { const t = cleanText(nl[k]); if (t) return t; }
  return nl[`${id}.lead`] ? cleanText(nl[`${id}.lead`]) : '';
}

/** Name, group and description of each game, from web/games/<id>/meta.js and strings.js. */
export async function loadGames(ids) {
  const { allStrings } = await import(pathToFileURL(ROOT + 'web/js/i18n.js').href);
  const out = [];
  for (const id of ids) {
    const dir = ROOT + `web/games/${id}/`;
    if (!/^[a-z0-9-]+$/.test(id) || !existsSync(dir + 'meta.js')) throw new Error(`no game "${id}" in web/games/`);
    const { meta } = await import(pathToFileURL(dir + 'meta.js').href);
    await import(pathToFileURL(dir + 'strings.js').href);
    const nl = allStrings().nl;
    const name = (nl[meta.titleKey] || id).replace(/‑/g, '-');
    out.push({ id, name, group: meta.group, text: describe(id, nl) });
  }
  return out;
}

// hashtags: Bazibo's own first, then per group, then the general ones until there are enough
const BASE_TAGS = ['#bazibo', '#leerspelletjes'];
const GROUP_TAGS = {
  learning: ['#spelenderwijsleren', '#educatieveapp'],
  puzzles: ['#denkspelletjes', '#puzzelen', '#logischdenken'],
  board: ['#bordspellen', '#spelletjesvoorkinderen'],
  creative: ['#creatief', '#muziekvoorkinderen'],
  action: ['#bewegen', '#binnenspelen'],
};
const FILL_TAGS = ['#kinderspelletjes', '#kleuters', '#zonderreclame', '#spelenderwijsleren', '#educatieveapp'];

/** 5 to 10 hashtags for these groups, plus `extra` (with or without #), no doubles. */
export function hashtags(groups, extra = []) {
  const norm = (t) => '#' + String(t).trim().replace(/^#+/, '').toLowerCase().replace(/[^\p{L}\p{N}_]/gu, '');
  const want = [...BASE_TAGS, ...extra.map(norm), ...groups.flatMap((g) => GROUP_TAGS[g] || []), ...FILL_TAGS];
  const out = [];
  for (const t of want) if (t.length > 1 && !out.includes(t)) out.push(t);
  return out.slice(0, 10);
}

const NUM = { 2: 'beide', 3: 'alle drie' };
export const plain = (s) => String(s).replace(/\u00ad/g, '');
const endSentence = (s) => (/[.?…:]$/.test(s.trim()) ? s.trim() : s.trim() + '.');

/** The caption: the title, the note, a line per game, where to play, the hashtags. */
export function captionText({ title, note, games, tags }) {
  const parts = [endSentence(title)];
  if (note) parts.push(endSentence(note));
  const lines = games.filter((g) => g.text).map((g) => `${plain(g.name)}: ${g.text}`);
  if (lines.length) parts.push(lines.join('\n\n'));
  parts.push(games.length > 1 ? `Swipe voor ${NUM[games.length]}, en speel gratis op bazibo.nl.` : 'Speel gratis op bazibo.nl.');
  parts.push(tags.join(' '));
  return parts.join('\n\n');
}

/** Alt text per image, in the order of the slides (see layout.mjs slides()). */
export function altTexts({ title, note, games: shown, dark }) {
  const games = shown.map((g) => ({ ...g, name: plain(g.name) }));
  const bg = dark ? 'Donkerblauwe afbeelding' : 'Crèmekleurige afbeelding';
  const shot = (g) => `een telefoon met een schermafbeelding van ${g.name} in de Bazibo-app`;
  const foot = `Onderaan: bazibo.nl, ${FOOTER_PROMISE.replace(' · ', ', ')}.`;
  if (games.length === 1) {
    const g = games[0];
    const lead = note || g.text;
    return [`${bg} met de kop ${endSentence(title)}${lead ? ` Daaronder: ${endSentence(lead)}` : ''} Rechts ${shot(g)}. ${foot}`];
  }
  const names = games.map((g) => g.name);
  const list = names.slice(0, -1).join(', ') + ' en ' + names[names.length - 1];
  return [
    `${bg} met de kop ${endSentence(title)}${note ? ` ${endSentence(note)}` : ''} Daaronder de speltegels van ${list}. Rechts ${shot(games[0])}. ${foot}`,
    ...games.slice(1).map((g) => `${bg} met de kop ${g.name}.${g.text ? ` ${g.text}` : ''} Rechts ${shot(g)}. ${foot}`),
  ];
}

// the content rules (docs/how-to/social-post.md): talk to parents, no hype, no pressure to buy
const LINT = [
  [/!/, 'an exclamation mark (calm, no hype)'],
  [/€|\bprijs\b|\bkopen\b|\bkoop\b|\bbestel/i, 'price or buying (no pressure to buy; the price lives in the "Voor ouders" post only)'],
  [/\b(nu|snel|vandaag nog)\s+(downloaden|installeren|spelen)\b|\bniet missen\b|\bop=op\b|\bbeperkte tijd\b/i, 'urgency (no pressure)'],
  [/\b(beste|geweldig\w*|super\w*|fantastisch\w*|ongelooflijk\w*|mega|wauw)\b/i, 'hype words'],
  [/\p{Extended_Pictographic}/u, 'emoji (keep it plain)'],
];
/** Content-rule warnings for a caption or slide text. */
export function lint(text) {
  return LINT.filter(([re]) => re.test(text)).map(([, why]) => why);
}

/** caption.md: the draft Mark copies from, with the images, caption, alt text and the checks. */
export function captionMarkdown({ slug, title, note, games: shown, dark, files, base, date, extraTags = [] }) {
  const games = shown.map((g) => ({ ...g, name: plain(g.name) })); // no soft hyphens in pasted text
  const tags = hashtags([...new Set(games.map((g) => g.group))], extraTags);
  const caption = captionText({ title, note, games, tags });
  const alts = altTexts({ title, note, games, dark });
  const warnings = [...new Set([caption, ...alts].flatMap(lint))];
  const missing = games.filter((g) => !g.text).map((g) => g.name);
  const fence = (s) => '```text\n' + s + '\n```';
  const md = [
    `# ${title}`,
    '',
    `Draft for Instagram (\`${slug}\`, ${date}). Screenshots from ${base}. Games: ${games.map((g) => `${g.name} (${GROUP_NAMES[g.group] || g.group})`).join(', ')}.`,
    '',
    files.length > 1 ? `Carousel of ${files.length}, in this order: ${files.map((f) => `\`${f}\``).join(', ')}.` : `One image: \`${files[0]}\`.`,
    '',
    '## Caption',
    '',
    fence(caption),
    '',
    '## Alt text',
    '',
    ...alts.flatMap((a, i) => [`${files.length > 1 ? `Image ${'abc'[i]}` : 'Image'} (\`${files[i]}\`):`, '', fence(a), '']),
    '## Before posting',
    '',
    '- [ ] It talks to parents, calmly: what the child does and learns. No hype, no pressure to buy.',
    '- [ ] Only Bazibo\'s own art and real screenshots of the app. Never real children.',
    '- [ ] The game names are as the app shows them; the text fits what is live on bazibo.nl.',
    '- [ ] Posted by hand in the Instagram app (no API).',
    '',
  ];
  if (missing.length) md.push(`**To fill in:** no description found in the strings of ${missing.join(', ')}; add one with \`--desc <id>="…"\` or write it in the caption.`, '');
  if (warnings.length) md.push('**Check:** ' + warnings.join('; ') + '.', '');
  return { md: md.join('\n'), caption, alts, tags, warnings };
}
