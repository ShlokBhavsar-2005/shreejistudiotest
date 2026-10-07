import { useCallback } from 'react';
import { useReveal } from '../hooks/index.js';

function assignRef(ref, value) {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}

/** Fades/slides its content in when scrolled into view. `delay` is in ms (for staggering). */
export default function Reveal({ as: Tag = 'div', delay = 0, style, ref, children, ...props }) {
  const revealRef = useReveal();
  const mergedRef = useCallback(
    (el) => {
      assignRef(ref, el);
      const cleanup = revealRef(el);
      return () => {
        cleanup?.();
        assignRef(ref, null);
      };
    },
    [ref, revealRef],
  );

  return (
    <Tag ref={mergedRef} data-reveal="" style={delay ? { ...style, '--reveal-delay': `${delay}ms` } : style} {...props}>
      {children}
    </Tag>
  );
}
