import React from 'react';
import { WhatsAppIcon } from './icons';

const socials = [
  {
    name: 'Instagram',
    handle: '@chiragbhavsarphotography',
    href: 'https://instagram.com/chiragbhavsarphotography',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/>
        <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" strokeWidth="0"/>
      </svg>
    ),
  },
  {
    name: 'WhatsApp',
    handle: '+91 99798 86815',
    href: 'https://wa.me/919979886815',
    icon: <WhatsAppIcon />,
  },
  {
    name: 'Phone',
    handle: '+91 99798 86815',
    href: 'tel:+919979886815',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.52 9.81 19.79 19.79 0 01.47 1.18 2 2 0 012.46 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 7.91a16 16 0 006.09 6.09l1.27-.8a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/>
      </svg>
    ),
  },
  {
    name: 'Email',
    handle: 'cbhavsar36@gmail.com',
    href: 'mailto:cbhavsar36@gmail.com',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
        <polyline points="22,6 12,13 2,6"/>
      </svg>
    ),
  },
];

export function FooterSocials() {
  return (
    <div className="footer-socials-section">
      <p className="section-label reveal" style={{ textAlign: 'center', marginBottom: 16 }}>Get In Touch</p>
      <h2 className="section-title reveal reveal-delay-1" style={{ textAlign: 'center', fontSize: 'clamp(1.8rem, 4vw, 3rem)' }}>Stay Connected</h2>
      <div className="footer-divider reveal reveal-delay-2" />
      <div className="footer-social-cards">
        {socials.map((s, index) => {
          const isExternal = s.href.startsWith('http');
          const delayClass = `reveal-delay-${index + 1}`;
          return (
             <a key={s.name}
              href={s.href}
              className={`footer-social-card reveal ${delayClass}`}
              aria-label={s.name}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
            >
              <div className="footer-social-icon">{s.icon}</div>
              <span className="footer-social-name">{s.name}</span>
              <span className="footer-social-handle">{s.handle}</span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

export function FooterCopyright() {
  return (
    <footer className="footer">
      <div className="footer-bottom" style={{ padding: '24px 60px', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
        <span className="footer-copy">© {new Date().getFullYear()} Shreeji Studio. All rights reserved. Chirag Bhavsar Photography.</span>
        <span className="footer-tagline">Capturing Moments. Creating Timeless Stories.</span>
      </div>
    </footer>
  );
}