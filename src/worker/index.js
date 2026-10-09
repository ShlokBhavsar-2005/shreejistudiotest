/**
 * Cloudflare Worker: serves the static site (via the ASSETS binding) and the
 * dashboard API. Only /api/* reaches this code (see run_worker_first in
 * wrangler.jsonc); every page and asset is served straight from the CDN.
 *
 *   POST   /api/admin/login                    sign in (email + password) → session cookie
 *   POST   /api/admin/logout                   sign out
 *   GET    /api/admin/session                  who is signed in
 *   GET    /api/admin/content                  the draft (+ publish status)
 *   PUT    /api/admin/content                  save the draft (If-Match: <etag>)
 *   PUT    /api/admin/photos/:id/files/:name   upload one optimized file of a photo
 *   PUT    /api/admin/photos/:id/original      upload the full-size master (private)
 *   POST   /api/admin/publish                  publish the draft and rebuild the site
 *   GET    /api/admin/history                  recent publishes
 *   POST   /api/admin/history/restore          load an earlier publish into the draft
 *   GET    /api/media/:key                     public photo files (local development)
 *
 * Storage: PHOTOS (public bucket, photos.<domain>) holds p/<id>/* and
 * content/published.json; PRIVATE holds the draft, publish history and originals.
 *
 * Deleting a photo in the dashboard only removes it from the draft. Its files
 * are removed by a later publish, once neither the new nor the previously
 * published content uses it — so the live site (which keeps showing the old
 * version until its rebuild finishes) never loses an image it still shows.
 */
import { ContentError, emptyContent, PHOTO_FILE_PATTERN, PHOTO_ID_PATTERN, removePhoto, validateContent } from '../cms/schema.js';
import { clearSessionCookie, login, requireAdmin } from './auth.js';

const DRAFT_KEY = 'content/draft.json';
const PUBLISHED_KEY = 'content/published.json';
const PUBLISH_META_KEY = 'content/published-meta.json';
const HISTORY_PREFIX = 'content/history/';
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_ORIGINAL_BYTES = 60 * 1024 * 1024;
const MAX_CONTENT_BYTES = 4 * 1024 * 1024;
const IMMUTABLE = 'public, max-age=31536000, immutable';
// Files newer than this are never cleaned up: they may belong to an upload still in progress.
const CLEANUP_GRACE_MS = 6 * 60 * 60 * 1000;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

const readJson = async (bucket, key) => {
  const object = await bucket.get(key);
  return object ? { data: await object.json(), etag: object.etag } : null;
};

async function readBody(request, limit) {
  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > limit) throw new HttpError(413, 'File is too large');
  const body = await request.arrayBuffer();
  if (body.byteLength > limit) throw new HttpError(413, 'File is too large');
  if (!body.byteLength) throw new HttpError(400, 'Empty upload');
  return body;
}

const CONTENT_TYPES = { avif: 'image/avif', webp: 'image/webp', jpg: 'image/jpeg' };

// ── Handlers ────────────────────────────────────────────────────────────────

async function getContent(env) {
  const [draft, meta] = await Promise.all([readJson(env.PRIVATE, DRAFT_KEY), readJson(env.PRIVATE, PUBLISH_META_KEY)]);
  let content = draft?.data;
  if (!content) content = (await readJson(env.PHOTOS, PUBLISHED_KEY))?.data ?? emptyContent();
  return json({
    content,
    etag: draft?.etag ?? 'none',
    publishedAt: meta?.data.publishedAt ?? null,
    unpublished: draft ? draft.etag !== meta?.data.draftEtag : false,
  });
}

async function saveContent(request, env) {
  const ifMatch = request.headers.get('If-Match');
  if (!ifMatch) throw new HttpError(428, 'Missing If-Match');
  const raw = await readBody(request, MAX_CONTENT_BYTES);
  const content = validateContent(JSON.parse(new TextDecoder().decode(raw)));
  const body = JSON.stringify(content);
  const options = { httpMetadata: { contentType: 'application/json' } };

  let saved;
  if (ifMatch === 'none') {
    // First save: only if nobody else created the draft meanwhile.
    if (await env.PRIVATE.head(DRAFT_KEY)) saved = null;
    else saved = await env.PRIVATE.put(DRAFT_KEY, body, options);
  } else {
    saved = await env.PRIVATE.put(DRAFT_KEY, body, { ...options, onlyIf: { etagMatches: ifMatch } });
  }
  if (!saved) throw new HttpError(409, 'The draft was changed in another tab or device. Reload to get the latest version.');
  return json({ etag: saved.etag, content });
}

async function uploadFile(request, env, id, name) {
  if (!PHOTO_ID_PATTERN.test(id) || !PHOTO_FILE_PATTERN.test(name)) throw new HttpError(400, 'Invalid file name');
  const body = await readBody(request, MAX_FILE_BYTES);
  await env.PHOTOS.put(`p/${id}/${name}`, body, {
    httpMetadata: { contentType: CONTENT_TYPES[name.split('.').pop()], cacheControl: IMMUTABLE },
  });
  return json({ ok: true });
}

async function uploadOriginal(request, env, id) {
  if (!PHOTO_ID_PATTERN.test(id)) throw new HttpError(400, 'Invalid photo id');
  const body = await readBody(request, MAX_ORIGINAL_BYTES);
  await env.PRIVATE.put(`originals/${id}.jpg`, body, { httpMetadata: { contentType: 'image/jpeg' } });
  return json({ ok: true });
}

/**
 * Deletes the files of photos that are in neither the new nor the previous
 * published content nor the draft library, and weren't uploaded in the last few hours.
 */
async function cleanUpPhotos(env, keep) {
  const byId = new Map();
  let cursor;
  do {
    const page = await env.PHOTOS.list({ prefix: 'p/', cursor });
    page.objects.forEach((object) => {
      const id = object.key.split('/')[1];
      const entry = byId.get(id) ?? { keys: [], newest: 0 };
      entry.keys.push(object.key);
      entry.newest = Math.max(entry.newest, new Date(object.uploaded).getTime() || Date.now());
      byId.set(id, entry);
    });
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);

  let removed = 0;
  for (const [id, entry] of byId) {
    if (keep.has(id) || Date.now() - entry.newest < CLEANUP_GRACE_MS) continue;
    for (let i = 0; i < entry.keys.length; i += 1000) await env.PHOTOS.delete(entry.keys.slice(i, i + 1000));
    await env.PRIVATE.delete(`originals/${id}.jpg`);
    removed++;
  }
  return removed;
}

/**
 * Starts a Workers Builds build through the deploy hook. A build that is
 * already queued for the branch counts as success: it will fetch the newest
 * published content when it runs.
 */
async function triggerRebuild(env) {
  // Pasting the secret into a terminal can add quotes, spaces or a newline.
  const url = String(env.DEPLOY_HOOK_URL ?? '')
    .trim()
    .replace(/^["']|["']$/g, '');
  if (!/^https:\/\/\S+$/.test(url)) {
    return { triggered: false, message: 'The rebuild link is not set up correctly. On the computer, copy the deploy hook URL and run: npm run admin:deploy-hook' };
  }
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'user-agent': 'shreeji-dashboard/1.0', accept: 'application/json' },
    });
    const text = await response.text();
    let body = null;
    try {
      body = JSON.parse(text);
    } catch {
      // Not JSON; reported below.
    }
    console.log('Deploy hook response', response.status, text.slice(0, 500));
    if (response.ok && body?.success !== false) return { triggered: true, queued: Boolean(body?.result?.already_exists) };
    if (body?.result?.already_exists) return { triggered: true, queued: true };
    const reason = body?.errors?.map((e) => e.message).join('; ') || text.slice(0, 160) || response.statusText;
    return { triggered: false, message: `Cloudflare answered ${response.status}: ${reason}` };
  } catch (error) {
    console.error('Deploy hook request failed', error);
    return { triggered: false, message: `Rebuild request failed: ${error.message}` };
  }
}

async function publish(request, env, admin, ctx) {
  const { etag } = await request.json().catch(() => ({}));
  const draft = await readJson(env.PRIVATE, DRAFT_KEY);
  if (!draft) throw new HttpError(409, 'Nothing to publish yet');
  if (etag && etag !== draft.etag) throw new HttpError(409, 'The draft changed since you loaded it. Reload and try again.');

  const content = validateContent(draft.data);
  const previous = await readJson(env.PHOTOS, PUBLISHED_KEY);
  const publishedAt = new Date().toISOString();
  const body = JSON.stringify({ ...content, publishedAt });
  await env.PHOTOS.put(PUBLISHED_KEY, body, {
    // Read by the site build; never cache an old version.
    httpMetadata: { contentType: 'application/json', cacheControl: 'no-cache' },
  });
  await Promise.all([
    env.PRIVATE.put(`${HISTORY_PREFIX}${publishedAt}.json`, body, {
      httpMetadata: { contentType: 'application/json' },
      customMetadata: { by: admin.email },
    }),
    env.PRIVATE.put(PUBLISH_META_KEY, JSON.stringify({ publishedAt, draftEtag: draft.etag, by: admin.email })),
  ]);
  const build = await triggerRebuild(env);
  const keep = new Set([...Object.keys(content.photos), ...Object.keys(previous?.data?.photos ?? {})]);
  const cleanup = cleanUpPhotos(env, keep).catch((error) => console.error('Photo cleanup failed', error));
  if (ctx?.waitUntil) ctx.waitUntil(cleanup);
  else await cleanup;
  return json({ publishedAt, build });
}

async function listHistory(env) {
  const page = await env.PRIVATE.list({ prefix: HISTORY_PREFIX, include: ['customMetadata'] });
  const items = page.objects
    .map((o) => ({ key: o.key, publishedAt: o.key.slice(HISTORY_PREFIX.length, -'.json'.length), by: o.customMetadata?.by ?? null }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 30);
  return json({ items });
}

async function restoreHistory(request, env) {
  const { key, etag } = await request.json().catch(() => ({}));
  if (typeof key !== 'string' || !key.startsWith(HISTORY_PREFIX) || key.includes('..')) throw new HttpError(400, 'Invalid version');
  const version = await readJson(env.PRIVATE, key);
  if (!version) throw new HttpError(404, 'That version no longer exists');
  const content = validateContent(version.data);
  // Photos deleted since then may have been cleaned up; leave them out rather than show broken images.
  const present = await Promise.all(Object.keys(content.photos).map(async (id) => [id, Boolean(await env.PHOTOS.head(`p/${id}/fallback.jpg`))]));
  present.filter(([, exists]) => !exists).forEach(([id]) => removePhoto(content, id));
  const options = { httpMetadata: { contentType: 'application/json' } };
  const saved =
    etag && etag !== 'none'
      ? await env.PRIVATE.put(DRAFT_KEY, JSON.stringify(content), { ...options, onlyIf: { etagMatches: etag } })
      : await env.PRIVATE.put(DRAFT_KEY, JSON.stringify(content), options);
  if (!saved) throw new HttpError(409, 'The draft changed in another tab. Reload and try again.');
  return json({ content, etag: saved.etag });
}

async function serveMedia(env, key) {
  const object = await env.PHOTOS.get(key);
  if (!object) return new Response('Not found', { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  return new Response(object.body, { headers });
}

// ── Routing ─────────────────────────────────────────────────────────────────

async function handleAdmin(request, env, ctx, path) {
  // Browsers always send Origin on these methods; refuse writes from other sites.
  if (request.method !== 'GET' && request.headers.get('Origin') !== new URL(request.url).origin) {
    throw new HttpError(403, 'Cross-site request refused');
  }
  const { method } = request;
  if (path === 'login' && method === 'POST') {
    const result = await login(request, env);
    if (!result.ok) return json({ error: result.error }, result.status);
    return json({ ok: true }, 200, { 'set-cookie': result.cookie });
  }
  if (path === 'logout' && method === 'POST') return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() });

  let admin;
  try {
    admin = await requireAdmin(request, env);
  } catch (error) {
    throw new HttpError(401, error.message);
  }

  let match;
  if (path === 'session' && method === 'GET') return json({ email: admin.email });
  if (path === 'content' && method === 'GET') return getContent(env);
  if (path === 'content' && method === 'PUT') return saveContent(request, env);
  if (path === 'publish' && method === 'POST') return publish(request, env, admin, ctx);
  if (path === 'history' && method === 'GET') return listHistory(env);
  if (path === 'history/restore' && method === 'POST') return restoreHistory(request, env);
  if ((match = path.match(/^photos\/([^/]+)\/files\/([^/]+)$/)) && method === 'PUT') return uploadFile(request, env, match[1], match[2]);
  if ((match = path.match(/^photos\/([^/]+)\/original$/)) && method === 'PUT') return uploadOriginal(request, env, match[1]);
  throw new HttpError(404, 'Not found');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/api/admin/')) return await handleAdmin(request, env, ctx, url.pathname.slice('/api/admin/'.length));
      if (url.pathname.startsWith('/api/media/') && request.method === 'GET') {
        return await serveMedia(env, decodeURIComponent(url.pathname.slice('/api/media/'.length)));
      }
      if (url.pathname.startsWith('/api/')) return json({ error: 'Not found' }, 404);
      return env.ASSETS.fetch(request);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status);
      if (error instanceof ContentError) return json({ error: error.message }, 400);
      if (error instanceof SyntaxError) return json({ error: 'Malformed request' }, 400);
      console.error(error);
      return json({ error: 'Something went wrong on the server' }, 500);
    }
  },
};
