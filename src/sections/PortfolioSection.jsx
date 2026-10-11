import { Link } from 'react-router';
import { prefetchPage } from '../app/routes.js';
import Photo from '../components/Photo/Photo.jsx';
import Reveal from '../components/Reveal.jsx';
import { categories } from '../content/portfolio.js';
import './PortfolioSection.css';

const prefetch = () => prefetchPage('category');

export default function PortfolioSection() {
  return (
    <section id="portfolio" className="portfolio container" aria-labelledby="portfolio-title">
      <Reveal className="portfolio-header">
        <p className="section-label">The Art</p>
        <h2 id="portfolio-title" className="section-title">
          Full Portfolio
        </h2>
        <div className="section-line" />
        <p className="section-intro">Every frame is a carefully crafted story. Select a category to explore.</p>
      </Reveal>

      <ul className="category-grid" role="list" style={{ '--cards': categories.length }}>
        {categories.map((category, i) => (
          <Reveal as="li" key={category.slug} delay={i * 130}>
            <Link
              to={`/portfolio/${category.slug}`}
              className="category-card"
              onPointerEnter={prefetch}
              onFocus={prefetch}
            >
              <span className="category-card-media">
                <Photo
                  photo={category.cover}
                  fill
                  sizes={`(max-width: 1024px) 50vw, ${Math.ceil(100 / categories.length)}vw`}
                />
              </span>
              <span className="category-card-body">
                <span className="category-card-name">{category.title}</span>
                <span className="category-card-tagline">{category.tagline}</span>
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
