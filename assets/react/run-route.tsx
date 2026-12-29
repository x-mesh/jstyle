"use client";

import { useMemo, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ArrowUpRight = (props: IconProps) => <Icon {...props}><path d="M7 7h10v10" /><path d="M7 17 17 7" /></Icon>;
const Route = (props: IconProps) => <Icon {...props}><path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" /><circle cx="18" cy="19" r="3" /><circle cx="6" cy="5" r="3" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface RunRouteEndpoint {
  code: string;
  label?: string;
}

export type RunRouteStatus = "running" | "paused" | "done" | "failed";

export interface RunRouteProps {
  /** Where the job comes from — a large name and a muted line under it. */
  from: RunRouteEndpoint;
  /** Where it goes. */
  to: RunRouteEndpoint;
  /** How far it is, 0 to 1. */
  progress: number;
  /** Time left in ms — shown in the pill while it runs. */
  eta?: number;
  /** How long it took in ms — shown in the pill once it's done. */
  took?: number;
  /** Running sweeps a light over the bar; paused rests; done fills it; failed turns it red. */
  status?: RunRouteStatus;
  /** The agent doing it — its id picks the pixel mark that rides at the head of the bar. */
  agent?: { id: string; name: string };
  /** Heading on the frame. */
  title?: string;
  /** A small mark before the title — defaults to a route, in cyan. */
  icon?: ReactNode;
  /** Label on the top-right button; it shows when onAction is given. */
  actionLabel?: string;
  onAction?: () => void;
  labels?: Partial<RunRouteLabels>;
  className?: string;
}

function rttHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rttPixelRows(seed: string): boolean[] {
  let h = rttHash(seed);
  const rows: boolean[] = [];
  for (let i = 0; i < 25; i += 1) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    rows.push((h & 3) !== 0);
  }
  return rows;
}

function rttDur(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}m`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const RNT_CSS = `
.ui-rtr, .ui-rtr * { box-sizing: border-box; }
:where(.ui-rtr :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rtr {
  width: 100%;
  --ui-rtr-surface: var(--jk-surface, #ffffff);
  --ui-rtr-border: var(--jk-line-strong, #e4e4e7);
  --ui-rtr-ink: var(--jk-ink, #18181b);
  --ui-rtr-muted: var(--jk-sub, #71717a);
  --ui-rtr-focus: var(--jk-focus, #2563eb);
  --ui-rtr-blue: var(--jk-blue, #2563eb);
  --ui-rtr-red: var(--jk-red-text, #c81e1e);
  --ui-rtr-primary: var(--jk-primary, #18181b);
  --ui-rtr-on-primary: var(--jk-on-primary, #ffffff);
  --ui-rtr-red-fill: var(--jk-red, #f44712);
  --ui-rtr-green-fill: var(--jk-green, #0abe3a);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rtr {
  --ui-rtr-surface: var(--jk-surface, #18181b);
  --ui-rtr-border: var(--jk-line-strong, #3f3f46);
  --ui-rtr-ink: var(--jk-ink, #fafafa);
  --ui-rtr-muted: var(--jk-sub, #a1a1aa);
  --ui-rtr-focus: var(--jk-focus, #60a5fa);
  --ui-rtr-blue: var(--jk-blue, #60a5fa);
  --ui-rtr-red: var(--jk-red-text, #f87171);
  --ui-rtr-primary: var(--jk-primary, #fafafa);
  --ui-rtr-on-primary: var(--jk-on-primary, #18181b);
  --ui-rtr-red-fill: var(--jk-red, #f44712);
  --ui-rtr-green-fill: var(--jk-green, #0abe3a);
}
.ui-rtr { position: relative; border: 1px solid var(--ui-rtr-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-rtr-surface); color: var(--ui-rtr-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); }
.ui-rtr__head { display: flex; align-items: center; gap: 6px; padding: 7px 10px; border-bottom: 1px solid var(--ui-rtr-border); }
.ui-rtr__icon { display: inline-flex; color: var(--ui-rtr-blue); }
.ui-rtr__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-rtr .ui-rtr__act { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font: inherit; font-size: var(--jk-text-small, 12.5px); font-weight: 600; min-height: 24px; padding: 0 8px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-rtr-border); background: var(--ui-rtr-surface); color: var(--ui-rtr-ink); cursor: pointer; }
.ui-rtr .ui-rtr__act:hover { border-color: var(--ui-rtr-primary); }
.ui-rtr .ui-rtr__act:focus-visible { outline: 2px solid var(--ui-rtr-focus); outline-offset: 1px; }
.ui-rtr__ends { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; padding: 8px 10px; }
.ui-rtr__end { min-width: 0; }
.ui-rtr__end--to { text-align: right; }
.ui-rtr__code { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rtr__sub { font-size: var(--jk-text-caption, 11px); color: var(--ui-rtr-muted); margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rtr__arrow { color: var(--ui-rtr-muted); }
.ui-rtr__track { position: relative; height: 10px; margin: 0 12px; border-radius: 5px; background: color-mix(in srgb, var(--ui-rtr-muted) 16%, transparent); overflow: visible; }
.ui-rtr__fill { position: absolute; inset: 0 auto 0 0; border-radius: 5px; background: var(--ui-rtr-blue); transition: width .4s; overflow: hidden; }
.ui-rtr__fill--done { background: var(--ui-rtr-green-fill); }
.ui-rtr__fill--failed { background: color-mix(in srgb, var(--ui-rtr-red) 70%, transparent); }
.ui-rtr__sweep { position: absolute; inset: 0; border-radius: 5px; overflow: hidden; }
.ui-rtr__sweep::after { content: ""; position: absolute; inset: 0; background: linear-gradient(100deg, transparent 20%, color-mix(in srgb, var(--ui-rtr-surface) 55%, transparent) 50%, transparent 80%); animation: ui-rtr-sweep 2.2s ease-in-out infinite; }
.ui-rtr__mark { position: absolute; top: 50%; z-index: 1; display: grid; grid-template-columns: repeat(5, 1fr); gap: 1px; width: 18px; height: 18px; padding: 2px; border-radius: 4px; background: var(--ui-rtr-surface); border: 1px solid var(--ui-rtr-border); box-shadow: 0 2px 6px rgb(0 0 0 / 0.14); transform: translate(-50%, -50%); transition: left .4s; }
.ui-rtr__mark i { border-radius: .5px; background: color-mix(in srgb, var(--ui-rtr-muted) 16%, transparent); }
.ui-rtr__mark i.i--on { background: var(--ui-rtr-ink); }
.ui-rtr__foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 7px 10px 8px; }
.ui-rtr__pill { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 600; font-variant-numeric: tabular-nums; padding: 2px 7px; border-radius: var(--jk-radius-pill, 999px); border: 1px solid var(--ui-rtr-border); color: var(--ui-rtr-muted); }
.ui-rtr__pill--failed { color: var(--ui-rtr-red); border-color: color-mix(in srgb, var(--ui-rtr-red-fill) 40%, var(--ui-rtr-border)); }
.ui-rtr__agent { font-size: var(--jk-text-caption, 11px); color: var(--ui-rtr-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@keyframes ui-rtr-sweep { 0% { transform: translateX(-100%); } 60%, 100% { transform: translateX(100%); } }
@media (prefers-reduced-motion: reduce) { .ui-rtr__sweep::after { animation: none; opacity: .25; } .ui-rtr__fill, .ui-rtr__mark { transition: none; } }
`;

/** Every text the component writes itself. */
export type RunRouteLabels = {
  title: string;
  open: string;
  status: Record<RunRouteStatus, string>;
  left: (ms: number) => string;
  took: (ms: number) => string;
};

const LABELS: RunRouteLabels = {
  title: "Run transit",
  open: "Open",
  status: { running: "Running", paused: "Paused", done: "Done", failed: "Failed" },
  left: (ms) => `${rttDur(ms)} left`,
  took: (ms) => `Took ${rttDur(ms)}`,
};

export function RunRoute({
  from,
  to,
  progress,
  eta,
  took,
  status = "running",
  agent,
  title,
  icon,
  actionLabel,
  onAction,
  labels,
  className,
}: RunRouteProps) {
  const words = { ...LABELS, ...labels };
  const share = Number.isFinite(progress) ? Math.min(Math.max(progress, 0), 1) : 0;
  const pct = status === "done" ? 100 : Math.round(share * 100);
  const state = status === "running" && eta != null ? words.left(eta) : status === "done" && took != null ? words.took(took) : words.status[status];
  const pixels = useMemo(
    () => rttPixelRows(agent?.id ?? "transit"),
    [agent?.id],
  );
  return (
    <div className={cn("ui-rtr", className)}>
      <style href="ui-rtr" precedence="default">{RNT_CSS}</style>
      <div className="ui-rtr__head">
        <span className="ui-rtr__icon">{icon ?? <Route size={13} />}</span>
        <span className="ui-rtr__title">{title ?? words.title}</span>
        {onAction && (
          <button type="button" className="ui-rtr__act" onClick={onAction}>
            {actionLabel ?? words.open} <ArrowUpRight size={11} />
          </button>
        )}
      </div>
      <div className="ui-rtr__ends">
        <div className="ui-rtr__end">
          <div className="ui-rtr__code">{from.code}</div>
          {from.label && <div className="ui-rtr__sub">{from.label}</div>}
        </div>
        <ArrowUpRight size={14} className="ui-rtr__arrow" />
        <div className="ui-rtr__end ui-rtr__end--to">
          <div className="ui-rtr__code">{to.code}</div>
          {to.label && <div className="ui-rtr__sub">{to.label}</div>}
        </div>
      </div>
      <div className="ui-rtr__track" role="progressbar" aria-label={`${from.code} → ${to.code}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={`${pct}% · ${state}`}>
        <div
          className={cn(
            "ui-rtr__fill",
            status === "done" && "ui-rtr__fill--done",
            status === "failed" && "ui-rtr__fill--failed",
          )}
          style={{ width: `${pct}%` }}
        >
          {status === "running" && <span className="ui-rtr__sweep" />}
        </div>
        <span
          className="ui-rtr__mark"
          style={{ left: `${pct}%` }}
          aria-hidden
        >
          {pixels.map((on, i) => (
            <i key={i} className={cn(on && "i--on")} />
          ))}
        </span>
      </div>
      <div className="ui-rtr__foot">
        <span className={cn("ui-rtr__pill", status === "failed" && "ui-rtr__pill--failed")}>{state}</span>
        {agent && <span className="ui-rtr__agent">{agent.name}</span>}
      </div>
    </div>
  );
}
