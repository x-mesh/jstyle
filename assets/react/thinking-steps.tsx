"use client";

/**
 * ThinkingSteps — an AI working panel with a live timer, searched sources
 * and thinking steps that appear one by one. Part of AgentComponent: one file,
 * no dependencies.
 */
import { useEffect, useRef, useState, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const Sparkles = (props: IconProps) => <Icon {...props}><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" /><path d="M20 2v4" /><path d="M22 4h-4" /><circle cx="4" cy="20" r="2" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type ThinkingSource = {
  label: string;
  /** Links the chip out when given. */
  href?: string;
  /** Tooltip shown on hover. */
  tooltip?: string;
};

export type ThinkingStep =
  | {
      kind: "search";
      label: string;
      sources: ThinkingSource[];
      /** Extra sources hidden behind a "+N more" chip. */
      moreSources?: number;
    }
  | { kind: "step"; label: string };

export type ThinkingStepsProps = {
  /** Searches and thinking steps, revealed in order. */
  steps: ThinkingStep[];
  /** Pause between two steps, in ms. */
  stepMs?: number;
  /** More steps may still come: the panel stays open after the last one. */
  running?: boolean;
  /** Starts over a few seconds after finishing. */
  loop?: boolean;
  /** Called once all steps are done, with the elapsed seconds. */
  onDone?: (seconds: number) => void;
  labels?: Partial<ThinkingStepsLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type ThinkingStepsLabels = {
  thinking: string;
  done: string;
  starting: string;
  more: (n: number) => string;
  time: (ms: number) => string;
};

const LABELS: ThinkingStepsLabels = {
  thinking: "Thinking",
  done: "Finished thinking",
  starting: "Starting…",
  more: (n) => `+${n} more`,
  time: (ms) => `${(ms / 1000).toFixed(1)}s`,
};

const LOOP_RESUME_MS = 3000;

export function ThinkingSteps({
  steps,
  stepMs = 1300,
  running = false,
  loop = false,
  onDone,
  labels,
  className,
}: ThinkingStepsProps) {
  const text = { ...LABELS, ...labels };
  const [visible, setVisible] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [started, setStarted] = useState(false);
  const done = started && !running && visible >= steps.length;
  const reportedRef = useRef(false);
  const spentRef = useRef(0);

  // A list that only grew goes on; a different one starts over.
  const signature = steps.map((step) => `${step.kind}:${step.label}\n`).join("");
  const seenRef = useRef(signature);
  useEffect(() => {
    const grew = signature.startsWith(seenRef.current);
    seenRef.current = signature;
    reportedRef.current = false;
    if (grew) return;
    spentRef.current = 0;
    setVisible(0);
    setElapsed(0);
    setStarted(false);
  }, [signature]);

  useEffect(() => {
    if (done) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      spentRef.current += (now - last) / 1000;
      last = now;
      const seconds = spentRef.current;
      setElapsed(seconds);
      const nextCount = Math.min(steps.length, Math.floor((seconds * 1000) / stepMs));
      setVisible(nextCount);
      setStarted(true);
      if (nextCount >= steps.length && !running) {
        if (!reportedRef.current) {
          reportedRef.current = true;
          onDone?.(Math.round(seconds * 10) / 10);
        }
      }
    }, 100);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, steps.length, stepMs, running]);

  // After finishing, restart a few seconds later when looping.
  useEffect(() => {
    if (!done || !loop) return;
    const timer = window.setTimeout(() => {
      reportedRef.current = false;
      spentRef.current = 0;
      setStarted(false);
      setVisible(0);
      setElapsed(0);
    }, LOOP_RESUME_MS);
    return () => window.clearTimeout(timer);
  }, [done, loop]);

  return (
    <>
      <style href="ui-ts" precedence="default">{TS_CSS}</style>
      <div className={cn("ui-ts", className)}>
        <div className="ui-ts__head">
          <Sparkles size={14} className={cn("ui-ts__head-icon", !done && "ui-ts__head-icon--live")} />
          <span className="ui-ts__title">{done ? text.done : text.thinking}</span>
          {done ? <Check size={13} className="ui-ts__done-check" /> : null}
          <span className="ui-ts__timer">{text.time(elapsed * 1000)}</span>
        </div>
        <ol className="ui-ts__list">
          {steps.slice(0, visible).map((step, index) =>
            step.kind === "search" ? (
              <li key={index} className="ui-ts__row ui-ts__row--search">
                <span className="ui-ts__dot" aria-hidden="true" />
                <span className="ui-ts__label">{step.label}</span>
                <span className="ui-ts__chips">
                  {step.sources.map((source, at) =>
                    source.href ? (
                      <a
                        key={at}
                        className="ui-ts__chip ui-ts__chip--link"
                        href={source.href}
                        target="_blank"
                        rel="noreferrer"
                        title={source.tooltip}
                      >
                        {source.label}
                      </a>
                    ) : (
                      <span key={at} className="ui-ts__chip" title={source.tooltip}>
                        {source.label}
                      </span>
                    ),
                  )}
                  {step.moreSources ? (
                    <span className="ui-ts__chip ui-ts__chip--more">{text.more(step.moreSources)}</span>
                  ) : null}
                </span>
              </li>
            ) : (
              <li key={index} className="ui-ts__row">
                <span className="ui-ts__dot" aria-hidden="true" />
                <span className="ui-ts__label">{step.label}</span>
              </li>
            ),
          )}
          {!done && visible === 0 ? (
            <li className="ui-ts__row ui-ts__row--pending">
              <span className="ui-ts__dot ui-ts__dot--pulse" aria-hidden="true" />
              <span className="ui-ts__label">{text.starting}</span>
            </li>
          ) : null}
        </ol>
      </div>
    </>
  );
}

const TS_CSS = `
.ui-ts, .ui-ts * { box-sizing: border-box; }
:where(.ui-ts :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ts {
  --ui-ts-surface: var(--jk-surface, #ffffff);
  --ui-ts-soft: var(--jk-fill, #f4f4f5);
  --ui-ts-border: var(--jk-line-strong, #e4e4e7);
  --ui-ts-ink: var(--jk-ink, #18181b);
  --ui-ts-muted: var(--jk-sub, #71717a);
  --ui-ts-blue: var(--jk-blue, #2563eb);
  --ui-ts-green: var(--jk-green-text, #15803d);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ts {
  --ui-ts-surface: var(--jk-surface, #18181b);
  --ui-ts-soft: var(--jk-fill, #27272a);
  --ui-ts-border: var(--jk-line-strong, #3f3f46);
  --ui-ts-ink: var(--jk-ink, #fafafa);
  --ui-ts-muted: var(--jk-sub, #a1a1aa);
  --ui-ts-blue: var(--jk-blue, #60a5fa);
  --ui-ts-green: var(--jk-green-text, #4ade80);
}
.ui-ts {
  display: inline-flex;
  flex-direction: column;
  min-width: 260px;
  max-width: 100%;
  border: 1px solid var(--ui-ts-border);
  border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-ts-surface);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-ts-ink);
  overflow: hidden;
}
.ui-ts__head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-bottom: 1px solid var(--ui-ts-border);
  background: var(--ui-ts-soft);
}
.ui-ts__head-icon { color: var(--ui-ts-blue); }
.ui-ts__head-icon--live { animation: ui-ts-pulse 1.4s ease-in-out infinite; }
.ui-ts__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-ts__done-check { color: var(--ui-ts-green); }
.ui-ts__timer {
  margin-left: auto;
  font-size: var(--jk-text-caption, 11px);
  font-variant-numeric: tabular-nums;
  color: var(--ui-ts-muted);
}
.ui-ts__list {
  list-style: none;
  margin: 0;
  padding: 4px 0;
  display: flex;
  flex-direction: column;
}
.ui-ts__row {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 4px 12px;
  animation: ui-ts-in 220ms ease both;
}
.ui-ts__row--pending .ui-ts__label { color: var(--ui-ts-muted); font-style: italic; }
.ui-ts__dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-ts-blue);
}
.ui-ts__dot--pulse { background: var(--ui-ts-muted); animation: ui-ts-pulse 1.2s ease-in-out infinite; }
.ui-ts__label { font-size: var(--jk-text-small, 12.5px); color: var(--ui-ts-muted); }
.ui-ts__chips { display: inline-flex; flex-wrap: wrap; gap: 4px; margin-left: 4px; }
.ui-ts .ui-ts__chip {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-ts-border);
  background: var(--ui-ts-soft);
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-ts-muted);
  text-decoration: none;
}
.ui-ts .ui-ts__chip--link { cursor: pointer; }
.ui-ts .ui-ts__chip--link:hover { border-color: var(--ui-ts-blue); color: var(--ui-ts-blue); }
.ui-ts .ui-ts__chip--more { border-style: dashed; color: var(--ui-ts-muted); }
@keyframes ui-ts-in {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes ui-ts-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-ts__row { animation-duration: 1ms; }
  .ui-ts__head-icon--live, .ui-ts__dot--pulse { animation: none; }
}
`;
