import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Link, useLocation } from 'react-router';
import { site } from '../config/site.js';
import { useFocusTrap, useScrollLock } from '../hooks/index.js';
import { prefersReducedMotion, scrollToSection } from '../lib/dom.js';
import { useActiveSection, useScrolledPast } from './useScrollState.js';
import './SiteHeader.css';

const SECTIONS = [
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'contact', label: 'Contact', cta: true },
];
const SECTION_IDS = SECTIONS.map((s) => s.id);
const DESKTOP_QUERY = '(min-width: 769px)';

const cx = (...classes) => classes.filter(Boolean).join(' ');

export default function SiteHeader() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const scrolled = useScrolledPast(60);
  const activeSection = useActiveSection(isHome ? SECTION_IDS : []);

  // The menu is "open for a pathname", so any navigation (links, back button) closes it.
  const [menuOpenOn, setMenuOpenOn] = useState(null);
  const menuOpen = menuOpenOn === pathname;
  const toggleRef = useRef(null);
  const menuRef = useRef(null);

  useScrollLock(menuOpen);
  useFocusTrap(menuRef, menuOpen, { include: [toggleRef] });

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (e) => e.key === 'Escape' && setMenuOpenOn(null);
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const onResize = () => desktop.matches && setMenuOpenOn(null);
    document.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onResize);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onResize);
    };
  }, [menuOpen]);

  // Close the menu synchronously so the scroll lock is released before scrolling.
  const closeMenu = () => flushSync(() => setMenuOpenOn(null));

  const onSectionClick = (event, id) => {
    closeMenu();
    // On the homepage, glide to the section; elsewhere the link navigates to /#id.
    if (isHome && scrollToSection(id)) event.preventDefault();
  };

  const onLogoClick = (event) => {
    closeMenu();
    if (isHome) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  };

  const renderLinks = (variant) =>
    SECTIONS.map((section, i) => (
      <li key={section.id} style={variant === 'mobile' ? { '--i': i } : undefined}>
        <Link
          to={{ pathname: '/', hash: `#${section.id}` }}
          className={cx(section.cta && `${variant}-nav-cta`, activeSection === section.id && 'is-active')}
          aria-current={activeSection === section.id ? 'true' : undefined}
          onClick={(e) => onSectionClick(e, section.id)}
        >
          {section.label}
        </Link>
      </li>
    ));

  return (
    <header className={cx('site-header', scrolled && 'is-scrolled', menuOpen && 'is-menu-open')}>
      <Link to="/" className="site-logo" onClick={onLogoClick}>
        <span className="site-logo-text" data-intro-target="">
          {site.name}
        </span>
        <span className="site-logo-sub" data-hero-subtitle="">Photography by {site.photographer}</span>
      </Link>

      <nav className="desktop-nav" aria-label="Main">
        <ul role="list">{renderLinks('desktop')}</ul>
      </nav>

      <button
        ref={toggleRef}
        type="button"
        className="menu-toggle"
        aria-expanded={menuOpen}
        aria-controls="mobile-menu"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        onClick={() => setMenuOpenOn(menuOpen ? null : pathname)}
      >
        <span />
        <span />
        <span />
      </button>

      {/* Portalled: the header's backdrop-filter would otherwise trap a fixed overlay inside it. */}
      {createPortal(
        <nav
          id="mobile-menu"
          ref={menuRef}
          className={cx('mobile-menu', menuOpen && 'is-open')}
          aria-label="Main"
          inert={!menuOpen}
        >
          <ul role="list">{renderLinks('mobile')}</ul>
        </nav>,
        document.body,
      )}
    </header>
  );
}
