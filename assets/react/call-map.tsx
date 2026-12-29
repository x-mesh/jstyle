"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type SVGProps } from "react";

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

export type GraphTone = "call" | "answer" | "ask" | "failed";
const TONES: GraphTone[] = ["call", "answer", "ask", "failed"];

/** Every text the component writes itself. */
export type CallMapLabels = {
  title: string;
  /** Formats every length of time. */
  time: (ms: number) => string;
  agents: (n: number) => string;
  tools: (n: number) => string;
  perMinute: (n: number) => string;
  needYou: (n: number) => string;
  failed: (n: number) => string;
  oneFailed: (name: string) => string;
  /** What each colour of light means. */
  legend: Record<GraphTone, string>;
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

const LABELS: CallMapLabels = {
  title: "Agent graph",
  time: (ms) => `${ms}ms`,
  agents: (n) => `${n} ${n === 1 ? "agent" : "agents"}`,
  tools: (n) => `${n} ${n === 1 ? "tool" : "tools"}`,
  perMinute: (n) => `${n} calls/min`,
  needYou: (n) => `${n} need you`,
  failed: (n) => `${n} failed`,
  oneFailed: (name) => `${name} failed`,
  legend: { call: "Call", answer: "Answer", ask: "Needs you", failed: "Failed" },
  states: { idle: "idle", working: "working", waiting: "needs you", error: "error", done: "done" },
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

const statusOf = (call: GraphCall) => call.status ?? "pending";

function leadOf(nodes: GraphNode[]) {
  return nodes.find((node) => node.lead) ?? nodes.find((node) => node.kind === "agent");
}

type Pair = [string, string];
const keyOf = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

type Cell = { col: number; row: number };

/** Lead in the middle, agents in a column on each side, tools and people in the nearest free cell around them. */
function arrange(nodes: GraphNode[], links: Pair[]) {
  const lead = leadOf(nodes);
  const agents = nodes.filter((node) => node.kind === "agent" && node !== lead);
  const others = nodes.filter((node) => node.kind !== "agent" && node !== lead).sort((a, b) => Number(b.kind === "user") - Number(a.kind === "user"));
  const rows = Math.max(1, Math.ceil(agents.length / 2));
  const cells = new Map<string, Cell>();
  const middle: Cell = { col: 0, row: (rows + 1) / 2 };
  if (lead) cells.set(lead.id, middle);
  agents.forEach((agent, i) => cells.set(agent.id, { col: i % 2 ? 1 : -1, row: 1 + Math.floor(i / 2) }));

  const taken = new Set([...cells.values()].map((cell) => `${cell.col}/${cell.row}`));
  const free: Cell[] = [];
  for (let col = 0; free.length < others.length || col <= 2; col += 1)
    for (let row = 0; row <= rows + 1; row += 1)
      for (const side of col ? [-col, col] : [0])
        if (!taken.has(`${side}/${row}`) && (col > 0 || row === 0 || row === rows + 1)) free.push({ col: side, row });

  for (const node of others) {
    const link = links.find((pair) => pair.includes(node.id) && cells.has(pair[0] === node.id ? pair[1] : pair[0]));
    const near = (link && cells.get(link[0] === node.id ? link[1] : link[0])) ?? middle;
    const cost = (cell: Cell) => {
      const dx = Math.abs(cell.col - near.col);
      const dy = Math.abs(cell.row - near.row);
      return dx + dy * 1.1 + (dx && dy ? 0.6 : 0) + (near.col * cell.col < 0 ? 1 : 0) + cell.row * 0.01;
    };
    const best = free.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    free.splice(free.indexOf(best), 1);
    cells.set(node.id, best);
  }
  return cells;
}

type Point = [number, number];
type Box = { x: number; y: number; half: number; above: boolean; labelWidth: number; labelHeight: number };
type Route = { points: Point[]; length: number };

/** `h` leaves a node sideways, `v` up or down; `via` is where a line with two bends crosses over. */
type Shape = { a: "h" | "v"; b: "h" | "v"; via?: number };

function trace(a: Point, b: Point, shape: Shape): Point[] {
  if (shape.via !== undefined)
    return shape.a === "h" ? [a, [shape.via, a[1]], [shape.via, b[1]], b] : [a, [a[0], shape.via], [b[0], shape.via], b];
  if (shape.a === shape.b) return [a, b];
  return shape.a === "h" ? [a, [b[0], a[1]], b] : [a, [a[0], b[1]], b];
}

const crosses = (p: Point, q: Point, left: number, top: number, right: number, bottom: number) =>
  Math.max(p[0], q[0]) > left && Math.min(p[0], q[0]) < right && Math.max(p[1], q[1]) > top && Math.min(p[1], q[1]) < bottom;

const PORT_GAP = 12;

/** Square-cornered lines that keep off the nodes, off each other and, where they can, off the names. */
function routeAll(pairs: Pair[], boxes: Map<string, Box>, lanesX: number[], lanesY: number[]): Map<string, Route> {
  type Segment = { p: Point; q: Point; ends: string[] };
  type Drawn = { pair: Pair; shape: Shape; points: Point[] };
  const segments: Segment[] = [];
  const drawn: Drawn[] = [];

  for (const pair of pairs) {
    const a = boxes.get(pair[0])!;
    const b = boxes.get(pair[1])!;
    const shapes: Shape[] = [{ a: "h", b: "v" }, { a: "v", b: "h" }];
    if (a.x === b.x) shapes.splice(0, 2, { a: "v", b: "v" });
    else if (a.y === b.y) shapes.splice(0, 2, { a: "h", b: "h" });
    if (a.y !== b.y) shapes.push(...lanesX.map((via): Shape => ({ a: "h", b: "h", via })));
    if (a.x !== b.x) shapes.push(...lanesY.map((via): Shape => ({ a: "v", b: "v", via })));

    let best: Drawn | undefined;
    let least = Infinity;
    for (const shape of shapes) {
      const points = trace([a.x, a.y], [b.x, b.y], shape);
      let cost = points.length * 12;
      for (let i = 1; i < points.length; i += 1) {
        const [p, q] = [points[i - 1], points[i]];
        cost += (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])) / 10;
        for (const [id, box] of boxes) {
          const reach = box.half + 7;
          if (!pair.includes(id) && crosses(p, q, box.x - reach, box.y - reach, box.x + reach, box.y + reach)) cost += 1000;
          const top = box.above ? box.y - box.half - box.labelHeight : box.y + box.half;
          if (crosses(p, q, box.x - box.labelWidth / 2, top, box.x + box.labelWidth / 2, top + box.labelHeight)) cost += pair.includes(id) ? 15 : 60;
        }
        const flat = p[1] === q[1];
        const along = flat ? 0 : 1;
        for (const other of segments) {
          if ((other.p[1] === other.q[1]) !== flat) {
            if (crosses(p, q, Math.min(other.p[0], other.q[0]) - 1, Math.min(other.p[1], other.q[1]) - 1, Math.max(other.p[0], other.q[0]) + 1, Math.max(other.p[1], other.q[1]) + 1) && !other.ends.some((id) => pair.includes(id))) cost += 10;
            continue;
          }
          const apart = p[1 - along] !== other.p[1 - along];
          const overlap = Math.min(Math.max(p[along], q[along]), Math.max(other.p[along], other.q[along])) - Math.max(Math.min(p[along], q[along]), Math.min(other.p[along], other.q[along]));
          if (!apart && overlap > 0 && !other.ends.some((id) => pair.includes(id))) cost += 80;
        }
      }
      if (cost < least) {
        least = cost;
        best = { pair, shape, points };
      }
    }
    if (!best) continue;
    drawn.push(best);
    for (let i = 1; i < best.points.length; i += 1) segments.push({ p: best.points[i - 1], q: best.points[i], ends: pair });
  }

  /* Lines that share a side of a node spread along it: straight ones keep the middle, the rest go to the side they turn to. */
  type End = { line: Drawn; at: 0 | 1; turn: number; run: number };
  const sides = new Map<string, End[]>();
  for (const line of drawn) {
    for (const at of [0, 1] as const) {
      const points = at ? [...line.points].reverse() : line.points;
      const flat = points[0][1] === points[1][1];
      const run = flat ? points[1][0] - points[0][0] : points[1][1] - points[0][1];
      const turn = points.length < 3 ? 0 : Math.sign(flat ? points[2][1] - points[1][1] : points[2][0] - points[1][0]);
      const side = `${line.pair[at]}/${flat ? "h" : "v"}${Math.sign(run)}`;
      sides.set(side, [...(sides.get(side) ?? []), { line, at, turn, run: Math.abs(run) }]);
    }
  }
  const shifts = new Map<Drawn, [number, number]>(drawn.map((line) => [line, [0, 0]]));
  for (const ends of sides.values()) {
    const before = ends.filter((end) => end.turn < 0).sort((a, b) => a.run - b.run);
    const after = ends.filter((end) => end.turn > 0).sort((a, b) => b.run - a.run);
    const straight = ends.length - before.length - after.length;
    const { half } = boxes.get(ends[0].line.pair[ends[0].at])!;
    const middle = straight ? before.length : (ends.length - 1) / 2;
    const count = Math.max(1, middle, before.length + (straight ? after.length : 0) - middle);
    const gap = Math.min(PORT_GAP, (half - 9) / count);
    [...before, ...after].forEach((end, i) => {
      const slot = straight && i >= before.length ? i + 1 : i;
      shifts.get(end.line)![end.at] = (slot - middle) * gap;
    });
  }

  const routes = new Map<string, Route>();
  for (const line of drawn) {
    const { pair, shape } = line;
    const [da, db] = shifts.get(line)!;
    const a = boxes.get(pair[0])!;
    const b = boxes.get(pair[1])!;
    const points = trace(
      shape.a === "h" ? [a.x, a.y + da] : [a.x + da, a.y],
      shape.b === "h" ? [b.x, b.y + db] : [b.x + db, b.y],
      shape,
    );
    const last = points.length - 1;
    const edge = (from: Point, to: Point, half: number): Point =>
      from[1] === to[1] ? [from[0] + Math.sign(to[0] - from[0]) * half, from[1]] : [from[0], from[1] + Math.sign(to[1] - from[1]) * half];
    const start = edge(points[0], points[1], a.half);
    const end = edge(points[last], points[last - 1], b.half);
    points[0] = start;
    points[last] = end;
    let length = 0;
    for (let i = 1; i <= last; i += 1) length += Math.abs(points[i][0] - points[i - 1][0]) + Math.abs(points[i][1] - points[i - 1][1]);
    routes.set(keyOf(...pair), { points: keyOf(...pair) === pair.join("|") ? points : [...points].reverse(), length });
  }
  return routes;
}

function rounded(points: Point[]) {
  let d = `M${points[0].join(" ")}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [before, at, after] = [points[i - 1], points[i], points[i + 1]];
    const lengthTo = (p: Point) => Math.abs(p[0] - at[0]) + Math.abs(p[1] - at[1]);
    const r = Math.min(10, lengthTo(before) / 2, lengthTo(after) / 2);
    const towards = (p: Point) => `${at[0] + Math.sign(p[0] - at[0]) * r} ${at[1] + Math.sign(p[1] - at[1]) * r}`;
    d += `L${towards(before)}Q${at.join(" ")} ${towards(after)}`;
  }
  return `${d}L${points[points.length - 1].join(" ")}`;
}

function layout(nodes: GraphNode[], links: Pair[], width: number, height: number | undefined) {
  const cells = arrange(nodes, links);
  const all = [...cells.values()];
  const reach = Math.max(1, ...all.map((cell) => Math.abs(cell.col)));
  const first = Math.min(...all.map((cell) => cell.row));
  const last = Math.max(...all.map((cell) => cell.row));
  const narrow = width < 560;
  const side = narrow ? 40 : 76;
  const stepX = Math.max(60, Math.min(210, (width - side * 2) / (reach * 2)));
  const stageWidth = Math.max(width, stepX * reach * 2 + side * 2);
  const top = 74;
  const bottom = 82;
  const stageHeight = height ?? Math.round(top + bottom + Math.max(1, last - first) * (narrow ? 108 : 128));
  const stepY = last > first ? (stageHeight - top - bottom) / (last - first) : 0;
  const y0 = last > first ? top : (stageHeight - bottom + top) / 2;
  const lead = leadOf(nodes);

  const boxes = new Map<string, Box>();
  for (const node of nodes) {
    const cell = cells.get(node.id);
    if (!cell) continue;
    const half = (node === lead ? 56 : node.kind === "agent" ? 46 : 34) / (narrow ? 2.3 : 2);
    boxes.set(node.id, {
      x: stageWidth / 2 + cell.col * stepX,
      y: y0 + (cell.row - first) * stepY,
      half,
      above: cell.row === 0 && last > 0,
      labelWidth: Math.min(stepX - 4, Math.max((node.short ?? node.name).length, (node.detail ?? "").length) * 8 + 8),
      labelHeight: node.detail ? 38 : 24,
    });
  }
  const lanesX = Array.from({ length: reach * 2 + 2 }, (_, i) => stageWidth / 2 + (i - reach - 0.5) * stepX).filter((x) => x > 8 && x < stageWidth - 8);
  const lanesY = Array.from({ length: Math.ceil(last - first) }, (_, i) => y0 + (i + 0.5) * stepY);
  const pairs = links.filter(([a, b]) => boxes.has(a) && boxes.has(b));
  return { boxes, routes: routeAll(pairs, boxes, lanesX, lanesY), stageWidth, stageHeight, stepX };
}

type Pulse = { id: number; from: string; to: string; tone: GraphTone; delay: number };

/** New call ids send light to the callee; an answer sends it back. */
function collectPulses(calls: GraphCall[], seen: Map<string, string>, people: Set<string>) {
  const out: Omit<Pulse, "id">[] = [];
  for (const call of calls) {
    const before = seen.get(call.id);
    const status = statusOf(call);
    seen.set(call.id, status);
    if (before === undefined) out.push({ from: call.from, to: call.to, tone: people.has(call.to) ? "ask" : "call", delay: 0 });
    if (status !== "pending" && (before === undefined || before === "pending"))
      out.push({ from: call.to, to: call.from, tone: status === "error" ? "failed" : "answer", delay: before === undefined ? 1 : 0 });
  }
  return out;
}

const travel = (length: number) => Math.round(Math.min(1300, Math.max(600, 300 + length * 2.6)));
const RIPPLE_MS = 800;
const TAIL = 54;
const TAIL_LAYERS = [1, 0.8, 0.6, 0.4, 0.2];

function Light({ pulse, route }: { pulse: Pulse; route: Route }) {
  const forward = pulse.from < pulse.to;
  const d = rounded(forward ? route.points : [...route.points].reverse());
  const ms = travel(route.length);
  return (
    <g className="ui-ag__pulse" data-tone={pulse.tone} style={{ "--ms": `${ms}ms`, "--wait": `${pulse.delay * ms}ms` } as CSSProperties}>
      {TAIL_LAYERS.map((share) => (
        <path
          key={share}
          d={d}
          strokeDasharray={`${TAIL * share} ${route.length + TAIL * 2}`}
          style={{ "--from": TAIL * share, "--to": TAIL * share - route.length - TAIL } as CSSProperties}
        />
      ))}
    </g>
  );
}

function NodeGlyph({ node }: { node: GraphNode }) {
  if (node.icon) return <span className="ui-ag__glyph">{node.icon}</span>;
  if (node.kind === "user")
    return (
      <span className="ui-ag__glyph">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20c1.6-3.2 4.3-5 7.5-5s5.9 1.8 7.5 5" />
        </svg>
      </span>
    );
  return <span className="ui-ag__glyph ui-ag__glyph--text">{initials(node.name)}</span>;
}

/** Numbers stand out from the words around them. */
function Stat({ text }: { text: string }) {
  return (
    <span className="ui-ag__stat">
      {text.split(/(\d[\d,.]*)/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
    </span>
  );
}

function Card({
  node,
  nodes,
  calls,
  formatCost,
  totalCost,
  box,
  stageWidth,
  words,
  onClose,
}: {
  node: GraphNode;
  nodes: GraphNode[];
  calls: GraphCall[];
  formatCost: (amount: number) => string;
  totalCost: number;
  box: Box;
  stageWidth: number;
  words: CallMapLabels;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const side = box.x < stageWidth / 2 ? box.x + box.half + 14 : box.x - box.half - 14 - CARD_WIDTH;
  const left = Math.max(8, Math.min(side, stageWidth - CARD_WIDTH - 8));
  useLayoutEffect(() => {
    const card = ref.current;
    const stage = card?.parentElement;
    if (!card || !stage) return;
    card.style.maxHeight = "";
    const beside = Math.max(8, Math.min(box.y - card.offsetHeight / 2, stage.clientHeight - card.offsetHeight - 8));
    const below = box.y + box.half + (box.above ? 0 : box.labelHeight) + 8;
    const above = box.y - box.half - (box.above ? box.labelHeight : 0) - 8 - card.offsetHeight;
    let top = beside;
    if (left !== side) {
      const roomBelow = stage.clientHeight - 8 - below;
      const roomAbove = above + card.offsetHeight - 8;
      const under = roomBelow >= card.offsetHeight || roomBelow >= roomAbove;
      top = under ? below : Math.max(8, above);
      card.style.maxHeight = `${under ? roomBelow : roomAbove}px`;
    }
    card.style.top = `${top}px`;
  });
  const related = calls
    .filter((call) => call.from === node.id || call.to === node.id)
    .slice(-4)
    .reverse();
  const rows: [string, string][] = [];
  if (node.kind === "tool") {
    if (node.detail) rows.push([words.tool, node.detail]);
    rows.push([words.calls, String(calls.filter((call) => call.to === node.id).length)]);
  } else {
    rows.push([words.status, words.states[node.status ?? "idle"]]);
    if (node.detail) rows.push([node.kind === "agent" ? words.model : words.source, node.detail]);
    if (node.cost !== undefined)
      rows.push([words.cost, `${formatCost(node.cost)} · ${totalCost > 0 ? Math.round((node.cost / totalCost) * 100) : 0}%`]);
  }
  return (
    <div className="ui-ag__card" ref={ref} role="dialog" aria-label={node.name} style={{ left }}>
      <div className="ui-ag__cardhead">
        <NodeGlyph node={node} />
        <div>
          <div className="ui-ag__cardname">{node.name}</div>
          <div className="ui-ag__cardkind">
            {node.kind === "user" ? words.you : node.kind === "tool" ? words.tool : leadOf(nodes)?.id === node.id ? words.lead : words.agent}
          </div>
        </div>
        <button type="button" className="ui-ag__close" onClick={onClose} aria-label={words.close}>
          <X aria-hidden="true" />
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
      {node.doing ? <div className="ui-ag__doing">{node.doing}</div> : null}
      {related.length > 0 ? (
        <div className="ui-ag__calls">
          {related.map((call) => {
            const out = call.from === node.id;
            const otherId = out ? call.to : call.from;
            const status = statusOf(call);
            return (
              <div className="ui-ag__call" data-status={status} key={call.id}>
                {status === "error" ? <AlertTriangle aria-hidden="true" /> : status === "ok" ? <CircleCheck aria-hidden="true" /> : <LoaderCircle aria-hidden="true" />}
                <span className="ui-ag__calllabel">
                  {out ? "→" : "←"} {nodes.find((entry) => entry.id === otherId)?.name ?? otherId}
                  {call.label ? ` · ${call.label}` : ""}
                </span>
                {call.ms !== undefined ? <span className="ui-ag__callms">{words.time(call.ms)}</span> : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

const CARD_WIDTH = 220;

export type CallMapProps = {
  /** Every agent, tool and user. Tools sit next to the first node they are linked to. */
  nodes: GraphNode[];
  /**
   * Recent calls, newest last. A new id sends light along the line; its answer sends it back.
   * Calls already there on the first render stay still.
   */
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
  labels?: Partial<CallMapLabels>;
  className?: string;
};

export function CallMap({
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
}: CallMapProps) {
  const words = { ...LABELS, ...labels };
  const now = useNow(clock);
  const [selected, setSelected] = useState<string | null>(null);
  const [pulses, setPulses] = useState<Pulse[]>([]);
  const [links, setLinks] = useState<Pair[]>([]);
  const [width, setWidth] = useState(0);
  const seen = useRef<Map<string, string> | null>(null);
  const timers = useRef(new Set<number>());
  const lastPulse = useRef(0);
  const viewRef = useRef<HTMLDivElement>(null);

  /* Links stay once seen, so dropping old calls from the list does not move the graph. */
  const known = new Set(links.map((pair) => keyOf(...pair)));
  const fresh: Pair[] = [];
  for (const [from, to] of [...edges, ...calls.map((call): Pair => [call.from, call.to])]) {
    if (from === to || known.has(keyOf(from, to))) continue;
    known.add(keyOf(from, to));
    fresh.push([from, to]);
  }
  if (fresh.length > 0) setLinks([...links, ...fresh]);

  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { boxes, routes, stageWidth, stageHeight, stepX } = useMemo(() => layout(nodes, links, width || 640, height), [nodes, links, width, height]);

  useEffect(() => {
    if (!seen.current) {
      seen.current = new Map(calls.map((call) => [call.id, statusOf(call)]));
      return;
    }
    const people = new Set(nodes.filter((node) => node.kind === "user").map((node) => node.id));
    const added = collectPulses(calls, seen.current, people).map((pulse): Pulse => ({ ...pulse, id: (lastPulse.current += 1) }));
    if (added.length === 0) return;
    setPulses((all) => [...all, ...added]);
    for (const pulse of added) {
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        setPulses((all) => all.filter((item) => item.id !== pulse.id));
      }, travel(routes.get(keyOf(pulse.from, pulse.to))?.length ?? 0) * (1 + pulse.delay) + RIPPLE_MS);
      timers.current.add(timer);
    }
  }, [calls, nodes, routes]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const heat = new Map<string, number>();
  const live = new Set<string>();
  for (const call of calls) {
    const key = keyOf(call.from, call.to);
    if (statusOf(call) === "pending") live.add(key);
    if (call.at >= now - heatWindow && call.at <= now) heat.set(key, (heat.get(key) ?? 0) + 1);
  }
  const busiest = Math.max(1, ...heat.values());

  const lead = leadOf(nodes);
  const waiting = nodes.filter((node) => node.status === "waiting");
  const errors = nodes.filter((node) => node.status === "error");
  const perMinute = calls.filter((call) => call.at >= now - 60_000 && call.at <= now).length;
  const totalCost = nodes.reduce((sum, node) => sum + (node.cost ?? 0), 0);
  const toolCount = nodes.filter((node) => node.kind === "tool").length;

  const selectedNode = nodes.find((node) => node.id === selected);
  const select = (node: GraphNode | null) => {
    setSelected(node ? node.id : null);
    onSelect?.(node);
  };
  const close = () => {
    const index = nodes.findIndex((node) => node.id === selected);
    viewRef.current?.querySelectorAll<HTMLElement>(".ui-ag__node")[index]?.focus();
    select(null);
  };
  const leadBox = lead && boxes.get(lead.id);

  return (
    <div
      className={cn("ui-ag", className)}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !selectedNode) return;
        event.stopPropagation();
        close();
      }}
    >
      <style href="ui-ag" precedence="default">{css}</style>
      <div className="ui-ag__bar">
        <svg className="ui-ag__mark" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
          <path d="M2.8 3.2 8 8.2l4.8-4.6M8 8.2l2.8 4.6" />
          <g fill="currentColor" stroke="none">
            <circle cx="2.8" cy="3.2" r="1.8" />
            <circle cx="13" cy="3.4" r="1.8" />
            <circle cx="8" cy="8.2" r="2.6" />
            <circle cx="11" cy="13" r="1.8" />
          </g>
        </svg>
        <span className="ui-ag__title">{words.title}</span>
        <div className="ui-ag__stats">
          {waiting.length > 0 ? (
            <span className="ui-ag__alert" data-tone="ask">
              <Hand aria-hidden="true" />
              {waiting.length === 1 ? waiting[0].name : words.needYou(waiting.length)}
            </span>
          ) : null}
          {errors.length > 0 ? (
            <span className="ui-ag__alert" data-tone="failed">
              <AlertTriangle aria-hidden="true" />
              {errors.length === 1 ? words.oneFailed(errors[0].name) : words.failed(errors.length)}
            </span>
          ) : null}
          <Stat text={words.agents(nodes.filter((node) => node.kind === "agent").length)} />
          {toolCount > 0 ? <Stat text={words.tools(toolCount)} /> : null}
          <Stat text={words.perMinute(perMinute)} />
          {totalCost > 0 ? <span className="ui-ag__stat"><b>{formatCost(totalCost)}</b></span> : null}
        </div>
      </div>
      <div className="ui-ag__frame">
        <div className="ui-ag__view" ref={viewRef}>
          <div className="ui-ag__stage" role="group" aria-label={words.title} style={{ width: width ? stageWidth : undefined, height: stageHeight }}>
            {width > 0 ? (
              <>
                {leadBox ? <span className="ui-ag__halo" data-on={lead.status === "working" || undefined} style={{ left: leadBox.x, top: leadBox.y }} aria-hidden="true" /> : null}
                <svg className="ui-ag__lines" width={stageWidth} height={stageHeight} aria-hidden="true">
                  {[...routes].map(([key, route]) => (
                    <path
                      key={key}
                      className="ui-ag__link"
                      data-live={live.has(key) || undefined}
                      data-off={(selectedNode && !key.split("|").includes(selectedNode.id)) || undefined}
                      d={rounded(route.points)}
                      strokeWidth={1.5 + ((heat.get(key) ?? 0) / busiest) * 1.25}
                    />
                  ))}
                  {pulses.map((pulse) => {
                    const route = routes.get(keyOf(pulse.from, pulse.to));
                    return route ? <Light key={pulse.id} pulse={pulse} route={route} /> : null;
                  })}
                </svg>
                {nodes.map((node) => {
                  const box = boxes.get(node.id);
                  if (!box) return null;
                  return (
                    <button
                      type="button"
                      key={node.id}
                      className={cn("ui-ag__node", node === lead && "ui-ag__node--lead")}
                      data-kind={node.kind}
                      data-status={node.status ?? "idle"}
                      aria-label={[node.name, node.detail, node.kind === "tool" ? null : words.states[node.status ?? "idle"]].filter(Boolean).join(", ")}
                      aria-expanded={selected === node.id}
                      style={{ left: box.x - box.half, top: box.y - box.half, width: box.half * 2, height: box.half * 2 }}
                      onClick={() => select(selected === node.id ? null : node)}
                    >
                      {pulses.map((pulse) => {
                        if (pulse.to !== node.id) return null;
                        const ms = travel(routes.get(keyOf(pulse.from, pulse.to))?.length ?? 0);
                        return <span key={pulse.id} className="ui-ag__ripple" data-tone={pulse.tone} style={{ animationDelay: `${ms * (pulse.delay + 0.85)}ms` }} />;
                      })}
                      <span className="ui-ag__tile">
                        <NodeGlyph node={node} />
                      </span>
                      <span className="ui-ag__name" data-above={box.above || undefined} style={{ maxWidth: stepX - 2 }}>
                        <span className="ui-ag__label">{node.short ?? node.name}</span>
                        {node.detail ? <span className="ui-ag__sub">{node.detail}</span> : null}
                      </span>
                    </button>
                  );
                })}
                {selectedNode && boxes.has(selectedNode.id) ? (
                  <Card
                    node={selectedNode}
                    nodes={nodes}
                    calls={calls}
                    formatCost={formatCost}
                    totalCost={totalCost}
                    box={boxes.get(selectedNode.id)!}
                    stageWidth={stageWidth}
                    words={words}
                    onClose={close}
                  />
                ) : null}
              </>
            ) : null}
          </div>
        </div>
        <div className="ui-ag__legend">
          {TONES.map((tone) => (
            <span key={tone} data-tone={tone}>
              <i aria-hidden="true" />
              {words.legend[tone]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const css = `
.ui-ag {
  --ui-ag-surface: var(--jk-surface, #fff);
  --ui-ag-border: var(--jk-line, #e8e8ea);
  --ui-ag-ink: var(--jk-ink, #18181b);
  --ui-ag-muted: var(--jk-sub, #71717a);
  --ui-ag-call: var(--jk-blue, #2f7bea);
  --ui-ag-answer: var(--jk-green, #1f9d61);
  --ui-ag-ask: var(--jk-yellow, #d99a08);
  --ui-ag-failed: var(--jk-red, #e5402f);
  --ui-ag-line: color-mix(in srgb, var(--ui-ag-ink) 15%, var(--ui-ag-surface));
  box-sizing: border-box; width: 100%; color: var(--ui-ag-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: var(--jk-text-small, 12.5px); line-height: 16px;
}
.ui-ag *, .ui-ag *::before { box-sizing: border-box; }
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ag {
  --ui-ag-surface: var(--jk-surface, #1b1b1e);
  --ui-ag-border: var(--jk-line, #323236);
  --ui-ag-ink: var(--jk-ink, #fafafa);
  --ui-ag-muted: var(--jk-sub, #a1a1aa);
  --ui-ag-call: var(--jk-blue, #60a5fa);
  --ui-ag-answer: var(--jk-green, #4ade80);
  --ui-ag-ask: var(--jk-yellow, #fbbf24);
  --ui-ag-failed: var(--jk-red, #f87171);
}
.ui-ag [data-tone="call"] { --tone: var(--ui-ag-call); }
.ui-ag [data-tone="answer"] { --tone: var(--ui-ag-answer); }
.ui-ag [data-tone="ask"] { --tone: var(--ui-ag-ask); }
.ui-ag [data-tone="failed"] { --tone: var(--ui-ag-failed); }
.ui-ag__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; padding: 2px 2px 8px; }
.ui-ag__mark { flex: none; color: var(--ui-ag-call); }
.ui-ag__title { font-weight: 700; font-size: var(--jk-text-ui, 13.5px); }
.ui-ag__stats { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 10px; margin-left: auto; color: var(--ui-ag-muted); }
.ui-ag__stat { font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-ag__stat b { color: var(--ui-ag-ink); font-weight: 550; }
.ui-ag__alert { display: inline-flex; align-items: center; gap: 4px; color: color-mix(in srgb, var(--tone) 78%, var(--ui-ag-ink)); font-weight: 500; }
.ui-ag__alert svg { width: 13px; height: 13px; }
.ui-ag__frame { position: relative; overflow: hidden; border: 1px solid var(--ui-ag-border); border-radius: var(--jk-radius-l, 14px); background: var(--ui-ag-surface); box-shadow: 0 1px 2px rgb(0 0 0 / 0.04); }
.ui-ag__view { overflow-x: auto; }
.ui-ag__stage { position: relative; overflow: hidden; }
.ui-ag__halo {
  position: absolute; width: 380px; height: 220px; margin: -110px 0 0 -190px; border-radius: 50%; pointer-events: none; opacity: 0.35;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--ui-ag-call) 24%, transparent), transparent); transition: opacity 600ms;
}
.ui-ag__halo[data-on] { opacity: 1; animation: ui-ag-halo 3.6s ease-in-out infinite; }
.ui-ag__lines { position: absolute; inset: 0; pointer-events: none; }
.ui-ag__link { fill: none; stroke: var(--ui-ag-line); transition: stroke 300ms, opacity 200ms, stroke-width 300ms; animation: ui-ag-in 500ms backwards; }
.ui-ag__link[data-live] { stroke: color-mix(in srgb, var(--ui-ag-call) 32%, var(--ui-ag-line)); }
.ui-ag__link[data-off] { opacity: 0.35; }
.ui-ag__pulse path {
  fill: none; stroke: var(--tone); stroke-width: 2.5; stroke-opacity: 0.36; stroke-dashoffset: var(--from);
  animation: ui-ag-run var(--ms) cubic-bezier(0.45, 0.1, 0.55, 0.9) var(--wait) both;
}
/* Buttons repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ag .ui-ag__node { position: absolute; display: block; margin: 0; padding: 0 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; outline: none; animation: ui-ag-grow 420ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
.ui-ag__tile {
  --halo: transparent; position: absolute; inset: 0; display: grid; place-items: center; border: 1px solid var(--ui-ag-border); border-radius: 30%;
  background: var(--ui-ag-surface); box-shadow: 0 0 0 5px var(--halo), 0 2px 5px rgb(0 0 0 / 0.07); transition: box-shadow 300ms, border-color 200ms, transform 200ms;
}
.ui-ag__node:hover .ui-ag__tile { transform: translateY(-1px); border-color: color-mix(in srgb, var(--ui-ag-ink) 24%, var(--ui-ag-surface)); }
.ui-ag__node[data-kind="user"] .ui-ag__tile { border-color: transparent; background: var(--ui-ag-ink); color: var(--ui-ag-surface); }
.ui-ag__node[data-status="working"] .ui-ag__tile { --halo: color-mix(in srgb, var(--ui-ag-call) 18%, transparent); animation: ui-ag-breathe 2.4s ease-in-out infinite; }
.ui-ag__node[data-status="waiting"] .ui-ag__tile { --halo: color-mix(in srgb, var(--ui-ag-ask) 26%, transparent); }
.ui-ag__node[data-status="error"] .ui-ag__tile { --halo: color-mix(in srgb, var(--ui-ag-failed) 22%, transparent); }
.ui-ag__node[aria-expanded="true"] .ui-ag__tile { border-color: var(--ui-ag-call); }
.ui-ag__node:focus-visible .ui-ag__tile { outline: 2px solid var(--ui-ag-call); outline-offset: 2px; }
.ui-ag__ripple { position: absolute; inset: -5px; border: 1.5px solid var(--tone); border-radius: 32%; opacity: 0; pointer-events: none; animation: ui-ag-ripple 800ms ease-out both; }
.ui-ag__glyph { display: grid; place-items: center; width: 46%; height: 46%; }
.ui-ag__glyph svg { display: block; width: 100%; height: 100%; }
.ui-ag__glyph--text { width: auto; height: auto; color: var(--ui-ag-muted); font-size: var(--jk-text-caption, 11px); font-weight: 600; }
.ui-ag__name {
  position: absolute; top: calc(100% + 5px); left: 50%; display: grid; width: max-content; padding: 1px 5px; border-radius: var(--jk-radius-xs, 6px); translate: -50% 0;
  background: var(--ui-ag-surface); box-shadow: 0 0 5px 2px var(--ui-ag-surface); font-size: var(--jk-text-caption, 11px); line-height: 16px; text-align: center;
}
.ui-ag__name[data-above] { top: auto; bottom: calc(100% + 5px); }
.ui-ag__label, .ui-ag__sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-ag__node[data-kind="agent"] .ui-ag__label { font-weight: 550; }
.ui-ag__node:not([data-kind="agent"]) .ui-ag__label, .ui-ag__sub { color: var(--ui-ag-muted); }
.ui-ag__sub { font-size: var(--jk-text-caption, 11px); line-height: 14px; }
.ui-ag__legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px; padding: 0 10px 12px; color: var(--ui-ag-muted); font-size: var(--jk-text-caption, 11px); }
.ui-ag__legend span { display: inline-flex; align-items: center; gap: 6px; }
.ui-ag__legend i { width: 17px; height: 2px; border-radius: 1px; background: linear-gradient(90deg, transparent, var(--tone)); }
.ui-ag__card {
  position: absolute; z-index: 5; width: 220px; max-height: calc(100% - 16px); overflow-y: auto; padding: 8px 10px; border: 1px solid var(--ui-ag-border);
  border-radius: var(--jk-radius, 12px); background: var(--ui-ag-surface); box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); font-size: var(--jk-text-caption, 11px); animation: ui-ag-in 140ms;
}
.ui-ag__cardhead { display: flex; align-items: center; gap: 7px; margin-bottom: 8px; }
.ui-ag__cardhead .ui-ag__glyph { flex: none; width: 20px; height: 20px; }
.ui-ag__cardname { font-weight: 600; line-height: 16px; }
.ui-ag__cardkind { color: var(--ui-ag-muted); font-size: var(--jk-text-caption, 11px); line-height: 14px; }
.ui-ag .ui-ag__close { display: grid; place-items: center; flex: none; align-self: flex-start; width: 24px; height: 24px; margin: -4px -4px 0 auto; padding: 0 0; border: 0; border-radius: var(--jk-radius-xs, 6px); background: none; color: var(--ui-ag-muted); cursor: pointer; }
.ui-ag .ui-ag__close:hover { background: var(--ui-ag-line); }
.ui-ag .ui-ag__close:focus-visible { outline: 2px solid var(--ui-ag-call); }
.ui-ag__close svg { width: 13px; height: 13px; }
.ui-ag .ui-ag__rows { display: grid; gap: 4px; margin: 0; }
.ui-ag__row { display: flex; justify-content: space-between; gap: 6px; }
.ui-ag__row dt { color: var(--ui-ag-muted); }
.ui-ag .ui-ag__row dd { margin: 0; text-align: right; }
.ui-ag__doing { margin-top: 8px; padding: 4px 7px; border-radius: var(--jk-radius-s, 8px); background: color-mix(in srgb, var(--ui-ag-ink) 5%, var(--ui-ag-surface)); color: var(--ui-ag-muted); }
.ui-ag__calls { display: grid; gap: 3px; margin-top: 8px; padding-top: 7px; border-top: 1px solid var(--ui-ag-border); }
.ui-ag__call { display: flex; align-items: center; gap: 5px; min-width: 0; color: var(--ui-ag-muted); font-size: var(--jk-text-caption, 11px); }
.ui-ag__call svg { flex: none; width: 12px; height: 12px; color: var(--ui-ag-call); }
.ui-ag__call[data-status="ok"] svg { color: var(--ui-ag-answer); }
.ui-ag__call[data-status="error"] svg { color: var(--ui-ag-failed); }
.ui-ag__call[data-status="pending"] svg { animation: ui-ag-spin 1s linear infinite; }
.ui-ag__calllabel { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-ag__callms { flex: none; margin-left: auto; font-variant-numeric: tabular-nums; }
@keyframes ui-ag-run { from { stroke-dashoffset: var(--from); } to { stroke-dashoffset: var(--to); } }
@keyframes ui-ag-ripple { 0% { opacity: 0; transform: scale(0.9); } 25% { opacity: 0.85; } 100% { opacity: 0; transform: scale(1.22); } }
@keyframes ui-ag-breathe { 50% { box-shadow: 0 0 0 9px color-mix(in srgb, var(--halo) 45%, transparent), 0 2px 5px rgb(0 0 0 / 0.07); } }
@keyframes ui-ag-halo { 50% { opacity: 0.6; transform: scale(1.08); } }
@keyframes ui-ag-grow { from { opacity: 0; transform: scale(0.6); } }
@keyframes ui-ag-in { from { opacity: 0; } }
@keyframes ui-ag-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .ui-ag, .ui-ag * { animation: none !important; transition: none !important; }
  .ui-ag__pulse { display: none; }
}
`;
