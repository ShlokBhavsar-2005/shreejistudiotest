/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import photos from './scripts/photos/vite-plugin.js';
import prerender from './scripts/prerender/vite-plugin.js';

export default defineConfig(() => {
  const photosPlugin = photos();

  return {
    plugins: [
      photosPlugin,
      react(),
      prerender({ getPhotoManifest: () => photosPlugin.api.getManifest() }),
    ],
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
