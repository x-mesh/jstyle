"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type StreamAgent = { id: string; name: string; model?: string; avatar?: ReactNode };

export type StreamAttachment = { label: string; kind?: string; preview?: ReactNode; meta?: string };

export type StreamDetails = { facts?: string[]; items?: string[] };

export type StreamMessage = {
  id: string;
  from: string;
  to: string;
  kind: "ask" | "reply" | "handoff" | "share" | "question" | "spawn";
  text: string;
  at?: string;
  replyTo?: string;
  typing?: boolean;
  attachments?: StreamAttachment[];
  details?: StreamDetails;
};

export type TeamTalkProps = {
  agents: StreamAgent[];
  messages: StreamMessage[];
  task?: string;
  live?: boolean;
  selected?: string | null;
  onSelectedChange?: (id: string | null) => void;
  focusAgent?: string | null;
  onFocusAgentChange?: (id: string | null) => void;
  onSend?: (payload: { text: string; to: string[]; replyTo?: string }) => void;
  placeholder?: string;
  logos?: Record<string, ReactNode>;
  maxHeight?: number;
  title?: string;
  labels?: Partial<TeamTalkLabels>;
  className?: string;
};

const CST_PALETTE = [
  "#2563eb",
  "#7c3aed",
  "#0f766e",
  "#c2410c",
  "#475569",
  "#15803d",
  "#be185d",
];

function markCells(id: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const cells: number[] = [];
  for (let i = 0; i < 16; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    cells.push(((h >>> 16) & 1) as number);
  }
  return cells;
}

function attachKind(label: string): string {
  if (label.endsWith("/")) return "folder";
  if (label.endsWith(".csv")) return "table";
  return "file";
}

/** Every text the component writes itself. */
export type TeamTalkLabels = {
  title: string;
  live: string;
  you: string;
  all: string;
  kind: Record<StreamMessage["kind"], string>;
  needsYou: string;
  writing: string;
  file: Record<string, string>;
  reply: string;
  replyingTo: (name: string) => string;
  cancelReply: string;
  placeholder: string;
  send: string;
};

const LABELS: TeamTalkLabels = {
  title: "Agent chat",
  live: "Live",
  you: "You",
  all: "All agents",
  kind: { ask: "Ask", reply: "Reply", handoff: "Handoff", share: "Share", question: "Question", spawn: "Spawn" },
  needsYou: "Needs you",
  writing: "Writing…",
  file: { folder: "folder", table: "table", file: "file" },
  reply: "Reply",
  replyingTo: (name) => `Replying to ${name}`,
  cancelReply: "Cancel the reply",
  placeholder: "Message the agents, @ to name one",
  send: "Send",
};

const CST_CSS = `
.ui-cst, .ui-cst * { box-sizing: border-box; }
:where(.ui-cst :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cst {
  width: 100%;
  --ui-cst-surface: var(--jk-surface, #ffffff);
  --ui-cst-soft: var(--jk-fill, #f4f4f5);
  --ui-cst-border: var(--jk-line-strong, #e4e4e7);
  --ui-cst-ink: var(--jk-ink, #18181b);
  --ui-cst-muted: var(--jk-sub, #71717a);
  --ui-cst-focus: var(--jk-focus, #2563eb);
  --ui-cst-blue: var(--jk-blue, #2563eb);
  --ui-cst-green: var(--jk-green-text, #15803d);
  --ui-cst-green-fill: var(--jk-green, #0abe3a);
  --ui-cst-amber: var(--jk-warm-text, #b45309);
  --ui-cst-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-cst-primary: var(--jk-primary, #18181b);
  --ui-cst-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cst {
  --ui-cst-surface: var(--jk-surface, #18181b);
  --ui-cst-soft: var(--jk-fill, #27272a);
  --ui-cst-border: var(--jk-line-strong, #3f3f46);
  --ui-cst-ink: var(--jk-ink, #fafafa);
  --ui-cst-muted: var(--jk-sub, #a1a1aa);
  --ui-cst-focus: var(--jk-focus, #60a5fa);
  --ui-cst-blue: var(--jk-blue, #60a5fa);
  --ui-cst-green: var(--jk-green-text, #4ade80);
  --ui-cst-green-fill: var(--jk-green, #0abe3a);
  --ui-cst-amber: var(--jk-warm-text, #fbbf24);
  --ui-cst-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-cst-primary: var(--jk-primary, #fafafa);
  --ui-cst-on-primary: var(--jk-on-primary, #18181b);
}
.ui-cst {
  color: var(--ui-cst-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  display: flex; flex-direction: column; width: 100%; box-sizing: border-box;
  border: 1px solid var(--ui-cst-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-cst-surface); overflow: hidden;
}
.ui-cst__head { display: flex; align-items: center; gap: 6px; padding: 7px 12px 6px; border-bottom: 1px solid var(--ui-cst-border); }
.ui-cst__headlabel { font-size: var(--jk-text-ui, 13.5px); font-weight: 700;  letter-spacing: -0.01em; color: var(--ui-cst-ink); }
.ui-cst__headtask { font-size: var(--jk-text-caption, 11px); color: var(--ui-cst-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-cst__live { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-cst-green); }
.ui-cst__livedot { width: 6px; height: 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cst-green-fill); animation: cst-pulse 1.6s ease-in-out infinite; }
@keyframes cst-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.ui-cst__tabs { display: flex; gap: 5px; padding: 6px 12px 0; flex-wrap: wrap; }
.ui-cst .ui-cst__tab { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 700; padding: 4px 8px; border-radius: var(--jk-radius-pill, 999px); border: 1px solid var(--ui-cst-border); background: var(--ui-cst-soft); color: var(--ui-cst-muted); cursor: pointer; }
.ui-cst .ui-cst__tab--on { border-color: var(--ui-cst-hit); background: color-mix(in srgb, var(--ui-cst-hit) 10%, var(--ui-cst-surface)); color: var(--ui-cst-ink); }
.ui-cst__scroll { overflow-y: auto; padding: 7px 12px 10px; display: grid; gap: 5px; align-content: start; }
.ui-cst__msg { border-radius: var(--jk-radius-l, 12px); padding: 6px 8px; cursor: pointer; border: 1px solid transparent; transition: opacity 0.2s ease; }
.ui-cst__msg:hover { background: var(--ui-cst-soft); }
.ui-cst__msg--sel { border-color: var(--ui-cst-border); background: var(--ui-cst-soft); }
.ui-cst__msg--dim { opacity: 0.45; }
.ui-cst__brand { display: inline-flex; align-items: center; gap: 3px; vertical-align: bottom; }
.ui-cst__brand svg { width: 13px; height: 13px; }
.ui-cst .ui-cst__reply { margin: 7px 0 0 29px; min-height: 24px; padding: 0 8px; border: 1px solid var(--ui-cst-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-cst-surface); color: inherit; font: inherit; font-size: var(--jk-text-small, 12.5px); font-weight: 600; cursor: pointer; }
.ui-cst .ui-cst__mrow { width: 100%; padding: 0 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ui-cst__icon { width: 22px; height: 22px; border-radius: var(--jk-radius-xs, 6px); flex: none; display: grid; place-items: center; overflow: hidden; font-size: var(--jk-text-caption, 11px); font-weight: 800; color: white; }
.ui-cst__icon img { width: 100%; height: 100%; object-fit: cover; }
.ui-cst__icon svg { width: 13px; height: 13px; }
.ui-cst__pix { display: grid; grid-template-columns: repeat(4, 4px); grid-auto-rows: 4px; gap: 1px; }
.ui-cst__pix i { border-radius: 1px; }
.ui-cst__pix--tw i { animation: cst-tw 1.1s ease-in-out infinite; }
@keyframes cst-tw { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
.ui-cst__name { font-size: var(--jk-text-caption, 11px); font-weight: 700; }
.ui-cst__arrow { font-size: var(--jk-text-caption, 11px); color: var(--ui-cst-muted); }
.ui-cst__to { font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-cst-muted); }
.ui-cst__kind { font-size: var(--jk-text-caption, 11px); font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; padding: 2px 6px; border-radius: 5px; background: var(--ui-cst-soft); border: 1px solid var(--ui-cst-border); color: var(--ui-cst-muted); }
.ui-cst__kind--needs { background: var(--ui-cst-amber-tint); border-color: transparent; color: var(--ui-cst-amber); }
.ui-cst__at { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-cst-muted); }
.ui-cst .ui-cst__quote { margin: 6px 0 0 29px; padding: 4px 7px; border-left: 2px solid var(--ui-cst-border); font-size: var(--jk-text-caption, 11px); color: var(--ui-cst-muted); background: var(--ui-cst-soft); border-radius: 0 var(--jk-radius-s, 8px) var(--jk-radius-s, 8px) 0; cursor: pointer; text-align: left; width: calc(100% - 29px); }
.ui-cst .ui-cst__quote:hover { color: var(--ui-cst-ink); }
.ui-cst__text { margin: 5px 0 0 29px; font-size: var(--jk-text-small, 12.5px); line-height: 1.5; word-break: break-word; }
.ui-cst__text--typing { color: var(--ui-cst-muted); font-style: italic; }
.ui-cst__typing { display: inline-block; background: linear-gradient(90deg, var(--ui-cst-muted) 40%, var(--ui-cst-ink) 50%, var(--ui-cst-muted) 60%); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: cst-shimmer 1.4s linear infinite; }
@keyframes cst-shimmer { to { background-position: -200% 0; } }
.ui-cst__chips { margin: 6px 0 0 29px; display: flex; gap: 4px; flex-wrap: wrap; }
.ui-cst .ui-cst__chip { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 600; padding: 3px 7px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-cst-border); background: var(--ui-cst-surface); color: var(--ui-cst-ink); cursor: pointer; }
.ui-cst__chipk { font-size: var(--jk-text-caption, 11px); font-weight: 800; text-transform: uppercase; color: var(--ui-cst-muted); }
.ui-cst__details { margin: 6px 0 0 29px; border: 1px solid var(--ui-cst-border); border-radius: var(--jk-radius, 10px); background: var(--ui-cst-surface); padding: 6px 8px; display: grid; gap: 4px; animation: cst-fade 0.25s ease; }
@keyframes cst-fade { from { opacity: 0; transform: translateY(2px); } to { opacity: 1; transform: none; } }
.ui-cst__fact { font-size: var(--jk-text-caption, 11px); color: var(--ui-cst-muted); }
.ui-cst__item { font-size: var(--jk-text-caption, 11px); padding-left: 10px; position: relative; }
.ui-cst__item::before { content: ""; position: absolute; left: 0; top: 7px; width: 4px; height: 4px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cst-muted); }
.ui-cst__spawn { margin: 4px 0 4px 29px; font-size: var(--jk-text-caption, 11px); color: var(--ui-cst-muted); }
.ui-cst__composer { border-top: 1px solid var(--ui-cst-border); padding: 6px 10px; display: grid; gap: 5px; background: var(--ui-cst-surface); }
.ui-cst__composerrow { display: flex; gap: 5px; align-items: flex-end; }
.ui-cst .ui-cst__input { flex: 1; min-width: 0; resize: none; border: 1px solid var(--ui-cst-border); border-radius: var(--jk-radius, 10px); background: var(--ui-cst-soft); color: var(--ui-cst-ink); font: inherit; font-size: var(--jk-text-small, 12.5px); padding: 5px 8px; outline: none; }
.ui-cst .ui-cst__input:focus { border-color: var(--ui-cst-focus); box-shadow: 0 0 0 2px color-mix(in srgb, var(--ui-cst-focus) 25%, transparent); }
.ui-cst .ui-cst__send { font-size: var(--jk-text-small, 12.5px); font-weight: 600; min-height: 24px; padding: 0 10px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-cst-border); background: var(--ui-cst-primary); color: var(--ui-cst-on-primary); cursor: pointer; flex: none; border-color: var(--ui-cst-primary); }
.ui-cst .ui-cst__send:disabled {  cursor: default; background: var(--ui-cst-soft); border-color: var(--ui-cst-border); color: var(--ui-cst-muted); }
.ui-cst__replytag { font-size: var(--jk-text-caption, 11px); color: var(--ui-cst-muted); display: flex; align-items: center; gap: 4px; }
.ui-cst .ui-cst__replyx { border: none; background: none; color: var(--ui-cst-muted); cursor: pointer; font-size: var(--jk-text-caption, 11px); padding: 0 0; }
.ui-cst__preview { border: 1px solid var(--ui-cst-border); border-radius: var(--jk-radius, 10px); background: var(--ui-cst-soft); padding: 6px 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-cst-muted); }
@media (prefers-reduced-motion: reduce) {
  .ui-cst * { animation: none !important; transition: none !important; }
}
`;

export function TeamTalk({
  agents,
  messages,
  task,
  live = false,
  selected: selProp,
  onSelectedChange,
  focusAgent: focusProp,
  onFocusAgentChange,
  onSend,
  placeholder,
  logos,
  maxHeight = 520,
  title,
  labels,
  className,
}: TeamTalkProps) {
  const words = { ...LABELS, ...labels };
  const agentById = useMemo(() => new Map(agents.map((a) => [a.id, a])), [agents]);
  const colorOf = (id: string) => {
    const idx = agents.findIndex((a) => a.id === id);
    return CST_PALETTE[(idx >= 0 ? idx : 0) % CST_PALETTE.length] ?? CST_PALETTE[0] ?? "var(--ui-cst-blue)";
  };
  const nameOf = (id: string) => (id === "you" ? words.you : id === "all" ? words.all : agentById.get(id)?.name ?? id);
  const [selInner, setSelInner] = useState<string | null>(null);
  const [focusInner, setFocusInner] = useState<string | null>(null);
  const selected = selProp !== undefined ? selProp : selInner;
  const focusAgent = focusProp !== undefined ? focusProp : focusInner;
  const setSelected = (id: string | null) => {
    setSelInner(id);
    onSelectedChange?.(id);
  };
  const setFocus = (id: string | null) => {
    setFocusInner(id);
    onFocusAgentChange?.(id);
  };
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | undefined>(undefined);
  const [preview, setPreview] = useState<{ message: string; attachment: StreamAttachment } | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stickRef = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const jumpRef = useRef<string | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !live) return;
    if (stickRef.current) el.scrollTop = el.scrollHeight;
  }, [messages, live]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
  };

  const visible = focusAgent
    ? messages.filter((m) => m.from === focusAgent || m.to === focusAgent || m.to === "all")
    : messages;

  const pickMessage = (id: string) => setSelected(selected === id ? null : id);

  const jumpTo = (id: string) => {
    if (!visible.some((m) => m.id === id)) setFocus(null);
    jumpRef.current = id;
    setSelected(id);
  };
  useEffect(() => {
    if (jumpRef.current === null) return;
    const list = scrollRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-msg="${CSS.escape(jumpRef.current)}"]`);
    jumpRef.current = null;
    if (!list || !el) return;
    const top = (el.getBoundingClientRect().top - list.getBoundingClientRect().top) / (list.currentCSSZoom ?? 1) + list.scrollTop;
    list.scrollTop = top - (list.clientHeight - el.offsetHeight) / 2;
  });

  /** The longest name after each @ wins, so "@Anna" never reaches Ann. */
  const mentions = (text: string) => {
    const names = agents.flatMap((a) => [a.name, a.id].map((name) => ({ id: a.id, name }))).filter((n) => n.name !== "").sort((a, b) => b.name.length - a.name.length);
    const found = text.split("@").slice(1).map((rest) => names.find((n) => rest.startsWith(n.name))?.id);
    return agents.filter((a) => found.includes(a.id)).map((a) => a.id);
  };

  const send = () => {
    const text = draft.trim();
    if (text === "" || !onSend) return;
    const to = mentions(text);
    onSend({ text, to: to.length > 0 ? to : ["all"], ...(replyTo !== undefined ? { replyTo } : {}) });
    setDraft("");
    setReplyTo(undefined);
  };

  const renderMark = (a: StreamAgent, twinkle: boolean) => {
    if (a.avatar !== undefined) {
      return (
        <span className="ui-cst__icon" style={{ background: colorOf(a.id) }}>
          {a.avatar}
        </span>
      );
    }
    return (
      <span className="ui-cst__icon" style={{ background: colorOf(a.id) }}>
        <span className={cn("ui-cst__pix", twinkle && "ui-cst__pix--tw")} aria-hidden>
          {markCells(a.id).map((cell, i) => (
            <i key={i} style={{ background: cell ? "white" : "rgb(255 255 255 / 0.35)" }} />
          ))}
        </span>
      </span>
    );
  };

  const renderText = (text: string) => {
    if (!logos) return text;
    const parts: ReactNode[] = [];
    let rest = text;
    let key = 0;
    while (rest.length > 0) {
      let best: { name: string; at: number; logo: ReactNode } | null = null;
      for (const [name, logo] of Object.entries(logos)) {
        const at = name === "" ? -1 : rest.indexOf(name);
        if (at >= 0 && (best === null || at < best.at)) best = { name, at, logo };
      }
      if (best === null) {
        parts.push(rest);
        break;
      }
      if (best.at > 0) parts.push(rest.slice(0, best.at));
      parts.push(
        <span key={key++} className="ui-cst__brand">
          {best.logo}
          {best.name}
        </span>,
      );
      rest = rest.slice(best.at + best.name.length);
    }
    return parts;
  };

  return (
    <section className={cn("ui-cst", className)} aria-label={title ?? words.title}>
      <style href="ui-cst" precedence="default">
        {CST_CSS}
      </style>
      <div className="ui-cst__head">
        <span className="ui-cst__headlabel">{title ?? words.title}</span>
        {task !== undefined && <span className="ui-cst__headtask">{task}</span>}
        {live && (
          <span className="ui-cst__live">
            <span className="ui-cst__livedot" />
            {words.live}
          </span>
        )}
      </div>
      {agents.length > 1 && (
        <div className="ui-cst__tabs">
          {agents.map((a) => (
            <button
              key={a.id}
              type="button"
              className={cn("ui-cst__tab", focusAgent === a.id && "ui-cst__tab--on")}
              aria-pressed={focusAgent === a.id}
              style={focusAgent === a.id ? ({ "--ui-cst-hit": colorOf(a.id) } as CSSProperties) : undefined}
              onClick={() => setFocus(focusAgent === a.id ? null : a.id)}
            >
              {a.name}
              {a.model !== undefined && <span style={{ fontWeight: 500 }}>· {a.model}</span>}
            </button>
          ))}
        </div>
      )}
      <div
        className="ui-cst__scroll"
        ref={scrollRef}
        onScroll={onScroll}
        style={{ maxHeight: onSend ? maxHeight - 64 : maxHeight }}
      >
        {visible.map((m, i) => {
          const prev = i > 0 ? visible[i - 1] : undefined;
          const quoted =
            m.replyTo !== undefined && prev?.id !== m.replyTo
              ? messages.find((x) => x.id === m.replyTo)
              : undefined;
          const fromAgent = agentById.get(m.from);
          const twinkle = m.typing === true && fromAgent !== undefined;
          return (
            <div
              key={m.id}
              data-msg={m.id}
              className={cn(
                "ui-cst__msg",
                selected === m.id && "ui-cst__msg--sel",
                selected !== null && selected !== m.id && "ui-cst__msg--dim",
              )}
              onClick={() => pickMessage(m.id)}
            >
              <button type="button" className="ui-cst__mrow" aria-expanded={selected === m.id}>
                {fromAgent !== undefined ? (
                  renderMark(fromAgent, twinkle)
                ) : (
                  <span className="ui-cst__icon" style={{ background: "var(--ui-cst-muted, #78716c)" }}>
                    {words.you.charAt(0)}
                  </span>
                )}
                <span className="ui-cst__name">{nameOf(m.from)}</span>
                <span className="ui-cst__arrow">→</span>
                <span className="ui-cst__to">{nameOf(m.to)}</span>
                {m.kind === "question" && m.to === "you" ? (
                  <span className="ui-cst__kind ui-cst__kind--needs">{words.needsYou}</span>
                ) : (
                  <span className="ui-cst__kind">{words.kind[m.kind]}</span>
                )}
                {m.at !== undefined && <span className="ui-cst__at">{m.at}</span>}
              </button>
              {quoted !== undefined && (
                <button
                  type="button"
                  className="ui-cst__quote"
                  onClick={(e) => {
                    e.stopPropagation();
                    jumpTo(quoted.id);
                  }}
                >
                  {nameOf(quoted.from)}: {quoted.text}
                </button>
              )}
              {m.kind === "spawn" ? (
                <div className="ui-cst__spawn">{m.text}</div>
              ) : m.typing === true ? (
                <div className={cn("ui-cst__text", "ui-cst__text--typing")}>
                  <span className="ui-cst__typing">{words.writing}</span>
                </div>
              ) : (
                <div className="ui-cst__text">{renderText(m.text)}</div>
              )}
              {m.attachments !== undefined && m.attachments.length > 0 && (
                <div className="ui-cst__chips">
                  {m.attachments.map((att, at) => (
                    <button
                      key={at}
                      type="button"
                      className="ui-cst__chip"
                      onClick={(e) => {
                        e.stopPropagation();
                        const same = preview?.message === m.id && preview.attachment.label === att.label;
                        setPreview(same ? null : { message: m.id, attachment: att });
                      }}
                    >
                      <span className="ui-cst__chipk">{words.file[att.kind ?? attachKind(att.label)] ?? att.kind}</span>
                      {att.label}
                    </button>
                  ))}
                </div>
              )}
              {selected === m.id && m.details !== undefined && (
                <div className="ui-cst__details">
                  {m.details.facts?.map((f) => (
                    <div key={f} className="ui-cst__fact">
                      {f}
                    </div>
                  ))}
                  {m.details.items?.map((it) => (
                    <div key={it} className="ui-cst__item">
                      {it}
                    </div>
                  ))}
                </div>
              )}
              {preview?.message === m.id && (
                <div className="ui-cst__details" onClick={(e) => e.stopPropagation()}>
                  {preview.attachment.preview ?? <span>{preview.attachment.label}</span>}
                  {preview.attachment.meta !== undefined && <div className="ui-cst__fact">{preview.attachment.meta}</div>}
                </div>
              )}
              {onSend !== undefined && selected === m.id && m.typing !== true && (
                <button
                  type="button"
                  className="ui-cst__reply"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReplyTo(m.id);
                    inputRef.current?.focus();
                  }}
                >
                  {words.reply}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {onSend !== undefined && (
        <div className="ui-cst__composer">
          {replyTo !== undefined && (
            <span className="ui-cst__replytag">
              {words.replyingTo(nameOf(messages.find((m) => m.id === replyTo)?.from ?? replyTo))}
              <button type="button" className="ui-cst__replyx" aria-label={words.cancelReply} onClick={() => setReplyTo(undefined)}>
                ✕
              </button>
            </span>
          )}
          <div className="ui-cst__composerrow">
            <textarea
              ref={inputRef}
              className="ui-cst__input"
              rows={2}
              placeholder={placeholder ?? words.placeholder}
              aria-label={placeholder ?? words.placeholder}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <button type="button" className="ui-cst__send" disabled={draft.trim() === ""} onClick={send}>
              {words.send}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
