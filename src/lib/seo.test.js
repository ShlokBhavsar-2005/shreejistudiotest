import { describe, expect, it } from 'vitest';
import { site } from '../config/site.js';
import { categories, featured } from '../content/portfolio.js';
import { services } from '../content/services.js';
import { local } from './photo-source.js';
import { buildRouteMeta, createShareImageResolver, getRoutes, metaTags } from './seo.js';

describe('buildRouteMeta', () => {
  it('describes the homepage as a local business', () => {
    const meta = buildRouteMeta('/');
    expect(meta.canonical).toBe(`${site.url}/`);
    expect(meta.robots).toBe('index, follow');
    expect(meta.jsonLd[0]['@type']).toContain('LocalBusiness');
    expect(meta.image).toMatchObject({ width: 1200, height: 630 });
  });

  it('gives each category its own title, canonical and gallery data', () => {
    const meta = buildRouteMeta('/portfolio/wedding/');
    expect(meta.title).toBe(`Wedding Photography Portfolio | ${site.name}`);
    expect(meta.canonical).toBe(`${site.url}/portfolio/wedding`);
    expect(meta.jsonLd.map((d) => d['@type'])).toEqual(['ImageGallery', 'BreadcrumbList']);
    expect(meta.preloadPhoto).toBe(categories[0].hero);
  });

  it('describes services', () => {
    const meta = buildRouteMeta('/services/product-shoots');
    expect(meta.title).toContain('Product Shoots');
    expect(meta.jsonLd[0]).toMatchObject({ '@type': 'Service', provider: { '@id': `${site.url}/#business` } });
  });

  it('marks unknown pages noindex without a canonical', () => {
    for (const path of ['/nope', '/portfolio/unknown', '/services/x/y']) {
      const meta = buildRouteMeta(path);
      expect(meta.robots).toBe('noindex, follow');
      expect(meta.canonical).toBeNull();
      expect(metaTags(meta).some((t) => t.key === 'canonical')).toBe(false);
    }
  });

  it('resolves local photos to absolute URLs via the manifest', () => {
    const manifest = { 'x.jpg': { src: '/photos/x-1-1200.jpg', srcWidth: 1200, width: 2400, height: 1600 } };
    expect(createShareImageResolver(manifest)(local('x.jpg', { alt: 'X' }))).toEqual({
      url: `${site.url}/photos/x-1-1200.jpg`,
      width: 1200,
      height: 800,
      alt: 'X',
    });
    expect(createShareImageResolver({})(local('x.jpg'))).toBeNull();
  });
});

describe('content', () => {
  it('lists every page in getRoutes()', () => {
    expect(getRoutes()).toHaveLength(1 + categories.length + services.length);
  });

  it('has unique slugs', () => {
    const slugs = [...categories, ...services].map((item) => item.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('gives every photo alt text', () => {
    const photos = categories.flatMap((c) => [c.cover, c.hero, ...c.photos]).concat(services.map((s) => s.hero));
    for (const photo of photos) expect(photo.alt?.trim().length).toBeGreaterThan(3);
  });

  it('links services and categories to entries that exist', () => {
    for (const service of services.filter((s) => s.category)) {
      expect(categories.some((c) => c.slug === service.category)).toBe(true);
    }
    for (const category of categories.filter((c) => c.service)) {
      expect(services.some((s) => s.slug === category.service)).toBe(true);
    }
    for (const item of featured) expect(categories.some((c) => c.slug === item.category)).toBe(true);
  });

  it('uses a valid production URL and WhatsApp number', () => {
    expect(site.url).toMatch(/^https:\/\/[^/]+$/);
    expect(site.contact.whatsapp).toMatch(/^\d{10,15}$/);
  });
});
