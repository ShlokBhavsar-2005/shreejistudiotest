/**
 * The content last published from the dashboard: `{ base, content } | null`.
 *
 * This file is a stand-in. At build and dev time scripts/cms/vite-plugin.js
 * replaces it with the real published document; the prerender step (plain
 * Node) receives the same data through the global below. With nothing
 * published, the site uses the defaults in the other content files.
 */
export default globalThis.__SHREEJI_PUBLISHED__ ?? null;
