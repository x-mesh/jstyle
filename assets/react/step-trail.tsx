"use client";

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";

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

export type StepTrailLabels = {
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

const DEF_LABELS: StepTrailLabels = {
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

export type StepTrailProps = {
  steps: TrailStep[];
  title?: string;
  agent?: { name: string; logo?: ReactNode };
  expanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  onApprove?: (step: TrailStep) => void;
  onDecline?: (step: TrailStep) => void;
  labels?: Partial<StepTrailLabels>;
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

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const MARKS: Partial<Record<TrailStepState, ReactNode>> = {
  done: icon("m5.5 12.5 4.5 4.5 8.5-9.5"),
  failed: icon("M7 7l10 10M17 7 7 17"),
  declined: icon("M6.5 12h11"),
  waiting: icon("M8.5 7v10M15.5 7v10"),
};
const CHEVRON = icon("m6 9 6 6 6-6");

const DONE_SHOWN = 3;
const BEND = "M8 0C8 7 20 4 20 12";
const BEND_LENGTH = 18;
const SUB_ROW = 20;

/** The way from the running mark to the sub-step in progress, with a light travelling along it. */
function Flow({ index }: { index: number }) {
  const drop = index * SUB_ROW + SUB_ROW / 2;
  return (
    <svg className="ui-atr__flow" width="28" height={12 + drop} style={{ "--length": BEND_LENGTH + drop } as CSSProperties} aria-hidden="true">
      <path d={`${BEND}v${drop}`} />
      <path className="ui-atr__light" d={`${BEND}v${drop}`} />
    </svg>
  );
}

export function StepTrail({ steps, title, agent, expanded, onExpandedChange, onApprove, onDecline, labels, className }: StepTrailProps) {
  const L = useMemo(() => ({ ...DEF_LABELS, ...labels }), [labels]);
  useTick(steps.some((s) => s.state === "running" && s.startedAt !== undefined));
  const [choice, setChoice] = useState<Record<string, boolean>>({});
  const [folded, setFolded] = useState(true);
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const isOpen = (step: TrailStep) => expanded?.includes(step.id) ?? choice[step.id] ?? step.state === "running";
  const toggle = (step: TrailStep) => {
    const next = !isOpen(step);
    setChoice((c) => ({ ...c, [step.id]: next }));
    onExpandedChange?.(steps.filter((s) => (s.substeps?.length ?? 0) > 0 && (s.id === step.id ? next : isOpen(s))).map((s) => s.id));
  };
  const done = steps.filter((s) => s.state === "done");
  const foldable = done.length > DONE_SHOWN + 1;
  const hidden = new Set(foldable && folded ? done.slice(0, done.length - DONE_SHOWN).map((s) => s.id) : []);
  const visible = steps.filter((s) => !hidden.has(s.id));
  const stateNames: Record<TrailStepState, string> = { done: L.done, running: L.running, pending: L.pending, waiting: L.waiting, failed: L.failed, declined: L.declined };

  return (
    <div className={cn("ui-atr", className)} role="group" aria-label={title ?? L.title}>
      <style href="ui-atr" precedence="default">{css}</style>
      <div className="ui-atr__head">
        <span className="ui-atr__headtitle">{title ?? L.title}</span>
        {agent ? (
          <span className="ui-atr__agent">
            {agent.logo ? <span className="ui-atr__logo" aria-hidden="true">{agent.logo}</span> : null}
            <span className="ui-atr__agentname">{agent.name}</span>
          </span>
        ) : null}
        <span className="ui-atr__count">{done.length}/{steps.length}</span>
      </div>
      <div className="ui-atr__list">
        {steps.length === 0 ? <div className="ui-atr__empty">{L.empty}</div> : null}
        {foldable ? (
          <button type="button" className="ui-atr__foldbtn" aria-expanded={!folded} onClick={() => setFolded(!folded)}>
            {folded ? L.earlier(done.length - DONE_SHOWN) : L.recent}
          </button>
        ) : null}
        {visible.map((step, i) => {
          const state = step.state ?? "pending";
          const subs = step.substeps ?? [];
          const open = subs.length > 0 && isOpen(step);
          const last = i === visible.length - 1;
          const subStates = subs.map((sub, n) => sub.state ?? (state === "running" && n === subs.length - 1 ? "running" : "done"));
          const current = state === "running" ? subStates.lastIndexOf("running") : -1;
          const before = visible[i - 1];
          const asks = state === "waiting" && (step.ask !== undefined || onApprove !== undefined || onDecline !== undefined);
          const asking = asks && !shut[step.id];
          const pill = state === "waiting" ? L.waiting : state === "failed" ? L.failed : state === "declined" ? L.declined : step.gate && state === "pending" ? L.approval : null;
          const status = step.status ?? (state === "running" ? L.running : undefined);
          const time = state === "running" ? (step.startedAt === undefined ? undefined : L.time(Date.now() - step.startedAt)) : typeof step.duration === "number" ? L.time(step.duration) : step.duration;
          return (
            <div key={step.id} className="ui-atr__step" data-state={state} data-gate={(step.gate && state === "pending") || undefined}>
              <div className="ui-atr__top">
                {before && !((before.substeps?.length ?? 0) > 0 && isOpen(before)) ? <i className="ui-atr__rail ui-atr__rail--in" data-done={before.state === "done" || undefined} /> : null}
                {(last || open) && !(open && asking) ? null : <i className="ui-atr__rail" data-done={state === "done" || undefined} />}
                <div className="ui-atr__row">
                  <span className="ui-atr__mark" role="img" aria-label={stateNames[state]}>{MARKS[state]}</span>
                  {step.tool ? <span className="ui-atr__tool" title={step.tool.name}>{step.tool.logo}</span> : null}
                  <span className="ui-atr__title">{step.title ?? L.untitled}</span>
                  {subs.length > 0 ? (
                    <button type="button" className="ui-atr__subbtn" aria-expanded={open} aria-label={open ? L.fewer : L.more} onClick={() => toggle(step)}>{CHEVRON}</button>
                  ) : null}
                  <span className="ui-atr__meta">
                    {status !== undefined ? <span className="ui-atr__status">{status}</span> : null}
                    {asks ? (
                      <button type="button" className="ui-atr__needs" aria-expanded={asking} onClick={() => setShut((all) => ({ ...all, [step.id]: asking }))}>{L.waiting}{CHEVRON}</button>
                    ) : pill ? <span className="ui-atr__pill">{pill}</span> : null}
                    {time !== undefined && (state === "done" || state === "running" || state === "failed") ? <span className="ui-atr__time">{time}</span> : null}
                  </span>
                </div>
                {asking ? (
                  <div className="ui-atr__askbox">
                    {step.ask !== undefined ? <div>{step.ask}</div> : null}
                    {onApprove || onDecline ? (
                      <div className="ui-atr__askbtns">
                        {onDecline ? <button type="button" className="ui-atr__ans" onClick={() => onDecline(step)}>{L.decline}</button> : null}
                        {onApprove ? <button type="button" className="ui-atr__ans ui-atr__ans--approve" onClick={() => onApprove(step)}>{L.approve}</button> : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
              {open ? (
                <div className="ui-atr__subs" data-last={last || undefined} data-under={asking || undefined}>
                  <svg className="ui-atr__bend" viewBox="0 0 28 12" aria-hidden="true"><path d={BEND} /></svg>
                  {current >= 0 ? <Flow index={current} /> : null}
                  {subs.map((sub, n) => {
                    const live = subStates[n];
                    return (
                      <div key={sub.id ?? n} className={`ui-atr__sub ui-atr__sub--${live}`}>
                        <i className="ui-atr__dot" />
                        <span className="ui-atr__subtitle">{sub.title}</span>
                        {sub.detail ? <span className="ui-atr__subdetail">{sub.detail}</span> : null}
                      </div>
                    );
                  })}
                  {last ? null : <svg className="ui-atr__bend" viewBox="0 0 28 12" aria-hidden="true"><path d="M20 0C20 8 8 5 8 12" /></svg>}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const css = `
.ui-atr {
  --ui-atr-surface: var(--jk-surface, #fff);
  --ui-atr-border: var(--jk-line, #e6e6e9);
  --ui-atr-ink: var(--jk-ink, #18181b);
  --ui-atr-muted: var(--jk-sub, #74747c);
  --ui-atr-blue: var(--jk-blue, #0b80ea);
  --ui-atr-line: #018cf8;
  --ui-atr-amber: #9a4d12;
  --ui-atr-dash: #f48e40;
  --ui-atr-peach: #fef1e8;
  --ui-atr-red: var(--jk-red-text, #dc2626);
  --ui-atr-red-tint: var(--jk-pink-tint, #fde8ee);
  width: 100%; max-width: 360px; padding: 12px 15px; border: 1px solid var(--ui-atr-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-atr-surface);
  color: var(--ui-atr-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: var(--jk-text-small, 12.5px); line-height: 20px;
  --ui-atr-primary: var(--jk-primary, #18181b);
  --ui-atr-on-primary: var(--jk-on-primary, #ffffff);
  --ui-atr-amber-fill: var(--jk-yellow, #f9b000);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-atr {
  --ui-atr-surface: var(--jk-surface, #1b1b1e);
  --ui-atr-border: var(--jk-line, #37373c);
  --ui-atr-ink: var(--jk-ink, #fafafa);
  --ui-atr-muted: var(--jk-sub, #a1a1aa);
  --ui-atr-blue: var(--jk-blue, #60a5fa);
  --ui-atr-line: #3ba7ff;
  --ui-atr-amber: #fba65c;
  --ui-atr-dash: #d9803a;
  --ui-atr-peach: #3d2a1c;
  --ui-atr-red: var(--jk-red-text, #f87171);
  --ui-atr-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-atr-primary: var(--jk-primary, #fafafa);
  --ui-atr-on-primary: var(--jk-on-primary, #18181b);
  --ui-atr-amber-fill: var(--jk-yellow, #f9b000);
}
.ui-atr *, .ui-atr *::before, .ui-atr *::after { box-sizing: border-box; }
.ui-atr__head { display: flex; align-items: center; gap: 10px; min-height: 26px; margin-bottom: 8px; }
.ui-atr__headtitle { flex: 1; min-width: 0; overflow: hidden; font-size: var(--jk-text-ui, 13.5px); font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
.ui-atr__agent { flex: 0 1 auto; display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: 50%; padding: 2px 8px; border-radius: var(--jk-radius-xs, 6px); background: color-mix(in srgb, var(--ui-atr-ink) 5%, transparent); color: color-mix(in srgb, var(--ui-atr-ink) 72%, var(--ui-atr-surface)); font-size: var(--jk-text-caption, 11px); }
.ui-atr__agentname { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atr__logo { flex: none; display: grid; width: 14px; height: 14px; }
.ui-atr__logo svg, .ui-atr__tool svg { width: 100%; height: 100%; }
.ui-atr__count, .ui-atr__time, .ui-atr__subdetail { flex: none; color: var(--ui-atr-muted); font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; }
.ui-atr__time, .ui-atr__subdetail { color: var(--ui-atr-muted); }
.ui-atr__empty { color: var(--ui-atr-muted); }
.ui-atr__top { position: relative; }
.ui-atr__row { display: flex; align-items: flex-start; gap: 6px; padding: 4px 0; }
.ui-atr__rail { position: absolute; z-index: 0; top: 22px; bottom: 0; left: 7.25px; width: 1.5px; background: var(--ui-atr-border); }
.ui-atr__rail--in { top: 0; bottom: auto; height: 6px; }
.ui-atr__rail::after { content: ""; position: absolute; inset: 0; background: var(--ui-atr-line); transform: scaleY(0); transform-origin: top; transition: transform 260ms ease-out; }
.ui-atr__rail[data-done]::after { transform: scaleY(1); }
.ui-atr__rail--in[data-done]::after { transition-delay: 240ms; }
.ui-atr__mark { position: relative; flex: none; display: grid; place-items: center; width: 16px; height: 16px; margin: 2px 9px 2px 0; border: 1.5px solid var(--ui-atr-border); border-radius: 50%; color: var(--ui-atr-muted); }
.ui-atr__mark svg { width: 13px; height: 13px; stroke-width: 3.4; animation: ui-atr-pop 320ms cubic-bezier(0.3, 1.6, 0.5, 1) backwards; }
[data-state="done"] > .ui-atr__top .ui-atr__mark { border-color: transparent; background: color-mix(in srgb, var(--ui-atr-line) 12%, var(--ui-atr-surface)); color: var(--ui-atr-line); }
[data-state="failed"] > .ui-atr__top .ui-atr__mark { border-color: transparent; background: var(--ui-atr-red-tint); color: var(--ui-atr-red); }
[data-state="declined"] > .ui-atr__top .ui-atr__mark { border-color: transparent; background: color-mix(in srgb, var(--ui-atr-ink) 8%, var(--ui-atr-surface)); }
[data-state="running"] > .ui-atr__top .ui-atr__mark { border-color: color-mix(in srgb, var(--ui-atr-line) 20%, var(--ui-atr-surface)); }
[data-state="running"] > .ui-atr__top .ui-atr__mark::after { content: ""; position: absolute; inset: -1.5px; border: 1.5px solid transparent; border-top-color: var(--ui-atr-line); border-radius: 50%; animation: ui-atr-spin 1s linear infinite; }
[data-gate] > .ui-atr__top .ui-atr__mark { border: 1.5px dashed var(--ui-atr-dash); }
[data-state="waiting"] > .ui-atr__top .ui-atr__mark { border-color: transparent; background: var(--ui-atr-peach); color: var(--ui-atr-amber); animation: ui-atr-call 1.8s ease-out infinite; }
.ui-atr__tool { flex: none; display: grid; place-items: center; width: 20px; height: 20px; padding: 3.5px; overflow: hidden; border: 1px solid var(--ui-atr-border); border-radius: 50%; background: var(--ui-atr-surface); box-shadow: 0 1px 2px color-mix(in srgb, var(--ui-atr-ink) 6%, transparent); }
.ui-atr__title { min-width: 0; overflow-wrap: anywhere; color: color-mix(in srgb, var(--ui-atr-ink) 72%, var(--ui-atr-surface)); transition: color 300ms; }
[data-state="running"] > .ui-atr__top .ui-atr__title, [data-state="waiting"] > .ui-atr__top .ui-atr__title, [data-state="failed"] > .ui-atr__top .ui-atr__title { color: var(--ui-atr-ink); }
[data-state="pending"] > .ui-atr__top .ui-atr__title, [data-state="declined"] > .ui-atr__top .ui-atr__title { color: var(--ui-atr-muted); }
[data-state="pending"] > .ui-atr__top .ui-atr__tool, [data-state="declined"] > .ui-atr__top .ui-atr__tool { opacity: 0.65; }
[data-state="declined"] > .ui-atr__top .ui-atr__title { text-decoration: line-through; }
.ui-atr .ui-atr__subbtn { flex: none; display: grid; place-items: center; width: 28px; height: 28px; margin: 0 0 0 -5px; padding: 0; border: 0; border-radius: var(--jk-radius-xs, 5px); background: none; color: var(--ui-atr-muted); cursor: pointer; }
.ui-atr .ui-atr__subbtn svg { width: 12px; height: 12px; transition: transform 160ms; }
.ui-atr .ui-atr__subbtn[aria-expanded="true"] svg { transform: rotate(180deg); }
@media (hover: hover) { .ui-atr .ui-atr__subbtn[aria-expanded="true"]:not(:focus-visible) { opacity: 0; } .ui-atr .ui-atr__row:hover .ui-atr__subbtn { opacity: 1; } }
.ui-atr__meta { flex: none; display: flex; align-items: center; gap: 8px; max-width: 48%; margin-left: auto; padding-left: 6px; }
.ui-atr__status { min-width: 0; overflow: hidden; color: var(--ui-atr-muted); text-overflow: ellipsis; white-space: nowrap; }
[data-state="running"] > .ui-atr__top .ui-atr__status { background: linear-gradient(90deg, var(--ui-atr-line) 40%, color-mix(in srgb, var(--ui-atr-line) 35%, var(--ui-atr-surface)) 50%, var(--ui-atr-line) 60%) 100% 0 / 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: ui-atr-shine 1.9s linear infinite; }
.ui-atr__pill { padding: 0 7px; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-atr-peach); color: var(--ui-atr-amber); font-size: var(--jk-text-caption, 11px); white-space: nowrap; }
.ui-atr .ui-atr__needs { display: inline-flex; align-items: center; gap: 4px; height: 20px; margin: 0; padding: 0 7px; border: 1px solid color-mix(in srgb, var(--ui-atr-amber-fill) 35%, var(--ui-atr-peach)); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-atr-peach); color: var(--ui-atr-amber); font: inherit; font-size: var(--jk-text-caption, 11px); line-height: 18px; white-space: nowrap; cursor: pointer; }
.ui-atr .ui-atr__needs svg { width: 11px; height: 11px; transition: transform 160ms; }
.ui-atr .ui-atr__needs[aria-expanded="true"] svg { transform: rotate(180deg); }
[data-state="failed"] > .ui-atr__top .ui-atr__pill { background: var(--ui-atr-red-tint); color: var(--ui-atr-red); }
[data-state="declined"] > .ui-atr__top .ui-atr__pill { background: color-mix(in srgb, var(--ui-atr-ink) 6%, var(--ui-atr-surface)); color: var(--ui-atr-muted); }
.ui-atr__askbox { margin: 3px 0 0 31px; padding-bottom: 6px; color: color-mix(in srgb, var(--ui-atr-ink) 68%, var(--ui-atr-surface)); font-size: var(--jk-text-caption, 11px); line-height: 18px; animation: ui-atr-in 260ms ease-out backwards; }
.ui-atr__askbtns { display: flex; justify-content: flex-end; gap: 6px; margin-top: 9px; }
.ui-atr .ui-atr__ans { height: 28px; margin: 0; padding: 0 11px; border: 1px solid var(--ui-atr-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-atr-surface); color: var(--ui-atr-ink); font: inherit; font-size: var(--jk-text-caption, 11px); cursor: pointer; }
.ui-atr .ui-atr__ans--approve { border-color: var(--ui-atr-primary); background: var(--ui-atr-primary); color: var(--ui-atr-on-primary); }
.ui-atr .ui-atr__ans:hover { opacity: 0.85; }
.ui-atr__subs { position: relative; animation: ui-atr-in 260ms ease-out backwards; }
.ui-atr__subs:not([data-under]) { margin-top: -6px; }
.ui-atr__subs:not([data-last]) { margin-bottom: -6px; }
.ui-atr__bend { display: block; width: 28px; height: 12px; overflow: visible; }
.ui-atr__bend path { fill: none; stroke: var(--ui-atr-border); stroke-width: 1.5; transition: stroke 300ms; }
.ui-atr__sub { position: relative; display: flex; align-items: center; gap: 12px; min-height: 20px; padding-left: 37px; font-size: var(--jk-text-caption, 11px); animation: ui-atr-in 300ms ease-out backwards; }
.ui-atr__sub::before { content: ""; position: absolute; top: 0; bottom: 0; left: 19.25px; width: 1.5px; background: var(--ui-atr-border); transition: background 300ms; }
[data-last] > .ui-atr__sub:last-child::before { bottom: 50%; }
[data-state="done"] > .ui-atr__subs .ui-atr__sub::before { background: color-mix(in srgb, var(--ui-atr-line) 45%, var(--ui-atr-surface)); }
[data-state="done"] > .ui-atr__subs .ui-atr__bend path { stroke: color-mix(in srgb, var(--ui-atr-line) 45%, var(--ui-atr-surface)); }
.ui-atr__flow { position: absolute; z-index: 1; top: 0; left: 0; overflow: visible; pointer-events: none; }
.ui-atr__flow path { fill: none; stroke: color-mix(in srgb, var(--ui-atr-line) 45%, var(--ui-atr-surface)); stroke-width: 1.5; stroke-dasharray: calc(var(--length) * 1px) 9999px; transition: stroke-dasharray 420ms ease-out; animation: ui-atr-draw 520ms ease-out; }
.ui-atr__flow .ui-atr__light { opacity: 0; stroke: var(--ui-atr-line); stroke-width: 2; stroke-linecap: round; stroke-dasharray: 14px 9999px; stroke-dashoffset: 14px; animation: ui-atr-flow 1.5s cubic-bezier(0.45, 0.1, 0.55, 0.9) 300ms infinite; }
.ui-atr__dot { position: absolute; z-index: 2; left: 17.5px; width: 5px; height: 5px; border-radius: 50%; background: color-mix(in srgb, var(--ui-atr-muted) 65%, var(--ui-atr-surface)); }
.ui-atr__sub--pending .ui-atr__dot { background: var(--ui-atr-border); }
.ui-atr__sub--running .ui-atr__dot { background: var(--ui-atr-line); }
.ui-atr__sub--running .ui-atr__dot::after { content: ""; position: absolute; inset: 0; border-radius: 50%; box-shadow: 0 0 0 1px var(--ui-atr-line); animation: ui-atr-ring 1.6s ease-out infinite; }
.ui-atr__subtitle { min-width: 0; overflow: hidden; color: var(--ui-atr-muted); text-overflow: ellipsis; white-space: nowrap; }
.ui-atr__sub--running .ui-atr__subtitle { color: color-mix(in srgb, var(--ui-atr-ink) 78%, var(--ui-atr-surface)); }
.ui-atr__subdetail { max-width: 50%; margin-left: auto; overflow: hidden; font-size: var(--jk-text-small, 12.5px); text-overflow: ellipsis; white-space: nowrap; }
.ui-atr .ui-atr__foldbtn { margin: 0 0 2px 31px; padding: 2px 0; border: 0; background: none; color: var(--ui-atr-muted); font: inherit; font-size: var(--jk-text-small, 12.5px); cursor: pointer; }
.ui-atr .ui-atr__foldbtn:hover, .ui-atr .ui-atr__subbtn:hover { color: var(--ui-atr-ink); }
.ui-atr .ui-atr__foldbtn:focus-visible, .ui-atr .ui-atr__needs:focus-visible, .ui-atr .ui-atr__subbtn:focus-visible, .ui-atr .ui-atr__ans:focus-visible { outline: 2px solid var(--ui-atr-blue); outline-offset: 1px; }
@keyframes ui-atr-spin { to { transform: rotate(360deg); } }
@keyframes ui-atr-shine { to { background-position: 0 0; } }
@keyframes ui-atr-draw { from { stroke-dasharray: 0px 9999px; } }
@keyframes ui-atr-flow { 0% { opacity: 0; stroke-dashoffset: 14px; } 15%, 80% { opacity: 1; } 100% { opacity: 0; stroke-dashoffset: calc((14 - var(--length)) * 1px); } }
@keyframes ui-atr-pop { from { opacity: 0; transform: scale(0.4); } }
@keyframes ui-atr-in { from { opacity: 0; transform: translateY(-4px); } }
@keyframes ui-atr-call { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ui-atr-dash) 45%, transparent); } 70%, to { box-shadow: 0 0 0 6px transparent; } }
@keyframes ui-atr-ring { from { opacity: 0.9; transform: scale(1); } to { opacity: 0; transform: scale(2.6); } }
@media (prefers-reduced-motion: reduce) {
  .ui-atr *, .ui-atr *::before, .ui-atr *::after { animation: none !important; transition: none !important; }
}
`;
