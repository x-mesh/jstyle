"use client";

import { useEffect, useState, type ReactNode, type SVGProps } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Brain = (props: IconProps) => <Icon {...props}><path d="M12 18V5" /><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4" /><path d="M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294" /><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77" /><path d="M18 18a4 4 0 0 0 2-7.465" /><path d="M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517" /><path d="M6 18a4 4 0 0 1-2-7.465" /><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77" /></Icon>;
const ChevronDown = (props: IconProps) => <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>;
const ChevronRight = (props: IconProps) => <Icon {...props}><path d="m9 18 6-6-6-6" /></Icon>;
const FileText = (props: IconProps) => <Icon {...props}><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></Icon>;
const Globe = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></Icon>;
const Pencil = (props: IconProps) => <Icon {...props}><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></Icon>;
const Search = (props: IconProps) => <Icon {...props}><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></Icon>;
const Terminal = (props: IconProps) => <Icon {...props}><path d="M12 19h8" /><path d="m4 17 6-6-6-6" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type MonitorState =
  | "idle"
  | "running"
  | "waiting"
  | "paused"
  | "finished"
  | "failed"
  | "cancelled";

export type StepKind = "read" | "search" | "edit" | "run" | "think" | "web";

export type StepState = "queued" | "running" | "done" | "failed";

export type AgentRunStep = {
  id: string;
  label: string;
  kind?: StepKind;
  icon?: ReactNode;
  state: StepState;
  since?: number;
  took?: number;
  tool?: string;
  detail?: string;
  output?: string;
};

export type MonitorAgent = { name: string; role?: string; mark?: ReactNode };

export type MonitorAsk = { title: string; command?: string; icon?: ReactNode };

export type MonitorOutcome = {
  added?: number;
  removed?: number;
  files?: number;
  note?: string;
};

export type MonitorCurrent = { label: string; kind?: StepKind; icon?: ReactNode };

export interface LiveAgentProps {
  state?: MonitorState;
  agent?: MonitorAgent;
  steps?: AgentRunStep[];
  current?: MonitorCurrent;
  since?: number;
  until?: number;
  pausedFor?: number;
  cost?: number;
  ask?: MonitorAsk;
  outcome?: MonitorOutcome;
  error?: string;
  onAllow?: () => void;
  onDecline?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onCancel?: () => void;
  onRetry?: () => void;
  onOpenLog?: () => void;
  defaultFolded?: boolean;
  labels?: Partial<LiveAgentLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type LiveAgentLabels = {
  /** Formats every length of time. */
  time: (ms: number) => string;
  states: Record<MonitorState, string>;
  agent: string;
  fold: string;
  unfold: string;
  log: string;
  steps: (n: number) => string;
  files: (n: number) => string;
  allow: string;
  decline: string;
  pause: string;
  resume: string;
  cancel: string;
  retry: string;
};

const LABELS: LiveAgentLabels = {
  time: formatClock,
  states: { idle: "Idle", running: "Running", waiting: "Waiting", paused: "Paused", finished: "Finished", failed: "Failed", cancelled: "Cancelled" },
  agent: "Agent",
  fold: "Fold agent card",
  unfold: "Expand agent card",
  log: "Log",
  steps: (n) => `${n} steps`,
  files: (n) => `${n} files`,
  allow: "Allow",
  decline: "Decline",
  pause: "Pause",
  resume: "Resume",
  cancel: "Cancel",
  retry: "Retry",
};

const KIND_ICON: Record<StepKind, ReactNode> = {
  read: <FileText size={12} aria-hidden />,
  search: <Search size={12} aria-hidden />,
  edit: <Pencil size={12} aria-hidden />,
  run: <Terminal size={12} aria-hidden />,
  think: <Brain size={12} aria-hidden />,
  web: <Globe size={12} aria-hidden />,
};

function stepIcon(step: AgentRunStep | MonitorCurrent | undefined) {
  if (!step) return null;
  if ("icon" in step && step.icon) return step.icon;
  if ("kind" in step && step.kind) return KIND_ICON[step.kind];
  return null;
}

function formatClock(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${String(s % 60).padStart(2, "0")}s`;
}

function useMonitorElapsed(
  since: number | undefined,
  until: number | undefined,
  pausedFor: number,
  active: boolean,
) {
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  if (since === undefined) return undefined;
  const end = until ?? tick;
  return Math.max(0, end - since - pausedFor);
}

const AMN_CSS = `
.ui-amn, .ui-amn * { box-sizing: border-box; }
:where(.ui-amn :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-amn {
  --ui-amn-surface: var(--jk-surface, #ffffff);
  --ui-amn-border: var(--jk-line-strong, #e4e4e7);
  --ui-amn-ink: var(--jk-ink, #18181b);
  --ui-amn-muted: var(--jk-sub, #71717a);
  --ui-amn-focus: var(--jk-focus, #2563eb);
  --ui-amn-primary: var(--jk-primary, #18181b);
  --ui-amn-on-primary: var(--jk-on-primary, #ffffff);
  --ui-amn-blue: var(--jk-blue, #2563eb);
  --ui-amn-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-amn-green: var(--jk-green-text, #15803d);
  --ui-amn-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-amn-amber: var(--jk-warm-text, #b45309);
  --ui-amn-amber-soft: var(--jk-p-fffcf2, #fffcf2);
  --ui-amn-amber-fill: var(--jk-yellow, #f9b000);
  --ui-amn-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-amn-red: var(--jk-red-text, #c81e1e);
  --ui-amn-red-tint: var(--jk-pink-tint, #fde8ee);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-amn {
  --ui-amn-surface: var(--jk-surface, #18181b);
  --ui-amn-border: var(--jk-line-strong, #3f3f46);
  --ui-amn-ink: var(--jk-ink, #fafafa);
  --ui-amn-muted: var(--jk-sub, #a1a1aa);
  --ui-amn-focus: var(--jk-focus, #60a5fa);
  --ui-amn-primary: var(--jk-primary, #fafafa);
  --ui-amn-on-primary: var(--jk-on-primary, #18181b);
  --ui-amn-blue: var(--jk-blue, #60a5fa);
  --ui-amn-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-amn-green: var(--jk-green-text, #4ade80);
  --ui-amn-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-amn-amber: var(--jk-warm-text, #fbbf24);
  --ui-amn-amber-soft: var(--jk-p-fffcf2, #23211a);
  --ui-amn-amber-fill: var(--jk-yellow, #f9b000);
  --ui-amn-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-amn-red: var(--jk-red-text, #f87171);
  --ui-amn-red-tint: var(--jk-pink-tint, #3b2c30);
}
.ui-amn {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 380px;
  border: 1px solid var(--ui-amn-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-amn-surface);
  color: var(--ui-amn-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  overflow: hidden;
}
.ui-amn:focus-visible { outline: 2px solid var(--ui-amn-focus); outline-offset: 2px; }
.ui-amn__head { display: flex; align-items: center; gap: 6px; padding: 7px 10px; }
.ui-amn .ui-amn__fold {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: var(--jk-radius-xs, 6px);
  background: none;
  color: var(--ui-amn-muted);
  cursor: pointer;
  flex: none;
}
.ui-amn .ui-amn__fold:hover { background: color-mix(in srgb, var(--ui-amn-ink) 7%, transparent); }
.ui-amn .ui-amn__fold:focus-visible { outline: 2px solid var(--ui-amn-focus); }
.ui-amn__mark {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-amn-border);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  color: var(--ui-amn-muted);
  flex: none;
}
.ui-amn__who { min-width: 0; display: flex; flex-direction: column; }
.ui-amn__name { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-amn__role { font-size: var(--jk-text-caption, 11px); color: var(--ui-amn-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-amn__pill {
  margin-left: auto;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  padding: 2px 7px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-amn-border);
  color: var(--ui-amn-muted);
  flex: none;
}
.ui-amn__pill--running { color: var(--ui-amn-blue); border-color: transparent; background: var(--ui-amn-blue-tint); }
.ui-amn__pill--waiting, .ui-amn__pill--paused { color: var(--ui-amn-amber); border-color: transparent; background: var(--ui-amn-amber-tint); }
.ui-amn__pill--finished { color: var(--ui-amn-green); border-color: transparent; background: var(--ui-amn-green-tint); }
.ui-amn__pill--failed { color: var(--ui-amn-red); border-color: transparent; background: var(--ui-amn-red-tint); }
.ui-amn__cost { font-size: var(--jk-text-caption, 11px); font-weight: 600; font-variant-numeric: tabular-nums; flex: none; }
.ui-amn__cost--busy {
  background: linear-gradient(90deg, var(--ui-amn-muted) 40%, var(--ui-amn-ink) 50%, var(--ui-amn-muted) 60%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: ui-amn-shimmer 1.8s linear infinite;
}
@keyframes ui-amn-shimmer { 0% { background-position: 180% 0; } 100% { background-position: -20% 0; } }
.ui-amn .ui-amn__log {
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  min-height: 24px; padding: 0 8px;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-amn-border);
  background: var(--ui-amn-surface);
  color: var(--ui-amn-muted);
  cursor: pointer;
  flex: none;
}
.ui-amn .ui-amn__log:hover { border-color: var(--ui-amn-ink); color: var(--ui-amn-ink); }
.ui-amn__body { border-top: 1px solid var(--ui-amn-border); display: flex; flex-direction: column; }
.ui-amn__well { padding: 7px 10px; display: flex; flex-direction: column; gap: 6px; }
.ui-amn__wellhead { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ui-amn__wellicon { display: inline-flex; color: var(--ui-amn-muted); flex: none; }
.ui-amn__wellabel { font-size: var(--jk-text-small, 12.5px); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-amn__wellclock { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-amn-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-amn__bar { height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--ui-amn-ink) 9%, transparent); overflow: hidden; }
.ui-amn__barfill { display: block; height: 100%; width: 38%; border-radius: 2px; background: var(--ui-amn-blue); }
.ui-amn__barfill--sweep { animation: ui-amn-sweep 1.5s ease-in-out infinite; }
.ui-amn__barfill--still { width: 38%; background: var(--ui-amn-amber-fill); }
@keyframes ui-amn-sweep { 0% { transform: translateX(-110%); } 100% { transform: translateX(310%); } }
.ui-amn__list { display: flex; flex-direction: column; max-height: 118px; overflow-y: auto; border-top: 1px solid var(--ui-amn-border); }
.ui-amn .ui-amn__row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border: none;
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
  width: 100%;
}
.ui-amn .ui-amn__row:hover { background: color-mix(in srgb, var(--ui-amn-ink) 4%, transparent); }
.ui-amn .ui-amn__row:focus-visible { outline: 2px solid var(--ui-amn-focus); outline-offset: -2px; }
.ui-amn__rowicon { display: inline-flex; color: var(--ui-amn-muted); flex: none; }
.ui-amn__rowlabel { font-size: var(--jk-text-caption, 11px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-amn__rowtook { font-size: var(--jk-text-caption, 11px); color: var(--ui-amn-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-amn__rowlabel { flex: 1; }
.ui-amn__rowmark { font-size: var(--jk-text-caption, 11px); font-weight: 650; flex: none; }
.ui-amn__rowmark--done { color: var(--ui-amn-green); }
.ui-amn__rowmark--failed { color: var(--ui-amn-red); }
.ui-amn__count { padding: 4px 10px 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-amn-muted); border-top: 1px solid var(--ui-amn-border); }
.ui-amn__card { border-top: 1px solid var(--ui-amn-border); padding: 6px 10px; display: flex; flex-direction: column; gap: 4px; }
.ui-amn__cardtool { font-size: var(--jk-text-caption, 11px); font-weight: 650; }
.ui-amn__carddetail { font-size: var(--jk-text-caption, 11px); color: var(--ui-amn-muted); line-height: 1.45; }
.ui-amn__cardout {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  font-size: var(--jk-text-caption, 11px);
  padding: 4px 6px;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-amn-border);
  background: color-mix(in srgb, var(--ui-amn-ink) 5%, transparent);
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--ui-amn-ink);
}
.ui-amn__ask { border-top: 1px solid var(--ui-amn-border); padding: 7px 10px; display: flex; flex-direction: column; gap: 6px; background: var(--ui-amn-amber-soft); }
.ui-amn__askhead { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-small, 12.5px); font-weight: 650; }
.ui-amn__cmd {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  font-size: var(--jk-text-caption, 11px);
  padding: 4px 7px;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-amn-border);
  background: var(--ui-amn-surface);
  white-space: pre-wrap;
  word-break: break-word;
}
.ui-amn__askacts { display: flex; gap: 5px; }
.ui-amn .ui-amn__btn {
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  min-height: 24px; padding: 0 10px;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-amn-border);
  background: var(--ui-amn-surface);
  color: var(--ui-amn-ink);
  cursor: pointer;
}
.ui-amn .ui-amn__btn:hover { border-color: var(--ui-amn-ink); }
.ui-amn .ui-amn__btn:focus-visible { outline: 2px solid var(--ui-amn-focus); outline-offset: 1px; }
.ui-amn .ui-amn__btn--allow { background: var(--ui-amn-primary); color: var(--ui-amn-on-primary); border-color: transparent; }
.ui-amn .ui-amn__btn--allow:hover { opacity: 0.85; }
.ui-amn__foot { display: flex; align-items: center; gap: 5px; padding: 6px 10px; border-top: 1px solid var(--ui-amn-border); }
.ui-amn__foot:empty { display: none; }
.ui-amn__note { font-size: var(--jk-text-caption, 11px); color: var(--ui-amn-muted); line-height: 1.45; }
.ui-amn__note--err { color: var(--ui-amn-red); }
.ui-amn__diff { display: inline-flex; gap: 6px; font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; }
.ui-amn__add { color: var(--ui-amn-green); }
.ui-amn__del { color: var(--ui-amn-red); }
`;

export function LiveAgent({
  state = "idle",
  agent,
  steps = [],
  current,
  since,
  until,
  pausedFor = 0,
  cost,
  ask,
  outcome,
  error,
  onAllow,
  onDecline,
  onPause,
  onResume,
  onCancel,
  onRetry,
  onOpenLog,
  defaultFolded = false,
  labels,
  className,
}: LiveAgentProps) {
  const text = { ...LABELS, ...labels };
  const [folded, setFolded] = useState(defaultFolded);
  const [picked, setPicked] = useState<string | null>(null);
  const active = state === "running" || state === "waiting";
  const elapsed = useMonitorElapsed(since, until, pausedFor, active);
  const pickedStep = steps.find((s) => s.id === picked) ?? null;
  const initial = agent?.name ? agent.name.charAt(0).toUpperCase() : "A";

  return (
    <div className={cn("ui-amn", className)}>
      <style href="ui-amn" precedence="default">
        {AMN_CSS}
      </style>
      <div className="ui-amn__head">
        <button
          type="button"
          className="ui-amn__fold"
          aria-expanded={!folded}
          aria-label={folded ? text.unfold : text.fold}
          onClick={() => setFolded((v) => !v)}
        >
          {folded ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
        </button>
        <span className="ui-amn__mark">{agent?.mark ?? initial}</span>
        <span className="ui-amn__who">
          <span className="ui-amn__name">{agent?.name ?? text.agent}</span>
          {agent?.role && <span className="ui-amn__role">{agent.role}</span>}
        </span>
        <span className={cn("ui-amn__pill", `ui-amn__pill--${state}`)}>
          {text.states[state]}
        </span>
        {cost !== undefined && (
          <span
            className={cn(
              "ui-amn__cost",
              state === "running" && "ui-amn__cost--busy",
            )}
          >
            ${cost.toFixed(2)}
          </span>
        )}
        {onOpenLog && (
          <button type="button" className="ui-amn__log" onClick={onOpenLog}>
            {text.log}
          </button>
        )}
      </div>
      {!folded && (
        <div className="ui-amn__body">
          {current && (
            <div className="ui-amn__well">
              <div className="ui-amn__wellhead">
                <span className="ui-amn__wellicon">{stepIcon(current)}</span>
                <span className="ui-amn__wellabel">{current.label}</span>
                <span className="ui-amn__wellclock">
                  {elapsed !== undefined ? text.time(elapsed) : ""}
                </span>
              </div>
              <span className="ui-amn__bar">
                <span
                  className={cn(
                    "ui-amn__barfill",
                    state === "running"
                      ? "ui-amn__barfill--sweep"
                      : "ui-amn__barfill--still",
                  )}
                />
              </span>
            </div>
          )}
          {steps.length > 0 && (
            <div className="ui-amn__list">
              {steps.map((step) => (
                <button
                  key={step.id}
                  type="button"
                  className="ui-amn__row"
                  aria-pressed={picked === step.id}
                  onClick={() =>
                    setPicked((cur) => (cur === step.id ? null : step.id))
                  }
                >
                  <span className="ui-amn__rowicon">{stepIcon(step)}</span>
                  <span className="ui-amn__rowlabel">{step.label}</span>
                  {step.took !== undefined && (
                    <span className="ui-amn__rowtook">
                      {text.time(step.took)}
                    </span>
                  )}
                  {step.state === "done" && (
                    <span className="ui-amn__rowmark ui-amn__rowmark--done">
                      ✓
                    </span>
                  )}
                  {step.state === "failed" && (
                    <span className="ui-amn__rowmark ui-amn__rowmark--failed">
                      ✕
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
          {steps.length > 6 && (
            <div className="ui-amn__count">{text.steps(steps.length)}</div>
          )}
          {pickedStep && (
            <div className="ui-amn__card">
              <span className="ui-amn__cardtool">
                {pickedStep.tool ?? pickedStep.label}
              </span>
              {pickedStep.detail && (
                <span className="ui-amn__carddetail">{pickedStep.detail}</span>
              )}
              {pickedStep.output && (
                <code className="ui-amn__cardout">{pickedStep.output}</code>
              )}
            </div>
          )}
          {state === "waiting" && ask && (
            <div className="ui-amn__ask">
              <div className="ui-amn__askhead">
                {ask.icon}
                <span>{ask.title}</span>
              </div>
              {ask.command && <code className="ui-amn__cmd">{ask.command}</code>}
              <div className="ui-amn__askacts">
                {onAllow && (
                  <button
                    type="button"
                    className="ui-amn__btn ui-amn__btn--allow"
                    onClick={onAllow}
                  >
                    {text.allow}
                  </button>
                )}
                {onDecline && (
                  <button
                    type="button"
                    className="ui-amn__btn"
                    onClick={onDecline}
                  >
                    {text.decline}
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="ui-amn__foot">
            {outcome &&
              (outcome.added !== undefined ||
                outcome.removed !== undefined ||
                outcome.files !== undefined) && (
                <span className="ui-amn__diff">
                  {outcome.added !== undefined && (
                    <span className="ui-amn__add">+{outcome.added}</span>
                  )}
                  {outcome.removed !== undefined && (
                    <span className="ui-amn__del">−{outcome.removed}</span>
                  )}
                  {outcome.files !== undefined && (
                    <span>{text.files(outcome.files)}</span>
                  )}
                </span>
              )}
            {(error ?? outcome?.note) && (
              <span
                className={cn(
                  "ui-amn__note",
                  error !== undefined && "ui-amn__note--err",
                )}
              >
                {error ?? outcome?.note}
              </span>
            )}
            {state === "running" &&
              (onPause || onCancel) && (
                <span className="ui-amn__askacts" style={{ marginLeft: "auto" }}>
                  {onPause && (
                    <button type="button" className="ui-amn__btn" onClick={onPause}>
                      {text.pause}
                    </button>
                  )}
                  {onCancel && (
                    <button type="button" className="ui-amn__btn" onClick={onCancel}>
                      {text.cancel}
                    </button>
                  )}
                </span>
              )}
            {state === "paused" &&
              (onResume || onCancel) && (
                <span className="ui-amn__askacts" style={{ marginLeft: "auto" }}>
                  {onResume && (
                    <button type="button" className="ui-amn__btn" onClick={onResume}>
                      {text.resume}
                    </button>
                  )}
                  {onCancel && (
                    <button type="button" className="ui-amn__btn" onClick={onCancel}>
                      {text.cancel}
                    </button>
                  )}
                </span>
              )}
            {state === "failed" && onRetry && (
              <span className="ui-amn__askacts" style={{ marginLeft: "auto" }}>
                <button type="button" className="ui-amn__btn" onClick={onRetry}>
                  {text.retry}
                </button>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
