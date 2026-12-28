"use client";

import { useEffect, useRef, useState } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type PlanStepStatus = "pending" | "running" | "done" | "error";

export type PlanStep = {
  id: string;
  title: string;
  detail?: string;
  tool?: string;
  status?: PlanStepStatus;
  duration?: string;
  error?: string;
};

export interface AgentPlanProps {
  /** Controlled steps: pair with onChange. */
  steps?: PlanStep[];
  /** Initial steps when uncontrolled – edits are kept inside the component. */
  defaultSteps?: PlanStep[];
  /** Review and edit, executing, or finished. Editing is only possible in draft. */
  status?: "draft" | "running" | "done";
  /** Every edit during review: rename, remove, reorder, add. */
  onChange?: (steps: PlanStep[]) => void;
  /** "Run plan" pressed – gets the steps in their final order. */
  onRun?: (steps: PlanStep[]) => void;
  /** Shows a Cancel button next to Run plan. */
  onCancel?: () => void;
  /** Shows "Retry from here" under failed steps. */
  onRetry?: (stepId: string) => void;
  /** The goal of the plan, shown as the heading. */
  title?: string;
  /** Estimated run time shown in review, e.g. "~2 min". */
  estimate?: string;
  /** Replaces the built-in English text. */
  labels?: Partial<PlanLabels>;
  className?: string;
}

export type PlanLabels = {
  /** Formats every length of time. */
  time: (ms: number) => string;
  steps: string;
  review: string;
  running: string;
  done: string;
  newStep: string;
  stepTitle: (n: number) => string;
  moveUp: string;
  moveDown: string;
  remove: string;
  add: string;
  retry: string;
  run: string;
  runAgain: string;
  cancel: string;
};

const LABELS: PlanLabels = {
  time: fmtMs,
  steps: "Plan steps",
  review: "Review",
  running: "Running",
  done: "Done",
  newStep: "New step",
  stepTitle: (n) => `Step ${n} title`,
  moveUp: "Move up",
  moveDown: "Move down",
  remove: "Remove step",
  add: "Add step",
  retry: "Retry from here",
  run: "Run plan",
  runAgain: "Run again",
  cancel: "Cancel",
};

const STEP_GLYPH: Record<PlanStepStatus, string> = {
  pending: "○",
  running: "●",
  done: "✓",
  error: "✕",
};

function fmtMs(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${s}s`;
}

function newStepId(): string {
  return `step-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4)}`;
}

const APL_CSS = `
.ui-apl, .ui-apl * { box-sizing: border-box; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-apl {
  --ui-apl-surface: var(--jk-surface, #ffffff);
  --ui-apl-border: var(--jk-line-strong, #e4e4e7);
  --ui-apl-ink: var(--jk-ink, #18181b);
  --ui-apl-muted: var(--jk-sub, #71717a);
  --ui-apl-focus: var(--jk-focus, #2563eb);
  --ui-apl-primary: var(--jk-primary, #18181b);
  --ui-apl-primary-hover: var(--jk-primary-hover, #3f3f46);
  --ui-apl-on-primary: var(--jk-on-primary, #ffffff);
  --ui-apl-run: var(--jk-blue, #2563eb);
  --ui-apl-ok: var(--jk-green-text, #15803d);
  --ui-apl-bad: var(--jk-red-text, #c81e1e);
  border: 1px solid var(--ui-apl-border);
  border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-apl-surface);
  color: var(--ui-apl-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ui-apl__head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--ui-apl-border);
}
.ui-apl__title { font-size: 13px; font-weight: 600; }
.ui-apl__est { font-size: 11px; color: var(--ui-apl-muted); }
.ui-apl__status {
  margin-left: auto;
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-apl-border);
  color: var(--ui-apl-muted);
}
.ui-apl__status--running { color: var(--ui-apl-run); border-color: var(--ui-apl-run); }
.ui-apl__status--done { color: var(--ui-apl-ok); border-color: var(--ui-apl-ok); }
.ui-apl__list {
  list-style: none;
  margin: 0;
  padding: 8px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ui-apl__step {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--jk-radius-s, 8px);
  border: 1px solid transparent;
}
.ui-apl__step--running {
  border-color: var(--ui-apl-run);
  background: color-mix(in srgb, var(--ui-apl-run) 5%, transparent);
}
.ui-apl__step--error { border-color: var(--ui-apl-bad); }
.ui-apl__idx {
  flex: none;
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-apl-border);
  font-size: 10px;
  color: var(--ui-apl-muted);
  margin-top: 1px;
}
.ui-apl__step--running .ui-apl__idx {
  border-color: var(--ui-apl-run);
  color: var(--ui-apl-run);
  animation: ui-apl-pulse 1.2s ease-in-out infinite;
}
.ui-apl__step--done .ui-apl__idx { border-color: var(--ui-apl-ok); color: var(--ui-apl-ok); }
.ui-apl__step--error .ui-apl__idx { border-color: var(--ui-apl-bad); color: var(--ui-apl-bad); }
@keyframes ui-apl-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}
.ui-apl__body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ui-apl__titlerow { display: flex; align-items: center; gap: 8px; }
.ui-apl__titletext { font-size: 12.5px; font-weight: 550; }
.ui-apl__step--done .ui-apl__titletext { color: var(--ui-apl-muted); }
.ui-apl .ui-apl__edit {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--ui-apl-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-apl-surface);
  color: inherit;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 550;
  padding: 3px 7px;
}
.ui-apl .ui-apl__edit:focus-visible { outline: 2px solid var(--ui-apl-focus); outline-offset: 1px; }
.ui-apl__tool {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: var(--jk-radius-xs, 5px);
  border: 1px solid var(--ui-apl-border);
  color: var(--ui-apl-muted);
  font-family: ui-monospace, monospace;
}
.ui-apl__detail { font-size: 11px; color: var(--ui-apl-muted); }
.ui-apl__timer {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  color: var(--ui-apl-run);
}
.ui-apl__err {
  font-size: 11px;
  color: var(--ui-apl-bad);
  border-radius: var(--jk-radius-xs, 6px);
  background: color-mix(in srgb, var(--ui-apl-bad) 7%, transparent);
  padding: 4px 8px;
}
.ui-apl .ui-apl__retry {
  align-self: flex-start;
  border: 1px solid var(--ui-apl-bad);
  background: none;
  border-radius: var(--jk-radius-xs, 6px);
  padding: 3px 9px;
  font-family: inherit;
  font-size: 11px;
  color: var(--ui-apl-bad);
  cursor: pointer;
}
.ui-apl .ui-apl__retry:hover { background: color-mix(in srgb, var(--ui-apl-bad) 8%, transparent); }
.ui-apl__ops { flex: none; display: flex; gap: 2px; }
.ui-apl .ui-apl__op {
  border: 0;
  background: none;
  padding: 2px 5px;
  border-radius: var(--jk-radius-xs, 5px);
  font-size: 10px;
  color: var(--ui-apl-muted);
  cursor: pointer;
}
.ui-apl .ui-apl__op:hover:not(:disabled) { color: var(--ui-apl-ink); background: var(--ui-apl-border); }
.ui-apl .ui-apl__op:disabled { opacity: 0.35; cursor: default; }
.ui-apl .ui-apl__add {
  margin: 0 16px 10px;
  align-self: flex-start;
  border: 1px dashed var(--ui-apl-border);
  background: none;
  border-radius: var(--jk-radius-s, 8px);
  padding: 5px 12px;
  font-family: inherit;
  font-size: 11.5px;
  color: var(--ui-apl-muted);
  cursor: pointer;
}
.ui-apl .ui-apl__add:hover { color: var(--ui-apl-ink); border-color: var(--ui-apl-muted); }
.ui-apl__tray {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--ui-apl-border);
}
.ui-apl .ui-apl__run {
  border: 1px solid transparent;
  background: var(--ui-apl-primary);
  color: var(--ui-apl-on-primary);
  border-radius: var(--jk-radius-s, 8px);
  padding: 6px 14px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.ui-apl .ui-apl__run:hover { background: var(--ui-apl-primary-hover); }
.ui-apl .ui-apl__retry:focus-visible,
.ui-apl .ui-apl__op:focus-visible,
.ui-apl .ui-apl__add:focus-visible,
.ui-apl .ui-apl__run:focus-visible,
.ui-apl .ui-apl__cancel:focus-visible { outline: 2px solid var(--ui-apl-focus); outline-offset: 1px; }
.ui-apl .ui-apl__cancel {
  border: 1px solid var(--ui-apl-border);
  background: none;
  border-radius: var(--jk-radius-s, 8px);
  padding: 6px 12px;
  font-family: inherit;
  font-size: 12px;
  color: var(--ui-apl-muted);
  cursor: pointer;
}
.ui-apl .ui-apl__cancel:hover { color: var(--ui-apl-ink); }
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-apl {
  --ui-apl-surface: var(--jk-surface, #18181b);
  --ui-apl-border: var(--jk-line-strong, #3f3f46);
  --ui-apl-ink: var(--jk-ink, #fafafa);
  --ui-apl-muted: var(--jk-sub, #a1a1aa);
  --ui-apl-focus: var(--jk-focus, #60a5fa);
  --ui-apl-primary: var(--jk-primary, #fafafa);
  --ui-apl-primary-hover: var(--jk-primary-hover, #d4d4d8);
  --ui-apl-on-primary: var(--jk-on-primary, #18181b);
  --ui-apl-run: var(--jk-blue, #60a5fa);
  --ui-apl-ok: var(--jk-green-text, #4ade80);
  --ui-apl-bad: var(--jk-red-text, #f87171);
}
@media (prefers-reduced-motion: reduce) {
  .ui-apl__step--running .ui-apl__idx { animation: none; }
}
`;

export function AgentPlan({
  steps,
  defaultSteps = [],
  status = "draft",
  onChange,
  onRun,
  onCancel,
  onRetry,
  title,
  estimate,
  labels,
  className,
}: AgentPlanProps) {
  const text = { ...LABELS, ...labels };
  const [inner, setInner] = useState<PlanStep[]>(defaultSteps);
  const list = steps ?? inner;
  const draft = status === "draft";
  const [now, setNow] = useState(() => Date.now());
  const runStart = useRef(now);
  useEffect(() => {
    if (status !== "running") return;
    runStart.current = Date.now();
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [status]);
  const commit = (next: PlanStep[]) => {
    if (steps === undefined) setInner(next);
    onChange?.(next);
  };
  const rename = (id: string, v: string) =>
    commit(list.map((s) => (s.id === id ? { ...s, title: v } : s)));
  const remove = (id: string) => commit(list.filter((s) => s.id !== id));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
    commit(next);
  };
  const add = () =>
    commit([...list, { id: newStepId(), title: text.newStep }]);

  return (
    <div className={cn("ui-apl", className)}>
      <style href="ui-apl" precedence="default">
        {APL_CSS}
      </style>
      <div className="ui-apl__head">
        {title !== undefined && <span className="ui-apl__title">{title}</span>}
        {estimate !== undefined && (
          <span className="ui-apl__est">{estimate}</span>
        )}
        <span
          className={cn(
            "ui-apl__status",
            status === "running" && "ui-apl__status--running",
            status === "done" && "ui-apl__status--done",
          )}
        >
          {status === "draft"
            ? text.review
            : status === "running"
              ? text.running
              : text.done}
        </span>
      </div>
      <ol className="ui-apl__list" aria-label={title ?? text.steps}>
        {list.map((s, i) => {
          const st: PlanStepStatus = s.status ?? "pending";
          return (
            <li
              key={s.id}
              className={cn(
                "ui-apl__step",
                st === "running" && "ui-apl__step--running",
                st === "done" && "ui-apl__step--done",
                st === "error" && "ui-apl__step--error",
              )}
            >
              <span className="ui-apl__idx" aria-hidden>
                {draft ? i + 1 : STEP_GLYPH[st]}
              </span>
              <div className="ui-apl__body">
                {draft ? (
                  <input
                    className="ui-apl__edit"
                    value={s.title}
                    aria-label={text.stepTitle(i + 1)}
                    onChange={(e) => rename(s.id, e.target.value)}
                  />
                ) : (
                  <div className="ui-apl__titlerow">
                    <span className="ui-apl__titletext">{s.title}</span>
                    {s.tool !== undefined && (
                      <span className="ui-apl__tool">{s.tool}</span>
                    )}
                    {st === "running" && (
                      <span className="ui-apl__timer">
                        {text.time(now - runStart.current)}
                      </span>
                    )}
                  </div>
                )}
                {s.detail !== undefined && (
                  <span className="ui-apl__detail">{s.detail}</span>
                )}
                {st === "done" && s.duration !== undefined && (
                  <span className="ui-apl__timer">{s.duration}</span>
                )}
                {st === "error" && s.error !== undefined && (
                  <span className="ui-apl__err">{s.error}</span>
                )}
                {st === "error" && onRetry !== undefined && (
                  <button
                    type="button"
                    className="ui-apl__retry"
                    onClick={() => onRetry(s.id)}
                  >
                    {text.retry}
                  </button>
                )}
              </div>
              {draft && (
                <div className="ui-apl__ops">
                  <button
                    type="button"
                    className="ui-apl__op"
                    aria-label={text.moveUp}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    className="ui-apl__op"
                    aria-label={text.moveDown}
                    disabled={i === list.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ▼
                  </button>
                  <button
                    type="button"
                    className="ui-apl__op"
                    aria-label={text.remove}
                    onClick={() => remove(s.id)}
                  >
                    ✕
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {draft && (
        <button type="button" className="ui-apl__add" onClick={add}>
          + {text.add}
        </button>
      )}
      {(status !== "running" && onRun !== undefined) || (draft && onCancel !== undefined) ? (
      <div className="ui-apl__tray">
        {onRun !== undefined && (
          <button
            type="button"
            className="ui-apl__run"
            onClick={() => onRun(list)}
          >
            {status === "done" ? text.runAgain : text.run}
          </button>
        )}
        {status === "draft" && onCancel !== undefined && (
          <button type="button" className="ui-apl__cancel" onClick={onCancel}>
            {text.cancel}
          </button>
        )}
      </div>
      ) : null}
    </div>
  );
}