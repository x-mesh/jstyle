"use client";

import { useMemo, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type RoadmapHealth =
  | "on-track"
  | "at-risk"
  | "off-track"
  | "waiting"
  | "done";

export type RoadmapAgent = {
  id: string;
  name: string;
  color?: string;
};

export type RoadmapMilestone = {
  id: string;
  name: string;
  at: string;
};

export type RoadmapLane = {
  id: string;
  name: string;
  agent: RoadmapAgent;
  /** YYYY-MM-DD. */
  start: string;
  /** YYYY-MM-DD, when it should land. */
  target: string;
  /** How much is done, 0 to 1. */
  progress: number;
  /** YYYY-MM-DD; later than target draws the pink dashed tail. */
  projected?: string;
  progressLabel?: string;
  /** Amount done at the end of each week since start. */
  history?: number[];
  health?: RoadmapHealth;
  status?: string;
  working?: boolean;
  /** Shown next to the button when this lane needs the person. */
  needs?: string;
  /** Lane ids this one waits on. */
  after?: string | string[];
  milestones?: RoadmapMilestone[];
  icon?: ReactNode;
};

export interface ScheduleMapProps {
  /** On the tray, with a summary of late or needed lanes. */
  title?: string;
  lanes: RoadmapLane[];
  /** First and last day shown; a week around all lanes when left out. */
  from?: string;
  to?: string;
  /** Where the blue line is; the real today when left out. */
  today?: string;
  /** Faint dashed line every this many days in a day view. */
  grid?: number;
  onAction?: (lane: RoadmapLane) => void;
  /** A click on a lane; it also opens the lane's card. */
  onOpen?: (lane: RoadmapLane) => void;
  labels?: Partial<ScheduleMapLabels>;
  className?: string;
}

const DAY = 86_400_000;

function dateMs(v: string): number {
  return new Date(`${v}T00:00:00`).getTime();
}

function fmtDay(ms: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(new Date(ms));
}

function healthOf(lane: RoadmapLane, todayMs: number): RoadmapHealth {
  if (lane.health !== undefined) return lane.health;
  if (lane.progress >= 1) return "done";
  if (lane.needs !== undefined) return "waiting";
  if (lane.projected !== undefined && dateMs(lane.projected) > dateMs(lane.target))
    return "at-risk";
  if (dateMs(lane.target) < todayMs) return "off-track";
  return "on-track";
}

/** Every text the component writes itself. */
export type ScheduleMapLabels = {
  summary: (lanes: number, late: number, needs: number) => string;
  health: Record<RoadmapHealth, string>;
  healthTitle: string;
  progress: string;
  milestones: string;
  needs: string;
  after: string;
  act: string;
  today: string;
  day: (ms: number) => string;
  month: (ms: number) => string;
};

const LABELS: ScheduleMapLabels = {
  summary: (lanes, late, needs) =>
    [`${lanes} ${lanes === 1 ? "lane" : "lanes"}`, late > 0 && `${late} late`, needs > 0 && `${needs} need you`].filter(Boolean).join(" · "),
  health: { "on-track": "On track", "at-risk": "At risk", "off-track": "Off track", waiting: "Waiting", done: "Done" },
  healthTitle: "Health",
  progress: "Progress",
  milestones: "Milestones",
  needs: "Needs you",
  after: "Waits for",
  act: "Act",
  today: "Today",
  day: fmtDay,
  month: (ms) => new Intl.DateTimeFormat(undefined, { month: "short" }).format(new Date(ms)),
};

const ARM_CSS = `
.ui-arm, .ui-arm * { box-sizing: border-box; }
:where(.ui-arm :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-arm {
  width: 100%;
  --ui-arm-surface: var(--jk-surface, #ffffff);
  --ui-arm-border: var(--jk-line-strong, #e4e4e7);
  --ui-arm-ink: var(--jk-ink, #18181b);
  --ui-arm-muted: var(--jk-sub, #71717a);
  --ui-arm-focus: var(--jk-focus, #2563eb);
  --ui-arm-blue: var(--jk-blue, #2563eb);
  --ui-arm-green: var(--jk-green-text, #15803d);
  --ui-arm-amber: var(--jk-warm-text, #b45309);
  --ui-arm-red: var(--jk-red-text, #c81e1e);
  --ui-arm-primary: var(--jk-primary, #18181b);
  --ui-arm-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-arm {
  --ui-arm-surface: var(--jk-surface, #18181b);
  --ui-arm-border: var(--jk-line-strong, #3f3f46);
  --ui-arm-ink: var(--jk-ink, #fafafa);
  --ui-arm-muted: var(--jk-sub, #a1a1aa);
  --ui-arm-focus: var(--jk-focus, #60a5fa);
  --ui-arm-blue: var(--jk-blue, #60a5fa);
  --ui-arm-green: var(--jk-green-text, #4ade80);
  --ui-arm-amber: var(--jk-warm-text, #fbbf24);
  --ui-arm-red: var(--jk-red-text, #f87171);
  --ui-arm-primary: var(--jk-primary, #fafafa);
  --ui-arm-on-primary: var(--jk-on-primary, #18181b);
}
.ui-arm {
  width: 100%;
  --ui-arm-names: clamp(108px, 30%, 168px);
  border: 1px solid var(--ui-arm-border);
  border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-arm-surface);
  color: var(--ui-arm-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  overflow: hidden;
}
.ui-arm__tray {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-arm-border);
}
.ui-arm__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-arm__summary { font-size: var(--jk-text-caption, 11px); color: var(--ui-arm-muted); }
.ui-arm__months {
  position: relative;
  height: 22px;
  border-bottom: 1px solid var(--ui-arm-border);
  margin-left: var(--ui-arm-names);
}
.ui-arm__month {
  position: absolute;
  top: 4px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-arm-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  white-space: nowrap;
}
.ui-arm .ui-arm__row {
  position: relative;
  display: flex;
  align-items: stretch;
  width: 100%;
  min-height: 36px;
  border: 0;
  border-bottom: 1px solid var(--ui-arm-border);
  padding: 0 0;
  background: none;
  color: inherit;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}
.ui-arm .ui-arm__row:hover { background: color-mix(in srgb, var(--ui-arm-border) 22%, transparent); }
.ui-arm .ui-arm__row:focus-visible { outline: 2px solid var(--ui-arm-focus); outline-offset: -2px; }
.ui-arm__lane:last-child > :last-child { border-bottom: 0; }
.ui-arm__name {
  flex: none;
  width: var(--ui-arm-names);
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-right: 1px solid var(--ui-arm-border);
}
.ui-arm__pixel { flex: none; display: grid; grid-template: repeat(3, 4px) / repeat(3, 4px); gap: 1px; }
.ui-arm__cell { border-radius: 1px; }
.ui-arm__lname {
  min-width: 0;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 550;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.ui-arm__track { position: relative; flex: 1; }
.ui-arm__gridline {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 0;
  border-left: 1px dashed var(--ui-arm-border);
}
.ui-arm__today {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 0;
  border-left: 1.5px solid var(--ui-arm-blue);
}
.ui-arm__bar {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  height: 14px;
  border-radius: var(--jk-radius-xs, 6px);
  background: color-mix(in srgb, var(--ui-arm-border) 60%, transparent);
  overflow: hidden;
}
.ui-arm__fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-arm-blue);
  transition: width 300ms ease;
}
.ui-arm__tail {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  height: 0;
  border-top: 2px dashed var(--ui-arm-red);
}
.ui-arm__dep {
  position: absolute;
  top: calc(50% + 12px);
  border-top: 1.5px dotted var(--ui-arm-muted);
}
.ui-arm__dep--clash { border-top-color: var(--ui-arm-red); }
.ui-arm__ms-dot {
  position: absolute;
  top: 50%;
  width: 8px;
  height: 8px;
  transform: translate(-50%, -50%) rotate(45deg);
  border: 1.5px solid var(--ui-arm-ink);
  background: var(--ui-arm-surface);
}
.ui-arm__pulse {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 6px;
  height: 6px;
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-arm-surface);
  box-shadow: 0 0 0 1.5px var(--ui-arm-blue);
  animation: ui-arm-pulse 1.4s ease-in-out infinite;
}
@keyframes ui-arm-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
.ui-arm__card {
  border-bottom: 1px solid var(--ui-arm-border);
  padding: 7px 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  background: color-mix(in srgb, var(--ui-arm-border) 22%, transparent);
}
.ui-arm__cardcol { display: flex; flex-direction: column; gap: 4px; max-width: 260px; }
.ui-arm__cardlabel {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-arm-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.ui-arm__cardtext { font-size: var(--jk-text-caption, 11px); }
.ui-arm__badge {
  align-self: flex-start;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  border-radius: var(--jk-radius-pill, 999px);
  padding: 2px 7px;
  color: var(--ui-arm-tone);
  background: color-mix(in srgb, var(--ui-arm-tone) 13%, transparent);
}
.ui-arm__badge--on-track { --ui-arm-tone: var(--ui-arm-green); }
.ui-arm__badge--at-risk { --ui-arm-tone: var(--ui-arm-amber); }
.ui-arm__badge--off-track { --ui-arm-tone: var(--ui-arm-red); }
.ui-arm__badge--waiting { --ui-arm-tone: var(--ui-arm-blue); }
.ui-arm__badge--done { --ui-arm-tone: var(--ui-arm-muted); }
.ui-arm__spark { display: block; }
.ui-arm__ms { list-style: none; margin: 0; padding: 0 0; display: flex; flex-direction: column; gap: 3px; }
.ui-arm__msitem { font-size: var(--jk-text-caption, 11px); display: flex; gap: 5px; }
.ui-arm__msat { color: var(--ui-arm-muted); font-variant-numeric: tabular-nums; }
.ui-arm .ui-arm__act {
  align-self: flex-start;
  border: 1px solid var(--ui-arm-primary);
  background: none;
  border-radius: var(--jk-radius-xs, 6px);
  min-height: 24px; padding: 0 8px;
  font-family: inherit;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  cursor: pointer;
  color: inherit;
}
.ui-arm .ui-arm__act:focus-visible { outline: 2px solid var(--ui-arm-focus); outline-offset: 2px; }
.ui-arm .ui-arm__act:hover { background: color-mix(in srgb, var(--ui-arm-primary) 8%, transparent); }
@media (prefers-reduced-motion: reduce) {
  .ui-arm__fill { transition: none; }
  .ui-arm__pulse { animation: none; }
}
`;

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function AgentMark({ agent }: { agent: RoadmapAgent }) {
  const h = hashId(agent.id);
  const color = agent.color ?? "var(--ui-arm-blue)";
  return (
    <span className="ui-arm__pixel" title={agent.name}>
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className="ui-arm__cell"
          style={{ background: i === 4 || ((h >> i) & 1) === 1 ? color : "transparent" }}
        />
      ))}
    </span>
  );
}

export function ScheduleMap({
  title = "Roadmap",
  lanes,
  from,
  to,
  today,
  grid,
  onAction,
  onOpen,
  labels,
  className,
}: ScheduleMapProps) {
  const todayMs = useMemo(() => {
    if (today !== undefined) return dateMs(today);
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, [today]);

  const bounds = useMemo(() => {
    const starts = lanes.map((l) => dateMs(l.start));
    const ends = lanes.map((l) =>
      Math.max(dateMs(l.target), l.projected !== undefined ? dateMs(l.projected) : 0),
    );
    const lo = Math.min(...starts, todayMs) - 7 * DAY;
    const hi = Math.max(...ends, todayMs) + 7 * DAY;
    return {
      lo: from !== undefined ? dateMs(from) : lo,
      hi: to !== undefined ? dateMs(to) : hi,
    };
  }, [lanes, from, to, todayMs]);
  const span = Math.max(DAY, bounds.hi - bounds.lo);
  const pct = (ms: number) => ((ms - bounds.lo) / span) * 100;

  const words = { ...LABELS, ...labels };
  const months = useMemo(() => {
    const out: { left: number; at: number }[] = [];
    const d = new Date(bounds.lo);
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    if (d.getTime() < bounds.lo) d.setMonth(d.getMonth() + 1);
    while (d.getTime() <= bounds.hi) {
      out.push({
        left: ((d.getTime() - bounds.lo) / span) * 100,
        at: d.getTime(),
      });
      d.setMonth(d.getMonth() + 1);
    }
    if (out.length === 0 || out[0].left > 9) out.unshift({ left: 0, at: bounds.lo });
    return out;
  }, [bounds.lo, bounds.hi, span]);

  const gridLines = useMemo(() => {
    if (grid === undefined || grid <= 0) return [];
    const out: number[] = [];
    const step = grid * DAY;
    for (let t = bounds.lo + step; t < bounds.hi; t += step) {
      const p = ((t - bounds.lo) / span) * 100;
      if (months.every((m) => Math.abs(m.left - p) > 2.5)) out.push(p);
    }
    return out;
  }, [grid, bounds.lo, bounds.hi, span, months]);

  const [openId, setOpenId] = useState<string | null>(null);

  const endOf = (l: RoadmapLane) => Math.max(dateMs(l.target), l.projected !== undefined ? dateMs(l.projected) : 0);
  const lateCount = lanes.filter(
    (l) => l.progress < 1 && (endOf(l) > dateMs(l.target) || dateMs(l.target) < todayMs),
  ).length;
  const needCount = lanes.filter((l) => l.needs !== undefined).length;
  const clip = (ms: number) => Math.min(100, Math.max(0, pct(ms)));
  const shown = (ms: number) => ms >= bounds.lo && ms <= bounds.hi;

  return (
    <div className={cn("ui-arm", className)} role="group" aria-label={title}>
      <style href="ui-arm" precedence="default">
        {ARM_CSS}
      </style>
      <div className="ui-arm__tray">
        <span className="ui-arm__title">{title}</span>
        <span className="ui-arm__summary">{words.summary(lanes.length, lateCount, needCount)}</span>
      </div>
      <div className="ui-arm__months" aria-hidden>
        {months.filter((m) => m.left < 93).map((m) => (
          <span key={m.at} className="ui-arm__month" style={{ left: `${m.left}%` }}>
            {words.month(m.at)}
          </span>
        ))}
      </div>
      <div>
        {lanes.map((lane) => {
          const h = healthOf(lane, todayMs);
          const open = openId === lane.id;
          const deps = (lane.after === undefined ? [] : Array.isArray(lane.after) ? lane.after : [lane.after])
            .map((id) => lanes.find((l) => l.id === id))
            .filter((l) => l !== undefined);
          const startMs = dateMs(lane.start);
          const targetMs = dateMs(lane.target);
          const left = clip(startMs);
          const width = clip(targetMs) - left;
          const doneMs = startMs + (targetMs - startMs) * Math.min(1, Math.max(0, lane.progress));
          const late = endOf(lane) > targetMs;
          const hist = lane.history;
          return (
            <div key={lane.id} className="ui-arm__lane">
              <button
                type="button"
                className="ui-arm__row"
                aria-expanded={open}
                onClick={() => {
                  setOpenId(open ? null : lane.id);
                  onOpen?.(lane);
                }}
              >
                <span className="ui-arm__name">
                  <AgentMark agent={lane.agent} />
                  <span className="ui-arm__lname">
                    {lane.icon !== undefined && <span aria-hidden>{lane.icon} </span>}
                    {lane.name}
                  </span>
                </span>
                <span className="ui-arm__track" aria-hidden>
                  {gridLines.map((p) => (
                    <span key={p} className="ui-arm__gridline" style={{ left: `${p}%` }} />
                  ))}
                  {shown(todayMs) && <span className="ui-arm__today" title={words.today} style={{ left: `${pct(todayMs)}%` }} />}
                  {deps.map((dep) => {
                    const from = clip(Math.min(endOf(dep), startMs));
                    const to = clip(Math.max(endOf(dep), startMs));
                    // A shorter line is two or three loose dots
                    if (endOf(dep) <= startMs && to - from < 3) return null;
                    return (
                      <span
                        key={dep.id}
                        className={cn("ui-arm__dep", endOf(dep) > startMs && "ui-arm__dep--clash")}
                        style={{ left: `${from}%`, width: `${to - from}%` }}
                      />
                    );
                  })}
                  {(width > 0 || shown(startMs)) && (
                    <span className="ui-arm__bar" style={{ left: `${left}%`, width: `${Math.max(1, width)}%` }}>
                      <span
                        className="ui-arm__fill"
                        style={{ width: `${width > 0 ? Math.min(100, Math.max(0, ((clip(doneMs) - left) / width) * 100)) : 0}%` }}
                      />
                    </span>
                  )}
                  {late && clip(endOf(lane)) > clip(targetMs) && (
                    <span className="ui-arm__tail" style={{ left: `${clip(targetMs)}%`, width: `${clip(endOf(lane)) - clip(targetMs)}%` }} />
                  )}
                  {lane.milestones?.filter((ms) => shown(dateMs(ms.at))).map((ms) => (
                    <span key={ms.id} className="ui-arm__ms-dot" title={ms.name} style={{ left: `${pct(dateMs(ms.at))}%` }} />
                  ))}
                  {lane.working === true && shown(doneMs) && <span className="ui-arm__pulse" style={{ left: `${pct(doneMs)}%` }} />}
                </span>
              </button>
              {open && (
                <div className="ui-arm__card">
                  <div className="ui-arm__cardcol">
                    <span className="ui-arm__cardlabel">{words.healthTitle}</span>
                    <span className={cn("ui-arm__badge", `ui-arm__badge--${h}`)}>{words.health[h]}</span>
                    {lane.status !== undefined && <span className="ui-arm__cardtext">{lane.status}</span>}
                  </div>
                  <div className="ui-arm__cardcol">
                    <span className="ui-arm__cardlabel">{words.progress}</span>
                    <span className="ui-arm__cardtext">{lane.progressLabel ?? `${Math.round(lane.progress * 100)}%`}</span>
                    <span className="ui-arm__cardtext">
                      {words.day(startMs)} – {words.day(targetMs)}
                      {late && ` → ${words.day(endOf(lane))}`}
                    </span>
                    {hist !== undefined && hist.length >= 2 && (
                      <svg className="ui-arm__spark" width={72} height={20} viewBox="0 0 72 20" aria-hidden>
                        <polyline
                          fill="none"
                          stroke="var(--ui-arm-blue)"
                          strokeWidth={1.5}
                          points={hist.map((v, i) => `${(i / (hist.length - 1)) * 72},${19 - Math.min(1, Math.max(0, v)) * 18}`).join(" ")}
                        />
                      </svg>
                    )}
                  </div>
                  {deps.length > 0 && (
                    <div className="ui-arm__cardcol">
                      <span className="ui-arm__cardlabel">{words.after}</span>
                      <span className="ui-arm__cardtext">{deps.map((d) => d.name).join(", ")}</span>
                    </div>
                  )}
                  {lane.milestones !== undefined && lane.milestones.length > 0 && (
                    <div className="ui-arm__cardcol">
                      <span className="ui-arm__cardlabel">{words.milestones}</span>
                      <ul className="ui-arm__ms">
                        {lane.milestones.map((ms) => (
                          <li key={ms.id} className="ui-arm__msitem">
                            <span className="ui-arm__msat">{words.day(dateMs(ms.at))}</span>
                            {ms.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {lane.needs !== undefined && (
                    <div className="ui-arm__cardcol">
                      <span className="ui-arm__cardlabel">{words.needs}</span>
                      <span className="ui-arm__cardtext">{lane.needs}</span>
                      {onAction !== undefined && (
                        <button type="button" className="ui-arm__act" onClick={() => onAction(lane)}>
                          {words.act}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
