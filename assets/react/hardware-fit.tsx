"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Brain = (props: IconProps) => <Icon {...props}><path d="M12 18V5" /><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4" /><path d="M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294" /><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77" /><path d="M18 18a4 4 0 0 0 2-7.465" /><path d="M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517" /><path d="M6 18a4 4 0 0 1-2-7.465" /><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77" /></Icon>;
const Laptop = (props: IconProps) => <Icon {...props}><path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z" /><path d="M20.054 15.987H3.946" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type FitQuant = {
  id: string;
  label: string;
  /** Bits per weight. */
  bits: number;
};

export type FitModel = {
  id: string;
  name: string;
  /** Size in billions of parameters. */
  params: number;
  context?: string;
  icon?: ReactNode;
  /** Memory each quantization needs, in GB. Missing ones are estimated from params and bits. */
  sizes?: Record<string, number>;
};

export type FitMachine = {
  name: string;
  detail?: string;
  /** Total memory, in GB. */
  total: number;
  /** Memory free for models, in GB. */
  free: number;
  icon?: ReactNode;
};

export type HardwareFitProps = {
  models: FitModel[];
  machine: FitMachine;
  quants?: FitQuant[];
  /** The quantization shown — leave it out and the component keeps it. */
  quant?: string;
  onQuantChange?: (quant: string) => void;
  /** Read to screen readers as the section's name. */
  labels?: Partial<HardwareFitLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type HardwareFitLabels = {
  title: string;
  free: (free: string, total: string) => string;
  quant: string;
  summary: (fit: number, total: number, quant?: string) => string;
  verdict: Record<"fit" | "tight" | "over", string>;
};

const LABELS: HardwareFitLabels = {
  title: "Model fit",
  free: (free, total) => `${free} free of ${total}`,
  quant: "Quantization",
  summary: (fit, total, quant) => `${fit} of ${total} fit${quant ? ` at ${quant}` : ""}`,
  verdict: { fit: "Fits", tight: "Tight", over: "Too big" },
};

const DEFAULT_QUANTS: FitQuant[] = [
  { id: "q4", label: "Q4", bits: 4.5 },
  { id: "q5", label: "Q5", bits: 5.5 },
  { id: "q8", label: "Q8", bits: 8.5 },
  { id: "f16", label: "F16", bits: 16.5 },
];

function estimateGB(model: FitModel, q: FitQuant): number {
  const given = model.sizes?.[q.id];
  if (typeof given === "number" && Number.isFinite(given)) return given;
  return (model.params * q.bits / 8) * 1.06;
}

function fmtGb(n: number): string {
  return n >= 10 ? `${Math.round(n)} GB` : `${n.toFixed(1)} GB`;
}

export function HardwareFit({
  models,
  machine,
  quants,
  quant,
  onQuantChange,
  labels,
  className,
}: HardwareFitProps) {
  const words = { ...LABELS, ...labels };
  const list = quants ?? DEFAULT_QUANTS;
  const [internal, setInternal] = useState(quant ?? list[0]?.id ?? "");
  const active = quant ?? internal;
  const activeQuant = list.find((q) => q.id === active) ?? list[0];
  const radioRefs = useRef(new Map<string, HTMLButtonElement | null>());

  const pick = (id: string) => {
    if (quant === undefined) setInternal(id);
    onQuantChange?.(id);
  };

  const onRadioKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = list.findIndex((q) => q.id === activeQuant?.id);
    const rtl = e.currentTarget.ownerDocument.dir === "rtl";
    let next: number | null = null;
    if (e.key === "ArrowLeft") next = rtl ? idx + 1 : idx - 1;
    else if (e.key === "ArrowUp") next = idx - 1;
    else if (e.key === "ArrowDown") next = idx + 1;
    else if (e.key === "ArrowRight") next = rtl ? idx - 1 : idx + 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = list.length - 1;
    if (next === null || idx === -1) return;
    e.preventDefault();
    const target = list[Math.min(list.length - 1, Math.max(0, next))];
    pick(target.id);
    radioRefs.current.get(target.id)?.focus();
  };

  const freePct = machine.total > 0 ? Math.min(100, Math.max(0, (machine.free / machine.total) * 100)) : 0;

  const rows = models.map((m) => {
    const need = activeQuant ? estimateGB(m, activeQuant) : 0;
    const fit: keyof HardwareFitLabels["verdict"] = machine.free <= 0 || need > machine.free ? "over" : need > machine.free * 0.9 ? "tight" : "fit";
    return { model: m, need, fit };
  });
  const fitCount = rows.filter((r) => r.fit !== "over").length;

  return (
    <section className={cn("ui-mf", className)} aria-label={words.title}>
      <style href="ui-mf" precedence="default">
        {MF_CSS}
      </style>

      <div className="ui-mf__machine">
        <span className="ui-mf__machine-icon" aria-hidden>
          {machine.icon ?? <Laptop size={18} />}
        </span>
        <div className="ui-mf__machine-main">
          <span className="ui-mf__machine-name" title={machine.detail ? `${machine.name} ${machine.detail}` : machine.name}>
            {machine.name}
            {machine.detail ? <span className="ui-mf__machine-detail">{machine.detail}</span> : null}
          </span>
          <span className="ui-mf__machine-free">
            {words.free(fmtGb(machine.free), fmtGb(machine.total))}
          </span>
        </div>
        <div className="ui-mf__meter ui-mf__meter--machine" aria-hidden>
          <span className="ui-mf__meter-fill" style={{ width: `${100 - freePct}%` }} />
        </div>
      </div>

      <div className="ui-mf__switch-row">
        <div className="ui-mf__switch" role="radiogroup" aria-label={words.quant} onKeyDown={onRadioKey}>
          {list.map((q) => (
            <button
              key={q.id}
              ref={(el) => {
                radioRefs.current.set(q.id, el);
              }}
              type="button"
              role="radio"
              aria-checked={q.id === activeQuant?.id}
              tabIndex={q.id === activeQuant?.id ? 0 : -1}
              className="ui-mf__switch-opt"
              onClick={() => pick(q.id)}
            >
              {q.label}
            </button>
          ))}
        </div>
        <span className="ui-mf__summary">
          {words.summary(fitCount, models.length, activeQuant?.label)}
        </span>
      </div>

      <ul className="ui-mf__models">
        {rows.map(({ model, need, fit }) => (
          <li key={model.id} className="ui-mf__model">
            <span className="ui-mf__model-icon" aria-hidden>
              {model.icon ?? <Brain size={16} />}
            </span>
            <div className="ui-mf__model-main">
              <span className="ui-mf__model-name">
                {model.name}
                {model.context ? <span className="ui-mf__model-context">{model.context}</span> : null}
              </span>
              <div className="ui-mf__meter" aria-hidden>
                <span
                  className={cn("ui-mf__meter-fill", `ui-mf__meter-fill--${fit}`)}
                  style={{ width: `${machine.total > 0 ? Math.min(100, (need / machine.total) * 100) : 0}%` }}
                />
                <span className="ui-mf__meter-free" style={{ left: `${freePct}%` }} />
              </div>
            </div>
            <span className="ui-mf__need">
              {fmtGb(need)}
              <span className={cn("ui-mf__verdict", `ui-mf__verdict--${fit}`)}>
                {words.verdict[fit]}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const MF_CSS = `
.ui-mf, .ui-mf * { box-sizing: border-box; }
:where(.ui-mf :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-mf {
  width: 100%;
  --ui-mf-surface: var(--jk-surface, #ffffff);
  --ui-mf-border: var(--jk-line-strong, #e4e4e7);
  --ui-mf-ink: var(--jk-ink, #18181b);
  --ui-mf-muted: var(--jk-sub, #71717a);
  --ui-mf-focus: var(--jk-focus, #2563eb);
  --ui-mf-green: var(--jk-green-text, #15803d);
  --ui-mf-green-fill: var(--jk-green, #0abe3a);
  --ui-mf-amber: var(--jk-warm-text, #b45309);
  --ui-mf-amber-fill: var(--jk-yellow, #f9b000);
  --ui-mf-red: var(--jk-red-text, #c81e1e);
  --ui-mf-red-fill: var(--jk-red, #f44712);
  --ui-mf-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-mf-chip: var(--jk-surface, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-mf {
  --ui-mf-surface: var(--jk-surface, #18181b);
  --ui-mf-border: var(--jk-line-strong, #3f3f46);
  --ui-mf-ink: var(--jk-ink, #fafafa);
  --ui-mf-muted: var(--jk-sub, #a1a1aa);
  --ui-mf-focus: var(--jk-focus, #60a5fa);
  --ui-mf-green: var(--jk-green-text, #4ade80);
  --ui-mf-green-fill: var(--jk-green, #0abe3a);
  --ui-mf-amber: var(--jk-warm-text, #fbbf24);
  --ui-mf-amber-fill: var(--jk-yellow, #f9b000);
  --ui-mf-red: var(--jk-red-text, #f87171);
  --ui-mf-red-fill: var(--jk-red, #f44712);
  --ui-mf-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-mf-chip: var(--jk-surface, #3f3f46);
}
.ui-mf {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  padding: 12px 12px;
  border: 1px solid var(--ui-mf-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-mf-surface);
  color: var(--ui-mf-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  font-size: var(--jk-text-small, 12.5px);
}

.ui-mf__machine {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border: 1px solid var(--ui-mf-border);
  border-radius: calc(var(--jk-radius-l, 12px) - 4px);
  background: color-mix(in srgb, var(--ui-mf-ink) 3%, transparent);
}

.ui-mf__machine-icon {
  display: inline-flex;
  color: var(--ui-mf-muted);
}

.ui-mf__machine-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.ui-mf__machine-name {
  display: flex;
  align-items: baseline;
  gap: 5px;
  font-weight: 600;
}

.ui-mf__machine-detail {
  overflow: hidden;
  color: var(--ui-mf-muted);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-mf__machine-free {
  color: var(--ui-mf-muted);
  font-size: var(--jk-text-caption, 11px);
}

.ui-mf__meter {
  position: relative;
  height: 5px;
  overflow: hidden;
  border-radius: var(--jk-radius-pill, 999px);
  background: color-mix(in srgb, var(--ui-mf-ink) 10%, transparent);
}

.ui-mf__meter--machine {
  width: 90px;
  flex-shrink: 0;
}

.ui-mf__meter-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--ui-mf-muted);
  transition: width 300ms ease;
}

.ui-mf__meter-fill--fit {
  background: var(--ui-mf-green-fill);
}

.ui-mf__meter-fill--tight {
  background: var(--ui-mf-amber-fill);
}

.ui-mf__meter-free {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  margin-left: -1px;
  background: var(--ui-mf-ink);
}

.ui-mf__meter-fill--over {
  background: var(--ui-mf-red-fill);
}

.ui-mf__switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ui-mf__switch {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border: 0;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-mf-track);
}

.ui-mf .ui-mf__switch-opt {
  padding: 0 8px;
  border: 0;
  border-radius: var(--jk-radius-xs, 6px);
  background: transparent;
  color: var(--ui-mf-muted);
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  cursor: pointer;
  transition: background 150ms ease, color 150ms ease; min-height: 24px;
}

.ui-mf .ui-mf__switch-opt:hover {
  color: var(--ui-mf-ink);
}

.ui-mf .ui-mf__switch-opt[aria-checked="true"] {
  background: var(--ui-mf-chip);
  color: var(--ui-mf-ink);
  box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent;
}

.ui-mf .ui-mf__switch-opt:focus-visible {
  outline: 2px solid var(--ui-mf-focus);
  outline-offset: 1px;
}

.ui-mf__summary {
  color: var(--ui-mf-muted);
  font-size: var(--jk-text-caption, 11px);
}

.ui-mf__models {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 5px 8px;
  margin: 0;
  padding: 0 0;
  list-style: none;
}

.ui-mf__model {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: center;
  padding: 6px 8px;
  border: 1px solid var(--ui-mf-border);
  border-radius: calc(var(--jk-radius-l, 12px) - 4px);
  transition: border-color 150ms ease;
}

.ui-mf__model:hover {
  border-color: color-mix(in srgb, var(--ui-mf-ink) 22%, var(--ui-mf-border));
}

.ui-mf__model-icon {
  display: inline-flex;
  color: var(--ui-mf-muted);
}

.ui-mf__model-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.ui-mf__model-name {
  display: flex;
  align-items: baseline;
  gap: 5px;
  min-width: 0;
  font-weight: 500;
}

.ui-mf__model-context {
  overflow: hidden;
  color: var(--ui-mf-muted);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-mf__need {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.ui-mf__verdict {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  letter-spacing: 0.02em;
}

.ui-mf__verdict--fit {
  color: var(--ui-mf-green);
}

.ui-mf__verdict--tight {
  color: var(--ui-mf-amber);
}

.ui-mf__verdict--over {
  color: var(--ui-mf-red);
}

@media (prefers-reduced-motion: reduce) {
  .ui-mf__meter-fill,
  .ui-mf .ui-mf__switch-opt {
    transition: none;
  }
}
`;
