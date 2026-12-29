"use client";

import { useMemo, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type ContextApp = {
  name: string;
  path?: string;
  icon?: ReactNode;
  color?: string;
  tile?: ReactNode;
};

export type ContextEntry = {
  id: string;
  kind: "system" | "tools" | "user" | "assistant" | "tool" | "file" | "summary";
  label: string;
  tokens: number;
  replaces?: string;
  before?: number;
  count?: number;
  apps?: ContextApp[];
  total?: number;
};

export type ContextSqueezeProps = {
  entries: ContextEntry[];
  limit?: number;
  threshold?: number;
  compacting?: string[];
  model?: string;
  onCompact?: () => void;
  rows?: number;
  labels?: Partial<ContextSqueezeLabels>;
  className?: string;
};

function fmtTok(n: number): string {
  if (n >= 999_500) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 9950) return `${Math.round(n / 1000)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

/** Every text the component writes itself. */
export type ContextSqueezeLabels = {
  title: string;
  compacting: string;
  folded: (n: number) => string;
  usage: (used: string, limit?: string) => string;
  compact: string;
};

const LABELS: ContextSqueezeLabels = {
  title: "Context",
  compacting: "Compacting…",
  folded: (n) => `${n} folded`,
  usage: (used, limit?) => (limit === undefined ? `${used} tokens` : `${used} / ${limit} tokens`),
  compact: "Compact now",
};

const KIND_COLOR: Record<ContextEntry["kind"], string> = {
  system: "#78716c",
  tools: "#8b5cf6",
  user: "#3b82f6",
  assistant: "#16a34a",
  tool: "#f59e0b",
  file: "#0d9488",
  summary: "#ec4899",
};

const CP_CSS = `
.ui-cpx, .ui-cpx * { box-sizing: border-box; }
:where(.ui-cpx :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cpx {
  width: 100%;
  --ui-cpx-surface: var(--jk-surface, #ffffff);
  --ui-cpx-soft: var(--jk-fill, #f4f4f5);
  --ui-cpx-border: var(--jk-line-strong, #e4e4e7);
  --ui-cpx-ink: var(--jk-ink, #18181b);
  --ui-cpx-muted: var(--jk-sub, #71717a);
  --ui-cpx-focus: var(--jk-focus, #2563eb);
  --ui-cpx-amber: var(--jk-warm-text, #b45309);
  --ui-cpx-primary: var(--jk-primary, #18181b);
  --ui-cpx-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cpx {
  --ui-cpx-surface: var(--jk-surface, #18181b);
  --ui-cpx-soft: var(--jk-fill, #27272a);
  --ui-cpx-border: var(--jk-line-strong, #3f3f46);
  --ui-cpx-ink: var(--jk-ink, #fafafa);
  --ui-cpx-muted: var(--jk-sub, #a1a1aa);
  --ui-cpx-focus: var(--jk-focus, #60a5fa);
  --ui-cpx-amber: var(--jk-warm-text, #fbbf24);
  --ui-cpx-primary: var(--jk-primary, #fafafa);
  --ui-cpx-on-primary: var(--jk-on-primary, #18181b);
}
.ui-cpx {
  --ui-cpx-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  display: block;
  color: var(--ui-cpx-ink);
  font-family: ui-sans-serif, system-ui, sans-serif;
  background: var(--ui-cpx-surface);
  border: 1px solid var(--ui-cpx-border);
  border-radius: var(--jk-radius-l, 12px);
  overflow: hidden;
}
.ui-cpx__bar {
  display: flex; align-items: center; gap: 6px; padding: 7px 10px;
  border-bottom: 1px solid var(--ui-cpx-border);
}
.ui-cpx__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cpx__model {
  font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-cpx-muted);
  border: 1px solid var(--ui-cpx-border); border-radius: var(--jk-radius-pill, 999px); padding: 1px 6px; flex: none;
}
.ui-cpx__pct { margin-left: auto; font-size: var(--jk-text-caption, 11px); font-family: var(--ui-cpx-mono); font-weight: 650; flex: none; }
.ui-cpx__pct--hot { color: var(--ui-cpx-amber); }
.ui-cpx__state { margin-left: auto; font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-cpx-amber); flex: none; }
.ui-cpx__track { position: relative; height: 10px; margin: 12px 13px 4px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cpx-soft); overflow: hidden; }
.ui-cpx__seg { position: absolute; top: 0; bottom: 0; }
.ui-cpx__seg--shim {
  background-image: linear-gradient(90deg, color-mix(in srgb, currentColor 55%, transparent) 25%, color-mix(in srgb, currentColor 25%, transparent) 50%, color-mix(in srgb, currentColor 55%, transparent) 75%) !important;
  background-size: 200% 100%; animation: ui-cpx-shim 1.1s linear infinite;
}
@keyframes ui-cpx-shim { to { background-position: -200% 0; } }
.ui-cpx__mark {
  position: absolute; top: -2px; bottom: -2px; width: 0;
  border-left: 1.5px dashed var(--ui-cpx-muted); opacity: 0.7; pointer-events: none;
}
.ui-cpx__list { padding: 6px 8px; display: flex; flex-direction: column; gap: 4px; overflow-y: auto; }
.ui-cpx__row {
  display: flex; align-items: center; gap: 6px; padding: 4px 7px;
  border-radius: var(--jk-radius-s, 8px); min-width: 0;
}
.ui-cpx__row:hover { background: var(--ui-cpx-soft); }
.ui-cpx__row--shim { animation: ui-cpx-rowshim 1.1s linear infinite; }
@keyframes ui-cpx-rowshim { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }
.ui-cpx__dot { width: 8px; height: 8px; border-radius: 2.5px; flex: none; }
.ui-cpx__label {
  font-size: var(--jk-text-small, 12.5px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0;
}
.ui-cpx__label--mono { font-family: inherit; font-size: var(--jk-text-caption, 11px); }
.ui-cpx__count {
  font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-cpx-muted); flex: none;
  border: 1px solid var(--ui-cpx-border); border-radius: var(--jk-radius-pill, 999px); padding: 0 6px; line-height: 1.6;
}
.ui-cpx__before {
  font-size: var(--jk-text-caption, 11px); font-family: var(--ui-cpx-mono); color: var(--ui-cpx-muted); flex: none;
  text-decoration: line-through; text-decoration-thickness: 1px;
}
.ui-cpx__tok { margin-left: auto; font-size: var(--jk-text-caption, 11px); font-family: var(--ui-cpx-mono); font-weight: 600; color: var(--ui-cpx-muted); flex: none; }
.ui-cpx__apps { display: flex; align-items: center; flex: none; }
.ui-cpx__app {
  width: 18px; height: 18px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center;
  margin-left: -5px; border: 1.5px solid var(--ui-cpx-surface); font-size: var(--jk-text-caption, 11px); font-weight: 700; color: white;
  overflow: hidden;
}
.ui-cpx__app:first-child { margin-left: 0; }
.ui-cpx__app svg { width: 12px; height: 12px; }
.ui-cpx__more {
  width: 18px; height: 18px; border-radius: 5px; margin-left: -5px; border: 1.5px solid var(--ui-cpx-surface);
  background: var(--ui-cpx-soft); color: var(--ui-cpx-muted); font-size: var(--jk-text-caption, 11px); font-weight: 700;
  display: inline-flex; align-items: center; justify-content: center;
}
.ui-cpx__foot {
  display: flex; align-items: center; gap: 6px; padding: 6px 10px;
  border-top: 1px solid var(--ui-cpx-border); font-size: var(--jk-text-caption, 11px); color: var(--ui-cpx-muted);
}
.ui-cpx .ui-cpx__compact {
  margin-left: auto; display: inline-flex; align-items: center; gap: 4px;
  font-size: var(--jk-text-small, 12.5px); font-weight: 600; border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  border: 1px solid var(--ui-cpx-border); background: var(--ui-cpx-soft); color: var(--ui-cpx-ink); cursor: pointer;
}
.ui-cpx .ui-cpx__compact:hover { border-color: color-mix(in srgb, var(--ui-cpx-primary) 45%, var(--ui-cpx-border)); }
.ui-cpx .ui-cpx__compact:disabled { opacity: 0.5; cursor: default; }
.ui-cpx__compact svg { width: 12px; height: 12px; }
@media (prefers-reduced-motion: reduce) {
  .ui-cpx__seg--shim { animation: none; }
  .ui-cpx__row--shim { animation: none; }
}
`;

const FOLD_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M8 3 L12 7 L16 3" />
    <path d="M8 21 L12 17 L16 21" />
    <path d="M4 12 H20" />
  </svg>
);

function AppTile({ app }: { app: ContextApp }) {
  const bg = app.color ?? "#78716c";
  if (app.tile !== undefined) {
    return <span className="ui-cpx__app" style={{ background: bg }} title={app.name}>{app.tile}</span>;
  }
  if (app.path !== undefined) {
    return (
      <span className="ui-cpx__app" style={{ background: bg }} title={app.name}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={app.path} /></svg>
      </span>
    );
  }
  if (app.icon !== undefined) {
    return <span className="ui-cpx__app" style={{ background: bg }} title={app.name}>{app.icon}</span>;
  }
  return <span className="ui-cpx__app" style={{ background: bg }} title={app.name}>{app.name.slice(0, 1).toUpperCase()}</span>;
}

export function ContextSqueeze({
  entries,
  limit,
  threshold = 0.8,
  compacting = [],
  model,
  onCompact,
  labels,
  rows = 7,
  className,
}: ContextSqueezeProps) {
  const words = { ...LABELS, ...labels };
  const compactSet = useMemo(() => new Set(compacting), [compacting]);

  const visible = useMemo(() => {
    const replaced = new Set(entries.map((e) => e.replaces).filter((r): r is string => r !== undefined));
    return entries.filter((e) => !replaced.has(e.id));
  }, [entries]);

  const total = useMemo(() => visible.reduce((s, e) => s + e.tokens, 0), [visible]);
  const pct = limit !== undefined && limit > 0 ? total / limit : 0;
  const hot = pct >= threshold;
  const usage = words.usage(fmtTok(total), limit === undefined ? undefined : fmtTok(limit));
  const isCompacting = compacting.length > 0;

  const segs = useMemo(() => {
    const full = limit !== undefined && limit > 0 ? limit : total;
    let left = 0;
    return visible.map((e) => {
      const w = full > 0 ? Math.min(100, (e.tokens / full) * 100) : 0;
      const seg = { e, left, w };
      left += w;
      return seg;
    });
  }, [visible, limit, total]);

  return (
    <div className={cn("ui-cpx", className)}>
      <style href="ui-cpx" precedence="default">{CP_CSS}</style>
      <div className="ui-cpx__bar">
        <span className="ui-cpx__title">{words.title}</span>
        {model !== undefined && <span className="ui-cpx__model">{model}</span>}
        {isCompacting ? (
          <span className="ui-cpx__state">{words.compacting}</span>
        ) : limit !== undefined ? (
          <span className={cn("ui-cpx__pct", hot && "ui-cpx__pct--hot")}>{(pct * 100).toFixed(0)}%</span>
        ) : null}
      </div>
      <div className="ui-cpx__track" role="img" aria-label={usage}>
        {segs.map(({ e, left, w }) => (
          <span
            key={e.id}
            className={cn("ui-cpx__seg", compactSet.has(e.id) && "ui-cpx__seg--shim")}
            style={{ left: `${left}%`, width: `${w}%`, background: KIND_COLOR[e.kind], color: KIND_COLOR[e.kind] }}
            title={`${e.label} · ${fmtTok(e.tokens)}`}
          />
        ))}
        {limit !== undefined && (
          <span className="ui-cpx__mark" style={{ left: `${Math.min(100, threshold * 100)}%` }} />
        )}
      </div>
      <div className="ui-cpx__list" style={{ maxHeight: rows * 34 + 12 }}>
        {visible.map((e) => {
          const shownApps = e.apps !== undefined ? e.apps.slice(0, 3) : [];
          const restCount = Math.max(0, (e.total ?? e.apps?.length ?? 0) - shownApps.length);
          return (
            <div key={e.id} className={cn("ui-cpx__row", compactSet.has(e.id) && "ui-cpx__row--shim")}>
              <span className="ui-cpx__dot" style={{ background: KIND_COLOR[e.kind] }} />
              <span className={cn("ui-cpx__label", (e.kind === "file" || e.kind === "tool") && "ui-cpx__label--mono")} title={e.label}>{e.label}</span>
              {e.count !== undefined && <span className="ui-cpx__count">{words.folded(e.count)}</span>}
              {e.before !== undefined && <span className="ui-cpx__before">{fmtTok(e.before)}</span>}
              {shownApps.length > 0 && (
                <span className="ui-cpx__apps">
                  {shownApps.map((a, i) => <AppTile key={`${a.name}-${i}`} app={a} />)}
                  {restCount > 0 && <span className="ui-cpx__more">+{restCount}</span>}
                </span>
              )}
              <span className="ui-cpx__tok">{fmtTok(e.tokens)}</span>
            </div>
          );
        })}
      </div>
      {onCompact !== undefined && (
        <div className="ui-cpx__foot">
          <span>{usage}</span>
          <button type="button" className="ui-cpx__compact" disabled={isCompacting} onClick={() => onCompact()}>
            {FOLD_ICON}
            {words.compact}
          </button>
        </div>
      )}
    </div>
  );
}
