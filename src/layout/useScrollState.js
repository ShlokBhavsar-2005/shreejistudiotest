import { useEffect, useState, useSyncExternalStore } from 'react';

const subscribeScroll = (callback) => {
  window.addEventListener('scroll', callback, { passive: true });
  return () => window.removeEventListener('scroll', callback);
};

/** True once the page is scrolled past `threshold` px. Re-renders only when that flips. */
export function useScrolledPast(threshold) {
  return useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > threshold,
    () => false,
  );
}

/** Id of the section currently in the middle of the viewport (for nav highlighting). */
export function useActiveSection(ids) {
  const [active, setActive] = useState(null);
  const key = ids.join(',');

  useEffect(() => {
    if (!key) return undefined;
    const elements = key.split(',').map((id) => document.getElementById(id)).filter(Boolean);
    if (!elements.length) return undefined;
    const visible = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target.id) : visible.delete(entry.target.id)));
        setActive(elements.find((el) => visible.has(el.id))?.id ?? null);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [key]);

  return key ? active : null;
}
