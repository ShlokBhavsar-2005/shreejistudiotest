/**
 * Reference-counted page scroll lock, so overlapping overlays (mobile menu,
 * lightbox, gallery card) don't unlock each other.
 *
 * Hiding the scrollbar would widen the page by its width on desktop, making
 * everything relayout (and the WebGL gallery redraw from blank). Its width is
 * kept as --scrollbar-gap and padded back while locked (see base.css).
 */
let locks = 0;

export function lockScroll() {
  const root = document.documentElement;
  if (!locks) {
    const gap = window.innerWidth - root.clientWidth;
    root.style.setProperty('--scrollbar-gap', `${Math.max(0, gap)}px`);
  }
  locks++;
  root.classList.add('scroll-locked');
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks = Math.max(0, locks - 1);
    if (!locks) {
      root.classList.remove('scroll-locked');
      root.style.removeProperty('--scrollbar-gap');
    }
  };
}
