"use client";

import { useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";
// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Circle = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /></Icon>;
const FileText = (props: IconProps) => <Icon {...props}><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></Icon>;
const Globe = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></Icon>;
const Lightbulb = (props: IconProps) => <Icon {...props}><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" /><path d="M9 18h6" /><path d="M10 22h4" /></Icon>;
const Split = (props: IconProps) => <Icon {...props}><path d="M16 3h5v5" /><path d="M8 3H3v5" /><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3" /><path d="m15 9 6-6" /></Icon>;
const StickyNote = (props: IconProps) => <Icon {...props}><path d="M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z" /><path d="M15 3v5a1 1 0 0 0 1 1h5" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type HandoffAgent = {
  id: string;
  name: string;
  model?: string;
  /** The agent's logo; falls back to its initials. */
  avatar?: ReactNode;
  description?: string;
};

export type HandoffItemKind = "file" | "source" | "fact" | "decision" | "note";

export type HandoffItem = {
  id: string;
  label: string;
  kind?: HandoffItemKind;
  /** Dropped on the way — struck through, with why under it. */
  lost?: boolean;
  why?: string;
};

export type Handoff = {
  id: string;
  from: string;
  to: string;
  /** The task title this handoff carries — tasks refer to it for the logo and status. */
  task: string;
  items: HandoffItem[];
};

export type HandoffTaskStatus = "todo" | "working" | "done" | "warning";

export type HandoffTask = {
  id: string;
  title: string;
  logo?: ReactNode;
  status: HandoffTaskStatus;
  /** The agent it is with right now. */
  agent?: string;
  note?: string;
};

/** Every text the component writes itself. */
export type HandoverCheckLabels = {
  states: Record<HandoffTaskStatus, string>;
  upNext: string;
  addBack: string;
};

const LABELS: HandoverCheckLabels = {
  states: { todo: "To do", working: "Working", done: "Done", warning: "Needs attention" },
  upNext: "Up next",
  addBack: "Add back",
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

const KIND_ICON: Record<HandoffItemKind, typeof Circle> = {
  file: FileText,
  source: Globe,
  fact: Lightbulb,
  decision: Split,
  note: StickyNote,
};

function ItemIcon({ kind }: { kind: HandoffItemKind }) {
  const Icon = KIND_ICON[kind] ?? Circle;
  return <Icon />;
}

function TaskDot({ status, text }: { status: HandoffTaskStatus; text: HandoverCheckLabels }) {
  return <span className={cn("ui-ah__dot", `ui-ah__dot--${status}`)} role="img" title={text.states[status]} aria-label={text.states[status]} />;
}

function AgentAvatar({ agent, size }: { agent: HandoffAgent; size: number }) {
  if (agent.avatar) {
    return (
      <span className="ui-ah__avatar" style={{ width: size, height: size, fontSize: size * 0.42 }}>
        {agent.avatar}
      </span>
    );
  }
  return (
    <span className="ui-ah__avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initials(agent.name)}
    </span>
  );
}

function resolveTask(handoff: Handoff, tasks: HandoffTask[]) {
  return tasks.find((task) => task.title === handoff.task);
}

type HandoffCardProps = {
  text: HandoverCheckLabels;
  handoff: Handoff;
  agents: HandoffAgent[];
  tasks: HandoffTask[];
  flash: boolean;
  canDrag: boolean;
  onRestore?: (handoff: Handoff, item: HandoffItem) => void;
  onDragStart: (event: React.DragEvent) => void;
  onDragEnd: () => void;
};

function HandoffCard({ text, handoff, agents, tasks, flash, canDrag, onRestore, onDragStart, onDragEnd }: HandoffCardProps) {
  const task = resolveTask(handoff, tasks);
  const from = agents.find((agent) => agent.id === handoff.from);
  const to = agents.find((agent) => agent.id === handoff.to);
  return (
    <div
      className={cn("ui-ah__card", canDrag && "ui-ah__card--drag", flash && "ui-ah__card--flash")}
      draggable={canDrag}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <div className="ui-ah__cardhead">
        {task?.logo && <span className="ui-ah__tasklogo">{task.logo}</span>}
        <span className="ui-ah__cardtitle">{handoff.task}</span>
        {task && <TaskDot status={task.status} text={text} />}
      </div>
      <div className="ui-ah__route">
        {from?.name ?? handoff.from} <span className="ui-ah__arrow">→</span> {to?.name ?? handoff.to}
      </div>
      <ul className="ui-ah__items">
        {handoff.items.map((item) => (
          <li
            key={item.id}
            className={cn("ui-ah__item", item.lost && "ui-ah__item--lost")}
          >
            <span className="ui-ah__itemicon">
              <ItemIcon kind={item.kind ?? "note"} />
            </span>
            <span className="ui-ah__itemtext">
              <span className="ui-ah__itemlabel">{item.label}</span>
              {item.lost && item.why && <span className="ui-ah__why">{item.why}</span>}
            </span>
            {item.lost && onRestore && (
              <button type="button" className="ui-ah__addback" onClick={() => onRestore(handoff, item)}>
                {text.addBack}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

const HANDOFF_CSS = `
.ui-ah, .ui-ah * { box-sizing: border-box; }
:where(.ui-ah :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ah {
  width: 100%;
  --ui-ah-surface: var(--jk-surface, #ffffff);
  --ui-ah-soft: var(--jk-fill, #f4f4f5);
  --ui-ah-border: var(--jk-line-strong, #e4e4e7);
  --ui-ah-ink: var(--jk-ink, #18181b);
  --ui-ah-muted: var(--jk-sub, #71717a);
  --ui-ah-blue: var(--jk-blue, #2563eb);
  --ui-ah-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-ah-green: var(--jk-green-text, #15803d);
  --ui-ah-green-fill: var(--jk-green, #0abe3a);
  --ui-ah-amber: var(--jk-warm-text, #b45309);
  --ui-ah-amber-fill: var(--jk-yellow, #f9b000);
  --ui-ah-red: var(--jk-red-text, #c81e1e);
  --ui-ah-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ah {
  --ui-ah-surface: var(--jk-surface, #18181b);
  --ui-ah-soft: var(--jk-fill, #27272a);
  --ui-ah-border: var(--jk-line-strong, #3f3f46);
  --ui-ah-ink: var(--jk-ink, #fafafa);
  --ui-ah-muted: var(--jk-sub, #a1a1aa);
  --ui-ah-blue: var(--jk-blue, #60a5fa);
  --ui-ah-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-ah-green: var(--jk-green-text, #4ade80);
  --ui-ah-green-fill: var(--jk-green, #0abe3a);
  --ui-ah-amber: var(--jk-warm-text, #fbbf24);
  --ui-ah-amber-fill: var(--jk-yellow, #f9b000);
  --ui-ah-red: var(--jk-red-text, #f87171);
  --ui-ah-red-fill: var(--jk-red, #f44712);
}
.ui-ah {
  display: flex;
  gap: 22px;
  overflow-x: auto;
  padding: 4px 2px 7px;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-ah-ink);
}

.ui-ah__col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 196px;
  flex: 1;
  max-width: 260px;
}

.ui-ah__agent {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border: 1px solid var(--ui-ah-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-ah-surface);
  box-shadow: 0 1px 2px rgb(0 0 0 / 5%);
}

.ui-ah__col--drop .ui-ah__agent {
  border-color: var(--ui-ah-blue);
  border-style: dashed;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-ah-blue) 18%, transparent);
}

.ui-ah__avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  overflow: hidden;
  background: color-mix(in srgb, var(--ui-ah-muted) 14%, var(--ui-ah-soft));
  font-weight: 650;
  flex-shrink: 0;
}
.ui-ah__avatar svg, .ui-ah__avatar img { width: 62%; height: 62%; }
.ui-ah__avatar img { width: 100%; height: 100%; object-fit: cover; }

.ui-ah__agentinfo { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.ui-ah__agentinfo b { font-size: var(--jk-text-small, 12.5px); font-weight: 650; }
.ui-ah__model { font-size: var(--jk-text-caption, 11px); color: var(--ui-ah-muted); }

.ui-ah .ui-ah__desc {
  margin: 0;
  padding: 0 4px;
  font-size: var(--jk-text-caption, 11px);
  line-height: 1.4;
  color: var(--ui-ah-muted);
}

.ui-ah__task {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border: 1px solid color-mix(in srgb, var(--ui-ah-border) 70%, transparent);
  border-radius: var(--jk-radius-s, 8px);
  background: color-mix(in srgb, var(--ui-ah-soft) 70%, var(--ui-ah-surface));
  font-size: var(--jk-text-caption, 11px);
}

.ui-ah__tasklogo { display: inline-flex; flex-shrink: 0; }
.ui-ah__tasklogo svg { width: 14px; height: 14px; }
.ui-ah__tasktitle { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 550; }
.ui-ah__note { font-size: var(--jk-text-caption, 11px); color: var(--ui-ah-muted); flex-shrink: 0; }
.ui-ah__uplabel {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--ui-ah-muted);
  flex-shrink: 0;
}

.ui-ah__dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.ui-ah__dot--todo { background: color-mix(in srgb, var(--ui-ah-muted) 45%, transparent); }
.ui-ah__dot--working { background: var(--ui-ah-amber-fill); animation: ui-ah-pulse 1.4s ease-in-out infinite; }
.ui-ah__dot--done { background: var(--ui-ah-green-fill); }
.ui-ah__dot--warning { background: var(--ui-ah-red-fill); }

@keyframes ui-ah-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }

.ui-ah__card {
  border: 1px solid var(--ui-ah-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-ah-surface);
  padding: 6px 9px 7px;
  box-shadow: 0 2px 8px rgb(0 0 0 / 6%);
}
.ui-ah__card--drag { cursor: grab; }
.ui-ah__card--drag:active { cursor: grabbing; }

.ui-ah__card--flash {
  animation: ui-ah-flash 1.5s ease;
}
@keyframes ui-ah-flash {
  0% { border-color: var(--ui-ah-blue); box-shadow: 0 0 0 4px color-mix(in srgb, var(--ui-ah-blue) 22%, transparent); }
  100% { border-color: var(--ui-ah-border); box-shadow: 0 2px 8px rgb(0 0 0 / 6%); }
}

.ui-ah__cardhead { display: flex; align-items: center; gap: 6px; }
.ui-ah__cardtitle { flex: 1; min-width: 0; font-size: var(--jk-text-small, 12.5px); font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.ui-ah__route { margin-top: 3px; font-size: var(--jk-text-caption, 11px); color: var(--ui-ah-muted); }
.ui-ah__arrow { color: var(--ui-ah-blue); }

.ui-ah .ui-ah__items { list-style: none; margin: 8px 0 0; padding: 0 0; display: flex; flex-direction: column; gap: 4px; }
.ui-ah__item { display: flex; align-items: center; gap: 6px; font-size: var(--jk-text-caption, 11px); }
.ui-ah__itemicon { display: inline-flex; color: var(--ui-ah-muted); flex-shrink: 0; }
.ui-ah__itemicon svg { width: 13px; height: 13px; }
.ui-ah__itemtext { flex: 1; min-width: 0; display: grid; }
.ui-ah__why { font-size: var(--jk-text-caption, 11px); line-height: 1.35; color: var(--ui-ah-muted); }
.ui-ah__itemlabel { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-ah__item--lost .ui-ah__itemlabel { text-decoration: line-through; color: var(--ui-ah-muted); }

.ui-ah .ui-ah__addback {
  flex-shrink: 0;
  border: 1px solid color-mix(in srgb, var(--ui-ah-blue) 45%, var(--ui-ah-border));
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-ah-blue-tint);
  color: var(--ui-ah-blue);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  min-height: 24px; padding: 0 8px;
  cursor: pointer;
}
.ui-ah .ui-ah__addback:hover { background: var(--ui-ah-blue-tint); }

@media (prefers-reduced-motion: reduce) {
  .ui-ah__dot--working { animation: none; }
  .ui-ah__card--flash { animation: none; border-color: var(--ui-ah-blue); }
}
`;

export type HandoverCheckProps = {
  /** In relay order — each column shows what the agent is for and the task it's on. */
  agents: HandoffAgent[];
  /** What was handed over — each card lands in its destination's column, latest on top. A new id flashes as it arrives. */
  handoffs: Handoff[];
  /** Every task — handoffs refer to them by title for the logo and where the task is now. */
  tasks: HandoffTask[];
  /** A handoff card was dropped on an agent further down the relay — that task goes to it. Cards only move forward. */
  onAssign?: (task: HandoffTask, agent: HandoffAgent) => void;
  /** Adds "Add back" to a lost item's card — pass it on after all. */
  onRestore?: (handoff: Handoff, item: HandoffItem) => void;
  labels?: Partial<HandoverCheckLabels>;
  className?: string;
};

export function HandoverCheck({ agents, handoffs, tasks, onAssign, onRestore, labels, className }: HandoverCheckProps) {
  const text = { ...LABELS, ...labels };
  const seen = useRef<Set<string> | null>(null);
  if (seen.current === null) seen.current = new Set(handoffs.map((handoff) => handoff.id));
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const dragRef = useRef<Handoff | null>(null);
  const [overAgent, setOverAgent] = useState<string | null>(null);

  useEffect(() => {
    const known = seen.current!;
    const fresh = handoffs.filter((handoff) => !known.has(handoff.id)).map((handoff) => handoff.id);
    if (fresh.length === 0) return;
    seen.current = new Set(handoffs.map((handoff) => handoff.id));
    setFlash((prev) => {
      const next = new Set(prev);
      fresh.forEach((id) => next.add(id));
      return next;
    });
    setTimeout(() => {
      setFlash((prev) => {
        const next = new Set(prev);
        fresh.forEach((id) => next.delete(id));
        return next;
      });
    }, 1600);
  }, [handoffs]);

  const dropAllowed = (agentIndex: number) => {
    const drag = dragRef.current;
    if (!drag || !onAssign) return false;
    const toIndex = agents.findIndex((agent) => agent.id === drag.to);
    return toIndex !== -1 && agentIndex > toIndex;
  };

  const handleDrop = (agent: HandoffAgent) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setOverAgent(null);
    if (!drag || !onAssign) return;
    const task = resolveTask(drag, tasks);
    if (task) onAssign(task, agent);
  };

  return (
    <div className={cn("ui-ah", className)}>
      <style href="ui-ah" precedence="default">
        {HANDOFF_CSS}
      </style>
      {agents.map((agent, index) => {
        const own = tasks.filter((task) => task.agent === agent.id);
        const current = own.find((task) => task.status !== "done") ?? own[0];
        const upNext = index === 0 ? tasks.find((task) => task.status === "todo") : undefined;
        const columnCards = handoffs.filter((handoff) => handoff.to === agent.id).reverse();
        return (
          <div
            key={agent.id}
            className={cn("ui-ah__col", overAgent === agent.id && "ui-ah__col--drop")}
            onDragOver={(event) => {
              if (!dropAllowed(index)) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              if (overAgent !== agent.id) setOverAgent(agent.id);
            }}
            onDragLeave={() => {
              if (overAgent === agent.id) setOverAgent(null);
            }}
            onDrop={(event) => {
              if (!dropAllowed(index)) return;
              event.preventDefault();
              handleDrop(agent);
            }}
          >
            <div className="ui-ah__agent">
              <AgentAvatar agent={agent} size={34} />
              <span className="ui-ah__agentinfo">
                <b>{agent.name}</b>
                {agent.model && <span className="ui-ah__model">{agent.model}</span>}
              </span>
            </div>
            {agent.description && <p className="ui-ah__desc">{agent.description}</p>}
            {current ? (
              <div className="ui-ah__task">
                {current.logo && <span className="ui-ah__tasklogo">{current.logo}</span>}
                <span className="ui-ah__tasktitle">{current.title}</span>
                {current.note && <span className="ui-ah__note">{current.note}</span>}
                <TaskDot status={current.status} text={text} />
              </div>
            ) : upNext ? (
              <div className="ui-ah__task">
                <span className="ui-ah__uplabel">{text.upNext}</span>
                <span className="ui-ah__tasktitle">{upNext.title}</span>
              </div>
            ) : null}
            {columnCards.map((handoff) => (
              <HandoffCard
                key={handoff.id}
                text={text}
                handoff={handoff}
                agents={agents}
                tasks={tasks}
                flash={flash.has(handoff.id)}
                canDrag={onAssign !== undefined && index < agents.length - 1}
                onRestore={onRestore}
                onDragStart={(event) => {
                  dragRef.current = handoff;
                  event.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd={() => {
                  dragRef.current = null;
                  setOverAgent(null);
                }}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}
