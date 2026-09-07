import React from 'react';
import { Link } from 'react-router-dom';
import PageChrome from './PageChrome';
import { BackIcon } from './icons';

/**
 * Fallback shown when a category/service slug doesn't match any known data.
 */
export default function NotFoundState({ label, scrollTo, backLabel }) {
  return (
    <div className="page-root" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: 24 }}>
      <PageChrome />
      <p style={{ fontFamily: 'var(--font-body)', fontSize: '0.8rem', letterSpacing: '0.2em', color: 'rgba(255,255,255,0.4)', marginTop: 120 }}>
        {label}
      </p>
      <Link className="page-back-btn" to="/" state={{ scrollTo }}>
        <BackIcon /> {backLabel}
      </Link>
    </div>
  );
}
