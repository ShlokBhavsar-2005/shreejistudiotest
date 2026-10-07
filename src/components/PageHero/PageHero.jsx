import { Link } from 'react-router';
import Photo from '../Photo/Photo.jsx';
import './PageHero.css';

/**
 * Full-bleed header for category and service pages.
 * @param {{ label: string, to: string }} parent breadcrumb link back to the homepage section
 */
export default function PageHero({ photo, parent, title, children }) {
  return (
    <header className="page-hero">
      <div className="page-hero-media">
        <Photo photo={photo} fill priority sizes="100vw" />
      </div>
      <div className="page-hero-content container">
        <nav aria-label="Breadcrumb">
          <ol className="breadcrumb" role="list">
            <li>
              <Link to="/">Home</Link>
            </li>
            <li>
              <Link to={parent.to}>{parent.label}</Link>
            </li>
            <li aria-current="page">{title}</li>
          </ol>
        </nav>
        <h1 className="page-hero-title">{title}</h1>
        {children}
      </div>
    </header>
  );
}
