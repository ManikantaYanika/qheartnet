import { Pause, Play } from "lucide-react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { dur, ease } from "../../lib/motion";

/**
 * Self-hosted photography (Unsplash licence, downloaded and optimized into /public/images).
 * Each entry lists the widths that exist on disk as AVIF, WebP and JPEG.
 */
export const PHOTOS = {
  surgery: { widths: [1200, 2000, 3200], w: 3200, h: 2129, alt: "", credit: "Stéf -b." },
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

/** One pulse-oximetry (pleth) beat: sharp upstroke, dicrotic notch, slow fall. */
function plethBeat(x: number, w: number, y: number, amp: number) {
  const X = (f: number) => x + f * w;
  return [
    `C${X(0.1)} ${y} ${X(0.14)} ${y - amp} ${X(0.24)} ${y - amp}`,
    `C${X(0.32)} ${y - amp} ${X(0.4)} ${y - amp * 0.48} ${X(0.47)} ${y - amp * 0.42}`, // dicrotic notch
    `C${X(0.51)} ${y - amp * 0.54} ${X(0.55)} ${y - amp * 0.54} ${X(0.6)} ${y - amp * 0.44}`,
    `C${X(0.74)} ${y - amp * 0.22} ${X(0.88)} ${y} ${X(1)} ${y}`,
  ].join(" ");
}

/** One ventilator pressure breath: quick rise, gently falling plateau, drop to baseline (PEEP), flat exhale. */
function ventBreath(x: number, w: number, y: number, amp: number) {
  const X = (f: number) => x + f * w;
  return [
    `L${X(0.06)} ${y}`,
    `C${X(0.09)} ${y - amp * 0.9} ${X(0.11)} ${y - amp} ${X(0.16)} ${y - amp}`,
    `L${X(0.38)} ${y - amp * 0.82}`,
    `C${X(0.4)} ${y - amp * 0.8} ${X(0.41)} ${y} ${X(0.45)} ${y}`,
    `L${X(1)} ${y}`,
  ].join(" ");
}

/** Seamless monitor channel: `n` cycles across `width`, drawn twice so a -50% translate loops perfectly. */
function channelPath(kind: "ecg" | "pleth" | "vent", width: number, n: number, y: number, amp: number) {
  const w = width / n;
  const seg = kind === "ecg" ? beat : kind === "pleth" ? plethBeat : ventBreath;
  let d = `M0 ${y}`;
  for (let i = 0; i < n * 2; i++) d += " " + seg(i * w, w, y, amp);
  return d;
}

const W = 1600;
const H = 320;
// One calm ECG trace flowing along the lower edge of the hero.
const CHANNELS = [
  { kind: "ecg", y: 178, amp: 66, n: 4, dur: 18, opacity: 0.85, width: 2 },
] as const;

/**
 * Hero background: a calm surgical-team photo (no patient, no blood) graded to navy, under navy
 * scrims that keep the copy readable, plus one ECG trace flowing along the bottom. Was: deep navy field, continuous patient-monitor channels (ventilator
 * pressure, ECG, pulse pleth) flowing right to left at one paper speed. Linear motion with steady momentum, kept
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
  const parallax = useTransform(scrollY, [0, 800], reduce ? [0, 0] : [0, 70]);

  return (
    <>
      <div ref={ref} aria-hidden className="absolute inset-0 overflow-hidden bg-[#001141]">
        {/* Surgical team, graded to brand navy at build time; settles in once, then stays still */}
        <motion.div style={{ y: parallax }} className="absolute -bottom-16 inset-x-0 top-0 lg:left-auto lg:w-[64%] lg:[mask-image:linear-gradient(90deg,transparent,black_28%)]"
          initial={reduce ? false : { scale: 1.04 }} animate={{ scale: 1 }} transition={{ duration: 1.6, ease: ease.expressive }}>
          <Picture id="surgery" priority sizes="100vw"
            className="h-full w-full object-cover object-[62%_45%] lg:object-[55%_40%]" />
        </motion.div>
        {/* Navy scrims: solid behind the copy, opening towards the team */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_17_65/0.82)_0%,rgb(0_17_65/0.9)_55%,#001141_100%)] lg:bg-[linear-gradient(90deg,#001141_0%,#001141_34%,rgb(0_17_65/0.5)_50%,rgb(0_17_65/0.15)_70%,rgb(0_17_65/0.1)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_70%_40%,transparent_55%,rgb(0_17_65/0.55)_100%)]" />

        <motion.div
          className="absolute inset-x-0 bottom-[6%] h-[200px] opacity-40 lg:h-[220px] lg:opacity-70 [mask-image:linear-gradient(to_right,transparent_0%,black_20%,black_88%,transparent)] lg:[mask-image:linear-gradient(to_right,transparent_40%,black_64%,black_92%,transparent)]">
          <svg width="0" height="0" className="absolute">
            <defs>
              <linearGradient id="ecg-stroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#78a9ff" />
                <stop offset="0.5" stopColor="#d0e2ff" />
                <stop offset="1" stopColor="#78a9ff" />
              </linearGradient>
            </defs>
          </svg>

          {CHANNELS.map((c, i) => {
            const d = channelPath(c.kind, W, c.n, c.y, c.amp);
            return (
              <motion.svg key={c.kind} viewBox={`0 0 ${W * 2} ${H}`} preserveAspectRatio="none"
                className="ecg-flow absolute inset-y-0 left-0 h-full w-[200%]"
                style={{ ...play, animationDuration: `${c.dur}s` }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6, delay: 0.4 + i * 0.25 }}>
                <path d={d} fill="none" stroke="#4589ff" strokeOpacity={0.35} strokeWidth={9}
                  strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="blur-[6px]" />
                <path d={d} fill="none" stroke="url(#ecg-stroke)" strokeOpacity={c.opacity}
                  strokeWidth={c.width} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </motion.svg>
            );
          })}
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
