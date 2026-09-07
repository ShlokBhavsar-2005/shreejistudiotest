import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Blur/translate stagger-reveal used by the Portfolio and Services grids.
 * Waits for the intro animation to finish, then fades items in once their
 * container scrolls into view.
 */
export default function useStaggerReveal(introComplete, { itemSelector, triggerSelector, scope }) {
  useGSAP(
    () => {
      if (!introComplete) return;

      // Give ScrollTrigger a tick to measure positions after intro layout settles
      const timeout = setTimeout(() => {
        ScrollTrigger.refresh();

        gsap.fromTo(
          itemSelector,
          {
            opacity: 0,
            y: 80,
            filter: 'blur(12px)',
          },
          {
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            duration: 1.2,
            ease: 'power3.out',
            stagger: 0.13,
            onComplete: function() {
              gsap.set(this.targets(), { clearProps: 'transform,filter' });
              this.targets().forEach(el => el.classList.add('gsap-revealed'));
            },
            scrollTrigger: {
              trigger: triggerSelector,
              start: 'top 90%',
              once: true,
            },
          }
        );
      }, 100);

      return () => clearTimeout(timeout);
    },
    { dependencies: [introComplete], scope }
  );
}
