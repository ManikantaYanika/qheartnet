import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { useLocation, useOutlet } from "react-router";

import { dur, ease } from "../../lib/motion";

const TITLES: Record<string, string> = {
  "/": "QHeartNet · Quantum CNN for Heart Failure",
  "/about": "What is QHeartNet · QHeartNet",
  "/how-it-works": "How it works · QHeartNet",
  "/results": "Results · QHeartNet",
  "/dataset": "Dataset · QHeartNet",
  "/responsible-use": "Responsible use · QHeartNet",
  "/login": "Sign in · QHeartNet",
  "/signup": "Create account · QHeartNet",
  "/forgot-password": "Reset password · QHeartNet",
  "/reset-password": "New password · QHeartNet",
  "/app": "Dashboard · QHeartNet",
  "/app/predict": "Live prediction · QHeartNet",
  "/app/history": "My predictions · QHeartNet",
  "/app/architecture": "Quantum Architecture · QHeartNet",
  "/app/performance": "Model Performance · QHeartNet",
  "/app/research": "Research · QHeartNet",
};

function section(path: string) {
  if (path.startsWith("/app")) return "app";
  if (["/login", "/signup", "/forgot-password", "/reset-password"].includes(path)) return "auth";
  return path;
}

/** Top-level shell: a quick cross-fade between site, sign-in and platform. */
export default function RootLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const first = useRef(true);

  useEffect(() => {
    history.scrollRestoration = "manual";
  }, []);

  useEffect(() => {
    document.title = TITLES[location.pathname] ?? "QHeartNet";
    if (first.current) {
      first.current = false;
      return;
    }
    // Move focus to the new page heading for keyboard and screen-reader users.
    const id = setTimeout(() => {
      const h1 = document.querySelector("main h1, h1") as HTMLElement | null;
      if (h1) {
        h1.setAttribute("tabindex", "-1");
        h1.focus({ preventScroll: true });
      }
    }, 400);
    return () => clearTimeout(id);
  }, [location.pathname]);

  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
      <motion.div
        key={section(location.pathname)}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: dur.moderate2, ease: ease.entrance } }}
        exit={{ opacity: 0, transition: { duration: dur.fast2, ease: ease.exit } }}
      >
        {outlet}
      </motion.div>
    </AnimatePresence>
  );
}
