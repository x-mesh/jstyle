"use client";

import { useMemo, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type CostStepKind = "agent" | "llm" | "tool";
export type CostStepStatus = "running" | "done" | "failed";

export interface CostStep {
  id: string;
  name: string;
  kind: CostStepKind;
  status: CostStepStatus;
  model?: string;
  detail?: string;
  icon?: ReactNode;
  tokensIn?: number;
  tokensOut?: number;
  cost?: number;
  duration?: number;
  input?: string;
  output?: string;
  error?: string;
  children?: CostStep[];
}

export type CostStepsMode = "cost" | "tokens";

export interface CostStepsProps {
  steps: CostStep[];
  task?: string;
  status?: "running" | "done" | "failed";
  mode?: CostStepsMode;
  defaultMode?: CostStepsMode;
  onModeChange?: (mode: CostStepsMode) => void;
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (collapsed: string[]) => void;
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null, step?: CostStep) => void;
  maxHeight?: number;
  formatCost?: (amount: number) => string;
  labels?: Partial<CostStepsLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type CostStepsLabels = {
  title: string;
  status: Record<"running" | "done" | "failed", string>;
  mode: Record<CostStepsMode, string>;
  detail: Record<CostStepKind, [string, string]>;
  failed: string;
  error: string;
  tokens: (count: string) => string;
  tokensIn: (count: string) => string;
  tokensOut: (count: string) => string;
  steps: (name: string) => string;
  time: (ms: number) => string;
};

const LABELS: CostStepsLabels = {
  title: "Run cost",
  status: { running: "Live", done: "Done", failed: "Failed" },
  mode: { cost: "Cost", tokens: "Tokens" },
  detail: { agent: ["Task", "Result"], llm: ["Prompt", "Response"], tool: ["Input", "Output"] },
  failed: "failed",
  error: "Error",
  tokens: (count) => `${count} tokens`,
  tokensIn: (count) => `in ${count}`,
  tokensOut: (count) => `out ${count}`,
  steps: (name) => `Steps of ${name}`,
  time: fmtDur,
};

const KIND_TINT: Record<CostStepKind, string> = {
  agent: "#8b5cf6",
  llm: "#3b82f6",
  tool: "#14b8a6",
};
const KIND_PATH: Record<CostStepKind, string> = {
  agent: "M12 8V4H8M4 8h16v12H4zM9 13v2M15 13v2",
  llm: "M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z",
  tool: "M14.7 6.3a4 4 0 0 0-5.2 5.2L3 18l3 3 6.5-6.5a4 4 0 0 0 5.2-5.2L15 12l-3-3z",
};
const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

function stepValue(step: CostStep, mode: CostStepsMode): number {
  if (step.children !== undefined && step.children.length > 0) {
    const sum = step.children.reduce((s, c) => s + stepValue(c, mode), 0);
    if (mode === "cost") return step.cost !== undefined ? sum + step.cost : sum;
    const own = (step.tokensIn ?? 0) + (step.tokensOut ?? 0);
    return own + sum;
  }
  if (mode === "cost") return step.cost ?? 0;
  return (step.tokensIn ?? 0) + (step.tokensOut ?? 0);
}

function fmtDur(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 59_950) return `${Math.round(ms / 100) / 10}s`;
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

function findStep(steps: CostStep[], test: (step: CostStep) => boolean): CostStep | undefined {
  for (const step of steps) {
    const hit = test(step) ? step : findStep(step.children ?? [], test);
    if (hit) return hit;
  }
  return undefined;
}
function fmtTok(n: number): string {
  if (n >= 999_500) return `${Math.round(n / 100_000) / 10}M`;
  if (n >= 1000) {
    const k = n / 1000;
    return `${k >= 100 ? Math.round(k) : Math.round(k * 10) / 10}k`;
  }
  return String(n);
}

function defaultFmtCost(amount: number): string {
  const a = Math.abs(amount);
  const sign = amount < 0 ? "−" : "";
  if (a === 0) return "$0";
  if (a >= 1) return `${sign}$${a.toFixed(2)}`;
  if (a >= 0.01) return `${sign}$${a.toFixed(3)}`;
  return `${sign}$${a.toFixed(4)}`;
}

const CWF_CSS = `
.ui-cwf, .ui-cwf * { box-sizing: border-box; }
:where(.ui-cwf :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cwf {
  width: 100%;
  --ui-cwf-surface: var(--jk-surface, #ffffff);
  --ui-cwf-border: var(--jk-line-strong, #e4e4e7);
  --ui-cwf-ink: var(--jk-ink, #18181b);
  --ui-cwf-muted: var(--jk-sub, #71717a);
  --ui-cwf-focus: var(--jk-focus, #2563eb);
  --ui-cwf-primary: var(--jk-primary, #18181b);
  --ui-cwf-on-primary: var(--jk-on-primary, #ffffff);
  --ui-cwf-green: var(--jk-green-text, #15803d);
  --ui-cwf-green-fill: var(--jk-green, #0abe3a);
  --ui-cwf-red: var(--jk-red-text, #c81e1e);
  --ui-cwf-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-cwf-red-fill: var(--jk-red, #f44712);
  --ui-cwf-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-cwf-chip: var(--jk-surface, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cwf {
  --ui-cwf-surface: var(--jk-surface, #18181b);
  --ui-cwf-border: var(--jk-line-strong, #3f3f46);
  --ui-cwf-ink: var(--jk-ink, #fafafa);
  --ui-cwf-muted: var(--jk-sub, #a1a1aa);
  --ui-cwf-focus: var(--jk-focus, #60a5fa);
  --ui-cwf-primary: var(--jk-primary, #fafafa);
  --ui-cwf-on-primary: var(--jk-on-primary, #18181b);
  --ui-cwf-green: var(--jk-green-text, #4ade80);
  --ui-cwf-green-fill: var(--jk-green, #0abe3a);
  --ui-cwf-red: var(--jk-red-text, #f87171);
  --ui-cwf-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-cwf-red-fill: var(--jk-red, #f44712);
  --ui-cwf-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-cwf-chip: var(--jk-surface, #3f3f46);
}
.ui-cwf {
  border: 1px solid var(--ui-cwf-border); border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-cwf-surface); padding: 10px 12px;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-cwf-ink);
}
.ui-cwf__tray { display: flex; align-items: center; gap: 6px; margin-bottom: 12px; flex-wrap: wrap; }
.ui-cwf__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; letter-spacing: -0.01em; }
.ui-cwf__task { font-size: var(--jk-text-caption, 11px); color: var(--ui-cwf-muted); max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cwf__live { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-cwf-muted); }
.ui-cwf__live-dot { width: 7px; height: 7px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cwf-green-fill); animation: ui-cwf-pulse 1.4s ease-in-out infinite; }
.ui-cwf__live-dot--failed { background: var(--ui-cwf-red-fill); animation: none; }
.ui-cwf__live-dot--done { background: var(--ui-cwf-muted); animation: none; }
.ui-cwf__mode { margin-left: auto; display: inline-flex; border: 0; border-radius: var(--jk-radius-s, 8px);  gap: 2px; padding: 2px; background: var(--ui-cwf-track); }
.ui-cwf .ui-cwf__mode-btn {
  border: 0; background: transparent; font: inherit; font-size: var(--jk-text-small, 12.5px); font-weight: 600; cursor: pointer;
  padding: 0 8px; color: var(--ui-cwf-muted); min-height: 24px; border-radius: var(--jk-radius-xs, 6px);
}
.ui-cwf .ui-cwf__mode-btn--on { background: var(--ui-cwf-chip); color: var(--ui-cwf-ink); box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent; }
.ui-cwf__sum { font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; color: var(--ui-cwf-muted); }
.ui-cwf__list { display: flex; flex-direction: column; }
.ui-cwf__row {
  display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; align-items: center;
  padding: 4px 4px; border-radius: var(--jk-radius-xs, 6px); cursor: pointer;
}
.ui-cwf__row:hover { background: color-mix(in srgb, var(--ui-cwf-border) 45%, transparent); }
.ui-cwf__row button:focus-visible { outline: 2px solid var(--ui-cwf-focus); outline-offset: 1px; }
.ui-cwf .ui-cwf__chev { flex: none; width: 16px; border: 0; background: none; padding: 0 0; cursor: pointer; font-size: var(--jk-text-caption, 11px); color: var(--ui-cwf-muted); text-align: center; }
.ui-cwf__name-row { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-small, 12.5px); min-width: 0; }
.ui-cwf__kind-icon { flex: none; font-size: var(--jk-text-caption, 11px); display: inline-flex; }
.ui-cwf__failed { flex: none; font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-cwf-red); }
.ui-cwf .ui-cwf__name { border: 0; background: none; padding: 0 0; font: inherit; color: inherit; text-align: left; cursor: pointer; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cwf__model { font-size: var(--jk-text-caption, 11px); color: var(--ui-cwf-muted); border: 1px solid var(--ui-cwf-border); border-radius: var(--jk-radius-pill, 999px); padding: 0 6px; flex: none; }
.ui-cwf__dur { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-cwf-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-cwf__bar-row { display: flex; align-items: center; gap: 5px; margin-top: 3px; }
.ui-cwf__track { position: relative; flex: 1; height: 6px; border-radius: var(--jk-radius-pill, 999px); background: color-mix(in srgb, var(--ui-cwf-muted) 16%, transparent); overflow: hidden; }
.ui-cwf__bar { position: absolute; top: 0; bottom: 0; border-radius: var(--jk-radius-pill, 999px);  }
.ui-cwf__bar--running { animation: ui-cwf-shimmer 1.2s linear infinite; }
.ui-cwf__bar--failed { background: var(--ui-cwf-red-fill); }
.ui-cwf__bar--credit { background: var(--ui-cwf-green-fill); }
.ui-cwf__val { font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; color: var(--ui-cwf-muted); width: 52px; text-align: right; flex: none; }
.ui-cwf__kids { display: flex; flex-direction: column; }
.ui-cwf__detail {
  grid-column: 1 / -1; margin: 2px 0 8px 24px; border: 1px solid var(--ui-cwf-border); border-radius: var(--jk-radius, 10px);
  padding: 7px 8px; font-size: var(--jk-text-caption, 11px); display: flex; flex-direction: column; gap: 5px;
}
.ui-cwf__detail-label { font-size: var(--jk-text-caption, 11px); font-weight: 650; text-transform: uppercase; letter-spacing: .06em; color: var(--ui-cwf-muted); }
.ui-cwf__detail-body { font-family: inherit; font-size: var(--jk-text-caption, 11px); white-space: pre-wrap; word-break: break-word; background: color-mix(in srgb, var(--ui-cwf-muted) 9%, transparent); border-radius: var(--jk-radius-xs, 6px); padding: 5px 8px; max-height: 140px; overflow: auto; }
.ui-cwf__detail-body--err { color: var(--ui-cwf-red); background: var(--ui-cwf-red-tint); }
.ui-cwf__detail-meta { display: flex; gap: 8px; flex-wrap: wrap; font-size: var(--jk-text-caption, 11px); color: var(--ui-cwf-muted); font-variant-numeric: tabular-nums; }
@keyframes ui-cwf-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .4; } }
@keyframes ui-cwf-shimmer { to { opacity: .55; } }
@media (prefers-reduced-motion: reduce) { .ui-cwf__live-dot { animation: none; } .ui-cwf__bar--running { animation: none; } }
`;

export function CostSteps({
  steps,
  task,
  status,
  mode,
  defaultMode = "cost",
  onModeChange,
  collapsed,
  defaultCollapsed = [],
  onCollapsedChange,
  openId,
  defaultOpenId = null,
  onOpenChange,
  maxHeight,
  formatCost,
  labels,
  className,
}: CostStepsProps) {
  const words = { ...LABELS, ...labels };
  const fmtCost = formatCost ?? defaultFmtCost;
  const [innerMode, setInnerMode] = useState<CostStepsMode>(defaultMode);
  const effMode = mode ?? innerMode;
  const [innerCollapsed, setInnerCollapsed] = useState<Set<string>>(new Set(defaultCollapsed));
  const effCollapsed = collapsed !== undefined ? new Set(collapsed) : innerCollapsed;
  const [innerOpen, setInnerOpen] = useState<string | null>(defaultOpenId);
  const effOpen = openId !== undefined ? openId : innerOpen;

  const setMode = (m: CostStepsMode) => {
    setInnerMode(m);
    onModeChange?.(m);
  };
  const toggleFold = (id: string) => {
    const next = new Set(effCollapsed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setInnerCollapsed(next);
    onCollapsedChange?.([...next]);
  };
  const toggleOpen = (id: string) => {
    const next = effOpen === id ? null : id;
    setInnerOpen(next);
    const step = findStep(steps, (s) => s.id === id);
    onOpenChange?.(next, step);
  };

  const totalCost = steps.reduce((s, st) => s + stepValue(st, "cost"), 0);
  const totalTokens = steps.reduce((s, st) => s + stepValue(st, "tokens"), 0);
  const hasRunning = findStep(steps, (s) => s.status === "running") !== undefined;
  const hasFailed = steps.some((s) => s.status === "failed");
  const runStatus = status ?? (hasRunning ? "running" : hasFailed ? "failed" : "done");

  const sorted = useMemo(() => {
    const out = [...steps];
    out.sort((a, b) => Math.abs(stepValue(b, effMode)) - Math.abs(stepValue(a, effMode)));
    return out;
  }, [steps, effMode]);

  let low = 0;
  let high = 0;
  sorted.reduce((at, step) => {
    const end = at + stepValue(step, effMode);
    low = Math.min(low, end);
    high = Math.max(high, end);
    return end;
  }, 0);
  const scale = high - low;
  const percent = (value: number) => (scale > 0 ? Math.max(0, Math.min(100, (value / scale) * 100)) : 0);
  const renderSteps = (list: CostStep[], from: number, depth: number): ReactNode[] => {
    let at = from;
    return list.map((step) => {
      const start = at;
      at += stepValue(step, effMode);
      return renderStep(step, start, depth);
    });
  };
  const renderStep = (step: CostStep, start: number, depth: number): ReactNode => {
    const v = stepValue(step, effMode);
    const neg = v < 0;
    const width = percent(Math.abs(v));
    const offset = percent(Math.min(start, start + v) - low);
    const tint = KIND_TINT[step.kind];
    const folded = effCollapsed.has(step.id);
    const hasKids = step.children !== undefined && step.children.length > 0;
    const open = effOpen === step.id;
    const [d1, d2] = words.detail[step.kind];
    return (
      <div key={step.id} style={{ display: "contents" }}>
        <div
          className="ui-cwf__row"
          onClick={() => toggleOpen(step.id)}
        >
          <div style={{ minWidth: 0 }}>
            <div className="ui-cwf__name-row" style={{ paddingLeft: depth * 16 }}>
              {hasKids ? (
                <button
                  type="button"
                  className="ui-cwf__chev"
                  aria-label={words.steps(step.name)}
                  aria-expanded={!folded}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFold(step.id);
                  }}
                >
                  <Glyph d={folded ? "m9 6 6 6-6 6" : "m6 9 6 6 6-6"} />
                </button>
              ) : (
                <span className="ui-cwf__chev" />
              )}
              <span className="ui-cwf__kind-icon" style={{ color: tint }}>{step.icon ?? <Glyph d={KIND_PATH[step.kind]} />}</span>
              <button type="button" className="ui-cwf__name" aria-expanded={open}>{step.name}</button>
              {step.status === "failed" && <span className="ui-cwf__failed">{words.failed}</span>}
              {step.model !== undefined && <span className="ui-cwf__model">{step.model}</span>}
              {step.detail !== undefined && <span className="ui-cwf__model">{step.detail}</span>}
              {step.duration !== undefined && <span className="ui-cwf__dur">{words.time(step.duration)}</span>}
            </div>
            <div className="ui-cwf__bar-row">
              <span className="ui-cwf__track">
                <span
                  className={cn(
                    "ui-cwf__bar",
                    step.status === "running" && "ui-cwf__bar--running",
                    step.status === "failed" && "ui-cwf__bar--failed",
                    neg && step.status !== "failed" && "ui-cwf__bar--credit",
                  )}
                  style={{ left: `${offset}%`, width: `${width}%`, background: step.status === "failed" ? "#dc2626" : neg ? "#16a34a" : tint }}
                />
              </span>
              <span className="ui-cwf__val">
                {effMode === "cost" ? fmtCost(v) : fmtTok(Math.abs(v))}
              </span>
            </div>
          </div>
        </div>
        {hasKids && !folded && (
          <div className="ui-cwf__kids">
            {renderSteps(step.children!, start + v - step.children!.reduce((sum, c) => sum + stepValue(c, effMode), 0), depth + 1)}
          </div>
        )}
        {open && (
          <div className="ui-cwf__detail">
            {step.input !== undefined && (
              <>
                <span className="ui-cwf__detail-label">{d1}</span>
                <div className="ui-cwf__detail-body">{step.input}</div>
              </>
            )}
            {step.output !== undefined && (
              <>
                <span className="ui-cwf__detail-label">{d2}</span>
                <div className="ui-cwf__detail-body">{step.output}</div>
              </>
            )}
            {step.status === "failed" && step.error !== undefined && (
              <>
                <span className="ui-cwf__detail-label">{words.error}</span>
                <div className="ui-cwf__detail-body ui-cwf__detail-body--err">{step.error}</div>
              </>
            )}
            <div className="ui-cwf__detail-meta">
              {step.model !== undefined && <span>{step.model}</span>}
              {step.tokensIn !== undefined && <span>{words.tokensIn(fmtTok(step.tokensIn))}</span>}
              {step.tokensOut !== undefined && <span>{words.tokensOut(fmtTok(step.tokensOut))}</span>}
              {step.duration !== undefined && <span>{words.time(step.duration)}</span>}
              {step.cost !== undefined && <span>{fmtCost(step.cost)}</span>}
              {step.status === "failed" && <span>{words.failed}</span>}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={cn("ui-cwf", className)} role="group" aria-label={words.title}>
      <style href="ui-cwf" precedence="default">{CWF_CSS}</style>
      <div className="ui-cwf__tray">
        <span className="ui-cwf__title">{words.title}</span>
        {task !== undefined && <span className="ui-cwf__task">{task}</span>}
        <span className="ui-cwf__live">
          <span className={cn(
            "ui-cwf__live-dot",
            runStatus === "failed" && "ui-cwf__live-dot--failed",
            runStatus === "done" && "ui-cwf__live-dot--done",
          )} />
          {words.status[runStatus]}
        </span>
        <span className="ui-cwf__sum">
          {fmtCost(totalCost)} · {words.tokens(fmtTok(totalTokens))}
        </span>
        <span className="ui-cwf__mode">
          {(["cost", "tokens"] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={cn("ui-cwf__mode-btn", effMode === m && "ui-cwf__mode-btn--on")}
              aria-pressed={effMode === m}
              onClick={() => setMode(m)}
            >
              {words.mode[m]}
            </button>
          ))}
        </span>
      </div>
      <div className="ui-cwf__list" style={maxHeight !== undefined ? { maxHeight, overflow: "auto" } : undefined}>
        {renderSteps(sorted, 0, 0)}
      </div>
    </div>
  );
}
