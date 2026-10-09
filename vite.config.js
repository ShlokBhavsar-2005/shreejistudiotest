/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import cms from './scripts/cms/vite-plugin.js';
import photos from './scripts/photos/vite-plugin.js';
import prerender from './scripts/prerender/vite-plugin.js';
import { site } from './src/config/site.js';

export default defineConfig(() => {
  const photosPlugin = photos();

  return {
    plugins: [
      photosPlugin,
      cms({ photosUrl: site.photosUrl }),
      react(),
      prerender({ getPhotoManifest: () => photosPlugin.api.getManifest() }),
    ],
    // The dashboard's image encoders (WebAssembly) load from inside a module worker.
    worker: { format: 'es' },
    optimizeDeps: { exclude: ['@jsquash/avif', '@jsquash/webp'] },
    build: {
      // Needed by the prerender step to add per-route modulepreload hints.
      manifest: true,
      sourcemap: false,
    },
    server: { port: 3000 },
    preview: { port: 4173 },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.js'],
      include: ['src/**/*.test.{js,jsx}', 'scripts/**/*.test.js'],
      css: false,
    },
  };
});
