import { useEffect, useRef } from 'react';
import Photo from '../components/Photo/Photo.jsx';
import { home } from '../content/home.js';
import './HomeHero.css';

const lerp = (from, to, t) => from + (to - from) * t;
const clamp01 = (value) => Math.min(1, Math.max(0, value));

/**
 * Full-screen photo of the photographer. The header's "Photography by …" line
 * starts out large on the photo (at the anchor) and travels into its place in
 * the header as the page scrolls; it rests there once the anchor would reach it.
 */
export default function HomeHero() {
  const anchorRef = useRef(null);

  useEffect(() => {
    const anchor = anchorRef.current;
    const subtitle = document.querySelector('[data-hero-subtitle]');
    const header = subtitle?.offsetParent;
    if (!anchor || !subtitle || !header) return undefined;

    let frame = 0;
    let settleUntil = 0;

    const update = () => {
      frame = 0;
      // Untransformed resting place in the header (offsets ignore transforms).
      const headerRect = header.getBoundingClientRect();
      const restLeft = headerRect.left + subtitle.offsetLeft;
      const restTop = headerRect.top + subtitle.offsetTop;
      const width = subtitle.offsetWidth;

      const anchorRect = anchor.getBoundingClientRect();
      const startTop = anchorRect.top + window.scrollY;
      const fontScale = parseFloat(getComputedStyle(anchor).fontSize) / parseFloat(getComputedStyle(subtitle).fontSize);
      const startScale = Math.max(1, Math.min(fontScale, anchorRect.width / width));
      const startLeft = anchorRect.left + (anchorRect.width - width * startScale) / 2;

      const progress = clamp01(window.scrollY / Math.max(1, startTop - restTop));
      const x = lerp(startLeft, restLeft, progress) - restLeft;
      const y = lerp(startTop, restTop, progress) - restTop;
      const scale = lerp(startScale, 1, progress);

      const floating = progress < 1;
      subtitle.style.transform = floating ? `translate3d(${x}px, ${y}px, 0) scale(${scale})` : '';
      subtitle.style.setProperty('--hero-progress', progress.toFixed(3));
      subtitle.dataset.heroSubtitle = floating ? 'floating' : '';

      // Keep following the header while its padding transitions after a scroll.
      if (performance.now() < settleUntil) frame = requestAnimationFrame(update);
    };

    const schedule = () => {
      settleUntil = performance.now() + 600;
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    schedule();
    document.fonts?.ready.then(schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      subtitle.style.transform = '';
      subtitle.style.removeProperty('--hero-progress');
      subtitle.dataset.heroSubtitle = '';
    };
  }, []);

  return (
    <section className="home-hero" aria-label="Chirag Bhavsar">
      <div className="home-hero-media">
        <Photo photo={home.hero} fill priority sizes="100vw" />
      </div>
      {/* Where the header's subtitle sits before the page is scrolled. */}
      <div ref={anchorRef} className="home-hero-anchor" aria-hidden="true" />
    </section>
  );
}
