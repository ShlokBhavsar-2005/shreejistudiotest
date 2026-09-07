import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Cursor from '../components/Cursor';
import ScrollProgress from '../components/ScrollProgress';
import '../index.css';
import '../App.css';
import './Pages.css';

/* ── WhatsApp icon ── */
const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </svg>
);

const BackIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);

/* ── Service data ── */
const serviceData = {
  'wedding-photography': {
    label: 'Services / Wedding Photography',
    title: 'Wedding Photography',
    heroImg: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=1600&q=85',
    intro:
      'Your wedding day tells a story that deserves to be preserved with honesty, artistry, and care. We capture not just the posed portraits, but the unscripted moments — the laugh that breaks a tear, the glance between two people who know they have made the right choice.',
    includes: [
      'Full-day coverage (ceremony + reception)',
      'Pre-wedding couple consultation',
      'Candid & lifestyle photography',
      'Bridal portrait session',
      'Family formals & group portraits',
      'Getting-ready coverage',
      'Reception & first dance highlights',
      'Online private gallery delivery',
      'Print-ready high-resolution files',
      'USB drive & packaging',
    ],
    details: [
      { label: 'Shoot Duration', value: '8 – 12 hours (full day)' },
      { label: 'Deliverables', value: '400 – 600 edited photographs' },
      { label: 'Turnaround Time', value: '3 – 4 weeks after the event' },
      { label: 'Ideal For', value: 'Couples seeking authentic, timeless imagery' },
      { label: 'Format', value: 'High-res JPEGs + web-optimised set' },
      { label: 'Coverage', value: 'Venue, ceremony, reception, portraits' },
    ],
  },
  'product-shoots': {
    label: 'Services / Product Shoots',
    title: 'Product Shoots',
    heroImg: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1600&q=85',
    intro:
      'Great products deserve images that sell. Whether it is the watch on a wrist, the perfume on a vanity, or the sneaker mid-flight — our product photography is engineered to convert. Every frame balances precision with aesthetics.',
    includes: [
      'Studio or lifestyle setting',
      'White-background e-commerce shots',
      'Lifestyle / contextual shots',
      'Multi-angle product rotation',
      'Detail & macro close-ups',
      'Colour-accurate light calibration',
      'Retouching & background removal',
      'Amazon / Flipkart / Shopify-ready formats',
      'Social media crop variants',
      'Raw files on request',
    ],
    details: [
      { label: 'Shoot Duration', value: '4 – 8 hours per shoot day' },
      { label: 'Deliverables', value: '15 – 25 images per product (variant-dependent)' },
      { label: 'Turnaround Time', value: '5 – 7 business days' },
      { label: 'Ideal For', value: 'Brands, startups, e-commerce sellers, designers' },
      { label: 'Format', value: 'JPEG / PNG / TIFF on white or custom BG' },
      { label: 'Setup', value: 'Studio (Surat) or on-location' },
    ],
  },
  'interior-photography': {
    label: 'Services / Interior Photography',
    title: 'Interior Photography',
    heroImg: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1600&q=85',
    intro:
      'Architecture speaks. Our job is to listen — and translate that language into images that make a viewer feel the light, the space, the intention behind every design decision. We work with architects, interior designers, hospitality brands, and real estate developers.',
    includes: [
      'True HDR multi-exposure blending',
      'Natural light & strobe mixed lighting',
      'Wide-angle architectural framing',
      'Detail and texture shots',
      'Twilight exterior photography',
      'Virtual staging consultation',
      'Flash removal & sky replacement',
      'Perspective and vertical correction',
      'Full colour grading & retouching',
      'MLS / print / social media formats',
    ],
    details: [
      { label: 'Shoot Duration', value: 'Half day (4h) or Full day (8h)' },
      { label: 'Deliverables', value: '20 – 60 fully edited images per space' },
      { label: 'Turnaround Time', value: '4 – 6 business days' },
      { label: 'Ideal For', value: 'Architects, interior designers, hotels, real estate' },
      { label: 'Format', value: 'High-res JPEG + web variants' },
      { label: 'Equipment', value: 'Tilt-shift lens, drone on request' },
    ],
  },
  'corporate-shoots': {
    label: 'Services / Corporate Shoots',
    title: 'Corporate Shoots',
    heroImg: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=1600&q=85',
    intro:
      'Your team is your brand. We create professional, consistent corporate imagery — from C-suite portraits that project authority to team photographs that communicate culture. First impressions in a competitive market begin with a photograph.',
    includes: [
      'Executive & director portraits',
      'LinkedIn-optimised headshots',
      'Team and department group shots',
      'Corporate event coverage',
      'Office environment & culture shots',
      'Brand consistency across all frames',
      'On-site portable studio setup',
      'Wardrobe & styling guidance',
      'Retouching & colour consistency',
      'Usage licence for web, print & press',
    ],
    details: [
      { label: 'Shoot Duration', value: '2 – 6 hours (size of team-dependent)' },
      { label: 'Deliverables', value: '5 – 10 edited images per person' },
      { label: 'Turnaround Time', value: '3 – 5 business days' },
      { label: 'Ideal For', value: 'Corporates, startups, law firms, consultancies' },
      { label: 'Format', value: 'High-res & web-optimised JPEG' },
      { label: 'Setup', value: 'Your office, studio, or outdoor location' },
    ],
  },
};

export default function ServicePage() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const data = serviceData[slug];



  if (!data) {
    return (
      <div className="page-root" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: 24 }}>
        <Cursor /><ScrollProgress /><Navbar />
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '0.8rem', letterSpacing: '0.2em', color: 'rgba(255,255,255,0.4)', marginTop: 120 }}>
          SERVICE NOT FOUND
        </p>
        <button className="page-back-btn" onClick={() => navigate('/', { state: { scrollTo: 'services' } })}>
          <BackIcon /> Back to Services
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
          className="page-hero-bg loaded"
          style={{ backgroundImage: `url(${data.heroImg})` }}
        />
        <div className="page-hero-overlay" />
        <div className="page-hero-content">
          <span className="page-hero-label">{data.label}</span>
          <h1 className="page-hero-title">{data.title}</h1>
          <button className="page-back-btn" onClick={() => navigate('/', { state: { scrollTo: 'services' } })}>
            <BackIcon /> Back to Services
          </button>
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
