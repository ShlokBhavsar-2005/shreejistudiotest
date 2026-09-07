import React, { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';

const links = [
  { label: 'Portfolio', href: '#portfolio' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Contact', href: '#contact', cta: true },
];

/**
 * Smoothly scrolls to a section by its hash (e.g. "#portfolio").
 * Falls back to instant scroll if the element isn't found.
 */
function smoothScrollToHash(hash) {
  const id = hash.replace('#', '');
  const element = document.getElementById(id);
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu when pathname changes
  useEffect(() => {
    setIsOpen(false);
    document.body.style.overflow = '';
  }, [location.pathname]);

  // Clean up body style when component unmounts
  useEffect(() => {
    return () => { document.body.style.overflow = ''; };
  }, []);

  const close = () => {
    document.body.style.overflow = '';
    setIsOpen(false);
  };
  const toggleMenu = () => {
    setIsOpen(prev => {
      const next = !prev;
      document.body.style.overflow = next ? 'hidden' : '';
      return next;
    });
  };

  /**
   * Handle navigation link clicks.
   * - If on home page: smooth scroll to the section via JS
   * - If on a sub-page: navigate to home with scrollTo state
   */
  const handleNavClick = useCallback((e, hash) => {
    e.preventDefault();
    close();

    const sectionId = hash.replace('#', '');

    if (isHome) {
      // Already on home — just smooth scroll
      smoothScrollToHash(hash);
    } else {
      // Navigate back to home and tell HomePage which section to scroll to
      navigate('/', { state: { scrollTo: sectionId } });
    }
  }, [isHome, navigate]);

  /**
   * Handle logo click — go to top of home page
   */
  const handleLogoClick = useCallback((e) => {
    e.preventDefault();
    close();

    if (isHome) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
    }
  }, [isHome, navigate]);

  const mobileMenu = (
    <div
      className={`mobile-menu-overlay${isOpen ? ' mobile-menu-open' : ''}`}
      aria-hidden={!isOpen}
    >
      <ul className="mobile-menu-links">
        {links.map((l) => (
          <li key={l.label}>
            <a
              href={l.href}
              className={l.cta ? 'mobile-menu-cta' : ''}
              onClick={(e) => handleNavClick(e, l.href)}
              tabIndex={isOpen ? 0 : -1}
            >
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <>
      <nav className={`navbar${scrolled ? ' scrolled' : ''}`}>
        <a href="/" className="navbar-logo" onClick={handleLogoClick}>
          <span className="navbar-logo-text">Shreeji Studio</span>
          <span>Photography by Chirag Bhavsar</span>
        </a>
        <ul className="navbar-links">
          {links.map((l) => (
            <li key={l.label}>
              <a
                href={l.href}
                className={l.cta ? 'navbar-cta' : ''}
                onClick={(e) => handleNavClick(e, l.href)}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <button
          className={`hamburger${isOpen ? ' hamburger-open' : ''}`}
          aria-label={isOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isOpen}
          onClick={toggleMenu}
        >
          <span /><span /><span />
        </button>
      </nav>
      {createPortal(mobileMenu, document.body)}
    </>
  );
}

