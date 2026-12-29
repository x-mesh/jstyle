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

export type RunApprovalProps = {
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
.ui-apc, .ui-apc * { box-sizing: border-box; }
.ui-apc {
  --ui-apc-ink: var(--jk-ink, #1c1917);
  --ui-apc-muted: var(--jk-sub, #61666a);
  --ui-apc-surface: var(--jk-surface, #ffffff);
  --ui-apc-soft: var(--jk-fill, #f6f6f7);
  --ui-apc-tray: var(--jk-fill, #f6f6f7);
  --ui-apc-border: var(--jk-line-strong, #dfe1e3);
  --ui-apc-line: var(--jk-line, #ececed);
  --ui-apc-primary: var(--jk-primary, #0abe3a);
  --ui-apc-primary-hover: var(--jk-primary-hover, #09a834);
  --ui-apc-on-primary: var(--jk-on-primary, #fff);
  --ui-apc-focus: var(--jk-focus, #0a7d17);
  --ui-apc-green: var(--jk-green-text, #0a7d17);
  --ui-apc-green-tint: var(--jk-green-tint, #e6f8e8);
  --ui-apc-amber: var(--jk-warm-text, #8a5a00);
  --ui-apc-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-apc-red: var(--jk-red-text, #c8360a);
  --ui-apc-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-apc-on-danger: var(--jk-surface, #ffffff);
  --ui-apc-radius: var(--jk-radius-l, 12px);
  color: var(--ui-apc-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  width: 100%;
  max-width: 420px;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-apc {
  --ui-apc-ink: var(--jk-ink, #f5f5f4);
  --ui-apc-muted: var(--jk-sub, #a8a29e);
  --ui-apc-surface: var(--jk-surface, #1b1c1f);
  --ui-apc-soft: var(--jk-fill, #242528);
  --ui-apc-tray: var(--jk-fill, #242528);
  --ui-apc-border: var(--jk-line-strong, #393c40);
  --ui-apc-line: var(--jk-line, #2e2f33);
  --ui-apc-focus: var(--jk-focus, #64c563);
  --ui-apc-green: var(--jk-green-text, #64c563);
  --ui-apc-green-tint: var(--jk-green-tint, #1f3322);
  --ui-apc-amber: var(--jk-warm-text, #d6a25b);
  --ui-apc-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-apc-red: var(--jk-red-text, #ff6c47);
  --ui-apc-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-apc-on-danger: var(--jk-surface, #1b1c1f);
}
.ui-apc__label { font-size: var(--jk-text-small, 12.5px); font-weight: 600; color: var(--ui-apc-muted); padding: 0 2px 6px; }
.ui-apc__card { position: relative; border: 1px solid var(--ui-apc-border); border-radius: var(--ui-apc-radius); background: var(--ui-apc-surface); overflow: hidden; }
.ui-apc__head { display: flex; align-items: flex-start; gap: 10px; padding: 8px 12px; }
.ui-apc__tile { width: 26px; height: 26px; border-radius: var(--jk-radius-s, 8px); border: 1px solid var(--ui-apc-line); background: var(--ui-apc-soft); color: var(--ui-apc-muted); display: grid; place-items: center; flex: none; }
.ui-apc__tile--medium { color: var(--ui-apc-amber); }
.ui-apc__tile--high { color: var(--ui-apc-red); }
.ui-apc__tile svg { width: 14px; height: 14px; stroke-width: 1.7; color: currentColor; }
.ui-apc__titles { min-width: 0; flex: 1; }
.ui-apc__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 600; line-height: 18px; }
.ui-apc__desc { margin-top: 0; font-size: var(--jk-text-small, 12.5px); line-height: 18px; color: var(--ui-apc-muted); }
.ui-apc__risk { margin-left: auto; flex: none; font-size: var(--jk-text-caption, 11px); font-weight: 600; border-radius: var(--jk-radius-pill, 999px); padding: 0 7px; line-height: 18px; }
.ui-apc__risk--low { background: var(--ui-apc-soft); color: var(--ui-apc-muted); }
.ui-apc__risk--medium { background: var(--ui-apc-amber-tint); color: var(--ui-apc-amber); }
.ui-apc__risk--high { background: var(--ui-apc-red-tint); color: var(--ui-apc-red); }
.ui-apc__preview { border-top: 1px solid var(--ui-apc-line); padding: 6px 12px; }
.ui-apc__rows { display: grid; gap: 3px; }
.ui-apc__row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: var(--jk-text-small, 12.5px); line-height: 18px; }
.ui-apc__rowlabel { color: var(--ui-apc-muted); flex: none; }
.ui-apc__rowval { font-weight: 500; min-width: 0; overflow-wrap: anywhere; text-align: right; }
.ui-apc__tray { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; border: 1px solid var(--ui-apc-border); border-top: 0; border-radius: 0 0 var(--ui-apc-radius) var(--ui-apc-radius); background: var(--ui-apc-tray); padding: calc(var(--ui-apc-radius) + 6px) 12px 6px; margin: calc(-1 * var(--ui-apc-radius)) 0 0; }
.ui-apc__tray--in { border: 0; border-radius: 0; background: none; margin: 0; padding: 6px 12px; border-top: 1px solid var(--ui-apc-line); }
.ui-apc__always { display: inline-flex; align-items: center; gap: 6px; font-size: var(--jk-text-caption, 11px); color: var(--ui-apc-muted); cursor: pointer; user-select: none; min-height: 24px; }
.ui-apc__always input { width: 14px; height: 14px; margin: 0; appearance: none; display: inline-grid; place-items: center; flex: none; border: 1.5px solid var(--ui-apc-border); border-radius: 4px; background: var(--ui-apc-surface); cursor: pointer; }
.ui-apc__spacer { flex: 1; }
.ui-apc__expire { font-size: var(--jk-text-caption, 11px); color: var(--ui-apc-muted); font-variant-numeric: tabular-nums; }
.ui-apc__expire--low { color: var(--ui-apc-amber); font-weight: 600; }
/* Buttons repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-apc .ui-apc__btn { display: inline-flex; align-items: center; gap: 6px; border-radius: var(--jk-radius-s, 8px); border: 1px solid var(--ui-apc-border); background: var(--ui-apc-surface); font: inherit; font-size: var(--jk-text-small, 12.5px); font-weight: 600; min-height: 24px; padding: 0 9px; cursor: pointer; color: var(--ui-apc-ink); }
.ui-apc .ui-apc__btn:hover { background: var(--ui-apc-soft); }
.ui-apc .ui-apc__btn:focus-visible, .ui-apc__always input:focus-visible { outline: 2px solid var(--ui-apc-focus); outline-offset: 1px; }
.ui-apc .ui-apc__btn:disabled { opacity: 0.6; cursor: default; }
.ui-apc .ui-apc__btn--primary { border-color: transparent; background: var(--ui-apc-primary); color: var(--ui-apc-on-primary); }
.ui-apc .ui-apc__btn--primary:hover { background: var(--ui-apc-primary-hover); }
.ui-apc .ui-apc__btn--danger { border-color: transparent; background: var(--ui-apc-red); color: var(--ui-apc-on-danger); }
.ui-apc .ui-apc__btn--danger:hover { opacity: 0.9; }
.ui-apc .ui-apc__btn svg { width: 13px; height: 13px; }
.ui-apc__kbd { font-size: var(--jk-text-caption, 11px); font-weight: 500; padding: 0 2px; color: var(--ui-apc-muted); }
.ui-apc .ui-apc__btn--primary .ui-apc__kbd, .ui-apc .ui-apc__btn--danger .ui-apc__kbd { color: currentColor; }
.ui-apc__spin { width: 12px; height: 12px; border-radius: var(--jk-radius-pill, 999px); border: 1.5px solid color-mix(in srgb, currentColor 30%, transparent); border-top-color: currentColor; animation: ui-apc-rotate 0.8s linear infinite; }
@keyframes ui-apc-rotate { to { transform: rotate(360deg); } }
.ui-apc__resolved { display: flex; align-items: center; gap: 8px; padding: 8px 12px; }
.ui-apc__resolvedtile { width: 22px; height: 22px; border-radius: var(--jk-radius-pill, 999px); display: grid; place-items: center; flex: none; }
.ui-apc__resolvedtile svg { width: 13px; height: 13px; }
.ui-apc__resolvedtile--approved { background: var(--ui-apc-green-tint); color: var(--ui-apc-green); }
.ui-apc__resolvedtile--denied { background: var(--ui-apc-soft); color: var(--ui-apc-muted); }
.ui-apc__resolvedtext { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-apc__resolvedsub { font-size: var(--jk-text-caption, 11px); color: var(--ui-apc-muted); font-weight: 500; }
@keyframes ui-apc-settle { from { opacity: 0.4; } to { opacity: 1; } }
.ui-apc__resolved { animation: ui-apc-settle 0.35s ease-out; }
.ui-apc__always input:checked { border-color: var(--ui-apc-primary); background: var(--ui-apc-primary); }
.ui-apc__always input:checked::before { content: ""; width: 7px; height: 4px; border-left: 2px solid var(--ui-apc-on-primary); border-bottom: 2px solid var(--ui-apc-on-primary); transform: translateY(-1px) rotate(-45deg); }
@media (prefers-reduced-motion: reduce) {
  .ui-apc * { animation: none !important; transition: none !important; }
}
`;

export function RunApproval({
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
}: RunApprovalProps) {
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
      {expiresIn !== undefined && (
        <span className={cn("ui-apc__expire", left <= 10 && "ui-apc__expire--low")}>
          {left <= 0 ? text.expired : text.expiresIn(fmtClock(left))}
        </span>
      )}
      <span className="ui-apc__spacer" />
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
      <button
        type="button"
        className={cn("ui-apc__btn ui-apc__btn--primary", risk === "high" && "ui-apc__btn--danger")}
        onClick={() => void approve()}
        disabled={busy}
      >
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
              <span className={cn("ui-apc__tile", risk && risk !== "low" && `ui-apc__tile--${risk}`)}>{icon ?? <Shield />}</span>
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