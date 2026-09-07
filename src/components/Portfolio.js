import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const categoryCards = [
  {
    cat: 'Wedding',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80',
    desc: 'Love Stories',
  },
  {
    cat: 'Interior',
    image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&q=80',
    desc: 'Spaces & Architecture',
  },
  {
    cat: 'Product',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
    desc: 'Commercial Shoots',
  },
  {
    cat: 'Corporate',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80',
    desc: 'Professional Portraits',
  },
  {
    cat: 'Events',
    image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=80',
    desc: 'Moments & Celebrations',
  },
];

export default function Portfolio({ introComplete }) {
  const navigate = useNavigate();
  const containerRef = useRef(null);

  useGSAP(
    () => {
      if (!introComplete) return;

      // Give ScrollTrigger a tick to measure positions after intro layout settles
      const timeout = setTimeout(() => {
        ScrollTrigger.refresh();

        gsap.fromTo(
          '.cat-card',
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
              trigger: '.portfolio-cats',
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
    <section ref={containerRef} id="portfolio" className="portfolio">
      <div className="portfolio-header reveal">
        <h2 className="section-title">Full Portfolio</h2>
        <div className="section-line" />
        <p className="portfolio-sub">Every frame is a carefully crafted story. Select a category to explore.</p>
      </div>

      <div className="portfolio-cats">
        {categoryCards.map((item) => (
          <div
            key={item.cat}
            className="cat-card"
            style={{ cursor: 'pointer' }}
            onClick={() => navigate(`/portfolio/${item.cat.toLowerCase()}`)}
          >
            <div className="cat-card-img">
              <img src={item.image} alt={item.cat} loading="lazy" />
              <div className="cat-card-overlay" />
            </div>
            <div className="cat-card-footer">
              <span className="cat-card-name">{item.cat}</span>
              <span className="cat-card-desc">{item.desc}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}