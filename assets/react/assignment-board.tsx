"use client";

import { useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** An agent tasks can be handed to. */
export interface DelegateAgent {
  id: string;
  name: string;
  model?: string;
  avatar?: ReactNode;
  /** Minutes left on the task it runs right now — feeds the Busy until time. */
  current?: number;
  /** Cost per minute of work. */
  rate?: number;
}

/** A task to hand off. */
export interface DelegateTask {
  id: string;
  title: string;
  /** Minutes of work. */
  estimate: number;
  tools?: string[];
  /** Assigned agent — undefined means unassigned. */
  agentId?: string;
}

export type DelegateMode = "auto" | "manual";

interface AssignmentBoardProps {
  agents: DelegateAgent[];
  tasks: DelegateTask[];
  onAssign?: (taskId: string, agentId: string | null) => void;
  mode?: DelegateMode;
  defaultMode?: DelegateMode;
  onModeChange?: (mode: DelegateMode) => void;
  suggestion?: { taskId: string; agentId: string } | null;
  now?: number;
  title?: string;
  labels?: Partial<AssignmentBoardLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type AssignmentBoardLabels = {
  title: string;
  auto: string;
  unassigned: string;
  minutes: (n: number) => string;
  cost: (amount: number) => string;
  rate: (cost: string) => string;
  until: (at: number) => string;
  current: string;
  left: (minutes: string) => string;
  running: string;
  suggested: (name: string) => string;
  moveHere: string;
  more: (n: number) => string;
  less: string;
  empty: string;
  tasks: (n: number) => string;
};

const LABELS: AssignmentBoardLabels = {
  title: "Delegate board",
  auto: "Auto route",
  unassigned: "Unassigned",
  minutes: (n) => `${n}m`,
  cost: defaultCost,
  rate: (cost) => `${cost}/m`,
  until: (at) => `until ${fmtUntil(at)}`,
  current: "Current work",
  left: (minutes) => `${minutes} left`,
  running: "running",
  suggested: (name) => `Suggested: ${name}`,
  moveHere: "Move here",
  more: (n) => `+${n} more`,
  less: "Show less",
  empty: "No tasks",
  tasks: (n) => `${n} ${n === 1 ? "task" : "tasks"}`,
};

function defaultCost(amount: number) {
  return `$${amount.toFixed(2)}`;
}

function fmtUntil(ms: number) {
  return new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

const DGB_CSS = `
.ui-dgb, .ui-dgb * { box-sizing: border-box; }
:where(.ui-dgb :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-dgb {
  width: 100%;
  --ui-dgb-surface: var(--jk-surface, #ffffff);
  --ui-dgb-border: var(--jk-line-strong, #e4e4e7);
  --ui-dgb-ink: var(--jk-ink, #18181b);
  --ui-dgb-muted: var(--jk-sub, #71717a);
  --ui-dgb-blue: var(--jk-blue, #2563eb);
  --ui-dgb-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-dgb-blue-soft: var(--jk-p-f5fbff, #f5fbff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-dgb {
  --ui-dgb-surface: var(--jk-surface, #18181b);
  --ui-dgb-border: var(--jk-line-strong, #3f3f46);
  --ui-dgb-ink: var(--jk-ink, #fafafa);
  --ui-dgb-muted: var(--jk-sub, #a1a1aa);
  --ui-dgb-blue: var(--jk-blue, #60a5fa);
  --ui-dgb-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-dgb-blue-soft: var(--jk-p-f5fbff, #202427);
}
.ui-dgb {
  border: 1px solid var(--ui-dgb-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-dgb-surface);
  color: var(--ui-dgb-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); overflow: hidden; width: 100%; box-sizing: border-box;
}
.ui-dgb__bar {
  display: flex; align-items: center; gap: 8px; padding: 7px 12px;
  border-bottom: 1px solid var(--ui-dgb-border);
}
.ui-dgb__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-dgb .ui-dgb__switch { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; color: var(--ui-dgb-muted); cursor: pointer; background: none; border: none; padding: 0 0; font: inherit; font-size: var(--jk-text-caption, 11px); }
.ui-dgb__track {
  width: 30px; height: 17px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-dgb-border);
  position: relative; transition: background .15s; flex: none;
}
.ui-dgb__track::after {
  content: ""; position: absolute; top: 2px; left: 2px; width: 13px; height: 13px;
  border-radius: 50%; background: var(--ui-dgb-surface); box-shadow: 0 1px 2px rgba(0,0,0,.2); transition: transform .15s;
}
.ui-dgb__switch--on .ui-dgb__track { background: var(--ui-dgb-blue); }
.ui-dgb__switch--on .ui-dgb__track::after { transform: translateX(13px); }
.ui-dgb__grid {
  display: grid; grid-auto-flow: column; grid-auto-columns: minmax(180px, 1fr); gap: 8px;
  padding: 8px 10px; overflow-x: auto; align-items: start;
}
.ui-dgb__col {
  border: 1px dashed var(--ui-dgb-border); border-radius: var(--jk-radius-l, 12px); padding: 6px 8px; min-height: 130px;
  display: flex; flex-direction: column; gap: 6px; transition: border-color .15s, background .15s;
}
.ui-dgb__col--drop { border-color: var(--ui-dgb-blue); background: var(--ui-dgb-blue-soft); }
.ui-dgb__colhead { display: flex; align-items: center; gap: 6px; }
.ui-dgb__avatar {
  flex: none; width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 6px); overflow: hidden;
  border: 1px solid var(--ui-dgb-border); background: var(--ui-dgb-surface);
  display: inline-flex; align-items: center; justify-content: center;
  font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-dgb-muted);
}
.ui-dgb__avatar svg, .ui-dgb__avatar img { width: 100%; height: 100%; }
.ui-dgb__aname { font-size: var(--jk-text-small, 12.5px); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-dgb__ameta { display: flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-dgb-muted); flex-wrap: wrap; }
.ui-dgb__until { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-dgb-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-dgb__until--sugg { color: var(--ui-dgb-blue); font-weight: 600; }
.ui-dgb__total { font-size: var(--jk-text-caption, 11px); color: var(--ui-dgb-muted); font-variant-numeric: tabular-nums; }
.ui-dgb__task {
  border: 1px solid var(--ui-dgb-border); border-radius: var(--jk-radius-s, 8px); padding: 4px 7px; background: var(--ui-dgb-surface);
  cursor: grab; display: flex; flex-direction: column; gap: 3px;
}
.ui-dgb__task:active { cursor: grabbing; }
.ui-dgb__task--sel { border-color: var(--ui-dgb-blue); box-shadow: 0 0 0 1px var(--ui-dgb-blue); }
.ui-dgb__task--sugg { border-color: var(--ui-dgb-blue); background: var(--ui-dgb-blue-soft); }
.ui-dgb__task--run { cursor: default; }
.ui-dgb__ttitle { font-size: var(--jk-text-caption, 11px); font-weight: 500; line-height: 1.35; }
.ui-dgb__tmeta { display: flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-dgb-muted); }
.ui-dgb__est { padding: 0 5px; border-radius: var(--jk-radius-pill, 999px); border: 1px solid var(--ui-dgb-border); font-variant-numeric: tabular-nums; }
.ui-dgb__runbadge {
  font-size: var(--jk-text-caption, 11px); font-weight: 700; text-transform: uppercase; letter-spacing: .04em;
  padding: 1px 5px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-dgb-blue-tint); color: var(--ui-dgb-blue);
}
.ui-dgb .ui-dgb__more {
  align-self: flex-start; border: 1px dashed var(--ui-dgb-border); border-radius: var(--jk-radius-pill, 999px);
  padding: 1.5px 7px; color: var(--ui-dgb-muted); background: transparent; cursor: pointer; font: inherit; font-size: var(--jk-text-caption, 11px);

}
.ui-dgb__empty { font-size: var(--jk-text-caption, 11px); color: var(--ui-dgb-muted); padding: 4px 2px; }
.ui-dgb .ui-dgb__more--move { border-color: var(--ui-dgb-blue); color: var(--ui-dgb-blue); }
.ui-dgb__sugg { font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-dgb-blue); }
@media (prefers-reduced-motion: reduce) { .ui-dgb__track, .ui-dgb__track::after { transition: none; } }
`;

function AgentAvatar({ agent }: { agent: DelegateAgent }) {
  if (agent.avatar !== undefined) {
    return (
      <span className="ui-dgb__avatar">
        {agent.avatar}
      </span>
    );
  }
  return (
    <span className="ui-dgb__avatar">
      {agent.name.charAt(0).toUpperCase()}
    </span>
  );
}

function TaskCard({
  task,
  selected,
  suggested,
  dragging,
  onSelect,
  onDragging,
  words,
}: {
  task: DelegateTask;
  selected: boolean;
  /** Agent this task is suggested for. */
  suggested?: string;
  dragging: boolean;
  onSelect: () => void;
  onDragging: (id: string | null) => void;
  words: AssignmentBoardLabels;
}) {
  return (
    <div
      className={cn(
        "ui-dgb__task",
        selected && "ui-dgb__task--sel",
        suggested !== undefined && "ui-dgb__task--sugg"
      )}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
        onDragging(task.id);
      }}
      onDragEnd={() => onDragging(null)}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      style={dragging ? { opacity: 0.45 } : undefined}
    >
      <span className="ui-dgb__ttitle">{task.title}</span>
      <span className="ui-dgb__tmeta">
        <span className="ui-dgb__est">{words.minutes(task.estimate)}</span>
        {(task.tools ?? []).map((t) => (
          <span key={t}>{t}</span>
        ))}
      </span>
      {suggested !== undefined && <span className="ui-dgb__sugg">{words.suggested(suggested)}</span>}
    </div>
  );
}

export function AssignmentBoard({
  agents,
  tasks,
  onAssign,
  mode: modeProp,
  defaultMode = "manual",
  onModeChange,
  suggestion = null,
  now = Date.now(),
  title,
  labels,
  className,
}: AssignmentBoardProps) {
  const words = { ...LABELS, ...labels };
  const money = words.cost;
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [modeInner, setModeInner] = useState<DelegateMode>(defaultMode);
  const mode = modeProp ?? modeInner;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [hoverCol, setHoverCol] = useState<string | null>(null);

  const setMode = (m: DelegateMode) => {
    setModeInner(m);
    onModeChange?.(m);
  };

  const base = now;
  const assign = (taskId: string, agentId: string | null) => {
    setSelectedId(null);
    if (columnOf(tasks.find((t) => t.id === taskId)) !== agentId) onAssign?.(taskId, agentId);
  };

  const columnOf = (t?: DelegateTask) => agents.find((a) => a.id === t?.agentId)?.id ?? null;

  const cols: { key: string; agentId: string | null; agent?: DelegateAgent }[] = [
    { key: "unassigned", agentId: null },
    ...agents.map((a) => ({ key: a.id, agentId: a.id as string | null, agent: a })),
  ];

  const colTasks = (agentId: string | null) =>
    tasks.filter((t) => columnOf(t) === agentId);

  return (
    <div className={cn("ui-dgb", className)} role="region" aria-label={title ?? words.title}>
      <style href="ui-dgb" precedence="default">
        {DGB_CSS}
      </style>
      <div className="ui-dgb__bar">
        <span className="ui-dgb__title">{title ?? words.title}</span>
        <button
          type="button"
          className={cn("ui-dgb__switch", mode === "auto" && "ui-dgb__switch--on")}
          role="switch"
          aria-checked={mode === "auto"}
          onClick={() => setMode(mode === "auto" ? "manual" : "auto")}
        >
          {words.auto}
          <span className="ui-dgb__track" />
        </button>
      </div>
      <div className="ui-dgb__grid">
        {cols.map((col) => {
          const mine = colTasks(col.agentId);
          const hasCurrent = col.agent !== undefined && (col.agent.current ?? 0) > 0;
          const taskMin = mine.reduce((s, t) => s + t.estimate, 0);
          const totalMin = taskMin + (col.agent?.current ?? 0);
          const offered = suggestion !== null && suggestion.agentId === col.agentId ? tasks.find((t) => t.id === suggestion.taskId) : undefined;
          const isSuggCol = offered !== undefined && columnOf(offered) !== col.agentId;
          const untilMs = base + (totalMin + (isSuggCol ? offered.estimate : 0)) * 60_000;
          const open = expanded.has(col.key);
          const visible = open ? mine : mine.slice(0, 4);
          const rest = mine.length - 4;
          const picked = selectedId === null ? undefined : tasks.find((t) => t.id === selectedId);
          return (
            <div
              key={col.key}
              className={cn("ui-dgb__col", hoverCol === col.key && "ui-dgb__col--drop")}
              onDragOver={(e) => {
                if (dragId === null) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                setHoverCol(col.key);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHoverCol(null);
              }}
              onDrop={(e) => {
                if (dragId === null) return;
                e.preventDefault();
                setHoverCol(null);
                setDragId(null);
                assign(dragId, col.agentId);
              }}
              onClick={() => {
                if (selectedId !== null) assign(selectedId, col.agentId);
              }}
              role="group"
              aria-label={col.agent === undefined ? words.unassigned : col.agent.name}
            >
              <div className="ui-dgb__colhead">
                {col.agent !== undefined ? (
                  <>
                    <AgentAvatar agent={col.agent} />
                    <div style={{ minWidth: 0 }}>
                      <div className="ui-dgb__aname">{col.agent.name}</div>
                      <div className="ui-dgb__ameta">
                        {col.agent.model !== undefined && <span>{col.agent.model}</span>}
                        {col.agent.rate !== undefined && (
                          <span>{words.rate(money(col.agent.rate))}</span>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="ui-dgb__aname" style={{ color: "var(--ui-dgb-muted)" }}>
                    {words.unassigned}
                  </div>
                )}
                {col.agent !== undefined && (totalMin > 0 || isSuggCol) && (
                  <span
                    className={cn("ui-dgb__until", isSuggCol && "ui-dgb__until--sugg")}
                  >
                    {words.until(untilMs)}
                  </span>
                )}
              </div>
              {hasCurrent && (
                <div className="ui-dgb__task ui-dgb__task--run">
                  <span className="ui-dgb__ttitle" style={{ color: "var(--ui-dgb-muted)" }}>
                    {words.current}
                  </span>
                  <span className="ui-dgb__tmeta">
                    <span className="ui-dgb__est">{words.left(words.minutes(col.agent?.current ?? 0))}</span>
                    <span className="ui-dgb__runbadge">{words.running}</span>
                  </span>
                </div>
              )}
              {visible.map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  selected={selectedId === t.id}
                  suggested={
                    suggestion?.taskId === t.id && suggestion.agentId !== col.agentId
                      ? agents.find((a) => a.id === suggestion.agentId)?.name
                      : undefined
                  }
                  dragging={dragId === t.id}
                  onSelect={() => setSelectedId(selectedId === t.id ? null : t.id)}
                  onDragging={(id) => {
                    setDragId(id);
                    if (id === null) setHoverCol(null);
                  }}
                  words={words}
                />
              ))}
              {rest > 0 && (
                <button
                  type="button"
                  className="ui-dgb__more"
                  aria-expanded={open}
                  onClick={(e) => {
                    e.stopPropagation();
                    const next = new Set(expanded);
                    if (!next.delete(col.key)) next.add(col.key);
                    setExpanded(next);
                  }}
                >
                  {open ? words.less : words.more(rest)}
                </button>
              )}
              {picked !== undefined && columnOf(picked) !== col.agentId && (
                <button
                  type="button"
                  className="ui-dgb__more ui-dgb__more--move"
                  onClick={(e) => {
                    e.stopPropagation();
                    assign(picked.id, col.agentId);
                  }}
                >
                  {words.moveHere}
                </button>
              )}
              {mine.length === 0 && !hasCurrent && (
                <div className="ui-dgb__empty">{words.empty}</div>
              )}
              {col.agent !== undefined && mine.length > 0 && (
                <span className="ui-dgb__total">
                  {words.minutes(totalMin)} · {col.agent.rate !== undefined ? money(totalMin * col.agent.rate) : words.tasks(mine.length)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
