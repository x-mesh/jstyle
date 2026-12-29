"use client";

import { useEffect, useState, type SVGProps } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ChevronLeft = (props: IconProps) => <Icon {...props}><path d="m15 18-6-6 6-6" /></Icon>;
const ChevronRight = (props: IconProps) => <Icon {...props}><path d="m9 18 6-6-6-6" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type PhaseKind =
  | "trigger"
  | "lookup"
  | "agent"
  | "approval"
  | "action"
  | "wait"
  | "record";

export type PhaseStatus = "pending" | "running" | "waiting" | "done" | "failed";

export interface WorkflowRunPhase {
  /** Stable id for the phase. */
  id: string;
  /** Phase family — colors the segment and names it in the legend. */
  kind: PhaseKind;
  /** Phase name shown on the segment and in its tooltip. */
  title: string;
  /** When the phase starts, in epoch ms. */
  start: number;
  /** When the phase ends. Open phases run up to the now line. */
  end?: number;
  /** Phase state — a waiting approval marks the run as needing you. */
  status?: PhaseStatus;
  /** Extra context shown in the tooltip. */
  note?: string;
}

export interface WorkflowRun {
  /** Stable id for the run — passed to onOpen. */
  id: string;
  /** Run label on the left of its track. */
  label: string;
  /** Secondary line under the label, e.g. the lead or subject. */
  subject?: string;
  /** Planned run — drawn faded at its planned time. */
  scheduled?: boolean;
  /** When the run is planned to be finished; its track runs on to it past now. */
  until?: number;
  /** Phases of the run, one per segment. */
  phases: WorkflowRunPhase[];
}

export interface RunOverlayProps {
  /** The runs, one per row. */
  runs: WorkflowRun[];
  /** Where the axis starts — runs wholly outside are left out. */
  from: number;
  /** Where the axis ends — ticks are spaced from 1 to 24 hours. */
  to: number;
  /** A clock you control — without it the now line follows real time. */
  now?: number;
  labels?: Partial<RunOverlayLabels>;
  /** Locale of the day names. @default "en-US" */
  locale?: string;
  /** Shows buttons beside the range to move it earlier or later. */
  onShift?: (dir: -1 | 1) => void;
  /** Called when a run's track is clicked or picked with Enter. */
  onOpen?: (id: string) => void;
  /** Extra class on the root. */
  className?: string;
}

/** Every text the component writes itself. */
export type RunOverlayLabels = {
  /** Formats every length of time. */
  time: (ms: number) => string;
  title: string;
  kinds: Record<PhaseKind, string>;
  runs: (n: number) => string;
  needYou: (n: number) => string;
  failed: (n: number) => string;
  nextIn: (time: string) => string;
  now: string;
  earlier: string;
  later: string;
  empty: string;
};

const LABELS: RunOverlayLabels = {
  time: wrtDur,
  title: "Runs",
  kinds: { trigger: "Trigger", lookup: "Lookup", agent: "Agent", approval: "Approval", action: "Action", wait: "Wait", record: "Record" },
  runs: (n) => `${n} runs`,
  needYou: (n) => `${n} need you`,
  failed: (n) => `${n} failed`,
  nextIn: (time) => `next in ${time}`,
  now: "now",
  earlier: "Earlier",
  later: "Later",
  empty: "No runs in this range.",
};

const WRT_KINDS: PhaseKind[] = [
  "trigger",
  "lookup",
  "agent",
  "approval",
  "action",
  "wait",
  "record",
];

const WRT_KIND_COLOR: Record<PhaseKind, string> = {
  trigger: "#475569",
  lookup: "#2563eb",
  agent: "#7c3aed",
  approval: "#e08600",
  action: "#0f766e",
  wait: "#6b7280",
  record: "#15803d",
};

const WRT_FAILED = "#f44712";

const WRT_MIN = 60_000;
const WRT_HOUR = 3_600_000;
const WRT_DAY = 86_400_000;

function wrtFmtTime(ms: number) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function wrtFmtDay(ms: number, locale: string) {
  const d = new Date(ms);
  return `${d.toLocaleDateString(locale, { weekday: "short" })} ${d.getDate()}`;
}

function wrtDur(ms: number) {
  const m = Math.round(Math.max(0, ms) / WRT_MIN);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return m % 60 ? `${h}h ${m % 60}m` : `${h}h`;
  const d = Math.floor(h / 24);
  return h % 24 ? `${d}d ${h % 24}h` : `${d}d`;
}

function wrtTicks(from: number, to: number) {
  const span = to - from;
  const steps = [
    WRT_MIN,
    5 * WRT_MIN,
    15 * WRT_MIN,
    30 * WRT_MIN,
    WRT_HOUR,
    2 * WRT_HOUR,
    3 * WRT_HOUR,
    6 * WRT_HOUR,
    12 * WRT_HOUR,
    WRT_DAY,
    2 * WRT_DAY,
    7 * WRT_DAY,
  ];
  let step = steps[steps.length - 1] as number;
  for (const s of steps) {
    if (span / s <= 12) {
      step = s;
      break;
    }
  }
  const live = span < WRT_DAY;
  const ticks: number[] = [];
  const zone = new Date(from).getTimezoneOffset() * WRT_MIN;
  for (let t = Math.ceil((from - zone) / step) * step + zone; t <= to; t += step) {
    ticks.push(t);
  }
  const days: number[] = [];
  if (!live) {
    const d0 = new Date(from);
    d0.setHours(0, 0, 0, 0);
    let t = d0.getTime();
    if (t < from) t += WRT_DAY;
    for (; t <= to; t += WRT_DAY) days.push(t);
  }
  return { ticks, days, step, live };
}

const WRT_CSS = `
.ui-wrt, .ui-wrt * { box-sizing: border-box; }
:where(.ui-wrt :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-wrt {
  --ui-wrt-surface: var(--jk-surface, #ffffff);
  --ui-wrt-border: var(--jk-line-strong, #e4e4e7);
  --ui-wrt-ink: var(--jk-ink, #18181b);
  --ui-wrt-muted: var(--jk-sub, #71717a);
  --ui-wrt-amber: var(--jk-warm-text, #b45309);
  --ui-wrt-red: var(--jk-red-text, #c81e1e);
  --ui-wrt-red-fill: var(--jk-red, #f44712);
  --ui-wrt-amber-fill: var(--jk-yellow, #f9b000);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-wrt {
  --ui-wrt-surface: var(--jk-surface, #18181b);
  --ui-wrt-border: var(--jk-line-strong, #3f3f46);
  --ui-wrt-ink: var(--jk-ink, #fafafa);
  --ui-wrt-muted: var(--jk-sub, #a1a1aa);
  --ui-wrt-amber: var(--jk-warm-text, #fbbf24);
  --ui-wrt-red: var(--jk-red-text, #f87171);
  --ui-wrt-red-fill: var(--jk-red, #f44712);
  --ui-wrt-amber-fill: var(--jk-yellow, #f9b000);
}
.ui-wrt {
  --ui-wrt-label: 148px;
  --ui-wrt-row: 40px;
  container-type: inline-size;
  border: 1px solid var(--ui-wrt-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-wrt-surface);
  color: var(--ui-wrt-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  overflow: hidden;
}
.ui-wrt__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border-bottom: 1px solid var(--ui-wrt-border);
}
.ui-wrt__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; white-space: nowrap; }
.ui-wrt__sum { font-size: var(--jk-text-caption, 11px); color: var(--ui-wrt-muted); }
.ui-wrt__sum b { font-weight: 650; color: var(--ui-wrt-ink); }
.ui-wrt__shift { margin-left: auto; display: inline-flex; gap: 4px; }
.ui-wrt .ui-wrt__sbtn {
  border: 1px solid var(--ui-wrt-border);
  background: transparent;
  color: var(--ui-wrt-ink);
  border-radius: var(--jk-radius-xs, 6px);
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.ui-wrt .ui-wrt__sbtn:hover { background: color-mix(in srgb, var(--ui-wrt-muted) 12%, transparent); }
.ui-wrt__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  padding: 5px 12px;
  border-bottom: 1px solid var(--ui-wrt-border);
}
.ui-wrt__litem {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-wrt-muted);
}
.ui-wrt__ldot { width: 7px; height: 7px; border-radius: 2px; }
.ui-wrt__body { display: flex; }
.ui-wrt__labels { width: var(--ui-wrt-label); flex-shrink: 0; border-right: 1px solid var(--ui-wrt-border); }
.ui-wrt__dayrow { height: 20px; border-bottom: 1px solid var(--ui-wrt-border); }
.ui-wrt__lrow {
  height: var(--ui-wrt-row);
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0 8px;
  border-bottom: 1px solid color-mix(in srgb, var(--ui-wrt-border) 60%, transparent);
  min-width: 0;
}
.ui-wrt__lrow:last-child { border-bottom: none; }
.ui-wrt__lname {
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-wrt__lsub {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-wrt-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-wrt__lrow[data-sched] .ui-wrt__lname { color: var(--ui-wrt-muted);  }
.ui-wrt__area { position: relative; flex: 1; min-width: 0; overflow: hidden; }
.ui-wrt__grid, .ui-wrt__nowwrap {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.ui-wrt__gline { position: absolute; top: 0; bottom: 0; width: 1px; background: color-mix(in srgb, var(--ui-wrt-border) 70%, transparent); }
.ui-wrt__gline[data-live] { border-left: 1px dashed color-mix(in srgb, var(--ui-wrt-border) 80%, transparent); background: none; }
.ui-wrt__ticklabel {
  position: absolute;
  top: 3px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-wrt-muted);
  transform: translateX(-50%);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ui-wrt__now { position: absolute; top: 18px; bottom: 0; width: 1.5px; background: var(--ui-wrt-red-fill); }
.ui-wrt__nowtag {
  position: absolute;
  top: 2px;
  transform: translateX(-50%);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 700;
  color: var(--ui-wrt-red);
  background: var(--ui-wrt-surface);
  padding: 0 3px;
  border-radius: 3px;
}
.ui-wrt__row {
  height: var(--ui-wrt-row);
  position: relative;
  border-bottom: 1px solid color-mix(in srgb, var(--ui-wrt-border) 60%, transparent);
  cursor: default;
}
.ui-wrt__row[data-clickable] { cursor: pointer; }
.ui-wrt__row:last-child { border-bottom: none; }
.ui-wrt__row[data-clickable]:hover { background: color-mix(in srgb, var(--ui-wrt-muted) 6%, transparent); }
.ui-wrt__seg {
  position: absolute;
  top: 10px;
  height: 20px;
  border-radius: 5px;
  min-width: 3px;
  display: flex;
  align-items: center;
  padding: 0 5px;
  overflow: hidden; background: color-mix(in srgb, var(--tone) 18%, var(--ui-wrt-surface)); border: 1px solid color-mix(in srgb, var(--tone) 42%, var(--ui-wrt-surface)); color: var(--ui-wrt-ink);
}
.ui-wrt__segtxt {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-wrt__seg[data-status="pending"] { opacity: 0.4; }
.ui-wrt__seg[data-status="running"] { opacity: 0.9; }
.ui-wrt__seg[data-status="waiting"] {
  border: 1.5px dashed var(--ui-wrt-amber-fill);
}
.ui-wrt__seg[data-open] {
  border-top-right-radius: 2px;
  border-bottom-right-radius: 2px;
  -webkit-mask-image: linear-gradient(90deg, black 85%, transparent);
  mask-image: linear-gradient(90deg, black 85%, transparent);
}
.ui-wrt__row[data-sched] .ui-wrt__seg { opacity: 0.85; }
.ui-wrt__empty { padding: 12px 12px; font-size: var(--jk-text-caption, 11px); color: var(--ui-wrt-muted); }
@container (max-width: 480px) {
  .ui-wrt__head { flex-wrap: wrap; gap: 4px 8px; }
  .ui-wrt__sum { order: 3; flex: 1 1 100%; }
  .ui-wrt__axis .ui-wrt__ticklabel:nth-child(even) { display: none; }
  .ui-wrt__seg { padding: 0 3px; container-type: inline-size; }
}
@container (max-width: 30px) { .ui-wrt__segtxt { display: none; } }
.ui-wrt__axis { position: relative; height: 16px; margin-left: var(--ui-wrt-label); }
`;

export function RunOverlay({
  runs,
  from,
  to,
  now,
  labels,
  locale = "en-US",
  onShift,
  onOpen,
  className,
}: RunOverlayProps) {
  const text = { ...LABELS, ...labels };
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (now !== undefined) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [now]);
  void tick;

  const nowMs = now ?? Date.now();
  const { ticks, days } = wrtTicks(from, to);
  const span = Math.max(1, to - from);
  const pct = (ms: number) => `${((ms - from) / span) * 100}%`;

  const segEnd = (run: WorkflowRun, p: WorkflowRunPhase) => {
    if (p.end !== undefined) return p.end;
    const openEnd = run.until !== undefined ? Math.max(nowMs, run.until) : nowMs;
    return Math.min(openEnd, to);
  };

  const visible = runs
    .map((run) => ({
      run,
      phases: run.phases.filter(
        (p) => p.start < to && segEnd(run, p) > from,
      ),
    }))
    .filter((r) => r.phases.length > 0);

  const legendKinds = WRT_KINDS.filter((k) =>
    runs.some((r) => r.phases.some((p) => p.kind === k)),
  );

  let needYou = 0;
  let failed = 0;
  for (const run of runs) {
    if (run.phases.some((p) => p.status === "waiting")) needYou += 1;
    if (run.phases.some((p) => p.status === "failed")) failed += 1;
  }
  const futureStarts = runs
    .flatMap((r) => r.phases)
    .filter((p) => p.start > nowMs)
    .map((p) => p.start)
    .sort((a, b) => a - b);
  const nextMs = futureStarts[0];

  return (
    <div className={cn("ui-wrt", className)}>
      <style href="ui-wrt" precedence="default">
        {WRT_CSS}
      </style>
      <div className="ui-wrt__head">
        <span className="ui-wrt__title">{text.title}</span>
        <span className="ui-wrt__sum">
          <b>{text.runs(runs.length)}</b>
          {needYou > 0 ? (
            <>
              {" · "}
              <b style={{ color: "var(--ui-wrt-amber)" }}>{text.needYou(needYou)}</b>
            </>
          ) : null}
          {failed > 0 ? (
            <>
              {" · "}
              <b style={{ color: "var(--ui-wrt-red)" }}>{text.failed(failed)}</b>
            </>
          ) : null}
          {nextMs !== undefined ? (
            <>
              {" · "}
              <b>{text.nextIn(text.time(nextMs - nowMs))}</b>
            </>
          ) : null}
        </span>
        {onShift ? (
          <span className="ui-wrt__shift">
            <button
              type="button"
              className="ui-wrt__sbtn"
              aria-label={text.earlier}
              onClick={() => onShift(-1)}
            >
              <ChevronLeft size={13} />
            </button>
            <button
              type="button"
              className="ui-wrt__sbtn"
              aria-label={text.later}
              onClick={() => onShift(1)}
            >
              <ChevronRight size={13} />
            </button>
          </span>
        ) : null}
      </div>
      {legendKinds.length ? (
        <div className="ui-wrt__legend">
          {legendKinds.map((k) => (
            <span key={k} className="ui-wrt__litem">
              <span
                className="ui-wrt__ldot"
                style={{ background: WRT_KIND_COLOR[k] }}
              />
              {text.kinds[k]}
            </span>
          ))}
        </div>
      ) : null}
      {visible.length === 0 ? (
        <div className="ui-wrt__empty">{text.empty}</div>
      ) : (
        <>
        <div className="ui-wrt__axis">
          {ticks.map((t) => (
            <span key={t} className="ui-wrt__ticklabel" style={{ left: pct(t) }}>
              {wrtFmtTime(t)}
            </span>
          ))}
        </div>
        <div className="ui-wrt__body">
          <div className="ui-wrt__labels">
            <div className="ui-wrt__dayrow" />
            {visible.map(({ run }) => (
              <div
                key={run.id}
                className="ui-wrt__lrow"
                data-sched={run.scheduled ? "" : undefined}
              >
                <span className="ui-wrt__lname">{run.label}</span>
                {run.subject ? (
                  <span className="ui-wrt__lsub">{run.subject}</span>
                ) : null}
              </div>
            ))}
          </div>
          <div className="ui-wrt__area">
            <div className="ui-wrt__grid">
              {ticks.map((t) => (
                <span
                  key={t}
                  className="ui-wrt__gline"
                  style={{ left: pct(t) }}
                />
              ))}
              {days.map((d) => (
                <span key={d} className="ui-wrt__gline" style={{ left: pct(d) }} />
              ))}
            </div>
            {nowMs >= from && nowMs <= to ? (
              <div className="ui-wrt__nowwrap">
                <span className="ui-wrt__now" style={{ left: pct(nowMs) }} />
                <span className="ui-wrt__nowtag" style={{ left: pct(nowMs) }}>
                  {text.now}
                </span>
              </div>
            ) : null}
            <div className="ui-wrt__dayrow" style={{ position: "relative" }}>
              {days.map((d) => (
                <span
                  key={d}
                  className="ui-wrt__ticklabel"
                  style={{ left: pct(d), top: 3 }}
                >
                  {wrtFmtDay(d, locale)}
                </span>
              ))}
            </div>
            {visible.map(({ run, phases }) => (
              <div
                key={run.id}
                className="ui-wrt__row"
                data-sched={run.scheduled ? "" : undefined}
                data-clickable={onOpen ? "" : undefined}
                tabIndex={onOpen ? 0 : undefined}
                role={onOpen ? "button" : undefined}
                onClick={onOpen ? () => onOpen(run.id) : undefined}
                onKeyDown={
                  onOpen
                    ? (e) => {
                        if (e.key !== "Enter" && e.key !== " ") return;
                        e.preventDefault();
                        onOpen(run.id);
                      }
                    : undefined
                }
              >
                {phases.map((p) => {
                  const start = Math.max(p.start, from);
                  const end = Math.min(segEnd(run, p), to);
                  if (end <= start) return null;
                  const open = p.end === undefined;
                  return (
                    <span
                      key={p.id}
                      className="ui-wrt__seg"
                      data-open={open ? "" : undefined}
                      data-status={p.status ?? undefined}
                      style={{
                        left: pct(start),
                        width: `${((end - start) / span) * 100}%`,
                        ["--tone" as string]: p.status === "failed" ? WRT_FAILED : WRT_KIND_COLOR[p.kind],
                      }}
                      title={`${p.title}\n${wrtFmtTime(p.start)}${
                        p.end !== undefined ? `–${wrtFmtTime(p.end)}` : ` → ${text.now}`
                      } · ${text.time(end - start)}${p.note ? `\n${p.note}` : ""}`}
                    >
                      <span className="ui-wrt__segtxt">{p.title}</span>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        </>
      )}
    </div>
  );
}
