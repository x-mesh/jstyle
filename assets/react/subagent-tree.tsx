"use client";

import { useEffect, useMemo, useState, type ReactNode, type SVGProps } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ChevronDown = (props: IconProps) => <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>;
const ChevronRight = (props: IconProps) => <Icon {...props}><path d="m9 18 6-6-6-6" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type TreeStatus = "queued" | "running" | "waiting" | "done" | "failed" | "stopped";

export type TreeAgent = {
  id: string;
  name: string;
  task?: string;
  model?: string;
  avatar?: ReactNode;
  tools?: ReactNode[];
  status?: TreeStatus;
  ask?: string;
  error?: string;
  cost?: number;
  started?: number;
  ended?: number;
  children?: TreeAgent[];
};

export type TreeResolveAction = "approve" | "reject" | "retry" | "dismiss";

/** Every text the component writes itself. */
export type SubagentTreeLabels = {
  /** Formats every length of time. */
  time: (ms: number) => string;
  title: string;
  queued: string;
  running: string;
  waiting: string;
  failed: string;
  done: string;
  stopped: string;
  needsYou: string;
  broke: string;
  approve: string;
  reject: string;
  retry: string;
  dismiss: string;
  fold: string;
  unfold: string;
};

const LABELS: SubagentTreeLabels = {
  time: fmtDur,
  title: "Agents",
  queued: "Queued",
  running: "Running",
  waiting: "Needs you",
  failed: "Failed",
  done: "Done",
  stopped: "Stopped",
  needsYou: "Needs you",
  broke: "Failed",
  approve: "Approve",
  reject: "Reject",
  retry: "Retry",
  dismiss: "Dismiss",
  fold: "Fold branch",
  unfold: "Open branch",
};

export type SubagentTreeProps = {
  root: TreeAgent;
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (collapsed: string[]) => void;
  onResolve?: (agent: TreeAgent, action: TreeResolveAction) => void;
  onSelect?: (agent: TreeAgent) => void;
  now?: number;
  formatCost?: (amount: number) => string;
  title?: string;
  labels?: Partial<SubagentTreeLabels>;
  className?: string;
};

function fmtCost(amount: number) {
  return `$${amount.toFixed(2)}`;
}

function fmtDur(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${(s % 60).toString().padStart(2, "0")}s`;
}

function branchCost(a: TreeAgent): number {
  return (a.cost ?? 0) + (a.children ?? []).reduce((t, c) => t + branchCost(c), 0);
}

function countDesc(a: TreeAgent): number {
  return (a.children ?? []).reduce((n, c) => n + 1 + countDesc(c), 0);
}

function hasRunning(a: TreeAgent): boolean {
  if (a.status === "running") return true;
  return (a.children ?? []).some(hasRunning);
}

function agentTime(a: TreeAgent, now: number): number | null {
  if (a.started === undefined) return null;
  const end = a.ended ?? (a.status === "running" ? now : null);
  if (end === null) return null;
  return end - a.started;
}

function useTick(active: boolean) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setN((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [active]);
}

const ATREE_CSS = `
.ui-atree, .ui-atree * { box-sizing: border-box; }
:where(.ui-atree :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-atree {
  --ui-atree-surface: var(--jk-surface, #ffffff);
  --ui-atree-soft: var(--jk-fill, #f4f4f5);
  --ui-atree-border: var(--jk-line-strong, #e4e4e7);
  --ui-atree-ink: var(--jk-ink, #18181b);
  --ui-atree-muted: var(--jk-sub, #71717a);
  --ui-atree-blue: var(--jk-blue, #2563eb);
  --ui-atree-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-atree-green: var(--jk-green-text, #15803d);
  --ui-atree-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-atree-green-fill: var(--jk-green, #0abe3a);
  --ui-atree-amber: var(--jk-warm-text, #b45309);
  --ui-atree-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-atree-amber-fill: var(--jk-yellow, #f9b000);
  --ui-atree-red: var(--jk-red-text, #c81e1e);
  --ui-atree-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-atree-red-fill: var(--jk-red, #f44712);
  --ui-atree-primary: var(--jk-primary, #18181b);
  --ui-atree-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-atree {
  --ui-atree-surface: var(--jk-surface, #18181b);
  --ui-atree-soft: var(--jk-fill, #27272a);
  --ui-atree-border: var(--jk-line-strong, #3f3f46);
  --ui-atree-ink: var(--jk-ink, #fafafa);
  --ui-atree-muted: var(--jk-sub, #a1a1aa);
  --ui-atree-blue: var(--jk-blue, #60a5fa);
  --ui-atree-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-atree-green: var(--jk-green-text, #4ade80);
  --ui-atree-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-atree-green-fill: var(--jk-green, #0abe3a);
  --ui-atree-amber: var(--jk-warm-text, #fbbf24);
  --ui-atree-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-atree-amber-fill: var(--jk-yellow, #f9b000);
  --ui-atree-red: var(--jk-red-text, #f87171);
  --ui-atree-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-atree-red-fill: var(--jk-red, #f44712);
  --ui-atree-primary: var(--jk-primary, #fafafa);
  --ui-atree-on-primary: var(--jk-on-primary, #18181b);
}
.ui-atree {
  color: var(--ui-atree-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  border: 1px solid var(--ui-atree-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-atree-surface);
  max-width: 480px;
}
.ui-atree__head { display: flex; align-items: center; padding: 7px 12px; border-bottom: 1px solid var(--ui-atree-border); }
.ui-atree__headtitle { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-atree__total { margin-left: auto; font-size: var(--jk-text-caption, 11px); font-weight: 700; font-variant-numeric: tabular-nums; }
.ui-atree__tree { padding: 8px 10px 7px; }
.ui-atree__node { position: relative; }
.ui-atree__node + .ui-atree__node { margin-top: 7px; }
.ui-atree__kids { position: relative; padding-left: 24px; margin-top: 7px; }
.ui-atree__kids > .ui-atree__node::after { content: ""; position: absolute; left: -15px; top: -8px; bottom: 0; width: 1.5px; background: var(--ui-atree-border); }
.ui-atree__kids > .ui-atree__node:last-child::after { bottom: auto; height: 24px; }
.ui-atree__kids > .ui-atree__node::before { content: ""; position: absolute; left: -15px; top: 19px; width: 15px; height: 1.5px; background: var(--ui-atree-border); }
.ui-atree__card { position: relative; border: 1px solid var(--ui-atree-border); border-radius: var(--jk-radius, 10px); background: var(--ui-atree-surface); padding: 6px 8px; }
.ui-atree__card--click { cursor: pointer; }
.ui-atree__card--click:hover { border-color: color-mix(in srgb, var(--ui-atree-muted) 45%, var(--ui-atree-border)); }
.ui-atree__card--queued, .ui-atree__card--stopped { background: color-mix(in srgb, var(--ui-atree-soft) 55%, var(--ui-atree-surface)); }
.ui-atree__card--queued .ui-atree__name, .ui-atree__card--stopped .ui-atree__name { color: var(--ui-atree-muted); }
.ui-atree__top { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; min-width: 0; }
.ui-atree__dot { width: 7px; height: 7px; border-radius: var(--jk-radius-pill, 999px); flex: none; background: var(--ui-atree-border); }
.ui-atree__card--running .ui-atree__dot { background: var(--ui-atree-blue); animation: ui-atree-pulse 1.6s ease-in-out infinite; }
.ui-atree__card--waiting .ui-atree__dot { background: var(--ui-atree-amber-fill); }
.ui-atree__card--done .ui-atree__dot { background: var(--ui-atree-green-fill); }
.ui-atree__card--failed .ui-atree__dot { background: var(--ui-atree-red-fill); }
@keyframes ui-atree-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.ui-atree__avatar { width: 16px; height: 16px; display: inline-flex; flex: none; }
.ui-atree__avatar svg { width: 16px; height: 16px; }
.ui-atree__name { font-size: var(--jk-text-small, 12.5px); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atree__model { font-size: var(--jk-text-caption, 11px); color: var(--ui-atree-muted); border: 1px solid var(--ui-atree-border); border-radius: var(--jk-radius-pill, 999px); padding: 0.5px 5px; flex: none; }
.ui-atree__cost { margin-left: auto; font-size: var(--jk-text-caption, 11px); font-weight: 700; font-variant-numeric: tabular-nums; flex: none; }
.ui-atree__time { font-size: var(--jk-text-caption, 11px); color: var(--ui-atree-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-atree__badge { border: 1px solid var(--ui-atree-border); background: var(--ui-atree-soft); color: var(--ui-atree-muted); font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 700; padding: 1px 6px; border-radius: var(--jk-radius-pill, 999px); flex: none; cursor: default; }
button.ui-atree__badge { cursor: pointer; }
.ui-atree__card--running .ui-atree__badge { color: var(--ui-atree-blue); border-color: transparent; background: var(--ui-atree-blue-tint); }
.ui-atree__card--waiting .ui-atree__badge { color: var(--ui-atree-amber); border-color: transparent; background: var(--ui-atree-amber-tint); }
.ui-atree__card--failed .ui-atree__badge { color: var(--ui-atree-red); border-color: transparent; background: var(--ui-atree-red-tint); }
.ui-atree__card--done .ui-atree__badge { color: var(--ui-atree-green); border-color: transparent; background: var(--ui-atree-green-tint); }
.ui-atree .ui-atree__fold { border: 0; background: none; color: var(--ui-atree-muted); cursor: pointer; display: inline-flex; align-items: center; gap: 2px; padding: 2px; flex: none; }
.ui-atree__fold svg { width: 13px; height: 13px; }
.ui-atree .ui-atree__fold:hover { color: var(--ui-atree-ink); }
.ui-atree__count { font-size: var(--jk-text-caption, 11px); font-weight: 700; font-variant-numeric: tabular-nums; }
.ui-atree__task { display: flex; align-items: center; gap: 5px; margin-top: 5px; min-width: 0; }
.ui-atree__tools { display: inline-flex; flex: none; }
.ui-atree__tile { width: 15px; height: 15px; border-radius: 4px; border: 1px solid var(--ui-atree-border); background: var(--ui-atree-surface); display: inline-grid; place-items: center; }
.ui-atree__tile + .ui-atree__tile { margin-left: -5px; }
.ui-atree__tile svg { width: 10px; height: 10px; color: var(--ui-atree-muted); }
.ui-atree__tasktext { font-size: var(--jk-text-caption, 11px); color: var(--ui-atree-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atree__win { margin-top: 7px; border-radius: var(--jk-radius-s, 8px); border: 1px solid var(--ui-atree-border); background: var(--ui-atree-soft); padding: 5px 8px; }
.ui-atree__win--waiting { border-color: transparent; background: var(--ui-atree-amber-tint); }
.ui-atree__win--failed { border-color: color-mix(in srgb, var(--ui-atree-red-fill) 50%, var(--ui-atree-border)); }
.ui-atree__wintext { font-size: var(--jk-text-caption, 11px); }
.ui-atree__winbtns { display: flex; gap: 5px; margin-top: 6px; }
.ui-atree .ui-atree__winbtn { flex: 1; border: 1px solid var(--ui-atree-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-atree-surface); color: var(--ui-atree-ink); font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; padding: 0 8px; cursor: pointer; min-height: 24px; }
.ui-atree .ui-atree__winbtn:hover { color: var(--ui-atree-ink); }
.ui-atree .ui-atree__winbtn--primary { background: var(--ui-atree-primary); border-color: var(--ui-atree-primary); color: var(--ui-atree-on-primary); }
.ui-atree .ui-atree__winbtn--primary:hover { color: var(--ui-atree-on-primary); }
@media (prefers-reduced-motion: reduce) {
  .ui-atree * { animation: none !important; transition: none !important; }
}
`;

function TreeCard({
  agent,
  now,
  collapsed,
  onToggle,
  onSelect,
  onResolve,
  L,
  fmt,
}: {
  agent: TreeAgent;
  now: number;
  collapsed: Set<string>;
  onToggle: (id: string) => void;
  onSelect?: (agent: TreeAgent) => void;
  onResolve?: (agent: TreeAgent, action: TreeResolveAction) => void;
  L: SubagentTreeLabels;
  fmt: (amount: number) => string;
}) {
  const st = agent.status ?? (agent.children && agent.children.length > 0 ? "running" : "queued");
  const kids = agent.children ?? [];
  const isCollapsed = collapsed.has(agent.id);
  const time = agentTime(agent, now);
  const badgeText =
    st === "running" ? L.running
    : st === "waiting" ? L.needsYou
    : st === "failed" ? L.broke
    : st === "done" ? L.done
    : st === "stopped" ? L.stopped
    : L.queued;
  return (
    <div className="ui-atree__node">
      <div
        className={cn("ui-atree__card", `ui-atree__card--${st}`, onSelect && "ui-atree__card--click")}
        onClick={onSelect ? () => onSelect(agent) : undefined}
        role={onSelect ? "button" : undefined}
        tabIndex={onSelect ? 0 : undefined}
        onKeyDown={
          onSelect
            ? (e) => {
                if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
                e.preventDefault();
                onSelect(agent);
              }
            : undefined
        }
      >
        <div className="ui-atree__top">
          {kids.length > 0 && (
            <button
              type="button"
              className="ui-atree__fold"
              aria-label={isCollapsed ? L.unfold : L.fold}
              aria-expanded={!isCollapsed}
              onClick={(e) => {
                e.stopPropagation();
                onToggle(agent.id);
              }}
            >
              {isCollapsed ? <ChevronRight /> : <ChevronDown />}
            </button>
          )}
          <span className="ui-atree__dot" />
          {agent.avatar && <span className="ui-atree__avatar">{agent.avatar}</span>}
          <span className="ui-atree__name">{agent.name}</span>
          {agent.model && <span className="ui-atree__model">{agent.model}</span>}
          {time !== null && <span className="ui-atree__time">{L.time(time)}</span>}
          <span className="ui-atree__badge">{badgeText}</span>
          {kids.length > 0 && (
            <span className="ui-atree__count">
              {countDesc(agent)}
            </span>
          )}
          <span className="ui-atree__cost">{fmt(branchCost(agent))}</span>
        </div>
        {agent.task && (
          <div className="ui-atree__task">
            {agent.tools && agent.tools.length > 0 && (
              <span className="ui-atree__tools">
                {agent.tools.map((tool, i) => (
                  <span key={i} className="ui-atree__tile">{tool}</span>
                ))}
              </span>
            )}
            <span className="ui-atree__tasktext">{agent.task}</span>
          </div>
        )}
        {(st === "waiting" || st === "failed") && (
          <div className={cn("ui-atree__win", `ui-atree__win--${st}`)}>
            <div className="ui-atree__wintext">
              {st === "waiting" ? (agent.ask ?? L.needsYou) : (agent.error ?? L.broke)}
            </div>
            {onResolve && (
              <div className="ui-atree__winbtns">
                {st === "waiting" ? (
                  <>
                    <button
                      type="button"
                      className="ui-atree__winbtn ui-atree__winbtn--primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        onResolve(agent, "approve");
                      }}
                    >
                      {L.approve}
                    </button>
                    <button
                      type="button"
                      className="ui-atree__winbtn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onResolve(agent, "reject");
                      }}
                    >
                      {L.reject}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="ui-atree__winbtn ui-atree__winbtn--primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        onResolve(agent, "retry");
                      }}
                    >
                      {L.retry}
                    </button>
                    <button
                      type="button"
                      className="ui-atree__winbtn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onResolve(agent, "dismiss");
                      }}
                    >
                      {L.dismiss}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      {kids.length > 0 && !isCollapsed && (
        <div className="ui-atree__kids">
          {kids.map((kid) => (
            <TreeCard
              key={kid.id}
              agent={kid}
              now={now}
              collapsed={collapsed}
              onToggle={onToggle}
              onSelect={onSelect}
              onResolve={onResolve}
              L={L}
              fmt={fmt}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function SubagentTree({
  root,
  collapsed,
  defaultCollapsed,
  onCollapsedChange,
  onResolve,
  onSelect,
  now: nowProp,
  formatCost,
  title,
  labels,
  className,
}: SubagentTreeProps) {
  const fmt = formatCost ?? fmtCost;
  const L = { ...LABELS, ...labels };
  const [innerCollapsed, setInnerCollapsed] = useState<string[]>(
    defaultCollapsed ?? (root.children ?? []).filter((c) => c.status === "done").map((c) => c.id),
  );
  const ids = collapsed ?? innerCollapsed;
  const collapsedSet = useMemo(() => new Set(ids), [ids]);
  const toggle = (id: string) => {
    const next = collapsedSet.has(id)
      ? ids.filter((x) => x !== id)
      : [...ids, id];
    if (collapsed === undefined) setInnerCollapsed(next);
    onCollapsedChange?.(next);
  };
  useTick(hasRunning(root) && nowProp === undefined);
  const shownNow = nowProp ?? Date.now();

  return (
    <div className={cn("ui-atree", className)} role="group" aria-label={title ?? L.title}>
      <style href="ui-atree" precedence="default">
        {ATREE_CSS}
      </style>
      <div className="ui-atree__head">
        <span className="ui-atree__headtitle">{title ?? L.title}</span>
        <span className="ui-atree__total">{fmt(branchCost(root))}</span>
      </div>
      <div className="ui-atree__tree">
        <TreeCard
          agent={root}
          now={shownNow}
          collapsed={collapsedSet}
          onToggle={toggle}
          onSelect={onSelect}
          onResolve={onResolve}
          L={L}
          fmt={fmt}
        />
      </div>
    </div>
  );
}
