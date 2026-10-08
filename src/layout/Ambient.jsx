import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useNavigation } from 'react-router';
import './Ambient.css';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';

const subscribePointer = (callback) => {
  const query = window.matchMedia(FINE_POINTER);
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
};

/** Soft light that follows the mouse. Not rendered on touch devices. */
export function CursorGlow() {
  const hasFinePointer = useSyncExternalStore(subscribePointer, () => window.matchMedia(FINE_POINTER).matches, () => false);
  const ref = useRef(null);

  useEffect(() => {
    if (!hasFinePointer) return undefined;
    const el = ref.current;
    let frame = 0;
    let x = 0;
    let y = 0;
    const render = () => {
      frame = 0;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    };
    const onMove = (e) => {
      x = e.clientX;
      y = e.clientY;
      el.style.opacity = '1';
      if (!frame) frame = requestAnimationFrame(render);
    };
    const onLeave = () => {
      el.style.opacity = '0';
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [hasFinePointer]);

  return hasFinePointer ? <div ref={ref} className="cursor-glow" aria-hidden="true" /> : null;
}

/** Thin bar at the top of the viewport showing how far the page is scrolled. */
export function ScrollProgress() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      el.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    // Page height changes as images and routes load.
    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      resizeObserver.disconnect();
    };
  }, []);

  return <div ref={ref} className="scroll-progress" aria-hidden="true" />;
}

/**
 * Indeterminate bar shown while a navigation waits for its page to load, so a
 * click on a slow connection visibly registers. Appears only after a short delay.
 */
export function NavigationProgress() {
  const navigation = useNavigation();
  return (
    <div
      className={`nav-progress${navigation.state === 'loading' ? ' is-active' : ''}`}
      role="progressbar"
      aria-label="Loading page"
      aria-hidden={navigation.state !== 'loading'}
    />
  );
}
