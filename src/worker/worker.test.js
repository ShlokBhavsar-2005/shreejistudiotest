// @vitest-environment node
import { pbkdf2Sync } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyContent } from '../cms/schema.js';
import worker from './index.js';

/** Just enough of the R2 bucket API for the Worker. */
function memoryBucket() {
  const objects = new Map();
  let version = 0;
  const wrap = (key, entry) => ({
    key,
    etag: entry.etag,
    httpEtag: `"${entry.etag}"`,
    customMetadata: entry.customMetadata,
    body: new Blob([entry.body]).stream(),
    json: async () => JSON.parse(new TextDecoder().decode(entry.body)),
    writeHttpMetadata: (headers) => entry.httpMetadata?.contentType && headers.set('content-type', entry.httpMetadata.contentType),
  });
  return {
    objects,
    async get(key) {
      const entry = objects.get(key);
      return entry ? wrap(key, entry) : null;
    },
    async head(key) {
      const entry = objects.get(key);
      return entry ? wrap(key, entry) : null;
    },
    async put(key, value, options = {}) {
      const current = objects.get(key);
      if (options.onlyIf?.etagMatches && current?.etag !== options.onlyIf.etagMatches) return null;
      const body = typeof value === 'string' ? new TextEncoder().encode(value) : new Uint8Array(value);
      const entry = { body, etag: `v${++version}`, uploaded: new Date(), httpMetadata: options.httpMetadata, customMetadata: options.customMetadata };
      objects.set(key, entry);
      return wrap(key, entry);
    },
    async delete(keys) {
      [].concat(keys).forEach((k) => objects.delete(k));
    },
    async list({ prefix }) {
      const matched = [...objects.entries()].filter(([k]) => k.startsWith(prefix)).map(([key, e]) => ({ key, uploaded: e.uploaded, customMetadata: e.customMetadata }));
      return { objects: matched, truncated: false };
    },
  };
}

const ORIGIN = 'https://chiragbhavsar.photography';
let env;
const call = (path, { method = 'GET', body, headers = {} } = {}) =>
  worker.fetch(
    new Request(`${ORIGIN}${path}`, {
      method,
      body: body === undefined ? undefined : typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body),
      headers: { Origin: ORIGIN, ...headers },
    }),
    env,
  );

const contentWithPhoto = () => {
  const content = emptyContent();
  content.photos['first-dance-abc123'] = {
    id: 'first-dance-abc123',
    name: 'first-dance.jpg',
    alt: '',
    caption: '',
    width: 3000,
    height: 2000,
    color: '#000000',
    lqip: null,
    widths: [480, 960],
    uploadedAt: null,
  };
  return content;
};

beforeEach(() => {
  env = {
    PHOTOS: memoryBucket(),
    PRIVATE: memoryBucket(),
    ASSETS: { fetch: () => new Response('asset') },
    ADMIN_DEV_BYPASS: '1',
  };
});

describe('dashboard API', () => {
  it('refuses requests when no login is set up', async () => {
    delete env.ADMIN_DEV_BYPASS;
    expect((await call('/api/admin/content')).status).toBe(401);
    expect((await call('/api/admin/login', { method: 'POST', body: { email: 'a@b.c', password: 'x' } })).status).toBe(503);
  });

  describe('email + password login', () => {
    const PASSWORD = 'correct horse battery';
    beforeEach(() => {
      delete env.ADMIN_DEV_BYPASS;
      const salt = Buffer.from('0123456789abcdef');
      env.ADMIN_EMAILS = 'owner@example.com';
      env.SESSION_SECRET = 'test-session-secret';
      env.ADMIN_PASSWORD_HASH = `pbkdf2$1000$${salt.toString('base64')}$${pbkdf2Sync(PASSWORD, salt, 1000, 32, 'sha256').toString('base64')}`;
    });
    const login = (email, password, ip = '1.2.3.4') =>
      call('/api/admin/login', { method: 'POST', body: { email, password }, headers: { 'CF-Connecting-IP': ip } });

    it('rejects a wrong password or an unknown email', async () => {
      expect((await login('owner@example.com', 'wrong password')).status).toBe(401);
      expect((await login('someone@example.com', PASSWORD)).status).toBe(401);
    });

    it('signs in with a session cookie that unlocks the API', async () => {
      const res = await login(' Owner@Example.com ', PASSWORD);
      expect(res.status).toBe(200);
      const cookie = res.headers.get('set-cookie');
      expect(cookie).toMatch(/HttpOnly; Secure; SameSite=Strict/);
      const session = await call('/api/admin/session', { headers: { Cookie: cookie.split(';')[0] } });
      expect(await session.json()).toEqual({ email: 'owner@example.com' });
    });

    it('rejects a tampered session cookie', async () => {
      const cookie = (await login('owner@example.com', PASSWORD)).headers.get('set-cookie').split(';')[0];
      const [name, value] = cookie.split('=');
      const forged = `${name}=${btoa(JSON.stringify({ email: 'owner@example.com', exp: Date.now() + 1e9 }))}.${value.split('.')[1]}`;
      expect((await call('/api/admin/session', { headers: { Cookie: forged } })).status).toBe(401);
    });

    it('locks out an address after repeated wrong passwords', async () => {
      for (let i = 0; i < 5; i++) await login('owner@example.com', 'nope', '9.9.9.9');
      expect((await login('owner@example.com', PASSWORD, '9.9.9.9')).status).toBe(429);
      expect((await login('owner@example.com', PASSWORD, '8.8.8.8')).status).toBe(200);
    });

    it('signs out by clearing the cookie', async () => {
      const res = await call('/api/admin/logout', { method: 'POST' });
      expect(res.headers.get('set-cookie')).toMatch(/Max-Age=0/);
    });
  });

  it('refuses cross-site writes', async () => {
    const res = await call('/api/admin/content', { method: 'PUT', body: emptyContent(), headers: { Origin: 'https://evil.example', 'If-Match': 'none' } });
    expect(res.status).toBe(403);
  });

  it('saves drafts with optimistic locking', async () => {
    const first = await call('/api/admin/content', { method: 'PUT', body: contentWithPhoto(), headers: { 'If-Match': 'none' } });
    expect(first.status).toBe(200);
    const { etag } = await first.json();

    const stale = await call('/api/admin/content', { method: 'PUT', body: contentWithPhoto(), headers: { 'If-Match': 'none' } });
    expect(stale.status).toBe(409);

    const second = await call('/api/admin/content', { method: 'PUT', body: contentWithPhoto(), headers: { 'If-Match': etag } });
    expect(second.status).toBe(200);
    const loaded = await (await call('/api/admin/content')).json();
    expect(loaded.unpublished).toBe(true);
    expect(Object.keys(loaded.content.photos)).toEqual(['first-dance-abc123']);
  });

  it('rejects invalid content', async () => {
    const content = emptyContent();
    content.home.hero = { photo: 'missing-123456' };
    const res = await call('/api/admin/content', { method: 'PUT', body: content, headers: { 'If-Match': 'none' } });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/not in the library/);
  });

  it('stores uploads under immutable public keys and rejects odd names', async () => {
    const ok = await call('/api/admin/photos/first-dance-abc123/files/960.avif', { method: 'PUT', body: new Uint8Array([1, 2, 3]) });
    expect(ok.status).toBe(200);
    expect(env.PHOTOS.objects.get('p/first-dance-abc123/960.avif').httpMetadata.cacheControl).toMatch(/immutable/);
    const bad = await call('/api/admin/photos/first-dance-abc123/files/..%2Findex.html', { method: 'PUT', body: new Uint8Array([1]) });
    expect(bad.status).toBe(400);
  });

  it('publishes the draft, records history and triggers the rebuild', async () => {
    env.DEPLOY_HOOK_URL = 'https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/test';
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
    const content = contentWithPhoto();
    content.home.hero = { photo: 'first-dance-abc123', focus: [50, 50] };
    const { etag } = await (await call('/api/admin/content', { method: 'PUT', body: content, headers: { 'If-Match': 'none' } })).json();

    const res = await call('/api/admin/publish', { method: 'POST', body: { etag } });
    expect(res.status).toBe(200);
    const result = await res.json();
    expect(result.build.triggered).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(env.DEPLOY_HOOK_URL, expect.objectContaining({ method: 'POST' }));
    expect(JSON.parse(new TextDecoder().decode(env.PHOTOS.objects.get('content/published.json').body)).home.hero.photo).toBe('first-dance-abc123');
    expect((await (await call('/api/admin/history')).json()).items).toHaveLength(1);
    expect((await (await call('/api/admin/content')).json()).unpublished).toBe(false);
    fetchMock.mockRestore();
  });

  it('treats an already-queued build as success and tolerates a pasted, quoted hook URL', async () => {
    env.DEPLOY_HOOK_URL = '  "https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/test"\n';
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ success: false, errors: [{ message: 'exists' }], result: { already_exists: true } }), { status: 409 }));
    const { etag } = await (await call('/api/admin/content', { method: 'PUT', body: contentWithPhoto(), headers: { 'If-Match': 'none' } })).json();
    const result = await (await call('/api/admin/publish', { method: 'POST', body: { etag } })).json();
    expect(result.build).toEqual({ triggered: true, queued: true });
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/test');
    vi.restoreAllMocks();
  });

  it('reports why a rebuild request was refused', async () => {
    env.DEPLOY_HOOK_URL = 'https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/bad';
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ success: false, errors: [{ message: 'Deploy hook not found' }] }), { status: 404 }));
    const { etag } = await (await call('/api/admin/content', { method: 'PUT', body: contentWithPhoto(), headers: { 'If-Match': 'none' } })).json();
    const result = await (await call('/api/admin/publish', { method: 'POST', body: { etag } })).json();
    expect(result.build).toEqual({ triggered: false, message: 'Cloudflare answered 404: Deploy hook not found' });
    vi.restoreAllMocks();
  });

  it('cleans up deleted photos on a later publish, never ones the live site or a fresh upload uses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
    const DAY = 864e5;
    const upload = async (id, ageMs) => {
      await call(`/api/admin/photos/${id}/files/fallback.jpg`, { method: 'PUT', body: new Uint8Array([1]) });
      env.PHOTOS.objects.get(`p/${id}/fallback.jpg`).uploaded = new Date(Date.now() - ageMs);
    };
    await upload('first-dance-abc123', DAY); // in the library
    await upload('old-removed-111111', DAY); // deleted from the library long ago
    await upload('in-progress-222222', 0); // still uploading: not in any content yet

    const publishLibrary = async (content) => {
      const current = await (await call('/api/admin/content')).json();
      const { etag } = await (await call('/api/admin/content', { method: 'PUT', body: content, headers: { 'If-Match': current.etag } })).json();
      return call('/api/admin/publish', { method: 'POST', body: { etag } });
    };

    // First publish: "old-removed" was never published and is not in the draft → cleaned up.
    expect((await publishLibrary(contentWithPhoto())).status).toBe(200);
    expect(env.PHOTOS.objects.has('p/old-removed-111111/fallback.jpg')).toBe(false);
    expect(env.PHOTOS.objects.has('p/first-dance-abc123/fallback.jpg')).toBe(true);
    expect(env.PHOTOS.objects.has('p/in-progress-222222/fallback.jpg')).toBe(true);

    // Deleting a published photo keeps its files while the live site may still show it…
    await publishLibrary(emptyContent());
    expect(env.PHOTOS.objects.has('p/first-dance-abc123/fallback.jpg')).toBe(true);
    // …and removes them on the next publish.
    await publishLibrary(emptyContent());
    expect(env.PHOTOS.objects.has('p/first-dance-abc123/fallback.jpg')).toBe(false);
    vi.restoreAllMocks();
  });

  it('restores an earlier version without photos whose files are gone', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
    const content = contentWithPhoto();
    content.home.hero = { photo: 'first-dance-abc123', focus: [50, 50] };
    const { etag } = await (await call('/api/admin/content', { method: 'PUT', body: content, headers: { 'If-Match': 'none' } })).json();
    await call('/api/admin/publish', { method: 'POST', body: { etag } });
    const [version] = (await (await call('/api/admin/history')).json()).items;
    const current = await (await call('/api/admin/content')).json();
    const restored = await (await call('/api/admin/history/restore', { method: 'POST', body: { key: version.key, etag: current.etag } })).json();
    expect(restored.content.photos).toEqual({});
    expect(restored.content.home.hero).toBeNull();
    vi.restoreAllMocks();
  });

  it('serves pages from static assets', async () => {
    expect(await (await call('/portfolio/wedding')).text()).toBe('asset');
  });
});
