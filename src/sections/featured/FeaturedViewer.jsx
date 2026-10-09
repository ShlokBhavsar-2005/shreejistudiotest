import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../../components/Icons.jsx';
import Photo from '../../components/Photo/Photo.jsx';
import { useFocusTrap, useScrollLock } from '../../hooks/index.js';

const CLOSE_MS = 280;

/**
 * A featured photo, enlarged over a blurred page. Tapping the backdrop (or
 * Escape, or the close button) puts it away; the gallery behind is held
 * still meanwhile by FeaturedSection.
 */
export default function FeaturedViewer({ photo, onClose }) {
  const [closing, setClosing] = useState(false);
  const rootRef = useRef(null);
  const closeRef = useRef(null);

  useScrollLock(true);
  useFocusTrap(rootRef, true, { initialFocusRef: closeRef });

  const close = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(onClose, CLOSE_MS);
  };
  const onEscape = useEffectEvent(close);

  useEffect(() => {
    const onKeyDown = (event) => event.key === 'Escape' && onEscape();
    document.addEventListener('keydown', onKeyDown);
    // The page behind is out of reach for assistive tech while the photo is open.
    const app = document.getElementById('root');
    if (app) app.inert = true;
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (app) app.inert = false;
    };
  }, []);

  return createPortal(
    <div
      ref={rootRef}
      className={closing ? 'featured-viewer is-closing' : 'featured-viewer'}
      role="dialog"
      aria-modal="true"
      aria-label={photo.caption || photo.alt || 'Photo'}
      onClick={close}
    >
      <button ref={closeRef} type="button" className="featured-viewer-close" aria-label="Close photo" onClick={close}>
        <CloseIcon />
      </button>
      <figure className="featured-viewer-photo" onClick={(e) => e.stopPropagation()}>
        <Photo photo={photo} fit="contain" fill priority sizes="(max-width: 768px) 100vw, 80vw" />
      </figure>
    </div>,
    document.body,
  );
}
