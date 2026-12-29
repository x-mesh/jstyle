"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface ScheduledTask {
  id: string;
  title: string;
  /** Percent of one session's limit this task takes out. */
  usage: number;
  agent?: string;
  detail?: string;
  logo?: ReactNode;
  /** Booked slot — tasks without this wait in the stack. */
  at?: { day: number; session: number };
}

export interface ScheduledPart {
  task: ScheduledTask;
  day: number;
  session: number;
  /** Usage this piece takes from its session. */
  usage: number;
  /** 1-based index of this piece within its task. */
  part: number;
  /** Total pieces the task was split into. */
  parts: number;
}

interface SrsCell {
  day: number;
  session: number;
  past: boolean;
  rem: number;
}

/** Pieces for `usage`, filling cells in order. Single fit first; otherwise
 * split so no piece is smaller than minPiece (a sliver is pulled back). */
function srsPlan(
  usage: number,
  minPiece: number,
  cells: SrsCell[],
): { day: number; session: number; usage: number }[] | null {
  const live = cells.filter((c) => !c.past);
  for (const c of live)
    if (c.rem >= usage) return [{ day: c.day, session: c.session, usage }];
  let left = usage;
  const out: { day: number; session: number; usage: number }[] = [];
  for (const c of live) {
    if (left <= 0) break;
    if (c.rem <= 0) continue;
    let piece = Math.min(left, c.rem);
    const rest = left - piece;
    if (rest > 0 && rest < minPiece) piece -= minPiece - rest;
    if (piece < minPiece) continue;
    out.push({ day: c.day, session: c.session, usage: piece });
    left -= piece;
  }
  return left <= 0 ? out : null;
}

const SRS_CSS = `
.ui-srs, .ui-srs * { box-sizing: border-box; }
:where(.ui-srs :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-srs {
  width: 100%;
  --ui-srs-surface: var(--jk-surface, #ffffff);
  --ui-srs-border: var(--jk-line-strong, #e4e4e7);
  --ui-srs-ink: var(--jk-ink, #18181b);
  --ui-srs-muted: var(--jk-sub, #71717a);
  --ui-srs-focus: var(--jk-focus, #2563eb);
  --ui-srs-red: var(--jk-red-text, #c81e1e);
  --ui-srs-red-fill: var(--jk-red, #f44712);
  --ui-srs-primary: var(--jk-primary, #18181b);
  --ui-srs-on-primary: var(--jk-on-primary, #ffffff);
  --ui-srs-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-srs-chip: var(--jk-surface, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-srs {
  --ui-srs-surface: var(--jk-surface, #18181b);
  --ui-srs-border: var(--jk-line-strong, #3f3f46);
  --ui-srs-ink: var(--jk-ink, #fafafa);
  --ui-srs-muted: var(--jk-sub, #a1a1aa);
  --ui-srs-focus: var(--jk-focus, #60a5fa);
  --ui-srs-red: var(--jk-red-text, #f87171);
  --ui-srs-red-fill: var(--jk-red, #f44712);
  --ui-srs-primary: var(--jk-primary, #fafafa);
  --ui-srs-on-primary: var(--jk-on-primary, #18181b);
  --ui-srs-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-srs-chip: var(--jk-surface, #3f3f46);
}
.ui-srs { position: relative; min-width: 0; display: flex; flex-direction: column; gap: 8px; font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-srs-ink); }
.ui-srs__head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ui-srs__titles { display: flex; align-items: baseline; gap: 6px; margin-right: auto; }
.ui-srs__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-srs__note { font-size: var(--jk-text-caption, 11px); color: var(--ui-srs-muted); }
.ui-srs__agents { display: flex; align-items: center; }
.ui-srs .ui-srs__agent { display: inline-flex; align-items: center; gap: 0; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; padding: 3px; border-radius: var(--jk-radius-pill, 999px); border: 1px solid var(--ui-srs-border); background: var(--ui-srs-surface); color: var(--ui-srs-ink); cursor: pointer; margin-left: -7px; transition: margin .18s ease, padding .18s ease; }
.ui-srs .ui-srs__agent--on + .ui-srs__agent { margin-left: 4px; }
.ui-srs .ui-srs__agent:first-child { margin-left: 0; }
.ui-srs .ui-srs__agent:hover { border-color: var(--ui-srs-primary); z-index: 2; }
.ui-srs .ui-srs__agent:focus-visible { outline: 2px solid var(--ui-srs-focus); outline-offset: 1px; z-index: 3; }
.ui-srs .ui-srs__agent--on { margin-left: 4px; padding: 3px 8px; z-index: 2; }
.ui-srs__agentlogo { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: color-mix(in srgb, var(--ui-srs-muted) 22%, transparent); font-size: var(--jk-text-caption, 11px); font-weight: 700; overflow: hidden; flex: none; }
.ui-srs__agentname { max-width: 0; overflow: hidden; white-space: nowrap; transition: max-width .18s ease; }
.ui-srs__agent--on .ui-srs__agentname { max-width: 140px; margin-left: 6px; }
.ui-srs__mode { display: inline-flex; border: 0; border-radius: var(--jk-radius-s, 8px);  gap: 2px; padding: 2px; background: var(--ui-srs-track); }
.ui-srs .ui-srs__modebtn { font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; padding: 0 8px; border: 0; background: transparent; color: var(--ui-srs-muted); cursor: pointer; min-height: 24px; border-radius: var(--jk-radius-xs, 6px); }
.ui-srs .ui-srs__modebtn + .ui-srs__modebtn {  }
.ui-srs .ui-srs__modebtn--on { background: var(--ui-srs-chip); color: var(--ui-srs-ink); box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent; }
.ui-srs .ui-srs__modebtn:focus-visible { outline: 2px solid var(--ui-srs-focus); outline-offset: -2px; }
.ui-srs__gridwrap { overflow-x: auto; border: 1px solid var(--ui-srs-border); border-radius: var(--jk-radius, 10px); background: var(--ui-srs-surface); }
.ui-srs__grid { display: grid; min-width: 560px; }
.ui-srs__corner { border-bottom: 1px solid var(--ui-srs-border); border-right: 1px solid var(--ui-srs-border); }
.ui-srs__dayhead { display: flex; align-items: baseline; justify-content: center; gap: 4px; padding: 6px 6px; border-bottom: 1px solid var(--ui-srs-border); border-right: 1px solid var(--ui-srs-border); font-size: var(--jk-text-small, 12.5px); font-weight: 650; }
.ui-srs__dayhead:last-child { border-right: none; }
.ui-srs__daydate { font-size: var(--jk-text-caption, 11px); font-weight: 500; color: var(--ui-srs-muted); }
.ui-srs__rowhead { display: flex; align-items: flex-start; justify-content: flex-end; padding: 4px 7px 0; border-right: 1px solid var(--ui-srs-border); border-bottom: 1px solid var(--ui-srs-border); font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-srs-muted); font-variant-numeric: tabular-nums; min-height: 64px; white-space: nowrap; }
.ui-srs__cell { position: relative; display: flex; flex-direction: column; gap: 4px; padding: 4px 6px 6px; border-right: 1px solid var(--ui-srs-border); border-bottom: 1px solid var(--ui-srs-border); min-height: 64px; }
.ui-srs__cell--over { background: color-mix(in srgb, var(--ui-srs-primary) 7%, transparent); }
.ui-srs__cell--past { background: color-mix(in srgb, var(--ui-srs-muted) 5%, transparent); }
.ui-srs__cell--past .ui-srs__chip { opacity: .55; }
.ui-srs__nowline { position: absolute; top: -1px; left: 0; right: 0; height: 2px; background: var(--ui-srs-red-fill); z-index: 2; }
.ui-srs__nowdot { position: absolute; top: -4px; left: 6px; width: 8px; height: 8px; border-radius: 50%; background: var(--ui-srs-red-fill); z-index: 2; }
.ui-srs__cellrem { position: absolute; left: 6px; right: 6px; bottom: 3px; height: 2px; border-radius: 2px; background: color-mix(in srgb, var(--ui-srs-muted) 25%, transparent); }
.ui-srs__cellremfill { height: 100%; border-radius: 2px; background: color-mix(in srgb, var(--ui-srs-ink) 45%, transparent); transition: width .2s ease; }
.ui-srs__cellremfill--hot { background: var(--ui-srs-red-fill); }
.ui-srs__chips { display: flex; flex-direction: column; gap: 4px; }
.ui-srs__chip { display: flex; align-items: center; gap: 4px; padding: 4px 5px; border: 1px solid var(--ui-srs-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-srs-surface); cursor: grab; min-width: 0; }
.ui-srs__chip:not(.ui-srs__chip--fixed):active { cursor: grabbing; }
.ui-srs__chip--faded { opacity: .3; }
.ui-srs__chiplogo { display: inline-grid; place-items: center; width: 15px; height: 15px; border-radius: 50%; background: color-mix(in srgb, var(--ui-srs-muted) 22%, transparent); font-size: var(--jk-text-caption, 11px); font-weight: 700; overflow: hidden; flex: none; }
.ui-srs__chiptitle { flex: 1; min-width: 0; font-size: var(--jk-text-caption, 11px); font-weight: 550; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: keep-all; overflow-wrap: anywhere; }
.ui-srs__chip:focus-visible, .ui-srs__stackcard:focus-visible { outline: 2px solid var(--ui-srs-focus); outline-offset: 1px; }
.ui-srs__chip[aria-pressed="true"], .ui-srs__stackcard[aria-pressed="true"] { border-color: var(--ui-srs-primary); box-shadow: 0 0 0 1px var(--ui-srs-primary); }
.ui-srs__chip--fixed { cursor: default; }
.ui-srs .ui-srs__here { font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; padding: 4px 6px; border: 1px dashed var(--ui-srs-primary); border-radius: var(--jk-radius-xs, 6px); background: transparent; color: var(--ui-srs-focus); cursor: pointer; }
.ui-srs .ui-srs__here:hover { background: color-mix(in srgb, var(--ui-srs-primary) 10%, transparent); }
.ui-srs .ui-srs__here:focus-visible { outline: 2px solid var(--ui-srs-focus); outline-offset: 1px; }
.ui-srs__overtext { padding-bottom: 5px; font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-srs-red); }
.ui-srs__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.ui-srs__chipuse { font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-srs-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-srs__chipsplit { font-size: var(--jk-text-caption, 11px); font-weight: 700; padding: 0 4px; border-radius: 4px; background: color-mix(in srgb, var(--ui-srs-primary) 14%, transparent); color: var(--ui-srs-focus); flex: none; }
.ui-srs__stack { display: flex; align-items: flex-start; gap: 6px; flex-wrap: wrap; border: 1px dashed var(--ui-srs-border); border-radius: var(--jk-radius, 10px); padding: 6px 8px; }
.ui-srs__stacklabel { font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-srs-muted); padding-top: 5px; flex: none; }
.ui-srs__stackcard { display: flex; align-items: center; gap: 5px; padding: 4px 7px; border: 1px solid var(--ui-srs-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-srs-surface); cursor: grab; max-width: 220px; }
.ui-srs__stackcard:active { cursor: grabbing; }
.ui-srs__stackcard--faded { opacity: .35; }
.ui-srs__stackempty { font-size: var(--jk-text-caption, 11px); color: var(--ui-srs-muted); padding-top: 5px; }
@media (prefers-reduced-motion: reduce) { .ui-srs .ui-srs__agent, .ui-srs__agentname, .ui-srs__cellremfill { transition: none; } }
`;

const SRS_SESSIONS = ["07:00", "12:00", "17:00"];

type SrsPiece = Omit<ScheduledPart, "task"> & {
  id: string;
  /** Where the app had the task when it was placed here. When that changes, the app's slot wins. */
  from: string;
};

const srsSlot = (t: ScheduledTask) => (t.at ? `${t.at.day}:${t.at.session}` : "");

/** Auto mode: stacked tasks in order against a copy of the cells. A task that fits nowhere stays in the stack. */
function srsPlanAll(tasks: ScheduledTask[], minPiece: number, base: SrsCell[]): SrsPiece[] {
  const cells = base.map((c) => ({ ...c }));
  const out: SrsPiece[] = [];
  for (const t of tasks) {
    const plan = srsPlan(t.usage, minPiece, cells) ?? [];
    plan.forEach((pl, i) => {
      const cell = cells.find((c) => c.day === pl.day && c.session === pl.session);
      if (cell) cell.rem -= pl.usage;
      out.push({ ...pl, id: t.id, from: srsSlot(t), part: i + 1, parts: plan.length });
    });
  }
  return out;
}

export type RunCalendarProps = {
  /** Booked tasks carry at: { day, session }; the rest wait in the stack. */
  tasks: ScheduledTask[];
  /** Column heads — day names, optionally with a date. */
  days: (string | { name: string; date?: string })[];
  /** Row heads — when each session starts. */
  sessions?: string[];
  /** The session running now — earlier ones are dimmed. */
  now?: { day: number; session: number };
  /** What one session can take, in the unit of usage. */
  limit?: number;
  /** A split task never leaves a piece smaller than this. */
  minPiece?: number;
  /** Agents in the head — defaults to every task's agent. */
  agents?: string[];
  /** Opening mode — "auto" places everything at once. */
  defaultMode?: "auto" | "manual";
  /** Sort the stack in automatically ~800ms after mount. */
  autoRun?: boolean;
  /** Loop the auto run for demos. */
  loop?: boolean;
  title?: string;
  note?: string;
  /** Fired when every stacked task is placed. */
  onScheduled?: (parts: ScheduledPart[]) => void;
  /** Fired when one task is placed. */
  onPlace?: (part: ScheduledPart) => void;
  /** Fired when a placed task is moved to another session. */
  onMove?: (part: ScheduledPart) => void;
  labels?: Partial<RunCalendarLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type RunCalendarLabels = {
  title: string;
  mode: string;
  auto: string;
  manual: string;
  stack: string;
  empty: string;
  emptyFor: (agent: string) => string;
  noRoom: string;
  only: (agent: string) => string;
  usage: (amount: number) => string;
  over: (amount: number) => string;
  place: string;
  placeOn: (task: string, day: string, session: string) => string;
  held: (task: string) => string;
  placed: (task: string, day: string, session: string) => string;
};

const LABELS: RunCalendarLabels = {
  title: "This week",
  mode: "Scheduling mode",
  auto: "Auto",
  manual: "Manual",
  stack: "Stack",
  empty: "Stack empty — everything is scheduled.",
  emptyFor: (agent) => `Nothing waiting for ${agent}.`,
  noRoom: "No room left this week for the tasks in the stack.",
  only: (agent) => `Only ${agent}`,
  usage: (amount) => `${amount}%`,
  over: (amount) => `${amount}% over`,
  place: "Place here",
  placeOn: (task, day, session) => `Place ${task} on ${day} ${session}`,
  held: (task) => `${task} picked up. Choose a session, or press Escape.`,
  placed: (task, day, session) => `${task} placed on ${day} ${session}`,
};

export function RunCalendar({
  tasks,
  days,
  sessions = SRS_SESSIONS,
  now = { day: 0, session: 0 },
  limit = 100,
  minPiece = 15,
  agents,
  defaultMode = "manual",
  autoRun = false,
  loop = false,
  title,
  note,
  onScheduled,
  onPlace,
  onMove,
  labels,
  className,
}: RunCalendarProps) {
  const words = { ...LABELS, ...labels };
  const rootRef = useRef<HTMLDivElement>(null);
  const [pieces, setPieces] = useState<SrsPiece[]>([]);
  const [mode, setMode] = useState<"auto" | "manual">(defaultMode);
  const [agentFilter, setAgentFilter] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [overCell, setOverCell] = useState<string | null>(null);

  const allAgents = useMemo(() => agents ?? [...new Set(tasks.flatMap((t) => (t.agent ? [t.agent] : [])))], [tasks, agents]);
  const placed = useMemo(
    () =>
      tasks.flatMap((task): ScheduledPart[] => {
        const own = pieces.filter((p) => p.id === task.id && p.from === srsSlot(task));
        if (own.length > 0) return own.map(({ day, session, usage, part, parts }) => ({ task, day, session, usage, part, parts }));
        return task.at ? [{ task, ...task.at, usage: task.usage, part: 1, parts: 1 }] : [];
      }),
    [tasks, pieces],
  );
  const stacked = useMemo(() => tasks.filter((t) => !placed.some((p) => p.task.id === t.id)), [tasks, placed]);
  const visibleStack = agentFilter ? stacked.filter((t) => t.agent === agentFilter) : stacked;
  const isPast = (day: number, session: number) => day < now.day || (day === now.day && session < now.session);
  const partsIn = (day: number, session: number) => placed.filter((p) => p.day === day && p.session === session);
  const usedIn = (day: number, session: number) => partsIn(day, session).reduce((sum, p) => sum + p.usage, 0);
  const cells: SrsCell[] = days.flatMap((_, day) =>
    sessions.map((_, session) => ({ day, session, past: isPast(day, session), rem: limit - usedIn(day, session) })),
  );
  const dayName = (day: number) => {
    const d = days[day];
    return typeof d === "string" ? d : d.name;
  };

  const plannedFor = useRef("");
  const planKey = JSON.stringify([mode, stacked.map((t) => [t.id, t.usage]), cells]);
  useEffect(() => {
    if (mode !== "auto" || plannedFor.current === planKey) return;
    plannedFor.current = planKey;
    const plan = srsPlanAll(stacked, minPiece, cells);
    if (plan.length === 0) return;
    setPieces((cur) => [...cur.filter((p) => !plan.some((n) => n.id === p.id)), ...plan]);
    for (const { id, from: _from, ...part } of plan) {
      const task = stacked.find((t) => t.id === id);
      if (task) onPlace?.({ ...part, task });
    }
    // planKey covers the stack and the cells, which are new objects on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey]);

  const waiting = useRef(0);
  useEffect(() => {
    const before = waiting.current;
    waiting.current = stacked.length;
    if (before > 0 && stacked.length === 0) onScheduled?.(placed.filter((p) => !p.task.at));
  });

  useEffect(() => {
    if (!autoRun) return;
    const run = window.setTimeout(() => setMode("auto"), 800);
    return () => window.clearTimeout(run);
  }, [autoRun]);
  useEffect(() => {
    if (!autoRun || !loop) return;
    const next = window.setTimeout(
      () => {
        if (mode === "auto") setPieces([]);
        setMode(mode === "auto" ? "manual" : "auto");
      },
      mode === "auto" ? 2600 : 800,
    );
    return () => window.clearTimeout(next);
  }, [autoRun, loop, mode]);

  const focusTask = useRef<string | null>(null);
  useEffect(() => {
    const id = focusTask.current;
    if (id === null) return;
    focusTask.current = null;
    [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-task]") ?? [])].find((el) => el.dataset.task === id)?.focus();
  });

  const place = (id: string | null, day: number, session: number) => {
    setDragId(null);
    setHeld(null);
    setOverCell(null);
    const task = tasks.find((t) => t.id === id);
    if (!task || isPast(day, session)) return;
    const before = placed.filter((p) => p.task.id === id);
    if (before.length === 1 && before[0].day === day && before[0].session === session) return;
    const part = { day, session, usage: task.usage, part: 1, parts: 1 };
    setPieces((cur) => [...cur.filter((p) => p.id !== id), { ...part, id: task.id, from: srsSlot(task) }]);
    setSaid(words.placed(task.title, dayName(day), sessions[session]));
    if (before.length > 0) onMove?.({ ...part, task });
    else onPlace?.({ ...part, task });
  };
  const heldTask = tasks.find((t) => t.id === held);
  const lift = (task: ScheduledTask) => {
    const next = held === task.id ? null : task.id;
    setHeld(next);
    setSaid(next === null ? "" : words.held(task.title));
  };

  const card = (task: ScheduledTask, className: string, usage: number, part?: ScheduledPart, fixed = false) => (
    <div
      key={`${task.id}:${part?.part ?? 0}`}
      data-task={task.id}
      className={cn(className, fixed && "ui-srs__chip--fixed", ((dragId !== null && dragId !== task.id) || (agentFilter !== null && task.agent !== agentFilter)) && `${className}--faded`)}
      title={task.detail ?? task.title}
      {...(!fixed && {
        role: "button",
        tabIndex: 0,
        "aria-pressed": held === task.id,
        draggable: true,
        onClick: () => lift(task),
        onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          lift(task);
        },
        onDragStart: (e: DragEvent<HTMLElement>) => {
          e.dataTransfer.setData("text/plain", task.id);
          setHeld(null);
          setDragId(task.id);
        },
        onDragEnd: () => {
          setDragId(null);
          setOverCell(null);
        },
      })}
    >
      <span className="ui-srs__chiplogo" aria-hidden="true">{task.logo ?? task.agent?.[0] ?? "?"}</span>
      <span className="ui-srs__chiptitle">{task.title}</span>
      {part && part.parts > 1 ? <span className="ui-srs__chipsplit">{part.part}/{part.parts}</span> : null}
      <span className="ui-srs__chipuse">{words.usage(usage)}</span>
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={cn("ui-srs", className)}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || held === null) return;
        e.stopPropagation();
        focusTask.current = held;
        setHeld(null);
        setSaid("");
      }}
    >
      <style href="ui-srs" precedence="default">{SRS_CSS}</style>
      <div className="ui-srs__head">
        <div className="ui-srs__titles">
          <span className="ui-srs__title">{title ?? words.title}</span>
          {note ? <span className="ui-srs__note">{note}</span> : null}
        </div>
        {allAgents.length > 0 ? (
          <div className="ui-srs__agents">
            {allAgents.map((a) => (
              <button
                key={a}
                type="button"
                className={cn("ui-srs__agent", agentFilter === a && "ui-srs__agent--on")}
                aria-pressed={agentFilter === a}
                aria-label={words.only(a)}
                title={words.only(a)}
                onClick={() => setAgentFilter(agentFilter === a ? null : a)}
              >
                <span className="ui-srs__agentlogo">{a[0]}</span>
                <span className="ui-srs__agentname">{a}</span>
              </button>
            ))}
          </div>
        ) : null}
        <div className="ui-srs__mode" role="group" aria-label={words.mode}>
          {(["auto", "manual"] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={cn("ui-srs__modebtn", mode === m && "ui-srs__modebtn--on")}
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              {words[m]}
            </button>
          ))}
        </div>
      </div>
      <div className="ui-srs__gridwrap">
        <div className="ui-srs__grid" style={{ gridTemplateColumns: `auto repeat(${days.length}, minmax(130px, 1fr))` }}>
          <div className="ui-srs__corner" />
          {days.map((d, di) => (
            <div key={di} className="ui-srs__dayhead">
              <span>{dayName(di)}</span>
              {typeof d !== "string" && d.date ? <span className="ui-srs__daydate">{d.date}</span> : null}
            </div>
          ))}
          {sessions.map((s, si) => (
            <Fragment key={si}>
              <div className="ui-srs__rowhead">{s}</div>
              {days.map((_, di) => {
                const used = usedIn(di, si);
                const past = isPast(di, si);
                const key = `${di}:${si}`;
                return (
                  <div
                    key={di}
                    className={cn("ui-srs__cell", (overCell === key || used > limit) && "ui-srs__cell--over", past && "ui-srs__cell--past")}
                    onDragOver={(e) => {
                      if (past || dragId === null) return;
                      e.preventDefault();
                      setOverCell(key);
                    }}
                    onDragLeave={() => setOverCell((o) => (o === key ? null : o))}
                    onDrop={(e) => {
                      if (past) return;
                      e.preventDefault();
                      place(dragId, di, si);
                    }}
                  >
                    {di === now.day && si === now.session ? (
                      <>
                        <span className="ui-srs__nowline" />
                        <span className="ui-srs__nowdot" />
                      </>
                    ) : null}
                    <div className="ui-srs__chips">
                      {partsIn(di, si).map((p) => card(p.task, "ui-srs__chip", p.usage, p, past))}
                      {heldTask && !past ? (
                        <button
                          type="button"
                          className="ui-srs__here"
                          aria-label={words.placeOn(heldTask.title, dayName(di), s)}
                          onClick={() => {
                            focusTask.current = heldTask.id;
                            place(heldTask.id, di, si);
                          }}
                        >
                          {words.place}
                        </button>
                      ) : null}
                    </div>
                    {used > limit ? <span className="ui-srs__overtext">{words.over(used - limit)}</span> : null}
                    <div className="ui-srs__cellrem">
                      <div
                        className={cn("ui-srs__cellremfill", used > limit * 0.8 && "ui-srs__cellremfill--hot")}
                        style={{ width: `${Math.min(100, (used / Math.max(1, limit)) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>
      <div className="ui-srs__stack">
        <span className="ui-srs__stacklabel">{words.stack}</span>
        {visibleStack.map((t) => card(t, "ui-srs__stackcard", t.usage))}
        {visibleStack.length === 0 ? (
          <span className="ui-srs__stackempty">{stacked.length === 0 || agentFilter === null ? words.empty : words.emptyFor(agentFilter)}</span>
        ) : mode === "auto" ? (
          <span className="ui-srs__stackempty">{words.noRoom}</span>
        ) : null}
      </div>
      <span className="ui-srs__sr" role="status">{said}</span>
    </div>
  );
}
