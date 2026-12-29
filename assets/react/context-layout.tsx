"use client";

import { useMemo, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type ContextBlock = {
  id: string;
  label: string;
  kind: "system" | "tools" | "memory" | "file" | "chat" | "result" | "summary";
  tokens: number;
  detail?: string;
  icon?: ReactNode;
  items?: { label: string; icon?: ReactNode }[];
};

export type ContextAgent = {
  id: string;
  name: string;
  icon?: ReactNode;
  color?: string;
  limit?: number;
};

export type ContextCompactInfo = {
  before: ContextBlock[];
  summarized?: string[];
  dropped?: string[];
  summary?: string;
};

export type ContextLayoutView = "before" | "after";

export type ContextLayoutProps = {
  blocks: ContextBlock[];
  limit?: number;
  model?: string;
  modelIcon?: ReactNode;
  agents?: ContextAgent[];
  agent?: string;
  onAgentChange?: (id: string) => void;
  compaction?: ContextCompactInfo | null;
  view?: ContextLayoutView;
  onViewChange?: (view: ContextLayoutView) => void;
  status?: string;
  /** Gets null when the chosen block is clicked again. */
  onSelect?: (block: ContextBlock | null) => void;
  labels?: Partial<ContextLayoutLabels>;
  className?: string;
};

function fmtTok(n: number): string {
  if (n >= 999_500) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 9950) return `${Math.round(n / 1000)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

/** Every text the component writes itself. */
export type ContextLayoutLabels = {
  title: string;
  agent: string;
  usage: (used: string, limit?: string) => string;
  view: string;
  before: string;
  after: string;
  block: (name: string, tokens: string) => string;
  none: string;
  summarized: (n: number) => string;
  dropped: (n: number) => string;
  free: (tokens: string) => string;
};

const LABELS: ContextLayoutLabels = {
  title: "Context",
  agent: "Agent",
  usage: (used, limit?) => (limit === undefined ? `${used} tokens` : `${used} / ${limit} tokens`),
  view: "Compaction view",
  before: "Before",
  after: "After",
  block: (name, tokens) => `${name}, ${tokens} tokens`,
  none: "Not compacted yet",
  summarized: (n) => `${n} summarized`,
  dropped: (n) => `${n} dropped`,
  free: (tokens) => `free ${tokens}`,
};

const TINT: Record<ContextBlock["kind"], string> = {
  system: "#57534e",
  tools: "#6d28d9",
  memory: "#be185d",
  file: "#0f766e",
  chat: "#2563eb",
  result: "#e08600",
  summary: "#9333ea",
};

const MAP_W = 420;
const MAP_H = 172;

const CM_CSS = `
.ui-cmap, .ui-cmap * { box-sizing: border-box; }
:where(.ui-cmap :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cmap {
  width: 100%;
  --ui-cmap-surface: var(--jk-surface, #ffffff);
  --ui-cmap-soft: var(--jk-fill, #f4f4f5);
  --ui-cmap-border: var(--jk-line-strong, #e4e4e7);
  --ui-cmap-ink: var(--jk-ink, #18181b);
  --ui-cmap-muted: var(--jk-sub, #71717a);
  --ui-cmap-focus: var(--jk-focus, #2563eb);
  --ui-cmap-amber: var(--jk-warm-text, #b45309);
  --ui-cmap-red: var(--jk-red-text, #c81e1e);
  --ui-cmap-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-cmap-chip: var(--jk-surface, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cmap {
  --ui-cmap-surface: var(--jk-surface, #18181b);
  --ui-cmap-soft: var(--jk-fill, #27272a);
  --ui-cmap-border: var(--jk-line-strong, #3f3f46);
  --ui-cmap-ink: var(--jk-ink, #fafafa);
  --ui-cmap-muted: var(--jk-sub, #a1a1aa);
  --ui-cmap-focus: var(--jk-focus, #60a5fa);
  --ui-cmap-amber: var(--jk-warm-text, #fbbf24);
  --ui-cmap-red: var(--jk-red-text, #f87171);
  --ui-cmap-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-cmap-chip: var(--jk-surface, #3f3f46);
}
.ui-cmap {
  --ui-cmap-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  display: block;
  color: var(--ui-cmap-ink);
  font-family: ui-sans-serif, system-ui, sans-serif;
  background: var(--ui-cmap-surface);
  border: 1px solid var(--ui-cmap-border);
  border-radius: var(--jk-radius-l, 12px);
  overflow: hidden;
}
.ui-cmap__tray { display: flex; align-items: center; gap: 6px; padding: 7px 10px; border-bottom: 1px solid var(--ui-cmap-border); }
.ui-cmap__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-cmap__model { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-cmap-muted); border: 1px solid var(--ui-cmap-border); border-radius: var(--jk-radius-pill, 999px); padding: 1px 6px; }
.ui-cmap__model svg { width: 11px; height: 11px; }
.ui-cmap__agents {
  display: inline-flex; align-items: center; gap: 4px; margin-left: auto; padding: 0 0 0 7px;
  border: 1px solid var(--ui-cmap-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-cmap-soft);
}
.ui-cmap__agents svg { width: 11px; height: 11px; }
.ui-cmap__agents select { border: 0; background: none; color: inherit; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; padding: 3px 4px; cursor: pointer; }
.ui-cmap__agent-dot { width: 8px; height: 8px; border-radius: 3px; flex: none; }
.ui-cmap__status { font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-cmap-amber); flex: none; }
.ui-cmap__bar { display: flex; align-items: center; gap: 6px; padding: 6px 10px 0; font-size: var(--jk-text-caption, 11px); font-family: inherit; color: var(--ui-cmap-muted); }
.ui-cmap__pct { margin-left: auto; font-weight: 650; color: var(--ui-cmap-ink); }
.ui-cmap__pct--over { color: var(--ui-cmap-red); }
.ui-cmap__switch { display: inline-flex; border: 0; border-radius: var(--jk-radius-s, 8px);  flex: none; gap: 2px; padding: 2px; background: var(--ui-cmap-track); }
.ui-cmap__switch button {
  font-size: var(--jk-text-small, 12.5px); font-weight: 600; padding: 0 8px; border: 0; cursor: pointer;
  background: transparent; color: var(--ui-cmap-muted); min-height: 24px; border-radius: var(--jk-radius-xs, 6px); font-family: inherit;
}
.ui-cmap__switch button + button {  }
.ui-cmap__switch button[aria-pressed="true"] { background: var(--ui-cmap-chip); color: var(--ui-cmap-ink); box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent; }
.ui-cmap__map { position: relative; margin: 8px 13px 0; height: ${MAP_H}px;  }
.ui-cmap .ui-cmap__tile {
  position: absolute; border-radius: var(--jk-radius-xs, 6px); padding: 4px 6px; overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--tone) 45%, var(--ui-cmap-surface)); cursor: pointer; text-align: left;
  display: flex; flex-direction: column; gap: 1px; color: var(--ui-cmap-ink);
  transition: filter 0.12s ease; background: color-mix(in srgb, var(--tone) 20%, var(--ui-cmap-surface));
}
.ui-cmap .ui-cmap__tile[aria-pressed="true"] { box-shadow: inset 0 0 0 1px var(--tone); border-color: var(--tone); }
.ui-cmap .ui-cmap__tile:hover { filter: brightness(0.97); }
.ui-cmap .ui-cmap__tile:focus-visible { outline: 2px solid var(--ui-cmap-focus); outline-offset: 1px; z-index: 2; }
.ui-cmap__tile-label {
  font-size: var(--jk-text-caption, 11px); font-weight: 650; min-width: 0; flex: none;
  display: flex; align-items: center; gap: 3px;
}
.ui-cmap__tile-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cmap__tile-label svg { width: 10px; height: 10px; flex: none; }
.ui-cmap__tile-tok { white-space: nowrap; font-size: var(--jk-text-caption, 11px); font-family: var(--ui-cmap-mono); opacity: 0.85; }
.ui-cmap .ui-cmap__tile--mark { outline: 1.5px dashed color-mix(in srgb, var(--tone) 70%, transparent); outline-offset: -3px; }
.ui-cmap__tip {
  position: absolute; z-index: 5; pointer-events: none; background: var(--ui-cmap-ink); color: var(--ui-cmap-surface);
  border-radius: var(--jk-radius-xs, 6px); padding: 4px 7px; font-size: var(--jk-text-caption, 11px); line-height: 1.45; max-width: 160px;
  box-shadow: 0 6px 18px rgba(0,0,0,0.18);
}
.ui-cmap__tip-item { display: flex; align-items: center; gap: 4px; }
.ui-cmap__tip-item svg { width: 9px; height: 9px; flex: none; }
.ui-cmap__foot { display: flex; align-items: center; gap: 6px; padding: 6px 10px; margin-top: 8px; border-top: 1px solid var(--ui-cmap-border); font-size: var(--jk-text-caption, 11px); color: var(--ui-cmap-muted); }
.ui-cmap__foot svg { width: 11px; height: 11px; flex: none; }
.ui-cmap__foot strong { color: var(--ui-cmap-ink); font-weight: 650; }
.ui-cmap__free { flex: none; display: inline-flex; align-items: center; gap: 4px; font-family: inherit; font-size: var(--jk-text-caption, 11px); border: 1px dashed var(--ui-cmap-border); border-radius: var(--jk-radius-xs, 6px); padding: 1px 6px; }
`;

type Tile = { b: ContextBlock; x: number; y: number; w: number; h: number };

function worstRatio(row: { a: number }[], sum: number, w: number): number {
  let worst = 0;
  const w2 = w * w;
  const s2 = sum * sum;
  for (const it of row) {
    const r = it.a;
    worst = Math.max(worst, (w2 * r) / s2, s2 / (w2 * r));
  }
  return worst;
}

function squarify(all: ContextBlock[], W: number, H: number): Tile[] {
  const blocks = all.filter((b) => b.tokens > 0).sort((a, b) => b.tokens - a.tokens);
  const total = blocks.reduce((s, b) => s + b.tokens, 0);
  if (total <= 0 || W <= 0 || H <= 0 || blocks.length === 0) return [];
  const scale = (W * H) / total;
  const items = blocks.map((b) => ({ b, a: b.tokens * scale }));
  const tiles: Tile[] = [];
  let x = 0;
  let y = 0;
  let rw = W;
  let rh = H;
  let i = 0;
  while (i < items.length) {
    const side = Math.min(rw, rh);
    let row: { b: ContextBlock; a: number }[] = [];
    let sum = 0;
    let worst = Infinity;
    let j = i;
    while (j < items.length) {
      const candSum = sum + items[j].a;
      const cand = [...row, items[j]];
      const w = worstRatio(cand, candSum, side);
      if (row.length === 0 || w <= worst) {
        row = cand;
        sum = candSum;
        worst = w;
        j++;
      } else {
        break;
      }
    }
    const thick = sum / side;
    let off = 0;
    if (rw >= rh) {
      for (const it of row) {
        const len = it.a / thick;
        tiles.push({ b: it.b, x, y: y + off, w: thick, h: len });
        off += len;
      }
      x += thick;
      rw -= thick;
    } else {
      for (const it of row) {
        const len = it.a / thick;
        tiles.push({ b: it.b, x: x + off, y, w: len, h: thick });
        off += len;
      }
      y += thick;
      rh -= thick;
    }
    i = j;
  }
  return tiles;
}

const CHECK_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 12 L9 17 L20 6" />
  </svg>
);

export function ContextLayout({
  blocks,
  limit,
  model,
  modelIcon,
  agents = [],
  agent: agentProp,
  onAgentChange,
  compaction,
  view: viewProp,
  onViewChange,
  status,
  onSelect,
  labels,
  className,
}: ContextLayoutProps) {
  const words = { ...LABELS, ...labels };
  const [innerAgent, setInnerAgent] = useState<string | undefined>(agents[0]?.id);
  const [innerView, setInnerView] = useState<ContextLayoutView>("after");
  const [picked, setPicked] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  const agentId = agentProp ?? innerAgent;
  const activeAgent = agents.find((a) => a.id === agentId);
  const effLimit = activeAgent?.limit ?? limit;
  const view: ContextLayoutView = viewProp ?? innerView;
  const setView = (v: ContextLayoutView) => {
    if (onViewChange !== undefined) onViewChange(v);
    else setInnerView(v);
  };
  const setAgent = (id: string) => {
    if (onAgentChange !== undefined) onAgentChange(id);
    else setInnerAgent(id);
  };

  const shown = view === "before" && compaction !== null && compaction !== undefined ? compaction.before : blocks;
  const tiles = useMemo(() => squarify(shown, MAP_W, MAP_H), [shown]);
  const total = shown.reduce((s, b) => s + b.tokens, 0);
  const pct = effLimit !== undefined && effLimit > 0 ? total / effLimit : 0;
  const free = effLimit !== undefined ? Math.max(0, effLimit - total) : 0;

  const summarized = new Set(compaction?.summarized ?? []);
  const dropped = new Set(compaction?.dropped ?? []);

  const hoverTile = tiles.find((t) => t.b.id === hover);

  return (
    <div className={cn("ui-cmap", className)}>
      <style href="ui-cmap" precedence="default">{CM_CSS}</style>
      <div className="ui-cmap__tray">
        <span className="ui-cmap__title">{words.title}</span>
        {model !== undefined && (
          <span className="ui-cmap__model">
            {modelIcon}
            {model}
          </span>
        )}
        {status !== undefined && <span className="ui-cmap__status">{status}</span>}
        {agents.length > 0 && (
          <label className="ui-cmap__agents">
            {activeAgent?.icon ?? <span className="ui-cmap__agent-dot" style={{ background: activeAgent?.color ?? "#3b82f6" }} />}
            <select aria-label={words.agent} value={agentId} onChange={(e) => setAgent(e.target.value)}>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="ui-cmap__bar">
        <span>{words.usage(fmtTok(total), effLimit === undefined ? undefined : fmtTok(effLimit))}</span>
        {effLimit !== undefined && <span className={cn("ui-cmap__pct", pct > 1 && "ui-cmap__pct--over")}>{(pct * 100).toFixed(0)}%</span>}
        {compaction !== undefined && compaction !== null && (
          <span className="ui-cmap__switch" role="group" aria-label={words.view}>
            <button type="button" aria-pressed={view === "before"} onClick={() => setView("before")}>{words.before}</button>
            <button type="button" aria-pressed={view === "after"} onClick={() => setView("after")}>{words.after}</button>
          </span>
        )}
      </div>
      <div className="ui-cmap__map" onMouseLeave={() => setHover(null)}>
        {tiles.map((t) => {
          const isDropped = view === "before" && dropped.has(t.b.id);
          const isSum = view === "before" && summarized.has(t.b.id);
          return (
            <button
              key={t.b.id}
              type="button"
              className={cn("ui-cmap__tile", isSum && "ui-cmap__tile--mark")}
              style={{
                left: `${(t.x / MAP_W) * 100}%`,
                top: t.y,
                width: `${(t.w / MAP_W) * 100}%`,
                height: t.h,
                ["--tone" as string]: TINT[t.b.kind],
                opacity: isDropped ? 0.45 : 1,
              }}
              aria-pressed={picked === t.b.id}
              aria-label={words.block(t.b.label, fmtTok(t.b.tokens))}
              onClick={() => {
                const next = picked === t.b.id ? null : t.b;
                setPicked(next?.id ?? null);
                onSelect?.(next);
              }}
              onMouseEnter={() => setHover(t.b.id)}
              onFocus={() => setHover(t.b.id)}
              onBlur={() => setHover(null)}
            >
              <span className="ui-cmap__tile-label">
                {t.b.icon}
                <span className="ui-cmap__tile-name">{t.b.label}</span>
              </span>
              {t.h > 34 && <span className="ui-cmap__tile-tok">{fmtTok(t.b.tokens)}</span>}
            </button>
          );
        })}
        {hoverTile !== undefined && (
          <span
            className="ui-cmap__tip"
            style={{
              ...(hoverTile.x + hoverTile.w / 2 > MAP_W / 2 ? { right: `${100 - ((hoverTile.x + hoverTile.w) / MAP_W) * 100}%` } : { left: `${(hoverTile.x / MAP_W) * 100}%` }),
              ...(hoverTile.h > MAP_H * 0.6 ? { top: hoverTile.y + 44 } : hoverTile.y + hoverTile.h / 2 > MAP_H / 2 ? { bottom: MAP_H - hoverTile.y + 6 } : { top: hoverTile.y + hoverTile.h + 6 }),
            }}
          >
            <strong>{hoverTile.b.label} · {fmtTok(hoverTile.b.tokens)}</strong>
            {hoverTile.b.detail !== undefined && <span className="ui-cmap__tip-item">{hoverTile.b.detail}</span>}
            {hoverTile.b.items?.map((it, i) => (
              <span key={`${it.label}-${i}`} className="ui-cmap__tip-item">
                {it.icon}
                {it.label}
              </span>
            ))}
          </span>
        )}
      </div>
      <div className="ui-cmap__foot">
        {compaction === undefined || compaction === null ? (
          <>
            <span>{words.none}</span>
            {free > 0 && <span className="ui-cmap__free">{words.free(fmtTok(free))}</span>}
          </>
        ) : (
          <>
            {CHECK_SVG}
            <span>
              {words.summarized(compaction.summarized?.length ?? 0)} ·{" "}
              {words.dropped(compaction.dropped?.length ?? 0)}
              {compaction.summary !== undefined ? ` · ${compaction.summary}` : ""}
            </span>
            {free > 0 && <span className="ui-cmap__free">{words.free(fmtTok(free))}</span>}
          </>
        )}
      </div>
    </div>
  );
}
