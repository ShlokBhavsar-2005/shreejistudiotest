/**
 * Scroll-reveal: one shared IntersectionObserver for every [data-reveal]
 * element. Elements registered while the homepage intro is covering the page
 * are queued, so they animate in once the intro finishes rather than behind it.
 */
import { isIntroActive, subscribeIntro } from './intro.js';

let observer = null;
const queued = new Set();

function getObserver() {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      },
      // Not a share of the element: tall photos would stay blank well after scrolling into view.
      { threshold: 0, rootMargin: '0px 0px -60px 0px' },
    );
  }
  return observer;
}

subscribeIntro(() => {
  if (isIntroActive() || !queued.size) return;
  queued.forEach((el) => getObserver().observe(el));
  queued.clear();
});

/** Starts watching `el`; returns a cleanup function. */
export function observeReveal(el) {
  if (typeof IntersectionObserver === 'undefined') {
    el.classList.add('is-revealed');
    return undefined;
  }
  if (isIntroActive()) {
    queued.add(el);
    return () => queued.delete(el);
  }
  getObserver().observe(el);
  return () => observer?.unobserve(el);
}
