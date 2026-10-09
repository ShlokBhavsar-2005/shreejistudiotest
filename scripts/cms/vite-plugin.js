import path from 'node:path';
import { Readable } from 'node:stream';
import { normalizePath } from 'vite';
import { validateContent } from '../../src/cms/schema.js';

const PUBLISHED_MODULE = 'src/content/published.js';
const PUBLISHED_KEY = 'content/published.json';

/**
 * Connects the site to the dashboard content.
 *
 * Build: downloads content/published.json from the public photo bucket and
 * swaps it into src/content/published.js (and hands it to the prerender step
 * via a global). In CI a failed download fails the build, so a network blip
 * can never publish the site without its photos; locally it falls back to
 * the defaults with a warning.
 *
 * Dev: runs the Worker's /api routes inside the Vite server against local,
 * simulated R2 buckets (wrangler's platform proxy, stored in .wrangler/), with
 * the login check bypassed — so the dashboard works fully offline.
 */
export default function cmsPlugin({ photosUrl }) {
  let config;
  let published = null;
  let proxyPromise = null;
  const isCI = () => Boolean(process.env.CI || process.env.WORKERS_CI);

  const platform = () => {
    proxyPromise ??= import('wrangler').then(({ getPlatformProxy }) =>
      getPlatformProxy({ configPath: path.join(config.root, 'wrangler.jsonc'), persist: true }),
    );
    return proxyPromise;
  };

  async function fetchPublished() {
    if (process.env.CMS_SKIP) return null;
    const url = process.env.CMS_CONTENT_URL ?? `${photosUrl}/${PUBLISHED_KEY}`;
    try {
      const response = await fetch(url, { headers: { 'cache-control': 'no-cache' } });
      if (response.status === 404) {
        config.logger.info('[cms] Nothing published yet — using default content', { timestamp: true });
        return null;
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const content = validateContent(await response.json());
      config.logger.info(`[cms] Using published content (${Object.keys(content.photos).length} photos)`, { timestamp: true });
      return { base: `${photosUrl}/p`, content };
    } catch (error) {
      const message = `[cms] Could not load ${url}: ${error.message}`;
      if (isCI()) throw new Error(message, { cause: error });
      config.logger.warn(`${message} — building with default content`, { timestamp: true });
      return null;
    }
  }

  async function readLocalPublished() {
    const { env } = await platform();
    const object = await env.PHOTOS.get(PUBLISHED_KEY);
    if (!object) return null;
    try {
      return { base: '/api/media/p', content: validateContent(await object.json()) };
    } catch (error) {
      config.logger.warn(`[cms] Local published content is invalid: ${error.message}`);
      return null;
    }
  }

  const isPublishedModule = (id) => path.resolve(id.split('?')[0]) === path.resolve(config.root, PUBLISHED_MODULE);

  return {
    name: 'shreeji:cms',
    enforce: 'pre',

    configResolved(resolved) {
      config = resolved;
    },

    async buildStart() {
      if (config.command !== 'build') return;
      published = await fetchPublished();
      // The prerender step imports the content modules directly in Node.
      globalThis.__SHREEJI_PUBLISHED__ = published;
    },

    async load(id) {
      if (!isPublishedModule(id)) return null;
      if (config.command === 'serve' && !process.env.VITEST) published = await readLocalPublished();
      return `export default ${JSON.stringify(published)};`;
    },

    configureServer(server) {
      const invalidatePublished = () => {
        const file = normalizePath(path.resolve(config.root, PUBLISHED_MODULE));
        server.moduleGraph.getModulesByFile(file)?.forEach((mod) => server.moduleGraph.invalidateModule(mod));
      };
      // Every full page load re-reads what was last published locally.
      server.middlewares.use((req, _res, next) => {
        if (req.headers.accept?.includes('text/html')) invalidatePublished();
        next();
      });

      server.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith('/api/')) return next();
        try {
          const [{ env }, worker] = await Promise.all([platform(), server.ssrLoadModule('/src/worker/index.js')]);
          const hasBody = !['GET', 'HEAD'].includes(req.method);
          const request = new Request(`http://${req.headers.host}${req.url}`, {
            method: req.method,
            headers: Object.entries(req.headers).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : [[k, v]])),
            body: hasBody ? Readable.toWeb(req) : undefined,
            duplex: hasBody ? 'half' : undefined,
          });
          const response = await worker.default.fetch(request, {
            ...env,
            ADMIN_DEV_BYPASS: '1',
            ASSETS: { fetch: () => new Response('Not found', { status: 404 }) },
          });
          if (req.url.startsWith('/api/admin/publish') && response.ok) invalidatePublished();
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          next(error);
        }
      });

      server.httpServer?.on('close', () => proxyPromise?.then((p) => p.dispose()));
    },
  };
}
