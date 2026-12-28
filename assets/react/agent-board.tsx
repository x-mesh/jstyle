"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type BoardTone =
  | "orange"
  | "blue"
  | "teal"
  | "purple"
  | "pink"
  | "green"
  | "amber"
  | "slate";

export type BoardAgent = {
  id: string;
  name: string;
  logo?: ReactNode;
  tone?: BoardTone;
  status?: "active" | "idle";
};

export type BoardLead = {
  id: string;
  name: string;
  logo?: ReactNode;
  tone?: BoardTone;
  /** Ids of the agents this lead hands work to. */
  agents: string[];
};

export type BoardProject = {
  id: string;
  name: string;
  source?: { name: string; logo?: ReactNode };
  /** Turns the card red with a Needs-you chip and a Review button. */
  needs?: { agent?: string; text?: string };
};

export type BoardOutput = { id: string; name: string; icon?: ReactNode };

export type BoardDestination = {
  id: string;
  name: string;
  icon?: ReactNode;
  /** Id of the output this destination receives from. */
  from: string;
};

export type BoardUpdate = {
  id: string;
  agent: string;
  project: string;
  text: string;
  output?: string;
  ref?: string;
};

export type BoardOpen = { kind: "agent" | "project" | "output"; id: string };

/** Every text the component writes itself. */
export type AgentBoardLabels = {
  title: string;
  needsYou: string;
  review: string;
  active: string;
  updates: (n: number) => string;
};

const LABELS: AgentBoardLabels = {
  title: "Agent board",
  needsYou: "Needs you",
  review: "Review",
  active: "Active",
  updates: (n) => `${n} updates`,
};

const TONES: Record<BoardTone, string> = {
  orange: "#ea580c",
  blue: "#2563eb",
  teal: "#0d9488",
  purple: "#7c3aed",
  pink: "#db2777",
  green: "#16a34a",
  amber: "#d97706",
  slate: "#64748b",
};

type CardKind = "lead" | "agent" | "project" | "output" | "destination";

type CardProps = {
  id: string;
  kind: CardKind;
  name: string;
  logo?: ReactNode;
  tone?: BoardTone;
  status?: BoardAgent["status"];
  source?: BoardProject["source"];
  needs?: BoardProject["needs"];
  count: number;
  maxCount: number;
  faded: boolean;
  interactive: boolean;
  onActivate: (open: BoardOpen) => void;
  onHover: (id: string | null) => void;
  onReview?: () => void;
  text: AgentBoardLabels;
};

function Card({
  id,
  kind,
  name,
  logo,
  tone,
  status,
  source,
  needs,
  count,
  maxCount,
  faded,
  interactive,
  onActivate,
  onHover,
  onReview,
  text,
}: CardProps) {
  const accent = TONES[tone ?? "slate"];
  const openable = interactive && kind !== "lead" && kind !== "destination";
  return (
    <li className={cn("ui-ab__cell", needs && "ui-ab__cell--needs")}>
      <div
        className={cn("ui-ab__card", faded && "ui-ab__card--faded", needs && "ui-ab__card--needs")}
        style={{ "--ui-ab-tone": accent } as React.CSSProperties}
        data-ab-id={id}
        tabIndex={openable ? 0 : undefined}
        role={openable ? "button" : undefined}
        onMouseEnter={() => onHover(id)}
        onMouseLeave={() => onHover(null)}
        onFocus={() => onHover(id)}
        onBlur={() => onHover(null)}
        onKeyDown={
          openable
            ? (e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onActivate({ kind: kind as BoardOpen["kind"], id });
                }
              }
            : undefined
        }
        onClick={
          openable
            ? () => onActivate({ kind: kind as BoardOpen["kind"], id })
            : undefined
        }
      >
        <span className="ui-ab__mark" style={{ color: logo ? undefined : accent }}>
          {logo ?? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="4" y="4" width="7" height="7" rx="1.5" />
              <rect x="13" y="4" width="7" height="7" rx="1.5" opacity="0.55" />
              <rect x="4" y="13" width="7" height="7" rx="1.5" opacity="0.55" />
              <rect x="13" y="13" width="7" height="7" rx="1.5" />
            </svg>
          )}
          {status === "active" ? <span className="ui-ab__status" role="img" aria-label={text.active} title={text.active} /> : null}
        </span>
        <span className="ui-ab__name">{name}</span>
        {source ? (
          <span className="ui-ab__source">
            {source.logo}
            {source.name}
          </span>
        ) : null}
        {count > 0 ? (
          <span className="ui-ab__count" role="img" aria-label={text.updates(count)} title={text.updates(count)}>
            {count}
          </span>
        ) : null}
        {kind !== "lead" && kind !== "destination" ? (
          <span className="ui-ab__bar" aria-hidden="true">
            <span
              className="ui-ab__bar-fill"
              style={{ width: maxCount ? `${(count / maxCount) * 100}%` : "0%" }}
            />
          </span>
        ) : null}
        {needs ? (
          <span className="ui-ab__needs">
            <span className="ui-ab__needs-chip">
              {needs.text ?? text.needsYou}
              {needs.agent ? <span className="ui-ab__needs-who"> · {needs.agent}</span> : null}
            </span>
            {onReview ? (
              <button
                type="button"
                className="ui-ab__review"
                onClick={(e) => {
                  e.stopPropagation();
                  onReview();
                }}
              >
                {text.review}
              </button>
            ) : null}
          </span>
        ) : null}
      </div>
    </li>
  );
}

export type AgentBoardProps = {
  agents: BoardAgent[];
  projects: BoardProject[];
  outputs?: BoardOutput[];
  leads?: BoardLead[];
  destinations?: BoardDestination[];
  /** Oldest first; they draw the lines, fill the counts and the bars. */
  updates: BoardUpdate[];
  onReview?: (project: BoardProject) => void;
  /** Set makes the cards buttons. */
  onOpen?: (open: BoardOpen) => void;
  /** Id whose lines and joined cards stay; everything else fades. */
  highlight?: string | null;
  onHighlight?: (id: string | null) => void;
  labels?: Partial<AgentBoardLabels>;
  className?: string;
};

type Pt = { x: number; y: number; w: number; h: number };

export function AgentBoard({
  agents,
  projects,
  outputs,
  leads,
  destinations,
  updates,
  onReview,
  onOpen,
  highlight,
  onHighlight,
  labels,
  className,
}: AgentBoardProps) {
  const text = { ...LABELS, ...labels };
  const canvasRef = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<Record<string, Pt>>({});
  const [inner, setInner] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const measure = () => {
      const base = el.getBoundingClientRect();
      const next: Record<string, Pt> = {};
      for (const node of el.querySelectorAll<HTMLElement>("[data-ab-id]")) {
        const id = node.dataset.abId;
        if (!id) continue;
        const r = node.getBoundingClientRect();
        next[id] = { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
      }
      setRects(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [agents, projects, outputs, leads, destinations, updates]);

  const active = highlight ?? inner;
  const hover = (id: string | null) => {
    setInner(id);
    onHighlight?.(id);
  };

  const counts = new Map<string, number>();
  const bump = (id?: string) => {
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
  };
  for (const u of updates) {
    bump(u.agent);
    bump(u.project);
    bump(u.output);
  }
  const maxCount = Math.max(1, ...counts.values());

  const connected = (id: string) => {
    const set = new Set([id]);
    for (const lead of leads ?? []) {
      if (lead.id === id) lead.agents.forEach((a) => set.add(a));
      if (lead.agents.includes(id)) set.add(lead.id);
    }
    for (const u of updates) {
      if (u.agent === id || u.project === id || u.output === id) {
        set.add(u.agent);
        set.add(u.project);
        if (u.output) set.add(u.output);
      }
    }
    for (const d of destinations ?? []) {
      if (d.id === id) set.add(d.from);
      if (d.from === id) set.add(d.id);
    }
    return set;
  };
  const keep = active ? connected(active) : null;

  const path = (a: Pt, b: Pt) => {
    const x1 = a.x + a.w / 2;
    const y1 = a.y + a.h;
    const x2 = b.x + b.w / 2;
    const y2 = b.y;
    const dy = Math.max(22, (y2 - y1) / 2);
    return `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
  };

  const lines: {
    key: string;
    d: string;
    color: string;
    spark: boolean;
    from: string;
    to: string;
  }[] = [];
  const agentTone = new Map(agents.map((a) => [a.id, TONES[a.tone ?? "slate"]] as const));
  for (const lead of leads ?? [])
    for (const aId of lead.agents) {
      const a = rects[lead.id];
      const b = rects[aId];
      if (a && b)
        lines.push({
          key: `l:${lead.id}:${aId}`,
          d: path(a, b),
          color: TONES[lead.tone ?? "slate"],
          spark: false,
          from: lead.id,
          to: aId,
        });
    }
  for (const u of updates) {
    const a = rects[u.agent];
    const b = rects[u.project];
    if (a && b)
      lines.push({
        key: `a:${u.id}`,
        d: path(a, b),
        color: agentTone.get(u.agent) ?? "#64748b",
        spark: true,
        from: u.agent,
        to: u.project,
      });
    if (u.output) {
      const c = rects[u.output];
      if (b && c)
        lines.push({
          key: `o:${u.id}`,
          d: path(b, c),
          color: "#a8a29e",
          spark: false,
          from: u.project,
          to: u.output,
        });
    }
  }
  for (const d of destinations ?? []) {
    const a = rects[d.from];
    const b = rects[d.id];
    if (a && b)
      lines.push({
        key: `d:${d.id}`,
        d: path(a, b),
        color: "#a8a29e",
        spark: false,
        from: d.from,
        to: d.id,
      });
  }

  const activate = (open: BoardOpen) => onOpen?.(open);
  const renderRow = (items: CardProps[]) => (
    <ul className="ui-ab__row">
      {items.map((p) => (
        <Card
          key={`${p.kind}:${p.id}`}
          {...p}
          faded={keep !== null && !keep.has(p.id)}
          onActivate={activate}
          onHover={hover}
        />
      ))}
    </ul>
  );

  const leadCards: CardProps[] = (leads ?? []).map((l) => ({
    id: l.id,
    kind: "lead",
    name: l.name,
    logo: l.logo,
    tone: l.tone,
    count: 0,
    maxCount,
    faded: false,
    interactive: false,
    onActivate: activate,
    onHover: hover,
    text,
  }));
  const agentCards: CardProps[] = agents.map((a) => ({
    id: a.id,
    kind: "agent",
    name: a.name,
    logo: a.logo,
    tone: a.tone,
    status: a.status,
    count: counts.get(a.id) ?? 0,
    maxCount,
    faded: false,
    interactive: !!onOpen,
    onActivate: activate,
    onHover: hover,
    text,
  }));
  const projectCards: CardProps[] = projects.map((p) => ({
    id: p.id,
    kind: "project",
    name: p.name,
    source: p.source,
    needs: p.needs && { ...p.needs, agent: agents.find((a) => a.id === p.needs?.agent)?.name ?? p.needs.agent },
    count: counts.get(p.id) ?? 0,
    maxCount,
    faded: false,
    interactive: !!onOpen,
    onActivate: activate,
    onHover: hover,
    text,
    onReview: p.needs && onReview ? () => onReview(p) : undefined,
  }));
  const outputCards: CardProps[] = (outputs ?? []).map((o) => ({
    id: o.id,
    kind: "output",
    name: o.name,
    logo: o.icon,
    count: counts.get(o.id) ?? 0,
    maxCount,
    faded: false,
    interactive: !!onOpen,
    onActivate: activate,
    onHover: hover,
    text,
  }));
  const destinationCards: CardProps[] = (destinations ?? []).map((d) => ({
    id: d.id,
    kind: "destination",
    name: d.name,
    logo: d.icon,
    count: 0,
    maxCount,
    faded: false,
    interactive: false,
    onActivate: activate,
    onHover: hover,
    text,
  }));

  return (
    <div className={cn("ui-ab", className)} role="group" aria-label={text.title}>
      <Style />
      <div className="ui-ab__canvas" ref={canvasRef}>
      <svg className="ui-ab__lines" aria-hidden="true">
        {lines.map((l) => (
          <path
            key={l.key}
            d={l.d}
            stroke={l.color}
            className={cn(
              "ui-ab__line",
              l.spark && "ui-ab__line--spark",
              keep !== null && !(keep.has(l.from) && keep.has(l.to)) && "ui-ab__line--faded"
            )}
          />
        ))}
      </svg>
      {leadCards.length > 0 ? renderRow(leadCards) : null}
      {renderRow(agentCards)}
      {renderRow(projectCards)}
      {outputCards.length > 0 ? renderRow(outputCards) : null}
      {destinationCards.length > 0 ? renderRow(destinationCards) : null}
      </div>
    </div>
  );
}

const CSS = `
.ui-ab, .ui-ab * { box-sizing: border-box; }
:where(.ui-ab :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ab {
  --ui-ab-surface: var(--jk-surface, #ffffff);
  --ui-ab-border: var(--jk-line-strong, #e4e4e7);
  --ui-ab-ink: var(--jk-ink, #18181b);
  --ui-ab-muted: var(--jk-sub, #71717a);
  --ui-ab-focus: var(--jk-focus, #2563eb);
  --ui-ab-green: var(--jk-green-text, #15803d);
  --ui-ab-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ab {
  --ui-ab-surface: var(--jk-surface, #18181b);
  --ui-ab-border: var(--jk-line-strong, #3f3f46);
  --ui-ab-ink: var(--jk-ink, #fafafa);
  --ui-ab-muted: var(--jk-sub, #a1a1aa);
  --ui-ab-focus: var(--jk-focus, #60a5fa);
  --ui-ab-green: var(--jk-green-text, #4ade80);
  --ui-ab-red: var(--jk-red-text, #f87171);
}
.ui-ab {
  overflow-x: auto;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-ab-ink);
}
.ui-ab__canvas {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 64px;
  min-width: 560px;
  padding: 4px;
}
.ui-ab__lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}
.ui-ab__line {
  fill: none;
  stroke-width: 1.5;
  opacity: 0.45;
  transition: opacity 0.2s ease;
}
.ui-ab__line--spark {
  stroke-dasharray: 4 6;
  animation: ui-ab-dash 0.9s linear infinite;
}
.ui-ab__line--faded {
  opacity: 0.08;
}
@keyframes ui-ab-dash {
  to {
    stroke-dashoffset: -20;
  }
}
.ui-ab__row {
  position: relative;
  z-index: 1;
  display: flex;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ui-ab__cell {
  flex: 1;
  min-width: 0;
}
.ui-ab__card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 12px 11px;
  border: 1px solid var(--ui-ab-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-ab-surface);
  transition: opacity 0.2s ease, border-color 0.15s ease, box-shadow 0.15s ease;
}
.ui-ab__card[role="button"] {
  cursor: pointer;
}
.ui-ab__card[role="button"]:hover {
  border-color: color-mix(in oklab, var(--ui-ab-tone) 45%, var(--ui-ab-border));
  box-shadow: 0 2px 8px rgb(0 0 0 / 0.06);
}
.ui-ab__card[role="button"]:focus-visible {
  outline: 2px solid var(--ui-ab-focus);
  outline-offset: 2px;
}
.ui-ab__card--faded {
  opacity: 0.25;
}
.ui-ab__card--needs {
  border-color: color-mix(in oklab, var(--ui-ab-red) 55%, var(--ui-ab-border));
  background: color-mix(in oklab, var(--ui-ab-red) 5%, var(--ui-ab-surface));
}
.ui-ab__mark {
  position: relative;
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
}
.ui-ab__status {
  position: absolute;
  right: -5px;
  bottom: -3px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ui-ab-green);
  box-shadow: 0 0 0 2px var(--ui-ab-surface);
}
.ui-ab__name {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-ab__source {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--ui-ab-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-ab__count {
  position: absolute;
  top: 8px;
  right: 8px;
  min-width: 17px;
  padding: 0 4px;
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-ab-muted);
  color: var(--ui-ab-surface);
  font-size: 10px;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
}
.ui-ab__bar {
  margin-top: 4px;
  height: 3px;
  border-radius: 2px;
  background: var(--ui-ab-border);
  overflow: hidden;
}
.ui-ab__bar-fill {
  display: block;
  height: 100%;
  border-radius: 2px;
  background: var(--ui-ab-tone);
  transition: width 0.4s ease;
}
.ui-ab__needs {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
}
.ui-ab__needs-chip {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--ui-ab-red);
}
.ui-ab__needs-who {
  font-weight: 500;
  color: var(--ui-ab-muted);
}
.ui-ab .ui-ab__review {
  padding: 3px 9px;
  border: 1px solid var(--ui-ab-red);
  border-radius: var(--jk-radius-xs, 6px);
  background: transparent;
  color: var(--ui-ab-red);
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}
.ui-ab .ui-ab__review:hover {
  background: var(--ui-ab-red);
  color: var(--ui-ab-surface);
}
.ui-ab .ui-ab__review:focus-visible {
  outline: 2px solid var(--ui-ab-focus);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .ui-ab__line--spark {
    animation: none;
  }
  .ui-ab__bar-fill {
    transition: none;
  }
}
`;

function Style() {
  return <style href="ui-agent-board" precedence="default">{CSS}</style>;
}
