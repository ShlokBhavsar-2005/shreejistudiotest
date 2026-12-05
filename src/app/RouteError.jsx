import { useEffect, useState } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { setIntroPhase } from '../lib/intro.js';
import { isChunkLoadError, reloadForNewBuild } from '../lib/reload.js';
import './RouteError.css';

export default function RouteError() {
  const error = useRouteError();
  const chunkError = isChunkLoadError(error);
  // A site update is picked up by reloading quietly; only if that keeps failing
  // (e.g. the connection dropped) does the visitor see a message.
  // (Started while rendering so no error text is ever painted; repeat calls are no-ops.)
  const [reloadFailed] = useState(() => chunkError && !reloadForNewBuild());

  useEffect(() => {
    // Never leave the page hidden behind the intro state.
    setIntroPhase(null);
  }, []);

  if (import.meta.env.DEV) console.error(error);

  if (chunkError && !reloadFailed) {
    return <section className="error-page error-page--loading container" aria-busy="true" aria-label="Loading" />;
  }

  const status = isRouteErrorResponse(error) ? error.status : null;

  return (
    <section className="error-page container" aria-labelledby="error-title">
      <p className="section-label">{status ?? (chunkError ? 'Connection' : 'Something went wrong')}</p>
      <h1 id="error-title" className="section-title">
        {chunkError ? 'This page didn’t finish loading' : 'This page didn’t load'}
      </h1>
      <div className="section-line" />
      <p className="section-intro">
        {chunkError
          ? 'Please check your internet connection and try again.'
          : 'Sorry — something unexpected happened. Please try again, or head back to the homepage.'}
      </p>
      <div className="error-actions">
        <button type="button" className="btn btn--solid" onClick={() => window.location.reload()}>
          Try again
        </button>
        <a className="btn" href="/">
          Go to homepage
        </a>
      </div>
    </section>
  );
}
