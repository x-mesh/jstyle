"use client";

import { useEffect, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface PipeSource {
  name: string;
  logo?: ReactNode;
}

export interface PipeStep {
  id: string;
  label: string;
  kind?: string;
  ask?: string;
}

export interface PipeResult {
  value: string;
  score?: number;
  wire?: string;
  missing?: boolean;
  ask?: string;
  /** How long the step took, in milliseconds. */
  ms: number;
  cost: number;
}

export interface PipeAction {
  label: string;
  status?: string;
  via?: string;
  logo?: ReactNode;
  person?: boolean;
}

export interface PipeRun {
  id: string;
  title: string;
  text?: string;
  source?: PipeSource;
  results: Record<string, PipeResult>;
  action: PipeAction;
}

export interface DecisionPipelineProps {
  steps: PipeStep[];
  runs: PipeRun[];
  autoPlay?: boolean;
  labels?: Partial<DecisionPipelineLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type DecisionPipelineLabels = {
  previous: string;
  next: string;
  missing: string;
  total: string;
  cost: string;
  steps: string;
  time: (ms: number) => string;
  via: (name: string) => string;
};

const LABELS: DecisionPipelineLabels = {
  previous: "Previous run",
  next: "Next run",
  missing: "missing",
  total: "Total",
  cost: "Cost",
  steps: "Steps",
  time: (ms) => ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`,
  via: (name) => `via ${name}`,
};

const KIND_GLYPH: Record<string, string> = {
  extract: "✎",
  check: "✓",
  infer: "✦",
  route: "➔",
};

const KIND_LINE: Record<string, string> = {
  extract: "var(--ui-dpp-blue)",
  check: "var(--ui-dpp-green)",
  infer: "#8b5cf6",
  route: "var(--ui-dpp-amber)",
};

const PERSON = (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="7.5" r="4" />
    <path d="M4 21C4 16 7.5 13.5 12 13.5S20 16 20 21Z" />
  </svg>
);

const STEP_MS = 900;
const ACTION_MS = 2100;

const DPP_CSS = `
.ui-dpp, .ui-dpp * { box-sizing: border-box; }
:where(.ui-dpp :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-dpp {
  width: 100%;
  --ui-dpp-surface: var(--jk-surface, #ffffff);
  --ui-dpp-border: var(--jk-line-strong, #e4e4e7);
  --ui-dpp-ink: var(--jk-ink, #18181b);
  --ui-dpp-muted: var(--jk-sub, #71717a);
  --ui-dpp-blue: var(--jk-blue, #2563eb);
  --ui-dpp-green: var(--jk-green-text, #15803d);
  --ui-dpp-amber: var(--jk-warm-text, #b45309);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-dpp {
  --ui-dpp-surface: var(--jk-surface, #18181b);
  --ui-dpp-border: var(--jk-line-strong, #3f3f46);
  --ui-dpp-ink: var(--jk-ink, #fafafa);
  --ui-dpp-muted: var(--jk-sub, #a1a1aa);
  --ui-dpp-blue: var(--jk-blue, #60a5fa);
  --ui-dpp-green: var(--jk-green-text, #4ade80);
  --ui-dpp-amber: var(--jk-warm-text, #fbbf24);
}
.ui-dpp {
  border: 1px solid var(--ui-dpp-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-dpp-surface);
  color: var(--ui-dpp-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); padding: 14px; overflow-x: auto;
}
.ui-dpp__head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.ui-dpp__src { display: inline-flex; align-items: center; gap: 5px; font-size: 10.5px; color: var(--ui-dpp-muted); }
.ui-dpp__src-logo {
  width: 15px; height: 15px; border-radius: 5px; background: var(--ui-dpp-border); flex: none;
  display: inline-flex; align-items: center; justify-content: center; font-size: 8.5px; font-weight: 700; overflow: hidden;
}
.ui-dpp__title { font-size: 12.5px; font-weight: 650; letter-spacing: -0.01em; }
.ui-dpp__text { font-size: 11px; color: var(--ui-dpp-muted); width: 100%; line-height: 1.5; }
.ui-dpp__pager { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: 10.5px; color: var(--ui-dpp-muted); font-variant-numeric: tabular-nums; }
.ui-dpp .ui-dpp__pager-btn {
  border: 1px solid var(--ui-dpp-border); border-radius: var(--jk-radius-xs, 6px); background: none; font: inherit; cursor: pointer;
  width: 20px; height: 20px; display: inline-flex; align-items: center; justify-content: center; color: var(--ui-dpp-ink); font-size: 10px;
}
.ui-dpp .ui-dpp__pager-btn:hover { background: var(--ui-dpp-border); }
.ui-dpp__flow { display: flex; align-items: stretch; gap: 0; min-width: max-content; }
.ui-dpp__step {
  width: 148px; flex: none; border: 1px solid var(--ui-dpp-border); border-radius: var(--jk-radius, 10px);
  background: var(--ui-dpp-surface); padding: 8px 10px; display: flex; flex-direction: column; gap: 5px;
  transition: opacity .3s, border-color .3s;
}
.ui-dpp__step--pending { opacity: .45; }
.ui-dpp__step--active { border-color: var(--ui-dpp-muted); }
.ui-dpp__step-top { display: flex; align-items: center; gap: 6px; }
.ui-dpp__step-glyph {
  width: 18px; height: 18px; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-dpp-border); flex: none;
  display: inline-flex; align-items: center; justify-content: center; font-size: 10px;
}
.ui-dpp__step-label { font-size: 11.5px; font-weight: 650; }
.ui-dpp__step-line { height: 2px; border-radius: var(--jk-radius-pill, 999px); margin: -2px 0 2px; }
.ui-dpp__step-ask { font-size: 10px; color: var(--ui-dpp-muted); line-height: 1.45; }
.ui-dpp__step-value { font-size: 11.5px; font-weight: 600; word-break: break-word; }
.ui-dpp__step-value--missing { color: var(--ui-dpp-amber); }
.ui-dpp__step-score { display: flex; align-items: center; gap: 6px; font-size: 10px; color: var(--ui-dpp-muted); font-variant-numeric: tabular-nums; }
.ui-dpp__step-score-track { flex: 1; height: 4px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-dpp-border); overflow: hidden; }
.ui-dpp__step-score-fill { display: block; height: 100%; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-dpp-ink); }
.ui-dpp__step-wire {
  font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 9.5px; background: var(--ui-dpp-border);
  border-radius: var(--jk-radius-xs, 6px); padding: 3px 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ui-dpp__step-meta { display: flex; gap: 8px; font-size: 9.5px; color: var(--ui-dpp-muted); font-variant-numeric: tabular-nums; margin-top: auto; }
.ui-dpp__step--shimmer .ui-dpp__step-ask, .ui-dpp__step--shimmer .ui-dpp__step-value { animation: ui-dpp-shimmer 1.1s ease-in-out infinite; }
@keyframes ui-dpp-shimmer { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
.ui-dpp__wire-link { flex: none; width: 26px; display: flex; align-items: center; justify-content: center; color: var(--ui-dpp-muted); font-size: 12px; }
.ui-dpp__action {
  width: 168px; flex: none; margin-left: 0; border: 1px solid var(--ui-dpp-border); border-radius: var(--jk-radius, 10px);
  background: var(--ui-dpp-surface); padding: 8px 10px; display: flex; flex-direction: column; gap: 6px;
  transition: opacity .3s;
}
.ui-dpp__action--pending { opacity: .45; }
.ui-dpp__action-top { display: flex; align-items: center; gap: 7px; }
.ui-dpp__action-logo {
  width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-dpp-border); flex: none;
  display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; overflow: hidden;
}
.ui-dpp__action-label { font-size: 11.5px; font-weight: 650; line-height: 1.3; }
.ui-dpp__action-via { font-size: 10px; color: var(--ui-dpp-muted); }
.ui-dpp__action-status {
  align-self: flex-start; font-size: 9.5px; font-weight: 650; color: var(--ui-dpp-green); background: color-mix(in srgb, var(--ui-dpp-green) 10%, transparent);
  border-radius: var(--jk-radius-pill, 999px); padding: 1px 8px;
}
.ui-dpp__totals {
  display: flex; gap: 14px; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--ui-dpp-border);
  font-size: 10.5px; color: var(--ui-dpp-muted); font-variant-numeric: tabular-nums;
}
.ui-dpp__totals b { color: var(--ui-dpp-ink); font-weight: 650; }
@media (prefers-reduced-motion: reduce) { .ui-dpp__step--shimmer .ui-dpp__step-ask, .ui-dpp__step--shimmer .ui-dpp__step-value { animation: none; } }
`;

function fmtCost(n: number) {
  if (n === 0) return "$0.00";
  if (n < 0.0001) return `$${n.toFixed(6)}`;
  return `$${n.toFixed(5).replace(/0+$/, "").replace(/\.$/, "")}`;
}

export function DecisionPipeline({
  steps,
  runs,
  autoPlay = true,
  labels,
  className,
}: DecisionPipelineProps) {
  const text = { ...LABELS, ...labels };
  const [runIndex, setRunIndex] = useState(0);
  const [phase, setPhase] = useState(0);
  const [held, setHeld] = useState(false);
  const effIndex = Math.min(runIndex, Math.max(0, runs.length - 1));
  const run = runs[effIndex];

  useEffect(() => {
    if (!autoPlay) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const total = steps.length * STEP_MS + ACTION_MS + 1200;
    const id = window.setInterval(() => {
      setPhase((p) => Math.min(p + 1, steps.length + 1));
    }, STEP_MS);
    if (held || runs.length <= 1) return () => window.clearInterval(id);
    const adv = window.setTimeout(() => {
      setRunIndex((i) => (i + 1) % runs.length);
      setPhase(0);
    }, total);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(adv);
    };
  }, [autoPlay, held, runs.length, steps.length, effIndex]);

  const reduced =
    !autoPlay || (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  if (run === undefined) return null;

  const totalMs = Object.values(run.results).reduce((s, r) => s + r.ms, 0);
  const totalCost = Object.values(run.results).reduce((s, r) => s + r.cost, 0);
  const lastPhase = steps.length;

  return (
    <div className={cn("ui-dpp", className)}>
      <style href="ui-dpp" precedence="default">{DPP_CSS}</style>

      <div className="ui-dpp__head">
        {run.source !== undefined && (
          <span className="ui-dpp__src">
            <span className="ui-dpp__src-logo">{run.source.logo ?? run.source.name.slice(0, 1).toUpperCase()}</span>
            {run.source.name}
          </span>
        )}
        <span className="ui-dpp__title">{run.title}</span>
        {run.text !== undefined && <span className="ui-dpp__text">{run.text}</span>}
        {runs.length > 1 && (
          <span className="ui-dpp__pager">
            <button type="button" className="ui-dpp__pager-btn" aria-label={text.previous}
              onClick={() => { setHeld(true); setRunIndex((effIndex - 1 + runs.length) % runs.length); setPhase(0); }}>‹</button>
            {`${effIndex + 1} / ${runs.length}`}
            <button type="button" className="ui-dpp__pager-btn" aria-label={text.next}
              onClick={() => { setHeld(true); setRunIndex((effIndex + 1) % runs.length); setPhase(0); }}>›</button>
          </span>
        )}
      </div>

      <div className="ui-dpp__flow">
        {steps.map((s, i) => {
          const res = run.results[s.id];
          const active = phase === i;
          const done = reduced || phase > i;
          return (
            <div key={s.id} style={{ display: "contents" }}>
              <div className={cn(
                "ui-dpp__step",
                !done && !active && "ui-dpp__step--pending",
                active && "ui-dpp__step--active",
                active && "ui-dpp__step--shimmer",
              )}>
                <div className="ui-dpp__step-top">
                  <span className="ui-dpp__step-glyph">{KIND_GLYPH[s.kind ?? ""] ?? "·"}</span>
                  <span className="ui-dpp__step-label">{s.label}</span>
                </div>
                <span className="ui-dpp__step-line" style={{ background: KIND_LINE[s.kind ?? ""] ?? "var(--ui-dpp-border)" }} />
                {s.ask !== undefined && <span className="ui-dpp__step-ask">{s.ask}</span>}
                {done && res !== undefined && (
                  <>
                    <span className={cn("ui-dpp__step-value", res.missing === true && "ui-dpp__step-value--missing")}>
                      {res.value}
                      {res.missing === true && ` · ${text.missing}`}
                    </span>
                    {res.score !== undefined && (
                      <span className="ui-dpp__step-score">
                        <span className="ui-dpp__step-score-track">
                          <span className="ui-dpp__step-score-fill" style={{ width: `${Math.round(res.score * 100)}%` }} />
                        </span>
                        {res.score.toFixed(2)}
                      </span>
                    )}
                    {res.wire !== undefined && <span className="ui-dpp__step-wire">{res.wire}</span>}
                    <span className="ui-dpp__step-meta">
                      <span>{text.time(res.ms)}</span>
                      <span>{fmtCost(res.cost)}</span>
                    </span>
                  </>
                )}
              </div>
              <div className="ui-dpp__wire-link">→</div>
            </div>
          );
        })}
        {(() => {
          const actionDone = reduced || phase > lastPhase;
          const actionActive = phase === lastPhase;
          return (
            <div className={cn(
              "ui-dpp__action",
              !actionDone && !actionActive && "ui-dpp__action--pending",
            )}>
              <div className="ui-dpp__action-top">
                <span className="ui-dpp__action-logo">
                  {run.action.person ? PERSON : run.action.logo ?? run.action.label.slice(0, 1).toUpperCase()}
                </span>
                <span style={{ minWidth: 0 }}>
                  <span className="ui-dpp__action-label" style={{ display: "block" }}>{run.action.label}</span>
                  {run.action.via !== undefined && <span className="ui-dpp__action-via">{text.via(run.action.via)}</span>}
                </span>
              </div>
              {actionDone && run.action.status !== undefined && (
                <span className="ui-dpp__action-status">{run.action.status}</span>
              )}
              {actionActive && <span className="ui-dpp__action-status" style={{ color: "var(--ui-dpp-muted)", background: "var(--ui-dpp-border)" }}>…</span>}
            </div>
          );
        })()}
      </div>

      <div className="ui-dpp__totals">
        <span>{text.total} <b>{text.time(totalMs)}</b></span>
        <span>{text.cost} <b>{fmtCost(totalCost)}</b></span>
        <span>{text.steps} <b>{steps.length}</b></span>
      </div>
    </div>
  );
}
