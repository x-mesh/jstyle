"use client";

import { useEffect, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const AlertTriangle = (props: IconProps) => <Icon {...props}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></Icon>;
const ChevronRight = (props: IconProps) => <Icon {...props}><path d="m9 18 6-6-6-6" /></Icon>;
const Cpu = (props: IconProps) => <Icon {...props}><path d="M12 20v2" /><path d="M12 2v2" /><path d="M17 20v2" /><path d="M17 2v2" /><path d="M2 12h2" /><path d="M2 17h2" /><path d="M2 7h2" /><path d="M20 12h2" /><path d="M20 17h2" /><path d="M20 7h2" /><path d="M7 20v2" /><path d="M7 2v2" /><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="8" y="8" width="8" height="8" rx="1" /></Icon>;
const Search = (props: IconProps) => <Icon {...props}><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></Icon>;
const Wrench = (props: IconProps) => <Icon {...props}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type FlameKind = "agent" | "llm" | "tool";

export type FlameStatus = "running" | "done" | "failed";

export type FlameMetric = "time" | "tokens" | "cost";

export type FlameNode = {
  id: string;
  name: string;
  kind: FlameKind;
  /** In ms from the start of the run. */
  start: number;
  /** In ms from the start of the run. Leave out while it runs. */
  end?: number;
  status?: FlameStatus;
  /** The block's own tokens — its children are added on top. NaN and negatives count as nothing. */
  tokens?: number;
  /** The block's own cost — its children are added on top. NaN and negatives count as nothing. */
  cost?: number;
  model?: string;
  tool?: string;
  detail?: string;
  error?: string;
  /** The model maker's or the tool's logo, 12px. */
  icon?: ReactNode;
  color?: string;
  children?: FlameNode[];
};

const FLAME_CSS = `
.ui-afl, .ui-afl * { box-sizing: border-box; }
:where(.ui-afl :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-afl {
  width: 100%;
  --ui-afl-surface: var(--jk-surface, #ffffff);
  --ui-afl-soft: var(--jk-fill, #f4f4f5);
  --ui-afl-border: var(--jk-line-strong, #e4e4e7);
  --ui-afl-ink: var(--jk-ink, #18181b);
  --ui-afl-muted: var(--jk-sub, #71717a);
  --ui-afl-focus: var(--jk-focus, #2563eb);
  --ui-afl-red: var(--jk-red-text, #c81e1e);
  --ui-afl-red-fill: var(--jk-red, #f44712);
  --ui-afl-primary: var(--jk-primary, #18181b);
  --ui-afl-on-primary: var(--jk-on-primary, #ffffff);
  --ui-afl-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-afl-chip: var(--jk-surface, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-afl {
  --ui-afl-surface: var(--jk-surface, #18181b);
  --ui-afl-soft: var(--jk-fill, #27272a);
  --ui-afl-border: var(--jk-line-strong, #3f3f46);
  --ui-afl-ink: var(--jk-ink, #fafafa);
  --ui-afl-muted: var(--jk-sub, #a1a1aa);
  --ui-afl-focus: var(--jk-focus, #60a5fa);
  --ui-afl-red: var(--jk-red-text, #f87171);
  --ui-afl-red-fill: var(--jk-red, #f44712);
  --ui-afl-primary: var(--jk-primary, #fafafa);
  --ui-afl-on-primary: var(--jk-on-primary, #18181b);
  --ui-afl-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-afl-chip: var(--jk-surface, #3f3f46);
}
.ui-afl {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--ui-afl-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-afl-surface);
  color: var(--ui-afl-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  font-size: var(--jk-text-small, 12.5px);
  overflow: hidden;
}
.ui-afl__bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border-bottom: 1px solid var(--ui-afl-border);
  flex-wrap: wrap;
}
.ui-afl__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-afl__seg { display: inline-flex; border: 0; border-radius: var(--jk-radius-s, 8px);  flex: none; gap: 2px; padding: 2px; background: var(--ui-afl-track); }
.ui-afl .ui-afl__segbtn {
  padding: 0 8px;
  border: 0;
  
  background: transparent;
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-afl-muted);
  cursor: pointer; min-height: 24px; border-radius: var(--jk-radius-xs, 6px); font-weight: 600;
}
.ui-afl .ui-afl__segbtn:last-child { border-right: none; }
.ui-afl .ui-afl__segbtn--on { background: var(--ui-afl-chip); color: var(--ui-afl-ink); font-weight: 600; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent; }
.ui-afl__search {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 7px;
  border: 1px solid var(--ui-afl-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-afl-soft);
  flex: none;
}
.ui-afl__search input {
  width: 130px;
  border: none;
  background: none;
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-afl-ink);
  outline: none;
}
.ui-afl .ui-afl__search input:focus-visible { outline: none; }
.ui-afl__search svg { color: var(--ui-afl-muted); }
.ui-afl .ui-afl__clear { display: inline-flex; border: none; background: none; padding: 0 0; color: var(--ui-afl-muted); cursor: pointer; }
.ui-afl__crumbs { display: flex; align-items: center; gap: 4px; padding: 5px 12px; border-bottom: 1px solid var(--ui-afl-border); flex-wrap: wrap; font-size: var(--jk-text-caption, 11px); color: var(--ui-afl-muted); }
.ui-afl .ui-afl__crumb {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: none;
  padding: 0 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
}
.ui-afl .ui-afl__crumb:hover { color: var(--ui-afl-ink); }
.ui-afl .ui-afl__crumb--cur { color: var(--ui-afl-ink); font-weight: 600; cursor: default; }
.ui-afl__share { margin-left: auto; font-variant-numeric: tabular-nums; }
.ui-afl__canvas { position: relative; padding: 6px 0; overflow-x: hidden; }
.ui-afl__row { position: relative; height: 22px; margin-bottom: 2px; }
.ui-afl .ui-afl__block {
  position: absolute;
  top: 0;
  height: 100%;
  min-width: 3px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 5px;
  border: 1px solid color-mix(in srgb, var(--tone) 42%, var(--ui-afl-surface));
  border-radius: 4px;
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-afl-ink);
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  white-space: nowrap;
  transition: opacity 0.15s ease, box-shadow 0.15s ease; background: color-mix(in srgb, var(--tone) 18%, var(--ui-afl-surface));
}
.ui-afl .ui-afl__block--agent {   }
.ui-afl .ui-afl__block--failed {  }
.ui-afl .ui-afl__block--dim { opacity: 0.3; }
.ui-afl .ui-afl__block[aria-pressed="true"] { box-shadow: inset 0 0 0 2px var(--ui-afl-ink); }
.ui-afl .ui-afl__block--hit { box-shadow: inset 0 0 0 1.5px var(--ui-afl-surface), 0 0 0 1px var(--ui-afl-ink); opacity: 1; }
.ui-afl .ui-afl__block:focus-visible { outline: 2px solid var(--ui-afl-focus); outline-offset: 1px; z-index: 4; }
.ui-afl__bicon { display: inline-flex; flex: none; }
.ui-afl__blabel { overflow: hidden; text-overflow: ellipsis; }
.ui-afl__card { flex-wrap: wrap; border-top: 1px solid var(--ui-afl-border); background: var(--ui-afl-soft); padding: 7px 12px; display: flex; gap: 10px; }
.ui-afl__cardicon { display: inline-flex; flex: none; width: 24px; height: 24px; align-items: center; justify-content: center; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-afl-surface); border: 1px solid var(--ui-afl-border); }
.ui-afl__cardbody { flex: 1 1 200px; min-width: 0; }
.ui-afl__cardhead { display: flex; align-items: center; gap: 6px; }
.ui-afl__cardname { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-afl__cardkind { font-size: var(--jk-text-caption, 11px); color: var(--ui-afl-muted); border: 1px solid var(--ui-afl-border); border-radius: var(--jk-radius-pill, 999px); padding: 1px 6px; flex: none; }
.ui-afl .ui-afl__cardclose { margin-left: auto; display: inline-flex; border: none; background: none; color: var(--ui-afl-muted); cursor: pointer; padding: 0 0; }
.ui-afl__cardfields { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 6px; font-size: var(--jk-text-caption, 11px); color: var(--ui-afl-muted); }
.ui-afl__cardfield b { color: var(--ui-afl-ink); font-weight: 600; }
.ui-afl__carddetail { margin-top: 6px; font-size: var(--jk-text-caption, 11px); }
.ui-afl__carderror { margin-top: 6px; display: flex; gap: 5px; align-items: flex-start; font-size: var(--jk-text-caption, 11px); color: var(--ui-afl-red); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; }
.ui-afl .ui-afl__retry {
  flex: none;
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 24px; padding: 0 8px;
  border: 1px solid var(--ui-afl-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-afl-surface);
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-afl-ink);
  cursor: pointer;
}
.ui-afl .ui-afl__retry:focus-visible, .ui-afl .ui-afl__segbtn:focus-visible, .ui-afl .ui-afl__crumb:focus-visible, .ui-afl .ui-afl__cardclose:focus-visible, .ui-afl .ui-afl__clear:focus-visible { outline: 2px solid var(--ui-afl-focus); outline-offset: -2px; }
.ui-afl__search:focus-within { outline: 2px solid var(--ui-afl-focus); outline-offset: 1px; }
.ui-afl__actions { flex: none; align-self: flex-start; display: flex; flex-wrap: wrap; gap: 5px; }
.ui-afl .ui-afl__retry:hover { border-color: var(--ui-afl-primary); color: var(--ui-afl-focus); }
.ui-afl__retry kbd { font-size: var(--jk-text-caption, 11px); color: var(--ui-afl-muted); border: 1px solid var(--ui-afl-border); border-radius: 3px; padding: 0 3px; }
@media (prefers-reduced-motion: reduce) {
  .ui-afl .ui-afl__block { transition: none; }
}
`;

/** Every text the component writes itself. */
export type CallStackChartLabels = {
  title: string;
  run: string;
  measure: string;
  metric: Record<FlameMetric, string>;
  kind: Record<FlameKind, string>;
  time: (ms: number) => string;
  cost: (amount: number) => string;
  search: string;
  clear: string;
  found: (n: number, share: number) => string;
  start: string;
  end: string;
  took: string;
  tokens: string;
  spent: string;
  model: string;
  tool: string;
  failed: string;
  zoomIn: string;
  zoomOut: string;
  retry: string;
  close: string;
};

const LABELS: CallStackChartLabels = {
  title: "Run breakdown",
  run: "Run",
  measure: "Measure",
  metric: { time: "Time", tokens: "Tokens", cost: "Cost" },
  kind: { agent: "Agent", llm: "Model", tool: "Tool" },
  time: formatDuration,
  cost: defaultFormatCost,
  search: "Search",
  clear: "Clear search",
  found: (n, share) => `${n} found · ${share}% of the time`,
  start: "Start",
  end: "End",
  took: "Took",
  tokens: "Tokens",
  spent: "Cost",
  model: "Model",
  tool: "Tool",
  failed: "Failed",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  retry: "Retry",
  close: "Close details",
};

function sanitize(n: number | undefined): number {
  if (n === undefined || Number.isNaN(n) || n < 0) return 0;
  return n;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const seconds = ms / 1000;
  if (seconds < 9.95) return `${seconds.toFixed(1)}s`;
  const total = Math.round(seconds);
  return total < 60 ? `${total}s` : `${Math.floor(total / 60)}m ${total % 60}s`;
}

function defaultFormatCost(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

function lastMoment(node: FlameNode): number {
  return Math.max(node.end ?? node.start, ...(node.children ?? []).map(lastMoment));
}

function nodeEnd(node: FlameNode, clock: number): number {
  if (node.end !== undefined) return Math.max(node.start, node.end);
  if (node.status === "done" || node.status === "failed") return lastMoment(node);
  return Math.max(clock, lastMoment(node));
}

function totalOf(node: FlameNode, metric: "tokens" | "cost"): number {
  return (node.children ?? []).reduce((sum, child) => sum + totalOf(child, metric), sanitize(node[metric]));
}

function matchesQuery(node: FlameNode, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  if (node.kind === "agent") return node.name.toLowerCase().includes(q);
  return (
    node.name.toLowerCase().includes(q) ||
    (node.model !== undefined && node.model.toLowerCase().includes(q)) ||
    (node.tool !== undefined && node.tool.toLowerCase().includes(q)) ||
    (node.detail !== undefined && node.detail.toLowerCase().includes(q))
  );
}

function findNode(node: FlameNode, id: string): FlameNode | null {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const hit = findNode(child, id);
    if (hit) return hit;
  }
  return null;
}

function pathTo(node: FlameNode, id: string, trail: FlameNode[] = []): FlameNode[] | null {
  const next = [...trail, node];
  if (node.id === id) return next;
  for (const child of node.children ?? []) {
    const hit = pathTo(child, id, next);
    if (hit) return hit;
  }
  return null;
}

function kindIcon(kind: FlameKind): ReactNode {
  if (kind === "agent") return <Cpu size={12} />;
  if (kind === "llm") return <Cpu size={12} />;
  return <Wrench size={12} />;
}

type Placed = { node: FlameNode; left: number; width: number };

function layout(zoom: FlameNode, clock: number, metric: FlameMetric): { rows: Placed[][]; range: number } {
  const range = Math.max(nodeEnd(zoom, clock) - zoom.start, 1);
  const whole = metric === "time" ? range : Math.max(totalOf(zoom, metric), Number.EPSILON);
  const depths: Placed[][] = [];
  const walk = (node: FlameNode, depth: number, from: number) => {
    const size = metric === "time" ? nodeEnd(node, clock) - node.start : totalOf(node, metric);
    const start = metric === "time" ? Math.max(0, node.start - zoom.start) : from;
    const left = Math.min(100, (start / whole) * 100);
    if (metric === "time" || size > 0) {
      (depths[depth] ??= []).push({ node, left, width: Math.min((size / whole) * 100, 100 - left) });
    }
    let next = start;
    for (const child of node.children ?? []) {
      walk(child, depth + 1, next);
      if (metric !== "time") next += totalOf(child, metric);
    }
  };
  walk(zoom, 0, 0);
  const rows = depths.flatMap((placed) => {
    const lanes: Placed[][] = [];
    for (const item of [...placed].sort((a, b) => a.left - b.left)) {
      const lane = lanes.find((l) => l[l.length - 1].left + l[l.length - 1].width <= item.left + 1e-6);
      if (lane) lane.push(item);
      else lanes.push([item]);
    }
    return lanes;
  });
  return { rows, range };
}

export type CallStackChartProps = {
  /** The run — every block as wide as it took. */
  root: FlameNode;
  /** The heading. */
  title?: string;
  /** What sizes the blocks. @default "time" */
  metric?: FlameMetric;
  defaultMetric?: FlameMetric;
  onMetricChange?: (metric: FlameMetric) => void;
  /** The block that fills the width — null for the whole run. */
  zoomId?: string | null;
  defaultZoomId?: string | null;
  onZoomChange?: (id: string | null) => void;
  /** The search — matches names, models, tools and details (agents by name). */
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** The clock in ms from the start of the run. */
  now?: number;
  /** When the run started (epoch ms), for a clock of its own. */
  startedAt?: number;
  /** Offers Retry on failed blocks — in their card, or R on a focused failed block. */
  onRetry?: (block: FlameNode) => void;
  labels?: Partial<CallStackChartLabels>;
  className?: string;
};

const KIND_FILL: Record<FlameKind, string | undefined> = { agent: undefined, llm: "#4f46e5", tool: "#0f766e" };

export function CallStackChart({
  root,
  title,
  metric: metricProp,
  defaultMetric = "time",
  onMetricChange,
  zoomId: zoomProp,
  defaultZoomId = null,
  onZoomChange,
  query: queryProp,
  defaultQuery = "",
  onQueryChange,
  now,
  startedAt,
  onRetry,
  labels,
  className,
}: CallStackChartProps) {
  const words = { ...LABELS, ...labels };
  const [internalMetric, setInternalMetric] = useState<FlameMetric>(defaultMetric);
  const [internalZoom, setInternalZoom] = useState<string | null>(defaultZoomId);
  const [internalQuery, setInternalQuery] = useState(defaultQuery);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (now !== undefined || startedAt === undefined) return;
    const timer = setInterval(() => setTick((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [now, startedAt]);

  const metric = metricProp ?? internalMetric;
  const zoomId = zoomProp !== undefined ? zoomProp : internalZoom;
  const query = queryProp ?? internalQuery;
  const clock = now ?? (startedAt !== undefined ? Date.now() - startedAt : lastMoment(root));

  const zoomNode = zoomId ? findNode(root, zoomId) : null;
  const view = zoomNode ?? root;

  const { rows, range } = layout(view, clock, metric);
  const searching = query.trim() !== "";
  const drawn = new Set(rows.flatMap((row) => row.map((item) => item.node.id)));
  const hits = new Set<string>();
  const spans: [number, number][] = [];
  const collect = (node: FlameNode) => {
    if (drawn.has(node.id) && matchesQuery(node, query)) {
      hits.add(node.id);
      spans.push([node.start, nodeEnd(node, clock)]);
    }
    node.children?.forEach(collect);
  };
  collect(view);
  let covered = 0;
  let reached = -Infinity;
  for (const [from, to] of spans.sort((a, b) => a[0] - b[0])) {
    covered += Math.max(0, to - Math.max(from, reached));
    reached = Math.max(reached, to);
  }
  const hitShare = Math.min(100, Math.round((covered / range) * 100));

  const crumbs = (zoomNode && pathTo(root, zoomNode.id)) ?? [root];

  const selected = selectedId ? findNode(root, selectedId) : null;

  const setMetric = (next: FlameMetric) => {
    setInternalMetric(next);
    onMetricChange?.(next);
  };
  const setZoom = (id: string | null) => {
    setInternalZoom(id);
    onZoomChange?.(id);
  };
  const zoomTo = (node: FlameNode) => setZoom(node.id === view.id ? null : node.id);
  const setQuery = (value: string) => {
    setInternalQuery(value);
    onQueryChange?.(value);
  };

  return (
    <div className={cn("ui-afl", className)}>
      <style href="ui-afl" precedence="default">{FLAME_CSS}</style>
      <div className="ui-afl__bar">
        <span className="ui-afl__title">{title ?? words.title}</span>
        <span className="ui-afl__seg" role="group" aria-label={words.measure}>
          {(["time", "tokens", "cost"] as FlameMetric[]).map((option) => (
            <button key={option} type="button" aria-pressed={metric === option}
              className={cn("ui-afl__segbtn", metric === option && "ui-afl__segbtn--on")}
              onClick={() => setMetric(option)}>
              {words.metric[option]}
            </button>
          ))}
        </span>
        <span className="ui-afl__search">
          <Search size={12} />
          <input
            value={query}
            placeholder={words.search}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={words.search}
          />
          {query && (
            <button type="button" className="ui-afl__clear" onClick={() => setQuery("")} aria-label={words.clear}>
              <X size={11} />
            </button>
          )}
        </span>
      </div>
      <div className="ui-afl__crumbs">
        <button type="button" className={cn("ui-afl__crumb", !zoomNode && "ui-afl__crumb--cur")}
          onClick={() => setZoom(null)}>
          {words.run}
        </button>
        {crumbs.slice(1).map((node) => (
          <span key={node.id} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <ChevronRight size={11} />
            <button type="button"
              className={cn("ui-afl__crumb", node.id === zoomNode?.id && "ui-afl__crumb--cur")}
              onClick={() => setZoom(node.id === zoomNode?.id ? null : node.id)}>
              {node.name}
            </button>
          </span>
        ))}
        {searching && (
          <span className="ui-afl__share" role="status">{words.found(hits.size, hitShare)}</span>
        )}
      </div>
      <div className="ui-afl__canvas">
        {rows.map((row, depth) => (
          <div className="ui-afl__row" key={depth}>
            {row.map((item) => {
              const failed =
                item.node.status === "failed" || item.node.error !== undefined;
              const dim = searching && !hits.has(item.node.id);
              const hit = searching && hits.has(item.node.id);
              const dur = nodeEnd(item.node, clock) - item.node.start;
              return (
                <button
                  key={item.node.id}
                  type="button"
                  className={cn(
                    "ui-afl__block",
                    `ui-afl__block--${item.node.kind}`,
                    failed && "ui-afl__block--failed",
                    dim && "ui-afl__block--dim",
                    hit && "ui-afl__block--hit",
                  )}
                  style={{
                    left: `${item.left}%`,
                    width: `${Math.max(item.width, 0.4)}%`,
                    ["--tone" as string]: failed ? "#f44712" : (item.node.color ?? KIND_FILL[item.node.kind] ?? "#8b949e"),
                  }}
                  title={`${item.node.name} · ${words.time(dur)}`}
                  aria-label={`${item.node.name}, ${words.time(dur)}${failed ? `, ${words.failed}` : ""}`}
                  aria-pressed={selectedId === item.node.id}
                  onClick={() =>
                    setSelectedId(selectedId === item.node.id ? null : item.node.id)
                  }
                  onDoubleClick={() => zoomTo(item.node)}
                  onKeyDown={(e) => {
                    if (failed && e.key.toLowerCase() === "r" && !e.metaKey && !e.ctrlKey && !e.altKey && onRetry) {
                      e.preventDefault();
                      onRetry(item.node);
                    }
                  }}
                >
                  <span className="ui-afl__bicon">
                    {item.node.icon ?? kindIcon(item.node.kind)}
                  </span>
                  <span className="ui-afl__blabel">{item.node.name}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {selected && (
        <div className="ui-afl__card">
          <span className="ui-afl__cardicon">{selected.icon ?? kindIcon(selected.kind)}</span>
          <div className="ui-afl__cardbody">
            <div className="ui-afl__cardhead">
              <span className="ui-afl__cardname">{selected.name}</span>
              <span className="ui-afl__cardkind">{words.kind[selected.kind]}</span>
              <button
                type="button"
                className="ui-afl__cardclose"
                onClick={() => setSelectedId(null)}
                aria-label={words.close}
              >
                <X size={12} />
              </button>
            </div>
            <div className="ui-afl__cardfields">
              <span>
                {words.start} <b>{words.time(selected.start - root.start)}</b>
              </span>
              <span>
                {words.end} <b>{words.time(nodeEnd(selected, clock) - root.start)}</b>
              </span>
              <span>
                {words.took} <b>{words.time(nodeEnd(selected, clock) - selected.start)}</b>
              </span>
              {totalOf(selected, "tokens") > 0 && (
                <span>
                  {words.tokens} <b>{totalOf(selected, "tokens").toLocaleString()}</b>
                </span>
              )}
              {totalOf(selected, "cost") > 0 && (
                <span>
                  {words.spent} <b>{words.cost(totalOf(selected, "cost"))}</b>
                </span>
              )}
              {selected.model && (
                <span>
                  {words.model} <b>{selected.model}</b>
                </span>
              )}
              {selected.tool && (
                <span>
                  {words.tool} <b>{selected.tool}</b>
                </span>
              )}
            </div>
            {selected.detail && <div className="ui-afl__carddetail">{selected.detail}</div>}
            {selected.error && (
              <div className="ui-afl__carderror">
                <AlertTriangle size={12} style={{ flex: "none", marginTop: 1 }} />
                <span>{selected.error}</span>
              </div>
            )}
          </div>
          <div className="ui-afl__actions">
            {selected.id !== root.id && (
              <button type="button" className="ui-afl__retry" onClick={() => zoomTo(selected)}>
                {selected.id === view.id ? words.zoomOut : words.zoomIn}
              </button>
            )}
            {onRetry && (selected.status === "failed" || selected.error !== undefined) && (
              <button type="button" className="ui-afl__retry" onClick={() => onRetry(selected)}>
                {words.retry} <kbd>R</kbd>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
