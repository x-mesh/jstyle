"use client";

import { useEffect, useMemo, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const ChevronDown = (props: IconProps) => <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>;
const LoaderCircle = (props: IconProps) => <Icon {...props}><path d="M21 12a9 9 0 1 1-6.219-8.56" /></Icon>;
const Minus = (props: IconProps) => <Icon {...props}><path d="M5 12h14" /></Icon>;
const Pause = (props: IconProps) => <Icon {...props}><rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type TrailSubstep = {
  id?: string;
  title: string;
  state?: "done" | "running" | "pending";
  detail?: string;
};

export type TrailStepState = "done" | "running" | "pending" | "waiting" | "failed" | "declined";

export type TrailStep = {
  id: string;
  title?: string;
  state?: TrailStepState;
  duration?: number | string;
  status?: string;
  startedAt?: number;
  gate?: boolean;
  tool?: { logo: ReactNode; name: string };
  ask?: string;
  substeps?: TrailSubstep[];
};

export type AgentTrailLabels = {
  title: string;
  running: string;
  approval: string;
  waiting: string;
  failed: string;
  declined: string;
  done: string;
  pending: string;
  empty: string;
  untitled: string;
  earlier: (count: number) => string;
  recent: string;
  more: string;
  fewer: string;
  approve: string;
  decline: string;
  time: (ms: number) => string;
};

const DEF_LABELS: AgentTrailLabels = {
  title: "Steps",
  running: "Running",
  approval: "Approval",
  waiting: "Needs you",
  failed: "Failed",
  declined: "Declined",
  done: "Done",
  pending: "Pending",
  empty: "No steps yet",
  untitled: "Untitled step",
  earlier: (count) => `${count} earlier`,
  recent: "Show recent only",
  more: "Show steps",
  fewer: "Hide steps",
  approve: "Approve",
  decline: "Decline",
  time: fmtDuration,
};

export type AgentTrailProps = {
  steps: TrailStep[];
  title?: string;
  agent?: { name: string; logo?: ReactNode };
  expanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  onApprove?: (step: TrailStep) => void;
  onDecline?: (step: TrailStep) => void;
  labels?: Partial<AgentTrailLabels>;
  className?: string;
};

function fmtDuration(d: number) {
  if (d > 0 && d < 1000) return `${Math.round(d)}ms`;
  const s = Math.max(0, Math.round(d / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${(s % 60).toString().padStart(2, "0")}s`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
}

function useTick(active: boolean) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setN((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [active]);
}

const ATR_CSS = `
.ui-atr, .ui-atr * { box-sizing: border-box; }
:where(.ui-atr :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-atr {
  width: 100%;
  --ui-atr-surface: var(--jk-surface, #ffffff);
  --ui-atr-soft: var(--jk-fill, #f4f4f5);
  --ui-atr-border: var(--jk-line-strong, #e4e4e7);
  --ui-atr-ink: var(--jk-ink, #18181b);
  --ui-atr-muted: var(--jk-sub, #71717a);
  --ui-atr-blue: var(--jk-blue, #2563eb);
  --ui-atr-green: var(--jk-green-text, #15803d);
  --ui-atr-amber: var(--jk-warm-text, #b45309);
  --ui-atr-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-atr {
  --ui-atr-surface: var(--jk-surface, #18181b);
  --ui-atr-soft: var(--jk-fill, #27272a);
  --ui-atr-border: var(--jk-line-strong, #3f3f46);
  --ui-atr-ink: var(--jk-ink, #fafafa);
  --ui-atr-muted: var(--jk-sub, #a1a1aa);
  --ui-atr-blue: var(--jk-blue, #60a5fa);
  --ui-atr-green: var(--jk-green-text, #4ade80);
  --ui-atr-amber: var(--jk-warm-text, #fbbf24);
  --ui-atr-red: var(--jk-red-text, #f87171);
}
.ui-atr {
  position: relative;
  color: var(--ui-atr-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  border: 1px solid var(--ui-atr-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-atr-surface);
  max-width: 460px;
}
.ui-atr__head { display: flex; align-items: center; gap: 8px; padding: 11px 14px; border-bottom: 1px solid var(--ui-atr-border); }
.ui-atr__agentlogo { width: 18px; height: 18px; display: inline-flex; align-items: center; justify-content: center; flex: none; }
.ui-atr__agentlogo svg { width: 16px; height: 16px; }
.ui-atr__agentname { font-size: 11.5px; color: var(--ui-atr-muted); flex: none; max-width: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atr__headtitle { flex: 1; min-width: 0; font-size: 12.5px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atr__count { font-size: 10.5px; color: var(--ui-atr-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-atr__list { padding: 10px 14px 12px; }
.ui-atr__empty { font-size: 11.5px; color: var(--ui-atr-muted); padding: 4px 0; }
.ui-atr__step { position: relative; }
.ui-atr__row { display: grid; grid-template-columns: 26px 1fr auto; gap: 10px; padding: 5px 0; align-items: start; }
.ui-atr__markcol { position: relative; width: 26px; align-self: stretch; }
.ui-atr__step:not(:last-child) .ui-atr__markcol::after { content: ""; position: absolute; top: 23px; bottom: -13px; left: 50%; width: 1.5px; transform: translateX(-50%); background: var(--ui-atr-border); }
.ui-atr__step--done .ui-atr__markcol::after { background: color-mix(in srgb, var(--ui-atr-green) 45%, var(--ui-atr-border)); }
.ui-atr__mark { margin: 3px; width: 20px; height: 20px; border-radius: var(--jk-radius-pill, 999px); border: 1.5px solid var(--ui-atr-border); background: var(--ui-atr-surface); display: grid; place-items: center; color: var(--ui-atr-muted); position: relative; z-index: 1; }
.ui-atr__mark svg { width: 11px; height: 11px; }
.ui-atr__mark--done { border-color: color-mix(in srgb, var(--ui-atr-green) 55%, transparent); background: color-mix(in srgb, var(--ui-atr-green) 12%, var(--ui-atr-surface)); color: var(--ui-atr-green); }
.ui-atr__mark--running { border-color: var(--ui-atr-blue); color: var(--ui-atr-blue); }
.ui-atr__mark--running .ui-atr__spin { animation: ui-atr-spin 1.1s linear infinite; }
@keyframes ui-atr-spin { to { transform: rotate(360deg); } }
.ui-atr__mark--waiting { border-color: var(--ui-atr-amber); background: color-mix(in srgb, var(--ui-atr-amber) 14%, var(--ui-atr-surface)); color: var(--ui-atr-amber); }
.ui-atr__mark--failed { border-color: var(--ui-atr-red); background: color-mix(in srgb, var(--ui-atr-red) 12%, var(--ui-atr-surface)); color: var(--ui-atr-red); }
.ui-atr__mark--gate { border-style: dashed; border-color: var(--ui-atr-amber); }
.ui-atr__main { min-width: 0; padding-top: 3px; }
.ui-atr__titlerow { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ui-atr__tool { width: 14px; height: 14px; display: inline-flex; flex: none; color: var(--ui-atr-muted); }
.ui-atr__tool svg { width: 14px; height: 14px; }
.ui-atr__tool--faded { opacity: 0.4; }
.ui-atr__title { font-size: 12.5px; font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
.ui-atr__title--declined { text-decoration: line-through; color: var(--ui-atr-muted); }
.ui-atr .ui-atr__subbtn { margin-left: auto; border: 0; background: none; color: var(--ui-atr-muted); cursor: pointer; padding: 2px; display: inline-flex; flex: none; }
.ui-atr__subbtn svg { width: 13px; height: 13px; transition: transform 0.15s ease; }
.ui-atr__subbtn--open svg { transform: rotate(180deg); }
.ui-atr__subline { display: flex; align-items: center; gap: 6px; margin-top: 2px; font-size: 10.5px; color: var(--ui-atr-muted); min-width: 0; }
.ui-atr__status { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atr__step--running .ui-atr__status { animation: ui-atr-shimmer 1.8s linear infinite; }
@keyframes ui-atr-shimmer { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
.ui-atr__live { font-variant-numeric: tabular-nums; flex: none; }
.ui-atr__badge { font-size: 9.5px; font-weight: 700; padding: 1.5px 6px; border-radius: var(--jk-radius-pill, 999px); flex: none; }
.ui-atr__badge--gate { color: var(--ui-atr-amber); background: color-mix(in srgb, var(--ui-atr-amber) 14%, transparent); }
.ui-atr__badge--waiting { color: var(--ui-atr-amber); background: color-mix(in srgb, var(--ui-atr-amber) 16%, transparent); }
.ui-atr__badge--failed { color: var(--ui-atr-red); background: color-mix(in srgb, var(--ui-atr-red) 12%, transparent); }
.ui-atr__badge--declined { color: var(--ui-atr-muted); background: var(--ui-atr-soft); }
.ui-atr__meta { font-size: 10.5px; color: var(--ui-atr-muted); font-variant-numeric: tabular-nums; padding-top: 4px; flex: none; }
.ui-atr__askbox { border: 1px solid var(--ui-atr-border); border-radius: var(--jk-radius, 10px); background: var(--ui-atr-soft); padding: 8px 10px; margin: 6px 0; }
.ui-atr__ask { font-size: 11px; }
.ui-atr__askbtns { display: flex; gap: 6px; margin-top: 7px; }
.ui-atr .ui-atr__ans { flex: 1; border-radius: var(--jk-radius-xs, 6px); font: inherit; font-size: 10.5px; font-weight: 600; padding: 4px 0; cursor: pointer; border: 1px solid var(--ui-atr-border); background: var(--ui-atr-surface); color: var(--ui-atr-muted); }
.ui-atr .ui-atr__ans--approve { background: var(--ui-atr-blue); border-color: var(--ui-atr-blue); color: var(--ui-atr-surface); }
.ui-atr__subs { margin: 2px 0 6px 36px; border-left: 1.5px solid var(--ui-atr-border); padding-left: 10px; display: flex; flex-direction: column; gap: 3px; }
.ui-atr__sub { display: flex; align-items: center; gap: 7px; font-size: 11px; min-width: 0; }
.ui-atr__subdot { width: 5px; height: 5px; border-radius: var(--jk-radius-pill, 999px); flex: none; background: var(--ui-atr-border); }
.ui-atr__sub--done .ui-atr__subdot { background: var(--ui-atr-green); }
.ui-atr__sub--running .ui-atr__subdot { background: var(--ui-atr-blue); animation: ui-atr-shimmer 1.4s linear infinite; }
.ui-atr__subtitle { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atr__sub--running .ui-atr__subtitle { font-weight: 600; }
.ui-atr__subdetail { margin-left: auto; color: var(--ui-atr-muted); font-size: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 55%; }
.ui-atr .ui-atr__foldbtn { border: 0; background: none; font: inherit; font-size: 10px; color: var(--ui-atr-muted); cursor: pointer; text-align: left; padding: 1px 0; }
.ui-atr .ui-atr__foldbtn:focus-visible, .ui-atr .ui-atr__subbtn:focus-visible, .ui-atr .ui-atr__ans:focus-visible { outline: 2px solid var(--ui-atr-blue); outline-offset: 2px; }
.ui-atr .ui-atr__foldbtn:hover { color: var(--ui-atr-ink); }
@media (prefers-reduced-motion: reduce) {
  .ui-atr * { animation: none !important; transition: none !important; }
}
`;

function StepMark({ step }: { step: TrailStep }) {
  const st = step.state ?? "pending";
  const mod = {
    done: "ui-atr__mark--done",
    running: "ui-atr__mark--running",
    waiting: "ui-atr__mark--waiting",
    failed: "ui-atr__mark--failed",
  } as const;
  const icon =
    st === "done" ? (
      <Check />
    ) : st === "running" ? (
      <LoaderCircle className="ui-atr__spin" />
    ) : st === "waiting" ? (
      <Pause />
    ) : st === "failed" ? (
      <X />
    ) : st === "declined" ? (
      <Minus />
    ) : null;
  return (
    <span className={cn("ui-atr__mark", st in mod ? mod[st as keyof typeof mod] : undefined, step.gate && st === "pending" && "ui-atr__mark--gate")}>
      {icon}
    </span>
  );
}

function SubList({ substeps, running }: { substeps: TrailSubstep[]; running: boolean }) {
  return (
    <div className="ui-atr__subs">
      {substeps.map((sub, i) => {
        const st = sub.state ?? (running && i === substeps.length - 1 ? "running" : "done");
        return (
          <div key={sub.id ?? i} className={`ui-atr__sub ui-atr__sub--${st}`}>
            <span className="ui-atr__subdot" />
            <span className="ui-atr__subtitle">{sub.title}</span>
            {sub.detail && <span className="ui-atr__subdetail">{sub.detail}</span>}
          </div>
        );
      })}
    </div>
  );
}

export function AgentTrail({ steps, title, agent, expanded, onExpandedChange, onApprove, onDecline, labels, className }: AgentTrailProps) {
  const L = useMemo(() => ({ ...DEF_LABELS, ...labels }), [labels]);
  useTick(steps.some((s) => s.state === "running" && s.startedAt !== undefined));
  const [choice, setChoice] = useState<Record<string, boolean>>({});
  const isOpen = (step: TrailStep) => expanded?.includes(step.id) ?? choice[step.id] ?? step.state === "running";
  const toggle = (step: TrailStep) => {
    const next = !isOpen(step);
    setChoice((c) => ({ ...c, [step.id]: next }));
    onExpandedChange?.(steps.filter((s) => (s.substeps?.length ?? 0) > 0 && (s.id === step.id ? next : isOpen(s))).map((s) => s.id));
  };
  const [folded, setFolded] = useState(true);
  const doneCount = steps.filter((s) => s.state === "done").length;
  const visible = useMemo(() => {
    const done = steps.filter((s) => s.state === "done");
    if (!folded || done.length <= 3) return steps;
    const hide = new Set(done.slice(0, done.length - 3).map((s) => s.id));
    return steps.filter((s) => !hide.has(s.id));
  }, [steps, folded]);

  return (
    <div className={cn("ui-atr", className)} role="group" aria-label={title ?? L.title}>
      <style href="ui-atr" precedence="default">
        {ATR_CSS}
      </style>
      <div className="ui-atr__head">
        {agent && (
          <>
            {agent.logo && <span className="ui-atr__agentlogo">{agent.logo}</span>}
            <span className="ui-atr__agentname">{agent.name}</span>
          </>
        )}
        <span className="ui-atr__headtitle">{title ?? L.title}</span>
        <span className="ui-atr__count">
          {doneCount}/{steps.length}
        </span>
      </div>
      <div className="ui-atr__list">
        {steps.length === 0 && <div className="ui-atr__empty">{L.empty}</div>}
        {doneCount > 3 && (
          <button type="button" className="ui-atr__foldbtn" aria-expanded={!folded} onClick={() => setFolded(!folded)}>
            {folded ? L.earlier(doneCount - 3) : L.recent}
          </button>
        )}
        {visible.map((step) => {
          const st = step.state ?? "pending";
          const subs = step.substeps ?? [];
          const open = isOpen(step);
          return (
            <div key={step.id} className={`ui-atr__step ui-atr__step--${st}`}>
              <div className="ui-atr__row">
                <span className="ui-atr__markcol">
                  <StepMark step={step} />
                </span>
                <div className="ui-atr__main">
                  <div className="ui-atr__titlerow">
                    {step.tool && (
                      <span className={cn("ui-atr__tool", st === "done" && "ui-atr__tool--faded")} title={step.tool.name}>{step.tool.logo}</span>
                    )}
                    <span className={cn("ui-atr__title", st === "declined" && "ui-atr__title--declined")}>
                      {step.title ?? L.untitled}
                    </span>
                    {step.gate && <span className="ui-atr__badge ui-atr__badge--gate">{L.approval}</span>}
                    {subs.length > 0 && (
                      <button
                        type="button"
                        className={cn("ui-atr__subbtn", open && "ui-atr__subbtn--open")}
                        aria-expanded={open}
                        aria-label={open ? L.fewer : L.more}
                        onClick={() => toggle(step)}
                      >
                        <ChevronDown />
                      </button>
                    )}
                  </div>
                  {(st === "running" || step.status !== undefined) && (
                    <div className="ui-atr__subline">
                      {step.status !== undefined && <span className="ui-atr__status">{step.status}</span>}
                      {st === "running" && (
                        <span className="ui-atr__live">
                          {step.startedAt !== undefined ? L.time(Date.now() - step.startedAt) : L.running}
                        </span>
                      )}
                    </div>
                  )}
                  {st === "waiting" && (step.ask !== undefined || onApprove !== undefined || onDecline !== undefined) && (
                    <div className="ui-atr__askbox">
                      {step.ask !== undefined && <div className="ui-atr__ask">{step.ask}</div>}
                      {(onApprove || onDecline) && <div className="ui-atr__askbtns">
                        {onApprove && <button type="button" className="ui-atr__ans ui-atr__ans--approve" onClick={() => onApprove(step)}>
                          {L.approve}
                        </button>}
                        {onDecline && <button type="button" className="ui-atr__ans" onClick={() => onDecline(step)}>
                          {L.decline}
                        </button>}
                      </div>}
                    </div>
                  )}
                </div>
                <span className="ui-atr__meta">
                  {st === "done" && step.duration !== undefined
                    ? typeof step.duration === "string" ? step.duration : L.time(step.duration)
                    : st === "failed"
                      ? L.failed
                      : st === "declined"
                        ? L.declined
                        : st === "waiting"
                          ? L.waiting
                          : st === "pending"
                            ? L.pending
                            : ""}
                </span>
              </div>
              {open && subs.length > 0 && <SubList substeps={subs} running={st === "running"} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
