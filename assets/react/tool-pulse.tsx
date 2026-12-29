"use client";

import { useEffect, useRef, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Zap = (props: IconProps) => <Icon {...props}><path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type ActivityTool = {
  id: string;
  name: string;
  color?: string;
};

export type ActivityDay = {
  label: string;
  counts: Record<string, number>;
};

/** Every text the component writes itself. */
export type ToolPulseLabels = {
  title: string;
  action: string;
  calls: (n: number) => string;
  days: (n: number) => string;
  today: (n: number) => string;
};

const LABELS: ToolPulseLabels = {
  title: "Tool activity",
  action: "Open",
  calls: (n) => `${n.toLocaleString("en")} calls`,
  days: (n) => `${n} ${n === 1 ? "day" : "days"}`,
  today: (n) => `today ${n}`,
};

const TAA_PALETTE = [
  "#3b82f6",
  "#ec4899",
  "#a855f7",
  "#06b6d4",
  "#f97316",
  "#22c55e",
  "#14b8a6",
  "#f59e0b",
];

function taaColor(tool: ActivityTool, i: number) {
  return tool.color ?? TAA_PALETTE[i % TAA_PALETTE.length];
}

const TAA_CSS = `
.ui-taa, .ui-taa * { box-sizing: border-box; }
:where(.ui-taa :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-taa {
  width: 100%;
  --ui-taa-surface: var(--jk-surface, #ffffff);
  --ui-taa-border: var(--jk-line-strong, #e4e4e7);
  --ui-taa-ink: var(--jk-ink, #18181b);
  --ui-taa-muted: var(--jk-sub, #71717a);
  --ui-taa-focus: var(--jk-focus, #2563eb);
  --ui-taa-amber: var(--jk-warm-text, #b45309);
  --ui-taa-primary: var(--jk-primary, #18181b);
  --ui-taa-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-taa {
  --ui-taa-surface: var(--jk-surface, #18181b);
  --ui-taa-border: var(--jk-line-strong, #3f3f46);
  --ui-taa-ink: var(--jk-ink, #fafafa);
  --ui-taa-muted: var(--jk-sub, #a1a1aa);
  --ui-taa-focus: var(--jk-focus, #60a5fa);
  --ui-taa-amber: var(--jk-warm-text, #fbbf24);
  --ui-taa-primary: var(--jk-primary, #fafafa);
  --ui-taa-on-primary: var(--jk-on-primary, #18181b);
}
.ui-taa {
  border: 1px solid var(--ui-taa-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-taa-surface);
  color: var(--ui-taa-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  padding: 8px 12px;
}
.ui-taa__head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
}
.ui-taa__icon {
  color: var(--ui-taa-amber);
  display: grid;
  place-items: center;
}
.ui-taa__icon svg {
  width: 15px;
  height: 15px;
}
.ui-taa__title {
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
}
.ui-taa .ui-taa__act {
  margin-left: auto;
  border: 1px solid var(--ui-taa-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-taa-surface);
  color: var(--ui-taa-ink);
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 550;
  min-height: 24px; padding: 0 8px;
  cursor: pointer;
}
.ui-taa .ui-taa__act:hover {
  border-color: var(--ui-taa-primary);
}
.ui-taa__grid {
  display: grid;
  grid-template-columns: minmax(64px, auto) 1fr;
  gap: 5px 8px;
  align-items: center;
  overflow-x: auto;
  padding: 2px;
}
.ui-taa__row {
  display: contents;
}
.ui-taa__name {
  position: sticky;
  left: 0;
  z-index: 1;
  align-self: stretch;
  background: var(--ui-taa-surface);
  box-shadow: -2px 0 0 var(--ui-taa-surface), 10px 0 0 var(--ui-taa-surface);
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-taa-muted);
  white-space: nowrap;
}
.ui-taa__sw {
  width: 8px;
  height: 8px;
  border-radius: 3px;
  flex-shrink: 0;
}
.ui-taa__cells {
  display: flex;
  gap: 3px;
  
}
.ui-taa__cell {
  width: 12px;
  height: 12px;
  border-radius: 4px;
  flex-shrink: 0;
  background: color-mix(in srgb, var(--ui-taa-muted) 12%, var(--ui-taa-surface));
}
.ui-taa__cell[data-today] {
  outline: 1px solid var(--ui-taa-muted);
  outline-offset: 1px;
}
.ui-taa__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-taa-muted);
}
.ui-taa__today {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ui-taa__tdot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}
`;

export type ToolPulseProps = {
  tools: ActivityTool[];
  days: ActivityDay[];
  icon?: ReactNode;
  onAction?: () => void;
  labels?: Partial<ToolPulseLabels>;
  className?: string;
};

export function ToolPulse({
  tools,
  days,
  icon,
  onAction,
  labels,
  className,
}: ToolPulseProps) {
  const words = { ...LABELS, ...labels };
  const max = days.reduce(
    (m, d) =>
      Math.max(m, ...tools.map((t) => d.counts[t.id] ?? 0)),
    0,
  );
  const grid = useRef<HTMLDivElement>(null);
  // The newest days matter most when the row does not fit.
  useEffect(() => {
    if (grid.current) grid.current.scrollLeft = grid.current.scrollWidth;
  }, [days.length]);
  const today = days[days.length - 1];
  const total = days.reduce(
    (s, d) =>
      s + tools.reduce((n, t) => n + (d.counts[t.id] ?? 0), 0),
    0,
  );
  return (
    <div className={cn("ui-taa", className)}>
      <style href="ui-taa" precedence="default">
        {TAA_CSS}
      </style>
      <div className="ui-taa__head">
        <span className="ui-taa__icon">{icon ?? <Zap />}</span>
        <span className="ui-taa__title">{words.title}</span>
        {onAction && (
          <button type="button" className="ui-taa__act" onClick={onAction}>
            {words.action}
          </button>
        )}
      </div>
      <div ref={grid} className="ui-taa__grid">
        {tools.map((t, i) => (
          <div className="ui-taa__row" key={t.id}>
            <span className="ui-taa__name">
              <span
                className="ui-taa__sw"
                style={{ background: taaColor(t, i) }}
              />
              {t.name}
            </span>
            <span
              className="ui-taa__cells"
              role="img"
              aria-label={`${t.name}: ${days.map((d) => `${d.label} ${d.counts[t.id] ?? 0}`).join(", ")}`}
            >
              {days.map((d, di) => {
                const c = d.counts[t.id] ?? 0;
                const a = max ? c / max : 0;
                return (
                  <span
                    key={di}
                    className="ui-taa__cell"
                    data-today={
                      di === days.length - 1 ? "" : undefined
                    }
                    title={`${d.label}: ${words.calls(c)}`}
                    style={{
                      background:
                        c === 0
                          ? undefined
                          : `color-mix(in srgb, ${taaColor(t, i)} ${Math.round(18 + a * 82)}%, var(--ui-taa-surface))`,
                    }}
                  />
                );
              })}
            </span>
          </div>
        ))}
      </div>
      <div className="ui-taa__foot">
        <span>
          {words.calls(total)} · {words.days(days.length)}
        </span>
        {today && (
          <span className="ui-taa__today">
            {words.today(tools.reduce((n, t) => n + (today.counts[t.id] ?? 0), 0))}
            {tools.map((t, i) => (
              <span
                key={t.id}
                className="ui-taa__tdot"
                title={`${t.name}: ${words.calls(today.counts[t.id] ?? 0)}`}
                style={{
                  background: taaColor(t, i),
                  opacity:
                    max && (today.counts[t.id] ?? 0) === 0 ? 0.25 : 1,
                }}
              />
            ))}
          </span>
        )}
      </div>
    </div>
  );
}
