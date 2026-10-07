// Page modules are code-split; importing them early (on hover/focus of a
// link) makes the next navigation instant. Vite dedupes repeated imports.
export const pages = {
  home: () => import('../pages/HomePage.jsx'),
  category: () => import('../pages/CategoryPage.jsx'),
  service: () => import('../pages/ServicePage.jsx'),
  notFound: () => import('../pages/NotFoundPage.jsx'),
};

export const lazyPage = (name) => async () => ({ Component: (await pages[name]()).default });

export function prefetchPage(name) {
  pages[name]?.().catch(() => {
    // A failed prefetch is retried by the real navigation.
  });
}
