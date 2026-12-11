import { motion } from "motion/react";

import { PageLead, PlatformLink, Section, SiteShell } from "../../components/site/SiteChrome";
import { MiniCircuit } from "../../components/site/Visuals";
import { Skeleton } from "../../components/ui/Feedback";
import { api } from "../../lib/api";
import { num } from "../../lib/format";
import { dur, ease, reveal } from "../../lib/motion";
import { useApi } from "../../lib/useApi";

function FoldDiagram() {
  return (
    <div className="space-y-2" aria-label="Five-fold cross-validation: each fold is the test set once">
      {Array.from({ length: 5 }, (_, round) => (
        <div key={round} className="flex items-center gap-3">
          <span className="w-16 shrink-0 text-[12px] text-text-2">Round {round + 1}</span>
          <div className="grid flex-1 grid-cols-5 gap-px">
            {Array.from({ length: 5 }, (_, k) => (
              <motion.div key={k} className={`h-7 ${k === round ? "bg-blue" : "bg-blue-20"}`}
                initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} style={{ originX: 0 }}
                transition={{ duration: dur.moderate2, delay: round * 0.08 + k * 0.03, ease: ease.entrance }} />
            ))}
          </div>
        </div>
      ))}
      <div className="flex gap-6 pt-2 text-[12px] text-text-2">
        <span className="flex items-center gap-2"><span className="size-3 bg-blue-20" />Training folds: scaling, Cuckoo Search and training fitted here</span>
        <span className="flex items-center gap-2"><span className="size-3 bg-blue" />Test fold: unseen patients</span>
      </div>
    </div>
  );
}

function Convergence({ history }: { history: number[] }) {
  const W = 400, H = 120;
  const lo = Math.min(...history), hi = Math.max(...history);
  const d = history.map((v, i) => `${i ? "L" : "M"}${((i / (history.length - 1)) * W).toFixed(1)},${(H - ((v - lo) / (hi - lo || 1)) * (H - 10) - 5).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-label="Cuckoo Search best fitness per iteration">
      <rect width={W} height={H} fill="#f4f4f4" />
      <motion.path d={d} fill="none" stroke="#0f62fe" strokeWidth={2}
        initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.2, ease: ease.expressive }} />
    </svg>
  );
}

export default function HowItWorksPage() {
  const arch = useApi("arch", api.architecture);
  const a = arch.data;

  const stage = (n: string, title: string, body: React.ReactNode) => (
    <motion.div variants={reveal} className="grid gap-4 border-t border-border py-8 sm:grid-cols-[80px_1fr]">
      <span className="font-mono text-[14px] text-blue">{n}</span>
      <div><h3 className="text-[24px] font-light">{title}</h3><div className="mt-3 max-w-3xl text-[16px] leading-relaxed text-text-2">{body}</div></div>
    </motion.div>
  );

  return (
    <SiteShell>
      <PageLead eyebrow="How it works" title="From clinical record to quantum prediction, step by step"
        aside={a ? <div className="border border-border bg-bg p-6"><p className="mb-4 text-[14px] font-semibold">The trained circuit</p><MiniCircuit arch={a} /></div> : <Skeleton className="h-64" />}>
        Every stage below runs inside cross-validation, so the scores you see were measured on patients the model never saw while it was being built.
      </PageLead>

      <Section eyebrow="Evaluation protocol" title="Leakage-free cross-validation">
        <motion.p variants={reveal} className="mb-8 max-w-3xl text-[16px] leading-relaxed text-text-2">
          The 299 patients are split into 5 stratified folds that keep the same death rate in each. Preprocessing, feature selection and training
          are fitted on the four training folds only, then tested on the fifth. Follow-up time is excluded because it is known only after the outcome.
        </motion.p>
        <motion.div variants={reveal}><FoldDiagram /></motion.div>
      </Section>

      <Section eyebrow="The pipeline" title="Six stages" tone="layer">
        {stage("01", "Preprocessing", <>Skewed lab values (CPK, platelets, serum creatinine) are log-transformed, then all features are standardized. Binary features stay 0 or 1.</>)}
        {stage("02", "Cuckoo Search qubit selection", a ? (
          <>
            A binary Cuckoo Search with Lévy flights ({a.cso.settings.n_nests} nests, {a.cso.settings.n_iterations} iterations, discovery rate {a.cso.settings.discovery_rate})
            searches subsets of {a.cso.settings.min_qubits}–{a.cso.settings.max_qubits} features. Each subset is scored by inner {a.cso.settings.inner_folds}-fold ROC-AUC
            minus {a.cso.settings.size_penalty} per qubit, so smaller circuits win ties. On the full training data it evaluated {a.cso.evaluations} subsets and chose:{" "}
            <strong className="font-semibold text-text">{a.qubit_map.map((q) => q.label).join(", ")}</strong> (inner AUC {num(a.cso.inner_cv_auc, 3)}).
            <div className="mt-6"><Convergence history={a.cso.history} /><p className="mt-2 text-[12px]">Best fitness per iteration.</p></div>
          </>
        ) : <Skeleton className="h-24" />)}
        {stage("03", "Angle encoding", <>Each selected feature is mapped to an angle in [0, π] using limits learned from the training folds, and loaded onto its own qubit with an RY rotation. Out-of-range values are clipped and flagged.</>)}
        {stage("04", "Quantum convolution and pooling", a ? (
          <>A 6-parameter two-qubit block (RY rotations and CNOTs) slides over neighbouring qubits with shared weights, like a CNN filter. A 3-parameter pooling block (CRZ, CRX) passes information to one qubit and drops the other. This repeats until two qubits remain: {a.layers.length} layer{a.layers.length > 1 ? "s" : ""}, {a.parameters.quantum} quantum parameters.</>
        ) : <Skeleton className="h-16" />)}
        {stage("05", "Measurement and classical head", a ? (
          <>Pauli-Z expectation values of qubits {a.readout_qubits.map((q) => `q${q}`).join(" and ")} feed a small neural network ({a.parameters.classical} parameters) that outputs the outcome score. Quantum and classical weights train together with PyTorch: {a.training.epochs} epochs, batch {a.training.batch_size}, learning rate {a.training.lr}, class-weighted loss.</>
        ) : <Skeleton className="h-16" />)}
        {stage("06", "Comparison and calibration", <>Logistic regression, random forest and a classical neural network are trained on the same folds, both with all features and with the Cuckoo-selected ones. The QCNN's calibration error decides whether its score may be shown as a probability.</>)}
        <motion.div variants={reveal} className="border-t border-border pt-8"><PlatformLink to="/app/architecture">Explore the interactive circuit</PlatformLink></motion.div>
      </Section>
    </SiteShell>
  );
}
