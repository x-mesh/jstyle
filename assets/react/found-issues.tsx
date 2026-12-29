"use client";

import { useEffect, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const AlertTriangle = (props: IconProps) => <Icon {...props}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></Icon>;
const Info = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></Icon>;
const OctagonX = (props: IconProps) => <Icon {...props}><path d="m15 9-6 6" /><path d="M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z" /><path d="m9 9 6 6" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type FindingSeverity = "critical" | "warning" | "note";

export type FindingAgentStatus = "running" | "done" | "failed" | "idle";

export type FindingAgent = {
  id: string;
  name: string;
  model?: string;
  avatar?: ReactNode;
  /** Current step the agent is on. */
  step?: string;
  done: number;
  total: number;
  /** Defaults to running until done reaches total. */
  status?: FindingAgentStatus;
};

export type Finding = {
  id: string;
  agentId: string;
  title: string;
  severity: FindingSeverity;
  location?: string;
  at: number;
};

const FINDINGS_CSS = `
.ui-afg, .ui-afg * { box-sizing: border-box; }
:where(.ui-afg :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-afg {
  width: 100%;
  --ui-afg-surface: var(--jk-surface, #ffffff);
  --ui-afg-soft: var(--jk-fill, #f4f4f5);
  --ui-afg-border: var(--jk-line-strong, #e4e4e7);
  --ui-afg-ink: var(--jk-ink, #18181b);
  --ui-afg-muted: var(--jk-sub, #71717a);
  --ui-afg-focus: var(--jk-focus, #2563eb);
  --ui-afg-blue: var(--jk-blue, #2563eb);
  --ui-afg-green: var(--jk-green-text, #15803d);
  --ui-afg-green-fill: var(--jk-green, #0abe3a);
  --ui-afg-amber: var(--jk-warm-text, #b45309);
  --ui-afg-red: var(--jk-red-text, #c81e1e);
  --ui-afg-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-afg {
  --ui-afg-surface: var(--jk-surface, #18181b);
  --ui-afg-soft: var(--jk-fill, #27272a);
  --ui-afg-border: var(--jk-line-strong, #3f3f46);
  --ui-afg-ink: var(--jk-ink, #fafafa);
  --ui-afg-muted: var(--jk-sub, #a1a1aa);
  --ui-afg-focus: var(--jk-focus, #60a5fa);
  --ui-afg-blue: var(--jk-blue, #60a5fa);
  --ui-afg-green: var(--jk-green-text, #4ade80);
  --ui-afg-green-fill: var(--jk-green, #0abe3a);
  --ui-afg-amber: var(--jk-warm-text, #fbbf24);
  --ui-afg-red: var(--jk-red-text, #f87171);
  --ui-afg-red-fill: var(--jk-red, #f44712);
}
.ui-afg {
  color: var(--ui-afg-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  font-size: var(--jk-text-small, 12.5px);
  border: 1px solid var(--ui-afg-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-afg-surface);
  overflow: hidden;
}
.ui-afg__bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-bottom: 1px solid var(--ui-afg-border);
}
.ui-afg__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-afg__count { font-size: var(--jk-text-caption, 11px); color: var(--ui-afg-muted); flex: none; }
.ui-afg__rows { display: flex; flex-direction: column; }
.ui-afg__row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--ui-afg-border);
}
.ui-afg__row:last-child { border-bottom: none; }
.ui-afg__avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex: none;
  border-radius: 50%;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 700;
  color: white;
}
.ui-afg__who { flex: 1; min-width: 0; }
.ui-afg__name { font-size: var(--jk-text-small, 12.5px); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-afg__step { font-size: var(--jk-text-caption, 11px); color: var(--ui-afg-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-afg__name { display: block; }
.ui-afg__who > .ui-afg__step { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; white-space: normal; }
.ui-afg__prog { width: 90px; flex: 0 1 90px; min-width: 40px; }
.ui-afg__feed { border-top: 1px solid var(--ui-afg-border); }
.ui-afg__track, .ui-afg__fill { display: block; }
.ui-afg__track { height: 4px; border-radius: 2px; background: var(--ui-afg-border); overflow: hidden; }
.ui-afg__fill { height: 100%; border-radius: 2px; background: var(--ui-afg-blue); transition: width 0.3s ease; }
.ui-afg__fill--done { background: var(--ui-afg-green-fill); }
.ui-afg__fill--failed { background: var(--ui-afg-red-fill); }
.ui-afg__nums.ui-afg__nums--failed { color: var(--ui-afg-red); font-weight: 600; }
.ui-afg__nums { flex: none; min-width: 52px; text-align: right; font-size: var(--jk-text-caption, 11px); color: var(--ui-afg-muted); font-variant-numeric: tabular-nums; }
.ui-afg__feed { display: flex; flex-direction: column; }
.ui-afg .ui-afg__item {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  padding: 5px 12px;
  border: none;
  border-bottom: 1px solid var(--ui-afg-border);
  background: none;
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: inherit;
  text-align: left;
  animation: ui-afg-slide 0.28s ease-out;
}
.ui-afg .ui-afg__item:last-child { border-bottom: none; }
.ui-afg button.ui-afg__item { cursor: pointer; }
.ui-afg button.ui-afg__item:hover { background: var(--ui-afg-soft); }
.ui-afg .ui-afg__item:focus-visible { outline: 2px solid var(--ui-afg-focus); outline-offset: -2px; }
@keyframes ui-afg-slide {
  from { opacity: 0; transform: translateY(-6px); }
  to { opacity: 1; transform: none; }
}
.ui-afg .ui-afg__all { display: block; width: 100%; padding: 5px 12px; border: none; border-top: 1px solid var(--ui-afg-border); background: none; font: inherit; font-size: var(--jk-text-caption, 11px); color: var(--ui-afg-muted); text-align: left; cursor: pointer; }
.ui-afg .ui-afg__all:hover { color: var(--ui-afg-ink); }
.ui-afg .ui-afg__all:focus-visible { outline: 2px solid var(--ui-afg-focus); outline-offset: -2px; }
.ui-afg__sev { display: inline-flex; flex: none; }
.ui-afg__sev--critical { color: var(--ui-afg-red); }
.ui-afg__sev--warning { color: var(--ui-afg-amber); }
.ui-afg__sev--note { color: var(--ui-afg-muted); }
.ui-afg__itembody { flex: 1; min-width: 0; }
.ui-afg__itemtitle { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-afg__itemloc { font-size: var(--jk-text-caption, 11px); color: var(--ui-afg-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: inherit; }
.ui-afg__itemtitle, .ui-afg__itembody > .ui-afg__itemloc { display: block; }
.ui-afg__time { flex: none; font-size: var(--jk-text-caption, 11px); color: var(--ui-afg-muted); font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) {
  .ui-afg .ui-afg__item { animation: none; }
  .ui-afg__fill { transition: none; }
}
`;

const SEVERITY_ICON: Record<FindingSeverity, ReactNode> = {
  critical: <OctagonX size={13} />,
  warning: <AlertTriangle size={13} />,
  note: <Info size={13} />,
};

/** Every text the component writes itself. */
export type FoundIssuesLabels = {
  critical: string;
  warning: string;
  note: string;
  failed: string;
  idle: string;
  count: (n: number) => string;
  all: (n: number) => string;
  latest: string;
  ago: (ms: number) => string;
};

const LABELS: FoundIssuesLabels = {
  critical: "Critical",
  warning: "Warning",
  note: "Note",
  failed: "Failed",
  idle: "Idle",
  count: (n) => `${n} finding${n === 1 ? "" : "s"}`,
  all: (n) => `Show all ${n}`,
  latest: "Show latest only",
  ago: agoText,
};

function inkColor(seed: string): string {
  const palette = ["#4f6bed", "#0d9488", "#c2410c", "#7c3aed", "#be185d", "#15803d", "#a16207", "#0369a1"];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return palette[hash % palette.length];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function agoText(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  if (seconds < 10) return "now";
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function useClock(controlled?: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (controlled !== undefined) return;
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [controlled]);
  return controlled ?? now;
}

export type FoundIssuesProps = {
  /** Agents, one row each: name, current step, checks done of total. Status defaults to running until done reaches total. */
  agents: FindingAgent[];
  /** What the agents found — the newest come first in the feed. */
  findings: Finding[];
  /** Heading in the bar. @default "Verification" */
  title?: string;
  /** How many findings the feed shows at most. @default 4 */
  rows?: number;
  /** A clock you control for the "2m" times — without it they follow real time. */
  now?: number;
  /** A finding was clicked. */
  onOpen?: (finding: Finding) => void;
  /** Extra class on the root. */
  labels?: Partial<FoundIssuesLabels>;
  className?: string;
};

export function FoundIssues({
  agents,
  findings,
  title = "Verification",
  rows = 4,
  now: nowProp,
  onOpen,
  labels,
  className,
}: FoundIssuesProps) {
  const words = { ...LABELS, ...labels };
  const now = useClock(nowProp);
  const [all, setAll] = useState(false);
  const sorted = [...findings].sort((a, b) => b.at - a.at);
  const shown = all ? sorted : sorted.slice(0, Math.max(0, rows));
  const agentById = new Map(agents.map((agent) => [agent.id, agent]));

  return (
    <div className={cn("ui-afg", className)}>
      <style href="ui-afg" precedence="default">{FINDINGS_CSS}</style>
      <div className="ui-afg__bar">
        <span className="ui-afg__title">{title}</span>
        <span className="ui-afg__count">
          {words.count(findings.length)}
        </span>
      </div>
      <div className="ui-afg__rows">
        {agents.map((agent) => {
          const status = agent.status ?? (agent.total > 0 && agent.done >= agent.total ? "done" : "running");
          const pct = agent.total > 0 ? Math.min(100, Math.round((agent.done / agent.total) * 100)) : 0;
          return (
            <div key={agent.id} className="ui-afg__row">
              <span className="ui-afg__avatar" style={{ background: `color-mix(in srgb, ${inkColor(agent.name)} 85%, black)` }}>
                {agent.avatar ?? initials(agent.name)}
              </span>
              <span className="ui-afg__who">
                <span className="ui-afg__name">
                  {agent.name}
                  {agent.model && <span className="ui-afg__step"> · {agent.model}</span>}
                </span>
                {agent.step && <span className="ui-afg__step">{agent.step}</span>}
              </span>
              <span className="ui-afg__prog">
                <span className="ui-afg__track">
                  <span
                    className={cn(
                      "ui-afg__fill",
                      status === "done" && "ui-afg__fill--done",
                      status === "failed" && "ui-afg__fill--failed",
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </span>
              </span>
              <span className={cn("ui-afg__nums", status === "failed" && "ui-afg__nums--failed")}>
                {status === "failed" ? words.failed : status === "idle" ? words.idle : `${agent.done}/${agent.total}`}
              </span>
            </div>
          );
        })}
      </div>
      {sorted.length > 0 && (
        <div className="ui-afg__feed">
          {shown.map((finding) => {
            const agent = agentById.get(finding.agentId);
            const body = (
              <>
                <span className={cn("ui-afg__sev", `ui-afg__sev--${finding.severity}`)} role="img" aria-label={words[finding.severity]} title={words[finding.severity]}>
                  {SEVERITY_ICON[finding.severity]}
                </span>
                <span className="ui-afg__itembody">
                  <span className="ui-afg__itemtitle">
                    {finding.title}
                    {agent && <span className="ui-afg__itemloc"> · {agent.name}</span>}
                  </span>
                  {finding.location && <span className="ui-afg__itemloc">{finding.location}</span>}
                </span>
                <span className="ui-afg__time">{words.ago(now - finding.at)}</span>
              </>
            );
            return onOpen ? (
              <button key={finding.id} type="button" className="ui-afg__item" onClick={() => onOpen(finding)}>
                {body}
              </button>
            ) : (
              <div key={finding.id} className="ui-afg__item">
                {body}
              </div>
            );
          })}
          {sorted.length > rows && (
            <button type="button" className="ui-afg__all" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? words.latest : words.all(sorted.length)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
