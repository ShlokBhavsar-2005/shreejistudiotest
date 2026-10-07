import { createBrowserRouter } from 'react-router';
import RootLayout from './RootLayout.jsx';
import RouteError from './RouteError.jsx';
import { lazyPage } from './routes.js';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: RootLayout,
    ErrorBoundary: RouteError,
    // Rendered while the first page chunk loads; the body is already black.
    HydrateFallback: () => null,
    children: [
      {
        // Page-level errors render inside the layout, keeping navigation usable.
        ErrorBoundary: RouteError,
        children: [
          { index: true, lazy: lazyPage('home') },
          { path: 'portfolio/:slug', lazy: lazyPage('category') },
          { path: 'services/:slug', lazy: lazyPage('service') },
          { path: '*', lazy: lazyPage('notFound') },
        ],
      },
    ],
  },
]);
