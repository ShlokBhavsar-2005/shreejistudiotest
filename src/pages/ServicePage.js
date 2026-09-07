import React from 'react';
import { useParams, Link } from 'react-router-dom';
import PageChrome from '../components/PageChrome';
import NotFoundState from '../components/NotFoundState';
import { WhatsAppIcon, BackIcon } from '../components/icons';
import serviceData from '../data/serviceData';
import './Pages.css';

export default function ServicePage() {
  const { slug } = useParams();

  const data = serviceData[slug];

  if (!data) {
    return <NotFoundState label="SERVICE NOT FOUND" scrollTo="services" backLabel="Back to Services" />;
  }

  return (
    <div className="page-root">
      <PageChrome grain />

      {/* Hero */}
      <section className="page-hero">
        <div
          className="page-hero-bg loaded"
          style={{ backgroundImage: `url(${data.heroImg})` }}
        />
        <div className="page-hero-overlay" />
        <div className="page-hero-content">
          <span className="page-hero-label">{data.label}</span>
          <h1 className="page-hero-title">{data.title}</h1>
          <Link className="page-back-btn" to="/" state={{ scrollTo: 'services' }}>
            <BackIcon /> Back to Services
          </Link>
        </div>
      </section>

      {/* Body */}
      <div className="svc-page-body">

        {/* Intro paragraph */}
        <p className="svc-intro">{data.intro}</p>

        {/* Detail grid */}
        <p className="svc-includes-title">At a Glance</p>
        <div className="page-section-line" />
        <div className="svc-detail-grid">
          {data.details.map((d, i) => (
            <div className="svc-detail-cell" key={i}>
              <div className="svc-detail-label">{d.label}</div>
              <div className="svc-detail-value">{d.value}</div>
            </div>
          ))}
        </div>

        {/* What's included */}
        <p className="svc-includes-title">What's Included</p>
        <div className="page-section-line" />
        <ul className="svc-includes-list">
          {data.includes.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>

        {/* CTA */}
        <div className="svc-cta-section">
          <span className="svc-cta-label">Ready to begin?</span>
          <h2 className="svc-cta-heading">Let's create something extraordinary.</h2>
          <a
            href="https://wa.me/919979886815"
            className="svc-whatsapp-btn"
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon />
            Book via WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
