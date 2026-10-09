/**
 * Email + password login for the dashboard.
 *
 * - The password is never stored: ADMIN_PASSWORD_HASH (a Worker secret) holds a
 *   salted PBKDF2-SHA256 hash, set with `npm run admin:password`.
 * - A successful login sets a signed, HttpOnly, SameSite=Strict session cookie
 *   (HMAC with the SESSION_SECRET secret). Changing the password rotates the
 *   secret, which signs out every device.
 * - Repeated wrong passwords from one address are locked out for a while
 *   (counters kept in the private bucket).
 */

const COOKIE = '__Host-shreeji_session';
const SESSION_DAYS = 14;
const MAX_FAILURES = 5;
const LOCKOUT_MINUTES = 15;

const encoder = new TextEncoder();

const toBase64Url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64 = (text) => {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')), (c) => c.charCodeAt(0));
};

/** Compares without leaking where two values first differ. */
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

/** Hash format: pbkdf2$<iterations>$<salt base64>$<hash base64> (see scripts/set-admin-password.js). */
export async function verifyPassword(password, stored) {
  const [scheme, iterations, salt, expected] = String(stored ?? '').split('$');
  if (scheme !== 'pbkdf2' || !salt || !expected) return false;
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: Number(iterations) }, key, 256);
  return safeEqual(new Uint8Array(bits), fromBase64(expected));
}

const allowedEmails = (env) =>
  String(env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

function readCookie(request, name) {
  const header = request.headers.get('Cookie') ?? '';
  for (const part of header.split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return value.join('=');
  }
  return null;
}

async function signSession(env, email) {
  const payload = toBase64Url(encoder.encode(JSON.stringify({ email, exp: Date.now() + SESSION_DAYS * 864e5 })));
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(env.SESSION_SECRET), encoder.encode(payload));
  return `${payload}.${toBase64Url(signature)}`;
}

export function sessionCookie(value, maxAgeSeconds) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSeconds}`;
}

export const clearSessionCookie = () => sessionCookie('', 0);

/**
 * @returns {Promise<{ email: string }>} the signed-in admin
 * @throws {Error} when there is no valid session
 */
export async function requireAdmin(request, env) {
  // Local development only: the dev server sets this; it is never configured in production.
  if (env.ADMIN_DEV_BYPASS === '1') return { email: 'dev@localhost' };
  if (!env.SESSION_SECRET || !env.ADMIN_PASSWORD_HASH) throw new Error('Dashboard login is not set up yet');

  const token = readCookie(request, COOKIE);
  const [payload, signature] = token?.split('.') ?? [];
  if (!payload || !signature) throw new Error('Not signed in');
  const valid = await crypto.subtle.verify('HMAC', await hmacKey(env.SESSION_SECRET), fromBase64(signature), encoder.encode(payload));
  if (!valid) throw new Error('Not signed in');

  const session = JSON.parse(new TextDecoder().decode(fromBase64(payload)));
  if (typeof session.exp !== 'number' || session.exp < Date.now()) throw new Error('Your session has expired — sign in again');
  if (!allowedEmails(env).includes(session.email)) throw new Error('Not signed in');
  return { email: session.email };
}

// ── Login with lockout ──────────────────────────────────────────────────────

async function attemptsKey(request) {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(ip));
  return `auth/attempts/${toBase64Url(digest).slice(0, 32)}.json`;
}

/**
 * @returns {Promise<{ ok: true, cookie: string } | { ok: false, status: number, error: string }>}
 */
export async function login(request, env) {
  if (!env.SESSION_SECRET || !env.ADMIN_PASSWORD_HASH) {
    return { ok: false, status: 503, error: 'Dashboard login is not set up yet' };
  }
  const key = await attemptsKey(request);
  const record = await env.PRIVATE.get(key);
  const attempts = record ? await record.json() : { failures: 0, lockedUntil: 0 };
  if (attempts.lockedUntil > Date.now()) {
    const minutes = Math.ceil((attempts.lockedUntil - Date.now()) / 60000);
    return { ok: false, status: 429, error: `Too many wrong passwords. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.` };
  }

  const { email, password } = await request.json().catch(() => ({}));
  const normalized = String(email ?? '').trim().toLowerCase();
  // Always run the hash, so a wrong email takes as long as a wrong password.
  const passwordOk = await verifyPassword(String(password ?? ''), env.ADMIN_PASSWORD_HASH);
  if (!passwordOk || !allowedEmails(env).includes(normalized)) {
    const failures = attempts.lockedUntil && attempts.lockedUntil <= Date.now() ? 1 : attempts.failures + 1;
    const lockedUntil = failures >= MAX_FAILURES ? Date.now() + LOCKOUT_MINUTES * 60000 : 0;
    await env.PRIVATE.put(key, JSON.stringify({ failures: lockedUntil ? 0 : failures, lockedUntil }));
    return { ok: false, status: 401, error: 'Wrong email or password' };
  }

  if (record) await env.PRIVATE.delete(key);
  return { ok: true, cookie: sessionCookie(await signSession(env, normalized), SESSION_DAYS * 86400) };
}
