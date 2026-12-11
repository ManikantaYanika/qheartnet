import { Pause, Play } from "lucide-react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { dur, ease } from "../../lib/motion";

/**
 * Self-hosted photography (Unsplash licence, downloaded and optimized into /public/images).
 * Each entry lists the widths that exist on disk as AVIF, WebP and JPEG.
 */
export const PHOTOS = {
  what: { widths: [800, 1400], w: 1400, h: 933, alt: "Two clinicians reviewing information on a tablet", credit: "Nappy" },
  capabilities: { widths: [800, 1400], w: 1400, h: 933, alt: "Hands typing on a laptop beside a stethoscope", credit: "National Cancer Institute" },
  "hero-quantum": { widths: [1000, 1600], w: 1600, h: 1842, alt: "3D render of a superconducting quantum computer's cooling stages", credit: "Planet Volumes" },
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

/** One ECG beat (P, QRS, T) of width w at baseline y. */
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

/** A seamless ECG trace: `beats` beats across `width`, drawn twice so a -50% translate loops perfectly. */
function tracePath(width: number, beats: number, y: number, amp: number) {
  const w = width / beats;
  let d = `M0 ${y}`;
  for (let i = 0; i < beats * 2; i++) d += " " + beat(i * w, w, y, amp);
  return d;
}

/** A seamless smooth wave (whole number of periods across `width`, drawn twice). */
function wavePath(width: number, periods: number, y: number, amp: number) {
  const p = width / periods;
  let d = `M0 ${y}`;
  for (let i = 0; i < periods * 2; i++) {
    const x = i * p;
    d += ` C${x + p * 0.25} ${y - amp} ${x + p * 0.25} ${y - amp} ${x + p * 0.5} ${y}`;
    d += ` C${x + p * 0.75} ${y + amp} ${x + p * 0.75} ${y + amp} ${x + p} ${y}`;
  }
  return d;
}

const W = 1600;
const H = 300;
const WAVES = [
  { y: 150, amp: 38, periods: 2, dur: 46, opacity: 0.16 },
  { y: 160, amp: 26, periods: 3, dur: 34, opacity: 0.12, reverse: true },
  { y: 140, amp: 52, periods: 1, dur: 60, opacity: 0.08 },
];
const TRACES = [
  { y: 150, amp: 64, beats: 4, dur: 16, opacity: 1, width: 2.2, main: true },
  { y: 205, amp: 26, beats: 6, dur: 24, opacity: 0.3, width: 1.4 },
  { y: 95, amp: 18, beats: 8, dur: 34, opacity: 0.18, width: 1 },
];

/**
 * Hero background: deep navy field, slow smooth waves for depth and continuous monitor-style
 * ECG traces flowing right to left at three depths. Linear motion with steady momentum, kept
 * clear of the headline. Pause control, pauses offscreen, still under prefers-reduced-motion.
 */
export function HeroMedia() {
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(() => {
    try { return localStorage.getItem(PAUSE_KEY) === "1"; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem(PAUSE_KEY, paused ? "1" : "0"); } catch { /* storage unavailable */ }
  }, [paused]);

  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  const run = !paused && !reduce && visible;
  const play = { animationPlayState: run ? "running" : "paused" } as const;

  const { scrollY } = useScroll();
  const parallax = useTransform(scrollY, [0, 800], reduce ? [0, 0] : [0, 60]);

  return (
    <>
      <div ref={ref} aria-hidden className="absolute inset-0 overflow-hidden bg-[#001141]">
        {/* Field: navy gradient with two soft light pools and a faint grid */}
        <div className="absolute inset-0 bg-[radial-gradient(55%_70%_at_78%_45%,rgb(15_98_254/0.28),transparent_70%),radial-gradient(40%_50%_at_95%_90%,rgb(0_67_206/0.3),transparent_70%),linear-gradient(160deg,#001141_0%,#001a5e_55%,#001141_100%)]" />
        <div className="grid-drift-inverse absolute inset-0 opacity-[0.12] [mask-image:radial-gradient(60%_70%_at_75%_50%,black,transparent_75%)]" />

        <motion.div style={{ y: parallax }}
          className="absolute inset-x-0 top-[34%] h-[300px] opacity-50 lg:top-[30%] lg:h-[340px] lg:opacity-100 [mask-image:linear-gradient(to_right,transparent_0%,black_20%,black_88%,transparent)] lg:[mask-image:linear-gradient(to_right,transparent_40%,black_64%,black_92%,transparent)]">
          <svg width="0" height="0" className="absolute">
            <defs>
              <linearGradient id="ecg-stroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#78a9ff" />
                <stop offset="0.5" stopColor="#d0e2ff" />
                <stop offset="1" stopColor="#78a9ff" />
              </linearGradient>
            </defs>
          </svg>

          {WAVES.map((w, i) => (
            <motion.svg key={`w${i}`} viewBox={`0 0 ${W * 2} ${H}`} preserveAspectRatio="none"
              className="ecg-flow absolute inset-y-0 left-0 h-full w-[200%]"
              style={{ ...play, animationDuration: `${w.dur}s`, animationDirection: w.reverse ? "reverse" : "normal" }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 2, delay: 0.2 + i * 0.2 }}>
              <path d={wavePath(W, w.periods, w.y, w.amp)} fill="none" stroke="#78a9ff" strokeOpacity={w.opacity}
                strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
            </motion.svg>
          ))}

          {TRACES.map((t, i) => (
            <motion.svg key={`t${i}`} viewBox={`0 0 ${W * 2} ${H}`} preserveAspectRatio="none"
              className="ecg-flow absolute inset-y-0 left-0 h-full w-[200%]"
              style={{ ...play, animationDuration: `${t.dur}s` }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6, delay: 0.5 + i * 0.25 }}>
              {t.main && (
                <path d={tracePath(W, t.beats, t.y, t.amp)} fill="none" stroke="#4589ff" strokeOpacity={0.35}
                  strokeWidth={9} strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="blur-[6px]" />
              )}
              <path d={tracePath(W, t.beats, t.y, t.amp)} fill="none" stroke={t.main ? "url(#ecg-stroke)" : "#a6c8ff"}
                strokeOpacity={t.opacity} strokeWidth={t.width} strokeLinejoin="round" strokeLinecap="round"
                vectorEffect="non-scaling-stroke" />
            </motion.svg>
          ))}
        </motion.div>

        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#001141] to-transparent" />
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
