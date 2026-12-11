import { motion, useInView } from "motion/react";
import { useMemo, useRef } from "react";

/**
 * Illustrative echocardiogram (apical four-chamber view) drawn in SVG.
 * Calm by design: blue only, one heartbeat every 1.4 s (~43 bpm), a slow scan sweep and a
 * matching ECG strip. No photos, no patients, no alarms. Stops when paused, offscreen,
 * or when the user prefers reduced motion (then it renders a still frame).
 */

const BEAT = 1.4; // seconds per heartbeat
const APEX = { x: 320, y: 34 };
const R = 540;
const HALF = 40; // half-angle of the scan fan, degrees

const rad = (d: number) => (d * Math.PI) / 180;
const polar = (r: number, deg: number) => ({ x: APEX.x + r * Math.sin(rad(deg)), y: APEX.y + r * Math.cos(rad(deg)) });

function fanPath(r: number) {
  const a = polar(r, -HALF), b = polar(r, HALF);
  return `M${APEX.x} ${APEX.y} L${a.x} ${a.y} A${r} ${r} 0 0 0 ${b.x} ${b.y} Z`;
}

/** Deterministic pseudo-random numbers so the speckle is identical on every render. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One ECG beat (P, QRS, T) of width w at baseline y. */
function beat(x: number, w: number, y: number, amp: number) {
  const u = w / 100;
  return `L${x + 20 * u} ${y} Q${x + 25 * u} ${y - amp * 0.12} ${x + 30 * u} ${y} L${x + 36 * u} ${y} L${x + 39 * u} ${y + amp * 0.14} ` +
    `L${x + 43 * u} ${y - amp} L${x + 47 * u} ${y + amp * 0.3} L${x + 50 * u} ${y} L${x + 60 * u} ${y} ` +
    `Q${x + 68 * u} ${y - amp * 0.26} ${x + 76 * u} ${y} L${x + w} ${y}`;
}

const STRIP_W = 480;
const STRIP_BEATS = 3;
const stripPath = (() => {
  const w = STRIP_W / STRIP_BEATS;
  let d = "M0 24";
  for (let i = 0; i < STRIP_BEATS * 2; i++) d += " " + beat(i * w, w, 24, 18);
  return d;
})();

// Apical four-chamber view: apex at the top, left heart on screen right (as an echo machine shows it).
// One bright, speckled myocardium silhouette with dark blood pools cut into it; the gaps between
// the pools read as the septa.
const HEART =
  "M330 126 C394 138 430 214 428 290 C427 330 422 352 420 362 C430 424 410 490 362 492 L276 492 " +
  "C226 490 208 424 216 362 C214 326 220 258 258 200 C284 162 306 132 330 126 Z";

const CAVITY = {
  lv: "M334 160 C380 172 404 228 402 290 C401 318 398 338 396 348 L335 348 C331 290 330 220 334 160 Z",
  rv: "M313 196 C292 214 260 268 256 348 L311 348 C313 296 315 236 313 196 Z",
  la: "M334 372 L398 370 C404 420 392 466 364 468 C344 468 334 432 334 372 Z",
  ra: "M310 372 L240 372 C234 420 250 466 274 466 C298 466 310 432 310 372 Z",
};

// Atrioventricular valve leaflets: hinge point plus open (diastole) and closed (systole) tip.
const LEAFLETS = [
  { h: [336, 360], open: [348, 326], shut: [365, 355] },
  { h: [396, 358], open: [386, 326], shut: [365, 355] },
  { h: [309, 360], open: [299, 328], shut: [283, 355] },
  { h: [256, 360], open: [265, 328], shut: [283, 355] },
];

function Cavity({ d }: { d: string }) {
  return (
    <g>
      <path d={d} fill="#000b2e" fillOpacity={0.94} />
      {/* soft, slightly bright endocardial border instead of a cartoon outline */}
      <path d={d} fill="none" stroke="#d0e2ff" strokeOpacity={0.35} strokeWidth={3} strokeLinejoin="round" filter="url(#echo-edge)" />
    </g>
  );
}

export function HeroEcho({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-10% 0px" });
  const run = !paused && inView;

  const speckle = useMemo(() => {
    const rnd = mulberry32(7);
    return Array.from({ length: 420 }, () => {
      const r = 50 + Math.sqrt(rnd()) * (R - 60);
      const p = polar(r, (rnd() * 2 - 1) * (HALF - 1));
      return { ...p, s: 0.5 + rnd() * 1.3, o: 0.06 + rnd() * 0.3 };
    });
  }, []);

  const myo = useMemo(() => {
    const rnd = mulberry32(11);
    return Array.from({ length: 900 }, () => ({
      x: 206 + rnd() * 230, y: 120 + rnd() * 380, s: 0.6 + rnd() * 1.4, o: 0.12 + rnd() * 0.45,
    }));
  }, []);

  const loop = (extra: object = {}) =>
    run ? { duration: BEAT, repeat: Infinity, ease: "easeInOut" as const, ...extra } : { duration: 0.6 };

  return (
    <div ref={ref} className="relative aspect-[640/690] w-full">
      <svg viewBox="0 0 640 690" className="absolute inset-0 h-full w-full" role="img"
        aria-label="Illustration of a heart ultrasound with a heartbeat trace">
        <defs>
          <radialGradient id="echo-fan" cx={APEX.x} cy={APEX.y} r={R} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#1c4fb8" stopOpacity="0.5" />
            <stop offset="0.6" stopColor="#0b2a78" stopOpacity="0.45" />
            <stop offset="1" stopColor="#001141" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="echo-scan" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d0e2ff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#d0e2ff" stopOpacity="0" />
          </linearGradient>
          <filter id="echo-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6" /></filter>
          <filter id="echo-edge" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.4" /></filter>
          <clipPath id="heart-clip"><path d={HEART} /></clipPath>
          <clipPath id="echo-clip"><path d={fanPath(R)} /></clipPath>
          <clipPath id="strip-clip"><rect x="80" y="604" width={STRIP_W} height="60" /></clipPath>
        </defs>

        {/* Scan fan with depth arcs */}
        <motion.path d={fanPath(R)} fill="url(#echo-fan)" stroke="#a6c8ff" strokeOpacity={0.22}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }} />
        {[140, 280, 420].map((r) => (
          <path key={r} d={`M${polar(r, -HALF).x} ${polar(r, -HALF).y} A${r} ${r} 0 0 0 ${polar(r, HALF).x} ${polar(r, HALF).y}`}
            fill="none" stroke="#a6c8ff" strokeOpacity={0.08} strokeDasharray="2 6" />
        ))}
        {Array.from({ length: 10 }, (_, i) => {
          const r = 54 * (i + 1), a = polar(r, HALF), b = polar(r + 0.001, HALF + 2.2);
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#a6c8ff" strokeOpacity={0.35} />;
        })}

        <g clipPath="url(#echo-clip)">
          {/* Ultrasound speckle, twinkling very slowly */}
          <motion.g animate={run ? { opacity: [0.75, 1, 0.75] } : { opacity: 0.9 }} transition={run ? { duration: 6, repeat: Infinity, ease: "easeInOut" } : { duration: 0.6 }}>
            {speckle.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.s} fill="#d0e2ff" opacity={p.o} />)}
          </motion.g>

          {/* Myocardium: soft glow plus dense speckle, breathing very slightly with each beat */}
          <motion.g style={{ transformOrigin: "322px 360px", transformBox: "view-box" }}
            animate={run ? { scale: [1, 1, 0.985, 1] } : { scale: 1 }} transition={loop({ times: [0, 0.35, 0.55, 1] })}>
            <path d={HEART} fill="#78a9ff" fillOpacity={0.2} filter="url(#echo-soft)" />
            <g clipPath="url(#heart-clip)">
              {myo.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.s} fill="#d0e2ff" opacity={p.o} />)}
            </g>

            {/* Ventricles empty (walls thicken) while the atria fill, then the reverse */}
            {[CAVITY.lv, CAVITY.rv].map((d) => (
              <motion.g key={d} style={{ transformOrigin: "50% 100%", transformBox: "fill-box" }}
                animate={run ? { scale: [1, 1, 0.88, 1] } : { scale: 1 }} transition={loop({ times: [0, 0.35, 0.55, 1] })}>
                <Cavity d={d} />
              </motion.g>
            ))}
            {[CAVITY.la, CAVITY.ra].map((d) => (
              <motion.g key={d} style={{ transformOrigin: "50% 0%", transformBox: "fill-box" }}
                animate={run ? { scale: [0.92, 1, 1, 0.92] } : { scale: 1 }} transition={loop({ times: [0, 0.3, 0.6, 1] })}>
                <Cavity d={d} />
              </motion.g>
            ))}

            {/* Mitral and tricuspid leaflets: open in diastole, closed in systole */}
            {LEAFLETS.map((l, i) => {
              const xs = [l.open[0], l.open[0], l.shut[0], l.shut[0], l.open[0], l.open[0]];
              const ys = [l.open[1], l.open[1], l.shut[1], l.shut[1], l.open[1], l.open[1]];
              return (
                <motion.line key={i} x1={l.h[0]} y1={l.h[1]} stroke="#e5f0ff" strokeOpacity={0.75} strokeWidth={2.2} strokeLinecap="round"
                  initial={{ x2: l.open[0], y2: l.open[1] }}
                  animate={run ? { x2: xs, y2: ys } : { x2: l.open[0], y2: l.open[1] }}
                  transition={loop({ times: [0, 0.28, 0.34, 0.56, 0.62, 1] })} />
              );
            })}
          </motion.g>

          {/* Slow scan sweep */}
          <motion.g style={{ transformOrigin: `${APEX.x}px ${APEX.y}px` }}
            animate={run ? { rotate: [-HALF + 2, HALF - 2] } : { rotate: 0 }}
            transition={run ? { duration: 6, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" } : { duration: 0.6 }}>
            <line x1={APEX.x} y1={APEX.y} x2={APEX.x} y2={APEX.y + R} stroke="url(#echo-scan)" strokeWidth={1.5} />
          </motion.g>
        </g>

        {/* Machine-style annotations (illustrative only) */}
        <g fontFamily="IBM Plex Mono, monospace" fontSize="11" fill="#a6c8ff" fillOpacity="0.7">
          <text x="80" y="590">A4C · illustrative</text>
          <text x="560" y="590" textAnchor="end">{Math.round(60 / BEAT)} bpm</text>
        </g>

        {/* ECG strip synced to the beat */}
        <line x1="80" x2={80 + STRIP_W} y1="604" y2="604" stroke="#a6c8ff" strokeOpacity={0.15} />
        <g clipPath="url(#strip-clip)">
          <g transform="translate(80 610)">
            <motion.path d={stripPath} fill="none" stroke="#d0e2ff" strokeWidth={1.6} strokeLinejoin="round" className="ecg-glow"
              animate={run ? { x: [0, -STRIP_W] } : { x: 0 }}
              transition={run ? { duration: BEAT * STRIP_BEATS, repeat: Infinity, ease: "linear" } : { duration: 0 }} />
          </g>
        </g>
      </svg>
    </div>
  );
}
