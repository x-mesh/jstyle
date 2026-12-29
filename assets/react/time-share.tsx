"use client";

import { useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** One part of the agent's time. */
export interface TimeSlice {
  id: string;
  label: string;
  ms: number;
  color?: string;
}

export interface TimeShareProps {
  slices: TimeSlice[];
  /** The first slice is still counting. */
  live?: boolean;
  ticks?: number;
  icon?: ReactNode;
  onAction?: () => void;
  labels?: Partial<TimeShareLabels>;
  className?: string;
}

const DEFAULT_COLORS = ["#6366f1", "#a855f7", "#ec4899", "#f59e0b", "#71717a"];

function fmtDur(ms: number) {
  if (ms < 59_500) return `${Math.max(0, Math.round(ms / 1000))}s`;
  const total = Math.round(ms / 60000);
  const h = Math.floor(total / 60);
  return h > 0 ? `${h}h ${total % 60}m` : `${total}m`;
}

/** Every text the component writes itself. */
export type TimeShareLabels = {
  title: string;
  action: string;
  time: (ms: number) => string;
  total: (time: string) => string;
};

const LABELS: TimeShareLabels = {
  title: "Agent time split",
  action: "Open",
  time: fmtDur,
  total: (time) => `${time} total`,
};

function largestRemainder(values: number[], sum: number) {
  const total = values.reduce((a, b) => a + b, 0);
  if (total === 0) return values.map(() => 0);
  const exact = values.map((v) => (v / total) * sum);
  const out = exact.map(Math.floor);
  const order = exact.map((v, i) => ({ i, rest: v - out[i] })).sort((a, b) => b.rest - a.rest);
  const left = sum - out.reduce((a, b) => a + b, 0);
  for (const { i } of order.slice(0, left)) out[i] += 1;
  return out;
}

const ATS_CSS = `
.ui-ats, .ui-ats * { box-sizing: border-box; }
:where(.ui-ats :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ats {
  width: 100%;
  --ui-ats-surface: var(--jk-surface, #ffffff);
  --ui-ats-border: var(--jk-line-strong, #e4e4e7);
  --ui-ats-ink: var(--jk-ink, #18181b);
  --ui-ats-muted: var(--jk-sub, #71717a);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ats {
  --ui-ats-surface: var(--jk-surface, #18181b);
  --ui-ats-border: var(--jk-line-strong, #3f3f46);
  --ui-ats-ink: var(--jk-ink, #fafafa);
  --ui-ats-muted: var(--jk-sub, #a1a1aa);
}
.ui-ats {
  border: 1px solid var(--ui-ats-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-ats-surface);
  color: var(--ui-ats-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); overflow: hidden;
  display: flex; flex-direction: column;
}
.ui-ats__head {
  display: flex; align-items: center; gap: 6px; padding: 8px 12px 6px;
}
.ui-ats__icon { display: inline-flex; width: 16px; height: 16px; color: var(--ui-ats-muted); flex: none; }
.ui-ats__icon svg { width: 100%; height: 100%; }
.ui-ats__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-ats .ui-ats__action {
  margin-left: auto; flex: none; border: 1px solid var(--ui-ats-border); border-radius: var(--jk-radius-xs, 6px);
  min-height: 24px; padding: 0 8px; font: inherit; font-size: var(--jk-text-small, 12.5px); cursor: pointer;
  background: var(--ui-ats-surface); color: var(--ui-ats-ink);
}
.ui-ats .ui-ats__action:hover { background: color-mix(in srgb, var(--ui-ats-ink) 6%, transparent); }
.ui-ats__strip {
  display: flex; gap: 2px; height: 24px; box-sizing: content-box; padding: 4px 12px 8px; align-items: stretch;
}
.ui-ats__tick { flex: 1 1 0; min-width: 1px; border-radius: 1px; }
.ui-ats__rows { display: flex; flex-direction: column; border-top: 1px solid var(--ui-ats-border); }
.ui-ats__row {
  display: flex; align-items: center; gap: 6px; padding: 5px 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--ui-ats-border) 55%, transparent);
  font-size: var(--jk-text-small, 12.5px);
}
.ui-ats__row:last-child { border-bottom: none; }
.ui-ats__dot { width: 8px; height: 8px; border-radius: 2px; flex: none; }
.ui-ats__label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-ats__ms { margin-left: auto; color: var(--ui-ats-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-ats__pct { width: 44px; text-align: right; color: var(--ui-ats-muted); font-variant-numeric: tabular-nums; flex: none; }
@keyframes ui-ats-shimmer { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
.ui-ats__tick--live { animation: ui-ats-shimmer 1.2s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .ui-ats__tick--live { animation: none; }
}
`;

export function TimeShare({
  slices,
  live = false,
  ticks = 60,
  icon,
  onAction,
  labels,
  className,
}: TimeShareProps) {
  const words = { ...LABELS, ...labels };
  const [hover, setHover] = useState<string | null>(null);
  const times = slices.map((s) => Math.max(0, s.ms));
  const total = times.reduce((a, b) => a + b, 0);
  const n = Math.min(160, Math.max(12, Math.round(ticks)));
  const counts = largestRemainder(times, n).map((c, i) => (times[i] > 0 ? Math.max(1, c) : 0));
  const shares = largestRemainder(times, 100);

  let liveUsed = false;
  const tickEls: ReactNode[] = [];
  slices.forEach((s, si) => {
    const col = s.color ?? DEFAULT_COLORS[si % DEFAULT_COLORS.length];
    for (let k = 0; k < counts[si]; k++) {
      const isLive = live && !liveUsed && si === 0 && k === counts[si] - 1;
      if (isLive) liveUsed = true;
      tickEls.push(
        <span
          key={`${s.id}-${k}`}
          className={cn("ui-ats__tick", isLive && "ui-ats__tick--live")}
          style={{ background: col, opacity: hover !== null && hover !== s.id ? 0.3 : 1 }}
        />,
      );
    }
  });

  return (
    <div className={cn("ui-ats", className)}>
      <style href="ui-ats" precedence="default">{ATS_CSS}</style>
      <div className="ui-ats__head">
        <span className="ui-ats__icon" aria-hidden="true">
          {icon ?? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2.5 2.5" />
              <path d="M9 2h6" />
            </svg>
          )}
        </span>
        <span className="ui-ats__title">{words.title}</span>
        {onAction ? (
          <button type="button" className="ui-ats__action" onClick={onAction}>
            {words.action}
          </button>
        ) : null}
      </div>
      <div className="ui-ats__strip" role="img" aria-label={`${words.title}: ${words.total(words.time(total))}`}>
        {tickEls}
      </div>
      <div className="ui-ats__rows">
        {slices.map((s, si) => {
          const col = s.color ?? DEFAULT_COLORS[si % DEFAULT_COLORS.length];
          return (
            <div
              key={s.id}
              className="ui-ats__row"
              onMouseEnter={() => setHover(s.id)}
              onMouseLeave={() => setHover(null)}
            >
              <span className="ui-ats__dot" style={{ background: col }} aria-hidden="true" />
              <span className="ui-ats__label">{s.label}</span>
              <span className="ui-ats__ms">{words.time(times[si])}</span>
              <span className="ui-ats__pct">{shares[si]}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
