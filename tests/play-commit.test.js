import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

// Play's edits.commit defaults to CANCEL_IN_REVIEW_AND_SUBMIT: a commit pulls whatever is in Google's
// review out and resubmits it, restarting the review (nines#142, 12 Dec 2026). Every commit we make
// asks for ERROR_IF_IN_REVIEW, so a commit with something in review fails and changes nothing.
test('every Play edit commit fails instead of cancelling a review', () => {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(join(ROOT, dir))) {
      const rel = join(dir, name);
      if (name === 'node_modules' || name === '__pycache__') continue;
      if (statSync(join(ROOT, rel)).isDirectory()) walk(rel);
      else if (/\.(py|mjs|js|sh)$/.test(name)) files.push(rel);
    }
  };
  walk('tools');
  walk('.github/workflows');
  const code = (f) => read(f).split('\n').filter((l) => !/^\s*(#|\/\/)/.test(l)).join('\n');
  const committing = files.filter((f) => /:commit\b|\.commit\(\s*packageName|fastlane\s+supply/.test(code(f)));
  assert.deepEqual(committing, ['tools/play_listing.py'], 'a new Play commit: give it changesInReviewBehavior too');
  const py = read('tools/play_listing.py');
  assert.match(py, /COMMIT_PARAMS = \{"changesInReviewBehavior": "ERROR_IF_IN_REVIEW"\}/);
  const calls = py.split('\n').filter((l) => !/^\s*#/.test(l) && /:commit\b/.test(l));
  assert.ok(calls.length > 0, 'play_listing.py commits somewhere');
  for (const call of calls) assert.match(call, /params=COMMIT_PARAMS/, call);

  // fastlane supply (2.241.2) has no option for it: the Fastfile wraps the client's commit_edit (the CI
  // job fastlane checks at run time that a commit really asks for it)
  const fastfile = read('fastlane/Fastfile').split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
  assert.match(fastfile, /changes_in_review_behavior: "ERROR_IF_IN_REVIEW"/);
  assert.match(fastfile, /PLAY_SERVICE\.prepend\(PlayCommitErrorIfInReview\)/);
  assert.ok(fastfile.indexOf('PLAY_SERVICE.prepend') < fastfile.indexOf('platform :android do'), 'the wrapper is in place before any lane runs');
  assert.match(read('.github/workflows/ci.yml'), /changesInReviewBehavior/);
});
