import { Pause, Play } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { dur, ease } from "../../lib/motion";

/**
 * Self-hosted photography (Unsplash licence, downloaded and optimized into /public/images).
 * Each entry lists the widths that exist on disk as AVIF, WebP and JPEG.
 */
export const PHOTOS = {
  hero: { widths: [960, 1600, 2400], w: 2400, h: 1600, alt: "", credit: "Joshua Chehov" },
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

/** Full-bleed hero photo with a slow Ken Burns drift, a pause control and a reduced-motion fallback. */
export function HeroMedia() {
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(() => {
    try { return localStorage.getItem(PAUSE_KEY) === "1"; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem(PAUSE_KEY, paused ? "1" : "0"); } catch { /* storage unavailable */ }
  }, [paused]);

  const { scrollY } = useScroll();
  const parallax = useTransform(scrollY, [0, 800], reduce ? [0, 0] : [0, 120]);

  return (
    <>
      <div aria-hidden className="absolute inset-0 overflow-hidden bg-[#001141]">
        <motion.div style={{ y: parallax }} className="absolute -inset-y-[10%] inset-x-0">
          <div className={`h-full w-full ${reduce ? "" : "ken-burns"}`} style={{ animationPlayState: paused ? "paused" : "running" }}>
            <Picture id="hero" priority sizes="100vw" className="h-full w-full object-cover object-[70%_50%]" />
          </div>
        </motion.div>
        {/* Scrim: solid behind the text column, clearing toward the right so the trace stays visible */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(0_17_65/0.94)_0%,rgb(0_17_65/0.86)_38%,rgb(0_17_65/0.35)_70%,rgb(0_17_65/0.15)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#001141]/80 to-transparent" />
        <div className="grid-drift-inverse absolute inset-0 opacity-40 [mask-image:linear-gradient(to_left,black,transparent_60%)]" />
        <PulseLine paused={paused || !!reduce} />
      </div>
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

/** Builds one ECG beat (P, QRS, T) of the given width, starting at x and baseline y. */
function beat(x: number, w: number, y: number, amp: number) {
  const u = w / 100;
  return [
    `L${x + 18 * u} ${y}`,
    `Q${x + 23 * u} ${y - amp * 0.12} ${x + 28 * u} ${y}`, // P wave
    `L${x + 34 * u} ${y}`,
    `L${x + 37 * u} ${y + amp * 0.14}`, // Q
    `L${x + 41 * u} ${y - amp}`, // R
    `L${x + 45 * u} ${y + amp * 0.3}`, // S
    `L${x + 48 * u} ${y}`,
    `L${x + 58 * u} ${y}`,
    `Q${x + 66 * u} ${y - amp * 0.26} ${x + 74 * u} ${y}`, // T wave
    `L${x + w} ${y}`,
  ].join(" ");
}

/** A seamless trace: `beats` beats across `width`, drawn twice so a -50% translate loops perfectly. */
function tracePath(width: number, beats: number, y: number, amp: number) {
  const w = width / beats;
  let d = `M0 ${y}`;
  for (let i = 0; i < beats * 2; i++) d += " " + beat(i * w, w, y, amp);
  return d;
}

const TRACES = [
  { y: 70, amp: 46, beats: 5, dur: 14, opacity: 0.9, width: 2 },
  { y: 150, amp: 22, beats: 7, dur: 22, opacity: 0.35, width: 1.5 },
  { y: 215, amp: 14, beats: 9, dur: 32, opacity: 0.2, width: 1 },
];

/**
 * Continuous monitor-style ECG traces that flow right-to-left at three depths.
 * Linear, never reversing, so the motion has steady momentum. Masked away from the text column.
 */
function PulseLine({ paused }: { paused: boolean }) {
  const W = 1600;
  return (
    <div className="absolute inset-x-0 top-[38%] h-[260px] [mask-image:linear-gradient(to_right,transparent_30%,black_62%,black_92%,transparent)]">
      {TRACES.map((t, i) => (
        <motion.svg key={i} viewBox={`0 0 ${W * 2} 260`} preserveAspectRatio="none"
          className="ecg-flow absolute inset-y-0 left-0 h-full w-[200%]"
          style={{ animationDuration: `${t.dur}s`, animationPlayState: paused ? "paused" : "running" }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6, delay: 0.3 + i * 0.25 }}>
          <path d={tracePath(W, t.beats, t.y, t.amp)} fill="none" stroke={i === 0 ? "#d0e2ff" : "#a6c8ff"}
            strokeOpacity={t.opacity} strokeWidth={t.width} strokeLinejoin="round" vectorEffect="non-scaling-stroke"
            className={i === 0 ? "ecg-glow" : undefined} />
        </motion.svg>
      ))}
    </div>
  );
}
