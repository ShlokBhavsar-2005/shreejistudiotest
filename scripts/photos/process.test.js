// @vitest-environment node
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { processPhotos, targetWidths } from './process.js';

const options = { widths: [400, 800, 1600] }; // smaller set keeps the test fast

let root;
let srcDir;
let outDir;

const makePhoto = (file, { width, height, orientation }) =>
  sharp({ create: { width, height, channels: 3, background: { r: 180, g: 60, b: 40 } } })
    .jpeg()
    .withMetadata(orientation ? { orientation } : {})
    .toFile(path.join(srcDir, file));

const listOut = async () =>
  (await fs.readdir(outDir, { recursive: true })).map((f) => f.split(path.sep).join('/')).filter((f) => /\.\w+$/.test(f));

beforeAll(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'photos-test-'));
  srcDir = path.join(root, 'photos');
  outDir = path.join(root, 'public', 'photos');
  await fs.mkdir(path.join(srcDir, 'wedding'), { recursive: true });
  await makePhoto('wedding/First Dance.jpg', { width: 1000, height: 600 });
  // EXIF orientation 6 = rotated 90°: stored landscape, displayed portrait.
  await makePhoto('rotated.jpg', { width: 900, height: 500, orientation: 6 });
});

afterAll(() => fs.rm(root, { recursive: true, force: true }));

describe('targetWidths', () => {
  it('never upscales and always includes the original width', () => {
    expect(targetWidths(1000, [400, 800, 1600])).toEqual([400, 800, 1000]);
    expect(targetWidths(300, [400, 800])).toEqual([300]);
    expect(targetWidths(5000, [400, 800, 1600])).toEqual([400, 800, 1600]);
  });
});

describe('processPhotos', () => {
  let manifest;

  beforeAll(async () => {
    manifest = await processPhotos({ srcDir, outDir, options });
  });

  it('keys photos by their path relative to the photos folder', () => {
    expect(Object.keys(manifest)).toEqual(['rotated.jpg', 'wedding/First Dance.jpg']);
  });

  it('records dimensions, a colour and an inline placeholder', () => {
    const entry = manifest['wedding/First Dance.jpg'];
    expect(entry).toMatchObject({ width: 1000, height: 600 });
    expect(entry.color).toMatch(/^#[0-9a-f]{6}$/);
    expect(entry.placeholder).toMatch(/^data:image\/webp;base64,/);
  });

  it('writes AVIF + WebP srcsets with hashed, slugified, non-upscaled files', async () => {
    const entry = manifest['wedding/First Dance.jpg'];
    expect(entry.sources.map((s) => s.type)).toEqual(['image/avif', 'image/webp']);
    expect(entry.sources[1].srcset).toMatch(
      /^\/photos\/wedding\/first-dance-[0-9a-f]{8}-400\.webp 400w, \S+-800\.webp 800w, \S+-1000\.webp 1000w$/,
    );
    expect(entry.src).toMatch(/\/photos\/wedding\/first-dance-[0-9a-f]{8}-1000\.jpg$/);
    const files = await listOut();
    expect(files.filter((f) => f.startsWith('wedding/'))).toHaveLength(7); // 3 avif + 3 webp + 1 jpg
  });

  it('applies EXIF orientation to the reported dimensions', () => {
    expect(manifest['rotated.jpg']).toMatchObject({ width: 500, height: 900 });
  });

  it('reuses cached output and removes files for deleted photos', async () => {
    const logs = [];
    await processPhotos({ srcDir, outDir, options, log: (m) => logs.push(m) });
    expect(logs.at(-1)).toMatch(/0 processed, 2 cached/);

    await fs.rm(path.join(srcDir, 'rotated.jpg'));
    const next = await processPhotos({ srcDir, outDir, options });
    expect(Object.keys(next)).toEqual(['wedding/First Dance.jpg']);
    expect((await listOut()).some((f) => f.startsWith('rotated-'))).toBe(false);
  });

  it('skips unreadable files instead of failing the build', async () => {
    await fs.writeFile(path.join(srcDir, 'broken.jpg'), 'not an image');
    const logs = [];
    const next = await processPhotos({ srcDir, outDir, options, log: (m) => logs.push(m) });
    expect(next['broken.jpg']).toBeUndefined();
    expect(logs.some((m) => m.startsWith('skipped broken.jpg'))).toBe(true);
  });
});
