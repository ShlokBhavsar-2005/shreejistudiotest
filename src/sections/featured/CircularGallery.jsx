import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../lib/dom.js';
import { GalleryEngine } from './galleryEngine.js';

const LABEL_FONT = '500 52px "Montserrat Variable"';

/**
 * React wrapper around the WebGL gallery engine. `items` must be stable
 * (memoised or module-level) — a new array rebuilds the scene.
 */
export default function CircularGallery({ items, label, animateIn, paused = false, onSelect, onError }) {
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  const handleSelect = useEffectEvent((index, card) => onSelect?.(index, card));
  const handleError = useEffectEvent((error) => onError?.(error));

  useEffect(() => {
    let engine = null;
    let cancelled = false;

    (async () => {
      // Labels (if any) are drawn to a canvas, so the web font must be ready first.
      if (items.some((item) => item.label)) await document.fonts?.load(LABEL_FONT).catch(() => {});
      if (cancelled) return;
      try {
        engine = new GalleryEngine(containerRef.current, {
          items,
          animateIn,
          autoScroll: !prefersReducedMotion(),
          onSelect: (index, card) => handleSelect(index, card),
          onError: (error) => handleError(error),
        });
        engineRef.current = engine;
        engine.setHeld(pausedRef.current);
      } catch (error) {
        handleError(error);
      }
    })();

    return () => {
      cancelled = true;
      engine?.destroy();
      engineRef.current = null;
    };
  }, [items, animateIn]);

  // Layout effect: hold/release in the same frame as the viewer opens/closes.
  useLayoutEffect(() => {
    engineRef.current?.setHeld(paused);
  }, [paused]);

  const onKeyDown = (event) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (event.key === 'ArrowRight') engine.step(1);
    else if (event.key === 'ArrowLeft') engine.step(-1);
    else if (event.key === 'Enter' || event.key === ' ') engine.selectCentered();
    else return;
    event.preventDefault();
  };

  return (
    <div
      ref={containerRef}
      className="circular-gallery"
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
    />
  );
}
