"use client";

import { useMemo, useState, type ReactNode } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

const Icon = ({ d, size, className }: { d: string; size?: number; className?: string }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const Lock = (p: { size?: number; className?: string }) => <Icon {...p} d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" />;

export interface ContextPartItem {
  id: string;
  label: string;
  tokens: number;
  icon?: ReactNode;
}

export interface ContextPart {
  id: string;
  label: string;
  /** Token count, or the sum of `items` when omitted. */
  tokens?: number;
  items?: ContextPartItem[];
  locked?: boolean;
  compact?: boolean;
  color?: string;
}

export interface ContextGaugeProps {
  parts: ContextPart[];
  limit: number;
  title?: string;
  model?: string;
  modelIcon?: ReactNode;
  onRemoveItem?: (partId: string, itemId: string) => void;
  /** Compact the part and pass the smaller `parts` back. A promise keeps the shimmer on until it settles. */
  onCompact?: (partId: string) => void | Promise<void>;
  action?: { label: string; onClick: () => void };
  warnAt?: number;
  cells?: number;
  columns?: number;
  /** Replaces the built-in English text. */
  labels?: Partial<ContextLabels>;
  className?: string;
}

export type ContextLabels = {
  left: (tokens: string) => string;
  over: (tokens: string) => string;
  locked: string;
  remove: string;
  compact: string;
};

const LABELS: ContextLabels = {
  left: (tokens) => `${tokens} left`,
  over: (tokens) => `${tokens} over`,
  locked: "Locked",
  remove: "Remove",
  compact: "Compact",
};

const PALETTE = [1, 2, 3, 4, 5, 6, 7].map((n) => `var(--ui-cwn-${n})`);

function fmtTok(n: number): string {
  if (n >= 1000) {
    const k = n / 1000;
    return `${k >= 100 ? Math.round(k) : Math.round(k * 10) / 10}k`;
  }
  return String(n);
}

function partTokens(p: ContextPart, removed: Set<string>): number {
  if (p.items !== undefined) {
    return p.items.filter((it) => !removed.has(it.id)).reduce((s, it) => s + it.tokens, 0);
  }
  return p.tokens ?? 0;
}

const CWN_CSS = `
.ui-cwn, .ui-cwn * { box-sizing: border-box; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cwn {
  --ui-cwn-ink: var(--jk-ink, #18181b);
  --ui-cwn-surface: var(--jk-surface, #fff);
  --ui-cwn-fill: var(--jk-fill, #f6f6f7);
  --ui-cwn-track: var(--jk-fill-2, #efeff0);
  --ui-cwn-border: var(--jk-line-strong, #e4e4e7);
  --ui-cwn-line: var(--jk-line, #ececed);
  --ui-cwn-muted: var(--jk-sub, #61666a);
  --ui-cwn-accent: var(--jk-primary-text, #0a7d17);
  --ui-cwn-accent-tint: var(--jk-primary-tint, #e6f8e8);
  --ui-cwn-focus: var(--jk-focus, #0a7d17);
  --ui-cwn-warn: var(--jk-warm-text, #8a5a00);
  --ui-cwn-full: var(--jk-red-text, #c8360a);
  --ui-cwn-danger-tint: var(--jk-pink-tint, #fde8ee);
  --ui-cwn-1: var(--jk-slate, #5e6b7d);
  --ui-cwn-2: var(--jk-blue, #1a6cbd);
  --ui-cwn-3: var(--jk-primary, #0abe3a);
  --ui-cwn-4: var(--jk-teal, #0e8274);
  --ui-cwn-5: var(--jk-yellow, #f9b000);
  --ui-cwn-6: var(--jk-pink, #c22d52);
  --ui-cwn-7: var(--jk-brown, #845000);
  border: 1px solid var(--ui-cwn-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-cwn-surface); padding: 12px 12px;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-cwn-ink);
}
.ui-cwn__tray { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 12px; }
.ui-cwn__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; letter-spacing: -0.01em; }
.ui-cwn__model {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: var(--jk-text-caption, 11px); font-weight: 500; color: var(--ui-cwn-muted);
  background: var(--ui-cwn-fill); border: 1px solid var(--ui-cwn-line);
  border-radius: var(--jk-radius-pill, 999px); padding: 2px 7px; line-height: 1.4;
}
.ui-cwn__model svg, .ui-cwn__model img { width: 12px; height: 12px; }
.ui-cwn__left { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-cwn-muted); font-variant-numeric: tabular-nums; }
.ui-cwn__left--warn { color: var(--ui-cwn-warn); font-weight: 600; }
.ui-cwn__left--full { color: var(--ui-cwn-full); font-weight: 600; }
.ui-cwn .ui-cwn__action {
  border: 1px solid var(--ui-cwn-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-cwn-surface);
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 550; min-height: 24px; padding: 0 8px; cursor: pointer; color: var(--ui-cwn-ink);
}
.ui-cwn .ui-cwn__action:hover { background: var(--ui-cwn-fill); }
.ui-cwn__bar {
  display: flex; align-items: stretch; gap: 2px; height: 10px;
  border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cwn-track);
  overflow: hidden; padding: 1px;
}
.ui-cwn__seg {
  height: 100%; min-width: 3px; border-radius: 2px;
  transition: width .28s ease, opacity .18s ease;
}
.ui-cwn__seg:first-child { border-top-left-radius: var(--jk-radius-pill, 999px); border-bottom-left-radius: var(--jk-radius-pill, 999px); }
.ui-cwn__seg--end { border-top-right-radius: var(--jk-radius-pill, 999px); border-bottom-right-radius: var(--jk-radius-pill, 999px); }
.ui-cwn__seg--dim { opacity: .24; }
.ui-cwn__seg--shimmer { animation: ui-cwn-shimmer 1.1s linear infinite; }
.ui-cwn__legend { display: flex; flex-direction: column; gap: 2px; margin-top: 12px; }
.ui-cwn__row {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 8px;
  border-radius: var(--jk-radius-xs, 6px); padding: 4px 7px; min-height: 28px; font-size: var(--jk-text-small, 12.5px); cursor: default;
  transition: background .12s ease;
}
.ui-cwn__row--act { grid-template-columns: minmax(0, 1fr) auto 54px; }
.ui-cwn__row--hover { background: var(--ui-cwn-fill); }
.ui-cwn__row-main { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ui-cwn__swatch { width: 8px; height: 8px; border-radius: var(--jk-radius-pill, 999px); flex: none; }
.ui-cwn__row-label { font-weight: 500; color: var(--ui-cwn-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cwn__row-lock { display: inline-flex; color: var(--ui-cwn-muted); flex: none; }
.ui-cwn__row-pct { font-size: var(--jk-text-caption, 11px); color: var(--ui-cwn-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-cwn__row-tok {
  font-size: var(--jk-text-small, 12.5px); font-weight: 500; color: var(--ui-cwn-ink);
  font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap;
}
.ui-cwn__row-slot { display: flex; justify-content: flex-end; align-items: center; gap: 4px; }
.ui-cwn .ui-cwn__row-btn {
  border: none; background: none; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; cursor: pointer;
  color: var(--ui-cwn-accent); min-height: 24px; min-width: 40px; padding: 0 7px;
  border-radius: var(--jk-radius-xs, 6px); white-space: nowrap;
}
.ui-cwn .ui-cwn__row-btn:hover { background: var(--ui-cwn-accent-tint); }
.ui-cwn .ui-cwn__row-btn--remove { color: var(--ui-cwn-muted); }
.ui-cwn .ui-cwn__row-btn--remove:hover { color: var(--ui-cwn-full); background: var(--ui-cwn-danger-tint); }
.ui-cwn .ui-cwn__row-btn:disabled { opacity: .5; cursor: default; }
.ui-cwn .ui-cwn__action:focus-visible, .ui-cwn .ui-cwn__row-btn:focus-visible { outline: 2px solid var(--ui-cwn-focus); outline-offset: 1px; }
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cwn {
  --ui-cwn-ink: var(--jk-ink, #fafafa);
  --ui-cwn-surface: var(--jk-surface, #18181b);
  --ui-cwn-fill: var(--jk-fill, #242528);
  --ui-cwn-track: var(--jk-fill-2, #2f3033);
  --ui-cwn-border: var(--jk-line-strong, #3f3f46);
  --ui-cwn-line: var(--jk-line, #2e2f33);
  --ui-cwn-muted: var(--jk-sub, #a1a1aa);
  --ui-cwn-accent: var(--jk-primary-text, #64c563);
  --ui-cwn-accent-tint: var(--jk-primary-tint, #1f3322);
  --ui-cwn-focus: var(--jk-focus, #64c563);
  --ui-cwn-warn: var(--jk-warm-text, #d6a25b);
  --ui-cwn-full: var(--jk-red-text, #ff6c47);
  --ui-cwn-danger-tint: var(--jk-pink-tint, #3b2c30);
}
@keyframes ui-cwn-shimmer { to { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { .ui-cwn__seg--shimmer { animation: none; } }
`;

export function ContextGauge({
  parts,
  limit,
  title = "Context window",
  model,
  modelIcon,
  onRemoveItem,
  onCompact,
  action,
  warnAt = 0.8,
  cells: _cells,
  columns: _columns,
  labels,
  className,
}: ContextGaugeProps) {
  const text = { ...LABELS, ...labels };
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [compactPart, setCompactPart] = useState<string | null>(null);
  const [hoverPart, setHoverPart] = useState<string | null>(null);
  const propsKey = JSON.stringify([
    limit,
    parts.map((p) => [p.id, p.tokens, p.items?.map((it) => [it.id, it.tokens])]),
  ]);
  const [seenKey, setSeenKey] = useState(propsKey);
  if (seenKey !== propsKey) {
    setSeenKey(propsKey);
    setRemoved(new Set());
  }

  const eff = useMemo(
    () =>
      parts.map((p) => ({
        id: p.id,
        label: p.label,
        tokens: partTokens(p, removed),
        locked: p.locked === true,
        compact: p.compact === true,
        items: p.items,
        color: p.color,
      })),
    [parts, removed],
  );
  const total = eff.reduce((s, e) => s + e.tokens, 0);
  const ratio = limit > 0 ? total / limit : 0;
  const left = limit - total;
  const compacting = compactPart !== null;
  const denom = Math.max(limit, total, 1);
  const activeSegs = eff.filter((e) => e.tokens > 0);
  const hasAnyAction = eff.some(
    (e) =>
      (e.items !== undefined && e.items.some((it) => !removed.has(it.id)) && onRemoveItem !== undefined) ||
      (e.compact && onCompact !== undefined),
  );

  const handleCompact = (partId: string) => {
    setCompactPart(partId);
    const done = () => setCompactPart(null);
    const r = onCompact?.(partId);
    if (r instanceof Promise) r.then(done, done);
    else window.setTimeout(done, 700);
  };

  const leftCls =
    ratio >= 1 ? "ui-cwn__left--full" : ratio >= warnAt ? "ui-cwn__left--warn" : undefined;

  return (
    <div className={cn("ui-cwn", className)} role="group" aria-label={title}>
      <style href="ui-cwn" precedence="default">{CWN_CSS}</style>
      <div className="ui-cwn__tray">
        <span className="ui-cwn__title">{title}</span>
        {model !== undefined && (
          <span className="ui-cwn__model">{modelIcon}{model}</span>
        )}
        <span className={cn("ui-cwn__left", leftCls)}>
          {left >= 0 ? text.left(fmtTok(left)) : text.over(fmtTok(-left))} · {fmtTok(total)} / {fmtTok(limit)}
        </span>
        {action !== undefined && (
          <button type="button" className="ui-cwn__action" onClick={action.onClick}>
            {action.label}
          </button>
        )}
      </div>
      <div
        className="ui-cwn__bar"
        onMouseLeave={() => setHoverPart(null)}
      >
        {activeSegs.map((e, si) => {
          const pi = parts.findIndex((x) => x.id === e.id);
          const color = e.color ?? PALETTE[(pi >= 0 ? pi : si) % PALETTE.length];
          const dim = hoverPart !== null && hoverPart !== e.id;
          const shimmer = compacting && e.id === compactPart;
          const pct = (e.tokens / denom) * 100;
          return (
            <span
              key={e.id}
              className={cn(
                "ui-cwn__seg",
                si === activeSegs.length - 1 && ratio >= 0.99 && "ui-cwn__seg--end",
                dim && "ui-cwn__seg--dim",
                shimmer && "ui-cwn__seg--shimmer",
              )}
              style={{ width: `${pct}%`, background: color }}
              onMouseEnter={() => setHoverPart(e.id)}
              title={`${e.label} · ${fmtTok(e.tokens)} (${Math.round((e.tokens / Math.max(limit, 1)) * 100)}%)`}
            />
          );
        })}
      </div>
      <div className="ui-cwn__legend">
        {eff.map((e, pi) => {
          const color = e.color ?? PALETTE[pi % PALETTE.length];
          const canRemove = e.items !== undefined && e.items.some((it) => !removed.has(it.id)) && onRemoveItem !== undefined;
          const canCompact = e.compact && onCompact !== undefined;
          const share = limit > 0 ? Math.round((e.tokens / limit) * 100) : 0;
          return (
            <div
              key={e.id}
              className={cn("ui-cwn__row", hasAnyAction && "ui-cwn__row--act", hoverPart === e.id && "ui-cwn__row--hover")}
              onMouseEnter={() => setHoverPart(e.id)}
              onMouseLeave={() => setHoverPart(null)}
            >
              <span className="ui-cwn__row-main">
                <span className="ui-cwn__swatch" style={{ background: color }} />
                <span className="ui-cwn__row-label">{e.label}</span>
                {e.locked && <span className="ui-cwn__row-lock" role="img" aria-label={text.locked}><Lock size={12} /></span>}
                <span className="ui-cwn__row-pct">{share}%</span>
              </span>
              <span className="ui-cwn__row-tok">{fmtTok(e.tokens)}</span>
              {hasAnyAction && (
                <span className="ui-cwn__row-slot">
                  {canRemove ? (
                    <button
                      type="button"
                      className="ui-cwn__row-btn ui-cwn__row-btn--remove"
                      onClick={() => {
                        const first = (e.items ?? []).find((it) => !removed.has(it.id));
                        if (first !== undefined) {
                          setRemoved((prev) => new Set(prev).add(first.id));
                          onRemoveItem(e.id, first.id);
                        }
                      }}
                    >
                      {text.remove}
                    </button>
                  ) : null}
                  {canCompact ? (
                    <button
                      type="button"
                      className="ui-cwn__row-btn"
                      disabled={compacting}
                      onClick={() => handleCompact(e.id)}
                    >
                      {text.compact}
                    </button>
                  ) : null}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}