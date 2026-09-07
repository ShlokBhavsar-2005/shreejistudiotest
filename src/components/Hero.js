import React from 'react';

export default function Hero() {
  return (
    <section id="hero" className="hero">
      <div className="hero-bg" />
      <div className="hero-content">
        <p className="hero-eyebrow">Est. 1999 · Ahmedabad, India</p>
        <h1 className="hero-title">Shreeji<br />Studio</h1>
        <p className="hero-subtitle">Capturing Moments. Creating Timeless Stories.</p>
        <div className="hero-divider" />
        <a href="#portfolio" className="hero-cta">View Portfolio</a>
      </div>
      <div className="hero-scroll">
        <span>Scroll</span>
        <div className="scroll-line" />
      </div>
    </section>
  );
}
