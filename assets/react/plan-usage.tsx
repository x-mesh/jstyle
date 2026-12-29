"use client";

import { useState } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** One slice of the credits bar. */
export type UsageSlice = {
  label: string;
  value: number;
  /** Slice color; a shade of the accent by default. */
  color?: string;
};

/** A thin meter below the main one, e.g. seats or storage. */
export type UsageLimit = {
  label: string;
  used: number;
  /** Null or omitted for unlimited – shown as "of ∞" on a striped track. */
  total?: number | null;
  unit?: string;
  /** Fraction digits for the numbers. @default 0 */
  decimals?: number;
};

/** One day in the sparkline; null for days still to come. */
export type UsageDay = {
  label: string;
  value: number | null;
};

export type PlanUsageProps = {
  /** Credits included in the plan – the bar's full width. */
  total: number;
  /** What the credits went into in the shown period. */
  used: UsageSlice[];
  /** Thin meters below, e.g. seats and storage. */
  limits?: UsageLimit[];
  /** Options of the period switch; no switch when left out. */
  periods?: { id: string; label: string }[];
  /** Controlled period id – pass the matching used, limits and daily. */
  period?: string;
  /** Starting period when uncontrolled; defaults to the first option. */
  defaultPeriod?: string;
  /** Called when a period is picked. */
  onPeriodChange?: (id: string) => void;
  /** When the credits reset – shown as "Resets in 9 days". */
  resetAt?: Date | string | number;
  /** Usage per day for the sparkline; null days are flat stubs. */
  daily?: UsageDay[];
  /** Shows the button; called with the current state. */
  onUpgrade?: (state: "ok" | "warn" | "limit") => void;
  /** Plan name in front of the reset date. */
  plan?: string;
  /** Share (0–1) from which the meter and the limits warn. @default 0.8 */
  warnAt?: number;
  labels?: Partial<PlanUsageLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type PlanUsageLabels = {
  title: string;
  of: (total: string) => string;
  usage: (used: string, total: string) => string;
  period: string;
  resets: (days: number, date: Date) => string;
  upgrade: string;
  topUp: string;
};

const LABELS: PlanUsageLabels = {
  title: "Usage",
  of: (total) => `of ${total} credits`,
  usage: (used, total) => `${used} of ${total} credits`,
  period: "Period",
  resets: (days, date) => `Resets in ${days} ${days === 1 ? "day" : "days"} · ${date.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}`,
  upgrade: "Upgrade",
  topUp: "Add credits",
};

const num = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });

/** Accent shades, then grays; a label keeps its shade by index. */
const SLICE_COLORS = [
  "var(--ui-um-a1)",
  "var(--ui-um-a2)",
  "var(--ui-um-a3)",
  "var(--ui-um-a4)",
  "var(--ui-um-g1)",
  "var(--ui-um-g2)",
  "var(--ui-um-g3)",
];

const sliceColor = (s: UsageSlice, i: number) =>
  s.color ?? SLICE_COLORS[i % SLICE_COLORS.length];

const msOf = (at: Date | string | number) =>
  at instanceof Date ? at.getTime() : typeof at === "number" ? at : Date.parse(at);

/** Whole days until the reset, at least 0; null when unset or past. */
const daysUntil = (at?: Date | string | number): number | null => {
  if (at == null) return null;
  const t = msOf(at);
  if (Number.isNaN(t)) return null;
  const d = Math.ceil((t - Date.now()) / 86_400_000);
  return d > 0 ? d : null;
};

const SPARK_H = 36;

const CSS = `
.ui-um, .ui-um * { box-sizing: border-box; }
:where(.ui-um :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-um {
  width: 100%;
  --ui-um-surface: var(--jk-surface, #ffffff);
  --ui-um-border: var(--jk-line-strong, #e4e4e7);
  --ui-um-ink: var(--jk-ink, #18181b);
  --ui-um-muted: var(--jk-sub, #71717a);
  --ui-um-primary: var(--jk-primary, #18181b);
  --ui-um-on-primary: var(--jk-on-primary, #ffffff);
  --ui-um-blue: var(--jk-blue, #2563eb);
  --ui-um-amber: var(--jk-warm-text, #b45309);
  --ui-um-amber-fill: var(--jk-yellow, #f9b000);
  --ui-um-red: var(--jk-red-text, #c81e1e);
  --ui-um-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-um {
  --ui-um-surface: var(--jk-surface, #18181b);
  --ui-um-border: var(--jk-line-strong, #3f3f46);
  --ui-um-ink: var(--jk-ink, #fafafa);
  --ui-um-muted: var(--jk-sub, #a1a1aa);
  --ui-um-primary: var(--jk-primary, #fafafa);
  --ui-um-on-primary: var(--jk-on-primary, #18181b);
  --ui-um-blue: var(--jk-blue, #60a5fa);
  --ui-um-amber: var(--jk-warm-text, #fbbf24);
  --ui-um-amber-fill: var(--jk-yellow, #f9b000);
  --ui-um-red: var(--jk-red-text, #f87171);
  --ui-um-red-fill: var(--jk-red, #f44712);
}
.ui-um {
--ui-um-a1: color-mix(in oklch, var(--ui-um-blue) 100%, transparent);
--ui-um-a2: color-mix(in srgb, var(--ui-um-blue) 58%, var(--ui-um-surface));
--ui-um-a3: var(--jk-teal, #0e8274);
--ui-um-a4: var(--jk-yellow, #f9b000);
--ui-um-g1: color-mix(in srgb, var(--ui-um-muted) 50%, var(--ui-um-surface));
--ui-um-g2: color-mix(in srgb, var(--ui-um-muted) 70%, var(--ui-um-surface));
--ui-um-g3: color-mix(in srgb, var(--ui-um-muted) 90%, var(--ui-um-surface));
border: 1px solid var(--ui-um-border);
border-radius: var(--jk-radius-l, 12px);
background: var(--ui-um-surface);
color: var(--ui-um-ink);
padding: 12px 12px;
display: grid;
gap: 10px;
}
.ui-um__head {
display: flex;
align-items: baseline;
justify-content: space-between;
gap: 8px;
flex-wrap: wrap;
}
.ui-um__title {
margin: 0;
font-size: var(--jk-text-ui, 13.5px);
font-weight: 700;
}
.ui-um__plan {
font-size: var(--jk-text-caption, 11px);
color: var(--ui-um-muted);
}
.ui-um__periods {
display: inline-flex;
gap: 2px;
border: 1px solid var(--ui-um-border);
border-radius: var(--jk-radius-s, 8px);
padding: 2px;
}
.ui-um .ui-um__period {
appearance: none;
border: 0;
border-radius: var(--jk-radius-xs, 6px);
background: transparent;
color: var(--ui-um-muted);
font: inherit;
font-size: var(--jk-text-small, 12.5px);
padding: 3px 8px;
cursor: pointer;
}
.ui-um .ui-um__period[aria-pressed="true"] {
background: var(--ui-um-border);
color: var(--ui-um-ink);
}
.ui-um__main {
display: grid;
gap: 5px;
}
.ui-um__bar {
display: flex;
height: 10px;
border-radius: var(--jk-radius-pill, 999px);
background: var(--ui-um-border);
overflow: hidden;
}
.ui-um__seg {
height: 100%;
}
.ui-um__nums {
display: flex;
align-items: baseline;
gap: 5px;
flex-wrap: wrap;
}
.ui-um__used {
font-size: 17px;
font-weight: 700;
font-variant-numeric: tabular-nums;
letter-spacing: -0.02em;
}
.ui-um__of {
font-size: var(--jk-text-small, 12.5px);
color: var(--ui-um-muted);
font-variant-numeric: tabular-nums;
}
.ui-um__pct {
margin-left: auto;
font-size: var(--jk-text-small, 12.5px);
font-weight: 600;
font-variant-numeric: tabular-nums;
color: var(--ui-um-muted);
}
.ui-um[data-state="warn"] .ui-um__pct,
.ui-um[data-state="warn"] .ui-um__used {
color: var(--ui-um-amber);
}
.ui-um[data-state="limit"] .ui-um__pct,
.ui-um[data-state="limit"] .ui-um__used {
color: var(--ui-um-red);
}
.ui-um__legend {
display: flex;
flex-wrap: wrap;
gap: 4px 10px;
margin: 2px 0;
padding: 0 0;
list-style: none;
font-size: var(--jk-text-caption, 11px);
color: var(--ui-um-muted);
}
.ui-um__legend li {
display: inline-flex;
align-items: center;
gap: 4px;
}
.ui-um__legend b {
color: var(--ui-um-ink);
font-weight: 600;
font-variant-numeric: tabular-nums;
}
.ui-um__swatch {
width: 8px;
height: 8px;
border-radius: 2px;
}
.ui-um__reset {
font-size: var(--jk-text-caption, 11px);
color: var(--ui-um-muted);
}
.ui-um__spark {
display: flex;
align-items: flex-end;
gap: 2px;
height: 30px;
}
.ui-um__sparkbar {
flex: 1;
border-radius: 2px 2px 0 0;
background: var(--ui-um-blue);
opacity: 0.8;
min-height: 3px;
}
.ui-um__sparkbar[data-stub="true"] {
background: var(--ui-um-border);
opacity: 1;
}
.ui-um__limits {
display: grid;
gap: 8px;
border-top: 1px solid var(--ui-um-border);
padding-top: 12px;
}
.ui-um__limit {
display: grid;
grid-template-columns: minmax(72px, 28%) 1fr auto;
align-items: center;
gap: 8px;
font-size: var(--jk-text-small, 12.5px);
}
.ui-um__limit-label {
color: var(--ui-um-muted);
}
.ui-um__limit-track {
height: 6px;
border-radius: var(--jk-radius-pill, 999px);
background: var(--ui-um-border);
overflow: hidden;
}
.ui-um__limit-fill {
display: block;
height: 100%;
border-radius: inherit;
background: var(--ui-um-blue);
}
.ui-um__limit[data-state="warn"] .ui-um__limit-fill {
background: var(--ui-um-amber-fill);
}
.ui-um__limit[data-state="limit"] .ui-um__limit-fill {
background: var(--ui-um-red-fill);
}
.ui-um__limit[data-unlimited="true"] .ui-um__limit-track {
background: repeating-linear-gradient(
-45deg,
var(--ui-um-border) 0 4px,
transparent 4px 8px
);
}
.ui-um__limit-val {
font-variant-numeric: tabular-nums;
color: var(--ui-um-muted);
white-space: nowrap;
}
.ui-um__foot {
display: flex;
justify-content: flex-end;
}
.ui-um .ui-um__btn {
appearance: none;
border: 1px solid var(--ui-um-border);
border-radius: calc(var(--jk-radius-l, 12px) - 4px);
background: var(--ui-um-surface);
color: var(--ui-um-ink);
font: inherit;
font-size: var(--jk-text-small, 12.5px);
font-weight: 600;
min-height: 24px; padding: 0 10px;
cursor: pointer;
}
.ui-um .ui-um__btn:hover {
border-color: var(--ui-um-blue);
color: var(--ui-um-blue);
}
.ui-um .ui-um__btn[data-state="warn"],
.ui-um .ui-um__btn[data-state="limit"] {
border-color: transparent;
background: var(--ui-um-primary);
color: var(--ui-um-on-primary);
}
`;

export function PlanUsage({
  total,
  used,
  limits = [],
  periods,
  period: periodProp,
  defaultPeriod,
  onPeriodChange,
  resetAt,
  daily = [],
  onUpgrade,
  plan,
  warnAt = 0.8,
  labels,
  className,
}: PlanUsageProps) {
  const words = { ...LABELS, ...labels };
  const [periodState, setPeriodState] = useState(
    defaultPeriod ?? periods?.[0]?.id ?? ""
  );
  const period = periodProp ?? periodState;

  const sum = used.reduce((a, s) => a + s.value, 0);
  const ratio = total > 0 ? sum / total : 0;
  const state: "ok" | "warn" | "limit" =
    ratio >= 1 ? "limit" : ratio >= warnAt ? "warn" : "ok";

  const days = daysUntil(resetAt);

  const pick = (id: string) => {
    setPeriodState(id);
    onPeriodChange?.(id);
  };

  const sparkMax = Math.max(
    ...daily.map((d) => d.value ?? 0),
    1
  );
  const stubH = 3;

  return (
    <div className={cn("ui-um", className)} data-state={state}>
      <style href="ui-um" precedence="default">{CSS}</style>
      <div className="ui-um__head">
        <div>
          <h3 className="ui-um__title">{words.title}</h3>
          {plan ? <span className="ui-um__plan">{plan}</span> : null}
        </div>
        {periods && periods.length > 0 && onPeriodChange ? (
          <div className="ui-um__periods" role="group" aria-label={words.period}>
            {periods.map((p) => (
              <button
                key={p.id}
                type="button"
                className="ui-um__period"
                aria-pressed={p.id === period}
                onClick={() => pick(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="ui-um__main">
        <div
          className="ui-um__bar"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={Math.min(sum, total)}
          aria-label={words.title}
          aria-valuetext={words.usage(num.format(sum), num.format(total))}
        >
          {used.map((s, i) => (
            <span
              key={s.label}
              className="ui-um__seg"
              style={{
                width: `${total > 0 ? Math.min(s.value / total, 1) * 100 : 0}%`,
                background: sliceColor(s, i),
              }}
              title={`${s.label}: ${num.format(s.value)}`}
            />
          ))}
        </div>
        <div className="ui-um__nums">
          <span className="ui-um__used">{num.format(sum)}</span>
          <span className="ui-um__of">{words.of(num.format(total))}</span>
          <span className="ui-um__pct">{Math.round(ratio * 100)}%</span>
        </div>
        {used.length > 0 ? (
          <ul className="ui-um__legend">
            {used.map((s, i) => (
              <li key={s.label}>
                <span className="ui-um__swatch" style={{ background: sliceColor(s, i) }} />
                {s.label}
                <b>{num.format(s.value)}</b>
              </li>
            ))}
          </ul>
        ) : null}
        {days != null ? (
          <span className="ui-um__reset">
            {words.resets(days, new Date(msOf(resetAt!)))}
          </span>
        ) : null}
      </div>
      {daily.length > 0 ? (
        <div className="ui-um__spark" aria-hidden="true">
          {daily.map((d) => (
            <span
              key={d.label}
              className="ui-um__sparkbar"
              data-stub={d.value == null ? "true" : undefined}
              title={`${d.label}: ${d.value == null ? "–" : num.format(d.value)}`}
              style={{
                height:
                  d.value == null
                    ? `${stubH}px`
                    : `${Math.max((d.value / sparkMax) * SPARK_H, stubH)}px`,
              }}
            />
          ))}
        </div>
      ) : null}
      {limits.length > 0 ? (
        <div className="ui-um__limits">
          {limits.map((l) => {
            const unbounded = l.total == null;
            const lr =
              unbounded ? 0 : l.total ? l.used / l.total : 1;
            const lState = lr >= 1 ? "limit" : lr >= warnAt ? "warn" : "ok";
            return (
              <div
                key={l.label}
                className="ui-um__limit"
                data-unlimited={unbounded ? "true" : undefined}
                data-state={lState}
              >
                <span className="ui-um__limit-label">{l.label}</span>
                <span className="ui-um__limit-track">
                  <span
                    className="ui-um__limit-fill"
                    style={{
                      width: `${Math.min(lr, 1) * 100}%`,
                    }}
                  />
                </span>
                <span className="ui-um__limit-val">
                  {(l.decimals != null
                    ? l.used.toFixed(l.decimals)
                    : num.format(l.used)
                  )}
                  {l.unit && unbounded ? ` ${l.unit}` : ""}
                  {" / "}
                  {unbounded
                    ? "∞"
                    : (l.decimals != null
                        ? (l.total as number).toFixed(l.decimals)
                        : num.format(l.total as number))}
                  {l.unit && !unbounded ? ` ${l.unit}` : ""}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}
      {onUpgrade ? (
      <div className="ui-um__foot">
        <button
          type="button"
          className="ui-um__btn"
          data-state={state}
          onClick={() => onUpgrade(state)}
        >
          {state === "ok" ? words.upgrade : words.topUp}
        </button>
      </div>
      ) : null}
    </div>
  );
}
