import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { useFocusTrap, useScrollLock } from '../../hooks/index.js';
import { capturePointer, prefersReducedMotion } from '../../lib/dom.js';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from '../Icons.jsx';
import Photo from '../Photo/Photo.jsx';
import './Lightbox.css';

const SLIDE_MS = 320;
const SLIDE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const DRAG_START_PX = 8;
const SWIPE_MIN_PX = 60;

/**
 * Full-screen photo viewer.
 *
 * Swipe or drag to move between photos (the neighbouring photo slides in with
 * the gesture), arrow keys / buttons to step, Escape or a click on the
 * backdrop to close. Focus is trapped while open and restored afterwards; the
 * rest of the page is made inert for assistive tech.
 *
 * @param {object[]} photos  photo references (see lib/photo-source)
 * @param {number}   index   photo to show
 * @param {(index: number) => void} onIndexChange
 * @param {() => void} onClose
 * @param {string}   label   gallery name, used for the dialog's accessible name
 */
export default function Lightbox({ photos, index, onIndexChange, onClose, label }) {
  const count = photos.length;
  const [current, setCurrent] = useState(index);
  const [syncedIndex, setSyncedIndex] = useState(index);
  if (index !== syncedIndex) {
    // The parent changed the photo (e.g. browser history): follow it.
    setSyncedIndex(index);
    setCurrent(index);
  }

  const dialogRef = useRef(null);
  const trackRef = useRef(null);
  const closeRef = useRef(null);
  const animatingRef = useRef(false);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);

  // Hide the page behind the dialog from assistive tech and keyboard focus.
  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return undefined;
    root.inert = true;
    return () => {
      root.inert = false;
    };
  }, []);
  useScrollLock(true);
  useFocusTrap(dialogRef, true, { initialFocusRef: closeRef });

  const settle = (track) => {
    track.style.transition = `transform ${SLIDE_MS}ms ${SLIDE_EASE}`;
    track.style.transform = '';
  };

  /** Animates to the neighbouring photo, then swaps the slides in place. */
  const slide = (direction) => {
    if (count < 2 || animatingRef.current) return;
    const next = (current + direction + count) % count;
    const track = trackRef.current;

    const commit = () => {
      // Slides are keyed by photo, so the incoming slide's element (already
      // decoded) becomes "current" in the same frame the track resets.
      flushSync(() => setCurrent(next));
      if (track) {
        track.style.transition = 'none';
        track.style.transform = '';
      }
      animatingRef.current = false;
      onIndexChange(next);
    };

    if (!track || prefersReducedMotion()) {
      commit();
      return;
    }

    animatingRef.current = true;
    track.style.transition = `transform ${SLIDE_MS}ms ${SLIDE_EASE}`;
    track.style.transform = `translateX(${direction > 0 ? -100 : 100}%)`;

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      track.removeEventListener('transitionend', onEnd);
      clearTimeout(fallback);
      commit();
    };
    const onEnd = (event) => {
      if (event.target === track && event.propertyName === 'transform') finish();
    };
    track.addEventListener('transitionend', onEnd);
    // transitionend can be skipped (backgrounded tab, interrupted transition).
    const fallback = setTimeout(finish, SLIDE_MS + 100);
  };

  // Keyboard controls. Re-bound each render so `slide` sees the current photo.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowRight') slide(1);
      else if (event.key === 'ArrowLeft') slide(-1);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });

  const onPointerDown = (event) => {
    suppressClickRef.current = false;
    if (event.button !== 0 || count < 2 || animatingRef.current) return;
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, axis: null };
  };

  const onPointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.axis) {
      if (Math.abs(dx) < DRAG_START_PX && Math.abs(dy) < DRAG_START_PX) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.axis === 'x') {
        capturePointer(event.currentTarget, event.pointerId);
        trackRef.current.style.transition = 'none';
      }
    }
    if (drag.axis !== 'x') return;
    drag.dx = dx;
    trackRef.current.style.transform = `translateX(${dx}px)`;
  };

  const onPointerUp = (event) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || drag.id !== event.pointerId || drag.axis !== 'x') return;
    suppressClickRef.current = true; // the release shouldn't count as a backdrop click
    const track = trackRef.current;
    const threshold = Math.min(SWIPE_MIN_PX, track.offsetWidth * 0.15);
    if (event.type !== 'pointercancel' && Math.abs(drag.dx) > threshold) slide(drag.dx < 0 ? 1 : -1);
    else settle(track);
  };

  const onTrackClick = (event) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    // Clicking the backdrop (anywhere but the photo itself) closes the viewer.
    if (!event.target.closest('img')) onClose();
  };

  const slides =
    count === 1
      ? [{ offset: 0 }]
      : [{ offset: -1 }, { offset: 0 }, { offset: 1 }];
  const photo = photos[current];

  return createPortal(
    <div ref={dialogRef} className="lightbox" role="dialog" aria-modal="true" aria-label={`${label} photo viewer`}>
      <div
        ref={trackRef}
        className="lightbox-track"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={onTrackClick}
      >
        {slides.map(({ offset }) => {
          const idx = (current + offset + count) % count;
          const position = offset < 0 ? 'prev' : offset > 0 ? 'next' : 'current';
          return (
            <div
              // Keyed by photo so a slide keeps its loaded image when it moves into view.
              key={count >= 3 ? idx : `${position}-${idx}`}
              className="lightbox-slide"
              data-position={position}
              aria-hidden={position !== 'current'}
            >
              <Photo
                photo={photos[idx]}
                fit="contain"
                sizes="(max-width: 768px) 100vw, 90vw"
                loading="eager"
                priority={position === 'current'}
                className="lightbox-photo"
              />
            </div>
          );
        })}
      </div>

      <p className="lightbox-caption" aria-live="polite">
        {photo.caption && <span className="lightbox-caption-text">{photo.caption}</span>}
        <span className="lightbox-count">
          {current + 1} / {count}
        </span>
      </p>

      <button ref={closeRef} type="button" className="lightbox-btn lightbox-close" onClick={onClose} aria-label="Close photo viewer">
        <CloseIcon />
      </button>
      {count > 1 && (
        <>
          <button type="button" className="lightbox-btn lightbox-prev" onClick={() => slide(-1)} aria-label="Previous photo">
            <ChevronLeftIcon />
          </button>
          <button type="button" className="lightbox-btn lightbox-next" onClick={() => slide(1)} aria-label="Next photo">
            <ChevronRightIcon />
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}
