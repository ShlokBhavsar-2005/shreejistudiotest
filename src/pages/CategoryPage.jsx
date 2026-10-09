import { useRef } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowLeftIcon, ArrowRightIcon, ChevronLeftIcon, WhatsAppIcon } from '../components/Icons.jsx';
import Lightbox from '../components/Lightbox/Lightbox.jsx';
import PageHero from '../components/PageHero/PageHero.jsx';
import Photo from '../components/Photo/Photo.jsx';
import Reveal from '../components/Reveal.jsx';
import { whatsappUrl } from '../config/site.js';
import { categories, getCategory } from '../content/portfolio.js';
import { getService } from '../content/services.js';
import NotFoundPage from './NotFoundPage.jsx';
import './Pages.css';

export default function CategoryPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // Whether the open lightbox added its own history entry (so "close" can go back).
  const openedHere = useRef(false);

  const category = getCategory(slug);
  if (!category) return <NotFoundPage />;

  const { photos } = category;
  // The open photo lives in the URL (?photo=3): shareable, and the phone's back button closes it.
  const requested = Number(searchParams.get('photo'));
  const photoIndex = Number.isInteger(requested) && requested >= 1 && requested <= photos.length ? requested - 1 : null;

  const openPhoto = (index) => {
    openedHere.current = true;
    setSearchParams({ photo: String(index + 1) }, { preventScrollReset: true });
  };
  const changePhoto = (index) => {
    setSearchParams({ photo: String(index + 1) }, { replace: true, preventScrollReset: true });
  };
  const closePhoto = () => {
    if (openedHere.current) {
      openedHere.current = false;
      navigate(-1);
    } else {
      setSearchParams({}, { replace: true, preventScrollReset: true });
    }
  };

  const position = categories.indexOf(category);
  const previous = categories[(position - 1 + categories.length) % categories.length];
  const next = categories[(position + 1) % categories.length];
  const service = category.service ? getService(category.service) : null;

  return (
    // Keyed by slug so moving between categories replays the entrance animations.
    <article key={category.slug}>
      <PageHero photo={category.hero} title={category.title} parent={{ label: 'Portfolio', to: '/#portfolio' }}>
        <Link to="/#portfolio" className="btn btn--small">
          <ChevronLeftIcon /> Back to Portfolio
        </Link>
      </PageHero>

      <section className="gallery container" aria-labelledby="gallery-title">
        <h2 id="gallery-title" className="sr-only">
          {category.title} photographs
        </h2>
        <p className="gallery-intro">{category.description}</p>
        <p className="gallery-count">
          {photos.length} {photos.length === 1 ? 'photograph' : 'photographs'}
        </p>
        <div className="page-section-line" />

        <ul className="masonry" role="list">
          {photos.map((photo, i) => (
            <Reveal as="li" key={i} className="masonry-item" delay={(i % 3) * 90}>
              <button
                type="button"
                className="masonry-button"
                onClick={() => openPhoto(i)}
                aria-label={`View photo ${i + 1} of ${photos.length}${photo.caption ? `: ${photo.caption}` : ''}`}
              >
                <Photo
                  photo={photo}
                  sizes="(max-width: 520px) 100vw, (max-width: 900px) 50vw, 33vw"
                  loading={i < 3 ? 'eager' : 'lazy'}
                />
                {photo.caption && (
                  <span className="masonry-caption" aria-hidden="true">
                    {photo.caption}
                  </span>
                )}
              </button>
            </Reveal>
          ))}
        </ul>
      </section>

      <Reveal as="section" className="cta-band container" aria-labelledby="category-cta-title">
        <p className="section-label">Like what you see?</p>
        <h2 id="category-cta-title" className="cta-title">
          Let’s plan your {category.title.toLowerCase()} shoot.
        </h2>
        <div className="cta-actions">
          <a
            className="btn btn--solid"
            href={whatsappUrl(`Hi! I'm interested in a ${category.title.toLowerCase()} shoot.`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon /> Enquire on WhatsApp
          </a>
          {service && (
            <Link className="btn" to={`/services/${service.slug}`}>
              {service.title} details
            </Link>
          )}
        </div>
      </Reveal>

      <nav className="pager container" aria-label="More portfolio categories">
        <Link to={`/portfolio/${previous.slug}`} className="pager-link">
          <ArrowLeftIcon />
          <span>
            <small>Previous</small>
            {previous.title}
          </span>
        </Link>
        <Link to={`/portfolio/${next.slug}`} className="pager-link pager-link--next">
          <span>
            <small>Next</small>
            {next.title}
          </span>
          <ArrowRightIcon />
        </Link>
      </nav>

      {photoIndex !== null && (
        <Lightbox
          photos={photos}
          index={photoIndex}
          label={category.title}
          onIndexChange={changePhoto}
          onClose={closePhoto}
        />
      )}
    </article>
  );
}
