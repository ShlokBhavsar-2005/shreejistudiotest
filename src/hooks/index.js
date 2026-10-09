import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useSyncExternalStore } from 'react';
import { focusableWithin } from '../lib/dom.js';
import { getIntroPhase, subscribeIntro } from '../lib/intro.js';
import { observeReveal } from '../lib/reveal.js';
import { lockScroll } from '../lib/scrollLock.js';

/** Ref callback that fades/slides an element in when it scrolls into view. */
export function useReveal() {
  return useCallback((el) => (el ? observeReveal(el) : undefined), []);
}

/** Current homepage intro phase ('pending' | 'playing' | 'landing' | 'handoff' | null). */
export function useIntroPhase() {
  return useSyncExternalStore(subscribeIntro, getIntroPhase, () => null);
}

/** Layout effect so the lock is released synchronously (e.g. before a smooth scroll starts). */
export function useScrollLock(active) {
  useLayoutEffect(() => (active ? lockScroll() : undefined), [active]);
}

/**
 * Keeps keyboard focus inside `containerRef` (plus any `include` refs) while
 * active, and returns focus to the previously focused element afterwards.
 */
export function useFocusTrap(containerRef, active, { initialFocusRef, include = [] } = {}) {
  const getItems = useEffectEvent(() => [
    ...focusableWithin(containerRef.current),
    ...include.map((ref) => ref.current).filter(Boolean),
  ]);
  const getInitial = useEffectEvent(() => initialFocusRef?.current ?? getItems()[0]);

  useEffect(() => {
    if (!active) return undefined;
    const previouslyFocused = document.activeElement;
    getInitial()?.focus({ preventScroll: true });

    const onKeyDown = (event) => {
      if (event.key !== 'Tab') return;
      const items = getItems();
      if (!items.length) return;
      const index = items.indexOf(document.activeElement);
      if (event.shiftKey && index <= 0) {
        event.preventDefault();
        items.at(-1).focus();
      } else if (!event.shiftKey && (index === -1 || index === items.length - 1)) {
        event.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [active]);
}
