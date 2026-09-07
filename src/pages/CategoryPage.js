import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import PageChrome from '../components/PageChrome';
import NotFoundState from '../components/NotFoundState';
import { BackIcon, CloseIcon, ChevronLeftIcon, ChevronRightIcon } from '../components/icons';
import categoryData from '../data/categoryData';
import './Pages.css';

export default function CategoryPage() {
  const { category } = useParams();
  const [lightbox, setLightbox] = useState(null);
  const [bgLoaded, setBgLoaded] = useState(false);

  const data = categoryData[category];

  const goPrev = useCallback(() => {
    setLightbox((i) => (i === null ? i : (i - 1 + data.images.length) % data.images.length));
  }, [data]);

  const goNext = useCallback(() => {
    setLightbox((i) => (i === null ? i : (i + 1) % data.images.length));
  }, [data]);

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
      if (e.key === 'ArrowRight' && lightbox !== null) goNext();
      if (e.key === 'ArrowLeft' && lightbox !== null) goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox, goNext, goPrev]);

  // Swipe left/right to navigate the lightbox on touch devices
  const touchRef = useRef(null);
  const SWIPE_THRESHOLD = 50;

  const handleLightboxTouchStart = (e) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleLightboxTouchEnd = (e) => {
    if (!touchRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchRef.current.x;
    const dy = t.clientY - touchRef.current.y;
    touchRef.current = null;

    if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
      e.preventDefault();
      if (dx < 0) goNext(); else goPrev();
    }
  };

  if (!data) {
    return <NotFoundState label="CATEGORY NOT FOUND" scrollTo="portfolio" backLabel="Back to Portfolio" />;
  }

  return (
    <div className="page-root">
      <PageChrome grain />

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
          <Link className="page-back-btn" to="/" state={{ scrollTo: 'portfolio' }}>
            <BackIcon /> Back to Portfolio
          </Link>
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
        <div
          className="page-lightbox"
          onClick={() => setLightbox(null)}
          onTouchStart={handleLightboxTouchStart}
          onTouchEnd={handleLightboxTouchEnd}
        >
          <button className="page-lbx-close" onClick={() => setLightbox(null)}>
            <CloseIcon />
          </button>
          <button
            className="page-lbx-nav page-lbx-prev"
            onClick={(e) => { e.stopPropagation(); goPrev(); }}
          >
            <ChevronLeftIcon />
          </button>
          <img
            className="page-lightbox-img"
            src={data.images[lightbox]?.src}
            alt={data.images[lightbox]?.caption}
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="page-lbx-nav page-lbx-next"
            onClick={(e) => { e.stopPropagation(); goNext(); }}
          >
            <ChevronRightIcon />
          </button>
        </div>
      )}
    </div>
  );
}
