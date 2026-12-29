"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** One week on the chart – what was used, or what is expected to be used. */
export type ForecastPoint = {
  /** Full week label, shown in the tooltip. */
  label: string;
  /** What was used that week; present on past weeks. */
  value?: number;
  /** What is expected to be used that week. */
  forecast?: number;
  /** Inner edge of the likely range. */
  low?: number;
  /** Outer edge of the likely range. */
  high?: number;
  /** Short label on the x-axis, e.g. "Nov". */
  tick?: string;
};

/** What changed, drawn as a line from the top at that point. */
export type ForecastEvent = {
  /** Index of the point the event happened at. */
  at: number;
  label: string;
  logo?: ReactNode;
};

export type UsageOutlookProps = {
  /** The chart's name, top left. */
  title: string;
  /** One point per week; value for the past, forecast/low/high for the future. */
  points: ForecastPoint[];
  /** What changed and at which point, drawn as a marked line. */
  events?: ForecastEvent[];
  /** Periods in the switch, top right; two or more, or no switch. */
  periods?: { id: string; label: string }[];
  /** The period shown; the first by default. */
  period?: string;
  /** Called with the period picked; pass the points for it. */
  onPeriodChange?: (id: string) => void;
  /** The first number's name. @default "This week" */
  usedLabel?: string;
  /** The second number's name. @default "Forecast" */
  forecastLabel?: string;
  /** The fan's inner part in the tooltip. @default "Likely" */
  likelyLabel?: string;
  /** The fan's outer part in the tooltip. @default "Possible" */
  possibleLabel?: string;
  /** Shown after the numbers. @default "tokens" */
  unit?: string;
  /** Formats every value. @default compact, e.g. 7.4M */
  format?: (n: number) => string;
  labels?: Partial<UsageOutlookLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type UsageOutlookLabels = {
  used: string;
  forecast: string;
  likely: string;
  possible: string;
  unit: string;
  period: (title: string) => string;
};

const LABELS: UsageOutlookLabels = {
  used: "This week",
  forecast: "Forecast",
  likely: "Likely",
  possible: "Possible",
  unit: "tokens",
  period: (title) => `Chart period, ${title}`,
};

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const fmtDefault = (n: number) => compact.format(n);

const H = 190;
const PT = 28;
const PB = 26;
const PL = 10;
const PR = 10;

/** Doubling the likely range around its center gives the possible one. */
const rangeOf = (p: ForecastPoint) => {
  const mid = p.value ?? p.forecast ?? 0;
  const low = p.value != null ? mid : (p.low ?? mid);
  const high = p.value != null ? mid : (p.high ?? mid);
  return { mid, low, high, outerLow: Math.max(0, mid - 2 * (mid - low)), outerHigh: mid + 2 * (high - mid) };
};

const toPath = (pts: [number, number][]) =>
  pts
    .map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`)
    .join(" ");

const CSS = `
.ui-tf, .ui-tf * { box-sizing: border-box; }
:where(.ui-tf :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-tf {
  width: 100%;
  --ui-tf-surface: var(--jk-surface, #ffffff);
  --ui-tf-border: var(--jk-line-strong, #e4e4e7);
  --ui-tf-ink: var(--jk-ink, #18181b);
  --ui-tf-muted: var(--jk-sub, #71717a);
  --ui-tf-blue: var(--jk-blue, #2563eb);
  --ui-tf-green: var(--jk-green-text, #15803d);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-tf {
  --ui-tf-surface: var(--jk-surface, #18181b);
  --ui-tf-border: var(--jk-line-strong, #3f3f46);
  --ui-tf-ink: var(--jk-ink, #fafafa);
  --ui-tf-muted: var(--jk-sub, #a1a1aa);
  --ui-tf-blue: var(--jk-blue, #60a5fa);
  --ui-tf-green: var(--jk-green-text, #4ade80);
}
.ui-tf {
border: 1px solid var(--ui-tf-border);
border-radius: var(--jk-radius-l, 12px);
background: var(--ui-tf-surface);
color: var(--ui-tf-ink);
padding: 12px 12px;
display: grid;
gap: 8px;
}
.ui-tf__head {
display: flex;
align-items: center;
justify-content: space-between;
gap: 8px;
flex-wrap: wrap;
}
.ui-tf__title {
margin: 0;
font-size: var(--jk-text-ui, 13.5px);
font-weight: 700;
}
.ui-tf__periods {
display: inline-flex;
gap: 2px;
border: 1px solid var(--ui-tf-border);
border-radius: var(--jk-radius-s, 8px);
padding: 2px;
}
.ui-tf .ui-tf__period {
appearance: none;
border: 0;
border-radius: var(--jk-radius-xs, 6px);
background: transparent;
color: var(--ui-tf-muted);
font: inherit;
font-size: var(--jk-text-small, 12.5px);
padding: 3px 8px;
cursor: pointer;
}
.ui-tf .ui-tf__period[aria-pressed="true"] {
background: var(--ui-tf-border);
color: var(--ui-tf-ink);
}
.ui-tf__nums {
display: flex;
align-items: baseline;
gap: 12px;
flex-wrap: wrap;
}
.ui-tf__num {
display: grid;
gap: 2px;
}
.ui-tf__num-label {
font-size: var(--jk-text-caption, 11px);
color: var(--ui-tf-muted);
}
.ui-tf__num-value {
font-size: 17px;
font-weight: 650;
font-variant-numeric: tabular-nums;
}
.ui-tf__num-value small {
font-size: var(--jk-text-small, 12.5px);
font-weight: 400;
color: var(--ui-tf-muted);
margin-left: 3px;
}
.ui-tf__delta {
font-size: var(--jk-text-small, 12.5px);
font-weight: 600;
}
.ui-tf__delta[data-dir="up"] {
color: var(--ui-tf-blue);
}
.ui-tf__delta[data-dir="down"] {
color: var(--ui-tf-green);
}
.ui-tf__chart {
position: relative;
}
.ui-tf__svg {
display: block;
width: 100%;
height: auto;
}
.ui-tf__tick {
font-size: var(--jk-text-caption, 11px);
fill: var(--ui-tf-muted);
text-anchor: middle;
}
.ui-tf__event circle {
fill: var(--ui-tf-surface);
stroke: var(--ui-tf-blue);
stroke-width: 1.5;
}
.ui-tf__event line {
stroke: var(--ui-tf-blue);
stroke-dasharray: 3 3;
opacity: 0.7;
}
.ui-tf__tip {
position: absolute;
top: 24px;
pointer-events: none;
display: grid;
gap: 3px;
border: 1px solid var(--ui-tf-border);
border-radius: var(--jk-radius-s, 8px);
background: var(--ui-tf-surface);
box-shadow: 0 6px 18px rgb(0 0 0 / 12%);
padding: 6px 8px;
font-size: var(--jk-text-caption, 11px);
white-space: nowrap;
z-index: 2;
}
.ui-tf__tip strong {
font-size: var(--jk-text-caption, 11px);
}
.ui-tf__tip span {
color: var(--ui-tf-muted);
}
.ui-tf__evlabel {
position: absolute;
top: 4px;
display: inline-flex;
align-items: center;
gap: 4px;
color: var(--ui-tf-blue);
font-size: var(--jk-text-caption, 11px);
font-weight: 600;
white-space: nowrap;
pointer-events: none;
}
`;

export function UsageOutlook({
  title,
  points,
  events = [],
  periods,
  period: periodProp,
  onPeriodChange,
  labels,
  format = fmtDefault,
  className,
}: UsageOutlookProps) {
  const words = { ...LABELS, ...labels };
  const [periodState, setPeriodState] = useState(
    periods?.[0]?.id ?? ""
  );
  const period = periodProp ?? periodState;
  const [hover, setHover] = useState<number | null>(null);

  const chartRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(720);
  useEffect(() => {
    if (!chartRef.current) return;
    const observer = new ResizeObserver(([entry]) => setW(Math.max(240, entry.contentRect.width)));
    observer.observe(chartRef.current);
    return () => observer.disconnect();
  }, []);

  const iw = W - PL - PR;
  const ih = H - PT - PB;
  const n = Math.max(points.length - 1, 1);
  const x = (i: number) => PL + (i / n) * iw;

  const nowIdx = points.findLastIndex((p) => p.value != null);
  const max = Math.max(1, ...points.map((p) => rangeOf(p).outerHigh));
  const y = (v: number) => PT + ih - (v / max) * ih;

  const past = points.flatMap((p, i) => (p.value == null ? [] : [[x(i), y(p.value)] as [number, number]]));
  const ahead = points
    .map((p, i) => ({ i, ...rangeOf(p), known: i === nowIdx || p.forecast != null }))
    .filter((p) => p.i >= nowIdx && p.known);
  const line = (key: "mid" | "low" | "high" | "outerLow" | "outerHigh") => ahead.map((p) => [x(p.i), y(p[key])] as [number, number]);
  const band = (low: "low" | "outerLow", high: "high" | "outerHigh") => `${toPath([...line(high), ...line(low).reverse()])} Z`;

  const nowValue = points[nowIdx]?.value;
  const lastForecast = [...points]
    .reverse()
    .find((p) => p.forecast != null)?.forecast;
  const change =
    lastForecast != null && nowValue != null && nowValue > 0
      ? Math.round(((lastForecast - nowValue) / nowValue) * 100)
      : null;

  const hovered = hover != null ? points[hover] : undefined;
  const range = hovered && rangeOf(hovered);

  const selectPeriod = (id: string) => {
    setPeriodState(id);
    onPeriodChange?.(id);
  };

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i <= n; i++) {
      const d = Math.abs(x(i) - px);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    setHover(best);
  };

  return (
    <div className={cn("ui-tf", className)}>
      <style href="ui-tf" precedence="default">{CSS}</style>
      <div className="ui-tf__head">
        <h3 className="ui-tf__title">{title}</h3>
        {periods && periods.length >= 2 && onPeriodChange ? (
          <div
            className="ui-tf__periods"
            role="group"
            aria-label={words.period(title)}
          >
            {periods.map((p) => (
              <button
                key={p.id}
                type="button"
                className="ui-tf__period"
                aria-pressed={period === p.id}
                onClick={() => selectPeriod(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="ui-tf__nums">
        <div className="ui-tf__num">
          <span className="ui-tf__num-label">{words.used}</span>
          <span className="ui-tf__num-value">
            {nowValue == null ? "–" : format(nowValue)}
            <small>{words.unit}</small>
          </span>
        </div>
        {lastForecast != null ? (
          <div className="ui-tf__num">
            <span className="ui-tf__num-label">{words.forecast}</span>
            <span className="ui-tf__num-value">
              {format(lastForecast)}
              <small>{words.unit}</small>
              {change != null ? (
                <span
                  className="ui-tf__delta"
                  data-dir={change >= 0 ? "up" : "down"}
                >
                  {" "}
                  {change >= 0 ? "+" : "−"}
                  {Math.abs(change)}%
                </span>
              ) : null}
            </span>
          </div>
        ) : null}
      </div>
      <div ref={chartRef} className="ui-tf__chart">
        <svg
          className="ui-tf__svg"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`${title}: ${words.used} ${nowValue == null ? "–" : format(nowValue)} ${words.unit}${lastForecast != null ? `, ${words.forecast} ${format(lastForecast)} ${words.unit}` : ""}`}
          onPointerMove={move}
          onPointerLeave={() => setHover(null)}
        >
          {/* possible fan (outer) */}
          {ahead.length > 1 ? <path d={band("outerLow", "outerHigh")} fill="var(--ui-tf-blue)" opacity={0.08} /> : null}
          {/* likely fan */}
          {ahead.length > 1 ? <path d={band("low", "high")} fill="var(--ui-tf-blue)" opacity={0.16} /> : null}
          {/* past line */}
          {past.length > 0 ? (
            <path
              d={toPath(past)}
              fill="none"
              stroke="var(--ui-tf-blue)"
              strokeWidth={2}
              strokeLinecap="round"
            />
          ) : null}
          {/* forecast line */}
          {ahead.length > 1 ? (
            <path
              d={toPath(line("mid"))}
              fill="none"
              stroke="var(--ui-tf-blue)"
              strokeWidth={2}
              strokeDasharray="4 4"
              strokeLinecap="round"
              opacity={0.85}
            />
          ) : null}
          {/* event markers */}
          {events.map((ev, i) =>
            ev.at >= 0 && ev.at <= n ? (
              <g
                key={`${ev.label}-${i}`}
                className="ui-tf__event"
              >
                <line
                  x1={x(ev.at)}
                  x2={x(ev.at)}
                  y1={PT}
                  y2={PT + ih}
                />
                <circle cx={x(ev.at)} cy={PT} r={4} />
              </g>
            ) : null
          )}
          {/* hovered guide */}
          {hover != null && range ? (
            <g>
              <line
                x1={x(hover)}
                x2={x(hover)}
                y1={PT}
                y2={PT + ih}
                stroke="var(--ui-tf-border)"
                strokeWidth={1}
              />
              <circle
                cx={x(hover)}
                cy={y(range.mid)}
                r={3.5}
                fill="var(--ui-tf-blue)"
                stroke="var(--ui-tf-surface)"
                strokeWidth={1.5}
              />
            </g>
          ) : null}
          {/* ticks */}
          {points.map((p, i) =>
            p.tick ? (
              <text
                key={i}
                className="ui-tf__tick"
                x={x(i)}
                y={H - 8}
              >
                {p.tick}
              </text>
            ) : null
          )}
        </svg>
        {events.map((ev, i) =>
          ev.at >= 0 && ev.at <= n ? (
            <span
              key={`${ev.label}-${i}`}
              className="ui-tf__evlabel"
              style={{ left: `${(x(ev.at) / W) * 100}%`, transform: `translateX(-${(ev.at / n) * 100}%)` }}
            >
              {ev.logo}
              {ev.label}
            </span>
          ) : null
        )}
        {hovered && range ? (
          <div
            className="ui-tf__tip"
            style={{ left: `${(x(hover ?? 0) / W) * 100}%`, transform: `translateX(-${((hover ?? 0) / n) * 100}%)` }}
          >
            <strong>{hovered.label}</strong>
            {hovered.value != null ? (
              <span>
                {format(hovered.value)} {words.unit}
              </span>
            ) : null}
            {hovered.value == null && hovered.forecast != null ? (
              <>
                <span>
                  {format(hovered.forecast)} {words.unit}
                </span>
                <span>
                  {words.likely} {format(range.low)} – {format(range.high)}
                </span>
                <span>
                  {words.possible} {format(range.outerLow)} – {format(range.outerHigh)}
                </span>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
