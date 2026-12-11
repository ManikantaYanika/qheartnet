import { timeAgo } from "../../lib/format";
import { useLiveHealth, useTick } from "../../lib/useLiveHealth";

const TEXT = { checking: "Connecting…", online: "Model online", offline: "Server offline", "not-trained": "Model not trained" };

/** Pulsing dot + latency, refreshed every 15 s. */
export function LiveStatus({ inverse = false, detailed = false }: { inverse?: boolean; detailed?: boolean }) {
  const live = useLiveHealth();
  useTick(5000);
  const color = live.state === "online" ? "bg-[#42be65]" : live.state === "checking" ? "bg-warning" : "bg-danger";
  const sub = inverse ? "text-text-inverse-2" : "text-text-2";
  return (
    <span className="inline-flex flex-col" aria-live="polite">
      <span className="inline-flex items-center gap-2">
        <span className="relative flex size-2">
          {live.state === "online" && <span className={`absolute inline-flex size-full animate-ping rounded-full ${color} opacity-60`} />}
          <span className={`relative inline-flex size-2 rounded-full ${color}`} />
        </span>
        <span>{TEXT[live.state]}</span>
        {live.latency !== null && <span className={`font-mono ${sub}`}>{live.latency} ms</span>}
      </span>
      {detailed && live.checkedAt && (
        <span className={`mt-0.5 text-[12px] ${sub}`}>Checked {timeAgo(new Date(live.checkedAt).toISOString())} · every 15 s</span>
      )}
    </span>
  );
}
