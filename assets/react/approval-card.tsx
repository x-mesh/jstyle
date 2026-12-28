"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const Check = () => <Icon d="M20 6 9 17l-5-5" />;
const X = () => <Icon d="M18 6 6 18M6 6l12 12" />;
const Shield = () => <Icon d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />;

export type ApprovalStatus = "pending" | "approved" | "denied";

export type ApprovalDetail = { label: string; value: ReactNode };

export type ApprovalRisk = "low" | "medium" | "high";

export type ApprovalLabels = {
  approved: string;
  alwaysApproved: string;
  denied: string;
  expired: string;
  expiresIn: (clock: string) => string;
  risk: Record<ApprovalRisk, string>;
};

const LABELS: ApprovalLabels = {
  approved: "Approved",
  alwaysApproved: "Approved · always allowed",
  denied: "Denied",
  expired: "Expired",
  expiresIn: (clock) => `Expires in ${clock}`,
  risk: { low: "low", medium: "medium", high: "high" },
};

export type ApprovalCardProps = {
  title: string;
  description?: ReactNode;
  risk?: ApprovalRisk;
  icon?: ReactNode;
  details?: ApprovalDetail[];
  preview?: ReactNode;
  children?: ReactNode;
  status?: ApprovalStatus;
  defaultStatus?: ApprovalStatus;
  onApprove?: (args: { always: boolean }) => void | Promise<unknown>;
  onDeny?: (args: { reason: "user" | "timeout" }) => void;
  onEdit?: () => void;
  expiresIn?: number;
  onExpire?: () => void;
  allowAlways?: boolean;
  alwaysLabel?: string;
  approveLabel?: string;
  denyLabel?: string;
  editLabel?: string;
  /** ⌘/Ctrl+Enter approves and Escape denies while focus is inside the card. */
  shortcuts?: boolean;
  /** Replaces the remaining built-in English text. */
  labels?: Partial<ApprovalLabels>;
  label?: ReactNode;
  actions?: "tray" | "card";
  className?: string;
};

function fmtClock(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

const APC_CSS = `
.ui-apc {
  --ui-apc-ink: var(--jk-ink, #1c1917);
  --ui-apc-muted: var(--jk-sub, #78716c);
  --ui-apc-surface: var(--jk-surface, #ffffff);
  --ui-apc-soft: var(--jk-fill, #f5f5f4);
  --ui-apc-tray: var(--jk-fill, #f5f5f4);
  --ui-apc-border: var(--jk-line-strong, #e7e5e4);
  --ui-apc-primary: var(--jk-primary, #3b82f6);
  --ui-apc-primary-hover: var(--jk-primary-hover, color-mix(in srgb, #3b82f6 88%, #000));
  --ui-apc-on-primary: var(--jk-on-primary, #fff);
  --ui-apc-focus: var(--jk-focus, #3b82f6);
  --ui-apc-green: var(--jk-green-text, #10b981);
  --ui-apc-amber: var(--jk-yellow, #f59e0b);
  --ui-apc-amber-text: var(--jk-warm-text, color-mix(in srgb, #f59e0b 75%, var(--ui-apc-ink)));
  --ui-apc-red: var(--jk-red-text, #ef4444);
  --ui-apc-radius: var(--jk-radius-l, 14px);
  color: var(--ui-apc-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  max-width: 420px;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-apc {
  --ui-apc-ink: var(--jk-ink, #f5f5f4);
  --ui-apc-muted: var(--jk-sub, #a8a29e);
  --ui-apc-surface: var(--jk-surface, #1c1917);
  --ui-apc-soft: var(--jk-fill, #292524);
  --ui-apc-tray: var(--jk-fill, #292524);
  --ui-apc-border: var(--jk-line-strong, #2f2a27);
}
.ui-apc__label { font-size: 10.5px; font-weight: 700; color: var(--ui-apc-muted); padding: 0 2px 6px; }
.ui-apc__card { position: relative; border: 1px solid var(--ui-apc-border); border-radius: var(--ui-apc-radius); background: var(--ui-apc-surface); overflow: hidden; }
.ui-apc__head { display: flex; align-items: center; gap: 10px; padding: 12px 14px; }
.ui-apc__tile { width: 32px; height: 32px; border-radius: var(--jk-radius-s, 9px); border: 1px solid var(--ui-apc-border); background: var(--ui-apc-soft); display: grid; place-items: center; flex: none; }
.ui-apc__tile svg { width: 16px; height: 16px; stroke-width: 1.6; color: var(--ui-apc-muted); }
.ui-apc__titles { min-width: 0; }
.ui-apc__title { font-size: 13px; font-weight: 700; }
.ui-apc__desc { margin-top: 1px; font-size: 11px; color: var(--ui-apc-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-apc__risk { margin-left: auto; flex: none; font-size: 9.5px; font-weight: 700; border-radius: var(--jk-radius-pill, 999px); padding: 2.5px 8px; text-transform: capitalize; }
.ui-apc__risk--low { background: color-mix(in srgb, var(--ui-apc-muted) 12%, transparent); color: var(--ui-apc-muted); }
.ui-apc__risk--medium { background: color-mix(in srgb, var(--ui-apc-amber) 15%, transparent); color: var(--ui-apc-amber-text); }
.ui-apc__risk--high { background: color-mix(in srgb, var(--ui-apc-red) 14%, transparent); color: var(--ui-apc-red); }
.ui-apc__preview { border-top: 1px solid var(--ui-apc-border); background: var(--ui-apc-soft); padding: 10px 14px; }
.ui-apc__rows { display: grid; gap: 5px; }
.ui-apc__row { display: flex; gap: 10px; font-size: 11.5px; }
.ui-apc__rowlabel { color: var(--ui-apc-muted); flex: none; min-width: 72px; }
.ui-apc__rowval { font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
.ui-apc__tray { display: flex; align-items: center; gap: 8px; border: 1px solid var(--ui-apc-border); border-top: 0; border-radius: 0 0 var(--ui-apc-radius) var(--ui-apc-radius); background: var(--ui-apc-tray); padding: calc(var(--ui-apc-radius) + 9px) 12px 9px; margin: calc(-1 * var(--ui-apc-radius)) 0 0; }
.ui-apc__tray--in { border: 0; border-radius: 0; background: none; margin: 0; padding: 10px 14px 12px; border-top: 1px solid var(--ui-apc-border); }
.ui-apc__always { display: flex; align-items: center; gap: 5px; font-size: 10.5px; color: var(--ui-apc-muted); cursor: pointer; user-select: none; }
.ui-apc__always input { width: 12px; height: 12px; accent-color: var(--ui-apc-primary); margin: 0; }
.ui-apc__spacer { flex: 1; }
.ui-apc__expire { font-size: 10px; color: var(--ui-apc-muted); font-variant-numeric: tabular-nums; }
.ui-apc__expire--low { color: var(--ui-apc-amber-text); }
/* Buttons repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-apc .ui-apc__btn { display: inline-flex; align-items: center; gap: 5px; border-radius: var(--jk-radius-s, 8px); border: 1px solid var(--ui-apc-border); background: var(--ui-apc-surface); font: inherit; font-size: 11.5px; font-weight: 600; padding: 6px 12px; cursor: pointer; color: var(--ui-apc-ink); }
.ui-apc .ui-apc__btn:hover { background: var(--ui-apc-soft); }
.ui-apc .ui-apc__btn:focus-visible, .ui-apc__always input:focus-visible { outline: 2px solid var(--ui-apc-focus); outline-offset: 1px; }
.ui-apc .ui-apc__btn:disabled { opacity: 0.6; cursor: default; }
.ui-apc .ui-apc__btn--primary { border-color: transparent; background: var(--ui-apc-primary); color: var(--ui-apc-on-primary); }
.ui-apc .ui-apc__btn--primary:hover { background: var(--ui-apc-primary-hover); }
.ui-apc .ui-apc__btn svg { width: 12px; height: 12px; }
.ui-apc__kbd { font-size: 9px; font-weight: 600; border: 1px solid color-mix(in srgb, currentColor 30%, transparent); border-radius: 4px; padding: 0 3px; opacity: 0.7; }
.ui-apc__spin { width: 11px; height: 11px; border-radius: var(--jk-radius-pill, 999px); border: 1.5px solid color-mix(in srgb, currentColor 30%, transparent); border-top-color: currentColor; animation: ui-apc-rotate 0.8s linear infinite; }
@keyframes ui-apc-rotate { to { transform: rotate(360deg); } }
.ui-apc__resolved { display: flex; align-items: center; gap: 8px; padding: 12px 14px; }
.ui-apc__resolvedtile { width: 26px; height: 26px; border-radius: var(--jk-radius-pill, 999px); display: grid; place-items: center; flex: none; }
.ui-apc__resolvedtile svg { width: 13px; height: 13px; }
.ui-apc__resolvedtile--approved { background: color-mix(in srgb, var(--ui-apc-green) 15%, transparent); color: var(--ui-apc-green); }
.ui-apc__resolvedtile--denied { background: color-mix(in srgb, var(--ui-apc-muted) 14%, transparent); color: var(--ui-apc-muted); }
.ui-apc__resolvedtext { font-size: 12px; font-weight: 700; }
.ui-apc__resolvedsub { font-size: 10.5px; color: var(--ui-apc-muted); font-weight: 500; }
@keyframes ui-apc-settle { from { opacity: 0.4; } to { opacity: 1; } }
.ui-apc__resolved { animation: ui-apc-settle 0.35s ease-out; }
@media (prefers-reduced-motion: reduce) {
  .ui-apc * { animation: none !important; transition: none !important; }
}
`;

export function ApprovalCard({
  title,
  description,
  risk,
  icon,
  details,
  preview,
  children,
  status,
  defaultStatus = "pending",
  onApprove,
  onDeny,
  onEdit,
  expiresIn,
  onExpire,
  allowAlways = true,
  alwaysLabel = "Always allow this action",
  approveLabel = "Approve",
  denyLabel = "Deny",
  editLabel = "Edit",
  shortcuts = true,
  labels,
  label,
  actions = "tray",
  className,
}: ApprovalCardProps) {
  const text = { ...LABELS, ...labels };
  const [inner, setInner] = useState<ApprovalStatus>(defaultStatus);
  const current = status ?? inner;
  const [busy, setBusy] = useState(false);
  const [always, setAlways] = useState(false);
  const [paused, setPaused] = useState(false);
  const [left, setLeft] = useState(expiresIn ?? 0);
  const denyRef = useRef(onDeny);
  const expireRef = useRef(onExpire);
  denyRef.current = onDeny;
  expireRef.current = onExpire;

  useEffect(() => {
    setBusy(false);
    setAlways(false);
    setLeft(expiresIn ?? 0);
  }, [status, defaultStatus, expiresIn]);

  const countdownOn = current === "pending" && expiresIn !== undefined && !paused && !busy;
  useEffect(() => {
    if (!countdownOn) return;
    const t = window.setInterval(() => setLeft((n) => n - 1), 1000);
    return () => window.clearInterval(t);
  }, [countdownOn]);

  const commit = (next: ApprovalStatus) => setInner(next);

  const deny = useCallback((reason: "user" | "timeout") => {
    if (reason === "timeout") expireRef.current?.();
    denyRef.current?.({ reason });
    commit("denied");
  }, []);

  useEffect(() => {
    if (current === "pending" && expiresIn !== undefined && left <= 0) deny("timeout");
  }, [current, expiresIn, left, deny]);

  const approve = useCallback(async () => {
    if (current !== "pending" || busy) return;
    setBusy(true);
    try {
      await onApprove?.({ always });
      commit("approved");
    } catch {
      // rejection keeps the card pending
    } finally {
      setBusy(false);
    }
  }, [current, busy, onApprove, always]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (!shortcuts || current !== "pending" || busy || e.defaultPrevented || e.nativeEvent.isComposing) return;
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void approve();
    } else if (e.key === "Escape") {
      e.preventDefault();
      deny("user");
    }
  };

  const body = preview ?? children;
  const tray = actions === "tray";

  const buttons = current === "pending" && (
    <>
      {tray && allowAlways && (
        <label className="ui-apc__always">
          <input type="checkbox" checked={always} onChange={(e) => setAlways(e.target.checked)} />
          {alwaysLabel}
        </label>
      )}
      <span className="ui-apc__spacer" />
      {expiresIn !== undefined && (
        <span className={cn("ui-apc__expire", left <= 10 && "ui-apc__expire--low")}>
          {left <= 0 ? text.expired : text.expiresIn(fmtClock(left))}
        </span>
      )}
      {onEdit && (
        <button type="button" className="ui-apc__btn" onClick={onEdit} disabled={busy}>
          {editLabel}
        </button>
      )}
      <button type="button" className="ui-apc__btn" onClick={() => deny("user")} disabled={busy}>
        <X />
        {denyLabel}
        {shortcuts && <span className="ui-apc__kbd">esc</span>}
      </button>
      <button type="button" className="ui-apc__btn ui-apc__btn--primary" onClick={() => void approve()} disabled={busy}>
        {busy ? <span className="ui-apc__spin" /> : <Check />}
        {approveLabel}
        {shortcuts && <span className="ui-apc__kbd">⌘↵</span>}
      </button>
    </>
  );

  return (
    <div
      className={cn("ui-apc", className)}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <style href="ui-apc" precedence="default">
        {APC_CSS}
      </style>
      {label && <div className="ui-apc__label">{label}</div>}
      {current === "pending" ? (
        <>
          <div className="ui-apc__card">
            <div className="ui-apc__head">
              <span className="ui-apc__tile">{icon ?? <Shield />}</span>
              <div className="ui-apc__titles">
                <div className="ui-apc__title">{title}</div>
                {description && <div className="ui-apc__desc">{description}</div>}
              </div>
              {risk && <span className={cn("ui-apc__risk", `ui-apc__risk--${risk}`)}>{text.risk[risk]}</span>}
            </div>
            {(body || (details && details.length > 0)) && (
              <div className="ui-apc__preview">
                {body}
                {details && details.length > 0 && (
                  <div className="ui-apc__rows">
                    {details.map((row, i) => (
                      <div key={i} className="ui-apc__row">
                        <span className="ui-apc__rowlabel">{row.label}</span>
                        <span className="ui-apc__rowval">{row.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {actions === "card" && (
              <div className="ui-apc__tray ui-apc__tray--in">
                {allowAlways && (
                  <label className="ui-apc__always">
                    <input type="checkbox" checked={always} onChange={(e) => setAlways(e.target.checked)} />
                    {alwaysLabel}
                  </label>
                )}
                {buttons}
              </div>
            )}
          </div>
          {tray && <div className="ui-apc__tray">{buttons}</div>}
        </>
      ) : (
        <div className={cn("ui-apc__card", "ui-apc__resolved")} role="status">
          <span className={cn("ui-apc__resolvedtile", `ui-apc__resolvedtile--${current}`)}>
            {current === "approved" ? <Check /> : <X />}
          </span>
          <div>
            <div className="ui-apc__resolvedtext">
              {title}
              <span className="ui-apc__resolvedsub">
                {" "}
                — {current === "approved" ? (always ? text.alwaysApproved : text.approved) : text.denied}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}