import { Link, useParams } from 'react-router';
import { prefetchPage } from '../app/routes.js';
import { ArrowLeftIcon, ArrowRightIcon, ChevronLeftIcon, PhoneIcon, WhatsAppIcon } from '../components/Icons.jsx';
import PageHero from '../components/PageHero/PageHero.jsx';
import Photo from '../components/Photo/Photo.jsx';
import Reveal from '../components/Reveal.jsx';
import { site, whatsappUrl } from '../config/site.js';
import { getCategory } from '../content/portfolio.js';
import { getService, services } from '../content/services.js';
import NotFoundPage from './NotFoundPage.jsx';
import './Pages.css';

export default function ServicePage() {
  const { slug } = useParams();
  const service = getService(slug);
  if (!service) return <NotFoundPage />;

  const category = getCategory(service.category);
  const position = services.indexOf(service);
  const previous = services[(position - 1 + services.length) % services.length];
  const next = services[(position + 1) % services.length];

  return (
    <article key={service.slug}>
      <PageHero photo={service.hero} title={service.title} parent={{ label: 'Services', to: '/#services' }}>
        <Link to="/#services" className="btn btn--small">
          <ChevronLeftIcon /> Back to Services
        </Link>
      </PageHero>

      <div className="service-body container">
        <Reveal as="p" className="service-intro">
          {service.intro}
        </Reveal>

        <section aria-labelledby="glance-title">
          <h2 id="glance-title" className="eyebrow-title">
            At a Glance
          </h2>
          <div className="page-section-line" />
          <Reveal as="dl" className="detail-grid">
            {service.details.map((detail) => (
              <div key={detail.label} className="detail-cell">
                <dt>{detail.label}</dt>
                <dd>{detail.value}</dd>
              </div>
            ))}
          </Reveal>
        </section>

        <section aria-labelledby="includes-title">
          <h2 id="includes-title" className="eyebrow-title">
            What’s Included
          </h2>
          <div className="page-section-line" />
          <Reveal as="ul" className="includes-list" role="list">
            {service.includes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </Reveal>
        </section>

        {category && (
          <section aria-labelledby="work-title" className="service-work">
            <div className="service-work-header">
              <h2 id="work-title" className="eyebrow-title">
                Recent {category.title} Work
              </h2>
              <Link
                to={`/portfolio/${category.slug}`}
                className="link-arrow"
                onPointerEnter={() => prefetchPage('category')}
              >
                View the full gallery <ArrowRightIcon />
              </Link>
            </div>
            <div className="page-section-line" />
            <ul className="work-strip" role="list">
              {category.photos.slice(0, 4).map((photo, i) => (
                <Reveal as="li" key={i} delay={i * 90}>
                  <Link to={`/portfolio/${category.slug}?photo=${i + 1}`} className="work-strip-item">
                    <Photo photo={photo} fill sizes="(max-width: 768px) 50vw, 25vw" />
                    <span className="sr-only">{photo.caption ?? photo.alt}</span>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </section>
        )}
      </div>

      <Reveal as="section" className="cta-band container" aria-labelledby="service-cta-title">
        <p className="section-label">Ready to begin?</p>
        <h2 id="service-cta-title" className="cta-title">
          Let’s create something extraordinary.
        </h2>
        <div className="cta-actions">
          <a
            className="btn btn--solid"
            href={whatsappUrl(`Hi! I'd like to know more about ${service.title.toLowerCase()}.`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon /> Book via WhatsApp
          </a>
          <a className="btn" href={`tel:${site.contact.phone}`}>
            <PhoneIcon /> Call {site.contact.phoneDisplay}
          </a>
        </div>
      </Reveal>

      <nav className="pager container" aria-label="Other services">
        <Link to={`/services/${previous.slug}`} className="pager-link">
          <ArrowLeftIcon />
          <span>
            <small>Previous</small>
            {previous.title}
          </span>
        </Link>
        <Link to={`/services/${next.slug}`} className="pager-link pager-link--next">
          <span>
            <small>Next</small>
            {next.title}
          </span>
          <ArrowRightIcon />
        </Link>
      </nav>
    </article>
  );
}
