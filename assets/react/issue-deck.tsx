"use client";

import { useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const GitBranch = (props: IconProps) => <Icon {...props}><path d="M15 6a9 9 0 0 0-9 9V3" /><circle cx="18" cy="6" r="3" /><circle cx="6" cy="18" r="3" /></Icon>;
const GitMerge = (props: IconProps) => <Icon {...props}><circle cx="18" cy="18" r="3" /><circle cx="6" cy="6" r="3" /><path d="M6 21V9a9 9 0 0 0 9 9" /></Icon>;
const GitPullRequest = (props: IconProps) => <Icon {...props}><circle cx="18" cy="18" r="3" /><circle cx="6" cy="6" r="3" /><path d="M13 6h3a2 2 0 0 1 2 2v7" /><line x1="6" x2="6" y1="9" y2="21" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type AgentIssueRef = { kind: "pr" | "merged" | "branch"; label: string };

export type AgentIssueOwner = { id: string; name: string; color?: string; working?: boolean };

export type AgentIssue = {
  id: string;
  title: string;
  text?: string;
  icon?: ReactNode;
  color?: string;
  ref?: AgentIssueRef;
  time?: string;
  priority?: "urgent" | "high" | "medium" | "low";
  users?: number;
  diff?: { add: number; del: number };
  owner?: AgentIssueOwner;
};

export interface IssueDeckProps {
  issues: AgentIssue[];
  variant?: "stack" | "cycle";
  autoPlay?: boolean;
  interval?: number;
  label?: string;
  onChange?: (issue: AgentIssue, index: number) => void;
  labels?: Partial<IssueDeckLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type IssueDeckLabels = {
  priority: Record<"urgent" | "high" | "medium" | "low", string>;
  users: string;
  working: (name: string) => string;
  previous: string;
  next: string;
  position: (at: number, total: number) => string;
};

const LABELS: IssueDeckLabels = {
  priority: { urgent: "Urgent priority", high: "High priority", medium: "Medium priority", low: "Low priority" },
  users: "users",
  working: (name) => `${name} is on it`,
  previous: "Previous issue",
  next: "Next issue",
  position: (at, total) => `${at} / ${total}`,
};

function hashOf(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function markCells(id: string): boolean[] {
  const h = hashOf(id);
  return Array.from({ length: 16 }, (_, i) => ((h >> i) & 1) === 1);
}

function formatNum(n: number) {
  if (n < 1000) return String(n);
  if (n >= 999_500) return `${Math.round(n / 100_000) / 10}M`;
  const v = n / 1000;
  return `${v >= 100 ? Math.round(v) : Math.round(v * 10) / 10}K`;
}

function refIcon(kind: AgentIssueRef["kind"]) {
  if (kind === "pr") return <GitPullRequest size={12} aria-hidden />;
  if (kind === "merged") return <GitMerge size={12} aria-hidden />;
  return <GitBranch size={12} aria-hidden />;
}

const AIS_CSS = `
.ui-aisk, .ui-aisk * { box-sizing: border-box; }
:where(.ui-aisk :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-aisk {
  width: 100%;
  --ui-aisk-surface: var(--jk-surface, #ffffff);
  --ui-aisk-border: var(--jk-line-strong, #e4e4e7);
  --ui-aisk-ink: var(--jk-ink, #18181b);
  --ui-aisk-muted: var(--jk-sub, #71717a);
  --ui-aisk-focus: var(--jk-focus, #2563eb);
  --ui-aisk-green: var(--jk-green-text, #15803d);
  --ui-aisk-amber: var(--jk-warm-text, #b45309);
  --ui-aisk-amber-fill: var(--jk-yellow, #f9b000);
  --ui-aisk-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-aisk {
  --ui-aisk-surface: var(--jk-surface, #18181b);
  --ui-aisk-border: var(--jk-line-strong, #3f3f46);
  --ui-aisk-ink: var(--jk-ink, #fafafa);
  --ui-aisk-muted: var(--jk-sub, #a1a1aa);
  --ui-aisk-focus: var(--jk-focus, #60a5fa);
  --ui-aisk-green: var(--jk-green-text, #4ade80);
  --ui-aisk-amber: var(--jk-warm-text, #fbbf24);
  --ui-aisk-amber-fill: var(--jk-yellow, #f9b000);
  --ui-aisk-red: var(--jk-red-text, #f87171);
}
.ui-aisk {
  position: relative;
  width: 100%;
  isolation: isolate;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-aisk-ink);
}
.ui-aisk__card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--ui-aisk-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-aisk-surface);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.04);
}
.ui-aisk__head { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ui-aisk__tile {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: var(--jk-radius-xs, 6px);
  flex: none;
  font-size: var(--jk-text-ui, 13.5px);
}
.ui-aisk__ref {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-aisk-muted);
  border: 1px solid var(--ui-aisk-border);
  border-radius: var(--jk-radius-pill, 999px);
  padding: 1px 7px;
  white-space: nowrap;
}
.ui-aisk__time { font-size: var(--jk-text-caption, 11px); color: var(--ui-aisk-muted); margin-left: auto; white-space: nowrap; }
.ui-aisk__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; line-height: 1.35; margin: 0; overflow-wrap: anywhere; }
.ui-aisk__text { font-size: var(--jk-text-caption, 11px); line-height: 1.5; margin: 0; color: var(--ui-aisk-muted); }
.ui-aisk__meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ui-aisk__bars { display: inline-flex; align-items: flex-end; gap: 2px; height: 12px; }
.ui-aisk__bar { width: 4px; border-radius: 1.5px; background: color-mix(in srgb, var(--ui-aisk-ink) 14%, transparent); }
.ui-aisk__bar:nth-child(1) { height: 5px; }
.ui-aisk__bar:nth-child(2) { height: 8px; }
.ui-aisk__bar:nth-child(3) { height: 11px; }
.ui-aisk__bar--on { background: var(--ui-aisk-ink); }
.ui-aisk__bar--hot { background: var(--ui-aisk-amber-fill); }
.ui-aisk__users { font-size: var(--jk-text-caption, 11px); color: var(--ui-aisk-muted); }
.ui-aisk__users b { color: var(--ui-aisk-ink); font-weight: 600; }
.ui-aisk__diff { font-size: var(--jk-text-caption, 11px); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; }
.ui-aisk__add { color: var(--ui-aisk-green); }
.ui-aisk__del { color: var(--ui-aisk-red); }
.ui-aisk__owner { display: inline-flex; align-items: center; gap: 5px; margin-left: auto; font-size: var(--jk-text-caption, 11px); }
.ui-aisk__omark { display: grid; grid-template-columns: repeat(4, 3px); gap: 1px; }
.ui-aisk__ocell { width: 3px; height: 3px; border-radius: 0.5px; background: color-mix(in srgb, currentColor 25%, transparent); }
.ui-aisk__ocell--on { background: currentColor; }
.ui-aisk__oname { color: var(--ui-aisk-muted); }
.ui-aisk__owner--working .ui-aisk__omark { animation: ui-aisk-twinkle 1.4s ease-in-out infinite; }
@keyframes ui-aisk-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
.ui-aisk__pos { margin-right: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-aisk-muted); font-variant-numeric: tabular-nums; }
.ui-aisk__nav { display: flex; align-items: center; gap: 4px; margin-top: 8px; justify-content: flex-end; }
.ui-aisk .ui-aisk__navbtn {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: 1px solid var(--ui-aisk-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: transparent;
  color: var(--ui-aisk-muted);
  cursor: pointer;
  font-size: var(--jk-text-ui, 13.5px);
  line-height: 1;
}
.ui-aisk .ui-aisk__navbtn:hover { color: var(--ui-aisk-ink); border-color: var(--ui-aisk-ink); }
.ui-aisk .ui-aisk__navbtn:focus-visible { outline: 2px solid var(--ui-aisk-focus); outline-offset: 2px; }
.ui-aisk__stack { display: grid; padding-bottom: 20px; }
.ui-aisk__layer { grid-area: 1 / 1; display: grid; min-width: 0; transform-origin: bottom; }
.ui-aisk__layer[aria-hidden="true"] > * > * { visibility: hidden; }
.ui-aisk__cycle { display: flex; flex-direction: column; gap: 5px; }
.ui-aisk .ui-aisk__strip {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 4px 10px;
  border: 1px solid var(--ui-aisk-border);
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-aisk-surface);
  cursor: pointer;
  font: inherit;
  color: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-aisk-muted);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-aisk .ui-aisk__strip:hover { border-color: color-mix(in srgb, var(--ui-aisk-ink) 32%, var(--ui-aisk-border)); }
.ui-aisk .ui-aisk__strip:focus-visible { outline: 2px solid var(--ui-aisk-focus); outline-offset: 2px; }
.ui-aisk__striptitle { overflow: hidden; text-overflow: ellipsis; }
@media (prefers-reduced-motion: reduce) {
  .ui-aisk__owner--working .ui-aisk__omark { animation: none; }
}
`;

function barsFor(p: AgentIssue["priority"]) {
  if (p === "urgent") return { lit: 3, hot: true };
  if (p === "high") return { lit: 3, hot: false };
  if (p === "low") return { lit: 1, hot: false };
  return { lit: 2, hot: false };
}

function IssueCard({ issue, words }: { issue: AgentIssue; words: IssueDeckLabels }) {
  const { lit, hot } = barsFor(issue.priority);
  return (
    <article className="ui-aisk__card">
      <div className="ui-aisk__head">
        {issue.icon && (
          <span
            className="ui-aisk__tile"
            style={
              issue.color
                ? {
                    color: issue.color,
                    background: `color-mix(in srgb, ${issue.color} 13%, var(--ui-aisk-surface))`,
                  }
                : undefined
            }
          >
            {issue.icon}
          </span>
        )}
        {issue.ref && (
          <span className="ui-aisk__ref">
            {refIcon(issue.ref.kind)}
            {issue.ref.label}
          </span>
        )}
        {issue.time && <span className="ui-aisk__time">{issue.time}</span>}
      </div>
      <h3 className="ui-aisk__title">{issue.title}</h3>
      {issue.text && <p className="ui-aisk__text">{issue.text}</p>}
      <div className="ui-aisk__meta">
        <span className="ui-aisk__bars" role="img" aria-label={words.priority[issue.priority ?? "medium"]} title={words.priority[issue.priority ?? "medium"]}>
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={cn(
                "ui-aisk__bar",
                n <= lit && (hot ? "ui-aisk__bar--hot" : "ui-aisk__bar--on"),
              )}
            />
          ))}
        </span>
        {issue.users !== undefined && (
          <span className="ui-aisk__users">
            <b>{formatNum(issue.users)}</b> {words.users}
          </span>
        )}
        {issue.diff && (
          <span className="ui-aisk__diff">
            <span className="ui-aisk__add">+{issue.diff.add}</span>{" "}
            <span className="ui-aisk__del">−{issue.diff.del}</span>
          </span>
        )}
        {issue.owner && (
          <span
            className={cn("ui-aisk__owner", issue.owner.working && "ui-aisk__owner--working")}
            style={issue.owner.color ? { color: issue.owner.color } : undefined}
            title={issue.owner.working ? words.working(issue.owner.name) : undefined}
          >
            <span className="ui-aisk__omark" aria-hidden>
              {markCells(issue.owner.id).map((on, i) => (
                <span key={i} className={cn("ui-aisk__ocell", on && "ui-aisk__ocell--on")} />
              ))}
            </span>
            <span className="ui-aisk__oname">{issue.owner.name}</span>
          </span>
        )}
      </div>
    </article>
  );
}

export function IssueDeck({
  issues,
  variant = "stack",
  autoPlay = true,
  interval = 3200,
  label = "Issues",
  onChange,
  labels,
  className,
}: IssueDeckProps) {
  const words = { ...LABELS, ...labels };
  const [at, setAt] = useState({ id: issues[0]?.id, index: 0 });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const found = issues.findIndex((issue) => issue.id === at.id);
  const safe = found >= 0 ? found : Math.max(0, Math.min(at.index, issues.length - 1));
  const step = (dir: number) => {
    const index = (safe + dir + issues.length) % issues.length;
    setAt({ id: issues[index].id, index });
    onChange?.(issues[index], index);
  };
  const advance = useRef(step);
  useEffect(() => {
    advance.current = step;
  });

  useEffect(() => {
    if (!autoPlay || issues.length < 2 || paused || hidden || reduced) return;
    const id = window.setTimeout(() => advance.current(1), Math.max(interval, 1200));
    return () => window.clearTimeout(id);
  }, [autoPlay, issues.length, paused, hidden, reduced, interval, safe]);

  if (issues.length === 0) return null;
  const current = issues[safe];
  const previous = issues[(safe - 1 + issues.length) % issues.length];
  const next = issues[(safe + 1) % issues.length];

  return (
    <div
      className={cn("ui-aisk", className)}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => setFocused(e.currentTarget.contains(e.relatedTarget))}
    >
      <style href="ui-aisk" precedence="default">
        {AIS_CSS}
      </style>
      {variant === "stack" ? (
        <div className="ui-aisk__stack">
          {issues.map((issue, i) => {
            const depth = (i - safe + issues.length) % issues.length;
            if (depth > 2) return null;
            return (
              <div
                key={issue.id}
                className="ui-aisk__layer"
                aria-hidden={depth > 0}
                style={
                  depth === 0
                    ? undefined
                    : {
                        transform: `translateY(${depth * 9}px) scale(${1 - depth * 0.03})`,
                        zIndex: -depth,
                        pointerEvents: "none",
                        opacity: 1 - depth * 0.25,
                      }
                }
              >
                <IssueCard issue={issue} words={words} />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="ui-aisk__cycle">
          <button
            type="button"
            className="ui-aisk__strip"
            onClick={() => step(-1)}
            aria-label={`${words.previous}: ${previous.title}`}
          >
            <span className="ui-aisk__striptitle">
              {previous.title}
            </span>
          </button>
          <IssueCard issue={current} words={words} />
          <button
            type="button"
            className="ui-aisk__strip"
            onClick={() => step(1)}
            aria-label={`${words.next}: ${next.title}`}
          >
            <span className="ui-aisk__striptitle">
              {next.title}
            </span>
          </button>
        </div>
      )}
      {issues.length > 1 && (
        <div className="ui-aisk__nav">
          <span className="ui-aisk__pos">{words.position(safe + 1, issues.length)}</span>
          <button type="button" className="ui-aisk__navbtn" onClick={() => step(-1)} aria-label={words.previous}>
            ←
          </button>
          <button type="button" className="ui-aisk__navbtn" onClick={() => step(1)} aria-label={words.next}>
            →
          </button>
        </div>
      )}
    </div>
  );
}
