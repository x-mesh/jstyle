"use client";

import { useLayoutEffect, useRef, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const ChevronDown = (props: IconProps) => <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type GroupAgentState = "queued" | "working" | "done";

export type GroupAgent = {
  id: string;
  name: string;
  /** The agent's logo in a circle. */
  logo?: ReactNode;
  /** A pixel mark color — the logo falls back to the initials when there is no logo. */
  color?: string;
  /** What the lead handed this subagent. */
  task?: string;
  /** "queued" by default. */
  state?: GroupAgentState;
};

export type GroupMessage = {
  from: string;
  to: string;
  text: string;
};

/** Every text the component writes itself. */
export type AgentStackLabels = {
  state: Record<GroupAgentState, string>;
  lead: string;
  fold: string;
  message: (from: string, to: string) => string;
};

const LABELS: AgentStackLabels = {
  state: { queued: "Queued", working: "Working", done: "Done" },
  lead: "Lead",
  fold: "Fold the group",
  message: (from, to) => `${from} → ${to}`,
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

function Logo({ agent, size }: { agent: GroupAgent; size: number }) {
  if (agent.logo) {
    return (
      <span className="ui-agr__logo" style={{ width: size, height: size, fontSize: Math.max(11, size * 0.4) }}>
        {agent.logo}
      </span>
    );
  }
  const background = agent.color ? `color-mix(in srgb, ${agent.color} 18%, var(--ui-agr-surface))` : undefined;
  const color = agent.color ? `color-mix(in srgb, ${agent.color} 60%, var(--ui-agr-ink))` : "var(--ui-agr-muted)";
  return (
    <span
      className="ui-agr__logo"
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.36), background, color }}
    >
      {initials(agent.name)}
    </span>
  );
}

function StateMark({ state, words }: { state: GroupAgentState; words: AgentStackLabels }) {
  if (state === "done") {
    return (
      <span className="ui-agr__state ui-agr__state--done" role="img" aria-label={words.state.done}>
        <Check />
      </span>
    );
  }
  if (state === "working") {
    return <span className="ui-agr__state ui-agr__state--working" role="img" aria-label={words.state.working} />;
  }
  return <span className="ui-agr__state ui-agr__state--queued" role="img" aria-label={words.state.queued} />;
}

function nameOf(id: string, lead: GroupAgent, agents: GroupAgent[]) {
  if (lead.id === id) return lead.name;
  const found = agents.find((agent) => agent.id === id);
  return found ? found.name : id;
}

const GROUP_CSS = `
.ui-agr, .ui-agr * { box-sizing: border-box; }
:where(.ui-agr :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-agr {
  --ui-agr-surface: var(--jk-surface, #ffffff);
  --ui-agr-border: var(--jk-line-strong, #e4e4e7);
  --ui-agr-ink: var(--jk-ink, #18181b);
  --ui-agr-muted: var(--jk-sub, #71717a);
  --ui-agr-focus: var(--jk-focus, #2563eb);
  --ui-agr-blue: var(--jk-blue, #2563eb);
  --ui-agr-blue-soft: var(--jk-p-f5fbff, #f5fbff);
  --ui-agr-green: var(--jk-green-text, #15803d);
  --ui-agr-primary: var(--jk-primary, #18181b);
  --ui-agr-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-agr {
  --ui-agr-surface: var(--jk-surface, #18181b);
  --ui-agr-border: var(--jk-line-strong, #3f3f46);
  --ui-agr-ink: var(--jk-ink, #fafafa);
  --ui-agr-muted: var(--jk-sub, #a1a1aa);
  --ui-agr-focus: var(--jk-focus, #60a5fa);
  --ui-agr-blue: var(--jk-blue, #60a5fa);
  --ui-agr-blue-soft: var(--jk-p-f5fbff, #202427);
  --ui-agr-green: var(--jk-green-text, #4ade80);
  --ui-agr-primary: var(--jk-primary, #fafafa);
  --ui-agr-on-primary: var(--jk-on-primary, #18181b);
}
.ui-agr {
  display: inline-flex;
  flex-direction: column;
  max-width: 100%;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-agr-ink);
}

.ui-agr__logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  overflow: hidden;
  background: color-mix(in srgb, var(--ui-agr-muted) 12%, var(--ui-agr-surface));
  font-weight: 650;
  letter-spacing: 0.02em;
  flex-shrink: 0;
}

.ui-agr__logo svg { width: 62%; height: 62%; }
.ui-agr__logo img { width: 100%; height: 100%; object-fit: cover; }

.ui-agr .ui-agr__pill {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px 4px 6px;
  border: 1px solid var(--ui-agr-border);
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-agr-surface);
  color: inherit;
  font: inherit;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 550;
  cursor: pointer;
  box-shadow: 0 1px 2px rgb(0 0 0 / 5%);
}

.ui-agr .ui-agr__pill:hover { border-color: color-mix(in srgb, var(--ui-agr-primary) 40%, var(--ui-agr-border)); }
.ui-agr .ui-agr__pill:focus-visible { outline: 2px solid var(--ui-agr-focus); outline-offset: 2px; }

.ui-agr__stack { display: flex; }
.ui-agr__stack > .ui-agr__logo { margin-right: -4px; box-shadow: 0 0 0 2px var(--ui-agr-surface); }
.ui-agr__stack > .ui-agr__logo:last-child { margin-right: 0; }

.ui-agr__more {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  margin-right: -4px;
  border-radius: var(--jk-radius-pill, 999px);
  background: color-mix(in srgb, var(--ui-agr-muted) 14%, var(--ui-agr-surface));
  color: var(--ui-agr-muted);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  box-shadow: 0 0 0 2px var(--ui-agr-surface);
}

.ui-agr__chev { display: inline-flex; color: var(--ui-agr-muted); transition: transform 160ms ease; }
.ui-agr__chev svg { width: 14px; height: 14px; }
.ui-agr__chev--open { transform: rotate(180deg); }

.ui-agr__card {
  border: 1px solid var(--ui-agr-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-agr-surface);
  box-sizing: border-box;
  width: 320px;
  max-width: 100%;
  padding: 8px 12px 7px;
  box-shadow: 0 6px 24px rgb(0 0 0 / 8%);
  cursor: default;
}

.ui-agr__cardhead { display: flex; align-items: center; gap: 6px; }
.ui-agr__cardtitle { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; flex: 1; }
.ui-agr .ui-agr__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: var(--jk-radius-xs, 6px);
  background: transparent;
  color: var(--ui-agr-muted);
  cursor: pointer;
}
.ui-agr .ui-agr__close:hover { background: color-mix(in srgb, var(--ui-agr-muted) 12%, transparent); color: var(--ui-agr-ink); }
.ui-agr__close svg { width: 14px; height: 14px; }

.ui-agr__lead { display: flex; align-items: center; gap: 8px; padding: 7px 0 7px; }
.ui-agr__leadname { display: flex; flex-direction: column; gap: 1px; }
.ui-agr__leadname b { font-size: var(--jk-text-small, 12.5px); font-weight: 650; }
.ui-agr__tag {
  align-self: flex-start;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--ui-agr-muted);
}

.ui-agr__rows { display: flex; flex-direction: column; }
.ui-agr__row { display: flex; align-items: center; gap: 8px; padding: 6px 0; border-top: 1px solid color-mix(in srgb, var(--ui-agr-border) 55%, transparent); }
.ui-agr__row--queued .ui-agr__body { color: var(--ui-agr-muted);  }
.ui-agr__body { display: flex; flex-direction: column; gap: 1px; flex: 1; min-width: 0; }
.ui-agr__body b { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-agr__task {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-agr-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ui-agr__task--shimmer {
  background: linear-gradient(100deg,
    var(--ui-agr-muted) 35%,
    color-mix(in srgb, var(--ui-agr-muted) 45%, var(--ui-agr-surface)) 50%,
    var(--ui-agr-muted) 65%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: ui-agr-shimmer 1.6s linear infinite;
}

@keyframes ui-agr-shimmer { from { background-position: 160% 0; } to { background-position: -60% 0; } }

.ui-agr__state { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; flex-shrink: 0; }
.ui-agr__state svg { width: 13px; height: 13px; }
.ui-agr__state--queued { border: 1.5px dashed color-mix(in srgb, var(--ui-agr-muted) 55%, transparent); border-radius: 50%; }
.ui-agr__state--working { border: 1.5px solid color-mix(in srgb, var(--ui-agr-blue) 25%, transparent); border-top-color: var(--ui-agr-blue); border-radius: 50%; animation: ui-agr-spin 0.9s linear infinite; }
.ui-agr__state--done { color: var(--ui-agr-green); }
.ui-agr__state--done svg { width: 15px; height: 15px; }

@keyframes ui-agr-spin { to { transform: rotate(360deg); } }

.ui-agr__msg {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 10px;
  padding: 6px 8px;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-agr-blue-soft);
  border: 1px solid color-mix(in srgb, var(--ui-agr-blue) 16%, var(--ui-agr-border));
  font-size: var(--jk-text-caption, 11px);
  animation: ui-agr-in 340ms ease;
}

.ui-agr__msgwho { font-size: var(--jk-text-caption, 11px); font-weight: 650; letter-spacing: 0.03em; color: color-mix(in srgb, var(--ui-agr-blue) 75%, var(--ui-agr-ink)); }
.ui-agr__msgtext { color: var(--ui-agr-ink); line-height: 1.45; }

@keyframes ui-agr-in { from { opacity: 0; filter: blur(4px); } to { opacity: 1; filter: blur(0); } }

@media (prefers-reduced-motion: reduce) {
  .ui-agr__task--shimmer { animation: none; -webkit-background-clip: border-box; background-clip: border-box; color: var(--ui-agr-muted); background: none; }
  .ui-agr__state--working { animation: none; }
  .ui-agr__msg { animation: none; }
  .ui-agr__chev { transition: none; }
}
`;

export type AgentStackProps = {
  /** What the group works on — the open card's heading. */
  title: string;
  /** The agent that leads and hands the work out — first in the pill, on top of the open card. */
  lead: GroupAgent;
  /** The subagents, one row each on the line from the lead. */
  agents: GroupAgent[];
  /** The last message between them — a handoff from the lead or a subagent reporting back. An id outside the group shows as written. */
  message?: GroupMessage;
  /** Logos in the folded pill before "+N", the lead's included (2–6). */
  max?: number;
  /** Shown open — controlled or uncontrolled. */
  open?: boolean;
  defaultOpen?: boolean;
  /** The group was opened or folded — by the pill, ✕, a click on the card or Escape. */
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<AgentStackLabels>;
  className?: string;
};

export function AgentStack({
  title,
  lead,
  agents,
  message,
  max = 4,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels,
  className,
}: AgentStackProps) {
  const words = { ...LABELS, ...labels };
  const [internal, setInternal] = useState(defaultOpen);
  const open = openProp ?? internal;
  const root = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const setOpen = (next: boolean) => {
    moveFocus.current = true;
    if (openProp === undefined) setInternal(next);
    onOpenChange?.(next);
  };

  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    root.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [open]);

  const cap = Math.min(6, Math.max(2, max));
  const shown = [lead, ...agents].slice(0, cap);
  const hidden = [lead, ...agents].length - shown.length;

  return (
    <div
      ref={root}
      className={cn("ui-agr", className)}
      onKeyDown={(event) => {
        if (!open || event.key !== "Escape") return;
        event.stopPropagation();
        setOpen(false);
      }}
    >
      <style href="ui-agr" precedence="default">
        {GROUP_CSS}
      </style>
      {!open ? (
        <button type="button" className="ui-agr__pill" onClick={() => setOpen(true)} aria-expanded={false}>
          <span className="ui-agr__stack">
            {shown.map((agent) => (
              <Logo key={agent.id} agent={agent} size={24} />
            ))}
            {hidden > 0 && <span className="ui-agr__more">+{hidden}</span>}
          </span>
          <span>{title}</span>
          <span className="ui-agr__chev">
            <ChevronDown />
          </span>
        </button>
      ) : (
        <div className="ui-agr__card"
          onClick={() => {
            if (window.getSelection()?.isCollapsed !== false) setOpen(false);
          }}
        >
          <div className="ui-agr__cardhead">
            <span className="ui-agr__cardtitle">{title}</span>
            <button
              type="button"
              className="ui-agr__close"
              onClick={(event) => {
                event.stopPropagation();
                setOpen(false);
              }}
              aria-label={words.fold}
            >
              <X />
            </button>
          </div>
          <div className="ui-agr__lead">
            <Logo agent={lead} size={30} />
            <span className="ui-agr__leadname">
              <b>{lead.name}</b>
              <span className="ui-agr__tag">{words.lead}</span>
            </span>
          </div>
          <div className="ui-agr__rows">
            {agents.map((agent) => (
              <div
                key={agent.id}
                className={cn("ui-agr__row", (agent.state ?? "queued") === "queued" && "ui-agr__row--queued")}
              >
                <Logo agent={agent} size={26} />
                <span className="ui-agr__body">
                  <b>{agent.name}</b>
                  {agent.task && (
                    <span className={cn("ui-agr__task", agent.state === "working" && "ui-agr__task--shimmer")}>
                      {agent.task}
                    </span>
                  )}
                </span>
                <StateMark state={agent.state ?? "queued"} words={words} />
              </div>
            ))}
          </div>
          {message && (
            <div className="ui-agr__msg" key={`${message.from}|${message.to}|${message.text}`}>
              <span className="ui-agr__msgwho">
                {words.message(nameOf(message.from, lead, agents), nameOf(message.to, lead, agents))}
              </span>
              <span className="ui-agr__msgtext">{message.text}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
