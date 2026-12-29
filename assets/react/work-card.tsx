"use client";

import { useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Hexagon = (props: IconProps) => <Icon {...props}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16" /></Icon>;
const MoreHorizontal = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></Icon>;
const RotateCw = (props: IconProps) => <Icon {...props}><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type TaskSubtask = {
  id: string;
  label: string;
  done?: boolean;
  agent?: string;
  working?: boolean;
  progress?: number;
  activity?: ReactNode[];
  retry?: string;
  retries?: number;
};

export type TaskAgent = {
  id: string;
  name: string;
  logo?: ReactNode;
  color?: string;
};

export type TaskMenuItem = {
  id: string;
  label: string;
  danger?: boolean;
  onSelect?: () => void;
};

export type WorkCardProps = {
  title: string;
  icon?: ReactNode;
  color?: string;
  subtasks?: TaskSubtask[];
  agents?: TaskAgent[];
  priority?: "urgent" | "high" | "medium" | "low";
  runtime?: number;
  status?: "todo" | "in-progress" | "in-review" | "done";
  menu?: TaskMenuItem[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<WorkCardLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type WorkCardLabels = {
  /** Formats every length of time. */
  time: (ms: number) => string;
  menu: string;
  priority: string;
  runtime: string;
  agents: string;
  priorities: Record<NonNullable<WorkCardProps["priority"]>, string>;
  statuses: Record<NonNullable<WorkCardProps["status"]>, string>;
};

const LABELS: WorkCardLabels = {
  time: (ms) => fmtRuntime(ms / 1000),
  menu: "Task menu",
  priority: "Priority",
  runtime: "Runtime",
  agents: "Agents",
  priorities: { urgent: "Urgent", high: "High", medium: "Medium", low: "Low" },
  statuses: { todo: "To do", "in-progress": "In progress", "in-review": "In review", done: "Done" },
};

const PRIORITY_META: Record<NonNullable<WorkCardProps["priority"]>, { color: string; level: number }> = {
  urgent: { color: "var(--ui-atc-red)", level: 4 },
  high: { color: "var(--ui-atc-amber-fill)", level: 3 },
  medium: { color: "var(--ui-atc-blue)", level: 2 },
  low: { color: "var(--ui-atc-muted)", level: 1 },
};

function fmtRuntime(sec: number) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${r}s`;
}

function markCells(name: string) {
  let h = 7;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return Array.from({ length: 16 }, (_, i) => ((h >> i) & 1) === 1);
}

function AgentMark({ name, color }: { name: string; color?: string }) {
  const cells = markCells(name);
  return (
    <span className="ui-atc__pixmark" style={{ color: color ?? "var(--ui-atc-muted)" }} aria-hidden>
      {cells.map((on, i) => (
        <span key={i} className={cn("ui-atc__pixcell", !on && "ui-atc__pixcell--off")} />
      ))}
    </span>
  );
}

const ATC_CSS = `
.ui-atc, .ui-atc * { box-sizing: border-box; }
:where(.ui-atc :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-atc {
  --ui-atc-surface: var(--jk-surface, #ffffff);
  --ui-atc-soft: var(--jk-fill, #f4f4f5);
  --ui-atc-border: var(--jk-line-strong, #e4e4e7);
  --ui-atc-ink: var(--jk-ink, #18181b);
  --ui-atc-muted: var(--jk-sub, #71717a);
  --ui-atc-blue: var(--jk-blue, #2563eb);
  --ui-atc-green: var(--jk-green-text, #15803d);
  --ui-atc-green-fill: var(--jk-green, #0abe3a);
  --ui-atc-amber: var(--jk-warm-text, #b45309);
  --ui-atc-red: var(--jk-red-text, #c81e1e);
  --ui-atc-amber-fill: var(--jk-yellow, #f9b000);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-atc {
  --ui-atc-surface: var(--jk-surface, #18181b);
  --ui-atc-soft: var(--jk-fill, #27272a);
  --ui-atc-border: var(--jk-line-strong, #3f3f46);
  --ui-atc-ink: var(--jk-ink, #fafafa);
  --ui-atc-muted: var(--jk-sub, #a1a1aa);
  --ui-atc-blue: var(--jk-blue, #60a5fa);
  --ui-atc-green: var(--jk-green-text, #4ade80);
  --ui-atc-green-fill: var(--jk-green, #0abe3a);
  --ui-atc-amber: var(--jk-warm-text, #fbbf24);
  --ui-atc-red: var(--jk-red-text, #f87171);
  --ui-atc-amber-fill: var(--jk-yellow, #f9b000);
}
.ui-atc {
  position: relative;
  color: var(--ui-atc-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  border: 1px solid var(--ui-atc-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-atc-surface);
  max-width: 380px;
}
.ui-atc .ui-atc__head { display: flex; align-items: center; gap: 8px; padding: 8px 12px; cursor: pointer; background: none; border: 0; width: 100%; text-align: left; color: inherit; font: inherit; }
.ui-atc .ui-atc__head--menu { padding-right: 38px; }
.ui-atc__glyph { width: 26px; height: 26px; border-radius: var(--jk-radius-s, 8px); display: grid; place-items: center; flex: none; }
.ui-atc__glyph svg { width: 15px; height: 15px; }
.ui-atc__headmain { flex: 1; min-width: 0; }
.ui-atc__title { font-size: var(--jk-text-small, 12.5px); font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atc__foldmeta { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-atc-muted); margin-top: 2px; }
.ui-atc__logos { display: flex; align-items: center; flex: none; padding-left: 6px; }
.ui-atc__logo { width: 18px; height: 18px; border-radius: var(--jk-radius-pill, 999px); border: 2px solid var(--ui-atc-surface); display: grid; place-items: center; margin-left: -6px; background: var(--ui-atc-soft); font-size: var(--jk-text-caption, 11px); overflow: hidden; }
.ui-atc__logo svg { width: 11px; height: 11px; }
.ui-atc .ui-atc__menubtn { position: absolute; top: 9px; right: 8px; width: 28px; height: 28px; border-radius: var(--jk-radius-s, 8px); border: 0; background: transparent; color: var(--ui-atc-muted); display: grid; place-items: center; cursor: pointer; }
.ui-atc .ui-atc__menubtn:hover { background: var(--ui-atc-soft); color: var(--ui-atc-ink); }
.ui-atc__menubtn svg { width: 14px; height: 14px; }
.ui-atc__menu { position: absolute; top: 36px; right: 8px; z-index: 5; min-width: 130px; border: 1px solid var(--ui-atc-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-atc-surface); box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); padding: 4px; display: flex; flex-direction: column; }
.ui-atc .ui-atc__menuitem { border: 0; background: none; text-align: left; font: inherit; font-size: var(--jk-text-caption, 11px); padding: 4px 7px; border-radius: var(--jk-radius-xs, 6px); cursor: pointer; color: inherit; }
.ui-atc .ui-atc__menuitem:hover { background: var(--ui-atc-soft); }
.ui-atc .ui-atc__menuitem--danger { color: var(--ui-atc-red); }
.ui-atc__detail { padding: 2px 12px 8px; display: flex; flex-direction: column; gap: 6px; }
.ui-atc__info { display: flex; align-items: center; gap: 6px; font-size: var(--jk-text-caption, 11px); }
.ui-atc__infolabel { width: 56px; flex: none; color: var(--ui-atc-muted); font-size: var(--jk-text-caption, 11px); font-weight: 600; }
.ui-atc__bars { display: inline-flex; align-items: flex-end; gap: 2px; }
.ui-atc__bar { width: 3.5px; border-radius: 1.5px; background: var(--ui-atc-border); }
.ui-atc__bar--on { background: var(--p-color); }
.ui-atc__prio { font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-atc-ink); }
.ui-atc__chips { display: flex; flex-wrap: wrap; gap: 4px; }
.ui-atc__chip { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--ui-atc-border); border-radius: var(--jk-radius-pill, 999px); background: var(--ui-atc-soft); padding: 2px 7px 2px 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-atc-muted); }
.ui-atc__chip .ui-atc__pixmark { width: 12px; height: 12px; }
.ui-atc__chip .ui-atc__pixcell { width: 2.5px; height: 2.5px; }
.ui-atc__pixmark { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; }
.ui-atc__logo .ui-atc__pixmark, .ui-atc__subagent .ui-atc__pixmark { width: 10px; height: 10px; }
.ui-atc__pixcell { background: currentColor; border-radius: 0.5px; }
.ui-atc__pixcell--off { background: color-mix(in srgb, currentColor 18%, transparent); }
.ui-atc__pctrow { display: flex; align-items: center; gap: 6px; font-size: var(--jk-text-caption, 11px); color: var(--ui-atc-muted); }
.ui-atc__pctrack { flex: 1; height: 4px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-atc-soft); overflow: hidden; }
.ui-atc__pctfill { display: block; height: 100%; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-atc-blue); transition: width 0.4s ease; }
.ui-atc__line { position: relative; display: flex; flex-direction: column; }
.ui-atc__sub { position: relative; display: flex; align-items: center; gap: 5px; padding: 4px 0 4px 26px; font-size: var(--jk-text-caption, 11px); min-height: 24px; }
.ui-atc__sub::before { content: ""; position: absolute; left: 7px; top: 0; bottom: 0; width: 2px; background: var(--ui-atc-border); }
.ui-atc__sub:first-child::before { top: 50%; }
.ui-atc__sub:last-child::before { bottom: 50%; }
.ui-atc__sub:only-child::before { display: none; }
.ui-atc__dot { position: absolute; left: 2px; top: 50%; transform: translateY(-50%); width: 12px; height: 12px; border-radius: var(--jk-radius-pill, 999px); border: 2px solid var(--ui-atc-border); background: var(--ui-atc-surface); z-index: 1; }
.ui-atc__sub--done .ui-atc__dot { border-color: var(--ui-atc-green-fill); background: var(--ui-atc-green-fill); }
.ui-atc__sub--working .ui-atc__dot { border-color: color-mix(in srgb, var(--ui-atc-blue) 35%, transparent); border-top-color: var(--ui-atc-blue); border-right-color: var(--ui-atc-blue); animation: ui-atc-spin 0.9s linear infinite; }
@keyframes ui-atc-spin { to { transform: translateY(-50%) rotate(360deg); } }
.ui-atc__sublabel { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atc__sub--done .ui-atc__sublabel { color: var(--ui-atc-muted);   }
.ui-atc__sub--faint { opacity: 0.45; }
.ui-atc__activity { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--jk-text-caption, 11px); color: var(--ui-atc-muted); }
.ui-atc__shimmer { background: linear-gradient(90deg, var(--ui-atc-muted) 20%, var(--ui-atc-ink) 50%, var(--ui-atc-muted) 80%); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: ui-atc-shimmer 1.8s linear infinite; }
@keyframes ui-atc-shimmer { to { background-position: -200% 0; } }
.ui-atc__subagent { flex: none; width: 16px; height: 16px; border-radius: var(--jk-radius-pill, 999px); display: grid; place-items: center; background: var(--ui-atc-soft); font-size: var(--jk-text-caption, 11px); overflow: hidden; }
.ui-atc__subagent svg { width: 10px; height: 10px; }
.ui-atc__retry { flex: none; display: inline-flex; align-items: center; gap: 2px; color: var(--ui-atc-muted); font-size: var(--jk-text-caption, 11px); }
.ui-atc__retry svg { width: 11px; height: 11px; }
.ui-atc__retry--spin svg { animation: ui-atc-spinonce 0.7s ease; }
@keyframes ui-atc-spinonce { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .ui-atc * { animation: none !important; transition: none !important; }
}
`;

export function WorkCard({ title, icon, color, subtasks, agents, priority, runtime, status, menu, open, defaultOpen, onOpenChange, labels, className }: WorkCardProps) {
  const text = { ...LABELS, ...labels };
  const [innerOpen, setInnerOpen] = useState(defaultOpen ?? false);
  const isOpen = open ?? innerOpen;
  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const setOpen = (next: boolean) => {
    if (open === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const list = subtasks ?? [];
  const doneCount = list.filter((s) => s.done).length;
  const pct = list.length > 0 ? Math.round((doneCount / list.length) * 100) : status === "done" ? 100 : 0;
  const agentMap = new Map((agents ?? []).map((a) => [a.id, a]));

  return (
    <div className={cn("ui-atc", className)} ref={rootRef}>
      <style href="ui-atc" precedence="default">
        {ATC_CSS}
      </style>
      <button type="button" className={cn("ui-atc__head", menu && menu.length > 0 && "ui-atc__head--menu")} aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        <span className="ui-atc__glyph" style={color ? { background: `color-mix(in srgb, ${color} 14%, transparent)`, color } : { background: "var(--ui-atc-soft)", color: "var(--ui-atc-muted)" }}>
          {icon ?? <Hexagon />}
        </span>
        <span className="ui-atc__headmain">
          <span className="ui-atc__title">{title}</span>
          {!isOpen && (
            <span className="ui-atc__foldmeta">
              {list.length > 0 && <span>{doneCount}/{list.length}</span>}
              {status && <span>{text.statuses[status]}</span>}
              {runtime !== undefined && <span>{text.time(runtime * 1000)}</span>}
            </span>
          )}
        </span>
        {(agents ?? []).length > 0 && (
          <span className="ui-atc__logos">
            {(agents ?? []).slice(0, 4).map((a) => (
              <span key={a.id} className="ui-atc__logo" style={{ color: a.color }} title={a.name}>
                {a.logo ?? <AgentMark name={a.name} color={a.color} />}
              </span>
            ))}
          </span>
        )}
      </button>
      {menu && menu.length > 0 && (
        <button type="button" className="ui-atc__menubtn" aria-label={text.menu} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          <MoreHorizontal />
        </button>
      )}
      {menuOpen && menu && menu.length > 0 && (
        <div className="ui-atc__menu" role="menu">
          {menu.map((m) => (
            <button
              key={m.id}
              type="button"
              role="menuitem"
              className={cn("ui-atc__menuitem", m.danger && "ui-atc__menuitem--danger")}
              onClick={() => {
                setMenuOpen(false);
                m.onSelect?.();
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
      {isOpen && (
        <div className="ui-atc__detail">
          {priority && (
            <div className="ui-atc__info">
              <span className="ui-atc__infolabel">{text.priority}</span>
              <span className="ui-atc__prio" style={{ ["--p-color" as string]: PRIORITY_META[priority].color }}>
                {text.priorities[priority]}
              </span>
              <span className="ui-atc__bars">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className={cn("ui-atc__bar", i <= PRIORITY_META[priority].level && "ui-atc__bar--on")} style={{ height: 4 + i * 2, ["--p-color" as string]: PRIORITY_META[priority].color }} />
                ))}
              </span>
            </div>
          )}
          {runtime !== undefined && (
            <div className="ui-atc__info">
              <span className="ui-atc__infolabel">{text.runtime}</span>
              <span>{text.time(runtime * 1000)}</span>
            </div>
          )}
          {(agents ?? []).length > 0 && (
            <div className="ui-atc__info">
              <span className="ui-atc__infolabel">{text.agents}</span>
              <span className="ui-atc__chips">
                {(agents ?? []).map((a) => (
                  <span key={a.id} className="ui-atc__chip">
                    <AgentMark name={a.name} color={a.color} />
                    {a.name}
                  </span>
                ))}
              </span>
            </div>
          )}
          {list.length > 0 && (
            <>
              <div className="ui-atc__pctrow">
                <span className="ui-atc__pctrack">
                  <span className="ui-atc__pctfill" style={{ width: `${pct}%` }} />
                </span>
                <span>{pct}%</span>
              </div>
              <div className="ui-atc__line">
                {list.map((s, i) => {
                  const isLast = i === list.length - 1;
                  const working = !s.done && (s.working || s.activity);
                  return (
                    <div key={s.id} className={cn("ui-atc__sub", s.done && "ui-atc__sub--done", working && "ui-atc__sub--working")}>
                      <span className={cn("ui-atc__dot", s.done && "ui-atc__dot--done", working && "ui-atc__dot--working")} />
                      <span className="ui-atc__sublabel">{s.label}</span>
                      {working && s.activity && s.activity.length > 0 ? (
                        <span className="ui-atc__activity">
                          <span className="ui-atc__shimmer">{s.activity[s.activity.length - 1]}</span>
                        </span>
                      ) : null}
                      {s.agent && agentMap.get(s.agent) && (
                        <span className="ui-atc__subagent" style={{ color: agentMap.get(s.agent)!.color }} title={agentMap.get(s.agent)!.name}>
                          {agentMap.get(s.agent)!.logo ?? <AgentMark name={agentMap.get(s.agent)!.name} color={agentMap.get(s.agent)!.color} />}
                        </span>
                      )}
                      {s.retries !== undefined && s.retries > 0 && (
                        <span className={cn("ui-atc__retry", working && "ui-atc__retry--spin")}>
                          <RotateCw />
                          {s.retries}
                        </span>
                      )}
                      {!s.done && !working && isLast && s.retry && <span className="ui-atc__activity ui-atc__shimmer">{s.retry}</span>}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
