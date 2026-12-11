import { motion } from "motion/react";
import type { ReactNode } from "react";

import { reveal, stagger } from "../../lib/motion";

export function PageHeader({ eyebrow, title, description, actions }: {
  eyebrow: string; title: string; description?: ReactNode; actions?: ReactNode;
}) {
  return (
    <motion.header
      variants={stagger(0.06)}
      initial="hidden"
      animate="show"
      className="mb-10 flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between"
    >
      <div className="max-w-3xl">
        <motion.p variants={reveal} className="text-[14px] text-text-2">{eyebrow}</motion.p>
        <motion.h1 variants={reveal} className="mt-2 text-[32px] font-light leading-[1.2] tracking-tight sm:text-[42px]">
          {title}
        </motion.h1>
        {description && (
          <motion.p variants={reveal} className="mt-4 max-w-2xl text-[16px] leading-relaxed text-text-2">
            {description}
          </motion.p>
        )}
      </div>
      {actions && <motion.div variants={reveal} className="flex shrink-0 flex-wrap gap-px">{actions}</motion.div>}
    </motion.header>
  );
}

/** Animates its children in with a stagger when it scrolls into view. */
export function RevealGroup({ children, className = "", gap = 0.06 }: {
  children: ReactNode; className?: string; gap?: number;
}) {
  return (
    <motion.div variants={stagger(gap)} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.1 }} className={className}>
      {children}
    </motion.div>
  );
}

/** Carbon tag. */
export function Badge({ children, tone = "neutral" }: {
  children: ReactNode; tone?: "neutral" | "blue" | "violet" | "safe" | "risk" | "caution";
}) {
  const tones = {
    neutral: "bg-[#e0e0e0] text-[#161616]",
    blue: "bg-blue-20 text-[#002d9c]",
    violet: "bg-[#e8daff] text-[#491d8b]",
    safe: "bg-[#a7f0ba] text-[#0e6027]",
    risk: "bg-[#ffd7d9] text-[#a2191f]",
    caution: "bg-[#fcf4d6] text-[#684e00]",
  };
  return (
    <span className={`inline-flex min-h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-normal tracking-[0.32px] ${tones[tone]}`}>
      {children}
    </span>
  );
}
