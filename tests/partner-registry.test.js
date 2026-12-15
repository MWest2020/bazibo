// One partner APK per partner (partner-releases#2; Mark, 15 Dec 2026: "4. Is ok"): the partner's name in
// Over Bazibo and its own build id, from the private repository's partners.json; every APK made goes into
// its ledger.csv. tools/partner-registry.mjs reads the one and writes the other; no partner is named here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parsePartners, maskValues, toTsv, fromTsv, addRows, LEDGER_HEADER } from '../tools/partner-registry.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const A = { id: 'acme', name: 'Acme & Co.', marker: 'aabbccddeeff0011', active: true };
const B = { id: 'zeta-displays', name: "Zéta's", marker: '00112233445566ff', active: true };
const OLD = { id: 'oldco', name: 'Old Co', marker: '1111111111111111', active: false };
const TOOL = join(ROOT, 'tools/partner-registry.mjs');
const run = (...a) => {
  try {
    return { ok: true, out: execFileSync('node', [TOOL, ...a], { encoding: 'utf8', stdio: 'pipe' }) };
  } catch (e) {
    return { ok: false, out: String(e.stdout) + String(e.stderr) };
  }
};

test('partners.json: the active partners, sorted by id; every field checked', () => {
  assert.deepEqual(parsePartners({ partners: [B, OLD, A] }), [
    { id: 'acme', name: 'Acme & Co.', marker: 'aabbccddeeff0011' },
    { id: 'zeta-displays', name: "Zéta's", marker: '00112233445566ff' },
  ]);
  const bad = (p, re, msg) => assert.throws(() => parsePartners({ partners: [A, p] }), re, msg);
  bad({ ...B, id: 'Zeta' }, /id must be/);
  bad({ ...B, id: 'abc' }, /id must be/);
  bad({ ...B, name: '<b>x</b>' }, /name must be/);
  bad({ ...B, name: ' padded' }, /name must be/);
  bad({ ...B, name: 'x'.repeat(41) }, /name must be/);
  bad({ ...B, name: 'HP' }, /name must be 3 to 40/, 'too short to mask in the public log');
  bad({ ...B, marker: 'AABBCCDDEEFF0011' }, /marker must be 16 hex/);
  bad({ ...B, marker: 'aabbcc' }, /marker must be 16 hex/);
  bad({ ...B, active: 'yes' }, /active must be/);
  bad({ ...B, id: 'acme' }, /id is used twice/);
  bad({ ...B, marker: A.marker }, /marker is used twice/);
  // an inactive partner's marker stays taken: an old copy must never point at a new partner
  assert.throws(() => parsePartners({ partners: [A, OLD, { ...B, marker: OLD.marker }] }), /marker is used twice/);
  assert.throws(() => parsePartners({ partners: [OLD] }), /no active partner/);
  assert.throws(() => parsePartners({}), /no list "partners"/);
  // an error never names the partner (this repository's logs are public)
  try {
    parsePartners({ partners: [{ ...A, marker: 'nope' }] });
  } catch (e) {
    assert.doesNotMatch(e.message, /Acme|acme|nope/);
  }
});

test('every value of partners.json is masked before anything else is printed', () => {
  assert.deepEqual(maskValues({ partners: [A, { ...OLD, note: 'line one\nline two' }] }).sort(), ['Acme & Co.', 'Old Co', 'aabbccddeeff0011', 'acme', '1111111111111111', 'oldco', 'line one', 'line two'].sort());
  const dir = mkdtempSync(join(tmpdir(), 'bz-registry-'));
  try {
    writeFileSync(join(dir, 'p.json'), JSON.stringify({ partners: [A, B, OLD] }));
    const ok = run('list', join(dir, 'p.json'), join(dir, 'p.tsv'));
    assert.ok(ok.ok, ok.out);
    const lines = ok.out.trim().split('\n');
    const masks = lines.filter((l) => l.startsWith('::add-mask::')).map((l) => l.slice(12));
    assert.equal(masks.length, 9);
    for (const v of [A.name, A.id, A.marker, B.name, B.id, B.marker, OLD.name]) assert.ok(masks.includes(v), v);
    assert.equal(lines.at(-1), '2 active partners', 'the only other line');
    assert.equal(readFileSync(join(dir, 'p.tsv'), 'utf8'), "acme\tAcme & Co.\taabbccddeeff0011\nzeta-displays\tZéta's\t00112233445566ff\n");
    // a broken file: masked first, then refused
    writeFileSync(join(dir, 'p.json'), JSON.stringify({ partners: [{ ...A, marker: 'x' }] }));
    const no = run('list', join(dir, 'p.json'), join(dir, 'q.tsv'));
    assert.equal(no.ok, false);
    assert.match(no.out, /^::add-mask::/);
    assert.match(no.out, /::error::partners\.json, partner 1: marker must be 16 hex/);
    writeFileSync(join(dir, 'p.json'), '{ not json');
    assert.match(run('list', join(dir, 'p.json'), join(dir, 'q.tsv')).out, /partners\.json is not JSON/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the partner list between the steps: tab-separated, read back as written', () => {
  const list = parsePartners({ partners: [A, B] });
  assert.deepEqual(fromTsv(toTsv(list)), list);
  assert.throws(() => fromTsv('acme\tAcme\n'), /not id, name, marker/);
});

test('ledger.csv: one row per APK, appended; the same APK for the same release only once', () => {
  const row = { date: '2026-12-15T13:00:00Z', version: '1.19.2', code: '1000024', partner: 'acme', marker: A.marker, sha256: 'a'.repeat(64), commit: 'e'.repeat(40), release: 'partner-1.19.2' };
  const one = addRows('', [row]);
  assert.equal(one, `${LEDGER_HEADER}\n2026-12-15T13:00:00Z,1.19.2,1000024,acme,aabbccddeeff0011,${'a'.repeat(64)},${'e'.repeat(40)},partner-1.19.2,\n`);
  assert.equal(addRows(one, [row]), one, 'nothing twice');
  const two = addRows(one.replace(/\n/g, '\r\n'), [{ ...row, release: 'partner-1.20.0' }]);
  assert.equal(two.split('\n').filter(Boolean).length, 3, 'the same APK in another release is a row of its own');
  assert.throws(() => addRows('a,b\n', [row]), /first line is not/);
  assert.throws(() => addRows(`${LEDGER_HEADER}\n1,2,3\n`, [row]), /columns/);
  assert.throws(() => addRows('', [{ ...row, note: 'a, b' }]), /comma/);
  assert.throws(() => addRows('', [{ ...row, sha256: 'xyz' }]), /SHA-256/);
});

test('the ledger command hashes each partner APK the build made', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bz-ledger-'));
  try {
    mkdirSync(join(dir, 'out'));
    writeFileSync(join(dir, 'p.tsv'), toTsv(parsePartners({ partners: [A, B] })));
    writeFileSync(join(dir, 'out', 'bazibo-partner-acme.apk'), 'one');
    writeFileSync(join(dir, 'out', 'bazibo-partner-zeta-displays.apk'), 'two');
    const args = ['ledger', '--ledger', join(dir, 'missing.csv'), '--partners', join(dir, 'p.tsv'), '--dir', join(dir, 'out'), '--version', '1.19.2', '--code', '1000024', '--commit', 'e'.repeat(40), '--release', 'partner-1.19.2', '--date', '2026-12-15T13:00:00Z'];
    const r = run(...args);
    assert.ok(r.ok, r.out);
    const rows = r.out.trim().split('\n');
    assert.equal(rows[0], LEDGER_HEADER);
    const sha = (s) => createHash('sha256').update(s).digest('hex');
    assert.equal(rows[1].split(',')[5], sha('one'));
    assert.equal(rows[2].split(',').slice(3, 6).join(','), `zeta-displays,00112233445566ff,${sha('two')}`);
    assert.match(run(...args.map((a) => (a === '1.19.2' ? '1.19' : a))).out, /--version x\.y\.z/);
    rmSync(join(dir, 'out', 'bazibo-partner-acme.apk'));
    assert.equal(run(...args).ok, false, 'a partner without its APK');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the workflow: one APK per partner from the private list, its build id checked, the ledger before the draft', () => {
  const wf = read('.github/workflows/partner-apk.yml');
  assert.doesNotMatch(wf, /PARTNER_NAME/, 'no single name from a variable any more');
  const release = wf.slice(wf.indexOf('\n  release:\n'), wf.indexOf('\n  publish:\n'));
  // the list comes from the private repository and is masked by the tool before it is used
  assert.match(release, /contents\/partners\.json\?ref=main/);
  // the ledger: never rebuilt from a content the API left out, and the body through a file
  assert.match(release, /jq -r \.encoding "\$RUNNER_TEMP\/ledger\.json"\)" = base64 \]/);
  assert.match(release, /contents\/ledger\.csv" --input "\$RUNNER_TEMP\/ledger\.put\.json"/);
  assert.doesNotMatch(release, /-f "content=/);
  assert.match(release, /node tools\/partner-registry\.mjs list "\$RUNNER_TEMP\/partners\.json" "\$RUNNER_TEMP\/partners\.tsv"/);
  assert.ok(release.indexOf('partner-registry.mjs list') < release.indexOf('tools/build-partner-apk.sh'));
  // each partner: its name and build id into the build, its own file name, its own emulator run
  assert.match(release, /--partner-name "\$pname" --partner-marker "\$marker" --expect-cert "\$PARTNER_CERT"/);
  assert.match(release, /bazibo-partner-\$id\.apk/);
  assert.match(release, /partner-emulator\.mjs --apk "\$RUNNER_TEMP\/out\/bazibo-partner-\$id\.apk" --partner-name "\$pname"/);
  // the ledger is written before the draft, so no APK leaves the runner unrecorded
  assert.ok(release.indexOf('partner-registry.mjs ledger') > 0);
  assert.ok(release.indexOf('partner-registry.mjs ledger') < release.indexOf('gh release create'));
  // the public summary names no partner and no digest
  assert.doesNotMatch(release, /cat "\$RUNNER_TEMP\/out\/SHA256SUMS"/);
  // the twin carries a build id too, so every pull request checks that line
  assert.match(wf, /--partner-name Testpartner --partner-marker [0-9a-f]{16} --debug/);
  const script = read('tools/build-partner-apk.sh');
  assert.match(script, /\[\[ -z "\$MARKER" \|\| "\$MARKER" =~ \^\[0-9a-f\]\{16\}\$ \]\]/);
  assert.match(script, /, build: \$\{JSON\.stringify\(build\)\}/);
  assert.match(read('tools/check-partner-apk.py'), /build = f", build: \{json\.dumps\(marker\)\}" if marker else ""/);
});

test('the build id is harmless to the app: unlock.js reads only full and name', () => {
  const unlock = read('web/js/unlock.js');
  assert.doesNotMatch(unlock, /flag\.build|PARTNER_BUILD\.build/);
});
