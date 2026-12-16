/**
 * The content document edited in the dashboard and published to the site.
 *
 * Shared by the browser (dashboard + site), the Worker API and the build, so
 * it is plain JavaScript with no dependencies.
 *
 *   {
 *     schema: 1,
 *     photos:     { [id]: Photo },              // the library
 *     home:       { hero: Slot | null },
 *     featured:   [{ photo: id, focus?, zoom? }],    // homepage circular gallery; focus/zoom frame the card
 *     categories: { [slug]: { cover: Slot|null, hero: Slot|null, photos: id[] } },
 *     about:      { portrait: Slot | null },
 *     services:   { [slug]: { hero: Slot | null } },
 *   }
 *
 *   Photo = { id, name, album, alt, caption, width, height, color, lqip, widths: number[], uploadedAt }
 *     album = where it was uploaded: a category slug, 'circular' (circular gallery)
 *     or 'general' (homepage, about…). Albums only organise the dashboard; the site ignores them.
 *   Slot  = { photo: id, focus: [x%, y%] }      // focus = the point kept in view when cropped
 *
 * Each photo is stored once, under p/<id>/ in the public bucket:
 *   <w>.avif and <w>.webp for every width in `widths`, plus fallback.jpg.
 * Ids contain a hash of the original file, so URLs never change and can be cached forever.
 */

import { MAX_ZOOM } from '../lib/frame.js';

export const SCHEMA_VERSION = 1;

export const GENERAL_ALBUM = 'general';
export const CIRCULAR_ALBUM = 'circular';

/** Widths generated for each photo (never wider than the original). */
export const PHOTO_WIDTHS = [480, 960, 1600, 2400];
export const FALLBACK_WIDTH = 1200;
export const FORMATS = ['avif', 'webp'];

export const PHOTO_ID_PATTERN = /^[a-z0-9][a-z0-9-]{2,62}[a-z0-9]$/;
export const PHOTO_FILE_PATTERN = /^(?:\d{2,4}\.(?:avif|webp)|fallback\.jpg)$/;
const SLUG_PATTERN = /^[a-z0-9-]{1,64}$/;

const MAX_PHOTOS = 2000;
export const MAX_FEATURED = 30;
const MAX_TEXT = 300;

export function emptyContent() {
  return { schema: SCHEMA_VERSION, photos: {}, home: { hero: null }, featured: [], categories: {}, about: { portrait: null }, services: {} };
}

/** The files stored for a photo, relative to p/<id>/. */
export function photoFiles(photo) {
  return [...photo.widths.flatMap((w) => FORMATS.map((f) => `${w}.${f}`)), 'fallback.jpg'];
}

/** Every photo id the layout uses (anything else in the library is unused). */
export function usedPhotoIds(content) {
  const ids = new Set();
  const addSlot = (slot) => slot?.photo && ids.add(slot.photo);
  addSlot(content.home?.hero);
  addSlot(content.about?.portrait);
  content.featured?.forEach((item) => ids.add(item.photo));
  Object.values(content.categories ?? {}).forEach((c) => {
    addSlot(c.cover);
    addSlot(c.hero);
    c.photos?.forEach((id) => ids.add(id));
  });
  Object.values(content.services ?? {}).forEach((s) => addSlot(s.hero));
  return ids;
}

/**
 * Removes a photo from the library and from every place the layout uses it
 * (mutates `content`). Its files are cleaned up later, on publish.
 */
export function removePhoto(content, id) {
  delete content.photos[id];
  const clear = (slot) => (slot?.photo === id ? null : slot);
  content.home.hero = clear(content.home.hero);
  content.about.portrait = clear(content.about.portrait);
  content.featured = content.featured.filter((item) => item.photo !== id);
  Object.values(content.categories).forEach((c) => {
    c.cover = clear(c.cover);
    c.hero = clear(c.hero);
    c.photos = c.photos.filter((p) => p !== id);
  });
  Object.values(content.services).forEach((s) => {
    s.hero = clear(s.hero);
  });
  return content;
}

/**
 * Takes photos out of one list (`removeFrom(content, ids)` does that part), then
 * deletes those that were uploaded there and are now used nowhere (mutates `content`).
 */
export function removePhotosFrom(content, ids, album, removeFrom) {
  removeFrom(content, ids);
  const used = usedPhotoIds(content);
  ids.forEach((id) => {
    if (!used.has(id) && (content.photos[id]?.album ?? GENERAL_ALBUM) === album) removePhoto(content, id);
  });
  return content;
}

/** Where a photo is used, as readable labels (for the library and delete warnings). */
export function photoUsage(content, id, { categoryTitle = (s) => s, serviceTitle = (s) => s } = {}) {
  const uses = [];
  if (content.home?.hero?.photo === id) uses.push('Homepage hero');
  if (content.featured?.some((f) => f.photo === id)) uses.push('Circular gallery');
  if (content.about?.portrait?.photo === id) uses.push('About portrait');
  Object.entries(content.categories ?? {}).forEach(([slug, c]) => {
    const title = categoryTitle(slug);
    if (c.cover?.photo === id) uses.push(`${title} · cover`);
    if (c.hero?.photo === id) uses.push(`${title} · header`);
    if (c.photos?.includes(id)) uses.push(`${title} · gallery`);
  });
  Object.entries(content.services ?? {}).forEach(([slug, s]) => {
    if (s.hero?.photo === id) uses.push(`${serviceTitle(slug)} · header`);
  });
  return uses;
}

// ── Validation ──────────────────────────────────────────────────────────────

class ContentError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ContentError';
  }
}

const fail = (message) => {
  throw new ContentError(message);
};
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v, field) => {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') fail(`${field} must be text`);
  return v.slice(0, MAX_TEXT);
};
const int = (v, field, min, max) => {
  if (!Number.isInteger(v) || v < min || v > max) fail(`${field} is out of range`);
  return v;
};

const clamp = (n, min, max) => Math.min(max, Math.max(min, Number(n) || 0));
const cleanFocus = (v) => (Array.isArray(v) && v.length === 2 ? v.map((n) => Math.round(clamp(n, 0, 100) * 10) / 10) : null);

function cleanPhoto(id, photo) {
  if (!PHOTO_ID_PATTERN.test(id)) fail(`Invalid photo id "${id}"`);
  if (!isObject(photo) || photo.id !== id) fail(`Photo "${id}" is malformed`);
  const widths = Array.isArray(photo.widths) ? photo.widths : fail(`Photo "${id}" has no sizes`);
  if (!widths.length || widths.length > 8) fail(`Photo "${id}" has no sizes`);
  widths.forEach((w) => int(w, `Photo "${id}" width`, 16, 8192));
  const color = typeof photo.color === 'string' && /^#[0-9a-f]{6}$/i.test(photo.color) ? photo.color : null;
  const lqip = typeof photo.lqip === 'string' && photo.lqip.startsWith('data:image/') && photo.lqip.length < 4000 ? photo.lqip : null;
  return {
    id,
    name: text(photo.name, 'name'),
    album: typeof photo.album === 'string' && SLUG_PATTERN.test(photo.album) ? photo.album : GENERAL_ALBUM,
    alt: text(photo.alt, 'alt'),
    caption: text(photo.caption, 'caption'),
    width: int(photo.width, `Photo "${id}" width`, 16, 20000),
    height: int(photo.height, `Photo "${id}" height`, 16, 20000),
    color,
    lqip,
    widths: [...new Set(widths)].sort((a, b) => a - b),
    uploadedAt: typeof photo.uploadedAt === 'string' ? photo.uploadedAt.slice(0, 40) : null,
  };
}

/**
 * Checks a content document and returns a clean copy (unknown fields dropped,
 * references to missing photos rejected). Throws ContentError with a readable message.
 */
export function validateContent(input) {
  if (!isObject(input)) fail('Content must be an object');
  if (input.schema !== SCHEMA_VERSION) fail(`Unsupported content version ${input.schema}`);

  const photos = {};
  const entries = Object.entries(isObject(input.photos) ? input.photos : {});
  if (entries.length > MAX_PHOTOS) fail(`Too many photos (max ${MAX_PHOTOS})`);
  entries.forEach(([id, photo]) => {
    photos[id] = cleanPhoto(id, photo);
  });

  const photoId = (id, where) => {
    if (typeof id !== 'string' || !photos[id]) fail(`${where} uses a photo that is not in the library`);
    return id;
  };
  const slot = (value, where) => {
    if (value === null || value === undefined) return null;
    if (!isObject(value)) fail(`${where} is malformed`);
    return { photo: photoId(value.photo, where), focus: cleanFocus(value.focus) ?? [50, 50] };
  };
  const slugMap = (value, where, clean) => {
    const out = {};
    Object.entries(isObject(value) ? value : {}).forEach(([slug, entry]) => {
      if (!SLUG_PATTERN.test(slug)) fail(`${where}: invalid key "${slug}"`);
      if (!isObject(entry)) fail(`${where} "${slug}" is malformed`);
      out[slug] = clean(entry, `${where} "${slug}"`);
    });
    return out;
  };

  const featured = Array.isArray(input.featured) ? input.featured : [];
  if (featured.length > MAX_FEATURED) fail(`The circular gallery holds at most ${MAX_FEATURED} photos`);

  return {
    schema: SCHEMA_VERSION,
    photos,
    home: { hero: slot(input.home?.hero, 'Homepage hero') },
    featured: featured.map((item, i) => {
      if (!isObject(item)) fail(`Circular gallery item ${i + 1} is malformed`);
      const photo = photoId(item.photo, `Circular gallery item ${i + 1}`);
      const focus = cleanFocus(item.focus);
      // Not framed yet: the dashboard picks a framing for it.
      return focus ? { photo, focus, zoom: Math.round(clamp(item.zoom, 1, MAX_ZOOM) * 100) / 100 } : { photo };
    }),
    categories: slugMap(input.categories, 'Category', (c, where) => {
      const list = Array.isArray(c.photos) ? c.photos : [];
      if (list.length > 500) fail(`${where} has too many photos`);
      return {
        cover: slot(c.cover, `${where} cover`),
        hero: slot(c.hero, `${where} header`),
        photos: [...new Set(list.map((id) => photoId(id, `${where} gallery`)))],
      };
    }),
    about: { portrait: slot(input.about?.portrait, 'About portrait') },
    services: slugMap(input.services, 'Service', (s, where) => ({ hero: slot(s.hero, `${where} header`) })),
  };
}

export { ContentError };
