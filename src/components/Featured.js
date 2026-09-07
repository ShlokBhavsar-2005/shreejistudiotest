import React from 'react';
import CircularGallery from './CircularGallery';

export default function Featured({ isReturning = false }) {
  return (
    <section className="featured">
      <div className="featured-gallery-wrap">
       
        <div className="gallery-canvas-wrap">
          <CircularGallery
            bend={-1}
            textColor="#ffffff"
            borderRadius={0.05}
            scrollSpeed={2}
            scrollEase={0.05}
            isReturning={isReturning}
          />
        </div>

        

        <div className="scroll-more-hint">
          <span className="scroll-more-label">scroll down to explore our work</span>
          <span className="scroll-more-arrow">↓</span>
        </div>
      </div>
    </section>
  );
}