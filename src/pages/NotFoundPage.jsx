import { Link } from 'react-router';
import './Pages.css';

export default function NotFoundPage() {
  return (
    <section className="not-found container" aria-labelledby="not-found-title">
      <p className="section-label">Error 404</p>
      <h1 id="not-found-title" className="section-title">
        Page not found
      </h1>
      <div className="section-line" />
      <p className="section-intro">The page you’re looking for doesn’t exist or may have moved.</p>
      <div className="not-found-actions">
        <Link className="btn btn--solid" to="/">
          Back to home
        </Link>
        <Link className="btn" to="/#portfolio">
          View the portfolio
        </Link>
      </div>
    </section>
  );
}
