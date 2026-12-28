"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type LaneAgent = { id: string; name: string; model?: string; avatar?: ReactNode };

export type LaneTask = {
  id: string;
  agentId: string;
  title: string;
  status: "done" | "running" | "waiting" | "failed";
  start: number;
  end?: number;
  handoffTo?: string;
  ask?: string;
  summary?: string;
  tools?: string[];
};

export interface AgentLanesProps {
  agents: LaneAgent[];
  tasks: LaneTask[];
  span?: number;
  now?: number;
  onApprove?: (task: LaneTask) => void;
  onReject?: (task: LaneTask) => void;
  onOpen?: (task: LaneTask) => void;
  labels?: Partial<AgentLanesLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type AgentLanesLabels = {
  title: string;
  you: string;
  approve: string;
  reject: string;
  status: Record<LaneTask["status"], string>;
  now: string;
  tools: (names: string) => string;
  handsOff: (name: string) => string;
  asks: (question: string) => string;
};

const LABELS: AgentLanesLabels = {
  title: "Agent lanes",
  you: "you",
  approve: "Approve",
  reject: "Reject",
  status: { done: "Done", running: "Running", waiting: "Waiting", failed: "Failed" },
  now: "now",
  tools: (names) => `Tools: ${names}`,
  handsOff: (name) => `Hands off to ${name}`,
  asks: (question) => `Asks: ${question}`,
};

function clock(t: number) {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function useLanesNow(now: number | undefined) {
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    if (now !== undefined) return;
    const id = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [now]);
  return now ?? tick;
}

function ticksFor(span: number, now: number) {
  const mins = [1, 2, 5, 10, 15, 30, 60];
  const step = (mins.find((m) => span / (m * 60_000) <= 6) ?? 60) * 60_000;
  const out: number[] = [];
  const start = now - span;
  for (let t = Math.ceil(start / step) * step; t <= now; t += step) out.push(t);
  return out;
}

const ALN_CSS = `
.ui-aln, .ui-aln * { box-sizing: border-box; }
:where(.ui-aln :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-aln {
  --ui-aln-surface: var(--jk-surface, #ffffff);
  --ui-aln-soft: var(--jk-fill, #f4f4f5);
  --ui-aln-border: var(--jk-line-strong, #e4e4e7);
  --ui-aln-ink: var(--jk-ink, #18181b);
  --ui-aln-muted: var(--jk-sub, #71717a);
  --ui-aln-focus: var(--jk-focus, #2563eb);
  --ui-aln-blue: var(--jk-blue, #2563eb);
  --ui-aln-green: var(--jk-green-text, #15803d);
  --ui-aln-amber: var(--jk-warm-text, #b45309);
  --ui-aln-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-aln {
  --ui-aln-surface: var(--jk-surface, #18181b);
  --ui-aln-soft: var(--jk-fill, #27272a);
  --ui-aln-border: var(--jk-line-strong, #3f3f46);
  --ui-aln-ink: var(--jk-ink, #fafafa);
  --ui-aln-muted: var(--jk-sub, #a1a1aa);
  --ui-aln-focus: var(--jk-focus, #60a5fa);
  --ui-aln-blue: var(--jk-blue, #60a5fa);
  --ui-aln-green: var(--jk-green-text, #4ade80);
  --ui-aln-amber: var(--jk-warm-text, #fbbf24);
  --ui-aln-red: var(--jk-red-text, #f87171);
}
.ui-aln {
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: var(--ui-aln-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-aln { width: 100%; }
.ui-aln__bar { display: flex; align-items: baseline; gap: 8px; }
.ui-aln__title { font-size: 14px; font-weight: 650; }
.ui-aln__clock { font-size: 11.5px; color: var(--ui-aln-muted); font-variant-numeric: tabular-nums; }
.ui-aln__axis {
  display: grid;
  grid-template-columns: 170px minmax(0, 1fr);
  gap: 12px;
}
.ui-aln__ticks { position: relative; height: 14px; container-type: inline-size; }
@container (max-width: 240px) { .ui-aln__tick:nth-last-child(even) { display: none; } }
.ui-aln__tick {
  position: absolute;
  top: 0;
  font-size: 10px;
  color: var(--ui-aln-muted);
  transform: translateX(-50%);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.ui-aln__lane {
  display: grid;
  grid-template-columns: 170px minmax(0, 1fr);
  gap: 12px;
  align-items: stretch;
}
.ui-aln__id {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  min-width: 0;
}
.ui-aln__av {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-aln-soft);
  border: 1px solid var(--ui-aln-border);
  overflow: hidden;
  flex: none;
  font-size: 10.5px;
  font-weight: 650;
  color: var(--ui-aln-muted);
}
.ui-aln__who { min-width: 0; display: flex; flex-direction: column; }
.ui-aln__name { font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-aln__model { font-size: 10.5px; color: var(--ui-aln-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-aln__tag {
  margin-left: auto;
  flex: none;
  font-size: 9.5px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-aln-border);
  color: var(--ui-aln-muted);
  white-space: nowrap;
}
.ui-aln__tag--you { color: var(--ui-aln-amber); border-color: color-mix(in srgb, var(--ui-aln-amber) 45%, var(--ui-aln-border)); }
.ui-aln__track {
  position: relative;
  border: 1px solid var(--ui-aln-border);
  border-radius: var(--jk-radius, 10px);
  background: var(--ui-aln-surface);
  min-height: 44px;
  overflow: visible;
}
.ui-aln__grid { position: absolute; inset: 0; pointer-events: none; }
.ui-aln__gridline { position: absolute; top: 0; bottom: 0; width: 1px; background: color-mix(in srgb, var(--ui-aln-ink) 6%, transparent); }
.ui-aln__nowline { position: absolute; top: -4px; bottom: -4px; width: 0; border-left: 1.5px dashed color-mix(in srgb, var(--ui-aln-ink) 35%, transparent); pointer-events: none; z-index: 1; }
.ui-aln__block {
  position: absolute;
  top: 5px;
  bottom: 5px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 8px;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-aln-border);
  font-size: 11.5px;
  overflow: hidden;
  white-space: nowrap;
  cursor: default;
  min-width: 0;
}
.ui-aln__block--done { background: color-mix(in srgb, var(--ui-aln-muted) 9%, var(--ui-aln-surface)); color: var(--ui-aln-muted); border-color: color-mix(in srgb, var(--ui-aln-muted) 30%, var(--ui-aln-border)); }
.ui-aln__block--running { background: color-mix(in srgb, var(--ui-aln-blue) 10%, var(--ui-aln-surface)); border-color: color-mix(in srgb, var(--ui-aln-blue) 45%, var(--ui-aln-border)); }
.ui-aln__block--waiting { background: color-mix(in srgb, var(--ui-aln-amber) 11%, var(--ui-aln-surface)); border-color: color-mix(in srgb, var(--ui-aln-amber) 50%, var(--ui-aln-border)); }
.ui-aln__block--failed { background: color-mix(in srgb, var(--ui-aln-red) 9%, var(--ui-aln-surface)); border-color: color-mix(in srgb, var(--ui-aln-red) 45%, var(--ui-aln-border)); }
.ui-aln__blocktitle { overflow: hidden; text-overflow: ellipsis; font-weight: 550; }
.ui-aln__pulse { width: 6px; height: 6px; border-radius: 50%; background: var(--ui-aln-blue); flex: none; animation: ui-aln-pulse 1.4s ease-in-out infinite; }
@keyframes ui-aln-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
.ui-aln__handoff { color: var(--ui-aln-muted); flex: none; display: inline-flex; }
.ui-aln__btns { display: inline-flex; gap: 4px; flex: none; }
.ui-aln .ui-aln__btn {
  font: inherit;
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 8px;
  border-radius: var(--jk-radius-pill, 999px);
  cursor: pointer;
  border: 1px solid var(--ui-aln-border);
  background: var(--ui-aln-surface);
  color: var(--ui-aln-ink);
}
.ui-aln .ui-aln__btn--ok { background: var(--ui-aln-green); border-color: var(--ui-aln-green); color: var(--ui-aln-surface); }
.ui-aln .ui-aln__btn--no { color: var(--ui-aln-red); }
.ui-aln .ui-aln__btn:hover { border-color: var(--ui-aln-ink); }
.ui-aln .ui-aln__btn:focus-visible { outline: 2px solid var(--ui-aln-focus); outline-offset: 1px; }
.ui-aln__tip {
  position: absolute;
  bottom: calc(100% + 6px);
  z-index: 5;
  display: none;
  flex-direction: column;
  gap: 4px;
  width: 220px;
  padding: 8px 10px;
  border: 1px solid var(--ui-aln-border);
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-aln-surface);
  box-shadow: 0 4px 14px rgb(0 0 0 / 0.1);
  font-size: 11px;
  color: var(--ui-aln-muted);
  white-space: normal;
}
.ui-aln__block:hover + .ui-aln__tip,
.ui-aln__block:focus-within + .ui-aln__tip { display: flex; }
.ui-aln__tiptitle { font-size: 12px; font-weight: 600; color: var(--ui-aln-ink); }
.ui-aln__tiprow b { color: var(--ui-aln-ink); font-weight: 550; }
@media (prefers-reduced-motion: reduce) {
  .ui-aln__pulse { animation: none; }
}
`;

export function AgentLanes({
  agents,
  tasks,
  span = 20 * 60_000,
  now,
  onApprove,
  onReject,
  onOpen,
  labels,
  className,
}: AgentLanesProps) {
  const text = { ...LABELS, ...labels };
  const t = useLanesNow(now);
  const ticks = ticksFor(span, t);
  const xOf = (time: number) => `${((time - (t - span)) / span) * 100}%`;

  return (
    <section className={cn("ui-aln", className)} aria-label={text.title}>
      <style href="ui-aln" precedence="default">
        {ALN_CSS}
      </style>
      <div className="ui-aln__bar">
        <span className="ui-aln__title">{text.title}</span>
        <span className="ui-aln__clock">{clock(t)}</span>
      </div>
      <div className="ui-aln__axis">
        <span />
        <div className="ui-aln__ticks" aria-hidden>
          {ticks.map((tick) => (
            <span key={tick} className="ui-aln__tick" style={{ left: `min(${xOf(tick)}, calc(100% - 15px))` }}>
              {clock(tick)}
            </span>
          ))}
        </div>
      </div>
      {agents.map((agent) => {
        const lane = tasks.filter((task) => task.agentId === agent.id);
        return (
          <div key={agent.id} className="ui-aln__lane">
            <div className="ui-aln__id">
              <span className="ui-aln__av" aria-hidden>
                {agent.avatar ?? agent.name.slice(0, 2).toUpperCase()}
              </span>
              <span className="ui-aln__who">
                <span className="ui-aln__name">{agent.name}</span>
                {agent.model && <span className="ui-aln__model">{agent.model}</span>}
              </span>
              {lane.some((task) => task.status === "waiting" && task.ask) && (
                <span className="ui-aln__tag ui-aln__tag--you">{text.you}</span>
              )}
            </div>
            <div className="ui-aln__track">
              <span className="ui-aln__grid" aria-hidden>
                {ticks.map((tick) => (
                  <span key={tick} className="ui-aln__gridline" style={{ left: xOf(tick) }} />
                ))}
              </span>
              <span className="ui-aln__nowline" style={{ left: xOf(t) }} aria-hidden />
              {lane.map((task) => {
                const end = Math.min(task.end ?? t, t);
                if (end < t - span || task.start > t) return null;
                const left = Math.max(task.start, t - span);
                const width = ((end - left) / span) * 100;
                const running = task.status === "running";
                const waiting = task.status === "waiting";
                const leftPct = ((left - (t - span)) / span) * 100;
                const actions = (waiting || task.status === "failed") && Boolean(onApprove || onReject);
                return (
                  <Fragment key={task.id}>
                  <span
                    className={cn(
                      "ui-aln__block",
                      `ui-aln__block--${task.status}`,
                      running && "ui-aln__block--live",
                    )}
                    style={{
                      left: leftPct + "%",
                      width: Math.max(width, 0.5) + "%",
                    }}
                    role={onOpen && !actions ? "button" : undefined}
                    tabIndex={onOpen ? 0 : undefined}
                    onClick={onOpen ? () => onOpen(task) : undefined}
                    onKeyDown={
                      onOpen
                        ? (e) => {
                            if (e.target !== e.currentTarget) return;
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onOpen(task);
                            }
                          }
                        : undefined
                    }
                  >
                    {running && <span className="ui-aln__pulse" aria-hidden />}
                    <span className="ui-aln__blocktitle">{task.title}</span>
                    {task.handoffTo && (
                      <span className="ui-aln__handoff" aria-label={text.handsOff(task.handoffTo)}>
                        →
                      </span>
                    )}
                    {actions && (
                      <span className="ui-aln__btns">
                        {onApprove && (
                          <button
                            type="button"
                            className="ui-aln__btn ui-aln__btn--ok"
                            onClick={(e) => {
                              e.stopPropagation();
                              onApprove(task);
                            }}
                          >
                            {text.approve}
                          </button>
                        )}
                        {onReject && (
                          <button
                            type="button"
                            className="ui-aln__btn ui-aln__btn--no"
                            onClick={(e) => {
                              e.stopPropagation();
                              onReject(task);
                            }}
                          >
                            {text.reject}
                          </button>
                        )}
                      </span>
                    )}
                  </span>
                    <span
                      className="ui-aln__tip"
                      role="tooltip"
                      style={leftPct > 50 ? { right: 0 } : { left: leftPct + "%" }}
                    >
                      <span className="ui-aln__tiptitle">{task.title}</span>
                      <span className="ui-aln__tiprow">
                        <b>{text.status[task.status]}</b> · {clock(task.start)}
                        {task.end !== undefined ? `–${clock(task.end)}` : `–${text.now}`}
                      </span>
                      {task.summary && <span>{task.summary}</span>}
                      {task.tools && task.tools.length > 0 && (
                        <span className="ui-aln__tiprow">{text.tools(task.tools.join(", "))}</span>
                      )}
                      {task.handoffTo && (
                        <span className="ui-aln__tiprow">{text.handsOff(task.handoffTo)}</span>
                      )}
                      {task.ask && <span className="ui-aln__tiprow">{text.asks(task.ask)}</span>}
                    </span>
                  </Fragment>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
