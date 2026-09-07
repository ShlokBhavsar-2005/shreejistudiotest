import React from 'react';

export default function About() {
  return (
    <section id="about" className="about">
      <div className="about-bg-portrait" />

      <div className="about-content">
        <p className="section-label reveal">The Artist</p>
        <h2 className="section-title reveal reveal-delay-1">Chirag Bhavsar</h2>
        <div className="section-line reveal reveal-delay-2" />

        {/* Mobile-only: photo + stats side by side */}
        <div className="about-mobile-row">
          <div className="about-mobile-photo">
            <div className="about-glow" />
            <div className="about-frame" />
            <span className="about-visual-text">Your portrait here</span>
          </div>
          <div className="about-stat reveal reveal-delay-3">
            <div className="about-stat-item">
              <div className="about-stat-num">25+</div>
              <div className="about-stat-label">Years Experience</div>
            </div>
            <div className="about-stat-item">
              <div className="about-stat-num">2K+</div>
              <div className="about-stat-label">Projects Done</div>
            </div>
            <div className="about-stat-item">
              <div className="about-stat-num">98%</div>
              <div className="about-stat-label">Client Satisfaction</div>
            </div>
          </div>
        </div>

<p className="about-body reveal reveal-delay-2">
          For over two decades, Chirag Bhavsar has been the silent witness to life's most profound moments. 
          Not just a photographer — a storyteller who understands that the real magic lies not in the 
          equipment, but in the trust between artist and subject. Every photograph is a collaboration, 
          every frame a conversation, every image a memory made permanent.
        </p>
        {/* Desktop-only stats */}
        <div className="about-stat about-stat-desktop reveal reveal-delay-3">
          <div className="about-stat-item">
            <div className="about-stat-num">25+</div>
            <div className="about-stat-label">Years Experience</div>
          </div>
          <div className="about-stat-item">
            <div className="about-stat-num">2K+</div>
            <div className="about-stat-label">Projects Done</div>
          </div>
          <div className="about-stat-item">
            <div className="about-stat-num">98%</div>
            <div className="about-stat-label">Client Satisfaction</div>
          </div>
        </div>

        
      </div>

      {/* Desktop-only right column visual */}
      <div className="about-visual reveal reveal-delay-2">
        <div className="about-glow" />
        <div className="about-frame" />
        <span className="about-visual-text">Your portrait here</span>
      </div>
    </section>
  );
}