import { useEffect } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { setIntroPhase } from '../lib/intro.js';
import { isChunkLoadError, reloadForNewBuild } from '../lib/reload.js';
import './RouteError.css';

export default function RouteError() {
  const error = useRouteError();
  const chunkError = isChunkLoadError(error);

  useEffect(() => {
    // Never leave the page hidden behind the intro state.
    setIntroPhase(null);
    if (chunkError) reloadForNewBuild();
  }, [chunkError]);

  if (import.meta.env.DEV) console.error(error);

  const status = isRouteErrorResponse(error) ? error.status : null;

  return (
    <section className="error-page container" aria-labelledby="error-title">
      <p className="section-label">{status ?? 'Something went wrong'}</p>
      <h1 id="error-title" className="section-title">
        {chunkError ? 'A new version is available' : 'This page didn’t load'}
      </h1>
      <div className="section-line" />
      <p className="section-intro">
        {chunkError
          ? 'The site was updated while you were browsing. Reloading will fetch the latest version.'
          : 'Sorry — something unexpected happened. Please try again, or head back to the homepage.'}
      </p>
      <div className="error-actions">
        <button type="button" className="btn btn--solid" onClick={() => window.location.reload()}>
          Reload page
        </button>
        <a className="btn" href="/">
          Go to homepage
        </a>
      </div>
    </section>
  );
}
