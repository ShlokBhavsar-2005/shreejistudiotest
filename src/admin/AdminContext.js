import { createContext, useContext } from 'react';
import { CIRCULAR_ALBUM, GENERAL_ALBUM } from '../cms/schema.js';
import { site } from '../config/site.js';
import { defaultCategories } from '../content/portfolio.js';
import { cmsPhoto } from '../lib/photo-source.js';

export const AdminContext = createContext(null);

export const useAdmin = () => useContext(AdminContext);

/** Where uploaded photos are served from: the local simulated bucket in dev, the photo domain in production. */
export const PHOTO_BASE = import.meta.env.DEV ? '/api/media/p' : `${site.photosUrl}/p`;

/** A renderable photo reference for a library entry (optionally with a crop focus). */
export const libraryPhoto = (content, id, focus) => {
  const photo = content.photos[id];
  return photo ? cmsPhoto(photo, PHOTO_BASE, focus) : null;
};

export const cx = (...classes) => classes.filter(Boolean).join(' ');

/** Albums record where a photo was uploaded: a category, the circular gallery, or the homepage/about slots. */
export const ALBUMS = [
  ...defaultCategories.map((c) => ({ id: c.slug, label: c.title })),
  { id: CIRCULAR_ALBUM, label: 'Circular gallery' },
  { id: GENERAL_ALBUM, label: 'Homepage & About' },
];
/** Readable names for photoUsage(). */
export const usageLabels = { categoryTitle: (slug) => defaultCategories.find((c) => c.slug === slug)?.title ?? slug };
export const albumOf = (photo) => (ALBUMS.some((a) => a.id === photo.album) ? photo.album : GENERAL_ALBUM);
