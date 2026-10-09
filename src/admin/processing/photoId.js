/**
 * A photo's id: a slug of the file name plus a hash of its bytes. The same file
 * always gets the same id (so re-uploads are recognised before any processing),
 * and the id is part of every URL, so files can be cached forever.
 */
export const slugify = (name) =>
  name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'photo';

export async function photoId(name, buffer) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', buffer));
  const hash = [...digest].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 10);
  return `${slugify(name)}-${hash}`;
}
