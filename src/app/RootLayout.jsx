import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { applyHeadMeta } from '../lib/head.js';
import { photoManifest } from '../lib/photos.js';
import { buildRouteMeta } from '../lib/seo.js';
import { CursorGlow, NavigationProgress, ScrollProgress } from '../layout/Ambient.jsx';
import SiteFooter from '../layout/SiteFooter.jsx';
import SiteHeader from '../layout/SiteHeader.jsx';
import { prefetchAllPages } from './routes.js';

/**
 * Scroll positions are saved per history entry. Entries created by a full page
 * load all share the key "default", so key those by path + hash instead — a
 * different #section then scrolls to its target rather than a stale position.
 */
const scrollRestorationKey = (location) =>
  location.key === 'default' ? `${location.pathname}${location.hash}` : location.key;

/** Persistent shell: header, footer and ambient effects stay mounted across navigations. */
export default function RootLayout() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (document.readyState === 'complete') prefetchAllPages();
    else window.addEventListener('load', prefetchAllPages, { once: true });
    return () => window.removeEventListener('load', prefetchAllPages);
  }, []);

  useEffect(() => {
    applyHeadMeta(buildRouteMeta(pathname, photoManifest));
  }, [pathname]);

  // After client-side navigation, move focus to the new page so screen readers announce it.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  const skipToContent = (event) => {
    event.preventDefault();
    mainRef.current?.focus();
  };

  return (
    <>
      <a className="skip-link" href="#main" onClick={skipToContent}>
        Skip to content
      </a>
      <div className="grain" aria-hidden="true" />
      <CursorGlow />
      <ScrollProgress />
      <NavigationProgress />
      <SiteHeader />
      <main id="main" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
      <ScrollRestoration getKey={scrollRestorationKey} />
    </>
  );
}
