/**
 * After `vite build`, writes one HTML file per route with that route's
 * <title>, meta description, canonical URL, Open Graph/Twitter tags and
 * JSON-LD baked in — so search engines and link previews get correct
 * metadata without executing JavaScript, and every URL resolves to a real
 * file on any static host. Also emits sitemap.xml, robots.txt and 404.html,
 * and adds preload hints for the route's JS chunk, fonts and hero image.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PAGE_MODULES = {
  home: 'src/pages/HomePage.jsx',
  category: 'src/pages/CategoryPage.jsx',
  notFound: 'src/pages/NotFoundPage.jsx',
  admin: 'src/admin/AdminPage.jsx',
};

// Code a page needs right after its own chunk (the homepage's WebGL gallery).
const EXTRA_MODULES = { home: ['src/sections/featured/CircularGallery.jsx'] };

const FONT_PRELOADS = [
  /cormorant-garamond-latin-wght-normal-[\w-]+\.woff2$/,
  // The homepage hero name and the header subtitle are set in the italic.
  /cormorant-garamond-latin-wght-italic-[\w-]+\.woff2$/,
  /montserrat-latin-wght-normal-[\w-]+\.woff2$/,
];

const escapeAttr = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeXml = escapeAttr;

const pageForRoute = (route) =>
  route === '/admin' ? 'admin' : route === '/' ? 'home' : route.startsWith('/portfolio/') ? 'category' : 'notFound';

const renderTag = ({ tag, attrs }) =>
  `<${tag} ${Object.entries(attrs)
    .map(([k, v]) => `${k}="${escapeAttr(v)}"`)
    .join(' ')} data-seo>`;

const renderJsonLd = (data) =>
  `<script type="application/ld+json" data-seo>${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** JS/CSS files a lazily-loaded page chunk needs, excluding what index.html already loads. */
function chunkAssets(viteManifest, key, alreadyLoaded) {
  const js = new Set();
  const css = new Set();
  const visit = (k, seen = new Set()) => {
    if (seen.has(k)) return;
    seen.add(k);
    const chunk = viteManifest[k];
    if (!chunk) return;
    if (!alreadyLoaded(chunk.file)) js.add(chunk.file);
    chunk.css?.forEach((file) => !alreadyLoaded(file) && css.add(file));
    chunk.imports?.forEach((i) => visit(i, seen));
  };
  visit(key);
  return { js: [...js], css: [...css] };
}

function heroPreload(photo, manifest, resolvePhoto) {
  const resolved = resolvePhoto(photo, manifest);
  if (!resolved) return '';
  const avif = resolved.sources.find((s) => s.type === 'image/avif');
  if (avif) {
    return `<link rel="preload" as="image" type="image/avif" imagesrcset="${escapeAttr(avif.srcset)}" imagesizes="100vw" fetchpriority="high">`;
  }
  return `<link rel="preload" as="image" href="${escapeAttr(resolved.src)}" imagesrcset="${escapeAttr(resolved.srcSet)}" imagesizes="100vw" fetchpriority="high">`;
}

export default function prerenderPlugin({ getPhotoManifest }) {
  let config;

  return {
    name: 'shreeji:prerender',
    apply: 'build',

    configResolved(resolved) {
      config = resolved;
    },

    async closeBundle() {
      const root = config.root;
      const outDir = path.resolve(root, config.build.outDir);
      const importSrc = (file) => import(pathToFileURL(path.join(root, file)).href);
      const [{ buildRouteMeta, createImageUrlResolver, getRoutes, metaTags }, { site, absoluteUrl }, { categories }, { resolvePhoto }] =
        await Promise.all([
          importSrc('src/lib/seo.js'),
          importSrc('src/config/site.js'),
          importSrc('src/content/portfolio.js'),
          importSrc('src/lib/photo-source.js'),
        ]);

      const photoManifest = getPhotoManifest();
      const resolveImageUrl = createImageUrlResolver(photoManifest);
      const template = await fs.readFile(path.join(outDir, 'index.html'), 'utf8');
      const viteManifest = JSON.parse(await fs.readFile(path.join(outDir, '.vite', 'manifest.json'), 'utf8'));
      const alreadyLoaded = (file) => template.includes(file);

      const assetFiles = await fs.readdir(path.join(outDir, 'assets'));
      const fontLinks = FONT_PRELOADS.map((re) => assetFiles.find((f) => re.test(f)))
        .filter(Boolean)
        .map((f) => `<link rel="preload" as="font" type="font/woff2" href="/assets/${f}" crossorigin>`);

      const renderPage = (route) => {
        const meta = buildRouteMeta(route, photoManifest);
        const name = pageForRoute(route);
        const needed = [PAGE_MODULES[name], ...(EXTRA_MODULES[name] ?? [])].map((key) => chunkAssets(viteManifest, key, alreadyLoaded));
        const js = [...new Set(needed.flatMap((a) => a.js))];
        const css = [...new Set(needed.flatMap((a) => a.css))];
        const head = [
          ...metaTags(meta).map(renderTag),
          ...meta.jsonLd.map(renderJsonLd),
          ...fontLinks,
          meta.preloadPhoto ? heroPreload(meta.preloadPhoto, photoManifest, resolvePhoto) : '',
        ].filter(Boolean);
        // After Vite's own tags, so route CSS cascades after the base styles.
        const routeAssets = [
          ...css.map((f) => `<link rel="stylesheet" crossorigin href="/${f}">`),
          ...js.map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`),
        ];

        return template
          .replace(/<title>.*?<\/title>/s, () => `<title>${escapeAttr(meta.title)}</title>`)
          .replace('<!--app-head-->', () => head.join('\n    '))
          .replace('</head>', () => `  ${routeAssets.join('\n    ')}\n  </head>`);
      };

      const routes = getRoutes();
      for (const route of routes) {
        // "/portfolio/wedding" → portfolio/wedding.html: served at the extensionless URL by
        // Netlify, Cloudflare Pages, GitHub Pages and Vercel (cleanUrls), with no trailing slash.
        const file = route === '/' ? 'index.html' : `${route.slice(1)}.html`;
        await fs.mkdir(path.dirname(path.join(outDir, file)), { recursive: true });
        await fs.writeFile(path.join(outDir, file), renderPage(route));
      }
      await fs.writeFile(path.join(outDir, '404.html'), renderPage('/404'));
      // The dashboard (behind Cloudflare Access): noindex, not in the sitemap.
      await fs.writeFile(path.join(outDir, 'admin.html'), renderPage('/admin'));

      // Sitemap with image entries (helps photos surface in image search).
      const today = new Date().toISOString().slice(0, 10);
      const imagesFor = (route) => {
        const category = categories.find((c) => route === `/portfolio/${c.slug}`);
        if (!category) return [];
        return [...new Set(category.photos.map(resolveImageUrl).filter(Boolean))];
      };
      const urls = routes.map((route) => {
        const images = imagesFor(route)
          .map((url) => `\n    <image:image><image:loc>${escapeXml(url)}</image:loc></image:image>`)
          .join('');
        return `  <url>\n    <loc>${escapeXml(absoluteUrl(route))}</loc>\n    <lastmod>${today}</lastmod>${images}\n  </url>`;
      });
      await fs.writeFile(
        path.join(outDir, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`,
      );
      await fs.writeFile(path.join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${site.url}/sitemap.xml\n`);

      config.logger.info(`[prerender] ${routes.length} routes + 404.html, admin.html, sitemap.xml, robots.txt`, { timestamp: true });
    },
  };
}
