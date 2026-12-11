import type { Variants } from "motion/react";

// Carbon motion tokens. Productive = quick UI feedback; expressive = larger moments.
export const dur = { fast1: 0.07, fast2: 0.11, moderate1: 0.15, moderate2: 0.24, slow1: 0.4, slow2: 0.7 } as const;

export const ease = {
  productive: [0.2, 0, 0.38, 0.9],
  expressive: [0.4, 0.14, 0.3, 1],
  entrance: [0, 0, 0.38, 0.9],
  exit: [0.2, 0, 1, 0.9],
} as const;

export const reveal: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: dur.slow2, ease: ease.expressive } },
};

export const stagger = (gap = 0.08, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});
