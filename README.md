# Shreeji Studio — Photography Portfolio

Portfolio website for **Shreeji Studio**, photography by **Chirag Bhavsar**.
A fast, accessible, SEO-ready single-page app with per-page static HTML,
built so the photographer's real high-resolution work can be dropped in
without hurting performance.

```bash
npm install
npm run dev        # http://localhost:3000
```

---

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload (also processes `photos/`) |
| `npm run build` | Production build into `dist/` — optimizes photos, prerenders every route, writes `sitemap.xml` / `robots.txt` |
| `npm run preview` | Serve the production build locally (http://localhost:4173) |
| `npm run photos` | Run the photo pipeline on its own |
| `npm test` | Unit/component tests (Vitest) |
| `npm run lint` | ESLint (incl. React Hooks / React Compiler rules) |
| `npm run check` | lint + test + build — run before deploying |

Requires Node 20.19+.

---

## Before going live

1. **Domain** — set `url` in [`src/config/site.js`](src/config/site.js). It drives canonical URLs, social previews and the sitemap.
2. **Real photos** — see [Adding photos](#adding-photos). Every image is currently an Unsplash placeholder.
3. **Portrait** — replace the About placeholder in [`src/content/about.js`](src/content/about.js).
4. **Check the details** in `site.js` (phone, WhatsApp, email, Instagram, city) and in [`src/content/services.js`](src/content/services.js).
5. When no Unsplash placeholders remain, delete the `preconnect` to `images.unsplash.com` in [`index.html`](index.html).

---

## Adding photos

1. Export photos as JPEG (sRGB, long edge 2560–4000 px) and put them in `photos/`, e.g. `photos/wedding/first-dance.jpg`.
2. Reference them from a content file:

   ```js
   // src/content/portfolio.js
   import { local } from '../lib/photo-source.js';

   local('wedding/first-dance.jpg', { alt: 'Couple’s first dance under string lights', caption: 'First Dance' })
   ```

That's it. On `dev`/`build`, each photo becomes AVIF + WebP at up to six widths
(480 → 2560 px, never upscaled), a JPEG fallback, a blurred preview and a
dominant colour, with EXIF/GPS metadata stripped. Filenames are content-hashed
so they can be cached forever, and unchanged photos are skipped on later builds.
Details: [`photos/README.md`](photos/README.md).

Every image on the site goes through one component, `<Photo>`, which serves the
right size via `srcset`/`sizes`, reserves its aspect ratio (no layout shift),
lazy-loads below the fold, fades in over the placeholder and degrades gracefully
if a file fails to load. Placeholders (`unsplash(...)`) and local photos
(`local(...)`) render identically, so photos can be replaced one at a time.

---

## Editing content

All text and data live in plain JS files — no component changes needed:

| File | Contents |
|---|---|
| `src/config/site.js` | Name, domain, contact details, social links, stats |
| `src/content/home.js` | Homepage hero photo |
| `src/content/portfolio.js` | Categories (title, tagline, SEO description, cover, hero, gallery) and the homepage featured strip |
| `src/content/services.js` | Services (summary, intro, details, inclusions, related category) |
| `src/content/about.js` | Bio and portrait |

Adding a category or service automatically adds its page, navigation, sitemap
entry and SEO metadata.

---

## Architecture

```
index.html                 entry HTML; inline script decides whether the intro plays
photos/                    original photos (source of truth for imagery)
public/                    favicons, manifest, hosting headers (_headers)
scripts/
  photos/                  sharp pipeline + Vite plugin (virtual:photos manifest)
  prerender/               post-build: per-route HTML <head>, sitemap, robots, 404
src/
  main.jsx                 bootstrap, fonts, stale-deploy recovery
  app/                     router (lazy routes), persistent layout, error boundary
  config/ content/         site settings and page content (plain data)
  layout/                  header + mobile menu, footer, cursor glow, scroll progress
  sections/                homepage sections; featured/ holds the WebGL gallery
  pages/                   Home, Category, Service, 404
  components/              Photo, Lightbox, PageHero, Reveal, Icons
  hooks/ lib/              reveal observer, focus trap, scroll lock, SEO, intro state…
  styles/                  design tokens + base styles (components carry their own CSS)
```

**Stack:** React 19, React Router 7 (data router), Vite 8, OGL (WebGL gallery),
sharp (build-time images), self-hosted variable fonts (Cormorant Garamond,
Montserrat). No CSS framework, no animation library — motion uses CSS
transitions and the Web Animations API.

### Routing & navigation
- One persistent layout; pages are code-split and loaded on demand (and
  prefetched when a visitor hovers or focuses a link).
- `ScrollRestoration` restores positions on back/forward and jumps to `#section`
  links; clicking a section link on the homepage glides there instead.
- The lightbox state lives in the URL (`/portfolio/wedding?photo=3`): photos are
  shareable, and the phone's back button closes the viewer.
- Unknown URLs render a `noindex` 404 page; runtime errors render a recovery
  page instead of a blank screen, and stale code after a deploy triggers a reload.

### SEO
- Each route is prerendered to its own HTML file (`/portfolio/wedding` →
  `portfolio/wedding.html`) with its title, description, canonical URL,
  Open Graph/Twitter tags and JSON-LD (LocalBusiness, ImageGallery, Service,
  BreadcrumbList) — visible to crawlers and link previews without JavaScript.
  The same metadata is applied client-side on navigation.
- `sitemap.xml` includes image entries for every gallery photo.
- Prerendered pages preload their JS chunk, the fonts and the hero image.

### Performance
- Initial JS ≈ 115 KB gzipped (React + router + shell); each page adds 1–7 KB.
  The WebGL gallery (≈ 19 KB) loads separately, only on the homepage.
- The gallery renders only while visible, pauses in background tabs, frees its
  GPU context on unmount, shares textures between repeated items and runs at
  the same speed on 60 Hz and 120 Hz screens. Without WebGL it falls back to a
  swipeable photo row.
- Scroll-driven UI (header state, progress bar, cursor glow) is throttled to
  animation frames and avoids React re-renders.

### Accessibility
- Skip link, landmark structure, one `h1` per page, focus moved to the new page
  on navigation, visible focus styles.
- Mobile menu and lightbox trap focus, close on Escape, restore focus, and make
  the rest of the page inert.
- Text colours meet WCAG AA contrast on black; form fields have labels and
  announced inline errors.
- `prefers-reduced-motion` disables the intro, reveal motion, film-grain
  animation and gallery auto-scroll.

### The intro
Plays on every full load of the homepage, including reloads, starting the page
from the top — but not when navigating back to the homepage within the site.
Skipped for `#section` deep links and reduced-motion users; any key, click,
scroll or touch skips it. It never blocks
the page: if it can't run, the page is revealed automatically.

---

## Deploying

`npm run build` produces a fully static `dist/` folder.

- **Cloudflare Workers** (current host) — the Worker is connected to the GitHub
  repo, so pushing to `master` deploys. `wrangler.jsonc` holds the settings
  (it runs the build, serves `dist/`, returns `404.html` for unknown URLs) and
  `.node-version` pins Node 22. Deploy by hand with `npx wrangler deploy`.
- **Netlify / Cloudflare Pages** — build command `npm run build`, publish `dist`.
  `public/_headers` sets long-term caching for `/assets` and `/photos` plus
  security headers; unknown URLs get `404.html`.
- **Vercel** — `vercel.json` is included (clean URLs, the same headers).
- **Any static host** — serve `dist/`, map extensionless URLs to `.html` files,
  and use `404.html` for missing pages.

The host must be able to install `sharp` (all of the above can). Processed
photos are not committed; they are regenerated from `photos/` on each build.
