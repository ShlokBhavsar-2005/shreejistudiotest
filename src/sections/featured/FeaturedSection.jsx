import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { prefetchPage } from '../../app/routes.js';
import { ArrowRightIcon } from '../../components/Icons.jsx';
import Photo from '../../components/Photo/Photo.jsx';
import { site } from '../../config/site.js';
import { featured } from '../../content/portfolio.js';
import { useIntroPhase } from '../../hooks/index.js';
import { scrollToSection } from '../../lib/dom.js';
import { photoUrl } from '../../lib/photos.js';
import FeaturedViewer from './FeaturedViewer.jsx';
import { isWebGLAvailable } from './webgl.js';
import './Featured.css';

// The WebGL engine (and OGL) load in their own chunk.
const CircularGallery = lazy(() => import('./CircularGallery.jsx'));

// Just the photos — no captions under them.
const galleryItems = featured.map((item) => ({ url: photoUrl(item.photo, 960) }));
const GALLERY_LABEL = 'Featured work. Use the arrow keys to browse and Enter to view a photo.';

// Slide the strip in on its first appearance only, not on every return to the homepage.
let hasAnimatedIn = false;

/** Static fallback when WebGL is unavailable: a swipeable row of photos. */
function GalleryFallback({ onSelect }) {
  return (
    <ul className="featured-fallback" role="list" aria-label="Featured work">
      {featured.map((item, i) => (
        <li key={i}>
          <button type="button" className="featured-fallback-card" onClick={() => onSelect(i)} aria-label={`View ${item.photo.alt || 'photo'}`}>
            <Photo photo={item.photo} sizes="(max-width: 768px) 70vw, 320px" />
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function FeaturedSection() {
  const introPhase = useIntroPhase();
  // The card lifted out of the gallery: { index, card } (the gallery holds still meanwhile).
  const [viewing, setViewing] = useState(null);
  const [useWebGL, setUseWebGL] = useState(isWebGLAvailable);
  const [animateIn] = useState(() => !hasAnimatedIn);
  useEffect(() => {
    hasAnimatedIn = true;
  }, []);

  // Mount the gallery once the intro has finished: setting up WebGL mid-intro would
  // compete with the logo animation (and the gallery sits below the hero anyway).
  const introCovering = introPhase !== null;

  return (
    <section className="featured" aria-labelledby="featured-heading">
      <div className="featured-stage">
        {useWebGL ? (
          !introCovering && (
            <Suspense fallback={null}>
              <CircularGallery
                items={galleryItems}
                label={GALLERY_LABEL}
                animateIn={animateIn}
                paused={viewing !== null}
                onSelect={(index, card) => setViewing({ index, card })}
                onError={() => setUseWebGL(false)}
              />
            </Suspense>
          )
        ) : (
          <GalleryFallback onSelect={(index) => setViewing({ index, card: null })} />
        )}
      </div>
      {viewing && (
        <FeaturedViewer
          photo={featured[viewing.index].photo}
          src={galleryItems[viewing.index].url}
          card={viewing.card}
          onClose={() => setViewing(null)}
        />
      )}

      <div className="featured-caption container">
        <h1 id="featured-heading">
          <span className="featured-eyebrow">
            {site.name} · Photography in {site.location.city}
          </span>
          <span className="featured-title">{site.tagline}</span>
        </h1>
        <Link
          to={{ pathname: '/', hash: '#portfolio' }}
          className="featured-scroll link-arrow"
          onClick={(event) => scrollToSection('portfolio') && event.preventDefault()}
          onPointerEnter={() => prefetchPage('category')}
        >
          Explore the portfolio <ArrowRightIcon />
        </Link>
      </div>
    </section>
  );
}
