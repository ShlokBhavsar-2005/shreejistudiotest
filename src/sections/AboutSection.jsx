import Photo from '../components/Photo/Photo.jsx';
import Reveal from '../components/Reveal.jsx';
import { site } from '../config/site.js';
import { about } from '../content/about.js';
import './AboutSection.css';

export default function AboutSection() {
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <div className="about-inner container">
        <Reveal className="about-head">
          <p className="section-label">{about.label}</p>
          <h2 id="about-title" className="section-title">
            {about.name}
          </h2>
          <div className="section-line" />
        </Reveal>

        <Reveal className="about-portrait" delay={240}>
          <Photo photo={about.portrait} fill sizes="(max-width: 768px) 65vw, (max-width: 1024px) 60vw, 45vw" />
          <span className="about-frame" aria-hidden="true" />        </Reveal>

        <Reveal className="about-body" delay={240}>
          {about.bio.map((paragraph) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
        </Reveal>

        <Reveal as="dl" className="about-stats" delay={360}>
          {site.stats.map((stat) => (
            <div key={stat.label} className="about-stat">
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
