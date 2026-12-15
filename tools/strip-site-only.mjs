// The npm hook `capacitor:copy:after` (package.json): Capacitor has just copied web/ into the app
// (android/app/src/main/assets/public or ios/App/App/public); remove the website-only files from
// that copy (tools/site-only.mjs), so the apps carry exactly what they did before the site pages.
// Capacitor passes the platform in CAPACITOR_PLATFORM_NAME; `web` (no copy) is left alone.
//   node tools/strip-site-only.mjs [dir]   strip `dir` by hand (a copy of web/)
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ON_DEMAND, SITE_ONLY } from './site-only.mjs';
import { RELEASE } from '../web/js/release.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PUBLIC = {
  android: 'android/app/src/main/assets/public',
  ios: 'ios/App/App/public',
};

/** What leaves an app's copy: the website-only files, and Voorlezen's own voice (ON_DEMAND, about 35 MB) until its
 *  flag is true (with 'test' or false the apps never read with it). */
export function strip(dir, release = RELEASE) {
  const gone = [];
  for (const p of [...SITE_ONLY, ...(release.voorlezen === true ? [] : ON_DEMAND)]) {
    const f = join(dir, p);
    if (!existsSync(f)) continue;
    rmSync(f, { recursive: true, force: true });
    gone.push(p);
  }
  return gone;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const platform = process.env.CAPACITOR_PLATFORM_NAME;
  const dir = process.argv[2] || (PUBLIC[platform] && join(process.env.CAPACITOR_ROOT_DIR || ROOT, PUBLIC[platform]));
  if (!dir) {
    if (platform === 'web') process.exit(0);
    console.error(`strip-site-only: no app copy of web/ for platform "${platform ?? ''}"`);
    process.exit(1);
  }
  if (!existsSync(join(dir, 'index.html'))) {
    console.error(`strip-site-only: ${dir} is no copy of web/`);
    process.exit(1);
  }
  const gone = strip(dir);
  console.log(`strip-site-only: ${gone.length ? gone.join(', ') : 'nothing'} removed from ${dir} (website only)`);
}
