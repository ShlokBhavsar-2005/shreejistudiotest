// Page modules are code-split; importing them early (on hover/focus of a
// link) makes the next navigation instant. Vite dedupes repeated imports.
export const pages = {
  home: () => import('../pages/HomePage.jsx'),
  category: () => import('../pages/CategoryPage.jsx'),
  service: () => import('../pages/ServicePage.jsx'),
  notFound: () => import('../pages/NotFoundPage.jsx'),
  admin: () => import('../admin/AdminPage.jsx'),
};

// Pages visitors may open next (the dashboard is not one of them).
const PUBLIC_PAGES = ['home', 'category', 'service', 'notFound'];

export const lazyPage = (name) => async () => ({ Component: (await pages[name]()).default });

export function prefetchPage(name) {
  pages[name]?.().catch(() => {
    // A failed prefetch is retried by the real navigation.
  });
}

/**
 * Fetch every page chunk once the browser is idle after the first load. They are
 * small, and having them in hand means later clicks never wait on the network.
 */
export function prefetchAllPages() {
  const run = () => PUBLIC_PAGES.forEach(prefetchPage);
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2000);
}
