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

export interface AccessRequestProps {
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

const ShieldIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />
  </svg>
);

function pqInitials(name: string): string | null {
  if (/[\u3131-\uD79D\u4E00-\u9FFF]/.test(name)) return null;
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}

function pqMetaParts(meta: string): ReactNode {
  const parts = meta.split(/(\+\d+|[-−]\d+)/g);
  if (parts.length === 1) return meta;
  return parts.map((part, idx) => {
    if (/^\+\d+$/.test(part)) return <span key={idx} className="ui-pq__pmeta--add">{part}</span>;
    if (/^[-−]\d+$/.test(part)) return <span key={idx} className="ui-pq__pmeta--del">{part}</span>;
    return part;
  });
}

const PQ_CSS = `
.ui-pq, .ui-pq * { box-sizing: border-box; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-pq {
  --ui-pq-ink: var(--jk-ink, #1c2430);
  --ui-pq-surface: var(--jk-surface, #ffffff);
  --ui-pq-fill: var(--jk-fill, #f6f6f7);
  --ui-pq-border: var(--jk-line-strong, #dfe1e3);
  --ui-pq-line: var(--jk-line, #ececed);
  --ui-pq-muted: var(--jk-sub, #61666a);
  --ui-pq-focus: var(--jk-focus, #0a7d17);
  --ui-pq-accent: var(--jk-primary-text, #0a7d17);
  --ui-pq-accent-tint: var(--jk-primary-tint, #e6f8e8);
  --ui-pq-primary: var(--jk-primary, #0abe3a);
  --ui-pq-primary-hover: var(--jk-primary-hover, #09a834);
  --ui-pq-on-primary: var(--jk-on-primary, #ffffff);
  --ui-pq-danger: var(--jk-red-text, #c8360a);
  --ui-pq-danger-tint: var(--jk-pink-tint, #fde8ee);
  --ui-pq-ok: var(--jk-green-text, #0a7d17);
  --ui-pq-amber: var(--jk-warm-text, #8a5a00);
  --ui-pq-amber-tint: var(--jk-warm-tint, #fff3d6);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-pq-ink); font-size: var(--jk-text-small, 12.5px);
  width: 100%; max-width: 480px;
  --ui-pq-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-pq-chip: var(--jk-surface, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-pq {
  --ui-pq-ink: var(--jk-ink, #e6eaf0);
  --ui-pq-surface: var(--jk-surface, #1b1c1f);
  --ui-pq-fill: var(--jk-fill, #242528);
  --ui-pq-border: var(--jk-line-strong, #393c40);
  --ui-pq-line: var(--jk-line, #2e2f33);
  --ui-pq-muted: var(--jk-sub, #a1a1aa);
  --ui-pq-focus: var(--jk-focus, #64c563);
  --ui-pq-accent: var(--jk-primary-text, #64c563);
  --ui-pq-accent-tint: var(--jk-primary-tint, #1f3322);
  --ui-pq-danger: var(--jk-red-text, #ff6c47);
  --ui-pq-danger-tint: var(--jk-pink-tint, #3b2c30);
  --ui-pq-ok: var(--jk-green-text, #64c563);
  --ui-pq-amber: var(--jk-warm-text, #d6a25b);
  --ui-pq-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-pq-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-pq-chip: var(--jk-surface, #3f3f46);
}
.ui-pq__root {
  border: 1px solid var(--ui-pq-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-pq-surface); overflow: hidden;
}
.ui-pq__head { display: flex; align-items: flex-start; gap: 8px; padding: 10px 12px 7px; }
.ui-pq__avatar {
  width: 28px; height: 28px; border-radius: var(--jk-radius-s, 8px); flex: none; overflow: hidden;
  display: inline-flex; align-items: center; justify-content: center;
  border: 1px solid var(--ui-pq-line);
  background: var(--ui-pq-fill); color: var(--ui-pq-muted);
  font-size: var(--jk-text-caption, 11px); font-weight: 700;
}
.ui-pq__avatar--risky { background: var(--ui-pq-amber-tint); border-color: transparent; color: var(--ui-pq-amber); }
.ui-pq__avatar--destructive { background: var(--ui-pq-danger-tint); border-color: transparent; color: var(--ui-pq-danger); }
.ui-pq__avatar svg { width: 17px; height: 17px; }
.ui-pq__who { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.ui-pq__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; line-height: 1.35; }
.ui-pq__title span { font-weight: 450; color: var(--ui-pq-ink); }
.ui-pq__model { font-size: var(--jk-text-caption, 11px); color: var(--ui-pq-muted); }
.ui-pq__tags { display: inline-flex; gap: 4px; margin-left: auto; flex: none; }
.ui-pq__tag {
  font-size: var(--jk-text-caption, 11px); font-weight: 600; line-height: 1.5;
  border-radius: var(--jk-radius-pill, 999px); padding: 2px 8px;
}
.ui-pq__tag--risky { color: var(--ui-pq-amber); background: var(--ui-pq-amber-tint); }
.ui-pq__tag--destructive { color: var(--ui-pq-danger); background: var(--ui-pq-danger-tint); }
.ui-pq__target {
  display: flex; align-items: center; gap: 5px; padding: 0 12px 7px 62px;
  font-size: var(--jk-text-small, 12.5px); color: var(--ui-pq-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
}
.ui-pq__target-code {
  display: inline-flex; align-items: center; gap: 5px;
  background: var(--ui-pq-fill); border: 1px solid var(--ui-pq-line);
  border-radius: var(--jk-radius-xs, 6px); padding: 2px 7px; color: var(--ui-pq-ink);
}
.ui-pq__reason { padding: 0 12px 8px 62px; margin: 0; font-size: var(--jk-text-small, 12.5px); line-height: 1.5; color: var(--ui-pq-muted); }
.ui-pq__preview { border-top: 1px solid var(--ui-pq-line); background: var(--ui-pq-fill); padding: 7px 12px; display: flex; flex-direction: column; gap: 5px; }
.ui-pq__prevtitle { font-size: var(--jk-text-small, 12.5px); font-weight: 600; color: var(--ui-pq-muted); }
.ui-pq__prow { display: flex; align-items: center; gap: 6px; font-size: var(--jk-text-small, 12.5px); }
.ui-pq__picon { flex: none; display: inline-flex; color: var(--ui-pq-muted); }
.ui-pq__plabel { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; font-size: var(--jk-text-caption, 11px); }
.ui-pq__pmeta { margin-left: auto; flex: none; font-size: var(--jk-text-caption, 11px); font-weight: 550; color: var(--ui-pq-muted); font-variant-numeric: tabular-nums; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; }
.ui-pq__pmeta--add { color: var(--ui-pq-ok); }
.ui-pq__pmeta--del { color: var(--ui-pq-danger); }
.ui-pq__more { font-size: var(--jk-text-caption, 11px); color: var(--ui-pq-muted); }
.ui-pq__foot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; border-top: 1px solid var(--ui-pq-line); background: var(--ui-pq-fill); padding: 7px 12px; }
.ui-pq__switch { display: inline-flex; gap: 2px; border: 0; border-radius: var(--jk-radius-s, 8px); background: var(--ui-pq-track); padding: 2px; margin-right: auto; }
.ui-pq .ui-pq__sopt {
  cursor: pointer; border: 0; border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600;
  background: transparent; color: var(--ui-pq-muted);
}
.ui-pq .ui-pq__sopt:hover { color: var(--ui-pq-ink); }
.ui-pq .ui-pq__sopt:focus-visible { outline: 2px solid var(--ui-pq-focus); outline-offset: 1px; }
.ui-pq .ui-pq__sopt--on, .ui-pq .ui-pq__sopt--on:hover { background: var(--ui-pq-chip); color: var(--ui-pq-ink); box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent; }
.ui-pq .ui-pq__btn {
  cursor: pointer; border: 1px solid var(--ui-pq-border); border-radius: var(--jk-radius-s, 8px);
  min-height: 28px; padding: 0 10px; font: inherit; font-size: var(--jk-text-small, 12.5px); font-weight: 600;
  background: var(--ui-pq-surface); color: var(--ui-pq-ink);
}
.ui-pq .ui-pq__btn:hover { background: var(--ui-pq-fill); }
.ui-pq .ui-pq__btn:focus-visible { outline: 2px solid var(--ui-pq-focus); outline-offset: 1px; }
.ui-pq .ui-pq__btn--allow { background: var(--ui-pq-primary); border-color: transparent; color: var(--ui-pq-on-primary); }
.ui-pq .ui-pq__btn--allow:hover { background: var(--ui-pq-primary-hover); border-color: transparent; }
.ui-pq .ui-pq__btn--allowdanger { background: var(--ui-pq-danger); border-color: transparent; color: var(--ui-pq-surface); }
.ui-pq .ui-pq__btn--allowdanger:hover { opacity: 0.9; border-color: transparent; }
.ui-pq__fold { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px 12px; }
.ui-pq__foldtext { display: flex; flex: 1 1 240px; align-items: center; gap: 6px; min-width: 0; font-size: var(--jk-text-small, 12.5px); }
.ui-pq__foldstate { font-weight: 600; flex: none; }
.ui-pq__foldstate--allow { color: var(--ui-pq-ok); }
.ui-pq__foldstate--deny { color: var(--ui-pq-danger); }
.ui-pq__foldwhat { color: var(--ui-pq-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-pq__left { flex: none; font-size: var(--jk-text-caption, 11px); color: var(--ui-pq-muted); font-variant-numeric: tabular-nums; margin-left: auto; }
.ui-pq__foldbtns { display: inline-flex; gap: 5px; flex: none; margin-left: auto; }
`;

export function AccessRequest({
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
}: AccessRequestProps) {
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
              <span className={cn("ui-pq__avatar", danger !== null && `ui-pq__avatar--${danger}`)} aria-hidden="true">
                {agent.avatar ?? pqInitials(agent.name) ?? <ShieldIcon />}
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
            {target !== undefined && (
              <div className="ui-pq__target">
                <span className="ui-pq__target-code">
                  {toolIcon !== undefined && (
                    <span aria-hidden="true">{toolIcon}</span>
                  )}
                  <span>{target}</span>
                </span>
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
                      <span className="ui-pq__pmeta">{pqMetaParts(row.meta)}</span>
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
                className="ui-pq__btn"
                onClick={() => change({ allow: false, scope, at: Date.now() })}
              >
                {text.deny}
              </button>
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