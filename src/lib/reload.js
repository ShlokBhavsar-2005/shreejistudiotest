const KEY = 'ss:chunk-reload';
// Two automatic reloads within this window, then stop (so a real outage can't loop forever).
const WINDOW_MS = 30_000;
const MAX_RELOADS = 2;

// Set once this page has started reloading, so later failures on the same page don't count again.
let reloading = false;

// After a new deploy (code change or a dashboard publish), an open tab can request
// code-split chunks that no longer exist.
export const isChunkLoadError = (error) =>
  /dynamically imported module|importing a module script failed|error loading dynamically|failed to fetch|unable to preload css/i.test(
    String(error?.message ?? error),
  );

/**
 * Reloads the page to pick up the new build. Allows a couple of attempts within
 * 30s so a slow connection still recovers, but never loops.
 * @returns {boolean} whether a reload is under way
 */
export function reloadForNewBuild() {
  if (reloading) return true;
  try {
    const now = Date.now();
    const recent = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter((t) => now - t < WINDOW_MS);
    if (recent.length >= MAX_RELOADS) return false;
    sessionStorage.setItem(KEY, JSON.stringify([...recent, now]));
  } catch {
    return false;
  }
  reloading = true;
  window.location.reload();
  return true;
}
