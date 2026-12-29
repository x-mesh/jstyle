"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Activity = (props: IconProps) => <Icon {...props}><path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type LatencyPoint = {
  /** Unique label such as "14"; labels keep bars in place as hours come in. */
  label: string;
  /** Median answer time in ms. */
  p50: number;
  /** Slow tail in ms. */
  p95: number;
  runs?: number;
};

export type ResponseTimesProps = {
  /** Oldest first; the last one is now. */
  points: LatencyPoint[];
  /** The p95 to stay under, in ms – a pink line. */
  target?: number;
  /** A small mark before the title – defaults to a pulse, in pink. */
  icon?: ReactNode;
  onAction?: () => void;
  labels?: Partial<ResponseTimesLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type ResponseTimesLabels = {
  title: string;
  action: string;
  time: (ms: number) => string;
  read: (p50: string, p95: string, runs?: number) => string;
};

const LABELS: ResponseTimesLabels = {
  title: "Latency range",
  action: "Open",
  time: lrFormat,
  read: (p50, p95, runs) => `p50 ${p50} · p95 ${p95}${runs === undefined ? "" : ` · ${runs} ${runs === 1 ? "run" : "runs"}`}`,
};

function lrFormat(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

const LR_H = 118;
const LR_PAD_T = 10;
const LR_PAD_B = 18;
const LR_SLOT = 24;
const LR_BAR_W = 11;
/** A narrower slot cannot hold the centered value of the last bar. */
const LR_NOW_W = 48;

type LrGeom = {
  w: number;
  slot: number;
  max: number;
  y: (ms: number) => number;
  cx: (i: number) => number;
};

function lrGeom(points: LatencyPoint[], target: number, width: number): LrGeom {
  const count = Math.max(points.length, 1);
  const slot = Math.max(LR_SLOT, width / count);
  const w = count * slot;
  let hi = target ?? 0;
  for (const p of points) hi = Math.max(hi, p.p95);
  const max = hi * 1.12 || 1;
  const plotH = LR_H - LR_PAD_T - LR_PAD_B;
  const y = (ms: number) => LR_PAD_T + plotH - (ms / max) * plotH;
  const cx = (i: number) => slot / 2 + i * slot;
  return { w, slot, max, y, cx };
}

const LR_CSS = `
.ui-lr, .ui-lr * { box-sizing: border-box; }
:where(.ui-lr :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-lr {
  width: 100%;
  --ui-lr-surface: var(--jk-surface, #ffffff);
  --ui-lr-border: var(--jk-line-strong, #e4e4e7);
  --ui-lr-ink: var(--jk-ink, #18181b);
  --ui-lr-muted: var(--jk-sub, #71717a);
  --ui-lr-focus: var(--jk-focus, #2563eb);
  --ui-lr-red: var(--jk-red-text, #c81e1e);
  --ui-lr-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-lr-primary: var(--jk-primary, #18181b);
  --ui-lr-on-primary: var(--jk-on-primary, #ffffff);
  --ui-lr-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-lr {
  --ui-lr-surface: var(--jk-surface, #18181b);
  --ui-lr-border: var(--jk-line-strong, #3f3f46);
  --ui-lr-ink: var(--jk-ink, #fafafa);
  --ui-lr-muted: var(--jk-sub, #a1a1aa);
  --ui-lr-focus: var(--jk-focus, #60a5fa);
  --ui-lr-red: var(--jk-red-text, #f87171);
  --ui-lr-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-lr-primary: var(--jk-primary, #fafafa);
  --ui-lr-on-primary: var(--jk-on-primary, #18181b);
  --ui-lr-red-fill: var(--jk-red, #f44712);
}
.ui-lr {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-lr-ink);
}

.ui-lr__frame {
  border: 1px solid var(--ui-lr-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-lr-surface); padding: 7px 10px;
}
.ui-lr__bar {
  display: flex; align-items: center; flex-wrap: wrap; gap: 4px 6px; margin-bottom: 8px;
}
.ui-lr__icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; border-radius: var(--jk-radius-xs, 6px); flex: 0 0 auto;
  background: var(--ui-lr-red-tint);
  color: var(--ui-lr-red);
}
.ui-lr__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-lr__readout {
  margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-lr-muted);
  font-variant-numeric: tabular-nums;
}
.ui-lr__readout b { color: var(--ui-lr-ink); font-weight: 650; }
.ui-lr .ui-lr__action {
  cursor: pointer; border: 1px solid var(--ui-lr-border); border-radius: var(--jk-radius-xs, 6px);
  min-height: 24px; padding: 0 8px; font: inherit; font-size: var(--jk-text-small, 12.5px);
  background: var(--ui-lr-surface); color: var(--ui-lr-ink);
  flex: 0 0 auto;
}
.ui-lr .ui-lr__action:hover { border-color: var(--ui-lr-primary); color: var(--ui-lr-focus); }
.ui-lr .ui-lr__action:focus-visible { outline: 2px solid var(--ui-lr-focus); outline-offset: 1px; }

.ui-lr__scroll { overflow-x: auto; }
.ui-lr__chart { display: block; }
.ui-lr__target {
  stroke: var(--ui-lr-red); stroke-width: 1;
  stroke-dasharray: 4 3; opacity: 0.75;
}
.ui-lr__targetlabel {
  font-size: var(--jk-text-caption, 11px); fill: var(--ui-lr-red); font-weight: 650;
}
.ui-lr__barrect { rx: 5; }
.ui-lr__barrect--hot { fill: var(--ui-lr-red-fill); }
.ui-lr__barrect--calm { fill: color-mix(in srgb, var(--ui-lr-primary) 55%, transparent); }
.ui-lr__dot { fill: var(--ui-lr-surface); stroke: var(--ui-lr-primary); stroke-width: 1.4; }
.ui-lr__dot--now { stroke-width: 2; }
.ui-lr__hit { fill: transparent; cursor: pointer; }
.ui-lr__lab {
  font-size: var(--jk-text-caption, 11px); fill: var(--ui-lr-muted);
  text-anchor: middle; font-variant-numeric: tabular-nums;
}
.ui-lr__lab--now { font-weight: 700; fill: var(--ui-lr-ink); }
.ui-lr__nowval {
  paint-order: stroke; stroke: var(--ui-lr-surface); stroke-width: 4px;
  font-size: var(--jk-text-caption, 11px); font-weight: 700; text-anchor: middle;
  fill: var(--ui-lr-ink); font-variant-numeric: tabular-nums;
}
.ui-lr__hover .ui-lr__barrect { opacity: 0.85; }
`;

export function ResponseTimes({
  points,
  target,
  icon,
  onAction,
  labels,
  className,
}: ResponseTimesProps) {
  const words = { ...LABELS, ...labels };
  const [hover, setHover] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const g = useMemo(() => lrGeom(points, target ?? 0, width), [points, target, width]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el === null) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
  }, [g.w]);

  const last = points.length - 1;

  const read =
    hover !== null && points[hover] !== undefined
      ? points[hover]
      : points[last];

  let step = 1;
  if (points.length > 14) step = 2;
  if (points.length > 28) step = 4;
  if (g.slot * step < 30) step *= 2;

  return (
    <div className={cn("ui-lr", className)}>
      <style href="ui-lr" precedence="default">{LR_CSS}</style>
      <div className="ui-lr__frame">
        <div className="ui-lr__bar">
          <span className="ui-lr__icon" aria-hidden="true">
            {icon ?? <Activity size={12} />}
          </span>
          <span className="ui-lr__title">{words.title}</span>
          {read !== undefined && (
            <span className="ui-lr__readout">
              <b>{read.label}</b> · {words.read(words.time(read.p50), words.time(read.p95), read.runs)}
            </span>
          )}
          {onAction !== undefined && (
            <button type="button" className="ui-lr__action" onClick={onAction}>
              {words.action}
            </button>
          )}
        </div>
        <div ref={scrollRef} className="ui-lr__scroll">
        <svg
          width={g.w}
          height={LR_H}
          className="ui-lr__chart"
          viewBox={`0 0 ${g.w} ${LR_H}`}
          role="img"
          aria-label={read === undefined ? words.title : `${words.title}: ${read.label}, ${words.read(words.time(read.p50), words.time(read.p95), read.runs)}`}
          onMouseLeave={() => setHover(null)}
        >
          {target !== undefined && (
            <g>
              <line
                className="ui-lr__target"
                x1={0}
                x2={g.w}
                y1={g.y(target)}
                y2={g.y(target)}
              />
              <text
                className="ui-lr__targetlabel"
                x={2}
                y={g.y(target) - 3}
              >
                {words.time(target)}
              </text>
            </g>
          )}
          {points.map((p, i) => {
            const x = g.cx(i) - LR_BAR_W / 2;
            const top = g.y(p.p95);
            const bot = g.y(p.p50);
            const h = Math.max(bot - top, 2);
            const hot = target !== undefined && p.p95 > target;
            const now = i === last;
            return (
              <g
                key={p.label}
                className={hover === i ? "ui-lr__hover" : undefined}
              >
                <rect className="ui-lr__barrect ui-lr__barrect--calm" x={x} y={top} width={LR_BAR_W} height={h} />
                {hot && (
                  <rect
                    className="ui-lr__barrect ui-lr__barrect--hot"
                    x={x}
                    y={top}
                    width={LR_BAR_W}
                    height={Math.max(Math.min(g.y(target), bot) - top, 2)}
                  />
                )}
                <circle
                  className={cn("ui-lr__dot", now && "ui-lr__dot--now")}
                  cx={g.cx(i)}
                  cy={bot}
                  r={now ? 3.4 : 2.2}
                />
                {now && (
                  <text
                    className="ui-lr__nowval"
                    x={g.slot < LR_NOW_W ? g.w - 2 : g.cx(i)}
                    style={g.slot < LR_NOW_W ? { textAnchor: "end" } : undefined}
                    y={top - 5}
                  >
                    {words.time(p.p95)}
                  </text>
                )}
                {(last - i) % step === 0 && (
                  <text
                    className={cn("ui-lr__lab", now && "ui-lr__lab--now")}
                    x={g.cx(i)}
                    y={LR_H - 5}
                  >
                    {p.label}
                  </text>
                )}
                <rect
                  className="ui-lr__hit"
                  x={g.cx(i) - g.slot / 2}
                  y={0}
                  width={g.slot}
                  height={LR_H}
                  onMouseEnter={() => setHover(i)}
                />
              </g>
            );
          })}
        </svg>
        </div>
      </div>
    </div>
  );
}
