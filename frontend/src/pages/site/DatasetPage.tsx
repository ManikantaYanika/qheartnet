import { motion } from "motion/react";

import { PageLead, Section, SiteShell } from "../../components/site/SiteChrome";
import { Skeleton } from "../../components/ui/Feedback";
import { api } from "../../lib/api";
import { pct } from "../../lib/format";
import { dur, ease, reveal } from "../../lib/motion";
import { useApi } from "../../lib/useApi";

const NAMES: Record<string, string> = {
  age: "Age (years)", creatinine_phosphokinase: "CPK (mcg/L)", ejection_fraction: "Ejection fraction (%)",
  platelets: "Platelets (kiloplatelets/mL)", serum_creatinine: "Serum creatinine (mg/dL)", serum_sodium: "Serum sodium (mEq/L)",
  anaemia: "Anaemia", diabetes: "Diabetes", high_blood_pressure: "High blood pressure", sex: "Male sex", smoking: "Smoking",
};
const fmt = (f: string, x: number) => (f === "platelets" ? (x / 1000).toFixed(0) + "k" : x < 10 ? x.toFixed(2) : x.toFixed(1));

export default function DatasetPage() {
  const stats = useApi("stats", api.datasetStats);
  const s = stats.data;

  return (
    <SiteShell>
      <PageLead eyebrow="Dataset" title="UCI Heart Failure Clinical Records"
        aside={s ? (
          <div className="bg-layer p-6">
            <p className="text-[14px] font-semibold">Outcome balance</p>
            <div className="mt-5 flex h-3 overflow-hidden bg-layer-2">
              <motion.div className="h-full bg-success" initial={{ width: 0 }} animate={{ width: `${(s.survived / s.n_patients) * 100}%` }} transition={{ duration: dur.slow2, ease: ease.expressive }} />
              <motion.div className="h-full bg-danger" initial={{ width: 0 }} animate={{ width: `${s.death_rate * 100}%` }} transition={{ duration: dur.slow2, delay: 0.1, ease: ease.expressive }} />
            </div>
            <div className="mt-3 flex justify-between text-[14px]">
              <span>Survived <strong className="font-semibold">{s.survived}</strong></span>
              <span>Died <strong className="font-semibold">{s.deaths}</strong> ({pct(s.death_rate)})</span>
            </div>
            <p className="mt-4 text-[12px] text-text-2">Imbalanced classes, so models use class weighting and stratified folds.</p>
          </div>
        ) : <Skeleton className="h-48" />}>
        {s ? `${s.n_patients} patients with heart failure, ${s.n_features_total} recorded variables, ${s.missing_values} missing values.` : "Loading…"} Collected
        at the Faisalabad Institute of Cardiology and Allied Hospital in Pakistan (April–December 2015) and published openly in the UCI Machine Learning Repository.
      </PageLead>

      <Section eyebrow="Measurements" title="Average values: survived vs died">
        <motion.p variants={reveal} className="mb-8 max-w-3xl text-[16px] leading-relaxed text-text-2">
          Means are computed live from the dataset. Patients who died had, on average, lower ejection fraction and higher serum creatinine,
          the two features Cuckoo Search kept in every fold.
        </motion.p>
        <motion.div variants={reveal} className="overflow-x-auto">
          {!s ? <Skeleton className="h-72" /> : (
            <table className="w-full min-w-[620px] text-[14px]">
              <thead><tr className="bg-layer-2 text-left">
                {["Measurement", "Median", "Survived (mean)", "Died (mean)", "Range"].map((h, i) => <th key={h} className={`h-12 px-4 font-semibold ${i ? "text-right" : ""}`}>{h}</th>)}
              </tr></thead>
              <tbody>
                {Object.entries(s.numeric_summary).map(([f, v]) => (
                  <tr key={f} className="border-b border-border hover:bg-layer">
                    <td className="h-12 px-4">{NAMES[f] ?? f}</td>
                    <td className="h-12 px-4 text-right font-mono">{fmt(f, v.median)}</td>
                    <td className="h-12 px-4 text-right font-mono text-success">{fmt(f, v.mean_survived)}</td>
                    <td className="h-12 px-4 text-right font-mono text-danger">{fmt(f, v.mean_died)}</td>
                    <td className="h-12 px-4 text-right font-mono text-[12px] text-text-2">{fmt(f, v.min)} – {fmt(f, v.max)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.div>
      </Section>

      <Section eyebrow="Conditions" title="Yes / no variables" tone="layer">
        <motion.p variants={reveal} className="mb-8 max-w-3xl text-[16px] leading-relaxed text-text-2">
          How common each condition is, and the death rate among patients with and without it.
        </motion.p>
        {s && (
          <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(s.binary_summary).map(([f, v]) => (
              <motion.div key={f} variants={reveal} className="hover-tile bg-bg p-6 transition-colors duration-[110ms] hover:bg-layer">
                <p className="text-[16px] font-semibold">{NAMES[f] ?? f}</p>
                <p className="mt-1 text-[14px] text-text-2">{pct(v.prevalence)} of patients</p>
                <div className="mt-5 space-y-2 text-[12px]">
                  {[["With", v.death_rate_if_1], ["Without", v.death_rate_if_0]].map(([l, r]) => (
                    <div key={l as string} className="grid grid-cols-[56px_1fr_44px] items-center gap-3">
                      <span className="text-text-2">{l}</span>
                      <div className="h-2 bg-layer"><motion.div className="h-full bg-danger" initial={{ width: 0 }} whileInView={{ width: `${(r as number) * 100}%` }} viewport={{ once: true }} transition={{ duration: dur.slow1, ease: ease.entrance }} /></div>
                      <span className="text-right font-mono">{pct(r as number, 0)}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-text-3">Death rate</p>
              </motion.div>
            ))}
          </div>
        )}
      </Section>

      <Section eyebrow="Exclusions" title="What the model never sees">
        <motion.div variants={reveal} className="max-w-3xl space-y-4 text-[16px] leading-relaxed text-text-2">
          <p>
            <strong className="font-semibold text-text">Follow-up time</strong> is removed. Patients who died early naturally have short follow-up times,
            so using it would leak the answer into the input and inflate results.
          </p>
          <p>
            Source: Chicco D. and Jurman G., "Machine learning can predict survival of patients with heart failure from serum creatinine and ejection
            fraction alone", BMC Medical Informatics and Decision Making, 2020.{" "}
            <a className="link" href="https://archive.ics.uci.edu/dataset/519/heart+failure+clinical+records" target="_blank" rel="noreferrer">View on UCI</a>
          </p>
        </motion.div>
      </Section>
    </SiteShell>
  );
}
