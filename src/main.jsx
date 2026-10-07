import '@fontsource-variable/cormorant-garamond/wght.css';
import '@fontsource-variable/cormorant-garamond/wght-italic.css';
import '@fontsource-variable/montserrat/wght.css';
import './styles/tokens.css';
import './styles/base.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { router } from './app/router.jsx';
import { getIntroPhase, setIntroPhase } from './lib/intro.js';
import { reloadForNewBuild } from './lib/reload.js';

// After a deploy, an open tab may request chunks that no longer exist; reload to get the new build.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewBuild()) event.preventDefault();
});

// Forget the saved scroll position for this page — so it opens at the top (or its
// #hash target), matching native browser behaviour — on a fresh visit, and on any
// load where the homepage intro plays (it always starts the page from the top).
// Keys match scrollRestorationKey in RootLayout.
try {
  const introWillPlay = getIntroPhase() === 'pending';
  if (introWillPlay || performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    const storageKey = 'react-router-scroll-positions';
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '{}');
    delete saved[history.state?.key ?? `${location.pathname}${location.hash}`];
    delete saved[`${location.pathname}${location.hash}`];
    sessionStorage.setItem(storageKey, JSON.stringify(saved));
  }
  if (introWillPlay) {
    history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }
} catch {
  // Storage unavailable: nothing was saved.
}

// Safety net: if the homepage intro never starts (e.g. a very slow connection), reveal the page.
setTimeout(() => {
  if (getIntroPhase() === 'pending') setIntroPhase(null);
}, 4000);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
