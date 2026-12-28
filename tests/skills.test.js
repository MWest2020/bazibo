// Every game names what it practises (Mark's mail of 27 Dec 2026: "set up some rules/guidelines for all our bazibo
// games to have something of it, or when we exclude, do it for a reason"): its docs/games/<id>.md has one `## Skills`
// section with a **Primary:** and a **Secondary:** skill. When neither is an executive function skill (marked "(EF)"),
// an **EF:** line says why not, with one of the reasons of the guideline; when one is, there is no such line. The
// audit table in docs/reference/executive-function.md has one row per game with the same EF tags, so the overview
// stays true when a game changes. And the app never names a skill (the last test). The guideline:
// docs/reference/executive-function.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES } from '../web/js/games.js';
import { RELEASE } from '../web/js/release.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

// The four EF skills of the guideline and their tags in the audit table.
const EF_SKILLS = Object.freeze({
  'Working memory': 'WM',
  'Inhibitory control': 'IC',
  'Cognitive flexibility': 'CF',
  'Planning and problem solving': 'PL',
});
// The reasons a game may give for training no EF skill (the guideline's "When EF does not apply").
const EXCLUSIONS = Object.freeze(['creative', 'free play', 'calm', 'music', 'motor', 'luck', 'social-emotional', 'knowledge', 'reading']);

const ids = () => {
  const dirs = readdirSync(join(ROOT, 'web/games')).filter((d) => statSync(join(ROOT, 'web/games', d)).isDirectory());
  return [...new Set([...dirs, ...GAMES.map((g) => g.id)])].sort();
};

/** The `## Skills` section of a game page: its primary and secondary skill, their EF tags and the exclusion. */
function skillsOf(text) {
  const parts = text.replace(/```[\s\S]*?```/g, '').split(/^## /m).filter((p) => /^Skills\s*\n/.test(p));
  if (parts.length !== 1) return { error: `${parts.length} "## Skills" sections (want 1)` };
  const body = parts[0];
  const line = (key) => {
    const found = body.split('\n').filter((l) => l.startsWith(`- **${key}:** `));
    return found.length === 1 ? found[0].slice(`- **${key}:** `.length).trim() : (found.length ? null : undefined);
  };
  const out = { primary: line('Primary'), secondary: line('Secondary'), ef: line('EF') };
  if (out.primary === null || out.secondary === null || out.ef === null) return { error: 'a Primary, Secondary or EF line twice' };
  const tag = (s) => {
    const m = s && /^([^:(]+?) \(EF\):/.exec(s);
    if (!m) return null;
    return EF_SKILLS[m[1]] ?? `unknown EF skill "${m[1]}"`;
  };
  out.tags = [tag(out.primary), tag(out.secondary)].filter(Boolean);
  return out;
}

test('every game page names its primary and secondary skill, or says why EF does not apply', () => {
  const problems = [];
  for (const id of ids()) {
    const page = `docs/games/${id}.md`;
    const s = skillsOf(read(page));
    if (s.error) { problems.push(`${page}: ${s.error}`); continue; }
    for (const key of ['primary', 'secondary']) {
      if (!s[key]) problems.push(`${page}: no "- **${key[0].toUpperCase() + key.slice(1)}:** <skill>: <how>" line`);
      else if (!/^[^:]+: \S.{9,}/.test(s[key])) problems.push(`${page}: the ${key} line needs "<skill>: <how the game practises it>"`);
    }
    for (const t of s.tags) if (t.startsWith('unknown')) problems.push(`${page}: ${t}; the EF skills are ${Object.keys(EF_SKILLS).join(', ')}`);
    if (s.tags.length && s.ef) problems.push(`${page}: names an EF skill and also says EF is not trained`);
    if (!s.tags.length) {
      const m = s.ef && /^not trained \(([^)]+)\): (.+)$/.exec(s.ef);
      if (!m) problems.push(`${page}: no EF skill, so it needs "- **EF:** not trained (<reason>): <why>"`);
      else if (!EXCLUSIONS.includes(m[1])) problems.push(`${page}: "${m[1]}" is not a reason of the guideline (${EXCLUSIONS.join(', ')})`);
      else if (m[2].length < 20) problems.push(`${page}: say why in a sentence, not "${m[2]}"`);
    }
  }
  assert.deepEqual(problems, []);
});

test('the audit table of the guideline has one row per game with the same EF tags', () => {
  const guide = read('docs/reference/executive-function.md');
  const problems = [];
  for (const id of ids()) {
    const rows = guide.split('\n').filter((l) => l.startsWith('|') && l.includes(`](../games/${id}.md)`));
    if (rows.length !== 1) { problems.push(`${id}: ${rows.length} rows in the audit table (want 1)`); continue; }
    const cells = rows[0].split('|').slice(1, -1).map((c) => c.trim());
    const s = skillsOf(read(`docs/games/${id}.md`));
    if (s.error) continue; // reported by the test above
    const want = s.tags.length ? s.tags.join(', ') : `- (${/^not trained \(([^)]+)\)/.exec(s.ef ?? '')?.[1]})`;
    if (cells.at(-1) !== want) problems.push(`${id}: the table says "${cells.at(-1)}", the game page "${want}"`);
  }
  assert.deepEqual(problems, []);
});

// A skill that only a part behind its own flag practises (the proposals of #630: Eieren rapen's Wissel, Drumstel's
// Na-doen) says so on the game page ("(flag `eieren-wissel`, 'test')"), the flag exists, and while it is not live the
// audit table's row names it too, so the overview never counts a part players do not have as if they had it.
test('a skill from a part behind a flag names the flag; the flag exists; the audit row names it while it is not live', () => {
  const guide = read('docs/reference/executive-function.md');
  const problems = [];
  let flagged = 0;
  for (const id of ids()) {
    const s = skillsOf(read(`docs/games/${id}.md`));
    if (s.error) continue;
    for (const line of [s.primary, s.secondary]) {
      for (const [, flag] of String(line).matchAll(/\(flag `([a-z0-9-]+)`/g)) {
        flagged++;
        if (!Object.prototype.hasOwnProperty.call(RELEASE, flag)) { problems.push(`${id}: flag "${flag}" is not in RELEASE`); continue; }
        const row = guide.split('\n').find((l) => l.startsWith('|') && l.includes(`](../games/${id}.md)`)) || '';
        if (RELEASE[flag] !== true && !row.includes(`\`${flag}\``)) problems.push(`${id}: the audit row does not name \`${flag}\` (${RELEASE[flag]})`);
      }
    }
  }
  assert.ok(flagged >= 2, 'the two built proposals name their flags');
  assert.deepEqual(problems, []);
});

test('skillsOf reads a page as the guideline writes it', () => {
  const page = (lines) => `# X\n\nIntro.\n\n## Skills\n\nWhat it practises.\n\n${lines.join('\n')}\n\n## Saved\n`;
  const ok = skillsOf(page(['- **Primary:** Planning and problem solving (EF): plan the way first.', '- **Secondary:** Number sense: count the stops.']));
  assert.deepEqual(ok.tags, ['PL']);
  const off = skillsOf(page(['- **Primary:** Rhythm: play along.', '- **Secondary:** Listening: hear it first.', '- **EF:** not trained (music): it follows the glow.']));
  assert.deepEqual(off.tags, []);
  assert.match(off.ef, /^not trained \(music\)/);
  assert.match(skillsOf('# X\n\n## Saved\n').error, /0 "## Skills"/);
  assert.match(skillsOf(page(['- **Primary:** Memory (EF): oops.', '- **Secondary:** X: y.'])).tags[0], /^unknown/);
});

// Mark, 28 Dec 2026: "Niet direct noemen in de app. Kan bij de info over games op bazibo.nl, maar Bazibo zelf is voor de
// kinderen." The app (its strings in every language and index.html) and the store texts never name a skill; only
// bazibo.nl's parent pages may, through site facts (docs/reference/executive-function.md#not-in-the-app).
const SKILL_WORDS = [
  /execut\w* (function|functie|funktion)/i, /exekutive\w* Funktion/i, /fonctions? exécutives?/i, /funci[oó]n(es)? ejecutivas?/i,
  /exekutiv\w* funktion/i, /exekutivní funkc/i, /yürütücü işlev/i,
  /working memory/i, /werkgeheugen/i, /Arbeitsgedächtnis/i, /mémoire de travail/i, /memoria de trabajo/i, /arbetsminne/i,
  /pracovní paměť/i, /çalışma belleği/i,
  /inhibitory control/i, /impulse control/i, /impulscontrole/i, /Impulskontrolle/i, /inhibitie/i, /contrôle inhibiteur/i,
  /control inhibitorio/i, /impulskontroll/i,
  /cognitive flexibility/i, /cognitieve flexibiliteit/i, /kognitive Flexibilität/i, /flexibilité cognitive/i,
  /flexibilidad cognitiva/i, /kognitiv flexibilitet/i,
  /brain training/i, /hersentraining/i, /Gehirntraining/i, /Gehirnjogging/i,
];

test('the app and the store texts never name a skill', () => {
  const files = [
    'web/js/i18n.js', 'web/index.html',
    ...readdirSync(join(ROOT, 'web/games')).map((d) => `web/games/${d}/strings.js`).filter((p) => { try { return statSync(join(ROOT, p)).isFile(); } catch { return false; } }),
    ...readdirSync(join(ROOT, 'store')).filter((f) => /^listing.*\.md$/.test(f)).map((f) => `store/${f}`),
  ];
  assert.ok(files.length > 60, `only ${files.length} files to check`);
  const hits = [];
  for (const f of files) {
    const text = read(f);
    for (const re of SKILL_WORDS) {
      const m = re.exec(text);
      if (m) hits.push(`${f}: "${m[0]}"`);
    }
  }
  assert.deepEqual(hits, [], 'skills are named only on bazibo.nl\'s parent pages, never in the app or the store');
});
