import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef, type ReactNode } from "react";
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

import { MODEL_COLOR, SHORT_MODEL, num, pct } from "../../lib/format";
import type { ModelResult } from "../../lib/types";

const axis = { stroke: "transparent", tick: { fill: "#525252", fontSize: 12 }, tickLine: false } as const;

/** Mounts its chart only once visible, so chart entrance animations play on screen. */
export function InViewChart({ height, children }: { height: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  return (
    <div ref={ref} style={{ height }} className="w-full">
      {inView && <ResponsiveContainer width="100%" height="100%">{children as never}</ResponsiveContainer>}
    </div>
  );
}

function TooltipBox({ active, payload, label, fmt }: {
  active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string | number;
  fmt?: (v: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-inverse-3 px-3 py-2 text-[12px] text-text-inverse shadow-[0_2px_6px_rgb(0_0_0/0.2)]">
      {label !== undefined && <p className="mb-1 text-text-inverse-2">{label}</p>}
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2">
          <span className="size-2" style={{ background: p.color }} />
          <span className="text-text-inverse-2">{p.name}</span>
          <span className="ml-auto font-mono tabular-nums">{fmt ? fmt(p.value) : p.value}</span>
        </p>
      ))}
    </div>
  );
}

export function RocChart({ models, ids }: { models: Record<string, ModelResult>; ids: string[] }) {
  const reduce = useReducedMotion();
  return (
    <InViewChart height={320}>
      <LineChart margin={{ top: 8, right: 12, bottom: 18, left: -8 }}>
        <CartesianGrid stroke="var(--chart-grid)" />
        <XAxis type="number" dataKey="fpr" domain={[0, 1]} {...axis} tickCount={6}
          label={{ value: "False positive rate", position: "insideBottom", offset: -10, fill: "#525252", fontSize: 12 }} />
        <YAxis type="number" dataKey="tpr" domain={[0, 1]} {...axis} tickCount={6}
          label={{ value: "True positive rate", angle: -90, position: "insideLeft", offset: 18, fill: "#525252", fontSize: 12 }} />
        <Tooltip content={<TooltipBox fmt={(v) => num(v, 2)} />} cursor={{ stroke: "#8d8d8d" }} />
        <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} iconType="plainline" verticalAlign="bottom" />
        <Line data={[{ fpr: 0, tpr: 0 }, { fpr: 1, tpr: 1 }]} dataKey="tpr" name="Chance"
          stroke="#a8a8a8" strokeDasharray="4 4" dot={false} isAnimationActive={false} legendType="none" />
        {ids.map((id, i) => (
          <Line key={id} data={models[id].roc_curve} dataKey="tpr"
            name={`${SHORT_MODEL[id]} (AUC ${num(models[id].oof_metrics.roc_auc, 2)})`}
            stroke={MODEL_COLOR[id]} strokeWidth={id === "qcnn" ? 2.5 : 1.75} dot={false} type="linear"
            isAnimationActive={!reduce} animationDuration={900} animationBegin={i * 120} />
        ))}
      </LineChart>
    </InViewChart>
  );
}

export function ComparisonChart({ models, ids, metric }: {
  models: Record<string, ModelResult>; ids: string[]; metric: keyof ModelResult["cv"];
}) {
  const reduce = useReducedMotion();
  const data = ids.map((id) => ({
    name: SHORT_MODEL[id],
    id,
    value: models[id].cv[metric].mean,
    std: models[id].cv[metric].std,
  }));
  return (
    <InViewChart height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="name" {...axis} interval={0} />
        <YAxis domain={[0, 1]} {...axis} tickCount={6} />
        <Tooltip content={<TooltipBox fmt={(v) => num(v, 3)} />} cursor={{ fill: "rgb(22 22 22 / 0.04)" }} />
        <Bar dataKey="value" name="Mean (5-fold CV)" radius={0} isAnimationActive={!reduce} animationDuration={700}
          shape={(props: unknown) => {
            const p = props as { x: number; y: number; width: number; height: number; payload: { id: string } };
            return (
              <rect x={p.x} y={p.y} width={p.width} height={Math.max(p.height, 0)}
                fill={MODEL_COLOR[p.payload.id]} fillOpacity={p.payload.id === "qcnn" ? 1 : 0.7} />
            );
          }} />
      </BarChart>
    </InViewChart>
  );
}

export function ConvergenceChart({ history }: { history: number[] }) {
  const reduce = useReducedMotion();
  const data = history.map((v, i) => ({ iteration: i + 1, fitness: v }));
  return (
    <InViewChart height={200}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="iteration" {...axis} />
        <YAxis {...axis} domain={["auto", "auto"]} tickFormatter={(v: number) => v.toFixed(3)} width={56} />
        <Tooltip content={<TooltipBox fmt={(v) => num(v, 4)} />} labelFormatter={(l) => `Iteration ${l}`} />
        <Line dataKey="fitness" name="Best fitness" stroke="var(--chart-1)" strokeWidth={2} dot={false}
          type="stepAfter" isAnimationActive={!reduce} animationDuration={1000} />
      </LineChart>
    </InViewChart>
  );
}

export function ConfusionMatrix({ cm }: { cm: ModelResult["confusion_matrix"] }) {
  const total = cm.tn + cm.fp + cm.fn + cm.tp;
  const cells = [
    { key: "tn", label: "True negative", sub: "Survived, predicted survival", v: cm.tn, good: true },
    { key: "fp", label: "False positive", sub: "Survived, predicted death", v: cm.fp, good: false },
    { key: "fn", label: "Missed deaths", sub: "Died, predicted survival", v: cm.fn, good: false },
    { key: "tp", label: "True positive", sub: "Died, predicted death", v: cm.tp, good: true },
  ];
  return (
    <div>
      <div className="mb-2 grid grid-cols-[auto_1fr_1fr] gap-2 text-[12px] text-text-2">
        <span className="w-14" />
        <span className="text-center">Pred. survival</span>
        <span className="text-center">Pred. death</span>
      </div>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-px">
        {cells.map((c, i) => (
          <FragmentRow key={c.key} showLabel={i % 2 === 0} rowLabel={i < 2 ? "Survived" : "Died"}>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.35 }}
              className={`p-3 sm:p-4 ${c.key === "fn" ? "shadow-[inset_0_0_0_2px_#da1e28]" : ""}`}
              style={{ background: `rgb(15 98 254 / ${0.06 + (c.v / total) * 0.5})` }}
            >
              <p className="text-[28px] font-light tabular-nums text-text">{c.v}</p>
              <p className={`mt-1 text-[12px] font-semibold ${c.key === "fn" ? "text-danger" : "text-text"}`}>{c.label}</p>
              <p className="mt-0.5 hidden text-[12px] text-text-2 sm:block">{c.sub} · {pct(c.v / total)}</p>
            </motion.div>
          </FragmentRow>
        ))}
      </div>
    </div>
  );
}

function FragmentRow({ showLabel, rowLabel, children }: { showLabel: boolean; rowLabel: string; children: ReactNode }) {
  return (
    <>
      {showLabel && (
        <span className="flex w-16 items-center pr-2 text-[12px] text-text-2">{rowLabel}</span>
      )}
      {children}
    </>
  );
}
