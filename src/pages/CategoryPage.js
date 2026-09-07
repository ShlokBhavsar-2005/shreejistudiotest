import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Cursor from '../components/Cursor';
import ScrollProgress from '../components/ScrollProgress';
import '../index.css';
import '../App.css';
import './Pages.css';

/* ── Per-category data ── */
const categoryData = {
  wedding: {
    label: 'Portfolio / Wedding',
    title: 'Wedding',
    heroImg: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=1600&q=85',
    images: [
      { src: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=900&q=80', caption: 'Love Stories' },
      { src: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=900&q=80', caption: 'Bridal Sessions' },
      { src: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=900&q=80', caption: 'Ceremony Moments' },
      { src: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=900&q=80', caption: 'Reception' },
      { src: 'https://images.unsplash.com/photo-1606800052052-a08af7148866?w=900&q=80', caption: 'First Dance' },
      { src: 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=900&q=80', caption: 'Candid Joy' },
      { src: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?w=900&q=80', caption: 'Golden Hour' },
      { src: 'https://images.unsplash.com/photo-1535351652736-8b755e19d8db?w=900&q=80', caption: 'Vows' },
      { src: 'https://images.unsplash.com/photo-1507504031003-b417219a0fde?w=900&q=80', caption: 'Couple Portraits' },
      { src: 'https://images.unsplash.com/photo-1529636444744-adffc9135a5e?w=900&q=80', caption: 'Floral Details' },
      { src: 'https://images.unsplash.com/photo-1510076857177-7470076d4098?w=900&q=80', caption: 'Getting Ready' },
      { src: 'https://images.unsplash.com/photo-1547036967-23d11aacaee0?w=900&q=80', caption: 'Family Moments' },
    ],
  },
  interior: {
    label: 'Portfolio / Interior',
    title: 'Interior',
    heroImg: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1600&q=85',
    images: [
      { src: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=900&q=80', caption: 'Modern Spaces' },
      { src: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900&q=80', caption: 'Luxury Residences' },
      { src: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=900&q=80', caption: 'Contemporary Design' },
      { src: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=900&q=80', caption: 'Kitchen & Living' },
      { src: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=80', caption: 'Statement Sofas' },
      { src: 'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?w=900&q=80', caption: 'Minimalist Bedroom' },
      { src: 'https://images.unsplash.com/photo-1600607687939-ce8a6d349a58?w=900&q=80', caption: 'Open Floor Plans' },
      { src: 'https://images.unsplash.com/photo-1574182245530-967d9b3831af?w=900&q=80', caption: 'Dining Rooms' },
      { src: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?w=900&q=80', caption: 'Workspace Interiors' },
      { src: 'https://images.unsplash.com/photo-1560448204-603b3fc33ddc?w=900&q=80', caption: 'Hotel Lobbies' },
      { src: 'https://images.unsplash.com/photo-1593696140826-c58b021acf8b?w=900&q=80', caption: 'Boutique Spaces' },
      { src: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&q=80', caption: 'Architectural Details' },
    ],
  },
  product: {
    label: 'Portfolio / Product',
    title: 'Product',
    heroImg: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1600&q=85',
    images: [
      { src: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=80', caption: 'Watches' },
      { src: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=900&q=80', caption: 'Lifestyle Products' },
      { src: 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=900&q=80', caption: 'Cosmetics' },
      { src: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=80', caption: 'Footwear' },
      { src: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=900&q=80', caption: 'Sports Gear' },
      { src: 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=900&q=80', caption: 'Skincare' },
      { src: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=900&q=80', caption: 'Accessories' },
      { src: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=80', caption: 'Luxury Goods' },
      { src: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=80', caption: 'Catalogue Shots' },
      { src: 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=900&q=80', caption: 'E-Commerce Pack' },
      { src: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=900&q=80', caption: 'Flat-lays' },
      { src: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=80', caption: 'Hero Shots' },
    ],
  },
  corporate: {
    label: 'Portfolio / Corporate',
    title: 'Corporate',
    heroImg: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=1600&q=85',
    images: [
      { src: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=80', caption: 'Executive Portraits' },
      { src: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=900&q=80', caption: 'Headshots' },
      { src: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=900&q=80', caption: 'Team Photos' },
      { src: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=900&q=80', caption: 'Office Culture' },
      { src: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=80', caption: 'Leadership Portraits' },
      { src: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=900&q=80', caption: 'Brand Identity Shots' },
      { src: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=900&q=80', caption: 'Annual Reports' },
      { src: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=900&q=80', caption: 'Workspace' },
      { src: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=80', caption: 'Director Portraits' },
      { src: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=900&q=80', caption: 'Office Events' },
      { src: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=900&q=80', caption: 'Conferences' },
      { src: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=900&q=80', caption: 'Product Launches' },
    ],
  },
  events: {
    label: 'Portfolio / Events',
    title: 'Events',
    heroImg: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1600&q=85',
    images: [
      { src: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900&q=80', caption: 'Celebrations' },
      { src: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&q=80', caption: 'Corporate Events' },
      { src: 'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=900&q=80', caption: 'Concerts' },
      { src: 'https://images.unsplash.com/photo-1530023367847-a683933f4172?w=900&q=80', caption: 'Festivals' },
      { src: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900&q=80', caption: 'Birthday Parties' },
      { src: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&q=80', caption: 'Product Launches' },
      { src: 'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=900&q=80', caption: 'Award Nights' },
      { src: 'https://images.unsplash.com/photo-1530023367847-a683933f4172?w=900&q=80', caption: 'Cultural Shows' },
      { src: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900&q=80', caption: 'Sports Events' },
      { src: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&q=80', caption: 'Galas' },
      { src: 'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=900&q=80', caption: 'Fashion Shows' },
      { src: 'https://images.unsplash.com/photo-1530023367847-a683933f4172?w=900&q=80', caption: 'Exhibitions' },
    ],
  },
};

/* ── SVG icons ── */
const BackIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);
const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const ChevronL = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);
const ChevronR = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>
);

export default function CategoryPage() {
  const { category } = useParams();
  const navigate = useNavigate();
  const [lightbox, setLightbox] = useState(null);
  const [bgLoaded, setBgLoaded] = useState(false);

  const data = categoryData[category];

  useEffect(() => {
    if (data) {
      const img = new Image();
      img.src = data.heroImg;
      img.onload = () => setBgLoaded(true);
    }
  }, [category, data]);

  // Close lightbox with Escape key
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight' && lightbox !== null)
        setLightbox((lightbox + 1) % data.images.length);
      if (e.key === 'ArrowLeft' && lightbox !== null)
        setLightbox((lightbox - 1 + data.images.length) % data.images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox, data]);

  if (!data) {
    return (
      <div className="page-root" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: 24 }}>
        <Cursor /><ScrollProgress /><Navbar />
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '0.8rem', letterSpacing: '0.2em', color: 'rgba(255,255,255,0.4)', marginTop: 120 }}>
          CATEGORY NOT FOUND
        </p>
        <button className="page-back-btn" onClick={() => navigate('/', { state: { scrollTo: 'portfolio' } })}>
          <BackIcon /> Back to Portfolio
        </button>
      </div>
    );
  }

  return (
    <div className="page-root">
      <div className="grain" />
      <Cursor />
      <ScrollProgress />
      <Navbar />

      {/* Hero */}
      <section className="page-hero">
        <div
          className={`page-hero-bg${bgLoaded ? ' loaded' : ''}`}
          style={{ backgroundImage: `url(${data.heroImg})` }}
        />
        <div className="page-hero-overlay" />
        <div className="page-hero-content">
          <span className="page-hero-label">{data.label}</span>
          <h1 className="page-hero-title">{data.title}</h1>
          <button className="page-back-btn" onClick={() => navigate('/', { state: { scrollTo: 'portfolio' } })}>
            <BackIcon /> Back to Portfolio
          </button>
        </div>
      </section>

      {/* Gallery body */}
      <div className="cat-page-body">
        <p className="cat-page-count">{data.images.length} photographs</p>
        <div className="page-section-line" />

        <div className="cat-masonry">
          {data.images.map((img, i) => (
            <div
              key={i}
              className="cat-masonry-item"
              onClick={() => setLightbox(i)}
            >
              <img
                src={img.src}
                alt={img.caption}
                loading={i < 6 ? 'eager' : 'lazy'}
              />
              <div className="cat-masonry-caption">{img.caption}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div className="page-lightbox" onClick={() => setLightbox(null)}>
          <button className="page-lbx-close" onClick={() => setLightbox(null)}>
            <CloseIcon />
          </button>
          <button
            className="page-lbx-nav page-lbx-prev"
            onClick={(e) => { e.stopPropagation(); setLightbox((lightbox - 1 + data.images.length) % data.images.length); }}
          >
            <ChevronL />
          </button>
          <img
            className="page-lightbox-img"
            src={data.images[lightbox]?.src}
            alt={data.images[lightbox]?.caption}
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="page-lbx-nav page-lbx-next"
            onClick={(e) => { e.stopPropagation(); setLightbox((lightbox + 1) % data.images.length); }}
          >
            <ChevronR />
          </button>
        </div>
      )}
    </div>
  );
}
