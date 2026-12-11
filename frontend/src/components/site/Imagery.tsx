import { Pause, Play } from "lucide-react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { dur, ease } from "../../lib/motion";

/**
 * Self-hosted photography (Unsplash licence, downloaded and optimized into /public/images).
 * Each entry lists the widths that exist on disk as AVIF, WebP and JPEG.
 */
export const PHOTOS = {
  what: { widths: [800, 1400], w: 1400, h: 933, alt: "Two clinicians reviewing information on a tablet", credit: "Nappy" },
  capabilities: { widths: [800, 1400], w: 1400, h: 933, alt: "Hands typing on a laptop beside a stethoscope", credit: "National Cancer Institute" },
  "hero-quantum": { widths: [1000, 1600], w: 1600, h: 1842, alt: "", credit: "Planet Volumes" },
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

// Geometry of the hero render (crop space 2120 x 2440): the three gold cooling plates.
const QW = 2120, QH = 2440;
const PLATES = [
  { cx: 1153, cy: 600, rx: 892, ry: 86 },
  { cx: 1153, cy: 1108, rx: 894, ry: 88 },
  { cx: 1153, cy: 1731, rx: 905, ry: 90 },
];
const frontArc = (p: (typeof PLATES)[number]) => `M${p.cx - p.rx} ${p.cy} A${p.rx} ${p.ry} 0 0 0 ${p.cx + p.rx} ${p.cy}`;

function seeded(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

/**
 * Hero background, built like a "living photo": a still 3D render of a quantum computer's cooling
 * stages with a few calm motion layers registered to it (light travelling along the gold plates,
 * qubit sparks rising through the core, cold mist drifting below). Pause control, pauses offscreen,
 * and a still frame under prefers-reduced-motion.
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

  const { scrollY } = useScroll();
  const parallax = useTransform(scrollY, [0, 800], reduce ? [0, 0] : [0, 70]);

  const sparks = useMemo(() => {
    const r = seeded(42);
    return Array.from({ length: 22 }, () => ({
      x: 560 + r() * 1180, y: 700 + r() * 1300, s: 4 + r() * 7, d: 9 + r() * 9, delay: r() * 10, rise: 260 + r() * 360,
    }));
  }, []);

  return (
    <>
      <div ref={ref} aria-hidden className={`absolute inset-0 overflow-hidden bg-[#001141] ${run ? "" : "[&_*]:![animation-play-state:paused]"}`}>
        <motion.div style={{ y: parallax }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}
          className="absolute inset-0 lg:-bottom-[40px] lg:left-auto lg:right-[3%] lg:top-[-20px] lg:aspect-[2120/2440] lg:w-auto lg:[mask-image:linear-gradient(90deg,transparent,black_22%,black_80%,transparent)] xl:right-[7%]">
          <Picture id="hero-quantum" priority sizes="(min-width: 1056px) 640px, 100vw" className="absolute inset-0 h-full w-full object-cover" />

          <svg viewBox={`0 0 ${QW} ${QH}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
            <defs>
              <filter id="q-glow" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="10" /></filter>
              <filter id="q-spark" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="3" /></filter>
              <radialGradient id="q-core" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="#ffc46b" stopOpacity="0.55" />
                <stop offset="1" stopColor="#ffc46b" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Warm core breathing very slowly */}
            <motion.ellipse cx={1153} cy={1050} rx={620} ry={820} fill="url(#q-core)" style={{ mixBlendMode: "screen" }}
              animate={run ? { opacity: [0.18, 0.4, 0.18] } : { opacity: 0.25 }}
              transition={run ? { duration: 8, repeat: Infinity, ease: "easeInOut" } : { duration: 0.6 }} />

            {/* Light travelling along the front edge of each plate */}
            {PLATES.map((p, i) => (
              <g key={i} style={{ mixBlendMode: "screen" }}>
                <motion.path d={frontArc(p)} pathLength={1000} fill="none" stroke="#ffe2b0" strokeWidth={14} strokeLinecap="round"
                  filter="url(#q-glow)" strokeDasharray="150 1400"
                  initial={{ strokeDashoffset: 150 }}
                  animate={run ? { strokeDashoffset: [150, -1000] } : { strokeDashoffset: 150 }}
                  transition={run ? { duration: 5.5, delay: i * 1.8, repeat: Infinity, repeatDelay: 3, ease: [0.45, 0, 0.55, 1] } : { duration: 0 }} />
                <motion.path d={frontArc(p)} pathLength={1000} fill="none" stroke="#fff4dc" strokeWidth={3} strokeLinecap="round"
                  strokeDasharray="70 1400"
                  initial={{ strokeDashoffset: 110 }}
                  animate={run ? { strokeDashoffset: [110, -1040] } : { strokeDashoffset: 110 }}
                  transition={run ? { duration: 5.5, delay: i * 1.8, repeat: Infinity, repeatDelay: 3, ease: [0.45, 0, 0.55, 1] } : { duration: 0 }} />
              </g>
            ))}

            {/* Qubit sparks rising through the core */}
            <g style={{ mixBlendMode: "screen" }}>
              {sparks.map((k, i) => (
                <motion.circle key={i} cx={k.x} cy={k.y} r={k.s} fill="#ffd9a0" filter="url(#q-spark)"
                  initial={{ opacity: 0 }}
                  animate={run ? { y: [0, -k.rise], opacity: [0, 0.9, 0] } : { y: 0, opacity: 0 }}
                  transition={run ? { duration: k.d, delay: k.delay, repeat: Infinity, ease: "easeInOut" } : { duration: 0.6 }} />
              ))}
            </g>
          </svg>

          {/* Cold mist drifting below the stages (two layers, different speeds) */}
          <div className="absolute inset-x-0 bottom-0 h-[45%] overflow-hidden opacity-60 mix-blend-screen">
            <div className="mist-drift h-full w-[200%] bg-[url(/images/hero-mist.webp)] bg-[length:50%_100%] bg-repeat-x [animation-duration:80s]" />
          </div>
          <div className="absolute inset-x-0 bottom-[8%] h-[30%] overflow-hidden opacity-40 mix-blend-screen">
            <div className="mist-drift h-full w-[200%] bg-[url(/images/hero-mist.webp)] bg-[length:50%_100%] bg-repeat-x [animation-direction:reverse] [animation-duration:55s]" />
          </div>
        </motion.div>

        {/* Navy fade so the copy on the left always reads cleanly */}
        <div className="absolute inset-0 bg-[#001141]/80 lg:bg-transparent lg:bg-[linear-gradient(90deg,#001141_38%,rgb(0_17_65/0.5)_50%,transparent_62%)]" />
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
