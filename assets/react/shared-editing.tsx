"use client";

import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const MessageSquare = (props: IconProps) => <Icon {...props}><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type DocBlockKind =
  | "title"
  | "heading"
  | "paragraph"
  | "item"
  | "code"
  | "image"
  | "table";

export type DocBlock = {
  id: string;
  kind?: DocBlockKind;
  text?: string;
  /** Image: fraction of the page width, 0–1. */
  width?: number;
  /** Image: e.g. "16/9". */
  ratio?: string;
  /** Image: the next text runs beside it. */
  float?: "left" | "right";
  loading?: boolean;
  src?: string;
  alt?: string;
  /** Table: rows of cell blocks; the first row is the header. */
  rows?: DocBlock[][];
  /** Table cell: shows as a status pill. */
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
};

export type DocSuggestion = {
  id: string;
  agent: string;
  block: string;
  at: number;
  remove?: string;
  insert?: string;
  note?: string;
};

export type DocComment = {
  id: string;
  agent: string;
  block: string;
  /** On a character of the block. */
  at?: number;
  /** At the page's top edge, x along it (0–1); y moves it down. */
  x?: number;
  y?: number;
  text: string;
  /** Keeps the window open, e.g. while the agent writes. */
  open?: boolean;
};

export type AgentCursor = {
  block: string;
  /** Character offset in the block. */
  at?: number;
  /** Holding an image. */
  in?: boolean;
  /** Selected passage: length in characters from at; the caret stands at its end. */
  select?: number;
  /** On an image: where the flag sits. */
  point?: "corner" | "middle";
  /** What it's doing, on its flag. */
  doing?: string;
  typing?: boolean;
};

export type CursorAgent = {
  id: string;
  name: string;
  /** Without one, every agent shares the shared ink. */
  color?: string;
  avatar?: ReactNode;
  /** The fill of its face while you follow it. */
  tint?: string;
  cost?: number;
};

const AGENTS_CSS = `
.ui-ac, .ui-ac * { box-sizing: border-box; }
:where(.ui-ac :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ac {
  width: 100%;
  --ui-ac-surface: var(--jk-surface, #ffffff);
  --ui-ac-border: var(--jk-line-strong, #e4e4e7);
  --ui-ac-ink: var(--jk-ink, #18181b);
  --ui-ac-muted: var(--jk-sub, #71717a);
  --ui-ac-focus: var(--jk-focus, #2563eb);
  --ui-ac-blue: var(--jk-blue, #2563eb);
  --ui-ac-green: var(--jk-green-text, #15803d);
  --ui-ac-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-ac-green-fill: var(--jk-green, #0abe3a);
  --ui-ac-amber: var(--jk-warm-text, #b45309);
  --ui-ac-red: var(--jk-red-text, #c81e1e);
  --ui-ac-red-tint: var(--jk-pink-tint, #fde8ee);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ac {
  --ui-ac-surface: var(--jk-surface, #18181b);
  --ui-ac-border: var(--jk-line-strong, #3f3f46);
  --ui-ac-ink: var(--jk-ink, #fafafa);
  --ui-ac-muted: var(--jk-sub, #a1a1aa);
  --ui-ac-focus: var(--jk-focus, #60a5fa);
  --ui-ac-blue: var(--jk-blue, #60a5fa);
  --ui-ac-green: var(--jk-green-text, #4ade80);
  --ui-ac-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-ac-green-fill: var(--jk-green, #0abe3a);
  --ui-ac-amber: var(--jk-warm-text, #fbbf24);
  --ui-ac-red: var(--jk-red-text, #f87171);
  --ui-ac-red-tint: var(--jk-pink-tint, #3b2c30);
}
.ui-ac {
  width: 100%;
  container-type: inline-size;
  color: var(--ui-ac-ink);
  font-size: var(--jk-text-small, 12.5px);
}
.ui-ac * { box-sizing: border-box; }
.ui-ac button { font: inherit; color: inherit; cursor: pointer; }
.ui-ac :is(button, input):focus-visible { outline: 2px solid var(--ui-ac-focus); outline-offset: 1px; }
.ui-ac__head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; margin-bottom: 10px; }
.ui-ac__headtitle { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-ac__cost { font-size: var(--jk-text-caption, 11px); font-weight: 500; color: var(--ui-ac-muted); font-variant-numeric: tabular-nums; }
.ui-ac__presence { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-left: auto; }
.ui-ac__person { display: inline-flex; align-items: center; gap: 4px; }
.ui-ac .ui-ac__av {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 24px;
  height: 24px;
  padding: 0 0;
  border: 0;
  border-radius: var(--jk-radius-pill, 999px);
  background: color-mix(in srgb, var(--ui-ac-agent) 62%, black);
  color: white;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 700;
}
.ui-ac button.ui-ac__av { color: white; font-size: var(--jk-text-caption, 11px); font-weight: 700; }
.ui-ac .ui-ac__av[aria-pressed="true"] { outline: 2px solid var(--ui-ac-agent); outline-offset: 2px; }
.ui-ac .ui-ac__av[data-away] { opacity: 0.45; }
.ui-ac__av svg { width: 14px; height: 14px; }
.ui-ac .ui-ac__av--small { width: 18px; height: 18px; font-size: var(--jk-text-caption, 11px); }
.ui-ac__typing {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 10px;
  height: 10px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 2px solid var(--ui-ac-surface);
  background: var(--ui-ac-green-fill);
  animation: ui-ac-pulse 1.2s ease-in-out infinite;
}
@keyframes ui-ac-pulse { 50% { opacity: 0.45; } }
.ui-ac .ui-ac__btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 24px; padding: 0 9px;
  border: 1px solid var(--ui-ac-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-ac-surface);
}
.ui-ac button.ui-ac__btn { font-size: var(--jk-text-caption, 11px); font-weight: 600; }
.ui-ac .ui-ac__btn:hover { background: color-mix(in srgb, var(--ui-ac-ink) 5%, var(--ui-ac-surface)); }
.ui-ac .ui-ac__btn:disabled { opacity: 0.5; cursor: default; }
.ui-ac__btn svg { width: 11px; height: 11px; }
.ui-ac__frame { position: relative; border: 1px solid var(--ui-ac-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-ac-surface); overflow: hidden; }
.ui-ac__page { position: relative; display: flow-root; padding: 28px 40px 32px; }
.ui-ac__fade { position: absolute; left: 0; right: 0; bottom: 0; height: 32px; background: linear-gradient(to top, var(--ui-ac-surface), transparent); pointer-events: none; }
.ui-ac__tabs { display: flex; flex-wrap: wrap; gap: 2px; padding: 6px 10px 0; border-bottom: 1px solid var(--ui-ac-border); }
.ui-ac .ui-ac__tab { padding: 4px 10px; border: 0; border-bottom: 2px solid transparent; background: none; }
.ui-ac button.ui-ac__tab { font-size: var(--jk-text-caption, 11px); font-weight: 550; color: var(--ui-ac-muted); }
.ui-ac button.ui-ac__tab[aria-selected="true"] { border-bottom-color: var(--ui-ac-ink); color: var(--ui-ac-ink); }

.ui-ac__block { position: relative; margin-bottom: 14px; overflow-wrap: anywhere; }
.ui-ac__line { margin: 0; line-height: 1.75; white-space: pre-wrap; }
.ui-ac__line--title { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.5; }
.ui-ac__line--heading { font-size: var(--jk-text-body, 15px); font-weight: 650; line-height: 1.6; }
.ui-ac__line--item { padding-left: 18px; }
.ui-ac__line--item::before { content: "•"; position: absolute; left: 4px; color: var(--ui-ac-muted); }
.ui-ac__line--code {
  padding: 10px 12px;
  border: 1px solid var(--ui-ac-border);
  border-radius: var(--jk-radius-s, 8px);
  background: color-mix(in srgb, var(--ui-ac-ink) 4%, var(--ui-ac-surface));
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  font-size: var(--jk-text-caption, 11px);
}
.ui-ac__line--caption { margin-top: 6px; font-size: var(--jk-text-caption, 11px); color: var(--ui-ac-muted); }
.ui-ac__figure { position: relative; margin: 0 0 14px; max-width: 100%; }
.ui-ac__figure--left { float: left; margin-right: 20px; }
.ui-ac__figure--right { float: right; margin-left: 20px; }
.ui-ac__pic { position: relative; display: block; }
.ui-ac__img { width: 100%; border: 1px solid var(--ui-ac-border); border-radius: var(--jk-radius-s, 8px); display: block; object-fit: cover; }
.ui-ac__img--blank { background: color-mix(in srgb, var(--ui-ac-ink) 7%, var(--ui-ac-surface)); }
.ui-ac__img--loading { animation: ui-ac-pulse 1.6s ease-in-out infinite; }
.ui-ac__tablewrap { overflow-x: auto; }
.ui-ac__table { width: 100%; border-collapse: collapse; font-size: var(--jk-text-small, 12.5px); }
.ui-ac__table :is(th, td) { border: 1px solid var(--ui-ac-border); padding: 5px 8px; text-align: left; }
.ui-ac__table th { background: color-mix(in srgb, var(--ui-ac-ink) 4%, var(--ui-ac-surface)); font-weight: 600; }
.ui-ac__pill { display: inline-block; padding: 1px 7px; border-radius: var(--jk-radius-pill, 999px); font-size: var(--jk-text-caption, 11px); font-weight: 600; background: color-mix(in srgb, currentColor 12%, transparent); }
.ui-ac__pill--neutral { color: var(--ui-ac-muted); }
.ui-ac__pill--info { color: var(--ui-ac-blue); }
.ui-ac__pill--success { color: var(--ui-ac-green); }
.ui-ac__pill--warning { color: var(--ui-ac-amber); }
.ui-ac__pill--danger { color: var(--ui-ac-red); }

.ui-ac__caret { position: relative; display: inline-block; width: 2px; height: 1.2em; margin: 0 -1px; border-radius: 1px; vertical-align: text-bottom; background: var(--ui-ac-agent); }
.ui-ac__flag {
  position: absolute;
  bottom: 100%;
  left: 0;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 180px;
  padding: 0 6px;
  border-radius: 4px 4px 4px 0;
  background: color-mix(in srgb, var(--ui-ac-agent) 62%, black);
  color: white;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  letter-spacing: 0;
  line-height: 16px;
  white-space: nowrap;
  pointer-events: none;
}
.ui-ac__flag[data-left] { left: auto; right: 0; border-radius: 4px 4px 0 4px; }
.ui-ac__flag svg { width: 11px; height: 11px; }
.ui-ac__flag > span { overflow: hidden; text-overflow: ellipsis; }
.ui-ac__flag--corner { top: 8px; left: 8px; bottom: auto; border-radius: var(--jk-radius-pill, 999px); padding: 2px 7px; }
.ui-ac__flag--middle { top: 50%; left: 50%; bottom: auto; transform: translate(-50%, -50%); border-radius: var(--jk-radius-pill, 999px); padding: 2px 7px; }
.ui-ac__sel { border-radius: 2px; color: inherit; background: color-mix(in srgb, var(--ui-ac-agent) 25%, transparent); }
.ui-ac__del { color: var(--ui-ac-muted); background: var(--ui-ac-red-tint); }
.ui-ac__ins { color: inherit; background: var(--ui-ac-green-tint); text-decoration: underline; text-decoration-color: var(--ui-ac-green); text-underline-offset: 3px; }
.ui-ac .ui-ac__pin { display: inline-grid; place-items: center; width: 18px; height: 18px; margin: 0 2px; padding: 0 0; border: 0; border-radius: var(--jk-radius-pill, 999px) var(--jk-radius-pill, 999px) var(--jk-radius-pill, 999px) 3px; vertical-align: text-bottom; background: color-mix(in srgb, var(--ui-ac-agent) 62%, black); }
.ui-ac button.ui-ac__pin { color: white; }
.ui-ac__pin svg { width: 10px; height: 10px; }
.ui-ac .ui-ac__pin--top { position: absolute; z-index: 5; margin: 0; transform: translateX(-50%); }

.ui-ac__note {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 6px;
  margin-top: 6px;
  padding: 4px 7px 4px 8px;
  border: 1px solid var(--ui-ac-border);
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-ac-surface);
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: var(--jk-text-caption, 11px);
  line-height: 1.5;
}
.ui-ac__note--top { margin: 0 0 14px; }
.ui-ac__notetext { flex: 1 1 160px; min-width: 0; }
.ui-ac__notetext strong { font-weight: 650; color: color-mix(in srgb, var(--ui-ac-agent) 72%, var(--ui-ac-ink)); }
.ui-ac__noteact { display: inline-flex; gap: 4px; }
.ui-ac .ui-ac__reply { flex: 1 1 100%; min-width: 0; padding: 4px 7px; border: 1px solid var(--ui-ac-border); border-radius: var(--jk-radius-xs, 6px); background: transparent; color: var(--ui-ac-ink); font: inherit; }
.ui-ac .ui-ac__reply::placeholder { color: var(--ui-ac-muted); }
@container (max-width: 560px) {
  .ui-ac__page { padding: 24px 12px; }
  .ui-ac__figure { float: none; width: 100% !important; margin-left: 0; margin-right: 0; }
}
.ui-ac__notetext strong::before { content: ""; display: inline-block; width: 8px; height: 8px; margin-right: 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-ac-agent); }
@media (prefers-reduced-motion: reduce) {
  .ui-ac__typing, .ui-ac__img--loading { animation: none; }
}
`;

const DEFAULT_INK = "var(--ui-ac-focus)";
const agentInk = (agent: CursorAgent | undefined) => ({ "--ui-ac-agent": agent?.color ?? DEFAULT_INK }) as CSSProperties;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

const spot = (text: string, at: number | undefined) => Math.max(0, Math.min(text.length, at ?? text.length));
/** A suggestion that takes out words no longer standing there can't be written in. */
const isStale = (text: string, s: DocSuggestion) => s.remove !== undefined && !text.startsWith(s.remove, spot(text, s.at));

const withText = (blocks: DocBlock[], id: string, change: (text: string) => string): DocBlock[] =>
  blocks.map((block) =>
    block.id === id
      ? { ...block, text: change(block.text ?? "") }
      : block.rows
        ? { ...block, rows: block.rows.map((row) => withText(row, id, change)) }
        : block,
  );
const findBlock = (blocks: DocBlock[], id: string): DocBlock | undefined =>
  blocks.flatMap((block) => [block, ...(block.rows?.flat() ?? [])]).find((block) => block.id === id);

/** Writes a suggestion into the text and moves the other suggestions in that block along. One whose words changed is left as it is. */
export function acceptSuggestion(
  blocks: DocBlock[],
  suggestions: DocSuggestion[],
  id: string,
): { blocks: DocBlock[]; suggestions: DocSuggestion[] } {
  const target = suggestions.find((s) => s.id === id);
  const text = target && findBlock(blocks, target.block)?.text;
  if (!target || text === undefined || isStale(text, target)) return { blocks, suggestions };
  const at = spot(text, target.at);
  const end = at + (target.remove?.length ?? 0);
  const insert = target.insert ?? "";
  const shift = insert.length - (target.remove?.length ?? 0);
  return {
    blocks: withText(blocks, target.block, (old) => old.slice(0, at) + insert + old.slice(end)),
    suggestions: suggestions.filter((s) => s.id !== id).map((s) => (s.block === target.block && s.at >= end && s.at > at ? { ...s, at: s.at + shift } : s)),
  };
}

export type SharedEditingProps = {
  /** The document's name in the header. */
  title?: string;
  /** Everyone who can be in the document. */
  agents: CursorAgent[];
  /** The document itself. */
  blocks: DocBlock[];
  /** Per agent: where it is; null or missing means it left. */
  cursors: Record<string, AgentCursor | null>;
  /** Comment pins on the page. */
  comments?: DocComment[];
  /** Shows Resolve in a comment — remove it from your list. */
  onResolveComment?: (comment: DocComment) => void;
  /** Shows a reply field in a comment; Enter sends. */
  onReply?: (comment: DocComment, text: string) => void;
  /** A fixed page height in px — the page scrolls, and follows the agent you follow. */
  height?: number;
  /** Tabs above the page. */
  tabs?: { id: string; label: string }[];
  /** The open tab. */
  tab?: string;
  onTabChange?: (id: string) => void;
  /** Formats every cost. */
  formatCost?: (amount: number) => string;
  /** Changes waiting for you. */
  suggestions?: DocSuggestion[];
  /** Shows Accept on a suggestion — acceptSuggestion writes it into your blocks. */
  onAccept?: (suggestion: DocSuggestion) => void;
  onReject?: (suggestion: DocSuggestion) => void;
  /** Shows "Accept all" when there is more than one suggestion. */
  onAcceptAll?: () => void;
  /** The agent you follow, controlled or uncontrolled. */
  following?: string | null;
  onFollowingChange?: (id: string | null) => void;
  labels?: Partial<SharedEditingLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type SharedEditingLabels = {
  title: string;
  present: string;
  tabs: string;
  follow: string;
  following: string;
  away: string;
  typing: string;
  accept: string;
  reject: string;
  acceptAll: string;
  stale: string;
  reply: string;
  resolve: string;
  close: string;
  comment: (name: string) => string;
  replace: (before: string, after: string) => string;
};

const LABELS: SharedEditingLabels = {
  title: "Untitled",
  present: "Agents in this document",
  tabs: "Pages",
  follow: "Follow",
  following: "Following",
  away: "Not in the document",
  typing: "Typing",
  accept: "Accept",
  reject: "Reject",
  acceptAll: "Accept all",
  stale: "The text has changed since",
  reply: "Reply…",
  resolve: "Resolve",
  close: "Close",
  comment: (name) => `Comment by ${name}`,
  replace: (before, after) => (before === "" ? `Add ${after}` : after === "" ? `Remove ${before}` : `Replace ${before} with ${after}`),
};

const inUSD = (amount: number) => `$${amount.toFixed(2)}`;

function moveChoice(event: KeyboardEvent<HTMLElement>) {
  const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')];
  const at = tabs.indexOf(event.target as HTMLElement);
  const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: tabs.length - 1 }[event.key];
  if (at < 0 || to === undefined) return;
  event.preventDefault();
  const next = tabs[(to + tabs.length) % tabs.length];
  next.focus();
  next.click();
}

export function SharedEditing({
  title,
  agents,
  blocks,
  cursors,
  comments = [],
  onResolveComment,
  onReply,
  height,
  tabs,
  tab,
  onTabChange,
  formatCost = inUSD,
  suggestions = [],
  onAccept,
  onReject,
  onAcceptAll,
  following,
  onFollowingChange,
  labels,
  className,
}: SharedEditingProps) {
  const words = { ...LABELS, ...labels };
  const uid = useId();
  const [inner, setInner] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const pageRef = useRef<HTMLDivElement>(null);
  const pins = useRef(new Map<string, HTMLButtonElement>());

  const byId = new Map(agents.map((agent) => [agent.id, agent]));
  const nameOf = (id: string) => byId.get(id)?.name ?? id;
  const followed = following === undefined ? inner : following;
  const followedBlock = followed === null ? undefined : cursors[followed]?.block;
  const cost = agents.reduce((sum, agent) => sum + (agent.cost ?? 0), 0);
  const openTab = tabs?.some((one) => one.id === tab) ? tab : tabs?.[0]?.id;

  useEffect(() => {
    const page = pageRef.current;
    if (!page || followedBlock === undefined) return;
    const el = [...page.querySelectorAll<HTMLElement>("[data-block]")].find((one) => one.dataset.block === followedBlock);
    if (!el || page.scrollHeight <= page.clientHeight) return;
    const box = page.getBoundingClientRect();
    const at = el.getBoundingClientRect();
    if (at.top < box.top + 24 || at.bottom > box.bottom - 40) page.scrollTop += (at.top - box.top - box.height / 3) / (page.currentCSSZoom ?? 1);
  }, [followedBlock]);

  // A name that would run past the page opens to the left of its caret
  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    const edge = page.getBoundingClientRect().right - 8;
    for (const el of page.querySelectorAll<HTMLElement>(".ui-ac__caret > .ui-ac__flag")) {
      const caret = el.parentElement?.getBoundingClientRect().left ?? 0;
      el.toggleAttribute("data-left", caret + el.offsetWidth * (el.currentCSSZoom ?? 1) > edge);
    }
  });

  const follow = (id: string) => {
    const next = followed === id ? null : id;
    setInner(next);
    onFollowingChange?.(next);
  };
  const isOpen = (comment: DocComment) => opened === comment.id || comment.open === true;
  const close = (id: string) => {
    setOpened(null);
    pins.current.get(id)?.focus();
  };

  const face = (agent: CursorAgent | undefined, name: string) => agent?.avatar ?? initials(name);
  const flag = (agent: CursorAgent, cursor: AgentCursor, place = "") => (
    <span className={cn("ui-ac__flag", place)} style={agentInk(agent)}>
      {agent.avatar ? <i aria-hidden="true">{agent.avatar}</i> : null}
      <span>{cursor.doing ? `${agent.name} · ${cursor.doing}` : agent.name}</span>
    </span>
  );
  const pin = (comment: DocComment, top = false) => (
    <button
      key={comment.id}
      ref={(el) => {
        if (el) pins.current.set(comment.id, el);
        else pins.current.delete(comment.id);
      }}
      type="button"
      className={cn("ui-ac__pin", top && "ui-ac__pin--top")}
      style={{ ...agentInk(byId.get(comment.agent)), ...(top ? { left: `${Math.min(97, Math.max(3, (comment.x ?? 0) * 100))}%`, top: 6 + (comment.y ?? 0) } : null) }}
      aria-label={words.comment(nameOf(comment.agent))}
      aria-expanded={isOpen(comment)}
      aria-controls={`${uid}${comment.id}`}
      onClick={() => setOpened(opened === comment.id ? null : comment.id)}
    >
      <MessageSquare />
    </button>
  );

  /** The block's text with everything that stands in it, cut at each place where something starts or ends. */
  const inline = (block: DocBlock) => {
    const text = block.text ?? "";
    const here = agents.flatMap((agent) => {
      const cursor = cursors[agent.id];
      if (!cursor || cursor.block !== block.id || cursor.in) return [];
      const from = spot(text, cursor.at);
      return [{ agent, cursor, from, to: spot(text, from + (cursor.select ?? 0)) }];
    });
    const edits = suggestions
      .filter((s) => s.block === block.id)
      .map((s) => ({ s, from: spot(text, s.at), to: isStale(text, s) ? spot(text, s.at) : spot(text, s.at) + (s.remove?.length ?? 0) }));
    const notes = comments.filter((c) => c.block === block.id && c.x === undefined).map((c) => ({ c, at: spot(text, c.at) }));
    const cuts = [...new Set([0, text.length, ...here.flatMap((h) => [h.from, h.to]), ...edits.flatMap((e) => [e.from, e.to]), ...notes.map((note) => note.at)])].sort((a, b) => a - b);
    return cuts.map((cut, i) => {
      const end = cuts[i + 1] ?? cut;
      const holder = here.find((h) => h.from <= cut && h.to >= end && end > cut);
      const out = edits.some((e) => e.from <= cut && e.to >= end && end > cut);
      let content: ReactNode = text.slice(cut, end);
      if (out) content = <del className="ui-ac__del">{content}</del>;
      if (holder) content = <mark className="ui-ac__sel" style={agentInk(holder.agent)}>{content}</mark>;
      return (
        <Fragment key={cut}>
          {edits.filter((e) => e.to === cut && e.s.insert).map((e) => <ins key={e.s.id} className="ui-ac__ins">{e.s.insert}</ins>)}
          {here.filter((h) => h.to === cut).map((h) => (
            <span key={h.agent.id} className="ui-ac__caret" style={agentInk(h.agent)}>
              {flag(h.agent, h.cursor)}
            </span>
          ))}
          {notes.filter((note) => note.at === cut).map((note) => pin(note.c))}
          {content}
        </Fragment>
      );
    });
  };

  const commentCard = (comment: DocComment, top = false) => {
    const agent = byId.get(comment.agent);
    const reply = replies[comment.id] ?? "";
    return (
      <div
        key={comment.id}
        id={`${uid}${comment.id}`}
        className={cn("ui-ac__note", top && "ui-ac__note--top")}
        style={agentInk(agent)}
        role="note"
        onKeyDown={(e) => {
          if (e.key === "Escape" && !e.nativeEvent.isComposing && !comment.open) close(comment.id);
        }}
      >
        <span className="ui-ac__av ui-ac__av--small" aria-hidden="true">{agent?.avatar ?? [...nameOf(comment.agent)][0]?.toUpperCase()}</span>
        <span className="ui-ac__notetext">
          <strong>{nameOf(comment.agent)}</strong> {comment.text}
        </span>
        <span className="ui-ac__noteact">
          {onResolveComment && (
            <button type="button" className="ui-ac__btn" onClick={() => onResolveComment(comment)}>
              <Check />
              {words.resolve}
            </button>
          )}
          {!comment.open && (
            <button type="button" className="ui-ac__btn" onClick={() => close(comment.id)}>
              {words.close}
            </button>
          )}
        </span>
        {onReply && (
          <input
            className="ui-ac__reply"
            aria-label={words.reply}
            placeholder={words.reply}
            value={reply}
            onChange={(e) => setReplies({ ...replies, [comment.id]: e.target.value })}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing || !reply.trim()) return;
              onReply(comment, reply.trim());
              setReplies({ ...replies, [comment.id]: "" });
            }}
          />
        )}
      </div>
    );
  };

  const notesOf = (ids: string[]) => (
    <>
      {suggestions.filter((s) => ids.includes(s.block)).map((s) => {
        const stale = isStale(findBlock(blocks, s.block)?.text ?? "", s);
        const change = words.replace(s.remove ?? "", s.insert ?? "");
        return (
          <div key={s.id} className="ui-ac__note" style={agentInk(byId.get(s.agent))}>
            <span className="ui-ac__notetext">
              <strong>{nameOf(s.agent)}</strong> {s.note ?? change}
              {stale ? <span className="ui-ac__cost"> · {words.stale}</span> : null}
            </span>
            <span className="ui-ac__noteact">
              {onAccept && (
                <button type="button" className="ui-ac__btn" disabled={stale} aria-label={`${words.accept}: ${change}`} onClick={() => onAccept(s)}>
                  <Check />
                  {words.accept}
                </button>
              )}
              {onReject && (
                <button type="button" className="ui-ac__btn" aria-label={`${words.reject}: ${change}`} onClick={() => onReject(s)}>
                  <X />
                  {words.reject}
                </button>
              )}
            </span>
          </div>
        );
      })}
      {comments.filter((c) => c.x === undefined && ids.includes(c.block) && isOpen(c)).map((c) => commentCard(c))}
    </>
  );

  const view = (block: DocBlock) => {
    const kind = block.kind ?? "paragraph";
    if (kind === "table") {
      const [head = [], ...rest] = block.rows ?? [];
      const cell = (one: DocBlock) => (one.tone ? <span className={cn("ui-ac__pill", `ui-ac__pill--${one.tone}`)}>{inline(one)}</span> : inline(one));
      return (
        <div key={block.id} className="ui-ac__block" data-block={block.id}>
          <div className="ui-ac__tablewrap">
            <table className="ui-ac__table">
              <thead>
                <tr>{head.map((one) => <th key={one.id} scope="col" data-block={one.id}>{cell(one)}</th>)}</tr>
              </thead>
              <tbody>
                {rest.map((row, i) => (
                  <tr key={row[0]?.id ?? i}>{row.map((one) => <td key={one.id} data-block={one.id}>{cell(one)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          {notesOf([block.id, ...(block.rows?.flat() ?? []).map((one) => one.id)])}
        </div>
      );
    }
    if (kind === "image") {
      const size = { aspectRatio: block.ratio?.replace("/", " / ") ?? (block.src ? undefined : "16 / 9") };
      const look = cn("ui-ac__img", (block.loading || !block.src) && "ui-ac__img--blank", block.loading && "ui-ac__img--loading");
      return (
        <figure
          key={block.id}
          className={cn("ui-ac__figure", block.float && `ui-ac__figure--${block.float}`)}
          style={{ width: block.width === undefined ? undefined : `${Math.round(block.width * 100)}%` }}
          data-block={block.id}
        >
          <span className="ui-ac__pic">
            {block.src && !block.loading ? <img src={block.src} alt={block.alt ?? ""} className={look} style={size} /> : <span role="img" aria-label={block.alt} className={look} style={size} />}
            {agents.map((agent) => {
              const cursor = cursors[agent.id];
              return cursor?.block === block.id && cursor.in ? <Fragment key={agent.id}>{flag(agent, cursor, `ui-ac__flag--${cursor.point ?? "middle"}`)}</Fragment> : null;
            })}
          </span>
          {block.text ? <figcaption className="ui-ac__line ui-ac__line--caption">{inline(block)}</figcaption> : null}
          {notesOf([block.id])}
        </figure>
      );
    }
    const Tag = kind === "title" ? "h3" : kind === "heading" ? "h4" : kind === "code" ? "pre" : "p";
    return (
      <div key={block.id} className="ui-ac__block" data-block={block.id}>
        <Tag className={cn("ui-ac__line", `ui-ac__line--${kind}`)}>{inline(block)}</Tag>
        {notesOf([block.id])}
      </div>
    );
  };

  const top = comments.filter((c) => c.x !== undefined);
  return (
    <div className={cn("ui-ac", className)}>
      <style href="ui-ac" precedence="default">{AGENTS_CSS}</style>
      <div className="ui-ac__head">
        <span className="ui-ac__headtitle">{title ?? words.title}</span>
        {cost > 0 ? <span className="ui-ac__cost">{formatCost(cost)}</span> : null}
        <div className="ui-ac__presence" role="group" aria-label={words.present}>
          {agents.map((agent) => {
            const cursor = cursors[agent.id];
            return (
              <span key={agent.id} className="ui-ac__person">
                <button
                  type="button"
                  className="ui-ac__av"
                  style={agentInk(agent)}
                  data-away={cursor ? undefined : ""}
                  aria-label={[`${words.follow} ${agent.name}`, !cursor && words.away, cursor?.typing && words.typing].filter(Boolean).join(", ")}
                  aria-pressed={followed === agent.id}
                  title={cursor ? agent.name : `${agent.name} · ${words.away}`}
                  onClick={() => follow(agent.id)}
                >
                  {face(agent, agent.name)}
                  {cursor?.typing ? <span className="ui-ac__typing" /> : null}
                </button>
                {agent.cost !== undefined ? <span className="ui-ac__cost">{formatCost(agent.cost)}</span> : null}
              </span>
            );
          })}
        </div>
        {followed !== null && byId.has(followed) ? (
          <button type="button" className="ui-ac__btn" onClick={() => follow(followed)}>
            {words.following} {nameOf(followed)}
            <X />
          </button>
        ) : null}
        {suggestions.length > 1 && onAcceptAll ? (
          <button type="button" className="ui-ac__btn" onClick={onAcceptAll}>{words.acceptAll}</button>
        ) : null}
      </div>
      <div className="ui-ac__frame">
        {tabs?.length ? (
          <div className="ui-ac__tabs" role="tablist" aria-label={words.tabs} onKeyDown={moveChoice}>
            {tabs.map((one) => (
              <button key={one.id} type="button" role="tab" aria-selected={openTab === one.id} tabIndex={openTab === one.id ? 0 : -1} className="ui-ac__tab" onClick={() => onTabChange?.(one.id)}>
                {one.label}
              </button>
            ))}
          </div>
        ) : null}
        <div ref={pageRef} className="ui-ac__page" style={height === undefined ? undefined : { height, overflowY: "auto" }} tabIndex={height === undefined ? undefined : 0} role="region" aria-label={title ?? words.title}>
          {top.map((comment) => pin(comment, true))}
          {top.filter(isOpen).map((comment) => commentCard(comment, true))}
          {blocks.map(view)}
        </div>
        {height === undefined ? null : <span className="ui-ac__fade" />}
      </div>
    </div>
  );
}
