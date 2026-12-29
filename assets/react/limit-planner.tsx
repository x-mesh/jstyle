"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const GripVertical = (props: IconProps) => <Icon {...props}><circle cx="9" cy="12" r="1" /><circle cx="9" cy="5" r="1" /><circle cx="9" cy="19" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="15" cy="5" r="1" /><circle cx="15" cy="19" r="1" /></Icon>;
const Pencil = (props: IconProps) => <Icon {...props}><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></Icon>;
const Plus = (props: IconProps) => <Icon {...props}><path d="M5 12h14" /><path d="M12 5v14" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface PlannedRun {
  id: string;
  name: string;
  /** Start, in minutes after midnight. */
  at: number;
  /** Tokens per minute at the peak. */
  peak: number;
  /** Minutes until the run reaches its peak. Defaults to 30. */
  rise?: number;
  /** Minutes until its load has halved again — the tail. Defaults to 45. */
  halfLife?: number;
  /** Which days it runs on. Defaults to "daily". */
  days?: "daily" | "weekdays" | "weekend";
  /** Any CSS color — by default the next color of the palette. */
  color?: string;
}

export interface LimitPlannerProps {
  /** The runs, controlled. Pair with onRunsChange. */
  runs?: PlannedRun[];
  /** Starting runs when uncontrolled. */
  defaultRuns?: PlannedRun[];
  /** Called on every drag, arrow key, Spread out, edit, add and remove. */
  onRunsChange?: (runs: PlannedRun[]) => void;
  /** The API's limit in tokens per minute. */
  limit: number;
  /** Share of the limit to stay under. Defaults to 0.8. */
  buffer?: number;
  /** Hour the 24-hour window starts at. Defaults to 6. */
  startHour?: number;
  /** A fixed time to check against, e.g. a nightly batch. */
  checkpoint?: { at: number; label: string };
  /** The time now, in minutes after midnight. Without it, the whole day is a plan. */
  now?: number;
  /** Measured tokens per minute from the window's start up to now. */
  actual?: number[];
  /** Runs with days set to the other kind are left out; without it, every run counts. */
  today?: "weekdays" | "weekend";
  /** Id of the run shown in its color in the chart. */
  selected?: string;
  /** Called when a row or bar is picked. */
  onSelectedChange?: (id: string) => void;
  labels?: Partial<LimitPlannerLabels>;
  /** Extra class on the card. */
  className?: string;
}

/** Every text the component writes itself. */
export type LimitPlannerLabels = {
  title: string;
  limit: (tokens: string) => string;
  perMinute: (tokens: string) => string;
  peak: (tokens: string) => string;
  close: string;
  over: string;
  chart: (title: string) => string;
  start: (name: string) => string;
  name: (name: string) => string;
  daysOf: (name: string) => string;
  days: Record<NonNullable<PlannedRun["days"]>, string>;
  rename: (name: string) => string;
  remove: (name: string) => string;
  running: (names: string) => string;
  clear: (checkpoint: string) => string;
  average: (actual: string, planned: string) => string;
  add: string;
  added: string;
  spread: string;
};

const LABELS: LimitPlannerLabels = {
  title: "Rate limit",
  limit: (tokens) => `limit ${tokens}/min`,
  perMinute: (tokens) => `${tokens}/min`,
  peak: (tokens) => `${tokens} peak`,
  close: "Close to limit",
  over: "Over the limit",
  chart: (title) => `${title} load chart`,
  start: (name) => `${name} start`,
  name: (name) => `Name of ${name}`,
  daysOf: (name) => `${name} days`,
  days: { daily: "daily", weekdays: "weekdays", weekend: "weekend" },
  rename: (name) => `Rename ${name}`,
  remove: (name) => `Remove ${name}`,
  running: (names) => `${names} still running`,
  clear: (checkpoint) => `${checkpoint}: nothing running`,
  average: (actual, planned) => `actual avg ${actual} vs planned avg ${planned}`,
  add: "Add run",
  added: "New run",
  spread: "Spread out",
};

const RLP_PALETTE = ["#3b82f6", "#8b5cf6", "#10b981", "#f97316", "#ec4899", "#14b8a6"];
const RLP_WINDOW = 24 * 60;

function rlpLoad(run: PlannedRun, t: number): number {
  const rise = run.rise ?? 30;
  const half = run.halfLife ?? 45;
  if (t <= run.at) return 0;
  if (t <= run.at + rise) return (run.peak * (t - run.at)) / rise;
  return run.peak * Math.pow(0.5, (t - run.at - rise) / half);
}

function rlpSumAt(runs: PlannedRun[], t: number): number {
  let s = 0;
  // A run late in the window still has a tail the next morning.
  for (const r of runs) s += rlpLoad(r, t) + rlpLoad(r, t + RLP_WINDOW);
  return s;
}

function rlpPeakOf(runs: PlannedRun[], from: number, to: number): number {
  let m = 0;
  for (let t = from; t <= to; t += 5) m = Math.max(m, rlpSumAt(runs, t));
  return m;
}

function rlpFmtClock(mins: number): string {
  const m = ((Math.round(mins) % RLP_WINDOW) + RLP_WINDOW) % RLP_WINDOW;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h}:${String(mm).padStart(2, "0")}`;
}

function rlpFmtTok(n: number): string {
  if (n >= 1000) {
    const k = n / 1000;
    return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  return String(Math.round(n));
}

const RLP_CSS = `
.ui-rlp, .ui-rlp * { box-sizing: border-box; }
:where(.ui-rlp :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rlp {
  width: 100%;
  --ui-rlp-surface: var(--jk-surface, #ffffff);
  --ui-rlp-border: var(--jk-line-strong, #e4e4e7);
  --ui-rlp-ink: var(--jk-ink, #18181b);
  --ui-rlp-muted: var(--jk-sub, #71717a);
  --ui-rlp-focus: var(--jk-focus, #2563eb);
  --ui-rlp-amber: var(--jk-warm-text, #b45309);
  --ui-rlp-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-rlp-red: var(--jk-red-text, #c81e1e);
  --ui-rlp-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-rlp-primary: var(--jk-primary, #18181b);
  --ui-rlp-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rlp {
  --ui-rlp-surface: var(--jk-surface, #18181b);
  --ui-rlp-border: var(--jk-line-strong, #3f3f46);
  --ui-rlp-ink: var(--jk-ink, #fafafa);
  --ui-rlp-muted: var(--jk-sub, #a1a1aa);
  --ui-rlp-focus: var(--jk-focus, #60a5fa);
  --ui-rlp-amber: var(--jk-warm-text, #fbbf24);
  --ui-rlp-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-rlp-red: var(--jk-red-text, #f87171);
  --ui-rlp-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-rlp-primary: var(--jk-primary, #fafafa);
  --ui-rlp-on-primary: var(--jk-on-primary, #18181b);
}
.ui-rlp {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-rlp-ink); font-size: var(--jk-text-small, 12.5px);
}
.ui-rlp__card {
  border: 1px solid var(--ui-rlp-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-rlp-surface); overflow: hidden;
}
.ui-rlp__head {
  display: flex; align-items: center; gap: 6px;
  padding: 7px 12px; border-bottom: 1px solid var(--ui-rlp-border);
}
.ui-rlp__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-rlp__limit { font-size: var(--jk-text-caption, 11px); color: var(--ui-rlp-muted); font-variant-numeric: tabular-nums; }
.ui-rlp__badge {
  margin-left: auto; font-size: var(--jk-text-caption, 11px); font-weight: 700; border-radius: var(--jk-radius-pill, 999px); padding: 1.5px 7px;
  background: color-mix(in srgb, var(--ui-rlp-muted) 14%, transparent); color: var(--ui-rlp-muted);
}
.ui-rlp__badge--close {
  background: var(--ui-rlp-amber-tint); color: var(--ui-rlp-amber);
}
.ui-rlp__row--off { opacity: 0.55; }
.ui-rlp__badge--over {
  background: var(--ui-rlp-red-tint); color: var(--ui-rlp-red);
}
.ui-rlp__chart { margin: 12px 16px 4px; }
.ui-rlp__svg { display: block; width: 100%; height: auto; }
.ui-rlp__rows { display: flex; flex-direction: column; }
.ui-rlp__row {
  display: flex; align-items: center; flex-wrap: wrap; gap: 5px 6px; padding: 5px 12px;
  border-top: 1px solid var(--ui-rlp-border); cursor: grab; touch-action: pan-y; user-select: none;
}
.ui-rlp__row:active { cursor: grabbing; }
.ui-rlp__row--sel { background: color-mix(in srgb, var(--ui-rlp-primary) 6%, transparent); }
.ui-rlp__grip { display: inline-flex; color: var(--ui-rlp-muted); flex: none; border-radius: 4px; }
.ui-rlp__grip:focus-visible { outline: 2px solid var(--ui-rlp-focus); outline-offset: 1px; }
.ui-rlp__dot { width: 9px; height: 9px; border-radius: 3px; flex: none; }
.ui-rlp__name { font-weight: 650; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rlp__time { font-size: var(--jk-text-caption, 11px); color: var(--ui-rlp-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-rlp__peak { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-rlp-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-rlp .ui-rlp__days {
  border: 1px solid var(--ui-rlp-border); border-radius: var(--jk-radius-xs, 6px); padding: 0 24px 0 7px;
  font: inherit; font-size: var(--jk-text-caption, 11px); background: var(--ui-rlp-surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%2377797c' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E") no-repeat right 6px center / 14px; color: var(--ui-rlp-ink); flex: none; appearance: none; min-height: 24px;
}
.ui-rlp .ui-rlp__iconbtn {
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  border: 1px solid var(--ui-rlp-border); border-radius: var(--jk-radius-xs, 6px); padding: 3px;
  background: var(--ui-rlp-surface); color: var(--ui-rlp-muted); flex: none; min-width: 28px; min-height: 24px;
}
.ui-rlp .ui-rlp__iconbtn:hover { color: var(--ui-rlp-ink); border-color: color-mix(in srgb, var(--ui-rlp-muted) 45%, var(--ui-rlp-border)); }
.ui-rlp .ui-rlp__iconbtn:focus-visible { outline: 2px solid var(--ui-rlp-focus); outline-offset: 1px; }
.ui-rlp .ui-rlp__input {
  border: 1px solid var(--ui-rlp-primary); border-radius: var(--jk-radius-xs, 6px); padding: 2px 6px;
  font: inherit; font-size: var(--jk-text-caption, 11px); background: var(--ui-rlp-surface); color: var(--ui-rlp-ink); min-width: 0; flex: 1;
}
.ui-rlp .ui-rlp__input:focus-visible { outline: 2px solid var(--ui-rlp-focus); outline-offset: 1px; }
.ui-rlp__foot {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  padding: 7px 12px; border-top: 1px solid var(--ui-rlp-border);
  font-size: var(--jk-text-caption, 11px); color: var(--ui-rlp-muted); font-variant-numeric: tabular-nums;
}
.ui-rlp__footlabel { font-weight: 650; color: var(--ui-rlp-ink); }
.ui-rlp .ui-rlp__spread {
  margin-left: auto; display: inline-flex; align-items: center; gap: 4px; cursor: pointer;
  border: 1px solid var(--ui-rlp-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; background: var(--ui-rlp-surface); color: var(--ui-rlp-ink);
}
.ui-rlp .ui-rlp__spread:hover { border-color: color-mix(in srgb, var(--ui-rlp-muted) 45%, var(--ui-rlp-border)); }
.ui-rlp .ui-rlp__spread:focus-visible { outline: 2px solid var(--ui-rlp-focus); outline-offset: 1px; }
@media (max-width: 520px) {
  .ui-rlp__row::before { content: ""; order: 1; flex-basis: 100%; margin-top: -6px; }
  .ui-rlp__row > :is(.ui-rlp__days, .ui-rlp__iconbtn) { order: 2; }
}
`;

export function LimitPlanner({
  runs, defaultRuns = [], onRunsChange, limit, buffer = 0.8, startHour = 6,
  checkpoint, now, actual, today, selected, onSelectedChange,
  labels, className,
}: LimitPlannerProps) {
  const words = { ...LABELS, ...labels };
  const [inner, setInner] = useState<PlannedRun[]>(defaultRuns);
  const [innerSel, setInnerSel] = useState<string | undefined>(undefined);
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const dragRef = useRef<{ id: string; x0: number; at0: number; width: number } | null>(null);

  const list = runs ?? inner;
  const selId = selected ?? innerSel;
  const winStart = startHour * 60;
  const winEnd = winStart + RLP_WINDOW;
  const place = (at: number) => winStart + (((at - winStart) % RLP_WINDOW) + RLP_WINDOW) % RLP_WINDOW;
  const nowAt = now === undefined ? undefined : place(now);
  const checkAt = checkpoint && place(checkpoint.at);
  const chartRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(720);
  useEffect(() => {
    if (!chartRef.current) return;
    const observer = new ResizeObserver(([entry]) => setW(Math.max(240, entry.contentRect.width)));
    observer.observe(chartRef.current);
    return () => observer.disconnect();
  }, []);

  // Each run keeps the color it first got, so removing one does not recolor the rest.
  const colors = useRef(new Map<string, string>()).current;
  const taken = new Set(list.map((r) => r.color ?? colors.get(r.id)));
  list.forEach((r, i) => {
    if (r.color || colors.has(r.id)) return;
    const own = RLP_PALETTE[i % RLP_PALETTE.length];
    const color = taken.has(own) ? RLP_PALETTE.find((c) => !taken.has(c)) ?? own : own;
    colors.set(r.id, color);
    taken.add(color);
  });
  const colorOf = (r: PlannedRun) => r.color ?? colors.get(r.id);

  const visible = useMemo(
    () => list
      .filter((r) => !today || !r.days || r.days === "daily" || r.days === today)
      .map((r) => ({ ...r, at: winStart + (((r.at - winStart) % RLP_WINDOW) + RLP_WINDOW) % RLP_WINDOW })),
    [list, today, winStart],
  );

  const peak = useMemo(() => rlpPeakOf(visible, winStart, winEnd), [visible, winStart, winEnd]);
  const yMax = Math.max(limit, peak, ...(actual ?? [0])) * 1.15;
  const level = peak > limit ? "over" : peak > buffer * limit ? "close" : "ok";

  const commit = (next: PlannedRun[]) => {
    if (runs == null) setInner(next);
    onRunsChange?.(next);
  };

  const pick = (id: string) => {
    if (selected == null) setInnerSel(id);
    onSelectedChange?.(id);
  };

  const setStart = (id: string, at: number) => commit(list.map((r) => (r.id === id ? { ...r, at: at % RLP_WINDOW } : r)));

  const spread = () => {
    const floor = nowAt ?? winStart;
    const settled: PlannedRun[] = [];
    const starts = new Map<string, number>();
    for (const r of [...visible].sort((a, b) => a.at - b.at)) {
      const fits = (at: number) => rlpPeakOf([...settled, { ...r, at }], at, winEnd) <= buffer * limit;
      let at = r.at;
      if (at >= floor && !fits(at)) {
        const later = Array.from({ length: Math.max(0, Math.floor((winEnd - 60 - at) / 15)) }, (_, i) => at + (i + 1) * 15);
        const earlier = Array.from({ length: Math.floor((at - floor) / 15) }, (_, i) => at - (i + 1) * 15);
        at = [...later, ...earlier].find(fits) ?? at;
      }
      settled.push({ ...r, at });
      starts.set(r.id, at);
    }
    commit(list.map((r) => ({ ...r, at: (starts.get(r.id) ?? r.at) % RLP_WINDOW })));
  };

  const addRun = () => {
    const at = Math.min(Math.round(((nowAt ?? winStart) + 60) / 5) * 5, winEnd - 120);
    commit([...list, { id: `run-${Date.now()}`, name: words.added, at: at % RLP_WINDOW, peak: 40_000 }]);
  };

  const removeRun = (id: string) => commit(list.filter((r) => r.id !== id));

  const commitName = () => {
    if (!editing) return;
    const name = editName.trim();
    setEditing(null);
    if (name) commit(list.map((r) => (r.id === editing ? { ...r, name } : r)));
  };

  const onPointerDown = (e: RPointerEvent<HTMLElement>, r: PlannedRun) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("button, input, select")) return;
    const row = e.currentTarget;
    dragRef.current = { id: r.id, x0: e.clientX, at0: place(r.at), width: row.getBoundingClientRect().width };
    row.setPointerCapture(e.pointerId);
    pick(r.id);
  };

  const onPointerMove = (e: RPointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const delta = ((e.clientX - d.x0) * RLP_WINDOW) / d.width;
    const run = list.find((r) => r.id === d.id);
    const rise = run?.rise ?? 30;
    const next = Math.min(Math.max(Math.round((d.at0 + delta) / 5) * 5, winStart), winEnd - rise - 60);
    if (!run || next === place(run.at)) return;
    setStart(d.id, next);
  };

  const onGripKey = (e: RKeyboardEvent<HTMLElement>, r: PlannedRun) => {
    const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 60, PageDown: -60 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    pick(r.id);
    setStart(r.id, Math.min(Math.max(place(r.at) + step, winStart), winEnd - (r.rise ?? 30) - 60));
  };

  const onPointerUp = () => { dragRef.current = null; };

  // Chart geometry.
  const H = 180; const padL = 8; const padR = 8; const padT = 10; const padB = 20;
  const xOf = (t: number) => padL + ((t - winStart) / RLP_WINDOW) * (W - padL - padR);
  const yOf = (v: number) => H - padB - (v / yMax) * (H - padT - padB);

  const planPts: [number, number][] = [];
  for (let t = winStart; t <= winEnd; t += 4) planPts.push([xOf(t), yOf(rlpSumAt(visible, t))]);
  const solidPts = nowAt === undefined ? [] : planPts.filter((_, i) => winStart + i * 4 <= nowAt);
  const dashPts = planPts.filter((_, i) => winStart + i * 4 >= (nowAt ?? winStart));
  const toPath = (pts: [number, number][]) => pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

  const actualPts: [number, number][] = (nowAt === undefined ? [] : actual ?? []).map((v, i) => {
    const span = Math.max(1, (actual ?? []).length - 1);
    return [xOf(winStart + ((nowAt! - winStart) * i) / span), yOf(v)];
  });

  const selRun = visible.find((r) => r.id === selId);
  const selPts: [number, number][] = selRun
    ? Array.from({ length: 361 }, (_, i) => {
      const t = winStart + i * 4;
      return [xOf(t), yOf(rlpSumAt([selRun], t))] as [number, number];
    })
    : [];

  const hours = Array.from({ length: W < 480 ? 3 : 7 }, (_, i) => startHour + (i + 1) * (W < 480 ? 6 : 3));
  const checkpointRuns = checkAt !== undefined
    ? visible.filter((r) => rlpSumAt([r], checkAt) > r.peak * 0.02)
    : [];
  const plannedAvg = (() => {
    let s = 0; let n = 0;
    for (let t = winStart; t <= (nowAt ?? winStart); t += 10) { s += rlpSumAt(visible, t); n += 1; }
    return n ? s / n : 0;
  })();
  const actualAvg = actual && actual.length ? actual.reduce((a, b) => a + b, 0) / actual.length : 0;

  return (
    <div className={cn("ui-rlp", className)}>
      <style href="ui-rlp" precedence="default">{RLP_CSS}</style>
      <div className="ui-rlp__card">
        <div className="ui-rlp__head">
          <span className="ui-rlp__title">{words.title}</span>
          <span className="ui-rlp__limit">{words.limit(rlpFmtTok(limit))}</span>
          <span className={cn("ui-rlp__badge", `ui-rlp__badge--${level}`)}>
            {level === "over" ? words.over : level === "close" ? words.close : words.peak(rlpFmtTok(peak))}
          </span>
        </div>
        <div ref={chartRef} className="ui-rlp__chart">
          <svg className="ui-rlp__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={words.chart(words.title)}>
            {hours.map((h) => (
              <g key={h}>
                <line x1={xOf(h * 60)} y1={padT} x2={xOf(h * 60)} y2={H - padB}
                  stroke="var(--ui-rlp-border)" strokeWidth="1" />
                <text x={xOf(h * 60)} y={H - 6} textAnchor="middle"
                  fontSize="11.5" fill="var(--ui-rlp-muted)">{rlpFmtClock(h * 60)}</text>
              </g>
            ))}
            <path d={`${toPath(planPts)} L${xOf(winEnd)},${H - padB} L${xOf(winStart)},${H - padB} Z`}
              fill="color-mix(in srgb, var(--ui-rlp-focus) 8%, transparent)" stroke="none" />
            <line x1={padL} y1={yOf(limit)} x2={W - padR} y2={yOf(limit)}
              stroke="var(--ui-rlp-red)" strokeWidth="1.5" strokeDasharray="5 4" />
            {selRun && (
              <path d={toPath(selPts)} fill="none" stroke={colorOf(selRun)}
                strokeWidth="2" strokeLinejoin="round" />
            )}
            {solidPts.length > 1 && (
              <path d={toPath(solidPts)} fill="none" stroke="var(--ui-rlp-focus)" strokeWidth="2" />
            )}
            {dashPts.length > 1 && (
              <path d={toPath(dashPts)} fill="none" stroke="var(--ui-rlp-focus)" strokeWidth="2"
                strokeDasharray="4 4" opacity="0.65" />
            )}
            {actualPts.length > 1 && (
              <path d={toPath(actualPts)} fill="none" stroke="var(--ui-rlp-amber)" strokeWidth="2" />
            )}
            {nowAt !== undefined && (
              <line x1={xOf(nowAt)} y1={padT} x2={xOf(nowAt)} y2={H - padB}
                stroke="var(--ui-rlp-focus)" strokeWidth="1" opacity="0.7" />
            )}
            {checkpoint && checkAt !== undefined && (
              <g>
                <line x1={xOf(checkAt)} y1={padT} x2={xOf(checkAt)} y2={H - padB}
                  stroke="var(--ui-rlp-amber)" strokeWidth="1.5" strokeDasharray="2 3" />
                <text x={xOf(checkAt)} y={padT + 9} dx={xOf(checkAt) > W / 2 ? -5 : 5} textAnchor={xOf(checkAt) > W / 2 ? "end" : "start"}
                  fontSize="11.5" fontWeight="700" fill="var(--ui-rlp-amber)">{checkpoint.label}</text>
              </g>
            )}
          </svg>
        </div>
        <div className="ui-rlp__rows" onPointerMove={onPointerMove} onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}>
          {list.map((r) => {
            const end = r.at + (r.rise ?? 30) + (r.halfLife ?? 45) * 3;
            const isSel = r.id === selId;
            const isEditing = editing === r.id;
            return (
              <div key={r.id} className={cn("ui-rlp__row", isSel && "ui-rlp__row--sel", !visible.some((v) => v.id === r.id) && "ui-rlp__row--off")}
                onPointerDown={(e) => onPointerDown(e, r)}>
                <span className="ui-rlp__grip" role="slider" tabIndex={0} aria-label={words.start(r.name)}
                  aria-valuemin={0} aria-valuemax={RLP_WINDOW - 5} aria-valuenow={r.at % RLP_WINDOW} aria-valuetext={rlpFmtClock(r.at)}
                  onKeyDown={(e) => onGripKey(e, r)}>
                  <GripVertical size={13} aria-hidden="true" />
                </span>
                <span className="ui-rlp__dot" style={{ background: colorOf(r) }} aria-hidden="true" />
                {isEditing ? (
                  <input className="ui-rlp__input" aria-label={words.name(r.name)} value={editName} autoFocus
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={commitName}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.nativeEvent.isComposing) commitName();
                      if (e.key === "Escape" && !e.nativeEvent.isComposing) setEditing(null);
                    }} />
                ) : (
                  <span className="ui-rlp__name">{r.name}</span>
                )}
                <span className="ui-rlp__time">{rlpFmtClock(r.at)} → {rlpFmtClock(end)}</span>
                <span className="ui-rlp__peak">{words.perMinute(rlpFmtTok(r.peak))}</span>
                <select className="ui-rlp__days" value={r.days ?? "daily"}
                  onChange={(e) => commit(list.map((x) => (x.id === r.id
                    ? { ...x, days: e.target.value as PlannedRun["days"] } : x)))}
                  aria-label={words.daysOf(r.name)}>
                  <option value="daily">{words.days.daily}</option>
                  <option value="weekdays">{words.days.weekdays}</option>
                  <option value="weekend">{words.days.weekend}</option>
                </select>
                <button type="button" className="ui-rlp__iconbtn" aria-label={words.rename(r.name)}
                  onClick={() => { setEditing(r.id); setEditName(r.name); }}>
                  <Pencil size={11} aria-hidden="true" />
                </button>
                <button type="button" className="ui-rlp__iconbtn" aria-label={words.remove(r.name)}
                  onClick={() => removeRun(r.id)}>
                  <X size={11} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
        <div className="ui-rlp__foot">
          {checkpoint && (
            <span>
              <span className="ui-rlp__footlabel">{rlpFmtClock(checkpoint.at)}</span>{" "}
              {checkpointRuns.length
                ? words.running(checkpointRuns.map((r) => r.name).join(", "))
                : words.clear(checkpoint.label)}
            </span>
          )}
          {actual && actual.length > 0 && nowAt !== undefined && (
            <span>
              {words.average(rlpFmtTok(actualAvg), rlpFmtTok(plannedAvg))}
            </span>
          )}
          <span className="ui-rlp__spread-wrap" style={{ marginLeft: "auto", display: "inline-flex", gap: 6 }}>
            <button type="button" className="ui-rlp__iconbtn" aria-label={words.add} onClick={addRun}>
              <Plus size={12} aria-hidden="true" />
            </button>
            <button type="button" className="ui-rlp__spread" onClick={spread}>{words.spread}</button>
          </span>
        </div>
      </div>
    </div>
  );
}
