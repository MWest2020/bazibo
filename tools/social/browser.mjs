// Finds Playwright for Node and a headless Chromium. Playwright is not a dependency of the repo
// (the app has no build step and CI's npm test installs nothing): it is looked up in
// PLAYWRIGHT_MODULE, then the usual node_modules, then ~/e2e-tools (the dev machine). The browser
// is CHROME, else Playwright's own.
import { createRequire } from 'node:module';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);

export function findPlaywright() {
  const tries = [process.env.PLAYWRIGHT_MODULE, 'playwright', join(homedir(), 'e2e-tools/node_modules/playwright')].filter(Boolean);
  for (const t of tries) {
    try { return require(t); } catch { /* next */ }
  }
  return null;
}

export function chromePath() {
  if (process.env.CHROME && existsSync(process.env.CHROME)) return process.env.CHROME;
  const cache = join(homedir(), '.cache/ms-playwright');
  if (!existsSync(cache)) return undefined;
  const shells = readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse();
  for (const d of shells) {
    const exe = join(cache, d, 'chrome-headless-shell-linux64/chrome-headless-shell');
    if (existsSync(exe)) return exe;
  }
  return undefined;
}

export async function launch(args = []) {
  const pw = findPlaywright();
  if (!pw) {
    throw new Error('Playwright for Node not found. Install it outside the repo (for example `npm i --prefix ~/e2e-tools playwright`) '
      + 'or point PLAYWRIGHT_MODULE at its folder. See docs/how-to/social-post.md.');
  }
  return pw.chromium.launch({ executablePath: chromePath(), args });
}
