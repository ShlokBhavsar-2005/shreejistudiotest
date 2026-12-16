import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router';
import { prefetchPage } from '../../app/routes.js';
import { ArrowRightIcon } from '../../components/Icons.jsx';
import Photo from '../../components/Photo/Photo.jsx';
import { site } from '../../config/site.js';
import { featured } from '../../content/portfolio.js';
import { scrollToSection } from '../../lib/dom.js';
import { CARD_ASPECT } from '../../lib/frame.js';
import { photoUrl, resolvePhoto } from '../../lib/photos.js';
import FeaturedViewer from './FeaturedViewer.jsx';
import { isWebGLAvailable } from './webgl.js';
import './Featured.css';

// The WebGL engine (and OGL) load in their own chunk, requested as soon as this
// module runs so it is ready before the intro ends.
const galleryChunk = typeof window === 'undefined' ? null : import('./CircularGallery.jsx');
galleryChunk?.catch(() => {}); // reported when rendered
const CircularGallery = lazy(() => galleryChunk);

// Just the photos — no captions under them.
// Height a card is drawn at, in device pixels (phones get smaller cards, so lighter files).
const CARD_PIXELS = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 768px)').matches ? 310 : 500;
const galleryItems = featured.map(({ photo }) => {
  const resolved = resolvePhoto(photo);
  // Wide or zoomed-in photos are cropped more, so they need a larger file to stay sharp.
  const ratio = resolved ? Math.max(resolved.width / resolved.height, CARD_ASPECT) : 1;
  return {
    url: photoUrl(photo, CARD_PIXELS * ratio * (photo.zoom ?? 1)),
    preview: resolved?.placeholder,
    focus: photo.focus,
    zoom: photo.zoom,
  };
});
const GALLERY_LABEL = 'Featured work. Use the arrow keys to browse and Enter to view a photo.';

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
  // The card lifted out of the gallery: { index, card } (the gallery holds still meanwhile).
  const [viewing, setViewing] = useState(null);
  const [useWebGL, setUseWebGL] = useState(isWebGLAvailable);

  return (
    <section className="featured" aria-labelledby="featured-heading">
      <div className="featured-stage">
        {useWebGL ? (
          // Built straight away, behind the intro: photos download and upload to the GPU
          // meanwhile, and nothing is drawn per frame until the strip scrolls into view.
          <Suspense fallback={null}>
            <CircularGallery
              items={galleryItems}
              label={GALLERY_LABEL}
              paused={viewing !== null}
              onSelect={(index, card) => setViewing({ index, card })}
              onError={() => setUseWebGL(false)}
            />
          </Suspense>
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
          <span className="featured-title">{site.tagline}</span>
          <span className="featured-eyebrow">
            {site.name} · Based in {site.location.city}
          </span>
        </h1>
        <Link
          to={{ pathname: '/', hash: '#portfolio' }}
          className="featured-scroll link-arrow"
          onClick={(event) => scrollToSection('portfolio') && event.preventDefault()}
          onPointerEnter={() => prefetchPage('category')}
        >
          Explore full portfolio <ArrowRightIcon />
        </Link>
      </div>
    </section>
  );
}
