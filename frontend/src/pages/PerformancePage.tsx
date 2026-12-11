import { BarChart3, Gauge, Grid2x2, Info, LineChart as LineIcon, Table2 } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";

import { ComparisonChart, ConfusionMatrix, RocChart } from "../components/charts/Charts";
import { Card, CardTitle } from "../components/ui/Card";
import { ErrorState, Notice, PageSkeleton } from "../components/ui/Feedback";
import { Badge, PageHeader, RevealGroup } from "../components/ui/PageHeader";
import { api } from "../lib/api";
import { METRIC_LABELS, MODEL_COLOR, SHORT_MODEL, num } from "../lib/format";
import type { MetricKey } from "../lib/types";
import { useApi } from "../lib/useApi";

const ALL = ["qcnn", "logreg_all", "rf_all", "mlp_all"];
const SEL = ["qcnn", "logreg_sel", "rf_sel", "mlp_sel"];
const METRICS: MetricKey[] = ["accuracy", "precision", "recall", "f1", "roc_auc"];

function Segmented<T extends string>({ value, options, onChange, id }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; id: string;
}) {
  return (
    <div className="inline-flex border border-inverse">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={`relative h-10 px-4 text-[14px] transition-colors duration-[110ms] ${value === o.value ? "text-white" : "text-text-2 hover:bg-layer-hover hover:text-text"}`}>
          {value === o.value && (
            <motion.span layoutId={`seg-${id}`} className="absolute inset-0 bg-inverse"
              transition={{ duration: 0.11, ease: [0.2, 0, 0.38, 0.9] }} />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export default function PerformancePage() {
  const { data, error, reload } = useApi("metrics", api.metrics);
  const [featureSet, setFeatureSet] = useState<"all" | "sel">("all");
  const [metric, setMetric] = useState<MetricKey>("roc_auc");
  const [cmModel, setCmModel] = useState("qcnn");

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <PageSkeleton />;

  const ids = featureSet === "all" ? ALL : SEL;
  const m = data.models;
  const best = (k: MetricKey) => Math.max(...ids.map((id) => m[id].cv[k].mean));

  return (
    <>
      <PageHeader
        eyebrow="Module 4"
        title="Model performance"
        description={`All numbers are computed by the training pipeline with stratified ${data.meta.n_folds}-fold cross-validation. Nothing on this page is hardcoded.`}
        actions={
          <Segmented id="features" value={featureSet} onChange={setFeatureSet}
            options={[{ value: "all", label: "Baselines: all 11 features" }, { value: "sel", label: "Baselines: CSO features" }]} />
        }
      />

      {data.meta.quick_mode && (
        <div className="mb-4"><Notice tone="warn" icon={<Info className="size-4" />}>These results come from a quick smoke-test run, not the full experiment.</Notice></div>
      )}

      <RevealGroup className="grid gap-px sm:grid-cols-2 xl:grid-cols-5">
        {METRICS.map((k) => {
          const q = m.qcnn.cv[k];
          return (
            <Card key={k} tone="layer" interactive>
              <p className="text-[14px] text-text-2">{METRIC_LABELS[k]}</p>
              <p className="mt-6 text-[36px] font-light leading-none tabular-nums">{num(q.mean, 3)}</p>
              <p className="mt-1 text-[12px] text-text-3">± {num(q.std, 3)} · QCNN</p>
              <p className="mt-3 text-[12px] text-text-2">Best of shown models: <span className="font-mono text-text-2">{num(best(k), 3)}</span></p>
            </Card>
          );
        })}
      </RevealGroup>

      <RevealGroup className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={<BarChart3 className="size-4" />} title="Model comparison" hint="Mean across CV folds."
            action={
              <select value={metric} onChange={(e) => setMetric(e.target.value as MetricKey)} aria-label="Metric"
                className="h-8 border-0 border-b border-border-strong bg-field px-3 text-[14px] text-text outline-none focus:outline-2 focus:-outline-offset-2 focus:outline-blue">
                {METRICS.map((k) => <option key={k} value={k}>{METRIC_LABELS[k]}</option>)}
              </select>
            } />
          <ComparisonChart key={`${featureSet}-${metric}`} models={m} ids={ids} metric={metric} />
        </Card>
        <Card>
          <CardTitle icon={<LineIcon className="size-4" />} title="ROC curves" hint="Out-of-fold predictions pooled across all folds." />
          <RocChart key={featureSet} models={m} ids={ids} />
        </Card>
      </RevealGroup>

      <RevealGroup className="mt-8">
        <Card>
          <CardTitle icon={<Table2 className="size-4" />} title="Full results" hint="Mean ± standard deviation over folds. Fit time is per fold on CPU." />
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[760px] text-[14px]">
              <thead>
                <tr className="bg-layer-2 text-left text-[14px] text-text">
                  <th className="h-12 px-4 font-semibold">Model</th>
                  {METRICS.map((k) => <th key={k} className="pb-2.5 text-right font-medium">{METRIC_LABELS[k]}</th>)}
                  <th className="h-12 px-4 text-right font-semibold">Brier</th>
                  <th className="h-12 px-4 text-right font-semibold">Fit time</th>
                </tr>
              </thead>
              <tbody>
                {ids.map((id) => (
                  <tr key={id} className={`border-b border-border transition-colors hover:bg-layer ${id === "qcnn" ? "bg-blue-10" : ""}`}>
                    <td className="h-12 px-4">
                      <span className="flex items-center gap-2">
                        <span className="size-2.5" style={{ background: MODEL_COLOR[id] }} />
                        <span className="text-text">{SHORT_MODEL[id]}</span>
                        <span className="text-[12px] text-text-3">{m[id].features === "cso" ? "CSO features" : "all features"}</span>
                      </span>
                    </td>
                    {METRICS.map((k) => {
                      const isBest = Math.abs(m[id].cv[k].mean - best(k)) < 1e-9;
                      return (
                        <td key={k} className="h-12 px-4 text-right font-mono tabular-nums">
                          <span className={isBest ? "font-semibold text-text" : "text-text-2"}>{num(m[id].cv[k].mean, 3)}</span>
                          <span className="ml-1 text-[11px] text-text-3">±{num(m[id].cv[k].std, 3)}</span>
                        </td>
                      );
                    })}
                    <td className="h-12 px-4 text-right font-mono tabular-nums text-text-2">{num(m[id].cv.brier.mean, 3)}</td>
                    <td className="h-12 px-4 text-right font-mono tabular-nums text-text-3">{m[id].mean_fit_seconds.toFixed(2)}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </RevealGroup>

      <RevealGroup className="mt-8 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle icon={<Grid2x2 className="size-4" />} title="Confusion matrix" hint="Out-of-fold predictions at threshold 0.5."
            action={
              <select value={cmModel} onChange={(e) => setCmModel(e.target.value)} aria-label="Model"
                className="h-8 border-0 border-b border-border-strong bg-field px-3 text-[14px] text-text outline-none focus:outline-2 focus:-outline-offset-2 focus:outline-blue">
                {ids.map((id) => <option key={id} value={id}>{SHORT_MODEL[id]}</option>)}
              </select>
            } />
          <ConfusionMatrix key={cmModel} cm={m[ids.includes(cmModel) ? cmModel : "qcnn"].confusion_matrix} />
        </Card>
        <Card className="lg:col-span-2">
          <CardTitle icon={<Gauge className="size-4" />} title="Calibration check"
            action={<Badge tone={data.calibration.show_confidence ? "safe" : "caution"}>{data.calibration.show_confidence ? "Calibrated" : "Not calibrated"}</Badge>} />
          <p className="text-[42px] font-light leading-none tabular-nums">{num(data.calibration.qcnn_ece, 3)}</p>
          <p className="mt-2 text-[12px] text-text-2">QCNN expected calibration error (threshold {data.calibration.threshold})</p>
          <p className="mt-4 text-[14px] leading-relaxed text-text-2">
            {data.calibration.show_confidence
              ? "The model's scores match observed outcome rates closely enough to be shown as probabilities."
              : "The model's scores do not match observed outcome rates closely enough, so the app shows them as a model score, not as a confidence percentage."}
          </p>
        </Card>
      </RevealGroup>

      <RevealGroup className="mt-8">
        <Notice icon={<Info className="size-4" />}>
          <span className="font-semibold text-text">How to read these results.</span> The dataset has only 299 patients, so fold-to-fold variation (±) is large and
          small differences between models are not statistically meaningful. The QCNN runs on a noise-free simulator (PennyLane {data.meta.versions.pennylane}),
          not on quantum hardware. These results do not show a quantum advantage; they show how a compact QCNN with few qubits compares with classical models under identical, leakage-free evaluation.
        </Notice>
      </RevealGroup>
    </>
  );
}
