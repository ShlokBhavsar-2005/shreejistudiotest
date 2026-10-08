import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { prefetchPage } from '../../app/routes.js';
import { ArrowRightIcon } from '../../components/Icons.jsx';
import Photo from '../../components/Photo/Photo.jsx';
import { site } from '../../config/site.js';
import { featured } from '../../content/portfolio.js';
import { useIntroPhase } from '../../hooks/index.js';
import { scrollToSection } from '../../lib/dom.js';
import { photoUrl } from '../../lib/photos.js';
import { isWebGLAvailable } from './webgl.js';
import './Featured.css';

// The WebGL engine (and OGL) load in their own chunk.
const CircularGallery = lazy(() => import('./CircularGallery.jsx'));

const galleryItems = featured.map((item) => ({ url: photoUrl(item.photo, 960), label: item.label }));
const GALLERY_LABEL = 'Featured work. Use the arrow keys to browse and Enter to open a category.';

// Slide the strip in on its first appearance only, not on every return to the homepage.
let hasAnimatedIn = false;

/** Static fallback when WebGL is unavailable: a swipeable row of photos. */
function GalleryFallback() {
  return (
    <ul className="featured-fallback" role="list" aria-label="Featured work">
      {featured.map((item, i) => (
        <li key={i}>
          <Link to={`/portfolio/${item.category}`} className="featured-fallback-card">
            <Photo photo={item.photo} sizes="(max-width: 768px) 70vw, 320px" />
            <span>{item.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function FeaturedSection() {
  const navigate = useNavigate();
  const introPhase = useIntroPhase();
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
                onSelect={(index) => navigate(`/portfolio/${featured[index].category}`)}
                onError={() => setUseWebGL(false)}
              />
            </Suspense>
          )
        ) : (
          <GalleryFallback />
        )}
      </div>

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
