// Write the content-hash cache name and the per-file hashes into web/sw.js. Run after changing
// anything under web/.
//   node tools/stamp-sw.mjs                 web/sw.js: VERSION and HASHES
//   node tools/stamp-sw.mjs --hashes <dir>  only the HASHES of a staged copy (tools/stage-accept.sh
//                                           replaces js/test-build.js and robots.txt there; the
//                                           worker checks every file against HASHES)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SW, assets, currentVersion, expectedVersion, expectedHashes, withHashes } from './sw-version.mjs';

if (process.argv[2] === '--hashes') {
  const dir = resolve(process.argv[3] || '');
  const sw = join(dir, 'sw.js');
  const src = readFileSync(sw, 'utf8');
  writeFileSync(sw, withHashes(src, expectedHashes(assets(src), dir)));
  console.log(`${sw}: file hashes written`);
  process.exit(0);
}

const src = readFileSync(SW, 'utf8');
const before = currentVersion(src);
const after = expectedVersion();
const out = withHashes(src.replace(`const VERSION = '${before}';`, `const VERSION = '${after}';`), expectedHashes());
if (out === src) {
  console.log(`web/sw.js already at ${after}`);
} else {
  writeFileSync(SW, out);
  console.log(before === after ? `web/sw.js: ${after}, file hashes written` : `web/sw.js: ${before} -> ${after}`);
}
