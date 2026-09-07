import React, { useEffect, useRef } from 'react';

export default function Cursor() {
  const glowRef = useRef(null);

  useEffect(() => {
    const move = (e) => {
      if (glowRef.current) {
        glowRef.current.style.left = e.clientX + 'px';
        glowRef.current.style.top = e.clientY + 'px';
      }
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, []);

  return (
    <div ref={glowRef} className="cursor cursor-glow" style={{ position:'fixed', pointerEvents:'none', zIndex:99998 }} />
  );
}
