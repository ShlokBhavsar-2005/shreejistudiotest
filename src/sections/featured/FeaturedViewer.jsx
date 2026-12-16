import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../../components/Icons.jsx';
import Photo from '../../components/Photo/Photo.jsx';
import { resolvePhoto } from '../../lib/photos.js';
import { useFocusTrap, useScrollLock } from '../../hooks/index.js';
import { prefersReducedMotion } from '../../lib/dom.js';
import { CARD_ASPECT, frameStyle } from '../../lib/frame.js';

// Gentle start and settle (no sudden leap towards the viewer).
const OPEN = { duration: 950, easing: 'cubic-bezier(0.45, 0, 0.2, 1)' };
const CLOSE = { duration: 650, easing: 'cubic-bezier(0.5, 0, 0.25, 1)' };

/**
 * Transform that places the centred card exactly over `from` (centre, size, tilt).
 * Measured from the card's resting layout box, so any animation running on it doesn't skew the result.
 */
function transformFrom(card, from) {
  const width = card.offsetWidth;
  const height = card.offsetHeight;
  const dx = from.x - (card.offsetLeft + width / 2);
  const dy = from.y - (card.offsetTop + height / 2);
  return `translate(${dx}px, ${dy}px) rotate(${from.rotation}deg) scale(${from.width / width}, ${from.height / height})`;
}

/**
 * The tapped gallery card, lifted out of the strip: it rises from its exact
 * place (size, position and tilt) to the centre over a blurred page, while
 * the strip behind slides its now-empty slot to the centre. On close the card
 * drops back into that slot and the strip eases back into motion. Same shape and crop as the gallery card, bigger.
 * Only transform and opacity animate, so it stays smooth.
 *
 * @param card  from the gallery engine: getRect() and setHidden(); absent for the no-WebGL row
 */
export default function FeaturedViewer({ photo, src, card, onClose }) {
  const rootRef = useRef(null);
  const cardRef = useRef(null);
  const backdropRef = useRef(null);
  const closeRef = useRef(null);
  const [closing, setClosing] = useState(false);

  // How much wider than the card the photo is laid out once cropped (and zoomed), to fetch a sharp enough file.
  const resolved = resolvePhoto(photo);
  const cropped = Math.max(1, resolved ? resolved.width / resolved.height / CARD_ASPECT : 1) * (photo.zoom ?? 1);

  useScrollLock(true);
  useFocusTrap(rootRef, true, { initialFocusRef: closeRef });

  useLayoutEffect(() => {
    const el = cardRef.current;
    const reduce = prefersReducedMotion();
    backdropRef.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 650, easing: 'ease-in-out' });
    if (card && !reduce) {
      el.animate([{ transform: transformFrom(el, card.getRect()), borderRadius: '5%' }, { transform: 'none' }], OPEN);
      card.setHidden(true);
      // Behind the blur, the strip slides its empty slot to the centre, ready for the card to return to.
      card.glideToCentre();
    } else {
      el.animate([{ opacity: 0, transform: 'scale(0.94)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
    }
    // Only on mount: the card handle is fixed for this opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    if (closing) return;
    setClosing(true);
    const el = cardRef.current;
    const reduce = prefersReducedMotion();
    // Closed mid-opening: continue from where the card is now instead of jumping.
    const current = getComputedStyle(el).transform;
    el.getAnimations().forEach((animation) => animation.cancel());
    const start = current && current !== 'none' ? current : 'none';
    backdropRef.current.getAnimations().forEach((animation) => animation.cancel());
    backdropRef.current.animate([{ opacity: getComputedStyle(backdropRef.current).opacity }, { opacity: 0 }], {
      duration: CLOSE.duration,
      easing: 'ease-in',
      fill: 'forwards',
    });
    const flight =
      card && !reduce
        ? // Back into the centre slot; the strip glides the same card in underneath it.
          el.animate([{ transform: start }, { transform: transformFrom(el, card.returnToCentre()) }], { ...CLOSE, fill: 'forwards' })
        : el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(0.96)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      card?.setHidden(false);
      onClose();
    };
    flight.finished.then(finish, finish);
    // Animations can stall in a background tab; never leave the page locked.
    setTimeout(finish, CLOSE.duration + 200);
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
      card?.setHidden(false);
    };
  }, [card]);

  return createPortal(
    <div ref={rootRef} className="featured-viewer" role="dialog" aria-modal="true" aria-label={photo.caption || photo.alt || 'Photo'}>
      <div ref={backdropRef} className="featured-viewer-backdrop" onClick={close} />
      <button ref={closeRef} type="button" className="featured-viewer-close" aria-label="Close photo" onClick={close}>
        <CloseIcon />
      </button>
      <figure ref={cardRef} className="featured-card">
        {/* The gallery already loaded this size, so the card is never empty; a sharper one fades in over it. */}
        {src && <img className="featured-card-base" src={src} alt="" decoding="sync" style={frameStyle(photo)} />}
        <Photo photo={photo} fill sizes={`(max-width: 768px) ${Math.round(86 * cropped)}vw, ${Math.round(560 * cropped)}px`} alt={photo.alt} />
      </figure>
    </div>,
    document.body,
  );
}
