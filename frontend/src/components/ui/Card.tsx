import { motion, type HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";

import { reveal } from "../../lib/motion";

type CardProps = HTMLMotionProps<"div"> & {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  padded?: boolean;
  tone?: "layer" | "white";
};

/** Carbon tile: flat surface, square corners, quiet hover. */
export function Card({ children, className = "", interactive = false, padded = true, tone = "white", ...rest }: CardProps) {
  return (
    <motion.div
      variants={reveal}
      className={[
        "relative",
        tone === "layer" ? "bg-layer" : "border border-border bg-bg",
        interactive ? "transition-colors duration-[110ms] ease-productive hover:bg-layer-hover" : "",
        padded ? "p-5 sm:p-6" : "",
        className,
      ].join(" ")}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function CardTitle({ icon, title, hint, action }: {
  icon?: ReactNode; title: string; hint?: string; action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon && <span className="mt-0.5 shrink-0 text-blue">{icon}</span>}
        <div>
          <h3 className="text-[16px] font-semibold leading-snug text-text">{title}</h3>
          {hint && <p className="mt-1 text-[14px] leading-relaxed text-text-2">{hint}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}
