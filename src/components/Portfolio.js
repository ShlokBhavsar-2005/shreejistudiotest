import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import useStaggerReveal from '../hooks/useStaggerReveal';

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
  const containerRef = useRef(null);

  useStaggerReveal(introComplete, {
    itemSelector: '.cat-card',
    triggerSelector: '.portfolio-cats',
    scope: containerRef,
  });

  return (
    <section ref={containerRef} id="portfolio" className="portfolio">
      <div className="portfolio-header reveal">
        <h2 className="section-title">Full Portfolio</h2>
        <div className="section-line" />
        <p className="portfolio-sub">Every frame is a carefully crafted story. Select a category to explore.</p>
      </div>

      <div className="portfolio-cats">
        {categoryCards.map((item) => (
          <Link
            key={item.cat}
            to={`/portfolio/${item.cat.toLowerCase()}`}
            className="cat-card"
          >
            <div className="cat-card-img">
              <img src={item.image} alt={item.cat} loading="lazy" />
              <div className="cat-card-overlay" />
            </div>
            <div className="cat-card-footer">
              <span className="cat-card-name">{item.cat}</span>
              <span className="cat-card-desc">{item.desc}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}