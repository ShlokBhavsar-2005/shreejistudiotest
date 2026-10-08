import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { site } from '../config/site.js';
import { getIntroPhase, setIntroPhase } from '../lib/intro.js';
import './IntroOverlay.css';

const POWER3_OUT = 'cubic-bezier(0.215, 0.61, 0.355, 1)';
const SOFT_OUT = 'cubic-bezier(0.25, 1, 0.5, 1)';
const CHAR_STAGGER_MS = 92;
const CHAR_MS = 920;
const HOLD_MS = 250;
const FLY_MS = 1500;

/**
 * Brand intro: letters rise in, then the wordmark flies into the header logo
 * as the page fades in beneath it. Plays on every full load of the homepage
 * (decided in index.html before first paint), not on in-app navigation back
 * to it; any key, click, scroll or touch skips it.
 */
export default function IntroOverlay() {
  const [active, setActive] = useState(() => getIntroPhase() === 'pending');
  const overlayRef = useRef(null);
  const logoRef = useRef(null);
  const backdropRef = useRef(null);

  useEffect(() => {
    if (!active) return undefined;
    setIntroPhase('playing');

    const overlay = overlayRef.current;
    const logo = logoRef.current;
    const backdrop = backdropRef.current;
    const running = new Set();
    let cancelled = false;
    let skipping = false;

    const timers = new Set();
    const sleep = (ms) =>
      new Promise((resolve) => {
        const id = setTimeout(() => {
          timers.delete(id);
          resolve();
        }, ms);
        timers.add(id);
      });

    // Resolves when the animation ends — or shortly after its scheduled end, since
    // animations stall in background tabs and the page must never stay hidden.
    const run = (animation) => {
      running.add(animation);
      const { delay = 0, duration = 0 } = animation.effect.getTiming();
      return Promise.race([animation.finished, sleep(delay + duration + 300)]).finally(() =>
        running.delete(animation),
      );
    };

    const complete = () => {
      if (cancelled) return;
      setIntroPhase(null);
      setActive(false);
    };

    const skip = () => {
      if (skipping || cancelled) return;
      skipping = true;
      // Jump in-flight animations to their end state, then fade the overlay out.
      running.forEach((animation) => {
        try {
          animation.finish();
        } catch {
          animation.cancel();
        }
      });
      setIntroPhase('landing');
      run(overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease', fill: 'forwards' })).then(
        complete,
        () => {},
      );
    };

    // Two frames, then a quiet moment, so the first paint of the page underneath
    // (fonts, hero photo, layout) is done before anything moves.
    const settle = () =>
      Promise.race([
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() =>
              window.requestIdleCallback ? requestIdleCallback(resolve, { timeout: 400 }) : setTimeout(resolve, 60),
            ),
          ),
        ),
        sleep(900),
      ]);

    const play = async () => {
      // Wait for the display font itself — fonts.ready can resolve before it has even been
      // requested — so the letters never swap typeface (and width) mid-animation.
      await Promise.race([
        document.fonts?.load(`300 64px ${getComputedStyle(logo).fontFamily}`, site.name),
        sleep(2500),
      ]).catch(() => {});
      await settle();
      if (cancelled || skipping) return;

      const chars = [...logo.querySelectorAll('.intro-char')];
      await Promise.all(
        chars.map((char, i) =>
          run(
            char.animate([{ opacity: 0, transform: 'translateY(35px)' }, { opacity: 1, transform: 'none' }], {
              duration: CHAR_MS,
              delay: i * CHAR_STAGGER_MS,
              easing: POWER3_OUT,
              fill: 'both',
            }),
          ),
        ),
      );
      await sleep(HOLD_MS);
      if (cancelled || skipping) return;

      // Fade the page in underneath while the wordmark flies to the header logo.
      setIntroPhase('landing');
      const flights = [
        // Opacity (not background-color) so the fade runs on the compositor.
        run(backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FLY_MS, easing: SOFT_OUT, fill: 'forwards' })),
      ];
      const target = document.querySelector('[data-intro-target]')?.getBoundingClientRect();
      if (target?.width) {
        const from = logo.getBoundingClientRect();
        const dx = target.left + target.width / 2 - (from.left + from.width / 2);
        const dy = target.top + target.height / 2 - (from.top + from.height / 2);
        const scale = target.width / from.width;
        flights.push(
          run(logo.animate([{ transform: 'none' }, { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})` }], { duration: FLY_MS, easing: SOFT_OUT, fill: 'forwards' })),
          run(logo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: FLY_MS - 200, easing: 'ease-in-out', fill: 'forwards' })),
        );
      }
      await Promise.all(flights);
      if (!skipping) complete();
    };

    play().catch(() => {
      // Animations were cancelled by a skip or unmount; nothing to do.
    });

    const events = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
    events.forEach((type) => window.addEventListener(type, skip, { passive: true }));

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      running.forEach((animation) => animation.cancel());
      events.forEach((type) => window.removeEventListener(type, skip));
    };
  }, [active]);

  if (!active) return null;

  return createPortal(
    <div ref={overlayRef} className="intro" aria-hidden="true">
      <div ref={backdropRef} className="intro-backdrop" />
      <p ref={logoRef} className="intro-logo">
        {[...site.name].map((char, i) =>
          char === ' ' ? (
            <span key={i} className="intro-space">
              {' '}
            </span>
          ) : (
            <span key={i} className="intro-char">
              {char}
            </span>
          ),
        )}
      </p>
      <p className="intro-hint">Tap or press any key to skip</p>
    </div>,
    document.body,
  );
}
