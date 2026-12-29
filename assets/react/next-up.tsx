"use client";

import { useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** A job waiting for the agent. */
export interface QueueJob {
  id: string;
  title: string;
  text?: string;
  icon?: ReactNode;
  eta?: number;
  tools?: number;
}

export interface QueueAgent {
  id?: string;
  name: string;
  color?: string;
}

export interface NextUpProps {
  jobs: QueueJob[];
  agent: QueueAgent;
  progress?: number;
  elapsed?: number;
  done?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onJobsChange?: (jobs: QueueJob[]) => void;
  onHoldChange?: (held: boolean) => void;
  labels?: Partial<NextUpLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type NextUpLabels = {
  /** Formats every length of time. */
  time: (ms: number) => string;
  queue: string;
  stack: string;
  showAll: string;
  tools: (n: number) => string;
  moveUp: (title: string) => string;
  remove: (title: string) => string;
  doneToday: (n: number) => string;
  paused: string;
};

const LABELS: NextUpLabels = {
  time: (ms) => fmtSec(ms / 1000),
  queue: "Queue",
  stack: "Stack",
  showAll: "Show all",
  tools: (n) => `${n} tools`,
  moveUp: (title) => `Move ${title} up`,
  remove: (title) => `Remove ${title}`,
  doneToday: (n) => `${n} done today`,
  paused: "Paused while you look",
};

function markCells(seed: string): boolean[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const out: boolean[] = [];
  for (let i = 0; i < 16; i++) {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    out.push((h & 1) === 1);
  }
  return out;
}

function fmtSec(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

const ATQ_CSS = `
.ui-atq, .ui-atq * { box-sizing: border-box; }
:where(.ui-atq :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-atq {
  --ui-atq-surface: var(--jk-surface, #ffffff);
  --ui-atq-border: var(--jk-line-strong, #e4e4e7);
  --ui-atq-ink: var(--jk-ink, #18181b);
  --ui-atq-muted: var(--jk-sub, #71717a);
  --ui-atq-blue: var(--jk-blue, #2563eb);
  --ui-atq-green: var(--jk-green-text, #15803d);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-atq {
  --ui-atq-surface: var(--jk-surface, #18181b);
  --ui-atq-border: var(--jk-line-strong, #3f3f46);
  --ui-atq-ink: var(--jk-ink, #fafafa);
  --ui-atq-muted: var(--jk-sub, #a1a1aa);
  --ui-atq-blue: var(--jk-blue, #60a5fa);
  --ui-atq-green: var(--jk-green-text, #4ade80);
}
.ui-atq {
  border: 1px solid var(--ui-atq-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-atq-surface);
  color: var(--ui-atq-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); overflow: hidden;
  display: flex; flex-direction: column;
}
.ui-atq__head { display: flex; align-items: center; gap: 7px; padding: 8px 12px; border-bottom: 1px solid var(--ui-atq-border); }
.ui-atq__mark { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; width: 18px; height: 18px; flex: none; }
.ui-atq__mc { border-radius: 1px; background: transparent; }
.ui-atq__mc--on { background: var(--ui-atq-c, var(--ui-atq-blue)); }
.ui-atq__name { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atq .ui-atq__tog {
  margin-left: auto; flex: none; border: 1px solid var(--ui-atq-border); border-radius: var(--jk-radius-xs, 6px);
  min-height: 24px; padding: 0 8px; font: inherit; font-size: var(--jk-text-caption, 11px); cursor: pointer;
  background: var(--ui-atq-surface); color: var(--ui-atq-ink);
}
.ui-atq .ui-atq__tog:hover { border-color: var(--ui-atq-ink); }
.ui-atq__front { padding: 8px 12px; display: flex; gap: 8px; align-items: flex-start; }
.ui-atq__ring { width: 32px; height: 32px; flex: none; position: relative; }
.ui-atq__ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.ui-atq__ringtrack { fill: none; stroke: var(--ui-atq-border); stroke-width: 3.5; }
.ui-atq__ringfill { fill: none; stroke: var(--ui-atq-c, var(--ui-atq-blue)); stroke-width: 3.5; stroke-linecap: round; transition: stroke-dashoffset .4s ease; }
.ui-atq__ringcheck {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-size: var(--jk-text-ui, 13.5px); color: var(--ui-atq-green); font-weight: 700;
}
.ui-atq__fbody { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
.ui-atq__ftitle { font-size: var(--jk-text-small, 12.5px); font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atq__ftext { font-size: var(--jk-text-caption, 11px); color: var(--ui-atq-muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ui-atq__ffoot { display: flex; align-items: center; gap: 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-atq-muted); margin-top: 2px; }
.ui-atq__foot-item { display: inline-flex; align-items: center; gap: 3px; }
.ui-atq__foot-item svg { width: 12px; height: 12px; }
.ui-atq__clock { margin-left: auto; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px; font-variant-numeric: tabular-nums; }
.ui-atq__list { display: flex; flex-direction: column; border-top: 1px solid var(--ui-atq-border); padding: 4px 7px; gap: 2px; }
.ui-atq__row {
  display: flex; align-items: center; gap: 6px; padding: 5px 7px; border-radius: var(--jk-radius-s, 8px);
  border: 1px solid transparent;
}
.ui-atq__row:hover { border-color: var(--ui-atq-border); }
.ui-atq__ridx { font-size: var(--jk-text-caption, 11px); color: var(--ui-atq-muted); width: 14px; flex: none; font-variant-numeric: tabular-nums; }
.ui-atq__ricon { display: inline-flex; width: 15px; height: 15px; flex: none; color: var(--ui-atq-muted); }
.ui-atq__ricon svg { width: 100%; height: 100%; }
.ui-atq__rbody { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 1px; }
.ui-atq__rtitle { font-size: var(--jk-text-small, 12.5px); font-weight: 550; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atq__rtext { font-size: var(--jk-text-caption, 11px); color: var(--ui-atq-muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ui-atq__rmeta { display: flex; align-items: center; gap: 6px; font-size: var(--jk-text-caption, 11px); color: var(--ui-atq-muted); margin-top: 1px; }
.ui-atq__ract { display: flex; align-items: center; gap: 3px; flex: none; }
.ui-atq .ui-atq__rbtn {
  border: 1px solid var(--ui-atq-border); border-radius: var(--jk-radius-xs, 6px); width: 24px; height: 24px;
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  background: var(--ui-atq-surface); color: var(--ui-atq-muted); font-size: var(--jk-text-caption, 11px);
}
.ui-atq .ui-atq__rbtn:hover:not(:disabled) { border-color: var(--ui-atq-blue); color: var(--ui-atq-blue); }
.ui-atq .ui-atq__rbtn:disabled { opacity: .4; cursor: default; }
.ui-atq__foot {
  display: flex; align-items: center; gap: 6px; padding: 6px 12px; font-size: var(--jk-text-caption, 11px);
  border-top: 1px solid var(--ui-atq-border); color: var(--ui-atq-muted);
}
.ui-atq__done { display: inline-flex; overflow: hidden; height: 16px; }
.ui-atq__done span { display: inline-block; font-variant-numeric: tabular-nums; }
@keyframes ui-atq-roll { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
.ui-atq__done span { animation: ui-atq-roll .35s ease; }
.ui-atq__hold { margin-left: auto; font-style: italic; }
@media (prefers-reduced-motion: reduce) {
  .ui-atq__ringfill { transition: none; }
  .ui-atq__done span { animation: none; }
}
`;

export function NextUp({
  jobs,
  agent,
  progress = 0,
  elapsed = 0,
  done = 0,
  open,
  defaultOpen = false,
  onOpenChange,
  onJobsChange,
  onHoldChange,
  labels,
  className,
}: NextUpProps) {
  const text = { ...LABELS, ...labels };
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = open ?? ownOpen;
  const [held, setHeld] = useState(false);

  const setOpen = (v: boolean) => {
    if (open === undefined) setOwnOpen(v);
    onOpenChange?.(v);
    if (!v && held) setHolding(false);
  };

  const setHolding = (v: boolean) => {
    setHeld(v);
    onHoldChange?.(v);
  };

  const front = jobs[0];
  const p = Math.min(1, Math.max(0, progress));
  const R = 17;
  const CIRC = 2 * Math.PI * R;
  const markColor = agent.color ?? "var(--ui-atq-blue)";

  const move = (id: string, dir: -1 | 1) => {
    if (!onJobsChange) return;
    const i = jobs.findIndex((j) => j.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= jobs.length) return;
    const next = [...jobs];
    const tmp = next[i];
    if (tmp && next[j]) {
      next[i] = next[j];
      next[j] = tmp;
    }
    onJobsChange(next);
  };

  const remove = (id: string) => {
    onJobsChange?.(jobs.filter((j) => j.id !== id));
  };

  return (
    <div
      className={cn("ui-atq", className)}
      style={{ ["--ui-atq-c" as string]: markColor }}
      onMouseEnter={isOpen ? () => setHolding(true) : undefined}
      onMouseLeave={isOpen ? () => setHolding(false) : undefined}
      onFocusCapture={isOpen ? () => setHolding(true) : undefined}
      onBlurCapture={isOpen ? () => setHolding(false) : undefined}
    >
      <style href="ui-atq" precedence="default">{ATQ_CSS}</style>
      <div className="ui-atq__head">
        <span className="ui-atq__mark" aria-hidden="true">
          {markCells(agent.id ?? agent.name).map((on, i) => (
            <span key={i} className={cn("ui-atq__mc", on && "ui-atq__mc--on")} />
          ))}
        </span>
        <span className="ui-atq__name">{agent.name}</span>
        <button type="button" className="ui-atq__tog" onClick={() => setOpen(!isOpen)} aria-expanded={isOpen}>
          {isOpen ? text.stack : text.showAll}
        </button>
      </div>
      {!isOpen && front ? (
        <div className="ui-atq__front">
          <span className="ui-atq__ring" aria-hidden="true">
            <svg viewBox="0 0 40 40">
              <circle className="ui-atq__ringtrack" cx="20" cy="20" r={R} />
              {p < 1 ? (
                <circle
                  className="ui-atq__ringfill"
                  cx="20"
                  cy="20"
                  r={R}
                  strokeDasharray={CIRC}
                  strokeDashoffset={CIRC * (1 - p)}
                />
              ) : null}
            </svg>
            {p >= 1 ? <span className="ui-atq__ringcheck">✓</span> : null}
          </span>
          <div className="ui-atq__fbody">
            <span className="ui-atq__ftitle">{front.title}</span>
            {front.text ? <span className="ui-atq__ftext">{front.text}</span> : null}
            <div className="ui-atq__ffoot">
              {front.eta !== undefined ? (
                <span className="ui-atq__foot-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <circle cx="12" cy="13" r="8" />
                    <path d="M12 9v4l2.5 2.5" />
                  </svg>
                  {text.time(front.eta * 1000)}
                </span>
              ) : null}
              {front.tools !== undefined ? (
                <span className="ui-atq__foot-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M14.7 6.3a4 4 0 0 0-5.3 5.3L4 17v3h3l5.4-5.4a4 4 0 0 0 5.3-5.3l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6z" />
                  </svg>
                  {front.tools}
                </span>
              ) : null}
              <span className="ui-atq__clock">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="13" r="8" />
                  <path d="M12 9v4l2.5 2.5" />
                </svg>
                {text.time(elapsed * 1000)}
              </span>
            </div>
          </div>
        </div>
      ) : null}
      {isOpen ? (
        <div className="ui-atq__list" role="list" aria-label={text.queue}>
          {jobs.map((j, i) => (
            <div key={j.id} className="ui-atq__row" role="listitem">
              <span className="ui-atq__ridx">{i + 1}</span>
              {j.icon ? (
                <span className="ui-atq__ricon" aria-hidden="true">{j.icon}</span>
              ) : null}
              <span className="ui-atq__rbody">
                <span className="ui-atq__rtitle">{j.title}</span>
                {j.text ? <span className="ui-atq__rtext">{j.text}</span> : null}
                <span className="ui-atq__rmeta">
                  {j.eta !== undefined ? <span>{text.time(j.eta * 1000)}</span> : null}
                  {j.tools !== undefined ? <span>{text.tools(j.tools)}</span> : null}
                </span>
              </span>
              <span className="ui-atq__ract">
                {onJobsChange ? (
                  <>
                    <button
                      type="button"
                      className="ui-atq__rbtn"
                      aria-label={text.moveUp(j.title)}
                      disabled={i === 0}
                      onClick={() => move(j.id, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="ui-atq__rbtn"
                      aria-label={text.remove(j.title)}
                      onClick={() => remove(j.id)}
                    >
                      ✕
                    </button>
                  </>
                ) : null}
              </span>
            </div>
          ))}
        </div>
      ) : null}
      <div className="ui-atq__foot">
        <span className="ui-atq__done">
          <span key={done}>{text.doneToday(done)}</span>
        </span>
        {held ? <span className="ui-atq__hold">{text.paused}</span> : null}
      </div>
    </div>
  );
}
