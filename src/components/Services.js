import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import useStaggerReveal from '../hooks/useStaggerReveal';

const services = [
  {
    name: 'Wedding Photography',
    desc: 'Full-day wedding coverage including ceremony, reception, and candid moments. Delivered as a curated gallery of high-resolution images.',
  },
  {
    name: 'Product Shoots',
    desc: 'Studio and lifestyle product photography optimized for e-commerce, catalogues, and marketing campaigns.',
  },
  {
    name: 'Interior Photography',
    desc: 'Architectural and interior imaging for hotels, residences, and commercial spaces. HDR-balanced, wide-format ready.',
  },
  {
    name: 'Corporate Shoots',
    desc: 'Executive headshots, team portraits, and corporate event coverage aligned with your brand identity.',
  },
];

const toSlug = (name) => name.toLowerCase().replace(/\s+/g, '-');

export default function Services({ introComplete }) {
  const containerRef = useRef(null);

  useStaggerReveal(introComplete, {
    itemSelector: '.service-card',
    triggerSelector: '.services-grid',
    scope: containerRef,
  });

  return (
    <section ref={containerRef} id="services" className="services">
      <div className="services-header reveal">
        <p className="section-label">What We Offer</p>
        <h2 className="section-title">Our Services</h2>
        <div className="section-line" />
      </div>
      <div className="services-grid">
        {services.map((s, i) => (
          <Link
            className="service-card"
            key={i}
            to={`/services/${toSlug(s.name)}`}
          >
            <h3 className="service-name">{s.name}</h3>
            <p className="service-desc">{s.desc}</p>
            <span className="service-arrow">View Details
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
              </svg>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}