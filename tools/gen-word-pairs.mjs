#!/usr/bin/env node
// Writes web/games/letters/pairs.js: for every word of the word bank (web/games/letters/bank.js),
// the other words a different letter in its gap would spell, so the word games never offer that
// letter ("kat": no m for "mat"; "k_t": no i, o or u for "kit", "kot", "kut"). Also checks the
// spelling of every word: Dutch against the OpenTaal word list (which follows the Woordenlijst, the
// Groene Boekje), English against SCOWL. A tool only: the lists are downloaded into
// ~/.cache/bazibo-words/ at a pinned version and checksum, never vendored or served.
//
//   node tools/gen-word-pairs.mjs           write pairs.js, fail on a word the lists do not know
//   node tools/gen-word-pairs.mjs --check   the same without writing (pairs.js must be current)
//
// Sources (credited in CREDITS.md and in the header of pairs.js):
//   OpenTaal, Nederlandse woordenlijst, github.com/OpenTaal/opentaal-wordlist, commit b250510,
//     Revised BSD License (chosen of BSD-3-Clause / CC BY 3.0)
//   SCOWL 2020.12.07 (Spell Checker Oriented Word Lists) by Kevin Atkinson, wordlist.aspell.net,
//     its own permissive licence (copyright notice kept)
// English alternatives come from the common words only (SCOWL size 50 and under), Dutch ones from
// the whole OpenTaal list (it has no sizes): more Dutch letters are left out than strictly needed,
// which is safe. Both get the rude words of BLOCKLIST on top, whatever the lists say.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BANK, BLOCKLIST, gapsOf, oddStart } from '../web/games/letters/bank.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'web/games/letters/pairs.js');
const CACHE = join(homedir(), '.cache', 'bazibo-words');
const SOURCES = {
  opentaal: {
    url: 'https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/b250510dda431785f962019167d1415198ff3905/wordlist.txt',
    file: 'opentaal-wordlist-b250510.txt',
    sha256: '12e5fb5e3c73840b583b30016926d1f63a75e9bf1652a3a6634b2ba7c49ad7be',
  },
  scowl: {
    url: 'https://downloads.sourceforge.net/wordlist/scowl-2020.12.07.tar.gz',
    file: 'scowl-2020.12.07.tar.gz',
    sha256: '5587667caa20c4891390c2d42dbb4d5c4c3f41bee77af1457ece3ba23fb859cc',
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

const plain = (w) => /^[a-z]+$/.test(w);

function dutch() {
  const text = readFileSync(fetchPinned(SOURCES.opentaal), 'utf8');
  return new Set(text.split('\n').map((w) => w.trim()).filter(plain));
}

/** SCOWL's English, British and American word lists up to `size`. */
function english(maxSize) {
  const tgz = fetchPinned(SOURCES.scowl);
  const dir = join(CACHE, 'scowl-2020.12.07');
  if (!existsSync(dir)) execFileSync('tar', ['xzf', tgz, '-C', CACHE]);
  const out = new Set();
  for (const kind of ['english', 'british', 'american']) {
    for (const size of [10, 20, 35, 40, 50, 55, 60, 70]) {
      if (size > maxSize) continue;
      const f = join(dir, 'final', `${kind}-words.${size}`);
      if (!existsSync(f)) continue;
      for (const w of readFileSync(f, 'latin1').split('\n')) if (plain(w.trim())) out.add(w.trim());
    }
  }
  return out;
}

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

/** The words of `dict` that differ from `word` only at index `at`. */
function swaps(word, at, dict) {
  const out = [];
  for (const c of ALPHABET) {
    if (c === word[at]) continue;
    const w = word.slice(0, at) + c + word.slice(at + 1);
    if (dict.has(w)) out.push(w);
  }
  return out;
}

const nl = dutch();
const enCommon = english(50);
const enAll = english(70);
for (const w of BLOCKLIST) {
  nl.add(w);
  enCommon.add(w);
}

const problems = [];
const first = { nl: {}, en: {} };
const middle = { nl: {}, en: {} };
for (const [, nlWord, enWord] of BANK) {
  for (const [lang, word, known, dict] of [['nl', nlWord, nl, nl], ['en', enWord, enAll, enCommon]]) {
    if (!known.has(word)) problems.push(`${lang} "${word}" is not in the ${lang === 'nl' ? 'OpenTaal' : 'SCOWL'} list: check the spelling`);
    if (!oddStart(lang, word)) {
      const alts = swaps(word, 0, dict);
      if (alts.length) first[lang][word] = alts;
    }
    const gaps = {};
    for (const at of gapsOf(lang, word)) gaps[at] = swaps(word, at, dict);
    if (Object.keys(gaps).length) middle[lang][word] = gaps;
  }
}

const json = (o) => JSON.stringify(o, null, 0).replace(/\],"/g, '],\n    "').replace(/\},"/g, '},\n    "');
const text = `// GENERATED by tools/gen-word-pairs.mjs from web/games/letters/bank.js: do not edit by hand.
// Per word of the word bank, the other words a different letter would spell: in its first letter
// (FIRST) and in each gap it may have (MIDDLE, by the index of the gap). The word games never
// offer those letters. Some of these words are rude: they are listed so they are never spelled.
//
// Found in two word lists (the lists themselves are not shipped):
//   OpenTaal Nederlandse woordenlijst (github.com/OpenTaal/opentaal-wordlist, commit b250510).
//     Copyright (c) 1996-2020 OpenTaal and contributors (Simon Brouwer, Sander van Geloven, Ruud
//     Baars and others). Used under the Revised BSD License: redistribution and use, with or
//     without modification, are permitted provided that this copyright notice, this list of
//     conditions and the disclaimer are kept; neither the name of OpenTaal nor its contributors may
//     be used to endorse products derived from it. THE LIST IS PROVIDED "AS IS", WITHOUT WARRANTY.
//   SCOWL 2020.12.07 (wordlist.aspell.net). Copyright 2000-2018 by Kevin Atkinson. Permission to
//     use, copy, modify, distribute and sell these word lists, the associated scripts, the output
//     created from the scripts, and its documentation for any purpose is hereby granted without
//     fee, provided that the above copyright notice appears in all copies and that both that
//     copyright notice and this permission notice appear in supporting documentation. Kevin
//     Atkinson makes no representations about the suitability of this array for any purpose. It is
//     provided "as is" without express or implied warranty.

export const FIRST = Object.freeze({
  nl: ${json(first.nl)},
  en: ${json(first.en)},
});

export const MIDDLE_PAIRS = Object.freeze({
  nl: ${json(middle.nl)},
  en: ${json(middle.en)},
});
`;

for (const p of problems) console.error(`spelling: ${p}`);
const check = process.argv.includes('--check');
if (check) {
  const now = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
  if (now !== text) problems.push('web/games/letters/pairs.js is not current: run node tools/gen-word-pairs.mjs');
} else writeFileSync(OUT, text);
const count = (o) => Object.values(o).reduce((n, v) => n + (Array.isArray(v) ? v.length : Object.values(v).reduce((m, x) => m + x.length, 0)), 0);
console.log(`word pairs: first ${count(first.nl)} nl / ${count(first.en)} en, middle ${count(middle.nl)} nl / ${count(middle.en)} en; ${problems.length} problem(s)`);
if (problems.length) process.exit(1);
