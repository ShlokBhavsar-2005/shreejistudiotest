import React from 'react';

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
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
      </svg>
    ),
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