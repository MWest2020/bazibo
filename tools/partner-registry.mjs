#!/usr/bin/env node
// The partners of the partner APK and the record of what was built for them (docs/how-to/partner-apk.md):
// one APK per partner, with the partner's name in Over Bazibo. Both files live in the PRIVATE repository
// MWest2020/bazibo-partner-releases, never here: this repository and its Actions logs are public.
//
//   node tools/partner-registry.mjs list <partners.json> <out.tsv>
//       Prints a GitHub `::add-mask::` line for every value in the file first (so no partner's name, id or
//       build id shows in this public repository's logs), then checks the file and writes one line per
//       active partner: id <tab> name <tab> build id.
//   node tools/partner-registry.mjs ledger --ledger <ledger.csv> --partners <tsv> --dir <dir> \
//       --version <x.y.z> --code <n> --commit <sha> --release <tag> --date <ISO time>
//       Prints the ledger with one row added per partner: the SHA-256 of <dir>/bazibo-partner-<id>.apk.
//       A row that is there already (the same APK for the same release) is not added again.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LEDGER_HEADER = 'date,version,version_code,partner,marker,apk_sha256,commit,release,note';
const ID = /^[a-z][a-z0-9-]{3,31}$/;
// the name in Over Bazibo: what web/js/unlock.js partnerName() shows and tools/build-partner-apk.sh accepts
// at least 3 characters: every value is masked in the public logs, and a mask of 1 or 2 would blank half a log
const NAME = /^[\p{L}\p{N} .&'-]{3,40}$/u;
const MARKER = /^[0-9a-f]{16}$/;

/** Every string in the file, for ::add-mask:: (each line of it, and never an empty one). */
export function maskValues(json) {
  const out = new Set();
  const walk = (v) => {
    if (typeof v === 'string') for (const l of v.split(/\r?\n/)) { if (l.trim().length >= 3) out.add(l); }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(json);
  return [...out];
}

/** The active partners of partners.json, or an error naming what is wrong (never a name or build id). */
export function parsePartners(json) {
  const list = json?.partners;
  if (!Array.isArray(list)) throw new Error('partners.json: no list "partners"');
  const ids = new Set();
  const markers = new Set();
  list.forEach((p, i) => {
    const where = `partners.json, partner ${i + 1}`;
    if (!p || typeof p !== 'object') throw new Error(`${where}: not an object`);
    if (typeof p.id !== 'string' || !ID.test(p.id)) throw new Error(`${where}: id must be 4 to 32 of a-z, 0-9, - (starting with a letter)`);
    if (typeof p.name !== 'string' || !NAME.test(p.name) || p.name !== p.name.trim()) throw new Error(`${where}: name must be 3 to 40 of letters, digits, spaces and . & ' -`);
    if (typeof p.marker !== 'string' || !MARKER.test(p.marker)) throw new Error(`${where}: marker must be 16 hex digits (openssl rand -hex 8)`);
    if (typeof p.active !== 'boolean') throw new Error(`${where}: active must be true or false`);
    if (ids.has(p.id)) throw new Error(`${where}: the id is used twice`);
    if (markers.has(p.marker)) throw new Error(`${where}: the marker is used twice`);
    ids.add(p.id);
    markers.add(p.marker);
  });
  const active = list.filter((p) => p.active).sort((a, b) => a.id.localeCompare(b.id));
  if (!active.length) throw new Error('partners.json: no active partner, so no partner APK to build');
  return active.map(({ id, name, marker }) => ({ id, name, marker }));
}

export const toTsv = (partners) => partners.map((p) => `${p.id}\t${p.name}\t${p.marker}\n`).join('');

export function fromTsv(text) {
  return text.split('\n').filter(Boolean).map((l) => {
    const [id, name, marker, ...rest] = l.split('\t');
    if (rest.length || !ID.test(id || '') || !NAME.test(name || '') || !MARKER.test(marker || '')) throw new Error('partners list: a line is not id, name, marker');
    return { id, name, marker };
  });
}

/** The ledger with the new rows added; refuses a ledger that is not ours, or a value with a comma or a line break. */
export function addRows(ledger, rows) {
  const text = ledger.replace(/\r/g, '');
  const lines = text.split('\n').filter(Boolean);
  if (lines.length && lines[0] !== LEDGER_HEADER) throw new Error(`ledger.csv: the first line is not ${LEDGER_HEADER}`);
  const width = LEDGER_HEADER.split(',').length;
  const have = new Set(lines.slice(1).map((l) => {
    const c = l.split(',');
    if (c.length !== width) throw new Error('ledger.csv: a row does not have ' + width + ' columns');
    return `${c[5]} ${c[7]}`;
  }));
  const out = lines.length ? lines : [LEDGER_HEADER];
  for (const r of rows) {
    const cells = [r.date, r.version, r.code, r.partner, r.marker, r.sha256, r.commit, r.release, r.note ?? ''].map(String);
    for (const c of cells) if (/[,\n"]/.test(c)) throw new Error('ledger.csv: a value has a comma, a quote or a line break');
    if (!/^[0-9a-f]{64}$/.test(r.sha256)) throw new Error('ledger.csv: not a SHA-256');
    if (have.has(`${r.sha256} ${r.release}`)) continue;
    have.add(`${r.sha256} ${r.release}`);
    out.push(cells.join(','));
  }
  return out.join('\n') + '\n';
}

const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

function main(argv) {
  const [cmd, ...rest] = argv;
  if (cmd === 'list' && rest.length === 2) {
    let json;
    try {
      json = JSON.parse(readFileSync(rest[0], 'utf8'));
    } catch {
      throw new Error('partners.json is not JSON');
    }
    for (const v of maskValues(json)) console.log(`::add-mask::${v}`);
    const active = parsePartners(json);
    writeFileSync(rest[1], toTsv(active));
    console.log(`${active.length} active partner${active.length === 1 ? '' : 's'}`);
    return;
  }
  if (cmd === 'ledger') {
    const opt = (n) => {
      const i = rest.indexOf(`--${n}`);
      if (i < 0 || !rest[i + 1]) throw new Error(`ledger: --${n} is missing`);
      return rest[i + 1];
    };
    const ledgerFile = opt('ledger');
    const ledger = existsSync(ledgerFile) ? readFileSync(ledgerFile, 'utf8') : '';
    const partners = fromTsv(readFileSync(opt('partners'), 'utf8'));
    const [dir, version, code, commit, release, date] = ['dir', 'version', 'code', 'commit', 'release', 'date'].map(opt);
    if (!/^[0-9]+\.[0-9]+\.[0-9]+$/.test(version) || !/^[1-9][0-9]*$/.test(code) || !/^[0-9a-f]{40}$/.test(commit) || !/^[A-Za-z0-9._-]+$/.test(release) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(date)) {
      throw new Error('ledger: --version x.y.z, --code a number, --commit a full SHA, --release a tag, --date YYYY-MM-DDThh:mm:ssZ');
    }
    const rows = partners.map((p) => ({ date, version, code, partner: p.id, marker: p.marker, sha256: sha256(join(dir, `bazibo-partner-${p.id}.apk`)), commit, release }));
    process.stdout.write(addRows(ledger, rows));
    return;
  }
  throw new Error('usage: partner-registry.mjs list <partners.json> <out.tsv> | ledger --ledger <csv> --partners <tsv> --dir <dir> --version <v> --code <n> --commit <sha> --release <tag> --date <time>');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(`::error::${e.message}`);
    process.exit(1);
  }
}
