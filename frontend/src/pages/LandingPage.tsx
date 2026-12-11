import { ArrowRight, Atom, BarChart3, BookOpenText, Check, Stethoscope, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router";

import { LearnMore, PlatformLink, SiteShell, inView, useEntry } from "../components/site/SiteChrome";
import { HeroMedia, SectionFigure } from "../components/site/Imagery";
import { MiniCircuit } from "../components/site/Visuals";
import { ButtonLink } from "../components/ui/Button";
import { CountUp } from "../components/ui/CountUp";
import { Skeleton } from "../components/ui/Feedback";
import { api } from "../lib/api";
import { MODEL_COLOR, SHORT_MODEL, num, pct } from "../lib/format";
import { dur, ease, reveal, stagger } from "../lib/motion";
import { useApi } from "../lib/useApi";

/* ---------------- Hero ---------------- */

function Hero() {
  const { signedIn, primary } = useEntry();
  return (
    <section className="relative isolate overflow-hidden bg-[#001141] text-white">
      <HeroMedia />
      <div className="relative mx-auto flex min-h-[calc(100svh-48px)] max-w-[1584px] flex-col justify-center px-4 pb-20 pt-16 sm:px-8 lg:min-h-[680px] lg:pb-28 lg:pt-24">
        <motion.div variants={stagger(0.08, 0.05)} initial="hidden" animate="show" className="max-w-[720px]">
          <motion.p variants={reveal} className="text-[14px] text-blue-30">Quantum machine learning · Heart-failure research</motion.p>
          <motion.h1 variants={reveal} className="mt-4 text-[40px] font-light leading-[1.12] tracking-tight sm:text-[54px] xl:text-[64px]">
            Predict heart-failure outcomes with a compact <span className="text-blue-30">hybrid quantum CNN</span>
          </motion.h1>
          <motion.p variants={reveal} className="mt-6 max-w-xl text-[18px] leading-relaxed text-white/80">
            Cuckoo Search chooses which clinical features become qubits. A quantum convolutional circuit learns from them, and every
            result is measured against classical models under the same leakage-free cross-validation.
          </motion.p>
          <motion.div variants={reveal} className="mt-10 flex flex-col gap-px sm:flex-row">
            <ButtonLink to={primary.to} arrow className="sm:min-w-60">{primary.label}</ButtonLink>
            {!signedIn && (
              <Link to="/login" className="flex min-h-12 items-center border border-white/60 px-4 text-[14px] text-white transition-colors duration-[110ms] hover:bg-white hover:text-[#001141] sm:min-w-44">
                Sign in
              </Link>
            )}
          </motion.div>
          <motion.ul variants={reveal} className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-white/75">
            {["UCI clinical records, 299 patients", "Stratified 5-fold CV", "No patient identifiers stored"].map((t) => (
              <li key={t} className="flex items-center gap-2"><Check className="size-4 text-blue-30" />{t}</li>
            ))}
          </motion.ul>
          <motion.div variants={reveal} className="mt-8">
            <Link to="/about" className="group inline-flex items-center gap-2 text-[14px] text-blue-30 hover:text-white">
              New here? Read what QHeartNet is <ArrowRight className="size-4 transition-transform duration-[240ms] group-hover:translate-x-1" />
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- Capabilities (tabbed) ---------------- */

const TABS = [
  {
    id: "predict", label: "Predict", icon: Stethoscope, to: "/app/predict",
    title: "Run the trained model on a patient's admission values",
    text: "Enter eleven routine clinical measurements. Inputs are range-checked, the optimized features are angle-encoded onto qubits, and the hybrid QCNN returns its outcome score with the qubit angles and circuit readouts behind it.",
    points: ["Validated inputs with clinical units", "Qubit encoding shown for every run", "Your own private prediction history"],
  },
  {
    id: "circuit", label: "Explore the circuit", icon: Atom, to: "/app/architecture",
    title: "See exactly which features became qubits",
    text: "The circuit view is drawn from the trained model itself: the selected features, the shared-weight convolution blocks, the pooling steps and the measured qubits. Step through it stage by stage.",
    points: ["Cuckoo Search convergence and selection frequency", "Interactive step-by-step walkthrough", "PennyLane render of the exact circuit"],
  },
  {
    id: "compare", label: "Compare models", icon: BarChart3, to: "/app/performance",
    title: "Measure the QCNN against classical baselines, honestly",
    text: "Logistic regression, random forest and a classical neural network are trained on the same folds, with preprocessing and feature selection fitted inside each training fold only.",
    points: ["ROC curves, confusion matrices, Brier score", "Calibration check before showing confidence", "Mean ± standard deviation across folds"],
  },
  {
    id: "research", label: "Read the research", icon: BookOpenText, to: "/app/research",
    title: "Methodology, limitations and references in one place",
    text: "Problem statement, objectives, the full pipeline, the technology stack and the study's limitations, written for reviewers and examiners.",
    points: ["Leakage-free evaluation protocol", "Clear statement of limitations", "Citable dataset and method references"],
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

function TabVisual({ id }: { id: TabId }) {
  const metrics = useApi("metrics", api.metrics);
  const arch = useApi("arch", api.architecture);
  const features = useApi("features", api.features);

  if (id === "predict") {
    const shown = (features.data ?? []).filter((f) => f.type === "number").slice(0, 4);
    return (
      <div className="bg-bg p-6">
        <p className="text-[14px] font-semibold">Laboratory & cardiac measures</p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {shown.map((f) => (
            <div key={f.name}>
              <p className="mb-2 flex justify-between gap-2 text-[12px] text-text-2"><span>{f.label}</span><span className="font-mono">{f.unit}</span></p>
              <div className="flex h-10 items-center border-b border-border-strong bg-field px-4 font-mono text-[14px] text-text-3">{f.min} – {f.max}</div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex h-12 items-center justify-between bg-blue px-4 text-[14px] text-white">Run hybrid QCNN prediction <ArrowRight className="size-4" /></div>
      </div>
    );
  }
  if (id === "circuit") {
    return arch.data ? <div className="bg-bg p-6"><MiniCircuit arch={arch.data} /></div> : <Skeleton className="h-64" />;
  }
  if (id === "compare") {
    if (!metrics.data) return <Skeleton className="h-64" />;
    const ids = ["qcnn", "logreg_all", "rf_all", "mlp_all"];
    return (
      <div className="bg-bg p-6">
        <p className="text-[14px] font-semibold">ROC-AUC, mean of 5 folds</p>
        <div className="mt-5 space-y-4">
          {ids.map((mid, i) => {
            const v = metrics.data!.models[mid].cv.roc_auc;
            return (
              <div key={mid} className="grid grid-cols-[96px_1fr_auto] items-center gap-3 text-[14px] sm:grid-cols-[110px_1fr_auto]">
                <span className="text-text-2">{SHORT_MODEL[mid]}</span>
                <div className="h-6 bg-layer">
                  <motion.div className="h-full" style={{ background: MODEL_COLOR[mid] }}
                    initial={{ width: 0 }} animate={{ width: `${v.mean * 100}%` }}
                    transition={{ duration: dur.slow2, delay: i * 0.08, ease: ease.expressive }} />
                </div>
                <span className="text-right font-mono text-[12px] tabular-nums">{num(v.mean, 3)}<span className="hidden text-text-3 sm:inline"> ±{num(v.std, 2)}</span></span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <ol className="bg-bg p-6">
      {["Problem & objectives", "Dataset and leakage-free protocol", "Cuckoo Search qubit selection", "QCNN design and training", "Results, limitations, references"].map((t, i) => (
        <li key={t} className="flex items-center gap-4 border-b border-border py-3 text-[14px] last:border-0">
          <span className="font-mono text-[12px] text-blue">0{i + 1}</span>{t}
        </li>
      ))}
    </ol>
  );
}

function Capabilities() {
  const { signedIn } = useEntry();
  const [tab, setTab] = useState<TabId>("predict");
  const t = TABS.find((x) => x.id === tab)!;
  return (
    <section id="capabilities" className="scroll-mt-12 py-20 lg:py-28">
      <div className="mx-auto max-w-[1584px] px-4 sm:px-8">
        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
          <motion.div {...inView} variants={stagger()} className="max-w-3xl">
            <motion.p variants={reveal} className="text-[14px] text-text-2">What you can do</motion.p>
            <motion.h2 variants={reveal} className="mt-3 text-[32px] font-light leading-tight sm:text-[42px]">One platform for the full study, from patient input to published metrics</motion.h2>
            <motion.p variants={reveal} className="mt-5 max-w-2xl text-[16px] leading-relaxed text-text-2">
              Built for students, reviewers and clinicians-in-training who want to see how a quantum model behaves on real clinical data, not just read about it.
            </motion.p>
          </motion.div>
          <SectionFigure id="capabilities" aspect="aspect-[16/9]" sizes="(min-width: 1056px) 40vw, 100vw" />
        </div>

        <div role="tablist" aria-label="Capabilities" className="scrollbar-thin mt-12 flex overflow-x-auto overflow-y-hidden border-b border-border">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} role="tab" type="button" aria-selected={tab === id} aria-controls={`panel-${id}`} id={`tab-${id}`}
              onClick={() => setTab(id)}
              className={`relative flex min-h-12 shrink-0 items-center gap-2 px-4 text-[14px] transition-colors duration-[110ms] sm:px-6 ${
                tab === id ? "font-semibold text-text" : "text-text-2 hover:bg-layer hover:text-text"
              }`}>
              <Icon className="size-4" />{label}
              {tab === id && <motion.span layoutId="cap-tab" className="absolute inset-x-0 bottom-0 h-[3px] bg-blue" transition={{ duration: dur.moderate2, ease: ease.productive }} />}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={tab} role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { duration: dur.moderate2, ease: ease.entrance } }}
            exit={{ opacity: 0, transition: { duration: dur.fast2, ease: ease.exit } }}
            className="grid gap-10 bg-layer p-6 sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-12">
            <div className="flex flex-col">
              <h3 className="text-[28px] font-light leading-tight">{t.title}</h3>
              <p className="mt-5 text-[16px] leading-relaxed text-text-2">{t.text}</p>
              <ul className="mt-6 space-y-3 text-[14px]">
                {t.points.map((p) => <li key={p} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-blue" />{p}</li>)}
              </ul>
              <div className="mt-8 lg:mt-auto lg:pt-8">
                <PlatformLink to={t.to} className="link inline-flex items-center gap-2 text-[16px]">Open {t.label.toLowerCase()}</PlatformLink>
                {!signedIn && <p className="mt-2 text-[12px] text-text-2">Free account required. You'll be asked to sign in first.</p>}
              </div>
            </div>
            <TabVisual id={tab} />
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

/* ---------------- How it works ---------------- */

const STEPS = [
  ["Select qubits", "Binary Cuckoo Search with Lévy flights picks 4–8 clinical features, scored by inner cross-validated ROC-AUC with a penalty per qubit."],
  ["Encode", "Skewed lab values are log-scaled, standardized and mapped to rotation angles in [0, π], fitted on training folds only."],
  ["Convolve & pool", "Shared-weight two-qubit blocks act like CNN filters; pooling passes information along and halves the active qubits."],
  ["Measure & classify", "Pauli-Z readouts feed a small classical head that outputs the outcome score, trained end to end with PyTorch."],
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-12 border-t border-border py-20 lg:py-28">
      <div className="mx-auto max-w-[1584px] px-4 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-4">
          <motion.div {...inView} variants={stagger()} className="lg:col-span-1">
            <motion.p variants={reveal} className="text-[14px] text-text-2">How it works</motion.p>
            <motion.h2 variants={reveal} className="mt-3 text-[32px] font-light leading-tight">Four stages from clinical record to prediction</motion.h2>
            <motion.div variants={reveal} className="mt-6"><LearnMore to="/how-it-works">Full pipeline</LearnMore></motion.div>
            <SectionFigure id="how" aspect="aspect-[4/5]" className="mt-8 hidden lg:block"
              caption="3D render of a superconducting quantum computer. QHeartNet runs its circuit on the PennyLane simulator." />
          </motion.div>
          <motion.ol {...inView} variants={stagger(0.08)} className="grid gap-px sm:grid-cols-2 lg:col-span-3 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <motion.li key={title} variants={reveal} className="hover-tile flex min-h-64 flex-col bg-layer p-6 transition-colors duration-[110ms] hover:bg-layer-hover">
                <span className="font-mono text-[14px] text-blue">0{i + 1}</span>
                <h3 className="mt-10 text-[20px] font-normal">{title}</h3>
                <p className="mt-3 text-[14px] leading-relaxed text-text-2">{text}</p>
              </motion.li>
            ))}
          </motion.ol>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Results ---------------- */

function Results() {
  const metrics = useApi("metrics", api.metrics);
  const arch = useApi("arch", api.architecture);
  const m = metrics.data?.models;
  const bestClassical = m
    ? Object.entries(m).filter(([id]) => id !== "qcnn").sort((a, b) => b[1].cv.roc_auc.mean - a[1].cv.roc_auc.mean)[0]
    : null;

  const figures: { label: string; value?: number; fmt: (v: number) => string; sub: string }[] = [
    { label: "Hybrid QCNN ROC-AUC", value: m?.qcnn.cv.roc_auc.mean, fmt: (v) => num(v, 3), sub: m ? `± ${num(m.qcnn.cv.roc_auc.std, 3)} across folds` : "" },
    { label: "Best classical ROC-AUC", value: bestClassical?.[1].cv.roc_auc.mean, fmt: (v) => num(v, 3), sub: bestClassical ? `${SHORT_MODEL[bestClassical[0]]}, ${bestClassical[1].features === "cso" ? "CSO features" : "all features"}` : "" },
    { label: "Qubits after selection", value: arch.data?.n_qubits, fmt: (v) => Math.round(v).toString(), sub: "out of 11 clinical features" },
    { label: "Quantum parameters", value: arch.data?.parameters.quantum, fmt: (v) => Math.round(v).toString(), sub: arch.data ? `+ ${arch.data.parameters.classical} classical` : "" },
  ];

  return (
    <section id="results" className="relative scroll-mt-12 overflow-hidden bg-layer py-20 lg:py-28">
      <div aria-hidden className="grid-drift pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_60%)]" />
      <div className="relative mx-auto max-w-[1584px] px-4 sm:px-8">
        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <motion.div {...inView} variants={stagger()} className="max-w-3xl">
          <motion.p variants={reveal} className="text-[14px] text-text-2">Results</motion.p>
          <motion.h2 variants={reveal} className="mt-3 text-[32px] font-light leading-tight sm:text-[42px]">Numbers straight from the training pipeline</motion.h2>
          <motion.p variants={reveal} className="mt-4 text-[16px] leading-relaxed text-text-2">
            Every figure below is read live from the model artifacts. On this small dataset the QCNN performs comparably to classical models; the study does not claim a quantum advantage.
          </motion.p>
          <motion.div variants={reveal} className="mt-6"><LearnMore to="/results">See all seven models</LearnMore></motion.div>
        </motion.div>
        <SectionFigure id="results" aspect="aspect-[16/9]" sizes="(min-width: 1056px) 40vw, 100vw" className="hidden sm:block" />
        </div>
        <motion.div {...inView} variants={stagger(0.08)} className="mt-12 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
          {figures.map((f) => (
            <motion.div key={f.label} variants={reveal} className="hover-tile bg-bg p-6 transition-colors duration-[110ms] hover:bg-blue-10 lg:p-8">
              <p className="text-[14px] text-text-2">{f.label}</p>
              <div className="mt-8 text-[54px] font-light leading-none tracking-tight">
                {f.value === undefined ? <Skeleton className="h-12 w-32" /> : <CountUp value={f.value} format={f.fmt} duration={1.4} />}
              </div>
              <p className="mt-4 text-[14px] text-text-2">{f.sub}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- Responsible use ---------------- */

function ResponsibleUse() {
  const items: [string, string][] = [
    ["Prognosis, not diagnosis", "The model estimates the recorded outcome among patients who already have heart failure. It does not detect heart disease."],
    ["Not clinically validated", "This is an academic research prototype trained on 299 records. It must not be used for clinical decisions."],
    ["Anonymous by design", "Only clinical values and model outputs are stored, linked to your account. No names, contacts or patient identifiers."],
  ];
  return (
    <section id="responsible-use" className="scroll-mt-12 py-20 lg:py-28">
      <div className="mx-auto grid max-w-[1584px] gap-10 px-4 sm:px-8 lg:grid-cols-4">
        <motion.div {...inView} variants={stagger()}>
          <motion.p variants={reveal} className="text-[14px] text-text-2">Responsible use</motion.p>
          <motion.h2 variants={reveal} className="mt-3 text-[32px] font-light leading-tight">Built to be read correctly</motion.h2>
          <motion.div variants={reveal} className="mt-6"><LearnMore to="/responsible-use">Limitations & privacy</LearnMore></motion.div>
          <SectionFigure id="responsible" className="mt-8" />
        </motion.div>
        <motion.div {...inView} variants={stagger(0.08)} className="grid border-t border-border sm:grid-cols-3 lg:col-span-3">
          {items.map(([t, d]) => (
            <motion.div key={t} variants={reveal} className="border-b border-border py-6 sm:border-b-0 sm:pr-8">
              <h3 className="text-[20px] font-normal">{t}</h3>
              <p className="mt-3 text-[14px] leading-relaxed text-text-2">{d}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- CTA + footer ---------------- */

/* ---------------- What is QHeartNet ---------------- */

function WhatIs() {
  const cards = [
    { icon: Users, title: "The problem", text: "About one in three patients in the study cohort died during follow-up. Spotting higher-risk heart-failure patients early helps clinicians prioritise care." },
    { icon: Atom, title: "Our approach", text: "A hybrid model: a small quantum circuit (simulated with PennyLane) learns from a handful of qubits, and a tiny classical network turns its readout into an outcome score." },
    { icon: Check, title: "What you get", text: "A web platform to run the trained model live, see which features became qubits, and compare every number with classical machine learning." },
  ];
  return (
    <section id="what-is" className="scroll-mt-12 border-b border-border py-20 lg:py-28">
      <div className="mx-auto max-w-[1584px] px-4 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-4">
          <motion.div {...inView} variants={stagger()}>
            <motion.p variants={reveal} className="text-[14px] text-text-2">What is QHeartNet</motion.p>
            <motion.h2 variants={reveal} className="mt-3 text-[32px] font-light leading-tight">A research platform for quantum machine learning in cardiology</motion.h2>
            <SectionFigure id="what" className="mt-8" />
          </motion.div>
          <motion.div {...inView} variants={stagger(0.06)} className="lg:col-span-3">
            <motion.p variants={reveal} className="max-w-3xl text-[20px] font-light leading-relaxed">
              QHeartNet predicts whether a patient who already has heart failure is likely to survive the follow-up period, using eleven routine
              measurements taken at admission. It is a final-year research project that tests one question: can a compact quantum convolutional
              neural network, with qubits chosen by an optimization algorithm, keep up with classical models on real clinical data?
            </motion.p>
            <div className="mt-10 grid gap-px sm:grid-cols-3">
              {cards.map(({ icon: Icon, title, text }) => (
                <motion.div key={title} variants={reveal} className="hover-tile bg-layer p-6 transition-colors duration-[110ms] hover:bg-layer-hover">
                  <Icon className="size-6 text-blue" strokeWidth={1.5} />
                  <h3 className="mt-8 text-[20px] font-normal">{title}</h3>
                  <p className="mt-3 text-[14px] leading-relaxed text-text-2">{text}</p>
                </motion.div>
              ))}
            </div>
            <motion.div variants={reveal} className="mt-8"><LearnMore to="/about">Read the full introduction</LearnMore></motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Dataset teaser ---------------- */

function DatasetTeaser() {
  const stats = useApi("stats", api.datasetStats);
  const s = stats.data;
  const items = s ? [
    { l: "Patients", v: String(s.n_patients) },
    { l: "Deaths during follow-up", v: `${s.deaths} (${pct(s.death_rate)})` },
    { l: "Input features", v: `${s.n_features_used} of ${s.n_features_total}` },
    { l: "Missing values", v: String(s.missing_values) },
  ] : [];
  return (
    <section className="border-t border-border py-20 lg:py-28">
      <div className="mx-auto grid max-w-[1584px] gap-10 px-4 sm:px-8 lg:grid-cols-4">
        <motion.div {...inView} variants={stagger()}>
          <motion.p variants={reveal} className="text-[14px] text-text-2">Dataset</motion.p>
          <motion.h2 variants={reveal} className="mt-3 text-[32px] font-light leading-tight">Real clinical records, openly published</motion.h2>
          <motion.div variants={reveal} className="mt-6"><LearnMore to="/dataset">Explore the dataset</LearnMore></motion.div>
          <SectionFigure id="dataset" className="mt-8" />
        </motion.div>
        <div className="lg:col-span-3">
          <p className="max-w-3xl text-[16px] leading-relaxed text-text-2">
            The UCI Heart Failure Clinical Records dataset: patients admitted with left-ventricular systolic dysfunction, followed up over several months.
            Follow-up time is deliberately left out of the model because it is only known after the outcome.
          </p>
          <div className="mt-8 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
            {s ? items.map((i) => (
              <div key={i.l} className="hover-tile bg-bg p-6 transition-colors duration-[110ms] hover:bg-layer">
                <p className="text-[14px] text-text-2">{i.l}</p>
                <p className="mt-6 text-[32px] font-light leading-none">{i.v}</p>
              </div>
            )) : Array.from({ length: 4 }, (_, k) => <Skeleton key={k} className="h-32" />)}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <SiteShell>
      <Hero />
      <WhatIs />
      <Capabilities />
      <HowItWorks />
      <Results />
      <DatasetTeaser />
      <ResponsibleUse />
    </SiteShell>
  );
}
