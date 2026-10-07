import { Link } from 'react-router';
import { prefetchPage } from '../app/routes.js';
import { ArrowRightIcon } from '../components/Icons.jsx';
import Reveal from '../components/Reveal.jsx';
import { services } from '../content/services.js';
import './ServicesSection.css';

const prefetch = () => prefetchPage('service');

export default function ServicesSection() {
  return (
    <section id="services" className="services container" aria-labelledby="services-title">
      <Reveal className="services-header">
        <p className="section-label">What We Offer</p>
        <h2 id="services-title" className="section-title">
          Our Services
        </h2>
        <div className="section-line" />
      </Reveal>

      <ul className="services-grid" role="list">
        {services.map((service, i) => (
          <Reveal as="li" key={service.slug} delay={i * 130}>
            <Link to={`/services/${service.slug}`} className="service-card" onPointerEnter={prefetch} onFocus={prefetch}>
              <h3 className="service-name">{service.title}</h3>
              <p className="service-desc">{service.summary}</p>
              <span className="link-arrow service-arrow">
                View details <ArrowRightIcon />
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
