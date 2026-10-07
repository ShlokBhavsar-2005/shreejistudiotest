import path from 'node:path';
import { processPhotos } from './process.js';

const VIRTUAL_ID = 'virtual:photos';
const RESOLVED_ID = '\0virtual:photos';

/**
 * Runs the photo pipeline before the app is built/served and exposes the
 * resulting manifest as `import manifest from 'virtual:photos'`.
 * In dev, adding/changing/removing a file in `photos/` re-processes and reloads.
 */
export default function photosPlugin({ srcDir = 'photos', outDir = 'public/photos', publicPath = '/photos' } = {}) {
  let manifest = {};
  let absSrc;
  let absOut;
  let logger;
  let running = null;

  const run = () => {
    // Serialize runs so overlapping file events never race on the output dir.
    running = (running ?? Promise.resolve()).then(async () => {
      manifest = await processPhotos({
        srcDir: absSrc,
        outDir: absOut,
        publicPath,
        log: (msg) => logger.info(`[photos] ${msg}`, { timestamp: true }),
      });
    });
    return running;
  };

  return {
    name: 'shreeji:photos',
    enforce: 'pre',

    async configResolved(config) {
      absSrc = path.resolve(config.root, srcDir);
      absOut = path.resolve(config.root, outDir);
      logger = config.logger;
      await run();
    },

    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
    },

    load(id) {
      if (id === RESOLVED_ID) return `export default ${JSON.stringify(manifest)};`;
    },

    configureServer(server) {
      server.watcher.add(absSrc);
      let timer;
      const onFsEvent = (file) => {
        if (!path.resolve(file).startsWith(absSrc)) return;
        clearTimeout(timer);
        timer = setTimeout(async () => {
          await run();
          const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
          if (mod) server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: 'full-reload' });
        }, 300);
      };
      server.watcher.on('add', onFsEvent).on('change', onFsEvent).on('unlink', onFsEvent);
    },

    api: {
      getManifest: () => manifest,
    },
  };
}
