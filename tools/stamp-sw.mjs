// Write the content-hash cache name and the per-file hashes into web/sw.js. Run after changing
// anything under web/.
import { readFileSync, writeFileSync } from 'node:fs';
import { SW, currentVersion, expectedVersion, expectedHashes, withHashes } from './sw-version.mjs';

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
