import { AlertTriangle, BookOpenText, Boxes, ExternalLink, FlaskConical, Goal, Library, Target } from "lucide-react";

import { Card, CardTitle } from "../components/ui/Card";
import { PageHeader, RevealGroup } from "../components/ui/PageHeader";

const OBJECTIVES = [
  "Build a hybrid Quantum Convolutional Neural Network that predicts the recorded mortality outcome of heart-failure patients from admission-time clinical records.",
  "Use Cuckoo Search Optimization to select the most informative features, so each qubit carries a useful clinical signal and the circuit stays small.",
  "Compare the QCNN fairly with Logistic Regression, Random Forest and a classical neural network under the same leakage-free cross-validation.",
  "Deliver the model through a simple web application for data entry, real-time prediction and explanation of the quantum architecture.",
];

const METHOD = [
  ["Data", "UCI Heart Failure Clinical Records: 299 patients, 12 clinical features. The follow-up time feature is excluded because it is only known after the outcome."],
  ["Preprocessing", "log1p on skewed lab values (CPK, platelets, serum creatinine) and standardization, fitted on training folds only."],
  ["Feature / qubit selection", "Binary Cuckoo Search with Lévy flights. Fitness is the inner 3-fold ROC-AUC of logistic regression on the training fold, minus a small per-qubit penalty; 4 to 8 qubits allowed."],
  ["Encoding", "Selected features are mapped to angles in [0, π] and loaded with RY rotations, one feature per qubit."],
  ["QCNN", "Alternating quantum convolution (shared 6-parameter two-qubit blocks) and pooling (controlled rotations) until two qubits remain; Pauli-Z expectations feed a small classical network."],
  ["Training", "PyTorch Adam optimizer with class-weighted binary cross-entropy, simulated exactly with PennyLane default.qubit."],
  ["Evaluation", "Stratified 5-fold cross-validation. Accuracy, precision, recall, F1, ROC-AUC, Brier score and expected calibration error; confusion matrix and ROC from pooled out-of-fold predictions."],
] as const;

const STACK = [
  ["Frontend", "React, TypeScript, Vite, Tailwind CSS, Motion, Recharts"],
  ["Backend", "Python, FastAPI"],
  ["Quantum ML", "PennyLane, PyTorch, scikit-learn"],
  ["Data storage", "Supabase (private per-user prediction history)"],
  ["Hosting", "Vercel (web app), Hugging Face Spaces (API)"],
];

const LIMITS = [
  "Small dataset (299 patients from one hospital in Faisalabad, Pakistan, 2015): results vary noticeably between folds and may not generalize.",
  "The model predicts the recorded death event among existing heart-failure patients during follow-up. It does not diagnose heart failure.",
  "The circuit is simulated without noise. Performance on real quantum hardware was not measured.",
  "Model scores are shown as probabilities only if calibration passes; otherwise they are labelled as uncalibrated scores.",
  "Not clinically validated. For academic research and demonstration only.",
];

const REFS = [
  { text: "Ahmad, T., Munir, A., Bhatti, S. H., Aftab, M., & Raza, M. A. (2017). Survival analysis of heart failure patients: A case study. PLOS ONE, 12(7), e0181001.", url: "https://doi.org/10.1371/journal.pone.0181001" },
  { text: "Chicco, D., & Jurman, G. (2020). Machine learning can predict survival of patients with heart failure from serum creatinine and ejection fraction alone. BMC Medical Informatics and Decision Making, 20, 16.", url: "https://doi.org/10.1186/s12911-020-1023-5" },
  { text: "UCI Machine Learning Repository. Heart Failure Clinical Records [Dataset].", url: "https://archive.ics.uci.edu/dataset/519/heart+failure+clinical+records" },
  { text: "Cong, I., Choi, S., & Lukin, M. D. (2019). Quantum convolutional neural networks. Nature Physics, 15, 1273–1278.", url: "https://doi.org/10.1038/s41567-019-0648-8" },
  { text: "Hur, T., Kim, L., & Park, D. K. (2022). Quantum convolutional neural network for classical data classification. Quantum Machine Intelligence, 4, 3.", url: "https://doi.org/10.1007/s42484-021-00061-x" },
  { text: "Yang, X.-S., & Deb, S. (2009). Cuckoo search via Lévy flights. World Congress on Nature & Biologically Inspired Computing (NaBIC), 210–214.", url: "https://doi.org/10.1109/NABIC.2009.5393690" },
  { text: "Preskill, J. (2018). Quantum computing in the NISQ era and beyond. Quantum, 2, 79.", url: "https://doi.org/10.22331/q-2018-08-06-79" },
  { text: "Bergholm, V., et al. (2018). PennyLane: Automatic differentiation of hybrid quantum-classical computations. arXiv:1811.04968.", url: "https://arxiv.org/abs/1811.04968" },
];

export default function ResearchPage() {
  return (
    <>
      <PageHeader
        eyebrow="Module 5"
        title="Research information"
        description="Background, objectives, methodology and limitations of the project: Quantum CNN with Optimized Qubit Selection for Heart Failure."
      />

      <RevealGroup className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={<BookOpenText className="size-4" />} title="Introduction" />
          <p className="text-[14px] leading-relaxed text-text-2">
            Heart failure is a chronic condition with high mortality. Identifying which patients are at higher risk helps clinicians
            prioritise follow-up. Machine learning has been applied widely to clinical records, and quantum machine learning offers
            a different way to represent data, in high-dimensional quantum state spaces. Current quantum devices have few qubits and
            are sensitive to noise, so practical quantum models must use small circuits.
          </p>
        </Card>
        <Card>
          <CardTitle icon={<Target className="size-4" />} title="Problem statement" />
          <p className="text-[14px] leading-relaxed text-text-2">
            Encoding every clinical feature as a qubit makes circuits wider and deeper than near-term hardware supports, and adds
            features that carry little signal. This project studies whether an optimization-driven choice of which features become
            qubits lets a compact hybrid QCNN predict heart-failure mortality outcome competitively with established classical models,
            evaluated without data leakage.
          </p>
        </Card>
      </RevealGroup>

      <RevealGroup className="mt-6">
        <Card>
          <CardTitle icon={<Goal className="size-4" />} title="Objectives" />
          <ol className="grid gap-px md:grid-cols-2">
            {OBJECTIVES.map((o, i) => (
              <li key={o} className="flex gap-4 bg-layer p-5 text-[14px] leading-relaxed text-text-2">
                <span className="font-mono text-[14px] text-blue">0{i + 1}</span>{o}
              </li>
            ))}
          </ol>
        </Card>
      </RevealGroup>

      <RevealGroup className="mt-6">
        <Card>
          <CardTitle icon={<FlaskConical className="size-4" />} title="Methodology" />
          <ol className="relative space-y-5 border-l border-border pl-6">
            {METHOD.map(([title, text], i) => (
              <li key={title} className="relative">
                <span className="absolute -left-[30px] top-1 grid size-3 place-items-center bg-blue">
                </span>
                <p className="text-[16px] font-semibold text-text"><span className="mr-2 font-mono text-[12px] text-text-3">{String(i + 1).padStart(2, "0")}</span>{title}</p>
                <p className="mt-1 text-[14px] leading-relaxed text-text-2">{text}</p>
              </li>
            ))}
          </ol>
        </Card>
      </RevealGroup>

      <RevealGroup className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={<Boxes className="size-4" />} title="Technology stack" />
          <dl className="space-y-3">
            {STACK.map(([k, v]) => (
              <div key={k} className="flex flex-col gap-1 border-b border-border pb-3 text-[14px] last:border-0 sm:flex-row sm:gap-4">
                <dt className="w-28 shrink-0 text-text-2">{k}</dt>
                <dd className="text-text">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <CardTitle icon={<AlertTriangle className="size-4" />} title="Limitations" />
          <ul className="space-y-2.5">
            {LIMITS.map((l) => (
              <li key={l} className="flex gap-2.5 text-[14px] leading-relaxed text-text-2">
                <span className="mt-2 size-1.5 shrink-0 bg-text" />{l}
              </li>
            ))}
          </ul>
        </Card>
      </RevealGroup>

      <RevealGroup className="mt-6">
        <Card>
          <CardTitle icon={<Library className="size-4" />} title="References" />
          <ol className="space-y-3">
            {REFS.map((r, i) => (
              <li key={r.url} className="flex gap-3 text-[14px] leading-relaxed text-text-2">
                <span className="font-mono text-[12px] text-text-3">[{i + 1}]</span>
                <span>
                  {r.text}{" "}
                  <a href={r.url} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1">
                    Link <ExternalLink className="size-3" />
                  </a>
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </RevealGroup>
    </>
  );
}
