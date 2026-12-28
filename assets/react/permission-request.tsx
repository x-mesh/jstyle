"use client";

import { useEffect, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

function pqDur(min: number): string {
  if (min >= 60 && min % 60 === 0) return `${min / 60}h`;
  if (min >= 60) return `${Math.floor(min / 60)}h ${min % 60}m`;
  return `${min}m`;
}

export type PermissionScope = "once" | "timed" | "always";

export interface PermissionDecision {
  allow: boolean;
  scope: PermissionScope;
  /** When the decision was made. */
  at: number;
  /** End of a timed grant. */
  until?: number;
}

export interface PermissionPreviewRow {
  id: string;
  label: string;
  /** Right-aligned, e.g. "+12 −4". */
  meta?: string;
  icon?: ReactNode;
}

export interface PermissionRequestProps {
  agent: { name: string; model?: string; avatar?: ReactNode };
  /** Read after "wants to", e.g. "push to main". */
  action: string;
  /** Where, e.g. "acme/web" — shown under the title with toolIcon. */
  target?: string;
  toolIcon?: ReactNode;
  /** Destructive turns Allow red and leaves out Always. */
  risk?: "safe" | "risky" | "destructive";
  reason?: string;
  /** Exactly what will happen — files, recipients, amounts. */
  preview?: PermissionPreviewRow[];
  previewTitle?: string;
  previewLimit?: number;
  /** The choices of how long; one choice hides the switch. */
  scopes?: PermissionScope[];
  scope?: PermissionScope;
  defaultScope?: PermissionScope;
  onScopeChange?: (scope: PermissionScope) => void;
  /** Minutes a timed grant holds. */
  duration?: number;
  decision?: PermissionDecision | null;
  defaultDecision?: PermissionDecision | null;
  /** null for Revoke, Change or Ask again. */
  onDecisionChange?: (decision: PermissionDecision | null) => void;
  /** The clock for the time left — without it the card ticks every second while a timed grant runs. */
  now?: number;
  /** Replaces the built-in English text. */
  labels?: Partial<PermissionLabels>;
  className?: string;
}

export type PermissionLabels = {
  /** Read right after the agent's name. */
  asks: (action: string) => string;
  region: (action: string) => string;
  risk: Record<"risky" | "destructive", string>;
  allowFor: string;
  once: string;
  timed: (minutes: number) => string;
  always: string;
  more: (count: number) => string;
  allow: string;
  deny: string;
  allowed: string;
  denied: string;
  left: (minutes: number) => string;
  expired: string;
  revoke: string;
  change: string;
  askAgain: string;
};

const LABELS: PermissionLabels = {
  asks: (action) => `wants to ${action}`,
  region: (action) => `Permission: ${action}`,
  risk: { risky: "risky", destructive: "destructive" },
  allowFor: "Allow for",
  once: "Once",
  timed: pqDur,
  always: "Always",
  more: (count) => `${count} more`,
  allow: "Allow",
  deny: "Deny",
  allowed: "Allowed",
  denied: "Denied",
  left: (minutes) => `${pqDur(minutes)} left`,
  expired: "Expired",
  revoke: "Revoke",
  change: "Change",
  askAgain: "Ask again",
};

function pqInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}

const PQ_CSS = `
.ui-pq, .ui-pq * { box-sizing: border-box; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-pq {
  --ui-pq-ink: var(--jk-ink, #1c2430);
  --ui-pq-surface: var(--jk-surface, #ffffff);
  --ui-pq-border: var(--jk-line-strong, #dde3ea);
  --ui-pq-muted: var(--jk-sub, #64748b);
  --ui-pq-focus: var(--jk-focus, #3b82f6);
  --ui-pq-accent: var(--jk-blue, #1d4ed8);
  --ui-pq-primary: var(--jk-primary, #2563eb);
  --ui-pq-primary-hover: var(--jk-primary-hover, #1d4ed8);
  --ui-pq-on-primary: var(--jk-on-primary, #ffffff);
  --ui-pq-danger: var(--jk-red-text, #c81e1e);
  --ui-pq-ok: var(--jk-green-text, #15803d);
  --ui-pq-amber: var(--jk-warm-text, #9a4307);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-pq-ink); font-size: 12.5px;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-pq {
  --ui-pq-ink: var(--jk-ink, #e6eaf0);
  --ui-pq-surface: var(--jk-surface, #151a22);
  --ui-pq-border: var(--jk-line-strong, #2a323e);
  --ui-pq-muted: var(--jk-sub, #8b96a5);
  --ui-pq-accent: var(--jk-blue, #60a5fa);
  --ui-pq-danger: var(--jk-red-text, #f87171);
  --ui-pq-ok: var(--jk-green-text, #4ade80);
  --ui-pq-amber: var(--jk-warm-text, #fbbf24);
}
.ui-pq__root {
  border: 1px solid var(--ui-pq-border); border-radius: var(--jk-radius-l, 14px);
  background: var(--ui-pq-surface); max-width: 460px; overflow: hidden;
}
.ui-pq__head { display: flex; align-items: center; gap: 10px; padding: 13px 15px 10px; }
.ui-pq__avatar {
  width: 30px; height: 30px; border-radius: var(--jk-radius-s, 9px); flex: none; overflow: hidden;
  display: inline-flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--ui-pq-accent) 10%, var(--ui-pq-surface));
  color: var(--ui-pq-accent); font-size: 11px; font-weight: 700;
}
.ui-pq__who { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.ui-pq__title { font-size: 13px; font-weight: 700; }
.ui-pq__title span { font-weight: 400; }
.ui-pq__model { font-size: 10.5px; color: var(--ui-pq-muted); }
.ui-pq__target {
  display: flex; align-items: center; gap: 6px; padding: 0 15px 10px;
  font-size: 11.5px; color: var(--ui-pq-muted);
  font-family: ui-monospace, monospace;
}
.ui-pq__tags { display: inline-flex; gap: 4px; margin-left: auto; }
.ui-pq__tag {
  font-size: 9px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;
  border-radius: var(--jk-radius-pill, 999px); padding: 2px 8px;
}
.ui-pq__tag--risky { color: var(--ui-pq-amber); background: color-mix(in srgb, var(--ui-pq-amber) 10%, transparent); }
.ui-pq__tag--destructive { color: var(--ui-pq-danger); background: color-mix(in srgb, var(--ui-pq-danger) 8%, transparent); }
.ui-pq__reason { padding: 0 15px 11px; margin: 0; font-size: 11.5px; line-height: 1.5; color: var(--ui-pq-muted); }
.ui-pq__preview { border-top: 1px solid var(--ui-pq-border); padding: 9px 15px 10px; display: flex; flex-direction: column; gap: 5px; }
.ui-pq__prevtitle { font-size: 9.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ui-pq-muted); }
.ui-pq__prow { display: flex; align-items: center; gap: 7px; font-size: 11.5px; }
.ui-pq__picon { flex: none; display: inline-flex; color: var(--ui-pq-muted); }
.ui-pq__plabel { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-pq__pmeta { margin-left: auto; flex: none; font-size: 10.5px; color: var(--ui-pq-muted); font-variant-numeric: tabular-nums; }
.ui-pq__more { font-size: 10.5px; color: var(--ui-pq-muted); }
.ui-pq__foot { display: flex; align-items: center; gap: 8px; border-top: 1px solid var(--ui-pq-border); padding: 10px 15px; }
.ui-pq__switch { display: inline-flex; gap: 2px; border: 1px solid var(--ui-pq-border); border-radius: var(--jk-radius-s, 8px); padding: 2px; margin-right: auto; }
.ui-pq .ui-pq__sopt {
  cursor: pointer; border: 0; border-radius: var(--jk-radius-xs, 6px); padding: 3px 9px;
  font: inherit; font-size: 10.5px; font-weight: 600;
  background: transparent; color: var(--ui-pq-muted);
}
.ui-pq .ui-pq__sopt:hover { color: var(--ui-pq-ink); }
.ui-pq .ui-pq__sopt:focus-visible { outline: 2px solid var(--ui-pq-focus); outline-offset: 1px; }
.ui-pq .ui-pq__sopt--on, .ui-pq .ui-pq__sopt--on:hover { background: color-mix(in srgb, var(--ui-pq-ink) 10%, transparent); color: var(--ui-pq-ink); }
.ui-pq .ui-pq__btn {
  cursor: pointer; border: 1px solid var(--ui-pq-border); border-radius: var(--jk-radius-s, 8px);
  padding: 5px 13px; font: inherit; font-size: 11.5px; font-weight: 650;
  background: var(--ui-pq-surface); color: var(--ui-pq-ink);
}
.ui-pq .ui-pq__btn:hover { border-color: var(--ui-pq-muted); }
.ui-pq .ui-pq__btn:focus-visible { outline: 2px solid var(--ui-pq-focus); outline-offset: 1px; }
.ui-pq .ui-pq__btn--allow { background: var(--ui-pq-primary); border-color: transparent; color: var(--ui-pq-on-primary); }
.ui-pq .ui-pq__btn--allow:hover { background: var(--ui-pq-primary-hover); border-color: transparent; }
.ui-pq .ui-pq__btn--allowdanger { background: var(--ui-pq-danger); border-color: transparent; color: var(--ui-pq-surface); }
.ui-pq .ui-pq__btn--allowdanger:hover { background: color-mix(in srgb, var(--ui-pq-danger) 88%, var(--ui-pq-ink)); border-color: transparent; }
.ui-pq__fold { display: flex; align-items: center; gap: 8px; padding: 10px 15px; }
.ui-pq__foldtext { display: flex; align-items: center; gap: 7px; min-width: 0; font-size: 11.5px; }
.ui-pq__foldstate { font-weight: 700; flex: none; }
.ui-pq__foldstate--allow { color: var(--ui-pq-ok); }
.ui-pq__foldstate--deny { color: var(--ui-pq-danger); }
.ui-pq__foldwhat { color: var(--ui-pq-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-pq__left { flex: none; font-size: 10.5px; color: var(--ui-pq-muted); font-variant-numeric: tabular-nums; margin-left: auto; }
.ui-pq__foldbtns { display: inline-flex; gap: 6px; flex: none; margin-left: 8px; }
`;

export function PermissionRequest({
  agent,
  action,
  target,
  toolIcon,
  risk,
  reason,
  preview,
  previewTitle = "What will happen",
  previewLimit = 3,
  scopes,
  scope: scopeProp,
  defaultScope = "once",
  onScopeChange,
  duration = 60,
  decision: decisionProp,
  defaultDecision = null,
  onDecisionChange,
  now,
  labels,
  className,
}: PermissionRequestProps) {
  const text = { ...LABELS, ...labels };
  const [innerDecision, setInnerDecision] = useState<PermissionDecision | null>(
    defaultDecision,
  );
  const [innerScope, setInnerScope] = useState<PermissionScope>(defaultScope);
  const [, setTick] = useState(0);

  const decision = decisionProp !== undefined ? decisionProp : innerDecision;

  const timedLive =
    decision !== null &&
    decision.allow &&
    decision.scope === "timed" &&
    decision.until !== undefined;

  useEffect(() => {
    if (now !== undefined || !timedLive) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [now, timedLive, decision?.until]);

  const clock = now ?? Date.now();

  const scopeList = (scopes ?? ["once", "timed", "always"]).filter(
    (s) => risk !== "destructive" || s !== "always",
  );
  const wanted = scopeProp ?? innerScope;
  const scope = scopeList.includes(wanted) ? wanted : (scopeList[0] ?? "once");
  const danger = risk === "risky" || risk === "destructive" ? risk : null;
  const left = timedLive ? (decision.until ?? 0) - clock : 0;

  function chooseScope(s: PermissionScope) {
    setInnerScope(s);
    onScopeChange?.(s);
  }

  function change(d: PermissionDecision | null) {
    setInnerDecision(d);
    onDecisionChange?.(d);
  }

  const shown =
    preview !== undefined ? preview.slice(0, previewLimit) : undefined;
  const more =
    preview !== undefined && preview.length > previewLimit
      ? preview.length - previewLimit
      : 0;

  return (
    <div className={cn("ui-pq", className)}>
      <style href="ui-pq" precedence="default">
        {PQ_CSS}
      </style>
      <div className="ui-pq__root" role="region" aria-label={text.region(action)}>
        {decision === null ? (
          <>
            <div className="ui-pq__head">
              <span className="ui-pq__avatar" aria-hidden="true">
                {agent.avatar ?? pqInitials(agent.name)}
              </span>
              <span className="ui-pq__who">
                <span className="ui-pq__title">
                  <strong>{agent.name}</strong>{" "}
                  <span>{text.asks(action)}</span>
                </span>
                {agent.model !== undefined && (
                  <span className="ui-pq__model">{agent.model}</span>
                )}
              </span>
            </div>
            {(target !== undefined || danger !== null) && (
              <div className="ui-pq__target">
                {toolIcon !== undefined && (
                  <span aria-hidden="true">{toolIcon}</span>
                )}
                {target !== undefined && <span>{target}</span>}
                {danger !== null && (
                  <span className="ui-pq__tags">
                    <span
                      className={cn(
                        "ui-pq__tag",
                        danger === "risky" ? "ui-pq__tag--risky" : "ui-pq__tag--destructive",
                      )}
                    >
                      {text.risk[danger]}
                    </span>
                  </span>
                )}
              </div>
            )}
            {reason !== undefined && (
              <p className="ui-pq__reason">{reason}</p>
            )}
            {preview !== undefined && (
              <div className="ui-pq__preview">
                <span className="ui-pq__prevtitle">{previewTitle}</span>
                {shown?.map((row) => (
                  <span key={row.id} className="ui-pq__prow">
                    {row.icon !== undefined && (
                      <span className="ui-pq__picon" aria-hidden="true">
                        {row.icon}
                      </span>
                    )}
                    <span className="ui-pq__plabel">{row.label}</span>
                    {row.meta !== undefined && (
                      <span className="ui-pq__pmeta">{row.meta}</span>
                    )}
                  </span>
                ))}
                {more > 0 && <span className="ui-pq__more">{text.more(more)}</span>}
              </div>
            )}
            <div className="ui-pq__foot">
              {scopeList.length > 1 && (
                <span className="ui-pq__switch" role="group" aria-label={text.allowFor}>
                  {scopeList.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={cn(
                        "ui-pq__sopt",
                        scope === s && "ui-pq__sopt--on",
                      )}
                      aria-pressed={scope === s}
                      onClick={() => chooseScope(s)}
                    >
                      {s === "timed" ? text.timed(duration) : text[s]}
                    </button>
                  ))}
                </span>
              )}
              <button
                type="button"
                className={cn(
                  "ui-pq__btn",
                  risk === "destructive"
                    ? "ui-pq__btn--allowdanger"
                    : "ui-pq__btn--allow",
                )}
                onClick={() =>
                  change({
                    allow: true,
                    scope,
                    at: Date.now(),
                    until:
                      scope === "timed" ? Date.now() + duration * 60000 : undefined,
                  })
                }
              >
                {text.allow}
              </button>
              <button
                type="button"
                className="ui-pq__btn"
                onClick={() => change({ allow: false, scope, at: Date.now() })}
              >
                {text.deny}
              </button>
            </div>
          </>
        ) : (
          <div className="ui-pq__fold">
            <span className="ui-pq__foldtext">
              <span
                className={cn(
                  "ui-pq__foldstate",
                  decision.allow ? "ui-pq__foldstate--allow" : "ui-pq__foldstate--deny",
                )}
              >
                {decision.allow ? text.allowed : text.denied}
              </span>
              <span className="ui-pq__foldwhat">
                {agent.name} {text.asks(action)}
              </span>
              {timedLive && (
                <span className="ui-pq__left">
                  {left <= 0 ? text.expired : text.left(Math.max(1, left < 3_600_000 ? Math.round(left / 60000) : Math.floor(left / 60000)))}
                </span>
              )}
            </span>
            <span className="ui-pq__foldbtns">
              {decision.allow ? (
                <>
                  <button
                    type="button"
                    className="ui-pq__btn"
                    onClick={() => change(null)}
                  >
                    {text.revoke}
                  </button>
                  <button
                    type="button"
                    className="ui-pq__btn"
                    onClick={() => change(null)}
                  >
                    {text.change}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="ui-pq__btn"
                  onClick={() => change(null)}
                >
                  {text.askAgain}
                </button>
              )}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}