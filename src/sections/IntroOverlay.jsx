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
const HANDOFF_MS = 350; // keep in sync with html[data-intro='handoff'] .site-logo-text in base.css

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
      // Finished animations leave the wordmark on the header logo: same cross-fade as the normal ending.
      setIntroPhase('handoff');
      run(overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: HANDOFF_MS, easing: 'linear', fill: 'forwards' })).then(
        complete,
        () => {},
      );
    };

    // Resolves once the browser has drawn `count` frames in a row without a hitch —
    // i.e. the page underneath has finished its first layout, paint and decoding.
    const smoothFrames = (count) =>
      new Promise((resolve) => {
        let last = performance.now();
        let streak = 0;
        const tick = (now) => {
          // 50ms tolerates 30 fps battery-saver modes; real stalls are longer.
          streak = now - last < 50 ? streak + 1 : 0;
          last = now;
          if (streak >= count || cancelled) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

    const pageLoaded = () =>
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));

    // Hold a plain black screen until everything the first view needs is ready, so the
    // letters run on a quiet main thread instead of stalling and then jumping ahead.
    const prepare = async () => {
      const ignoreFailure = (promise) => Promise.resolve(promise).catch(() => {});
      await Promise.all(
        [
          // The display font itself (fonts.ready can resolve before it is even requested),
          // so the letters never swap typeface — and width — mid-animation.
          document.fonts?.load(`300 64px ${getComputedStyle(logo).fontFamily}`, site.name),
          pageLoaded(),
          // Decode the hero photo now rather than while the letters are moving.
          document.querySelector('.home-hero img')?.decode(),
        ].map(ignoreFailure),
      );
      // Fonts the rest of the first view requested meanwhile (hero title, header).
      await ignoreFailure(document.fonts?.ready);
      await smoothFrames(8);
    };

    const play = async () => {
      // Capped, so a slow connection never leaves the screen black for long.
      await Promise.race([prepare(), sleep(5000)]);
      if (cancelled || skipping) return;
      overlay.classList.add('is-started');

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
        );
      }
      await Promise.all(flights);
      if (cancelled || skipping) return;

      // Hand-off: the wordmark now sits exactly on the header logo. Cross-fade the
      // two at the same linear rate (see base.css), so the combined brightness
      // never dips — no flicker as the real text takes over.
      setIntroPhase('handoff');
      await run(overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: HANDOFF_MS, easing: 'linear', fill: 'forwards' }));
      complete();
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
