"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type TrailAuthor = { name: string; agent?: boolean; color?: string; avatar?: ReactNode };

export type TrailCommit = {
  id: string;
  message: string;
  author: TrailAuthor;
  coAuthor?: TrailAuthor;
  time?: number | string | Date;
  tag?: string;
  kind?: string;
  files?: number;
  added?: number;
  removed?: number;
  body?: string;
  commits?: TrailCommit[];
  pending?: boolean;
};

export type CommitPathLabels = {
  title: string;
  empty: string;
  committing: string;
  untitled: string;
  copy: string;
  copied: string;
  with: string;
  now: string;
  /** Time since a commit, from one minute up. */
  ago: (ms: number) => string;
  switchBranch: string;
  file: string;
  branch: string;
  commits: (n: number) => string;
  files: (n: number) => string;
  landed: (who: string, message: string) => string;
};

export type CommitPathProps = {
  commits: TrailCommit[];
  branches?: string[];
  branch?: string;
  defaultBranch?: string;
  onBranchChange?: (b: string) => void;
  open?: string | null;
  defaultOpen?: string | null;
  onOpenChange?: (id: string | null) => void;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  hasMore?: boolean;
  maxHeight?: number;
  locale?: string;
  labels?: Partial<CommitPathLabels>;
  refs?: Record<string, string>;
  kinds?: Record<string, { label?: string; color?: string }>;
  className?: string;
};

const CTR_PALETTE = [
  "#3b82f6",
  "#8b5cf6",
  "#14b8a6",
  "#f97316",
  "#64748b",
  "#22c55e",
  "#ec4899",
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

function hashOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const DEFAULT_KIND_COLOR: Record<string, string> = {
  feat: "#16a34a",
  fix: "#f97316",
  refactor: "#8b5cf6",
  perf: "#14b8a6",
  docs: "#3b82f6",
  test: "#d97706",
  chore: "#78716c",
  release: "#ec4899",
  merge: "#6366f1",
};

const DEFAULT_LABELS: CommitPathLabels = {
  title: "Commits",
  empty: "No commits yet",
  committing: "Committing…",
  untitled: "Untitled commit",
  copy: "Copy id",
  copied: "Copied",
  with: "with",
  now: "now",
  ago: agoText,
  switchBranch: "Switch branch",
  file: "File",
  branch: "Branch",
  commits: (n) => `${n} ${n === 1 ? "commit" : "commits"}`,
  files: (n) => `${n} ${n === 1 ? "file" : "files"}`,
  landed: (who, message) => `${who} landed ${message}`,
};

function copyByHand(text: string): boolean {
  const back = document.activeElement;
  const field = document.createElement("textarea");
  field.value = text;
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (back instanceof HTMLElement) back.focus({ preventScroll: true });
  return copied;
}

function toMs(time: number | string | Date | undefined): number | null {
  if (time === undefined) return null;
  if (typeof time === "number") return time;
  if (time instanceof Date) return time.getTime();
  const parsed = Date.parse(time);
  return Number.isNaN(parsed) ? null : parsed;
}

function agoText(diff: number): string {
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (days < 30) return `${weeks}w`;
  const months = Math.floor(days / 30);
  if (days < 365) return `${months}mo`;
  return `${Math.floor(days / 365)}y`;
}

function relTime(ms: number, labels: CommitPathLabels): string {
  const diff = Date.now() - ms;
  return diff < 60_000 ? labels.now : labels.ago(diff);
}

function fullTime(ms: number, locale: string): string {
  return new Date(ms).toLocaleString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const CTR_CSS = `
.ui-ctr, .ui-ctr * { box-sizing: border-box; }
:where(.ui-ctr :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ctr {
  width: 100%;
  --ui-ctr-surface: var(--jk-surface, #ffffff);
  --ui-ctr-soft: var(--jk-fill, #f4f4f5);
  --ui-ctr-border: var(--jk-line-strong, #e4e4e7);
  --ui-ctr-ink: var(--jk-ink, #18181b);
  --ui-ctr-muted: var(--jk-sub, #71717a);
  --ui-ctr-blue: var(--jk-blue, #2563eb);
  --ui-ctr-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-ctr-green: var(--jk-green-text, #15803d);
  --ui-ctr-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ctr {
  --ui-ctr-surface: var(--jk-surface, #18181b);
  --ui-ctr-soft: var(--jk-fill, #27272a);
  --ui-ctr-border: var(--jk-line-strong, #3f3f46);
  --ui-ctr-ink: var(--jk-ink, #fafafa);
  --ui-ctr-muted: var(--jk-sub, #a1a1aa);
  --ui-ctr-blue: var(--jk-blue, #60a5fa);
  --ui-ctr-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-ctr-green: var(--jk-green-text, #4ade80);
  --ui-ctr-red: var(--jk-red-text, #f87171);
}
.ui-ctr {
  color: var(--ui-ctr-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  display: flex; flex-direction: column;
  border: 1px solid var(--ui-ctr-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-ctr-surface); overflow: hidden;
}
.ui-ctr__head { display: flex; align-items: center; gap: 6px; padding: 7px 12px 6px; border-bottom: 1px solid var(--ui-ctr-border); }
.ui-ctr__headlabel { font-size: var(--jk-text-ui, 13.5px); font-weight: 700;  letter-spacing: -0.01em; color: var(--ui-ctr-ink); }
.ui-ctr__branchwrap { position: relative; margin-left: auto; }
.ui-ctr .ui-ctr__branch { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 700; padding: 4px 8px; border-radius: var(--jk-radius-s, 8px); border: 1px solid var(--ui-ctr-border); background: var(--ui-ctr-soft); color: var(--ui-ctr-ink); cursor: pointer; }
.ui-ctr__menu { position: absolute; top: calc(100% + 4px); right: 0; z-index: 20; min-width: 140px; border: 1px solid var(--ui-ctr-border); border-radius: var(--jk-radius, 10px); background: var(--ui-ctr-surface); box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); padding: 4px; display: grid; gap: 1px; }
.ui-ctr .ui-ctr__menuitem { text-align: left; font-size: var(--jk-text-caption, 11px); font-weight: 600; padding: 4px 8px; border-radius: var(--jk-radius-xs, 6px); border: none; background: none; color: var(--ui-ctr-ink); cursor: pointer; }
.ui-ctr .ui-ctr__menuitem:hover { background: var(--ui-ctr-soft); }
.ui-ctr .ui-ctr__menuitem--on { color: var(--ui-ctr-blue); }
.ui-ctr .ui-ctr__menuitem--label { color: var(--ui-ctr-muted); cursor: default; }
.ui-ctr .ui-ctr__menuitem--label:hover { background: none; }
.ui-ctr button:focus-visible, .ui-ctr__chip:focus-visible { outline: 2px solid var(--ui-ctr-blue); outline-offset: 1px; }
.ui-ctr__scroll { overflow-y: auto; padding: 7px 12px 10px; position: relative; }
.ui-ctr__empty { font-size: var(--jk-text-caption, 11px); color: var(--ui-ctr-muted); text-align: center; padding: 24px 0; }
.ui-ctr__list { display: grid; gap: 2px; position: relative; }
.ui-ctr__row { position: relative; display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; gap: 6px; align-items: start; padding: 4px 4px 4px 0; border-radius: var(--jk-radius-s, 8px); }
.ui-ctr__row::before { content: ""; position: absolute; left: 9px; top: 0; bottom: -2px; width: 2px; background: color-mix(in srgb, var(--ui-ctr-blue) 28%, var(--ui-ctr-border)); }
.ui-ctr__row:first-child::before { top: 10px; }
.ui-ctr__list--whole > .ui-ctr__row:last-child::before { bottom: auto; height: 10px; }
.ui-ctr__list--whole > .ui-ctr__row:only-child::before { display: none; }
.ui-ctr__row:hover { background: var(--ui-ctr-soft); }
.ui-ctr__row--dim { opacity: 0.55; }
.ui-ctr .ui-ctr__mark { grid-column: 1; justify-self: center; width: 20px; height: 20px; margin-top: 2px; border-radius: var(--jk-radius-pill, 999px); border: 2px solid var(--ui-ctr-surface); background: var(--ui-ctr-soft); display: grid; place-items: center; font-size: var(--jk-text-caption, 11px); font-weight: 800; color: var(--ui-ctr-muted); cursor: pointer; z-index: 1; }
.ui-ctr .ui-ctr__mark--open { border-color: var(--ui-ctr-blue); color: var(--ui-ctr-blue); }
.ui-ctr .ui-ctr__mark--merge { background: var(--ui-ctr-blue-tint); color: var(--ui-ctr-blue); }
.ui-ctr__mark svg { width: 11px; height: 11px; }
.ui-ctr__spin { width: 14px; height: 14px; border-radius: var(--jk-radius-pill, 999px); border: 2px solid color-mix(in srgb, var(--ui-ctr-blue) 30%, transparent); border-top-color: var(--ui-ctr-blue); animation: ctr-spin 0.9s linear infinite; }
@keyframes ctr-spin { to { transform: rotate(360deg); } }
.ui-ctr__main { grid-column: 2; min-width: 0; display: grid; gap: 3px; }
.ui-ctr__msgrow { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.ui-ctr__msg { font-size: var(--jk-text-caption, 11px); font-weight: 600; line-height: 1.4; word-break: break-word; }
.ui-ctr__chip { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 600; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; padding: 1px 6px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-ctr-border); background: var(--ui-ctr-soft); color: var(--ui-ctr-ink); position: relative; }
.ui-ctr__chip[tabindex] { cursor: help; }
.ui-ctr__chip svg { width: 10px; height: 10px; color: var(--ui-ctr-muted); }
.ui-ctr__tip { position: absolute; top: calc(100% + 6px); left: 0; z-index: 30; display: none; gap: 2px; min-width: 150px; max-width: 220px; padding: 4px 7px; border-radius: var(--jk-radius-s, 8px); background: var(--ui-ctr-ink); color: var(--ui-ctr-surface); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); box-shadow: 0 6px 18px rgb(0 0 0 / 0.25); pointer-events: none; }
.ui-ctr__chip:hover .ui-ctr__tip, .ui-ctr__chip:focus .ui-ctr__tip { display: grid; }
.ui-ctr__tipname { font-size: var(--jk-text-caption, 11px); font-weight: 700; display: flex; align-items: center; gap: 4px; }
.ui-ctr__tipname svg { width: 10px; height: 10px; }
.ui-ctr__tipbody { font-size: var(--jk-text-caption, 11px); opacity: 0.85; word-break: break-word; }
.ui-ctr__tag { font-size: var(--jk-text-caption, 11px); font-weight: 700; padding: 1px 6px; border-radius: var(--jk-radius-pill, 999px); border: 1px solid var(--ui-ctr-border); background: var(--ui-ctr-surface); color: var(--ui-ctr-muted); }
.ui-ctr__side { grid-column: 3; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; align-self: start; margin-top: 2px; }
.ui-ctr__kind { font-size: var(--jk-text-caption, 11px); font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; padding: 2px 6px; border-radius: var(--jk-radius-xs, 6px); }
.ui-ctr__time { font-size: var(--jk-text-caption, 11px); color: var(--ui-ctr-muted); white-space: nowrap; }
.ui-ctr__committing { font-size: var(--jk-text-caption, 11px); font-weight: 600; background: linear-gradient(90deg, var(--ui-ctr-muted) 40%, var(--ui-ctr-ink) 50%, var(--ui-ctr-muted) 60%); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: ctr-shimmer 1.4s linear infinite; }
@keyframes ctr-shimmer { to { background-position: -200% 0; } }
.ui-ctr .ui-ctr__chev { border: none; background: none; color: var(--ui-ctr-muted); cursor: pointer; font-size: var(--jk-text-ui, 13.5px); line-height: 1; padding: 4px 6px; border-radius: 5px; }
.ui-ctr__chev svg { display: block; transition: transform 0.15s ease; }
.ui-ctr__chev--on svg { transform: rotate(90deg); }
.ui-ctr__open { grid-column: 2 / -1; display: grid; gap: 4px; padding: 4px 0 2px; animation: ctr-fade 0.2s ease; }
@keyframes ctr-fade { from { opacity: 0; transform: translateY(-2px); } to { opacity: 1; transform: none; } }
.ui-ctr__author { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); flex-wrap: wrap; }
.ui-ctr__aicon { width: 16px; height: 16px; border-radius: 5px; flex: none; display: grid; place-items: center; overflow: hidden; font-size: var(--jk-text-caption, 11px); font-weight: 800; color: white; }
.ui-ctr__aicon img, .ui-ctr__aicon svg { width: 100%; height: 100%; object-fit: cover; }
.ui-ctr__pix { display: grid; grid-template-columns: repeat(4, 3px); grid-auto-rows: 3px; gap: 0.5px; }
.ui-ctr__pix i { border-radius: 0.5px; }
.ui-ctr__aname { font-weight: 700; }
.ui-ctr__awith { color: var(--ui-ctr-muted); font-size: var(--jk-text-caption, 11px); }
.ui-ctr__meta { display: flex; align-items: center; gap: 6px; font-size: var(--jk-text-caption, 11px); color: var(--ui-ctr-muted); flex-wrap: wrap; }
.ui-ctr .ui-ctr__copy { border: none; background: none; color: var(--ui-ctr-muted); font-size: var(--jk-text-caption, 11px); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; cursor: pointer; padding: 0 0; }
.ui-ctr .ui-ctr__copy:hover { color: var(--ui-ctr-ink); }
.ui-ctr__body { font-size: var(--jk-text-caption, 11px); color: var(--ui-ctr-muted); line-height: 1.5; white-space: pre-wrap; }
.ui-ctr__diffs { display: flex; gap: 6px; font-size: var(--jk-text-caption, 11px); font-weight: 700; }
.ui-ctr__add { color: var(--ui-ctr-green); }
.ui-ctr__del { color: var(--ui-ctr-red); }
.ui-ctr__fold { grid-column: 2 / -1; display: grid; gap: 2px; }
.ui-ctr__sub { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; gap: 6px; align-items: center; padding: 3px 0; }
.ui-ctr__subdot { justify-self: center; width: 8px; height: 8px; border-radius: var(--jk-radius-pill, 999px); border: 2px solid var(--ui-ctr-surface); z-index: 1; }
.ui-ctr__submsg { font-size: var(--jk-text-caption, 11px); color: var(--ui-ctr-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-ctr__submeta { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-ctr-muted); }
.ui-ctr__subkind { font-size: var(--jk-text-caption, 11px); font-weight: 800; text-transform: uppercase; padding: 1px 5px; border-radius: 5px; }
@media (prefers-reduced-motion: reduce) { .ui-ctr__spin, .ui-ctr__committing, .ui-ctr__open { animation: none; } .ui-ctr__chev svg { transition: none; } }
.ui-ctr__fade { position: absolute; left: 0; right: 0; bottom: 0; height: 44px; background: linear-gradient(to top, var(--ui-ctr-surface), transparent); pointer-events: none; }
`;

function renderMessage(
  message: string,
  refs: Record<string, string> | undefined,
  labels: CommitPathLabels,
): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(message)) !== null) {
    if (m.index > last) parts.push(message.slice(last, m.index));
    const name = m[1] ?? "";
    const isFile = name.includes(".");
    const tip = refs?.[name];
    parts.push(
      <span key={key++} className="ui-ctr__chip" tabIndex={tip !== undefined ? 0 : undefined}>
        {isFile ? "▤" : "⑃"}
        {name}
        {tip !== undefined && (
          <span className="ui-ctr__tip">
            <span className="ui-ctr__tipname">
              {isFile ? "▤" : "⑃"} {isFile ? labels.file : labels.branch}
            </span>
            <span className="ui-ctr__tipbody">{tip}</span>
          </span>
        )}
      </span>,
    );
    last = m.index + m[0].length;
  }
  if (last < message.length) parts.push(message.slice(last));
  return parts;
}

const MENU_ITEMS = '[role^="menuitem"]:not(:disabled)';

function onMenuKeys(event: KeyboardEvent<HTMLElement>) {
  if (event.nativeEvent.isComposing) return;
  const root = event.currentTarget;
  const items = [...root.querySelectorAll<HTMLElement>(MENU_ITEMS)];
  if (items.length === 0) return;
  const at = items.indexOf(document.activeElement as HTMLElement);
  const trigger = root.querySelector<HTMLElement>("[aria-haspopup]");
  const { key } = event;
  let to: number;
  if (key === "ArrowDown") to = (at + 1) % items.length;
  else if (key === "ArrowUp") to = at <= 0 ? items.length - 1 : at - 1;
  else if (at < 0) return;
  else if (key === "Home") to = 0;
  else if (key === "End") to = items.length - 1;
  else if (key === "Escape") {
    trigger?.focus();
    return;
  } else if (key === "Enter" || key === " ") {
    event.preventDefault();
    const item = items[at];
    item.click();
    window.setTimeout(() => {
      if (!item.isConnected) trigger?.focus();
    });
    return;
  } else return;
  event.preventDefault();
  items[to].focus();
}

export function CommitPath({
  commits,
  branches,
  branch: branchProp,
  defaultBranch,
  onBranchChange,
  open: openProp,
  defaultOpen = null,
  onOpenChange,
  expanded: expProp,
  defaultExpanded = [],
  onExpandedChange,
  hasMore = false,
  maxHeight,
  locale = "en-US",
  labels: labelsProp,
  refs,
  kinds,
  className,
}: CommitPathProps) {
  const labels = useMemo(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);
  const [openInner, setOpenInner] = useState<string | null>(defaultOpen);
  const [expInner, setExpInner] = useState<string[]>(defaultExpanded);
  const [branchInner, setBranchInner] = useState<string | undefined>(defaultBranch);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const open = openProp !== undefined ? openProp : openInner;
  const expanded = expProp !== undefined ? expProp : expInner;
  const branch = branchProp !== undefined ? branchProp : branchInner;
  const branchRef = useRef<HTMLDivElement | null>(null);
  const [seenPending, setSeenPending] = useState<string[]>([]);
  const newPending = commits.filter((c) => c.pending === true && !seenPending.includes(c.id)).map((c) => c.id);
  if (newPending.length > 0) setSeenPending([...seenPending, ...newPending]);

  const setOpen = (id: string | null) => {
    setOpenInner(id);
    onOpenChange?.(id);
  };
  const setExpanded = (ids: string[]) => {
    setExpInner(ids);
    onExpandedChange?.(ids);
  };
  const pickBranch = (b: string) => {
    setBranchInner(b);
    onBranchChange?.(b);
    setMenuOpen(false);
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!branchRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const toggleExpand = (id: string) => {
    setExpanded(expanded.includes(id) ? expanded.filter((x) => x !== id) : [...expanded, id]);
  };

  const copyId = (id: string) => {
    const done = () => {
      setCopied(id);
      window.setTimeout(() => setCopied(null), 1200);
    };
    // Pages served over plain http have no navigator.clipboard
    if (!navigator.clipboard) {
      if (copyByHand(id)) done();
      return;
    }
    navigator.clipboard.writeText(id).then(done, () => undefined);
  };

  const colorOf = (c: TrailCommit) => c.author.color ?? CTR_PALETTE[Math.abs(hashOf(c.id)) % CTR_PALETTE.length] ?? "#3b82f6";
  const kindColor = (kind: string, kinds?: Record<string, { label?: string; color?: string }>) =>
    kinds?.[kind]?.color ?? DEFAULT_KIND_COLOR[kind] ?? "var(--ui-ctr-muted)";
  const kindLabel = (kind: string, kinds?: Record<string, { label?: string; color?: string }>) =>
    kinds?.[kind]?.label ?? kind;

  const renderAuthor = (c: TrailCommit) => {
    const a = c.author;
    const icon = (author: TrailAuthor, color: string) => (
      <span className="ui-ctr__aicon" style={{ background: color }}>
        {author.avatar !== undefined ? (
          author.avatar
        ) : author.agent === true ? (
          <span className="ui-ctr__pix" aria-hidden>
            {markCells(author.name).map((cell, i) => (
              <i key={i} style={{ background: cell ? "#fff" : "rgb(255 255 255 / 0.35)" }} />
            ))}
          </span>
        ) : (
          (author.name[0] ?? "?")
        )}
      </span>
    );
    return (
      <span className="ui-ctr__author">
        {icon(a, a.color ?? colorOf(c))}
        <span className="ui-ctr__aname">
          {a.agent === true ? (
            <>
              {a.name}
              {c.coAuthor !== undefined && (
                <>
                  <span className="ui-ctr__awith"> {labels.with} </span>
                  {c.coAuthor.name}
                </>
              )}
            </>
          ) : c.coAuthor !== undefined ? (
            <>
              {c.coAuthor.name}
              <span className="ui-ctr__awith"> {labels.with} </span>
              {a.name}
            </>
          ) : (
            a.name
          )}
        </span>
      </span>
    );
  };

  const currentBranch = branch ?? branches?.[0];
  const showMenu = branches !== undefined && branches.length >= 2;

  const timeText = (c: TrailCommit) => {
    const ms = toMs(c.time);
    return ms === null ? String(c.time) : relTime(ms, labels);
  };

  const row = (c: TrailCommit) => {
    const isOpen = open === c.id;
    const isExp = expanded.includes(c.id);
    const mergeKids = c.commits ?? [];
    const ms = toMs(c.time);
    const color = colorOf(c);
    const landed = seenPending.includes(c.id) && c.pending !== true;
    return (
      <div key={c.id} className={cn("ui-ctr__row", c.pending === true && "ui-ctr__row--dim")} data-commit={c.id}>
        <button
          type="button"
          className={cn("ui-ctr__mark", isOpen && "ui-ctr__mark--open", c.kind === "merge" && "ui-ctr__mark--merge")}
          style={!isOpen && c.pending !== true ? { borderColor: color, color: `color-mix(in srgb, ${color} 55%, var(--ui-ctr-ink))` } : undefined}
          onClick={() => setOpen(isOpen ? null : c.id)}
          aria-expanded={isOpen}
          aria-label={c.message.trim() === "" ? labels.untitled : c.message}
        >
          {c.pending === true ? <span className="ui-ctr__spin" /> : landed ? "✓" : (c.id[0] ?? "·")}
        </button>
        <div className="ui-ctr__main">
          <div className="ui-ctr__msgrow">
            <span className="ui-ctr__msg">
              {c.message.trim() === "" ? labels.untitled : renderMessage(c.message, refs, labels)}
            </span>
            {c.tag !== undefined && <span className="ui-ctr__tag">{c.tag}</span>}
            {c.pending === true && <span className="ui-ctr__committing">{labels.committing}</span>}
          </div>
          {isOpen && (
            <div className="ui-ctr__open">
              {renderAuthor(c)}
              <span className="ui-ctr__meta">
                <button type="button" className="ui-ctr__copy" onClick={() => copyId(c.id)} title={labels.copy}>
                  {copied === c.id ? labels.copied : c.id.slice(0, 7)}
                </button>
                {c.files !== undefined && <span>{labels.files(c.files)}</span>}
                {c.body !== undefined && <span className="ui-ctr__body">{c.body}</span>}
                {(c.added !== undefined || c.removed !== undefined) && (
                  <span className="ui-ctr__diffs">
                    <span className="ui-ctr__add">+{c.added ?? 0}</span>
                    <span className="ui-ctr__del">−{c.removed ?? 0}</span>
                  </span>
                )}
              </span>
            </div>
          )}
        </div>
        <div className="ui-ctr__side">
          {c.kind !== undefined && (
            <span
              className="ui-ctr__kind"
              style={{
                color: `color-mix(in srgb, ${kindColor(c.kind, kinds)} 55%, var(--ui-ctr-ink))`,
                background: `color-mix(in srgb, ${kindColor(c.kind, kinds)} 14%, transparent)`,
              }}
            >
              {kindLabel(c.kind, kinds)}
            </span>
          )}
          {c.pending !== true && c.time !== undefined && (
            <span className="ui-ctr__time" title={landed ? labels.landed(c.author.name, c.message) : ms === null ? undefined : fullTime(ms, locale)}>
              {timeText(c)}
            </span>
          )}
          {mergeKids.length > 0 && (
            <button
              type="button"
              className={cn("ui-ctr__chev", isExp && "ui-ctr__chev--on")}
              onClick={() => toggleExpand(c.id)}
              aria-label={labels.commits(mergeKids.length)}
              aria-expanded={isExp}
            >
              <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          )}
        </div>
        {isExp && mergeKids.length > 0 && (
          <div className="ui-ctr__fold">
            {mergeKids.map((k) => (
              <div key={k.id} className="ui-ctr__sub">
                <span className="ui-ctr__subdot" style={{ background: kindColor(k.kind ?? "", kinds) }} />
                <span className="ui-ctr__submsg">{k.message.trim() === "" ? labels.untitled : k.message}</span>
                <span className="ui-ctr__submeta">
                  {k.kind !== undefined && (
                    <span
                      className="ui-ctr__subkind"
                      style={{
                        color: `color-mix(in srgb, ${kindColor(k.kind, kinds)} 55%, var(--ui-ctr-ink))`,
                        background: `color-mix(in srgb, ${kindColor(k.kind, kinds)} 14%, transparent)`,
                      }}
                    >
                      {kindLabel(k.kind, kinds)}
                    </span>
                  )}
                  {k.time !== undefined && <span>{timeText(k)}</span>}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={cn("ui-ctr", className)}>
      <style href="ui-ctr" precedence="default">{CTR_CSS}</style>
      <div className="ui-ctr__head">
        <span className="ui-ctr__headlabel">{labels.title}</span>
        {showMenu && branches !== undefined && (
          <div className="ui-ctr__branchwrap" ref={branchRef} onKeyDown={onMenuKeys}>
            <button type="button" className="ui-ctr__branch" onClick={() => setMenuOpen(!menuOpen)} aria-haspopup="menu" aria-expanded={menuOpen}>
              {currentBranch}
              <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </button>
            {menuOpen && (
              <div className="ui-ctr__menu" role="menu">
                <span className="ui-ctr__menuitem ui-ctr__menuitem--label">{labels.switchBranch}</span>
                {branches.map((b) => (
                  <button
                    key={b}
                    type="button"
                    role="menuitem"
                    className={cn("ui-ctr__menuitem", b === currentBranch && "ui-ctr__menuitem--on")}
                    onClick={() => pickBranch(b)}
                  >
                    {b}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="ui-ctr__scroll" style={maxHeight !== undefined ? { maxHeight, overflowY: "auto" } : undefined}>
        {commits.length === 0 ? (
          <div className="ui-ctr__empty">{labels.empty}</div>
        ) : (
          <div className={cn("ui-ctr__list", !hasMore && "ui-ctr__list--whole")}>{commits.map(row)}</div>
        )}
        {hasMore && <div className="ui-ctr__fade" />}
      </div>
    </div>
  );
}
