export const pct = (v: number, digits = 1) => `${(v * 100).toFixed(digits)}%`;
export const num = (v: number, digits = 3) => v.toFixed(digits);
export const pm = (mean: number, std: number, digits = 3) => `${mean.toFixed(digits)} ± ${std.toFixed(digits)}`;

export const METRIC_LABELS = {
  accuracy: "Accuracy",
  precision: "Precision",
  recall: "Recall",
  f1: "F1-score",
  roc_auc: "ROC-AUC",
  brier: "Brier score",
} as const;

export const MODEL_ORDER = ["qcnn", "logreg_all", "rf_all", "mlp_all", "logreg_sel", "rf_sel", "mlp_sel"] as const;

export const SHORT_MODEL = {
  qcnn: "Hybrid QCNN",
  logreg_all: "Logistic Reg.",
  rf_all: "Random Forest",
  mlp_all: "Classical NN",
  logreg_sel: "Logistic Reg.",
  rf_sel: "Random Forest",
  mlp_sel: "Classical NN",
} as Record<string, string>;

export const MODEL_COLOR: Record<string, string> = {
  qcnn: "var(--chart-1)",
  logreg_all: "var(--chart-2)",
  rf_all: "var(--chart-3)",
  mlp_all: "var(--chart-4)",
  logreg_sel: "var(--chart-2)",
  rf_sel: "var(--chart-3)",
  mlp_sel: "var(--chart-4)",
};

export function timeAgo(iso: string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

/** Display name for a saved prediction's patient (stored in the `label` column). */
export const patientName = (label?: string | null) => (label ?? "").trim() || "Unnamed patient";

/** Case-insensitive grouping key so "ravi kumar" and "Ravi Kumar " are the same patient. */
export const patientKey = (label?: string | null) => (label ?? "").trim().replace(/\s+/g, " ").toLowerCase();
