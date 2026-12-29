"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type LaneAgent = { id: string; name: string; model?: string; avatar?: ReactNode };

export type LaneTool = string | { name: string; icon: ReactNode };

export type LaneTask = {
  id: string;
  agentId: string;
  title: string;
  status: "done" | "running" | "waiting" | "failed";
  start: number;
  end?: number;
  /** Id or name of the agent that takes over. A line leads to the task it starts next. */
  handoffTo?: string;
  ask?: string;
  summary?: string;
  /** A tool with an icon shows it on the bar. */
  tools?: LaneTool[];
};

export interface ParallelLanesProps {
  agents: LaneAgent[];
  tasks: LaneTask[];
  span?: number;
  now?: number;
  onApprove?: (task: LaneTask) => void;
  onReject?: (task: LaneTask) => void;
  onOpen?: (task: LaneTask) => void;
  /** Replaces the built-in English text. */
  labels?: Partial<ParallelLanesLabels>;
  className?: string;
}

const MINUTE = 60_000;
const minutesText = (minutes: number) => (minutes >= 60 && minutes % 30 === 0 ? `${minutes / 60}h` : `${minutes}m`);

/** Every text the component writes itself. */
export type ParallelLanesLabels = {
  title: string;
  running: (count: number) => string;
  last: (minutes: number) => string;
  ago: (minutes: number) => string;
  now: string;
  idle: string;
  you: string;
  approve: string;
  reject: string;
  status: Record<LaneTask["status"], string>;
  tools: (names: string) => string;
  handsOff: (name: string) => string;
  asks: (question: string) => string;
};

const LABELS: ParallelLanesLabels = {
  title: "Agents",
  running: (count) => `${count} running`,
  last: (minutes) => `Last ${minutesText(minutes)}`,
  ago: (minutes) => `−${minutesText(minutes)}`,
  now: "now",
  idle: "Idle",
  you: "Needs you",
  approve: "Approve",
  reject: "Reject",
  status: { done: "Done", running: "Running", waiting: "Waiting", failed: "Failed" },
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

/** Minutes before now that get a label, newest first. */
function ticksFor(span: number, most: number) {
  const minutes = span / MINUTE;
  const step = [1, 2, 5, 10, 15, 30, 60, 120, 240, 480].find((one) => minutes / one <= most) ?? Math.ceil(minutes / most);
  return Array.from({ length: Math.max(0, Math.ceil(minutes / step) - 1) }, (_, i) => (i + 1) * step);
}

const LANE = 40;
const BAR = 22;
const STEP = BAR + 4;

type Placed = { task: LaneTask; from: number; to: number; row: number };

/** Tasks that overlap in one lane go on rows of their own. */
function placeTasks(tasks: LaneTask[], from: number, now: number) {
  const ends: number[] = [];
  const placed: Placed[] = [];
  for (const task of [...tasks].sort((a, b) => a.start - b.start)) {
    const to = Math.min(task.end ?? now, now);
    if (to < from || task.start > now) continue;
    const free = ends.findIndex((end) => end <= task.start);
    const row = free < 0 ? ends.length : free;
    ends[row] = Math.max(to, task.start + 1);
    placed.push({ task, from: Math.max(task.start, from), to, row });
  }
  return { placed, rows: Math.max(1, ends.length) };
}

const textWidth = (text: string) => [...text].reduce((sum, char) => sum + (char > "\u2e80" ? 13 : 7.4), 0);
const iconsOf = (task: LaneTask) => (task.tools ?? []).filter((tool) => typeof tool !== "string");

const SPARK = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.5 3c.9 5 2.5 6.6 7.5 7.5-5 .9-6.6 2.5-7.5 7.5-.9-5-2.5-6.6-7.5-7.5 5-.9 6.6-2.5 7.5-7.5zM19 16c.4 1.9 1.1 2.6 3 3-1.900.4-2.6 1.1-3 3-.4-1.9-1.1-2.6-3-3 1.9-.4 2.6-1.1 3-3z" /></svg>;

export function ParallelLanes({
  agents,
  tasks,
  span = 30 * MINUTE,
  now,
  onApprove,
  onReject,
  onOpen,
  labels,
  className,
}: ParallelLanesProps) {
  const text = { ...LABELS, ...labels };
  const plot = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const t = useLanesNow(now);
  const from = t - span;

  useLayoutEffect(() => {
    const el = plot.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth || 640);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const pct = (time: number) => ((time - from) / span) * 100;
  const px = (time: number) => (pct(time) / 100) * width;
  const ticks = ticksFor(span, Math.min(7, Math.max(2, Math.floor(width / 76))));
  const running = tasks.filter((task) => task.status === "running" && task.start <= t).length;

  const lanes: { agent: LaneAgent; placed: Placed[]; top: number; height: number }[] = [];
  let bottom = 0;
  for (const agent of agents) {
    const { placed, rows } = placeTasks(tasks.filter((task) => task.agentId === agent.id), from, t);
    const height = LANE + (rows - 1) * STEP;
    lanes.push({ agent, placed, top: bottom, height });
    bottom += height;
  }
  const spots = lanes.flatMap((lane) => lane.placed.map((one) => ({ ...one, y: lane.top + (LANE - BAR) / 2 + one.row * STEP + BAR / 2 })));
  const links = spots.flatMap((source) => {
    const { handoffTo, end } = source.task;
    const heir = agents.find((agent) => agent.id === handoffTo || agent.name === handoffTo);
    if (!heir || end === undefined || end > t) return [];
    const target = spots.filter((one) => one.task.agentId === heir.id && one.task.start >= end).sort((a, b) => a.task.start - b.task.start)[0];
    if (!target) return [];
    const [x1, x2] = [px(source.to), px(target.from)];
    const bend = Math.max(16, (x2 - x1) / 2);
    return [{ id: source.task.id, to: target.task.id, live: target.task.status === "running", d: `M${x1} ${source.y}C${x1 + bend} ${source.y} ${x2 - bend} ${target.y} ${x2} ${target.y}` }];
  });
  const linked = new Set(links.map((link) => link.id));
  const reached = new Set(links.map((link) => link.to));

  /** A bar too short for its words puts them beside it when that side is free. A handoff line already uses the right side. */
  const sideOf = (one: Placed, lane: Placed[], need: number, must: boolean) => {
    if (px(one.to) - px(one.from) >= need) return { fits: true };
    const row = lane.filter((other) => other !== one && other.row === one.row);
    const before = Math.max(0, ...row.filter((other) => other.to <= one.from).map((other) => px(other.to)));
    const after = Math.min(width, ...row.filter((other) => other.from >= one.to).map((other) => px(other.from)));
    if (after - px(one.to) >= need && !linked.has(one.task.id)) return { side: "after", fits: true };
    const fits = px(one.from) - before >= need;
    return { side: must || fits ? "before" : undefined, fits };
  };

  return (
    <section className={cn("ui-aln", className)} aria-label={text.title}>
      <style href="ui-aln" precedence="default">{css}</style>
      <div className="ui-aln__head">
        <span className="ui-aln__spark">{SPARK}</span>
        <span className="ui-aln__title">{text.title}</span>
        <span className="ui-aln__count" data-live={running > 0 || undefined}>{text.running(running)}</span>
        <span className="ui-aln__last">{text.last(Math.round(span / MINUTE))}</span>
      </div>
      <div className="ui-aln__axis" aria-hidden="true">
        {ticks.map((minutes) => (
          <span key={minutes} className="ui-aln__tick" style={{ left: `${pct(t - minutes * MINUTE)}%` }}>{text.ago(minutes)}</span>
        ))}
        <span className="ui-aln__now">{text.now}</span>
      </div>
      <div className="ui-aln__lanes">
        <div className="ui-aln__plot" ref={plot} aria-hidden="true">
          {ticks.map((minutes) => <span key={minutes} className="ui-aln__line" style={{ left: `${pct(t - minutes * MINUTE)}%` }} />)}
          <svg width={width} height={bottom}>
            {links.map((link) => <path key={link.id} className="ui-aln__link" data-live={link.live || undefined} d={link.d} />)}
          </svg>
        </div>
        {lanes.map(({ agent, placed, height }) => {
          const own = tasks.filter((task) => task.agentId === agent.id && task.start <= t);
          const waiting = own.find((task) => task.status === "waiting");
          const state = waiting ? (waiting.ask ? text.you : text.status.waiting) : own.some((task) => task.status === "running") ? null : text.idle;
          return (
            <div key={agent.id} className="ui-aln__lane" style={{ height }}>
              <div className="ui-aln__id">
                <span className="ui-aln__av" aria-hidden="true">{agent.avatar ?? agent.name.slice(0, 2).toUpperCase()}</span>
                <span className="ui-aln__who">
                  <span className="ui-aln__name"><span title={agent.name}>{agent.name}</span>{state ? <span className="ui-aln__tag" data-you={waiting ? "" : undefined}>{state}</span> : null}</span>
                  {agent.model ? <span className="ui-aln__model">{agent.model}</span> : null}
                </span>
              </div>
              <div className="ui-aln__track">
                {placed.map((one) => {
                  const { task } = one;
                  const icons = iconsOf(task);
                  const actions = (task.status === "waiting" || task.status === "failed") && Boolean(onApprove || onReject);
                  const loose = task.handoffTo && !linked.has(task.id);
                  const buttons = actions ? (onApprove ? textWidth(text.approve) + 24 : 0) + (onReject ? textWidth(text.reject) + 24 : 0) : 0;
                  const { side, fits } = sideOf(one, placed, 24 + icons.length * 21 + textWidth(task.title) + buttons + (loose ? 16 : 0) + (reached.has(task.id) ? 14 : 0), actions);
                  const left = pct(one.from);
                  return (
                    <div key={task.id} className="ui-aln__spot" style={{ top: (LANE - BAR) / 2 + one.row * STEP }}>
                      <div
                        className="ui-aln__block"
                        data-status={task.status}
                        data-cut={task.start < from || undefined}
                        data-side={side}
                        data-reached={reached.has(task.id) || undefined}
                        style={{ left: `${left}%`, width: `${Math.max(pct(one.to) - left, 0.5)}%` }}
                        role={onOpen && !actions ? "button" : undefined}
                        tabIndex={onOpen ? 0 : undefined}
                        onClick={onOpen ? () => onOpen(task) : undefined}
                        onKeyDown={
                          onOpen
                            ? (e) => {
                                if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
                                e.preventDefault();
                                onOpen(task);
                              }
                            : undefined
                        }
                      >
                        <span className="ui-aln__fill" aria-hidden="true" />
                        <span className="ui-aln__body">
                          {(fits ? icons : []).map((tool) => <span key={tool.name} className="ui-aln__tool" title={tool.name}>{tool.icon}</span>)}
                          <span className="ui-aln__blocktitle">{task.title}</span>
                          {loose && fits ? <span aria-label={text.handsOff(task.handoffTo!)} role="img">→</span> : null}
                          {actions && onApprove ? <button type="button" className="ui-aln__btn ui-aln__btn--ok" onClick={(e) => { e.stopPropagation(); onApprove(task); }}>{text.approve}</button> : null}
                          {actions && onReject ? <button type="button" className="ui-aln__btn" onClick={(e) => { e.stopPropagation(); onReject(task); }}>{text.reject}</button> : null}
                        </span>
                      </div>
                      <div className="ui-aln__tip" role="tooltip" style={left > 50 ? { right: 0 } : { left: `${left}%` }}>
                        <span className="ui-aln__tiptitle">{task.title}</span>
                        <span><b>{text.status[task.status]}</b> · {clock(task.start)}–{task.end !== undefined ? clock(task.end) : text.now}</span>
                        {task.summary ? <span>{task.summary}</span> : null}
                        {task.tools?.length ? <span>{text.tools(task.tools.map((tool) => (typeof tool === "string" ? tool : tool.name)).join(", "))}</span> : null}
                        {task.handoffTo ? <span>{text.handsOff(agents.find((other) => other.id === task.handoffTo)?.name ?? task.handoffTo)}</span> : null}
                        {task.ask ? <span>{text.asks(task.ask)}</span> : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const css = `
.ui-aln {
  --ui-aln-surface: var(--jk-surface, #fff);
  --ui-aln-border: var(--jk-line, #ececee);
  --ui-aln-ink: var(--jk-ink, #18181b);
  --ui-aln-muted: var(--jk-sub, #74747c);
  --ui-aln-blue: var(--jk-blue, #0b6fd6);
  --ui-aln-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-aln-green: var(--jk-green-text, #15803d);
  --ui-aln-amber: var(--jk-warm-text, #b45309);
  --ui-aln-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-aln-red: var(--jk-red-text, #dc2626);
  --ui-aln-on-tone: #fff;
  --ui-aln-label: 158px;
  container-type: inline-size; width: 100%; max-width: 760px; padding-bottom: 10px; border: 1px solid var(--ui-aln-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-aln-surface);
  color: var(--ui-aln-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: var(--jk-text-small, 12.5px); line-height: 17px;
  --ui-aln-primary: var(--jk-primary, #18181b);
  --ui-aln-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-aln {
  --ui-aln-surface: var(--jk-surface, #1b1b1e);
  --ui-aln-border: var(--jk-line, #323236);
  --ui-aln-ink: var(--jk-ink, #fafafa);
  --ui-aln-muted: var(--jk-sub, #a1a1aa);
  --ui-aln-blue: var(--jk-blue, #60a5fa);
  --ui-aln-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-aln-green: var(--jk-green-text, #4ade80);
  --ui-aln-amber: var(--jk-warm-text, #fbbf24);
  --ui-aln-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-aln-red: var(--jk-red-text, #f87171);
  --ui-aln-on-tone: #18181b;
  --ui-aln-primary: var(--jk-primary, #fafafa);
  --ui-aln-on-primary: var(--jk-on-primary, #18181b);
}
.ui-aln *, .ui-aln *::before, .ui-aln *::after { box-sizing: border-box; }
.ui-aln__head { display: flex; align-items: center; gap: 8px; padding: 7px 12px; border-bottom: 1px solid var(--ui-aln-border); }
.ui-aln__spark { flex: none; display: grid; width: 14px; height: 14px; color: var(--ui-aln-blue); }
.ui-aln__title { overflow: hidden; font-size: var(--jk-text-ui, 13.5px); font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
.ui-aln__count { flex: none; display: inline-flex; align-items: center; gap: 6px; margin-left: 2px; color: var(--ui-aln-muted); font-variant-numeric: tabular-nums; }
.ui-aln__count::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: color-mix(in srgb, var(--ui-aln-muted) 50%, transparent); }
.ui-aln__count[data-live]::before { background: var(--ui-aln-blue); animation: ui-aln-pulse 1.4s ease-in-out infinite; }
.ui-aln__last { flex: none; margin-left: auto; padding: 1px 8px; border-radius: var(--jk-radius-xs, 6px); background: color-mix(in srgb, var(--ui-aln-ink) 6%, transparent); color: color-mix(in srgb, var(--ui-aln-ink) 72%, var(--ui-aln-surface)); }
.ui-aln__axis { position: relative; height: 24px; margin: 0 12px 0 calc(12px + var(--ui-aln-label)); }
.ui-aln__tick { position: absolute; top: 4px; color: var(--ui-aln-muted); font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; white-space: nowrap; transform: translateX(-50%); }
.ui-aln__now { position: absolute; top: 4px; right: 0; padding: 0 6px; border-radius: var(--jk-radius-xs, 5px); background: var(--ui-aln-blue-tint); color: var(--ui-aln-blue); font-size: var(--jk-text-caption, 11px); }
.ui-aln__lanes { position: relative; margin: 0 12px; }
.ui-aln__plot { position: absolute; inset: 0 0 0 var(--ui-aln-label); pointer-events: none; }
.ui-aln__plot svg { position: absolute; z-index: 2; inset: 0; overflow: visible; }
.ui-aln__line { position: absolute; top: 0; bottom: 0; border-left: 1px dashed var(--ui-aln-border); }
.ui-aln__link { fill: none; stroke: color-mix(in srgb, var(--ui-aln-muted) 65%, transparent); stroke-width: 1.4; stroke-dasharray: 3.5 3.5; stroke-linecap: round; animation: ui-aln-fade 500ms ease-out backwards; }
.ui-aln__link[data-live] { stroke: color-mix(in srgb, var(--ui-aln-blue) 70%, transparent); animation: ui-aln-fade 500ms ease-out backwards, ui-aln-dash 700ms linear infinite; }
.ui-aln__lane { display: flex; }
.ui-aln__id { flex: none; display: flex; align-items: center; gap: 10px; width: var(--ui-aln-label); height: 40px; min-width: 0; padding-right: 12px; }
.ui-aln__av { flex: none; display: grid; place-items: center; width: 26px; height: 26px; overflow: hidden; border: 1px solid var(--ui-aln-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-aln-surface); color: var(--ui-aln-muted); font-size: var(--jk-text-caption, 11px); font-weight: 550; box-shadow: 0 1px 2px color-mix(in srgb, var(--ui-aln-ink) 5%, transparent); }
.ui-aln__av svg { width: 15px; height: 15px; }
.ui-aln__who { flex: 1; min-width: 0; }
.ui-aln__name { display: flex; align-items: center; gap: 7px; font-weight: 500; }
.ui-aln__name > span:first-child, .ui-aln__model { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-aln__model { display: block; color: var(--ui-aln-muted); font-size: var(--jk-text-caption, 11px); }
.ui-aln__tag { flex: none; padding: 0 5px; border-radius: var(--jk-radius-xs, 5px); background: color-mix(in srgb, var(--ui-aln-ink) 6%, transparent); color: var(--ui-aln-muted); font-size: var(--jk-text-caption, 11px); font-weight: 400; animation: ui-aln-fade 300ms ease-out backwards; }
.ui-aln__tag[data-you] { background: var(--ui-aln-amber-tint); color: var(--ui-aln-amber); }
.ui-aln__track { position: relative; flex: 1; min-width: 0; border-bottom: 1px solid var(--ui-aln-border); }
.ui-aln__spot { position: absolute; right: 0; left: 0; height: 22px; pointer-events: none; }
.ui-aln__block { --tone: var(--ui-aln-muted); position: absolute; top: 0; height: 100%; min-width: 4px; border-radius: var(--jk-radius-s, 8px); outline: none; color: color-mix(in srgb, var(--ui-aln-ink) 66%, var(--ui-aln-surface)); pointer-events: auto; transition: color 400ms; }
.ui-aln__block[role="button"] { cursor: pointer; }
.ui-aln__block[data-status="running"] { --tone: var(--ui-aln-blue); color: var(--ui-aln-blue); }
.ui-aln__block[data-status="waiting"] { --tone: var(--ui-aln-amber); color: var(--ui-aln-amber); }
.ui-aln__block[data-status="failed"] { --tone: var(--ui-aln-red); color: var(--ui-aln-red); }
.ui-aln__block:focus-visible { outline: 2px solid var(--ui-aln-blue); outline-offset: 1px; }
.ui-aln__fill { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; background: color-mix(in srgb, var(--tone) 11%, var(--ui-aln-surface)); transition: background 400ms; }
.ui-aln__block:hover .ui-aln__fill { background: color-mix(in srgb, var(--tone) 17%, var(--ui-aln-surface)); }
[data-cut] > .ui-aln__fill, [data-cut] > .ui-aln__body { -webkit-mask-image: linear-gradient(90deg, transparent, var(--ui-aln-ink) 56px); mask-image: linear-gradient(90deg, transparent, var(--ui-aln-ink) 56px); }
[data-status="running"] > .ui-aln__fill { box-shadow: inset -2.5px 0 0 -0.5px color-mix(in srgb, var(--tone) 62%, transparent); }
[data-status="running"] > .ui-aln__fill::after { content: ""; position: absolute; top: 0; bottom: 0; left: -160px; width: 160px; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--tone) 20%, transparent) 82%, transparent); animation: ui-aln-flow 2.6s linear infinite; }
[data-status="waiting"] > .ui-aln__fill { animation: ui-aln-breathe 2s ease-in-out infinite; }
.ui-aln__body { position: absolute; inset: 0; display: flex; align-items: center; gap: 6px; padding: 0 9px; overflow: hidden; white-space: nowrap; }
[data-side] > .ui-aln__body { overflow: visible; -webkit-mask-image: none; mask-image: none; }
[data-side="after"] > .ui-aln__body { right: auto; left: 100%; padding: 0 0 0 7px; }
[data-side="before"] > .ui-aln__body { right: 100%; left: auto; padding: 0 7px 0 0; }
[data-side="before"][data-reached] > .ui-aln__body { padding-right: 21px; }
.ui-aln__tool { flex: none; display: grid; place-items: center; width: 13px; height: 13px; }
.ui-aln__tool svg { width: 100%; height: 100%; }
.ui-aln__blocktitle { overflow: hidden; font-weight: 500; text-overflow: ellipsis; }
/* Buttons repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-aln .ui-aln__btn { flex: none; margin: 0; min-height: 28px; padding: 0 10px; border: 1px solid var(--ui-aln-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-aln-surface); color: var(--ui-aln-ink); font: inherit; font-size: var(--jk-text-caption, 11px); cursor: pointer; }
.ui-aln .ui-aln__btn--ok { border-color: var(--ui-aln-primary); background: var(--ui-aln-primary); color: var(--ui-aln-on-primary); }
.ui-aln .ui-aln__btn:hover { filter: brightness(0.94); }
.ui-aln .ui-aln__btn:focus-visible { outline: 2px solid var(--ui-aln-blue); outline-offset: 1px; }
.ui-aln__tip { position: absolute; z-index: 5; bottom: calc(100% + 6px); display: none; gap: 3px; width: max-content; max-width: 240px; padding: 9px 11px; border: 1px solid var(--ui-aln-border); border-radius: var(--jk-radius-s, 9px); background: var(--ui-aln-surface); box-shadow: 0 6px 20px color-mix(in srgb, var(--ui-aln-ink) 14%, transparent); color: var(--ui-aln-muted); font-size: var(--jk-text-caption, 11px); line-height: 17px; }
.ui-aln__block:hover + .ui-aln__tip, .ui-aln__block:focus-visible + .ui-aln__tip { display: grid; }
.ui-aln__tiptitle, .ui-aln__tip b { color: var(--ui-aln-ink); font-weight: 550; }
@container (max-width: 560px) {
  .ui-aln__axis, .ui-aln__lanes { --ui-aln-label: 118px; }
  .ui-aln__id { gap: 7px; padding-right: 6px; }
  .ui-aln__av { width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 7px); }
  .ui-aln__av svg { width: 14px; height: 14px; }
  .ui-aln__who { display: grid; }
  .ui-aln__name { flex-wrap: wrap; gap: 0 5px; }
  .ui-aln__name:has(.ui-aln__tag) + .ui-aln__model { display: none; }
}
@keyframes ui-aln-flow { to { left: 100%; } }
@keyframes ui-aln-dash { to { stroke-dashoffset: -7; } }
@keyframes ui-aln-fade { from { opacity: 0; } }
@keyframes ui-aln-pulse { 50% { opacity: 0.3; } }
@keyframes ui-aln-breathe { 50% { background: color-mix(in srgb, var(--tone) 20%, var(--ui-aln-surface)); } }
@media (prefers-reduced-motion: reduce) {
  .ui-aln *, .ui-aln *::before, .ui-aln *::after { animation: none !important; transition: none !important; }
}
`;
