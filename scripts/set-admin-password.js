#!/usr/bin/env node
/**
 * Sets (or changes) the dashboard password.
 *
 *   npm run admin:password
 *
 * Asks for the password twice (hidden), hashes it here with PBKDF2-SHA256 and
 * stores only the hash as the Worker secret ADMIN_PASSWORD_HASH, together with
 * a fresh random SESSION_SECRET — which also signs out every logged-in device.
 * The password itself never leaves this computer.
 */
import { spawnSync } from 'node:child_process';
import { pbkdf2Sync, randomBytes } from 'node:crypto';

// Kept modest: the hash is checked inside a Worker with a small CPU budget.
// Brute force is stopped by the login lockout and a long password.
const ITERATIONS = 20000;
const MIN_LENGTH = 10;

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return reject(new Error('Run this in an interactive terminal.'));
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (char) => {
      if (char === '\r' || char === '\n') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.off('data', onData);
        stdout.write('\n');
        resolve(value);
      } else if (char === '\u0003') {
        stdout.write('\n');
        process.exit(130);
      } else if (char === '\u007f' || char === '\b') {
        if (value.length) {
          value = value.slice(0, -1);
          stdout.write('\b \b');
        }
      } else {
        value += char;
        stdout.write('*'.repeat([...char].length));
      }
    };
    stdin.on('data', onData);
  });
}

function putSecret(name, value) {
  const result = spawnSync('npx', ['wrangler', 'secret', 'put', name], {
    input: value,
    stdio: ['pipe', 'inherit', 'inherit'],
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) throw new Error(`Could not save ${name} (wrangler exited with ${result.status}).`);
}

try {
  const password = await askHidden(`New dashboard password (at least ${MIN_LENGTH} characters): `);
  if (password.length < MIN_LENGTH) throw new Error(`Too short — use at least ${MIN_LENGTH} characters.`);
  if ((await askHidden('Type it again: ')) !== password) throw new Error('The two passwords did not match.');

  const salt = randomBytes(16);
  const hash = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256');
  putSecret('ADMIN_PASSWORD_HASH', `pbkdf2$${ITERATIONS}$${salt.toString('base64')}$${hash.toString('base64')}`);
  putSecret('SESSION_SECRET', randomBytes(32).toString('base64'));
  console.log('\nDone. Sign in at https://chiragbhavsar.photography/admin with the admin email and this password.');
} catch (error) {
  console.error(`\n${error.message}`);
  process.exit(1);
}
