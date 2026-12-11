import { ChevronDown, Search, Stethoscope, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { Fragment, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";

import { ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Notice, Skeleton } from "../components/ui/Feedback";
import { Badge, PageHeader } from "../components/ui/PageHeader";
import { api } from "../lib/api";
import { patientKey, patientName, timeAgo } from "../lib/format";
import { dur, ease } from "../lib/motion";
import type { HistoryItem } from "../lib/types";
import { useApi } from "../lib/useApi";
import { useTick } from "../lib/useLiveHealth";

type Filter = "all" | "death" | "survival";

const INPUT_LABELS: Record<string, string> = {
  age: "Age", sex: "Sex", smoking: "Smoking", anaemia: "Anaemia", diabetes: "Diabetes", high_blood_pressure: "High BP",
  ejection_fraction: "Ejection fraction %", serum_creatinine: "Serum creatinine", serum_sodium: "Serum sodium",
  creatinine_phosphokinase: "CPK", platelets: "Platelets",
};
const show = (k: string, v: number) =>
  k === "sex" ? (v ? "Male" : "Female") : ["smoking", "anaemia", "diabetes", "high_blood_pressure"].includes(k) ? (v ? "Yes" : "No") : String(v);

export default function HistoryPage() {
  const { data, error, loading, reload } = useApi("history-page", () => api.history(500), { cached: false });
  const [rows, setRows] = useState<HistoryItem[]>([]);
  const [params, setParams] = useSearchParams();
  const [query, setQueryState] = useState(() => params.get("patient") ?? "");
  const setQuery = (q: string) => { setQueryState(q); setParams(q.trim() ? { patient: q } : {}, { replace: true }); };
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  useTick(10000);

  useEffect(() => { if (data) setRows(data); }, [data]);
  useEffect(() => {
    const id = setInterval(() => { if (document.visibilityState === "visible") void reload(); }, 30000);
    return () => clearInterval(id);
  }, [reload]);

  const shown = useMemo(() => rows.filter((r) =>
    (filter === "all" || (filter === "death") === (r.prediction === 1)) &&
    (!query.trim() || patientName(r.label).toLowerCase().includes(query.trim().toLowerCase()))), [rows, filter, query]);

  const deaths = rows.filter((r) => r.prediction === 1).length;
  const patients = new Set(rows.map((r) => patientKey(r.label))).size;

  async function remove(id: string) {
    setBusyId(id);
    setActionError(null);
    try {
      await api.deletePrediction(id);
      setRows((rs) => rs.filter((r) => r.id !== id));
      setConfirmId(null);
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  const unavailable = error && /not configured/i.test(error.message);

  return (
    <>
      <PageHeader
        eyebrow="Model"
        title="My predictions"
        description="Everything you have saved, newest first, visible only to your account. Search by patient, open a row to see every input, or delete what you no longer need."
        actions={<ButtonLink to="/app/predict" size="md" icon={<Stethoscope className="size-4" />}>New prediction</ButtonLink>}
      />

      {unavailable ? (
        <Notice tone="warn">Saved history isn't available: the model server this page talks to has no database key configured (for local runs, set SUPABASE_SERVICE_ROLE_KEY in backend/.env). Predictions still run, but are not stored.</Notice>
      ) : error ? (
        <Notice tone="error">{error.message}</Notice>
      ) : (
        <>
          <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-4">
            {[["Patients", patients], ["Saved predictions", rows.length], ["Death recorded (high risk)", deaths], ["Survival recorded", rows.length - deaths]].map(([l, v]) => (
              <Card key={l as string} tone="layer" className="hover-tile">
                <p className="text-[14px] text-text-2">{l}</p>
                <p className="mt-4 text-[36px] font-light leading-none">{data ? v : "–"}</p>
              </Card>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-px sm:flex-row">
            <label className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-text-2" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by patient name"
                className="h-12 w-full border-0 border-b border-border-strong bg-field pl-11 pr-4 text-[14px] outline-none focus:outline-2 focus:-outline-offset-2 focus:outline-blue" />
            </label>
            <div className="flex border border-inverse" role="radiogroup" aria-label="Filter by result">
              {(["all", "death", "survival"] as Filter[]).map((f) => (
                <button key={f} type="button" role="radio" aria-checked={filter === f} onClick={() => setFilter(f)}
                  className={`relative h-[46px] px-4 text-[14px] capitalize transition-colors duration-[110ms] ${filter === f ? "text-white" : "text-text-2 hover:bg-layer-hover"}`}>
                  {filter === f && <motion.span layoutId="hist-filter" className="absolute inset-0 bg-inverse" transition={{ duration: dur.fast2, ease: ease.productive }} />}
                  <span className="relative">{f}</span>
                </button>
              ))}
            </div>
          </div>

          {actionError && <div className="mt-4"><Notice tone="error">{actionError}</Notice></div>}

          <div className="mt-6 overflow-x-auto">
            {!data && loading ? (
              <div className="space-y-px">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
            ) : shown.length === 0 ? (
              <div className="bg-layer px-6 py-12 text-center">
                <p className="text-[16px]">{rows.length ? "No predictions match this search." : "You haven't saved any predictions yet."}</p>
                {!rows.length && <ButtonLink to="/app/predict" variant="tertiary" size="md" className="mx-auto mt-6 w-fit" arrow>Run your first prediction</ButtonLink>}
              </div>
            ) : (
              <table className="w-full min-w-[760px] text-[14px]">
                <thead>
                  <tr className="bg-layer-2 text-left">
                    <th className="h-12 w-10 px-4" />
                    <th className="h-12 px-4 font-semibold">Patient</th>
                    <th className="h-12 px-4 font-semibold">Result</th>
                    <th className="h-12 px-4 text-right font-semibold">Score</th>
                    <th className="h-12 px-4 font-semibold">Key inputs</th>
                    <th className="h-12 px-4 font-semibold">Saved</th>
                    <th className="h-12 px-4 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                    {shown.map((h) => (
                      <Fragment key={h.id}>
                        <motion.tr layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                          transition={{ duration: dur.moderate2, ease: ease.productive }}
                          className="group border-b border-border transition-colors duration-[110ms] hover:bg-layer">
                          <td className="px-4">
                            <button type="button" onClick={() => setOpenId(openId === h.id ? null : h.id)} aria-expanded={openId === h.id}
                              aria-label="Show all inputs" className="grid size-8 place-items-center hover:bg-layer-hover">
                              <ChevronDown className={`size-4 transition-transform duration-[240ms] ${openId === h.id ? "rotate-180" : ""}`} />
                            </button>
                          </td>
                          <td className="h-12 px-4 font-semibold">{h.label || <span className="font-normal text-text-3">Unnamed patient</span>}</td>
                          <td className="h-12 px-4"><Badge tone={h.prediction ? "risk" : "safe"}>{h.prediction ? "Death recorded" : "Survival"}</Badge></td>
                          <td className="h-12 px-4 text-right font-mono tabular-nums">{h.score.toFixed(3)}</td>
                          <td className="h-12 px-4 text-[13px] text-text-2">Age {h.inputs.age} · EF {h.inputs.ejection_fraction}% · SCr {h.inputs.serum_creatinine}</td>
                          <td className="h-12 px-4 text-[13px] text-text-2" title={timeAgo(h.created_at)}>{new Date(h.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td>
                          <td className="h-12 px-4 text-right">
                            {confirmId === h.id ? (
                              <span className="inline-flex items-center gap-px">
                                <button type="button" disabled={busyId === h.id} onClick={() => remove(h.id)}
                                  className="h-8 bg-danger px-3 text-[13px] text-white hover:bg-[#b81921] disabled:opacity-60">{busyId === h.id ? "Deleting…" : "Delete"}</button>
                                <button type="button" onClick={() => setConfirmId(null)} className="h-8 px-3 text-[13px] text-blue hover:bg-layer-hover">Cancel</button>
                              </span>
                            ) : (
                              <button type="button" onClick={() => setConfirmId(h.id)} aria-label="Delete prediction" title="Delete"
                                className="grid size-8 place-items-center text-text-2 opacity-60 transition-[opacity,color] duration-[110ms] hover:text-danger group-hover:opacity-100 ml-auto">
                                <Trash2 className="size-4" />
                              </button>
                            )}
                          </td>
                        </motion.tr>
                        {openId === h.id && (
                          <tr className="border-b border-border bg-layer">
                            <td colSpan={7} className="px-4 py-4">
                              <motion.dl initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: dur.moderate2 }}
                                className="grid gap-x-8 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
                                {Object.entries(h.inputs).map(([k, v]) => (
                                  <div key={k}><dt className="text-[12px] text-text-2">{INPUT_LABELS[k] ?? k}</dt><dd className="font-mono text-[14px]">{show(k, v)}</dd></div>
                                ))}
                                <div><dt className="text-[12px] text-text-2">Model version</dt><dd className="font-mono text-[12px]">{h.model_version}</dd></div>
                              </motion.dl>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))}
                </tbody>
              </table>
            )}
          </div>
          <p className="mt-4 text-[12px] text-text-3">Showing {shown.length} of {rows.length}{rows.length === 500 ? " (latest 500)" : ""}. Deleting is permanent. Refreshes every 30 seconds.</p>
        </>
      )}
    </>
  );
}
