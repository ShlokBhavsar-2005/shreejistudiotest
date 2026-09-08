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

  // Swipe left/right to navigate the lightbox on touch devices. The track is
  // dragged imperatively (like the homepage circular gallery) so the current
  // photo visibly slides out while the next one slides in with the finger,
  // instead of just swapping instantly.
  const trackRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, startY: 0 });
  const pendingCommitRef = useRef(null);
  const SWIPE_THRESHOLD = 50;
  const SWIPE_TRANSITION = 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)';

  const clearPendingCommit = () => {
    if (pendingCommitRef.current) {
      pendingCommitRef.current();
      pendingCommitRef.current = null;
    }
  };

  const handleTrackTouchStart = (e) => {
    clearPendingCommit();
    const t = e.touches[0];
    dragRef.current = { active: true, startX: t.clientX, startY: t.clientY };
    const track = trackRef.current;
    if (track) {
      track.style.transition = 'none';
      track.style.transform = 'translateX(0)';
    }
  };

  const handleTrackTouchMove = (e) => {
    if (!dragRef.current.active) return;
    const t = e.touches[0];
    const dx = t.clientX - dragRef.current.startX;
    const dy = t.clientY - dragRef.current.startY;
    if (Math.abs(dy) > Math.abs(dx)) return; // mostly-vertical: don't drag the track
    if (trackRef.current) trackRef.current.style.transform = `translateX(${dx}px)`;
  };

  const handleTrackTouchEnd = (e) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    const track = trackRef.current;
    if (!track) return;

    const t = e.changedTouches[0];
    const dx = t.clientX - dragRef.current.startX;
    const dy = t.clientY - dragRef.current.startY;
    const isSwipe = Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy);

    track.style.transition = SWIPE_TRANSITION;

    if (isSwipe) {
      const dir = dx < 0 ? 1 : -1; // 1 = next, -1 = prev
      track.style.transform = `translateX(${dir === 1 ? '-100%' : '100%'})`;

      // Commit once the slide animation finishes. transitionend is the normal
      // path; the timeout is a safety net in case it doesn't fire (interrupted
      // transition, backgrounded tab, etc.) so the lightbox never gets stuck.
      let committed = false;
      const commit = () => {
        if (committed) return;
        committed = true;
        track.removeEventListener('transitionend', onTransitionEnd);
        clearTimeout(fallbackTimer);
        pendingCommitRef.current = null;
        track.style.transition = 'none';
        track.style.transform = 'translateX(0)';
        if (dir === 1) goNext(); else goPrev();
      };
      const onTransitionEnd = (ev) => {
        if (ev.target === track) commit();
      };
      track.addEventListener('transitionend', onTransitionEnd);
      const fallbackTimer = setTimeout(commit, 400);
      pendingCommitRef.current = () => {
        track.removeEventListener('transitionend', onTransitionEnd);
        clearTimeout(fallbackTimer);
      };
    } else {
      track.style.transform = 'translateX(0)';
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
        <div className="page-lightbox" onClick={() => setLightbox(null)}>
          <button className="page-lbx-close" onClick={() => setLightbox(null)}>
            <CloseIcon />
          </button>
          <button
            className="page-lbx-nav page-lbx-prev"
            onClick={(e) => { e.stopPropagation(); goPrev(); }}
          >
            <ChevronLeftIcon />
          </button>

          <div
            className="page-lightbox-track"
            ref={trackRef}
            onTouchStart={handleTrackTouchStart}
            onTouchMove={handleTrackTouchMove}
            onTouchEnd={handleTrackTouchEnd}
          >
            {[
              { idx: (lightbox - 1 + data.images.length) % data.images.length, pos: 'prev' },
              { idx: lightbox, pos: 'current' },
              { idx: (lightbox + 1) % data.images.length, pos: 'next' },
            ].map(({ idx, pos }) => (
              <div key={pos} className={`page-lightbox-slide page-lightbox-slide-${pos}`}>
                <img
                  className="page-lightbox-img"
                  src={data.images[idx]?.src}
                  alt={data.images[idx]?.caption}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            ))}
          </div>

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
