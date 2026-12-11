import { AlertTriangle, Atom, HeartPulse, Info, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { Card } from "../../components/ui/Card";
import { Skeleton } from "../../components/ui/Feedback";
import { Badge } from "../../components/ui/PageHeader";
import type { Prediction } from "../../lib/types";

function Gauge({ score, threshold }: { score: number; threshold: number }) {
  const reduce = useReducedMotion();
  const r = 70;
  const arc = Math.PI * r;
  const color = score >= threshold ? "#da1e28" : "#24a148";
  const tAngle = Math.PI * (1 - threshold);
  const tx = 90 + r * Math.cos(tAngle);
  const ty = 90 - r * Math.sin(tAngle);
  return (
    <svg viewBox="0 0 180 104" className="mx-auto w-full max-w-[260px]" aria-hidden>
      <path d="M 20 90 A 70 70 0 0 1 160 90" fill="none" stroke="#e0e0e0" strokeWidth={12} />
      <motion.path
        d="M 20 90 A 70 70 0 0 1 160 90" fill="none" stroke={color} strokeWidth={12}
        strokeDasharray={arc}
        initial={{ strokeDashoffset: arc }}
        animate={{ strokeDashoffset: arc * (1 - score) }}
        transition={{ duration: reduce ? 0 : 0.9, ease: [0.4, 0.14, 0.3, 1] }}
      />
      <line x1={90 + (r - 10) * Math.cos(tAngle)} y1={90 - (r - 10) * Math.sin(tAngle)} x2={tx + 10 * Math.cos(tAngle)} y2={ty - 10 * Math.sin(tAngle)}
        stroke="#161616" strokeWidth={2} />
    </svg>
  );
}

export function ResultPanel({ result, loading, preview = false, updating = false }: {
  result: Prediction | null; loading: boolean; preview?: boolean; updating?: boolean;
}) {
  if (loading && !result) {
    return (
      <Card>
        <Skeleton className="mx-auto h-28 w-56" />
        <Skeleton className="mt-4 h-6 w-48" />
        <Skeleton className="mt-6 h-40" />
      </Card>
    );
  }

  if (!result) {
    return (
      <Card tone="layer">
        <div className="flex flex-col items-center py-8 text-center">
          <span className="relative grid size-16 place-items-center">
            <span className="grid size-14 place-items-center bg-blue-10 text-blue">
              <Atom className="size-6" strokeWidth={1.5} />
            </span>
          </span>
          <p className="mt-5 font-semibold">Awaiting patient data</p>
          <p className="mt-1.5 max-w-xs text-[14px] leading-relaxed text-text-2">
            Fill in the form and run the model. The result, the qubit encoding and the circuit measurements appear here.
          </p>
        </div>
      </Card>
    );
  }

  const high = result.prediction === 1;
  return (
    <AnimatePresence mode="wait">
      <motion.div key={preview ? "live" : result.record_id ?? `saved-${result.score}`} initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.4, 0.14, 0.3, 1] }}>
        <Card className={`border-t-[3px] ${high ? "border-t-danger" : "border-t-success"}`}>
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-[14px] text-text-2">
              {preview ? "Live preview" : "Saved prediction"}
              {updating && <span className="size-3 animate-spin rounded-full border-2 border-layer-2 border-t-blue" aria-label="Updating" />}
            </p>
            <Badge tone={preview ? "safe" : "blue"}><Atom className="size-3" /> {preview ? "Live · not saved" : "Hybrid QCNN"}</Badge>
          </div>

          <div className="relative mt-2 pb-7">
            <Gauge score={result.score} threshold={result.threshold} />
            <div className="absolute inset-x-0 bottom-0 text-center">
              <p className="text-[42px] font-light leading-none tabular-nums">{result.score.toFixed(3)}</p>
              <p className="mt-1 text-[12px] text-text-2">
                {result.show_confidence ? "Calibrated probability" : "Model score (not a calibrated probability)"}
              </p>
            </div>
          </div>

          <div className={`mt-5 flex items-center gap-3 border-l-[3px] px-4 py-3 ${high ? "border-danger bg-danger-10" : "border-success bg-success-10"}`}>
            {high ? <HeartPulse className="size-5 shrink-0 text-danger" /> : <ShieldCheck className="size-5 shrink-0 text-success" />}
            <div>
              <p className={`text-[14px] font-semibold ${high ? "text-danger" : "text-success"}`}>{result.label}</p>
              <p className="text-[12px] text-text-2">Decision threshold {result.threshold} · score {high ? "≥" : "<"} threshold</p>
            </div>
          </div>

          {result.warnings.length > 0 && (
            <div className="mt-3 space-y-2">
              {result.warnings.map((w) => (
                <p key={w} className="flex gap-2 border-l-[3px] border-warning bg-warning-10 px-3 py-2 text-[12px] text-text-2">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-[#8e6a00]" /> {w}
                </p>
              ))}
            </div>
          )}

          <div className="mt-6">
            <p className="mb-3 text-[14px] font-semibold text-text">Qubit encoding</p>
            <ul className="space-y-2.5">
              {result.qubits.map((q, i) => (
                <li key={q.qubit}>
                  <div className="mb-1 flex justify-between text-[12px]">
                    <span className="text-text-2"><span className="mr-1.5 font-mono text-blue">q{q.qubit}</span>{q.label}</span>
                    <span className="font-mono tabular-nums text-text-3">RY({q.angle.toFixed(2)})</span>
                  </div>
                  <div className="h-1 overflow-hidden bg-layer-2">
                    <motion.div className="h-full bg-blue"
                      initial={{ width: 0 }} animate={{ width: `${(q.angle / Math.PI) * 100}%` }}
                      transition={{ duration: 0.7, delay: 0.15 + i * 0.07, ease: [0.4, 0.14, 0.3, 1] }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-px">
            {result.measurements.map((m, i) => (
              <div key={i} className="bg-layer px-3 py-3">
                <p className="text-[12px] text-text-2">⟨Z⟩ readout {i + 1}</p>
                <p className="font-mono text-[14px] tabular-nums text-text">{m >= 0 ? "+" : ""}{m.toFixed(4)}</p>
              </div>
            ))}
          </div>

          <p className="mt-5 flex gap-2 text-[12px] leading-relaxed text-text-2">
            <Info className="mt-0.5 size-3.5 shrink-0" /> {result.disclaimer}
          </p>
          <p className="mt-2 font-mono text-[11px] text-text-3">
            {result.model_version}{result.inference_ms ? ` · inference ${result.inference_ms} ms` : ""}{result.record_id ? " · saved to your history" : " · not stored"}
          </p>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}
