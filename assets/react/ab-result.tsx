"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/* ------------------------------------------------------------------- types */

/** Status tag colors, shared with the other cards. */
export type ExperimentTone = "red" | "amber" | "green" | "blue" | "violet" | "gray";

export type ExperimentMetric = {
  id: string;
  label: string;
  /** Formats the rolling value, e.g. `(n) => `${n.toFixed(1)}%``. */
  format?: (value: number) => string;
  /** Marks the smallest value as best instead of the largest. */
  lowerIsBetter?: boolean;
};

export type ExperimentVariant = {
  id: string;
  /** Short letter shown in the badge, e.g. "A". */
  key: string;
  name: string;
  /** One number per metric id. */
  values: Record<string, number>;
  control?: boolean;
  visitors?: number;
  /** Confidence per metric id, e.g. `{ conversion: 96 }`. */
  confidence?: Record<string, number>;
  /** Bar color override. */
  color?: string;
};

export type ExperimentAction = {
  label: string | ((variant: ExperimentVariant) => string);
  onClick: (variant: ExperimentVariant) => void;
};

export type AbResultProps = {
  title: string;
  variants: ExperimentVariant[];
  metrics: ExperimentMetric[];
  metric?: string;
  defaultMetric?: string;
  onMetricChange?: (id: string) => void;
  winner?: string | null;
  defaultWinner?: string | null;
  onWinnerChange?: (id: string | null) => void;
  status?: { label: string; tone?: ExperimentTone };
  note?: string;
  action?: ExperimentAction;
  hint?: ReactNode;
  trigger?: "hover" | "click";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<AbResultLabels>;
  className?: string;
};

/* ----------------------------------------------------------------- helpers */

const BAR_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Eases a number toward its target whenever the target changes. */
function useRollingNumber(target: number, duration = 550): number {
  const [display, setDisplay] = useState(target);
  const displayRef = useRef(target);

  useEffect(() => {
    displayRef.current = display;
  }, [display]);

  useEffect(() => {
    if (prefersReducedMotion() || displayRef.current === target) {
      setDisplay(target);
      return;
    }
    const from = displayRef.current;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (target - from) * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return display;
}

/** One variant row's animated value plus its bar share of the group. */
function VariantValue({
  variant,
  metric,
  share,
  color,
  isWinner,
}: {
  variant: ExperimentVariant;
  metric: ExperimentMetric;
  share: number;
  color: string;
  isWinner: boolean;
}) {
  const raw = variant.values[metric.id];
  const shown = useRollingNumber(raw ?? 0);
  const text = raw === undefined ? "–" : metric.format ? metric.format(shown) : shown.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return (
    <span className="ui-ec__value">
      <span className="ui-ec__number">{text}</span>
      <span className="ui-ec__bar" aria-hidden>
        <span
          className="ui-ec__bar-fill"
          data-best={isWinner || undefined}
          style={{ width: `${Math.round(share * 100)}%`, background: variant.color ?? color }}
        />
      </span>
    </span>
  );
}

/* ------------------------------------------------------------- experiment */

/** Every text the component writes itself. */
export type AbResultLabels = {
  control: string;
  winner: string;
  visitors: (n: number) => string;
  confidence: (percent: number) => string;
  metric: string;
  expand: string;
  collapse: string;
};

const LABELS: AbResultLabels = {
  control: "Control",
  winner: "Winner:",
  visitors: (n) => `${n.toLocaleString("en-US")} visitors`,
  confidence: (percent) => `${percent}% confidence`,
  metric: "Metric",
  expand: "Expand experiment",
  collapse: "Collapse experiment",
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

export function AbResult({
  title,
  variants,
  metrics,
  metric: metricProp,
  defaultMetric,
  onMetricChange,
  winner: winnerProp,
  defaultWinner = null,
  onWinnerChange,
  status,
  note,
  action,
  hint = "Pick a winner",
  trigger = "hover",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels,
  className,
}: AbResultProps) {
  const [innerMetric, setInnerMetric] = useState(defaultMetric ?? metrics[0]?.id ?? "");
  const [innerWinner, setInnerWinner] = useState<string | null>(defaultWinner);
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const [hovered, setHovered] = useState<string | null>(null);
  const leaveTimer = useRef<number | null>(null);
  const openedByHover = useRef(false);

  const words = { ...LABELS, ...labels };
  const metricId = metricProp ?? innerMetric;
  const metric = metrics.find((m) => m.id === metricId) ?? metrics[0];
  const winnerId = winnerProp === undefined ? innerWinner : winnerProp;

  const open = openProp ?? innerOpen;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const pickMetric = (id: string) => {
    if (metricProp === undefined) setInnerMetric(id);
    onMetricChange?.(id);
  };

  const pickWinner = (variant: ExperimentVariant) => {
    const next = winnerId === variant.id ? null : variant.id;
    if (winnerProp === undefined) setInnerWinner(next);
    onWinnerChange?.(next);
  };

  const max = useMemo(() => {
    const values = variants.map((v) => Math.abs(v.values[metric?.id ?? ""] ?? 0));
    return Math.max(...values, 1e-9);
  }, [variants, metric]);

  const bestId = useMemo(() => {
    const measured = variants.filter((v) => metric !== undefined && v.values[metric.id] !== undefined);
    if (!metric || measured.length < 2) return null;
    let best = measured[0];
    for (const v of measured) {
      const a = v.values[metric.id];
      const b = best.values[metric.id];
      if (metric.lowerIsBetter ? a < b : a > b) best = v;
    }
    return best.id;
  }, [variants, metric]);

  const winner = variants.find((v) => v.id === winnerId) ?? null;
  const hoveredVariant = variants.find((v) => v.id === hovered) ?? null;

  function cancelLeave() {
    if (leaveTimer.current !== null) {
      window.clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }
  }

  useEffect(() => cancelLeave, []);

  if (metric === undefined) return null;

  const fixed = winnerProp !== undefined && onWinnerChange === undefined;

  return (
    <div
      className={cn("ui-ec", open && "ui-ec--open", className)}
      data-open={open || undefined}
      onMouseEnter={() => {
        if (trigger !== "hover") return;
        cancelLeave();
        if (!open) openedByHover.current = true;
        setOpen(true);
      }}
      onMouseLeave={() => {
        if (trigger !== "hover") return;
        cancelLeave();
        leaveTimer.current = window.setTimeout(() => setOpen(false), 180);
      }}
      onFocus={() => {
        if (trigger !== "hover") return;
        cancelLeave();
        if (!open) openedByHover.current = true;
        setOpen(true);
      }}
      onBlur={(e) => {
        if (trigger !== "hover") return;
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <style href="ui-ec" precedence="default">
        {EC_CSS}
      </style>
      <div className="ui-ec__head">
        <div className="ui-ec__heading">
          <h3 className="ui-ec__title">{title}</h3>
          <div className="ui-ec__meta">
            {status ? (
              <span className="ui-ec__status" data-tone={status.tone ?? "gray"}>
                {status.label}
              </span>
            ) : null}
            {note ? <span className="ui-ec__note">{note}</span> : null}
          </div>
        </div>
        <button
          type="button"
          className="ui-ec__toggle"
          aria-expanded={open}
          aria-label={open ? words.collapse : words.expand}
          onClick={(e) => {
            const keepOpen = openedByHover.current && e.detail > 0;
            openedByHover.current = false;
            setOpen(keepOpen || !open);
          }}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={open ? "M4 10l4-4 4 4" : "M4 6l4 4 4-4"} />
          </svg>
        </button>
      </div>

      {metrics.length > 1 ? (
        <div className="ui-ec__switch" role="tablist" onKeyDown={moveChoice} aria-label={words.metric}>
          {metrics.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={m.id === metric.id}
              className="ui-ec__switch-btn"
              data-active={m.id === metric.id || undefined}
              onClick={() => pickMetric(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      ) : null}

      <ul className="ui-ec__rows">
        {variants.map((variant, i) => {
          const isWinner = winnerId === variant.id;
          return (
            <li key={variant.id}>
              <button
                type="button"
                className="ui-ec__row"
                data-winner={isWinner || undefined}
                aria-pressed={isWinner}
                aria-disabled={fixed || undefined}
                onMouseEnter={() => setHovered(variant.id)}
                onMouseLeave={() => setHovered((prev) => (prev === variant.id ? null : prev))}
                onClick={() => !fixed && pickWinner(variant)}
              >
                <span className="ui-ec__badge" aria-hidden>
                  {variant.key}
                </span>
                <span className="ui-ec__names">
                  <span className="ui-ec__name">
                    {variant.name}
                    {variant.control ? <span className="ui-ec__control">{words.control}</span> : null}
                  </span>
                  {variant.visitors !== undefined ? (
                    <span className="ui-ec__visitors">{words.visitors(variant.visitors)}</span>
                  ) : null}
                </span>
                {variant.confidence?.[metric.id] !== undefined ? (
                  <span className="ui-ec__conf" data-sure={variant.confidence[metric.id] >= 95 || undefined} title={words.confidence(variant.confidence[metric.id])}>{variant.confidence[metric.id]}%</span>
                ) : null}
                <VariantValue
                  variant={variant}
                  metric={metric}
                  share={Math.abs(variant.values[metric.id] ?? 0) / max}
                  color={BAR_COLORS[i % BAR_COLORS.length]}
                  isWinner={bestId === variant.id}
                />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="ui-ec__tray" data-open={open || undefined} inert={!open}>
        <div className="ui-ec__tray-inner">
          {winner && action ? (
            <div className="ui-ec__winner">
              <span className="ui-ec__winner-label">
                {words.winner} <strong>{winner.name}</strong>
              </span>
              <button type="button" className="ui-ec__ship" onClick={() => action.onClick(winner)}>
                {typeof action.label === "function" ? action.label(winner) : action.label}
              </button>
            </div>
          ) : winner ? (
            <span className="ui-ec__winner-label">
              {words.winner} <strong>{winner.name}</strong>
            </span>
          ) : hoveredVariant ? (
            <span className="ui-ec__hint">
              {hoveredVariant.name}
              {hoveredVariant.confidence?.[metric.id] !== undefined ? ` · ${words.confidence(hoveredVariant.confidence[metric.id])}` : ""}
            </span>
          ) : (
            <span className="ui-ec__hint">{hint}</span>
          )}
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- css */

const EC_CSS = `
.ui-ec, .ui-ec * { box-sizing: border-box; }
:where(.ui-ec :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ec {
  width: 100%;
  --ui-ec-surface: var(--jk-surface, #ffffff);
  --ui-ec-soft: var(--jk-fill, #f4f4f5);
  --ui-ec-border: var(--jk-line-strong, #e4e4e7);
  --ui-ec-ink: var(--jk-ink, #18181b);
  --ui-ec-muted: var(--jk-sub, #71717a);
  --ui-ec-focus: var(--jk-focus, #2563eb);
  --ui-ec-blue: var(--jk-blue, #2563eb);
  --ui-ec-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-ec-green: var(--jk-green-text, #15803d);
  --ui-ec-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-ec-amber: var(--jk-warm-text, #b45309);
  --ui-ec-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-ec-red: var(--jk-red-text, #c81e1e);
  --ui-ec-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-ec-primary: var(--jk-primary, #18181b);
  --ui-ec-on-primary: var(--jk-on-primary, #ffffff);
  --ui-ec-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-ec-chip: var(--jk-surface, #ffffff);
  --ui-ec-tint: var(--jk-primary-tint, #e6f8e8);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ec {
  --ui-ec-surface: var(--jk-surface, #18181b);
  --ui-ec-soft: var(--jk-fill, #27272a);
  --ui-ec-border: var(--jk-line-strong, #3f3f46);
  --ui-ec-ink: var(--jk-ink, #fafafa);
  --ui-ec-muted: var(--jk-sub, #a1a1aa);
  --ui-ec-focus: var(--jk-focus, #60a5fa);
  --ui-ec-blue: var(--jk-blue, #60a5fa);
  --ui-ec-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-ec-green: var(--jk-green-text, #4ade80);
  --ui-ec-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-ec-amber: var(--jk-warm-text, #fbbf24);
  --ui-ec-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-ec-red: var(--jk-red-text, #f87171);
  --ui-ec-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-ec-primary: var(--jk-primary, #fafafa);
  --ui-ec-on-primary: var(--jk-on-primary, #18181b);
  --ui-ec-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-ec-chip: var(--jk-surface, #3f3f46);
  --ui-ec-tint: var(--jk-primary-tint, #233025);
}
.ui-ec {
  background: var(--ui-ec-surface);
  color: var(--ui-ec-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  border: 1px solid var(--ui-ec-border);
  border-radius: var(--jk-radius-l, 12px);
  overflow: hidden;
}
.ui-ec__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px 7px;
}
.ui-ec__title { margin: 0; font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-ec__meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 5px; }
.ui-ec__status {
  display: inline-block;
  padding: 1px 7px;
  border-radius: var(--jk-radius-pill, 999px);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
}
.ui-ec__status[data-tone="red"] { background: var(--ui-ec-red-tint); color: var(--ui-ec-red); }
.ui-ec__status[data-tone="amber"] { background: var(--ui-ec-amber-tint); color: var(--ui-ec-amber); }
.ui-ec__status[data-tone="green"] { background: var(--ui-ec-green-tint); color: var(--ui-ec-green); }
.ui-ec__status[data-tone="blue"] { background: var(--ui-ec-blue-tint); color: var(--ui-ec-blue); }
.ui-ec__status[data-tone="violet"] { background: color-mix(in srgb, mediumpurple 20%, transparent); color: var(--ui-ec-ink); }
.ui-ec__status[data-tone="gray"] { background: color-mix(in srgb, var(--ui-ec-muted) 12%, transparent); color: var(--ui-ec-muted); }
.ui-ec__note { font-size: var(--jk-text-caption, 11px); color: var(--ui-ec-muted); }
.ui-ec .ui-ec__toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: var(--ui-ec-muted);
  background: none;
  border: 1px solid var(--ui-ec-border);
  border-radius: var(--jk-radius-xs, 6px);
  cursor: pointer;
}
.ui-ec .ui-ec__toggle:hover { color: var(--ui-ec-ink); border-color: var(--ui-ec-ink); }
.ui-ec__switch {
  display: inline-flex;
  gap: 2px;
  margin: 0 16px 10px;
  padding: 2px;
  background: var(--ui-ec-track);
  border: 0;
  border-radius: var(--jk-radius-s, 8px);
}
.ui-ec .ui-ec__switch-btn {
  padding: 0 8px;
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-ec-muted);
  background: transparent;
  border: 0;
  border-radius: var(--jk-radius-xs, 6px);
  cursor: pointer; min-height: 24px; font-weight: 600;
}
.ui-ec .ui-ec__switch-btn[data-active] {
  color: var(--ui-ec-ink);
  font-weight: 600;
  background: var(--ui-ec-chip);
  box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent;
}
.ui-ec__rows { list-style: none; margin: 0; padding: 0 7px 6px; }
.ui-ec .ui-ec__row {
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr) auto minmax(90px, 150px);
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 7px;
  font: inherit;
  color: inherit;
  text-align: left;
  background: none;
  border: 0;
  border-radius: var(--jk-radius, 10px);
  cursor: pointer;
}
.ui-ec .ui-ec__row[aria-disabled] { cursor: default; }
.ui-ec .ui-ec__row:not([aria-disabled]):hover { background: var(--ui-ec-soft); }
.ui-ec .ui-ec__row[data-winner] { background: color-mix(in srgb, var(--ui-ec-primary) 7%, transparent); }
.ui-ec .ui-ec__row[data-winner]:not([aria-disabled]):hover { background: color-mix(in srgb, var(--ui-ec-primary) 10%, transparent); }
.ui-ec .ui-ec__row:focus-visible { outline: 2px solid var(--ui-ec-focus); outline-offset: -2px; }
.ui-ec__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 700;
  color: var(--ui-ec-ink);
  background: var(--ui-ec-soft);
  border: 1px solid var(--ui-ec-border);
  border-radius: var(--jk-radius-xs, 6px);
}
.ui-ec .ui-ec__row[data-winner] .ui-ec__badge { color: var(--ui-ec-focus); border-color: transparent; background: var(--ui-ec-tint); }
.ui-ec__names { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.ui-ec__name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 500;
  flex-wrap: wrap;
  overflow-wrap: break-word;
}
.ui-ec__control {
  white-space: nowrap;
  padding: 0 6px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-ec-muted);
  border: 1px solid var(--ui-ec-border);
  border-radius: var(--jk-radius-pill, 999px);
}
.ui-ec__visitors { font-size: var(--jk-text-caption, 11px); color: var(--ui-ec-muted); }
.ui-ec__conf {
  padding: 1px 6px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-ec-muted);
  background: var(--ui-ec-soft);
  border-radius: var(--jk-radius-pill, 999px);
  font-variant-numeric: tabular-nums;
}
.ui-ec__conf[data-sure] { color: var(--ui-ec-green); background: var(--ui-ec-green-tint); }
.ui-ec__value { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.ui-ec__number { white-space: nowrap; font-size: var(--jk-text-small, 12.5px); font-weight: 600; font-variant-numeric: tabular-nums; }
.ui-ec__bar {
  width: 100%;
  min-width: 90px;
  height: 5px;
  background: var(--ui-ec-soft);
  border-radius: var(--jk-radius-pill, 999px);
  overflow: hidden;
}
.ui-ec__bar-fill { display: block; height: 100%; border-radius: var(--jk-radius-pill, 999px); transition: width 0.4s ease; }
.ui-ec__bar-fill[data-best] { box-shadow: inset 0 0 0 1px rgb(0 0 0 / 18%); }
.ui-ec__tray {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.25s ease;
}
.ui-ec__tray[data-open] { grid-template-rows: 1fr; }
.ui-ec__tray-inner { overflow: hidden; }
.ui-ec__tray-inner > * {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 6px 16px 12px;
}
.ui-ec__winner { flex-wrap: wrap; }
.ui-ec__winner-label { font-size: var(--jk-text-caption, 11px); color: var(--ui-ec-muted); }
.ui-ec__winner-label strong { color: var(--ui-ec-ink); }
.ui-ec__hint { font-size: var(--jk-text-caption, 11px); color: var(--ui-ec-muted); }
.ui-ec .ui-ec__ship {
  min-height: 24px; padding: 0 10px;
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-ec-on-primary);
  background: var(--ui-ec-primary);
  border: 0;
  border-radius: var(--jk-radius-xs, 6px);
  cursor: pointer; border-color: var(--ui-ec-primary);
}
.ui-ec .ui-ec__ship:hover { opacity: 0.85; }
@media (max-width: 560px) {
  .ui-ec .ui-ec__row { grid-template-columns: 26px minmax(0, 1fr) auto; }
  .ui-ec__value { grid-column: 2 / -1; flex-direction: row; align-items: center; gap: 8px; }
  .ui-ec__bar { order: -1; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-ec__tray, .ui-ec__bar-fill { transition: none; }
}
`;
