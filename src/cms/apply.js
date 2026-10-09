/**
 * Merges the published dashboard content over the defaults in src/content.
 * Anything the photographer has not set yet keeps its default, so the site is
 * never left with an empty slot. Pure — used by the browser and the build.
 */
import { cmsPhoto } from '../lib/photo-source.js';

const library = (published) => published?.content?.photos ?? {};

/** A photo reference for a slot ({ photo, focus }) or a plain id, or null. */
export function slotPhoto(published, slot) {
  const id = typeof slot === 'string' ? slot : slot?.photo;
  const photo = id && library(published)[id];
  return photo ? cmsPhoto(photo, published.base, slot?.focus) : null;
}

export function applyCategory(category, published) {
  const cms = published?.content?.categories?.[category.slug];
  if (!cms) return category;
  const photos = (cms.photos ?? []).map((id) => slotPhoto(published, id)).filter(Boolean);
  return {
    ...category,
    cover: slotPhoto(published, cms.cover) ?? category.cover,
    hero: slotPhoto(published, cms.hero) ?? category.hero,
    photos: photos.length ? photos : category.photos,
  };
}

export function applyService(service, published) {
  const hero = slotPhoto(published, published?.content?.services?.[service.slug]?.hero);
  return hero ? { ...service, hero } : service;
}

/** The circular gallery, or null to keep the default selection. */
export function publishedFeatured(published, categories) {
  const items = (published?.content?.featured ?? [])
    .map((item) => {
      const category = categories.find((c) => c.slug === item.category);
      const photo = slotPhoto(published, item.photo);
      return category && photo ? { category: category.slug, photo, label: category.title } : null;
    })
    .filter(Boolean);
  return items.length ? items : null;
}
