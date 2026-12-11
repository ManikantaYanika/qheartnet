import { motion } from "motion/react";

import { PageLead, PlatformLink, Section, SiteShell } from "../../components/site/SiteChrome";
import { MiniRoc } from "../../components/site/Visuals";
import { Skeleton } from "../../components/ui/Feedback";
import { api } from "../../lib/api";
import { MODEL_COLOR, MODEL_ORDER, SHORT_MODEL, num, pct } from "../../lib/format";
import { dur, ease, reveal } from "../../lib/motion";
import type { MetricKey } from "../../lib/types";
import { useApi } from "../../lib/useApi";

const COLS: [MetricKey, string][] = [["roc_auc", "ROC-AUC"], ["accuracy", "Accuracy"], ["recall", "Recall"], ["f1", "F1"], ["brier", "Brier ↓"]];
const LABEL: Record<string, string> = {
  age: "Age", anaemia: "Anaemia", creatinine_phosphokinase: "CPK", diabetes: "Diabetes", ejection_fraction: "Ejection fraction",
  high_blood_pressure: "High blood pressure", platelets: "Platelets", serum_creatinine: "Serum creatinine", serum_sodium: "Serum sodium", sex: "Sex", smoking: "Smoking",
};

export default function ResultsPage() {
  const metrics = useApi("metrics", api.metrics);
  const m = metrics.data;

  return (
    <SiteShell>
      <PageLead eyebrow="Results" title="How the hybrid QCNN compares with classical models"
        aside={m ? (
          <div className="border border-border bg-bg p-6">
            <p className="mb-3 text-[14px] font-semibold">ROC curves, out-of-fold</p>
            <MiniRoc metrics={m} />
            <div className="mt-3 flex flex-wrap gap-x-4 text-[12px] text-text-2">
              {["qcnn", "rf_all", "logreg_all"].map((id) => <span key={id} className="flex items-center gap-1.5"><span className="h-0.5 w-4" style={{ background: MODEL_COLOR[id] }} />{SHORT_MODEL[id]}</span>)}
            </div>
          </div>
        ) : <Skeleton className="h-64" />}>
        All seven models were evaluated with the same stratified 5-fold cross-validation. The numbers on this page are loaded from the training
        pipeline's output files{m ? `, generated ${new Date(m.meta.generated_at).toLocaleDateString()}` : ""}. Nothing is typed in by hand.
      </PageLead>

      <Section eyebrow="Full comparison" title="Seven models, same folds">
        <motion.div variants={reveal} className="overflow-x-auto">
          {!m ? <Skeleton className="h-80" /> : (
            <table className="w-full min-w-[720px] text-[14px]">
              <thead>
                <tr className="bg-layer-2 text-left">
                  <th className="h-12 px-4 font-semibold">Model</th><th className="h-12 px-4 font-semibold">Features</th>
                  {COLS.map(([, l]) => <th key={l} className="h-12 px-4 text-right font-semibold">{l}</th>)}
                </tr>
              </thead>
              <tbody>
                {MODEL_ORDER.map((id) => (
                  <tr key={id} className={`border-b border-border hover:bg-layer ${id === "qcnn" ? "bg-blue-10" : ""}`}>
                    <td className="h-12 px-4"><span className="flex items-center gap-2"><span className="size-2.5" style={{ background: MODEL_COLOR[id] }} />{SHORT_MODEL[id]}</span></td>
                    <td className="h-12 px-4 text-text-2">{m.models[id].features === "cso" ? "Cuckoo-selected" : "All 11"}</td>
                    {COLS.map(([k]) => (
                      <td key={k} className="h-12 px-4 text-right font-mono tabular-nums">
                        {num(m.models[id].cv[k].mean, 3)}<span className="ml-1 text-[11px] text-text-3">±{num(m.models[id].cv[k].std, 2)}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.div>
      </Section>

      <Section eyebrow="Interpretation" title="What the numbers say" tone="layer">
        {m && (
          <div className="grid gap-px sm:grid-cols-3">
            {[
              ["Comparable, not superior", `The QCNN reaches ROC-AUC ${num(m.models.qcnn.cv.roc_auc.mean, 3)}. The best classical model reaches ${num(Math.max(...MODEL_ORDER.filter((x) => x !== "qcnn").map((x) => m.models[x].cv.roc_auc.mean)), 3)}. Differences are within the fold-to-fold spread.`],
              ["Feature selection works", "Classical models trained on only the Cuckoo-selected features score close to, or above, the same models on all eleven features, which supports the qubit-selection idea."],
              [m.calibration.show_confidence ? "Calibrated" : "Scores, not probabilities", `The QCNN's expected calibration error is ${num(m.calibration.qcnn_ece, 3)} (limit ${m.calibration.threshold}). ${m.calibration.show_confidence ? "Its scores can be read as probabilities." : "So the app labels its output a model score, not a confidence percentage."}`],
            ].map(([t, d]) => (
              <motion.div key={t} variants={reveal} className="hover-tile bg-bg p-6 transition-colors duration-[110ms] hover:bg-layer">
                <h3 className="text-[20px] font-normal">{t}</h3>
                <p className="mt-3 text-[14px] leading-relaxed text-text-2">{d}</p>
              </motion.div>
            ))}
          </div>
        )}
      </Section>

      <Section eyebrow="Feature selection" title="Which features Cuckoo Search kept">
        <motion.p variants={reveal} className="mb-8 max-w-3xl text-[16px] leading-relaxed text-text-2">
          Share of the 5 cross-validation folds in which each feature was selected as a qubit.
        </motion.p>
        {m && (
          <ul className="max-w-3xl space-y-3">
            {Object.entries(m.cso_selection_frequency).sort((x, y) => y[1] - x[1]).map(([f, v], i) => (
              <motion.li key={f} variants={reveal} className="grid grid-cols-[140px_1fr_48px] items-center gap-4 text-[14px]">
                <span>{LABEL[f] ?? f}</span>
                <div className="h-3 bg-layer"><motion.div className="h-full bg-blue" initial={{ width: 0 }} whileInView={{ width: `${v * 100}%` }} viewport={{ once: true }} transition={{ duration: dur.slow2, delay: i * 0.04, ease: ease.expressive }} /></div>
                <span className="text-right font-mono text-[12px]">{pct(v, 0)}</span>
              </motion.li>
            ))}
          </ul>
        )}
        <motion.div variants={reveal} className="mt-10"><PlatformLink to="/app/performance">Open confusion matrices and calibration</PlatformLink></motion.div>
      </Section>
    </SiteShell>
  );
}
