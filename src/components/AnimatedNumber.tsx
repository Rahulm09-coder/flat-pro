import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  format?: (val: number) => string;
  className?: string;
}

/**
 * Smoothly counts a number up/down using requestAnimationFrame with ease-out cubic easing.
 */
export function AnimatedNumber({
  value,
  duration = 680,
  format = (v) => String(Math.round(v)),
  className,
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    const startVal = currentRef.current === value ? 0 : currentRef.current;
    const endVal = value;
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = startVal + (endVal - startVal) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (p < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        currentRef.current = endVal;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  return <span className={className}>{format(display)}</span>;
}
