import { ArrowRightIcon } from '../components/Icons.jsx';
import Reveal from '../components/Reveal.jsx';
import { services } from '../content/services.js';
import { scrollToSection } from '../lib/dom.js';
import './ServicesSection.css';

// Glide to the enquiry form (falls back to the plain #contact jump).
const toContact = (event) => {
  if (scrollToSection('contact')) event.preventDefault();
};

const enquire = (
  <a href="#contact" className="link-arrow service-arrow" onClick={toContact}>
    Contact us for details <ArrowRightIcon />
  </a>
);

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
          <Reveal as="li" key={service.title} className="service-card" delay={(i % 3) * 110}>
            <h3 className="service-name">{service.title}</h3>
            {service.description && <p className="service-desc">{service.description}</p>}
            {service.functions && (
              <p className="service-functions">
                {service.functions.join(' · ')}
                <span> — {service.more}</span>
              </p>
            )}
            {enquire}
          </Reveal>
        ))}
      </ul>

      <Reveal className="services-pricing">
        <p className="section-label">Pricing</p>
        <p className="services-pricing-text">
          No two occasions are alike. Each one calls for its own hours, team, equipment and creative approach, so
          rather than a fixed price list, we first understand what you have in mind, then shape a quote around it.
        </p>
        <a href="#contact" className="btn" onClick={toContact}>
          Start an enquiry
        </a>
      </Reveal>
    </section>
  );
}
