import { Activity, ArrowRight, ChevronRight, HeartPulse, Sigma, Stethoscope, Users } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, type ReactNode } from "react";
import { Link } from "react-router";

import { NAV } from "../components/layout/nav";
import { ButtonLink } from "../components/ui/Button";
import { Card, CardTitle } from "../components/ui/Card";
import { CountUp } from "../components/ui/CountUp";
import { Notice, Skeleton } from "../components/ui/Feedback";
import { LiveStatus } from "../components/ui/LiveStatus";
import { Badge, PageHeader, RevealGroup } from "../components/ui/PageHeader";
import { api } from "../lib/api";
import { displayName, useAuth } from "../lib/auth";
import { patientKey, patientName, timeAgo } from "../lib/format";
import { dur, ease, reveal } from "../lib/motion";
import type { HistoryItem } from "../lib/types";
import { useApi } from "../lib/useApi";
import { useTick } from "../lib/useLiveHealth";

function Kpi({ icon, label, value, sub }: { icon: ReactNode; label: string; value: ReactNode; sub: string }) {
  return (
    <Card tone="layer" interactive className="hover-tile min-h-40">
      <div className="flex items-center justify-between">
        <p className="text-[14px] text-text-2">{label}</p>
        <span className="text-blue">{icon}</span>
      </div>
      <p className="mt-6 text-[42px] font-light leading-none tracking-tight text-text">{value}</p>
      <p className="mt-3 text-[12px] text-text-2">{sub}</p>
    </Card>
  );
}

/** Scores of the user's own saved predictions, oldest to newest. */
function ScoreTimeline({ items }: { items: HistoryItem[] }) {
  const pts = [...items].reverse();
  const W = 600, H = 160;
  const x = (i: number) => (pts.length === 1 ? W / 2 : (i / (pts.length - 1)) * W);
  const y = (s: number) => H - s * H;
  return (
    <svg viewBox={`-8 -8 ${W + 16} ${H + 16}`} className="h-auto w-full" role="img" aria-label="Scores of your saved predictions over time">
      <rect x={0} y={0} width={W} height={H / 2} fill="#fff1f1" />
      <rect x={0} y={H / 2} width={W} height={H / 2} fill="#defbe6" opacity={0.6} />
      <line x1={0} x2={W} y1={y(0.5)} y2={y(0.5)} stroke="#8d8d8d" strokeDasharray="4 4" />
      <text x={W - 4} y={y(0.5) - 6} textAnchor="end" fontSize={11} className="fill-text-2">threshold 0.5</text>
      {pts.length > 1 && (
        <motion.path d={pts.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.score)}`).join(" ")} fill="none" stroke="#0f62fe" strokeWidth={2}
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: dur.slow2, ease: ease.expressive }} />
      )}
      {pts.map((p, i) => (
        <motion.circle key={p.id} cx={x(i)} cy={y(p.score)} r={5} fill={p.prediction ? "#da1e28" : "#24a148"} stroke="#fff" strokeWidth={2}
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 + i * 0.03 }}>
          <title>{`${p.label ? p.label + " · " : ""}score ${p.score.toFixed(3)} · ${new Date(p.created_at).toLocaleString()}`}</title>
        </motion.circle>
      ))}
    </svg>
  );
}

type Patient = { key: string; name: string; items: HistoryItem[]; latest: HistoryItem };

/** Groups the user's predictions by patient name, most recently active patient first. */
function groupByPatient(items: HistoryItem[]): Patient[] {
  const map = new Map<string, HistoryItem[]>();
  for (const h of items) {
    const k = patientKey(h.label);
    map.set(k, [...(map.get(k) ?? []), h]);
  }
  return [...map.entries()]
    .map(([key, list]) => ({ key, name: patientName(list[0].label), items: list, latest: list[0] }))
    .sort((a, b) => +new Date(b.latest.created_at) - +new Date(a.latest.created_at));
}

/** Tiny score trend for one patient, oldest to newest. */
function Spark({ items }: { items: HistoryItem[] }) {
  const pts = [...items].reverse().slice(-12);
  if (pts.length < 2) return <span className="text-[12px] text-text-3">1 visit</span>;
  const W = 88, H = 24;
  const d = pts.map((p, i) => `${i ? "L" : "M"}${(i / (pts.length - 1)) * W},${H - p.score * H}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`-2 -2 ${W + 4} ${H + 4}`} className="h-6 w-[92px]" aria-hidden>
      <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="#c6c6c6" strokeDasharray="2 3" />
      <motion.path d={d} fill="none" stroke="#0f62fe" strokeWidth={1.5} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
        transition={{ duration: dur.slow2, ease: ease.expressive }} />
      <circle cx={W} cy={H - last.score * H} r={2.5} fill={last.prediction ? "#da1e28" : "#24a148"} />
    </svg>
  );
}

function PatientTable({ patients }: { patients: Patient[] }) {
  const shown = patients.slice(0, 12);
  return (
    <div className="-mx-6 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-[620px] text-[14px]">
        <thead>
          <tr className="border-b border-border text-left text-[12px] text-text-2">
            <th className="py-2 pl-6 pr-3 font-normal sm:pl-0">Patient</th>
            <th className="px-3 py-2 font-normal">Latest result</th>
            <th className="px-3 py-2 text-right font-normal">Score</th>
            <th className="px-3 py-2 font-normal">Trend</th>
            <th className="px-3 py-2 text-right font-normal">Predictions</th>
            <th className="py-2 pl-3 pr-6 font-normal sm:pr-0">Last updated</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((p, i) => (
            <motion.tr key={p.key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: dur.moderate2, delay: i * 0.03, ease: ease.entrance }}
              className="group border-b border-border transition-colors duration-[110ms] hover:bg-layer">
              <td className="py-3 pl-6 pr-3 sm:pl-0">
                <Link to={`/app/history?patient=${encodeURIComponent(p.latest.label ?? "")}`} className="flex items-center gap-3 font-semibold text-text">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-10 text-[12px] font-semibold text-blue">
                    {p.latest.label ? p.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() : "?"}
                  </span>
                  <span className={p.latest.label ? "" : "font-normal text-text-3"}>{p.name}</span>
                  <ChevronRight className="size-4 text-blue opacity-0 transition-[opacity,transform] duration-[240ms] group-hover:translate-x-1 group-hover:opacity-100" />
                </Link>
              </td>
              <td className="px-3 py-3"><Badge tone={p.latest.prediction ? "risk" : "safe"}>{p.latest.prediction ? "Death recorded" : "Survival"}</Badge></td>
              <td className="px-3 py-3 text-right font-mono tabular-nums">{p.latest.score.toFixed(3)}</td>
              <td className="px-3 py-3"><Spark items={p.items} /></td>
              <td className="px-3 py-3 text-right tabular-nums">{p.items.length}</td>
              <td className="py-3 pl-3 pr-6 text-[13px] text-text-2 sm:pr-0" title={new Date(p.latest.created_at).toLocaleString()}>{timeAgo(p.latest.created_at)}</td>
            </motion.tr>
          ))}
        </tbody>
      </table>
      {patients.length > shown.length && (
        <p className="mt-3 px-6 text-[12px] text-text-2 sm:px-0">Showing the 12 most recent of {patients.length} patients. <Link to="/app/history" className="link">See all in My predictions</Link></p>
      )}
    </div>
  );
}

function EmptyState({ name }: { name: string }) {
  return (
    <motion.div variants={reveal} className="relative overflow-hidden bg-layer p-8 sm:p-12">
      <div aria-hidden className="grid-drift pointer-events-none absolute inset-0 [mask-image:radial-gradient(60%_90%_at_90%_20%,black,transparent_70%)]" />
      <div className="relative max-w-2xl">
        <p className="text-[14px] text-text-2">Your workspace is ready</p>
        <h2 className="mt-3 text-[32px] font-light leading-tight">Hi {name}, run your first prediction</h2>
        <p className="mt-4 text-[16px] leading-relaxed text-text-2">
          Your dashboard fills up with your own work: every prediction you save appears here, grouped by patient.
          Nothing is pre-loaded and no one else can see your data.
        </p>
        <ol className="mt-8 grid gap-px sm:grid-cols-3">
          {["Enter the 11 admission values", "Watch the live result as you type", "Save it under the patient's name"].map((t, i) => (
            <li key={t} className="bg-bg p-4 text-[14px]"><span className="mr-2 font-mono text-blue">0{i + 1}</span>{t}</li>
          ))}
        </ol>
        <ButtonLink to="/app/predict" arrow className="mt-8 w-full sm:w-72">Start a prediction</ButtonLink>
      </div>
    </motion.div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const name = displayName(user);
  const history = useApi("dash-history", () => api.history(500), { cached: false });
  const arch = useApi("arch", api.architecture);
  const reload = history.reload;
  useTick(10000);

  useEffect(() => {
    const id = setInterval(() => { if (document.visibilityState === "visible") void reload(); }, 20000);
    return () => clearInterval(id);
  }, [reload]);

  const items = useMemo(() => history.data ?? [], [history.data]);
  const patients = useMemo(() => groupByPatient(items), [items]);
  const highRisk = patients.filter((p) => p.latest.prediction === 1).length;
  const avg = items.length ? items.reduce((a, h) => a + h.score, 0) / items.length : 0;
  const latest = items[0];

  return (
    <>
      <PageHeader
        eyebrow={`Welcome back, ${name}`}
        title="Your dashboard"
        description="Your patients at a glance. Everything here comes from predictions you saved, grouped by patient, and it updates automatically."
        actions={<ButtonLink to="/app/predict" size="md" icon={<Stethoscope className="size-4" />}>New prediction</ButtonLink>}
      />

      {history.error ? (
        <Notice tone="error">{history.error.message}</Notice>
      ) : !history.data ? (
        <div className="grid gap-px sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40" />)}</div>
      ) : items.length === 0 ? (
        <RevealGroup><EmptyState name={name} /></RevealGroup>
      ) : (
        <>
          <RevealGroup className="grid gap-px sm:grid-cols-2 xl:grid-cols-4">
            <Kpi icon={<Users className="size-4" />} label="Patients" value={<CountUp value={patients.length} format={(v) => Math.round(v).toString()} />}
              sub="Grouped by the name you entered" />
            <Kpi icon={<Sigma className="size-4" />} label="Saved predictions" value={<CountUp value={items.length} format={(v) => Math.round(v).toString()} />}
              sub={items.length === 500 ? "Showing your latest 500" : "Across all patients"} />
            <Kpi icon={<HeartPulse className="size-4" />} label="High-risk patients" value={<CountUp value={highRisk} format={(v) => Math.round(v).toString()} />}
              sub="Latest prediction: death recorded" />
            <Kpi icon={<Activity className="size-4" />} label="Average model score" value={<CountUp value={avg} format={(v) => v.toFixed(3)} />}
              sub="Not a calibrated probability" />
          </RevealGroup>

          <RevealGroup className="mt-8 grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardTitle icon={<Users className="size-4" />} title="Patients" hint="Each row is one patient's most recent prediction. Open a patient to see every prediction saved for them."
                action={<Link to="/app/history" className="link text-[14px]">My predictions</Link>} />
              <PatientTable patients={patients} />
            </Card>
            <Card className="lg:col-span-2">
              <CardTitle icon={<HeartPulse className="size-4" />} title="Latest prediction"
                action={<Link to="/app/history" className="link text-[14px]">All predictions</Link>} />
              {latest && (
                <div>
                  <p className="text-[20px]">{latest.label || <span className="text-text-3">Unnamed patient</span>}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <Badge tone={latest.prediction ? "risk" : "safe"}>{latest.prediction ? "Death recorded" : "Survival recorded"}</Badge>
                    <span className="font-mono text-[14px]">score {latest.score.toFixed(3)}</span>
                  </div>
                  <dl className="mt-6 grid grid-cols-3 gap-px text-[14px]">
                    {[["Age", latest.inputs.age], ["Ejection fraction", `${latest.inputs.ejection_fraction}%`], ["Serum creatinine", latest.inputs.serum_creatinine]].map(([k, v]) => (
                      <div key={k as string} className="bg-layer p-3"><dt className="text-[12px] text-text-2">{k}</dt><dd className="mt-1 font-mono">{v}</dd></div>
                    ))}
                  </dl>
                  <p className="mt-4 text-[12px] text-text-2">Saved {timeAgo(latest.created_at)}</p>
                </div>
              )}
            </Card>
          </RevealGroup>

          <RevealGroup className="mt-6">
            <Card>
              <CardTitle icon={<Activity className="size-4" />} title="Score timeline" hint="Every saved prediction across your patients, oldest on the left. Hover a dot for the patient and time." />
              <ScoreTimeline items={items.slice(0, 60)} />
              <div className="mt-3 flex gap-6 text-[12px] text-text-2">
                <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-danger" />Death recorded</span>
                <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-success" />Survival recorded</span>
              </div>
            </Card>
          </RevealGroup>
        </>
      )}

      <h2 className="mb-4 mt-12 text-[20px] font-normal">Workspace</h2>
      <RevealGroup className="grid gap-px sm:grid-cols-2 lg:grid-cols-3">
        {NAV.slice(1).map(({ to, label, icon: Icon, description }) => (
          <motion.div key={to} variants={reveal}>
            <Link to={to} className="group block h-full">
              <Card tone="layer" interactive className="hover-tile flex h-full min-h-44 flex-col">
                <Icon className="size-6 text-blue" strokeWidth={1.5} />
                <p className="mt-6 text-[20px] font-normal leading-snug text-text">{label}</p>
                <p className="mt-2 text-[14px] leading-relaxed text-text-2">{description}</p>
                <ArrowRight className="tile-arrow mt-auto size-5 self-end text-blue" />
              </Card>
            </Link>
          </motion.div>
        ))}
      </RevealGroup>

      <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 text-[14px] text-text-2 sm:flex-row sm:items-center sm:justify-between">
        <LiveStatus />
        <span>{arch.data ? `Hybrid QCNN · ${arch.data.n_qubits} qubits · trained ${new Date(arch.data.meta.generated_at).toLocaleDateString()}` : "Hybrid QCNN"}</span>
      </div>
    </>
  );
}
