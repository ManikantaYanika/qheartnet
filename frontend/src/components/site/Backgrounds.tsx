import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";

/**
 * Faint horizontal "qubit wires" with signals travelling along them.
 * Pure SVG + CSS animation, so it costs almost nothing and stops for reduced motion.
 */
export function QuantumWires({ count = 7, inverse = false, className = "" }: { count?: number; inverse?: boolean; className?: string }) {
  const base = inverse ? "rgb(255 255 255 / 0.10)" : "rgb(15 98 254 / 0.10)";
  const pulse = inverse ? "rgb(255 255 255 / 0.55)" : "rgb(15 98 254 / 0.55)";
  return (
    <svg className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} preserveAspectRatio="none" viewBox="0 0 1200 600" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const y = 60 + (i * 480) / Math.max(count - 1, 1);
        return (
          <g key={i}>
            <line x1="0" x2="1200" y1={y} y2={y} stroke={base} strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <line x1="0" x2="1200" y1={y} y2={y} stroke={pulse} strokeWidth="1.5" vectorEffect="non-scaling-stroke"
              className="signal-line" style={{ ["--signal-dur" as string]: `${7 + (i % 4) * 2.5}s`, ["--signal-delay" as string]: `${-i * 1.7}s` }} />
            {i % 2 === 0 && (
              <line x1={180 + i * 130} x2={180 + i * 130} y1={y} y2={y + 480 / Math.max(count - 1, 1)} stroke={base} strokeWidth="1" vectorEffect="non-scaling-stroke" />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Hero backdrop: drifting grid fading out to the left, wires, and a slow breathing glow. */
export function HeroBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="grid-drift absolute inset-0 [mask-image:radial-gradient(70%_80%_at_75%_40%,black,transparent_75%)]" />
      <div className="absolute inset-0 hidden [mask-image:linear-gradient(to_right,transparent_42%,black_62%,black_88%,transparent)] lg:block">
        <QuantumWires count={8} />
      </div>
      <div className="breathe absolute right-[8%] top-[18%] size-[520px] rounded-full bg-[radial-gradient(circle,rgb(208_226_255/0.9),transparent_65%)] blur-2xl" />
    </div>
  );
}

/** Wraps content with a gentle scroll parallax (moves slower than the page). */
export function Parallax({ children, amount = 40, className = "" }: { children: ReactNode; amount?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [amount, -amount]);
  return <motion.div ref={ref} style={{ y }} className={className}>{children}</motion.div>;
}

/** Card that lifts and tilts very slightly toward the pointer. */
export function HoverLift({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      whileHover={reduce ? undefined : { y: -6, boxShadow: "0 32px 70px -30px rgb(22 22 22 / 0.45)" }}
      transition={{ duration: 0.24, ease: [0.2, 0, 0.38, 0.9] }}
    >
      {children}
    </motion.div>
  );
}
