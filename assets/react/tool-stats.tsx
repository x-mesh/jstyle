"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as RPointerEvent,
} from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type ToolCall = {
  t: number;
  ms: number;
  outcome?: "ok" | "slow" | "error" | "denied";
  tool?: string;
};

export type ToolCallNote = {
  from: number;
  to: number;
  text: string;
};

export type ToolCallRange = {
  id: string;
  label: string;
  long?: string;
};

export type ToolCallWindow = {
  from: number;
  to: number;
  calls: ToolCall[];
  p50: number;
  p95: number;
  usualP95: number;
  errors: number;
};

const TCLENS_RANGE_MS: Record<string, number> = {
  "24h": 86_400_000,
  "7d": 604_800_000,
  "30d": 2_592_000_000,
};

const TCLENS_TONE: Record<string, string> = {
  ok: "#22c55e",
  slow: "#f59e0b",
  error: "#ef4444",
  denied: "#64748b",
};

const TCLENS_NAME = { ok: "OK", slow: "Slow", error: "Error", denied: "Denied" };

/** Every text the component writes itself. */
export type ToolStatsLabels = {
  title: string;
  ranges: Record<"24h" | "7d" | "30d", string>;
  range: string;
  outcome: Record<"ok" | "slow" | "error" | "denied", string>;
  calls: string;
  p50: string;
  p95: string;
  errors: string;
  time: (ms: number) => string;
  change: (percent: number) => string;
  selected: string;
  close: string;
  summary: (p95: string, calls: number, errors: number) => string;
  chart: (title: string) => string;
  locale: string | undefined;
};

const LABELS: ToolStatsLabels = {
  title: "Tool calls",
  ranges: { "24h": "24h", "7d": "7d", "30d": "30d" },
  range: "Period",
  outcome: TCLENS_NAME,
  calls: "Calls",
  p50: "p50",
  p95: "p95",
  errors: "Errors",
  time: (ms) => `${Math.round(ms)} ms`,
  change: (percent) => `${percent > 0 ? "+" : ""}${percent}% vs usual`,
  selected: "Selected window",
  close: "Close",
  summary: (p95, calls, errors) => `p95 ${p95} over ${calls} calls, ${errors} errored.`,
  chart: (title) => `${title}: arrow keys select a window, Shift resizes it`,
  locale: undefined,
};

function tclensOutcome(c: ToolCall, slowAfter: number) {
  return c.outcome ?? (c.ms >= slowAfter ? "slow" : "ok");
}

function tclensP(sorted: number[], q: number) {
  if (sorted.length === 0) return 0;
  return sorted[Math.min(sorted.length - 1, Math.ceil(q * sorted.length) - 1)];
}

function tclensFmt(t: number, tz: string, span: number, locale?: string) {
  const d = new Date(t);
  if (span <= 93_600_000) {
    return new Intl.DateTimeFormat(locale, {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(d);
  }
  if (span <= 691_200_000) {
    return new Intl.DateTimeFormat(locale, {
      timeZone: tz,
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(d);
  }
  return new Intl.DateTimeFormat(locale, {
    timeZone: tz,
    month: "short",
    day: "numeric",
  }).format(d);
}

function tclensStamp(t: number, tz: string, locale?: string) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: tz,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(t));
}

function tclensHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function tclensPixelRows(seed: string, n: number): boolean[] {
  let h = tclensHash(seed);
  const out: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    out.push((h & 3) !== 0);
  }
  return out;
}

const TCLENS_CSS = `
.ui-tclens, .ui-tclens * { box-sizing: border-box; }
:where(.ui-tclens :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-tclens {
  width: 100%;
  --ui-tclens-surface: var(--jk-surface, #ffffff);
  --ui-tclens-border: var(--jk-line-strong, #e4e4e7);
  --ui-tclens-ink: var(--jk-ink, #18181b);
  --ui-tclens-muted: var(--jk-sub, #71717a);
  --ui-tclens-focus: var(--jk-focus, #2563eb);
  --ui-tclens-green: var(--jk-green-text, #15803d);
  --ui-tclens-red: var(--jk-red-text, #c81e1e);
  --ui-tclens-primary: var(--jk-primary, #18181b);
  --ui-tclens-on-primary: var(--jk-on-primary, #ffffff);
  --ui-tclens-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-tclens-chip: var(--jk-surface, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-tclens {
  --ui-tclens-surface: var(--jk-surface, #18181b);
  --ui-tclens-border: var(--jk-line-strong, #3f3f46);
  --ui-tclens-ink: var(--jk-ink, #fafafa);
  --ui-tclens-muted: var(--jk-sub, #a1a1aa);
  --ui-tclens-focus: var(--jk-focus, #60a5fa);
  --ui-tclens-green: var(--jk-green-text, #4ade80);
  --ui-tclens-red: var(--jk-red-text, #f87171);
  --ui-tclens-primary: var(--jk-primary, #fafafa);
  --ui-tclens-on-primary: var(--jk-on-primary, #18181b);
  --ui-tclens-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-tclens-chip: var(--jk-surface, #3f3f46);
}
.ui-tclens {
  border: 1px solid var(--ui-tclens-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-tclens-surface);
  color: var(--ui-tclens-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  padding: 10px 12px;
}
.ui-tclens__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.ui-tclens__mark {
  display: grid;
  grid-template-columns: repeat(4, 3px);
  grid-auto-rows: 3px;
  gap: 1px;
  flex-shrink: 0;
}
.ui-tclens__px {
  border-radius: 1px;
  background: var(--ui-tclens-ink);
}
.ui-tclens__titles {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.ui-tclens__title {
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
}
.ui-tclens__sub {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tclens-muted);
}
.ui-tclens__ranges {
  margin-left: auto;
  display: inline-flex;
  gap: 2px;
  border: 0;
  border-radius: var(--jk-radius-s, 8px);
  padding: 2px; background: var(--ui-tclens-track);
}
.ui-tclens .ui-tclens__range {
  border: 0;
  border-radius: var(--jk-radius-xs, 6px);
  background: transparent;
  color: var(--ui-tclens-muted);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  padding: 0 8px;
  cursor: pointer; min-height: 24px;
}
.ui-tclens .ui-tclens__range[data-sel] {
  background: var(--ui-tclens-chip);
  color: var(--ui-tclens-ink); box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent;
}
.ui-tclens__chart:focus-visible, .ui-tclens .ui-tclens__pclose:focus-visible { outline: 2px solid var(--ui-tclens-focus); outline-offset: 2px; }
.ui-tclens__chart {
  position: relative;
  height: 130px;
  border: 1px solid var(--ui-tclens-border);
  border-radius: var(--jk-radius-s, 8px);
  overflow: hidden;
  cursor: crosshair;
  touch-action: none;
}
.ui-tclens__bar {
  position: absolute;
  bottom: 0;
  width: 3px;
  border-radius: 2px 2px 0 0;
  min-height: 2px;
}
.ui-tclens__sel {
  position: absolute;
  top: 0;
  bottom: 0;
  background: color-mix(in srgb, var(--ui-tclens-primary) 14%, transparent);
  border-left: 1px solid var(--ui-tclens-focus);
  border-right: 1px solid var(--ui-tclens-focus);
  pointer-events: none;
}
.ui-tclens__drag {
  position: absolute;
  top: 0;
  bottom: 0;
  background: color-mix(in srgb, var(--ui-tclens-primary) 10%, transparent);
  border-left: 1px dashed var(--ui-tclens-focus);
  border-right: 1px dashed var(--ui-tclens-focus);
  pointer-events: none;
}
.ui-tclens__axis {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tclens-muted);
}
.ui-tclens__legend {
  display: flex;
  gap: 8px;
  margin-top: 8px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tclens-muted);
}
.ui-tclens__litem {
  display: flex;
  align-items: center;
  gap: 4px;
}
.ui-tclens__ldot {
  width: 7px;
  height: 7px;
  border-radius: 2px;
}
.ui-tclens__stats {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-top: 12px;
}
.ui-tclens__big {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.ui-tclens__bigunit {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 550;
  color: var(--ui-tclens-muted);
  margin-left: 2px;
}
.ui-tclens__bignum {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tclens-muted);
}
.ui-tclens__delta {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
}
.ui-tclens__delta[data-up] {
  color: var(--ui-tclens-red);
}
.ui-tclens__delta[data-down] {
  color: var(--ui-tclens-green);
}
.ui-tclens__rows {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(90px, 1fr));
  gap: 5px;
  margin-top: 10px;
}
.ui-tclens__row {
  border: 1px solid var(--ui-tclens-border);
  border-radius: var(--jk-radius-xs, 6px);
  padding: 4px 7px;
}
.ui-tclens__k {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tclens-muted);
}
.ui-tclens__v {
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 650;
  margin-top: 1px;
}
.ui-tclens__panel {
  margin-top: 12px;
  border: 1px solid var(--ui-tclens-border);
  border-radius: var(--jk-radius-s, 8px);
  padding: 7px 10px;
}
.ui-tclens__phead {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
}
.ui-tclens__pspan {
  color: var(--ui-tclens-muted);
  font-weight: 450;
}
.ui-tclens__plabel, .ui-tclens .ui-tclens__pclose { white-space: nowrap; }
@media (max-width: 520px) { .ui-tclens__pspan { order: 1; flex-basis: 100%; } }
.ui-tclens .ui-tclens__pclose {
  margin-left: auto;
  border: 0;
  background: transparent;
  color: var(--ui-tclens-muted);
  font-size: var(--jk-text-caption, 11px);
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 5px;
}
.ui-tclens .ui-tclens__pclose:hover {
  color: var(--ui-tclens-ink);
  background: color-mix(in srgb, var(--ui-tclens-muted) 12%, transparent);
}
.ui-tclens__expl {
  margin-top: 6px;
  font-size: var(--jk-text-caption, 11px);
  line-height: 1.5;
  color: var(--ui-tclens-muted);
}
.ui-tclens__expl b {
  color: var(--ui-tclens-ink);
  font-weight: 600;
}
`;

export type ToolStatsProps = {
  calls: ToolCall[];
  slowAfter?: number;
  title?: string;
  subtitle?: string;
  agent?: string;
  start?: number;
  end?: number;
  previousP95?: number;
  notes?: ToolCallNote[];
  explain?: ((w: ToolCallWindow) => string | null) | null;
  intro?: { from: number; to: number };
  ranges?: ToolCallRange[];
  range?: string;
  onRangeChange?: (id: string) => void;
  timeZone?: string;
  labels?: Partial<ToolStatsLabels>;
  className?: string;
};

function moveChoice(event: KeyboardEvent<HTMLElement>) {
  const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')];
  const at = tabs.indexOf(event.target as HTMLElement);
  const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: tabs.length - 1 }[event.key];
  if (at < 0 || to === undefined) return;
  event.preventDefault();
  const next = tabs[(to + tabs.length) % tabs.length];
  next.focus();
  next.click();
}

export function ToolStats({
  calls,
  slowAfter = 500,
  title: heading,
  subtitle,
  agent,
  start: startProp,
  end: endProp,
  previousP95,
  notes,
  explain,
  intro,
  ranges: rangesProp,
  range: rangeProp,
  onRangeChange,
  timeZone,
  labels,
  className,
}: ToolStatsProps) {
  const words = { ...LABELS, ...labels };
  const title = heading ?? words.title;
  const ranges = rangesProp ?? (["24h", "7d", "30d"] as const).map((id) => ({ id, label: words.ranges[id] }));
  const tz =
    timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const sorted = useMemo(
    () => [...calls].sort((a, b) => a.t - b.t),
    [calls],
  );
  const [picked, setPicked] = useState<string | null>(null);
  const lastCall = sorted.length > 0 ? sorted[sorted.length - 1].t : Date.now();
  const viewEnd = endProp ?? lastCall;
  const pickedMs = TCLENS_RANGE_MS[rangeProp ?? picked ?? ""];
  const viewStart =
    startProp !== undefined && endProp !== undefined
      ? startProp
      : pickedMs !== undefined
        ? viewEnd - pickedMs
        : (startProp ?? sorted[0]?.t ?? viewEnd - 86_400_000);
  const view = useMemo(() => ({ start: viewStart, end: viewEnd }), [viewStart, viewEnd]);
  const [win, setWin] = useState<{ from: number; to: number } | null>(
    null,
  );
  const [drag, setDrag] = useState<{ a: number; b: number } | null>(null);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    if (!firedRef.current && intro && sorted.length > 0) {
      firedRef.current = true;
      setWin(intro);
    }
  }, [intro, sorted.length]);

  const span = view.end - view.start || 1;
  const rangeId =
    rangeProp ??
    picked ??
    ranges.reduce<ToolCallRange | undefined>(
      (best, r) =>
        !best || Math.abs((TCLENS_RANGE_MS[r.id] ?? 0) - span) < Math.abs((TCLENS_RANGE_MS[best.id] ?? 0) - span)
          ? r
          : best,
      undefined,
    )?.id;

  const pickRange = (id: string) => {
    setPicked(id);
    setWin(null);
    onRangeChange?.(id);
  };

  const inView = useMemo(
    () => sorted.filter((c) => c.t >= view.start && c.t <= view.end),
    [sorted, view],
  );
  const maxMs = inView.reduce((max, c) => Math.max(max, c.ms), 1);
  const mss = useMemo(
    () => inView.map((c) => c.ms).sort((a, b) => a - b),
    [inView],
  );
  const p50 = tclensP(mss, 0.5);
  const p95 = tclensP(mss, 0.95);
  const usualP95 = previousP95 ?? p95;
  const errors = inView.filter((c) => tclensOutcome(c, slowAfter) === "error")
    .length;

  const xToT = (clientX: number) => {
    const rect = chartRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return view.start;
    return (
      view.start +
      Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * span
    );
  };

  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    const t = xToT(e.clientX);
    setDrag({ a: t, b: t });
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    setDrag({ a: drag.a, b: xToT(e.clientX) });
  };
  const onUp = () => {
    if (!drag) return;
    const a = Math.min(drag.a, drag.b);
    const b = Math.max(drag.a, drag.b);
    setDrag(null);
    if (b - a < span * 0.005) {
      setWin(null);
      return;
    }
    setWin({ from: a, to: b });
  };

  const moveWindow = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && win) {
      setWin(null);
      return;
    }
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const by = (e.key === "ArrowRight" ? 1 : -1) * span * 0.05;
    if (!win) {
      setWin({ from: view.end - span * 0.1, to: view.end });
    } else if (e.shiftKey) {
      setWin({ from: win.from, to: Math.min(view.end, Math.max(win.from + span * 0.05, win.to + by)) });
    } else {
      const shift = Math.min(view.end - win.to, Math.max(view.start - win.from, by));
      setWin({ from: win.from + shift, to: win.to + shift });
    }
  };

  const winCalls = win ? sorted.filter((c) => c.t >= win.from && c.t <= win.to) : [];
  const winMs = winCalls.map((c) => c.ms).sort((a, b) => a - b);
  const winData: ToolCallWindow | null = win
    ? {
        from: win.from,
        to: win.to,
        calls: winCalls,
        p50: tclensP(winMs, 0.5),
        p95: tclensP(winMs, 0.95),
        usualP95,
        errors: winCalls.filter((c) => tclensOutcome(c, slowAfter) === "error").length,
      }
    : null;

  const dragBox = drag
    ? {
        left: `${(Math.min(drag.a, drag.b) - view.start) / span * 100}%`,
        width: `${Math.abs(drag.b - drag.a) / span * 100}%`,
      }
    : null;
  const selBox = win
    ? {
        left: `${(win.from - view.start) / span * 100}%`,
        width: `${(win.to - win.from) / span * 100}%`,
      }
    : null;
  const delta =
    winData && winData.calls.length > 0 && usualP95 > 0
      ? Math.round(((winData.p95 - usualP95) / usualP95) * 100)
      : null;
  const note = win
    ? notes?.find(
        (n) =>
          Math.min(n.to, win.to) - Math.max(n.from, win.from) >=
          (win.to - win.from) * 0.6,
      )
    : undefined;
  const expl = winData ? (explain?.(winData) || note?.text || null) : null;
  const ticks = Array.from({ length: 5 }, (_, i) => view.start + (span * i) / 4);
  const markPx = agent ? tclensPixelRows(agent, 4) : null;

  return (
    <div className={cn("ui-tclens", className)}>
      <style href="ui-tclens" precedence="default">{TCLENS_CSS}</style>
      <div className="ui-tclens__head">
        {markPx && (
          <div className="ui-tclens__mark" aria-hidden="true">
            {markPx.map((on, i) => (
              <span key={i} className="ui-tclens__px" style={{ opacity: on ? 1 : 0.12 }} />
            ))}
          </div>
        )}
        <div className="ui-tclens__titles">
          <div className="ui-tclens__title">{title}</div>
          {subtitle && <div className="ui-tclens__sub">{subtitle}</div>}
        </div>
        <div className="ui-tclens__ranges" role="tablist" onKeyDown={moveChoice} aria-label={words.range}>
          {ranges.map((r) => (
            <button
              key={r.id}
              type="button"
              role="tab"
              aria-selected={r.id === rangeId}
              tabIndex={r.id === rangeId ? 0 : -1}
              className="ui-tclens__range"
              data-sel={r.id === rangeId ? "" : undefined}
              onClick={() => pickRange(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      <div
        ref={chartRef}
        className="ui-tclens__chart"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => setDrag(null)}
        onKeyDown={moveWindow}
        tabIndex={0}
        role="group"
        aria-label={words.chart(title)}
      >
        {inView.map((c, i) => {
          const tone = TCLENS_TONE[tclensOutcome(c, slowAfter)] ?? TCLENS_TONE.ok;
          return (
            <span
              key={i}
              className="ui-tclens__bar"
              style={{
                left: `calc((100% - 3px) * ${(c.t - view.start) / span})`,
                height: `${Math.max(2, (c.ms / maxMs) * 100)}%`,
                background: tone,
                opacity: win && (c.t < win.from || c.t > win.to) ? 0.35 : 1,
              }}
            />
          );
        })}
        {selBox && <div className="ui-tclens__sel" style={selBox} />}
        {dragBox && <div className="ui-tclens__drag" style={dragBox} />}
      </div>
      <div className="ui-tclens__axis">
        {ticks.map((t, i) => (
          <span key={i}>{tclensFmt(t, tz, span, words.locale)}</span>
        ))}
      </div>
      <div className="ui-tclens__legend">
        {(["ok", "slow", "error", "denied"] as const).map((k) => (
          <span key={k} className="ui-tclens__litem">
            <span className="ui-tclens__ldot" style={{ background: TCLENS_TONE[k] }} />
            {words.outcome[k]}
          </span>
        ))}
      </div>
      {winData && (
        <div className="ui-tclens__stats">
          <span className="ui-tclens__big">{words.time(winData.p95)}</span>
          <span className="ui-tclens__bigunit">{words.p95}</span>
          {delta !== null && (
            <span
              className="ui-tclens__delta"
              data-up={delta > 0 ? "" : undefined}
              data-down={delta < 0 ? "" : undefined}
            >
              {words.change(delta)}
            </span>
          )}
        </div>
      )}
      <div className="ui-tclens__rows">
        <div className="ui-tclens__row">
          <div className="ui-tclens__k">{words.calls}</div>
          <div className="ui-tclens__v">{inView.length}</div>
        </div>
        <div className="ui-tclens__row">
          <div className="ui-tclens__k">{words.p50}</div>
          <div className="ui-tclens__v">{words.time(p50)}</div>
        </div>
        <div className="ui-tclens__row">
          <div className="ui-tclens__k">{words.p95}</div>
          <div className="ui-tclens__v">{words.time(p95)}</div>
        </div>
        <div className="ui-tclens__row">
          <div className="ui-tclens__k">{words.errors}</div>
          <div className="ui-tclens__v">{errors}</div>
        </div>
      </div>
      {winData && (
        <div className="ui-tclens__panel">
          <div className="ui-tclens__phead">
            <span className="ui-tclens__plabel">{words.selected}</span>
            <span className="ui-tclens__pspan">
              {tclensStamp(winData.from, tz, words.locale)} – {tclensStamp(winData.to, tz, words.locale)}
            </span>
            <button
              type="button"
              className="ui-tclens__pclose"
              onClick={() => setWin(null)}
            >
              {words.close}
            </button>
          </div>
          <div className="ui-tclens__expl">
            {expl ??
              words.summary(words.time(winData.p95), winData.calls.length, winData.errors)}
          </div>
        </div>
      )}
    </div>
  );
}
