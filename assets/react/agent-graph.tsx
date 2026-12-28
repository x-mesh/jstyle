"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type SVGProps } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const AlertTriangle = (props: IconProps) => <Icon {...props}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></Icon>;
const CircleCheck = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" /></Icon>;
const Hand = (props: IconProps) => <Icon {...props}><path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2" /><path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2" /><path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8" /><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" /></Icon>;
const LoaderCircle = (props: IconProps) => <Icon {...props}><path d="M21 12a9 9 0 1 1-6.219-8.56" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type GraphNodeKind = "agent" | "tool" | "user";
export type GraphNodeStatus = "idle" | "working" | "waiting" | "error" | "done";

export type GraphNode = {
  id: string;
  name: string;
  kind: GraphNodeKind;
  /** A shorter label for narrow containers. */
  short?: string;
  /** A logo or mark; defaults to the initials, a person for the user. */
  icon?: ReactNode;
  /** The model, or what a tool is. */
  detail?: string;
  status?: GraphNodeStatus;
  /** What it is doing right now. */
  doing?: string;
  /** What it has cost so far. */
  cost?: number;
  /** The agent in the middle; the first agent is the lead by default. */
  lead?: boolean;
};

export type GraphCall = {
  id: string;
  from: string;
  to: string;
  /** When the call started, ms since epoch. */
  at: number;
  status?: "pending" | "ok" | "error";
  label?: string;
  /** Answer time, ms. */
  ms?: number;
};

/** Every text the component writes itself. */
export type AgentGraphLabels = {
  /** Formats every length of time. */
  time: (ms: number) => string;
  title: string;
  perMinute: (n: number) => string;
  needYou: (n: number) => string;
  failed: (n: number) => string;
  oneFailed: (name: string) => string;
  states: Record<GraphNodeStatus, string>;
  lead: string;
  agent: string;
  tool: string;
  you: string;
  status: string;
  model: string;
  source: string;
  cost: string;
  calls: string;
  close: string;
};

const LABELS: AgentGraphLabels = {
  time: (ms) => `${ms}ms`,
  title: "Agent graph",
  perMinute: (n) => `${n} calls/min`,
  needYou: (n) => `${n} need you`,
  failed: (n) => `${n} failed`,
  oneFailed: (name) => `${name} failed`,
  states: { idle: "Idle", working: "Working", waiting: "Needs you", error: "Failed", done: "Done" },
  lead: "Lead agent",
  agent: "Agent",
  tool: "Tool",
  you: "You",
  status: "Status",
  model: "Model",
  source: "Source",
  cost: "Cost",
  calls: "Calls",
  close: "Close card",
};

const PULSE_MS = 1100;
const FLASH_MS = 1500;
const TAU = Math.PI * 2;

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

function dollars(amount: number) {
  return amount >= 100
    ? `$${amount.toFixed(0)}`
    : amount >= 1
      ? `$${amount.toFixed(2)}`
      : `$${amount.toFixed(3)}`;
}

function useNow(clock: number | undefined) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (clock !== undefined) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [clock]);
  return clock ?? Date.now();
}

type Pulse = { from: string; to: string; start: number; back: boolean; kind: "ok" | "error" };

/** New call ids send a pulse; an answered call sends the answer back. */
function collectPulses(calls: GraphCall[], seen: Map<string, GraphCall>): Pulse[] {
  const out: Pulse[] = [];
  const now = Date.now();
  for (const call of calls) {
    const before = seen.get(call.id);
    if (!before) {
      out.push({ from: call.from, to: call.to, start: now, back: false, kind: "ok" });
      seen.set(call.id, { ...call });
      continue;
    }
    if (before.status !== "pending" && call.status !== before.status) {
      seen.set(call.id, { ...call });
    }
    if (call.status === "pending") {
      seen.set(call.id, { ...call });
      continue;
    }
    if (call.status === "ok" || call.status === "error") {
      if (before.status === "pending") {
        out.push({ from: call.to, to: call.from, start: now, back: true, kind: call.status });
      }
      seen.set(call.id, { ...call });
    }
  }
  return out;
}

/** Link heat: calls per minute within the window, busiest ≈ 4px. */
function heatOf(calls: GraphCall[], now: number, window: number) {
  const heat = new Map<string, number>();
  const from = now - window;
  for (const call of calls) {
    if (call.at >= from && call.at <= now) {
      const key = `${call.from}|${call.to}`;
      heat.set(key, (heat.get(key) ?? 0) + 1);
    }
  }
  let max = 0;
  for (const value of heat.values()) max = Math.max(max, value);
  const width = (count: number) => (max === 0 ? 1.25 : 1.25 + (count / max) * 2.75);
  return { heat, width };
}

type Pos = { x: number; y: number; angle: number; cardX: number };

type Layout = {
  cx: number;
  cy: number;
  inner: number;
  outer: number;
  node: number;
  pos: Map<string, Pos>;
};

/** Lead in the middle, agents on the inner orbit, tools and the user on the outer one. */
function leadOf(nodes: GraphNode[]) {
  return nodes.find((node) => node.lead) ?? nodes.find((node) => node.kind === "agent");
}

function layout(nodes: GraphNode[], cx: number, cy: number, radius: number): Layout {
  const lead = leadOf(nodes);
  const agents = nodes.filter((node) => node.kind === "agent" && node.id !== lead?.id);
  const outerNodes = nodes.filter(
    (node) => node.kind !== "agent" && node.id !== lead?.id,
  );
  const inner = radius * 0.56;
  const outer = radius * 0.94;
  const node = radius < 150 ? 30 : 34;
  const pos = new Map<string, Pos>();
  const place = (list: GraphNode[], ring: number, offset: number) => {
    list.forEach((entry, index) => {
      const angle = -Math.PI / 2 + offset + (list.length ? (index / list.length) * TAU : 0);
      pos.set(entry.id, {
        x: cx + Math.cos(angle) * ring,
        y: cy + Math.sin(angle) * ring,
        angle,
        cardX: 0,
      });
    });
  };
  if (lead) pos.set(lead.id, { x: cx, y: cy, angle: -Math.PI / 2, cardX: 0 });
  place(agents, inner, 0);
  place(outerNodes, outer, Math.PI / outerNodes.length || 0);
  return { cx, cy, inner, outer, node, pos };
}

function labelSide(angle: number) {
  const cos = Math.cos(angle);
  if (Math.abs(cos) < 0.35) return angle < 0 ? "top" : "bottom";
  return cos > 0 ? "right" : "left";
}

function NodeGlyph({ node, size }: { node: GraphNode; size: number }) {
  const fontSize = Math.max(9, size * 0.32);
  if (node.icon) {
    return (
      <span
        className="ui-ag__glyph"
        style={{ width: size * 0.62, height: size * 0.62, fontSize }}
      >
        {node.icon}
      </span>
    );
  }
  if (node.kind === "user") {
    return (
      <span className="ui-ag__glyph ui-ag__glyph--user" style={{ width: size * 0.6, height: size * 0.6 }}>
        <svg viewBox="0 0 24 24" width="70%" height="70%" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20c1.6-3.2 4.3-5 7.5-5s5.9 1.8 7.5 5" />
        </svg>
      </span>
    );
  }
  return (
    <span className="ui-ag__glyph" style={{ fontSize }}>
      {initials(node.name)}
    </span>
  );
}

const GRAPH_CSS = `
.ui-ag, .ui-ag * { box-sizing: border-box; }
:where(.ui-ag :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ag {
  --ui-ag-surface: var(--jk-surface, #ffffff);
  --ui-ag-border: var(--jk-line-strong, #e4e4e7);
  --ui-ag-ink: var(--jk-ink, #18181b);
  --ui-ag-muted: var(--jk-sub, #71717a);
  --ui-ag-blue: var(--jk-blue, #2563eb);
  --ui-ag-green: var(--jk-green-text, #15803d);
  --ui-ag-amber: var(--jk-warm-text, #b45309);
  --ui-ag-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ag {
  --ui-ag-surface: var(--jk-surface, #18181b);
  --ui-ag-border: var(--jk-line-strong, #3f3f46);
  --ui-ag-ink: var(--jk-ink, #fafafa);
  --ui-ag-muted: var(--jk-sub, #a1a1aa);
  --ui-ag-blue: var(--jk-blue, #60a5fa);
  --ui-ag-green: var(--jk-green-text, #4ade80);
  --ui-ag-amber: var(--jk-warm-text, #fbbf24);
  --ui-ag-red: var(--jk-red-text, #f87171);
}
.ui-ag {
  position: relative;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-ag-ink);
  background: var(--ui-ag-surface);
  border: 1px solid var(--ui-ag-border);
  border-radius: var(--jk-radius-l, 12px);
  overflow: hidden;
}
.ui-ag__bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--ui-ag-border);
}
.ui-ag__title {
  font-size: 13px;
  font-weight: 600;
}
.ui-ag__chips {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  flex-wrap: wrap;
}
.ui-ag__chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-ag-border);
  font-size: 11px;
  color: var(--ui-ag-muted);
}
.ui-ag__chip svg { width: 11px; height: 11px; }
.ui-ag__chip--waiting { color: var(--ui-ag-amber); border-color: color-mix(in srgb, var(--ui-ag-amber) 45%, var(--ui-ag-border)); }
.ui-ag__chip--error { color: var(--ui-ag-red); border-color: color-mix(in srgb, var(--ui-ag-red) 45%, var(--ui-ag-border)); }
.ui-ag__stage { position: relative; }
.ui-ag__stage svg { display: block; width: 100%; height: 100%; }
.ui-ag__link { stroke: var(--ui-ag-border); fill: none; transition: stroke 0.3s; }
.ui-ag__link--flash { stroke: var(--ui-ag-red); }
.ui-ag__link--pulse { stroke: var(--ui-ag-blue); }
.ui-ag__pulse { fill: var(--ui-ag-blue); }
.ui-ag__pulse--back { fill: var(--ui-ag-surface); stroke: var(--ui-ag-blue); stroke-width: 1.5; }
.ui-ag__pulse--error { fill: var(--ui-ag-red); stroke: var(--ui-ag-red); }
.ui-ag__node { cursor: pointer; outline: none; }
.ui-ag__node circle {
  fill: var(--ui-ag-surface);
  stroke: var(--ui-ag-border);
  stroke-width: 1.5;
  transition: stroke 0.25s;
}
.ui-ag__node--agent circle { stroke-width: 2; }
.ui-ag__node--lead circle { stroke-width: 2.5; }
.ui-ag__node--working circle { stroke: var(--ui-ag-green); }
.ui-ag__node--waiting circle { stroke: var(--ui-ag-amber); }
.ui-ag__node--error circle { stroke: var(--ui-ag-red); }
.ui-ag__node--selected circle { stroke: var(--ui-ag-blue); }
.ui-ag__node:focus-visible circle { stroke: var(--ui-ag-blue); }
.ui-ag__ring {
  fill: none;
  stroke: var(--ui-ag-green);
  stroke-width: 2;
  transform-box: fill-box;
  transform-origin: center;
  animation: ui-ag-breathe 2.2s ease-in-out infinite;
}
@keyframes ui-ag-breathe {
  0%, 100% { opacity: 0.85; transform: scale(1); }
  50% { opacity: 0.25; transform: scale(1.22); }
}
.ui-ag__glyphbox { display: grid; place-items: center; width: 100%; height: 100%; }
.ui-ag__glyph {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 600;
  color: var(--ui-ag-muted);
  overflow: hidden;
}
.ui-ag__glyph svg { width: 100%; height: 100%; color: var(--ui-ag-muted); }
.ui-ag__node .ui-ag__glyph circle { fill: none; stroke: currentColor; stroke-width: 2; }
.ui-ag__label, .ui-ag__sub { paint-order: stroke; stroke: var(--ui-ag-surface); stroke-width: 5px; stroke-linejoin: round; }
.ui-ag__label { font-size: 11px; fill: var(--ui-ag-ink); font-weight: 500; }
.ui-ag__sub { font-size: 9.5px; fill: var(--ui-ag-muted); }
.ui-ag__card {
  position: absolute;
  z-index: 5;
  width: 210px;
  max-height: calc(100% - 16px);
  overflow-y: auto;
  padding: 12px;
  background: var(--ui-ag-surface);
  border: 1px solid var(--ui-ag-border);
  border-radius: calc(var(--jk-radius-l, 12px) - 2px);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.12);
  font-size: 12px;
}
.ui-ag__cardhead { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.ui-ag__cardhead .ui-ag__glyph { flex: none; }
.ui-ag__cardname { font-weight: 600; font-size: 12.5px; line-height: 1.2; }
.ui-ag__cardkind { font-size: 10px; color: var(--ui-ag-muted); }
.ui-ag .ui-ag__close {
  margin-left: auto;
  display: inline-flex;
  padding: 3px;
  border-radius: var(--jk-radius-xs, 6px);
  color: var(--ui-ag-muted);
  background: none;
  border: none;
  cursor: pointer;
}
.ui-ag .ui-ag__close:hover { background: color-mix(in srgb, var(--ui-ag-muted) 12%, transparent); }
.ui-ag__close svg { width: 13px; height: 13px; }
.ui-ag__rows { display: grid; gap: 5px; }
.ui-ag__row { display: flex; justify-content: space-between; gap: 8px; }
.ui-ag__row dt { color: var(--ui-ag-muted); }
.ui-ag__row dd { margin: 0; text-align: right; }
.ui-ag__doing {
  margin-top: 8px;
  padding: 6px 8px;
  border-radius: var(--jk-radius-s, 8px);
  background: color-mix(in srgb, var(--ui-ag-muted) 8%, transparent);
  font-size: 11px;
  color: var(--ui-ag-muted);
}
.ui-ag__calls { margin-top: 8px; border-top: 1px solid var(--ui-ag-border); padding-top: 6px; display: grid; gap: 4px; }
.ui-ag__call { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--ui-ag-muted); min-width: 0; }
.ui-ag__call svg { width: 11px; height: 11px; flex: none; }
.ui-ag__call--ok svg { color: var(--ui-ag-green); }
.ui-ag__call--error svg { color: var(--ui-ag-red); }
.ui-ag__call--pending svg { color: var(--ui-ag-blue); }
.ui-ag__calllabel { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-ag__callms { margin-left: auto; flex: none; }
@media (prefers-reduced-motion: reduce) {
  .ui-ag__ring { animation: none; opacity: 0.5; }
  .ui-ag__pulse { display: none; }
}
`;

function Card({
  node,
  nodes,
  calls,
  formatCost,
  totalCost,
  pos,
  text,
  onClose,
}: {
  node: GraphNode;
  text: AgentGraphLabels;
  nodes: GraphNode[];
  calls: GraphCall[];
  formatCost: (amount: number) => string;
  totalCost: number;
  pos: Pos;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const card = ref.current;
    const stage = card?.parentElement;
    if (!card || !stage) return;
    card.style.top = `${Math.max(8, Math.min(pos.y - card.offsetHeight / 2, stage.clientHeight - card.offsetHeight - 8))}px`;
  });
  const related = calls
    .filter((call) => call.from === node.id || call.to === node.id)
    .slice(-4)
    .reverse();
  const rows: [string, string][] = [];
  if (node.kind === "agent" || node.kind === "user") {
    rows.push([text.status, text.states[node.status ?? "idle"]]);
    if (node.detail) rows.push([node.kind === "agent" ? text.model : text.source, node.detail]);
    if (node.cost !== undefined) {
      rows.push([text.cost, `${formatCost(node.cost)} · ${totalCost > 0 ? Math.round((node.cost / totalCost) * 100) : 0}%`]);
    }
  } else {
    if (node.detail) rows.push([text.tool, node.detail]);
    const count = calls.filter((call) => call.to === node.id).length;
    rows.push([text.calls, String(count)]);
  }
  return (
    <div className="ui-ag__card" ref={ref} role="dialog" aria-label={node.name} style={{ left: pos.cardX }}>
      <div className="ui-ag__cardhead">
        <NodeGlyph node={node} size={34} />
        <div>
          <div className="ui-ag__cardname">{node.name}</div>
          <div className="ui-ag__cardkind">
            {node.kind === "user" ? text.you : node.kind === "tool" ? text.tool : leadOf(nodes)?.id === node.id ? text.lead : text.agent}
          </div>
        </div>
        <button type="button" className="ui-ag__close" onClick={onClose} aria-label={text.close}>
          <X />
        </button>
      </div>
      <dl className="ui-ag__rows">
        {rows.map(([label, value]) => (
          <div className="ui-ag__row" key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {node.doing && <div className="ui-ag__doing">{node.doing}</div>}
      {related.length > 0 && (
        <div className="ui-ag__calls">
          {related.map((call) => {
            const out = call.from === node.id;
            const otherId = out ? call.to : call.from;
            const target = nodes.find((entry) => entry.id === otherId)?.name ?? otherId;
            return (
              <div className={cn("ui-ag__call", `ui-ag__call--${call.status ?? "pending"}`)} key={call.id}>
                {call.status === "error" ? <AlertTriangle /> : call.status === "ok" ? <CircleCheck /> : <LoaderCircle />}
                <span className="ui-ag__calllabel">
                  {out ? "→" : "←"} {target}
                  {call.label ? ` · ${call.label}` : ""}
                </span>
                {call.ms !== undefined && <span className="ui-ag__callms">{text.time(call.ms)}</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export type AgentGraphProps = {
  /** Every agent, tool and user. Ids keep nodes in place; new ids grow in. */
  nodes: GraphNode[];
  /** Recent calls, newest last. A new id sends a pulse; an answered call sends the answer back. */
  calls?: GraphCall[];
  /** Links that are always there, even before their first call. */
  edges?: [string, string][];
  /** The clock for calls per minute and link heat; without it the graph ticks every second. */
  now?: number;
  /** How far back (ms) calls count towards a link's thickness. */
  heatWindow?: number;
  /** A node was clicked (its card opens) — null when the card closes. */
  onSelect?: (node: GraphNode | null) => void;
  /** Fixed height of the graph in px. */
  height?: number;
  formatCost?: (amount: number) => string;
  labels?: Partial<AgentGraphLabels>;
  className?: string;
};

export function AgentGraph({
  nodes,
  calls = [],
  edges = [],
  now: clock,
  heatWindow = 20000,
  onSelect,
  height,
  formatCost = dollars,
  labels,
  className,
}: AgentGraphProps) {
  const text = { ...LABELS, ...labels };
  const now = useNow(clock);
  const [selected, setSelected] = useState<string | null>(null);
  const [pulses, setPulses] = useState<Pulse[]>([]);
  const [flashes, setFlashes] = useState<Map<string, number>>(() => new Map());
  const seen = useRef<Map<string, GraphCall> | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setWidth(entries[0]?.contentRect.width ?? 0));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!seen.current) {
      seen.current = new Map(calls.map((call) => [call.id, { ...call }]));
      return;
    }
    const fresh = collectPulses(calls, seen.current);
    if (fresh.length === 0) return;
    setPulses((prev) => [...prev, ...fresh]);
    const back = fresh.filter((pulse) => pulse.back && pulse.kind === "error");
    if (back.length > 0) {
      setFlashes((prev) => {
        const next = new Map(prev);
        for (const pulse of back) next.set(`${pulse.to}|${pulse.from}`, Date.now());
        return next;
      });
    }
  }, [calls]);

  useEffect(() => {
    if (pulses.length === 0 && flashes.size === 0) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setPulses((prev) => prev.filter((pulse) => t - pulse.start < PULSE_MS));
      setFlashes((prev) => {
        if (prev.size === 0) return prev;
        const next = new Map<string, number>();
        for (const [key, start] of prev) if (t - start < FLASH_MS) next.set(key, start);
        return next;
      });
    }, 90);
    return () => window.clearInterval(id);
  }, [pulses.length, flashes.size]);

  const size = width > 0 ? width : 640;
  const graphHeight =
    height ?? Math.round(Math.min(520, Math.max(360, (size < 560 ? 1.2 : 0.6) * size)));
  const cx = size / 2;
  const cy = graphHeight / 2;
  const radius = Math.min(cx - 30, cy - 48);
  const layoutData = useMemo(
    () => layout(nodes, cx, cy, radius),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nodes, Math.round(cx), Math.round(cy), Math.round(radius)],
  );

  const links = useMemo(() => {
    const pairs = new Map<string, [string, string]>();
    for (const [from, to] of edges) {
      if (layoutData.pos.has(from) && layoutData.pos.has(to)) pairs.set(`${from}|${to}`, [from, to]);
    }
    for (const call of calls) {
      if (layoutData.pos.has(call.from) && layoutData.pos.has(call.to)) {
        pairs.set(`${call.from}|${call.to}`, [call.from, call.to]);
      }
    }
    return [...pairs.values()];
  }, [edges, calls, layoutData]);

  const { heat, width: lineWidth } = useMemo(
    () => heatOf(calls, now, heatWindow),
    [calls, now, heatWindow],
  );

  const totals = useMemo(() => {
    let cost = 0;
    for (const node of nodes) cost += node.cost ?? 0;
    return { cost };
  }, [nodes]);

  const chips = useMemo(() => {
    const waiting = nodes.filter((node) => node.status === "waiting");
    const errors = nodes.filter((node) => node.status === "error");
    const perMinute = calls.filter((call) => call.at >= now - 60000).length;
    return { waiting, errors, perMinute };
  }, [nodes, calls, now]);

  const leadId = leadOf(nodes)?.id;
  const selectedNode = nodes.find((node) => node.id === selected) ?? null;
  const select = (node: GraphNode | null) => {
    setSelected(node ? node.id : null);
    onSelect?.(node);
  };

  const close = () => {
    const index = nodes.findIndex((node) => node.id === selected);
    stageRef.current?.querySelectorAll<SVGGElement>(".ui-ag__node")[index]?.focus();
    select(null);
  };

  const cardPos = (pos: Pos) => {
    const cardW = 210;
    const dir = pos.x < cx ? 1 : -1;
    let cardX = dir > 0 ? pos.x + layoutData.node + 14 : pos.x - layoutData.node - 14 - cardW;
    if (cardX < 8) cardX = 8;
    if (cardX + cardW > size - 8) cardX = size - cardW - 8;
    return { ...pos, cardX };
  };

  return (
    <div
      className={cn("ui-ag", className)}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !selected) return;
        event.stopPropagation();
        close();
      }}
    >
      <style href="ui-ag" precedence="default">
        {GRAPH_CSS}
      </style>
      <div className="ui-ag__bar">
        <span className="ui-ag__title">{text.title}</span>
        <div className="ui-ag__chips">
          <span className="ui-ag__chip">{text.perMinute(chips.perMinute)}</span>
          {chips.waiting.length > 0 && (
            <span className="ui-ag__chip ui-ag__chip--waiting">
              <Hand />
              {chips.waiting.length === 1 ? chips.waiting[0]!.name : text.needYou(chips.waiting.length)}
            </span>
          )}
          {chips.errors.length > 0 && (
            <span className="ui-ag__chip ui-ag__chip--error">
              <AlertTriangle />
              {chips.errors.length === 1 ? text.oneFailed(chips.errors[0]!.name) : text.failed(chips.errors.length)}
            </span>
          )}
          {totals.cost > 0 && <span className="ui-ag__chip">{formatCost(totals.cost)}</span>}
        </div>
      </div>
      <div className="ui-ag__stage" ref={stageRef} style={{ height: graphHeight }}>
        {width > 0 && (
          <svg viewBox={`0 0 ${size} ${graphHeight}`} role="group" aria-label={text.title}>
            {links.map(([from, to]) => {
              const a = layoutData.pos.get(from)!;
              const b = layoutData.pos.get(to)!;
              const key = `${from}|${to}`;
              const count = heat.get(key) ?? 0;
              const flash = flashes.has(key);
              const pulsing = pulses.some((pulse) => pulse.from === from && pulse.to === to);
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              const dx = mx - cx;
              const dy = my - cy;
              const dist = Math.hypot(dx, dy) || 1;
              const bow = Math.min(dist * 0.14, 26);
              const qx = mx + (dx / dist) * bow;
              const qy = my + (dy / dist) * bow;
              return (
                <path
                  key={key}
                  className={cn(
                    "ui-ag__link",
                    flash && "ui-ag__link--flash",
                    !flash && pulsing && "ui-ag__link--pulse",
                  )}
                  d={`M ${a.x} ${a.y} Q ${qx} ${qy} ${b.x} ${b.y}`}
                  strokeWidth={lineWidth(count)}
                />
              );
            })}
            {pulses.map((pulse, index) => {
              const a = layoutData.pos.get(pulse.from);
              const b = layoutData.pos.get(pulse.to);
              if (!a || !b) return null;
              const t = Math.min(1, (Date.now() - pulse.start) / PULSE_MS);
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              const dx = mx - cx;
              const dy = my - cy;
              const dist = Math.hypot(dx, dy) || 1;
              const bow = Math.min(dist * 0.14, 26);
              const qx = mx + (dx / dist) * bow;
              const qy = my + (dy / dist) * bow;
              const u = 1 - t;
              const px = u * u * a.x + 2 * u * t * qx + t * t * b.x;
              const py = u * u * a.y + 2 * u * t * qy + t * t * b.y;
              const r = pulse.back ? 4 : 3.5;
              return (
                <circle
                  key={`${pulse.from}-${pulse.to}-${pulse.start}-${index}`}
                  className={cn(
                    "ui-ag__pulse",
                    pulse.back && pulse.kind === "ok" && "ui-ag__pulse--back",
                    pulse.kind === "error" && "ui-ag__pulse--error",
                  )}
                  cx={px}
                  cy={py}
                  r={r}
                />
              );
            })}
            {nodes.map((node) => {
              const pos = layoutData.pos.get(node.id);
              if (!pos) return null;
              const size2 = node.kind === "agent" ? (node.id === leadId ? layoutData.node + 8 : layoutData.node) : layoutData.node - 4;
              const wideSide = labelSide(pos.angle);
              const side = size < 420 && wideSide !== "top" ? "bottom" : wideSide;
              const gap = size2 / 2 + 8;
              const ringGap = node.status === "working" ? 6 : 0;
              const lx = pos.x + (side === "left" ? -gap : side === "right" ? gap : 0);
              const ly = pos.y + (side === "top" ? -gap - ringGap : side === "bottom" ? gap + 6 + ringGap : 4);
              const anchor = side === "left" ? "end" : side === "right" ? "start" : "middle";
              return (
                <g
                  key={node.id}
                  className={cn(
                    "ui-ag__node",
                    node.kind === "agent" && "ui-ag__node--agent",
                    node.id === leadId && "ui-ag__node--lead",
                    node.status === "working" && "ui-ag__node--working",
                    node.status === "waiting" && "ui-ag__node--waiting",
                    node.status === "error" && "ui-ag__node--error",
                    selected === node.id && "ui-ag__node--selected",
                  )}
                  tabIndex={0}
                  role="button"
                  aria-label={node.name}
                  onClick={() => select(selected === node.id ? null : node)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      select(selected === node.id ? null : node);
                    }
                  }}
                >
                  {node.status === "working" && (
                    <circle className="ui-ag__ring" cx={pos.x} cy={pos.y} r={size2 / 2 + 5} />
                  )}
                  <circle cx={pos.x} cy={pos.y} r={size2 / 2} />
                  <foreignObject
                    x={pos.x - size2 / 2}
                    y={pos.y - size2 / 2}
                    width={size2}
                    height={size2}
                    style={{ pointerEvents: "none" }}
                  >
                    <div className="ui-ag__glyphbox">
                      <NodeGlyph node={node} size={size2} />
                    </div>
                  </foreignObject>
                  <text className="ui-ag__label" x={lx} y={ly} textAnchor={anchor}>
                    {node.short ?? node.name}
                  </text>
                  {node.detail && (
                    <text className="ui-ag__sub" x={lx} y={ly + 12} textAnchor={anchor}>
                      {node.detail}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
        {selectedNode && layoutData.pos.has(selectedNode.id) && (
          <Card
            node={selectedNode}
            text={text}
            nodes={nodes}
            calls={calls}
            formatCost={formatCost}
            totalCost={totals.cost}
            pos={cardPos(layoutData.pos.get(selectedNode.id)!)}
            onClose={close}
          />
        )}
      </div>
    </div>
  );
}
