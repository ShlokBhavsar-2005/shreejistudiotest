/**
 * Reference-counted page scroll lock, so overlapping overlays (mobile menu,
 * lightbox) don't unlock each other.
 */
let locks = 0;

export function lockScroll() {
  locks++;
  document.documentElement.classList.add('scroll-locked');
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks = Math.max(0, locks - 1);
    if (!locks) document.documentElement.classList.remove('scroll-locked');
  };
}
