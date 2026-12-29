"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type SeqParticipantKind = "person" | "agent" | "tool";

export type SeqParticipant = {
  id: string;
  name: string;
  kind: SeqParticipantKind;
  /** Logo instead of the pixel mark. */
  logo?: ReactNode;
  /** Agent color — the first agent is blue by default, others take the palette. */
  color?: string;
  model?: string;
  description?: string;
};

export type SeqMessageKind = "call" | "reply";

export type SeqMessage = {
  id: string;
  from: string;
  to: string;
  label: string;
  kind?: SeqMessageKind;
  /** For a reply: the id of the call it answers. */
  replyTo?: string;
  status?: "failed" | "waiting";
  /** ms since the run started. */
  at?: number;
  /** Messages with the same frame sit in one box: "par", "retry", "loop ×3". */
  frame?: string;
  detail?: string;
};

export type MessageSequenceProps = {
  participants: SeqParticipant[];
  messages: SeqMessage[];
  title?: string;
  /** false once the run is over — bars stop shimmering and marks stop twinkling. */
  running?: boolean;
  /** Time gutter — on by default while any message has `at`; false hides it. */
  times?: boolean;
  onSelect?: (message: SeqMessage | null) => void;
  labels?: Partial<MessageSequenceLabels>;
  className?: string;
};

const SEQ_PALETTE = [
  "#2563eb",
  "#0d9488",
  "#d97706",
  "#7c3aed",
  "#db2777",
  "#65a30d",
];

/** Every text the component writes itself. */
export type MessageSequenceLabels = {
  title: string;
  working: (n: number) => string;
  failed: (n: number) => string;
  messages: (n: number) => string;
  time: (ms: number) => string;
  message: Record<SeqMessageKind, string>;
  status: Record<"failed" | "waiting", string>;
  participant: Record<SeqParticipantKind, string>;
  between: (from: string, to: string) => string;
};

const LABELS: MessageSequenceLabels = {
  title: "Run",
  working: (n) => `${n} working`,
  failed: (n) => `${n} failed`,
  messages: (n) => `${n} ${n === 1 ? "message" : "messages"}`,
  time: defaultFormatTime,
  message: { call: "Call", reply: "Reply" },
  status: { failed: "Failed", waiting: "Waiting" },
  participant: { person: "Person", agent: "Agent", tool: "Tool" },
  between: (from, to) => `${from} → ${to}`,
};

function defaultFormatTime(ms: number): string {
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function seqColor(participant: SeqParticipant, agentIndex: number): string {
  if (participant.color !== undefined) return participant.color;
  if (participant.kind === "person") return "var(--ui-aseq-ink)";
  if (participant.kind === "tool") return "var(--ui-aseq-muted)";
  return SEQ_PALETTE[agentIndex % SEQ_PALETTE.length];
}

const ASEQ_CSS = `
.ui-aseq, .ui-aseq * { box-sizing: border-box; }
:where(.ui-aseq :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-aseq {
  width: 100%;
  --ui-aseq-surface: var(--jk-surface, #ffffff);
  --ui-aseq-border: var(--jk-line-strong, #e4e4e7);
  --ui-aseq-ink: var(--jk-ink, #18181b);
  --ui-aseq-muted: var(--jk-sub, #71717a);
  --ui-aseq-focus: var(--jk-focus, #2563eb);
  --ui-aseq-amber: var(--jk-warm-text, #b45309);
  --ui-aseq-red: var(--jk-red-text, #c81e1e);
  --ui-aseq-primary: var(--jk-primary, #18181b);
  --ui-aseq-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-aseq {
  --ui-aseq-surface: var(--jk-surface, #18181b);
  --ui-aseq-border: var(--jk-line-strong, #3f3f46);
  --ui-aseq-ink: var(--jk-ink, #fafafa);
  --ui-aseq-muted: var(--jk-sub, #a1a1aa);
  --ui-aseq-focus: var(--jk-focus, #60a5fa);
  --ui-aseq-amber: var(--jk-warm-text, #fbbf24);
  --ui-aseq-red: var(--jk-red-text, #f87171);
  --ui-aseq-primary: var(--jk-primary, #fafafa);
  --ui-aseq-on-primary: var(--jk-on-primary, #18181b);
}
.ui-aseq {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-aseq-ink);
  background: var(--ui-aseq-surface);
  border: 1px solid var(--ui-aseq-border);
  border-radius: var(--jk-radius-xl, 16px);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ui-aseq__head { display: flex; align-items: baseline; gap: 10px; }
.ui-aseq__title { font-weight: 700; font-size: var(--jk-text-ui, 13.5px); }
.ui-aseq__summary { font-size: var(--jk-text-small, 12.5px); color: var(--ui-aseq-muted); }
.ui-aseq__chips { display: flex; box-sizing: border-box; padding-block: 3px; margin-inline: auto; }
.ui-aseq__col { flex: none; display: flex; justify-content: center; padding: 0 4px; box-sizing: border-box; }
.ui-aseq__chipname { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-aseq .ui-aseq__chip:focus-visible { outline: 2px solid var(--ui-aseq-focus); outline-offset: 1px; }
/* Browsers draw a thick ring on a clicked SVG group even when :focus-visible does not match. */
.ui-aseq .ui-aseq__msg:focus { outline: none; }
.ui-aseq .ui-aseq__msg:focus-visible { outline: 2px solid var(--ui-aseq-focus); outline-offset: 4px; }
.ui-aseq .ui-aseq__chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  font: inherit;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  padding: 3px 8px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-aseq-border);
  background: var(--ui-aseq-surface);
  color: var(--ui-aseq-ink);
  cursor: pointer;
}
.ui-aseq .ui-aseq__chip--on { border-color: var(--ui-aseq-primary); }
.ui-aseq__mark {
  width: 16px; height: 16px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
  gap: 1px;
  flex: none;
}
.ui-aseq__cell { border-radius: 1.5px; }
.ui-aseq__mark--person .ui-aseq__cell { grid-area: 1 / 1 / 4 / 4; border-radius: 4px; }
.ui-aseq__mark--twinkle { animation: ui-aseq-twinkle 1.1s ease-in-out infinite alternate; }
@keyframes ui-aseq-twinkle {
  from { opacity: 1; }
  to { opacity: 0.55; }
}
.ui-aseq__chiplogo { display: inline-flex; font-size: var(--jk-text-small, 12.5px); line-height: 1; }
.ui-aseq__diagram { overflow-x: auto; }
.ui-aseq__svg { display: block; margin-inline: auto; }
.ui-aseq__lifeline { stroke: var(--ui-aseq-border); stroke-width: 1; stroke-dasharray: 3 4; }
.ui-aseq__msg { cursor: pointer; }
.ui-aseq__msg:hover .ui-aseq__msgline { stroke-width: 2; }
.ui-aseq__msgline { fill: none; stroke-width: 1.5; }
.ui-aseq__msglabel { font-size: var(--jk-text-caption, 11px); fill: var(--ui-aseq-ink); }
.ui-aseq__timelabel { font-size: var(--jk-text-caption, 11px); fill: var(--ui-aseq-muted); }
.ui-aseq__frametag { font-size: var(--jk-text-caption, 11px); fill: var(--ui-aseq-muted); }
.ui-aseq__framebox { fill: color-mix(in srgb, var(--ui-aseq-muted) 6%, transparent); stroke: var(--ui-aseq-border); stroke-width: 1; rx: 6; }
.ui-aseq__msg--draw { animation: ui-aseq-draw 0.35s ease both; }
@keyframes ui-aseq-draw {
  from { opacity: 0; }
  to { opacity: 1; }
}
.ui-aseq__bar { rx: 2; }
.ui-aseq__bar--shimmer { animation: ui-aseq-shimmer 1.3s linear infinite; }
@keyframes ui-aseq-shimmer {
  from { opacity: 1; }
  to { opacity: 0.5; }
}
.ui-aseq__ripple { fill: none; stroke-width: 1.5; animation: ui-aseq-ripple 900ms ease-out forwards; }
@keyframes ui-aseq-ripple {
  from { r: 2; opacity: 0.8; }
  to { r: 9; opacity: 0; }
}
.ui-aseq__card {
  border: 1px solid var(--ui-aseq-border);
  border-radius: var(--jk-radius-l, 12px);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: var(--jk-text-small, 12.5px);
}
.ui-aseq__cardtitle { font-weight: 650; display: flex; align-items: center; gap: 6px; }
.ui-aseq__cardtag {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  padding: 1px 6px;
  border-radius: var(--jk-radius-pill, 999px);
  background: color-mix(in srgb, var(--ui-aseq-muted) 14%, transparent);
  color: var(--ui-aseq-muted);
}
.ui-aseq__carddetail {
  font-size: var(--jk-text-small, 12.5px);
  color: var(--ui-aseq-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  white-space: pre-wrap;
  word-break: break-word;
}
.ui-aseq__cardtime { font-size: var(--jk-text-caption, 11px); color: var(--ui-aseq-muted); }
@media (prefers-reduced-motion: reduce) {
  .ui-aseq__mark--twinkle { animation: none; }
  .ui-aseq__bar--shimmer { animation: none; }
  .ui-aseq__ripple { animation: none; opacity: 0; }
}
`;

function hashCells(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function SeqMark({
  p,
  color,
  working,
  running,
}: {
  p: SeqParticipant;
  color: string;
  working: boolean;
  running: boolean;
}) {
  if (p.logo !== undefined) {
    return <span className="ui-aseq__chiplogo">{p.logo}</span>;
  }
  if (p.kind === "person") {
    return (
      <span className="ui-aseq__mark ui-aseq__mark--person">
        <span className="ui-aseq__cell" style={{ background: color }} />
      </span>
    );
  }
  const h = hashCells(p.id);
  return (
    <span className={cn("ui-aseq__mark", running && working && "ui-aseq__mark--twinkle")}>
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className="ui-aseq__cell"
          style={{ background: i === 4 || ((h >> i) & 1) === 1 ? color : "transparent" }}
        />
      ))}
    </span>
  );
}

const GUT = 60;
const COL_W = 148;
const ROW_H = 40;
const TOP = 24;

type Sel = { kind: "msg" | "part"; id: string } | null;

export function MessageSequence({
  participants,
  messages,
  title,
  running = true,
  times,
  onSelect,
  labels,
  className,
}: MessageSequenceProps) {
  const [sel, setSel] = useState<Sel>(null);
  const words = { ...LABELS, ...labels };
  const fmt = words.time;

  const agentIndex = new Map<string, number>();
  let ai = 0;
  for (const p of participants) {
    if (p.kind !== "agent") continue;
    agentIndex.set(p.id, ai);
    ai += 1;
  }
  const colorOf = (p: SeqParticipant) => seqColor(p, agentIndex.get(p.id) ?? 0);
  const byId = new Map(participants.map((p) => [p.id, p]));
  const colOf = (id: string) => participants.findIndex((p) => p.id === id);

  const showTimes = times !== false && messages.some((m) => m.at !== undefined);

  type Frame = { tag: string; start: number; end: number };
  const frames: Frame[] = [];
  messages.forEach((m, i) => {
    if (m.frame !== undefined && m.frame !== "") {
      const last = frames[frames.length - 1];
      if (last !== undefined && last.tag === m.frame && last.end === i - 1) last.end = i;
      else frames.push({ tag: m.frame, start: i, end: i });
    }
  });

  const replyOf = new Map<string, number>();
  messages.forEach((m, i) => {
    if (m.kind === "reply" && m.replyTo !== undefined) {
      const src = messages.findIndex((s) => s.id === m.replyTo);
      if (src >= 0) replyOf.set(m.replyTo, i);
    }
  });
  const workingIds = new Set<string>();
  let failedCount = 0;
  let openCalls = 0;
  messages.forEach((m) => {
    if (m.status === "failed") failedCount += 1;
    if (m.kind !== "reply") {
      if (running && m.status !== "failed" && !replyOf.has(m.id)) {
        openCalls += 1;
        workingIds.add(m.to);
      }
    }
  });

  const atList = messages
    .map((m) => m.at)
    .filter((t): t is number => t !== undefined);
  const dur =
    atList.length > 1 ? fmt(Math.max(...atList) - Math.min(...atList)) : null;

  const x = (i: number) => GUT + i * COL_W + COL_W / 2;
  const y = (row: number) => TOP + row * ROW_H + ROW_H / 2;
  const width = Math.max(
    GUT + participants.length * COL_W + 24,
    ...messages.filter((m) => m.from === m.to).map((m) => x(colOf(m.from)) + 42 + m.label.length * 9),
  );
  const height = TOP + messages.length * ROW_H + 18;

  const summary = [
    openCalls > 0 ? words.working(openCalls) : null,
    failedCount > 0 ? words.failed(failedCount) : null,
    words.messages(messages.length),
    dur,
  ]
    .filter((s): s is string => s !== null)
    .join(" · ");

  const pickMsg = (m: SeqMessage) => {
    const next: Sel = sel !== null && sel.kind === "msg" && sel.id === m.id ? null : { kind: "msg", id: m.id };
    setSel(next);
    onSelect?.(next !== null && next.kind === "msg" ? m : null);
  };

  const pickProps = (m: SeqMessage) => ({
    role: "button",
    tabIndex: 0,
    "aria-pressed": sel?.kind === "msg" && sel.id === m.id,
    "aria-label": [words.between(byId.get(m.from)?.name ?? m.from, byId.get(m.to)?.name ?? m.to), m.label, m.status && words.status[m.status]].filter(Boolean).join(", "),
    onClick: () => pickMsg(m),
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      pickMsg(m);
    },
  });

  const selMsg = sel !== null && sel.kind === "msg" ? messages.find((m) => m.id === sel.id) : undefined;
  const selPart = sel !== null && sel.kind === "part" ? byId.get(sel.id) : undefined;

  return (
    <div className={cn("ui-aseq", className)}>
      <style href="ui-aseq" precedence="default">
        {ASEQ_CSS}
      </style>
      <div className="ui-aseq__head">
        <span className="ui-aseq__title">{title ?? words.title}</span>
        <span className="ui-aseq__summary">{summary}</span>
      </div>
      <div className="ui-aseq__diagram">
      <div className="ui-aseq__chips" style={{ paddingLeft: GUT, width }}>
        {participants.map((p) => (
          <span key={p.id} className="ui-aseq__col" style={{ width: COL_W }}>
          <button
            type="button"
            aria-pressed={sel?.kind === "part" && sel.id === p.id}
            title={p.name}
            className={cn("ui-aseq__chip", sel !== null && sel.kind === "part" && sel.id === p.id && "ui-aseq__chip--on")}
            onClick={() =>
              setSel(sel !== null && sel.kind === "part" && sel.id === p.id ? null : { kind: "part", id: p.id })
            }
          >
            <SeqMark p={p} color={colorOf(p)} working={workingIds.has(p.id)} running={running} />
            <span className="ui-aseq__chipname">{p.name}</span>
          </button>
          </span>
        ))}
      </div>
        <svg className="ui-aseq__svg" width={width} height={height} role="group" aria-label={title ?? words.title}>
          {participants.map((p, i) => (
            <line key={p.id} className="ui-aseq__lifeline" x1={x(i)} y1={TOP - 12} x2={x(i)} y2={height - 8} />
          ))}
          {showTimes &&
            messages.map((m, i) =>
              m.at !== undefined ? (
                <text key={`t-${m.id}`} className="ui-aseq__timelabel" x={GUT - 12} y={y(i) + 3} textAnchor="end">
                  {fmt(m.at)}
                </text>
              ) : null,
            )}
          {frames.map((f) => (
            <g key={f.start}>
              <rect
                className="ui-aseq__framebox"
                x={10}
                y={TOP + f.start * ROW_H + 2}
                width={width - 20}
                height={(f.end - f.start + 1) * ROW_H - 4}
              />
              <text className="ui-aseq__frametag" x={GUT - 4} y={TOP + f.start * ROW_H + 15}>
                {f.tag}
              </text>
            </g>
          ))}
          {messages.map((m, i) => {
            if (m.kind === "reply" || m.status === "failed") return null;
            const ti = colOf(m.to);
            if (ti < 0) return null;
            const ri = replyOf.get(m.id);
            const y1 = y(i) + 10;
            const y2 = ri !== undefined ? y(ri) - 10 : height - 10;
            if (y2 <= y1) return null;
            return (
              <rect
                key={`b-${m.id}`}
                className={cn("ui-aseq__bar", ri === undefined && running && "ui-aseq__bar--shimmer")}
                x={x(ti) - 3}
                y={y1}
                width={6}
                height={y2 - y1}
                fill={colorOf(participants[ti])}
                opacity={0.8}
              />
            );
          })}
          {messages.map((m, i) => {
            const fi = colOf(m.from);
            const ti = colOf(m.to);
            if (fi < 0 || ti < 0) return null;
            const on = sel !== null && sel.kind === "msg" && sel.id === m.id;
            const yi = y(i);
            const x1 = x(fi);
            const x2 = x(ti);
            const stroke = colorOf(participants[fi]);
            if (m.from === m.to) {
              return (
                <g
                  key={m.id}
                  className={cn("ui-aseq__msg", i === messages.length - 1 && running && "ui-aseq__msg--draw")}
                  {...pickProps(m)}
                >
                  <path
                    className="ui-aseq__msgline"
                    d={`M ${x1} ${yi - 8} h 16 a 8 8 0 0 1 8 8 v 6 a 8 8 0 0 1 -8 8 h -16`}
                    style={{ stroke }}
                  />
                  <path d={`M ${x1 + 7} ${yi + 10.5} L ${x1} ${yi + 14} L ${x1 + 7} ${yi + 17.5} Z`} fill={stroke} />
                  <text className="ui-aseq__msglabel" x={x1 + 30} y={yi + 6}>
                    {m.label}
                  </text>
                  {m.status === "failed" && (
                    <g>
                      <line x1={x2 - 4} y1={yi - 4} x2={x2 + 4} y2={yi + 4} stroke="var(--ui-aseq-red)" strokeWidth={1.8} />
                      <line x1={x2 + 4} y1={yi - 4} x2={x2 - 4} y2={yi + 4} stroke="var(--ui-aseq-red)" strokeWidth={1.8} />
                    </g>
                  )}
                  {on && (
                    <circle key={`r-${m.id}`} className="ui-aseq__ripple" cx={x1} cy={yi - 8} r={7} style={{ stroke }} />
                  )}
                </g>
              );
            }
            const dir = x2 >= x1 ? 1 : -1;
            const tipX = x2 - dir * 7;
            return (
              <g
                key={m.id}
                className={cn("ui-aseq__msg", i === messages.length - 1 && running && "ui-aseq__msg--draw")}
                {...pickProps(m)}
              >
                <path
                  className="ui-aseq__msgline"
                  strokeDasharray={m.kind === "reply" ? "5 4" : undefined}
                  d={`M ${x1} ${yi} H ${tipX}`}
                  style={{ stroke }}
                />
                <path d={`M ${tipX - dir * 7} ${yi - 3.5} L ${tipX} ${yi} L ${tipX - dir * 7} ${yi + 3.5} Z`} fill={stroke} />
                <text className="ui-aseq__msglabel" x={(x1 + x2) / 2} y={yi - 6} textAnchor="middle">
                  {m.label}
                </text>
                {m.status === "failed" && (
                  <g>
                    <line x1={x2 - 4} y1={yi - 4} x2={x2 + 4} y2={yi + 4} stroke="var(--ui-aseq-red)" strokeWidth={1.8} />
                    <line x1={x2 + 4} y1={yi - 4} x2={x2 - 4} y2={yi + 4} stroke="var(--ui-aseq-red)" strokeWidth={1.8} />
                  </g>
                )}
                {m.status === "waiting" && <circle cx={x2} cy={yi} r={3.5} fill="var(--ui-aseq-amber)" />}
                {on && (
                  <circle key={`r-${m.id}`} className="ui-aseq__ripple" cx={tipX} cy={yi} r={7} style={{ stroke }} />
                )}
              </g>
            );
          })}
        </svg>
      </div>
      {selMsg !== undefined || selPart !== undefined ? (
        <div className="ui-aseq__card">
          {selMsg !== undefined ? (
            <>
              <div className="ui-aseq__cardtitle">
                {selMsg.label}
                <span className="ui-aseq__cardtag">{words.message[selMsg.kind ?? "call"]}</span>
                {selMsg.status !== undefined && (
                  <span className="ui-aseq__cardtag">{words.status[selMsg.status]}</span>
                )}
                {selMsg.frame !== undefined && selMsg.frame !== "" && (
                  <span className="ui-aseq__cardtag">{selMsg.frame}</span>
                )}
              </div>
              <div className="ui-aseq__cardtime">
                {words.between(byId.get(selMsg.from)?.name ?? selMsg.from, byId.get(selMsg.to)?.name ?? selMsg.to)}
                {selMsg.at !== undefined ? ` · ${fmt(selMsg.at)}` : ""}
              </div>
              {selMsg.detail !== undefined && <div className="ui-aseq__carddetail">{selMsg.detail}</div>}
            </>
          ) : selPart !== undefined ? (
            <>
              <div className="ui-aseq__cardtitle">
                {selPart.name}
                <span className="ui-aseq__cardtag">{words.participant[selPart.kind]}</span>
              </div>
              {selPart.model !== undefined && <div className="ui-aseq__cardtime">{selPart.model}</div>}
              {selPart.description !== undefined && (
                <div className="ui-aseq__carddetail">{selPart.description}</div>
              )}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
