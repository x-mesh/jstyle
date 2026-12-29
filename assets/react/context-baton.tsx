"use client";

import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const FileText = (props: IconProps) => <Icon {...props}><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></Icon>;
const Globe = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></Icon>;
const Star = (props: IconProps) => <Icon {...props}><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z" /></Icon>;
const Table2 = (props: IconProps) => <Icon {...props}><path d="M3 9h18" /><path d="M9 3v18" /><rect x="3" y="3" width="18" height="18" rx="2" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type RelayInstanceStatus = "working" | "handing-off" | "retired" | "idle" | "done";
export type RelayTaskKind = "web" | "file" | "reviews" | "table";
export type RelayTaskStatus = "queued" | "working" | "done";

export interface RelayInstance {
  /** Unique instance id, also the lane key. */
  id: string;
  name: string;
  model?: string;
  modelLogo?: ReactNode;
  status?: RelayInstanceStatus;
  activity?: string;
  used: number;
  limit: number;
  color?: string;
}

export interface RelayTask {
  id: string;
  title: string;
  source?: string;
  kind?: RelayTaskKind;
  icon?: ReactNode;
  tokens?: number;
  tags?: (string | { label: string; color?: string })[];
  owner: string;
  status: RelayTaskStatus;
}

/** Shows on the receiving lane once the sender is handing off or retired. */
export interface RelayHandoff {
  from: string;
  to: string;
  summary: string;
  tokens?: number;
}

/** Draws what it is given: pass new instances and tasks as the work moves on. */
export interface ContextBatonProps {
  instances: RelayInstance[];
  tasks: RelayTask[];
  handoffs?: RelayHandoff[];
  slots?: number;
  warnAt?: number;
  labels?: Partial<ContextBatonLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type ContextBatonLabels = {
  title: string;
  instance: Record<RelayInstanceStatus, string>;
  task: Record<RelayTaskStatus, string>;
  note: (tokens?: string) => string;
  usage: (used: string, limit: string) => string;
  next: string;
};

const LABELS: ContextBatonLabels = {
  title: "Context relay",
  instance: { working: "Working", "handing-off": "Handing off", retired: "Retired", idle: "Idle", done: "Done" },
  task: { queued: "Queued", working: "Working", done: "Done" },
  note: (tokens) => `Handoff note${tokens === undefined ? "" : ` · ${tokens}`}`,
  usage: (used, limit) => `${used} / ${limit} tokens`,
  next: "Next instance",
};

const KIND_ICON: Record<RelayTaskKind, ReactNode> = {
  web: <Globe size={11} aria-hidden="true" />,
  file: <FileText size={11} aria-hidden="true" />,
  reviews: <Star size={11} aria-hidden="true" />,
  table: <Table2 size={11} aria-hidden="true" />,
};

function fmtTok(n: number): string {
  if (n >= 999_500) return `${Math.round(n / 100_000) / 10}M`;
  if (n >= 1000) {
    const k = n / 1000;
    return `${k >= 100 ? Math.round(k) : Math.round(k * 10) / 10}k`;
  }
  return String(n);
}

function tagLabel(t: string | { label: string; color?: string }): string {
  return typeof t === "string" ? t : t.label;
}

function tagColor(t: string | { label: string; color?: string }): string | undefined {
  return typeof t === "string" ? undefined : t.color;
}

const CRL_CSS = `
.ui-crl, .ui-crl * { box-sizing: border-box; }
:where(.ui-crl :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-crl {
  width: 100%;
  --ui-crl-surface: var(--jk-surface, #ffffff);
  --ui-crl-border: var(--jk-line-strong, #e4e4e7);
  --ui-crl-ink: var(--jk-ink, #18181b);
  --ui-crl-muted: var(--jk-sub, #71717a);
  --ui-crl-blue: var(--jk-blue, #2563eb);
  --ui-crl-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-crl-green: var(--jk-green-text, #15803d);
  --ui-crl-green-fill: var(--jk-green, #0abe3a);
  --ui-crl-amber: var(--jk-warm-text, #b45309);
  --ui-crl-amber-fill: var(--jk-yellow, #f9b000);
  --ui-crl-red: var(--jk-red-text, #c81e1e);
  --ui-crl-red-fill: var(--jk-red, #f44712);
  --ui-crl-soft: var(--jk-fill, #f6f6f7);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-crl {
  --ui-crl-surface: var(--jk-surface, #18181b);
  --ui-crl-border: var(--jk-line-strong, #3f3f46);
  --ui-crl-ink: var(--jk-ink, #fafafa);
  --ui-crl-muted: var(--jk-sub, #a1a1aa);
  --ui-crl-blue: var(--jk-blue, #60a5fa);
  --ui-crl-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-crl-green: var(--jk-green-text, #4ade80);
  --ui-crl-green-fill: var(--jk-green, #0abe3a);
  --ui-crl-amber: var(--jk-warm-text, #fbbf24);
  --ui-crl-amber-fill: var(--jk-yellow, #f9b000);
  --ui-crl-red: var(--jk-red-text, #f87171);
  --ui-crl-red-fill: var(--jk-red, #f44712);
  --ui-crl-soft: var(--jk-fill, #282829);
}
.ui-crl {
  --ui-crl-gap: 28px;
  --ui-crl-lane: 240px;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-crl-ink);
}
.ui-crl__row { display: flex; gap: 8px; align-items: stretch; overflow-x: auto; padding-bottom: 4px; }
.ui-crl__lane {
  position: relative; display: flex; flex-direction: column; width: var(--ui-crl-lane); flex: none;
  border: 1px solid var(--ui-crl-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-crl-surface); padding: 8px 10px;
  transition: opacity .4s;
}
.ui-crl__lane--retired { opacity: .7; }
.ui-crl__head { display: flex; align-items: center; gap: 6px; }
.ui-crl__dot { width: 8px; height: 8px; border-radius: var(--jk-radius-pill, 999px); flex: none; background: var(--ui-crl-muted); }
.ui-crl__dot--working { background: var(--ui-crl-blue); animation: ui-crl-pulse 1.4s ease-in-out infinite; }
.ui-crl__dot--handing { background: var(--ui-crl-blue); }
.ui-crl__dot--done { background: var(--ui-crl-green-fill); }
.ui-crl__name { font-size: var(--jk-text-small, 12.5px); font-weight: 600; letter-spacing: -0.01em; }
.ui-crl__model { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-crl-muted); display: inline-flex; align-items: center; gap: 4px; }
.ui-crl__act { margin-top: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-crl-muted); min-height: 15px; }
.ui-crl__act--shimmer {
  background: linear-gradient(90deg, var(--ui-crl-muted) 40%, var(--ui-crl-ink) 50%, var(--ui-crl-muted) 60%);
  background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: ui-crl-shimmer 1.6s linear infinite;
}
.ui-crl__bar { position: relative; height: 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-crl-border); margin: 9px 0 4px; overflow: visible; }
.ui-crl__fill { position: absolute; top: 0; bottom: 0; left: 0; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-crl-blue); transition: width .5s ease, background-color .5s; }
.ui-crl__fill--warn { background: var(--ui-crl-amber-fill); }
.ui-crl__fill--crit { background: var(--ui-crl-red-fill); }
.ui-crl__mark { position: absolute; top: -2px; bottom: -2px; width: 1.5px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-crl-ink); opacity: .35; }
.ui-crl__toks { display: flex; justify-content: space-between; font-size: var(--jk-text-caption, 11px); color: var(--ui-crl-muted); margin-bottom: 9px; font-variant-numeric: tabular-nums; }
.ui-crl__tasks { display: flex; flex-direction: column; gap: 6px; }
.ui-crl__note {
  border: 1px dashed var(--ui-crl-blue); border-radius: var(--jk-radius-s, 8px); background: var(--ui-crl-blue-tint);
  padding: 5px 7px; font-size: var(--jk-text-caption, 11px); line-height: 1.5; color: var(--ui-crl-blue);
}
.ui-crl__note-tag { display: block; font-size: var(--jk-text-caption, 11px); font-weight: 700; letter-spacing: .04em; margin-bottom: 2px; opacity: .75; }
.ui-crl__task { border: 1px solid var(--ui-crl-border); border-radius: var(--jk-radius-s, 8px); padding: 5px 7px; background: var(--ui-crl-surface); }
.ui-crl__task--working { border-color: var(--ui-crl-blue); }
.ui-crl__task--done { background: var(--ui-crl-soft); color: var(--ui-crl-muted);  }
.ui-crl__task-title { display: flex; align-items: baseline; gap: 5px; font-size: var(--jk-text-small, 12.5px); font-weight: 550; letter-spacing: -0.005em; }
.ui-crl__task-state { flex: none; margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-crl-muted); }
.ui-crl__task-state--done { color: var(--ui-crl-green); }
.ui-crl__task-src { display: flex; align-items: center; gap: 4px; margin-top: 3px; font-size: var(--jk-text-caption, 11px); color: var(--ui-crl-muted); }
.ui-crl__task-tok { margin-left: auto; font-variant-numeric: tabular-nums; }
.ui-crl__tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
.ui-crl__tag { font-size: var(--jk-text-caption, 11px); font-weight: 600; padding: 1.5px 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-crl-border); color: var(--ui-crl-muted); }
.ui-crl__arrow { position: relative; width: var(--ui-crl-gap); flex: none; }
.ui-crl__arrow-line { position: absolute; left: 3px; right: 3px; top: 46px; height: 2px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-crl-border); transition: background-color .3s; }
.ui-crl__arrow--live .ui-crl__arrow-line { background: var(--ui-crl-blue); }
.ui-crl__arrow-head { position: absolute; top: 42.5px; right: 0; border: 4px solid transparent; border-left: 5px solid var(--ui-crl-border); }
.ui-crl__arrow--live .ui-crl__arrow-head { border-left-color: var(--ui-crl-blue); }
.ui-crl__spark { position: absolute; top: 43px; left: 0; width: 8px; height: 8px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-crl-blue); box-shadow: 0 0 8px 1px var(--ui-crl-blue); animation: ui-crl-run 1.1s linear infinite; }
.ui-crl__row:focus-visible { outline: 2px solid var(--ui-crl-blue); outline-offset: 2px; border-radius: var(--jk-radius-l, 12px); }
.ui-crl__slot {
  width: var(--ui-crl-lane); flex: none; min-height: 130px;
  border: 1.5px dashed var(--ui-crl-border); border-radius: var(--jk-radius-l, 12px);
  display: flex; align-items: center; justify-content: center;
  font-size: var(--jk-text-caption, 11px); color: var(--ui-crl-muted);
}
@keyframes ui-crl-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
@keyframes ui-crl-shimmer { to { background-position: -200% 0; } }
@keyframes ui-crl-run { from { left: 0; } to { left: calc(100% - 8px); } }
@media (prefers-reduced-motion: reduce) {
  .ui-crl__dot--working, .ui-crl__act--shimmer, .ui-crl__spark { animation: none; }
}
`;

export function ContextBaton({
  instances,
  tasks,
  handoffs = [],
  slots,
  warnAt = 0.8,
  labels,
  className,
}: ContextBatonProps) {
  const words = { ...LABELS, ...labels };
  const sent = (h: RelayHandoff) =>
    ["handing-off", "retired"].includes(instances.find((i) => i.id === h.from)?.status ?? "");
  const laneCount = instances.length;
  const slotCount = slots !== undefined && slots > laneCount ? slots - laneCount : 0;

  return (
    <div className={cn("ui-crl", className)}>
      <style href="ui-crl" precedence="default">{CRL_CSS}</style>
      <div className="ui-crl__row" tabIndex={0} role="region" aria-label={words.title}>
        {instances.map((inst, idx) => {
          const ratio = inst.limit > 0 ? inst.used / inst.limit : 0;
          const fillCls = ratio >= 0.95 ? "ui-crl__fill--crit" : ratio >= warnAt ? "ui-crl__fill--warn" : undefined;
          const laneTasks = tasks.filter((t) => t.owner === inst.id);
          const status = inst.status ?? "working";
          const notes = handoffs.filter((x) => x.to === inst.id && sent(x));
          const h = handoffs.find((x) => x.from === inst.id);
          const arrowTo = h !== undefined ? instances.findIndex((i) => i.id === h.to) : -1;
          const dotCls =
            status === "working" ? "ui-crl__dot--working"
            : status === "handing-off" ? "ui-crl__dot--handing"
            : status === "done" ? "ui-crl__dot--done"
            : undefined;
          return (
            <div key={inst.id} className="ui-crl__lane-wrap" style={{ display: "contents" }}>
              <div className={cn("ui-crl__lane", status === "retired" && "ui-crl__lane--retired")}>
                <div className="ui-crl__head">
                  <span className={cn("ui-crl__dot", dotCls)} style={inst.color !== undefined && status !== "retired" ? { background: inst.color } : undefined} />
                  <span className="ui-crl__name">{inst.name}</span>
                  {inst.model !== undefined && (
                    <span className="ui-crl__model">{inst.modelLogo}{inst.model}</span>
                  )}
                </div>
                <div className={cn("ui-crl__act", status === "working" && inst.activity !== undefined && "ui-crl__act--shimmer")}>
                  {inst.activity ?? words.instance[status]}
                </div>
                <div className="ui-crl__bar">
                  <span className={cn("ui-crl__fill", fillCls)} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
                  <span className="ui-crl__mark" style={{ left: `${warnAt * 100}%` }} />
                </div>
                <div className="ui-crl__toks">
                  <span>{words.usage(fmtTok(inst.used), fmtTok(inst.limit))}</span>
                  <span>{Math.round(ratio * 100)}%</span>
                </div>
                <div className="ui-crl__tasks">
                  {notes.map((n) => (
                    <div key={n.from} className="ui-crl__note">
                      <span className="ui-crl__note-tag">
                        {words.note(n.tokens === undefined ? undefined : fmtTok(n.tokens))}
                      </span>
                      {n.summary}
                    </div>
                  ))}
                  {laneTasks.map((t) => (
                    <div key={t.id} className={cn("ui-crl__task", t.status === "working" && "ui-crl__task--working", t.status === "done" && "ui-crl__task--done")}>
                      <div className="ui-crl__task-title">
                        <span>{t.title}</span>
                        <span className={cn("ui-crl__task-state", t.status === "done" && "ui-crl__task-state--done")}>{words.task[t.status]}</span>
                      </div>
                      {(t.source !== undefined || t.kind !== undefined) && (
                        <div className="ui-crl__task-src">
                          {t.icon ?? (t.kind !== undefined ? KIND_ICON[t.kind] : null)}
                          {t.source}
                          {t.tokens !== undefined && <span className="ui-crl__task-tok">{fmtTok(t.tokens)}</span>}
                        </div>
                      )}
                      {t.tags !== undefined && t.tags.length > 0 && (
                        <div className="ui-crl__tags">
                          {t.tags.map((tg, i) => {
                            const c = tagColor(tg);
                            return (
                              <span key={`${tagLabel(tg)}-${i}`} className="ui-crl__tag" style={c !== undefined ? { background: c, color: "#fff" } : undefined}>
                                {tagLabel(tg)}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              {arrowTo === idx + 1 && (
                <div className={cn("ui-crl__arrow", status === "handing-off" && "ui-crl__arrow--live")}>
                  <span className="ui-crl__arrow-line" />
                  <span className="ui-crl__arrow-head" />
                  {status === "handing-off" && <span className="ui-crl__spark" />}
                </div>
              )}
            </div>
          );
        })}
        {slotCount > 0 &&
          Array.from({ length: slotCount }, (_, i) => (
            <div key={`slot-${i}`} className="ui-crl__slot">{words.next}</div>
          ))}
      </div>
    </div>
  );
}
