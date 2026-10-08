import { useEffect, useRef, useState } from 'react';
import Photo from '../components/Photo/Photo.jsx';
import { site } from '../config/site.js';
import { home } from '../content/home.js';
import { useIntroPhase } from '../hooks/index.js';
import './HomeHero.css';

const cx = (...classes) => classes.filter(Boolean).join(' ');

// Animate the title in on its first appearance only, not on every return to the homepage.
let hasAnimatedIn = false;

/**
 * Full-screen photo of the photographer with his name over it. Scrolling fades
 * the name into the photo (a CSS scroll-driven animation, off the main thread);
 * once the hero is mostly scrolled away, the header's "Photography by …" line
 * appears in its place — toggled with <html data-hero-title> (see SiteHeader.css).
 */
export default function HomeHero() {
  const heroRef = useRef(null);
  const introPhase = useIntroPhase();
  const [animateIn] = useState(() => !hasAnimatedIn);
  // Hold the title back while the intro covers the page, so it rises in as the logo lands.
  const revealed = introPhase !== 'pending' && introPhase !== 'playing';

  useEffect(() => {
    hasAnimatedIn = true;
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.45) root.dataset.heroTitle = '';
        else delete root.dataset.heroTitle;
      },
      { threshold: [0, 0.45, 1] },
    );
    observer.observe(heroRef.current);
    return () => {
      observer.disconnect();
      delete root.dataset.heroTitle;
    };
  }, []);

  const [first, ...rest] = site.photographer.split(' ');

  return (
    <section ref={heroRef} className={cx('home-hero', revealed && 'is-revealed')} aria-label={`Photography by ${site.photographer}`}>
      <div className="home-hero-media">
        <Photo photo={home.hero} fill priority sizes="100vw" />
      </div>
      <div className="home-hero-title" aria-hidden="true">
        <div className={cx('home-hero-text', animateIn && 'is-animated', revealed && 'is-revealed')}>
          <span className="home-hero-by">
            <span className="home-hero-mask">
              <span className="home-hero-word" style={{ '--i': 0 }}>
                Photography by
              </span>
            </span>
          </span>
          <span className="home-hero-name">
            <span className="home-hero-mask">
              <span className="home-hero-word" style={{ '--i': 1 }}>
                {first}
              </span>
            </span>{' '}
            <span className="home-hero-mask">
              <span className="home-hero-word" style={{ '--i': 2 }}>
                {rest.join(' ')}
              </span>
            </span>
          </span>
          <span className="home-hero-rule" />
        </div>
      </div>
    </section>
  );
}
