import { describe, expect, it } from 'vitest';
import { local, photoUrl, resolvePhoto, unsplash, unsplashUrl } from './photo-source.js';

const manifest = {
  'wedding/vows.jpg': {
    width: 3000,
    height: 2000,
    color: '#332211',
    placeholder: 'data:image/webp;base64,AAA',
    src: '/photos/wedding/vows-abc-1200.jpg',
    srcWidth: 1200,
    sources: [
      { type: 'image/avif', srcset: '/photos/wedding/vows-abc-480.avif 480w, /photos/wedding/vows-abc-2560.avif 2560w' },
      { type: 'image/webp', srcset: '/photos/wedding/vows-abc-480.webp 480w, /photos/wedding/vows-abc-2560.webp 2560w' },
    ],
  },
};

describe('unsplash placeholders', () => {
  const photo = unsplash('123-abc', { ratio: 2 / 3, alt: 'x' });

  it('crops to the declared ratio so layout is known before loading', () => {
    expect(unsplashUrl(photo, 800)).toBe('https://images.unsplash.com/photo-123-abc?w=800&h=1200&fit=crop&auto=format&q=72');
    expect(resolvePhoto(photo)).toMatchObject({ width: 2048, height: 3072, sources: [] });
  });

  it('builds a responsive srcset', () => {
    expect(resolvePhoto(photo).srcSet.split(', ')).toHaveLength(5);
  });
});

describe('local photos', () => {
  it('resolve from the build manifest', () => {
    const resolved = resolvePhoto(local('wedding/vows.jpg'), manifest);
    expect(resolved).toMatchObject({ width: 3000, height: 2000, src: manifest['wedding/vows.jpg'].src, color: '#332211' });
    expect(resolved.sources).toHaveLength(2);
  });

  it('return null when the file has not been added yet', () => {
    expect(resolvePhoto(local('missing.jpg'), manifest)).toBeNull();
  });

  it('picks the smallest WebP candidate that covers a requested width', () => {
    expect(photoUrl(local('wedding/vows.jpg'), 400, manifest)).toBe('/photos/wedding/vows-abc-480.webp');
    expect(photoUrl(local('wedding/vows.jpg'), 1000, manifest)).toBe('/photos/wedding/vows-abc-2560.webp');
  });
});
