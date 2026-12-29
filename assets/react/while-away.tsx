"use client";

import { useEffect, useMemo, useState, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const ChevronDown = (props: IconProps) => <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>;
const CircleAlert = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></Icon>;
const CircleDot = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="1" /><circle cx="12" cy="12" r="10" /></Icon>;
const Loader2 = (props: IconProps) => <Icon {...props}><path d="M21 12a9 9 0 1 1-6.219-8.56" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type AwayItemKind = "needs-you" | "failed" | "done";

export type AwayItem = {
  id: string;
  title: string;
  kind: AwayItemKind;
  detail?: string;
  action?: string | false;
};

export type WhileAwayLabels = {
  title: string;
  needsYou: string;
  failed: string;
  done: string;
  decide: string;
  retry: string;
  open: string;
  showMore: (n: number) => string;
  gotIt: string;
  divider: string;
  time: (ms: number) => string;
  since: (clock: string) => string;
};

export type WhileAwayProps = {
  since: Date | number | string;
  items: AwayItem[];
  onAction?: (id: string, item: AwayItem) => void | Promise<void>;
  onDismiss?: () => void;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  limit?: number;
  timeStyle?: "duration" | "clock" | "both";
  now?: Date | number;
  labels?: Partial<WhileAwayLabels>;
  className?: string;
};

const DEFAULT_LABELS: WhileAwayLabels = {
  title: "While you were away",
  needsYou: "needs you",
  failed: "failed",
  done: "done",
  decide: "Decide",
  retry: "Retry",
  open: "Open",
  showMore: (n) => `Show ${n} more`,
  gotIt: "Got it",
  divider: "Away",
  time: (ms) => {
    const minutes = Math.max(0, Math.round(ms / 60_000));
    return minutes < 1 ? "just now" : minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  },
  since: (clock) => `since ${clock}`,
};

const KIND_ORDER: Record<AwayItemKind, number> = { "needs-you": 0, failed: 1, done: 2 };

const KIND_ACTION: Record<AwayItemKind, keyof Pick<WhileAwayLabels, "decide" | "retry" | "open">> = {
  "needs-you": "decide",
  failed: "retry",
  done: "open",
};

const KIND_ICON: Record<AwayItemKind, typeof CircleDot> = {
  "needs-you": CircleDot,
  failed: CircleAlert,
  done: Check,
};

function awayMs(since: Date | number | string, now: Date | number): number {
  return new Date(now).getTime() - new Date(since).getTime();
}

function fmtClock(since: Date | number | string): string {
  return new Date(since).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

const AWS_CSS = `
.ui-aws, .ui-aws * { box-sizing: border-box; }
:where(.ui-aws :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-aws {
  width: 100%;
  --ui-aws-surface: var(--jk-surface, #ffffff);
  --ui-aws-soft: var(--jk-fill, #f4f4f5);
  --ui-aws-border: var(--jk-line-strong, #e4e4e7);
  --ui-aws-ink: var(--jk-ink, #18181b);
  --ui-aws-muted: var(--jk-sub, #71717a);
  --ui-aws-green: var(--jk-green-text, #15803d);
  --ui-aws-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-aws-amber: var(--jk-warm-text, #b45309);
  --ui-aws-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-aws-red: var(--jk-red-text, #c81e1e);
  --ui-aws-red-tint: var(--jk-pink-tint, #fde8ee);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-aws {
  --ui-aws-surface: var(--jk-surface, #18181b);
  --ui-aws-soft: var(--jk-fill, #27272a);
  --ui-aws-border: var(--jk-line-strong, #3f3f46);
  --ui-aws-ink: var(--jk-ink, #fafafa);
  --ui-aws-muted: var(--jk-sub, #a1a1aa);
  --ui-aws-green: var(--jk-green-text, #4ade80);
  --ui-aws-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-aws-amber: var(--jk-warm-text, #fbbf24);
  --ui-aws-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-aws-red: var(--jk-red-text, #f87171);
  --ui-aws-red-tint: var(--jk-pink-tint, #3b2c30);
}
.ui-aws {
  color: var(--ui-aws-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  max-width: 460px;
}
.ui-aws__divider { display: flex; align-items: center; gap: 8px; padding: 4px 2px; }
.ui-aws__dividerline { flex: 1; height: 1px; background: var(--ui-aws-border); }
.ui-aws .ui-aws__divlabel { display: inline-flex; align-items: center; gap: 5px; border: 0; background: none; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-aws-muted); cursor: pointer; padding: 3px 6px; border-radius: var(--jk-radius-xs, 6px); }
.ui-aws .ui-aws__divlabel:hover { background: var(--ui-aws-soft); color: var(--ui-aws-ink); }
.ui-aws__divlabel svg { width: 11px; height: 11px; }
.ui-aws__card { border: 1px solid var(--ui-aws-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-aws-surface); padding: 10px 12px 7px; box-shadow: 0 1px 2px rgb(0 0 0 / 0.04); }
.ui-aws__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.ui-aws__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-aws__time { margin-top: 2px; font-size: var(--jk-text-caption, 11px); color: var(--ui-aws-muted); }
.ui-aws__headright { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; justify-content: flex-end; }
.ui-aws__chip { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 700; padding: 2px 6px; border-radius: var(--jk-radius-pill, 999px); border: 1px solid var(--ui-aws-border); color: var(--ui-aws-muted); }
.ui-aws__chip--needs-you { color: var(--ui-aws-amber); border-color: transparent; background: var(--ui-aws-amber-tint); }
.ui-aws__chip--failed { color: var(--ui-aws-red); border-color: transparent; background: var(--ui-aws-red-tint); }
.ui-aws__chip--done { color: var(--ui-aws-green); border-color: transparent; background: var(--ui-aws-green-tint); }
.ui-aws .ui-aws__gotit { border: 1px solid var(--ui-aws-border); background: var(--ui-aws-soft); color: var(--ui-aws-muted); font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; min-height: 24px; padding: 0 8px; border-radius: var(--jk-radius-xs, 6px); cursor: pointer; }
.ui-aws .ui-aws__gotit:hover { color: var(--ui-aws-ink); }
.ui-aws__rows { margin-top: 10px; display: grid; gap: 2px; }
.ui-aws__row { display: flex; align-items: flex-start; gap: 7px; padding: 6px 8px; border-radius: var(--jk-radius, 10px); }
.ui-aws__row:hover { background: var(--ui-aws-soft); }
.ui-aws__ricon { width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 6px); display: grid; place-items: center; flex: none; margin-top: 1px; }
.ui-aws__ricon svg { width: 13px; height: 13px; }
.ui-aws__ricon--needs-you { color: var(--ui-aws-amber); background: var(--ui-aws-amber-tint); }
.ui-aws__ricon--failed { color: var(--ui-aws-red); background: var(--ui-aws-red-tint); }
.ui-aws__ricon--done { color: var(--ui-aws-green); background: var(--ui-aws-green-tint); }
.ui-aws__rinfo { flex: 1; min-width: 0; }
.ui-aws__rtitle { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-aws__rdetail { font-size: var(--jk-text-caption, 11px); color: var(--ui-aws-muted); margin-top: 1px; line-height: 1.4; }
.ui-aws .ui-aws__ract { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--ui-aws-border); background: var(--ui-aws-surface); font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; min-height: 24px; padding: 0 8px; border-radius: var(--jk-radius-xs, 6px); cursor: pointer; flex: none; margin-top: 1px; }
.ui-aws .ui-aws__ract:hover { background: var(--ui-aws-soft); }
.ui-aws .ui-aws__ract:disabled { opacity: 0.6; cursor: default; }
.ui-aws__ract svg { width: 11px; height: 11px; }
@keyframes ui-aws-spin { to { transform: rotate(360deg); } }
.ui-aws__spin { animation: ui-aws-spin 0.8s linear infinite; }
.ui-aws .ui-aws__more { margin-top: 6px; border: 0; background: none; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-aws-muted); cursor: pointer; padding: 4px 8px; border-radius: var(--jk-radius-xs, 6px); }
.ui-aws .ui-aws__more:hover { color: var(--ui-aws-ink); background: var(--ui-aws-soft); }
@media (prefers-reduced-motion: reduce) {
  .ui-aws * { animation: none !important; transition: none !important; }
}
`;

export function WhileAway({
  since,
  items,
  onAction,
  onDismiss,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  limit = 5,
  timeStyle = "duration",
  now,
  labels,
  className,
}: WhileAwayProps) {
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const [tick, setTick] = useState(0);
  const collapsedState = collapsed ?? innerCollapsed;

  useEffect(() => {
    if (now !== undefined) return;
    const t = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, [now]);

  const L = { ...DEFAULT_LABELS, ...labels };
  const current = now !== undefined ? new Date(now).getTime() : Date.now();
  void tick;

  const sorted = useMemo(
    () => [...items].sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]),
    [items],
  );
  const visible = showAll ? sorted : sorted.slice(0, limit);
  const hidden = sorted.length - visible.length;

  const counts = useMemo(() => {
    const c: Record<AwayItemKind, number> = { "needs-you": 0, failed: 0, done: 0 };
    for (const it of sorted) c[it.kind] += 1;
    return c;
  }, [sorted]);

  const dur = L.time(awayMs(since, current));
  const headTime =
    timeStyle === "clock"
      ? L.since(fmtClock(since))
      : timeStyle === "both"
        ? `${dur} · ${L.since(fmtClock(since))}`
        : dur;

  const setCollapsed = (v: boolean) => {
    setInnerCollapsed(v);
    onCollapsedChange?.(v);
  };

  const pressAction = (item: AwayItem) => {
    if (!onAction || busy.has(item.id)) return;
    const r = onAction(item.id, item);
    if (r instanceof Promise) {
      const settle = () => setBusy((all) => new Set([...all].filter((id) => id !== item.id)));
      setBusy((all) => new Set(all).add(item.id));
      void r.then(settle, settle);
    }
  };

  return (
    <div className={cn("ui-aws", className)}>
      <style href="ui-aws" precedence="default">
        {AWS_CSS}
      </style>
      {collapsedState ? (
        <div className="ui-aws__divider">
          <span className="ui-aws__dividerline" />
          <button type="button" className="ui-aws__divlabel" onClick={() => setCollapsed(false)}>
            <CircleDot />
            {L.divider} · {headTime}
            <ChevronDown />
          </button>
          <span className="ui-aws__dividerline" />
        </div>
      ) : (
        <div className="ui-aws__card">
          <div className="ui-aws__head">
            <div>
              <div className="ui-aws__title">{L.title}</div>
              <div className="ui-aws__time">{headTime}</div>
            </div>
            <div className="ui-aws__headright">
              {counts["needs-you"] > 0 && (
                <span className="ui-aws__chip ui-aws__chip--needs-you">
                  {counts["needs-you"]} {L.needsYou}
                </span>
              )}
              {counts.failed > 0 && (
                <span className="ui-aws__chip ui-aws__chip--failed">
                  {counts.failed} {L.failed}
                </span>
              )}
              {counts.done > 0 && (
                <span className="ui-aws__chip ui-aws__chip--done">
                  {counts.done} {L.done}
                </span>
              )}
              {onDismiss && (
                <button
                  type="button"
                  className="ui-aws__gotit"
                  onClick={() => {
                    setCollapsed(true);
                    onDismiss();
                  }}
                >
                  {L.gotIt}
                </button>
              )}
            </div>
          </div>
          <div className="ui-aws__rows">
            {visible.map((item) => {
              const Icon = KIND_ICON[item.kind];
              const label =
                item.action === false ? null : item.action ?? L[KIND_ACTION[item.kind]];
              return (
                <div key={item.id} className="ui-aws__row">
                  <span className={cn("ui-aws__ricon", `ui-aws__ricon--${item.kind}`)}>
                    <Icon />
                  </span>
                  <div className="ui-aws__rinfo">
                    <div className="ui-aws__rtitle">{item.title}</div>
                    {item.detail && <div className="ui-aws__rdetail">{item.detail}</div>}
                  </div>
                  {label && onAction && (
                    <button
                      type="button"
                      className="ui-aws__ract"
                      disabled={busy.has(item.id)}
                      onClick={() => pressAction(item)}
                    >
                      {busy.has(item.id) && <Loader2 className="ui-aws__spin" />}
                      {label}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {!showAll && hidden > 0 && (
            <button type="button" className="ui-aws__more" onClick={() => setShowAll(true)}>
              {L.showMore(hidden)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
