/**
 * Turns one uploaded photo into everything the site serves, in a background
 * thread so the dashboard stays responsive:
 *
 *   - AVIF + WebP at each width in PHOTO_WIDTHS (never upscaled)
 *   - fallback.jpg (1200px) for browsers without either
 *   - a tiny blurred preview (LQIP) and the dominant colour
 *   - a full-size JPEG master (≤ 4000px) kept privately for future reprocessing
 *
 * Re-encoding drops all metadata (EXIF, GPS). Orientation is applied first.
 * The photo id combines a slug of the file name with a hash of its bytes, so
 * the same file always gets the same id and its URLs can be cached forever.
 */
import encodeAvif from '@jsquash/avif/encode.js';
import encodeWebp from '@jsquash/webp/encode.js';
import { FALLBACK_WIDTH, PHOTO_WIDTHS } from '../../cms/schema.js';

const MASTER_MAX = 4000;
const LQIP_WIDTH = 24;
const AVIF_OPTIONS = { quality: 52, speed: 7 };
const WEBP_OPTIONS = { quality: 78, method: 4 };

const slugify = (name) =>
  name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'photo';

async function hashHex(buffer, length = 10) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', buffer));
  return [...digest].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, length);
}

/** High-quality downscale: halve repeatedly, then a final resample to the exact size. */
function resize(source, width, height) {
  let current = source;
  let w = source.width;
  let h = source.height;
  while (w / 2 >= width) {
    w = Math.round(w / 2);
    h = Math.round(h / 2);
    const step = new OffscreenCanvas(w, h);
    const ctx = step.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(current, 0, 0, w, h);
    current = step;
  }
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(current, 0, 0, width, height);
  return canvas;
}

const pixels = (canvas) => canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height);

async function blobToDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return `data:${blob.type};base64,${btoa(binary)}`;
}

function dominantColor(bitmap) {
  const data = resize(bitmap, 1, 1).getContext('2d').getImageData(0, 0, 1, 1).data;
  return `#${[data[0], data[1], data[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

async function processPhoto(file, report) {
  const buffer = await file.arrayBuffer();
  let bitmap;
  try {
    bitmap = await createImageBitmap(new Blob([buffer], { type: file.type }), { imageOrientation: 'from-image' });
  } catch {
    throw new Error('This file could not be read. Use JPEG, PNG or WebP photos.');
  }
  const { width, height } = bitmap;
  if (width < 200 || height < 200) throw new Error('This photo is too small (under 200px).');

  const id = `${slugify(file.name)}-${await hashHex(buffer)}`;
  const scale = (w) => Math.max(1, Math.round((height * w) / width));
  const widths = PHOTO_WIDTHS.filter((w) => w < width);
  if (width <= PHOTO_WIDTHS.at(-1)) widths.push(width); // the original size, when it is within range

  const total = widths.length * 2 + 3;
  let done = 0;
  const step = (label) => report({ done: ++done, total, label });

  const files = [];
  for (const w of widths) {
    const canvas = resize(bitmap, w, scale(w));
    const data = pixels(canvas);
    files.push({ name: `${w}.avif`, blob: new Blob([await encodeAvif(data, AVIF_OPTIONS)], { type: 'image/avif' }) });
    step(`AVIF ${w}px`);
    files.push({ name: `${w}.webp`, blob: new Blob([await encodeWebp(data, WEBP_OPTIONS)], { type: 'image/webp' }) });
    step(`WebP ${w}px`);
  }

  const fallbackWidth = Math.min(FALLBACK_WIDTH, width);
  files.push({
    name: 'fallback.jpg',
    blob: await resize(bitmap, fallbackWidth, scale(fallbackWidth)).convertToBlob({ type: 'image/jpeg', quality: 0.82 }),
  });
  step('JPEG fallback');

  const lqip = await blobToDataUrl(await resize(bitmap, LQIP_WIDTH, scale(LQIP_WIDTH)).convertToBlob({ type: 'image/jpeg', quality: 0.5 }));
  const color = dominantColor(bitmap);
  step('Preview');

  const masterWidth = Math.min(MASTER_MAX, width);
  const original = await resize(bitmap, masterWidth, scale(masterWidth)).convertToBlob({ type: 'image/jpeg', quality: 0.92 });
  step('Master copy');
  bitmap.close();

  return { id, width, height, widths: widths.sort((a, b) => a - b), lqip, color, files, original };
}

self.onmessage = async ({ data: { jobId, file } }) => {
  try {
    const result = await processPhoto(file, (progress) => self.postMessage({ jobId, type: 'progress', progress }));
    self.postMessage({ jobId, type: 'done', result });
  } catch (error) {
    self.postMessage({ jobId, type: 'error', message: error.message || 'Processing failed' });
  }
};
