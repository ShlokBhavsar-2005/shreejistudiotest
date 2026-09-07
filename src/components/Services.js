import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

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
  const navigate = useNavigate();
  const containerRef = useRef(null);

  useGSAP(
    () => {
      if (!introComplete) return;

      const timeout = setTimeout(() => {
        ScrollTrigger.refresh();

        gsap.fromTo(
          '.service-card',
          {
            opacity: 0,
            y: 80,
            filter: 'blur(12px)',
          },
          {
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            duration: 1.2,
            ease: 'power3.out',
            stagger: 0.13,
            onComplete: function() {
              gsap.set(this.targets(), { clearProps: 'transform,filter' });
              this.targets().forEach(el => el.classList.add('gsap-revealed'));
            },
            scrollTrigger: {
              trigger: '.services-grid',
              start: 'top 90%',
              once: true,
            },
          }
        );
      }, 100);

      return () => clearTimeout(timeout);
    },
    { dependencies: [introComplete], scope: containerRef }
  );

  return (
    <section ref={containerRef} id="services" className="services">
      <div className="services-header reveal">
        <p className="section-label">What We Offer</p>
        <h2 className="section-title">Our Services</h2>
        <div className="section-line" />
      </div>
      <div className="services-grid">
        {services.map((s, i) => (
          <div
            className="service-card"
            key={i}
            onClick={() => navigate(`/services/${toSlug(s.name)}`)}
            style={{ cursor: 'pointer' }}
          >
            <h3 className="service-name">{s.name}</h3>
            <p className="service-desc">{s.desc}</p>
            <span className="service-arrow">View Details
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
              </svg>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}