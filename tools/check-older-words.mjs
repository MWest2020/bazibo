#!/usr/bin/env node
// Checks the spelling of the older children's words (web/games/letters/older.js): Dutch against the
// OpenTaal word list, English against 12dicts (2of4brif, British), the same pinned lists in
// ~/.cache/bazibo-words/ as tools/gen-word-pairs.mjs (a tool only, never vendored or served).
// Run it after adding a word: `node tools/check-older-words.mjs`. The other rules (length, a-z, no
// lange ij, the blocklist forwards and backwards) are in tests/words.test.js, which runs in CI.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { OLDER_WORDS } from '../web/games/letters/older.js';

const CACHE = join(homedir(), '.cache', 'bazibo-words');
const SOURCES = {
  opentaal: {
    url: 'https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/b250510dda431785f962019167d1415198ff3905/wordlist.txt',
    file: 'opentaal-wordlist-b250510.txt',
    sha256: '12e5fb5e3c73840b583b30016926d1f63a75e9bf1652a3a6634b2ba7c49ad7be',
  },
  twelvedicts: {
    url: 'https://downloads.sourceforge.net/wordlist/12dicts-6.0.2.zip',
    file: '12dicts-6.0.2.zip',
    sha256: '64ac1d35acb66b550c7ebc56e080b62e0bad8f5984d72059dc2e05ac48780e52',
  },
};

function fetchPinned({ url, file, sha256 }) {
  mkdirSync(CACHE, { recursive: true });
  const path = join(CACHE, file);
  if (!existsSync(path)) execFileSync('curl', ['-sSfL', '-m', '120', '-o', path, url], { stdio: 'inherit' });
  const got = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (got !== sha256) throw new Error(`${file}: sha256 ${got}, expected ${sha256}`);
  return path;
}

const nl = new Set(readFileSync(fetchPinned(SOURCES.opentaal), 'utf8').split('\n').map((w) => w.trim()));
const zip = fetchPinned(SOURCES.twelvedicts);
const dir = join(CACHE, '12dicts-6.0.2');
if (!existsSync(dir)) execFileSync('unzip', ['-q', '-o', zip, '-d', dir]);
const en = new Set(readFileSync(join(dir, 'International/2of4brif.txt'), 'latin1').split(/\r?\n/).map((w) => w.trim()));

const problems = [];
for (const [id, nlWord, enWord] of OLDER_WORDS) {
  if (!nl.has(nlWord)) problems.push(`${id}: nl "${nlWord}" is not in the OpenTaal list`);
  if (!en.has(enWord)) problems.push(`${id}: en "${enWord}" is not in 12dicts' British list`);
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`older words: all ${OLDER_WORDS.length} spelled as OpenTaal and 12dicts have them`);
