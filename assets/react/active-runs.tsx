"use client";

import { useEffect, useRef, useState, type SVGProps } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const ChevronRight = (props: IconProps) => <Icon {...props}><path d="m9 18 6-6-6-6" /></Icon>;
const Circle = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /></Icon>;
const CirclePause = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><line x1="10" x2="10" y1="15" y2="9" /><line x1="14" x2="14" y1="15" y2="9" /></Icon>;
const CirclePlay = (props: IconProps) => <Icon {...props}><path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z" /><circle cx="12" cy="12" r="10" /></Icon>;
const ListTodo = (props: IconProps) => <Icon {...props}><path d="M13 5h8" /><path d="M13 12h8" /><path d="M13 19h8" /><path d="m3 17 2 2 4-4" /><rect x="3" y="4" width="6" height="6" rx="1" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface RunningTask {
  id: string;
  title: string;
  step: string;
  done: number;
  total: number;
  state: "running" | "paused" | "needs-you" | "done";
}

/** Every text the component writes itself. */
export interface ActiveRunsLabels {
  title: string;
  running: (n: number) => string;
  needsYou: (n: number) => string;
  needsYouBadge: string;
  paused: (n: number) => string;
  done: (n: number) => string;
  pause: string;
  resume: string;
  open: string;
  openAll: string;
  empty: string;
  idle: string;
}

const LABELS: ActiveRunsLabels = {
  title: "Running now",
  running: (n) => `${n} running`,
  needsYou: (n) => `${n} ${n === 1 ? "needs" : "need"} you`,
  needsYouBadge: "Needs you",
  paused: (n) => `${n} paused`,
  done: (n) => `${n} done`,
  pause: "Pause",
  resume: "Resume",
  open: "Open",
  openAll: "Open Tasks",
  empty: "No tasks",
  idle: "No tasks running",
};

const RNZ_CSS = `
.ui-rnz, .ui-rnz * { box-sizing: border-box; }
:where(.ui-rnz :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rnz {
  --ui-rnz-surface: var(--jk-surface, #ffffff);
  --ui-rnz-border: var(--jk-line-strong, #e4e4e7);
  --ui-rnz-ink: var(--jk-ink, #18181b);
  --ui-rnz-muted: var(--jk-sub, #71717a);
  --ui-rnz-focus: var(--jk-focus, #2563eb);
  --ui-rnz-blue: var(--jk-blue, #2563eb);
  --ui-rnz-green: var(--jk-green-text, #15803d);
  --ui-rnz-green-fill: var(--jk-green, #0abe3a);
  --ui-rnz-amber: var(--jk-warm-text, #b45309);
  --ui-rnz-amber-fill: var(--jk-yellow, #f9b000);
  --ui-rnz-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-rnz-primary: var(--jk-primary, #18181b);
  --ui-rnz-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rnz {
  --ui-rnz-surface: var(--jk-surface, #18181b);
  --ui-rnz-border: var(--jk-line-strong, #3f3f46);
  --ui-rnz-ink: var(--jk-ink, #fafafa);
  --ui-rnz-muted: var(--jk-sub, #a1a1aa);
  --ui-rnz-focus: var(--jk-focus, #60a5fa);
  --ui-rnz-blue: var(--jk-blue, #60a5fa);
  --ui-rnz-green: var(--jk-green-text, #4ade80);
  --ui-rnz-green-fill: var(--jk-green, #0abe3a);
  --ui-rnz-amber: var(--jk-warm-text, #fbbf24);
  --ui-rnz-amber-fill: var(--jk-yellow, #f9b000);
  --ui-rnz-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-rnz-primary: var(--jk-primary, #fafafa);
  --ui-rnz-on-primary: var(--jk-on-primary, #18181b);
}
.ui-rnz { position: relative; display: inline-block; font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-rnz-ink); }
.ui-rnz .ui-rnz__trigger { display: inline-flex; align-items: center; gap: 6px; font: inherit; font-size: var(--jk-text-small, 12.5px); font-weight: 600; padding: 4px 9px; border-radius: var(--jk-radius-pill, 999px); border: 1px solid var(--ui-rnz-border); background: var(--ui-rnz-surface); color: var(--ui-rnz-ink); cursor: pointer; }
.ui-rnz .ui-rnz__trigger:hover { border-color: var(--ui-rnz-primary); }
.ui-rnz .ui-rnz__trigger:focus-visible { outline: 2px solid var(--ui-rnz-focus); outline-offset: 1px; }
.ui-rnz__dot { width: 7px; height: 7px; border-radius: 50%; background: color-mix(in srgb, var(--ui-rnz-muted) 50%, transparent); flex: none; }
.ui-rnz__dot--live { background: var(--ui-rnz-green-fill); animation: ui-rnz-pulse 1.6s ease-in-out infinite; }
.ui-rnz__dot--needs { background: var(--ui-rnz-amber-fill); }
.ui-rnz__badge { font-size: var(--jk-text-caption, 11px); font-weight: 700; padding: 1px 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-rnz-amber-tint); color: var(--ui-rnz-amber); }
.ui-rnz__pop { position: absolute; top: calc(100% + 6px); z-index: 50; width: 300px; border: 1px solid var(--ui-rnz-border); border-radius: var(--jk-radius, 10px); background: var(--ui-rnz-surface); box-shadow: 0 10px 30px rgb(0 0 0 / .16); }
.ui-rnz__pop--end { right: 0; }
.ui-rnz__pop--start { left: 0; }
.ui-rnz__pophead { display: flex; align-items: center; gap: 5px; padding: 6px 10px; border-bottom: 1px solid var(--ui-rnz-border); font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-rnz__rows { max-height: 320px; overflow-y: auto; }
.ui-rnz__row { display: flex; align-items: center; gap: 7px; padding: 6px 10px; border-bottom: 1px solid var(--ui-rnz-border); }
.ui-rnz__row:last-child { border-bottom: none; }
.ui-rnz__row:hover { background: color-mix(in srgb, var(--ui-rnz-muted) 8%, transparent); }
.ui-rnz__ring { position: relative; flex: none; width: 24px; height: 24px; }
.ui-rnz__ring svg { display: block; transform: rotate(-90deg); }
.ui-rnz__ring--done { color: var(--ui-rnz-blue); }
.ui-rnz__ringn { position: absolute; inset: 0; display: grid; place-items: center; font-size: var(--jk-text-caption, 11px); font-weight: 700; font-variant-numeric: tabular-nums; }
.ui-rnz .ui-rnz__body { min-width: 0; flex: 1; }
.ui-rnz .ui-rnz__body--open { border: 0; background: none; padding: 0 0; font: inherit; color: inherit; text-align: left; cursor: pointer; }
.ui-rnz .ui-rnz__body--open:focus-visible { outline: 2px solid var(--ui-rnz-focus); outline-offset: 2px; border-radius: 4px; }
.ui-rnz__tasktitle { display: block; font-size: var(--jk-text-small, 12.5px); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rnz__step { display: block; font-size: var(--jk-text-caption, 11px); color: var(--ui-rnz-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 1px; }
.ui-rnz__rowend { display: inline-flex; align-items: center; gap: 4px; flex: none; }
.ui-rnz__need { display: inline-flex; align-items: center; gap: 3px; font-size: var(--jk-text-caption, 11px); font-weight: 700; padding: 1px 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-rnz-amber-tint); color: var(--ui-rnz-amber); }
.ui-rnz .ui-rnz__iconbtn { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-rnz-border); background: var(--ui-rnz-surface); color: var(--ui-rnz-muted); cursor: pointer; }
.ui-rnz .ui-rnz__iconbtn:hover { color: var(--ui-rnz-ink); border-color: var(--ui-rnz-primary); }
.ui-rnz .ui-rnz__iconbtn:focus-visible { outline: 2px solid var(--ui-rnz-focus); outline-offset: 1px; }
.ui-rnz .ui-rnz__open { display: inline-flex; align-items: center; gap: 3px; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; min-height: 24px; padding: 0 8px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-rnz-border); background: var(--ui-rnz-surface); color: var(--ui-rnz-ink); cursor: pointer; }
.ui-rnz .ui-rnz__open:hover { border-color: var(--ui-rnz-primary); }
.ui-rnz .ui-rnz__open:focus-visible { outline: 2px solid var(--ui-rnz-focus); outline-offset: 1px; }
.ui-rnz .ui-rnz__foot { display: flex; width: 100%; align-items: center; justify-content: center; gap: 4px; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; padding: 6px 10px; border: none; border-top: 1px solid var(--ui-rnz-border); border-radius: 0 0 var(--jk-radius, 10px) var(--jk-radius, 10px); background: transparent; color: var(--ui-rnz-ink); cursor: pointer; }
.ui-rnz .ui-rnz__foot:hover { background: color-mix(in srgb, var(--ui-rnz-muted) 8%, transparent); }
.ui-rnz__empty { padding: 12px 10px; text-align: center; font-size: var(--jk-text-caption, 11px); color: var(--ui-rnz-muted); }
@keyframes ui-rnz-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { .ui-rnz__dot--live { animation: none; } }
`;

const RNZ_R = 10;
const RNZ_C = 2 * Math.PI * RNZ_R;

export function ActiveRuns({
  tasks,
  onPause,
  onResume,
  onOpen,
  onOpenAll,
  defaultOpen = false,
  open,
  onOpenChange,
  align = "end",
  labels,
  className,
}: {
  /** The tasks, in the order they should be listed — rows never swap places. */
  tasks: RunningTask[];
  onPause?: (id: string) => void;
  onResume?: (id: string) => void;
  /** A click on a row, or Open on a task that needs you. */
  onOpen?: (id: string) => void;
  /** Shows the "Open Tasks" footer and runs on click. */
  onOpenAll?: () => void;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Which edge of the trigger the popover lines up with. */
  align?: "start" | "end";
  labels?: Partial<ActiveRunsLabels>;
  className?: string;
}) {
  const L = { ...LABELS, ...labels };
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [unOpen, setUnOpen] = useState(defaultOpen);
  const isOpen = open ?? unOpen;
  const setOpen = (v: boolean) => {
    if (open === undefined) setUnOpen(v);
    onOpenChange?.(v);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onDoc = (ev: MouseEvent) => {
      if (!rootRef.current?.contains(ev.target as Node)) setOpen(false);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      if (rootRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
      setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const needs = tasks.filter((t) => t.state === "needs-you").length;
  const run = tasks.filter((t) => t.state === "running").length;
  const pausedC = tasks.filter((t) => t.state === "paused").length;
  const doneC = tasks.filter((t) => t.state === "done").length;

  let summary: string;
  if (tasks.length === 0) summary = L.idle;
  else if (needs > 0) summary = L.needsYou(needs);
  else if (run > 0) summary = L.running(run);
  else if (pausedC > 0) summary = L.paused(pausedC);
  else summary = L.done(doneC);

  return (
    <div className={cn("ui-rnz", className)} ref={rootRef}>
      <style href="ui-rnz" precedence="default">{RNZ_CSS}</style>
      <button
        type="button"
        ref={triggerRef}
        className="ui-rnz__trigger"
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
      >
        <span className={cn("ui-rnz__dot", needs > 0 ? "ui-rnz__dot--needs" : run > 0 && "ui-rnz__dot--live")} />
        {summary}
      </button>
      {isOpen && (
        <div className={cn("ui-rnz__pop", `ui-rnz__pop--${align}`)}>
          <div className="ui-rnz__pophead">
            <ListTodo size={13} /> {L.title}
          </div>
          {tasks.length === 0 ? (
            <div className="ui-rnz__empty">{L.empty}</div>
          ) : (
            <div className="ui-rnz__rows">
              {tasks.map((t) => {
                const frac =
                  t.total > 0
                    ? Math.min(Math.max(t.done / t.total, 0), 1)
                    : 0;
                return (
                  <div
                    key={t.id}
                    className="ui-rnz__row"
                    style={onOpen ? { cursor: "pointer" } : undefined}
                    onClick={onOpen ? () => onOpen(t.id) : undefined}
                  >
                    <span
                      className={cn(
                        "ui-rnz__ring",
                        t.state === "done" && "ui-rnz__ring--done",
                      )}
                    >
                      <svg width={26} height={26} viewBox="0 0 26 26">
                        <circle
                          cx={13}
                          cy={13}
                          r={RNZ_R}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          opacity={0.18}
                        />
                        <circle
                          cx={13}
                          cy={13}
                          r={RNZ_R}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeDasharray={`${frac * RNZ_C} ${RNZ_C}`}
                          style={{
                            color:
                              t.state === "done"
                                ? undefined
                                : "color-mix(in srgb, currentColor 70%, transparent)",
                          }}
                        />
                      </svg>
                      <span className="ui-rnz__ringn">{t.done}</span>
                    </span>
                    {onOpen ? (
                      <button
                        type="button"
                        className="ui-rnz__body ui-rnz__body--open"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onOpen(t.id);
                        }}
                      >
                        <span className="ui-rnz__tasktitle">{t.title}</span>
                        <span className="ui-rnz__step">{t.step}</span>
                      </button>
                    ) : (
                      <span className="ui-rnz__body">
                        <span className="ui-rnz__tasktitle">{t.title}</span>
                        <span className="ui-rnz__step">{t.step}</span>
                      </span>
                    )}
                    <span className="ui-rnz__rowend">
                      {t.state === "needs-you" && (
                        <>
                          <span className="ui-rnz__need">
                            <Circle size={8} fill="currentColor" />
                            {L.needsYouBadge}
                          </span>
                          {onOpen && (
                            <button
                              type="button"
                              className="ui-rnz__open"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                onOpen(t.id);
                              }}
                            >
                              {L.open} <ChevronRight size={11} />
                            </button>
                          )}
                        </>
                      )}
                      {t.state === "running" && onPause && (
                        <button
                          type="button"
                          className="ui-rnz__iconbtn"
                          aria-label={L.pause}
                          title={L.pause}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onPause(t.id);
                          }}
                        >
                          <CirclePause size={14} />
                        </button>
                      )}
                      {t.state === "paused" && onResume && (
                        <button
                          type="button"
                          className="ui-rnz__iconbtn"
                          aria-label={L.resume}
                          title={L.resume}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onResume(t.id);
                          }}
                        >
                          <CirclePlay size={14} />
                        </button>
                      )}
                      {t.state === "done" && <Check size={13} />}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          {onOpenAll && (
            <button
              type="button"
              className="ui-rnz__foot"
              onClick={onOpenAll}
            >
              {L.openAll} <ChevronRight size={12} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
