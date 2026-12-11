import { motion } from "motion/react";

import { PageLead, PlatformLink, Section, SiteShell } from "../../components/site/SiteChrome";
import { Skeleton } from "../../components/ui/Feedback";
import { api } from "../../lib/api";
import { reveal } from "../../lib/motion";
import { useApi } from "../../lib/useApi";

const GLOSSARY: [string, string][] = [
  ["Qubit", "The basic unit of quantum information. Here each qubit carries one clinical feature, loaded as a rotation angle."],
  ["Angle encoding", "A way to load a number into a qubit: the value is scaled to an angle between 0 and π and applied as an RY rotation."],
  ["Quantum CNN (QCNN)", "A quantum circuit shaped like a convolutional network: small shared blocks act on neighbouring qubits, then pooling reduces the qubit count."],
  ["Cuckoo Search", "A nature-inspired optimization algorithm that uses random Lévy-flight jumps to search for good solutions; here it searches for the best subset of features."],
  ["ROC-AUC", "How well a model ranks patients who died above those who survived, from 0.5 (chance) to 1.0 (perfect)."],
  ["Cross-validation", "The data is split into 5 parts; each part is used once for testing while the model trains on the other 4, so every score comes from unseen patients."],
  ["Calibration", "Whether a score of 0.3 really means about 30% of such patients died. QHeartNet shows a score as a probability only if it passes this check."],
];

export default function AboutPage() {
  const features = useApi("features", api.features);

  return (
    <SiteShell>
      <PageLead eyebrow="What is QHeartNet" title="A hybrid quantum model that estimates heart-failure outcomes"
        aside={
          <div className="bg-layer p-6">
            <p className="text-[14px] font-semibold">In one sentence</p>
            <p className="mt-3 text-[16px] leading-relaxed text-text-2">
              Give QHeartNet eleven admission measurements of a heart-failure patient, and a trained quantum–classical model returns
              how likely the recorded outcome was death during follow-up, together with the reasoning trail of qubits and measurements.
            </p>
          </div>
        }>
        QHeartNet is a final-year research project and web platform. It studies whether a compact quantum convolutional neural network,
        whose qubits are chosen by Cuckoo Search, can predict mortality among existing heart-failure patients as well as classical machine learning.
      </PageLead>

      <Section eyebrow="Background" title="Why heart failure">
        <motion.div variants={reveal} className="max-w-3xl space-y-4 text-[16px] leading-relaxed text-text-2">
          <p>
            Heart failure means the heart cannot pump enough blood for the body's needs. It is long-term, common in older adults and carries a high
            risk of death. In the dataset used here, 96 of 299 patients died during the follow-up period.
          </p>
          <p>
            Routine blood tests and heart measurements collected at admission carry signals about which patients are at higher risk. Machine learning
            can learn those signals from past records and give a second, data-driven view of risk.
          </p>
        </motion.div>
      </Section>

      <Section eyebrow="Scope" title="What the model predicts, and what it does not" tone="layer">
        <div className="grid gap-px sm:grid-cols-2">
          <motion.div variants={reveal} className="hover-tile bg-bg p-6 transition-colors duration-[110ms] hover:bg-layer">
            <p className="text-[14px] font-semibold text-success">It does</p>
            <ul className="mt-4 space-y-3 text-[14px] leading-relaxed text-text-2">
              <li>Estimate the recorded outcome (death or survival during follow-up) for a patient who already has heart failure.</li>
              <li>Return a score between 0 and 1 and a label using a 0.5 threshold.</li>
              <li>Show which qubits were used, their rotation angles and the circuit's measured values.</li>
            </ul>
          </motion.div>
          <motion.div variants={reveal} className="hover-tile bg-bg p-6 transition-colors duration-[110ms] hover:bg-layer">
            <p className="text-[14px] font-semibold text-danger">It does not</p>
            <ul className="mt-4 space-y-3 text-[14px] leading-relaxed text-text-2">
              <li>Diagnose heart failure or any other disease.</li>
              <li>Replace a clinician's judgement or support real treatment decisions.</li>
              <li>Claim that quantum computing beats classical models.</li>
            </ul>
          </motion.div>
        </div>
      </Section>

      <Section eyebrow="Inputs" title="The eleven measurements it uses">
        <motion.p variants={reveal} className="max-w-3xl text-[16px] leading-relaxed text-text-2">
          All model inputs are values a hospital records at admission. The patient name is used only to organise your own history; the model never sees it.
        </motion.p>
        <motion.div variants={reveal} className="mt-8 overflow-x-auto">
          {!features.data ? <Skeleton className="h-64" /> : (
            <table className="w-full min-w-[520px] text-[14px]">
              <thead><tr className="bg-layer-2 text-left"><th className="h-12 px-4 font-semibold">Measurement</th><th className="h-12 px-4 font-semibold">Type</th><th className="h-12 px-4 font-semibold">Accepted range</th></tr></thead>
              <tbody>
                {features.data.map((f) => (
                  <tr key={f.name} className="border-b border-border hover:bg-layer">
                    <td className="h-12 px-4">{f.label}</td>
                    <td className="h-12 px-4 text-text-2">{f.type === "binary" ? "Yes / no" : "Number"}</td>
                    <td className="h-12 px-4 font-mono text-[13px] text-text-2">
                      {f.type === "binary" ? Object.values(f.options ?? { 0: "No", 1: "Yes" }).join(" / ") : `${f.min} – ${f.max} ${f.unit ?? ""}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.div>
      </Section>

      <Section eyebrow="Motivation" title="Why quantum, and why so few qubits" tone="layer">
        <motion.div variants={reveal} className="max-w-3xl space-y-4 text-[16px] leading-relaxed text-text-2">
          <p>
            Quantum circuits represent data in a very large mathematical space, which may help models capture patterns differently from classical
            networks. But today's quantum hardware offers only a small number of noisy qubits, so every extra qubit makes a circuit harder to run.
          </p>
          <p>
            That is why QHeartNet does not encode all eleven features. Cuckoo Search picks the few features that matter most, so the circuit stays
            small (between 4 and 8 qubits) while keeping as much predictive signal as possible. All experiments run on a noise-free simulator.
          </p>
        </motion.div>
      </Section>

      <Section eyebrow="Key terms" title="A short glossary">
        <dl className="grid gap-px bg-border sm:grid-cols-2">
          {GLOSSARY.map(([t, d]) => (
            <motion.div key={t} variants={reveal} className="hover-tile bg-bg p-6 transition-colors duration-[110ms] hover:bg-layer">
              <dt className="text-[16px] font-semibold">{t}</dt>
              <dd className="mt-2 text-[14px] leading-relaxed text-text-2">{d}</dd>
            </motion.div>
          ))}
        </dl>
      </Section>

      <Section eyebrow="Try it" title="Where to go next" tone="layer">
        <div className="grid gap-px sm:grid-cols-3">
          {[
            ["/app/predict", "Run a live prediction", "Enter values and watch the result update as you type."],
            ["/app/architecture", "Walk through the circuit", "Step through encoding, convolution, pooling and measurement."],
            ["/app/performance", "Check the evidence", "ROC curves, confusion matrices and calibration for every model."],
          ].map(([to, t, d]) => (
            <motion.div key={to} variants={reveal} className="hover-tile flex flex-col bg-bg p-6 transition-colors duration-[110ms] hover:bg-layer">
              <h3 className="text-[20px] font-normal">{t}</h3>
              <p className="mt-2 text-[14px] text-text-2">{d}</p>
              <div className="mt-8"><PlatformLink to={to}>Open</PlatformLink></div>
            </motion.div>
          ))}
        </div>
      </Section>
    </SiteShell>
  );
}
