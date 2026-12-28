"use client";

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject, type SVGProps } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Files = (props: IconProps) => <Icon {...props}><path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" /><path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z" /><path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1" /></Icon>;
const RotateCcw = (props: IconProps) => <Icon {...props}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type CheckpointStatus = "running" | "done" | "failed" | "stopped";

export type Checkpoint = {
  id: string;
  title: string;
  /** A small mark before the title, e.g. the tool's logo. */
  icon?: ReactNode;
  /** Id of the checkpoint it follows. */
  parent?: string;
  status?: CheckpointStatus;
  /** When it was taken, in ms. */
  at?: number;
  files?: number;
  cost?: number;
};

/** Every text the component writes itself. */
export type AgentCheckpointsLabels = {
  title: string;
  count: (n: number) => string;
  running: string;
  stopped: string;
  head: string;
  rewind: (title: string) => string;
};

const LABELS: AgentCheckpointsLabels = {
  title: "Checkpoints",
  count: (n) => `${n} checkpoints`,
  running: "running",
  stopped: "stopped",
  head: "head",
  rewind: (title) => `Rewind to ${title}`,
};

function defaultFormatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function defaultFormatCost(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

type Node = {
  cp: Checkpoint;
  /** Attempt lane; a new attempt under a busy parent gets the next one. */
  lane: number;
  /** Steps from the first checkpoint. */
  depth: number;
};

type Geometry = {
  /** Node centers and connector anchors, keyed by checkpoint id. */
  points: Record<
    string,
    { left: number; right: number; y: number }
  >;
  width: number;
  height: number;
};

function useGeometry(
  nodes: Node[],
  hostRef: RefObject<HTMLDivElement | null>,
  nodeRefs: RefObject<Map<string, HTMLDivElement | null>>
): Geometry | null {
  const [geo, setGeo] = useState<Geometry | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const host = hostRef.current;
      if (!host) return;
      const base = host.getBoundingClientRect();
      const points: Geometry["points"] = {};
      for (const n of nodes) {
        const node = nodeRefs.current?.get(n.cp.id);
        if (!node) continue;
        const r = node.getBoundingClientRect();
        points[n.cp.id] = {
          left: r.left - base.left,
          right: r.right - base.left,
          y: r.top - base.top + r.height / 2,
        };
      }
      setGeo({ points, width: base.width, height: host.scrollHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const n of nodes) {
      const el = nodeRefs.current?.get(n.cp.id);
      if (el) ro.observe(el);
    }
    return () => ro.disconnect();
  }, [nodes, hostRef, nodeRefs]);
  return geo;
}

type NodeCardProps = {
  node: Node;
  onPath: boolean;
  isHead: boolean;
  formatTime: (ms: number) => string;
  formatCost: (amount: number) => string;
  onRewind?: (cp: Checkpoint) => void;
  nodeRef: (el: HTMLDivElement | null) => void;
  text: AgentCheckpointsLabels;
};

function NodeCard({
  node,
  onPath,
  isHead,
  formatTime,
  formatCost,
  onRewind,
  nodeRef,
  text,
}: NodeCardProps) {
  const { cp } = node;
  const status = cp.status ?? "done";
  return (
    <div
      ref={nodeRef}
      style={{ gridColumn: node.depth + 1, gridRow: node.lane + 1 }}
      className={cn(
        "ui-ckp__node",
        onPath && "ui-ckp__node--path",
        !onPath && "ui-ckp__node--off",
        isHead && "ui-ckp__node--head"
      )}
      data-status={status}
    >
      <div className="ui-ckp__card">
        <span className={cn("ui-ckp__dot", `ui-ckp__dot--${status}`)} aria-hidden="true">
          {status === "failed" ? (
            <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          ) : null}
        </span>
        <div className="ui-ckp__body">
          <div className="ui-ckp__title-row">
            {cp.icon ? <span className="ui-ckp__icon">{cp.icon}</span> : null}
            <span className="ui-ckp__title" title={cp.title}>
              {cp.title}
            </span>
          </div>
          <div className="ui-ckp__meta">
            {cp.at !== undefined ? (
              <span className="ui-ckp__time">{formatTime(cp.at)}</span>
            ) : null}
            {cp.files !== undefined ? (
              <span className="ui-ckp__files">
                <Files size={11} aria-hidden="true" />
                {cp.files}
              </span>
            ) : null}
            {cp.cost !== undefined ? (
              <span className="ui-ckp__cost">{formatCost(cp.cost)}</span>
            ) : null}
            {status === "running" ? <span className="ui-ckp__tag">{text.running}</span> : null}
            {status === "stopped" ? <span className="ui-ckp__tag">{text.stopped}</span> : null}
            {isHead ? <span className="ui-ckp__tag ui-ckp__tag--head">{text.head}</span> : null}
          </div>
        </div>
        {onRewind ? (
          <button
            type="button"
            className="ui-ckp__rewind"
            onClick={() => onRewind(cp)}
            aria-label={text.rewind(cp.title)}
            title={text.rewind(cp.title)}
          >
            <RotateCcw size={12} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export type AgentCheckpointsProps = {
  /** Checkpoints in the order they were taken. */
  checkpoints: Checkpoint[];
  /** Id of the checkpoint the agent stands on; the last one by default. */
  head?: string;
  /** Rewind was pressed on this checkpoint. */
  onRewind?: (checkpoint: Checkpoint) => void;
  /** What the run is for, next to the title. */
  task?: string;
  /** Formats `at`. @default 0:42 */
  formatTime?: (ms: number) => string;
  /** Formats the total in the bar on top. @default $0.42 */
  formatCost?: (amount: number) => string;
  labels?: Partial<AgentCheckpointsLabels>;
  className?: string;
};

const CSS = `
.ui-ckp, .ui-ckp * { box-sizing: border-box; }
:where(.ui-ckp :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ckp {
  --ui-ckp-surface: var(--jk-surface, #ffffff);
  --ui-ckp-border: var(--jk-line-strong, #e4e4e7);
  --ui-ckp-ink: var(--jk-ink, #18181b);
  --ui-ckp-muted: var(--jk-sub, #71717a);
  --ui-ckp-blue: var(--jk-blue, #2563eb);
  --ui-ckp-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ckp {
  --ui-ckp-surface: var(--jk-surface, #18181b);
  --ui-ckp-border: var(--jk-line-strong, #3f3f46);
  --ui-ckp-ink: var(--jk-ink, #fafafa);
  --ui-ckp-muted: var(--jk-sub, #a1a1aa);
  --ui-ckp-blue: var(--jk-blue, #60a5fa);
  --ui-ckp-red: var(--jk-red-text, #f87171);
}
.ui-ckp{--ui-ckp-accent:var(--ui-ckp-blue);font-family:var(--jk-font, ui-sans-serif, system-ui, sans-serif);background:var(--ui-ckp-surface);border:1px solid var(--ui-ckp-border);border-radius:var(--jk-radius-l, 12px);overflow:hidden}
.ui-ckp__head{display:flex;align-items:baseline;gap:8px;padding:10px 14px;border-bottom:1px solid var(--ui-ckp-border)}
.ui-ckp__title{font-size:13px;font-weight:600;color:var(--ui-ckp-ink)}
.ui-ckp__task{font-size:12px;color:var(--ui-ckp-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ui-ckp__total{margin-left:auto;font-size:12px;color:var(--ui-ckp-muted);font-variant-numeric:tabular-nums;flex-shrink:0}
.ui-ckp__canvas{position:relative;padding:16px 14px;overflow-x:auto}
.ui-ckp__rows{display:grid;grid-auto-columns:210px;gap:14px 32px;position:relative;width:max-content}
.ui-ckp__svg{position:absolute;inset:0;pointer-events:none;overflow:visible}
.ui-ckp__node{position:relative;min-width:0}
.ui-ckp__card{display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border:1px solid var(--ui-ckp-border);border-radius:var(--jk-radius, 10px);background:var(--ui-ckp-surface);position:relative}
.ui-ckp__node--path .ui-ckp__card{border-color:color-mix(in srgb,var(--ui-ckp-accent) 45%,var(--ui-ckp-border))}
.ui-ckp__node--off .ui-ckp__card{opacity:.45}
.ui-ckp__node--off:hover .ui-ckp__card{opacity:.85}
.ui-ckp__node--head .ui-ckp__card{border-color:var(--ui-ckp-accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--ui-ckp-accent) 18%,transparent)}
.ui-ckp__dot{width:16px;height:16px;border-radius:50%;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;margin-top:1px;background:color-mix(in srgb,var(--ui-ckp-ink) 12%,transparent);color:var(--ui-ckp-ink)}
.ui-ckp__node--path .ui-ckp__dot{background:var(--ui-ckp-accent);color:var(--ui-ckp-surface)}
.ui-ckp__dot--failed{background:var(--ui-ckp-red)!important;color:var(--ui-ckp-surface)!important}
.ui-ckp__dot--running::after{content:"";position:absolute;width:6px;height:6px;border-radius:50%;background:inherit;animation:ui-ckp-pulse 1.4s ease-out infinite}
.ui-ckp__dot{position:relative}
.ui-ckp__body{min-width:0;flex:1}
.ui-ckp__title-row{display:flex;align-items:center;gap:5px;min-width:0}
.ui-ckp__icon{display:inline-flex;flex-shrink:0;color:var(--ui-ckp-muted)}
.ui-ckp__title{font-size:12px;font-weight:500;color:var(--ui-ckp-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ui-ckp__meta{display:flex;flex-wrap:wrap;white-space:nowrap;align-items:center;gap:6px;margin-top:3px;font-size:10.5px;color:var(--ui-ckp-muted);font-variant-numeric:tabular-nums}
.ui-ckp__files{display:inline-flex;align-items:center;gap:3px}
.ui-ckp__tag{font-size:9px;letter-spacing:.04em;text-transform:uppercase;border:1px solid var(--ui-ckp-border);border-radius:4px;padding:0 4px}
.ui-ckp__tag--head{color:var(--ui-ckp-accent);border-color:color-mix(in srgb,var(--ui-ckp-accent) 45%,var(--ui-ckp-border))}
.ui-ckp__node[data-status="running"] .ui-ckp__card{animation:ui-ckp-shimmer 1.8s linear infinite;background:linear-gradient(100deg,transparent 30%,color-mix(in srgb,var(--ui-ckp-accent) 8%,transparent) 50%,transparent 70%);background-size:200% 100%}
.ui-ckp .ui-ckp__rewind{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:var(--jk-radius-xs, 6px);border:1px solid var(--ui-ckp-border);background:var(--ui-ckp-surface);color:var(--ui-ckp-muted);cursor:pointer;opacity:0;flex-shrink:0;transition:opacity .15s}
.ui-ckp .ui-ckp__node:hover .ui-ckp__rewind,.ui-ckp .ui-ckp__rewind:focus-visible{opacity:1}
@media (hover:none){.ui-ckp .ui-ckp__rewind{opacity:1}}
.ui-ckp .ui-ckp__rewind:hover{color:var(--ui-ckp-accent);border-color:color-mix(in srgb,var(--ui-ckp-accent) 45%,var(--ui-ckp-border))}
@keyframes ui-ckp-pulse{0%{transform:scale(1);opacity:.7}100%{transform:scale(2.4);opacity:0}}
@keyframes ui-ckp-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.ui-ckp__dot--running::after,.ui-ckp__node[data-status="running"] .ui-ckp__card{animation:none}}
`;

export function AgentCheckpoints({
  checkpoints,
  head,
  onRewind,
  task,
  formatTime = defaultFormatTime,
  formatCost = defaultFormatCost,
  labels,
  className,
}: AgentCheckpointsProps) {
  const text = { ...LABELS, ...labels };
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<string, HTMLDivElement | null>());

  const nodes = useMemo<Node[]>(() => {
    const placed = new Map<string, Node>();
    const continued = new Set<string | undefined>();
    let lanes = 0;
    for (const cp of checkpoints) {
      const parent = cp.parent ? placed.get(cp.parent) : undefined;
      const lane = parent && !continued.has(cp.parent) ? parent.lane : lanes++;
      if (parent) continued.add(cp.parent);
      placed.set(cp.id, { cp, lane, depth: parent ? parent.depth + 1 : 0 });
    }
    return [...placed.values()];
  }, [checkpoints]);

  const byId = useMemo(
    () => new Map(checkpoints.map((c) => [c.id, c])),
    [checkpoints]
  );
  const headId = head ?? checkpoints[checkpoints.length - 1]?.id;

  const pathSet = useMemo(() => {
    const set = new Set<string>();
    let cur = headId ? byId.get(headId) : undefined;
    while (cur) {
      set.add(cur.id);
      cur = cur.parent ? byId.get(cur.parent) : undefined;
    }
    return set;
  }, [byId, headId]);

  const geo = useGeometry(nodes, hostRef, nodeRefs);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const node = headId ? nodeRefs.current.get(headId) : undefined;
    if (!canvas || !node) return;
    const view = canvas.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    if (box.right > view.right) canvas.scrollLeft += box.right - view.right + 14;
    else if (box.left < view.left) canvas.scrollLeft -= view.left - box.left + 14;
  }, [headId]);

  const totalCost = useMemo(
    () => checkpoints.reduce((s, c) => s + (c.cost ?? 0), 0),
    [checkpoints]
  );

  return (
    <div className={cn("ui-ckp", className)}>
      <style href="ui-ckp" precedence="default">{CSS}</style>
      <div className="ui-ckp__head">
        <span className="ui-ckp__title">{text.title}</span>
        {task ? <span className="ui-ckp__task">{task}</span> : null}
        <span className="ui-ckp__total">
          {text.count(checkpoints.length)} · {formatCost(totalCost)}
        </span>
      </div>
      <div className="ui-ckp__canvas" ref={canvasRef}>
        <div className="ui-ckp__rows" ref={hostRef}>
          {geo ? (
            <svg className="ui-ckp__svg" width={geo.width} height={geo.height} aria-hidden="true">
              {nodes.map((n) => {
                if (!n.cp.parent) return null;
                const from = geo.points[n.cp.parent];
                const to = geo.points[n.cp.id];
                if (!from || !to) return null;
                const onPath = pathSet.has(n.cp.id);
                const mid = (from.right + to.left) / 2;
                return (
                  <path
                    key={n.cp.id}
                    d={`M ${from.right} ${from.y} C ${mid} ${from.y}, ${mid} ${to.y}, ${to.left} ${to.y}`}
                    fill="none"
                    stroke={onPath ? "var(--ui-ckp-accent)" : "var(--ui-ckp-border)"}
                    strokeWidth={1.5}
                    strokeOpacity={onPath ? 0.9 : 1}
                  />
                );
              })}
            </svg>
          ) : null}
          {nodes.map((n) => (
                <NodeCard
                  key={n.cp.id}
                  node={n}
                  onPath={pathSet.has(n.cp.id)}
                  isHead={n.cp.id === headId}
                  formatTime={formatTime}
                  formatCost={formatCost}
                  onRewind={onRewind}
                  text={text}
                  nodeRef={(el) => nodeRefs.current.set(n.cp.id, el)}
                />
          ))}
        </div>
      </div>
    </div>
  );
}
