"use client";

import { useEffect, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** One attempt in the chain. */
export interface FallbackAttempt {
  id: string;
  model: string;
  provider?: string;
  providerLogo?: ReactNode;
  region?: string;
  logo?: ReactNode;
  status: "waiting" | "trying" | "failed" | "answered" | "skipped";
  startedAt?: number;
  duration?: number;
  timeout?: number;
  cost?: number;
  reason?: string;
  note?: string;
  details?: string[];
}

export interface ChainEnd {
  name: string;
  logo?: ReactNode;
  text?: string;
  details?: string[];
}

export interface BackupModelsProps {
  attempts: FallbackAttempt[];
  route?: string;
  request?: ChainEnd;
  response?: ChainEnd;
  now?: number;
  onRetry?: () => void;
  labels?: Partial<BackupModelsLabels>;
  className?: string;
}

function hashOf(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function markCells(id: string): boolean[] {
  const h = hashOf(id);
  return Array.from({ length: 16 }, (_, i) => ((h >> i) & 1) === 1);
}

/** Every text the component writes itself. */
export type BackupModelsLabels = {
  title: string;
  request: string;
  response: string;
  status: Record<FallbackAttempt["status"], string>;
  state: string;
  provider: string;
  region: string;
  duration: string;
  timeout: string;
  cost: string;
  reason: string;
  retry: string;
  time: (ms: number) => string;
  money: (amount: number) => string;
};

const LABELS: BackupModelsLabels = {
  title: "Request",
  request: "Request",
  response: "Response",
  status: { waiting: "Waiting", trying: "Trying", failed: "Failed", answered: "Answered", skipped: "Skipped" },
  state: "Status",
  provider: "Provider",
  region: "Region",
  duration: "Duration",
  timeout: "Timeout",
  cost: "Cost",
  reason: "Reason",
  retry: "Retry",
  time: fmtDur,
  money: fmtCost,
};

const FBC_CSS = `
.ui-fbc, .ui-fbc * { box-sizing: border-box; }
:where(.ui-fbc :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-fbc {
  width: 100%;
  --ui-fbc-surface: var(--jk-surface, #ffffff);
  --ui-fbc-border: var(--jk-line-strong, #e4e4e7);
  --ui-fbc-ink: var(--jk-ink, #18181b);
  --ui-fbc-muted: var(--jk-sub, #71717a);
  --ui-fbc-blue: var(--jk-blue, #2563eb);
  --ui-fbc-green: var(--jk-green-text, #15803d);
  --ui-fbc-green-fill: var(--jk-green, #0abe3a);
  --ui-fbc-red: var(--jk-red-text, #c81e1e);
  --ui-fbc-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-fbc {
  --ui-fbc-surface: var(--jk-surface, #18181b);
  --ui-fbc-border: var(--jk-line-strong, #3f3f46);
  --ui-fbc-ink: var(--jk-ink, #fafafa);
  --ui-fbc-muted: var(--jk-sub, #a1a1aa);
  --ui-fbc-blue: var(--jk-blue, #60a5fa);
  --ui-fbc-green: var(--jk-green-text, #4ade80);
  --ui-fbc-green-fill: var(--jk-green, #0abe3a);
  --ui-fbc-red: var(--jk-red-text, #f87171);
  --ui-fbc-red-fill: var(--jk-red, #f44712);
}
.ui-fbc {
  border: 1px solid var(--ui-fbc-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-fbc-surface);
  color: var(--ui-fbc-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-fbc__head {
  display: flex; align-items: center; gap: 6px; padding: 7px 12px;
  border-bottom: 1px solid var(--ui-fbc-border);
}
.ui-fbc__mark { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; width: 15px; height: 15px; flex: none; }
.ui-fbc__mc { border-radius: 1px; background: var(--ui-fbc-border); }
.ui-fbc__mc--on { background: var(--ui-fbc-blue); }
.ui-fbc__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-fbc__stats { margin-left: auto; display: flex; gap: 6px; font-size: var(--jk-text-caption, 11px); color: var(--ui-fbc-muted); flex: none; }
.ui-fbc__flow { display: flex; align-items: stretch; gap: 0; padding: 12px 12px; }
.ui-fbc .ui-fbc__end {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px;
  border: 1px solid var(--ui-fbc-border); border-radius: var(--jk-radius-l, 12px); padding: 8px 12px;
  min-width: 120px; max-width: 150px; flex: none; cursor: pointer; background: none; text-align: center;
  font: inherit; color: var(--ui-fbc-ink); position: relative;
}
.ui-fbc .ui-fbc__end:hover { border-color: color-mix(in srgb, var(--ui-fbc-blue) 50%, var(--ui-fbc-border)); }
.ui-fbc__endlogo { display: inline-flex; width: 20px; height: 20px; }
.ui-fbc__endlogo svg { width: 100%; height: 100%; }
.ui-fbc__endname { font-size: var(--jk-text-small, 12.5px); font-weight: 600; overflow-wrap: anywhere; }
.ui-fbc__endtext { font-size: var(--jk-text-caption, 11px); color: var(--ui-fbc-muted); max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-fbc__card {
  position: absolute; top: calc(100% + 8px); left: 0; z-index: 5; width: 230px;
  border: 1px solid var(--ui-fbc-border); border-radius: var(--jk-radius, 10px); background: var(--ui-fbc-surface);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.14); padding: 7px 8px; text-align: left; cursor: default;
}
.ui-fbc__cardtitle { display: block; font-size: var(--jk-text-small, 12.5px); font-weight: 600; margin-bottom: 4px; }
.ui-fbc__cardtext { display: block; font-size: var(--jk-text-caption, 11px); color: var(--ui-fbc-muted); white-space: pre-wrap; margin-bottom: 6px; overflow-wrap: anywhere; }
.ui-fbc__carddetail { font-size: var(--jk-text-caption, 11px); color: var(--ui-fbc-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; overflow-wrap: anywhere; }
.ui-fbc__wire { display: flex; align-items: center; flex: none; width: 26px; }
.ui-fbc__wline { height: 2px; width: 100%; background: var(--ui-fbc-border); }
.ui-fbc__wline--fail { background: var(--ui-fbc-red-fill); }
.ui-fbc__wline--win { background: var(--ui-fbc-green-fill); }
.ui-fbc__chain { display: flex; flex-direction: column; gap: 6px; flex: 1; min-width: 0; }
.ui-fbc .ui-fbc__node {
  display: flex; align-items: center; gap: 6px; border: 1px solid var(--ui-fbc-border);
  border-radius: var(--jk-radius, 10px); padding: 5px 8px; cursor: pointer; background: none; font: inherit;
  color: var(--ui-fbc-ink); text-align: left; width: 100%; transition: border-color .12s; position: relative;
}
.ui-fbc .ui-fbc__node:hover { border-color: color-mix(in srgb, var(--ui-fbc-blue) 50%, var(--ui-fbc-border)); }
.ui-fbc .ui-fbc__node--trying { border-color: color-mix(in srgb, var(--ui-fbc-blue) 60%, var(--ui-fbc-border)); }
.ui-fbc .ui-fbc__node--answered { border-color: var(--ui-fbc-green-fill); box-shadow: 0 0 0 1px color-mix(in srgb, var(--ui-fbc-green-fill) 40%, transparent); }
.ui-fbc .ui-fbc__node--failed { border-color: color-mix(in srgb, var(--ui-fbc-red-fill) 45%, var(--ui-fbc-border)); }
.ui-fbc .ui-fbc__node--skipped { border-style: dashed; color: var(--ui-fbc-muted);  }
.ui-fbc__nlogo { display: inline-flex; width: 16px; height: 16px; flex: none; }
.ui-fbc__nlogo svg { width: 100%; height: 100%; }
.ui-fbc__nbody { display: flex; flex-direction: column; min-width: 0; gap: 1px; }
.ui-fbc__nmodel { font-size: var(--jk-text-caption, 11px); font-weight: 600; font-family: inherit; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-fbc__nmeta { font-size: var(--jk-text-caption, 11px); color: var(--ui-fbc-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-fbc__nright { margin-left: auto; display: flex; align-items: center; gap: 5px; flex: none; }
.ui-fbc__ndur { font-size: var(--jk-text-caption, 11px); color: var(--ui-fbc-muted); font-variant-numeric: tabular-nums; }
.ui-fbc__ndot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.ui-fbc__ndot--waiting { background: var(--ui-fbc-muted); }
.ui-fbc__ndot--trying { background: var(--ui-fbc-blue); animation: ui-fbc-pulse 1s ease-in-out infinite; }
.ui-fbc__ndot--failed { background: var(--ui-fbc-red-fill); }
.ui-fbc__ndot--answered { background: var(--ui-fbc-green-fill); }
.ui-fbc__ndot--skipped { background: var(--ui-fbc-border); }
.ui-fbc__reason { font-size: var(--jk-text-caption, 11px); color: var(--ui-fbc-red); margin-top: 1px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-fbc__ncard {
  position: absolute; top: calc(100% + 6px); left: 10px; z-index: 5; width: 220px;
  border: 1px solid var(--ui-fbc-border); border-radius: var(--jk-radius, 10px); background: var(--ui-fbc-surface);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.14); padding: 7px 8px; cursor: default; text-align: left;
}
.ui-fbc__ncardtitle { display: block; font-size: var(--jk-text-small, 12.5px); font-weight: 600; font-family: inherit; margin-bottom: 4px; }
.ui-fbc__ncardrow { display: flex; justify-content: space-between; gap: 6px; font-size: var(--jk-text-caption, 11px); padding: 1px 0; }
.ui-fbc__ncardkey { color: var(--ui-fbc-muted); }
.ui-fbc__note { font-size: var(--jk-text-caption, 11px); color: var(--ui-fbc-muted); margin-top: 4px; overflow-wrap: anywhere; }
.ui-fbc__detail { font-size: var(--jk-text-caption, 11px); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; color: var(--ui-fbc-muted); overflow-wrap: anywhere; margin-top: 3px; }
.ui-fbc .ui-fbc__retry {
  border: 1px solid var(--ui-fbc-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 10px;
  font: inherit; font-size: var(--jk-text-caption, 11px); cursor: pointer; background: var(--ui-fbc-surface); color: var(--ui-fbc-ink);
}
.ui-fbc .ui-fbc__retry:hover { border-color: var(--ui-fbc-blue); color: var(--ui-fbc-blue); }
@keyframes ui-fbc-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
@media (max-width: 640px) {
  .ui-fbc__flow { flex-direction: column; }
  .ui-fbc .ui-fbc__end { width: 100%; max-width: none; }
  .ui-fbc__chain { flex: none; }
  .ui-fbc__wire { justify-content: center; width: 100%; height: 16px; }
  .ui-fbc__wline { width: 2px; height: 100%; }
}
.ui-fbc .ui-fbc__end[data-idle] { border-style: dashed; color: var(--ui-fbc-muted); }
@media (prefers-reduced-motion: reduce) {
  .ui-fbc .ui-fbc__node { transition: none; }
  .ui-fbc__ndot--trying { animation: none; }
}
`;

function fmtDur(ms: number) {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 9950) return `${(ms / 1000).toFixed(1)}s`;
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

function fmtCost(usd: number) {
  if (usd === 0) return "$0";
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  return `$${usd.toFixed(usd < 1 ? 3 : 2)}`;
}

type Card = { kind: "req" } | { kind: "res" } | { kind: "node"; id: string };

export function BackupModels({
  attempts,
  route,
  request,
  response,
  now,
  onRetry,
  labels,
  className,
}: BackupModelsProps) {
  const words = { ...LABELS, ...labels };
  const [card, setCard] = useState<Card | null>(null);
  const [tick, setTick] = useState(0);
  const controlled = now !== undefined;
  const clock = now ?? Date.now();
  const live = attempts.some((a) => a.status === "trying" && a.startedAt !== undefined);
  useEffect(() => {
    if (controlled || !live) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [controlled, live]);

  const answered = attempts.find((a) => a.status === "answered");
  const allFailed =
    attempts.some((a) => a.status === "failed") && attempts.every((a) => a.status === "failed" || a.status === "skipped");

  const totalMs = attempts.reduce((sum, a) => {
    if (a.status === "answered" || a.status === "failed") {
      return sum + (a.duration ?? 0);
    }
    if (a.status === "trying" && a.startedAt !== undefined) {
      return sum + Math.max(0, clock - a.startedAt);
    }
    return sum;
  }, 0);
  const totalCost = attempts.reduce((s, a) => s + (a.cost ?? 0), 0);

  const endCard = (end: ChainEnd, kind: "req" | "res") =>
    card !== null && card.kind === kind ? (
      <span className="ui-fbc__card" role="tooltip">
        <span className="ui-fbc__cardtitle">{end.name}</span>
        {end.text ? <span className="ui-fbc__cardtext">{end.text}</span> : null}
        {(end.details ?? []).map((d, i) => (
          <div key={i} className="ui-fbc__carddetail">{d}</div>
        ))}
      </span>
    ) : null;

  return (
    <div className={cn("ui-fbc", className)} data-tick={tick} onKeyDown={(e) => e.key === "Escape" && setCard(null)}>
      <style href="ui-fbc" precedence="default">{FBC_CSS}</style>
      <div className="ui-fbc__head">
        <span className="ui-fbc__mark" aria-hidden="true">
          {markCells(route ?? words.title).map((on, i) => (
            <span key={i} className={cn("ui-fbc__mc", on && "ui-fbc__mc--on")} />
          ))}
        </span>
        <span className="ui-fbc__title">{words.title}</span>
        <span className="ui-fbc__stats">
          <span>{words.time(totalMs)}</span>
          {totalCost > 0 ? <span>{words.money(totalCost)}</span> : null}
        </span>
        {allFailed && onRetry !== undefined ? (
          <button type="button" className="ui-fbc__retry" onClick={onRetry}>
            {words.retry}
          </button>
        ) : null}
      </div>
      <div className="ui-fbc__flow">
        <button
          type="button"
          className="ui-fbc__end"
          aria-label={request?.name ?? words.request}
          onMouseEnter={() => setCard({ kind: "req" })}
          onMouseLeave={() => setCard(null)}
          onFocus={() => setCard({ kind: "req" })}
          onBlur={() => setCard(null)}
        >
          {request?.logo ? <span className="ui-fbc__endlogo">{request.logo}</span> : null}
          <span className="ui-fbc__endname">{request?.name ?? words.request}</span>
          {route ? <span className="ui-fbc__endtext">{route}</span> : null}
          {endCard(request ?? { name: words.request }, "req")}
        </button>
        <span className="ui-fbc__wire" aria-hidden="true">
          <span className="ui-fbc__wline" />
        </span>
        <div className="ui-fbc__chain">
          {attempts.map((a) => {
            const live = a.status === "trying" && a.startedAt !== undefined;
            const dur = live
              ? Math.max(0, clock - (a.startedAt ?? clock))
              : a.duration;
            return (
              <button
                key={a.id}
                type="button"
                className={cn(
                  "ui-fbc__node",
                  a.status === "trying" && "ui-fbc__node--trying",
                  a.status === "answered" && "ui-fbc__node--answered",
                  a.status === "failed" && "ui-fbc__node--failed",
                  a.status === "skipped" && "ui-fbc__node--skipped",
                )}
                aria-label={[a.model, words.status[a.status], a.reason].filter(Boolean).join(", ")}
                onMouseEnter={() => setCard({ kind: "node", id: a.id })}
                onMouseLeave={() => setCard(null)}
                onFocus={() => setCard({ kind: "node", id: a.id })}
                onBlur={() => setCard(null)}
              >
                {a.logo ?? a.providerLogo ? (
                  <span className="ui-fbc__nlogo">{a.logo ?? a.providerLogo}</span>
                ) : null}
                <span className="ui-fbc__nbody">
                  <span className="ui-fbc__nmodel">{a.model}</span>
                  <span className="ui-fbc__nmeta">
                    {[a.provider, a.region].filter(Boolean).join(" · ") || words.status[a.status]}
                  </span>
                  {a.status === "failed" && a.reason !== undefined ? (
                    <span className="ui-fbc__reason">{a.reason}</span>
                  ) : null}
                </span>
                <span className="ui-fbc__nright">
                  {dur !== undefined ? (
                    <span className="ui-fbc__ndur">{words.time(dur)}</span>
                  ) : null}
                  {a.cost !== undefined && a.status !== "waiting" && a.status !== "trying" ? (
                    <span className="ui-fbc__ndur">{words.money(a.cost)}</span>
                  ) : null}
                  <span className={cn("ui-fbc__ndot", `ui-fbc__ndot--${a.status}`)} aria-hidden="true" />
                </span>
                {card !== null && card.kind === "node" && card.id === a.id ? (
                  <span className="ui-fbc__ncard" role="tooltip">
                    <span className="ui-fbc__ncardtitle">{a.model}</span>
                    <div className="ui-fbc__ncardrow">
                      <span className="ui-fbc__ncardkey">{words.state}</span>
                      <span>{words.status[a.status]}</span>
                    </div>
                    {a.provider ? (
                      <div className="ui-fbc__ncardrow">
                        <span className="ui-fbc__ncardkey">{words.provider}</span>
                        <span>{a.provider}</span>
                      </div>
                    ) : null}
                    {a.region ? (
                      <div className="ui-fbc__ncardrow">
                        <span className="ui-fbc__ncardkey">{words.region}</span>
                        <span>{a.region}</span>
                      </div>
                    ) : null}
                    {dur !== undefined ? (
                      <div className="ui-fbc__ncardrow">
                        <span className="ui-fbc__ncardkey">{words.duration}</span>
                        <span>{words.time(dur)}</span>
                      </div>
                    ) : null}
                    {a.timeout !== undefined ? (
                      <div className="ui-fbc__ncardrow">
                        <span className="ui-fbc__ncardkey">{words.timeout}</span>
                        <span>{words.time(a.timeout)}</span>
                      </div>
                    ) : null}
                    {a.cost !== undefined ? (
                      <div className="ui-fbc__ncardrow">
                        <span className="ui-fbc__ncardkey">{words.cost}</span>
                        <span>{words.money(a.cost)}</span>
                      </div>
                    ) : null}
                    {a.reason ? (
                      <div className="ui-fbc__ncardrow">
                        <span className="ui-fbc__ncardkey">{words.reason}</span>
                        <span>{a.reason}</span>
                      </div>
                    ) : null}
                    {a.note ? <div className="ui-fbc__note">{a.note}</div> : null}
                    {(a.details ?? []).map((d, j) => (
                      <div key={j} className="ui-fbc__detail">{d}</div>
                    ))}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        <span className="ui-fbc__wire" aria-hidden="true">
          <span
            className={cn(
              "ui-fbc__wline",
              answered !== undefined && "ui-fbc__wline--win",
              allFailed && "ui-fbc__wline--fail",
            )}
          />
        </span>
        <button
          type="button"
          className="ui-fbc__end"
          aria-label={response?.name ?? words.response}
          onMouseEnter={() => setCard({ kind: "res" })}
          onMouseLeave={() => setCard(null)}
          onFocus={() => setCard({ kind: "res" })}
          onBlur={() => setCard(null)}
          data-idle={answered === undefined || undefined}
        >
          {response?.logo ? <span className="ui-fbc__endlogo">{response.logo}</span> : null}
          <span className="ui-fbc__endname">{response?.name ?? words.response}</span>
          {answered !== undefined && response?.text ? (
            <span className="ui-fbc__endtext">{response.text}</span>
          ) : null}
          {endCard(response ?? { name: words.response }, "res")}
        </button>
      </div>
    </div>
  );
}
