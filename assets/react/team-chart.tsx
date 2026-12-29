"use client";

import { Fragment, useMemo, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Users = (props: IconProps) => <Icon {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><path d="M16 3.128a4 4 0 0 1 0 7.744" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type OrgKind = "person" | "agent";

export type OrgStatus = "working" | "waiting" | "idle";

export type OrgTool = { name: string; logo?: ReactNode };

export type OrgNode = {
  id: string;
  kind: OrgKind;
  name: string;
  parent?: string;
  role?: string;
  avatar?: string;
  model?: string;
  logo?: ReactNode;
  tools?: OrgTool[];
  status?: OrgStatus;
  task?: string;
  color?: string;
};

export type OrgEscalation = {
  id: string;
  from: string;
  to?: string;
  label?: string;
};

export interface TeamChartProps {
  /** Nodes of the chart. Agents attach to a person or agent via parent. */
  nodes: OrgNode[];
  /** Escalations waiting on a person. */
  escalations?: OrgEscalation[];
  onApprove?: (escalation: OrgEscalation) => void;
  onReply?: (escalation: OrgEscalation) => void;
  /** Panel title. */
  title?: string;
  labels?: Partial<TeamChartLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type TeamChartLabels = {
  count: (people: number, agents: number) => string;
  working: string;
  waiting: string;
  idle: string;
  approve: string;
  reply: string;
  asks: string;
};

const LABELS: TeamChartLabels = {
  count: (people, agents) => `${people} ${people === 1 ? "person" : "people"} · ${agents} ${agents === 1 ? "agent" : "agents"}`,
  working: "Working",
  waiting: "Waiting",
  idle: "Idle",
  approve: "Approve",
  reply: "Reply",
  asks: "needs an answer",
};

function chainToPerson(byId: Map<string, OrgNode>, startId: string): string[] {
  const chain: string[] = [];
  const seen = new Set<string>();
  let cur = byId.get(startId)?.parent;
  while (cur !== undefined && !seen.has(cur)) {
    seen.add(cur);
    chain.push(cur);
    const n = byId.get(cur);
    if (!n || n.kind === "person") break;
    cur = n.parent;
  }
  return chain;
}

function ToolTiles({ tools }: { tools: OrgTool[] }) {
  const shown = tools.slice(0, 3);
  return (
    <span className="ui-aoc__tools">
      {shown.map((t) => (
        <span key={t.name} className="ui-aoc__tile" title={t.name}>
          {t.logo ?? t.name.charAt(0).toUpperCase()}
        </span>
      ))}
      {tools.length > 3 && (
        <span className="ui-aoc__tile" title={tools.slice(3).map((t) => t.name).join(", ")}>
          +{tools.length - 3}
        </span>
      )}
    </span>
  );
}

const AOC_CSS = `
.ui-aoc, .ui-aoc * { box-sizing: border-box; }
:where(.ui-aoc :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-aoc {
  width: 100%;
  --ui-aoc-surface: var(--jk-surface, #ffffff);
  --ui-aoc-border: var(--jk-line-strong, #e4e4e7);
  --ui-aoc-ink: var(--jk-ink, #18181b);
  --ui-aoc-muted: var(--jk-sub, #71717a);
  --ui-aoc-focus: var(--jk-focus, #2563eb);
  --ui-aoc-blue: var(--jk-blue, #2563eb);
  --ui-aoc-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-aoc-green: var(--jk-green-text, #15803d);
  --ui-aoc-green-fill: var(--jk-green, #0abe3a);
  --ui-aoc-amber: var(--jk-warm-text, #b45309);
  --ui-aoc-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-aoc-amber-fill: var(--jk-yellow, #f9b000);
  --ui-aoc-hot: var(--jk-p-fffcf2, #fffcf2);
  --ui-aoc-primary: var(--jk-primary, #18181b);
  --ui-aoc-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-aoc {
  --ui-aoc-surface: var(--jk-surface, #18181b);
  --ui-aoc-border: var(--jk-line-strong, #3f3f46);
  --ui-aoc-ink: var(--jk-ink, #fafafa);
  --ui-aoc-muted: var(--jk-sub, #a1a1aa);
  --ui-aoc-focus: var(--jk-focus, #60a5fa);
  --ui-aoc-blue: var(--jk-blue, #60a5fa);
  --ui-aoc-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-aoc-green: var(--jk-green-text, #4ade80);
  --ui-aoc-green-fill: var(--jk-green, #0abe3a);
  --ui-aoc-amber: var(--jk-warm-text, #fbbf24);
  --ui-aoc-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-aoc-amber-fill: var(--jk-yellow, #f9b000);
  --ui-aoc-hot: var(--jk-p-fffcf2, #23211a);
  --ui-aoc-primary: var(--jk-primary, #fafafa);
  --ui-aoc-on-primary: var(--jk-on-primary, #18181b);
}
.ui-aoc {
  border: 1px solid var(--ui-aoc-border);
  border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-aoc-surface);
  color: var(--ui-aoc-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ui-aoc__titlebar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-aoc-border);
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
}
.ui-aoc__titlebar svg { color: var(--ui-aoc-muted); }
.ui-aoc__count {
  margin-left: auto;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 500;
  color: var(--ui-aoc-muted);
}
.ui-aoc__scroll {
  overflow: auto;
  padding: 24px 12px 28px;
}
.ui-aoc__tree {
  display: flex;
  justify-content: center;
  gap: 32px;
  width: max-content;
  min-width: 100%;
}
.ui-aoc__row {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.ui-aoc__branch {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.ui-aoc__kids {
  display: flex;
  gap: 14px;
  padding-top: 22px;
  position: relative;
}
.ui-aoc__kids::before {
  content: "";
  position: absolute;
  top: 0;
  left: 50%;
  width: 1px;
  height: 22px;
  background: var(--ui-aoc-border);
}
.ui-aoc__kid {
  position: relative;
  padding-top: 22px;
}
.ui-aoc__kid::before {
  content: "";
  position: absolute;
  top: 0;
  left: 50%;
  width: 1px;
  height: 22px;
  background: var(--ui-aoc-border);
}
.ui-aoc__kid::after {
  content: "";
  position: absolute;
  top: 0;
  left: -9px;
  right: -9px;
  height: 1px;
  background: var(--ui-aoc-border);
}
.ui-aoc__kid:first-child::after { left: 50%; }
.ui-aoc__kid:last-child::after { right: 50%; }
.ui-aoc__kid:only-child::after { display: none; }
.ui-aoc__card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 176px;
  padding: 7px 10px;
  border: 1px solid var(--ui-aoc-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-aoc-surface);
  text-align: left;
  font-family: inherit;
  color: inherit;
}
.ui-aoc__card--person {  }
.ui-aoc__card--agent {  }
.ui-aoc__card--hot {
  border-color: var(--ui-aoc-amber-fill);
  box-shadow: none; background: var(--ui-aoc-hot);
}
.ui-aoc__top { display: flex; align-items: center; gap: 6px; }
.ui-aoc__av {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex: none;
  overflow: hidden;
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-aoc-blue-tint);
  color: var(--ui-aoc-blue);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
}
.ui-aoc__av img { width: 100%; height: 100%; object-fit: cover; }
.ui-aoc__av--agent { border-radius: var(--jk-radius-s, 8px); }
.ui-aoc__id { display: flex; flex-direction: column; min-width: 0; }
.ui-aoc__name {
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-aoc__role {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-aoc-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-aoc__model {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-aoc-muted);
}
.ui-aoc__modelmark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  border-radius: 4px;
  background: var(--ui-aoc-blue-tint);
  color: var(--ui-aoc-blue);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 700;
}
.ui-aoc__task {
  font-size: var(--jk-text-caption, 11px);
  line-height: 1.4;
  color: var(--ui-aoc-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ui-aoc__foot {
  display: flex;
  align-items: center;
  gap: 5px;
}
.ui-aoc__tools { display: inline-flex; gap: 3px; }
.ui-aoc__tile {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border: 1px solid var(--ui-aoc-border);
  border-radius: 5px;
  background: var(--ui-aoc-surface);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-aoc-muted);
}
.ui-aoc__status {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-aoc-muted);
}
.ui-aoc__dot {
  width: 6px;
  height: 6px;
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-aoc-muted);
}
.ui-aoc__status--working { color: var(--ui-aoc-green); }
.ui-aoc__status--working .ui-aoc__dot {
  background: var(--ui-aoc-green-fill);
  animation: ui-aoc-pulse 1.6s ease-in-out infinite;
}
.ui-aoc__status--waiting { color: var(--ui-aoc-amber); }
.ui-aoc__status--waiting .ui-aoc__dot { background: var(--ui-aoc-amber-fill); }
@keyframes ui-aoc-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-aoc__status--working .ui-aoc__dot { animation: none; }
}
.ui-aoc__ask { font-size: var(--jk-text-caption, 11px); line-height: 1.4; padding-top: 6px; border-top: 1px solid var(--ui-aoc-border); overflow-wrap: anywhere; }
.ui-aoc__askfrom { font-weight: 600; }
.ui-aoc__acts { display: flex; gap: 5px; }
.ui-aoc .ui-aoc__act {
  flex: 1;
  min-height: 24px; padding: 0 8px;
  border: 1px solid var(--ui-aoc-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-aoc-surface);
  font-family: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-aoc-ink);
  cursor: pointer;
}
.ui-aoc .ui-aoc__act--approve {
  border-color: var(--ui-aoc-primary);
  background: var(--ui-aoc-primary);
  color: var(--ui-aoc-on-primary);
}
.ui-aoc__scroll:focus-visible { outline: 2px solid var(--ui-aoc-focus); outline-offset: -2px; }
.ui-aoc .ui-aoc__act:focus-visible {
  outline: 2px solid var(--ui-aoc-focus);
  outline-offset: 1px;
}
`;

function OrgCard({
  node,
  hot,
  asking,
  escalations,
  nameOf,
  onApprove,
  onReply,
  words,
}: {
  node: OrgNode;
  hot: boolean;
  asking: boolean;
  escalations: OrgEscalation[];
  nameOf: (id: string) => string;
  onApprove?: (escalation: OrgEscalation) => void;
  onReply?: (escalation: OrgEscalation) => void;
  words: TeamChartLabels;
}) {
  const status: OrgStatus | undefined =
    node.status ?? (node.kind === "agent" ? (asking ? "waiting" : "idle") : undefined);
  const initial = node.name.charAt(0).toUpperCase();
  return (
    <div
      className={cn(
        "ui-aoc__card",
        node.kind === "person" ? "ui-aoc__card--person" : "ui-aoc__card--agent",
        hot && "ui-aoc__card--hot",
      )}
      style={node.color !== undefined ? { borderLeftColor: node.color } : undefined}
    >
      {hot && <span className="ui-aoc__strip" aria-hidden />}
      <span className="ui-aoc__top">
        <span className={cn("ui-aoc__av", node.kind === "agent" && "ui-aoc__av--agent")}>
          {node.avatar !== undefined ? (
            <img src={node.avatar} alt="" loading="lazy" />
          ) : (
            initial
          )}
        </span>
        <span className="ui-aoc__id">
          <span className="ui-aoc__name">{node.name}</span>
          {node.role !== undefined && (
            <span className="ui-aoc__role">{node.role}</span>
          )}
          {node.kind === "agent" && node.model !== undefined && (
            <span className="ui-aoc__model">
              <span className="ui-aoc__modelmark">
                {node.logo ?? initial}
              </span>
              {node.model}
            </span>
          )}
        </span>
      </span>
      {node.task !== undefined && (
        <span className="ui-aoc__task">{node.task}</span>
      )}
      <span className="ui-aoc__foot">
        {node.tools !== undefined && node.tools.length > 0 && (
          <ToolTiles tools={node.tools} />
        )}
        {status !== undefined && (
          <span className={cn("ui-aoc__status", `ui-aoc__status--${status}`)}>
            <span className="ui-aoc__dot" aria-hidden />
            {words[status]}
          </span>
        )}
      </span>
      {escalations.map((esc) => (
        <Fragment key={esc.id}>
          <span className="ui-aoc__ask">
            <span className="ui-aoc__askfrom">{nameOf(esc.from)}</span> {esc.label ?? words.asks}
          </span>
          {(onApprove || onReply) && (
            <span className="ui-aoc__acts">
              {onApprove && (
                <button type="button" className="ui-aoc__act ui-aoc__act--approve" onClick={() => onApprove(esc)}>
                  {words.approve}
                </button>
              )}
              {onReply && (
                <button type="button" className="ui-aoc__act" onClick={() => onReply(esc)}>
                  {words.reply}
                </button>
              )}
            </span>
          )}
        </Fragment>
      ))}
    </div>
  );
}

type Branch = { node: OrgNode; kids: Branch[] };

/** A parent loop has no root of its own, so its first node starts a tree. */
function buildTree(nodes: OrgNode[], byId: Map<string, OrgNode>): Branch[] {
  const placed = new Set<string>();
  const grow = (node: OrgNode): Branch => {
    placed.add(node.id);
    return { node, kids: nodes.filter((n) => n.parent === node.id && !placed.has(n.id)).map(grow) };
  };
  const roots = nodes.filter((n) => n.parent === undefined || !byId.has(n.parent)).map(grow);
  for (const n of nodes) if (!placed.has(n.id)) roots.push(grow(n));
  return roots;
}

export function TeamChart({
  nodes,
  escalations = [],
  onApprove,
  onReply,
  title = "Org chart",
  labels,
  className,
}: TeamChartProps) {
  const words = { ...LABELS, ...labels };
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const roots = useMemo(() => buildTree(nodes, byId), [nodes, byId]);
  const { hotIds, askers, byTarget } = useMemo(() => {
    const hot = new Set<string>();
    const from = new Set<string>();
    const target = new Map<string, OrgEscalation[]>();
    for (const esc of escalations) {
      const chain = chainToPerson(byId, esc.from);
      const to = esc.to ?? chain.find((id) => byId.get(id)?.kind === "person") ?? esc.from;
      const end = chain.indexOf(to);
      for (const id of end < 0 ? [to] : chain.slice(0, end + 1)) hot.add(id);
      hot.add(esc.from);
      from.add(esc.from);
      target.set(to, [...(target.get(to) ?? []), esc]);
    }
    return { hotIds: hot, askers: from, byTarget: target };
  }, [escalations, byId]);
  const agentCount = nodes.filter((n) => n.kind === "agent").length;

  const branch = ({ node, kids }: Branch): ReactNode => (
    <div className="ui-aoc__branch">
      <OrgCard
        node={node}
        hot={hotIds.has(node.id)}
        asking={askers.has(node.id)}
        escalations={byTarget.get(node.id) ?? []}
        nameOf={(id) => byId.get(id)?.name ?? id}
        onApprove={onApprove}
        onReply={onReply}
        words={words}
      />
      {kids.length > 0 && (
        <div className="ui-aoc__kids">
          {kids.map((kid) => (
            <div key={kid.node.id} className="ui-aoc__kid">
              {branch(kid)}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className={cn("ui-aoc", className)}>
      <style href="ui-aoc" precedence="default">
        {AOC_CSS}
      </style>
      <div className="ui-aoc__titlebar">
        <Users size={14} aria-hidden />
        <span>{title}</span>
        <span className="ui-aoc__count">{words.count(nodes.length - agentCount, agentCount)}</span>
      </div>
      <div className="ui-aoc__scroll" tabIndex={0} role="group" aria-label={title}>
        <div className="ui-aoc__tree">
          {roots.map((root) => (
            <Fragment key={root.node.id}>{branch(root)}</Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
