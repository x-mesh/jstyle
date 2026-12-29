"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type FanoutStatus = "queued" | "running" | "retrying" | "done" | "failed";

export type FanoutTask = {
  id: string;
  label: string;
  status: FanoutStatus;
  worker?: string;
  start?: number;
  end?: number;
  cost?: number;
  attempts?: number;
  result?: string;
  error?: string;
};

export type BatchGridProps = {
  tasks: FanoutTask[];
  job?: string;
  workers?: number;
  now?: number;
  onRetry?: (ids: string[]) => void;
  onSelect?: (task: FanoutTask | null) => void;
  formatCost?: (amount: number) => string;
  title?: string;
  icon?: ReactNode;
  labels?: Partial<BatchGridLabels>;
  className?: string;
};

const FOG_STATUSES: FanoutStatus[] = ["queued", "running", "retrying", "done", "failed"];

function defaultCost(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

function fmtDur(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m < 60) return `${m}m ${String(r).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

const FOG_CSS = `
.ui-fog, .ui-fog * { box-sizing: border-box; }
:where(.ui-fog :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-fog {
  width: 100%;
  --ui-fog-surface: var(--jk-surface, #ffffff);
  --ui-fog-border: var(--jk-line-strong, #e4e4e7);
  --ui-fog-ink: var(--jk-ink, #18181b);
  --ui-fog-muted: var(--jk-sub, #71717a);
  --ui-fog-focus: var(--jk-focus, #2563eb);
  --ui-fog-blue: var(--jk-blue, #2563eb);
  --ui-fog-green: var(--jk-green-text, #15803d);
  --ui-fog-green-fill: var(--jk-green, #0abe3a);
  --ui-fog-amber: var(--jk-warm-text, #b45309);
  --ui-fog-amber-fill: var(--jk-yellow, #f9b000);
  --ui-fog-red: var(--jk-red-text, #c81e1e);
  --ui-fog-red-fill: var(--jk-red, #f44712);
  --ui-fog-primary: var(--jk-primary, #18181b);
  --ui-fog-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-fog {
  --ui-fog-surface: var(--jk-surface, #18181b);
  --ui-fog-border: var(--jk-line-strong, #3f3f46);
  --ui-fog-ink: var(--jk-ink, #fafafa);
  --ui-fog-muted: var(--jk-sub, #a1a1aa);
  --ui-fog-focus: var(--jk-focus, #60a5fa);
  --ui-fog-blue: var(--jk-blue, #60a5fa);
  --ui-fog-green: var(--jk-green-text, #4ade80);
  --ui-fog-green-fill: var(--jk-green, #0abe3a);
  --ui-fog-amber: var(--jk-warm-text, #fbbf24);
  --ui-fog-amber-fill: var(--jk-yellow, #f9b000);
  --ui-fog-red: var(--jk-red-text, #f87171);
  --ui-fog-red-fill: var(--jk-red, #f44712);
  --ui-fog-primary: var(--jk-primary, #fafafa);
  --ui-fog-on-primary: var(--jk-on-primary, #18181b);
}
.ui-fog {
  display: flex; flex-direction: column; gap: 8px;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-fog-ink);
  background: var(--ui-fog-surface); border: 1px solid var(--ui-fog-border);
  border-radius: var(--jk-radius-l, 12px); padding: 10px 12px;
}
.ui-fog__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ui-fog__icon { display: inline-flex; font-size: var(--jk-text-ui, 13.5px); line-height: 1; }
.ui-fog__title { font-weight: 700; font-size: var(--jk-text-ui, 13.5px); white-space: nowrap; }
.ui-fog__job {
  font-size: var(--jk-text-caption, 11px); color: var(--ui-fog-muted); min-width: 0;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ui-fog__meta { margin-left: auto; display: flex; align-items: center; gap: 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-fog-muted); white-space: nowrap; }
.ui-fog .ui-fog__retry {
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 550; cursor: pointer;
  color: var(--ui-fog-ink); background: transparent;
  border: 1px solid var(--ui-fog-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
}
.ui-fog .ui-fog__retry:hover { border-color: var(--ui-fog-primary); color: var(--ui-fog-focus); }
.ui-fog__grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(24px, 1fr));
  gap: 4px;
}
.ui-fog .ui-fog__cell {
  position: relative; aspect-ratio: 1; border-radius: 5px; overflow: hidden;
  cursor: pointer; border: 1px solid transparent; padding: 0 0;
  background: color-mix(in srgb, var(--ui-fog-ink) 16%, var(--ui-fog-surface));
}
.ui-fog .ui-fog__cell[data-status="running"] { background: var(--ui-fog-blue); }
.ui-fog .ui-fog__cell[data-status="retrying"] { background: var(--ui-fog-amber-fill); }
.ui-fog .ui-fog__cell[data-status="done"] { background: var(--ui-fog-green-fill); }
.ui-fog .ui-fog__cell[data-status="failed"] { background: var(--ui-fog-red-fill); }
.ui-fog .ui-fog__cell[data-status="running"]::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(105deg, transparent 30%, rgb(255 255 255 / 0.45) 50%, transparent 70%);
  transform: translateX(-100%);
  animation: ui-fog-shine 1.4s linear infinite;
}
@keyframes ui-fog-shine { to { transform: translateX(100%); } }
.ui-fog .ui-fog__cell:focus-visible { outline: 2px solid var(--ui-fog-focus); outline-offset: 1px; }
.ui-fog .ui-fog__cell--sel { box-shadow: 0 0 0 2px var(--ui-fog-surface), 0 0 0 4px var(--ui-fog-ink); overflow: visible; }
.ui-fog .ui-fog__cell--sel::after { border-radius: inherit; }
.ui-fog__tray { display: flex; flex-wrap: wrap; gap: 5px; }
.ui-fog .ui-fog__count {
  font: inherit; font-size: var(--jk-text-caption, 11px); cursor: pointer; display: inline-flex; gap: 4px; align-items: center;
  color: var(--ui-fog-muted); background: transparent;
  border: 1px solid var(--ui-fog-border); border-radius: var(--jk-radius-pill, 999px); padding: 2px 8px;
}
.ui-fog .ui-fog__count--on { color: var(--ui-fog-ink); border-color: var(--ui-fog-ink); }
.ui-fog__dot { width: 7px; height: 7px; border-radius: 50%; }
.ui-fog__dot--queued { background: color-mix(in srgb, var(--ui-fog-ink) 35%, var(--ui-fog-surface)); }
.ui-fog__dot--running { background: var(--ui-fog-blue); }
.ui-fog__dot--retrying { background: var(--ui-fog-amber-fill); }
.ui-fog__dot--done { background: var(--ui-fog-green-fill); }
.ui-fog__dot--failed { background: var(--ui-fog-red-fill); }
.ui-fog__card {
  display: flex; flex-direction: column; gap: 5px;
  border: 1px solid var(--ui-fog-border); border-radius: var(--jk-radius-s, 8px); padding: 7px 10px;
}
.ui-fog__cardhead { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ui-fog__cardlabel { font-weight: 650; font-size: var(--jk-text-small, 12.5px); }
.ui-fog__tag {
  font-size: var(--jk-text-caption, 11px); border-radius: var(--jk-radius-pill, 999px); padding: 1px 6px;
  color: var(--ui-fog-muted); border: 1px solid var(--ui-fog-border);
}
.ui-fog__tag--done { color: var(--ui-fog-green); border-color: var(--ui-fog-green-fill); }
.ui-fog__tag--failed { color: var(--ui-fog-red); border-color: var(--ui-fog-red-fill); }
.ui-fog__tag--running { color: var(--ui-fog-blue); border-color: var(--ui-fog-blue); }
.ui-fog__tag--retrying { color: var(--ui-fog-amber); border-color: var(--ui-fog-amber-fill); }
.ui-fog__cardrow { display: flex; flex-wrap: wrap; gap: 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-fog-muted); }
.ui-fog__cardbody { font-size: var(--jk-text-small, 12.5px); line-height: 1.5; }
.ui-fog__cardbody--error { color: var(--ui-fog-red); }
.ui-fog__sr {
  position: absolute; width: 1px; height: 1px; overflow: hidden;
  clip-path: inset(50%); white-space: nowrap;
}
@media (prefers-reduced-motion: reduce) {
  .ui-fog .ui-fog__cell[data-status="running"]::after { animation: none; opacity: 0.3; }
}
`;

/** Every text the component writes itself. */
export type BatchGridLabels = {
  status: Record<FanoutStatus, string>;
  left: (time: string) => string;
  retry: string;
  attempts: (n: number) => string;
  tasks: (n: number) => string;
  time: (ms: number) => string;
};

const LABELS: BatchGridLabels = {
  status: { queued: "Queued", running: "Running", retrying: "Retrying", done: "Done", failed: "Failed" },
  left: (time) => `${time} left`,
  retry: "Retry failed",
  attempts: (n) => `${n} attempts`,
  tasks: (n) => `${n} ${n === 1 ? "task" : "tasks"}`,
  time: fmtDur,
};

export function BatchGrid({
  tasks,
  job,
  workers,
  now,
  onRetry,
  onSelect,
  formatCost,
  title = "Fan-out",
  icon,
  labels,
  className,
}: BatchGridProps) {
  const words = { ...LABELS, ...labels };
  const [selId, setSelId] = useState<string | null>(null);
  const [curRaw, setCur] = useState(0);
  const cur = Math.min(curRaw, Math.max(0, tasks.length - 1));
  const gridRef = useRef<HTMLDivElement>(null);

  const fmtCost = formatCost ?? defaultCost;
  const selTask = selId !== null ? tasks.find((t) => t.id === selId) ?? null : null;
  const failed = tasks.filter((t) => t.status === "failed");
  const runningCount = tasks.filter((t) => t.status === "running").length;
  const laneCount = Math.max(1, workers ?? runningCount);

  const spent = (t: FanoutTask) => {
    const until = t.end ?? (t.status === "running" ? now : undefined);
    return t.start === undefined || until === undefined ? undefined : Math.max(0, until - t.start);
  };
  const durations = tasks.filter((t) => t.status === "done").flatMap((t) => spent(t) ?? []);
  const avgDur = durations.length
    ? durations.reduce((a, b) => a + b, 0) / durations.length
    : 0;
  const waiting = tasks.filter((t) => t.status === "queued" || t.status === "retrying").length;
  const inFlight = tasks.filter((t) => t.status === "running").map((t) => Math.max(0, avgDur - (spent(t) ?? 0)));
  const work = waiting * avgDur + inFlight.reduce((a, b) => a + b, 0);
  const timeLeft = work > 0 ? Math.max(work / laneCount, waiting > 0 ? avgDur : 0, ...inFlight) : null;
  const selTime = selTask !== null ? spent(selTask) : undefined;
  const totalCost = tasks.reduce((s, t) => s + (t.cost ?? 0), 0);

  const counts = FOG_STATUSES
    .map((st) => ({ status: st, n: tasks.filter((t) => t.status === st).length }))
    .filter((c) => c.n > 0);

  function pick(id: string | null) {
    setSelId(id);
    onSelect?.(id !== null ? tasks.find((t) => t.id === id) ?? null : null);
  }

  function moveKey(e: KeyboardEvent<HTMLDivElement>) {
    const n = tasks.length;
    if (n === 0) return;
    const cells = [...(gridRef.current?.querySelectorAll<HTMLElement>(".ui-fog__cell") ?? [])];
    const secondRow = cells.findIndex((cell) => cell.offsetTop > cells[0].offsetTop);
    const cols = secondRow === -1 ? n : secondRow;
    const lastRowStart = Math.floor((n - 1) / cols) * cols;
    let next = -1;
    if (e.key === "ArrowRight") next = cur + 1;
    else if (e.key === "ArrowLeft") next = cur - 1;
    else if (e.key === "ArrowDown") next = cur < lastRowStart ? cur + cols : -1;
    else if (e.key === "ArrowUp") next = cur - cols;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else if (e.key === "Escape") {
      if (selId !== null) {
        e.preventDefault();
        pick(null);
      }
      return;
    }
    if (next < 0) return;
    e.preventDefault();
    const clamped = Math.min(n - 1, Math.max(0, next));
    setCur(clamped);
    cells[clamped]?.focus();
  }

  return (
    <div className={cn("ui-fog", className)}>
      <style href="ui-fog" precedence="default">
        {FOG_CSS}
      </style>
      <div className="ui-fog__bar">
        {icon !== undefined && <span className="ui-fog__icon">{icon}</span>}
        <span className="ui-fog__title">{title}</span>
        {job !== undefined && <span className="ui-fog__job">{job}</span>}
        <span className="ui-fog__meta">
          {timeLeft !== null && <span>{words.left(words.time(timeLeft))}</span>}
          {totalCost > 0 && <span>{fmtCost(totalCost)}</span>}
          {onRetry !== undefined && failed.length > 0 && (
            <button
              type="button"
              className="ui-fog__retry"
              onClick={() => onRetry(failed.map((t) => t.id))}
            >
              {words.retry}
            </button>
          )}
        </span>
      </div>
      <div
        ref={gridRef}
        className="ui-fog__grid"
        role="grid"
        aria-label={`${title}: ${words.tasks(tasks.length)}`}
        onKeyDown={moveKey}
      >
        {tasks.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="gridcell"
            className={cn(
              "ui-fog__cell",
              i === cur && "ui-fog__cell--cur",
              t.id === selId && "ui-fog__cell--sel",
            )}
            data-status={t.status}
            tabIndex={i === cur ? 0 : -1}
            aria-label={`${t.label} — ${words.status[t.status]}${t.worker !== undefined ? `, ${t.worker}` : ""}`}
            title={t.label}
            onClick={() => {
              setCur(i);
              pick(t.id === selId ? null : t.id);
            }}
          />
        ))}
      </div>
      {counts.length > 0 && (
        <div className="ui-fog__tray">
          {counts.map((c) => (
            <button
              key={c.status}
              type="button"
              className={cn(
                "ui-fog__count",
                selTask !== null && selTask.status === c.status && "ui-fog__count--on",
              )}
              onClick={() => {
                const same = tasks.filter((t) => t.status === c.status);
                const next = same[(same.findIndex((t) => t.id === selId) + 1) % same.length];
                setCur(tasks.indexOf(next));
                pick(next.id);
              }}
            >
              <span className={cn("ui-fog__dot", `ui-fog__dot--${c.status}`)} />
              {words.status[c.status]} {c.n}
            </button>
          ))}
        </div>
      )}
      {selTask !== null && (
        <div className="ui-fog__card">
          <div className="ui-fog__cardhead">
            <span className="ui-fog__cardlabel">{selTask.label}</span>
            <span className={cn("ui-fog__tag", `ui-fog__tag--${selTask.status}`)}>
              {words.status[selTask.status]}
            </span>
          </div>
          <div className="ui-fog__cardrow">
            {selTask.worker !== undefined && <span>{selTask.worker}</span>}
            {selTime !== undefined && <span>{words.time(selTime)}</span>}
            {selTask.attempts !== undefined && selTask.attempts >= 2 && (
              <span>{words.attempts(selTask.attempts)}</span>
            )}
            {selTask.cost !== undefined && selTask.cost > 0 && (
              <span>{fmtCost(selTask.cost)}</span>
            )}
          </div>
          {selTask.error !== undefined && selTask.error !== "" && (
            <div className="ui-fog__cardbody ui-fog__cardbody--error">
              {selTask.error}
            </div>
          )}
          {(selTask.error === undefined || selTask.error === "") && selTask.result !== undefined && (
            <div className="ui-fog__cardbody">{selTask.result}</div>
          )}
        </div>
      )}
    </div>
  );
}
