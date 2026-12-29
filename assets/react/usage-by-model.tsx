"use client";

import { useId, useMemo, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const BarChart3 = (props: IconProps) => <Icon {...props}><path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" /></Icon>;
const Code2 = (props: IconProps) => <Icon {...props}><path d="m18 16 4-4-4-4" /><path d="m6 8-4 4 4 4" /><path d="m14.5 4-5 16" /></Icon>;
const FlaskConical = (props: IconProps) => <Icon {...props}><path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2" /><path d="M6.453 15h11.094" /><path d="M8.5 2h7" /></Icon>;
const MessageSquare = (props: IconProps) => <Icon {...props}><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" /></Icon>;
const PenLine = (props: IconProps) => <Icon {...props}><path d="M13 21h8" /><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /></Icon>;
const Search = (props: IconProps) => <Icon {...props}><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></Icon>;
const TrendingDown = (props: IconProps) => <Icon {...props}><path d="M16 17h6v-6" /><path d="m22 17-8.5-8.5-5 5L2 7" /></Icon>;
const TrendingUp = (props: IconProps) => <Icon {...props}><path d="M16 7h6v6" /><path d="m22 7-8.5 8.5-5-5L2 17" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** One of the measures a company's usage can be read by. */
export type UsageMetric = "tokens" | "cost" | "requests";

/** A single model inside a company and what it was used for. */
export type UsageModel = {
  id: string;
  name: string;
  usage: Partial<Record<UsageMetric, number>>;
  /** Usage split by task kind, e.g. `{ search: { tokens: 1200 } }`. */
  tasks?: Record<string, Partial<Record<UsageMetric, number>>>;
};

/** An AI company and the models of theirs that were used. */
export type UsageCompany = {
  id: string;
  name: string;
  logo?: ReactNode;
  color?: string;
  models: UsageModel[];
};

export type UsageByModelProps = {
  /** Companies to show, one stacked bar each. */
  companies: UsageCompany[];
  /** Measures the switch offers; hidden when there is only one. */
  metrics?: UsageMetric[];
  /** Measure shown first. @default "tokens" */
  defaultMetric?: UsageMetric;
  /** Totals of the previous period, to draw the delta line. A plain number belongs to `defaultMetric`. */
  previous?: number | Partial<Record<UsageMetric, number>>;
  /** Labels, colors and icons for task kinds; unknown kinds get a grey square. */
  kinds?: Record<string, { label: string; color?: string; icon?: ReactNode }>;
  labels?: Partial<UsageByModelLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type UsageByModelLabels = {
  title: string;
  metrics: Record<UsageMetric, string>;
  measure: string;
  change: (percent: string) => string;
  empty: string;
  allModels: string;
  tasksOf: (company: string) => string;
  kinds: Record<string, string>;
  value: (amount: number, metric: UsageMetric) => string;
};

const LABELS: UsageByModelLabels = {
  title: "This week",
  metrics: { tokens: "Tokens", cost: "Cost", requests: "Requests" },
  measure: "Measure",
  change: (percent) => `${percent} since last week`,
  empty: "No usage yet",
  allModels: "All models",
  tasksOf: (company) => `Tasks of ${company}`,
  kinds: { search: "Search", code: "Code", test: "Test", analyze: "Analyze", chat: "Chat", writing: "Writing" },
  value: (amount, metric) => (metric === "cost" ? `$${compact.format(amount)}` : compact.format(amount)),
};

const DEFAULT_METRICS: UsageMetric[] = ["tokens", "cost", "requests"];
const PALETTE = ["#7c6cf0", "#38bdf8", "#34d399", "#fbbf24", "#f472b6"];

const BUILTIN_TASKS: Record<
  string,
  { color?: string; icon: ReactNode }
> = {
  search: { icon: <Search size={14} /> },
  code: { icon: <Code2 size={14} /> },
  test: { icon: <FlaskConical size={14} /> },
  analyze: { icon: <BarChart3 size={14} /> },
  chat: { icon: <MessageSquare size={14} /> },
  writing: { icon: <PenLine size={14} /> },
};

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Broken data holds: a value that isn't a number or below 0 counts as 0. */
const safe = (v: number | undefined) =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0;

/** Deeper models read lighter; the most used one keeps the full color. */
const shade = (i: number) => Math.max(0.3, 1 - i * 0.18);

export function UsageByModel({
  companies,
  metrics = DEFAULT_METRICS,
  defaultMetric = "tokens",
  previous,
  kinds,
  labels,
  className,
}: UsageByModelProps) {
  const words = { ...LABELS, ...labels };
  const fmt = words.value;
  const [metric, setMetric] = useState<UsageMetric>(
    metrics.includes(defaultMetric) ? defaultMetric : metrics[0],
  );
  const [active, setActive] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      companies.map((company, index) => {
        const color = company.color ?? PALETTE[index % PALETTE.length];
        const models = company.models
          .map((model) => ({ model, value: safe(model.usage?.[metric]), color }))
          .sort((a, b) => b.value - a.value);
        const total = models.reduce((sum, m) => sum + m.value, 0);
        return { company, color, models, total, index };
      }),
    [companies, metric],
  );
  const grand = rows.reduce((sum, row) => sum + row.total, 0);
  const tallest = Math.max(...rows.map((row) => row.total), 1e-9);
  const cardId = useId();
  const activeRow = rows.find((row) => row.company.id === active);

  const taskRows = useMemo(() => {
    const pool = activeRow ? [activeRow] : rows;
    const totals = new Map<string, number>();
    for (const row of pool)
      for (const { model } of row.models)
        for (const [kind, usage] of Object.entries(model.tasks ?? {}))
          totals.set(kind, (totals.get(kind) ?? 0) + safe(usage?.[metric]));
    return [...totals.entries()].filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]);
  }, [rows, activeRow, metric]);

  let delta: ReactNode = null;
  const before = typeof previous === "number" ? (metric === defaultMetric ? previous : 0) : safe(previous?.[metric]);
  if (before > 0 && grand > 0) {
    const pct = Math.round(((grand - before) / before) * 100);
    const up = pct >= 0;
    const Icon = up ? TrendingUp : TrendingDown;
    delta = (
      <span
        className={cn(
          "ui-mu__delta",
          (metric === "cost" ? pct <= 0 : up) ? "ui-mu__delta--good" : "ui-mu__delta--bad",
        )}
      >
        <Icon size={13} aria-hidden="true" />
        {words.change(`${up ? "+" : ""}${pct}%`)}
      </span>
    );
  }

  return (
    <section className={cn("ui-mu", className)}>
      <style href="ui-mu" precedence="default">
        {MU_CSS}
      </style>
      <div className="ui-mu__head">
        <div className="ui-mu__head-text">
          <h3 className="ui-mu__title">{words.title}</h3>
          <div className="ui-mu__total-row">
            <span className="ui-mu__total">{fmt(grand, metric)}</span>
            {delta}
          </div>
        </div>
        {metrics.length > 1 && (
          <div className="ui-mu__switch" role="group" aria-label={words.measure}>
            {metrics.map((m) => (
              <button
                key={m}
                type="button"
                className="ui-mu__switch-btn"
                aria-pressed={metric === m}
                onClick={() => setMetric(m)}
              >
                {words.metrics[m]}
              </button>
            ))}
          </div>
        )}
      </div>
      {grand > 0 ? (
        <div className="ui-mu__chart">
          {rows.map(({ company, models, total, index }) => {
            const side =
              index < Math.ceil(rows.length / 2) ? "right" : "left";
            return (
              <div
                key={company.id}
                className="ui-mu__col"
                onMouseEnter={() => setActive(company.id)}
                onMouseLeave={() =>
                  setActive((cur) => (cur === company.id ? null : cur))
                }
              >
                {active === company.id && (
                  <UsageCard id={cardId} row={rows[index]} side={side} metric={metric} value={fmt} />
                )}
                <button
                  type="button"
                  className="ui-mu__track"
                  aria-label={`${company.name}, ${fmt(total, metric)}`}
                  aria-describedby={active === company.id ? cardId : undefined}
                  onFocus={() => setActive(company.id)}
                  onBlur={() =>
                    setActive((cur) => (cur === company.id ? null : cur))
                  }
                >
                  {total > 0 &&
                    models.map(({ model, value, color }, i) => (
                      <span
                        key={model.id}
                        className="ui-mu__seg"
                        style={{
                          height: `${(value / tallest) * 100}%`,
                          background: color,
                          opacity: shade(i),
                        }}
                      />
                    ))}
                </button>
                <span className="ui-mu__logo" aria-hidden="true">
                  {company.logo}
                </span>
                <span
                  className={cn(
                    "ui-mu__name",
                    !company.logo && "ui-mu__name--only",
                  )}
                >
                  {company.name}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="ui-mu__empty">{words.empty}</div>
      )}
      {taskRows.length > 0 && (
        <section
          className="ui-mu__tasks"
          aria-label={
            activeRow ? words.tasksOf(activeRow.company.name) : words.allModels
          }
        >
          <h4 className="ui-mu__tasks-title">
            {activeRow ? activeRow.company.name : words.allModels}
          </h4>
          <div className="ui-mu__task-grid">
            {taskRows.map(([kind, value]) => {
              const meta = kinds?.[kind] ?? BUILTIN_TASKS[kind];
              return (
                <div key={kind} className="ui-mu__task">
                  {meta?.icon ? (
                    <span
                      className="ui-mu__task-icon"
                      style={meta.color ? { color: meta.color } : undefined}
                    >
                      {meta.icon}
                    </span>
                  ) : (
                    <span
                      className="ui-mu__task-icon ui-mu__task-icon--unknown"
                      style={meta?.color ? { background: meta.color } : undefined}
                      aria-hidden="true"
                    />
                  )}
                  <span className="ui-mu__task-name">{kinds?.[kind]?.label ?? words.kinds[kind] ?? kind}</span>
                  <span className="ui-mu__task-value">{fmt(value, metric)}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </section>
  );
}

type UsageCardProps = {
  id: string;
  row: {
    company: UsageCompany;
    models: { model: UsageModel; value: number; color: string }[];
    total: number;
  };
  side: "left" | "right";
  metric: UsageMetric;
  value: UsageByModelLabels["value"];
};

function UsageCard({ id, row, side, metric, value: fmt }: UsageCardProps) {
  return (
    <div
      id={id}
      className={cn(
        "ui-mu__card",
        side === "right" ? "ui-mu__card--right" : "ui-mu__card--left",
      )}
    >
      <div className="ui-mu__card-head">
        <span className="ui-mu__logo" aria-hidden="true">
          {row.company.logo}
        </span>
        <strong>{row.company.name}</strong>
        <span className="ui-mu__card-total">{fmt(row.total, metric)}</span>
      </div>
      {row.models.map(({ model, value, color }, i) => {
        const pct = row.total > 0 ? (value / row.total) * 100 : 0;
        return (
          <div key={model.id} className="ui-mu__card-row">
            <span
              className="ui-mu__dot"
              style={{ background: color, opacity: shade(i) }}
            />
            <span className="ui-mu__card-name">{model.name}</span>
            <span className="ui-mu__card-value">{fmt(value, metric)}</span>
            <span className="ui-mu__card-pct">
              {value > 0 && pct < 1 ? "<1%" : `${Math.round(pct)}%`}
            </span>
          </div>
        );
      })}
    </div>
  );
}

const MU_CSS = `
.ui-mu, .ui-mu * { box-sizing: border-box; }
:where(.ui-mu :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-mu {
  width: 100%;
  --ui-mu-surface: var(--jk-surface, #ffffff);
  --ui-mu-soft: var(--jk-fill, #f4f4f5);
  --ui-mu-border: var(--jk-line-strong, #e4e4e7);
  --ui-mu-ink: var(--jk-ink, #18181b);
  --ui-mu-muted: var(--jk-sub, #71717a);
  --ui-mu-focus: var(--jk-focus, #2563eb);
  --ui-mu-green: var(--jk-green-text, #15803d);
  --ui-mu-red: var(--jk-red-text, #c81e1e);
  --ui-mu-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-mu-chip: var(--jk-surface, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-mu {
  --ui-mu-surface: var(--jk-surface, #18181b);
  --ui-mu-soft: var(--jk-fill, #27272a);
  --ui-mu-border: var(--jk-line-strong, #3f3f46);
  --ui-mu-ink: var(--jk-ink, #fafafa);
  --ui-mu-muted: var(--jk-sub, #a1a1aa);
  --ui-mu-focus: var(--jk-focus, #60a5fa);
  --ui-mu-green: var(--jk-green-text, #4ade80);
  --ui-mu-red: var(--jk-red-text, #f87171);
  --ui-mu-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-mu-chip: var(--jk-surface, #3f3f46);
}
.ui-mu {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 14px;
  color: var(--ui-mu-ink);
  background: var(--ui-mu-surface);
  border: 1px solid var(--ui-mu-border);
  border-radius: var(--jk-radius-l, 12px);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-mu__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ui-mu__title {
  margin: 0;
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
  color: var(--ui-mu-muted);
}
.ui-mu__total-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-top: 4px;
}
.ui-mu__total {
  font-size: 22px;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.ui-mu__delta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 550;
}
.ui-mu__delta--good { color: var(--ui-mu-green); }
.ui-mu__delta--bad { color: var(--ui-mu-red); }
.ui-mu__switch {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border: 0;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-mu-track);
}
.ui-mu .ui-mu__switch-btn {
  appearance: none;
  border: 0;
  border-radius: var(--jk-radius-xs, 6px);
  padding: 0 8px;
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-mu-muted);
  background: transparent;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease; min-height: 24px;
}
.ui-mu .ui-mu__switch-btn[aria-pressed="true"] {
  color: var(--ui-mu-ink);
  background: var(--ui-mu-chip);
  box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent;
}
.ui-mu .ui-mu__switch-btn:focus-visible {
  outline: 2px solid var(--ui-mu-focus);
  outline-offset: 1px;
}
.ui-mu__chart {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 10px;
}
.ui-mu__col {
    flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.ui-mu .ui-mu__track {
  display: flex;
  flex-direction: column-reverse;
  width: 100%;
  max-width: 56px;
  height: 148px;
  padding: 0 0;
  border: 0;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-mu-soft);
  overflow: hidden;
  cursor: pointer;
}
.ui-mu .ui-mu__track:focus-visible {
  outline: 2px solid var(--ui-mu-focus);
  outline-offset: 2px;
}
.ui-mu__seg {
  display: block;
  width: 100%;
}
.ui-mu__logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  font-size: var(--jk-text-caption, 11px);
  line-height: 1;
}
.ui-mu__name {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 550;
  color: var(--ui-mu-muted);
}
.ui-mu__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 220px;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-mu-soft);
  color: var(--ui-mu-muted);
  font-size: var(--jk-text-small, 12.5px);
}
.ui-mu__card {
  position: absolute;
  pointer-events: none;
  bottom: 30px;
  z-index: 10;
  min-width: 220px;
  max-width: 280px;
  padding: 8px 10px;
  border: 1px solid var(--ui-mu-border);
  border-radius: var(--jk-radius, 10px);
  background: var(--ui-mu-surface);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.12);
  animation: ui-mu-card-in 120ms ease;
}
.ui-mu__card--right { right: 0; }
.ui-mu__card--left { left: 0; }
@keyframes ui-mu-card-in {
  from { opacity: 0; transform: translateY(3px); }
  to { opacity: 1; transform: translateY(0); }
}
.ui-mu__card-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-bottom: 8px;
  margin-bottom: 6px;
  border-bottom: 1px solid var(--ui-mu-border);
  font-size: var(--jk-text-small, 12.5px);
}
.ui-mu__card-total {
  margin-left: auto;
  font-weight: 600;
}
.ui-mu__card-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 3px 0;
  font-size: var(--jk-text-small, 12.5px);
}
.ui-mu__dot {
  flex: none;
  width: 9px;
  height: 9px;
  border-radius: 3px;
}
.ui-mu__card-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-mu__card-value {
  margin-left: auto;
  font-weight: 550;
}
.ui-mu__card-pct {
  flex: none;
  width: 40px;
  text-align: right;
  color: var(--ui-mu-muted);
}
.ui-mu__tasks { display: flex; flex-direction: column; gap: 6px; }
.ui-mu__tasks-title {
  margin: 0;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 550;
  color: var(--ui-mu-muted);
}
.ui-mu__task-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 5px;
}
.ui-mu__task {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border: 1px solid var(--ui-mu-border);
  border-radius: var(--jk-radius-s, 8px);
  font-size: var(--jk-text-small, 12.5px);
}
.ui-mu__task-icon {
  display: inline-flex;
  color: var(--ui-mu-muted);
}
.ui-mu__task-icon--unknown {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  background: var(--ui-mu-soft);
}
.ui-mu__task-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-mu__task-value {
  margin-left: auto;
  font-weight: 550;
}
@media (max-width: 420px) {
  .ui-mu__head { flex-direction: column; align-items: flex-start; }
  .ui-mu__name { display: none; }
  .ui-mu__name--only { display: block; }
  .ui-mu__task-grid { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-mu__card { animation: none; }
  .ui-mu .ui-mu__switch-btn { transition: none; }
}
`;
