#!/usr/bin/env node
// Process photos without starting Vite: `npm run photos`
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { processPhotos } from './process.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const manifest = await processPhotos({
  srcDir: path.join(root, 'photos'),
  outDir: path.join(root, 'public', 'photos'),
  log: (msg) => console.log(`[photos] ${msg}`),
});

if (!Object.keys(manifest).length) {
  console.log('[photos] No photos found in photos/. Add .jpg/.png/.webp files there — see photos/README.md.');
}
