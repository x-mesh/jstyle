"use client";

import { useState, type KeyboardEvent, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ShieldAlert = (props: IconProps) => <Icon {...props}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="M12 8v4" /><path d="M12 16h.01" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface RouterModel {
  id: string;
  name: string;
  /** Shown on hover. */
  provider?: string;
  logo?: ReactNode;
  color?: string;
  /** Latency in seconds. */
  p95: number;
  /** Price per 1K tokens in dollars. */
  cost: number;
}

export interface RouterStrategy {
  id: string;
  label: string;
  /** Each model's part of the traffic by id, scaled to add up to 100%. */
  shares: Record<string, number>;
}

export interface RouterPolicy {
  strategy: string;
  fallback: { enabled: boolean; from: string; to: string };
}

export interface RequestSplitProps {
  models: RouterModel[];
  strategies: RouterStrategy[];
  /** The policy that's live now: where it starts, and what Deploy compares with. Pass the new one after a deploy. */
  live: RouterPolicy;
  /** The live policy's version. */
  version?: number;
  /** Where it runs — "chat-prod". */
  environment?: string;
  /** Deploys the policy — a returned promise keeps the button at Deploying and a rejected one shows that it failed. */
  onDeploy?: (policy: RouterPolicy) => void | Promise<void>;
  /** Every edit to the strategy or the fallback. */
  onChange?: (policy: RouterPolicy) => void;
  labels?: Partial<RequestSplitLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type RequestSplitLabels = {
  title: string;
  version: (n: number) => string;
  strategy: string;
  onFailure: (model: string) => string;
  blended: string;
  fallback: string;
  from: string;
  to: string;
  deploy: string;
  deploying: string;
  failed: string;
  time: (ms: number) => string;
  money: (amount: number) => string;
};

const LABELS: RequestSplitLabels = {
  title: "Model router",
  version: (n) => `Policy v${n}`,
  strategy: "Routing strategy",
  onFailure: (model) => `on failure → ${model}`,
  blended: "Blended cost / 1K",
  fallback: "Fallback",
  from: "Fallback from model",
  to: "Fallback to model",
  deploy: "Deploy",
  deploying: "Deploying",
  failed: "Deploy failed",
  time: (ms) => `${(ms / 1000).toFixed(2)}s`,
  money: mrtMoney,
};

const MRT_COLORS = ["#8b5cf6", "#3b82f6", "#14b8a6", "#f97316", "#ec4899", "#22c55e"];

function mrtColor(model: RouterModel, index: number): string {
  return model.color ?? MRT_COLORS[index % MRT_COLORS.length] ?? "#3b82f6";
}

function mrtShare(shares: Record<string, number>, id: string, models: RouterModel[]): number {
  const sum = models.reduce((a, m) => a + Math.max(shares[m.id] ?? 0, 0), 0);
  if (sum <= 0) return 0;
  return (Math.max(shares[id] ?? 0, 0) / sum) * 100;
}

function mrtBlended(shares: Record<string, number>, models: RouterModel[]): number {
  return models.reduce((a, m) => a + (mrtShare(shares, m.id, models) / 100) * m.cost, 0);
}

function mrtMoney(v: number): string {
  if (v >= 0.01) return `$${v.toFixed(4).replace(/0+$/, "").replace(/\.$/, "")}`;
  return v > 0 ? `$${Number(v.toPrecision(2)).toFixed(8).replace(/0+$/, "")}` : "$0";
}

const MRT_CSS = `
.ui-mrt, .ui-mrt * { box-sizing: border-box; }
:where(.ui-mrt :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-mrt {
  width: 100%;
  --ui-mrt-surface: var(--jk-surface, #ffffff);
  --ui-mrt-border: var(--jk-line-strong, #e4e4e7);
  --ui-mrt-ink: var(--jk-ink, #18181b);
  --ui-mrt-muted: var(--jk-sub, #71717a);
  --ui-mrt-focus: var(--jk-focus, #2563eb);
  --ui-mrt-primary: var(--jk-primary, #18181b);
  --ui-mrt-on-primary: var(--jk-on-primary, #ffffff);
  --ui-mrt-green: var(--jk-green-text, #15803d);
  --ui-mrt-red: var(--jk-red-text, #c81e1e);
  --ui-mrt-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-mrt-chip: var(--jk-surface, #ffffff);
  --ui-mrt-off: var(--jk-disabled, #cacccd);
  --ui-mrt-offbg: var(--jk-fill-2, #efeff0);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-mrt {
  --ui-mrt-surface: var(--jk-surface, #18181b);
  --ui-mrt-border: var(--jk-line-strong, #3f3f46);
  --ui-mrt-ink: var(--jk-ink, #fafafa);
  --ui-mrt-muted: var(--jk-sub, #a1a1aa);
  --ui-mrt-focus: var(--jk-focus, #60a5fa);
  --ui-mrt-primary: var(--jk-primary, #fafafa);
  --ui-mrt-on-primary: var(--jk-on-primary, #18181b);
  --ui-mrt-green: var(--jk-green-text, #4ade80);
  --ui-mrt-red: var(--jk-red-text, #f87171);
  --ui-mrt-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-mrt-chip: var(--jk-surface, #3f3f46);
  --ui-mrt-off: var(--jk-disabled, #4f5152);
  --ui-mrt-offbg: var(--jk-fill-2, #2f2f30);
}
.ui-mrt {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-mrt-ink); font-size: var(--jk-text-small, 12.5px);
}
.ui-mrt__root {
  display: flex; flex-direction: column; gap: 8px;
  border: 1px solid var(--ui-mrt-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-mrt-surface); padding: 10px 12px;
}
.ui-mrt__head { display: flex; align-items: center; gap: 6px; }
.ui-mrt__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-mrt__env {
  font-size: var(--jk-text-caption, 11px); font-family: inherit; color: var(--ui-mrt-muted);
  border: 1px solid var(--ui-mrt-border); border-radius: var(--jk-radius-pill, 999px); padding: 1px 7px;
}
.ui-mrt__ver { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-mrt-muted); }
.ui-mrt__switch {
  display: inline-flex; gap: 2px; border: 0;
  border-radius: var(--jk-radius-s, 8px); padding: 2px; align-self: flex-start; background: var(--ui-mrt-track);
}
.ui-mrt .ui-mrt__stab {
  cursor: pointer; border: 0; border-radius: var(--jk-radius-xs, 6px); padding: 0 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600;
  background: transparent; color: var(--ui-mrt-muted); min-height: 24px;
}
.ui-mrt .ui-mrt__stab:hover { color: var(--ui-mrt-ink); }
.ui-mrt .ui-mrt__stab:focus-visible { outline: 2px solid var(--ui-mrt-focus); outline-offset: 1px; }
.ui-mrt .ui-mrt__stab--on, .ui-mrt .ui-mrt__stab--on:hover { background: var(--ui-mrt-chip); color: var(--ui-mrt-ink); box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent; }
.ui-mrt__flow { display: flex; flex-direction: column; gap: 5px; }
.ui-mrt__lane {
  display: grid; grid-template-columns: minmax(0, 1.3fr) 92px 58px 58px 58px;
  align-items: center; gap: 2px 6px;
}
.ui-mrt__model { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ui-mrt__mark {
  width: 18px; height: 18px; border-radius: 5px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-mrt-ink); background: color-mix(in srgb, var(--tone) 24%, var(--ui-mrt-surface));
}
.ui-mrt__mname { font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-mrt__mprov { font-size: var(--jk-text-caption, 11px); color: var(--ui-mrt-muted); flex: none; }
.ui-mrt__lanebar { display: flex; align-items: center; height: 14px; }
.ui-mrt__streak {
  height: 3px; border-radius: 2px;
  transition: width 0.25s ease;
}
.ui-mrt__share { font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; text-align: right; }
.ui-mrt__num { font-size: var(--jk-text-caption, 11px); color: var(--ui-mrt-muted); font-variant-numeric: tabular-nums; text-align: right; }
.ui-mrt__fbline {
  grid-column: 1 / -1; padding-left: 25px; display: inline-flex; align-items: center; gap: 3px;
  font-size: var(--jk-text-caption, 11px); color: var(--ui-mrt-muted);
}
.ui-mrt__foot {
  display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap;
  border-top: 1px solid var(--ui-mrt-border); padding-top: 10px;
}
.ui-mrt__blend { display: flex; flex-direction: column; gap: 1px; margin-right: auto; }
.ui-mrt__blendlabel { font-size: var(--jk-text-caption, 11px); letter-spacing: 0.06em; text-transform: uppercase; color: var(--ui-mrt-muted); }
.ui-mrt__blendval { font-size: var(--jk-text-small, 12.5px); font-weight: 700; font-variant-numeric: tabular-nums; }
.ui-mrt__blenddelta { font-size: var(--jk-text-caption, 11px); }
.ui-mrt__blenddelta--down { color: var(--ui-mrt-green); }
.ui-mrt__blenddelta--up { color: var(--ui-mrt-red); }
.ui-mrt__fail { font-size: var(--jk-text-caption, 11px); color: var(--ui-mrt-red); }
.ui-mrt__fb { display: flex; align-items: center; gap: 4px; }
.ui-mrt__fblab { font-size: var(--jk-text-caption, 11px); color: var(--ui-mrt-muted); display: inline-flex; align-items: center; gap: 4px; }
.ui-mrt .ui-mrt__fbsel {
  font: inherit; font-size: var(--jk-text-caption, 11px); color: var(--ui-mrt-ink);
  border: 1px solid var(--ui-mrt-border); border-radius: var(--jk-radius-xs, 6px); padding: 0 24px 0 7px;
  background: var(--ui-mrt-surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%2377797c' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E") no-repeat right 6px center / 14px; appearance: none; min-height: 24px;
}
.ui-mrt .ui-mrt__fbsel:focus-visible { outline: 2px solid var(--ui-mrt-focus); outline-offset: 1px; }
.ui-mrt .ui-mrt__deploy {
  cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
  border: 0; border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 12px;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600;
  background: var(--ui-mrt-primary); color: var(--ui-mrt-on-primary);
}
.ui-mrt .ui-mrt__deploy:hover { filter: brightness(1.08); }
.ui-mrt .ui-mrt__deploy:disabled { opacity: 1; cursor: default; background: var(--ui-mrt-offbg); color: var(--ui-mrt-muted); }
.ui-mrt .ui-mrt__deploy:focus-visible { outline: 2px solid var(--ui-mrt-focus); outline-offset: 2px; }
.ui-mrt__spin {
  width: 10px; height: 10px; border-radius: var(--jk-radius-pill, 999px);
  border: 2px solid color-mix(in srgb, currentColor 45%, transparent);
  border-top-color: currentColor; animation: mrt-spin 0.7s linear infinite;
}
@media (max-width: 520px) {
  .ui-mrt__lane { grid-template-columns: minmax(0, 1fr) 40px 48px 52px; }
  .ui-mrt__lanebar { grid-column: 1 / -1; grid-row: 2; height: 6px; }
}
@keyframes mrt-spin { to { transform: rotate(360deg); } }
.ui-mrt__fblab input { appearance: none; display: inline-grid; place-items: center; flex: none; width: 18px; height: 18px; margin: 0; border: 1.5px solid var(--ui-mrt-border); border-radius: 5px; background: var(--ui-mrt-surface); cursor: pointer; }
.ui-mrt__fblab input:checked { border-color: var(--ui-mrt-primary); background: var(--ui-mrt-primary); }
.ui-mrt__fblab input:checked::before { content: ""; width: 8px; height: 5px; border-left: 2px solid var(--ui-mrt-on-primary); border-bottom: 2px solid var(--ui-mrt-on-primary); transform: translateY(-1px) rotate(-45deg); }
@media (prefers-reduced-motion: reduce) {
  .ui-mrt__streak { transition: none; }
  .ui-mrt__spin { animation: none; }
}
`;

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

export function RequestSplit({
  models,
  strategies,
  live,
  version,
  environment,
  onDeploy,
  onChange,
  labels,
  className,
}: RequestSplitProps) {
  const words = { ...LABELS, ...labels };
  const [strategy, setStrategy] = useState(live.strategy);
  const [fallback, setFallback] = useState(live.fallback);
  const [deploying, setDeploying] = useState(false);
  const [failed, setFailed] = useState(false);

  const policy = (): RouterPolicy => ({
    strategy,
    fallback: { ...fallback },
  });

  function commit(next: { strategy?: string; fallback?: RouterPolicy["fallback"] }) {
    const ns = next.strategy ?? strategy;
    const nf = next.fallback ?? fallback;
    setStrategy(ns);
    setFallback(nf);
    setFailed(false);
    onChange?.({ strategy: ns, fallback: { ...nf } });
  }

  async function deploy() {
    setFailed(false);
    setDeploying(true);
    try {
      await onDeploy?.(policy());
    } catch {
      setFailed(true);
    }
    setDeploying(false);
  }
  const changed =
    strategy !== live.strategy ||
    fallback.enabled !== live.fallback.enabled ||
    fallback.from !== live.fallback.from ||
    fallback.to !== live.fallback.to;

  const active =
    strategies.find((s) => s.id === strategy) ?? strategies[0];
  const liveBlended = mrtBlended(
    strategies.find((s) => s.id === live.strategy)?.shares ?? {},
    models,
  );
  const blended = active !== undefined ? mrtBlended(active.shares, models) : 0;
  const delta = blended - liveBlended;

  const fbTo = models.find((m) => m.id === fallback.to);
  const fbFrom = models.find((m) => m.id === fallback.from);

  return (
    <div className={cn("ui-mrt", className)}>
      <style href="ui-mrt" precedence="default">
        {MRT_CSS}
      </style>
      <section
        className="ui-mrt__root"
        aria-label={words.title}
        role="region"
      >
        <div className="ui-mrt__head">
          <span className="ui-mrt__title">{words.title}</span>
          {environment !== undefined && (
            <span className="ui-mrt__env">{environment}</span>
          )}
          {version !== undefined && (
            <span className="ui-mrt__ver">{words.version(version)}</span>
          )}
        </div>

        <div className="ui-mrt__switch" role="tablist" onKeyDown={moveChoice} aria-label={words.strategy}>
          {strategies.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={s.id === strategy}
              className={cn(
                "ui-mrt__stab",
                s.id === strategy && "ui-mrt__stab--on",
              )}
              onClick={() => commit({ strategy: s.id })}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="ui-mrt__flow">
          {models.map((m, i) => {
            const color = mrtColor(m, i);
            const share =
              active !== undefined ? mrtShare(active.shares, m.id, models) : 0;
            return (
              <div key={m.id} className="ui-mrt__lane">
                <span className="ui-mrt__model" title={m.provider}>
                  <span
                    className="ui-mrt__mark"
                    style={{ ["--tone" as string]: color }}
                    aria-hidden="true"
                  >
                    {m.logo ?? m.name.charAt(0)}
                  </span>
                  <span className="ui-mrt__mname">{m.name}</span>
                </span>
                <span className="ui-mrt__lanebar">
                  <span
                    className="ui-mrt__streak"
                    style={{
                      width: share > 0 ? `${Math.max(share, 2)}%` : 0,
                      background: color,
                    }}
                  />
                </span>
                <span className="ui-mrt__share">{Math.round(share)}%</span>
                <span className="ui-mrt__num">{words.time(m.p95 * 1000)}</span>
                <span className="ui-mrt__num">{words.money(m.cost)}</span>
                {fallback.enabled && fbFrom?.id === m.id && fbTo !== undefined && (
                  <span className="ui-mrt__fbline">
                    <ShieldAlert size={9} aria-hidden="true" />
                    {words.onFailure(fbTo.name)}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="ui-mrt__foot">
          <span className="ui-mrt__blend">
            <span className="ui-mrt__blendlabel">{words.blended}</span>
            <span className="ui-mrt__blendval">
              {words.money(blended)}{" "}
              {Math.abs(delta) > 0.000001 && (
                <span
                  className={cn(
                    "ui-mrt__blenddelta",
                    delta < 0 ? "ui-mrt__blenddelta--down" : "ui-mrt__blenddelta--up",
                  )}
                >
                  {delta < 0 ? "−" : "+"}
                  {words.money(Math.abs(delta))}
                </span>
              )}
            </span>
          </span>
          <span className="ui-mrt__fb">
            <label className="ui-mrt__fblab">
              <input
                type="checkbox"
                checked={fallback.enabled}
                onChange={(e) =>
                  commit({ fallback: { ...fallback, enabled: e.target.checked } })
                }
              />
              {words.fallback}
            </label>
            <select
              className="ui-mrt__fbsel"
              aria-label={words.from}
              value={fallback.from}
              disabled={!fallback.enabled}
              onChange={(e) =>
                commit({ fallback: { ...fallback, from: e.target.value, to: e.target.value === fallback.to ? fallback.from : fallback.to } })
              }
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <span aria-hidden="true">→</span>
            <select
              className="ui-mrt__fbsel"
              aria-label={words.to}
              value={fallback.to}
              disabled={!fallback.enabled}
              onChange={(e) =>
                commit({ fallback: { ...fallback, to: e.target.value, from: e.target.value === fallback.from ? fallback.to : fallback.from } })
              }
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </span>
          {failed && <span className="ui-mrt__fail" role="alert">{words.failed}</span>}
          <button
            type="button"
            className="ui-mrt__deploy"
            onClick={deploy}
            disabled={deploying || !changed}
          >
            {deploying && <span className="ui-mrt__spin" aria-hidden="true" />}
            {deploying ? words.deploying : words.deploy}
          </button>
        </div>
      </section>
    </div>
  );
}
