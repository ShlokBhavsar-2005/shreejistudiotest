import { describe, expect, it } from 'vitest';
import { site } from '../config/site.js';
import { categories, featured } from '../content/portfolio.js';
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

  it('marks unknown pages noindex without a canonical', () => {
    for (const path of ['/nope', '/portfolio/unknown', '/services/wedding-photography']) {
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
    expect(getRoutes()).toHaveLength(1 + categories.length);
  });

  it('has unique slugs', () => {
    const slugs = categories.map((item) => item.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('gives every photo alt text', () => {
    const photos = categories.flatMap((c) => [c.cover, c.hero, ...c.photos]);
    for (const photo of photos) expect(photo.alt?.trim().length).toBeGreaterThan(3);
  });

  it('gives featured photos alt text', () => {
    for (const item of featured) expect(item.photo?.alt?.length).toBeGreaterThan(3);
  });

  it('uses a valid production URL and WhatsApp number', () => {
    expect(site.url).toMatch(/^https:\/\/[^/]+$/);
    expect(site.contact.whatsapp).toMatch(/^\d{10,15}$/);
  });
});
