"use client";

import { useEffect, useMemo, useRef, useState, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Brain = (props: IconProps) => <Icon {...props}><path d="M12 18V5" /><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4" /><path d="M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294" /><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77" /><path d="M18 18a4 4 0 0 0 2-7.465" /><path d="M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517" /><path d="M6 18a4 4 0 0 1-2-7.465" /><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77" /></Icon>;
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const FileText = (props: IconProps) => <Icon {...props}><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></Icon>;
const Pause = (props: IconProps) => <Icon {...props}><rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" /></Icon>;
const Pencil = (props: IconProps) => <Icon {...props}><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></Icon>;
const Play = (props: IconProps) => <Icon {...props}><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" /></Icon>;
const PenLine = (props: IconProps) => <Icon {...props}><path d="M13 21h8" /><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /></Icon>;
const Search = (props: IconProps) => <Icon {...props}><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></Icon>;
const Square = (props: IconProps) => <Icon {...props}><rect width="18" height="18" x="3" y="3" rx="2" /></Icon>;
const Terminal = (props: IconProps) => <Icon {...props}><path d="M12 19h8" /><path d="m4 17 6-6-6-6" /></Icon>;
const Wrench = (props: IconProps) => <Icon {...props}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type IslandStepKind = "think" | "search" | "read" | "edit" | "run" | "write" | "tool";

export type IslandStep = {
  id: string;
  /** Picks the step's glyph in the panel — and its color while the agent is on it. */
  kind?: IslandStepKind;
  /** What the agent does. */
  label: string;
  /** A short fact on the right in the panel. */
  detail?: string;
};

export type IslandAgent = {
  id?: string;
  name: string;
  color?: string;
};

export type IslandStatus = "idle" | "working" | "paused" | "done";

const KIND_ICON: Record<IslandStepKind, typeof Brain> = {
  think: Brain,
  search: Search,
  read: FileText,
  edit: Pencil,
  run: Terminal,
  write: PenLine,
  tool: Wrench,
};

const KIND_COLOR: Record<IslandStepKind, string> = {
  think: "#8b5cf6",
  search: "#4f6bed",
  read: "#0891b2",
  edit: "#d97706",
  run: "#16a34a",
  write: "#db2777",
  tool: "#6b7280",
};

/** Every text the component writes itself. */
export type StatusPillLabels = {
  status: Record<IslandStatus, string>;
  close: string;
  pause: string;
  resume: string;
  stop: string;
  empty: string;
  elapsed: (seconds: number) => string;
};

const LABELS: StatusPillLabels = {
  status: { idle: "Idle", working: "Working", paused: "Paused", done: "Done" },
  close: "Close",
  pause: "Pause",
  resume: "Resume",
  stop: "Stop",
  empty: "No steps yet",
  elapsed: formatElapsed,
};

function hashString(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** A 3x3 pixel mark mirrored left-right, deterministic from the seed string. */
function pixelCells(seed: string): boolean[] {
  const hash = hashString(seed);
  const cells: boolean[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const mirrored = col < 2 ? col : 2 - col;
      const bit = (hash >> (row * 3 + mirrored)) & 1;
      cells.push(bit === 1);
    }
  }
  return cells;
}

function PixelMark({ seed, color }: { seed: string; color: string }) {
  const cells = useMemo(() => pixelCells(seed), [seed]);
  return (
    <svg className="ui-ais__mark" viewBox="0 0 3 3" aria-hidden shapeRendering="crispEdges">
      {cells.map((filled, index) =>
        filled ? <rect key={index} x={index % 3} y={Math.floor(index / 3)} width="1" height="1" fill={color} /> : null,
      )}
    </svg>
  );
}

function formatElapsed(seconds: number) {
  const whole = Math.max(0, Math.round(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole / 60) % 60;
  const rest = String(whole % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

function StatusRing({ status, progress }: { status: IslandStatus; progress?: number }) {
  const radius = 7;
  const circumference = 2 * Math.PI * radius;
  const filled =
    status === "done" ? circumference : progress !== undefined ? circumference * Math.min(1, Math.max(0, progress)) : circumference * 0.28;
  const spinning = progress === undefined && status === "working";
  return (
    <svg
      className={cn("ui-ais__ring", spinning && "ui-ais__ring--spin")}
      viewBox="0 0 20 20"
      aria-hidden
    >
      <circle cx="10" cy="10" r={radius} className="ui-ais__ringtrack" fill="none" strokeWidth="2.4" />
      <circle
        cx="10"
        cy="10"
        r={radius}
        className={cn("ui-ais__ringfill", `ui-ais__ringfill--${status}`)}
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 10 10)"
      />
    </svg>
  );
}

function StepList({ steps, status }: { steps: IslandStep[]; status: IslandStatus }) {
  const listRef = useRef<HTMLOListElement | null>(null);
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [steps.length]);
  return (
    <ol className="ui-ais__steps" ref={listRef}>
      {steps.map((step, index) => {
        const Icon = KIND_ICON[step.kind ?? "think"];
        const active = index === steps.length - 1 && status === "working";
        return (
          <li
            key={step.id}
            className={cn("ui-ais__step", active && "ui-ais__step--active")}
            style={active ? { color: `color-mix(in srgb, ${KIND_COLOR[step.kind ?? "think"]} 65%, var(--ui-ais-ink))` } : undefined}
          >
            <Icon className="ui-ais__stepicon" aria-hidden />
            <span className="ui-ais__steplabel">{step.label}</span>
            {step.detail && <span className="ui-ais__stepdetail">{step.detail}</span>}
          </li>
        );
      })}
    </ol>
  );
}

const ISLAND_CSS = `
.ui-ais, .ui-ais * { box-sizing: border-box; }
:where(.ui-ais :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ais {
  --ui-ais-surface: var(--jk-surface, #ffffff);
  --ui-ais-soft: var(--jk-fill, #f4f4f5);
  --ui-ais-border: var(--jk-line-strong, #e4e4e7);
  --ui-ais-ink: var(--jk-ink, #18181b);
  --ui-ais-muted: var(--jk-sub, #71717a);
  --ui-ais-blue: var(--jk-blue, #2563eb);
  --ui-ais-green: var(--jk-green-text, #15803d);
  --ui-ais-amber: var(--jk-warm-text, #b45309);
  --ui-ais-red: var(--jk-red-text, #c81e1e);
  --ui-ais-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ais {
  --ui-ais-surface: var(--jk-surface, #18181b);
  --ui-ais-soft: var(--jk-fill, #27272a);
  --ui-ais-border: var(--jk-line-strong, #3f3f46);
  --ui-ais-ink: var(--jk-ink, #fafafa);
  --ui-ais-muted: var(--jk-sub, #a1a1aa);
  --ui-ais-blue: var(--jk-blue, #60a5fa);
  --ui-ais-green: var(--jk-green-text, #4ade80);
  --ui-ais-amber: var(--jk-warm-text, #fbbf24);
  --ui-ais-red: var(--jk-red-text, #f87171);
  --ui-ais-red-fill: var(--jk-red, #f44712);
}
.ui-ais {
  position: relative;
  display: inline-flex;
  max-width: min(340px, 100%);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-ais-ink);
}

.ui-ais .ui-ais__pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--ui-ais-border);
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-ais-surface);
  box-shadow: 0 2px 10px rgb(0 0 0 / 8%);
  padding: 4px 10px 4px 7px;
  font: inherit;
  color: inherit;
  cursor: pointer;
  max-width: 100%;
}
.ui-ais .ui-ais__pill:focus-visible, .ui-ais .ui-ais__btn:focus-visible, .ui-ais .ui-ais__close:focus-visible { outline: 2px solid var(--ui-ais-blue); outline-offset: 2px; }
.ui-ais .ui-ais__pill:hover { border-color: color-mix(in srgb, var(--ui-ais-blue) 45%, var(--ui-ais-border)); }

.ui-ais__mark { width: 16px; height: 16px; flex-shrink: 0; border-radius: 3px; }
.ui-ais__name { font-size: var(--jk-text-small, 12.5px); font-weight: 650; flex-shrink: 0; }
.ui-ais__what {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-ais-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.ui-ais__ring { width: 16px; height: 16px; flex-shrink: 0; }
.ui-ais__ringtrack { stroke: color-mix(in srgb, var(--ui-ais-muted) 25%, transparent); }
.ui-ais__ringfill { stroke: var(--ui-ais-blue); }
.ui-ais__ringfill--paused { stroke: var(--ui-ais-amber); }
.ui-ais__ringfill--done { stroke: var(--ui-ais-green); }
.ui-ais__ringfill--idle { stroke: none; }
.ui-ais__ring--spin { animation: ui-ais-spin 1.1s linear infinite; }
@keyframes ui-ais-spin { to { transform: rotate(360deg); } }

.ui-ais__elapsed { font-size: var(--jk-text-caption, 11px); color: var(--ui-ais-muted); font-variant-numeric: tabular-nums; flex-shrink: 0; }

.ui-ais__panel {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 40;
  width: min(320px, calc(100vw - 32px));
  border: 1px solid var(--ui-ais-border);
  border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-ais-surface);
  box-shadow: 0 12px 32px rgb(0 0 0 / 16%);
  padding: 8px 12px 9px;
}

.ui-ais__panelhead { display: flex; align-items: center; gap: 6px; }
.ui-ais__panelname { font-size: var(--jk-text-small, 12.5px); font-weight: 650; flex: 1; min-width: 0; overflow-wrap: anywhere; }
.ui-ais__empty { margin-top: 10px; font-size: var(--jk-text-caption, 11px); color: var(--ui-ais-muted); }

.ui-ais__statusicon { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-ais-muted); }
.ui-ais__statusicon svg { width: 14px; height: 14px; }
.ui-ais__statusicon--working { color: var(--ui-ais-blue); }
.ui-ais__statusicon--paused { color: var(--ui-ais-amber); }
.ui-ais__statusicon--done { color: var(--ui-ais-green); }

.ui-ais .ui-ais__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  background: transparent;
  color: var(--ui-ais-muted);
  border-radius: var(--jk-radius-xs, 6px);
  padding: 3px;
  cursor: pointer;
}
.ui-ais__close svg { width: 14px; height: 14px; }
.ui-ais .ui-ais__close:hover { color: var(--ui-ais-ink); background: var(--ui-ais-soft); }

.ui-ais__steps { list-style: none; margin: 10px 0 0; padding: 0 0; display: flex; flex-direction: column; gap: 2px; max-height: 200px; overflow-y: auto; }
.ui-ais__step { display: flex; align-items: center; gap: 6px; font-size: var(--jk-text-caption, 11px); padding: 4px 6px; border-radius: var(--jk-radius-s, 8px); color: var(--ui-ais-muted); }
.ui-ais__step--active { background: var(--ui-ais-soft); font-weight: 600; }
.ui-ais__stepicon { width: 13px; height: 13px; flex-shrink: 0; }
.ui-ais__steplabel { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-ais__stepdetail { flex-shrink: 0; font-size: var(--jk-text-caption, 11px); color: var(--ui-ais-muted); font-variant-numeric: tabular-nums; }

.ui-ais__foot { display: flex; gap: 6px; margin-top: 11px; padding-top: 10px; border-top: 1px solid color-mix(in srgb, var(--ui-ais-border) 70%, transparent); }

.ui-ais .ui-ais__btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--ui-ais-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-ais-surface);
  color: var(--ui-ais-ink);
  font-family: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  min-height: 24px; padding: 0 9px;
  cursor: pointer;
}
.ui-ais__btn svg { width: 13px; height: 13px; }
.ui-ais .ui-ais__btn:hover { border-color: color-mix(in srgb, var(--ui-ais-blue) 45%, var(--ui-ais-border)); }
.ui-ais .ui-ais__btn--stop { color: var(--ui-ais-red); }
.ui-ais .ui-ais__btn--stop:hover { border-color: color-mix(in srgb, var(--ui-ais-red-fill) 45%, var(--ui-ais-border)); }

@media (prefers-reduced-motion: reduce) {
  .ui-ais__ring--spin { animation: none; }
}
`;

export type StatusPillProps = {
  /** The steps so far in order — the last one is the step the agent is on. */
  steps: IslandStep[];
  /** The agent — its pixel mark comes from the id (or the name), in its color. */
  agent: IslandAgent;
  /** Where the run stands. "working" by default. */
  status?: IslandStatus;
  /** How far the run is, 0 to 1 — fills the ring. Without it the ring spins. */
  progress?: number;
  /** How long the run has taken, in seconds — shown as 0:42 next to the ring. */
  elapsed?: number;
  /** What the pill says once the run is done. */
  summary?: string;
  /** Shown as the panel instead of the pill — controlled. */
  open?: boolean;
  /** Starting panel state when uncontrolled. */
  defaultOpen?: boolean;
  /** The pill or the panel's head was clicked, Escape was pressed or someone clicked outside. */
  onOpenChange?: (open: boolean) => void;
  /** true for Pause, false for Resume. Without it there is no Pause button. */
  onPauseChange?: (paused: boolean) => void;
  /** Stop was clicked. Without it there is no Stop button. */
  onStop?: () => void;
  /** The word screen readers put before the agent's name. "Agent" by default. */
  label?: string;
  labels?: Partial<StatusPillLabels>;
  className?: string;
};

const STATUS_ICON: Record<IslandStatus, typeof Square> = {
  idle: Square,
  working: Play,
  paused: Pause,
  done: Check,
};

export function StatusPill({
  steps,
  agent,
  status = "working",
  progress,
  elapsed,
  summary,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onPauseChange,
  onStop,
  label = "Agent",
  labels,
  className,
}: StatusPillProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = openProp ?? internalOpen;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLButtonElement | null>(null);
  const words = { ...LABELS, ...labels };

  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };
  const close = () => {
    setOpen(false);
    pillRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const markSeed = agent.id ?? agent.name;
  const markColor = agent.color ?? "var(--ui-ais-blue)";
  const last = steps[steps.length - 1];
  const StatusIcon = STATUS_ICON[status];
  const pillText =
    status === "done" ? (summary ?? words.status.done) : status === "working" && last ? last.label : words.status[status];

  return (
    <div className={cn("ui-ais", className)}
      ref={rootRef}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.stopPropagation();
        close();
      }}
    >
      <style href="ui-ais" precedence="default">
        {ISLAND_CSS}
      </style>
      <button
        type="button"
        ref={pillRef}
        className="ui-ais__pill"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={[label, agent.name, pillText, elapsed !== undefined && words.elapsed(elapsed)].filter(Boolean).join(" ")}
        onClick={() => setOpen(!open)}
      >
        <PixelMark seed={markSeed} color={markColor} />
        <span className="ui-ais__name">{agent.name}</span>
        <span className="ui-ais__what">{pillText}</span>
        <StatusRing status={status} progress={progress} />
        {elapsed !== undefined && <span className="ui-ais__elapsed">{words.elapsed(elapsed)}</span>}
      </button>
      {open && (
        <div className="ui-ais__panel" role="dialog" aria-label={`${label} ${agent.name}`}>
          <div className="ui-ais__panelhead">
            <PixelMark seed={markSeed} color={markColor} />
            <span className="ui-ais__panelname">{agent.name}</span>
            <span className={cn("ui-ais__statusicon", `ui-ais__statusicon--${status}`)}>
              <StatusIcon aria-hidden />
              {words.status[status]}
            </span>
            <button type="button" className="ui-ais__close" aria-label={words.close} onClick={close}>
              <X aria-hidden />
            </button>
          </div>
          {steps.length > 0 ? <StepList steps={steps} status={status} /> : <div className="ui-ais__empty">{words.empty}</div>}
          {(status === "working" || status === "paused") && (onPauseChange || onStop) && (
            <div className="ui-ais__foot">
              {onPauseChange && (
                <button type="button" className="ui-ais__btn" onClick={() => onPauseChange(status !== "paused")}>
                  {status === "paused" ? <Play aria-hidden /> : <Pause aria-hidden />}
                  {status === "paused" ? words.resume : words.pause}
                </button>
              )}
              {onStop && (
                <button type="button" className="ui-ais__btn ui-ais__btn--stop" onClick={onStop}>
                  <Square aria-hidden />
                  {words.stop}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
