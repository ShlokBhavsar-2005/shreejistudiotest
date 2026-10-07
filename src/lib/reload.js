const KEY = 'ss:chunk-reload';
const WINDOW_MS = 10_000;

// After a new deploy, an open tab can request code-split chunks that no longer exist.
export const isChunkLoadError = (error) =>
  /dynamically imported module|importing a module script failed|error loading dynamically|failed to fetch/i.test(
    String(error?.message ?? error),
  );

/**
 * Reloads the page to pick up a new build, at most once per 10s so a
 * persistently failing chunk can't trap the visitor in a reload loop.
 * @returns {boolean} whether a reload was triggered
 */
export function reloadForNewBuild() {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < WINDOW_MS) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
