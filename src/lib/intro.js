/**
 * Homepage intro state, stored on <html data-intro="…"> so CSS can hide the
 * page before React even mounts (the decision is made by an inline script in
 * index.html). Phases: 'pending' → 'playing' → 'landing' → 'handoff' → (removed).
 */
const listeners = new Set();
const ACTIVE_PHASES = new Set(['pending', 'playing']);

export function getIntroPhase() {
  return typeof document === 'undefined' ? null : (document.documentElement.dataset.intro ?? null);
}

/** True while the intro covers the page (content hidden, scroll locked). */
export const isIntroActive = () => ACTIVE_PHASES.has(getIntroPhase());

export function setIntroPhase(phase) {
  const root = document.documentElement;
  if (phase) root.dataset.intro = phase;
  else delete root.dataset.intro;
  listeners.forEach((listener) => listener());
}

export function subscribeIntro(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
