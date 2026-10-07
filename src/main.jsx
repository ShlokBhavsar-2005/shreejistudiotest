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

// On a fresh visit (not a reload or back/forward), forget any scroll position saved
// for this URL earlier in the tab, so the page opens at the top or its #hash target —
// matching native browser behaviour. (See scrollRestorationKey in RootLayout.)
try {
  if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    const storageKey = 'react-router-scroll-positions';
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '{}');
    delete saved[`${location.pathname}${location.hash}`];
    sessionStorage.setItem(storageKey, JSON.stringify(saved));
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
