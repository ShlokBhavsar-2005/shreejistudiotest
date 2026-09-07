import React, { useEffect, useLayoutEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Cursor from '../components/Cursor';
import ScrollProgress from '../components/ScrollProgress';
import Navbar from '../components/Navbar';
import IntroAnimation from '../components/IntroAnimation';
import Featured from '../components/Featured';
import Portfolio from '../components/Portfolio';
import About from '../components/About';
import Services from '../components/Services';
import Contact from '../components/Contact';
import { FooterSocials, FooterCopyright } from '../components/Footer';

let hasPlayedIntro = false;

export default function HomePage() {
  const location = useLocation();
  const [introStarted, setIntroStarted] = useState(hasPlayedIntro);
  const [introComplete, setIntroComplete] = useState(hasPlayedIntro);
  const isReturningFromSubpage = useRef(hasPlayedIntro);
  const hasRestoredScroll = useRef(false);

  // Lock body scroll during intro to prevent the user from
  // scrolling content before the animation finishes
  useLayoutEffect(() => {
    if (!introComplete && !isReturningFromSubpage.current) {
      document.documentElement.classList.add('scroll-locked');
    }
    return () => {
      document.documentElement.classList.remove('scroll-locked');
    };
  }, [introComplete]);

  // On fresh load/reload, immediately jump to top before paint
  useLayoutEffect(() => {
    if (!isReturningFromSubpage.current) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      sessionStorage.removeItem('homepageScrollY');
    }
  }, []);

  // Persist scroll position while browsing
  useEffect(() => {
    const handleScroll = () => {
      sessionStorage.setItem('homepageScrollY', window.scrollY.toString());
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Restore scroll position BEFORE the browser paints (useLayoutEffect)
  // so the user never sees the page at position 0 when returning
  useLayoutEffect(() => {
    if (!introComplete || hasRestoredScroll.current) return;
    hasRestoredScroll.current = true;

    if (isReturningFromSubpage.current) {
      // Check if we were sent here with a scrollTo target (from back buttons)
      const scrollTarget = location.state?.scrollTo;
      if (scrollTarget) {
        const element = document.getElementById(scrollTarget);
        if (element) {
          // Use requestAnimationFrame to ensure DOM is laid out before scrolling
          requestAnimationFrame(() => {
            element.scrollIntoView({ behavior: 'instant' });
          });
          return;
        }
      }

      if (location.hash) {
        // Hash navigation — wait a tick for DOM to be ready, then snap
        const element = document.querySelector(location.hash);
        if (element) {
          element.scrollIntoView({ behavior: 'instant' });
        }
      } else {
        const savedScroll = sessionStorage.getItem('homepageScrollY');
        if (savedScroll) {
          // Instant scroll — no animation, user feels like they never left
          window.scrollTo({ top: parseInt(savedScroll, 10), behavior: 'instant' });
        }
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [introComplete, location.hash, location.state]);

  useEffect(() => {
    if (!introComplete) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('visible');
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -60px 0px' }
    );
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [introComplete]);

  return (
    <div className={`app ${!introStarted ? 'app-loading' : introComplete ? 'app-loaded' : 'app-moving'}`}>
      <div className="grain" />
      <Cursor />
      <ScrollProgress />
      {!introComplete && (
        <IntroAnimation
          onStartMoving={() => {
            setIntroStarted(true);
          }}
          onComplete={() => {
            setIntroComplete(true);
            hasPlayedIntro = true;
          }}
        />
      )}
      <Navbar />
      {introStarted && <Featured isReturning={isReturningFromSubpage.current} />}
      <Portfolio introComplete={introComplete} />
      <About />
      <Services introComplete={introComplete} />
      <FooterSocials />
      <Contact />
      <FooterCopyright />
    </div>
  );
}
