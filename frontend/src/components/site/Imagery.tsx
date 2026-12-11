import { Pause, Play } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { dur, ease } from "../../lib/motion";
import { HeroEcho } from "./HeroEcho";

/**
 * Self-hosted photography (Unsplash licence, downloaded and optimized into /public/images).
 * Each entry lists the widths that exist on disk as AVIF, WebP and JPEG.
 */
export const PHOTOS = {
  what: { widths: [800, 1400], w: 1400, h: 933, alt: "Two clinicians reviewing information on a tablet", credit: "Nappy" },
  capabilities: { widths: [800, 1400], w: 1400, h: 933, alt: "Hands typing on a laptop beside a stethoscope", credit: "National Cancer Institute" },
  how: { widths: [600, 1000], w: 1000, h: 1333, alt: "3D render of a superconducting quantum computer's cooling stages", credit: "Planet Volumes" },
  results: { widths: [1000, 1800], w: 1800, h: 1013, alt: "", credit: "jonakoh" },
  dataset: { widths: [800, 1400], w: 1400, h: 933, alt: "Rack of capped blood-collection tubes in a clinical laboratory", credit: "Testalize.me" },
  responsible: { widths: [800, 1400], w: 1400, h: 1260, alt: "Quiet, empty hospital corridor", credit: "Tasha Kostyuk" },
  cta: { widths: [1000, 1800], w: 1800, h: 1200, alt: "", credit: "Martin Martz" },
} as const;

export type PhotoId = keyof typeof PHOTOS;

const srcset = (id: PhotoId, ext: string) => PHOTOS[id].widths.map((w) => `/images/${id}-${w}.${ext} ${w}w`).join(", ");

/** <picture> with AVIF → WebP → JPEG fallback. */
export function Picture({ id, sizes, className, priority = false, alt }: {
  id: PhotoId; sizes: string; className?: string; priority?: boolean; alt?: string;
}) {
  const p = PHOTOS[id];
  const largest = p.widths[p.widths.length - 1];
  return (
    <picture>
      <source type="image/avif" srcSet={srcset(id, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={srcset(id, "webp")} sizes={sizes} />
      <img
        src={`/images/${id}-${largest}.jpg`}
        srcSet={srcset(id, "jpg")}
        sizes={sizes}
        width={p.w}
        height={p.h}
        alt={alt ?? p.alt}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : "auto"}
        className={className}
      />
    </picture>
  );
}

/**
 * Section photo: clipped reveal as it enters the viewport, gentle zoom on hover,
 * and a small scroll parallax inside its frame.
 */
export function SectionFigure({ id, aspect = "aspect-[4/3]", sizes = "(min-width: 1056px) 25vw, 100vw", caption, className = "" }: {
  id: PhotoId; aspect?: string; sizes?: string; caption?: ReactNode; className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["-6%", "6%"]);

  return (
    <figure ref={ref} className={`group ${className}`}>
      <motion.div
        className={`relative overflow-hidden bg-layer ${aspect}`}
        initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
        whileInView={{ clipPath: "inset(0 0 0% 0)" }}
        viewport={{ once: true, margin: "-10% 0px" }}
        transition={{ duration: dur.slow2 * 1.6, ease: ease.expressive }}
      >
        <motion.div style={{ y }} className="absolute -inset-y-[8%] inset-x-0">
          <Picture id={id} sizes={sizes}
            className="h-full w-full object-cover transition-transform duration-[700ms] ease-expressive group-hover:scale-[1.04]" />
        </motion.div>
      </motion.div>
      {caption && <figcaption className="mt-3 text-[12px] leading-snug text-text-2">{caption}</figcaption>}
    </figure>
  );
}

const PAUSE_KEY = "qh-hero-paused";

/** Hero background: navy gradient field plus an illustrative echocardiogram, with a pause control and reduced-motion fallback. */
export function HeroMedia() {
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(() => {
    try { return localStorage.getItem(PAUSE_KEY) === "1"; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem(PAUSE_KEY, paused ? "1" : "0"); } catch { /* storage unavailable */ }
  }, [paused]);

  const { scrollY } = useScroll();
  const parallax = useTransform(scrollY, [0, 800], reduce ? [0, 0] : [0, 80]);

  return (
    <>
      <div aria-hidden className="absolute inset-0 overflow-hidden bg-[#001141]">
        {/* Navy gradient field with soft light, in the manner of medtech heroes (no photo, no video) */}
        <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_80%_40%,rgb(0_45_156/0.6),transparent_70%),linear-gradient(160deg,#001141_0%,#001d6c_55%,#001141_100%)]" />
        <div className="grid-drift-inverse absolute inset-0 opacity-20 [mask-image:radial-gradient(60%_80%_at_80%_45%,black,transparent_75%)]" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#001141] to-transparent" />
      </div>
      <motion.div style={{ y: parallax }}
        className="pointer-events-none absolute right-[3%] top-1/2 hidden w-[min(44vw,600px)] -translate-y-1/2 lg:block xl:right-[6%]"
        initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.4, ease: ease.expressive }}>
        <HeroEcho paused={paused || !!reduce} />
      </motion.div>
      {!reduce && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? "Play background animation" : "Pause background animation"}
          className="absolute bottom-4 right-4 z-10 flex size-10 items-center justify-center border border-white/30 bg-[#001141]/60 text-white backdrop-blur transition-colors duration-[110ms] hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white sm:bottom-6 sm:right-8"
        >
          {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
        </button>
      )}
    </>
  );
}
