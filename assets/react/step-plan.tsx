"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type PlanStepStatus = "pending" | "running" | "done" | "error";

export type PlanStep = {
  id: string;
  title: string;
  detail?: string;
  tool?: string;
  status?: PlanStepStatus;
  duration?: string;
  error?: string;
};

export interface StepPlanProps {
  /** Controlled steps: pair with onChange. */
  steps?: PlanStep[];
  /** Initial steps when uncontrolled – edits are kept inside the component. */
  defaultSteps?: PlanStep[];
  /** Review and edit, executing, or finished. Editing is only possible in draft. */
  status?: "draft" | "running" | "done";
  /** Every edit during review: rename, remove, reorder, add. */
  onChange?: (steps: PlanStep[]) => void;
  /** "Run plan" pressed – gets the steps in their final order. */
  onRun?: (steps: PlanStep[]) => void;
  /** Shows a Cancel button next to Run plan. */
  onCancel?: () => void;
  /** Shows "Retry from here" under failed steps. */
  onRetry?: (stepId: string) => void;
  /** The goal of the plan, shown as the heading. */
  title?: string;
  /** Estimated run time shown in review, e.g. "~2 min". */
  estimate?: string;
  /** Replaces the built-in English text. */
  labels?: Partial<PlanLabels>;
  className?: string;
}

export type PlanLabels = {
  plan: string;
  steps: (n: number) => string;
  /** Time of one step, updated ten times a second while it runs. */
  stepTime: (ms: number) => string;
  /** Time of the whole run. */
  time: (ms: number) => string;
  hint: string;
  move: (n: number) => string;
  moved: (title: string, n: number, total: number) => string;
  rename: (n: number) => string;
  remove: (n: number) => string;
  add: string;
  retry: string;
  run: string;
  runAgain: string;
  cancel: string;
  running: string;
  progress: (n: number, total: number) => string;
  stopped: string;
  failedAt: (n: number) => string;
  done: string;
  status: Record<PlanStepStatus, string>;
};

const LABELS: PlanLabels = {
  plan: "Plan",
  steps: (n) => `${n} ${n === 1 ? "step" : "steps"}`,
  stepTime: (ms) => (ms < 60_000 ? `${(ms / 1000).toFixed(1)}s` : fmtMs(ms)),
  time: fmtMs,
  hint: "Drag to reorder · double-click to rename",
  move: (n) => `Move step ${n}: drag, or press the up and down arrows`,
  moved: (title, n, total) => `${title}: step ${n} of ${total}`,
  rename: (n) => `Rename step ${n}`,
  remove: (n) => `Remove step ${n}`,
  add: "Add step",
  retry: "Retry from here",
  run: "Run plan",
  runAgain: "Run again",
  cancel: "Cancel",
  running: "Running",
  progress: (n, total) => `${n} of ${total}`,
  stopped: "Stopped",
  failedAt: (n) => `step ${n} failed`,
  done: "Done",
  status: { pending: "Waiting", running: "Running", done: "Done", error: "Failed" },
};

function fmtMs(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${s}s`;
}

function newStepId(): string {
  return `step-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4)}`;
}

const APL_CSS = `
.ui-apl, .ui-apl * { box-sizing: border-box; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-apl {
  --ui-apl-surface: var(--jk-surface, #ffffff);
  --ui-apl-border: var(--jk-line-strong, #dfe1e3);
  --ui-apl-line: var(--jk-line, #ececed);
  --ui-apl-ink: var(--jk-ink, #18181b);
  --ui-apl-muted: var(--jk-sub, #61666a);
  --ui-apl-focus: var(--jk-focus, #0a7d17);
  --ui-apl-primary: var(--jk-primary, #0abe3a);
  --ui-apl-primary-hover: var(--jk-primary-hover, #09a834);
  --ui-apl-on-primary: var(--jk-on-primary, #ffffff);
  --ui-apl-run: var(--jk-primary, #0abe3a);
  --ui-apl-soft: var(--jk-fill, #f6f6f7);
  --ui-apl-bad: var(--jk-red-text, #c8360a);
  --ui-apl-bad-tint: var(--jk-pink-tint, #fde8ee);
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--ui-apl-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-apl-surface);
  color: var(--ui-apl-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-apl svg { display: block; flex: none; }
.ui-apl__head { padding: 12px 14px 8px; }
.ui-apl__meta { display: flex; align-items: center; gap: 6px; font-size: var(--jk-text-small, 12.5px); color: var(--ui-apl-muted); }
.ui-apl__est { display: flex; align-items: center; gap: 5px; margin-left: auto; }
.ui-apl__title { margin-top: 7px; font-size: var(--jk-text-body, 15px); font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
.ui-apl__list { list-style: none; margin: 0; padding: 0 14px 6px; transition: padding 0.25s ease; }
.ui-apl--draft .ui-apl__list { padding: 0 8px 0 10px; }
.ui-apl__step { position: relative; display: flex; gap: 8px; padding: 4px 0 8px; }
.ui-apl--draft .ui-apl__step { padding: 6px 7px 6px 28px; border-radius: var(--jk-radius-s, 8px); cursor: grab; user-select: none; -webkit-user-select: none; }
.ui-apl--draft .ui-apl__step:hover { background: var(--ui-apl-soft); }
.ui-apl--sorting .ui-apl__step { transition: transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1); }
.ui-apl--sorting .ui-apl__step:hover { background: none; }
.ui-apl--sorting .ui-apl__step--held, .ui-apl--sorting .ui-apl__step--held:hover {
  z-index: 1;
  background: var(--ui-apl-surface);
  box-shadow: 0 0 0 1px var(--ui-apl-border), 0 8px 20px -6px rgb(0 0 0 / 28%);
  cursor: grabbing;
  transition: none;
}
.ui-apl .ui-apl__grip {
  position: absolute;
  left: 2px;
  top: 7px;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0 0;
  border: 0;
  border-radius: var(--jk-radius-s, 8px);
  background: none;
  color: var(--ui-apl-muted);
  cursor: inherit;
  opacity: 0.42;
  touch-action: none;
}
.ui-apl__step:hover .ui-apl__grip, .ui-apl__step--held .ui-apl__grip, .ui-apl .ui-apl__grip:focus-visible { opacity: 1; }
.ui-apl__mark { position: relative; flex: none; width: 22px; }
.ui-apl__dot {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 1px solid var(--ui-apl-border);
  border-radius: 50%;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-apl-muted);
  font-variant-numeric: tabular-nums;
}
.ui-apl__dot--running { border-color: transparent; color: var(--ui-apl-run); }
.ui-apl__dot--done { border-color: transparent; background: var(--ui-apl-run); color: var(--ui-apl-surface); animation: ui-apl-pop 0.3s ease-out; }
.ui-apl__dot--error { border-color: transparent; background: var(--ui-apl-bad-tint); color: var(--ui-apl-bad); }
.ui-apl__rail { position: absolute; left: 10px; top: 26px; bottom: -14px; width: 2px; background: var(--ui-apl-border); }
.ui-apl__rail::after { content: ""; position: absolute; inset: 0; background: var(--ui-apl-run); transform: scaleY(0); transform-origin: top; }
.ui-apl__rail--done::after { transform: none; transition: transform 0.4s ease-out; }
.ui-apl__body { flex: 1; min-width: 0; padding-top: 1px; }
.ui-apl__name-row { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 6px; }
.ui-apl__name { font-size: var(--jk-text-ui, 13.5px); font-weight: 550; line-height: 18px; overflow-wrap: anywhere; }
.ui-apl__step--waiting .ui-apl__name { color: var(--ui-apl-muted); }
.ui-apl__sub { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 6px; margin-top: 2px; font-size: var(--jk-text-small, 12.5px); line-height: 17px; color: var(--ui-apl-muted); }
.ui-apl__tool { padding: 0 6px; border-radius: var(--jk-radius-xs, 6px); border: 0; background: var(--ui-apl-soft); font-family: inherit; font-size: var(--jk-text-caption, 11px); line-height: 17px; color: var(--ui-apl-muted); overflow-wrap: anywhere; }
.ui-apl__time { flex: none; padding-top: 1px; font-size: var(--jk-text-small, 12.5px); line-height: 18px; color: var(--ui-apl-muted); font-variant-numeric: tabular-nums; }
.ui-apl__time--live { color: var(--ui-apl-ink); }
.ui-apl__err { margin-top: 5px; font-size: var(--jk-text-small, 12.5px); line-height: 17px; color: var(--ui-apl-bad); overflow-wrap: anywhere; }
.ui-apl .ui-apl__edit {
  display: block;
  width: 100%;
  min-width: 0;
  height: 26px;
  margin: -3px 0 -3px -6px;
  padding: 0 6px;
  border: 1px solid var(--ui-apl-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-apl-surface);
  color: inherit;
  font: inherit;
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 550;
  cursor: text;
  user-select: text;
  -webkit-user-select: text;
}
.ui-apl__ops { flex: none; display: flex; gap: 2px; opacity: 0; }
.ui-apl__step:hover .ui-apl__ops, .ui-apl__ops:focus-within { opacity: 1; }
.ui-apl--sorting .ui-apl__step .ui-apl__ops { opacity: 0; }
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-apl {
  --ui-apl-surface: var(--jk-surface, #1b1c1f);
  --ui-apl-border: var(--jk-line-strong, #393c40);
  --ui-apl-line: var(--jk-line, #2e2f33);
  --ui-apl-ink: var(--jk-ink, #fafafa);
  --ui-apl-muted: var(--jk-sub, #a1a1aa);
  --ui-apl-focus: var(--jk-focus, #64c563);
  --ui-apl-primary: var(--jk-primary, #0abe3a);
  --ui-apl-primary-hover: var(--jk-primary-hover, #09a834);
  --ui-apl-on-primary: var(--jk-on-primary, #ffffff);
  --ui-apl-run: var(--jk-primary, #0abe3a);
  --ui-apl-soft: var(--jk-fill, #242528);
  --ui-apl-bad: var(--jk-red-text, #ff6c47);
  --ui-apl-bad-tint: var(--jk-pink-tint, #3b2c30);
}
@media (hover: none) { .ui-apl .ui-apl__grip, .ui-apl__ops { opacity: 1; } }
.ui-apl .ui-apl__op { display: grid; place-items: center; width: 24px; height: 24px; padding: 0 0; border: 0; border-radius: var(--jk-radius-xs, 6px); background: none; color: var(--ui-apl-muted); cursor: pointer; }
.ui-apl .ui-apl__op:hover { background: color-mix(in srgb, var(--ui-apl-ink) 9%, transparent); color: var(--ui-apl-ink); }
.ui-apl__new { display: flex; align-items: center; min-height: 32px; margin: 0 10px 8px 12px; padding: 0 7px 0 28px; }
.ui-apl__new > svg { margin-right: 11px; }
.ui-apl .ui-apl__add { display: flex; align-items: center; gap: 8px; flex: 1; min-height: 32px; padding: 0 0; border: 0; border-radius: var(--jk-radius-xs, 6px); background: none; font: inherit; font-size: var(--jk-text-ui, 13.5px); color: var(--ui-apl-muted); text-align: left; cursor: pointer; }
.ui-apl .ui-apl__add:hover { color: var(--ui-apl-ink); }
.ui-apl__plus { width: 22px; padding: 4px; }
.ui-apl__tray { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 46px; padding: 7px 10px 7px 14px; border-top: 1px solid var(--ui-apl-border); font-size: var(--jk-text-small, 12.5px); color: var(--ui-apl-muted); }
.ui-apl__note { flex: 1 1 150px; min-width: 0; display: flex; align-items: center; gap: 7px; }
.ui-apl__note--bad { color: var(--ui-apl-bad); }
.ui-apl__note .ui-apl__dot { width: 18px; height: 18px; }
.ui-apl__spin { color: var(--ui-apl-run); animation: ui-apl-spin 0.9s steps(8) infinite; }
.ui-apl__glow {
  background: linear-gradient(90deg, currentColor 40%, color-mix(in srgb, currentColor 28%, transparent) 50%, currentColor 60%) 0 0 / 300% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: ui-apl-glow 2s linear infinite;
}
.ui-apl__acts { display: flex; gap: 6px; margin-left: auto; }
.ui-apl__total { margin-right: 6px; font-variant-numeric: tabular-nums; }
.ui-apl .ui-apl__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--ui-apl-border);
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-apl-surface);
  color: var(--ui-apl-ink);
  font: inherit;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 550;
  white-space: nowrap;
  cursor: pointer;
}
.ui-apl .ui-apl__btn:hover { background: var(--ui-apl-soft); }
.ui-apl .ui-apl__btn--run { border-color: transparent; background: var(--ui-apl-primary); color: var(--ui-apl-on-primary); }
.ui-apl .ui-apl__btn--run:hover { background: var(--ui-apl-primary-hover); }
.ui-apl .ui-apl__btn:disabled { opacity: 0.45; cursor: default; }
.ui-apl .ui-apl__body .ui-apl__btn { margin-top: 8px; }
.ui-apl .ui-apl__btn:focus-visible,
.ui-apl .ui-apl__op:focus-visible,
.ui-apl .ui-apl__grip:focus-visible,
.ui-apl .ui-apl__add:focus-visible,
.ui-apl .ui-apl__edit:focus-visible { outline: 2px solid var(--ui-apl-focus); outline-offset: 1px; }
.ui-apl__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@keyframes ui-apl-spin { to { transform: rotate(360deg); } }
@keyframes ui-apl-pop { from { transform: scale(0.5); } 60% { transform: scale(1.12); } }
@keyframes ui-apl-glow { from { background-position: 100% 0; } to { background-position: 0 0; } }
@media (prefers-reduced-motion: reduce) {
  .ui-apl__spin, .ui-apl__glow, .ui-apl__dot--done { animation: none; }
  .ui-apl__list, .ui-apl--sorting .ui-apl__step, .ui-apl__rail--done::after { transition: none; }
}
`;

function Glyph({ d, size = 14, className }: { d: string; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="ui-apl__spin" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M8 1.6v2.8" opacity={0.2 + i * 0.11} transform={`rotate(${i * 45} 8 8)`} />
      ))}
    </svg>
  );
}

function StepDot({ status, n }: { status: PlanStepStatus; n: number }) {
  return (
    <span className={`ui-apl__dot ui-apl__dot--${status}`} aria-hidden="true">
      {status === "done" ? <Glyph d="m4.4 8.3 2.4 2.4 4.8-5.2" /> : status === "running" ? <Spinner /> : status === "error" ? <Glyph d="M8 4v4.6M8 11.7v.1" /> : n}
    </span>
  );
}

function TitleField({ value, label, onDone }: { value: string; label: string; onDone: (title: string | null, key?: "Enter") => void }) {
  const [draft, setDraft] = useState(value);
  const closed = useRef(false);
  const close = (title: string | null, key?: "Enter") => {
    if (closed.current) return;
    closed.current = true;
    onDone(title?.trim() || null, key);
  };
  return (
    <input
      className="ui-apl__edit"
      autoFocus
      value={draft}
      aria-label={label}
      onFocus={(e) => {
        closed.current = false;
        e.target.select();
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => close(draft)}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Enter") {
          e.preventDefault();
          close(draft, "Enter");
        }
        if (e.key === "Escape") {
          e.stopPropagation();
          close(null);
        }
      }}
    />
  );
}

type Phase = "draft" | "running" | "failed" | "done";

/** Times the run and its current step; a retry goes on from the time already spent. */
function useRunClock(phase: Phase, stepId: string | undefined) {
  const [clock, setClock] = useState({ total: 0, step: 0 });
  const last = useRef<Phase>("draft");
  const stepStart = useRef(0);
  useEffect(() => {
    stepStart.current = Date.now();
    setClock((c) => ({ ...c, step: 0 }));
  }, [stepId]);
  useEffect(() => {
    const from = last.current;
    last.current = phase;
    if (phase !== "running") return;
    if (from === "draft" || from === "done") setClock((c) => ({ ...c, total: 0 }));
    let before = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const spent = now - before;
      before = now;
      setClock((c) => ({ total: c.total + spent, step: now - stepStart.current }));
    }, 100);
    return () => clearInterval(timer);
  }, [phase]);
  return clock;
}

function moveItem<T>(list: T[], from: number, to: number) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

type Drag = { id: string; from: number; to: number; dy: number; height: number };
type Press = { id: string; from: number; y: number; rows: { top: number; height: number }[]; moving: boolean };

/** Rows follow the pointer; the others make room while it moves, and the order changes on release. */
function useSortable(ids: string[], onMove: (from: number, to: number) => void) {
  const rows = useRef(new Map<string, HTMLLIElement>());
  const press = useRef<Press | null>(null);
  const landing = useRef<{ id: string; dy: number } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  const stop = () => {
    press.current = null;
    setDrag(null);
  };
  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const cancel = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      press.current = null;
      setDrag(null);
    };
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, [dragging]);
  useLayoutEffect(() => {
    const land = landing.current;
    if (!land || dragging) return;
    landing.current = null;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    rows.current.get(land.id)?.animate([{ transform: `translateY(${land.dy}px)` }, { transform: "none" }], { duration: 180, easing: "ease-out" });
  });

  const rowProps = (id: string, index: number) => ({
    ref: (el: HTMLLIElement | null) => {
      if (el) rows.current.set(id, el);
      else rows.current.delete(id);
    },
    style: !drag
      ? undefined
      : drag.id === id
        ? { transform: `translateY(${drag.dy}px)` }
        : { transform: `translateY(${index > drag.from && index <= drag.to ? -drag.height : index < drag.from && index >= drag.to ? drag.height : 0}px)` },
    onPointerDown: (e: ReactPointerEvent<HTMLLIElement>) => {
      const target = e.target as Element;
      const grip = target.closest("[data-grip]");
      if (e.button !== 0 || (!grip && (e.pointerType === "touch" || target.closest("button, input")))) return;
      const boxes = ids.map((row) => rows.current.get(row)!.getBoundingClientRect());
      const zoom = e.currentTarget.currentCSSZoom ?? 1;
      press.current = { id, from: index, y: e.clientY, rows: boxes.map(({ top, height }) => ({ top: top / zoom, height: height / zoom })), moving: false };
    },
    onPointerMove: (e: ReactPointerEvent<HTMLLIElement>) => {
      const held = press.current;
      if (!held || held.id !== id) return;
      if (e.buttons === 0) return stop();
      if (!held.moving) {
        if (Math.abs(e.clientY - held.y) < 4) return;
        held.moving = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      const { rows: boxes, from } = held;
      const own = boxes[from];
      const end = boxes[boxes.length - 1];
      const dy = Math.min(end.top + end.height - own.top - own.height, Math.max(boxes[0].top - own.top, (e.clientY - held.y) / (e.currentTarget.currentCSSZoom ?? 1)));
      const middle = (row: { top: number; height: number }) => row.top + row.height / 2;
      const down = boxes.filter((row, i) => i > from && own.top + own.height + dy > middle(row)).length;
      const up = boxes.filter((row, i) => i < from && own.top + dy < middle(row)).length;
      setDrag({ id, from, to: from + down - up, dy, height: own.height });
    },
    onPointerUp: () => {
      const held = press.current;
      if (held?.moving && drag) {
        const crossed = drag.to > drag.from ? held.rows.slice(drag.from + 1, drag.to + 1) : held.rows.slice(drag.to, drag.from);
        const shift = crossed.reduce((sum, row) => sum + row.height, 0) * Math.sign(drag.to - drag.from);
        landing.current = { id, dy: drag.dy - shift };
        if (drag.to !== drag.from) onMove(drag.from, drag.to);
      }
      stop();
    },
    onPointerCancel: stop,
  });
  /** Place a row would take if it were dropped now */
  const placeOf = (id: string, index: number) =>
    !drag ? index : drag.id === id ? drag.to : index > drag.from && index <= drag.to ? index - 1 : index < drag.from && index >= drag.to ? index + 1 : index;
  return { drag, rowProps, placeOf };
}

export function StepPlan({
  steps,
  defaultSteps = [],
  status = "draft",
  onChange,
  onRun,
  onCancel,
  onRetry,
  title,
  estimate,
  labels,
  className,
}: StepPlanProps) {
  const words = { ...LABELS, ...labels };
  const [inner, setInner] = useState<PlanStep[]>(defaultSteps);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(0);
  const [said, setSaid] = useState("");
  const root = useRef<HTMLElement>(null);
  const focusNext = useRef<string | null>(null);
  const list = steps ?? inner;
  const draft = status === "draft";
  const current = draft ? -1 : list.findIndex((s) => s.status === "running");
  const failed = draft ? -1 : list.findIndex((s) => s.status === "error");
  const phase: Phase = status === "running" && failed >= 0 && current < 0 ? "failed" : status;
  const clock = useRunClock(phase, list[current]?.id);

  useLayoutEffect(() => {
    if (!focusNext.current) return;
    root.current?.querySelector<HTMLElement>(focusNext.current)?.focus();
    focusNext.current = null;
  });

  const commit = (next: PlanStep[]) => {
    if (steps === undefined) setInner(next);
    onChange?.(next);
  };
  const reorder = (from: number, to: number) => {
    if (to < 0 || to >= list.length) return;
    commit(moveItem(list, from, to));
    setSaid(words.moved(list[from].title, to + 1, list.length));
  };
  const { drag, rowProps, placeOf } = useSortable(list.map((s) => s.id), reorder);
  const grip = (id: string) => `[data-grip="${CSS.escape(id)}"]`;

  return (
    <section ref={root} className={cn("ui-apl", draft && "ui-apl--draft", drag && "ui-apl--sorting", className)} aria-label={title ?? words.plan}>
      <style href="ui-apl" precedence="default">{APL_CSS}</style>
      <div className="ui-apl__head">
        <div className="ui-apl__meta">
          <Glyph d="M6 3.5h8M6 8h8M6 12.5h8M2.2 3.5h.1M2.2 8h.1M2.2 12.5h.1" size={15} />
          <span>{words.plan} · {words.steps(list.length)}</span>
          {draft && estimate !== undefined && (
            <span className="ui-apl__est">
              <Glyph d="M8 1.7a6.3 6.3 0 1 1 0 12.6A6.3 6.3 0 0 1 8 1.7M8 4.6V8l2.2 1.5" size={15} />
              {estimate}
            </span>
          )}
        </div>
        {title !== undefined && <div className="ui-apl__title">{title}</div>}
      </div>
      <ol className="ui-apl__list">
        {list.map((s, i) => {
          const st: PlanStepStatus = draft ? "pending" : (s.status ?? "pending");
          const n = placeOf(s.id, i) + 1;
          return (
            <li
              key={s.id}
              className={cn("ui-apl__step", !draft && st === "pending" && "ui-apl__step--waiting", drag?.id === s.id && "ui-apl__step--held")}
              {...(draft && editing !== s.id ? rowProps(s.id, i) : undefined)}
            >
              {draft && (
                <button
                  type="button"
                  className="ui-apl__grip"
                  data-grip={s.id}
                  aria-label={words.move(i + 1)}
                  onKeyDown={(e) => {
                    const to = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : null;
                    if (to === null || drag) return;
                    e.preventDefault();
                    focusNext.current = grip(s.id);
                    reorder(i, to);
                  }}
                >
                  <Glyph d="M6 3.5v.1M6 8v.1M6 12.5v.1M10 3.5v.1M10 8v.1M10 12.5v.1" />
                </button>
              )}
              <span className="ui-apl__mark">
                <StepDot status={st} n={n} />
                {!draft && i < list.length - 1 && <span className={cn("ui-apl__rail", st === "done" && "ui-apl__rail--done")} />}
                {!draft && <span className="ui-apl__sr">{words.status[st]}</span>}
              </span>
              <div className="ui-apl__body">
                {draft && editing === s.id ? (
                  <TitleField
                    value={s.title}
                    label={words.rename(i + 1)}
                    onDone={(next, key) => {
                      setEditing(null);
                      if (key) focusNext.current = grip(s.id);
                      if (next && next !== s.title) commit(list.map((step) => (step.id === s.id ? { ...step, title: next } : step)));
                    }}
                  />
                ) : (
                  <div className="ui-apl__name-row">
                    <div className="ui-apl__name" onDoubleClick={draft ? () => setEditing(s.id) : undefined}>{s.title}</div>
                    {s.detail === undefined && s.tool !== undefined && <span className="ui-apl__tool">{s.tool}</span>}
                  </div>
                )}
                {s.detail !== undefined && (
                  <div className="ui-apl__sub">
                    <span>{s.detail}</span>
                    {s.tool !== undefined && <span className="ui-apl__tool">{s.tool}</span>}
                  </div>
                )}
                {st === "error" && s.error !== undefined && <div className="ui-apl__err">{s.error}</div>}
                {st === "error" && onRetry !== undefined && (
                  <button type="button" className="ui-apl__btn" onClick={() => onRetry(s.id)}>
                    <Glyph d="M13.5 8A5.5 5.5 0 1 1 11.7 3.9M13.5 1.9v3.2h-3.2" />
                    {words.retry}
                  </button>
                )}
              </div>
              {st === "running" && <span className="ui-apl__time ui-apl__time--live">{words.stepTime(clock.step)}</span>}
              {st === "done" && s.duration !== undefined && <span className="ui-apl__time">{s.duration}</span>}
              {draft && editing !== s.id && (
                <span className="ui-apl__ops">
                  <button type="button" className="ui-apl__op" aria-label={words.rename(i + 1)} onClick={() => setEditing(s.id)}>
                    <Glyph d="m10.8 2.8 2.4 2.4L5.6 12.8l-3 .6.6-3z" />
                  </button>
                  <button
                    type="button"
                    className="ui-apl__op"
                    aria-label={words.remove(i + 1)}
                    onClick={() => {
                      focusNext.current = ".ui-apl__add";
                      commit(list.filter((step) => step.id !== s.id));
                    }}
                  >
                    <Glyph d="m4 4 8 8M12 4l-8 8" />
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {draft && (
        <div className="ui-apl__new">
          {adding > 0 ? (
            <>
              <Glyph className="ui-apl__plus" d="M8 2v12M2 8h12" size={22} />
              <TitleField
                key={adding}
                value=""
                label={words.add}
                onDone={(next, key) => {
                  setAdding(next && key ? adding + 1 : 0);
                  if (!next) focusNext.current = key ? ".ui-apl__add" : null;
                  if (next) commit([...list, { id: newStepId(), title: next }]);
                }}
              />
            </>
          ) : (
            <button type="button" className="ui-apl__add" onClick={() => setAdding(1)}>
              <Glyph className="ui-apl__plus" d="M8 2v12M2 8h12" size={22} />
              {words.add}
            </button>
          )}
        </div>
      )}
      <div className="ui-apl__tray">
        <span className={cn("ui-apl__note", phase === "failed" && "ui-apl__note--bad")} role={draft ? undefined : "status"}>
          {phase === "draft" && words.hint}
          {phase === "running" && (
            <>
              <Spinner />
              <span><span className="ui-apl__glow">{words.running}</span> · {words.progress(current >= 0 ? current + 1 : list.filter((s) => s.status === "done").length, list.length)}</span>
            </>
          )}
          {phase === "failed" && <><StepDot status="error" n={0} />{words.stopped} · {words.failedAt(failed + 1)}</>}
          {phase === "done" && <><StepDot status="done" n={0} />{words.done} · {words.steps(list.length)}</>}
        </span>
        {(phase === "running" || (phase === "done" && clock.total > 0)) && <span className="ui-apl__total">{words.time(clock.total)}</span>}
        <span className="ui-apl__acts">
          {draft && onCancel !== undefined && <button type="button" className="ui-apl__btn" onClick={onCancel}>{words.cancel}</button>}
          {(draft || phase === "done") && onRun !== undefined && (
            <button type="button" className="ui-apl__btn ui-apl__btn--run" disabled={list.length === 0} onClick={() => onRun(list)}>
              <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 2.2a.7.7 0 0 1 1.06-.6l6.1 3.8a.7.7 0 0 1 0 1.2l-6.1 3.8A.7.7 0 0 1 3 9.8z" /></svg>
              {draft ? words.run : words.runAgain}
            </button>
          )}
        </span>
      </div>
      <span className="ui-apl__sr" role="status">{said}</span>
    </section>
  );
}
