"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type QueueJobKind = "llm" | "tool" | "agent" | "human";
export type QueueJobStatus = "queued" | "running" | "done" | "failed";
export type QueuePriority = "high" | "normal" | "low";

export type QueueJob = {
  id: string;
  name: string;
  kind: QueueJobKind;
  status: QueueJobStatus;
  enqueuedAt: number;
  priority?: QueuePriority;
  startedAt?: number;
  endedAt?: number;
  worker?: string;
  /** 0–1 while it runs. */
  progress?: number;
  /** Expected run time in ms. */
  estimate?: number;
  attempt?: number;
  maxAttempts?: number;
  detail?: string;
  icon?: ReactNode;
  error?: string;
};

export type QueueWorker = {
  id: string;
  name: string;
  detail?: string;
  icon?: ReactNode;
};

export type QueueRateLimit = { from: number; until: number; label?: string };

export interface WorkerBoardProps {
  /** Waiting, running and recently finished jobs. */
  jobs: QueueJob[];
  /** The slots; their number is the concurrency. */
  workers: QueueWorker[];
  /** The clock, on the same scale as the job times – without it, the component keeps its own. */
  now?: number;
  /** Active rate limits stretch the chart; running jobs pause in amber with a countdown. */
  rateLimits?: QueueRateLimit[];
  /** The queue is paused; the handler shows a Pause/Resume button. */
  paused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  /** Shows a – N + stepper for the number of workers. */
  onConcurrencyChange?: (workers: number) => void;
  minConcurrency?: number;
  maxConcurrency?: number;
  /** A depth that means trouble – a dashed line on the chart. */
  backpressure?: number;
  /** How far back the depth chart looks, in ms. */
  window?: number;
  /** Counts since the start, when jobs only holds the recent ones. */
  totals?: { done?: number; failed?: number };
  /** The job whose card is pinned, controlled. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null, job?: QueueJob) => void;
  /** Show "Move to front" in a pinned card. */
  onPromote?: (job: QueueJob) => void;
  /** Show "Cancel" in a pinned card. */
  onCancel?: (job: QueueJob) => void;
  /** Heading. */
  title?: string;
  /** The queue's name, muted next to the heading. */
  name?: string;
  labels?: Partial<WorkerBoardLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type WorkerBoardLabels = {
  /** Formats every length of time. */
  time: (ms: number) => string;
  queued: (n: number) => string;
  running: (n: number) => string;
  finished: (n: number) => string;
  idle: string;
  rateLimited: string;
  left: (time: string) => string;
  jobs: string;
  kind: Record<QueueJobKind, string>;
  status: Record<QueueJobStatus, string>;
  priority: Record<QueuePriority, string>;
  waited: string;
  started: string;
  estimate: string;
  worker: string;
  attempt: string;
  promote: string;
  cancel: string;
  pause: string;
  resume: string;
  fewer: string;
  more: string;
};

const LABELS: WorkerBoardLabels = {
  time: fmtDur,
  queued: (n) => `${n} queued`,
  running: (n) => `${n} running`,
  finished: (n) => `${n} finished`,
  idle: "Idle",
  rateLimited: "rate limited",
  left: (time) => `${time} left`,
  jobs: "Jobs",
  kind: { llm: "LLM", tool: "Tool", agent: "Agent", human: "Human" },
  status: { queued: "Queued", running: "Running", done: "Done", failed: "Failed" },
  priority: { high: "High priority", normal: "Normal priority", low: "Low priority" },
  waited: "Waited",
  started: "Since start",
  estimate: "Estimate",
  worker: "Worker",
  attempt: "Attempt",
  promote: "Move to front",
  cancel: "Cancel",
  pause: "Pause",
  resume: "Resume",
  fewer: "Fewer workers",
  more: "More workers",
};

const BUCKETS = 32;

function fmtDur(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  if (total < 60) return `${total}s`;
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m < 60) return `${m}m ${s}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

function leftQueueAt(job: QueueJob): number | undefined {
  if (job.status === "queued") return undefined;
  return job.startedAt ?? job.endedAt ?? job.enqueuedAt;
}

function waitingOrder(list: QueueJob[]): QueueJob[] {
  const rank: Record<QueuePriority, number> = { high: 0, normal: 1, low: 2 };
  return [...list].sort((a, b) => {
    const r = rank[a.priority ?? "normal"] - rank[b.priority ?? "normal"];
    return r !== 0 ? r : a.enqueuedAt - b.enqueuedAt;
  });
}

const AQ_CSS = `
.ui-aq, .ui-aq * { box-sizing: border-box; }
:where(.ui-aq :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-aq {
  --ui-aq-surface: var(--jk-surface, #ffffff);
  --ui-aq-border: var(--jk-line-strong, #e4e4e7);
  --ui-aq-ink: var(--jk-ink, #18181b);
  --ui-aq-muted: var(--jk-sub, #71717a);
  --ui-aq-focus: var(--jk-focus, #2563eb);
  --ui-aq-blue: var(--jk-blue, #2563eb);
  --ui-aq-green: var(--jk-green-text, #15803d);
  --ui-aq-amber: var(--jk-warm-text, #b45309);
  --ui-aq-amber-fill: var(--jk-yellow, #f9b000);
  --ui-aq-red: var(--jk-red-text, #c81e1e);
  --ui-aq-primary: var(--jk-primary, #18181b);
  --ui-aq-on-primary: var(--jk-on-primary, #ffffff);
  --ui-aq-blue-soft: var(--jk-blue-line, #96c6ea);
  --ui-aq-amber-tint: var(--jk-warm-tint, #fff3d6);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-aq {
  --ui-aq-surface: var(--jk-surface, #18181b);
  --ui-aq-border: var(--jk-line-strong, #3f3f46);
  --ui-aq-ink: var(--jk-ink, #fafafa);
  --ui-aq-muted: var(--jk-sub, #a1a1aa);
  --ui-aq-focus: var(--jk-focus, #60a5fa);
  --ui-aq-blue: var(--jk-blue, #60a5fa);
  --ui-aq-green: var(--jk-green-text, #4ade80);
  --ui-aq-amber: var(--jk-warm-text, #fbbf24);
  --ui-aq-amber-fill: var(--jk-yellow, #f9b000);
  --ui-aq-red: var(--jk-red-text, #f87171);
  --ui-aq-primary: var(--jk-primary, #fafafa);
  --ui-aq-on-primary: var(--jk-on-primary, #18181b);
  --ui-aq-blue-soft: var(--jk-blue-line, #346181);
  --ui-aq-amber-tint: var(--jk-warm-tint, #332a12);
}
.ui-aq {
  --ui-aq-line: var(--jk-line, color-mix(in srgb, var(--ui-aq-ink) 8%, transparent));
  --ui-aq-soft: color-mix(in srgb, var(--ui-aq-ink) 3%, transparent);
  container-type: inline-size;
  border: 1px solid var(--ui-aq-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-aq-surface);
  color: var(--ui-aq-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ui-aq__head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--ui-aq-line);
}
.ui-aq__title { font-size: var(--jk-text-body, 15px); font-weight: 600; }
.ui-aq__name { font-size: var(--jk-text-small, 12.5px); color: var(--ui-aq-muted); }
.ui-aq__count {
  margin-left: auto;
  font-size: var(--jk-text-small, 12.5px);
  color: var(--ui-aq-muted);
  display: flex;
  gap: 8px;
}
.ui-aq__chart {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 64px;
  margin: 12px 16px 0;
  border-bottom: 1px solid var(--ui-aq-line);
}
.ui-aq__bar {
  flex: 1;
  min-height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--ui-aq-border);
}
.ui-aq__bar--max { background: var(--ui-aq-blue-soft); }
.ui-aq__bp {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px dashed var(--ui-aq-amber);
}
.ui-aq__bp span {
  position: absolute;
  right: 0;
  top: 1px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-aq-amber);
}
.ui-aq__workers {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 8px;
  padding: 12px 16px 16px;
  border-bottom: 1px solid var(--ui-aq-line);
}
.ui-aq__slot {
  border: 1px solid var(--ui-aq-border);
  border-radius: var(--jk-radius-s, 8px);
  padding: 8px 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ui-aq__slot--free { border-style: dashed;  }
.ui-aq__wname {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 600;
}
.ui-aq__wjob { font-size: var(--jk-text-small, 12.5px); color: var(--ui-aq-muted); min-width: 0; }
.ui-aq__wpct { margin-left: auto; font-size: var(--jk-text-small, 12.5px); font-weight: 500; color: var(--ui-aq-muted); font-variant-numeric: tabular-nums; }
.ui-aq__wjobtext {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-aq__prog {
  margin-top: 4px;
  height: 4px;
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-aq-border);
  overflow: hidden;
}
.ui-aq__progfill {
  height: 100%;
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-aq-blue);
}
.ui-aq__slot--paused .ui-aq__progfill { background: var(--ui-aq-amber-fill); }
.ui-aq__cd { font-size: var(--jk-text-small, 12.5px); color: var(--ui-aq-amber); }
.ui-aq__list {
  list-style: none;
  margin: 0;
  padding: 12px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 400px;
  overflow-y: auto;
}
.ui-aq__item {
  flex: none;
  border: 1px solid var(--ui-aq-border);
  border-radius: var(--jk-radius-s, 8px);
  overflow: hidden;
}
.ui-aq .ui-aq__job {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 36px;
  border: 0;
  border-radius: calc(var(--jk-radius-s, 8px) - 1px);
  padding: 4px 12px;
  cursor: pointer;
  background: none;
  font-family: inherit;
  text-align: left;
  width: 100%;
  color: inherit;
}
.ui-aq .ui-aq__job:hover { background: var(--ui-aq-soft); }
.ui-aq .ui-aq__job:focus-visible { outline: 2px solid var(--ui-aq-primary); outline-offset: -2px; }
.ui-aq__item--open { background: var(--ui-aq-soft); }
.ui-aq__jname {
  flex: 1;
  min-width: 0;
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-aq__kind {
  flex: none;
  min-width: 60px;
  font-size: var(--jk-text-small, 12.5px);
  color: var(--ui-aq-muted);
}
.ui-aq__prio { flex: none; font-size: var(--jk-text-small, 12.5px); color: var(--ui-aq-amber); font-weight: 600; padding: 1px 7px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-aq-amber-tint); }
.ui-aq__jstatus {
  color: var(--ui-aq-muted);
  flex: none;
  min-width: 56px;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.ui-aq__jstatus--running { color: var(--ui-aq-blue); }
.ui-aq__jstatus--done { color: var(--ui-aq-green); }
.ui-aq__jstatus--failed { color: var(--ui-aq-red); }
.ui-aq__jtime { flex: none; min-width: 32px; font-size: var(--jk-text-small, 12.5px); text-align: right; color: var(--ui-aq-muted); font-variant-numeric: tabular-nums; }
.ui-aq__dot {
  width: 6px;
  height: 6px;
  border-radius: var(--jk-radius-pill, 999px);
  background: currentColor;
}
.ui-aq__dot--live { animation: ui-aq-pulse 1.2s ease-in-out infinite; }
@keyframes ui-aq-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
.ui-aq__detail {
  margin: 0 12px;
  border-top: 1px solid var(--ui-aq-line);
  padding: 8px 0 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: var(--jk-text-small, 12.5px);
}
.ui-aq__detrow { display: flex; gap: 14px; flex-wrap: wrap; color: var(--ui-aq-muted); }
.ui-aq__detrow b { color: var(--ui-aq-ink); font-weight: 500; }
.ui-aq__err { color: var(--ui-aq-red); }
.ui-aq__acts { display: flex; gap: 8px; margin-top: 4px; }
.ui-aq .ui-aq__act {
  border: 1px solid var(--ui-aq-border);
  background: var(--ui-aq-surface);
  border-radius: var(--jk-radius-s, 8px);
  min-height: 28px; padding: 0 12px;
  font-family: inherit;
  font-size: var(--jk-text-small, 12.5px);
  color: var(--ui-aq-ink);
  cursor: pointer;
}
.ui-aq .ui-aq__act:hover { border-color: var(--ui-aq-muted); }
.ui-aq__tray {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 8px 16px;
  border-top: 1px solid var(--ui-aq-line);
}
.ui-aq .ui-aq__pause {
  border: 1px solid var(--ui-aq-border);
  background: none;
  border-radius: var(--jk-radius-s, 8px);
  min-height: 28px; padding: 0 12px;
  font-family: inherit;
  font-size: var(--jk-text-small, 12.5px);
  cursor: pointer;
  color: inherit;
}
.ui-aq .ui-aq__pause--on { border-color: var(--ui-aq-amber-fill); color: var(--ui-aq-amber); }
.ui-aq__conc {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
.ui-aq__conc button {
  width: 28px;
  height: 28px;
  border: 1px solid var(--ui-aq-border);
  background: none;
  border-radius: var(--jk-radius-s, 8px);
  cursor: pointer;
  color: var(--ui-aq-muted);
  font-size: var(--jk-text-small, 12.5px);
}
.ui-aq__conc button:hover:not(:disabled) { color: var(--ui-aq-ink); }
.ui-aq__conc button:disabled { opacity: 0.4; cursor: default; }
.ui-aq__concv {
  min-width: 28px;
  text-align: center;
  font-size: var(--jk-text-small, 12.5px);
  font-variant-numeric: tabular-nums;
}
@container (max-width: 420px) {
  .ui-aq .ui-aq__job { gap: 8px; }
  .ui-aq__kind { min-width: 0; }
  .ui-aq__jtime { display: none; }
}
.ui-aq__prio[data-level="low"] { color: var(--ui-aq-muted); background: color-mix(in srgb, var(--ui-aq-muted) 12%, transparent); }
@media (prefers-reduced-motion: reduce) {
  .ui-aq__dot--live { animation: none; }
}
`;

function timeInStatus(job: QueueJob, now: number) {
  if (job.status === "queued") return now - job.enqueuedAt;
  return (job.endedAt ?? now) - (job.startedAt ?? job.enqueuedAt);
}

export function WorkerBoard({
  jobs,
  workers,
  now: nowProp,
  rateLimits = [],
  paused = false,
  onPausedChange,
  onConcurrencyChange,
  minConcurrency = 1,
  maxConcurrency = 32,
  backpressure,
  window: windowMs = 10 * 60 * 1000,
  totals,
  openId,
  defaultOpenId = null,
  onOpenChange,
  onPromote,
  onCancel,
  title,
  name,
  labels,
  className,
}: WorkerBoardProps) {
  const text = { ...LABELS, ...labels };
  const [innerNow, setInnerNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setInnerNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const now = nowProp ?? innerNow;
  const [innerOpen, setInnerOpen] = useState<string | null>(defaultOpenId);
  const open = openId !== undefined ? openId : innerOpen;
  const setOpen = (id: string | null) => {
    if (openId === undefined) setInnerOpen(id);
    onOpenChange?.(id, jobs.find((j) => j.id === id));
  };

  const queued = waitingOrder(jobs.filter((j) => j.status === "queued"));
  const running = jobs.filter((j) => j.status === "running");
  const finished = jobs.filter(
    (j) => j.status === "done" || j.status === "failed",
  );
  const activeLimit = rateLimits.find((r) => r.from <= now && now < r.until);

  const depths = useMemo(() => {
    const t1 = now - windowMs;
    const step = windowMs / BUCKETS;
    return Array.from({ length: BUCKETS }, (_, i) => {
      const at = t1 + (i + 1) * step;
      return jobs.filter((j) => j.enqueuedAt <= at && (leftQueueAt(j) ?? Infinity) > at).length;
    });
  }, [jobs, now, windowMs]);
  const peak = Math.max(...depths);
  const maxDepth = Math.max(1, peak, backpressure ?? 0);

  return (
    <div className={cn("ui-aq", className)}>
      <style href="ui-aq" precedence="default">
        {AQ_CSS}
      </style>
      <div className="ui-aq__head">
        {title !== undefined && <span className="ui-aq__title">{title}</span>}
        {name !== undefined && <span className="ui-aq__name">{name}</span>}
        <span className="ui-aq__count">
          <span>{text.queued(queued.length)}</span>
          <span>{text.running(running.length)}</span>
          {totals?.done !== undefined && (
            <span>{text.finished(totals.done + (totals.failed ?? 0))}</span>
          )}
        </span>
      </div>
      <div className="ui-aq__chart" aria-hidden>
        {depths.map((d, i) => (
          <span
            key={i}
            className={cn(
              "ui-aq__bar",
              d === peak && d > 0 && "ui-aq__bar--max",
            )}
            style={{ height: `${(d / maxDepth) * 100}%` }}
          />
        ))}
        {backpressure !== undefined && (
          <span
            className="ui-aq__bp"
            style={{ bottom: `${(backpressure / maxDepth) * 100}%` }}
          >
            <span>{backpressure}</span>
          </span>
        )}
      </div>
      <div className="ui-aq__workers">
        {workers.map((w) => {
          const job = running.find((j) => j.worker === w.id);
          const slotPaused = job !== undefined && activeLimit !== undefined;
          const remain =
            job !== undefined && slotPaused && activeLimit !== undefined
              ? activeLimit.until - now
              : 0;
          return (
            <div
              key={w.id}
              className={cn(
                "ui-aq__slot",
                job === undefined && "ui-aq__slot--free",
                slotPaused && "ui-aq__slot--paused",
              )}
            >
              <span className="ui-aq__wname">
                {w.icon}
                {w.name}
                {job?.progress !== undefined && (
                  <span className="ui-aq__wpct">{Math.round(job.progress * 100)}%</span>
                )}
              </span>
              {job !== undefined ? (
                <>
                  <span className="ui-aq__wjob">
                    <span className="ui-aq__wjobtext">{job.name}</span>
                  </span>
                  <div className="ui-aq__prog">
                    <div
                      className="ui-aq__progfill"
                      style={{ width: `${Math.round((job.progress ?? 0) * 100)}%` }}
                    />
                  </div>
                  {slotPaused && (
                    <span className="ui-aq__cd">
                      {activeLimit?.label ?? text.rateLimited} ·{" "}
                      {text.left(text.time(remain))}
                    </span>
                  )}
                </>
              ) : (
                <span className="ui-aq__wjob">{text.idle}</span>
              )}
            </div>
          );
        })}
      </div>
      <ul className="ui-aq__list" aria-label={text.jobs}>
        {[...queued, ...running, ...finished].map((j) => (
          <li key={j.id} className={cn("ui-aq__item", open === j.id && "ui-aq__item--open")}>
            <button
              type="button"
              className="ui-aq__job"
              aria-expanded={open === j.id}
              onClick={() => setOpen(open === j.id ? null : j.id)}
            >
              {j.icon}
              <span className="ui-aq__jname">{j.name}</span>
              {(j.priority ?? "normal") !== "normal" && (
                <span className="ui-aq__prio" data-level={j.priority}>
                  {text.priority[j.priority!]}
                </span>
              )}
              <span className="ui-aq__kind">{text.kind[j.kind]}</span>
              <span
                className={cn(
                  "ui-aq__jstatus",
                  j.status === "running" && "ui-aq__jstatus--running",
                  j.status === "done" && "ui-aq__jstatus--done",
                  j.status === "failed" && "ui-aq__jstatus--failed",
                )}
              >
                <span
                  className={cn(
                    "ui-aq__dot",
                    j.status === "running" && "ui-aq__dot--live",
                  )}
                />
                {text.status[j.status]}
              </span>
              <span className="ui-aq__jtime">{text.time(timeInStatus(j, now))}</span>
            </button>
            {open === j.id && (
              <div className="ui-aq__detail">
                <div className="ui-aq__detrow">
                  <span>
                    {text.waited} <b>{text.time((leftQueueAt(j) ?? now) - j.enqueuedAt)}</b>
                  </span>
                  {j.startedAt !== undefined && (
                    <span>
                      {text.started} <b>{text.time(now - j.startedAt)}</b>
                    </span>
                  )}
                  {j.estimate !== undefined && (
                    <span>
                      {text.estimate} <b>{text.time(j.estimate)}</b>
                    </span>
                  )}
                  {j.worker !== undefined && (
                    <span>
                      {text.worker}{" "}
                      <b>{workers.find((w) => w.id === j.worker)?.name ?? j.worker}</b>
                    </span>
                  )}
                  {j.attempt !== undefined && (
                    <span>
                      {text.attempt} <b>{j.attempt}{j.maxAttempts !== undefined ? `/${j.maxAttempts}` : ""}</b>
                    </span>
                  )}
                </div>
                {j.detail !== undefined && (
                  <span className="ui-aq__wjob">{j.detail}</span>
                )}
                {j.error !== undefined && (
                  <span className="ui-aq__err">{j.error}</span>
                )}
                {(onPromote !== undefined || onCancel !== undefined) && (
                  <div className="ui-aq__acts">
                    {onPromote !== undefined && j.status === "queued" && (
                      <button
                        type="button"
                        className="ui-aq__act"
                        onClick={() => onPromote(j)}
                      >
                        {text.promote}
                      </button>
                    )}
                    {onCancel !== undefined &&
                      (j.status === "queued" || j.status === "running") && (
                        <button
                          type="button"
                          className="ui-aq__act"
                          onClick={() => onCancel(j)}
                        >
                          {text.cancel}
                        </button>
                      )}
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {(onPausedChange || onConcurrencyChange) && <div className="ui-aq__tray">
        {onPausedChange !== undefined && (
          <button
            type="button"
            className={cn("ui-aq__pause", paused && "ui-aq__pause--on")}
            onClick={() => onPausedChange(!paused)}
          >
            {paused ? text.resume : text.pause}
          </button>
        )}
        {onConcurrencyChange !== undefined && (
          <span className="ui-aq__conc">
            <button
              type="button"
              aria-label={text.fewer}
              disabled={workers.length <= minConcurrency}
              onClick={() => onConcurrencyChange(workers.length - 1)}
            >
              –
            </button>
            <span className="ui-aq__concv">{workers.length}</span>
            <button
              type="button"
              aria-label={text.more}
              disabled={workers.length >= maxConcurrency}
              onClick={() => onConcurrencyChange(workers.length + 1)}
            >
              +
            </button>
          </span>
        )}
      </div>}
    </div>
  );
}
