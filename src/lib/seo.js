/**
 * Per-route SEO metadata: title, description, canonical URL, social image and
 * structured data (JSON-LD).
 *
 * Shared by the browser (updates <head> on navigation) and the build
 * (writes static <head> tags into each route's HTML so crawlers and link
 * previews see them without running JavaScript). Pure — no DOM, no Vite.
 */
import { absoluteUrl, site } from '../config/site.js';
import { home } from '../content/home.js';
import { categories, featured, getCategory } from '../content/portfolio.js';
import { getService, services } from '../content/services.js';
import { cmsFallbackSize, cmsFallbackUrl, unsplashUrl } from './photo-source.js';

const SHARE_WIDTH = 1200;
const SHARE_HEIGHT = 630;
const BUSINESS_ID = `${site.url}/#business`;

export const normalizePath = (pathname) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname) || '/';

/** Returns a function mapping a photo reference to an absolute social-share image. */
export function createShareImageResolver(manifest = {}) {
  return (photo) => {
    if (!photo) return null;
    if (photo.type === 'unsplash') {
      return {
        url: unsplashUrl(photo, SHARE_WIDTH, { format: 'jpg', ratio: SHARE_WIDTH / SHARE_HEIGHT, quality: 80 }),
        width: SHARE_WIDTH,
        height: SHARE_HEIGHT,
        alt: photo.alt,
      };
    }
    if (photo.type === 'cms') {
      return { url: cmsFallbackUrl(photo), ...cmsFallbackSize(photo), alt: photo.alt };
    }
    const entry = photo.type === 'local' ? manifest[photo.key] : null;
    if (!entry) return null;
    return {
      url: absoluteUrl(entry.src),
      width: entry.srcWidth,
      height: Math.round((entry.height * entry.srcWidth) / entry.width),
      alt: photo.alt,
    };
  };
}

/** Absolute URL of a photo at full aspect ratio (image sitemaps, structured data). */
export function createImageUrlResolver(manifest = {}) {
  return (photo) => {
    if (photo?.type === 'unsplash') return unsplashUrl(photo, 1600, { format: 'jpg', quality: 80 });
    if (photo?.type === 'cms') return cmsFallbackUrl(photo);
    const entry = photo?.type === 'local' ? manifest[photo.key] : null;
    return entry ? absoluteUrl(entry.src) : null;
  };
}

/** All indexable routes, for prerendering and the sitemap. */
export function getRoutes() {
  return [
    '/',
    ...categories.map((c) => `/portfolio/${c.slug}`),
    ...services.map((s) => `/services/${s.slug}`),
  ];
}

const breadcrumbs = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: absoluteUrl(path),
  })),
});

function businessJsonLd(image) {
  return {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'ProfessionalService'],
    '@id': BUSINESS_ID,
    name: site.name,
    description: site.description,
    url: absoluteUrl('/'),
    telephone: site.contact.phone,
    email: site.contact.email,
    image: image?.url,
    foundingDate: String(site.foundedYear),
    address: {
      '@type': 'PostalAddress',
      addressLocality: site.location.city,
      addressRegion: site.location.region,
      addressCountry: site.location.country,
    },
    areaServed: site.location.region,
    founder: { '@type': 'Person', name: site.photographer, jobTitle: 'Photographer' },
    sameAs: [site.social.instagram.url],
  };
}

/**
 * @param {string} pathname
 * @param {object} [manifest] build-time photo manifest, needed to resolve local photos
 */
export function buildRouteMeta(pathname, manifest = {}) {
  const resolveImage = createShareImageResolver(manifest);
  const resolveImageUrl = createImageUrlResolver(manifest);
  const path = normalizePath(pathname);
  const segments = path.split('/').filter(Boolean);
  const base = { canonical: absoluteUrl(path), path, robots: 'index, follow', type: 'website', preloadPhoto: null };

  if (path === '/admin') {
    return {
      ...base,
      canonical: null,
      robots: 'noindex, nofollow',
      title: `Dashboard | ${site.name}`,
      description: 'Site dashboard.',
      image: null,
      jsonLd: [],
    };
  }

  if (path === '/') {
    const image = resolveImage(featured[0].photo);
    return {
      ...base,
      title: `${site.name} | Photography by ${site.photographer}, ${site.location.city}`,
      description: site.description,
      image,
      preloadPhoto: home.hero,
      jsonLd: [
        businessJsonLd(image),
        { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: absoluteUrl('/') },
      ],
    };
  }

  if (segments[0] === 'portfolio' && segments.length === 2) {
    const category = getCategory(segments[1]);
    if (category) {
      const image = resolveImage(category.hero);
      return {
        ...base,
        title: `${category.title} Photography Portfolio | ${site.name}`,
        description: category.description,
        image,
        preloadPhoto: category.hero,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'ImageGallery',
            name: `${category.title} Photography — ${site.name}`,
            description: category.description,
            url: absoluteUrl(path),
            author: { '@id': BUSINESS_ID },
            image: category.photos.slice(0, 6).map(resolveImageUrl).filter(Boolean),
          },
          breadcrumbs([['Home', '/'], ['Portfolio', '/#portfolio'], [category.title, path]]),
        ],
      };
    }
  }

  if (segments[0] === 'services' && segments.length === 2) {
    const service = getService(segments[1]);
    if (service) {
      const image = resolveImage(service.hero);
      return {
        ...base,
        title: `${service.title} in ${site.location.city} | ${site.name}`,
        description: service.summary,
        image,
        preloadPhoto: service.hero,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'Service',
            name: service.title,
            serviceType: service.title,
            description: service.intro,
            url: absoluteUrl(path),
            image: image?.url,
            provider: { '@id': BUSINESS_ID },
            areaServed: { '@type': 'State', name: site.location.region },
          },
          breadcrumbs([['Home', '/'], ['Services', '/#services'], [service.title, path]]),
        ],
      };
    }
  }

  return {
    ...base,
    canonical: null,
    robots: 'noindex, follow',
    title: `Page not found | ${site.name}`,
    description: 'The page you were looking for could not be found.',
    image: resolveImage(featured[0].photo),
    jsonLd: [],
  };
}

/** The `<head>` tags for a route, as plain descriptors (rendered as HTML at build, applied to the DOM at runtime). */
export function metaTags(meta) {
  const tags = [
    { tag: 'meta', key: 'description', attrs: { name: 'description', content: meta.description } },
    { tag: 'meta', key: 'robots', attrs: { name: 'robots', content: meta.robots } },
    { tag: 'meta', key: 'og:site_name', attrs: { property: 'og:site_name', content: site.name } },
    { tag: 'meta', key: 'og:locale', attrs: { property: 'og:locale', content: site.locale } },
    { tag: 'meta', key: 'og:type', attrs: { property: 'og:type', content: meta.type } },
    { tag: 'meta', key: 'og:title', attrs: { property: 'og:title', content: meta.title } },
    { tag: 'meta', key: 'og:description', attrs: { property: 'og:description', content: meta.description } },
    { tag: 'meta', key: 'twitter:card', attrs: { name: 'twitter:card', content: meta.image ? 'summary_large_image' : 'summary' } },
    { tag: 'meta', key: 'twitter:title', attrs: { name: 'twitter:title', content: meta.title } },
    { tag: 'meta', key: 'twitter:description', attrs: { name: 'twitter:description', content: meta.description } },
  ];
  if (meta.canonical) {
    tags.push({ tag: 'link', key: 'canonical', attrs: { rel: 'canonical', href: meta.canonical } });
    tags.push({ tag: 'meta', key: 'og:url', attrs: { property: 'og:url', content: meta.canonical } });
  }
  if (meta.image) {
    tags.push(
      { tag: 'meta', key: 'og:image', attrs: { property: 'og:image', content: meta.image.url } },
      { tag: 'meta', key: 'og:image:width', attrs: { property: 'og:image:width', content: String(meta.image.width) } },
      { tag: 'meta', key: 'og:image:height', attrs: { property: 'og:image:height', content: String(meta.image.height) } },
      { tag: 'meta', key: 'og:image:alt', attrs: { property: 'og:image:alt', content: meta.image.alt ?? meta.title } },
      { tag: 'meta', key: 'twitter:image', attrs: { name: 'twitter:image', content: meta.image.url } },
    );
  }
  return tags;
}
