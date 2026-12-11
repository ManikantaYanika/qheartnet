import { motion, useReducedMotion } from "motion/react";

import { MODEL_COLOR } from "../../lib/format";
import { ease } from "../../lib/motion";
import type { Architecture, Metrics } from "../../lib/types";

/* ---------------- Live product preview (real artifacts only) ---------------- */

function rocPath(points: { fpr: number; tpr: number }[], w: number, h: number) {
  return points.map((p, i) => `${i ? "L" : "M"}${(p.fpr * w).toFixed(1)},${(h - p.tpr * h).toFixed(1)}`).join(" ");
}

export function MiniRoc({ metrics }: { metrics: Metrics }) {
  const reduce = useReducedMotion();
  const W = 220, H = 140;
  const ids = ["qcnn", "rf_all", "logreg_all"];
  return (
    <svg viewBox={`-4 -4 ${W + 8} ${H + 8}`} className="h-auto w-full" aria-label="ROC curves from cross-validation">
      {[0.25, 0.5, 0.75].map((t) => (
        <g key={t}>
          <line x1={t * W} x2={t * W} y1={0} y2={H} stroke="#e0e0e0" />
          <line y1={t * H} y2={t * H} x1={0} x2={W} stroke="#e0e0e0" />
        </g>
      ))}
      <rect width={W} height={H} fill="none" stroke="#c6c6c6" />
      <line x1={0} y1={H} x2={W} y2={0} stroke="#a8a8a8" strokeDasharray="3 4" />
      {ids.map((id, i) => (
        <motion.path key={id} d={rocPath(metrics.models[id].roc_curve, W, H)} fill="none"
          stroke={MODEL_COLOR[id]} strokeWidth={id === "qcnn" ? 2.25 : 1.5} opacity={id === "qcnn" ? 1 : 0.75}
          initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, delay: 0.6 + i * 0.2, ease: ease.expressive }} />
      ))}
    </svg>
  );
}

export function MiniCircuit({ arch, compact = false }: { arch: Architecture; compact?: boolean }) {
  const reduce = useReducedMotion();
  const n = arch.n_qubits;
  const gap = compact ? 26 : 44;
  const left = compact ? 34 : 150;
  const col = compact ? 34 : 64;
  const cols: { kind: "enc" | "conv" | "pool" | "m"; pairs?: [number, number][] }[] = [{ kind: "enc" }];
  arch.layers.forEach((l) => {
    cols.push({ kind: "conv", pairs: l.conv });
    cols.push({ kind: "pool", pairs: l.pool });
  });
  cols.push({ kind: "m" });
  const W = left + cols.length * col + 12;
  const H = (n - 1) * gap + 36;
  const y = (q: number) => 18 + q * gap;
  const x = (i: number) => left + i * col + col / 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-label={`${n}-qubit QCNN circuit structure`}>
      {arch.qubit_map.map((q) => (
        <g key={q.qubit}>
          <text x={0} y={y(q.qubit) + 4} fontSize={compact ? 9 : 12} className="fill-text-2 font-mono">
            {compact ? `q${q.qubit}` : q.label.length > 20 ? `${q.label.slice(0, 19)}…` : q.label}
          </text>
          <motion.line x1={left} x2={W - 12} y1={y(q.qubit)} y2={y(q.qubit)} stroke="#8d8d8d"
            initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, delay: 0.3 + q.qubit * 0.05 }} />
        </g>
      ))}
      {cols.map((c, i) => (
        <motion.g key={i} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 + i * 0.08, duration: 0.3 }}>
          {c.kind === "enc" && Array.from({ length: n }, (_, q) => (
            <rect key={q} x={x(i) - col * 0.32} y={y(q) - (compact ? 7 : 11)} width={col * 0.64} height={compact ? 14 : 22} fill="#fff" stroke="#161616" />
          ))}
          {c.kind === "conv" && c.pairs!.map(([a, b], k) => (
            <rect key={k} x={x(i) - col * 0.3 + (k % 2) * 4} y={y(a) - (compact ? 8 : 12)} width={col * 0.6} height={y(b) - y(a) + (compact ? 16 : 24)} fill="#d0e2ff" stroke="#0f62fe" />
          ))}
          {c.kind === "pool" && c.pairs!.map(([s, t], k) => (
            <g key={k}>
              <line x1={x(i)} x2={x(i)} y1={y(s)} y2={y(t)} stroke="#8a3ffc" strokeWidth={1.5} />
              <circle cx={x(i)} cy={y(s)} r={compact ? 3 : 4} fill="#8a3ffc" />
              <rect x={x(i) - col * 0.22} y={y(t) - (compact ? 7 : 10)} width={col * 0.44} height={compact ? 14 : 20} fill="#e8daff" stroke="#8a3ffc" />
            </g>
          ))}
          {c.kind === "m" && arch.readout_qubits.map((q) => (
            <rect key={q} x={x(i) - col * 0.25} y={y(q) - (compact ? 7 : 11)} width={col * 0.5} height={compact ? 14 : 22} fill="#161616" />
          ))}
        </motion.g>
      ))}
    </svg>
  );
}

