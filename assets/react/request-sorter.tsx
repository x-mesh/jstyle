"use client";

import { useState, type CSSProperties, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Hash = (props: IconProps) => <Icon {...props}><line x1="4" x2="20" y1="9" y2="9" /><line x1="4" x2="20" y1="15" y2="15" /><line x1="10" x2="8" y1="3" y2="21" /><line x1="16" x2="14" y1="3" y2="21" /></Icon>;
const Mail = (props: IconProps) => <Icon {...props}><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" /></Icon>;
const MessageSquare = (props: IconProps) => <Icon {...props}><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" /></Icon>;
const Phone = (props: IconProps) => <Icon {...props}><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" /></Icon>;
const Ticket = (props: IconProps) => <Icon {...props}><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /><path d="M13 5v2" /><path d="M13 17v2" /><path d="M13 11v2" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type RouterAgentStatus = "active" | "idle" | "busy" | "offline";

export type RouterChannel = "email" | "chat" | "ticket" | "call" | "slack";

export type RouterRequestStatus = "new" | "routing" | "routed" | "escalated" | "done";

export type RouterRequestTag = string | { label: string; color?: string };

export type RouterAgent = {
  id: string;
  name: string;
  model?: string;
  status?: RouterAgentStatus;
  activity?: string;
  /** 0–1 share of the agent's capacity in use. */
  load?: number;
  /** Requests waiting in the agent's task queue. */
  queue?: number;
  /** A person instead of an agent — ink square, no queue card in lanes. */
  human?: boolean;
  color?: string;
  logo?: ReactNode;
  /** Model maker's logo, before the model's name. */
  modelLogo?: ReactNode;
};

export type RouterRequest = {
  id: string;
  title: string;
  from?: string;
  channel?: RouterChannel;
  icon?: ReactNode;
  preview?: string;
  status: RouterRequestStatus;
  to?: string;
  confidence?: number;
  scores?: Record<string, number>;
  reason?: string;
  tags?: RouterRequestTag[];
};

export type RequestSorterProps = {
  /** The router itself — its bar shows how sure it is about the request it last sent on. */
  router: RouterAgent;
  agents: RouterAgent[];
  /** Newest first. */
  requests: RouterRequest[];
  /**
   * lanes (default): incoming request on top, router under it, agents side by side
   * with a task queue below each. columns: requests, router and agents side by side.
   */
  layout?: "lanes" | "columns";
  /** Requests shown in the left column of `columns` — 4 by default. */
  max?: number;
  /** With it, an open request lists every agent as a reroute button. */
  onReroute?: (request: RouterRequest, agentId: string) => void;
  onSelect?: (request: RouterRequest) => void;
  title?: string;
  labels?: Partial<RequestSorterLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type RequestSorterLabels = {
  title: string;
  summary: (routing: number, needYou: number, routed: number) => string;
  empty: string;
  request: Record<RouterRequestStatus, string>;
  agent: Record<RouterAgentStatus, string>;
  waiting: (n: number) => string;
  more: (n: number) => string;
};

const LABELS: RequestSorterLabels = {
  title: "Router",
  summary: (routing, needYou, routed) => `${routing} routing${needYou > 0 ? ` · ${needYou} need you` : ""} · ${routed} routed`,
  empty: "No requests yet.",
  request: { new: "New", routing: "Routing", routed: "Routed", escalated: "Escalated", done: "Done" },
  agent: { active: "Active", idle: "Idle", busy: "Busy", offline: "Offline" },
  waiting: (n) => `${n} waiting`,
  more: (n) => `+${n} more`,
};

const PALETTE = [
  "#2563eb",
  "#0d9488",
  "#d97706",
  "#7c3aed",
  "#db2777",
  "#65a30d",
];

function agentColor(agent: RouterAgent, index: number): string {
  return agent.color ?? PALETTE[index % PALETTE.length];
}

function channelIcon(channel: RouterChannel | undefined): ReactNode {
  switch (channel) {
    case "chat":
      return <MessageSquare className="ui-art__chanicon" aria-hidden />;
    case "ticket":
      return <Ticket className="ui-art__chanicon" aria-hidden />;
    case "call":
      return <Phone className="ui-art__chanicon" aria-hidden />;
    case "slack":
      return <Hash className="ui-art__chanicon" aria-hidden />;
    case "email":
      return <Mail className="ui-art__chanicon" aria-hidden />;
    default:
      return null;
  }
}

function tagLabel(tag: RouterRequestTag): string {
  return typeof tag === "string" ? tag : tag.label;
}

function tagColor(tag: RouterRequestTag): string | undefined {
  return typeof tag === "string" ? undefined : tag.color;
}

const ART_CSS = `
.ui-art, .ui-art * { box-sizing: border-box; }
:where(.ui-art :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-art {
  width: 100%;
  --ui-art-surface: var(--jk-surface, #ffffff);
  --ui-art-border: var(--jk-line-strong, #e4e4e7);
  --ui-art-ink: var(--jk-ink, #18181b);
  --ui-art-muted: var(--jk-sub, #71717a);
  --ui-art-focus: var(--jk-focus, #2563eb);
  --ui-art-blue: var(--jk-blue, #2563eb);
  --ui-art-green: var(--jk-green-text, #15803d);
  --ui-art-green-fill: var(--jk-green, #0abe3a);
  --ui-art-amber: var(--jk-warm-text, #b45309);
  --ui-art-amber-fill: var(--jk-yellow, #f9b000);
  --ui-art-primary: var(--jk-primary, #18181b);
  --ui-art-on-primary: var(--jk-on-primary, #ffffff);
  --ui-art-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-art-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-art-amber-tint: var(--jk-warm-tint, #fff3d6);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-art {
  --ui-art-surface: var(--jk-surface, #18181b);
  --ui-art-border: var(--jk-line-strong, #3f3f46);
  --ui-art-ink: var(--jk-ink, #fafafa);
  --ui-art-muted: var(--jk-sub, #a1a1aa);
  --ui-art-focus: var(--jk-focus, #60a5fa);
  --ui-art-blue: var(--jk-blue, #60a5fa);
  --ui-art-green: var(--jk-green-text, #4ade80);
  --ui-art-green-fill: var(--jk-green, #0abe3a);
  --ui-art-amber: var(--jk-warm-text, #fbbf24);
  --ui-art-amber-fill: var(--jk-yellow, #f9b000);
  --ui-art-primary: var(--jk-primary, #fafafa);
  --ui-art-on-primary: var(--jk-on-primary, #18181b);
  --ui-art-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-art-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-art-amber-tint: var(--jk-warm-tint, #332a12);
}
.ui-art {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-art-ink);
  background: var(--ui-art-surface);
  border: 1px solid var(--ui-art-border);
  border-radius: var(--jk-radius-xl, 16px);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ui-art__head {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.ui-art__title { font-weight: 700; font-size: var(--jk-text-ui, 13.5px); }
.ui-art__summary { font-size: var(--jk-text-caption, 11px); color: var(--ui-art-muted); }
.ui-art__body {
  display: flex;
  gap: 10px;
  align-items: stretch;
}
.ui-art__body--columns { flex-direction: row; }
.ui-art__body--lanes { flex-direction: column; align-items: stretch; }
.ui-art__body--lanes > .ui-art__col { flex: none; }
@media (max-width: 640px) {
  .ui-art__body--columns { flex-direction: column; }
  .ui-art__body--columns > .ui-art__col { flex: none; }
}
.ui-art__col { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.ui-art__col--req { flex: 1.1; }
.ui-art__col--mid { flex: 0 0 190px; justify-content: center; }
.ui-art__col--agents { flex: 1.4; flex-direction: row; flex-wrap: wrap; gap: 6px; align-content: flex-start; }
.ui-art__card {
  border: 1px solid var(--ui-art-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-art-surface);
  padding: 7px 8px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  position: relative;
  text-align: left;
}
.ui-art__req { cursor: pointer; width: 100%; }
.ui-art__req:focus-visible { outline: 2px solid var(--ui-art-focus); outline-offset: 2px; }
.ui-art__reqtop { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ui-art__tile {
  width: 24px; height: 24px;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-art-border);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  color: var(--ui-art-muted);
}
.ui-art__chanicon { width: 13px; height: 13px; }
.ui-art__reqtitle {
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}
.ui-art__reqfrom { font-size: var(--jk-text-caption, 11px); color: var(--ui-art-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-art__preview { font-size: var(--jk-text-caption, 11px); color: var(--ui-art-muted); }
.ui-art__tags { display: flex; gap: 4px; flex-wrap: wrap; }
.ui-art__tag {
  font-size: var(--jk-text-caption, 11px);
  padding: 1px 6px;
  border-radius: var(--jk-radius-pill, 999px);
  background: color-mix(in srgb, var(--ui-art-muted) 14%, transparent);
  color: var(--ui-art-muted);
  white-space: nowrap;
}
.ui-art__status {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  padding: 2px 7px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 0;
  color: var(--ui-art-muted);
  white-space: nowrap; background: color-mix(in srgb, var(--ui-art-muted) 12%, transparent);
}
.ui-art__status--routing { color: var(--ui-art-blue); background: var(--ui-art-blue-tint);  }
.ui-art__status--routed, .ui-art__status--escalated { color: var(--ui-art-green); background: var(--ui-art-green-tint);  }
.ui-art__status--escalated { color: var(--ui-art-amber); background: var(--ui-art-amber-tint);  }
.ui-art__shimmer {
  position: absolute;
  left: 10px; right: 10px; bottom: -1px;
  height: 2px;
  border-radius: 2px;
  background: linear-gradient(90deg, transparent, var(--ui-art-primary), transparent);
  background-size: 200% 100%;
  animation: ui-art-shimmer 1.4s linear infinite;
}
@keyframes ui-art-shimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}
.ui-art__confidence { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-art-muted); }
.ui-art__confbar { flex: 1; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--ui-art-muted) 20%, transparent); overflow: hidden; }
.ui-art__conffill { display: block; height: 100%; border-radius: 2px; background: var(--ui-art-primary); }
.ui-art__reason { font-size: var(--jk-text-caption, 11px); color: var(--ui-art-ink); border-top: 1px dashed var(--ui-art-border); padding-top: 6px; }
.ui-art__scores { display: flex; flex-direction: column; gap: 3px; }
.ui-art__score { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); }
.ui-art__scorename { width: 90px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ui-art-muted); }
.ui-art__scorebar { flex: 1; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--ui-art-muted) 18%, transparent); overflow: hidden; }
.ui-art__scorefill { display: block; height: 100%; border-radius: 2px; background: var(--ui-art-primary); }
.ui-art__reroute { display: flex; gap: 4px; flex-wrap: wrap; border-top: 1px dashed var(--ui-art-border); padding-top: 6px; }
.ui-art .ui-art__reroutebtn {
  font-size: var(--jk-text-caption, 11px);
  font-family: inherit;
  min-height: 24px; padding: 0 8px;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-art-border);
  background: transparent;
  color: var(--ui-art-ink);
  cursor: pointer;
}
.ui-art .ui-art__reroutebtn:hover { border-color: var(--ui-art-primary); color: var(--ui-art-focus); }
.ui-art .ui-art__reroutebtn--cur { border-color: var(--ui-art-primary); color: var(--ui-art-focus); background: color-mix(in srgb, var(--ui-art-primary) 8%, transparent); }
.ui-art__router {
  border: 1px solid var(--ui-art-border);
  border-radius: var(--jk-radius-l, 12px);
  padding: 7px 8px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  background: var(--ui-art-surface);
}
.ui-art__routername { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-small, 12.5px); font-weight: 650; }
.ui-art__routerdot { width: 7px; height: 7px; border-radius: 50%; background: var(--ui-art-muted); flex: none; }
.ui-art__routerdot--active { background: var(--ui-art-green-fill); }
.ui-art__routerdot--busy { background: var(--ui-art-amber-fill); }
.ui-art__modelrow { display: flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-art-muted); min-width: 0; }
.ui-art__activity { font-size: var(--jk-text-caption, 11px); color: var(--ui-art-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-art__agent {
  border: 1px solid var(--ui-art-border);
  border-radius: var(--jk-radius-l, 12px);
  padding: 6px 7px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 130px;
  flex: 1;
  transition: box-shadow 160ms ease, border-color 160ms ease;
}
.ui-art__agent--lit {
  border-color: color-mix(in srgb, var(--ui-art-ac, var(--ui-art-blue)) 55%, var(--ui-art-border));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-art-ac, var(--ui-art-blue)) 18%, transparent);
}
.ui-art__agenttop { display: flex; align-items: center; gap: 5px; min-width: 0; }
.ui-art__mark {
  width: 18px; height: 18px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
  gap: 1px;
  flex: none;
}
.ui-art__cell { border-radius: 1.5px; }
.ui-art__mark--human .ui-art__cell { grid-area: 1 / 1 / 4 / 4; border-radius: 4px; }
.ui-art__agentname { font-size: var(--jk-text-small, 12.5px); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-art__agentstate { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; white-space: nowrap; font-size: var(--jk-text-caption, 11px); color: var(--ui-art-muted); }
.ui-art__load { display: flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-art-muted); }
.ui-art__loadbar { flex: 1; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--ui-art-muted) 18%, transparent); overflow: hidden; }
.ui-art__loadfill { display: block; height: 100%; border-radius: 2px; }
.ui-art__queue {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  min-height: 22px;
  padding-top: 4px;
  border-top: 1px dashed var(--ui-art-border);
}
.ui-art__qitem {
  font-size: var(--jk-text-caption, 11px);
  padding: 1px 6px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-art-border);
  color: var(--ui-art-muted);
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-art__humanline {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 4px;
}
.ui-art__humanrule {
  flex: 1;
  height: 2px;
  border-radius: 2px;
  background: linear-gradient(90deg, var(--ui-art-primary), color-mix(in srgb, var(--ui-art-primary) 15%, transparent));
}
.ui-art__humantag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  padding: 2px 7px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-art-border);
  color: var(--ui-art-ink);
}
.ui-art__humancount {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 700;
  border-radius: var(--jk-radius-pill, 999px);
  padding: 0 5px;
  background: color-mix(in srgb, var(--ui-art-muted) 16%, transparent);
  color: var(--ui-art-muted);
}
.ui-art__empty { font-size: var(--jk-text-caption, 11px); color: var(--ui-art-muted); padding: 6px 0; }
@media (prefers-reduced-motion: reduce) {
  .ui-art__shimmer { animation: none; }
  .ui-art__agent { transition: none; }
}
`;

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function AgentMark({ agent, color }: { agent: RouterAgent; color: string }) {
  if (agent.human === true) {
    return (
      <span className="ui-art__mark ui-art__mark--human" title={agent.name} aria-hidden>
        <span className="ui-art__cell" style={{ background: "var(--ui-art-ink)" }} />
      </span>
    );
  }
  const h = hashId(agent.id);
  return (
    <span className="ui-art__mark" title={agent.name} aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className="ui-art__cell"
          style={{ background: i === 4 || ((h >> i) & 1) === 1 ? color : "transparent" }}
        />
      ))}
    </span>
  );
}

function RequestCard({
  request,
  agents,
  open,
  onToggle,
  onReroute,
  words,
}: {
  request: RouterRequest;
  agents: RouterAgent[];
  open: boolean;
  onToggle: () => void;
  onReroute?: (request: RouterRequest, agentId: string) => void;
  words: RequestSorterLabels;
}) {
  const conf = request.confidence;
  return (
    <div
      className="ui-art__card ui-art__req"
      role="button"
      tabIndex={0}
      aria-expanded={open}
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onToggle();
        }
      }}
    >
      <div className="ui-art__reqtop">
        <span className="ui-art__tile">
          {request.icon !== undefined ? request.icon : channelIcon(request.channel)}
        </span>
        <span className="ui-art__reqtitle">{request.title}</span>
        <span className={`ui-art__status${request.status === "routing" ? " ui-art__status--routing" : ""}${request.status === "routed" ? " ui-art__status--routed" : ""}${request.status === "escalated" ? " ui-art__status--escalated" : ""}`}>
          {words.request[request.status]}
        </span>
      </div>
      {request.from !== undefined && (
        <span className="ui-art__reqfrom">{request.from}</span>
      )}
      {request.preview !== undefined && (
        <span className="ui-art__preview">{request.preview}</span>
      )}
      {request.tags !== undefined && request.tags.length > 0 && (
        <span className="ui-art__tags">
          {request.tags.slice(0, 3).map((tag, i) => (
            <span
              key={i}
              className="ui-art__tag"
              style={
                tagColor(tag) !== undefined
                  ? { background: `color-mix(in srgb, ${tagColor(tag)} 14%, transparent)`, color: tagColor(tag) }
                  : undefined
              }
            >
              {tagLabel(tag)}
            </span>
          ))}
        </span>
      )}
      {conf !== undefined && (
        <span className="ui-art__confidence">
          <span className="ui-art__confbar">
            <span className="ui-art__conffill" style={{ width: `${Math.min(100, Math.max(0, conf * 100))}%` }} />
          </span>
          {Math.round(conf * 100)}%
        </span>
      )}
      {open && request.reason !== undefined && (
        <span className="ui-art__reason">{request.reason}</span>
      )}
      {open && request.scores !== undefined && (
        <span className="ui-art__scores">
          {Object.entries(request.scores).map(([agentId, score]) => {
            const agent = agents.find((a) => a.id === agentId);
            return (
              <span key={agentId} className="ui-art__score">
                <span className="ui-art__scorename">{agent?.name ?? agentId}</span>
                <span className="ui-art__scorebar">
                  <span className="ui-art__scorefill" style={{ width: `${Math.min(100, Math.max(0, score * 100))}%` }} />
                </span>
                <span>{Math.round(score * 100)}%</span>
              </span>
            );
          })}
        </span>
      )}
      {open && onReroute !== undefined && (
        <span className="ui-art__reroute">
          {agents
            .filter((a) => a.human !== true)
            .map((a) => (
              <button
                key={a.id}
                type="button"
                className={`ui-art__reroutebtn${request.to === a.id ? " ui-art__reroutebtn--cur" : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onReroute(request, a.id);
                }}
              >
                {a.name}
              </button>
            ))}
        </span>
      )}
      {request.status === "routing" && <span className="ui-art__shimmer" aria-hidden />}
    </div>
  );
}

export function RequestSorter({
  router,
  agents,
  requests,
  layout = "lanes",
  max = 4,
  onReroute,
  onSelect,
  title,
  labels,
  className,
}: RequestSorterProps) {
  const words = { ...LABELS, ...labels };
  const [openId, setOpenId] = useState<string | null>(null);

  const shown = layout === "columns" ? requests.slice(0, max) : requests;

  const focus = requests.find(
    (r) => r.status === "routing" || r.status === "routed" || r.status === "escalated",
  );

  const routingCount = requests.filter((r) => r.status === "routing").length;
  const routedCount = requests.filter((r) => r.status === "routed").length;
  const needCount = requests.filter((r) => r.status === "escalated").length;

  const agentAgents = layout === "lanes" ? agents.filter((a) => a.human !== true) : agents;
  const humans = layout === "lanes" ? agents.filter((a) => a.human === true) : [];

  const queueOf = (agentId: string) =>
    requests.filter((r) => r.to === agentId && (r.status === "routed" || r.status === "escalated"));
  const litIds = new Set(
    requests
      .filter((r) => r.status === "routed" || r.status === "escalated")
      .map((r) => r.to ?? ""),
  );

  const openRequest = (req: RouterRequest) => {
    const opening = openId !== req.id;
    setOpenId(opening ? req.id : null);
    if (opening) onSelect?.(req);
  };

  return (
    <div className={cn("ui-art", className)}>
      <style href="ui-art" precedence="default">
        {ART_CSS}
      </style>
      <div className="ui-art__head">
        <span className="ui-art__title">{title ?? words.title}</span>
        <span className="ui-art__summary">
          {words.summary(routingCount, needCount, routedCount)}
        </span>
      </div>
      <div className={cn("ui-art__body", layout === "columns" ? "ui-art__body--columns" : "ui-art__body--lanes")}>
        <div className="ui-art__col ui-art__col--req">
          {shown.length === 0 && <span className="ui-art__empty">{words.empty}</span>}
          {shown.map((req) => (
            <RequestCard
              key={req.id}
              request={req}
              agents={agents}
              open={openId === req.id}
              onToggle={() => openRequest(req)}
              onReroute={onReroute}
              words={words}
            />
          ))}
        </div>
        <div className="ui-art__col ui-art__col--mid">
          <div className="ui-art__router">
            <span className="ui-art__routername">
              <span className={cn("ui-art__routerdot", router.status === "active" && "ui-art__routerdot--active", router.status === "busy" && "ui-art__routerdot--busy")} aria-hidden />
              {router.name}
            </span>
            {(router.modelLogo !== undefined || router.model !== undefined) && (
              <span className="ui-art__modelrow">
                {router.modelLogo}
                {router.model}
              </span>
            )}
            {router.activity !== undefined && (
              <span className="ui-art__activity">{router.activity}</span>
            )}
            {focus?.confidence !== undefined && (
              <span className="ui-art__confidence">
                <span className="ui-art__confbar">
                  <span className="ui-art__conffill" style={{ width: `${Math.min(100, Math.max(0, focus.confidence * 100))}%` }} />
                </span>
                {Math.round(focus.confidence * 100)}%
              </span>
            )}
          </div>
          {humans.map((human) => (
            <span key={human.id} className="ui-art__humanline">
              <span className="ui-art__humanrule" aria-hidden />
              <span className="ui-art__humantag">
                <AgentMark agent={human} color="var(--ui-art-ink)" />
                {human.name}
                <span className="ui-art__humancount">{queueOf(human.id).length}</span>
              </span>
            </span>
          ))}
        </div>
        <div className="ui-art__col ui-art__col--agents">
          {agentAgents.map((agent, i) => {
            const color = agentColor(agent, i);
            const lit = litIds.has(agent.id);
            const queue = queueOf(agent.id);
            return (
              <div
                key={agent.id}
                className={cn("ui-art__agent", lit && "ui-art__agent--lit")}
                style={lit ? ({ "--ui-art-ac": color } as CSSProperties) : undefined}
              >
                <span className="ui-art__agenttop">
                  <AgentMark agent={agent} color={color} />
                  <span className="ui-art__agentname">{agent.name}</span>
                  {agent.status !== undefined && (
                    <span className="ui-art__agentstate">
                      <span className={cn("ui-art__routerdot", agent.status === "active" && "ui-art__routerdot--active", agent.status === "busy" && "ui-art__routerdot--busy")} aria-hidden />
                      {words.agent[agent.status]}
                    </span>
                  )}
                </span>
                {(agent.modelLogo !== undefined || agent.model !== undefined) && (
                  <span className="ui-art__modelrow">
                    {agent.modelLogo}
                    {agent.model}
                  </span>
                )}
                {agent.activity !== undefined && (
                  <span className="ui-art__activity">{agent.activity}</span>
                )}
                {agent.load !== undefined && (
                  <span className="ui-art__load">
                    <span className="ui-art__loadbar">
                      <span className="ui-art__loadfill" style={{ width: `${Math.min(100, Math.max(0, agent.load * 100))}%`, background: color }} />
                    </span>
                    {Math.round(agent.load * 100)}%
                  </span>
                )}
                <span className="ui-art__queue">
                  {queue.slice(0, 3).map((r) => (
                    <span key={r.id} className="ui-art__qitem" title={r.title}>
                      {r.title}
                    </span>
                  ))}
                  {Math.max(agent.queue ?? 0, queue.length) > Math.min(3, queue.length) && (
                    <span className="ui-art__qitem">
                      {queue.length === 0
                        ? words.waiting(agent.queue ?? 0)
                        : words.more(Math.max(agent.queue ?? 0, queue.length) - Math.min(3, queue.length))}
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
