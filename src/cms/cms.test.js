// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { applyCategory, publishedFeatured, slotPhoto } from './apply.js';
import { emptyContent, photoFiles, removePhoto, removePhotosFrom, usedPhotoIds, validateContent } from './schema.js';
import { resolvePhoto } from '../lib/photo-source.js';

const photo = (id, extra = {}) => ({
  id,
  name: `${id}.jpg`,
  alt: '',
  caption: 'Caption',
  width: 3000,
  height: 2000,
  color: '#112233',
  lqip: 'data:image/jpeg;base64,AAAA',
  widths: [480, 960, 1600, 2400],
  uploadedAt: '2026-10-09T00:00:00.000Z',
  ...extra,
});

const withPhotos = (...ids) => {
  const content = emptyContent();
  ids.forEach((id) => (content.photos[id] = photo(id)));
  return content;
};

describe('validateContent', () => {
  it('accepts a full document and drops unknown fields', () => {
    const content = withPhotos('first-dance-abc123', 'cover-def456');
    content.home.hero = { photo: 'cover-def456', focus: [30, 70] };
    content.categories.wedding = { cover: null, hero: { photo: 'cover-def456' }, photos: ['first-dance-abc123', 'first-dance-abc123'] };
    content.featured = [{ photo: 'first-dance-abc123', category: 'wedding' }]; // old field: dropped
    content.extra = 'ignored';
    const clean = validateContent(content);
    expect(clean.extra).toBeUndefined();
    expect(clean.categories.wedding.photos).toEqual(['first-dance-abc123']);
    expect(clean.categories.wedding.hero.focus).toEqual([50, 50]);
    expect(clean.home.hero.focus).toEqual([30, 70]);
    expect(clean.featured).toEqual([{ photo: 'first-dance-abc123' }]);
  });

  it('rejects references to photos that are not in the library', () => {
    const content = withPhotos('first-dance-abc123');
    content.categories.wedding = { cover: { photo: 'missing-000000' }, hero: null, photos: [] };
    expect(() => validateContent(content)).toThrow(/not in the library/);
  });

  it('rejects malformed photo ids', () => {
    const content = emptyContent();
    content.photos['../evil'] = photo('../evil');
    expect(() => validateContent(content)).toThrow(/Invalid photo id/);
  });

  it('keeps circular gallery framing within range', () => {
    const content = emptyContent();
    content.photos['a-photo-1'] = photo('a-photo-1');
    content.featured = [{ photo: 'a-photo-1', focus: [12.34, 140], zoom: 9 }];
    const clean = validateContent(content);
    expect(clean.featured).toEqual([{ photo: 'a-photo-1', focus: [12.3, 100], zoom: 3 }]);
    expect(publishedFeatured({ content: clean, base: '/p' })[0].photo).toMatchObject({ focus: [12.3, 100], zoom: 3 });
  });

  it('deletes a photo removed from where it was uploaded, unless it is used elsewhere', () => {
    const content = emptyContent();
    const ids = ['own-photo-1', 'shared-photo-1', 'other-photo-1'];
    ids.forEach((id) => (content.photos[id] = { id, album: id.startsWith('other') ? 'product' : 'wedding' }));
    content.categories.wedding = { cover: null, hero: null, photos: [...ids] };
    content.featured = [{ photo: 'shared-photo-1' }];
    removePhotosFrom(content, ids, 'wedding', (c, gone) => {
      c.categories.wedding.photos = c.categories.wedding.photos.filter((id) => !gone.includes(id));
    });
    expect(content.categories.wedding.photos).toEqual([]);
    expect(Object.keys(content.photos)).toEqual(['shared-photo-1', 'other-photo-1']);
    expect(content.featured).toEqual([{ photo: 'shared-photo-1' }]);
  });

  it('removes a photo from the library and every place it is used', () => {
    const content = withPhotos('a-photo-1', 'b-photo-2');
    content.home.hero = { photo: 'a-photo-1', focus: [50, 50] };
    content.featured = [{ photo: 'a-photo-1', category: 'wedding' }, { photo: 'b-photo-2', category: 'wedding' }];
    content.categories.wedding = { cover: { photo: 'a-photo-1', focus: [50, 50] }, hero: null, photos: ['a-photo-1', 'b-photo-2'] };
    content.services.x = { hero: { photo: 'a-photo-1', focus: [50, 50] } };
    removePhoto(content, 'a-photo-1');
    expect(usedPhotoIds(content)).toEqual(new Set(['b-photo-2']));
    expect(content.photos['a-photo-1']).toBeUndefined();
    expect(() => validateContent(content)).not.toThrow();
  });

  it('lists used photos and stored files', () => {
    const content = withPhotos('a-photo-1', 'b-photo-2');
    content.about.portrait = { photo: 'a-photo-1', focus: [50, 50] };
    expect([...usedPhotoIds(content)]).toEqual(['a-photo-1']);
    expect(photoFiles(content.photos['a-photo-1'])).toContain('2400.avif');
    expect(photoFiles(content.photos['a-photo-1'])).toContain('fallback.jpg');
  });
});

describe('apply published content', () => {
  const base = 'https://photos.example.com/p';
  const category = { slug: 'wedding', title: 'Wedding', cover: 'default-cover', hero: 'default-hero', photos: ['default'] };

  it('keeps defaults for anything not set', () => {
    expect(applyCategory(category, null)).toBe(category);
    const published = { base, content: withPhotos('a-photo-1') };
    published.content.categories.wedding = { cover: null, hero: null, photos: [] };
    const applied = applyCategory(category, published);
    expect(applied.cover).toBe('default-cover');
    expect(applied.photos).toEqual(['default']);
  });

  it('replaces slots and galleries with dashboard photos that resolve to srcsets', () => {
    const published = { base, content: withPhotos('a-photo-1', 'b-photo-2') };
    published.content.categories.wedding = { cover: { photo: 'a-photo-1', focus: [20, 80] }, hero: null, photos: ['b-photo-2', 'a-photo-1'] };
    const applied = applyCategory(category, published);
    expect(applied.cover.focus).toEqual([20, 80]);
    expect(applied.photos.map((p) => p.id)).toEqual(['b-photo-2', 'a-photo-1']);
    const resolved = resolvePhoto(applied.photos[0]);
    expect(resolved.src).toBe(`${base}/b-photo-2/fallback.jpg`);
    expect(resolved.sources[0]).toEqual({ type: 'image/avif', srcset: expect.stringContaining(`${base}/b-photo-2/2400.avif 2400w`) });
  });

  it('builds the circular gallery from library photos only', () => {
    const published = { base, content: withPhotos('a-photo-1') };
    published.content.featured = [{ photo: 'a-photo-1' }, { photo: 'gone-000000' }];
    const items = publishedFeatured(published);
    expect(items).toHaveLength(1);
    expect(items[0].photo.id).toBe('a-photo-1');
    expect(publishedFeatured({ base, content: emptyContent() })).toBeNull();
    expect(slotPhoto(published, { photo: 'nope' })).toBeNull();
  });
});
