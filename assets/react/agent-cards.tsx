"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type SVGProps } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const AlertTriangle = (props: IconProps) => <Icon {...props}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></Icon>;
const CircleCheck = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" /></Icon>;
const CircleDot = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="1" /><circle cx="12" cy="12" r="10" /></Icon>;
const Clock3 = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 6v6h4" /></Icon>;
const Hand = (props: IconProps) => <Icon {...props}><path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2" /><path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2" /><path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8" /><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" /></Icon>;
const LoaderCircle = (props: IconProps) => <Icon {...props}><path d="M21 12a9 9 0 1 1-6.219-8.56" /></Icon>;
const Square = (props: IconProps) => <Icon {...props}><rect width="18" height="18" x="3" y="3" rx="2" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type FleetStatus = "queued" | "running" | "waiting" | "done" | "failed" | "stopped";

export type FleetStep = {
  /** The task the sub-agent worked through. */
  title: string;
  status?: FleetStatus;
  tool?: string;
  /** How long it took, ms. */
  took?: number;
};

export type FleetAgent = {
  id: string;
  name: string;
  task: string;
  model?: string;
  /** The agent's avatar, 20px. */
  avatar?: ReactNode;
  /** Small marks shown as overlapping tiles before the task. */
  tools?: ReactNode[];
  status: FleetStatus;
  /** Its tasks — a click opens them in a small window. */
  steps?: FleetStep[];
  /** Its own cost — a main agent shows its whole branch, the bar the whole fleet. */
  cost?: number;
  /** When it started (epoch ms). */
  started?: number;
  /** When it ended (epoch ms). */
  ended?: number;
  /** Sub-agents of a main agent. */
  children?: FleetAgent[];
};

const FLEET_CSS = `
.ui-fl, .ui-fl * { box-sizing: border-box; }
:where(.ui-fl :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-fl {
  --ui-fl-surface: var(--jk-surface, #ffffff);
  --ui-fl-soft: var(--jk-fill, #f4f4f5);
  --ui-fl-border: var(--jk-line-strong, #e4e4e7);
  --ui-fl-ink: var(--jk-ink, #18181b);
  --ui-fl-muted: var(--jk-sub, #71717a);
  --ui-fl-focus: var(--jk-focus, #2563eb);
  --ui-fl-primary: var(--jk-primary, #18181b);
  --ui-fl-on-primary: var(--jk-on-primary, #ffffff);
  --ui-fl-blue: var(--jk-blue, #2563eb);
  --ui-fl-green: var(--jk-green-text, #15803d);
  --ui-fl-amber: var(--jk-warm-text, #b45309);
  --ui-fl-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-fl-red: var(--jk-red-text, #c81e1e);
  --ui-fl-red-tint: var(--jk-pink-tint, #fde8ee);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-fl {
  --ui-fl-surface: var(--jk-surface, #18181b);
  --ui-fl-soft: var(--jk-fill, #27272a);
  --ui-fl-border: var(--jk-line-strong, #3f3f46);
  --ui-fl-ink: var(--jk-ink, #fafafa);
  --ui-fl-muted: var(--jk-sub, #a1a1aa);
  --ui-fl-focus: var(--jk-focus, #60a5fa);
  --ui-fl-primary: var(--jk-primary, #fafafa);
  --ui-fl-on-primary: var(--jk-on-primary, #18181b);
  --ui-fl-blue: var(--jk-blue, #60a5fa);
  --ui-fl-green: var(--jk-green-text, #4ade80);
  --ui-fl-amber: var(--jk-warm-text, #fbbf24);
  --ui-fl-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-fl-red: var(--jk-red-text, #f87171);
  --ui-fl-red-tint: var(--jk-pink-tint, #3b2c30);
}
.ui-fl {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--ui-fl-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-fl-surface);
  color: var(--ui-fl-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  font-size: var(--jk-text-small, 12.5px);
  overflow: hidden;
}
.ui-fl__bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border-bottom: 1px solid var(--ui-fl-border);
  flex-wrap: wrap;
}
.ui-fl__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-fl__barstats { margin-left: auto; display: inline-flex; align-items: center; gap: 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-fl-muted); font-variant-numeric: tabular-nums; }
.ui-fl__barstat { display: inline-flex; align-items: center; gap: 4px; }
.ui-fl__barstat--warn { color: var(--ui-fl-amber); }
.ui-fl__barstat--err { color: var(--ui-fl-red); }
.ui-fl__body { display: flex; flex-wrap: wrap; min-height: 0; }
.ui-fl__cards { flex: 999 1 280px; min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 8px 12px; }
.ui-fl__treepanel { flex: 1 1 340px; min-width: 0; box-shadow: -1px -1px 0 var(--ui-fl-border); background: var(--ui-fl-soft); padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; overflow-y: auto; }
.ui-fl__treewrap { position: relative; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; }
.ui-fl__treewrap > div::before {
  content: "";
  position: absolute;
  left: -12px;
  top: -8px;
  bottom: 0;
  width: 1px;
  background: var(--ui-fl-border);
}
.ui-fl__treewrap > div:last-child::before { bottom: auto; height: 29px; }
.ui-fl__connector {
  position: absolute;
  left: -12px;
  top: 20px;
  width: 12px;
  height: 1px;
  background: var(--ui-fl-border);
}
.ui-fl__card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 7px 10px;
  border: 1px solid var(--ui-fl-border);
  border-radius: var(--jk-radius, 10px);
  background: var(--ui-fl-surface);
  min-width: 0;
}
.ui-fl__card--clickable { cursor: pointer; }
.ui-fl__card--clickable:focus-visible { outline: 2px solid var(--ui-fl-focus); outline-offset: 2px; }
.ui-fl__card--clickable:hover { border-color: var(--ui-fl-primary); }
.ui-fl__card--open { border-color: var(--ui-fl-primary); box-shadow: 0 0 0 1px var(--ui-fl-primary); }
.ui-fl__card--muted { opacity: 0.6; }
.ui-fl__cardhead { display: flex; align-items: center; gap: 6px; }
.ui-fl__av { display: inline-flex; width: 22px; height: 22px; border-radius: var(--jk-radius-xs, 6px); align-items: center; justify-content: center; background: var(--ui-fl-soft); border: 1px solid var(--ui-fl-border); font-size: var(--jk-text-caption, 11px); font-weight: 600; flex: none; overflow: hidden; }
.ui-fl__name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-fl__model { font-size: var(--jk-text-caption, 11px); color: var(--ui-fl-muted); flex: none; }
.ui-fl__dot { margin-left: auto; display: inline-flex; flex: none; }
.ui-fl__dot--queued { color: var(--ui-fl-muted); }
.ui-fl__dot--running { color: var(--ui-fl-blue); }
.ui-fl__dot--waiting { color: var(--ui-fl-amber); }
.ui-fl__dot--done { color: var(--ui-fl-green); }
.ui-fl__dot--failed { color: var(--ui-fl-red); }
.ui-fl__dot--stopped { color: var(--ui-fl-muted); }
.ui-fl__spin { display: inline-flex; animation: ui-fl-spin 1s linear infinite; }
@keyframes ui-fl-spin { to { transform: rotate(360deg); } }
.ui-fl__task { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-fl-muted); min-width: 0; }
.ui-fl__tasktext { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-fl__tiles { display: inline-flex; flex: none; }
.ui-fl__tile { display: inline-flex; width: 14px; height: 14px; align-items: center; justify-content: center; border-radius: 3px; border: 1px solid var(--ui-fl-border); background: var(--ui-fl-soft); font-size: var(--jk-text-caption, 11px); margin-left: -4px; }
.ui-fl__tile:first-child { margin-left: 0; }
.ui-fl__cardfoot { display: flex; align-items: center; gap: 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-fl-muted); font-variant-numeric: tabular-nums; }
.ui-fl__cost { font-weight: 600; color: var(--ui-fl-ink); }
.ui-fl__elapsed { display: inline-flex; align-items: center; gap: 4px; }
.ui-fl .ui-fl__stepsbtn { margin-left: auto; border: 1px solid var(--ui-fl-border); border-radius: var(--jk-radius-xs, 6px); background: none; font: inherit; font-size: var(--jk-text-caption, 11px); min-height: 24px; padding: 0 8px; color: var(--ui-fl-muted); cursor: pointer; }
.ui-fl .ui-fl__stepsbtn:hover { color: var(--ui-fl-ink); border-color: var(--ui-fl-primary); }
.ui-fl__bar-wrap { height: 3px; border-radius: 2px; background: var(--ui-fl-soft); overflow: hidden; }
.ui-fl__barfill { height: 100%; border-radius: 2px; background: var(--ui-fl-blue); transition: width 0.3s ease; }
.ui-fl__note { display: flex; gap: 5px; align-items: flex-start; font-size: var(--jk-text-caption, 11px); border-radius: var(--jk-radius-xs, 6px); padding: 4px 7px; }
.ui-fl__note--ask { background: var(--ui-fl-amber-tint); color: var(--ui-fl-amber); }
.ui-fl__note--error { background: var(--ui-fl-red-tint); color: var(--ui-fl-red); }
.ui-fl__win { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; background: rgb(0 0 0 / 0.35); padding: 14px 14px; }
.ui-fl__wincard { width: 100%; max-width: 380px; border: 1px solid var(--ui-fl-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-fl-surface); color: var(--ui-fl-ink); box-shadow: 0 16px 40px rgb(0 0 0 / 0.25); display: flex; flex-direction: column; overflow: hidden; }
.ui-fl__winhead { display: flex; align-items: center; gap: 6px; padding: 7px 12px; border-bottom: 1px solid var(--ui-fl-border); }
.ui-fl__wintitle { font-weight: 600; font-size: var(--jk-text-small, 12.5px); flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-fl .ui-fl__winclose { border: none; background: none; color: var(--ui-fl-muted); cursor: pointer; display: inline-flex; padding: 0 0; }
.ui-fl__winsteps { padding: 4px 12px; display: flex; flex-direction: column; }
.ui-fl__winstep { display: flex; align-items: center; gap: 6px; padding: 5px 0; border-bottom: 1px solid var(--ui-fl-border); font-size: var(--jk-text-caption, 11px); }
.ui-fl__winstep:last-child { border-bottom: none; }
.ui-fl__winstep .ui-fl__stepname { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-fl__winstep .ui-fl__steptool { font-size: var(--jk-text-caption, 11px); color: var(--ui-fl-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; }
.ui-fl__winfoot { display: flex; gap: 6px; padding: 7px 12px; border-top: 1px solid var(--ui-fl-border); background: var(--ui-fl-soft); }
.ui-fl .ui-fl__act {
  flex: 1;
  min-height: 24px; padding: 0 8px;
  border: 1px solid var(--ui-fl-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-fl-surface);
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  cursor: pointer;
  color: var(--ui-fl-ink);
}
.ui-fl .ui-fl__act:hover { border-color: var(--ui-fl-primary); }
.ui-fl .ui-fl__act--primary { background: var(--ui-fl-primary); border-color: var(--ui-fl-primary); color: var(--ui-fl-on-primary); }
@media (prefers-reduced-motion: reduce) {
  .ui-fl__barfill { transition: none; }
  .ui-fl__spin { animation: none; }
}
`;

/** Every text the component writes itself. */
export type AgentCardsLabels = {
  /** Formats every length of time. */
  time: (ms: number) => string;
  title: string;
  states: Record<FleetStatus, string>;
  needYou: (n: number) => string;
  failed: (n: number) => string;
  total: (cost: string) => string;
  steps: (n: number) => string;
  details: string;
  approve: string;
  reject: string;
  retry: string;
  dismiss: string;
  close: string;
};

const LABELS: AgentCardsLabels = {
  time: formatElapsed,
  title: "Agents",
  states: { queued: "Queued", running: "Running", waiting: "Needs you", done: "Done", failed: "Failed", stopped: "Stopped" },
  needYou: (n) => `${n} need you`,
  failed: (n) => `${n} failed`,
  total: (cost) => `${cost} total`,
  steps: (n) => `${n} steps`,
  details: "Details",
  approve: "Approve",
  reject: "Reject",
  retry: "Retry",
  dismiss: "Dismiss",
  close: "Close",
};

function defaultFormatCost(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

function formatElapsed(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${Math.floor(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function branchCost(agent: FleetAgent): number {
  return (
    (agent.cost ?? 0) +
    (agent.children ?? []).reduce((acc, child) => acc + branchCost(child), 0)
  );
}

function isRunning(agent: FleetAgent): boolean {
  return agent.status === "running";
}

function findAgent(agents: FleetAgent[], id: string): FleetAgent | undefined {
  for (const agent of agents) {
    const found = agent.id === id ? agent : findAgent(agent.children ?? [], id);
    if (found) return found;
  }
}

function hasRunning(fleet: FleetAgent[]): boolean {
  const walk = (agent: FleetAgent): boolean =>
    isRunning(agent) || (agent.children ?? []).some(walk);
  return fleet.some(walk);
}

function StatusIcon({ status }: { status: FleetStatus }) {
  if (status === "running")
    return (
      <span className="ui-fl__spin">
        <LoaderCircle size={14} />
      </span>
    );
  if (status === "waiting") return <Hand size={14} />;
  if (status === "done") return <CircleCheck size={14} />;
  if (status === "failed") return <AlertTriangle size={14} />;
  if (status === "stopped") return <Square size={13} />;
  if (status === "queued") return <Clock3 size={14} />;
  return <CircleDot size={14} />;
}

export type AgentCardsProps = {
  /** The main agents, each with its sub-agents. */
  agents: FleetAgent[];
  /** Formats every cost — dollars by default. */
  formatCost?: (amount: number) => string;
  labels?: Partial<AgentCardsLabels>;
  /** The main agent whose tree is open — null folds them all. */
  open?: string | null;
  defaultOpen?: string | null;
  onOpenChange?: (id: string | null) => void;
  /**
   * What a waiting sub-agent needs you to decide — a string for every one,
   * or keyed by agent id.
   */
  ask?: string | Record<string, string>;
  /**
   * What went wrong for a failed sub-agent — a string for every one,
   * or keyed by agent id.
   */
  error?: string | Record<string, string>;
  /** An answer for a sub-agent that needs you or failed. */
  onResolve?: (agent: FleetAgent, action: "approve" | "reject" | "retry" | "dismiss") => void;
  /** A click on a sub-agent — makes the cards clickable; with steps, opens its window. */
  onSelect?: (agent: FleetAgent) => void;
  /** The clock for running times — without it the cards tick while an agent runs. */
  now?: number;
  className?: string;
};

function resolveNote(value: string | Record<string, string> | undefined, agent: FleetAgent): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "string") return value;
  return value[agent.id];
}

function StepsWindow({
  agent,
  text,
  ask,
  error,
  onResolve,
  onClose,
}: {
  agent: FleetAgent;
  text: AgentCardsLabels;
  ask?: string;
  error?: string;
  onResolve?: (agent: FleetAgent, action: "approve" | "reject" | "retry" | "dismiss") => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    cardRef.current?.querySelector<HTMLElement>("button")?.focus();
    return () => before?.focus();
  }, []);

  const needsAnswer = agent.status === "waiting" && ask !== undefined;
  const needsResolve = agent.status === "failed" && error !== undefined;

  return (
    <div className="ui-fl__win" onClick={onClose} role="dialog" aria-modal="true" aria-label={agent.name}>
      <div
        className="ui-fl__wincard"
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key !== "Tab") return;
          const buttons = [...e.currentTarget.querySelectorAll<HTMLElement>("button")];
          const edge = e.shiftKey ? buttons[0] : buttons.at(-1);
          if (document.activeElement !== edge) return;
          e.preventDefault();
          (e.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
        }}
      >
        <div className="ui-fl__winhead">
          <span
            className={cn("ui-fl__dot", `ui-fl__dot--${agent.status}`)}
            style={{ display: "inline-flex", flex: "none" }}
          >
            <StatusIcon status={agent.status} />
          </span>
          <span className="ui-fl__wintitle">{agent.name} — {agent.task}</span>
          <button type="button" className="ui-fl__winclose" onClick={onClose} aria-label={text.close}>
            <X size={13} />
          </button>
        </div>
        {(needsAnswer || needsResolve) && (
          <div style={{ padding: "10px 14px 0" }}>
            <div className={cn("ui-fl__note", needsResolve ? "ui-fl__note--error" : "ui-fl__note--ask")}>
              {needsResolve ? (
                <AlertTriangle size={12} style={{ flex: "none" }} />
              ) : (
                <Hand size={12} style={{ flex: "none" }} />
              )}
              <span>{(needsResolve ? error : ask) as string}</span>
            </div>
          </div>
        )}
        {agent.steps && agent.steps.length > 0 && (
          <div className="ui-fl__winsteps">
            {agent.steps.map((step, index) => (
              <div className="ui-fl__winstep" key={index}>
                <span className={cn("ui-fl__dot", step.status && `ui-fl__dot--${step.status}`)} style={{ display: "inline-flex", flex: "none" }}>
                  {step.status ? <StatusIcon status={step.status} /> : <CircleDot size={13} style={{ color: "var(--ui-fl-muted)" }} />}
                </span>
                <span className="ui-fl__stepname">{step.title}</span>
                {step.tool && <span className="ui-fl__steptool">{step.tool}</span>}
                {step.took !== undefined && (
                  <span style={{ fontSize: 10, color: "var(--ui-fl-muted)", flex: "none", fontVariantNumeric: "tabular-nums" }}>
                    {text.time(step.took)}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
        {onResolve && (needsAnswer || needsResolve) && (
          <div className="ui-fl__winfoot">
            {needsAnswer ? (
              <>
                <button type="button" className="ui-fl__act ui-fl__act--primary" onClick={() => { onResolve(agent, "approve"); onClose(); }}>
                  {text.approve}
                </button>
                <button type="button" className="ui-fl__act" onClick={() => { onResolve(agent, "reject"); onClose(); }}>
                  {text.reject}
                </button>
              </>
            ) : (
              <>
                <button type="button" className="ui-fl__act ui-fl__act--primary" onClick={() => { onResolve(agent, "retry"); onClose(); }}>
                  {text.retry}
                </button>
                <button type="button" className="ui-fl__act" onClick={() => { onResolve(agent, "dismiss"); onClose(); }}>
                  {text.dismiss}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Card({
  agent,
  text,
  note,
  formatCost,
  totalCost,
  elapsedMs,
  open,
  expanded,
  onOpen,
  onSteps,
}: {
  agent: FleetAgent;
  text: AgentCardsLabels;
  note?: string;
  formatCost: (amount: number) => string;
  totalCost: number;
  elapsedMs: number | null;
  open?: boolean;
  expanded?: boolean;
  onOpen?: () => void;
  onSteps?: () => void;
}) {
  const cost = agent.children ? branchCost(agent) : (agent.cost ?? 0);
  const share = totalCost > 0 ? Math.min(100, (cost / totalCost) * 100) : 0;
  const muted = agent.status === "queued" || agent.status === "stopped";
  return (
    <div
      className={cn(
        "ui-fl__card",
        onOpen && "ui-fl__card--clickable",
        open && "ui-fl__card--open",
        muted && "ui-fl__card--muted",
      )}
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-expanded={expanded}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && onOpen && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      <div className="ui-fl__cardhead">
        <span className="ui-fl__av">{agent.avatar ?? agent.name.charAt(0).toUpperCase()}</span>
        <span className="ui-fl__name">{agent.name}</span>
        {agent.model && <span className="ui-fl__model">{agent.model}</span>}
        <span className={cn("ui-fl__dot", `ui-fl__dot--${agent.status}`)} role="img" aria-label={text.states[agent.status]} title={text.states[agent.status]}>
          <StatusIcon status={agent.status} />
        </span>
      </div>
      <div className="ui-fl__task">
        {agent.tools && agent.tools.length > 0 && (
          <span className="ui-fl__tiles">
            {agent.tools.map((tool, index) => (
              <span className="ui-fl__tile" key={index}>{tool}</span>
            ))}
          </span>
        )}
        <span className="ui-fl__tasktext">{agent.task}</span>
      </div>
      {note && (
        <div
          className={cn(
            "ui-fl__note",
            agent.status === "failed" ? "ui-fl__note--error" : "ui-fl__note--ask",
          )}
        >
          {agent.status === "failed" ? <AlertTriangle size={12} style={{ flex: "none" }} /> : <Hand size={12} style={{ flex: "none" }} />}
          <span>{note}</span>
        </div>
      )}
      <div className="ui-fl__cardfoot">
        <span className="ui-fl__cost">{formatCost(cost)}</span>
        {elapsedMs !== null && (
          <span className="ui-fl__elapsed">
            <Clock3 size={11} /> {text.time(elapsedMs)}
          </span>
        )}
        {onSteps && (
          <button
            type="button"
            className="ui-fl__stepsbtn"
            onClick={(e) => {
              e.stopPropagation();
              onSteps();
            }}
          >
            {agent.steps?.length ? text.steps(agent.steps.length) : text.details}
          </button>
        )}
      </div>
      <div className="ui-fl__bar-wrap" aria-hidden>
        <div className="ui-fl__barfill" style={{ width: `${share}%` }} />
      </div>
    </div>
  );
}

export function AgentCards({
  agents,
  formatCost = defaultFormatCost,
  labels,
  open: openProp,
  defaultOpen = null,
  onOpenChange,
  ask,
  error,
  onResolve,
  onSelect,
  now,
  className,
}: AgentCardsProps) {
  const text = { ...LABELS, ...labels };
  const [internalOpen, setInternalOpen] = useState<string | null>(defaultOpen);
  const [stepsFor, setStepsFor] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const ticking = now === undefined && hasRunning(agents);
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setTick((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [ticking]);

  const clock = now ?? Date.now();
  const openId = openProp !== undefined ? openProp : internalOpen;
  const openAgent = openId ? agents.find((agent) => agent.id === openId) ?? null : null;

  const totals = useMemo(() => {
    let waiting = 0;
    let failed = 0;
    let cost = 0;
    const walk = (agent: FleetAgent) => {
      if (agent.status === "waiting") waiting += 1;
      if (agent.status === "failed") failed += 1;
      cost += agent.cost ?? 0;
      for (const child of agent.children ?? []) walk(child);
    };
    for (const agent of agents) walk(agent);
    return { waiting, failed, cost };
  }, [agents]);

  const setOpen = (id: string | null) => {
    setInternalOpen(id);
    onOpenChange?.(id);
  };

  const elapsedFor = (agent: FleetAgent): number | null => {
    if (agent.started === undefined) return null;
    const end = agent.ended ?? (isRunning(agent) ? clock : undefined);
    return end === undefined ? null : end - agent.started;
  };

  const noteFor = (agent: FleetAgent) =>
    agent.status === "failed" ? resolveNote(error, agent) : agent.status === "waiting" ? resolveNote(ask, agent) : undefined;
  const detailsOf = (agent: FleetAgent) =>
    agent.steps?.length || (noteFor(agent) && onResolve) ? () => setStepsFor(agent.id) : undefined;
  const openCard = (agent: FleetAgent) => {
    const details = detailsOf(agent);
    if (!details && !onSelect) return undefined;
    return () => {
      onSelect?.(agent);
      details?.();
    };
  };
  const stepsAgent = stepsFor ? findAgent(agents, stepsFor) : undefined;

  return (
    <div className={cn("ui-fl", className)}>
      <style href="ui-fl" precedence="default">
        {FLEET_CSS}
      </style>
      <div className="ui-fl__bar">
        <span className="ui-fl__title">{text.title}</span>
        <span className="ui-fl__barstats">
          {totals.waiting > 0 && (
            <span className="ui-fl__barstat ui-fl__barstat--warn">
              <Hand size={11} /> {text.needYou(totals.waiting)}
            </span>
          )}
          {totals.failed > 0 && (
            <span className="ui-fl__barstat ui-fl__barstat--err">
              <AlertTriangle size={11} /> {text.failed(totals.failed)}
            </span>
          )}
          <span className="ui-fl__barstat">{text.total(formatCost(totals.cost))}</span>
        </span>
      </div>
      <div className="ui-fl__body">
        <div className="ui-fl__cards">
          {agents.map((agent) => (
            <Card
              key={agent.id}
              agent={agent}
              text={text}
              formatCost={formatCost}
              totalCost={totals.cost}
              elapsedMs={elapsedFor(agent)}
              open={agent.id === openId}
              note={noteFor(agent)}
              expanded={agent.children?.length ? agent.id === openId : undefined}
              onOpen={agent.children?.length ? () => setOpen(agent.id === openId ? null : agent.id) : openCard(agent)}
              onSteps={detailsOf(agent)}
            />
          ))}
        </div>
        {openAgent && (
          <div className="ui-fl__treepanel">
            <Card
              agent={openAgent}
              text={text}
              formatCost={formatCost}
              totalCost={totals.cost}
              elapsedMs={elapsedFor(openAgent)}
              open
              onOpen={() => setOpen(null)}
              onSteps={detailsOf(openAgent)}
            />
            <div className="ui-fl__treewrap">
              {(openAgent.children ?? []).map((child) => (
                <div key={child.id} style={{ position: "relative" }}>
                  <span className="ui-fl__connector" aria-hidden />
                  <Card
                    agent={child}
                    text={text}
                    note={noteFor(child)}
                    formatCost={formatCost}
                    totalCost={totals.cost}
                    elapsedMs={elapsedFor(child)}
                    onOpen={openCard(child)}
                    onSteps={detailsOf(child)}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {stepsAgent && (
        <StepsWindow
          agent={stepsAgent}
          text={text}
          ask={resolveNote(ask, stepsAgent)}
          error={resolveNote(error, stepsAgent)}
          onResolve={onResolve}
          onClose={() => setStepsFor(null)}
        />
      )}
    </div>
  );
}
