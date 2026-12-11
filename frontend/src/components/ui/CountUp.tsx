import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

/** Counts up to `value` once when it scrolls into view. Writes text directly, so React doesn't re-render each frame. */
export function CountUp({ value, format, duration = 1.1, className = "" }: {
  value: number; format: (v: number) => string; duration?: number; className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduce) {
      el.textContent = format(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: [0.4, 0.14, 0.3, 1],
      onUpdate: (v) => { el.textContent = format(v); },
    });
    return () => controls.stop();
  }, [inView, value, format, duration, reduce]);

  return <span ref={ref} className={`tabular-nums ${className}`}>{format(0)}</span>;
}
