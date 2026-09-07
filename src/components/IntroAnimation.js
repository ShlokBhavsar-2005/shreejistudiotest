import React, { useState, useEffect, useRef } from 'react';
import SplitText from './SplitText';
import './IntroAnimation.css';

export default function IntroAnimation({ onStartMoving, onComplete }) {
  const [animationStarted, setAnimationStarted] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [transformStyle, setTransformStyle] = useState({});
  const containerRef = useRef(null);
  const timeoutsRef = useRef([]);

  // Trigger SplitText render after mount
  useEffect(() => {
    setAnimationStarted(true);
  }, []);

  // Clear any pending hold/fly timers if the intro unmounts early
  useEffect(() => {
    return () => {
      timeoutsRef.current.forEach(clearTimeout);
    };
  }, []);

  const handleAnimationComplete = () => {
    // Hold for a beat (250ms), then transition/shrink/move to navbar logo
    const holdTimeout = setTimeout(() => {
      const sourceEl = containerRef.current?.querySelector('.intro-logo-main');
      const targetEl = document.querySelector('.navbar-logo-text');

      if (sourceEl && targetEl) {
        const sourceRect = sourceEl.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();

        // Calculate centers
        const sourceCenterX = sourceRect.left + sourceRect.width / 2;
        const sourceCenterY = sourceRect.top + sourceRect.height / 2;
        const targetCenterX = targetRect.left + targetRect.width / 2;
        const targetCenterY = targetRect.top + targetRect.height / 2;

        const translateX = targetCenterX - sourceCenterX;
        const translateY = targetCenterY - sourceCenterY;
        const scale = targetRect.width / sourceRect.width;

        setTransformStyle({
          transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
          opacity: 0,
        });
        setIsMoving(true);

        if (onStartMoving) onStartMoving();

        // Trigger onComplete to unmount when the flying logo arrives at the navbar (1.5s)
        const flyTimeout = setTimeout(() => {
          onComplete();
        }, 1500);
        timeoutsRef.current.push(flyTimeout);
      } else {
        if (onStartMoving) onStartMoving();
        onComplete();
      }
    }, 250);
    timeoutsRef.current.push(holdTimeout);
  };

  return (
    <div className={`intro-overlay ${isMoving ? 'intro-overlay-fade' : ''}`}>
      <div
        ref={containerRef}
        className={`intro-logo-container ${isMoving ? 'intro-logo-container-moving' : ''}`}
        style={isMoving ? transformStyle : {}}
      >
        {animationStarted && (
          <SplitText
            text="SHREEJI STUDIO"
            className="intro-logo-main"
            delay={92}
            duration={0.92}
            ease="power3.out"
            splitType="chars"
            from={{ opacity: 0, y: 35 }}
            to={{ opacity: 1, y: 0 }}
            textAlign="center"
            onLetterAnimationComplete={handleAnimationComplete}
          />
        )}
      </div>
    </div>
  );
}
