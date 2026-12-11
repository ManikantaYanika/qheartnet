import { Atom, Binary, Bird, Cpu, GitMerge, Image as ImageIcon, Layers, Waypoints } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";

import { ConvergenceChart } from "../components/charts/Charts";
import { CircuitDiagram } from "../components/quantum/CircuitDiagram";
import { Card, CardTitle } from "../components/ui/Card";
import { CountUp } from "../components/ui/CountUp";
import { ErrorState, PageSkeleton } from "../components/ui/Feedback";
import { Badge, PageHeader, RevealGroup } from "../components/ui/PageHeader";
import { api } from "../lib/api";
import { num, pct } from "../lib/format";
import { useApi } from "../lib/useApi";

const LABEL: Record<string, string> = {
  age: "Age", anaemia: "Anaemia", creatinine_phosphokinase: "CPK", diabetes: "Diabetes",
  ejection_fraction: "Ejection fraction", high_blood_pressure: "High blood pressure", platelets: "Platelets",
  serum_creatinine: "Serum creatinine", serum_sodium: "Serum sodium", sex: "Sex", smoking: "Smoking",
};

export default function ArchitecturePage() {
  const arch = useApi("arch", api.architecture);
  const metrics = useApi("metrics", api.metrics);
  const [showRender, setShowRender] = useState(false);

  const error = arch.error ?? metrics.error;
  if (error) return <ErrorState error={error} onRetry={() => { arch.reload(); metrics.reload(); }} />;
  if (!arch.data || !metrics.data) return <PageSkeleton />;

  const a = arch.data;
  const freq = Object.entries(metrics.data.cso_selection_frequency).sort((x, y) => y[1] - x[1]);

  const stages = [
    { icon: <Bird className="size-4" />, title: "Cuckoo Search selection", text: `Lévy-flight search over feature subsets (${a.cso.settings.n_nests} nests × ${a.cso.settings.n_iterations} iterations). Fitness = inner-CV ROC-AUC − ${a.cso.settings.size_penalty} × qubits.` },
    { icon: <Binary className="size-4" />, title: "Angle encoding", text: "Each selected feature is log-scaled where skewed, standardized, mapped to [0, π] on training data and loaded with RY(x)." },
    { icon: <Layers className="size-4" />, title: "Quantum convolution", text: "A 6-parameter two-qubit block (RY rotations + CNOTs) is applied to neighbouring qubits; parameters are shared in each layer." },
    { icon: <GitMerge className="size-4" />, title: "Quantum pooling", text: "Controlled CRZ/CRX rotations move information into the kept qubit, halving the active qubits per layer." },
    { icon: <Waypoints className="size-4" />, title: "Measurement + NN head", text: `Pauli-Z expectations of ${a.readout_qubits.length} qubits pass through a ${a.parameters.classical}-parameter classical network to the outcome logit.` },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Module 3"
        title="Quantum architecture"
        description="How the trained model works: which clinical features became qubits, and how the circuit encodes, convolves, pools and measures them."
      />

      <RevealGroup className="grid gap-px sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Qubits", value: a.n_qubits, sub: `selected from 11 clinical features`, icon: <Atom className="size-4" /> },
          { label: "Conv + pool layers", value: a.layers.length, sub: `${a.n_qubits} → ${a.readout_qubits.length} active qubits`, icon: <Layers className="size-4" /> },
          { label: "Quantum parameters", value: a.parameters.quantum, sub: `+ ${a.parameters.classical} classical head parameters`, icon: <Cpu className="size-4" /> },
          { label: "Subsets evaluated", value: a.cso.evaluations, sub: `by Cuckoo Search (inner AUC ${num(a.cso.inner_cv_auc, 3)})`, icon: <Bird className="size-4" /> },
        ].map((k) => (
          <Card key={k.label} tone="layer" interactive>
            <div className="flex items-center justify-between text-[14px] text-text-2">{k.label}<span className="text-blue">{k.icon}</span></div>
            <p className="mt-6 text-[42px] font-light leading-none"><CountUp value={k.value} format={(v) => Math.round(v).toString()} /></p>
            <p className="mt-3 text-[12px] text-text-2">{k.sub}</p>
          </Card>
        ))}
      </RevealGroup>

      <RevealGroup className="mt-8">
        <Card>
          <CardTitle icon={<Waypoints className="size-4" />} title="QCNN circuit"
            hint="Generated from the trained model's structure. Step through it to see each stage."
            action={<Badge tone="blue">{a.n_qubits} qubits</Badge>} />
          <CircuitDiagram arch={a} />
        </Card>
      </RevealGroup>

      <RevealGroup className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={<Atom className="size-4" />} title="Optimized qubit mapping"
            hint="Feature → qubit assignment in the final model, with how often each feature was chosen across the 5 CV folds." />
          <ul className="space-y-3">
            {freq.map(([f, share], i) => {
              const q = a.qubit_map.find((m) => m.feature === f);
              return (
                <li key={f} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 text-[14px] sm:grid-cols-[160px_1fr_auto]">
                  <span className={`truncate ${q ? "text-text" : "text-text-2"}`}>
                    {q && <span className="mr-1.5 font-mono text-[12px] text-blue">q{q.qubit}</span>}
                    {LABEL[f]}
                  </span>
                  <div className="h-2 overflow-hidden bg-layer-2">
                    <motion.div className={`h-full ${q ? "bg-blue" : "bg-[#c6c6c6]"}`}
                      initial={{ width: 0 }} whileInView={{ width: `${share * 100}%` }} viewport={{ once: true }}
                      transition={{ duration: 0.8, delay: i * 0.05, ease: [0.4, 0.14, 0.3, 1] }} />
                  </div>
                  <span className="w-12 text-right font-mono text-[12px] tabular-nums text-text-2">{pct(share, 0)}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <CardTitle icon={<Bird className="size-4" />} title="Cuckoo Search convergence"
            hint="Best fitness per iteration on the full training set (final model)." />
          <ConvergenceChart history={a.cso.history} />
          <div className="mt-4 grid grid-cols-3 gap-px text-center">
            {[["Nests", a.cso.settings.n_nests], ["Iterations", a.cso.settings.n_iterations], ["Discovery rate", a.cso.settings.discovery_rate]].map(([k, v]) => (
              <div key={k} className="bg-layer py-3">
                <p className="font-mono text-[14px] text-text">{v}</p>
                <p className="text-[12px] text-text-2">{k}</p>
              </div>
            ))}
          </div>
        </Card>
      </RevealGroup>

      <h2 className="mb-4 mt-12 text-[20px] font-normal">Pipeline, stage by stage</h2>
      <RevealGroup className="grid gap-px md:grid-cols-2 xl:grid-cols-5" gap={0.05}>
        {stages.map((s, i) => (
          <Card key={s.title} tone="layer" interactive className="xl:col-span-1">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[12px] text-text-2">0{i + 1}</span>
              <span className="text-blue">{s.icon}</span>
            </div>
            <p className="mt-6 text-[16px] font-semibold">{s.title}</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-text-2">{s.text}</p>
          </Card>
        ))}
      </RevealGroup>

      <RevealGroup className="mt-8">
        <Card>
          <CardTitle icon={<ImageIcon className="size-4" />} title="PennyLane circuit render"
            hint="The exact circuit drawn by PennyLane from the trained model."
            action={
              <button type="button" onClick={() => setShowRender((v) => !v)}
                className="h-8 px-3 text-[14px] text-blue transition-colors duration-[110ms] hover:bg-layer-hover">
                {showRender ? "Hide" : "Show"}
              </button>
            } />
          {showRender && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
              <div className="scrollbar-thin overflow-x-auto bg-white p-3">
                <img src={api.circuitImageUrl} alt="PennyLane rendering of the trained QCNN circuit" className="h-auto max-w-none" style={{ minWidth: 640 }} />
              </div>
            </motion.div>
          )}
        </Card>
      </RevealGroup>
    </>
  );
}
