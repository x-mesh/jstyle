"use client";

import { useEffect, useState, type KeyboardEvent, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ArrowUpRight = (props: IconProps) => <Icon {...props}><path d="M7 7h10v10" /><path d="M7 17 17 7" /></Icon>;
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const ChevronRight = (props: IconProps) => <Icon {...props}><path d="m9 18 6-6-6-6" /></Icon>;
const LayoutGrid = (props: IconProps) => <Icon {...props}><rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /></Icon>;
const List = (props: IconProps) => <Icon {...props}><path d="M3 5h.01" /><path d="M3 12h.01" /><path d="M3 19h.01" /><path d="M8 5h13" /><path d="M8 12h13" /><path d="M8 19h13" /></Icon>;
const RotateCcw = (props: IconProps) => <Icon {...props}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type AgentTaskStatus = "running" | "waiting" | "done" | "failed";

export type AgentTaskStep = { label: string; time?: string };

export type AgentTask = {
  id: string;
  title: string;
  description?: string;
  agent: string;
  status: AgentTaskStatus;
  startedAt?: number;
  elapsed?: number;
  tools?: number;
  sources?: number;
  /** Last steps, oldest first. */
  steps?: AgentTaskStep[];
};

export type RequestInboxView = "board" | "list";

function timeAgo(ms: number) {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function formatElapsed(ms: number) {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes < 60) return rest ? `${minutes}m ${rest}s` : `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

/** Every text the component writes itself. */
export type RequestInboxLabels = {
  title: string;
  all: string;
  status: Record<AgentTaskStatus, string>;
  tools: (n: number) => string;
  sources: (n: number) => string;
  ago: (ms: number) => string;
  time: (ms: number) => string;
  approve: string;
  reject: string;
  retry: string;
  open: string;
  board: string;
  list: string;
  empty: string;
};

const LABELS: RequestInboxLabels = {
  title: "Agent inbox",
  all: "All",
  status: { running: "Running", waiting: "Waiting", done: "Done", failed: "Failed" },
  tools: (n) => `${n} ${n === 1 ? "tool" : "tools"}`,
  sources: (n) => `${n} ${n === 1 ? "source" : "sources"}`,
  ago: timeAgo,
  time: formatElapsed,
  approve: "Approve",
  reject: "Reject",
  retry: "Retry",
  open: "Open",
  board: "Board view",
  list: "List view",
  empty: "Nothing here yet.",
};

type InboxFilter = "all" | AgentTaskStatus;

const FILTERS: InboxFilter[] = ["all", "running", "waiting", "done", "failed"];

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

function StatusTag({ status, words }: { status: AgentTaskStatus; words: RequestInboxLabels }) {
  return (
    <span className={cn("ui-ai__tag", `ui-ai__tag--${status}`)}>
      <span className="ui-ai__tagdot" />
      {words.status[status]}
    </span>
  );
}

type Resolved = { status: AgentTaskStatus; startedAt?: number; elapsed?: number };
/** Holds only until the host reports another status than the one it was made from. */
type Override = Resolved & { from: AgentTaskStatus };

function TaskMeta({ task, resolved, now, words }: { task: AgentTask; resolved: Resolved; now: number; words: RequestInboxLabels }) {
  return (
    <span className="ui-ai__meta">
      {task.agent && <span className="ui-ai__agent">{task.agent}</span>}
      {task.tools !== undefined && <span className="ui-ai__count">{words.tools(task.tools)}</span>}
      {task.sources !== undefined && <span className="ui-ai__count">{words.sources(task.sources)}</span>}
      {resolved.status === "running" && resolved.startedAt !== undefined && (
        <span className="ui-ai__clock">{words.ago(now - resolved.startedAt)}</span>
      )}
      {resolved.status === "done" && resolved.elapsed !== undefined && (
        <span className="ui-ai__clock">{words.time(resolved.elapsed)}</span>
      )}
    </span>
  );
}

type TaskActionsProps = {
  resolved: Resolved;
  hasOpen: boolean;
  onApprove: () => void;
  onReject: () => void;
  onRetry: () => void;
  onOpen?: () => void;
  words: RequestInboxLabels;
};

function TaskActions({ resolved, hasOpen, onApprove, onReject, onRetry, onOpen, words }: TaskActionsProps) {
  if (resolved.status === "waiting") {
    return (
      <span className="ui-ai__actions">
        <button type="button" className="ui-ai__btn ui-ai__btn--primary" onClick={onApprove}>
          <Check aria-hidden /> {words.approve}
        </button>
        <button type="button" className="ui-ai__btn" onClick={onReject}>
          <X aria-hidden /> {words.reject}
        </button>
      </span>
    );
  }
  if (resolved.status === "failed") {
    return (
      <span className="ui-ai__actions">
        <button type="button" className="ui-ai__btn" onClick={onRetry}>
          <RotateCcw aria-hidden /> {words.retry}
        </button>
        {hasOpen && onOpen && (
          <button type="button" className="ui-ai__btn" onClick={onOpen}>
            {words.open} <ArrowUpRight aria-hidden />
          </button>
        )}
      </span>
    );
  }
  if ((resolved.status === "running" || resolved.status === "done") && hasOpen && onOpen) {
    return (
      <span className="ui-ai__actions">
        <button type="button" className="ui-ai__btn" onClick={onOpen}>
          {words.open} <ArrowUpRight aria-hidden />
        </button>
      </span>
    );
  }
  return null;
}

const INBOX_CSS = `
.ui-ai, .ui-ai * { box-sizing: border-box; }
:where(.ui-ai :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ai {
  width: 100%;
  --ui-ai-surface: var(--jk-surface, #ffffff);
  --ui-ai-soft: var(--jk-fill, #f4f4f5);
  --ui-ai-border: var(--jk-line-strong, #e4e4e7);
  --ui-ai-ink: var(--jk-ink, #18181b);
  --ui-ai-muted: var(--jk-sub, #71717a);
  --ui-ai-focus: var(--jk-focus, #2563eb);
  --ui-ai-primary: var(--jk-primary, #18181b);
  --ui-ai-on-primary: var(--jk-on-primary, #ffffff);
  --ui-ai-blue: var(--jk-blue, #2563eb);
  --ui-ai-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-ai-green: var(--jk-green-text, #15803d);
  --ui-ai-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-ai-amber: var(--jk-warm-text, #b45309);
  --ui-ai-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-ai-red: var(--jk-red-text, #c81e1e);
  --ui-ai-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-ai-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-ai-chip: var(--jk-surface, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ai {
  --ui-ai-surface: var(--jk-surface, #18181b);
  --ui-ai-soft: var(--jk-fill, #27272a);
  --ui-ai-border: var(--jk-line-strong, #3f3f46);
  --ui-ai-ink: var(--jk-ink, #fafafa);
  --ui-ai-muted: var(--jk-sub, #a1a1aa);
  --ui-ai-focus: var(--jk-focus, #60a5fa);
  --ui-ai-primary: var(--jk-primary, #fafafa);
  --ui-ai-on-primary: var(--jk-on-primary, #18181b);
  --ui-ai-blue: var(--jk-blue, #60a5fa);
  --ui-ai-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-ai-green: var(--jk-green-text, #4ade80);
  --ui-ai-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-ai-amber: var(--jk-warm-text, #fbbf24);
  --ui-ai-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-ai-red: var(--jk-red-text, #f87171);
  --ui-ai-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-ai-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-ai-chip: var(--jk-surface, #3f3f46);
}
.ui-ai {
  display: flex;
  flex-direction: column;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-ai-ink);
  border: 1px solid var(--ui-ai-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-ai-soft);
  overflow: hidden;
}

.ui-ai__bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-ai-border);
  background: var(--ui-ai-surface);
}

.ui-ai__heading { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }

.ui-ai__tabs {
  display: inline-flex;
  max-width: 100%;
  box-sizing: border-box;
  overflow-x: auto;
  gap: 2px;
  padding: 2px;
  border: 0;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-ai-track);
}

.ui-ai .ui-ai__tab {
  display: inline-flex;
  flex: none;
  white-space: nowrap;
  align-items: center;
  gap: 4px;
  border: 0;
  border-radius: var(--jk-radius-xs, 6px);
  background: transparent;
  color: var(--ui-ai-muted);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  padding: 0 8px;
  cursor: pointer; min-height: 24px;
}
.ui-ai .ui-ai__tab:hover { color: var(--ui-ai-ink); }
.ui-ai .ui-ai__tab--on { background: var(--ui-ai-chip); color: var(--ui-ai-ink); box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent; }
.ui-ai__tabcount { font-size: var(--jk-text-caption, 11px); color: var(--ui-ai-muted); }

.ui-ai__baractions { display: flex; align-items: center; gap: 6px; margin-left: auto; }

.ui-ai__viewswitch {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border: 0;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-ai-track);
}
.ui-ai .ui-ai__viewbtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: var(--jk-radius-xs, 6px);
  background: transparent;
  color: var(--ui-ai-muted);
  padding: 0 6px;
  cursor: pointer; min-height: 24px; font-size: var(--jk-text-caption, 11px); font-weight: 600;
}
.ui-ai__viewbtn svg { width: 14px; height: 14px; }
.ui-ai .ui-ai__viewbtn--on { background: var(--ui-ai-chip); color: var(--ui-ai-ink); box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent; }

.ui-ai .ui-ai__action {
  border: 1px solid var(--ui-ai-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-ai-surface);
  color: var(--ui-ai-ink);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  min-height: 24px; padding: 0 9px;
  cursor: pointer;
}
.ui-ai .ui-ai__action:hover { border-color: color-mix(in srgb, var(--ui-ai-primary) 45%, var(--ui-ai-border)); }

.ui-ai__list { display: flex; flex-direction: column; padding: 7px 8px; gap: 6px; overflow-y: auto; }
.ui-ai__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr)); gap: 8px; padding: 7px 8px; overflow-y: auto; }

.ui-ai__row {
  border: 1px solid var(--ui-ai-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-ai-surface);
  box-shadow: 0 1px 2px rgb(0 0 0 / 4%);
}

.ui-ai .ui-ai__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  padding: 7px 10px;
  cursor: pointer;
}

.ui-ai__chev { display: inline-flex; color: var(--ui-ai-muted); flex-shrink: 0; transition: transform 0.18s ease; }
.ui-ai__chev svg { width: 14px; height: 14px; }
.ui-ai__row--open .ui-ai__chev { transform: rotate(90deg); }

.ui-ai__titlebox { flex: 1 1 150px; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
/* The title takes the first line of a card, so every state tag starts on the second line. */
.ui-ai__grid .ui-ai__titlebox { flex-basis: calc(100% - 24px); }
.ui-ai__grid .ui-ai__meta { order: 1; }
@media (max-width: 560px) {
  .ui-ai__list .ui-ai__titlebox { flex-basis: calc(100% - 24px); }
  .ui-ai__list .ui-ai__meta { order: 1; }
}
.ui-ai__title { font-size: var(--jk-text-small, 12.5px); font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-ai__desc { font-size: var(--jk-text-caption, 11px); color: var(--ui-ai-muted); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.ui-ai__tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  border-radius: var(--jk-radius-pill, 999px);
  padding: 2.5px 8px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
}
.ui-ai__tagdot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.ui-ai__tag--running { color: var(--ui-ai-blue); background: var(--ui-ai-blue-tint); }
.ui-ai__tag--running .ui-ai__tagdot { animation: ui-ai-pulse 1.4s ease-in-out infinite; }
.ui-ai__tag--waiting { color: var(--ui-ai-amber); background: var(--ui-ai-amber-tint); }
.ui-ai__tag--done { color: var(--ui-ai-green); background: var(--ui-ai-green-tint); }
.ui-ai__tag--failed { color: var(--ui-ai-red); background: var(--ui-ai-red-tint); }

@keyframes ui-ai-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }

.ui-ai__meta { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; font-size: var(--jk-text-caption, 11px); color: var(--ui-ai-muted); }
.ui-ai__agent { font-weight: 550; }
.ui-ai__clock { font-variant-numeric: tabular-nums; }

.ui-ai__body { padding: 0 10px 8px 37px; }

.ui-ai__steps { list-style: none; margin: 0; padding: 0 0; display: flex; flex-direction: column; gap: 5px; }
.ui-ai__step { display: flex; align-items: baseline; gap: 7px; font-size: var(--jk-text-caption, 11px); }
.ui-ai__steptime { flex-shrink: 0; font-size: var(--jk-text-caption, 11px); color: var(--ui-ai-muted); font-variant-numeric: tabular-nums; min-width: 46px; }

.ui-ai__actions { display: flex; gap: 6px; margin-top: 10px; }

.ui-ai .ui-ai__btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--ui-ai-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-ai-surface);
  color: var(--ui-ai-ink);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  min-height: 24px; padding: 0 9px;
  cursor: pointer;
}
.ui-ai__btn svg { width: 13px; height: 13px; }
.ui-ai .ui-ai__btn:hover { border-color: color-mix(in srgb, var(--ui-ai-primary) 45%, var(--ui-ai-border)); }
.ui-ai .ui-ai__btn--primary { background: var(--ui-ai-primary); border-color: transparent; color: var(--ui-ai-on-primary); }
.ui-ai .ui-ai__btn--primary:hover { background: color-mix(in srgb, var(--ui-ai-primary) 88%, black); }

.ui-ai__empty { padding: 32px 12px; text-align: center; font-size: var(--jk-text-small, 12.5px); color: var(--ui-ai-muted); }

@media (prefers-reduced-motion: reduce) {
  .ui-ai__tag--running .ui-ai__tagdot { animation: none; }
  .ui-ai__chev { transition: none; }
}
`;

function moveChoice(event: KeyboardEvent<HTMLElement>) {
  const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')];
  const at = tabs.indexOf(event.target as HTMLElement);
  const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: tabs.length - 1 }[event.key];
  if (at < 0 || to === undefined) return;
  event.preventDefault();
  const next = tabs[(to + tabs.length) % tabs.length];
  next.focus();
  next.click();
}

function InboxRow({
  task,
  resolved,
  expanded,
  onToggle,
  now,
  words,
  children,
}: {
  task: AgentTask;
  resolved: Resolved;
  expanded: boolean;
  onToggle: () => void;
  now: number;
  words: RequestInboxLabels;
  children: ReactNode;
}) {
  return (
    <div className={cn("ui-ai__row", expanded && "ui-ai__row--open")}>
      <button type="button" className="ui-ai__head" onClick={onToggle} aria-expanded={expanded}>
        <span className="ui-ai__chev">
          <ChevronRight aria-hidden />
        </span>
        <span className="ui-ai__titlebox">
          <span className="ui-ai__title">{task.title}</span>
          {task.description && <span className="ui-ai__desc">{task.description}</span>}
        </span>
        <TaskMeta task={task} resolved={resolved} now={now} words={words} />
        <StatusTag status={resolved.status} words={words} />
      </button>
      {expanded && (
        <div className="ui-ai__body">
          {task.steps && task.steps.length > 0 && (
            <ul className="ui-ai__steps">
              {task.steps.map((step, index) => (
                <li key={index} className="ui-ai__step">
                  {step.time && <span className="ui-ai__steptime">{step.time}</span>}
                  <span>{step.label}</span>
                </li>
              ))}
            </ul>
          )}
          {children}
        </div>
      )}
    </div>
  );
}

export type RequestInboxProps = {
  /** Every background task — status is running, waiting, done or failed; steps are the last ones, oldest first. */
  tasks: AgentTask[];
  /** Approve on a waiting task. Without it the task turns running inside the board. */
  onApprove?: (task: AgentTask) => void;
  /** Reject on a waiting task. Without it the task turns failed. */
  onReject?: (task: AgentTask) => void;
  /** Retry on a failed task. Without it the task runs again and its clock starts over. */
  onRetry?: (task: AgentTask) => void;
  /** Shows an Open button on running and done tasks. */
  onOpen?: (task: AgentTask) => void;
  /** Heading on the left of the bar. */
  title?: string;
  /** A button in the bar next to the layout switch, e.g. New task. */
  action?: { label: string; onClick: () => void };
  /** Controlled layout. */
  view?: RequestInboxView;
  /** Starting layout when uncontrolled. */
  defaultView?: RequestInboxView;
  /** Called when Board or List is picked. */
  onViewChange?: (view: RequestInboxView) => void;
  labels?: Partial<RequestInboxLabels>;
  className?: string;
};

export function RequestInbox({
  tasks,
  onApprove,
  onReject,
  onRetry,
  onOpen,
  title,
  action,
  view: viewProp,
  defaultView,
  onViewChange,
  labels,
  className,
}: RequestInboxProps) {
  const words = { ...LABELS, ...labels };
  const [internalView, setInternalView] = useState<RequestInboxView>(defaultView ?? "board");
  const view = viewProp ?? internalView;
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [overrides, setOverrides] = useState<Record<string, Override>>({});
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const resolve = (task: AgentTask): Resolved => {
    const override = overrides[task.id];
    if (!override || override.from !== task.status) return { status: task.status, startedAt: task.startedAt, elapsed: task.elapsed };
    return override;
  };

  const anyRunning = tasks.some((task) => resolve(task).status === "running");
  const now = useNow(anyRunning);

  const setView = (next: RequestInboxView) => {
    setInternalView(next);
    onViewChange?.(next);
  };

  const counts = FILTERS.reduce<Record<InboxFilter, number>>((acc, key) => {
    acc[key] = key === "all" ? tasks.length : tasks.filter((task) => resolve(task).status === key).length;
    return acc;
  }, { all: 0, running: 0, waiting: 0, done: 0, failed: 0 });

  const visible = tasks.filter((task) => filter === "all" || resolve(task).status === filter);

  const override = (task: AgentTask, status: AgentTaskStatus, startedAt?: number) => {
    setOverrides((prev) => ({ ...prev, [task.id]: { from: task.status, status, startedAt, elapsed: status === "done" ? prev[task.id]?.elapsed ?? task.elapsed : undefined } }));
  };

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className={cn("ui-ai", className)}>
      <style href="ui-ai" precedence="default">
        {INBOX_CSS}
      </style>
      <div className="ui-ai__bar">
        <span className="ui-ai__heading">
          {title ?? words.title}
        </span>
        <span className="ui-ai__tabs" role="tablist" onKeyDown={moveChoice}>
          {FILTERS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              className={cn("ui-ai__tab", filter === key && "ui-ai__tab--on")}
              onClick={() => setFilter(key)}
            >
              {key === "all" ? words.all : words.status[key]}
              <span className="ui-ai__tabcount">{counts[key]}</span>
            </button>
          ))}
        </span>
        <span className="ui-ai__baractions">
          <span className="ui-ai__viewswitch">
            <button
              type="button"
              className={cn("ui-ai__viewbtn", view === "board" && "ui-ai__viewbtn--on")}
              aria-label={words.board}
              aria-pressed={view === "board"}
              onClick={() => setView("board")}
            >
              <LayoutGrid aria-hidden />
            </button>
            <button
              type="button"
              className={cn("ui-ai__viewbtn", view === "list" && "ui-ai__viewbtn--on")}
              aria-label={words.list}
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
            >
              <List aria-hidden />
            </button>
          </span>
          {action && (
            <button type="button" className="ui-ai__action" onClick={action.onClick}>
              {action.label}
            </button>
          )}
        </span>
      </div>
      {visible.length === 0 ? (
        <div className="ui-ai__empty">{words.empty}</div>
      ) : (
        <div className={view === "board" ? "ui-ai__grid" : "ui-ai__list"}>
          {visible.map((task) => {
            const resolved = resolve(task);
            return (
              <InboxRow
                key={task.id}
                task={task}
                resolved={resolved}
                expanded={expanded.has(task.id)}
                onToggle={() => toggle(task.id)}
                now={now}
                words={words}
              >
                <TaskActions
                  resolved={resolved}
                  hasOpen={Boolean(onOpen)}
                  onApprove={() => {
                    if (onApprove) onApprove(task);
                    else override(task, "running", Date.now());
                  }}
                  onReject={() => {
                    if (onReject) onReject(task);
                    else override(task, "failed");
                  }}
                  onRetry={() => {
                    if (onRetry) onRetry(task);
                    else override(task, "running", Date.now());
                  }}
                  onOpen={() => onOpen?.(task)}
                  words={words}
                />
              </InboxRow>
            );
          })}
        </div>
      )}
    </div>
  );
}
