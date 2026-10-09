/**
 * Verifies the Cloudflare Access login on dashboard requests.
 *
 * Access sits in front of /admin and /api/admin and adds a signed JWT
 * (Cf-Access-Jwt-Assertion) to every request it lets through. Checking the
 * signature, audience, issuer, expiry and email here means the API stays
 * locked even if a request reaches the Worker some other way (e.g. a
 * misconfigured Access policy or another hostname).
 */

const CERTS_TTL_MS = 60 * 60 * 1000;
let certsCache = { url: null, keys: null, fetchedAt: 0 };

const base64UrlDecode = (input) => {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
};
const decodeJson = (part) => JSON.parse(new TextDecoder().decode(base64UrlDecode(part)));

async function signingKeys(teamDomain, { refresh = false } = {}) {
  const url = `https://${teamDomain}/cdn-cgi/access/certs`;
  const fresh = certsCache.url === url && Date.now() - certsCache.fetchedAt < CERTS_TTL_MS;
  if (fresh && !refresh) return certsCache.keys;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load Access certificates (${response.status})`);
  const { keys } = await response.json();
  certsCache = { url, keys, fetchedAt: Date.now() };
  return keys;
}

async function verifySignature(token, jwk) {
  const [header, payload, signature] = token.split('.');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, base64UrlDecode(signature), new TextEncoder().encode(`${header}.${payload}`));
}

/**
 * @returns {Promise<{ email: string }>} the signed-in admin
 * @throws {Error} when the request is not from an allowed, signed-in admin
 */
export async function requireAdmin(request, env) {
  // Local development only: the dev server sets this; it is never configured in production.
  if (env.ADMIN_DEV_BYPASS === '1') return { email: 'dev@localhost' };

  const team = env.ACCESS_TEAM_DOMAIN;
  const audience = env.ACCESS_AUD;
  if (!team || !audience) throw new Error('Dashboard login is not configured yet');

  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token || token.split('.').length !== 3) throw new Error('Not signed in');

  const header = decodeJson(token.split('.')[0]);
  const claims = decodeJson(token.split('.')[1]);
  if (header.alg !== 'RS256') throw new Error('Unexpected token type');

  let jwk = (await signingKeys(team)).find((k) => k.kid === header.kid);
  // Keys rotate; refetch once before giving up on an unknown key id.
  if (!jwk) jwk = (await signingKeys(team, { refresh: true })).find((k) => k.kid === header.kid);
  if (!jwk || !(await verifySignature(token, jwk))) throw new Error('Invalid login token');

  const now = Math.floor(Date.now() / 1000);
  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audiences.includes(audience)) throw new Error('Login token is for another application');
  if (claims.iss !== `https://${team}`) throw new Error('Login token has the wrong issuer');
  if (typeof claims.exp !== 'number' || claims.exp < now) throw new Error('Login expired — reload the page');
  if (typeof claims.nbf === 'number' && claims.nbf > now + 60) throw new Error('Login token not valid yet');

  const email = String(claims.email ?? '').toLowerCase();
  const allowed = String(env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!email || !allowed.includes(email)) throw new Error('This account is not allowed to edit the site');

  return { email };
}
