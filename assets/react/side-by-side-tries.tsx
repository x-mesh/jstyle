"use client";

import { useMemo, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Trophy = (props: IconProps) => <Icon {...props}><path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2" /><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2" /><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3" /><path d="M4 22h16" /><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z" /><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface Attempt {
  id: string;
  /** Usually the model — shown before the approach. */
  name: string;
  /** Its logo, on a small tile before the name. */
  icon?: ReactNode;
  /** What this attempt tries. */
  approach: string;
  status: "running" | "done" | "failed";
  /** 0 to 1 — the bar's length while it runs, and where a failed one stopped. */
  progress?: number;
  /** What it does right now, shown on the right while it runs. */
  step?: string;
  /** 0–100 once done — the highest is marked Best. */
  score?: number;
  /** One line about the outcome, or the error. */
  note?: string;
  /** Milliseconds. */
  took?: number;
  cost?: number;
}

export interface SideBySideTriesProps {
  /** One per attempt, in the order the rows should show. */
  attempts: Attempt[];
  /** What all of them try to do, next to the title. */
  task?: string;
  /** Controlled pick — leave it out and the best finished attempt is picked on its own. */
  picked?: string | null;
  /** Another attempt was picked with "Use this one". */
  onPick?: (attempt: Attempt) => void;
  /** Formats every cost. */
  formatCost?: (amount: number) => string;
  title?: string;
  labels?: Partial<SideBySideTriesLabels>;
  className?: string;
}

function paCost(v: number): string {
  return `$${v.toFixed(2)}`;
}

function paTook(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const s = ms / 1000;
  if (s >= 59.5) return `${Math.floor(Math.round(s) / 60)}m ${Math.round(s) % 60}s`;
  return `${s.toFixed(s < 10 ? 1 : 0)}s`;
}

const PA_CSS = `
.ui-pa, .ui-pa * { box-sizing: border-box; }
:where(.ui-pa :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-pa {
  width: 100%;
  --ui-pa-surface: var(--jk-surface, #ffffff);
  --ui-pa-border: var(--jk-line-strong, #e4e4e7);
  --ui-pa-ink: var(--jk-ink, #18181b);
  --ui-pa-muted: var(--jk-sub, #71717a);
  --ui-pa-blue: var(--jk-blue, #2563eb);
  --ui-pa-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-pa-blue-soft: var(--jk-p-f5fbff, #f5fbff);
  --ui-pa-green: var(--jk-green-text, #15803d);
  --ui-pa-green-fill: var(--jk-green, #0abe3a);
  --ui-pa-amber: var(--jk-warm-text, #b45309);
  --ui-pa-red: var(--jk-red-text, #c81e1e);
  --ui-pa-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-pa {
  --ui-pa-surface: var(--jk-surface, #18181b);
  --ui-pa-border: var(--jk-line-strong, #3f3f46);
  --ui-pa-ink: var(--jk-ink, #fafafa);
  --ui-pa-muted: var(--jk-sub, #a1a1aa);
  --ui-pa-blue: var(--jk-blue, #60a5fa);
  --ui-pa-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-pa-blue-soft: var(--jk-p-f5fbff, #202427);
  --ui-pa-green: var(--jk-green-text, #4ade80);
  --ui-pa-green-fill: var(--jk-green, #0abe3a);
  --ui-pa-amber: var(--jk-warm-text, #fbbf24);
  --ui-pa-red: var(--jk-red-text, #f87171);
  --ui-pa-red-fill: var(--jk-red, #f44712);
}
.ui-pa {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-pa-ink); font-size: var(--jk-text-small, 12.5px);
}
.ui-pa__root {
  display: flex; flex-direction: column; border: 1px solid var(--ui-pa-border);
  border-radius: var(--jk-radius-l, 12px); background: var(--ui-pa-surface);
  overflow: hidden;
}
.ui-pa__head {
  display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap;
  padding: 8px 12px 7px; border-bottom: 1px solid var(--ui-pa-border);
}
.ui-pa__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-pa__task { color: var(--ui-pa-muted); font-size: var(--jk-text-caption, 11px); min-width: 0; }
.ui-pa__rows { display: flex; flex-direction: column; }
.ui-pa__row {
  display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(60px, 1fr) minmax(0, 250px);
  align-items: center; gap: 8px; padding: 6px 12px;
  border-bottom: 1px solid var(--ui-pa-border); position: relative;
}
.ui-pa__row:last-child { border-bottom: 0; }
.ui-pa__row--picked { background: var(--ui-pa-blue-soft); }
.ui-pa__left { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ui-pa__nameline { display: flex; align-items: center; gap: 5px; min-width: 0; }
.ui-pa__tile {
  width: 16px; height: 16px; border-radius: 4px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--ui-pa-blue-tint);
  font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-pa-blue); overflow: hidden;
}
.ui-pa__name { font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-pa__best {
  display: inline-flex; align-items: center; gap: 3px; flex: none;
  font-size: var(--jk-text-caption, 11px); font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase;
  color: var(--ui-pa-amber);
}
.ui-pa__approach {
  font-size: var(--jk-text-caption, 11px); color: var(--ui-pa-muted); overflow-wrap: anywhere;
}
.ui-pa__bar { display: flex; align-items: center; gap: 5px; min-width: 0; }
.ui-pa__track {
  flex: 1; height: 5px; border-radius: 3px; overflow: hidden;
  background: color-mix(in srgb, var(--ui-pa-ink) 8%, transparent);
}
.ui-pa__fill { display: block; height: 100%; border-radius: 3px; position: relative; overflow: hidden; }
.ui-pa__fill--running { background: var(--ui-pa-blue); }
.ui-pa__fill--running::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(100deg, transparent 30%, color-mix(in srgb, white 55%, transparent) 50%, transparent 70%);
  background-size: 200% 100%; animation: pa-shine 1.4s linear infinite;
}
.ui-pa__fill--done { background: var(--ui-pa-green-fill); }
.ui-pa__fill--failed { background: var(--ui-pa-red-fill); }
@keyframes pa-shine { from { background-position: 200% 0; } to { background-position: -200% 0; } }
.ui-pa__step { font-size: var(--jk-text-caption, 11px); color: var(--ui-pa-muted); white-space: nowrap; flex: none; max-width: 45%; overflow: hidden; text-overflow: ellipsis; }
.ui-pa__score { font-size: var(--jk-text-small, 12.5px); font-weight: 750; font-variant-numeric: tabular-nums; flex: none; min-width: 34px; text-align: right; }
.ui-pa__right { display: flex; justify-content: flex-end; align-items: center; gap: 8px; }
.ui-pa__meta { display: flex; flex-direction: column; align-items: flex-end; gap: 1px; flex: none; }
.ui-pa__metanote { font-size: var(--jk-text-caption, 11px); color: var(--ui-pa-muted); max-width: 220px; text-align: right; overflow-wrap: anywhere; }
.ui-pa__metanote--err { color: var(--ui-pa-red); }
.ui-pa__nums { font-size: var(--jk-text-caption, 11px); color: var(--ui-pa-muted); font-variant-numeric: tabular-nums; display: flex; gap: 5px; }
.ui-pa .ui-pa__use {
  cursor: pointer; border: 1px solid var(--ui-pa-border); border-radius: var(--jk-radius-xs, 6px);
  min-height: 24px; padding: 0 8px; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600;
  background: var(--ui-pa-surface); color: var(--ui-pa-ink); flex: none;
}
.ui-pa .ui-pa__use:hover { border-color: var(--ui-pa-blue); color: var(--ui-pa-blue); }
.ui-pa .ui-pa__use:focus-visible { outline: 2px solid var(--ui-pa-blue); outline-offset: 1px; }
.ui-pa .ui-pa__use--on { background: var(--ui-pa-blue); border-color: var(--ui-pa-blue); color: var(--ui-pa-surface); }
.ui-pa .ui-pa__use--on:hover { color: var(--ui-pa-surface); filter: brightness(1.08); }
@media (prefers-reduced-motion: reduce) {
  .ui-pa__fill--running::after { animation: none; }
}
@media (max-width: 560px) {
  .ui-pa__row { grid-template-columns: minmax(0, 1fr) auto; }
  .ui-pa__bar { grid-column: 1 / -1; }
}
`;

/** Every text the component writes itself. */
export type SideBySideTriesLabels = {
  best: string;
  use: string;
  using: string;
  failed: string;
  time: (ms: number) => string;
};

const LABELS: SideBySideTriesLabels = {
  best: "Best",
  use: "Use this one",
  using: "Using",
  failed: "Failed",
  time: paTook,
};

export function SideBySideTries({
  attempts,
  task,
  picked,
  onPick,
  formatCost = paCost,
  title = "Best of N",
  labels,
  className,
}: SideBySideTriesProps) {
  const words = { ...LABELS, ...labels };
  const [inner, setInner] = useState<string | null>(null);

  const bestId = useMemo(() => {
    let best: Attempt | null = null;
    for (const a of attempts) {
      if (a.status !== "done" || a.score === undefined) continue;
      if (best === null || a.score > (best.score ?? -1)) best = a;
    }
    return best?.id ?? null;
  }, [attempts]);

  const usable = attempts.some((a) => a.id === inner && a.status === "done");
  const sel = picked !== undefined ? picked : usable ? inner : bestId;

  function pick(a: Attempt) {
    if (a.id === sel) return;
    setInner(a.id);
    onPick?.(a);
  }

  return (
    <div className={cn("ui-pa", className)}>
      <style href="ui-pa" precedence="default">
        {PA_CSS}
      </style>
      <div className="ui-pa__root" role="region" aria-label={title}>
        <div className="ui-pa__head">
          <span className="ui-pa__title">{title}</span>
          {task !== undefined && <span className="ui-pa__task">{task}</span>}
        </div>
        <div className="ui-pa__rows">
          {attempts.map((a) => {
            const pct =
              a.status === "done"
                ? 100
                : Math.max(2, Math.min(100, (a.progress ?? 0) * 100));
            return (
              <div
                key={a.id}
                className={cn(
                  "ui-pa__row",
                  sel === a.id && "ui-pa__row--picked",
                )}
              >
                <span className="ui-pa__left">
                  <span className="ui-pa__nameline">
                    {a.icon !== undefined && (
                      <span className="ui-pa__tile" aria-hidden="true">
                        {a.icon}
                      </span>
                    )}
                    <span className="ui-pa__name">{a.name}</span>
                    {bestId === a.id && (
                      <span className="ui-pa__best">
                        <Trophy size={9} aria-hidden="true" />
                        {words.best}
                      </span>
                    )}
                  </span>
                  <span className="ui-pa__approach">{a.approach}</span>
                </span>
                <span className="ui-pa__bar">
                  <span className="ui-pa__track">
                    <span
                      className={cn(
                        "ui-pa__fill",
                        a.status === "running" && "ui-pa__fill--running",
                        a.status === "done" && "ui-pa__fill--done",
                        a.status === "failed" && "ui-pa__fill--failed",
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  {a.status === "running" && a.step !== undefined && (
                    <span className="ui-pa__step">{a.step}</span>
                  )}
                  {a.status !== "running" && a.score !== undefined && (
                    <span className="ui-pa__score">{a.score}</span>
                  )}
                </span>
                <span className="ui-pa__right">
                  <span className="ui-pa__meta">
                    {(a.note !== undefined || a.status === "failed") && (
                      <span
                        className={cn(
                          "ui-pa__metanote",
                          a.status === "failed" && "ui-pa__metanote--err",
                        )}
                      >
                        {a.note ?? words.failed}
                      </span>
                    )}
                    <span className="ui-pa__nums">
                      {a.took !== undefined && (
                        <span>{words.time(a.took)}</span>
                      )}
                      {a.cost !== undefined && (
                        <span>{formatCost(a.cost)}</span>
                      )}
                    </span>
                  </span>
                  {a.status === "done" && (
                    <button
                      type="button"
                      className={cn(
                        "ui-pa__use",
                        sel === a.id && "ui-pa__use--on",
                      )}
                      aria-pressed={sel === a.id}
                      onClick={() => pick(a)}
                    >
                      {sel === a.id ? words.using : words.use}
                    </button>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
