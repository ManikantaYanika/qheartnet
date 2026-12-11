import { History, RotateCw } from "lucide-react";
import { motion } from "motion/react";
import { useEffect } from "react";
import { Link } from "react-router";

import { Card, CardTitle } from "../../components/ui/Card";
import { Skeleton } from "../../components/ui/Feedback";
import { Badge } from "../../components/ui/PageHeader";
import { api } from "../../lib/api";
import { timeAgo } from "../../lib/format";
import { useApi } from "../../lib/useApi";
import { useTick } from "../../lib/useLiveHealth";

export function HistoryList({ refreshKey = 0 }: { refreshKey?: number }) {
  const { data, error, loading, reload } = useApi(`history-${refreshKey}`, () => api.history(8), { cached: false });
  useTick(10000);
  // Auto-refresh so predictions made in another tab or device appear without reloading.
  useEffect(() => {
    const id = setInterval(() => { if (document.visibilityState === "visible") void reload(); }, 20000);
    return () => clearInterval(id);
  }, [reload]);

  return (
    <Card>
      <CardTitle
        icon={<History className="size-4" />}
        title="Your recent predictions"
        hint="Only visible to your account · refreshes every 20 s. Anonymous clinical values, no identifiers."
        action={
          <span className="flex items-center">
            <Link to="/app/history" className="link mr-2 hidden text-[14px] sm:inline">View all</Link>
            <button type="button" onClick={reload} aria-label="Refresh history"
              className="grid size-10 place-items-center text-text transition-colors duration-[110ms] hover:bg-layer-hover">
              <RotateCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </span>
        }
      />
      {error ? (
        <p className="text-[14px] text-text-2">{/not configured/i.test(error.message) ? "History storage is not connected in this environment. Predictions still run normally." : error.message}</p>
      ) : !data ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>
      ) : data.length === 0 ? (
        <p className="text-[14px] text-text-2">No predictions yet. Run one from the Prediction page.</p>
      ) : (
        <ul className="divide-y divide-border">
          {data.map((h, i) => (
            <motion.li key={h.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-[14px]">
              <Badge tone={h.prediction ? "risk" : "safe"}>{h.prediction ? "Death recorded" : "Survival"}</Badge>
              {h.label && <span className="font-semibold">{h.label}</span>}
              <span className="font-mono tabular-nums text-text">{h.score.toFixed(3)}</span>
              <span className="text-[12px] text-text-2">
                Age {h.inputs.age} · EF {h.inputs.ejection_fraction}% · SCr {h.inputs.serum_creatinine}
              </span>
              <span className="ml-auto text-[12px] text-text-3">{timeAgo(h.created_at)}</span>
            </motion.li>
          ))}
        </ul>
      )}
    </Card>
  );
}
