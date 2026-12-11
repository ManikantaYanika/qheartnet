import { Beaker, FlaskConical, IdCard, Loader2, RotateCcw, Sparkles, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";

import { Button } from "../components/ui/Button";
import { Card, CardTitle } from "../components/ui/Card";
import { ErrorState, Notice, PageSkeleton } from "../components/ui/Feedback";
import { PageHeader, RevealGroup } from "../components/ui/PageHeader";
import { api } from "../lib/api";
import type { FeatureMeta, Prediction } from "../lib/types";
import { useApi } from "../lib/useApi";
import { HistoryList } from "./predict/HistoryList";
import { ResultPanel } from "./predict/ResultPanel";

const GROUPS: { title: string; hint: string; icon: ReactNode; fields: string[] }[] = [
  { title: "Patient profile", hint: "Demographics and lifestyle", icon: <UserRound className="size-4" />, fields: ["age", "sex", "smoking"] },
  { title: "Comorbidities", hint: "Conditions recorded at admission", icon: <Beaker className="size-4" />, fields: ["anaemia", "diabetes", "high_blood_pressure"] },
  { title: "Laboratory & cardiac measures", hint: "Values at admission, with units", icon: <FlaskConical className="size-4" />, fields: ["ejection_fraction", "serum_creatinine", "serum_sodium", "creatinine_phosphokinase", "platelets"] },
];

type Values = Record<string, string>;

function validate(f: FeatureMeta, raw: string): string | null {
  if (raw === "") return "Required";
  if (f.type === "binary") return raw === "0" || raw === "1" ? null : "Choose an option";
  const v = Number(raw);
  if (!Number.isFinite(v)) return "Enter a number";
  if (f.min !== undefined && v < f.min) return `Must be at least ${f.min}`;
  if (f.max !== undefined && v > f.max) return `Must be at most ${f.max}`;
  return null;
}

function BinaryToggle({ f, value, onChange }: { f: FeatureMeta; value: string; onChange: (v: string) => void }) {
  const opts = f.options ? [["0", f.options["0"]], ["1", f.options["1"]]] : [["0", "No"], ["1", "Yes"]];
  return (
    <div role="radiogroup" aria-label={f.label} className="relative grid h-10 grid-cols-2 border border-inverse">
      {opts.map(([v, label]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={`relative z-10 text-[14px] transition-colors duration-[110ms] ${value === v ? "text-white" : "text-text-2 hover:bg-layer-hover hover:text-text"}`}>
          {value === v && (
            <motion.span layoutId={`toggle-${f.name}`} className="absolute inset-0 -z-10 bg-inverse"
              transition={{ duration: 0.11, ease: [0.2, 0, 0.38, 0.9] }} />
          )}
          {label}
        </button>
      ))}
    </div>
  );
}

export default function PredictPage() {
  const features = useApi("features", api.features);
  const stats = useApi("stats", api.datasetStats);
  const [values, setValues] = useState<Values>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<Prediction | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [historyKey, setHistoryKey] = useState(0);
  const [liveMode, setLiveMode] = useState(true);
  const [patientName, setPatientName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [liveBusy, setLiveBusy] = useState(false);
  const seq = useRef(0);

  const byName = useMemo(() => Object.fromEntries((features.data ?? []).map((f) => [f.name, f])), [features.data]);

  // Live mode: once every field is valid, re-run the model (without saving) 450 ms after the last change.
  useEffect(() => {
    if (!liveMode || !features.data) return;
    if (!features.data.every((f) => validate(f, values[f.name] ?? "") === null)) return;
    const id = setTimeout(async () => {
      const my = ++seq.current;
      setLiveBusy(true);
      try {
        const payload = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, Number(v)]));
        const res = await api.predict(payload, false);
        if (my === seq.current) { setResult(res); setIsPreview(true); setSubmitError(null); }
      } catch (err) {
        if (my === seq.current) setSubmitError((err as Error).message);
      } finally {
        if (my === seq.current) setLiveBusy(false);
      }
    }, 450);
    return () => clearTimeout(id);
  }, [values, liveMode, features.data]);

  if (features.error) return <ErrorState error={features.error} onRetry={features.reload} />;
  if (!features.data) return <PageSkeleton />;

  const errors = Object.fromEntries(features.data.map((f) => [f.name, validate(f, values[f.name] ?? "")]));
  const invalid = Object.values(errors).some(Boolean);

  const set = (name: string, v: string) => setValues((s) => ({ ...s, [name]: v }));

  const fillMedians = () => {
    if (!stats.data) return;
    const next: Values = {};
    for (const f of features.data!) {
      if (f.type === "binary") next[f.name] = "0";
      else {
        const med = stats.data.numeric_summary[f.name].median;
        next[f.name] = String(f.name === "serum_creatinine" ? Number(med.toFixed(2)) : Math.round(med));
      }
    }
    setValues(next);
    setTouched({});
  };

  const nameError = patientName.trim() ? null : "Enter the patient's name to save this prediction.";

  const reset = () => { seq.current++; setValues({}); setTouched({}); setPatientName(""); setNameTouched(false); setResult(null); setIsPreview(false); setSubmitError(null); };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(Object.fromEntries(features.data!.map((f) => [f.name, true])));
    setNameTouched(true);
    if (invalid || nameError) {
      if (nameError) document.getElementById("patient-name")?.focus();
      return;
    }
    seq.current++;
    setLiveBusy(false);
    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, Number(v)]));
      const res = await api.predict(payload, true, patientName.trim());
      setResult(res);
      setIsPreview(false);
      setHistoryKey((k) => k + 1);
      if (window.matchMedia("(max-width: 1023px)").matches) {
        setTimeout(() => document.getElementById("result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
      }
    } catch (err) {
      setSubmitError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Module 2"
        title="Patient data & prediction"
        description="Enter admission-time clinical values. With live mode on, the trained hybrid QCNN re-runs on the server as you type and shows the qubit encoding and circuit readout in real time."
        actions={
          <>
            <Button variant="tertiary" size="md" onClick={fillMedians} disabled={!stats.data} icon={<Sparkles className="size-4" />}>
              Dataset medians
            </Button>
            <Button variant="ghost" size="md" onClick={reset} icon={<RotateCcw className="size-4" />}>Reset</Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <form onSubmit={onSubmit} noValidate>
          <RevealGroup className="space-y-4">
            <Card>
              <CardTitle icon={<IdCard className="size-4" />} title="Patient" hint="The name is saved with the prediction so you can follow each patient in your dashboard and My predictions. Only your account can see it." />
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="patient-name" className="mb-2 block text-[12px] tracking-[0.32px] text-text-2">Patient name</label>
                  <input id="patient-name" value={patientName} maxLength={80} autoComplete="off"
                    onChange={(e) => setPatientName(e.target.value.slice(0, 80))} onBlur={() => setNameTouched(true)}
                    placeholder="e.g. Ravi Kumar" aria-invalid={nameTouched && !!nameError}
                    aria-describedby={nameTouched && nameError ? "patient-name-err" : undefined}
                    className={`h-10 w-full border-0 border-b bg-field px-4 text-[14px] text-text outline-none placeholder:text-text-3 focus:outline-2 focus:-outline-offset-2 focus:outline-blue ${
                      nameTouched && nameError ? "border-danger outline-2 -outline-offset-2 outline-danger" : "border-border-strong"}`} />
                  <AnimatePresence>
                    {nameTouched && nameError && (
                      <motion.p id="patient-name-err" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                        className="mt-1.5 text-[12px] text-danger">{nameError}</motion.p>
                    )}
                  </AnimatePresence>
                </div>
                <p className="self-end pb-2 text-[12px] leading-relaxed text-text-2">
                  Live previews run without a name. The name is only needed when you press <span className="font-semibold">Run &amp; save</span>.
                </p>
              </div>
            </Card>
            {GROUPS.map((g) => (
              <Card key={g.title}>
                <CardTitle icon={g.icon} title={g.title} hint={g.hint} />
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {g.fields.map((name) => {
                    const f = byName[name];
                    if (!f) return null;
                    const err = touched[name] ? errors[name] : null;
                    const id = `f-${name}`;
                    return (
                      <div key={name}>
                        <label htmlFor={id} className="mb-2 flex items-baseline justify-between text-[12px] tracking-[0.32px] text-text-2">
                          {f.label}
                          {f.unit && <span className="font-mono text-[11px] text-text-3">{f.unit}</span>}
                        </label>
                        {f.type === "binary" ? (
                          <BinaryToggle f={f} value={values[name] ?? ""} onChange={(v) => { set(name, v); setTouched((t) => ({ ...t, [name]: true })); }} />
                        ) : (
                          <input
                            id={id}
                            type="number"
                            inputMode="decimal"
                            step="any"
                            min={f.min}
                            max={f.max}
                            value={values[name] ?? ""}
                            placeholder={f.min !== undefined ? `${f.min} – ${f.max}` : ""}
                            onChange={(e) => set(name, e.target.value)}
                            onBlur={() => setTouched((t) => ({ ...t, [name]: true }))}
                            aria-invalid={!!err}
                            aria-describedby={err ? `${id}-err` : undefined}
                            className={`h-10 w-full border-0 border-b bg-field px-4 font-mono text-[14px] tabular-nums text-text outline-none placeholder:text-text-3 focus:outline-2 focus:-outline-offset-2 focus:outline-blue ${
                              err ? "border-danger outline-2 -outline-offset-2 outline-danger" : "border-border-strong"
                            }`}
                          />
                        )}
                        <AnimatePresence>
                          {err && (
                            <motion.p id={`${id}-err`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                              className="mt-1.5 text-[12px] text-danger">
                              {err}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
            <div className="flex flex-col gap-4 bg-layer p-4 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex cursor-pointer items-center gap-3 text-[14px]">
                <button type="button" role="switch" aria-checked={liveMode} onClick={() => setLiveMode((m) => !m)}
                  className={`relative h-6 w-12 shrink-0 rounded-full transition-colors duration-[110ms] ${liveMode ? "bg-success" : "bg-[#8d8d8d]"}`}>
                  <motion.span className="absolute top-[3px] size-[18px] rounded-full bg-white" animate={{ left: liveMode ? 27 : 3 }}
                    transition={{ duration: 0.11, ease: [0.2, 0, 0.38, 0.9] }} />
                </button>
                <span>
                  <span className="font-semibold">Live mode</span>
                  <span className="block text-[12px] text-text-2">Result updates as you type. Previews are not saved.</span>
                </span>
              </label>
              <Button type="submit" disabled={submitting} arrow={!submitting} className="w-full sm:w-auto sm:min-w-60">
                {submitting ? <><Loader2 className="size-4 animate-spin" /> Running quantum circuit…</> : "Run & save to history"}
              </Button>
            </div>
            {submitError && <Notice tone="warn">{submitError}</Notice>}
          </RevealGroup>
        </form>

        <div id="result" className="scroll-mt-16 lg:sticky lg:top-20 lg:self-start">
          <ResultPanel result={result} loading={submitting} preview={isPreview} updating={liveBusy} />
        </div>
      </div>

      <div className="mt-4">
        <HistoryList refreshKey={historyKey} />
      </div>
    </>
  );
}
