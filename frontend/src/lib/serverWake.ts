import { useSyncExternalStore } from "react";

/**
 * The API runs on a free host that sleeps when idle, so the first request after a quiet period can
 * take up to a minute. This tiny store lets the UI say so instead of looking broken.
 */
let waking = false;
const listeners = new Set<() => void>();

export function setWaking(value: boolean) {
  if (waking === value) return;
  waking = value;
  listeners.forEach((l) => l());
}

export function useServerWaking() {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => waking,
    () => false,
  );
}
