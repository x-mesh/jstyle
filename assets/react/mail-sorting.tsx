"use client";

import { useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type MailroomSource = { label: string; icon?: ReactNode };

export type MailroomMail = {
  id: string;
  from: string;
  subject: string;
  source?: MailroomSource;
  at?: string;
  state?: "new" | "reading" | "routing" | "routed";
  to?: string;
  why?: string;
  body?: string;
};

export type MailroomAgent = { id: string; name: string };

export type MailroomTeam = {
  id: string;
  name: string;
  color?: string;
  agents: MailroomAgent[];
  count?: number;
};

export type MailroomDispatcher = { id: string; name: string; role?: string };

export interface MailSortingProps {
  mail: MailroomMail[];
  teams: MailroomTeam[];
  dispatcher?: MailroomDispatcher;
  limit?: number;
  title?: string;
  labels?: Partial<MailSortingLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type MailSortingLabels = {
  title: string;
  inbox: string;
  sorting: string;
  teams: string;
  dispatcher: string;
  role: string;
  you: string;
  elsewhere: string;
  empty: string;
  more: (n: number) => string;
  less: string;
  state: Record<NonNullable<MailroomMail["state"]>, string>;
  at: string;
  to: string;
  why: string;
  close: string;
};

const LABELS: MailSortingLabels = {
  title: "Agent mailroom",
  inbox: "Inbox",
  sorting: "Sorting",
  teams: "Teams",
  dispatcher: "Dispatcher",
  role: "Sorts every request",
  you: "You",
  elsewhere: "Other agents",
  empty: "Nothing waiting",
  more: (n) => `+${n} more`,
  less: "Show less",
  state: { new: "New", reading: "Reading", routing: "Routing", routed: "Routed" },
  at: "At",
  to: "To",
  why: "Why",
  close: "Close mail",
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

const AMR_CSS = `
.ui-amr, .ui-amr * { box-sizing: border-box; }
:where(.ui-amr :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-amr {
  width: 100%;
  --ui-amr-surface: var(--jk-surface, #ffffff);
  --ui-amr-border: var(--jk-line-strong, #e4e4e7);
  --ui-amr-ink: var(--jk-ink, #18181b);
  --ui-amr-muted: var(--jk-sub, #71717a);
  --ui-amr-focus: var(--jk-focus, #2563eb);
  --ui-amr-blue: var(--jk-blue, #2563eb);
  --ui-amr-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-amr-green: var(--jk-green-text, #15803d);
  --ui-amr-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-amr {
  --ui-amr-surface: var(--jk-surface, #18181b);
  --ui-amr-border: var(--jk-line-strong, #3f3f46);
  --ui-amr-ink: var(--jk-ink, #fafafa);
  --ui-amr-muted: var(--jk-sub, #a1a1aa);
  --ui-amr-focus: var(--jk-focus, #60a5fa);
  --ui-amr-blue: var(--jk-blue, #60a5fa);
  --ui-amr-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-amr-green: var(--jk-green-text, #4ade80);
  --ui-amr-green-tint: var(--jk-p-e1f6e3, #243426);
}
.ui-amr {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  gap: 10px;
  color: var(--ui-amr-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-amr__flow {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-start;
}
.ui-amr__zone { flex: 1 1 200px; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.ui-amr__zone--teams { flex: 3 1 320px; }
.ui-amr__coltitle {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: .05em;
  color: var(--ui-amr-muted);
}
.ui-amr__list { display: flex; flex-direction: column; gap: 5px; }
.ui-amr .ui-amr__mail {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 100%;
  text-align: left;
  padding: 6px 8px;
  border: 1px solid var(--ui-amr-border);
  border-radius: var(--jk-radius, 10px);
  background: var(--ui-amr-surface);
  cursor: pointer;
  font: inherit;
  color: inherit;
}
.ui-amr .ui-amr__mail:hover { border-color: color-mix(in srgb, var(--ui-amr-ink) 32%, var(--ui-amr-border)); }
.ui-amr .ui-amr__mail:focus-visible { outline: 2px solid var(--ui-amr-focus); outline-offset: 2px; }
.ui-amr .ui-amr__mail--open { border-color: var(--ui-amr-ink); }
.ui-amr__subject { font-size: var(--jk-text-small, 12.5px); font-weight: 550; line-height: 1.3; }
.ui-amr__meta {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-amr-muted);
  min-width: 0;
  flex-wrap: wrap;
}
.ui-amr__srclabel { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }
.ui-amr__badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 550;
  padding: 1px 6px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-amr-border);
  white-space: nowrap;
}
.ui-amr__badge--reading { color: var(--ui-amr-blue); border-color: transparent; background: var(--ui-amr-blue-tint); animation: ui-amr-shimmer 1.6s ease-in-out infinite; }
.ui-amr__badge--routing { color: var(--ui-amr-blue); border-color: transparent; background: var(--ui-amr-blue-tint); }
.ui-amr__badge--routed { color: var(--ui-amr-green); border-color: transparent; background: var(--ui-amr-green-tint); }
@keyframes ui-amr-shimmer { 0%, 100% { opacity: 1; } 50% { opacity: .55; } }
.ui-amr .ui-amr__more--button { align-self: flex-start; border: 0; background: none; font: inherit; text-decoration: underline; cursor: pointer; }
.ui-amr .ui-amr__more { font-size: var(--jk-text-caption, 11px); color: var(--ui-amr-muted); padding: 2px 2px 0; }
.ui-amr__disp {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 10px 10px;
  border: 1px solid var(--ui-amr-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-amr-surface);
  text-align: center;
}
.ui-amr__mark {
  display: grid;
  grid-template-columns: repeat(4, 5px);
  gap: 1px;
}
.ui-amr__markcell { width: 5px; height: 5px; border-radius: 1px; background: color-mix(in srgb, var(--ui-amr-ink) 12%, transparent); }
.ui-amr__markcell--on { background: var(--ui-amr-ink); }
.ui-amr__dispname { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-amr__disprole { font-size: var(--jk-text-caption, 11px); color: var(--ui-amr-muted); }
.ui-amr__board { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; }
.ui-amr__team {
  flex: 1;
  min-width: 160px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 7px 8px;
  border: 1px solid var(--ui-amr-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-amr-surface);
}
.ui-amr__teamhead { display: flex; align-items: center; gap: 5px; }
.ui-amr__teamdot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.ui-amr__teamname { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-amr__teamcount { font-size: var(--jk-text-caption, 11px); color: var(--ui-amr-muted); margin-left: auto; }
.ui-amr__agents { display: flex; flex-wrap: wrap; gap: 4px; }
.ui-amr__agent {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-amr-muted);
  border: 1px solid var(--ui-amr-border);
  border-radius: var(--jk-radius-pill, 999px);
  padding: 1px 6px;
}
.ui-amr__detail {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px;
  border: 1px solid var(--ui-amr-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-amr-surface);
}
.ui-amr__dhead { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.ui-amr__dfrom { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-amr__dsub { font-size: var(--jk-text-caption, 11px); color: var(--ui-amr-muted); }
.ui-amr .ui-amr__dclose {
  border: 1px solid var(--ui-amr-border);
  background: transparent;
  border-radius: var(--jk-radius-xs, 6px);
  width: 24px;
  height: 24px;
  cursor: pointer;
  color: var(--ui-amr-muted);
  font-size: var(--jk-text-small, 12.5px);
  line-height: 1;
  flex: none;
}
.ui-amr .ui-amr__dclose:hover { color: var(--ui-amr-ink); border-color: var(--ui-amr-ink); }
.ui-amr__dfacts { display: flex; flex-wrap: wrap; gap: 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-amr-muted); }
.ui-amr__dfact b { font-weight: 550; color: var(--ui-amr-ink); }
.ui-amr__dbody {
  font-size: var(--jk-text-small, 12.5px);
  line-height: 1.55;
  border-left: 2px solid var(--ui-amr-border);
  padding-left: 10px;
}
@media (prefers-reduced-motion: reduce) {
  .ui-amr__badge--reading { animation: none; }
}
`;

const AMR_PALETTE = ["#6d8dff", "#b45309", "#15803d", "#9333ea", "#0e7490", "#be123c"];

function teamColor(team: MailroomTeam, index: number) {
  return team.color ?? AMR_PALETTE[index % AMR_PALETTE.length];
}

export function MailSorting({ mail, teams, dispatcher, limit = 3, title, labels, className }: MailSortingProps) {
  const words = { ...LABELS, ...labels };
  const [openId, setOpenId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const d = dispatcher ?? { id: "dispatcher", name: words.dispatcher, role: words.role };
  const name = title ?? words.title;

  const inbox = mail.filter((m) => (m.state ?? "new") === "new");
  const shown = showAll ? inbox : inbox.slice(0, limit);
  const reading = mail.filter((m) => m.state === "reading");
  const routing = mail.filter((m) => m.state === "routing");
  const routed = mail.filter((m) => m.state === "routed");
  const open = mail.find((m) => m.id === openId);

  const agents = new Map(teams.flatMap((team) => team.agents.map((a) => [a.id, a.name] as const)));
  const forYou = (m: MailroomMail) => m.to === undefined || m.to === "you";
  const nameOf = (m: MailroomMail) => (forYou(m) ? words.you : (agents.get(m.to!) ?? m.to!));
  const toYou = routed.filter(forYou);
  const elsewhere = routed.filter((m) => !forYou(m) && !agents.has(m.to!));

  const mailButton = (m: MailroomMail, note?: ReactNode) => (
    <button
      key={m.id}
      type="button"
      className={cn("ui-amr__mail", openId === m.id && "ui-amr__mail--open")}
      aria-expanded={openId === m.id}
      onClick={() => setOpenId(openId === m.id ? null : m.id)}
    >
      <span className="ui-amr__subject">{m.subject}</span>
      <span className="ui-amr__meta">
        {m.source && (
          <span className="ui-amr__srclabel">
            {m.source.icon}
            <span>{m.source.label}</span>
          </span>
        )}
        <span>{m.from}</span>
        {note}
      </span>
    </button>
  );
  const column = (key: string, label: string, count: number, list: MailroomMail[], color?: string, people: MailroomAgent[] = [], withName = false) => (
    <div key={key} className="ui-amr__team">
      <div className="ui-amr__teamhead">
        {color !== undefined && <span className="ui-amr__teamdot" style={{ background: color }} aria-hidden="true" />}
        <span className="ui-amr__teamname">{label}</span>
        <span className="ui-amr__teamcount">{count}</span>
      </div>
      {list.length > 0 && <div className="ui-amr__list">{list.map((m) => mailButton(m, withName ? <span>→ {nameOf(m)}</span> : undefined))}</div>}
      {people.length > 0 && (
        <div className="ui-amr__agents">
          {people.map((a) => (
            <span key={a.id} className="ui-amr__agent">
              {a.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <section className={cn("ui-amr", className)} aria-label={name}>
      <style href="ui-amr" precedence="default">
        {AMR_CSS}
      </style>
      <div className="ui-amr__flow">
        <div className="ui-amr__zone">
          <span className="ui-amr__coltitle">{words.inbox}</span>
          <div className="ui-amr__list">
            {shown.map((m) => mailButton(m))}
            {inbox.length === 0 && <span className="ui-amr__more">{words.empty}</span>}
            {inbox.length > limit && (
              <button type="button" className="ui-amr__more ui-amr__more--button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
                {showAll ? words.less : words.more(inbox.length - limit)}
              </button>
            )}
          </div>
        </div>
        <div className="ui-amr__zone">
          <span className="ui-amr__coltitle">{words.sorting}</span>
          <div className="ui-amr__disp">
            <span className="ui-amr__mark" aria-hidden="true">
              {markCells(d.id).map((on, i) => (
                <span key={i} className={cn("ui-amr__markcell", on && "ui-amr__markcell--on")} />
              ))}
            </span>
            <span className="ui-amr__dispname">{d.name}</span>
            {d.role && <span className="ui-amr__disprole">{d.role}</span>}
          </div>
          <div className="ui-amr__list">
            {reading.map((m) => mailButton(m, <span className="ui-amr__badge ui-amr__badge--reading">{words.state.reading}</span>))}
            {routing.map((m) =>
              mailButton(
                m,
                <span className="ui-amr__badge ui-amr__badge--routing">{m.to === undefined ? words.state.routing : `→ ${nameOf(m)}`}</span>,
              ),
            )}
          </div>
        </div>
        <div className="ui-amr__zone ui-amr__zone--teams">
          <span className="ui-amr__coltitle">{words.teams}</span>
          <div className="ui-amr__board">
            {teams.map((team, i) => {
              const landed = routed.filter((m) => team.agents.some((a) => a.id === m.to));
              return column(team.id, team.name, (team.count ?? 0) + landed.length, landed, teamColor(team, i), team.agents);
            })}
            {elsewhere.length > 0 && column("elsewhere", words.elsewhere, elsewhere.length, elsewhere, undefined, [], true)}
            {toYou.length > 0 && column("you", words.you, toYou.length, toYou)}
          </div>
        </div>
      </div>
      {open && (
        <div className="ui-amr__detail">
          <div className="ui-amr__dhead">
            <div>
              <div className="ui-amr__dfrom">{open.subject}</div>
              <div className="ui-amr__dsub">
                {open.from}
                {open.source ? ` · ${open.source.label}` : ""}
              </div>
            </div>
            <button type="button" className="ui-amr__dclose" aria-label={words.close} onClick={() => setOpenId(null)}>
              ×
            </button>
          </div>
          <div className="ui-amr__dfacts">
            <span className="ui-amr__dfact">
              <b>{words.state[open.state ?? "new"]}</b>
            </span>
            {open.at && (
              <span className="ui-amr__dfact">
                {words.at} <b>{open.at}</b>
              </span>
            )}
            {(open.to !== undefined || open.state === "routed") && (
              <span className="ui-amr__dfact">
                {words.to} <b>{nameOf(open)}</b>
              </span>
            )}
          </div>
          {open.why && (
            <div className="ui-amr__dfacts">
              <span className="ui-amr__dfact">
                {words.why} <b>{open.why}</b>
              </span>
            </div>
          )}
          {open.body && <div className="ui-amr__dbody">{open.body}</div>}
        </div>
      )}
    </section>
  );
}
