/**
 * Photo references used throughout the content files.
 *
 *   local('wedding/first-dance.jpg', { alt })
 *     → a file in /photos, optimized at build time (see scripts/photos).
 *
 *   unsplash('1519741497674-611481863552', { alt, ratio: 3 / 2 })
 *     → a remote placeholder served at the right size by Unsplash's CDN.
 *
 *   cmsPhoto(photo, base, focus)
 *     → a photo uploaded through the dashboard (see src/cms), already optimized
 *       and stored under `base` (the public photo bucket).
 *
 * Swapping a placeholder for a real photo is a one-line change from
 * `unsplash(...)` to `local(...)`; every component renders all three the same way.
 *
 * Pure functions only — also imported at build time for SEO/sitemaps.
 */
import { FALLBACK_WIDTH, FORMATS } from '../cms/schema.js';

/** @param {string} key path relative to the /photos folder */
export function local(key, meta = {}) {
  return { type: 'local', key, ...meta };
}

/**
 * @param {string} id Unsplash photo id (the part after "photo-")
 * @param {{ alt: string, ratio?: number, caption?: string }} meta
 *   `ratio` (width / height) crops the placeholder so layout is known up front.
 */
export function unsplash(id, { ratio = 3 / 2, ...meta } = {}) {
  return { type: 'unsplash', id, ratio, ...meta };
}

/**
 * @param {object} photo  a library entry from the published content (src/cms/schema.js)
 * @param {string} base   URL of the photo folder, e.g. https://photos.example.com/p
 * @param {[number, number]} [focus] point (in %) kept in view when the photo is cropped
 */
export function cmsPhoto(photo, base, focus) {
  return {
    type: 'cms',
    id: photo.id,
    base,
    alt: photo.alt || photo.caption || '',
    caption: photo.caption,
    width: photo.width,
    height: photo.height,
    color: photo.color,
    lqip: photo.lqip,
    widths: photo.widths,
    focus: focus && (focus[0] !== 50 || focus[1] !== 50) ? focus : undefined,
  };
}

/** URL of a dashboard photo's JPEG fallback (also used for social previews and sitemaps). */
export const cmsFallbackUrl = (photo) => `${photo.base}/${photo.id}/fallback.jpg`;
export const cmsFallbackSize = (photo) => {
  const width = Math.min(FALLBACK_WIDTH, photo.width);
  return { width, height: Math.round((photo.height * width) / photo.width) };
};

export const UNSPLASH_WIDTHS = [480, 800, 1200, 1600, 2048];

export function unsplashUrl(photo, width, { quality = 72, format = 'auto', ratio = photo.ratio } = {}) {
  const params = new URLSearchParams({ w: String(width) });
  if (ratio) {
    params.set('h', String(Math.round(width / ratio)));
    params.set('fit', 'crop');
  }
  if (format === 'auto') params.set('auto', 'format');
  else params.set('fm', format);
  params.set('q', String(quality));
  return `https://images.unsplash.com/photo-${photo.id}?${params}`;
}

/**
 * Everything needed to render a photo responsively.
 * @param {object} photo   a local()/unsplash() reference
 * @param {object} manifest the build-time photo manifest (`virtual:photos`)
 * @returns {null | { width: number, height: number, src: string, srcSet?: string,
 *   sources: { type: string, srcset: string }[], placeholder: string|null, color: string|null }}
 */
export function resolvePhoto(photo, manifest = {}) {
  if (!photo) return null;

  if (photo.type === 'local') {
    const entry = manifest[photo.key];
    if (!entry) return null;
    return {
      width: entry.width,
      height: entry.height,
      src: entry.src,
      srcSet: undefined,
      sources: entry.sources,
      placeholder: entry.placeholder,
      color: entry.color,
    };
  }

  if (photo.type === 'cms') {
    return {
      width: photo.width,
      height: photo.height,
      src: cmsFallbackUrl(photo),
      srcSet: undefined,
      sources: FORMATS.map((format) => ({
        type: `image/${format}`,
        srcset: photo.widths.map((w) => `${photo.base}/${photo.id}/${w}.${format} ${w}w`).join(', '),
      })),
      placeholder: photo.lqip ?? null,
      color: photo.color ?? null,
    };
  }

  if (photo.type === 'unsplash') {
    const width = UNSPLASH_WIDTHS.at(-1);
    return {
      width,
      height: Math.round(width / photo.ratio),
      src: unsplashUrl(photo, 1200),
      // The CDN negotiates AVIF/WebP via `auto=format`, so one srcset suffices.
      srcSet: UNSPLASH_WIDTHS.map((w) => `${unsplashUrl(photo, w)} ${w}w`).join(', '),
      sources: [],
      placeholder: null,
      color: photo.color ?? null,
    };
  }

  return null;
}

const parseSrcset = (srcset) =>
  srcset.split(',').map((part) => {
    const [url, descriptor] = part.trim().split(/\s+/);
    return { url, width: parseInt(descriptor, 10) };
  });

/** A single URL of at least `width` px (or the largest available), e.g. for WebGL textures. */
export function photoUrl(photo, width, manifest = {}) {
  if (photo?.type === 'unsplash') {
    const w = UNSPLASH_WIDTHS.find((c) => c >= width) ?? UNSPLASH_WIDTHS.at(-1);
    return unsplashUrl(photo, w, { format: 'webp' });
  }
  const resolved = resolvePhoto(photo, manifest);
  if (!resolved) return null;
  const webp = resolved.sources.find((s) => s.type === 'image/webp');
  if (!webp) return resolved.src;
  const candidates = parseSrcset(webp.srcset);
  return (candidates.find((c) => c.width >= width) ?? candidates.at(-1)).url;
}
