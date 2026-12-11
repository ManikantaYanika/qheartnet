import { ArrowRight, Menu, X } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";

import { useAuth } from "../../lib/auth";
import { dur, ease, reveal, stagger } from "../../lib/motion";
import { Logo } from "../layout/Logo";
import { QuantumWires } from "./Backgrounds";
import { PHOTOS, Picture } from "./Imagery";

export const inView = { initial: "hidden", whileInView: "show", viewport: { once: true, amount: 0.2 } } as const;

export const SITE_PAGES = [
  { to: "/about", label: "What is QHeartNet" },
  { to: "/how-it-works", label: "How it works" },
  { to: "/results", label: "Results" },
  { to: "/dataset", label: "Dataset" },
  { to: "/responsible-use", label: "Responsible use" },
];

export function useEntry() {
  const { user } = useAuth();
  const signedIn = !!user;
  return { signedIn, primary: signedIn ? { to: "/app", label: "Go to platform" } : { to: "/signup", label: "Create free account" } };
}

/**
 * Link into the platform. Signed-out visitors are sent to sign in once,
 * then land on the page they asked for.
 */
export function PlatformLink({ to, children, className = "link inline-flex items-center gap-2" }: {
  to: string; children: ReactNode; className?: string;
}) {
  const { signedIn } = useEntry();
  return (
    <Link to={to} className={className} title={signedIn ? undefined : "You'll be asked to sign in first"}>
      {children}
      <ArrowRight className="size-4 shrink-0" />
    </Link>
  );
}

export function LearnMore({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="link inline-flex items-center gap-2 text-[16px]">
      {children} <ArrowRight className="size-4" />
    </Link>
  );
}

function Header() {
  const { signedIn, primary } = useEntry();
  const { scrollY, scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const [hovered, setHovered] = useState<string | null>(null);
  const reduce = useReducedMotion();
  // Links fade in once per visit, not on every page change.
  const [entrance] = useState(() => {
    try { if (sessionStorage.getItem("qh-nav-in")) return false; sessionStorage.setItem("qh-nav-in", "1"); } catch { /* ignore */ }
    return !reduce;
  });
  // Hide while scrolling down, reveal as soon as the reader scrolls up.
  useMotionValueEvent(scrollY, "change", (v) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(v > 8);
    if (v < 120) setHidden(false);
    else if (v > prev + 4) setHidden(true);
    else if (v < prev - 4) setHidden(false);
  });
  useEffect(() => setOpen(false), [pathname]);

  return (
    <motion.header
      animate={{ y: hidden && !open ? "-100%" : "0%" }}
      transition={{ duration: dur.moderate2, ease: hidden ? ease.exit : ease.entrance }}
      onFocusCapture={() => setHidden(false)}
      className={`sticky top-0 z-40 bg-bg/95 backdrop-blur transition-shadow duration-[240ms] ${scrolled || open ? "shadow-[0_1px_0_#e0e0e0,0_8px_24px_-16px_rgb(22_22_22/0.25)]" : ""}`}>
      <motion.div aria-hidden style={{ scaleX: scrollYProgress }} className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-blue" />
      <div className="mx-auto flex h-12 max-w-[1584px] items-center pl-4 sm:px-8">
        <Logo />
        <nav className="ml-8 hidden h-full items-center xl:flex" aria-label="Site" onMouseLeave={() => setHovered(null)}>
          {SITE_PAGES.map((p, i) => {
            const active = pathname === p.to || pathname.startsWith(p.to + "/");
            return (
              <motion.div key={p.to} className="relative h-full"
                initial={entrance ? { opacity: 0, y: -6 } : false} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: dur.moderate2, ease: ease.entrance, delay: 0.1 + i * 0.04 }}>
                {hovered === p.to && (
                  <motion.span layoutId="nav-hover" aria-hidden className="absolute inset-y-[6px] inset-x-0 bg-layer"
                    transition={{ duration: dur.fast2, ease: ease.productive }} />
                )}
                {active && (
                  <motion.span layoutId="nav-active" aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] bg-blue"
                    transition={{ duration: dur.moderate1, ease: ease.productive }} />
                )}
                <NavLink to={p.to} onMouseEnter={() => setHovered(p.to)} onFocus={() => setHovered(p.to)} onBlur={() => setHovered(null)}
                  className={`relative flex h-full items-center px-4 text-[14px] transition-colors duration-[110ms] ${
                    active ? "text-text" : "text-text-2 hover:text-text"}`}>
                  {p.label}
                </NavLink>
              </motion.div>
            );
          })}
        </nav>
        <div className="ml-auto flex h-full items-center">
          {!signedIn && (
            <Link to="/login" className="hidden h-full items-center px-4 text-[14px] text-text transition-colors duration-[110ms] hover:bg-layer sm:flex">
              Sign in
            </Link>
          )}
          <Link to={primary.to} className="flex h-full items-center bg-blue px-4 text-[14px] text-white transition-colors duration-[110ms] hover:bg-blue-hover sm:px-6">
            {primary.label}
          </Link>
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"}
            className="grid size-12 place-items-center hover:bg-layer xl:hidden">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0 }} animate={{ height: "auto", transition: { duration: dur.moderate2, ease: ease.entrance } }}
            exit={{ height: 0, transition: { duration: dur.moderate1, ease: ease.exit } }}
            className="overflow-hidden border-t border-border bg-bg xl:hidden" aria-label="Site"
          >
            <NavLink to="/" end className={({ isActive }) => `flex min-h-12 items-center border-b border-border px-4 text-[14px] hover:bg-layer sm:px-8 ${isActive ? "font-semibold" : ""}`}>Overview</NavLink>
            {SITE_PAGES.map((p) => (
              <NavLink key={p.to} to={p.to}
                className={({ isActive }) => `flex min-h-12 items-center border-b border-border px-4 text-[14px] hover:bg-layer sm:px-8 ${isActive ? "border-l-[3px] border-l-blue font-semibold" : ""}`}>
                {p.label}
              </NavLink>
            ))}
            {!signedIn && <Link to="/login" className="flex min-h-12 items-center px-4 text-[14px] text-blue hover:bg-layer sm:px-8">Sign in</Link>}
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

export function Cta() {
  const { primary, signedIn } = useEntry();
  return (
    <section className="relative overflow-hidden bg-blue text-white">
      <div aria-hidden className="absolute inset-0 opacity-60 mix-blend-luminosity [mask-image:linear-gradient(to_left,black_20%,transparent_85%)]">
        <Picture id="cta" sizes="100vw" className="h-full w-full object-cover" />
      </div>
      <div aria-hidden className="grid-drift-inverse absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_70%)]" />
      <QuantumWires count={5} inverse className="[mask-image:linear-gradient(to_left,black,transparent_80%)]" />
      <div className="relative mx-auto flex max-w-[1584px] flex-col gap-8 px-4 py-16 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:py-20">
        <motion.div {...inView} variants={stagger()}>
          <motion.h2 variants={reveal} className="max-w-2xl text-[32px] font-light leading-tight sm:text-[42px]">
            {signedIn ? "Pick up where you left off" : "Explore the full study with a free account"}
          </motion.h2>
          <motion.p variants={reveal} className="mt-4 max-w-xl text-[16px] text-blue-20">
            Run live predictions, inspect the circuit and review every metric. Your prediction history stays private to you.
          </motion.p>
        </motion.div>
        <Link to={primary.to} className="group flex min-h-12 items-center justify-between gap-10 bg-white px-4 text-[14px] text-blue transition-colors duration-[110ms] hover:bg-blue-10 sm:min-w-72">
          {primary.label}
          <ArrowRight className="size-4 transition-transform duration-[240ms] ease-productive group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  const col = (title: string, links: ReactNode) => (
    <div>
      <p className="text-[14px] font-semibold text-text-inverse">{title}</p>
      <ul className="mt-4 space-y-3 text-[14px] text-text-inverse-2">{links}</ul>
    </div>
  );
  const a = "transition-colors duration-[110ms] hover:text-white";
  return (
    <footer className="bg-inverse text-text-inverse">
      <div className="mx-auto max-w-[1584px] px-4 py-14 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div><Logo inverse /><p className="mt-4 max-w-xs text-[14px] leading-relaxed text-text-inverse-2">Quantum CNN with optimized qubit selection for heart-failure outcome prediction.</p></div>
          {col("Learn", <>
            <li><Link className={a} to="/">Overview</Link></li>
            {SITE_PAGES.map((p) => <li key={p.to}><Link className={a} to={p.to}>{p.label}</Link></li>)}
          </>)}
          {col("Platform (sign in)", <>
            <li><Link className={a} to="/app">Dashboard</Link></li>
            <li><Link className={a} to="/app/predict">Live prediction</Link></li>
            <li><Link className={a} to="/app/architecture">Quantum architecture</Link></li>
            <li><Link className={a} to="/app/performance">Model performance</Link></li>
            <li><Link className={a} to="/app/research">Research information</Link></li>
          </>)}
          {col("Data & tools", <>
            <li><a className={a} href="https://archive.ics.uci.edu/dataset/519/heart+failure+clinical+records" target="_blank" rel="noreferrer">UCI Heart Failure Clinical Records</a></li>
            <li><a className={a} href="https://pennylane.ai" target="_blank" rel="noreferrer">PennyLane</a></li>
            <li><a className={a} href="https://pytorch.org" target="_blank" rel="noreferrer">PyTorch</a></li>
            <li><a className={a} href="https://scikit-learn.org" target="_blank" rel="noreferrer">scikit-learn</a></li>
          </>)}
        </div>
        <div className="mt-14 flex flex-col gap-2 border-t border-inverse-3 pt-6 text-[12px] text-text-inverse-2 sm:flex-row sm:justify-between">
          <p>Academic research prototype. Not a medical device and not for clinical decision-making.</p>
          <p>© {new Date().getFullYear()} QHeartNet project</p>
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-text-inverse-2/80">
          Photography via <a className={a} href="https://unsplash.com" target="_blank" rel="noreferrer">Unsplash</a> and{" "}
          <a className={a} href="https://www.pexels.com" target="_blank" rel="noreferrer">Pexels</a>:{" "}
          {Array.from(new Set(Object.values(PHOTOS).map((p) => p.credit))).join(", ")}. People shown are not patients or study participants.
        </p>
      </div>
    </footer>
  );
}

/** Public page frame: header, content, call to action, footer. */
export function SiteShell({ children, cta = true }: { children: ReactNode; cta?: boolean }) {
  return (
    <div className="min-h-dvh bg-bg">
      <Header />
      <main>{children}</main>
      {cta && <Cta />}
      <Footer />
    </div>
  );
}

/** Lead block for the detail pages. */
export function PageLead({ eyebrow, title, children, aside }: { eyebrow: string; title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div aria-hidden className="grid-drift pointer-events-none absolute inset-0 [mask-image:radial-gradient(60%_90%_at_85%_30%,black,transparent_70%)]" />
      <div className="relative mx-auto grid max-w-[1584px] gap-10 px-4 pb-14 pt-10 sm:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:pb-20 lg:pt-16">
        <motion.div variants={stagger(0.07)} initial="hidden" animate="show">
          <motion.nav variants={reveal} aria-label="Breadcrumb" className="text-[14px] text-text-2">
            <Link to="/" className="link">Overview</Link><span className="mx-2 text-text-3">/</span>{eyebrow}
          </motion.nav>
          <motion.h1 variants={reveal} className="mt-6 text-[40px] font-light leading-[1.15] tracking-tight sm:text-[54px]">{title}</motion.h1>
          <motion.div variants={reveal} className="mt-6 max-w-2xl text-[18px] leading-relaxed text-text-2">{children}</motion.div>
        </motion.div>
        {aside && (
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { duration: dur.slow2, delay: 0.2, ease: ease.expressive } }} className="self-end">
            {aside}
          </motion.div>
        )}
      </div>
    </section>
  );
}

/** Two-column content section with a sticky heading. */
export function Section({ id, eyebrow, title, children, tone = "white" }: {
  id?: string; eyebrow: string; title: string; children: ReactNode; tone?: "white" | "layer";
}) {
  return (
    <section id={id} className={`scroll-mt-12 py-16 lg:py-24 ${tone === "layer" ? "bg-layer" : "border-b border-border"}`}>
      <div className="mx-auto grid max-w-[1584px] gap-10 px-4 sm:px-8 lg:grid-cols-4">
        <motion.div {...inView} variants={stagger()} className="lg:sticky lg:top-20 lg:self-start">
          <motion.p variants={reveal} className="text-[14px] text-text-2">{eyebrow}</motion.p>
          <motion.h2 variants={reveal} className="mt-3 text-[28px] font-light leading-tight sm:text-[32px]">{title}</motion.h2>
        </motion.div>
        <motion.div {...inView} variants={stagger(0.06)} className="min-w-0 lg:col-span-3">{children}</motion.div>
      </div>
    </section>
  );
}
