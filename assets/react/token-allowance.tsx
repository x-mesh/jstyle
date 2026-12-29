"use client";

import { type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Coins = (props: IconProps) => <Icon {...props}><path d="M13.744 17.736a6 6 0 1 1-7.48-7.48" /><path d="M15 6h1v4" /><path d="m6.134 14.768.866-.5 2 3.464" /><circle cx="16" cy="8" r="6" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type BudgetRun = {
  id: string;
  tokens: number;
  model?: string;
  label?: string;
};

export type BudgetModel = {
  id: string;
  name: string;
  color?: string;
};

/** Every text the component writes itself. */
export type TokenAllowanceLabels = {
  title: string;
  action: string;
  limit: (tokens: string) => string;
  average: (tokens: string) => string;
  run: (name: string, tokens: string, over: boolean) => string;
  empty: string;
};

const LABELS: TokenAllowanceLabels = {
  title: "Token budget",
  action: "Open",
  limit: (tokens) => `limit ${tokens}`,
  average: (tokens) => `avg ${tokens}`,
  run: (name, tokens, over) => `${name}: ${tokens}${over ? ", over the limit" : ""}`,
  empty: "No runs yet",
};

const TB_PALETTE = ["#22c55e", "#22d3ee", "#a78bfa", "#f59e0b", "#3b82f6"];

function tbHash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function fmtTb(n: number) {
  const short = (v: number) => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
  if (n >= 999_500) return `${short(n / 1_000_000)}M`;
  if (n >= 1_000) return `${short(n / 1_000)}k`;
  return String(Math.round(n));
}

const TB_CSS = `
.ui-tb, .ui-tb * { box-sizing: border-box; }
:where(.ui-tb :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-tb {
  width: 100%;
  --ui-tb-surface: var(--jk-surface, #ffffff);
  --ui-tb-border: var(--jk-line-strong, #e4e4e7);
  --ui-tb-ink: var(--jk-ink, #18181b);
  --ui-tb-muted: var(--jk-sub, #71717a);
  --ui-tb-green: var(--jk-green-text, #15803d);
  --ui-tb-red: var(--jk-red-text, #c81e1e);
  --ui-tb-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-tb {
  --ui-tb-surface: var(--jk-surface, #18181b);
  --ui-tb-border: var(--jk-line-strong, #3f3f46);
  --ui-tb-ink: var(--jk-ink, #fafafa);
  --ui-tb-muted: var(--jk-sub, #a1a1aa);
  --ui-tb-green: var(--jk-green-text, #4ade80);
  --ui-tb-red: var(--jk-red-text, #f87171);
  --ui-tb-red-fill: var(--jk-red, #f44712);
}
.ui-tb {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 12px 10px;
  border: 1px solid var(--ui-tb-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-tb-surface);
  color: var(--ui-tb-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-tb__head {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ui-tb__icon {
  display: inline-flex;
  color: var(--ui-tb-green);
}
.ui-tb__icon svg {
  width: 15px;
  height: 15px;
}
.ui-tb__title {
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
  letter-spacing: -0.01em;
}
.ui-tb .ui-tb__act {
  margin-left: auto;
  font: inherit;
  font-size: var(--jk-text-small, 12.5px);
  min-height: 24px; padding: 0 10px;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-tb-border);
  background: var(--ui-tb-surface);
  color: var(--ui-tb-ink);
  cursor: pointer;
  transition: border-color 0.15s ease;
}
.ui-tb .ui-tb__act:hover {
  border-color: var(--ui-tb-muted);
}
.ui-tb__chart {
  position: relative;
  height: 168px;
}
.ui-tb__plot {
  position: absolute;
  inset: 0 0 18px 44px;
}
.ui-tb__limit {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px dashed var(--ui-tb-red);
  pointer-events: none;
  z-index: 1;
}
.ui-tb__limitlbl {
  position: absolute;
  right: 0;
  bottom: 2px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-tb-red);
}
.ui-tb__bars {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  gap: 3px;
}
.ui-tb__bar {
  position: relative;
  flex: 1 1 0;
  min-width: 3px;
  border-radius: 3px 3px 0 0;
  overflow: hidden;
  transition: height 0.3s ease;
}
.ui-tb__empty {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: var(--jk-text-small, 12.5px);
  color: var(--ui-tb-muted);
}
.ui-tb__over {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  background: var(--ui-tb-red-fill);
}
.ui-tb__avg {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px solid var(--ui-tb-muted);
  pointer-events: none;
  z-index: 1;
}
.ui-tb__avgtag {
  position: absolute;
  right: 0;
  bottom: 2px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tb-muted);
}
.ui-tb__ticks {
  position: absolute;
  left: -44px;
  top: 0;
  bottom: 0;
  width: 38px;
  pointer-events: none;
}
.ui-tb__tick {
  position: absolute;
  left: 0;
  width: 38px;
  text-align: right;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tb-muted);
  transform: translateY(-50%);
}
.ui-tb__legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 8px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tb-muted);
}
.ui-tb__leg {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ui-tb__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.ui-tb__avgleg {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ui-tb__avgsw {
  width: 10px;
  height: 0;
  border-top: 1px solid var(--ui-tb-muted);
}
@media (prefers-reduced-motion: reduce) {
  .ui-tb__bar {
    transition: none;
  }
}
`;

export function TokenAllowance({
  runs,
  limit,
  models,
  icon,
  onAction,
  formatTokens = fmtTb,
  labels,
  className,
}: {
  runs: BudgetRun[];
  limit: number;
  models: BudgetModel[];
  icon?: ReactNode;
  onAction?: () => void;
  formatTokens?: (n: number) => string;
  labels?: Partial<TokenAllowanceLabels>;
  className?: string;
}) {
  const words = { ...LABELS, ...labels };
  const colorOf = (id?: string) => {
    if (!id) return "var(--ui-tb-muted)";
    const m = models.find((mm) => mm.id === id);
    if (m?.color) return m.color;
    const i = models.findIndex((mm) => mm.id === id);
    return TB_PALETTE[(i >= 0 ? i : tbHash(id)) % TB_PALETTE.length];
  };
  const maxY = Math.max(limit, ...runs.map((r) => r.tokens)) * 1.15 || 1;
  const avg = runs.length ? runs.reduce((s, r) => s + r.tokens, 0) / runs.length : 0;
  const used = models.filter((m) => runs.some((r) => r.model === m.id));
  const leg = used.length ? used : models;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxY);

  return (
    <>
      <style href="ui-tb" precedence="default">
        {TB_CSS}
      </style>
      <div className={cn("ui-tb", className)}>
        <div className="ui-tb__head">
          <span className="ui-tb__icon">{icon ?? <Coins aria-hidden />}</span>
          <span className="ui-tb__title">{words.title}</span>
          {onAction ? (
            <button type="button" className="ui-tb__act" onClick={onAction}>
              {words.action}
            </button>
          ) : null}
        </div>
        <div className="ui-tb__chart">
          <div className="ui-tb__plot">
            <div className="ui-tb__ticks" aria-hidden>
              {ticks.map((t, i) => (
                <span
                  key={i}
                  className="ui-tb__tick"
                  style={{ top: `${(1 - t / maxY) * 100}%` }}
                >
                  {formatTokens(t)}
                </span>
              ))}
            </div>
            <div
              className="ui-tb__limit"
              style={{ top: `${(1 - limit / maxY) * 100}%` }}
            >
              <span className="ui-tb__limitlbl">{words.limit(formatTokens(limit))}</span>
            </div>
            {avg > 0 ? (
              <div
                className="ui-tb__avg"
                style={{ top: `${(1 - avg / maxY) * 100}%` }}
              >
                <span className="ui-tb__avgtag">{words.average(formatTokens(avg))}</span>
              </div>
            ) : null}
            {runs.length === 0 ? <div className="ui-tb__empty">{words.empty}</div> : null}
            <div className="ui-tb__bars">
              {runs.map((r) => {
                const h = Math.min(100, (r.tokens / maxY) * 100);
                const over =
                  r.tokens > limit ? ((r.tokens - limit) / r.tokens) * 100 : 0;
                return (
                  <div
                    key={r.id}
                    className="ui-tb__bar"
                    style={{ height: `${h}%`, background: colorOf(r.model) }}
                    role="img"
                    aria-label={words.run(r.label ?? r.id, formatTokens(r.tokens), over > 0)}
                    title={`${r.label ?? r.id} — ${formatTokens(r.tokens)}`}
                  >
                    {over > 0 ? (
                      <span className="ui-tb__over" style={{ height: `${over}%` }} />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="ui-tb__legend">
          {leg.map((m) => (
            <span key={m.id} className="ui-tb__leg">
              <span
                className="ui-tb__dot"
                style={{ background: colorOf(m.id) }}
              />
              {m.name}
            </span>
          ))}
          {avg > 0 ? (
            <span className="ui-tb__avgleg">
              <span className="ui-tb__avgsw" />
              {words.average(formatTokens(avg))}
            </span>
          ) : null}
        </div>
      </div>
    </>
  );
}
