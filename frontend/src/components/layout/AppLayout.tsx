import { ChevronDown, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useServerWaking } from "../../lib/serverWake";
import { Link, NavLink, useLocation, useNavigate, useOutlet } from "react-router";

import { displayName, useAuth } from "../../lib/auth";
import { dur, ease } from "../../lib/motion";
import { LiveStatus } from "../ui/LiveStatus";
import { Logo } from "./Logo";
import { NAV, NAV_GROUPS } from "./nav";

function NavLinks({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean }) {
  return (
    <nav className="flex flex-col gap-4" aria-label="Platform">
      {NAV_GROUPS.map((group) => (
        <div key={group}>
          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="px-4 pb-1 text-[12px] tracking-[0.32px] text-text-3">{group}</motion.p>
            )}
          </AnimatePresence>
          {NAV.filter((n) => n.group === group).map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/app"}
              onClick={onNavigate}
              aria-label={collapsed ? label : undefined}
              className={({ isActive }) =>
                `group/nav relative flex min-h-10 items-center gap-3 px-4 text-[14px] transition-colors duration-[110ms] ease-productive ${
                  isActive ? "bg-layer-2 font-semibold text-text" : "text-text-2 hover:bg-layer-hover hover:text-text"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span layoutId="nav-indicator" className="absolute inset-y-0 left-0 w-[3px] bg-blue"
                      transition={{ duration: dur.moderate2, ease: ease.productive }} />
                  )}
                  <Icon className={`size-4 shrink-0 transition-transform duration-[240ms] ease-productive group-hover/nav:scale-110 ${isActive ? "text-blue" : ""}`} strokeWidth={1.75} />
                  {!collapsed && <span className="truncate">{label}</span>}
                  {collapsed && (
                    <span role="tooltip" className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap bg-inverse-3 px-3 py-1.5 text-[12px] font-normal text-white opacity-0 shadow-lg transition-opacity duration-[110ms] group-hover/nav:opacity-100">
                      {label}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

function UserCard({ collapsed = false }: { collapsed?: boolean }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const name = displayName(user);
  return (
    <div className={`flex items-center gap-3 border-t border-border py-3 ${collapsed ? "justify-center px-2" : "px-4"}`}>
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blue text-[13px] font-semibold uppercase text-white" title={name}>
        {name.charAt(0)}
      </span>
      {!collapsed && (
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold">{name}</p>
            <p className="truncate text-[12px] text-text-2">{user?.email}</p>
          </div>
          <button type="button" aria-label="Sign out" title="Sign out"
              onClick={async () => { await signOut(); navigate("/", { replace: true }); }}
              className="grid size-8 shrink-0 place-items-center text-text-2 transition-colors duration-[110ms] hover:bg-layer-hover hover:text-danger">
              <LogOut className="size-4" />
            </button>
        </>
      )}
    </div>
  );
}

function ModelStatus() {
  return (
    <div className="border-t border-border px-4 py-4">
      <p className="mb-1 text-[12px] text-text-3">Model server · live</p>
      <div className="text-[14px]"><LiveStatus detailed /></div>
    </div>
  );
}

function UserMenu() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const name = displayName(user);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative h-full">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex h-full items-center gap-2 px-3 text-[14px] text-text-inverse transition-colors duration-[110ms] hover:bg-inverse-3 sm:px-4 ${open ? "bg-inverse-3" : ""}`}
      >
        <span className="grid size-7 place-items-center rounded-full bg-blue text-[12px] font-semibold uppercase text-white">
          {name.charAt(0)}
        </span>
        <span className="hidden max-w-40 truncate sm:inline">{name}</span>
        <ChevronDown className={`size-4 transition-transform duration-[110ms] ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: { duration: dur.fast2, ease: ease.entrance } }}
            exit={{ opacity: 0, transition: { duration: dur.fast1, ease: ease.exit } }}
            className="absolute right-0 top-full w-72 bg-inverse-2 text-text-inverse shadow-[0_2px_6px_rgb(0_0_0/0.3)]"
          >
            <div className="border-b border-inverse-3 px-4 py-4">
              <p className="text-[14px] font-semibold">{name}</p>
              <p className="mt-0.5 truncate text-[12px] text-text-inverse-2">
                {user?.email}
              </p>
            </div>
            <Link role="menuitem" to="/app/history" className="flex min-h-10 items-center px-4 text-[14px] hover:bg-inverse-3" onClick={() => setOpen(false)}>
              My predictions
            </Link>
            <button
                role="menuitem"
                type="button"
                onClick={async () => {
                  await signOut();
                  navigate("/", { replace: true });
                }}
                className="flex min-h-10 w-full items-center justify-between px-4 text-left text-[14px] hover:bg-inverse-3"
              >
                Sign out <LogOut className="size-4" />
              </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AppLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const waking = useServerWaking();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("qh-nav-collapsed") === "1");

  useEffect(() => {
    localStorage.setItem("qh-nav-collapsed", collapsed ? "1" : "0");
  }, [collapsed]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const current = NAV.find((n) => (n.to === "/app" ? location.pathname === "/app" : location.pathname.startsWith(n.to)));

  return (
    <div className="min-h-dvh bg-bg">
      {/* Shell header */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-12 items-center border-b border-inverse-3 bg-inverse">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="grid size-12 place-items-center text-text-inverse hover:bg-inverse-3 lg:hidden"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <div className="pl-2 pr-6 lg:pl-4">
          <Logo to="/app" inverse product="Platform" />
        </div>
        <nav className="hidden h-full items-center border-l border-inverse-3 md:flex" aria-label="Quick links">
          {NAV.slice(1, 3).map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `flex h-full items-center px-4 text-[14px] transition-colors duration-[110ms] hover:bg-inverse-3 ${
                  isActive ? "text-white shadow-[inset_0_-3px_0_#0f62fe]" : "text-text-inverse-2 hover:text-white"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex h-full items-center">
          <UserMenu />
        </div>
      </header>

      {/* Desktop side nav */}
      <motion.aside
        animate={{ width: collapsed ? 64 : 256 }}
        transition={{ duration: dur.moderate2, ease: ease.productive }}
        className="fixed bottom-0 left-0 top-12 z-30 hidden flex-col border-r border-border bg-layer pt-4 lg:flex"
      >
        <NavLinks collapsed={collapsed} />
        <div className="mt-auto">
          {!collapsed && <ModelStatus />}
          <UserCard collapsed={collapsed} />
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            className={`flex h-10 w-full items-center gap-3 border-t border-border text-[12px] text-text-2 transition-colors duration-[110ms] hover:bg-layer-hover hover:text-text ${collapsed ? "justify-center" : "px-4"}`}
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <><PanelLeftClose className="size-4" /> Collapse menu</>}
          </button>
        </div>
      </motion.aside>

      {/* Mobile side nav */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 top-12 z-30 bg-[#161616]/50 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="fixed bottom-0 left-0 top-12 z-40 flex w-72 max-w-[85%] flex-col bg-layer pt-4 lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0, transition: { duration: dur.moderate2, ease: ease.entrance } }}
              exit={{ x: "-100%", transition: { duration: dur.moderate1, ease: ease.exit } }}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
            >
              <NavLinks onNavigate={() => setOpen(false)} />
              <div className="mt-auto"><ModelStatus /><UserCard /></div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className={`pt-12 transition-[padding] duration-[240ms] ease-productive ${collapsed ? "lg:pl-16" : "lg:pl-64"}`}>
        <div className="mx-auto max-w-[1312px] px-4 pb-20 pt-6 sm:px-8 lg:pt-8">
          {current && (
            <nav aria-label="Breadcrumb" className="mb-6 text-[14px] text-text-2">
              <Link to="/app" className="link">Platform</Link>
              <span className="mx-2 text-text-3">/</span>
              <span>{current.label}</span>
            </nav>
          )}
          <AnimatePresence>
            {waking && (
              <motion.div role="status" aria-live="polite"
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className="mb-6 overflow-hidden border-l-[3px] border-l-blue bg-layer">
                <p className="px-4 py-3 text-[14px] text-text">
                  <span className="font-semibold">Waking the model server.</span>{" "}
                  <span className="text-text-2">The free host sleeps when idle, so the first request can take up to a minute. Your page will load by itself.</span>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
            <motion.main
              key={location.pathname}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: dur.moderate2, ease: ease.entrance } }}
              exit={{ opacity: 0, transition: { duration: dur.fast2, ease: ease.exit } }}
            >
              {outlet}
            </motion.main>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
