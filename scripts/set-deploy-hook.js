#!/usr/bin/env node
/**
 * Saves the Workers Builds deploy hook used by the dashboard's Publish button.
 *
 *   1. Cloudflare → Workers & Pages → shreeji-studio-portfolio → Settings →
 *      Builds → Deploy Hooks → copy the hook URL.
 *   2. npm run admin:deploy-hook
 *
 * Reads the URL from the clipboard (pasting into some terminals inserts
 * control characters instead), checks it, and stores it as the Worker secret
 * DEPLOY_HOOK_URL. The URL is never printed in full.
 */
import { execSync, spawnSync } from 'node:child_process';

const HOOK = /^https:\/\/api\.cloudflare\.com\/client\/v4\/workers\/builds\/deploy_hooks\/[A-Za-z0-9-]+$/;

function readClipboard() {
  if (process.platform === 'win32') return execSync('powershell -NoProfile -Command Get-Clipboard', { encoding: 'utf8' });
  if (process.platform === 'darwin') return execSync('pbpaste', { encoding: 'utf8' });
  return execSync('xclip -selection clipboard -o', { encoding: 'utf8' });
}

try {
  // `npm run admin:deploy-hook -- <url>` also works; otherwise the clipboard is used.
  const url = (process.argv[2] || readClipboard()).trim().replace(/^["']|["']$/g, '');
  if (!HOOK.test(url)) {
    throw new Error(
      'The clipboard does not hold a deploy hook URL.\n' +
        'Copy it from Cloudflare (Workers & Pages → shreeji-studio-portfolio → Settings → Builds → Deploy Hooks) and run this again.\n' +
        'It looks like: https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/…',
    );
  }
  console.log(`Saving deploy hook …${url.slice(-6)}`);
  const result = spawnSync('npx', ['wrangler', 'secret', 'put', 'DEPLOY_HOOK_URL'], {
    input: url,
    stdio: ['pipe', 'inherit', 'inherit'],
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) throw new Error(`Could not save the secret (wrangler exited with ${result.status}).`);
  console.log('\nDone. Publish in the dashboard will now rebuild the site.');
} catch (error) {
  console.error(`\n${error.message}`);
  process.exit(1);
}
