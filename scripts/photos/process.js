/**
 * Build-time photo pipeline.
 *
 * Reads original photos from `photos/` (any nesting), and writes optimized,
 * responsive variants to `public/photos/`:
 *
 *   - AVIF + WebP at several widths (never upscaled)
 *   - one JPEG fallback (also used for social-share images)
 *   - a tiny blurred placeholder + dominant colour for instant paint
 *
 * It returns a manifest keyed by the photo's path relative to `photos/`
 * (e.g. "wedding/first-dance.jpg"), which the app imports through the
 * `virtual:photos` module. Output filenames contain a content hash so they
 * can be cached forever; re-running only processes new or changed files.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

export const PHOTO_DEFAULTS = {
  widths: [480, 800, 1200, 1600, 2048, 2560],
  avif: { quality: 50, effort: 4 },
  webp: { quality: 78, effort: 4 },
  jpeg: { width: 1200, quality: 80 },
  placeholderWidth: 16,
};

const INPUT_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff']);
const CACHE_FILE = '.cache.json';
// Bump when output naming/encoding changes so stale caches are rebuilt.
const PIPELINE_VERSION = 2;

const toPosix = (p) => p.split(path.sep).join('/');

function slugify(name) {
  return (
    name
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'photo'
  );
}

async function walk(dir) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (INPUT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) files.push(full);
  }
  return files;
}

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

/** Widths to generate for an image of `width` px: defaults below it, plus its own width (capped). */
export function targetWidths(width, widths = PHOTO_DEFAULTS.widths) {
  const max = Math.max(...widths);
  const result = widths.filter((w) => w < width);
  result.push(Math.min(width, max));
  return [...new Set(result)].sort((a, b) => a - b);
}

function toHex({ r, g, b }) {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

async function processOne({ file, key, buffer, hash, outDir, publicPath, opts }) {
  const meta = await sharp(buffer, { failOn: 'none' }).metadata();
  // EXIF orientations 5–8 rotate the image by 90°, swapping its dimensions.
  const rotated = (meta.orientation ?? 1) >= 5;
  const width = rotated ? meta.height : meta.width;
  const height = rotated ? meta.width : meta.height;
  if (!width || !height) throw new Error(`Could not read dimensions of ${file}`);

  const dir = path.posix.dirname(key) === '.' ? '' : path.posix.dirname(key);
  const base = `${slugify(path.posix.basename(key, path.posix.extname(key)))}-${hash}`;
  const urlFor = (name) => [publicPath, dir, name].filter(Boolean).join('/');
  await fs.mkdir(path.join(outDir, dir), { recursive: true });

  const widths = targetWidths(width, opts.widths);

  // Decode once: apply EXIF orientation, convert to sRGB and downscale to the
  // largest needed width, then derive every variant from that raw buffer.
  // Output carries no metadata, so EXIF/GPS data is stripped.
  const { data, info } = await sharp(buffer, { failOn: 'none' })
    .rotate()
    .resize({ width: widths.at(-1), withoutEnlargement: true })
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const fromBase = () => sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } });

  const fallbackWidth = Math.min(width, opts.jpeg.width);
  const fallbackName = `${base}-${fallbackWidth}.jpg`;
  const jobs = [];
  const sources = ['avif', 'webp'].map((format) => {
    const candidates = widths.map((w) => {
      const name = `${base}-${w}.${format}`;
      jobs.push({ name, run: () => fromBase().resize({ width: w })[format](opts[format]).toFile(path.join(outDir, dir, name)) });
      return `${urlFor(name)} ${w}w`;
    });
    return { type: `image/${format}`, srcset: candidates.join(', ') };
  });
  jobs.push({
    name: fallbackName,
    run: () =>
      fromBase()
        .resize({ width: fallbackWidth })
        .flatten({ background: '#000' })
        .jpeg({ quality: opts.jpeg.quality, mozjpeg: true, progressive: true })
        .toFile(path.join(outDir, dir, fallbackName)),
  });

  // libvips is multi-threaded; encoding the variants concurrently keeps every core busy.
  const [tiny, { dominant }] = await Promise.all([
    fromBase().resize({ width: opts.placeholderWidth }).webp({ quality: 40 }).toBuffer(),
    fromBase().resize({ width: 64 }).stats(),
    ...jobs.map((job) => job.run()),
  ]);
  const files = jobs.map((job) => path.posix.join(dir, job.name));

  return {
    files,
    entry: {
      width,
      height,
      color: toHex(dominant),
      placeholder: `data:image/webp;base64,${tiny.toString('base64')}`,
      sources,
      src: urlFor(fallbackName),
      srcWidth: fallbackWidth,
    },
  };
}

async function readCache(outDir) {
  try {
    const cache = JSON.parse(await fs.readFile(path.join(outDir, CACHE_FILE), 'utf8'));
    return cache.version === PIPELINE_VERSION ? cache.photos : {};
  } catch {
    return {};
  }
}

async function removeStaleFiles(outDir, keep) {
  let removed = 0;
  const sweep = async (dir) => {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      const rel = toPosix(path.relative(outDir, full));
      if (entry.isDirectory()) {
        await sweep(full);
        if ((await fs.readdir(full)).length === 0) await fs.rmdir(full);
      } else if (rel !== CACHE_FILE && !keep.has(rel)) {
        await fs.unlink(full);
        removed++;
      }
    }
  };
  await sweep(outDir);
  return removed;
}

async function runPool(items, limit, worker) {
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) await worker(items[next++]);
  });
  await Promise.all(runners);
}

/**
 * @param {object} params
 * @param {string} params.srcDir    folder of original photos
 * @param {string} params.outDir    folder to write optimized images into
 * @param {string} [params.publicPath] URL prefix that `outDir` is served from
 * @param {object} [params.options] overrides for PHOTO_DEFAULTS
 * @param {(msg: string) => void} [params.log]
 * @returns {Promise<Record<string, object>>} manifest keyed by relative source path
 */
export async function processPhotos({ srcDir, outDir, publicPath = '/photos', options = {}, log = () => {} }) {
  const opts = { ...PHOTO_DEFAULTS, ...options };
  const started = Date.now();
  const sourceFiles = await walk(srcDir);
  const cache = await readCache(outDir);
  const nextCache = {};
  const manifest = {};
  const keep = new Set();
  let processed = 0;
  let failed = 0;

  await fs.mkdir(outDir, { recursive: true });

  // Each photo already encodes its variants in parallel, so only a few photos at once.
  await runPool(sourceFiles, Math.min(3, Math.max(1, Math.floor(os.cpus().length / 4))), async (file) => {
    const key = toPosix(path.relative(srcDir, file));
    try {
      const buffer = await fs.readFile(file);
      const hash = createHash('sha1').update(buffer).digest('hex').slice(0, 8);
      const cached = cache[key];
      let result = null;

      if (cached?.hash === hash) {
        const present = await Promise.all(cached.files.map((f) => exists(path.join(outDir, f))));
        if (present.every(Boolean)) result = cached;
      }
      if (!result) {
        result = { hash, ...(await processOne({ file, key, buffer, hash, outDir, publicPath, opts })) };
        processed++;
      }

      result.files.forEach((f) => keep.add(f));
      nextCache[key] = result;
      manifest[key] = result.entry;
    } catch (err) {
      failed++;
      log(`skipped ${key}: ${err.message}`);
    }
  });

  const removed = await removeStaleFiles(outDir, keep);
  await fs.writeFile(path.join(outDir, CACHE_FILE), JSON.stringify({ version: PIPELINE_VERSION, photos: nextCache }));

  if (sourceFiles.length || removed) {
    const reused = Object.keys(manifest).length - processed;
    log(
      `${Object.keys(manifest).length} photo(s): ${processed} processed, ${reused} cached` +
        (removed ? `, ${removed} stale file(s) removed` : '') +
        (failed ? `, ${failed} failed` : '') +
        ` (${((Date.now() - started) / 1000).toFixed(1)}s)`,
    );
  }

  // Stable key order keeps the generated module deterministic.
  return Object.fromEntries(Object.keys(manifest).sort().map((k) => [k, manifest[k]]));
}
