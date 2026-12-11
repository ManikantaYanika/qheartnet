import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";

import type { Architecture } from "../../lib/types";

type Column =
  | { kind: "enc"; step: number }
  | { kind: "conv"; step: number; layer: number; pairs: [number, number][] }
  | { kind: "pool"; step: number; layer: number; pairs: [number, number][] }
  | { kind: "measure"; step: number };

const WIRE_GAP = 52;
const TOP = 40;
const LABEL_W = 168;
const COL_W = 78;
const HEAD_W = 132;

function buildColumns(arch: Architecture) {
  const cols: Column[] = [{ kind: "enc", step: 0 }];
  const steps = [{
    title: "Angle encoding",
    text: "Each Cuckoo-selected clinical feature is scaled to an angle in [0, π] and loaded onto its own qubit with an RY rotation.",
  }];
  arch.layers.forEach((layer, li) => {
    const pos = (q: number) => layer.active_in.indexOf(q);
    const even = layer.conv.filter(([a]) => pos(a) % 2 === 0);
    const odd = layer.conv.filter(([a]) => pos(a) % 2 === 1);
    const convStep = steps.length;
    cols.push({ kind: "conv", step: convStep, layer: li, pairs: even });
    if (odd.length) cols.push({ kind: "conv", step: convStep, layer: li, pairs: odd });
    steps.push({
      title: `Quantum convolution ${li + 1}`,
      text: `A trainable two-qubit block U${li + 1} slides over neighbouring qubits (${layer.active_in.length} active). Its parameters are shared across the layer, like a CNN filter.`,
    });
    cols.push({ kind: "pool", step: steps.length, layer: li, pairs: layer.pool });
    steps.push({
      title: `Quantum pooling ${li + 1}`,
      text: `Controlled rotations V${li + 1} pass information from one qubit to its neighbour, then the source qubit is dropped: ${layer.active_in.length} → ${layer.active_out.length} active qubits.`,
    });
  });
  cols.push({ kind: "measure", step: steps.length });
  steps.push({
    title: "Measurement + classical head",
    text: `Pauli-Z expectation values of qubits ${arch.readout_qubits.map((q) => `q${q}`).join(" and ")} feed a small classical neural network that outputs the outcome probability.`,
  });
  return { cols, steps };
}

export function CircuitDiagram({ arch }: { arch: Architecture }) {
  const reduce = useReducedMotion();
  const { cols, steps } = useMemo(() => buildColumns(arch), [arch]);
  const [step, setStep] = useState(-1); // -1 = show everything
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStep((s) => (s + 1 >= steps.length ? 0 : s + 1));
    }, 2200);
    return () => clearInterval(id);
  }, [playing, steps.length]);

  const n = arch.n_qubits;
  const colX = (i: number) => LABEL_W + 24 + i * COL_W + COL_W / 2;
  const measureX = colX(cols.length - 1);
  const width = measureX + COL_W / 2 + HEAD_W + 24;
  const height = TOP + (n - 1) * WIRE_GAP + 48;
  const y = (q: number) => TOP + q * WIRE_GAP;

  // Where each wire ends: at the pooling column that drops it, else at measurement.
  const wireEnd: number[] = Array.from({ length: n }, () => measureX);
  cols.forEach((c, i) => {
    if (c.kind === "pool") c.pairs.forEach(([src]) => { wireEnd[src] = colX(i); });
  });

  const dim = (s: number) => (step === -1 || step === s ? 1 : 0.18);
  const headX = measureX + COL_W / 2 + 20;
  const readMid = arch.readout_qubits.reduce((a, q) => a + y(q), 0) / arch.readout_qubits.length;

  return (
    <div>
      <div className="scrollbar-thin -mx-2 overflow-x-auto px-2 pb-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="mx-auto h-auto w-full min-w-[680px] max-w-[920px]"
          role="img"
          aria-label={`Quantum convolutional neural network circuit with ${n} qubits`}
        >
          <defs>
            <linearGradient id="sweep" x1="0" x2="1">
              <stop offset="0" stopColor="#0f62fe" stopOpacity="0" />
              <stop offset="0.5" stopColor="#0f62fe" stopOpacity="0.12" />
              <stop offset="1" stopColor="#0f62fe" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Qubit labels */}
          {arch.qubit_map.map((qm) => (
            <g key={qm.qubit} style={{ opacity: dim(0) === 1 || step === -1 ? 1 : 0.55 }}>
              <text x={8} y={y(qm.qubit) - 3} className="fill-text font-mono" fontSize={12}>q{qm.qubit}</text>
              <text x={8} y={y(qm.qubit) + 12} className="fill-text-2" fontSize={10.5}>
                {qm.label.length > 24 ? `${qm.label.slice(0, 23)}…` : qm.label}
              </text>
            </g>
          ))}

          {/* Wires */}
          {Array.from({ length: n }, (_, q) => (
            <g key={q}>
              <motion.line
                x1={LABEL_W} x2={wireEnd[q]} y1={y(q)} y2={y(q)}
                stroke="#8d8d8d" strokeWidth={1.25}
                initial={reduce ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, delay: q * 0.05, ease: [0.4, 0.14, 0.3, 1] }}
              />
              {wireEnd[q] < measureX && (
                <line x1={wireEnd[q]} x2={measureX} y1={y(q)} y2={y(q)}
                  stroke="#c6c6c6" strokeWidth={1} strokeDasharray="3 5" />
              )}
            </g>
          ))}

          {/* Signal sweep */}
          {!reduce && step === -1 && (
            <motion.rect
              y={TOP - 22} height={(n - 1) * WIRE_GAP + 44} width={90} fill="url(#sweep)"
              initial={{ x: LABEL_W - 90 }}
              animate={{ x: measureX }}
              transition={{ duration: 3.2, repeat: Infinity, repeatDelay: 1.2, ease: "linear" }}
            />
          )}

          {/* Gates */}
          {cols.map((c, i) => {
            const x = colX(i);
            return (
              <motion.g
                key={i}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: dim(c.step), y: 0 }}
                transition={{ duration: 0.4, delay: step === -1 ? 0.3 + i * 0.05 : 0 }}
              >
                {c.kind === "enc" && Array.from({ length: n }, (_, q) => (
                  <g key={q}>
                    <rect x={x - 24} y={y(q) - 14} width={48} height={28}
                      fill="#ffffff" stroke="#161616" />
                    <text x={x} y={y(q) + 4} textAnchor="middle" fontSize={11} className="fill-text font-mono">RY(x)</text>
                  </g>
                ))}
                {c.kind === "conv" && c.pairs.map(([a, b]) => (
                  <g key={`${a}-${b}`}>
                    <rect x={x - 22} y={y(a) - 16} width={44} height={y(b) - y(a) + 32}
                      fill="#d0e2ff" stroke="#0f62fe" />
                    <text x={x} y={(y(a) + y(b)) / 2 + 4} textAnchor="middle" fontSize={13} className="fill-[#002d9c] font-mono">
                      U{c.layer + 1}
                    </text>
                  </g>
                ))}
                {c.kind === "pool" && c.pairs.map(([src, sink]) => (
                  <g key={`${src}-${sink}`}>
                    <line x1={x} x2={x} y1={y(src)} y2={y(sink)} stroke="#8a3ffc" strokeWidth={1.5} />
                    <circle cx={x} cy={y(src)} r={4.5} fill="#8a3ffc" />
                    <rect x={x - 18} y={y(sink) - 14} width={36} height={28}
                      fill="#e8daff" stroke="#8a3ffc" />
                    <text x={x} y={y(sink) + 4} textAnchor="middle" fontSize={12} className="fill-[#491d8b] font-mono">
                      V{c.layer + 1}
                    </text>
                  </g>
                ))}
                {c.kind === "measure" && arch.readout_qubits.map((q) => (
                  <g key={q}>
                    <rect x={x - 18} y={y(q) - 15} width={36} height={30}
                      fill="#f4f4f4" stroke="#161616" />
                    <path d={`M ${x - 10} ${y(q) + 6} A 10 10 0 0 1 ${x + 10} ${y(q) + 6}`}
                      fill="none" stroke="#161616" strokeWidth={1.4} />
                    <line x1={x} y1={y(q) + 6} x2={x + 7} y2={y(q) - 6} stroke="#161616" strokeWidth={1.4} />
                    <line x1={x + 18} y1={y(q)} x2={headX} y2={readMid} stroke="#8d8d8d" strokeDasharray="2 4" />
                  </g>
                ))}
                {c.kind === "measure" && (
                  <g>
                    <rect x={headX} y={readMid - 30} width={HEAD_W - 20} height={60}
                      fill="#defbe6" stroke="#24a148" />
                    <text x={headX + (HEAD_W - 20) / 2} y={readMid - 4} textAnchor="middle" fontSize={11.5} className="fill-text">
                      Classical NN
                    </text>
                    <text x={headX + (HEAD_W - 20) / 2} y={readMid + 13} textAnchor="middle" fontSize={10.5} className="fill-text-2 font-mono">
                      → P(death)
                    </text>
                  </g>
                )}
              </motion.g>
            );
          })}
        </svg>
      </div>

      {/* Step controls */}
      <div className="mt-4 flex flex-col gap-4 bg-layer p-4 sm:flex-row sm:items-center">
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" aria-label="Previous step"
            onClick={() => { setPlaying(false); setStep((s) => (s <= 0 ? steps.length - 1 : s - 1)); }}
            className="grid size-10 place-items-center text-text transition-colors duration-[110ms] hover:bg-layer-hover">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
            onClick={() => { setPlaying((p) => !p); if (step === -1) setStep(0); }}
            className="grid size-10 place-items-center bg-blue text-white transition-colors duration-[110ms] hover:bg-blue-hover">
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          <button type="button" aria-label="Next step"
            onClick={() => { setPlaying(false); setStep((s) => (s + 1) % steps.length); }}
            className="grid size-10 place-items-center text-text transition-colors duration-[110ms] hover:bg-layer-hover">
            <ChevronRight className="size-4" />
          </button>
          <button type="button" onClick={() => { setPlaying(false); setStep(-1); }}
            className={`ml-1 h-10 px-3 text-[14px] transition-colors duration-[110ms] ${step === -1 ? "bg-layer-2 text-text" : "text-blue hover:bg-layer-hover"}`}>
            Full circuit
          </button>
        </div>
        <div className="min-h-[3.5rem] flex-1" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.2 }}>
              {step === -1 ? (
                <p className="text-[14px] leading-relaxed text-text-2">
                  <span className="font-semibold text-text">{n} qubits, {arch.layers.length} conv + pool layers.</span>{" "}
                  Press play or step through to see what each stage of the circuit does.
                </p>
              ) : (
                <>
                  <p className="text-[14px] font-semibold text-text">
                    <span className="mr-2 font-mono text-[12px] text-blue">{step + 1}/{steps.length}</span>
                    {steps[step].title}
                  </p>
                  <p className="mt-1 text-[14px] leading-relaxed text-text-2">{steps[step].text}</p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
