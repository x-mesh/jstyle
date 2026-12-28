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

export interface ContextWindowProps {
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

function buildCells(
  eff: { id: string; tokens: number }[],
  limit: number,
  cells: number,
): (string | null)[] {
  const total = eff.reduce((s, e) => s + e.tokens, 0);
  const used = Math.min(cells, Math.round((total / limit) * cells));
  const out: (string | null)[] = [];
  let filled = 0;
  for (const e of eff) {
    const n = Math.min(Math.round((e.tokens / limit) * cells), used - filled);
    for (let i = 0; i < n; i++) out.push(e.id);
    filled += n;
    if (filled >= used) break;
  }
  while (out.length < cells) out.push(null);
  return out;
}

const CWN_CSS = `
.ui-cwn, .ui-cwn * { box-sizing: border-box; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cwn {
  --ui-cwn-ink: var(--jk-ink, #18181b);
  --ui-cwn-surface: var(--jk-surface, #fff);
  --ui-cwn-border: var(--jk-line-strong, #e4e4e7);
  --ui-cwn-muted: var(--jk-sub, #71717a);
  --ui-cwn-accent: var(--jk-blue, #2563eb);
  --ui-cwn-focus: var(--jk-focus, #2563eb);
  --ui-cwn-warn: var(--jk-warm-text, #b45309);
  --ui-cwn-full: var(--jk-red-text, #dc2626);
  --ui-cwn-1: var(--jk-blue, #3b82f6);
  --ui-cwn-2: var(--jk-accent-purple, #8b5cf6);
  --ui-cwn-3: var(--jk-teal, #14b8a6);
  --ui-cwn-4: var(--jk-yellow, #f59e0b);
  --ui-cwn-5: var(--jk-red, #ef4444);
  --ui-cwn-6: var(--jk-pink, #ec4899);
  --ui-cwn-7: var(--jk-slate, #64748b);
  border: 1px solid var(--ui-cwn-border); border-radius: var(--jk-radius-l, 14px);
  background: var(--ui-cwn-surface); padding: 14px;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-cwn-ink);
}
.ui-cwn__tray { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.ui-cwn__title { font-size: 13px; font-weight: 650; letter-spacing: -0.01em; }
.ui-cwn__model { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; color: var(--ui-cwn-muted); border: 1px solid var(--ui-cwn-border); border-radius: var(--jk-radius-pill, 99px); padding: 2px 8px; }
.ui-cwn__model svg, .ui-cwn__model img { width: 12px; height: 12px; }
.ui-cwn__left { margin-left: auto; font-size: 10.5px; color: var(--ui-cwn-muted); font-variant-numeric: tabular-nums; }
.ui-cwn__left--warn { color: var(--ui-cwn-warn); font-weight: 600; }
.ui-cwn__left--full { color: var(--ui-cwn-full); font-weight: 650; }
.ui-cwn .ui-cwn__action {
  border: 1px solid var(--ui-cwn-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-cwn-surface);
  font: inherit; font-size: 11px; font-weight: 550; padding: 4px 10px; cursor: pointer; color: var(--ui-cwn-ink);
}
.ui-cwn .ui-cwn__action:hover { background: var(--ui-cwn-border); }
.ui-cwn__field { display: grid; gap: 2.5px; }
.ui-cwn__cell { aspect-ratio: 1; border-radius: 2.5px; background: var(--ui-cwn-border); transition: opacity .2s; }
.ui-cwn__cell--dim { opacity: .22; }
.ui-cwn__cell--shimmer { animation: ui-cwn-shimmer 1.1s linear infinite; }
.ui-cwn__legend { display: flex; flex-direction: column; gap: 2px; margin-top: 12px; }
.ui-cwn__row {
  display: flex; align-items: center; gap: 7px; border-radius: var(--jk-radius-xs, 7px);
  padding: 5px 7px; font-size: 11.5px; cursor: default;
}
.ui-cwn__row--hover { background: var(--ui-cwn-border); }
.ui-cwn__swatch { width: 9px; height: 9px; border-radius: 3px; flex: none; }
.ui-cwn__row-label { font-weight: 550; }
.ui-cwn__row-lock { font-size: 9.5px; opacity: .6; }
.ui-cwn__row-tok { margin-left: auto; font-size: 10.5px; color: var(--ui-cwn-muted); font-variant-numeric: tabular-nums; }
.ui-cwn .ui-cwn__row-btn {
  border: none; background: none; font: inherit; font-size: 10px; font-weight: 600; cursor: pointer;
  color: var(--ui-cwn-accent); padding: 1px 6px; border-radius: var(--jk-radius-xs, 5px);
}
.ui-cwn .ui-cwn__row-btn:hover { background: color-mix(in srgb, var(--ui-cwn-accent) 14%, transparent); }
.ui-cwn .ui-cwn__row-btn:disabled { opacity: .5; cursor: default; }
.ui-cwn .ui-cwn__action:focus-visible, .ui-cwn .ui-cwn__row-btn:focus-visible { outline: 2px solid var(--ui-cwn-focus); outline-offset: 1px; }
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cwn {
  --ui-cwn-ink: var(--jk-ink, #fafafa);
  --ui-cwn-surface: var(--jk-surface, #18181b);
  --ui-cwn-border: var(--jk-line-strong, #3f3f46);
  --ui-cwn-muted: var(--jk-sub, #a1a1aa);
  --ui-cwn-accent: var(--jk-blue, #60a5fa);
  --ui-cwn-focus: var(--jk-focus, #60a5fa);
  --ui-cwn-warn: var(--jk-warm-text, #fbbf24);
  --ui-cwn-full: var(--jk-red-text, #f87171);
}
@keyframes ui-cwn-shimmer { to { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { .ui-cwn__cell--shimmer { animation: none; } }
`;

export function ContextWindow({
  parts,
  limit,
  title = "Context window",
  model,
  modelIcon,
  onRemoveItem,
  onCompact,
  action,
  warnAt = 0.8,
  cells = 100,
  columns = 20,
  labels,
  className,
}: ContextWindowProps) {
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
  const cellIds = useMemo(() => buildCells(eff, limit, cells), [eff, limit, cells]);
  const compacting = compactPart !== null;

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
        className="ui-cwn__field"
        style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
        onMouseLeave={() => setHoverPart(null)}
      >
        {cellIds.map((cid, i) => {
          const part = cid !== null ? eff.find((e) => e.id === cid) : undefined;
          const dim = hoverPart !== null && hoverPart !== cid;
          const shimmer = compacting && cid === compactPart;
          const color = part?.color ?? (part !== undefined ? PALETTE[parts.findIndex((x) => x.id === part.id) % PALETTE.length] : undefined);
          return (
            <span
              key={i}
              className={cn(
                "ui-cwn__cell",
                dim && "ui-cwn__cell--dim",
                shimmer && "ui-cwn__cell--shimmer",
              )}
              style={color !== undefined ? { background: color } : undefined}
              onMouseEnter={cid !== null ? () => setHoverPart(cid) : undefined}
              title={cid !== null ? part?.label : undefined}
            />
          );
        })}
      </div>
      <div className="ui-cwn__legend">
        {eff.map((e, pi) => {
          const color = e.color ?? PALETTE[pi % PALETTE.length];
          return (
            <div
              key={e.id}
              className={cn("ui-cwn__row", hoverPart === e.id && "ui-cwn__row--hover")}
              onMouseEnter={() => setHoverPart(e.id)}
              onMouseLeave={() => setHoverPart(null)}
            >
              <span className="ui-cwn__swatch" style={{ background: color }} />
              <span className="ui-cwn__row-label">{e.label}</span>
              {e.locked && <span className="ui-cwn__row-lock" role="img" aria-label={text.locked}><Lock size={10} /></span>}
              <span className="ui-cwn__row-tok">
                {fmtTok(e.tokens)}
                {e.compact || onRemoveItem !== undefined || onCompact !== undefined ? (
                  <>
                    {"  "}
                    {e.items !== undefined && e.items.length > 0 && onRemoveItem !== undefined ? (
                      <button
                        type="button"
                        className="ui-cwn__row-btn"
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
                    {e.compact && onCompact !== undefined ? (
                      <button
                        type="button"
                        className="ui-cwn__row-btn"
                        disabled={compacting}
                        onClick={() => handleCompact(e.id)}
                      >
                        {text.compact}
                      </button>
                    ) : null}
                  </>
                ) : null}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}