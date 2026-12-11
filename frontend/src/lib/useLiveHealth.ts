import { useEffect, useState } from "react";

import { api } from "./api";
import type { Health } from "./types";

export type LiveHealth = {
  state: "checking" | "online" | "offline" | "not-trained";
  latency: number | null;
  checkedAt: number | null;
  health: Health | null;
};

/** Pings the API every `interval` ms and measures the round-trip time. */
export function useLiveHealth(interval = 15000): LiveHealth {
  const [live, setLive] = useState<LiveHealth>({ state: "checking", latency: null, checkedAt: null, health: null });

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      const t0 = performance.now();
      try {
        const h = await api.health();
        if (cancelled) return;
        setLive({ state: h.model_ready ? "online" : "not-trained", latency: Math.round(performance.now() - t0), checkedAt: Date.now(), health: h });
      } catch {
        if (!cancelled) setLive((l) => ({ ...l, state: "offline", latency: null, checkedAt: Date.now() }));
      }
    };
    void check();
    const id = setInterval(() => { if (document.visibilityState === "visible") void check(); }, interval);
    return () => { cancelled = true; clearInterval(id); };
  }, [interval]);

  return live;
}

/** Re-renders every `ms` so relative times ("12s ago") stay current. */
export function useTick(ms = 5000) {
  const [, set] = useState(0);
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
}
